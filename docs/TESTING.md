# Verification

Node.js 22+ is required. The lockfile contains the installed React/Vite toolchain.

```sh
npm ci
npm run lint
npm run typecheck
npm test
npm run build
npm run check:build
npm run preview
```

`lint` combines TypeScript unused-variable/parameter checks with a small TypeScript AST and unsafe-source policy checker. It is **not ESLint**. Tests compile shared TypeScript into ignored `.compiled/`, then run Node's built-in test runner. No external APIs are called by unit/integration tests. Synthetic fixtures are confined to `tests/` and browser request interception; they are never published as readings.

Coverage includes all eight pollutants' published AQI boundaries, CO units, missing/invalid data, 16-hour completeness, 8-hour gas windows, no-PM and insufficient-pollutant cases, duplicate/future timestamps, severe/open-ended results, provider parsing, cache/deduplication/failure fallback, planner tie-breaking and overnight IST windows, watchdog flags, station timestamps, retention, failed collection and share routes.

`check:build` separately checks generated PNG dimensions, manifest scope, every precached asset, per-deployment cache isolation, exclusion of external APIs/tiles, offline JSON fallback and offline shell navigation. These tests execute service-worker handlers in a Node VM; they do not replace real-browser PWA validation.

## Browser journeys

The optional Playwright harness is deliberately separate from application dependencies:

```sh
npm install --no-save --package-lock=false playwright
npx playwright install chromium
npm run build
npm run test:e2e
```

CI installs the browser with `--with-deps`. The harness owns a preview server on port 4174 and shuts it down afterwards. It checks city search/favourites, forecasts, activity planning, comparisons, missing history, failed-map fallback, PNG download, mobile overflow, dark mode and the actual production offline shell. Screenshots go to ignored `test-results/`. Missing Playwright exits with code 2, never a passing/skipped claim.

## Manual release checks

- Run the browser suite, inspect desktop/mobile screenshots, keyboard navigation and screen-reader announcements.
- Exercise real Open-Meteo responses and geocoding separately; confirm returned units/timestamps and CORS.
- Check Leaflet CDN integrity and OSM tiles/attribution. External map failure must preserve the city list.
- Preview production, load a city, go offline, reload, and confirm last-known/offline labels. Reconnect and refresh. Confirm updates apply after closing old tabs.
- Check root and `/repository-name/` deployments. Do not test only Vite development mode for PWA behavior.
- Verify generated PNG report, source/timestamp, text sharing and native sharing where supported.
- Check API rate-limit, null/malformed data and permission-denied paths. Geolocation must not prompt on initial load.
- Run `npm audit --audit-level=high`, address findings, then perform the final release checks again if code changes.

## This environment

See PROGRESS.md for exact executed results. npm registry and live API network requests were blocked by EACCES, and the browser-control host was unavailable. Offline `npm install` succeeded with the existing lockfile. This is not a substitute for a dependency security audit or browser validation. No application screenshots are claimed until browser rendering succeeds.
