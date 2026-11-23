# Lacquera customer-site redesign

## Authority and intent
The owner explicitly requests a new Figma design from an empty file and implementation across the entire customer site, with autonomous routine design decisions. They opt out of intermediate design-approval pauses. Work must remain on a separate branch/PR; no merge, production deployment, DNS or production database changes are authorized.

Baseline: GitHub main 878fcf4053c9a2513155922e4bd62c04a06d2612. Local baseline is a byte-preserving isolated copy, with a local-only Git root commit for diffs. Original source folder and production remain unchanged.

## Discovery
80 indexable customer routes, 13 page families; 2 admin routes and one old noindex preview are excluded from customer redesign. Existing stack: generated static HTML/CSS/vanilla JS, Python content generation, Cloudflare Worker/D1. No new runtime dependency or backend change is needed. Route inventory: docs/redesign/route-coverage.json.

Figma is a newly created blank file QUIg3W2tBau0v9v42ius4u, not a prior approved design. No Code Connect files. Product fonts are Manrope in the current showroom, with legacy DM Sans/Cormorant in older templates; new customer typography standardizes on Manrope. Existing engraved wordmark and crane SVGs are retained. A library search found no Lacquera button or brand variables; a generic team Body text style was returned, but does not establish a complete brand system. Create explicit brand tokens/components in the new file.

## Approaches considered (builder decisions under the owner's autonomy instruction)
1. Cosmetic overrides only: quick but leaves repetitive copy and page structure inconsistent; rejected as insufficient.
2. Replace the site with a new framework: larger risk to forms, pricing and auth without a user benefit; rejected.
3. Retain the stack and functional contracts, create one documented design system, rebuild high-impact layouts in their generators, and apply a final customer-only design/content layer to all templates. Chosen: coherent coverage with reviewable functional isolation.

## Visual system
Navy #17243B, warm-white #F5F2EC, white #FFFFFF, primary text #17243B, secondary #52606C, border #D7D9D8, restrained dark-gold #806844. Use accessible contrast; gold does not carry small essential text. Manrope: body16/26, supporting14/22, minimum labels12/18, H1 48/55 desktop and32/39 mobile, H2 34/42 and26/34. No decorative uppercase labels on every section. Content max-width1160; reading columns760. Spacing8/16/24/32/48/72/96. Card radius4; field radius4; button radius4 (chat small pill retained where draggable). No glows, decorative gradients or glass surfaces; the header uses an opaque warm-white surface with a thin rule.

Use actual photographed products, preserving reference/AI/source disclosures. Moderate consistent video/photo treatment for workshop footage; do not fabricate machine details or remove source attribution. Photos are not whole-page raster design deliverables.

## Information architecture and layouts
Preserve every existing route and important internal destination. Cotton Cardstock stays primary, Other Materials grouped separately. Navigation remains discoverable with desktop dropdown and mobile details. Primary paths: view cotton, compare samples, configure/request quote. No ecommerce checkout claim.

Home: direct product hero with actual photograph and specific copy; cotton combinations; concise manufacturing explanation with source-correct silent demonstration; finish comparison; sample kit; design assistance; photographed uses; ordering steps, factual studio background and practical FAQ. Existing information is consolidated, not silently discarded. Auto-carousel stays operable with pause and reduced-motion behavior.

Product/material/finish: compact breadcrumb; two-column photo/description/specification entry; compatible options and stock table; authentic examples; clear quote and sample links. Different finish/material evidence notes remain intact. Galleries keep thumbnail navigation and hover lens.

Collections and cases: image-forward grids with small consistent captions and deliberate variation in feature image size; filters, selection and lightbox remain functional. Case details use photograph and factual description, not invented client success claims.

Studio/process: factual studio introduction, hand-mixed colour and separate print passes, toned silent workshop video. No trial-print promise or fictional documentary history.

Configuration: existing preview, four steps, field names, IDs, quantities, pricing and validation retained; a clear preview/sidebar and form column. Design and sample pages use service-oriented split layouts with a clearly labelled request form. Articles/guides/policies use a readable column; policy text and legal meaning remain byte-stable apart from a descriptive page heading.

Shared footer: brand, contact, five social icons, grouped product/help/policy destinations. Avoid repeated sales slogans.

## Motion
Retain the recognizable articulated crane → card → chat narrative, but shorten idle response and movement. No new particle/3D system. Skip/Escape and reduced-motion release content immediately. Keep fold-local motion and chat drag/position memory, native pause controls and keyboard interactions. Hover/selection feedback120–180ms, gallery fades240ms; no decorative scroll hijack.

## Facts and behavior locked
English customer copy; brand Lacquera only. Began2021; hand-mixed ink; each colour separately printed; NO trial printing. Free kit with destination-dependent shipping; USD prices exclude tax and shipping; unresolved amounts stay pending. Design assistance49.99USD once. Preserve artwork-ready/design-help start gate, sample selection, price calculations, filtering, quote/contact fields, chat/auth APIs and state. No new clients, guarantees, certifications, capacity, lead times or environmental claims. Existing Silkcards film remains an attributed temporary suede/multi-board reference, not Lacquera production.

## Implementation boundaries
Do not change server/, database schema/migrations, wrangler.jsonc, secrets, retail-prices.json, print-prices.json or catalog business values. Content changes go into generator inputs/snippets or a deterministic final generation layer, not ephemeral generated pages alone. Retain metadata, canonicals, alt/source descriptions, structured data, sitemap and robots behavior. Admin templates stay outside the customer skin.

## Deliverables and acceptance
Editable Figma foundations/components, desktop/mobile home plus representative layouts for all13 page families and interaction/state annotations; route-to-template map; whole-site implementation in branch/PR; local interactive preview; before/after screenshots; exact coverage and fact/copy change report; functional regression results and build. No publication.

Checks:80-route parity, meaningful content/links and SEO preserved, policy main text unchanged, pricing/backend/config hashes unchanged, all visible customer pages receive the new system, source regeneration reproducible, navigation/keyboard/320–1440 widths, lens/filter/sample/form/quote/design fee/chat flows. Existing TypeScript, content audit, unit tests and20 local integration checks, with no production test records.

## Owner steering after tool limit
Figma MCP Starter limit blocks further canvas mutations. Owner selected local interactive design preview and branch code first; Figma page layouts will be completed later. Existing native foundations and captured photos are partial, not a completed design. Preserve this limitation in the PR and final report.
