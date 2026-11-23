# Crane Articulation Implementation Plan

Spec: ../specs/2026-10-27-crane-articulation-design.md. User explicitly asks for individual parts to move; no design approval question is needed for this correction. Implement inline.

- [x] Add failing math/renderer tests for seven crease matrices, relative per-part motion, fixed hinges/edge lengths, head-neck attachment and fixed overall idle camera.
- [x] Add crane-rig.js with rigid hinge matrices, parent composition, distinct pointer/idle response and neutral reduced/unfold states. Use the matrices on original-crane.js positions and normals, replacing rigid sway and old Z deformation. Update original provenance statement honestly: mesh/material retained, vertex motion intentionally corrected.
- [x] Check real WebGL compile, mouse extremes/idle/entry/replay/Skip/mobile; run existing source-generation, routing, pricing and lifecycle checks. Independent review, draft sync and source package; no publishing.

Review focus: matrix column-major convention, head parenting, normals, visible separation or self-intersection at pointer extremes, reduced-motion stillness, early unfold continuity, fallback when rig script is unavailable, preservation of RAF lifecycle.

Verification:40Node tests+7flow assertions,500chat cases,20local integration checks,85pageSEO/protected80route contracts,137assets deterministic across two rebuilds,TypeScript/Worker dry-run pass. Browser realWebGL compiles; left/right relative poses and four widths/entry/replay/Escape checked.
Review: no Critical/Important findings;20focused tests independently pass. Minor deferred: direct missing-rig module regression test absent; inspected fallback is usable. No runtime change is required for this minor.
Ruling: latest clarification requires modifying the recovered vertex motion, not retaining its byte identity; original material shader and undeformed UV mesh are retained and provenance is explicit. Matrix hinge method keeps panels rigid and normal lighting correct. No backend or production changes.
