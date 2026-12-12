# Lacquera production v181

On 12 December 2026 the product image release added 26 illustrations, each at two sizes, to the existing image service. The original 64 service files are retained. The 23 modules from the verified v180 release remain unchanged. The new entry module is entry.mjs and there are three added modules. The customer-facing gallery keeps the prior images. The NFC illustration and authentic paper samples still require product details.

Use npm run build:production at the root of this draft branch, or run node build.mjs in this folder. This reads the existing v180 generated files, verifies all 26 module hashes and 52 new image files, and assembles the incremental production build at dist/lacquera-v181. Use Node 24. No network access, credentials or deployment are required for this build.

Keep all existing assets, settings and bindings when updating production. Never deploy the additional-assets folder as a full replacement. asset-manifest.json identifies the complete 116-file supporting service. The evidence directory contains verification results and version metadata only. No private orders or login credentials belong here.

The older root deploy and build scripts still point at the legacy source. Do not use them to replace production. Before another release, fetch the live versions and content from both Workers. Rollback uses the main Worker version recorded in publication.json before rolling back the asset service.
