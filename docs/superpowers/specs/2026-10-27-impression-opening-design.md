# Automatic impression reveal

This explicitly supersedes the earlier crane-pointer/unfold/card/flight opening only. Retain the reviewed brand refinement and UI-only customer account work. Continue local/draft PR, no production publication.

Autoplay approximately1500ms: a warm pale card appears against the existing navy; raking light reveals subtle fibres; the engraved Lacquera wordmark emerges as a recessed impression with one restrained metallic highlight; the card and veil fade to reveal the normal homepage. One optional caption, “Made to leave an impression.” No click gate, crane, flight, particles, or new animation dependency.

Implementation: replace intro-motion.js/.css, add a source opening snippet used by build-showroom.py. Progressive enhancement: HTML homepage is accessible and the overlay hidden until JavaScript starts; no persistent inert attribute or intro-active class in HTML. The controller temporarily makes content inert for the short animation and always releases it on skip, Escape, completion, reduced-motion change, background/pagehide or1800ms fallback. Natural autoplay completion must not steal focus; a keyboard skip/replay returns focus to the hero. Replay runs automatically after its button is activated. Skip remains available throughout. Do not steal keyboard focus on initial load.

CSS/SVG paper texture, wordmark mask/deboss shadows and single light sweep. Responsive card sizes at320–1440px. Reduced motion starts directly on the homepage. Old fold/flight controller and tests are removed; chat geometry and account functions remain.
