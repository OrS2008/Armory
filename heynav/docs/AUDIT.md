# HeyNav audit — 29.11.2026

What was checked, what was fixed, how it was verified, and what is still open.
Every "verified" below means an automated test that ran and passed; nothing is marked done
on the strength of a button existing.

## Architecture (unchanged)

- One Cloudflare Worker (`src/index.ts`): serves the page, the API and the static files.
- Client: one page (`src/page.ts`, plain JS + MapLibre), Hebrew/English (`src/i18n.ts`), RTL.
- Storage: Cloudflare KV `REPORTS` (reports, fuel prices, accounts, sessions, shared drives,
  traffic-light tiles, company price lists). Rate limits: `RL_API`, `RL_REPORT`.
- Providers: OSRM and Valhalla (routes), Photon and Nominatim (search, OSM nearby), TomTom
  (traffic, lanes, limits, addresses, nearby — key stays on the server), Overpass (fuel
  stations, traffic lights), OpenFreeMap (map tiles), Gmail SMTP (account codes), the fuel
  companies' public price pages (daily Cron).
- Android app: a WebView shell around the same page (`android/`).

## Inventory

| Area | Screens / endpoints | Status | Verified by |
|---|---|---|---|
| Map, search | `#search`, `/api/search` | Working | e2e, e2e-audit, e2e-places |
| Voice search | mic in `#sf` | Working where the browser offers speech recognition; each failure explained | e2e-audit (fake recognizer) |
| Nearby (16 categories) | `#cats`, `#nearsheet`, `/api/near` | Working (OSM path verified live; TomTom path verified only after deploy) | near.test, e2e-audit |
| Route preview | `#preview`, `/api/route` | Working; alternatives, leave/arrive later | e2e, e2e-settings |
| Route preferences | settings + preview "route preferences" | Reach the router; re-plan on change; warning if not applied | avoid-reports.test, live.test, e2e-settings |
| Navigation | `#banner`, `#navbar`, guidance, reroute | Working; GPS lost / offline / reroute failed states | e2e-drive, e2e-turns, e2e-navstates |
| Reports | `#repsheet`, `/api/report(s)`, vote | Working | e2e-features, avoid-reports.test |
| Fuel | `#fuelsheet`, `#pricesheet`, `/api/fuel`, `/api/prices`, `/api/price`, `/api/fuelco` | Working; company lists from Delek, Paz, Dor Alon, Sonol | fuelco.test, e2e-fuelco, e2e-turns |
| Traffic lights | `/api/signals` | Working | signals.test, e2e-signals |
| Places, logos | `#placesheet`, `/api/place`, `/api/logo` | Working | e2e-logos, prices-place.test |
| Share a drive | `#sharesheet`, `/api/trip` | Working | features.test |
| Saved places | `#favsheet`, home/work/favourites | Working; rename, remove, sync without resurrection | e2e-favs |
| Settings (14) | `#setsheet` | Working; defaults, persistence, reload, effect | e2e-settings |
| Accounts | `#acctsheet`, `#profsheet`, `/api/auth/*`, `/api/me/*` | Working | accounts.test, e2e-account, e2e-audit |
| Legal | `/terms`, `/privacy` | Matches the code (see Privacy) | legal.test |

## Bugs fixed (root cause → fix)

1. **Pharmacy showed clothing, toy shops, a barber, optics** (seen live) — the request used
   TomTom's general "shop" category. → One category table; every result checked against the
   category's classification; OSM fallback by exact tag.
2. **"Voice search is not available here" for every failure** → one message per cause
   (permission, no mic, service off/unreachable, language, unsupported, insecure page).
3. **Route preferences silently ignored when Valhalla failed** → the answer lists what was
   not applied; the preview warns the driver.
4. **Changing a route preference did nothing until a new search; and there was no way to
   change it from the route preview** → "route preferences" in the preview; re-plan at once.
5. **Invalid email showed the browser's bubble, not the app's message** → `novalidate`,
   app-side validation before any request.
6. **A provider that never answered left the app "searching" forever** → 15 s timeout,
   separate offline / timeout / busy / provider-down messages.
7. **Adding a 13th favourite silently deleted the oldest** → limit 50, refused with a message.
8. **A favourite removed on one device came back from another** → union only on the first
   sign-in on a device; afterwards the account is the truth.
9. **Home/work could not be removed or renamed; favourites could not be renamed** → added.
10. **Auto theme used two rules (hour at first paint, sun later): flicker at dusk/dawn** →
    the sun rule from the first paint.
11. **Lost GPS / no internet / failing re-route were invisible while driving** → status line,
    spoken once for lost GPS (only when moving, so not at a red light).
12. **Photon fallback: total failure was cached as "fresh" for the company price lists** →
    not stored; the next visit tries again. Photon drops connections: one retry.
13. **Privacy policy**: dated the day after the audit; said "encrypted" for one-way hashes;
    said "one cookie" (there are two) → corrected; traffic lights and browser speech
    recognition disclosed.
14. **Contrast**: faint text 2.6:1, muted text 4.3:1 on grey, red/green text under 4.5:1 →
    all text colours now ≥ 4.5:1 in light and dark.

## Security findings

| Finding | Severity | Where | Exploitability | Fix | Verification | Remaining risk |
|---|---|---|---|---|---|---|
| Passwords: PBKDF2-SHA256 100k, per-user salt; codes hashed, 15 min, 5 tries | — (good) | accounts.ts | — | — | accounts.test | A secret pepper would add a layer if KV leaked (offered) |
| Sessions: random token, only its hash stored; HttpOnly, Secure, SameSite=Lax; password change/reset revokes all | — (good) | accounts.ts, index.ts | — | — | accounts.test | — |
| CSRF on account endpoints | — (good) | index.ts | Cross-site POST refused (Origin + `x-hn` header) | — | accounts.test, live check | — |
| IDOR on saved places / profile | — (good) | `/api/me/*` | No user ids in requests; the session decides | — | accounts.test, e2e-favs | — |
| Account enumeration on sign-up ("email already registered") | Low | `/api/auth/register` | Reveals that an email has an account | Not changed (common UX trade-off) | — | Can be changed to always "code sent" |
| Brute force on login | — (good) | login | Lock after 8 failures for 15 min + rate limit | — | accounts.test | — |
| XSS | — (good) | page.ts | Text set with `textContent`; strict CSP with nonce | — | code review, CSP header live | — |
| Security headers | — (good) | all responses | HSTS preload, CSP, frame-ancestors none, nosniff, no-referrer, Permissions-Policy | — | live headers | — |
| Secrets | — (good) | TomTom, Gmail | Server-side only; never in the page | — | live.test ("never sends the key") | — |
| Dependencies | — | package.json | `npm audit`: 0 vulnerabilities | — | npm audit | — |
| Logs | — (good) | console.error calls | Emails stripped in mail errors; no passwords/codes logged | — | code review | Cloudflare keeps its own request logs |

## Privacy: policy vs code

| Claim | Code | Holds |
|---|---|---|
| Reports deleted within 6 h | `reports.ts`: expired reports dropped on every read/write, cell TTL 6 h | Yes |
| Fuel price reports kept up to 21 days | `prices.ts`: older prices dropped on write, TTL 21 days | Yes |
| Shared drive deleted 30 min after the end, 4 h at most | `trips.ts` TTLs | Yes |
| IP only as a hash in rate counters, ≤ 24 h | `mailAllowed`: sha256(IP), 1 h | Yes |
| No location or trip history | No such storage anywhere | Yes |
| Deleting the account removes it | user record, codes, lock deleted; other sessions point to nothing | Yes |
| Cookies | `hn_s` (session) + `hn_lang` (language choice) | Yes — the policy said "one cookie"; corrected to name both |

## Performance (live site, phone emulation)

- First contentful paint 0.36–0.52 s; page load 1.0–1.3 s; map ready 3.2–3.5 s.
- HTML 75 KB (Brotli); MapLibre 299 KB; fonts 66 KB; map tiles/style ~1 MB (OpenFreeMap).
- Static files compressed and cached 7 days; HTML `no-store` (new builds reach phones at once).
- JS heap ~16 MB. No change needed.

## Tests

- `npx vitest run`: 143 passed, 3 skipped (live-network tests).
- Browser suites (local server): e2e, e2e-audit, e2e-settings, e2e-favs, e2e-navstates,
  e2e-fuelco, e2e-account, e2e-features, e2e-drive, e2e-turns, e2e-places, e2e-signals,
  e2e-sizes, e2e-jams-lanes, e2e-abroad — all pass. Responsive: 320, 375, 414, 768, 1024, 1440.

## Open

- TomTom nearby categories and the company price fetch can only be confirmed on the live
  site after deploy (the local Worker has no network here).
- Ten (10ten.co.il) refuses automated requests: not included, not worked around.
- Real-device checks (GPS in a real drive, real microphone, the APK) are not automated.
- Legal review by a lawyer; patent freedom-to-operate opinion (both offered earlier).
