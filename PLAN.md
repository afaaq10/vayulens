# VayuLens implementation plan

Baseline verified 2026-12-02: the existing React 19 / Vite 6 starter builds. There were no PLAN.md or PROGRESS.md files, no tests, and no Git metadata. Retain the starter's modelled US AQI, default Srinagar and responsive green visual identity.

1. **Inspect and stabilise:** audit source/workflows, record baseline, strict TypeScript and repeatable local checks.
2. **Architecture and data:** shared typed domain, validated Open-Meteo adapter, request deduplication, bounded local cache, static snapshot preference, theme and navigation.
3. **Overview and search:** Indian AQI engine with explicit coverage rules, US fallback, pollutants, nationwide search, favourites, recents, shareable location and deliberate geolocation.
4. **Forecast and planning:** accessible interactive charts, transparent 48-hour planner, Leaflet map with accessible list fallback, comparable city data.
5. **Collection and transparency:** bounded historical snapshots, optional server-only official feed, quality rules, real-data history, scheduled artifact storage.
6. **Sharing and offline:** text/native/PNG reports, install manifest/icons, versioned offline shell, keyboard/mobile accessibility, metadata.
7. **Verification and handoff:** deterministic unit/integration checks, browser checks where available, dependency audit attempt, complete documentation and manually enabled deployment configuration.

## Decisions and constraints

- Local-only work; no remote publication or DNS changes.
- npm registry access is denied in this execution environment. Use installed dependencies, TypeScript and Node's built-in test runner; document unavailable Vitest/Playwright/ESLint rather than claiming they ran.
- Leaflet loads only on the map view from a pinned CDN release with integrity checks; failures retain city-list functionality. No map tiles in offline cache.
- No invented severe-band concentration endpoint: where CPCB's public table is open-ended, report `>400 (Severe)` rather than fabricate a numeric sub-index.
- Historical data means snapshots actually collected by this application, explicitly modelled; never use forecast hours as measured history.
- Official data requires a secret and verified publisher terms; the default app remains fully usable without it.
- Keep dependencies and infrastructure minimal. Native hash routes, SVG charts and local storage suffice; no hosted database or AI API.

## Verification gates

Run `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`; inspect production browser flows if supported. Record results and limitations in PROGRESS.md. Source/API terms are documented with review date and links in docs/DATA_SOURCES.md.
