# Security and privacy

Do not publish secrets, precise personal coordinates or private logs in an issue. Once this repository is published, use GitHub private vulnerability reporting if enabled. No unverified security email address is advertised.

Original source contains no API credentials. Optional data.gov.in keys belong only in GitHub Actions secrets and server-side collection environment. Never prefix secrets with `VITE_`. The collector does not log request URLs or persist raw authenticated responses. Public data is normalized before use. React escapes text; Leaflet tooltips use DOM text nodes rather than provider HTML.

Location is requested only after a user action and rounded before provider requests and URLs. Saved cities, theme and bounded caches remain local. Providers receive normal network metadata and selected coordinates/search text. Reports and shared URLs can reveal approximate selected locations. No analytics or user database is used.

Actions default to read-only repository permissions. Only deployment receives Pages write and OIDC permissions. Collection stores expiring artifacts, not source commits. Scheduling and scheduled publication are separately opt-in. Workflow actions use maintained major-version references; pin reviewed immutable SHAs before a hardened release. A dependency audit and workflow execution remain release gates; the local audit was blocked by network policy.

The map depends on an external Leaflet 1.9.4 distribution protected by SRI and standard OSM tiles. Third-party network availability and supply-chain risk remain. Offline caching excludes those hosts. Static hosting cannot provide arbitrary security response headers; a compatible host may add a tested CSP and other headers. Avoid `unsafe-eval`; never add untrusted HTML injection. GitHub Pages is not a credential-processing backend.

Cache integrity is validated, but anyone controlling local browser storage can modify their own displayed data. This application is informational and is not a medical safety system. Follow local advisories and professional medical guidance.
