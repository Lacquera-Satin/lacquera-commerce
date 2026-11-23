# Lacquera brand journey implementation plan

**Goal:** Implement the user's approved visual refinements and practical sample/design paths without replacing the approved homepage.
**Architecture:** Independent opening/chat, material animation, and project-start controllers; parent generator integrates their interfaces. Existing backend persists enquiries.
**Spec:** docs/superpowers/specs/2026-10-26-brand-journey-design.md

- [x] Opening and chat: pointer response; unfold/refold/dock; draggable compact launcher with bounded saved position; keyboard/reduced motion. Test cancellation and coordinates.
- [x] Card study: original Lacquera artwork, animated process layers, phase controls and pause; preserve drag and lazy renderer; mobile/WebGL fallback.
- [x] Commercial entry: artwork-ready/help dialog preserving destination; direct-entry handling; free-kit enquiry using studio API. Test flow URL safety, modifier clicks and state propagation.
- [x] Parent: match supplied wordmark as vectors; create kit illustration, repeated CTAs and full kit/design pages; add49.99 fee once to estimates and briefs; translucent header.
- [x] Build all pages, verify SEO/English/local references and targeted pricing/flow/motion checks, plus existing20 local backend checks. Inspect actual desktop/mobile interactions.
- [x] Review, publish to lacqueras.com, compare live bytes and sync GitHub source; save screenshots.

Review fixes: explicit artwork decisions now replace saved sample mode (5 regression cases RED→GREEN); viewport resize during the flight settles into the current chat launcher (RED→GREEN).
Verified:83 HTML pages/80 indexable URLs, English/SEO/link audit;20 local backend tests; targeted carousel, artwork/service pricing, sample flow,500 chat geometry and motion cases, and material fallback/playback checks. Actual local UI:49.99 in price breakdown, free-kit enquiry saved in studio conversation, chat drag does not open chat. Desktop/390px mobile inspected.

Cloudflare deployment:67ce73cabc604c098ba57e55c769d6a6. Source and production version32.
