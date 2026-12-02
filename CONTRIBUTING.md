# Contributing to VayuLens

Use Node.js 22+, run `npm ci`, then `npm run dev`. Before submitting changes run lint, typecheck, tests and production build. For UI changes run the Playwright journeys and inspect mobile/desktop layouts; instructions are in docs/TESTING.md.

Keep modelled estimates, measured station data and collected history distinct. Never fill missing readings with invented data. Every AQI must name its standard and every report must include source and timestamp. New data sources need primary-source documentation, licence, free-tier limits and runtime validation before integration.

Calculation changes need boundary, missing-data, unit and averaging-window tests. Fixtures belong in `tests/`, never production data. Keep scripts bounded and preserve last-good snapshots on failure. Do not add client API secrets, paid services, tracking, or a database without discussing the need.

Use small focused pull requests. Explain the user-visible change, methodology implications and checks actually run. Update PLAN.md/PROGRESS.md and relevant documentation. Do not claim unexecuted browser or security checks passed. No repository URL is assumed until the owner supplies/publishes one.
