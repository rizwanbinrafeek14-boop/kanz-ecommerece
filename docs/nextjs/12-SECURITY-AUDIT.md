# Security audit (December 2026)

Twenty checks against the code, database migrations and git history. **Fixed** = changed in this round; **OK** = already in place and verified; **You** = needs a setting outside the code.

| # | Check | Result |
|---|---|---|
| 1 | Hide API keys | OK — no keys in the code; only the public Supabase URL and anon/publishable key reach the browser. The service-role key and `ANTHROPIC_API_KEY` are server-only; `.env*` files are git-ignored. |
| 2 | Purge Git secrets | OK — full history on all branches scanned (Supabase secret/publishable keys, JWTs, Anthropic, AWS, GitHub tokens, private keys): none were ever committed. Nothing to purge. |
| 3 | Use public DB key | OK — `web/supabase-env.cjs` passes `SUPABASE_API_KEY` to the browser only if it is the public key; a secret key is used on the server only. |
| 4 | Enable RLS | OK — all 58 tables have Row Level Security (0004 enables it on every early table; every later table enables its own). |
| 5 | Encrypt sensitive data | OK — Supabase encrypts the database and storage at rest and all traffic uses TLS. Customer files are in a private bucket behind short-lived signed links. No card data is stored (payments are not online yet). Passwords: see 10. |
| 6 | Enforce server-side auth | OK — every admin server action calls `requireStaff()`/`requireAdmin()` and every admin export route checks the session; public actions are sign-in/up/out, RFQ submit and quote response (needs the RFQ's secret token). |
| 7 | Lock record access | OK — RLS: customers read only their own orders, order items, invoices, payments, shipments, addresses, RFQs and profile; costs, stock, notes, analytics and import data are staff-only. |
| 8 | Block field tampering | OK — a database trigger stops anyone but an admin changing a role or active flag; checkout takes prices from the database, never from the browser; RFQ owner comes from the session; RFQ fields are length-capped. |
| 9 | Secure session cookies | **Fixed** — Supabase session cookies are now `Secure` on the https site (plus `SameSite=Lax`); the language cookie too. (Not `HttpOnly`: Supabase's browser client must read the session — its documented design.) |
| 10 | Hash passwords | OK — passwords are handled only by Supabase Auth (bcrypt); the app never stores them. 8–200 characters. |
| 11 | Rate limit login | **Fixed** — sign-in runs on the server, so Supabase saw every attempt as the server's own address. New app limiter (`web/src/lib/rate-limit.ts`): 5 failed sign-ins per email per connection and 20 per connection in 15 minutes (customer and admin separately); sign-ups 5/hour per connection; RFQs 10/hour per connection (plus the database's 5/hour per email); MCP 120/minute. |
| 12 | Add bot protection | **Fixed** (partly **You**) — honeypot field on the RFQ and registration forms plus the limits above. For a CAPTCHA on sign-up/sign-in, enable Supabase Auth's CAPTCHA (Cloudflare Turnstile or hCaptcha) with your own site key — needs your keys. |
| 13 | Parameterize queries | **Fixed** — all database access goes through the Supabase client (parameterized). The six hand-built PostgREST search filters now share one sanitizer (`web/src/lib/postgrest.ts`) that also strips quotes and backslashes. No dynamic SQL uses user input. |
| 14 | Validate all input | OK — zod schemas on server actions; route parameters checked with strict patterns (UUIDs, slugs); sign-in redirect targets limited to this site. |
| 15 | Escape user content | **Fixed** — five JSON-LD blocks did not escape `<`, so a product name from a manufacturer site containing `</script>` could have run as code. All eight now use `ldJson()` (`web/src/lib/jsonld.ts`), which escapes `< > &` and line separators. Everything else is React-escaped. |
| 16 | Restrict file uploads | OK — every bucket has a size limit and allowed types; only staff can upload to public buckets; customer files are checked by content (magic bytes) and deleted if they do not match. |
| 17 | Trim API responses | **Fixed** — the public quotation link returned internal staff fields (who quoted, owner, assignment, converted order). Migration `0027_security_hardening.sql` returns only the fields the customer's page and PDF use. |
| 18 | Add security headers | **Fixed** — added `Cross-Origin-Opener-Policy`, `X-Permitted-Cross-Domain-Policies` and `upgrade-insecure-requests`, and widened `Permissions-Policy`; CSP, HSTS, frame, MIME and referrer headers were already in place. |
| 19 | Force HTTPS | OK — every http or non-www address redirects (308) to `https://www.kanzcorner.com`, and HSTS (2 years) keeps browsers on https. |
| 20 | Scan dependencies | **Fixed** — Next.js 16.4.3 → 16.5.0 (cache-leak advisories; the WebAssembly compiler and ESLint config moved with it); minimatch, glob and cross-spawn raised to fixed versions. `npm audit`: **0 vulnerabilities**. |

To apply: run `supabase/migrations/0027_security_hardening.sql` in the Supabase SQL editor, then deploy.
