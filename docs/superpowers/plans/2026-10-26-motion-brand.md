# Lacquera motion and brand refinement

**Goal:** Preserve the approved cotton-first homepage while smoothing the crane opening, automatically rotating three hero photos, adding a drawn wordmark, and using matched Silkcards finishing references.

**Architecture:** An SVG opening runs independently of the lower WebGL paper study. A small cancellable carousel controller owns timing; the existing page script binds visibility and controls. The content generator owns shared branding and reference-photo placement.

**Constraints:** English only. Keep homepage section order and colours. Do not imply reference photographs are Lacquera manufacturing footage. Do not substitute unrelated pictures for unsupported processes. Keep skip, replay and reduced-motion support.

- [x] Write carousel behaviour tests: three-slide cycle; overlapping pause reasons; manual selection resets dwell; stale image loading cannot change a later selection; failed image can recover; destruction cancels work.
- [x] Implement 5.5-second automatic carousel, image decoding, pause/resume and visibility bindings.
- [x] Draw custom path-based LACQUERA wordmark; apply to header, footer, opening sheet and 3D texture.
- [x] Replace the shared-canvas opening with seven SVG facets unfolding into a card and fading continuously into the hero. Lazy-load the lower paper renderer.
- [x] Integrate verified finishing image manifest, accurate captions, source credits and honest unmatched placeholders.
- [x] Regenerate, run showroom/English/SEO and UI checks, inspect desktop/mobile opening and carousel, publish to Cloudflare, sync GitHub source.

**Review focus:** Rapid click/skip/replay; reduced motion; hidden tab and hover pause; image decode races; mobile branding fit; correct image-process matching.

Validation: 8 carousel behaviour tests pass; 82-page English/SEO/link audit passes; 20 local authentication/inquiry/chat checks pass; TypeScript check and Worker dry build pass. Desktop and 390px mobile fit inspected.
Review fixes: explicit Play overrides control hover/focus; letterpress cards visibly distinguish the cotton deboss reference. Both regression checks failed first and now pass.

Cloudflare deployment: 3323803be3cd497f83cf53e1f5134079. Live HTML, JS, SVG and finish image verified byte-for-byte; module MIME verified.
