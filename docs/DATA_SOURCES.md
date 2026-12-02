# Data sources and methodology

Documentation reviewed 2026-12-02. Recheck terms before public operation; live runtime integration could not be verified from this restricted shell.

## Open-Meteo / CAMS

- [Air quality API](https://open-meteo.com/en/docs/air-quality-api): `/v1/air-quality`, explicit `cams_global`, current and hourly US AQI plus six pollutant concentrations. Request Unix timestamps, one past day for averaging, and five forecast days. Past model values are used for averaging only, not presented as historical measurements.
- India uses the global CAMS regional model, approximately 45 km, with native three-hour resolution and provider hourly output. Updates are approximately every 12 hours. Temporal interpolation does not create independent monitoring observations.
- [Geocoding](https://open-meteo.com/en/docs/geocoding-api): `/v1/search`, `countryCode=IN`, bounded query length and count, 350 ms debounce, cancellation, local city fallback. GeoNames attribution is included.
- [Terms](https://open-meteo.com/en/terms): free access is non-commercial; below 600 calls/minute, 5,000/hour and 10,000/day (pricing also lists 300,000/month). Data attribution uses CC BY 4.0 and credits CAMS. No credit card/API key is needed for the free public endpoints. No adverts, subscriptions or commercial promotion may be added on the assumption this free API is allowed. Reassess if the project's purpose changes.
- Curated collection: 24 cities × four runs/day = 96 HTTP air-quality requests/day. The API can weight requests by variables/time span, so HTTP count is not a guaranteed billing/quota count. Keep substantial headroom. Direct search, arbitrary locations and user-triggered refreshes add traffic. Static snapshots and one-hour local caching reduce that traffic. If limited, show cached timestamps or unavailable state; do not switch to a paid service.

## Indian AQI estimate

Primary references: [CPCB About AQI](https://airquality.cpcb.gov.in/ccr_docs/About_AQI.pdf), [IMD SOP, section 3](https://mausam.imd.gov.in/imd_latest/contents/pdf/emrc_sop.pdf). The CPCB PDF was discoverable via indexed text; the IMD reference was directly accessible.

`src/lib/aqi.ts` applies `I = I_low + (C-C_low)/(C_high-C_low) × (I_high-I_low)`. Published lower/upper intervals are stored explicitly. Application rounding convention: averages to whole µg/m³, except CO in mg/m³ and Pb in µg/m³ to one decimal; final indices to integers. This convention resolves decimal gaps in the published table and is documented rather than presented as a certified official implementation. Category boundaries are 50/100/200/300/400. CO conversion is µg/m³ ÷ 1,000.

For the global provider's six available pollutants, require 16 unique valid hourly samples in a trailing 24-hour window for 24-hour pollutants. For CO/O₃ additionally require all eight samples in the trailing 8-hour window and 16 valid hours over the last day. This is a conservative application coverage rule for the short windows. Require three qualifying pollutants including PM2.5 or PM10. Never substitute the current instantaneous concentration for a mean. Duplicate time buckets, missing values, negative and non-finite values do not count.

The largest qualifying sub-index determines the estimate. NH₃/Pb breakpoint calculations are tested but are not supplied by the global feed and do not enter the dashboard estimate. Ozone over the eight-hour 208 µg/m³ boundary is excluded because the high-band one-hour convention needs additional handling. Public severe bands lack a finite upper concentration; report `>400 · Severe`, not a fabricated exact endpoint. The available-subset estimate can understate pollution from unavailable/excluded pollutants; it is explicitly **estimated Indian AQI from modelled data**, not an official CPCB value. If minimum coverage fails, use the provider's explicitly labelled US AQI. Forecasts/planner/comparison consistently use US AQI.

## CPCB / data.gov.in

[Resource](https://data.gov.in/resource/real-time-air-quality-index-various-locations) and [GODL-India](https://data.gov.in/Godl). The platform's indexed publisher material confirms official real-time data and warns that unreviewed readings may contain errors. Dataset page direct access was unavailable, and an authenticated endpoint/quota could not be verified. Therefore the integration is **disabled by default**.

The operator must obtain a free key, verify the resource UUID from the publisher, verify account quota and dataset licence, and set `DATA_GOV_API_KEY` as an Actions secret, `DATA_GOV_RESOURCE_ID` and `DATA_GOV_TERMS_CONFIRMED=true` as variables. Do not put any of these in frontend build settings. The collector uses the fixed `https://api.data.gov.in/resource/{UUID}` host, bounds requests to four pages of 1,000 records/run, and marks truncation as partial. No rate allowance is assumed. Validate the configured quota before enabling.

Only normalized station metadata/availability and published fields are retained; no credentials or request URLs are saved. Published `pollutant_avg` fields are not assumed to be concentrations with known averaging windows, so no official overall AQI is reconstructed from them. Map station outlines are distinct from model city markers. A stale timestamp is an availability warning, not proof of an offline/failing sensor. This adapter is fixture-tested, not live credential-tested.

## Historical data

[XKDR India Air Quality API](https://airquality.xkdr.org/) was investigated. It offers an authenticated query service and bulk files, with a restricted demonstration tier. Redistribution licence and operational quota were not established sufficiently for inclusion. No demo key or external bulk history is shipped.

Instead the collector keeps only actual collected current model snapshots, deduplicated by city/model time, preserving the first record. It retains 90 days, hard-capped at 24,000 rows. Expected six-hour collection is 8,640 rows for 24 cities over 90 days. Missing runs remain missing. Sample statistics are not exposure-weighted averages. Forecast-hour arrays never become historical rows. Long ranges are disabled until the collection spans them.

## Map and health guidance

[Leaflet](https://leafletjs.com/), BSD-2-Clause, pinned 1.9.4 browser distribution with SRI. The newer beta API is not used. Loading is deferred to Explore Map. [OpenStreetMap tile policy](https://operations.osmfoundation.org/policies/tiles/): visible attribution, standard browser referrer and cache behavior, HTTPS tiles, no bulk downloading/prefetch/offline caching, zoom capped to discourage false local precision. Access is best-effort, not an SLA. The city list remains available if the library or tiles fail.

[AirNow particle pollution guidance](https://www.airnow.gov/sites/default/files/2023-03/air-quality-guide-for-particle-pollution_0.pdf) informs paraphrased US-AQI activity guidance. The deterministic planner minimizes the peak, then average AQI, then start time among complete windows. It does not predict personal risk or promise safety. Individual circumstances and local advisories take precedence.
