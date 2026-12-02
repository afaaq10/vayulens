# VayuLens — Complete Open-Source AQI Intelligence Platform

Act as a senior full-stack software engineer, system architect, UI/UX designer and QA engineer. Your task is to transform the existing VayuLens starter project in the current directory into a complete, production-ready, open-source air quality intelligence platform.

## 1. Project vision

VayuLens is a free, open-source air quality intelligence platform focused primarily on India, including Jammu and Kashmir.

The objective is not to build another generic AQI dashboard. Build a genuinely useful platform that helps citizens understand pollution, compare cities, plan outdoor activities, identify pollution trends and understand the reliability of available air quality data.

The project will be publicly showcased on GitHub and published at `aqi.afaaqmajeed.com`.

Tagline: **Making India's air quality transparent, understandable and actionable.**

## 2. Mandatory constraints

- The entire project must be free to build, deploy and operate within documented free-tier limits.
- Do not introduce any paid services, subscriptions or APIs.
- Do not require credit card registration.
- Do not use paid AI APIs.
- Do not introduce unnecessary infrastructure.
- Prefer static hosting using GitHub Pages or another genuinely free static hosting solution.
- Use GitHub Actions for scheduled data collection where appropriate.
- Use static JSON files and browser caching instead of a hosted database initially.
- Never expose API keys or credentials in frontend code.
- Never access or modify files outside the current project directory.
- Do not access unrelated repositories or organisational accounts.
- Do not publish, push or deploy changes remotely without explicit approval.
- Verify current API documentation, licensing, rate limits and usage restrictions before integrating external services.
- If a feature cannot be implemented for free, document the limitation and implement a reasonable free alternative.

## 3. Inspect the existing project first

Before implementing anything:

- Examine the entire existing project structure.
- Review package.json, dependencies, source files, README and GitHub Actions workflows.
- Understand which features are already implemented.
- Identify bugs, architectural problems, security issues and incomplete features.
- Preserve existing working functionality where appropriate.
- Create an implementation plan in PLAN.md.
- Maintain a progress checklist in PROGRESS.md.
- Proceed with implementation after creating the plan. Do not stop after the planning phase.

Do not blindly rebuild the existing project from scratch.

## 4. Technology stack

Prefer the following technologies unless there is a strong technical reason to change them:

- React
- TypeScript with strict mode
- Vite
- Tailwind CSS
- TanStack React Query
- React Router
- Recharts
- Leaflet and React Leaflet
- Lucide icons
- Node.js for data processing and scheduled scripts
- Vitest
- React Testing Library
- Playwright for essential end-to-end tests
- ESLint and Prettier
- GitHub Actions
- GitHub Pages

Avoid adding dependencies for functionality that can be implemented simply and reliably using native JavaScript or browser APIs.

## 5. Data sources

Investigate and integrate appropriate free data sources:

### Open-Meteo Air Quality API

Use for:

- Current modelled pollution concentrations.
- Hourly pollution forecasts.
- PM2.5.
- PM10.
- Carbon monoxide.
- Nitrogen dioxide.
- Sulphur dioxide.
- Ozone.
- Available AQI indices.

Documentation: https://open-meteo.com/en/docs/air-quality-api

### Open-Meteo Geocoding API

Use for searching cities and resolving geographic coordinates.

Documentation: https://open-meteo.com/en/docs/geocoding-api

### CPCB / Government of India

Investigate official monitoring station data.

https://data.gov.in/resource/real-time-air-quality-index-various-locations

If an API key is required, provide an optional GitHub Actions secret-based integration.

The application must remain functional without this key. Clearly indicate when official monitoring data is unavailable.

### Historical data

Investigate free historical air quality datasets, including:

https://airquality.xkdr.org/

Only integrate datasets after verifying their availability, licensing and usage limits.

If suitable historical APIs are unavailable, implement scheduled collection of snapshots so historical data can accumulate naturally.

Never fabricate historical readings.

## 6. Core features

### A. Air quality dashboard

Implement:

- Current AQI.
- AQI category and colour.
- City and state.
- Last updated timestamp.
- Dominant pollutant, where calculable.
- Pollution trend.
- Individual pollutant concentrations with correct units.
- Data source attribution.
- Clear distinction between measured and modelled data.
- Clear indication of stale or unavailable data.
- Loading, error and empty states.

### B. Indian AQI calculation engine

Implement India's National Air Quality Index methodology based on official CPCB documentation.

Categories:

- 0–50: Good.
- 51–100: Satisfactory.
- 101–200: Moderately Polluted.
- 201–300: Poor.
- 301–400: Very Poor.
- 401–500: Severe.

Correctly handle:

- Pollutant-specific breakpoints.
- Concentration units.
- Required averaging periods.
- Minimum data availability requirements.
- Sub-index calculations.
- Maximum qualifying pollutant sub-index.
- Missing values.
- Boundary conditions.

Never treat instantaneous concentrations as valid 24-hour averages.

If Indian AQI requirements cannot be satisfied, display the available US or European AQI with its actual standard clearly labelled.

If Indian AQI is calculated from modelled concentrations, label it as an estimated Indian AQI, not an official CPCB reading.

Implement comprehensive unit tests for the calculation engine.

### C. Nationwide city search

Implement:

- Search Indian cities.
- Debounced autocomplete.
- Recent searches.
- Favourite cities using localStorage.
- Browser geolocation with explicit user permission.
- Manual location selection if permission is denied.
- Shareable city URLs.
- Default location of Srinagar.

Include major cities and locations across Jammu and Kashmir.

### D. Air quality forecasts

Implement:

- Hourly forecasts.
- Multi-day forecasts within available API limits.
- Interactive charts.
- Pollutant-specific charts.
- Forecast trends.
- Timezone-aware formatting.
- Clear separation of forecast data and historical measurements.
- AQI category thresholds on relevant charts.

### E. Outdoor activity planner

This should be a flagship feature.

Help users plan:

- Running.
- Walking.
- Cycling.
- Outdoor workouts.
- General outdoor activities.

Identify periods of comparatively lower predicted pollution over the next 24–48 hours.

Allow users to select an activity and preferred time window.

Include appropriate guidance for sensitive groups based on reputable public health sources.

Recommendations must be deterministic, transparent and evidence-based rather than generated by an LLM.

Do not guarantee that outdoor exercise is safe. Explain that forecasts are estimates and individual health circumstances matter.

### F. Interactive air quality map

Build an interactive India map using Leaflet.

Include:

- Colour-coded city markers.
- AQI values.
- Monitoring station markers when official data is available.
- City selection through map interactions.
- AQI category legend.
- Pollutant filters where practical.
- Data source and timestamp.
- Mobile-friendly interactions.

Follow map tile provider usage policies and attribution requirements.

Do not generate misleading street-level pollution estimates from coarse-resolution forecast models.

### G. City comparison

Allow users to compare multiple cities.

Include:

- Current AQI using comparable standards.
- PM2.5 and PM10 concentrations.
- Forecast trends.
- Relevant pollutant comparisons.
- Side-by-side charts.
- Best and worst conditions among selected cities.
- Data freshness and source indicators.

Never silently compare AQI values calculated using different standards.

### H. AQI Watchdog

Build a data reliability and transparency module.

Detect and report:

- Stale readings.
- Missing pollutants.
- Missing timestamps.
- Invalid concentrations.
- Monitoring stations that appear offline.
- Repeated identical readings.
- Unusual spikes.
- Incomplete data.
- Potential inconsistencies.

Flag these as potential data quality issues, not proof of manipulation or sensor failure.

Distinguish measured station monitoring from modelled data availability.

Display a transparent data completeness assessment with documented rules.

### I. Historical trends

Implement historical analysis using real available data.

Include:

- Last 24 hours.
- Last 7 days.
- Last 30 days.
- Longer periods when sufficient data exists.
- Average pollutant concentrations.
- Highest and lowest recorded values.
- Pollution category distribution.

Disable unavailable date ranges gracefully.

Do not populate missing historical periods with fake readings.

### J. Shareable reports

Implement:

- Shareable city-specific URLs.
- Downloadable air quality summary as PNG.
- Copyable text summary.
- Native browser share functionality where supported.
- Data source and timestamp on every report.
- VayuLens branding.

Make these reports visually suitable for sharing on LinkedIn, WhatsApp and other social platforms.

### K. Progressive Web App

Implement:

- Installable PWA.
- Application manifest.
- Appropriate icons.
- Offline application shell.
- Cached last-known data.
- Explicit offline and stale-data indicators.
- Sensible cache invalidation.

Do not represent cached data as live readings.

### L. Educational section

Create a concise learning section explaining:

- What AQI means.
- What PM2.5 and PM10 are.
- Differences between Indian, US and European AQI.
- How air quality is measured.
- Differences between forecasts and physical monitoring stations.
- Why pollution levels change throughout the day.
- How VayuLens collects and processes its data.
- Limitations of available pollution data.

Include links to authoritative sources.

## 7. UI/UX requirements

Create a distinctive, premium-quality visual design that looks like a real public-facing product rather than an AI-generated admin dashboard.

Design requirements:

- Modern, clean and minimalist.
- Professional typography.
- Strong visual hierarchy.
- Consistent spacing.
- Responsive mobile-first layouts.
- Light and dark modes.
- Accessible colour contrast.
- Consistent AQI category colours.
- Smooth but subtle animations.
- Skeleton loading states.
- Helpful empty and error states.
- Accessible keyboard navigation.
- Reusable UI components.
- Charts that remain readable on mobile.

Use AQI colours meaningfully rather than adding excessive gradients or decorative effects.

Suggested navigation:

- Overview.
- Forecast.
- Explore Map.
- Compare Cities.
- Activity Planner.
- Historical Trends.
- Data Watchdog.
- Learn.
- About.

Include a footer with data attribution, GitHub repository link, methodology, privacy information and portfolio branding.

## 8. Architecture and engineering quality

Use a clean, modular, maintainable architecture.

Organise code into logical modules such as:

- components
- features
- pages
- hooks
- services
- providers
- lib
- types
- constants
- utils
- config
- tests
- scripts

Implement:

- Separation of concerns.
- Reusable API clients.
- Provider adapters for different data sources.
- Strong TypeScript types.
- Runtime validation of external API responses.
- Centralised configuration.
- Consistent error handling.
- Request cancellation where appropriate.
- Request deduplication.
- Caching.
- Reasonable retry policies.
- Rate-limit handling.
- Graceful API failure handling.
- Lazy loading where beneficial.

Avoid overengineering and unnecessary abstraction.

## 9. Zero-cost data architecture

Design the application to minimise external API consumption.

Investigate a static data architecture using:

1. Free public air quality APIs.
2. Scheduled GitHub Actions workflows.
3. Node.js data collection and validation scripts.
4. Static JSON snapshots.
5. Static website deployment.
6. Browser caching and React Query.

Implement scheduled collection for a curated list of Indian cities within verified API limits.

Use an appropriate collection frequency based on source update intervals and API allowances.

Implement:

- Deduplication.
- Data retention policies.
- Data validation.
- Last successful collection timestamps.
- Failed collection handling.
- Bounded historical storage.
- Manual workflow execution.
- Optional secret-based CPCB integration.

Avoid indefinite repository growth and excessive deployment frequency.

Document how the architecture can remain free and what happens if free-tier limits are reached.

## 10. Security and privacy

Implement sensible security measures.

- Never expose secrets.
- Validate external inputs.
- Avoid unsafe HTML rendering.
- Do not use unnecessary tracking or analytics.
- Request geolocation permission only when needed.
- Avoid storing precise user locations remotely.
- Store user preferences locally.
- Configure GitHub Actions with least-privilege permissions.
- Review workflow dependencies.
- Audit npm dependencies.
- Document known security limitations.

## 11. Testing

Implement meaningful tests, not superficial tests created simply to increase coverage.

Prioritise:

- AQI calculations.
- Breakpoint boundaries.
- Unit conversions.
- Invalid pollutant concentrations.
- Missing readings.
- API response parsing.
- Forecast transformations.
- Activity planning logic.
- Data freshness calculations.
- Watchdog rules.
- Core user interactions.

Add end-to-end tests for critical user journeys.

Use mocked API responses for deterministic automated tests.

Where network access is available, separately verify real API integration.

Run all relevant commands:

- npm install
- npm run lint
- npm run typecheck
- npm run test
- npm run build

Run end-to-end tests where the environment supports them.

Fix errors before declaring a feature complete.

Never claim that tests passed unless they actually ran successfully.

## 12. Deployment

Prepare the project for free static deployment.

Target domain:

`aqi.afaaqmajeed.com`

Implement:

- Production build configuration.
- GitHub Pages deployment workflow.
- Custom domain setup documentation.
- HTTPS configuration instructions.
- Correct static asset paths.
- SPA routing compatible with static hosting.
- SEO metadata.
- Open Graph metadata.
- robots.txt.
- Sitemap where appropriate.
- Favicon and PWA icons.

Do not modify existing DNS records or remotely deploy without explicit approval.

## 13. Open-source documentation

Create an outstanding README.md suitable for a professional GitHub repository.

Include:

- Project overview.
- Problem statement.
- Features.
- Screenshots of the actual application, if available.
- Technology stack.
- Mermaid architecture diagram.
- Data flow diagram.
- Local installation instructions.
- Environment variable documentation.
- API documentation.
- AQI calculation methodology.
- Data sources and attribution.
- Known limitations.
- Deployment instructions.
- Free-tier cost analysis.
- Testing instructions.
- Contribution guidelines.
- Future roadmap.

Also create:

- LICENSE (MIT for original code, respecting third-party data and dependency licences).
- CONTRIBUTING.md.
- SECURITY.md.
- CHANGELOG.md.
- .env.example where needed.
- PLAN.md.
- PROGRESS.md.

## 14. Execution strategy

Work autonomously inside the current project directory.

Follow this implementation order:

Phase 1: Inspect, audit and stabilise the existing project.

Phase 2: Establish architecture, design system and API integrations.

Phase 3: Implement the dashboard, city search and AQI engine.

Phase 4: Implement forecasts, activity planner, maps and city comparison.

Phase 5: Implement scheduled data collection, historical trends and AQI Watchdog.

Phase 6: Implement reports, PWA, accessibility and SEO.

Phase 7: Complete testing, optimisation, documentation and deployment configuration.

Update PROGRESS.md after completing each phase.

Do not stop after generating scaffolding, mockups, pseudocode or a plan.

Do not leave nonfunctional buttons, placeholder features, fabricated statistics or misleading data.

When blocked by external credentials, implement a functional fallback and document what is required.

Make reasonable engineering decisions independently. Ask questions only when genuinely blocked or when an action would affect external accounts, incur costs or cause irreversible changes.

## 15. Definition of done

The project is complete when:

- The application runs locally.
- The production build succeeds.
- Core features work with real available data.
- AQI standards and data sources are correctly labelled.
- The interface is responsive, accessible and professionally designed.
- Critical logic is covered by meaningful tests.
- Deployment configuration is ready.
- Documentation is complete.
- No paid services are required.
- Known limitations are explicitly documented.
- No secrets are committed.

At the end, provide a detailed implementation report containing:

- Features completed.
- Files created or modified.
- Architecture decisions.
- APIs integrated.
- Test results.
- Build results.
- Security considerations.
- Known limitations.
- Any features blocked by unavailable data or credentials.
- Local execution instructions.
- Exact deployment steps.

The goal is to build a genuinely useful, technically impressive open-source project that people can use in real life and that demonstrates senior-level software engineering capabilities.

Begin by inspecting the existing project, creating the implementation plan and immediately proceeding with development.
