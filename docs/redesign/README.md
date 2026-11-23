# Lacquera v35 customer redesign review

Status: local interactive implementation, separate branch, NOT published. Main and production remain v34. Owner explicitly selected local preview/branch code first after the Figma Starter MCP quota was exhausted; Figma screen designs will be completed later.

Repository baseline: `878fcf4053c9a2513155922e4bd62c04a06d2612`.
Branch: `design/lacquera-site-redesign-20261027`.
Figma: https://www.figma.com/design/QUIg3W2tBau0v9v42ius4u

## Coverage

80 customer routes receive the new presentation and applicable copy review. The shared navigation, footer, typography, product imagery, forms and responsive layouts are covered.2 administrator routes and the old noindex cotton preview stay outside this customer redesign and are unchanged.

- product-detail: 5 routes
- collection: 10 routes
- case-detail: 8 routes
- configuration: 1 routes
- service-form: 3 routes
- policy: 3 routes
- finish-detail: 20 routes
- guide: 4 routes
- home: 1 routes
- material-detail: 5 routes
- print-detail: 7 routes
- studio-process: 2 routes
- sample-collection: 11 routes

The complete route/template/status list is `route-coverage.json`. All existing routes, important internal destinations, IDs and form field contracts were checked against v34. Product/material/finish entries now have a gallery and specification layout; archives retain filters/gallery selection; guides and policies use reading columns; configuration retains its actual steps and pricing.

## Presentation and copy

Navy and warm-white remain. Manrope provides one consistent type hierarchy, with the existing engraved vector wordmark. Photographs keep their source identity and existing disclosures. Open photographic tiles, smaller headings,4px corners, readable supporting text, opaque navigation and fewer effects replace the previous mix of oversized type, dark overlays, gradients and floating cards.

`redesign-content.json` is an exact reviewed phrase/H1 map; technical printing terms are not indiscriminately removed. `copy-review.json` records before/after main-content changes by route. Price, contact and availability facts are inherited from confirmed source data; no new clients, certifications, guarantees or lead times were added. Policy bodies are unchanged apart from descriptive page headings. Some technical uses of “impression” remain because they name an actual recessed print.

## Figma scope and limitation

New blank file created. Native foundations include brand variables,6 Manrope text styles,5 button variants and4 input states.9 discrete product photographs were imported. MCP then returned “tool call limit on the Starter plan”; whoami confirmed the account's Starter plan. Responsive page mockups and additional layout components are NOT complete. The owner approved proceeding with local interactive design and branch code, with Figma page layouts deferred. This is not described as a completed Figma redesign.

## Protected business behavior

Root price/catalog data, server APIs/auth, database migrations and production configuration match v34 hashes. USD49.99 design help is applied once. The sample kit remains free, with shipping confirmed by destination; unresolved configurations remain pending. No trial-printing promise, payment checkout or source-attribution removal was introduced. Existing temporary Silkcards construction video remains credited and distinguished from cotton manufacture.

## Verification

- 83 HTML pages,80 canonical customer URLs: unique metadata/schema, English text, valid local links and sitemap parity.
- 80 route contracts: existing form fields, anchors and internal destinations retained;9 backend/business/config files unchanged;3 policy bodies unchanged except H1s.
- Complete 7-stage content pipeline run twice in a disposable copy:131 generated text assets are byte-repeatable. Fixed an existing legacy generator assumption and accumulating head whitespace exposed by this check.
- TypeScript and Worker dry-run build pass. No deployment command without --dry-run was run.
- 21 Node tests plus7 project-flow assertions,500 chat/opening geometry/lifecycle cases and20 existing disposable-local auth/quote/chat integration checks pass.
- 16 representative routes at390/768/1440:48 browser measurements; no horizontal overflow, missing heading or missing design stylesheet. An additional8representative routes at320px pass after tightening the header. Interactive checks also confirm gallery filtering(33to4), persisted saved sample references, thumbnail switching and the pointer inspection lens; native required-field validation, saved free-kit requests with pending destination shipping, the artwork/design-help gate and exactly one49.99USD fee with cotton print pricing still pending.

## Preview

On this computer: http://127.0.0.1:8795/
From a fresh checkout: `npm ci`, local D1 migration (`npx wrangler d1 migrations apply DB --local`), then `npm run dev`. Existing dev default is8788; use an unused port. The source README explains local administrator setup; production credentials and customer records are not included.

`npm run content` rebuilds the customer site through the final `scripts/build-redesign.py` stage. It does not publish. Tests: `python3 scripts/verify-redesign.py`, `python3 scripts/verify-showroom.py`, `python3 scripts/verify-generation.py`, existing Node unit/lifecycle tests, TypeScript and local integration suite.

## Review images

![Desktop home](screenshots/home-desktop.jpg)
![Mobile home](screenshots/home-mobile.jpg)
![Cotton detail](screenshots/cotton-desktop.jpg)
![Configuration](screenshots/configure-desktop.jpg)

## Still pending

Figma responsive screen layouts and their visual validation await available MCP quota. Production rollout is explicitly not authorized. No newly invented business fact needs approval; existing stock availability, unresolved price options, sample contents and destination shipping still require project-specific studio confirmation as before. Search Console submission or Google indexing is not claimed.

## Fresh review and fixes

A fresh independent reviewer confirmed the route/legal/business checks and identified one P2: archive-dialog title contrast. It was reproduced at2.62:1 and fixed to15.17:1 on the actual dark .library-dialog. Narrow320px testing additionally reproduced header overflow; after the fix all8tested narrow pages fit. Keyboard menu Enter/Escape and panel/header alignment were checked. No Critical/Important issue remains from that review.

The initial most-capable reviewer was interrupted by a model-specific usage limit before a verdict; an available replacement supplied the completed review. No second review seat or unreported finding is claimed.

## Decisions made under the owner's autonomy instruction

- Retain the existing technical stack and functional code; use a deterministic final customer presentation/copy stage. This avoids a framework migration; a later structure change must still update the correct generator.
- Use an isolated local copy with a synthetic local baseline for diffs; GitHub synchronization uses the actual remote parent and a separate branch. The cost is an explicit tree transfer rather than git push.
- Keep the articulated crane/card/chat narrative with restrained styling, rather than replace its logic; any different opening concept remains a design iteration.
- Proceed with local interactive design after the owner approved deferring Figma screens; the cost is that Figma page specifications are not yet available for design/code comparison.
- Retain supplied business facts and legal content, changing only descriptive policy headings; unconfirmed business claims are not added.

No review minors were deferred. Production behavior and external business accuracy were outside the local read-only reviewer scope; no production deployment or customer test messages were sent.
