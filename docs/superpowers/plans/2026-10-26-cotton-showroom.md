# Cotton-first Showroom Implementation Plan

Goal: deliver the requested English cotton-first marketing site on the existing application.
Architecture: deterministic post-generation Python layer, shared CSS and progressive enhancement JS; existing Worker/D1 untouched.
Tech stack: HTML/CSS/JS, Python content builders, Cloudflare Workers, GitHub.
Spec: docs/superpowers/specs/2026-10-26-cotton-showroom-design.md

## Constraints
Use the user specification and factual process constraints in the design. Preserve quotation inputs, backend and contact settings. No new dependencies.

## Review focus
Dynamic language reintroduction; feature binding collisions; mobile overflow; incorrect finish eligibility; indexable duplicate preview routes.

- [x] Build shared cotton-first navigation/footer and English cleanup including admin text assets.
- [x] Build homepage in observed twelve-section sequence; preserve crane/paper interaction and photo inspection.
- [x] Build cotton, substrate, finish and combination product details with galleries, specifications and onward quote links.
- [x] Add unique metadata, canonical/OG/Twitter, schema graphs, image dimensions/alt and curated sitemap/robots.
- [x] Run static content/link/SEO checks, JS syntax and TypeScript checks; check desktop/mobile UI, image gallery, menu, finish links, sample/quote flow and existing backend checks.
- [x] Publish verified assets and synchronize all changed source to GitHub using expected-head lease. Compare live responses, retain screenshots and report indexing limitation.
