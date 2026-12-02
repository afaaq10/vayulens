import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import { payload } from '../tests/fixtures.mjs';

let chromium;
try { ({ chromium } = await import('playwright')); }
catch { console.error('Playwright is not installed. See docs/TESTING.md. Browser tests did not run.'); process.exit(2); }

const server = spawn(process.execPath, ['node_modules/vite/bin/vite.js', 'preview', '--host', '127.0.0.1', '--port', '4174', '--strictPort'], { stdio: 'pipe', windowsHide: true });
let browser;
try {
    for (let i = 0; i < 50; i++) {
        try { if ((await fetch('http://127.0.0.1:4174/')).ok) break; } catch {}
        await new Promise(r => setTimeout(r, 100));
    }
    browser = await chromium.launch({ headless: true });
    const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, serviceWorkers: 'block' });
    const errors = [];
    const page = await context.newPage();
    page.on('pageerror', e => errors.push(e.message));
    const now = Math.floor(Date.now() / 3600000) * 3600000;
    await page.route('https://air-quality-api.open-meteo.com/**', r => r.fulfill({ json: payload(now) }));
    await page.route('https://api.open-meteo.com/**', r => r.fulfill({ json: { current: { temperature_2m: 9, relative_humidity_2m: 33, wind_speed_10m: 3.6, uv_index: 0, weather_code: 2 } } }));
    await page.route('https://geocoding-api.open-meteo.com/**', r => r.fulfill({ json: { results: [{ id: 1255634, name: 'Srinagar', admin1: 'Jammu and Kashmir', latitude: 34.0837, longitude: 74.7973, country_code: 'IN' }] } }));
    await page.route('https://unpkg.com/**', r => r.abort());
    await page.route('https://tile.openstreetmap.org/**', r => r.abort());
    await page.route('**/data/latest.json', r => r.fulfill({ json: { version: 1, cities: [] } }));

    await page.goto('http://127.0.0.1:4174/');
    await page.getByRole('heading', { name: 'Srinagar', exact: true }).waitFor();
    await page.getByText('Estimated National AQI (CPCB methodology)', { exact: true }).waitFor();
    await page.getByRole('button', { name: 'Save favourite city' }).click();
    assert.equal(await page.getByRole('button', { name: 'Remove favourite city' }).getAttribute('aria-pressed'), 'true');

    await page.getByRole('combobox', { name: 'Search cities' }).fill('Jammu');
    await page.getByRole('option').filter({ has: page.locator('span').filter({ hasText: /^Jammu$/ }) }).click();
    await page.getByRole('heading', { name: 'Jammu', exact: true }).waitFor();
    assert.match(page.url(), /city=jammu/);

    await page.getByRole('button', { name: /PM2\.5/ }).first().click();
    await page.getByText('View exact values').click();
    assert.ok(await page.locator('tbody tr').count() > 20);

    await page.getByRole('navigation', { name: 'Main navigation' }).getByRole('link', { name: 'Plan Day' }).click();
    await page.getByRole('button', { name: 'Running' }).click();
    await page.getByLabel(/Show stricter guidance for sensitive groups/).check();
    await page.getByText(/Best predicted window/).waitFor();

    await page.getByRole('navigation', { name: 'Main navigation' }).getByRole('link', { name: 'Compare' }).click();
    await page.getByRole('heading', { name: 'Delhi', exact: true }).waitFor();

    await page.getByRole('navigation', { name: 'Main navigation' }).getByRole('link', { name: 'Explore Map' }).click();
    await page.getByText(/Interactive map unavailable/).waitFor();
    await page.getByRole('button', { name: /Srinagar/ }).first().click();
    await page.getByRole('heading', { name: 'Srinagar', exact: true }).waitFor();

    const download = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Download PNG' }).click();
    assert.match((await download).suggestedFilename(), /\.png$/);

    await mkdir('test-results', { recursive: true });
    await page.screenshot({ path: 'test-results/desktop.png', fullPage: true });

    await page.setViewportSize({ width: 390, height: 844 });
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth));
    await page.getByRole('navigation', { name: 'Mobile navigation' }).getByRole('link', { name: 'Guide' }).click();
    await page.getByRole('heading', { name: /Understanding AQI/ }).waitFor();
    await page.getByRole('button', { name: /theme/i }).click();
    await page.screenshot({ path: 'test-results/mobile-theme.png', fullPage: true });

    assert.deepEqual(errors, []);
    await context.close();

    const offline = await browser.newContext();
    const offlinePage = await offline.newPage();
    await offlinePage.route('https://air-quality-api.open-meteo.com/**', r => r.abort());
    await offlinePage.goto('http://127.0.0.1:4174/#/learn?city=srinagar');
    await offlinePage.evaluate(() => navigator.serviceWorker.ready);
    await offlinePage.reload();
    await offline.setOffline(true);
    await offlinePage.reload();
    await offlinePage.getByRole('heading', { name: /Understanding AQI/ }).waitFor();
    await offlinePage.getByText(/You’re offline/).waitFor();
    await offline.close();

    console.log('Browser journeys passed: dashboard/search/favourite, interactive chart, planner, auto-compare, map leaderboard fallback, PNG, responsive/theme, offline shell.');
} finally {
    await browser?.close();
    server.kill();
}
