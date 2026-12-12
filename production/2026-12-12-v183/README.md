# Lacquera sticker guides and FAQ

On December 12, 2026, v182 added a guide library, twelve articles, 120 distinct English question and answer pairs, links from 20 catalog pages and related help routes, expanded sitemaps and updated text summaries. Four of the eight quick answers are also featured in the site FAQ. Product and commercial logic stays in v181. The pricing summaries use the same starting totals displayed by the English catalog.

v183 redirects missing English regional guide and FAQ URLs to the global pages. The fallback applies only to GET and HEAD when a matching original route returns 404. Existing regional pages retain their original routing.

v184 serves the square sticker previews at 384 and 896 pixels on the guide hub and QR article. The original product image is unchanged. See evidence/responsive.json for byte counts and hashes.

v185 uses the 384-pixel square label thumbnail on related reading cards throughout the new guide library.

Use Node 24 and npm run build:production on the draft branch. Build the v181 base before this overlay. In the local handoff workspace run node outputs/lacquera-image-library/build.mjs followed by node outputs/lacquera-search/build.mjs. The final entry is dist/lacquera-v185/modules/guide-entry.mjs. Keep all previous assets and bindings. The publication files record all four release IDs. The earlier root deploy command still uses the legacy build and must not be used to publish this version.

The English articles are static server-rendered HTML. The source template comes from the existing artwork setup guide. Test the header and footer, canonical addresses, link targets, product offers, prices and title tags when changing that template or the sticker catalog. No Search Console submission, ranking, indexing or inclusion in generated answers is implied by these checks.
