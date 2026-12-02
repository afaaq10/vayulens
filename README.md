# VayuLens

**Making India's air quality transparent, understandable and actionable.**

VayuLens is an open-source, non-commercial air quality intelligence application for India, including Jammu and Kashmir. It helps people interpret pollution estimates, compare cities, choose lower-pollution activity windows and inspect data reliability. Srinagar is the default location.

This is a static React application: no account, database, paid API, credit card or AI service is required. Target publication: `aqi.afaaqmajeed.com`. **This checkout has not been deployed.**

## What it does

| View | Available functionality |
| --- | --- |
| Overview | Current modelled US AQI or qualifying estimated Indian AQI, category, dominant qualifying pollutant, six concentrations, timestamp, freshness and forecast trend |
| City selection | Nationwide Indian autocomplete, 24 curated cities, Jammu/Kashmir coverage, local favourites/recents, approximate opt-in geolocation and shareable URLs |
| Forecast | Up to five days, pollutant selector, keyboard-operated chart inspection, US category thresholds and exact-value tables |
| Activity Planner | Walking/running/cycling/workouts/general activity, preferred IST windows, 1–3-hour duration, ranked alternatives and sensitive-group guidance |
| Explore Map | Lazy Leaflet map, city estimates and selection, pollutant filters, accessible city list, separately labelled optional official station metadata |
| Compare Cities | Up to four cities, consistent US AQI, PM2.5/PM10, forecast charts, source/freshness and comparable-time ranking |
| Historical Trends | Actual collected model snapshots, sample mean/min/max, category distribution, 24-hour/7-day/30-day/90-day ranges when available |
| Data Watchdog | Completeness, stale/missing/invalid data, repeated values and potential spikes, with published rules |
| Reports / PWA | PNG export, copyable/native sharing, install manifest/icons, offline shell, bounded last-known cache, light/dark/system themes |
| Learn / About | Standards, averaging methodology, model versus monitor distinctions, limitations, attribution and privacy |

No history or official observations are fabricated. The initial history is empty. Official station ingestion is optional and disabled until the operator verifies the resource, licence and account limits. No screenshots are presented as actual application captures: browser access was unavailable during implementation.

## Start locally

Requires Node.js 22 or later.

```sh
npm ci
npm run dev
```

Open the local URL printed by Vite. For production and offline behavior:

```sh
npm run build
npm run preview
```

Run `npm run lint`, `npm run typecheck` and `npm test` before changing or publishing data logic. See [testing instructions](docs/TESTING.md) for the optional Playwright harness, mobile/browser checks and verification limitations.

After building, `npm run check:build` verifies generated icons, shell assets and service-worker cache behavior without requiring a browser.

## Architecture

React 19, strict TypeScript, Vite 6, native SVG charts, hash routing, browser storage and Node.js scripts. Leaflet 1.9.4 is loaded with integrity checks only in the map view. No hosted backend is necessary. Native APIs replace extra routing/query/chart dependencies because the current scope is small and npm access was restricted. The domain/data layer stays independent of React.

```mermaid
flowchart LR
  UI[React views] --> Logic[AQI, planner, quality rules]
  UI --> Client[Validated data service]
  Client --> Static[Static JSON snapshots]
  Client --> Cache[Bounded browser cache]
  Client --> API[Open-Meteo / CAMS]
  Search[City search] --> Geo[Open-Meteo / GeoNames]
  Actions[Opt-in GitHub Actions] --> Collector[Node collector]
  Collector --> API
  Collector -. optional secret .-> Official[CPCB / data.gov.in]
  Collector --> Artifacts[Expiring rolling artifacts]
  Artifacts --> Static
  Build[Vite + PWA generator] --> Pages[Static host / GitHub Pages]
  Static --> Pages
```

Data flow: prefer a recent static city snapshot → reuse a recent validated browser cache → request the provider when necessary → normalize units/timestamps → calculate eligible estimates → render explicitly labelled values. On refresh failure, keep the last-known timestamp and show the failure. Search requests are cancelled when replaced; identical air requests share a promise. No automatic retry storm follows a 429 response.

```text
src/domain.ts           Shared types, units, city catalogue
src/lib/                AQI, planner, quality, routes
src/services/           Provider parsing, cache, request/Leaflet adapters
src/components/         Search, accessible chart, share report
src/pages/              Feature views (map/compare/history lazy-loaded)
scripts/                Collection, offline build, source checks, browser tests
tests/                  Deterministic fixtures and unit/integration tests
public/data/            Empty-by-default collection outputs
.github/workflows/      Verification, opt-in collection, manual deployment
docs/                   Methodology, deployment, verification details
```

## Data, methodology and limitations

Open-Meteo supplies regional CAMS model estimates, not CPCB monitoring measurements. Indian estimates require valid trailing averages and enough qualifying pollutants. CO is converted to mg/m³ for calculation. Open-ended severe values are shown as `>400`; insufficient coverage falls back to labelled US AQI. Forecast, comparison and activity views always use US AQI. The estimate does not certify compliance with official monitoring methodology.

See [data sources and exact calculation rules](docs/DATA_SOURCES.md), including table-precision rounding, high-ozone handling, missing NH₃/Pb, completeness requirements, primary sources, licences and quotas. Model grid precision cannot resolve street-level pollution. Lower forecast pollution is not a safety guarantee. Historical statistics describe collected samples, not continuous measured exposure.

The free Open-Meteo API is for **non-commercial use**. Data is CC BY 4.0; credit Open-Meteo and CAMS. OSM tiles have separate use and attribution policies. XKDR history was investigated but not integrated because redistribution/operational terms were not sufficiently verified. The app instead accumulates snapshots without backfilling synthetic history.

## Static collection and zero-cost operation

The collector requests 24 cities every six hours when enabled: 96 HTTP air-quality requests/day before any variable/time weighting or visitor requests. A 90-day rolling history retains first-collected snapshots, deduplicates timestamps and hard-caps storage. Failed cities keep previous valid data. Artifacts expire after seven days; each newest artifact carries the bounded history. No recurring data commits grow the repository.

Public GitHub Pages and standard public Actions can operate within free limits. Monitor artifact storage, API quotas and Pages bandwidth; no service is automatically upgraded. A scheduler outage beyond artifact retention can lose accumulated history unless exported. The requested custom domain must already be owned; the free GitHub hostname is an alternative. Full [cost boundaries and deployment steps](docs/DEPLOYMENT.md) explain this distinction.

## Configuration

No environment variables are required for local operation. `.env.example` documents public build settings. `VITE_REPOSITORY_URL` supplies the real GitHub source link; it is not guessed from the portfolio name. `VITE_BASE` is `/` for the custom domain or `/repository-name/` for project-path hosting.

Optional collector environment: `DATA_GOV_API_KEY` (server-only secret), `DATA_GOV_RESOURCE_ID` and `DATA_GOV_TERMS_CONFIRMED=true`. Scheduled operation requires repository variable `ENABLE_DATA_COLLECTION=true`; automatic publishing additionally requires `PUBLISH_SCHEDULED_DATA=true`. Leave both unset until operational approval. Never put a secret in `VITE_*`.

The app's static JSON schemas are versioned: `latest.json` contains validated model city responses; `history.json` contains actual collection rows; `status.json` records attempt/failure/last-success metadata; `official.json` contains normalized station metadata with configuration/failure status. Units are µg/m³ for the six concentrations, US AQI is dimensionless, and internal timestamps are Unix milliseconds. Provider requests use Unix seconds and are converted at the boundary. `src/domain.ts` is the schema reference.

## Privacy and security

No tracking or user accounts. Preferences remain local. Geolocation only follows a button click; coordinates are rounded to two decimals before use and may appear in shared URLs. Direct API/CDN/tile providers receive normal connection metadata. [SECURITY.md](SECURITY.md) describes credentials, workflow permissions and release security gates.

## Project status and contributing

[PLAN.md](PLAN.md) records the implementation sequence and [PROGRESS.md](PROGRESS.md) records checks actually run and outstanding release verification. This folder initially contained a minimal working starter and no Git metadata; it was expanded without remote changes. See [CHANGELOG.md](CHANGELOG.md) and [CONTRIBUTING.md](CONTRIBUTING.md).

Next release work: pass real-browser and live-provider checks, complete dependency audit, verify optional official credentials, and review real collected history. Future enhancements may include locally bundled Leaflet after dependency access is restored, a certified fuller Indian AQI treatment, verified measured-history imports, and static prerendering for city-specific social previews.

MIT for original code; third-party data/dependencies retain their own terms. See [LICENSE](LICENSE).
