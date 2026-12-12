# Account release review and fix evidence

One independent whole-branch review was completed against f488311..fd3b765. Critical and Important findings were reproduced before the fix pass. No second reviewer or repeated review cycle was requested.

| Finding | Resolution / regression |
|---|---|
| Classic account HTML loaded static ES imports | Keep classic-compatible account script with lazy module loading; bump the actual two asset versions; parse the delivered script under its HTML-declared mode. |
| Unsafe return path, including normalized network-path references | Embed the server validator in the account client; validate the final navigation target and normalized token/Google paths. |
| Provisional Google identity surviving mailbox recovery | Proof-based password recovery removes linked Google identities, old sessions and old legacy tokens in the same guarded transaction. |
| Shared-browser cart crossing identities | Tag local ownership, post expected customer ID, recheck identity before local writeback, discard previous owner's local slot. |
| Abandoned email send exceeding provider retention | Mark uncertainty atomically when claiming the send; an expired uncertain send enters review rather than being sent again. |
| Signup committed before durable welcome event | Persist a welcome intent atomically with email/Google creation; guarded reconciliation creates the encrypted event, available to admin retry and later login. |
| Legacy token replacing a newer password | Modern recovery invalidates legacy email tokens in its transaction. |
| Discontinued cart selection impossible to remove | Validate comparison bases structurally, then validate live merged selections; only ID, selection and quote tokens determine whether an item changed. |
| Pending account lacked sign-out | Add a working Sign out action to the pending verification banner. |
| Empty All Products after migration | Exact release SQL includes the five categories and default welcome URL with INSERT OR IGNORE, preserving later owner edits. |
| Half-cent promotion rounding | Calculate the 15% saving in integer cents; $10.70 saves $1.61. |
| Cart thumbnails replaced by placeholders | Use the selected sticker material image and preserve validated same-site public product images. |
| Standard payment notices omitted saved saving | Include goods, saved saving and shipping in standard notices; additional balances do not subtract the saving again. |

Verification: 85 local tests pass. These include the actual complete checkout HTML/script submitting to the actual checkout engine, signed RS256 Google callbacks, interrupted/concurrent welcome reconciliation, cart isolation, the exact additive seed migration, 210 preserved cotton combinations, all compatible sticker selections and existing order/dispatch regression tests. Real email/provider settlement and authenticated production browser validation remain distinct checks.

Cloudflare compatibility: uploaded an isolated temporary Worker with only the exact bcrypt/password modules, no production bindings. Both synthetic hash/verify requests returned 200 and ok=true with cost 12. CPU configuration accepted 30000ms on the existing account. workers.dev was unreachable from the local network, so the test used one exact random temporary route after confirming it was a 404; that route and Worker were deleted and the route list returned to its empty baseline. No accounts, messages, orders or payments were created by this check. Do not interpret Cloudflare Date.now's reported zero elapsed wall time as a CPU benchmark.

Declined live checks remain open: owner Google consent/configuration, real recipient delivery and provider settlement. No configuration is declared complete when credentials are missing.

Post-publication v177: an authenticated Settings visit exposed SQLite compound SELECT ordering that anonymous boundary tests could not exercise. Wrapped the UNION in an outer SELECT; exact generated SQL is covered with empty and mixed outbox/intent SQLite fixtures (87 tests total). The same read-only query succeeds on D1 and the refreshed authenticated page no longer reports an error. No mail, order or payment was created.
