(() => {
  'use strict';
  const source = document.currentScript?.src || new URL('/project-start.js', location.href).href;
  const moduleUrl = new URL('project-flow.mjs', source);
  moduleUrl.search = new URL(source).search;

  import(moduleUrl.href).then(flow => {
    const initialize = () => {
      if (window.LacqueraProjectStart) return;
      installProjectStart(flow);
      installSampleKit(flow);
    };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initialize, { once: true });
    else initialize();
  }).catch(() => {
    const form = document.querySelector('#sample-kit-form');
    if (!form) return;
    form.addEventListener('submit', event => {
      event.preventDefault();
      const status = form.querySelector('[data-kit-status]');
      if (status) status.textContent = 'The request form could not load. Please refresh the page; your details have not been sent.';
    });
  });

  function installProjectStart(flow) {
    const dialog = document.createElement('dialog');
    dialog.className = 'project-start-dialog';
    dialog.setAttribute('aria-labelledby', 'project-start-title');
    dialog.setAttribute('aria-describedby', 'project-start-description');
    dialog.setAttribute('aria-modal', 'true');
    dialog.innerHTML = `<div class="project-start-content">
      <button type="button" class="project-start-close" aria-label="Close artwork question"><span aria-hidden="true">×</span></button>
      <span class="project-start-eyebrow">Artwork preparation</span>
      <h2 id="project-start-title" tabindex="-1">Is your artwork<br><em>ready?</em></h2>
      <p id="project-start-description">Choose how you’d like to begin. Your selected paper and finishes will stay with your project.</p>
      <div class="project-start-options">
        <a class="project-start-option" data-artwork-choice="ready" href="/configure/?artwork=ready"><span class="project-start-option-copy"><strong>Yes, my artwork is ready</strong><small>Continue to your card specification.</small></span><span class="project-start-arrow" aria-hidden="true">↗</span></a>
        <a class="project-start-option project-start-option-help" data-artwork-choice="help" href="/configure/?artwork=help"><span class="project-start-option-copy"><strong>I’d like design help</strong><small>Business-card design assistance <b>$49.99 USD</b></small></span><span class="project-start-arrow" aria-hidden="true">↗</span></a>
      </div>
      <p class="project-start-note">One design assistance fee for this card project, included in your estimate. Other design work is quoted personally. No payment is taken here.</p>
      <button type="button" class="project-start-later">Keep exploring</button>
    </div>`;
    document.body.append(dialog);
    const title = dialog.querySelector('h2');
    const ready = dialog.querySelector('[data-artwork-choice="ready"]');
    const help = dialog.querySelector('[data-artwork-choice="help"]');
    let opened = false;
    let returnFocus = null;
    let reminder = null;
    let reminderButton = null;

    function close() {
      if (!opened) return;
      opened = false;
      if (typeof dialog.close === 'function' && dialog.open) dialog.close();
      else dialog.removeAttribute('open');
      document.body.classList.remove('project-start-open');
      if (reminder) reminder.hidden = false;
      const target = returnFocus?.isConnected ? returnFocus : reminderButton;
      if (target && typeof target.focus === 'function') target.focus({ preventScroll: true });
    }

    function open(href, trigger) {
      const destination = flow.configurationDestination(href, location.href);
      if (!destination || destination.searchParams.get('request') === 'samples') return false;
      ready.href = flow.withArtwork(destination.href, 'ready', location.href);
      help.href = flow.withArtwork(destination.href, 'help', location.href);
      if (opened) return true;
      returnFocus = trigger || document.activeElement;
      opened = true;
      document.body.classList.add('project-start-open');
      if (typeof dialog.showModal === 'function') dialog.showModal();
      else dialog.setAttribute('open', '');
      title.focus({ preventScroll: true });
      return true;
    }

    dialog.querySelector('.project-start-close').addEventListener('click', close);
    dialog.querySelector('.project-start-later').addEventListener('click', close);
    dialog.addEventListener('cancel', event => { event.preventDefault(); close(); });
    dialog.addEventListener('click', event => {
      if (event.target !== dialog) return;
      const box = dialog.getBoundingClientRect();
      if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) close();
    });
    dialog.addEventListener('keydown', event => {
      if (event.key === 'Escape') { event.preventDefault(); close(); return; }
      if (event.key !== 'Tab') return;
      const focusable = [...dialog.querySelectorAll('a[href],button:not([disabled])')].filter(element => !element.hidden);
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && (document.activeElement === first || document.activeElement === title)) {
        event.preventDefault(); last.focus();
      } else if (!event.shiftKey && (document.activeElement === last || document.activeElement === title)) {
        event.preventDefault(); first.focus();
      }
    });
    document.addEventListener('focusin', event => {
      if (opened && !dialog.contains(event.target)) title.focus({ preventScroll: true });
    });
    document.addEventListener('click', event => {
      const link = event.target instanceof Element ? event.target.closest('a[href]') : null;
      if (!link || !flow.isOrdinaryPrimaryClick(event, { target: link.getAttribute('target') || '', download: link.hasAttribute('download') })) return;
      const destination = flow.configurationDestination(link.getAttribute('href'), location.href);
      if (!flow.needsArtworkDecision(destination)) return;
      if (open(destination.href, link)) event.preventDefault();
    });

    window.LacqueraProjectStart = { open: (href = location.href) => open(href, document.activeElement), close };
    const direct = flow.configurationDestination(location.href, location.href);
    const sampleMode = document.querySelector('#config-form [name="request"]')?.value === 'samples';
    if (flow.needsArtworkDecision(direct, { sampleMode })) {
      const form = document.querySelector('#config-form');
      reminder = document.createElement('div');
      reminder.className = 'project-start-reminder';
      reminder.hidden = true;
      const copy = document.createElement('p');
      copy.textContent = 'Ready artwork or a little design help?';
      reminderButton = document.createElement('button');
      reminderButton.type = 'button';
      reminderButton.textContent = 'Choose how to start ↗';
      reminderButton.addEventListener('click', () => open(location.href, reminderButton));
      reminder.append(copy, reminderButton);
      if (form) form.before(reminder);
      else document.querySelector('main')?.prepend(reminder);
      open(location.href, reminderButton);
    }
  }

  function installSampleKit(flow) {
    const form = document.querySelector('#sample-kit-form');
    if (!form) return;
    const submit = form.querySelector('[data-kit-submit]') || form.querySelector('[type="submit"]');
    let status = form.querySelector('[data-kit-status]');
    if (!status) {
      status = document.createElement('p');
      status.dataset.kitStatus = '';
      form.append(status);
    }
    status.setAttribute('role', 'status');
    status.setAttribute('aria-live', 'polite');
    status.setAttribute('aria-atomic', 'true');
    form.noValidate = true;
    const fieldNames = ['name', 'email', 'country', 'city', 'postal', 'interest', 'message'];
    const storageKey = 'lacquera-free-sample-kit-v1';
    const originalSubmit = submit?.textContent || 'Request your free Sample Kit ↗';
    let busy = false;
    let previous = null;
    let outcome = 'draft';
    const fields = () => Object.fromEntries(fieldNames.map(name => [name, form.elements.namedItem(name)?.value || '']));
    const showStatus = (message, state) => {
      status.textContent = message;
      status.dataset.state = state;
      outcome = state;
    };
    const save = () => {
      try { sessionStorage.setItem(storageKey, JSON.stringify({ fields: fields(), previous, outcome, status: status.textContent })); } catch (_) { /* The form also works without browser storage. */ }
    };
    const resetFieldError = field => {
      if (!field || typeof field.setCustomValidity !== 'function') return;
      field.setCustomValidity('');
      field.removeAttribute('aria-invalid');
    };
    for (const name of ['name', 'email', 'country']) {
      const field = form.elements.namedItem(name);
      if (field) field.required = true;
    }
    try {
      const saved = JSON.parse(sessionStorage.getItem(storageKey) || 'null');
      if (saved && typeof saved === 'object') {
        for (const name of fieldNames) {
          const field = form.elements.namedItem(name);
          if (field && typeof saved.fields?.[name] === 'string') field.value = saved.fields[name];
        }
        if (typeof saved.previous?.clientId === 'string' && typeof saved.previous?.fingerprint === 'string') previous = saved.previous;
        if (saved.outcome === 'success') showStatus('Your free Sample Kit request is saved. Shipping is pending confirmation for your destination. Continue with the studio in the chat on this browser.', 'success');
        else if (saved.outcome === 'error' && typeof saved.status === 'string') showStatus(saved.status, 'error');
      }
    } catch (_) { /* A blocked or expired draft must never stop a request. */ }
    if (submit && outcome === 'success') { submit.disabled = true; submit.textContent = 'Request saved'; }

    const draftChanged = event => {
      resetFieldError(event.target);
      if (outcome === 'success') {
        showStatus('Your saved request is in the chat. Submit these changed details to send a new request.', 'draft');
        if (submit) { submit.disabled = false; submit.textContent = originalSubmit; }
      }
      save();
    };
    form.addEventListener('input', draftChanged);
    form.addEventListener('change', draftChanged);
    form.addEventListener('submit', async event => {
      event.preventDefault();
      if (busy || outcome === 'success') return;
      for (const name of fieldNames) resetFieldError(form.elements.namedItem(name));
      const prepared = flow.prepareKitSubmission(fields(), previous, () => globalThis.crypto?.randomUUID?.() || `kit-${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`);
      if (!prepared.valid) {
        for (const [name, message] of Object.entries(prepared.errors)) {
          const field = form.elements.namedItem(name);
          if (typeof field?.setCustomValidity === 'function') { field.setCustomValidity(message); field.setAttribute('aria-invalid', 'true'); }
        }
        showStatus(Object.values(prepared.errors)[0], 'error');
        form.reportValidity();
        save();
        return;
      }
      if (!form.checkValidity()) { form.reportValidity(); return; }
      previous = { fingerprint: prepared.fingerprint, clientId: prepared.clientId };
      busy = true;
      const disabledStates = [...form.elements].filter(field => field !== submit && 'disabled' in field).map(field => [field, field.disabled]);
      for (const [field] of disabledStates) field.disabled = true;
      form.setAttribute('aria-busy', 'true');
      if (submit) { submit.disabled = true; submit.textContent = 'Saving your request…'; }
      showStatus('Saving your free Sample Kit request. Shipping will be confirmed for your destination.', 'pending');
      save();
      try {
        const chat = await waitForChat();
        await chat.submitBrief(prepared.payload);
        showStatus('Your free Sample Kit request is saved. Shipping is pending confirmation for your destination. The studio can reply in the chat on this browser.', 'success');
      } catch (_) {
        showStatus('Your request could not be confirmed. Your details are kept; please try again. The kit is free, and shipping will be confirmed for your destination.', 'error');
      } finally {
        busy = false;
        for (const [field, disabled] of disabledStates) field.disabled = disabled;
        form.removeAttribute('aria-busy');
        if (submit) { submit.disabled = outcome === 'success'; submit.textContent = outcome === 'success' ? 'Request saved' : originalSubmit; }
        save();
      }
    });
  }

  async function waitForChat() {
    const started = Date.now();
    while (Date.now() - started < 8000) {
      if (typeof window.LacqueraChat?.submitBrief === 'function') return window.LacqueraChat;
      await new Promise(resolve => setTimeout(resolve, 100));
    }
    throw Error('Studio messaging is still loading.');
  }
})();
