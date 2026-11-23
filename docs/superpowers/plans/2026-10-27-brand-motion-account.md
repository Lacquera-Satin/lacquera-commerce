# Brand, opening and account preview implementation

Spec: ../specs/2026-10-27-brand-motion-account-design.md
Execution: owner previously requested autonomous implementation in local preview / draft PR; account UI-only choice confirmed.

- [x] Refine shared customer CSS: matched visible logo height, translucent header, editorial display titles and navy footer. Check 320/390/768/1440 layouts and menu contrast.
- [x] Add failing opening timing/lifecycle assertion; strengthen pointer panel response, shorten the existing cancellable morph and docking. Run fold/lifecycle/motion tests and browser pointer/entry/replay checks.
- [x] Add preview-only login/dashboard with isolated session marker, validated email format (not stored), tabs, saved reference display, demo detail editing and sign-out. Test safe reference parsing and session access; browser check all states. Generate from correct source stage; add shared account entry.
- [x] Rebuild twice, run existing business/route/SEO checks, typecheck and dry-run build. Review diff, screenshots, draft branch sync and updated source package. No production mutation.

Review focus: reduced motion/skip release, replay after flight, moved dock destination, mobile header overflow, account preview misrepresented as authentication, malicious stored reference IDs, clear-account versus saved gallery data, navigation regenerated consistently.

Review: one Important missing-script submission fallback reproduced and fixed with disabled-by-default fieldsets plus noscript explanation; full affected suite green. Deferred minor: inherited Contact Open Graph/Twitter descriptions on two noindex UI preview pages. Browser compositor appearance/timing checked by primary agent; real auth/history deliberately deferred by owner.
Ruling: keep the existing calm photographic layout and add selected serif titles/navy footer rather than restore the oversized overlay hero; reversible visual choice for owner review. Account is a clear UI preview with session-only data, as explicitly chosen by owner. No backend or production changes.
