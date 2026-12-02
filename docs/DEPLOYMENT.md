# Free static deployment

No deployment, account, repository or DNS changes have been performed. There is no Git metadata in the supplied folder. Complete the remaining verification in PROGRESS.md before publishing.

## Local build

```sh
npm ci
npm run lint
npm run typecheck
npm test
npm run build
npm run preview
```

Serve `dist/` over HTTP(S), not `file://`. The PWA worker is generated after Vite builds and includes hashed assets and lazy routes. It never caches third-party APIs or map tiles. Local storage holds at most 12 city responses, with a one-hour reuse TTL; offline fallback keeps original timestamps. Same-origin static JSON is network-first with a five-second timeout. App-shell cache names derive from asset content; old shell versions are removed when the new worker activates after old tabs close.

## GitHub Pages at aqi.afaaqmajeed.com

After the owner explicitly approves remote publishing:

1. Create/use the intended public personal GitHub repository and push this checkout. Do not use unrelated organisation accounts. Original code is MIT; third-party data keeps its source licence.
2. In repository **Settings → Pages**, set source to **GitHub Actions**. Set an environment approval on `github-pages` if desired.
3. In Actions variables, set `VITE_BASE=/`. The workflow sets `VITE_REPOSITORY_URL` from its own repository.
4. Enable the verification workflow and require it to pass, including the audit and browser suite. Review actual screenshots.
5. Manually run **Deploy VayuLens** from the default branch. The workflow uses `npm ci`, validates code, builds `dist/`, uploads the Pages artifact and deploys. It can reuse the most recent collection artifact. No deployment occurs on ordinary push.
6. In Pages settings, set the custom domain to `aqi.afaaqmajeed.com`. Follow GitHub's displayed domain-verification instructions. At the DNS provider, create the `aqi` CNAME to `<your-GitHub-username>.github.io`. Review existing records before changing anything; do not overwrite unrelated records.
7. Wait for DNS validation/certificate provisioning, enable **Enforce HTTPS**, and verify the custom-domain link and PWA registration. Canonical URL, sitemap and social metadata already target the requested domain.

For GitHub project hosting without the custom domain, set `VITE_BASE=/repository-name/` and update the canonical/social URLs and sitemap to the actual URL. Hash routing (`#/forecast?city=srinagar`) survives static hosting without redirect rules. SEO currently describes the application, not independently indexed city pages. A future static prerender can add city-specific previews.

PowerShell path build:

```powershell
$env:VITE_BASE='/vayulens/'
npm run build
Remove-Item Env:VITE_BASE
```

## Enable scheduled collection separately

After confirming provider usage terms, set `ENABLE_DATA_COLLECTION=true`. The collection workflow runs at minute 23 every six hours or manually. It downloads the previous `air-data` artifact, performs validation/tests, collects serially, writes atomically and uploads a new artifact. There are no data commits and no accumulating Git history. History is retained inside the newest artifact.

Set `PUBLISH_SCHEDULED_DATA=true` only when automatic publication is desired and approved. This invokes the deployment workflow after a successful collection, at most four times/day. With it unset, snapshots stay in Actions artifacts until the next manual deployment.

Artifacts expire after seven days, keeping normal storage bounded. At four runs/day, at most about 28 rolling collection artifacts are retained. Monitor actual bytes in Actions billing/storage; gzip transfer and artifact compression reduce size but do not assume an unlimited quota. An interruption longer than seven days can lose the rolling history: export the latest artifact for a longer outage. Code continues to serve and direct browser requests still work when snapshots stop updating. Scheduled runs can be delayed or disabled by GitHub for inactivity.

Official station integration is optional: see DATA_SOURCES.md. Keep `DATA_GOV_API_KEY` only in Actions secrets. The app works with no key. Missing or failed official updates are labelled.

## Cost boundaries

[GitHub Pages limits](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits) include a 1 GB site size and soft 100 GB/month bandwidth allowance. Public repositories have free standard hosted Actions compute subject to GitHub policy; artifact storage and service limits still apply. [Actions billing](https://docs.github.com/en/billing/concepts/product-billing/github-actions) should be reviewed before enabling schedules, especially for private forks. Use no payment method; keep spending disabled and monitor allowances. If a quota is reached, pause the schedule and use cached/unavailable states, never upgrade automatically.

The domain itself must already be owned; domain registration/renewal is not a free service provided by this project. GitHub's free hostname works without purchasing a domain. No paid API, database, hosted AI service or credit card registration is required by the application.
