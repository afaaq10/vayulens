# VayuLens progress

## Baseline — 2026-12-02

- [x] Read MASTER_PROMPT.md and inspect all starter files and deployment workflow.
- [x] Confirm PLAN.md / PROGRESS.md were absent and no .git directory exists.
- [x] Run original production build successfully (Vite 6.4.6).
- [x] Attempt npm audit and dependency installation: registry access denied (EACCES); audit did not complete.
- [x] Research Open-Meteo APIs/terms, CPCB methodology, AirNow guidance, XKDR historical API, OSM tile policy and GitHub Pages limits.

## Phases

- [x] Phase 1: inspect, audit and establish plan.
- [x] Phase 2 implementation: typed domain, modular services, validated responses, bounded cache, static preference, theme and navigation.
- [x] Phase 3 implementation: overview, eligible Indian estimates/US fallback, six pollutants, nationwide search, favourites/recents, approximate geolocation and share routes.
- [x] Phase 4 implementation: interactive SVG forecasts/tables, deterministic planner, Leaflet/list fallback, comparable city views.
- [x] Phase 5 implementation: atomic collection, 90-day bounded actual snapshots, history views, Watchdog, optional official metadata adapter and opt-in scheduled workflows.
- [x] Phase 6 implementation: PNG/text/native reports, generated PWA shell/icons, responsive/keyboard affordances, dark mode and SEO metadata.
- [ ] Phase 7 release verification: local checks/documentation are complete; browser, live-provider, dependency-audit and remote workflow checks remain blocked/unexecuted.

Implementation checkmarks do not imply browser validation, official-data certification or public deployment.

## Verification log

Initial `npm run build`: passed. Initial `npm audit --json`: failed to contact registry. `npm install --save leaflet`: blocked by EACCES; no dependency added. Further results will be recorded after implementation.

### Final local results — 2026-12-02

| Check | Result |
| --- | --- |
| Existing starter build before edits | Passed |
| `npm install --offline --ignore-scripts --no-audit --no-fund --cache .npm-cache` | Passed with existing dependencies; lockfile metadata synchronized |
| `npm run lint` | Passed: strict unused checks and source/AST policy rules, not ESLint |
| `npm run typecheck` | Passed |
| `npm test` | 41/41 passed; deterministic Node unit/integration tests |
| `npm run build` | Passed, 46 modules; main JS approximately 272.45 kB / 86.98 kB gzip; lazy map/compare/history chunks |
| `npm run check:build` | 6/6 passed: generated artifacts and service-worker handler tests |
| `VITE_BASE=/vayulens/` production build and build checks | Passed; asset/manifest references use the project path |
| Local dev HTTP request | HTTP 200 at 127.0.0.1:5173 |
| Workflow YAML parsing | All three workflows parsed; repository content permissions read-only |
| `npm run test:e2e` | Did not run: optional Playwright package/browser absent; harness exits 2 |
| Browser-control preview | Failed: browser access host unavailable; no visual/screenshots claim |
| Live Open-Meteo shell request | Blocked: EACCES |
| `npm audit --json --cache .npm-cache` | Did not complete: registry endpoint inaccessible |
| Real scheduled collection / official credentials / GitHub Pages | Not executed; no credentials, repository or remote changes |

### Important implementation decisions

- Preserved React/Vite, default Srinagar, modelled US AQI and the green visual identity. No fabricated production fixtures.
- Native hash routes, SVG charts and storage avoid unnecessary dependencies. Registry denial prevented the preferred Vitest/Playwright/ESLint install; Node tests and source checks are explicit alternatives. Playwright journeys are supplied and CI-configured but unverified here.
- Indian estimate uses explicit CPCB table intervals and documented table-precision rounding. Six available model pollutants are considered. NH₃/Pb engine breakpoints are tested but not supplied by the global model. High ozone requiring a different averaging convention is excluded. Severe open-ended results display `>400`, and missing coverage falls back to labelled US AQI.
- Planner tests include IST half-hour boundaries and non-overlapping ranked alternatives. Stale forecast collections do not produce activity rankings.
- History uses actual collected current model readings only. All committed public data files are empty initial state. Official metadata adapter stays disabled pending verified resource ID, licence/quota and secret.
- Generated service-worker caches are isolated by deployment path and content version; only four known static JSON URLs are cached. External APIs and map tiles are excluded.
- Collection uses expiring artifacts instead of data commits, preserving first collected rows and last-good city responses. Scheduling and automatic publication are independently opt-in.

### Resume here: remaining Phase 7 gates

1. In a network-enabled environment, run `npm ci`, `npm audit --audit-level=high` and resolve any findings.
2. Install the optional Playwright harness/browser per docs/TESTING.md, run `npm run test:e2e`, inspect mobile/desktop captures, and verify keyboard/screen-reader behavior and contrast. Fix any observed issues.
3. Verify actual Open-Meteo/geocoding responses, CORS, Leaflet 1.9.4 CDN integrity/loading and OSM tile behavior. The built-in list fallback must remain functional on map failure.
4. Run a real collection and inspect persisted data, partial failures and repeated-run retention. If official station data is desired, verify publisher quota/schema/terms and configure the secret; live credentials were not available here.
5. Only after explicit owner approval, publish the intended personal repository and follow docs/DEPLOYMENT.md. No DNS or remote publication is authorized by this work session.

Documentation delivered: README, PLAN, this progress log, LICENSE, CONTRIBUTING, SECURITY, CHANGELOG, .env.example and docs/{DATA_SOURCES,DEPLOYMENT,TESTING}. Source changes span src/{components,pages,lib,services}, domain/hooks/bootstrap/style; scripts, tests, public assets and three GitHub workflows are added. The original MASTER_PROMPT.md is unchanged.
