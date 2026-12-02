import { useState } from 'react';
import { formatTime, type AirData } from '../domain.js';
import { category, indianAqi } from '../lib/aqi.js';
import { freshness } from '../lib/quality.js';
import { CopyIcon, DownloadIcon, ShareIcon } from './Icons.js';

export function Report({ data, standard = 'IN' }: { data: AirData; standard?: 'IN' | 'US' }) {
    const [message, setMessage] = useState('');
    const indian = indianAqi(data.hourly, data.current.time);
    const useIndian = standard === 'IN' && indian.eligible;
    const value = useIndian ? indian.value : data.current.values.us_aqi;
    const severe = useIndian && indian.severe;
    const cat = category(severe ? 401 : value, useIndian ? 'IN' : 'US');
    const scoreText = severe ? '>400' : value === null ? 'Unavailable' : String(Math.round(value));
    const standardLabel = useIndian ? 'Estimated IN AQI (CPCB)' : 'US AQI';

    const text = `VayuLens · ${data.city.name}${data.city.state ? `, ${data.city.state}` : ''}
${standardLabel}: ${scoreText} (${cat.label})
PM2.5: ${data.current.values.pm2_5?.toFixed(1) ?? '—'} µg/m³ · PM10: ${data.current.values.pm10?.toFixed(1) ?? '—'} µg/m³
Model time: ${formatTime(data.current.time)} IST · ${freshness(data.current.time)}
Source: Open-Meteo / CAMS (CC BY 4.0). Model estimates, not official CPCB readings.
${location.href}`;

    async function png() {
        try {
            const canvas = document.createElement('canvas');
            canvas.width = 1200;
            canvas.height = 680;
            const ctx = canvas.getContext('2d');
            if (!ctx) throw Error('PNG generation unavailable.');

            ctx.fillStyle = '#0f241f';
            ctx.fillRect(0, 0, 1200, 680);

            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.roundRect(36, 36, 1128, 608, 28);
            ctx.fill();

            ctx.fillStyle = cat.color;
            ctx.beginPath();
            ctx.roundRect(36, 36, 1128, 16, [28, 28, 0, 0]);
            ctx.fill();

            ctx.fillStyle = '#0f766e';
            ctx.font = 'bold 28px system-ui, sans-serif';
            ctx.fillText('◉ VayuLens · Air Intelligence', 84, 110);

            ctx.fillStyle = '#0f241f';
            ctx.font = 'bold 58px system-ui, sans-serif';
            ctx.fillText(data.city.name, 84, 192, 680);

            if (data.city.state) {
                ctx.fillStyle = '#526861';
                ctx.font = '26px system-ui, sans-serif';
                ctx.fillText(data.city.state, 84, 234, 680);
            }

            ctx.fillStyle = cat.color;
            ctx.font = 'bold 148px system-ui, sans-serif';
            ctx.fillText(severe ? '>400' : value === null ? '—' : String(Math.round(value)), 84, 398);

            ctx.fillStyle = '#0f241f';
            ctx.font = 'bold 34px system-ui, sans-serif';
            ctx.fillText(cat.label, 84, 456, 680);

            ctx.fillStyle = '#526861';
            ctx.font = '24px system-ui, sans-serif';
            ctx.fillText(standardLabel, 84, 496, 680);

            ctx.fillStyle = '#f3f6f4';
            ctx.beginPath();
            ctx.roundRect(760, 140, 356, 356, 20);
            ctx.fill();

            const items: [string, string][] = [
                ['PM2.5', `${data.current.values.pm2_5?.toFixed(1) ?? '—'} µg/m³`],
                ['PM10', `${data.current.values.pm10?.toFixed(1) ?? '—'} µg/m³`],
                ['NO₂', `${data.current.values.nitrogen_dioxide?.toFixed(1) ?? '—'} µg/m³`],
                ['O₃', `${data.current.values.ozone?.toFixed(1) ?? '—'} µg/m³`],
            ];
            items.forEach(([k, v], idx) => {
                const y = 205 + idx * 78;
                ctx.fillStyle = '#526861';
                ctx.font = 'bold 22px system-ui, sans-serif';
                ctx.fillText(k, 796, y);
                ctx.fillStyle = '#0f241f';
                ctx.font = 'bold 30px system-ui, sans-serif';
                ctx.fillText(v, 796, y + 34);
            });

            ctx.fillStyle = '#526861';
            ctx.font = '21px system-ui, sans-serif';
            ctx.fillText(`Model time: ${formatTime(data.current.time)} IST · Open-Meteo / CAMS (CC BY 4.0) · Not an official CPCB reading`, 84, 575, 1032);
            ctx.fillText(location.origin + location.pathname, 84, 610, 1032);

            const blob = await new Promise<Blob>((resolve, reject) =>
                canvas.toBlob(b => (b ? resolve(b) : reject(Error('Export failed.'))), 'image/png')
            );
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `vayulens-${data.city.id}.png`;
            a.click();
            setTimeout(() => URL.revokeObjectURL(url), 1000);
            setMessage('PNG downloaded');
            setTimeout(() => setMessage(''), 2500);
        } catch {
            setMessage('PNG unavailable');
        }
    }

    return (
        <div className="report-compact">
            <button
                type="button"
                className="compact-action-btn"
                title="Copy air quality summary"
                onClick={async () => {
                    try {
                        await navigator.clipboard.writeText(text);
                        setMessage('Copied');
                        setTimeout(() => setMessage(''), 2200);
                    } catch {
                        setMessage('Copy failed');
                    }
                }}
            >
                <CopyIcon size={15} />
                <span>Copy</span>
            </button>
            <button
                type="button"
                className="compact-action-btn"
                title="Download AQI card PNG"
                aria-label="Download PNG"
                onClick={png}
            >
                <DownloadIcon size={15} />
                <span>PNG</span>
            </button>
            {typeof navigator.share === 'function' && (
                <button
                    type="button"
                    className="compact-action-btn"
                    title="Share air quality"
                    aria-label="Share"
                    onClick={async () => {
                        try {
                            await navigator.share({ title: `VayuLens · ${data.city.name}`, text, url: location.href });
                        } catch { /* cancelled */ }
                    }}
                >
                    <ShareIcon size={15} />
                    <span>Share</span>
                </button>
            )}
            {message && <span className="compact-feedback" role="status">{message}</span>}
        </div>
    );
}
