/* Presentation and position only. The studio owns messages and open/close state. */
(() => {
  'use strict';

  const limit = (value, low, high) => Math.max(low, Math.min(Math.max(low, high), value));
  const finite = value => typeof value === 'number' && Number.isFinite(value);
  function bounds(viewport, size, margin = 12) {
    const minX = viewport.left + Math.min(margin, Math.max(0, (viewport.width - size.width) / 2));
    const minY = viewport.top + Math.min(margin, Math.max(0, (viewport.height - size.height) / 2));
    return { minX, minY, maxX: Math.max(minX, viewport.left + viewport.width - size.width - margin), maxY: Math.max(minY, viewport.top + viewport.height - size.height - margin) };
  }
  function clampPosition(point, viewport, size, margin = 12) {
    const b = bounds(viewport, size, margin);
    return { x: limit(finite(point.x) ? point.x : b.maxX, b.minX, b.maxX), y: limit(finite(point.y) ? point.y : b.maxY, b.minY, b.maxY) };
  }
  function normalizePosition(point, viewport, size, margin = 12) {
    const b = bounds(viewport, size, margin), p = clampPosition(point, viewport, size, margin);
    return { x: b.maxX === b.minX ? 1 : (p.x - b.minX) / (b.maxX - b.minX), y: b.maxY === b.minY ? 1 : (p.y - b.minY) / (b.maxY - b.minY) };
  }
  function restorePosition(saved, viewport, size, margin = 12) {
    const b = bounds(viewport, size, margin);
    if (!saved || !finite(saved.x) || !finite(saved.y)) return { x: b.maxX, y: b.maxY };
    return { x: b.minX + limit(saved.x, 0, 1) * (b.maxX - b.minX), y: b.minY + limit(saved.y, 0, 1) * (b.maxY - b.minY) };
  }
  function panelPosition(point, viewport, launcher, panel, gap = 10, margin = 12) {
    const b = bounds(viewport, panel, margin);
    const above = point.y - panel.height - gap, below = point.y + launcher.height + gap;
    const preferAbove = above >= b.minY || point.y - viewport.top >= viewport.top + viewport.height - point.y - launcher.height;
    return { x: limit(point.x + launcher.width - panel.width, b.minX, b.maxX), y: limit(preferAbove ? above : below, b.minY, b.maxY) };
  }
  // A small export lets the regression check exercise exactly the geometry used here.
  if (typeof module === 'object' && module.exports) {
    module.exports = { bounds, clampPosition, normalizePosition, restorePosition, panelPosition };
    return;
  }
  if (typeof document === 'undefined' || window.LacqueraChatMotion) return;

  function initialize() {
    const studio = document.querySelector('.studio-chat'), launch = studio?.querySelector('.chat-launch'), panel = document.getElementById('studio-chat-panel');
    if (!studio || !launch || !panel || studio.classList.contains('has-chat-motion')) return false;
    const french = document.documentElement.lang.toLowerCase().startsWith('fr');
    const tr = (en, fr) => french ? fr : en;
    studio.classList.add('has-chat-motion');
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const storageKey = 'lacquera.chat-position.v1';
    const dock = document.createElement('div');
    dock.className = 'chat-dock';
    launch.before(dock);
    dock.append(launch);
    const oldIcon = launch.querySelector('.chat-crane') || launch.querySelector('.chat-lockup');
    const icon = document.createElement('span');
    icon.className = 'chat-crane-art';
    icon.setAttribute('aria-hidden', 'true');
    icon.innerHTML = '<svg viewBox="0 0 666 456" focusable="false"><g class="chat-crane-wing"><path d="M138 40 291 257 207 289Z"/><path d="M48 290 265 290 400 416 252 405Z"/></g><path d="m276 286 30-34 92 162Z"/><path d="m316 259 29 20 57 137Z"/><path d="m349 272 72-134 35-7-53 285Z"/><path d="m466 132 55 64-65-28Z"/><path d="m430 289 188-17-212 144Z"/></svg>';
    if (oldIcon) oldIcon.replaceWith(icon); else launch.prepend(icon);
    launch.setAttribute('aria-label', tr('Ask the studio', 'Contacter le studio'));
    launch.setAttribute('aria-describedby', 'chat-move-instructions');
    const instructions = document.createElement('span');
    instructions.id = 'chat-move-instructions';
    instructions.className = 'sr-only';
    instructions.textContent = tr('Drag this bubble or use the arrow keys to move it. Hold Shift for a larger step. Press Home to reset its position. Click, tap or press Enter to open chat.', 'Faites glisser cette bulle ou utilisez les flèches pour la déplacer. Maintenez Maj pour un plus grand déplacement. Appuyez sur Début pour réinitialiser sa position. Cliquez ou appuyez sur Entrée pour ouvrir la conversation.');
    const announcement = document.createElement('span');
    announcement.className = 'sr-only';
    announcement.setAttribute('role', 'status');
    announcement.setAttribute('aria-live', 'polite');
    dock.append(instructions, announcement);
    const reset = document.createElement('button');
    reset.type = 'button';
    reset.className = 'chat-reset-position';
    reset.textContent = tr('Reset position', 'Réinitialiser la position');
    reset.title = tr('Return chat to the lower corner', 'Replacer la conversation dans le coin inférieur');
    const toolbar = panel.querySelector('.chat-toolbar');
    if (toolbar) toolbar.prepend(reset);

    let justDragged = false, normalized = null, position = { x: 0, y: 0 }, drag = null, layoutFrame = 0, dragFrame = 0, pulseTimer = 0, lastOpen = !panel.hidden;
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey));
      if (saved?.version === 1 && finite(saved.x) && finite(saved.y)) normalized = { x: limit(saved.x, 0, 1), y: limit(saved.y, 0, 1) };
    } catch (_) { /* Storage can be unavailable in a private window. */ }

    function viewport() {
      const v = window.visualViewport;
      return { left: v?.offsetLeft || 0, top: v?.offsetTop || 0, width: v?.width || innerWidth, height: v?.height || innerHeight };
    }
    function dockSize() { return { width: dock.offsetWidth || 62, height: dock.offsetHeight || 54 }; }
    function save() {
      normalized = normalizePosition(position, viewport(), dockSize());
      try { localStorage.setItem(storageKey, JSON.stringify({ version: 1, x: normalized.x, y: normalized.y })); } catch (_) { /* Position still works for this visit. */ }
    }
    function placePanel() {
      if (panel.hidden) return;
      const v = viewport(), margin = 12;
      const available = Math.max(position.y - v.top - margin - 10, v.top + v.height - margin - position.y - dockSize().height - 10);
      panel.style.width = `${Math.min(385, Math.max(1, v.width - margin * 2))}px`;
      const fullHeight = Math.min(690, Math.max(1, v.height - margin * 2));
      const needsOverlay = available < Math.min(330, fullHeight);
      panel.style.height = `${needsOverlay ? fullHeight : Math.min(fullHeight, available)}px`;
      panel.classList.toggle('needs-chat-overlay', needsOverlay);
      const size = { width: panel.offsetWidth, height: panel.offsetHeight };
      const p = panelPosition(position, v, dockSize(), size, 10, margin);
      panel.style.setProperty('--chat-panel-x', `${Math.round(p.x)}px`);
      panel.style.setProperty('--chat-panel-y', `${Math.round(p.y)}px`);
      // Keep the launcher beside the panel where possible, but the panel takes priority
      // when a phone keyboard reduces the viewport.
    }
    let toneFrame = 0;
    function tone() {
      toneFrame = 0;
      const r = dock.getBoundingClientRect();
      const x = r.left + r.width / 2, y = r.top + r.height / 2;
      for (const el of document.elementsFromPoint(x, y)) {
        if (el.closest('.studio-chat')) continue;
        const c = getComputedStyle(el).backgroundColor.match(/[\d.]+/g);
        if (!c || (c.length > 3 && +c[3] < 0.5)) continue;
        const lum = (0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2]) / 255;
        dock.classList.toggle('on-dark', lum < 0.45);
        return;
      }
    }
    function scheduleTone() { if (!toneFrame) toneFrame = requestAnimationFrame(tone); }
    addEventListener('scroll', scheduleTone, { passive: true });
    function apply(point) {
      position = clampPosition(point, viewport(), dockSize());
      dock.style.transform = `translate3d(${position.x.toFixed(2)}px,${position.y.toFixed(2)}px,0)`;
      placePanel();
      scheduleTone();
    }
    function layout() {
      layoutFrame = 0;
      apply(drag ? drag.next : restorePosition(normalized, viewport(), dockSize()));
    }
    function scheduleLayout() {
      if (!layoutFrame) layoutFrame = requestAnimationFrame(layout);
    }
    function resetPosition() {
      normalized = null;
      if (drag) endDrag(false);
      layout();
      try { localStorage.removeItem(storageKey); } catch (_) {}
      announcement.textContent = tr('Chat position reset.', 'Position de la conversation réinitialisée.');
    }
    function pulse() {
      clearTimeout(pulseTimer);
      dock.classList.remove('is-docked');
      if (reduced.matches) return;
      requestAnimationFrame(() => {
        dock.classList.add('is-docked');
        pulseTimer = setTimeout(() => dock.classList.remove('is-docked'), 1100);
      });
    }
    function endDrag(commit = true) {
      if (!drag) return;
      const pointerId = drag.pointerId, moved = drag.moved;
      if (dragFrame) { cancelAnimationFrame(dragFrame); dragFrame = 0; apply(drag.next); }
      drag = null;
      dock.classList.remove('is-dragging');
      try { if (launch.hasPointerCapture(pointerId)) launch.releasePointerCapture(pointerId); } catch (_) {}
      if (moved) { justDragged = true; setTimeout(() => { justDragged = false; }, 60); }
      if (commit && moved) { save(); announcement.textContent = tr('Chat position saved.', 'Position de la conversation enregistrée.'); }
    }
    launch.addEventListener('pointerdown', event => {
      if (event.button !== 0 || !event.isPrimary) return;
      drag = { pointerId: event.pointerId, startX: event.clientX, startY: event.clientY, x: position.x, y: position.y, next: position, moved: false };
      launch.setPointerCapture(event.pointerId);
    });
    launch.addEventListener('pointermove', event => {
      if (!drag || drag.pointerId !== event.pointerId) return;
      const dx = event.clientX - drag.startX, dy = event.clientY - drag.startY;
      if (!drag.moved && Math.hypot(dx, dy) < 5) return;
      event.preventDefault();
      drag.moved = true;
      drag.next = { x: drag.x + dx, y: drag.y + dy };
      dock.classList.add('is-dragging');
      if (!dragFrame) dragFrame = requestAnimationFrame(() => { dragFrame = 0; if (drag) apply(drag.next); });
    });
    launch.addEventListener('pointerup', event => { if (drag?.pointerId === event.pointerId) endDrag(); });
    launch.addEventListener('pointercancel', () => endDrag());
    launch.addEventListener('lostpointercapture', () => endDrag());
    launch.addEventListener('click', event => { if (justDragged) { event.preventDefault(); event.stopImmediatePropagation(); } }, true);
    launch.addEventListener('keydown', event => {
      if (event.key === 'Home') { event.preventDefault(); resetPosition(); return; }
      const vectors = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }, vector = vectors[event.key];
      if (!vector) return;
      event.preventDefault();
      const step = event.shiftKey ? 32 : 8;
      apply({ x: position.x + vector[0] * step, y: position.y + vector[1] * step });
      save();
    });
    reset.addEventListener('click', resetPosition);
    // Observing the established state also covers programmatic open/submitBrief calls.
    new MutationObserver(() => {
      const opened = !panel.hidden;
      if (opened) {
        placePanel();
        if (!lastOpen && document.activeElement === launch) panel.querySelector('.chat-close')?.focus({ preventScroll: true });
      }
      lastOpen = opened;
    }).observe(panel, { attributes: true, attributeFilter: ['hidden'] });
    addEventListener('resize', scheduleLayout, { passive: true });
    window.visualViewport?.addEventListener('resize', scheduleLayout, { passive: true });
    window.visualViewport?.addEventListener('scroll', scheduleLayout, { passive: true });
    addEventListener('blur', () => endDrag());
    document.fonts?.ready.then(scheduleLayout).catch(() => {});
    if (typeof ResizeObserver === 'function') new ResizeObserver(scheduleLayout).observe(dock);
    layout();
    window.LacqueraChatMotion = {
      getDockRect() {
        const rect = launch.getBoundingClientRect();
        return { x: rect.x, y: rect.y, left: rect.left, top: rect.top, right: rect.right, bottom: rect.bottom, width: rect.width, height: rect.height };
      },
      pulse
    };
    dispatchEvent(new CustomEvent('lacquera:chat-ready'));
    return true;
  }
  if (!initialize()) {
    // Normally loaded after studio-chat.js; remain safe when assets arrive out of order.
    const waiting = new MutationObserver(() => { if (initialize()) waiting.disconnect(); });
    waiting.observe(document.body || document.documentElement, { childList: true, subtree: true });
    setTimeout(() => waiting.disconnect(), 15000);
  }
})();
