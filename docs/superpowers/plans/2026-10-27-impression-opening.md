# Impression reveal plan

Spec: ../specs/2026-10-27-impression-opening-design.md. Owner supplied full visual/behavior brief and authorized autonomous implementation; new brief supersedes crane opening.

- [x] Write controller tests that fail against old click-gated implementation: auto entry,1500ms completion, no initial focus theft, skip/Escape, replay, reduced initial/change, background/pagehide and stalled-frame fallback.
- [x] Replace opening source markup, CSS/SVG and controller; remove old click/unfold/fly/particle code. Keep normal homepage progressively accessible without JavaScript.
- [x] Rebuild, run motion/account/business/generation checks, inspect320/390/768/1440 layouts, actual auto entry/skip/replay. Save preview evidence and update draft/source package.

Review focus: CSS cascade from legacy style sheets, blocked homepage when script fails, focus after auto vs deliberate replay, duplicate timers on replay, obsolete event/animation affecting chat, reduced motion on initial load, generated output determinism. No auth/backend/production changes.

Verification:29Node tests+7project assertions,500chat cases,20local integration checks,85HTML/80indexable SEO audit,protected80route contract,135assets from two complete rebuilds,TypeScript and Worker dry-run pass. Actual browser checks four widths plus automatic entry, pointer replay/skip and keyboard Tab/Escape pass.
Review: absolute1800ms deadline lost on delayed first RAF was reproduced with a virtual clock and fixed;9opening tests green. Reduced-motion replay focus fixed with a focusable hero. No further Important/Critical opening findings; visual quality/rendered timing/replay pointer checked by primary browser QA. No new minor opening findings.
Ruling: server markup keeps the overlay hidden and homepage non-inert, progressively enabling the short introduction only when the controller is ready; this prioritizes access if scripts fail. The caption uses the owner's supplied line. No production publishing.
