# Current production source

lacqueras.com currently runs v180 (23 modules). The complete editable recovery snapshot is in [production/2026-12-12-v180](production/2026-12-12-v180/README.md). It retains the v179 complete sticker content restoration, distinct covers and navigation photo, and adds PayPal funding recovery and fixed-quotation price preservation.

102 local tests, 26 public account checks and 41 public cotton-payment checks passed; the 23 runtime hashes match deployment. Real payment capture and customer mail delivery remain unverified. Google is still disabled pending external OAuth configuration.

The original repository root TypeScript build is older than production and has not been migrated. Do not deploy it over the snapshot. This draft PR is a recovery/source handoff, not a change to the root deployment entry point. Preserve all current bindings, assets and encrypted mail key when releasing.
