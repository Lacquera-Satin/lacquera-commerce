# Cotton-first showroom release

Reference: Silkcards live homepage and cotton detail page observed on 2026-10-26. The public section sequence follows the reference: photographic hero, six product cards, construction chapter, video/case evidence, eight finish cards and materials strip, samples, design help, six use cases, ordering, studio facts, FAQ, three final paths.

Lacquera remains the sole studio brand, with English interfaces including the administrator area. Cotton Cardstock leads navigation, home product positions, material overview, configurator and footer. Four alternative substrate families share Other Materials. The existing crane opening, WebGL paper chapter, quote prices, sample selection and chat remain in use.

20 finishing pages explain process, compatible materials and artwork requirements. Finish quote links preserve the selected process and choose a compatible stock. The cotton detail includes the gallery, combinations, actual studio process, design directions, five named stock specifications, comparison, finishing and FAQs.

Photographs with Chinese print were removed from active presentation by a reviewed English-facing selection of 33 source photographs. Original source images are retained. Alternative materials without an exact photographed sample are explicitly labelled as paper design/surface references. AI illustrations in the retained draft remain labelled. No competitor reviews, certifications or offers were copied. No trial-printing promise was introduced. Retail price values were unchanged.

SEO: 79 canonical indexable routes; unique titles/descriptions; English language declarations; canonical, OG and Twitter metadata; image alt and dimensions; Organization/WebSite/WebPage/BreadcrumbList/FAQPage and quoted printing Service schema; XML sitemap and robots directives. Quote-only pages do not invent product prices, availability or ratings. Admin, API and preview routes are excluded from indexing. Search Console submission and actual Google indexing are not claimed.

Verification: complete content pipeline; 82-page content/link/English/schema audit; TypeScript and JavaScript syntax checks; existing 20 local auth/quote/chat checks; desktop/mobile browser checks for opening, paper controls, photo galleries, inspection lens, menus, responsive grids and finish-to-quote mapping. Production assets are compared after publishing.

## Homepage carousel update

The homepage now uses six photographs, starting with the supplied grey debossed
business-card photograph. Six pale dots replace the playback button and its
rectangular control background. The grey photograph fills the unchanged frame
with centered, proportional cropping, without side bars or image extension.
Slides advance every 5.5 seconds; reduced-motion,
hidden-page, offscreen and focused/hovered-control states pause automatic rotation.
Manual photograph selection remains available. The homepage announcement is at
least 44px tall and remains visible on mobile.
Slides 2, 3 and 6 use the supplied SGMS cards, white contoured wedding invitation
and diagonal embossed card on stone respectively. Slides 1, 4 and 5 retain
the grey debossed cards, gold arc and copper edge overlap. The supplied screenshot
is a placement reference only and is not published as a site image.
On narrow screens the photograph precedes the copy so the first image is visible
without scrolling.

For photograph/control-only updates, run
`python3 scripts/build-showroom.py --home-hero-only`. This updates the canonical
and five localized homepage carousels, the shared photo registry, the canonical
and four regional archives, and admin library cache versions without rebuilding
unrelated content. All six carousel images appear in the public archive and
the admin Media library's Website photography section, alongside the separate
Customer artwork section. Run `node scripts/verify-carousel.mjs` and
`python3 scripts/verify-work-library.py` for targeted checks.
No CSS or full regional rebuild is needed for photograph-only changes.
Existing hashed bundles are not refreshed by
the bundler: restore the affected page's ordered source stylesheet links before
rebundling changed CSS. Chat launcher styling belongs to
`public/chat-motion.css`, independently of the language stylesheet.

The two batches of supplied product photographs replace all six homepage grid
images: Cotton Cardstock, Cotton + Letterpress, Cotton + Foil, Cotton + Blind
Deboss, Cotton Sample Collection and Other Materials. The section's copy, links
and layout stay unchanged. Use
`python3 scripts/build-showroom.py --home-products-only` to refresh just these
images from the generator, then rebuild regions.

## Compact homepage navigation

The homepage now groups Products into Business cards, Cards & invitations,
Flyers & brochures, Stickers & labels, and Sleeves & envelopes. Each category
title reveals grouped links to existing products, materials and techniques,
alongside a relevant product photograph. Printing techniques and Design online remain direct links;
Studio & help holds supporting information. The account and sample-kit controls
are unchanged. Repeated promotional rows are omitted. This shared navigation also covers existing visitor headers on interior
and shop pages, preserving shop search and cart controls. Dedicated checkout and
order flows keep their existing headers. The language and region selector
lives in the header or mobile menu.

Product category headings change from the previous 13px to 14.3px (+10%) on
desktop and mobile. The desktop Products trigger receives the same increase;
other navigation and page typography is not globally scaled. Mobile categories
use native disclosure controls, with one group open at a time. Desktop menus
open by click, Enter, Space, or arrow keys; Escape restores the trigger's focus.
Both layouts close on outside interaction and reset at the shared 1100px
breakpoint without leaving focus in hidden navigation.

Desktop and mobile links share `HOME_PRODUCT_NAV` and `HOME_HELP_NAV` in
`scripts/site_navigation.py`. To refresh existing canonical visitor navigation:

```sh
python3 scripts/site_navigation.py
python3 scripts/bundle-css.py --refresh-home
python3 scripts/build-regions.py
python3 scripts/verify-home-navigation.py
```

The opt-in bundle refresh rebuilds the existing homepage bundle from its
ordered source stylesheets, without rebundling other pages. Navigation behavior
uses the shared versioned script. French labels use the existing
translation map. The navigation audit checks desktop/mobile parity, local
destinations and reachability of all 82 current product, material and finish
routes through at most two further content links from the navigation.

## Cotton gallery and photo archive

The cotton detail interleaves its five existing photographs with five supplied
cotton-related photographs. Use `python3 scripts/build-showroom.py
--cotton-gallery-only` and then rebuild regions.

The public `/work/` archive keeps its original references and adds the ten
traceable supplied product and carousel photographs as visual references, without asserting
their production provenance. It displays 12 per numbered page, in four desktop
columns and two on typical phones. Search, category filters, lightbox navigation
and sample selection remain available. `python3 scripts/work_library.py` refreshes
the archive and shared photo data; follow it with `python3 scripts/build-regions.py`
and `python3 scripts/verify-work-library.py`.

## FAQ and journal integration

The pending editorial sources from `lacquera-satin-crispy-couscous` are integrated
without importing that branch's older backend, dependencies or Worker configuration.
`python3 scripts/build-editorial-content.py` publishes `/faq/` with 60 questions,
`/faq.md`, `/blog/` and 13 articles, related service links, structured data and
sitemap/LLM discovery entries. The canonical visitor navigation links to FAQ and
Journal. Transactional pages and regional homepages are not rebuilt by this command.
Run `python3 scripts/verify-editorial-content.py` for content, local-link and
idempotence checks.

The two supplied archives are already represented by the original 44 questions
and 11 articles; retain their verified business edits rather than reimporting
the raw files. Additional proof/colour and QR-code guidance cites Adobe and
DENSO WAVE on the visible pages. FAQ structured answers use the same plain text
as the rendered answers, including when source links are present. Search crawler
access, source citations and discovery links are not guarantees of indexing,
AI citations or Google FAQ rich results; there is no special GEO schema.

## Shared chat bubble

The compact 62x54px, single-crane bubble is now owned by `chat-motion.css`,
not `lang.css`. Every page that already loads both `studio-chat.js` and
`chat-motion.js` loads the component stylesheet separately from archived CSS
bundles. This includes `/account/`, `/account/login/`, `/configure/` and
`/preview/cotton-letterpress/`, which do not load the regional stylesheet.
Pages without visitor chat do not gain it.

The bubble itself supports pointer/touch dragging, arrow-key movement and Home
to reset; a short click or tap still opens the existing chat window. There is
no separate drag handle or duplicate lockup. Light/dark backgrounds retain
the homepage's 450ms colour transition, disabled for reduced motion.
The dragged bubble and its window stay above sticky navigation so the close
control remains usable near the top of the viewport.
Account forms, navigation and chat message handling are unchanged.

Use `python3 scripts/build-showroom.py --chat-only` to synchronize only existing
chat consumers, followed by `python3 scripts/build-regions.py`. The scoped
refresh is idempotent and avoids the full generator. Chat CSS/JS use version 37;
language CSS uses version 9 after removing its chat rules. The CSS bundler
preserves the separate component stylesheet so future builds cannot lose it.
Run `node scripts/verify-chat-motion.mjs` for geometry, drag/tap, keyboard and
shared-asset coverage regressions.
