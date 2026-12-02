import { useId, useRef, useState } from 'react';
import { HOUR, LABELS, formatTime, unit, validNumber, type Reading, type Metric } from '../domain.js';
import { category } from '../lib/aqi.js';

export function Chart({ rows, metric = 'us_aqi', title = 'Hourly forecast' }: {
    rows: Reading[];
    metric?: Metric;
    title?: string;
}) {
    const [selected, setSelected] = useState(0);
    const id = useId();
    const gradId = useId();
    const svgRef = useRef<SVGSVGElement>(null);

    const values = rows.map(r => r.values[metric]).filter(validNumber);
    if (!rows.length || !values.length) {
        return <p className="empty">No forecast values available for this period.</p>;
    }

    const max = Math.max(metric === 'us_aqi' ? 100 : 1, ...values) * 1.15;
    const left = 46;
    const width = 824;
    const height = 185;
    const baseY = 205;
    const minT = rows[0].time;
    const spanT = Math.max(HOUR, rows[rows.length - 1].time - minT);

    const x = (i: number) => left + ((rows[i].time - minT) / spanT) * width;
    const y = (v: number) => baseY - (v / max) * height;

    const safeIdx = Math.min(selected, rows.length - 1);
    const focused = rows[safeIdx];
    const focusedVal = focused.values[metric];
    const focusedColor = metric === 'us_aqi' ? category(focusedVal).color : 'var(--accent)';

    let penDown = false;
    const lineSegments: string[] = [];
    const areaSegments: string[] = [];
    let segPoints: { px: number; py: number }[] = [];

    const flushArea = () => {
        if (segPoints.length >= 2) {
            const first = segPoints[0];
            const last = segPoints[segPoints.length - 1];
            const line = segPoints.map((p, idx) => `${idx === 0 ? 'M' : 'L'}${p.px.toFixed(1)},${p.py.toFixed(1)}`).join(' ');
            areaSegments.push(`${line} L${last.px.toFixed(1)},${baseY} L${first.px.toFixed(1)},${baseY} Z`);
        }
        segPoints = [];
    };

    rows.forEach((r, i) => {
        const v = r.values[metric];
        if (!validNumber(v)) {
            penDown = false;
            flushArea();
            return;
        }
        if (i > 0 && r.time - rows[i - 1].time > HOUR) {
            penDown = false;
            flushArea();
        }
        const px = x(i);
        const py = y(v);
        lineSegments.push(`${penDown ? 'L' : 'M'}${px.toFixed(1)},${py.toFixed(1)}`);
        segPoints.push({ px, py });
        penDown = true;
    });
    flushArea();

    const path = lineSegments.join(' ');

    function pickFromPointer(clientX: number) {
        const svg = svgRef.current;
        if (!svg) return;
        const rect = svg.getBoundingClientRect();
        if (!rect.width) return;
        const viewX = ((clientX - rect.left) / rect.width) * 910;
        const ratio = Math.max(0, Math.min(1, (viewX - left) / width));
        const targetTime = minT + ratio * spanT;
        let best = 0;
        let bestDist = Infinity;
        for (let i = 0; i < rows.length; i++) {
            const d = Math.abs(rows[i].time - targetTime);
            if (d < bestDist) {
                bestDist = d;
                best = i;
            }
        }
        setSelected(best);
    }

    const tickStep = Math.max(1, Math.floor(rows.length / 5));

    return (
        <div className="chart-block">
            <div className="chart-caption">
                <div className="chart-title-wrap">
                    <strong>{title}</strong>
                    <span className="chart-unit-badge">{LABELS[metric]} · {unit(metric)}</span>
                </div>
                <div className="chart-live-readout" aria-live="polite">
                    <span className="readout-time">{formatTime(focused.time)} IST</span>
                    <strong className="readout-value" style={{ color: focusedColor }}>
                        {focusedVal !== null ? (metric === 'us_aqi' ? Math.round(focusedVal) : focusedVal.toFixed(1)) : '—'}
                    </strong>
                    {metric === 'us_aqi' && validNumber(focusedVal) && (
                        <span className="readout-cat" style={{ color: focusedColor }}>{category(focusedVal).label}</span>
                    )}
                </div>
            </div>

            <svg
                ref={svgRef}
                viewBox="0 0 910 245"
                role="img"
                tabIndex={0}
                aria-labelledby={id}
                className="interactive-chart-svg"
                onPointerMove={e => pickFromPointer(e.clientX)}
                onPointerDown={e => pickFromPointer(e.clientX)}
                onKeyDown={e => {
                    if (e.key === 'ArrowRight') { e.preventDefault(); setSelected(i => Math.min(rows.length - 1, i + 1)); }
                    if (e.key === 'ArrowLeft') { e.preventDefault(); setSelected(i => Math.max(0, i - 1)); }
                    if (e.key === 'Home') { e.preventDefault(); setSelected(0); }
                    if (e.key === 'End') { e.preventDefault(); setSelected(rows.length - 1); }
                }}
            >
                <defs>
                    <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="var(--accent)" stopOpacity="0.28" />
                        <stop offset="100%" stopColor="var(--accent)" stopOpacity="0.01" />
                    </linearGradient>
                </defs>
                <title id={id}>{title}. {LABELS[metric]}. Move pointer or press left and right arrow keys to inspect hours.</title>

                {[0, 0.5, 1].map(f => (
                    <g key={f}>
                        <line x1={left} x2="870" y1={y(max * f)} y2={y(max * f)} className="grid-line" />
                        <text x="0" y={y(max * f) + 4}>{Math.round(max * f)}</text>
                    </g>
                ))}

                {metric === 'us_aqi' && [50, 100, 150, 200, 300].filter(t => t < max).map(t => (
                    <g key={t}>
                        <line x1={left} x2="870" y1={y(t)} y2={y(t)} stroke={category(t).color} strokeDasharray="5 6" opacity="0.45" />
                        <text x="876" y={y(t) + 4} className="threshold-label">{t}</text>
                    </g>
                ))}

                {areaSegments.map((d, idx) => (
                    <path key={idx} d={d} fill={`url(#${gradId})`} />
                ))}
                <path d={path} fill="none" stroke="var(--accent)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />

                {rows.filter((_, i) => i % tickStep === 0).map(r => (
                    <text key={r.time} x={x(rows.indexOf(r))} y="233" textAnchor="middle">{formatTime(r.time, true)}</text>
                ))}

                <line
                    x1={x(safeIdx)}
                    x2={x(safeIdx)}
                    y1={y(max)}
                    y2={baseY}
                    stroke={focusedColor}
                    strokeWidth="1.5"
                    strokeDasharray="3 3"
                    opacity="0.7"
                />
                {validNumber(focusedVal) && (
                    <g>
                        <circle cx={x(safeIdx)} cy={y(focusedVal)} r="10" fill={focusedColor} opacity="0.18" />
                        <circle cx={x(safeIdx)} cy={y(focusedVal)} r="5.5" fill="var(--surface)" stroke={focusedColor} strokeWidth="3" />
                    </g>
                )}
            </svg>

            <details className="chart-table-details">
                <summary>View exact values</summary>
                <div className="table-scroll">
                    <table>
                        <thead>
                            <tr>
                                <th>Time (IST)</th>
                                <th>{LABELS[metric]} ({unit(metric)})</th>
                            </tr>
                        </thead>
                        <tbody>
                            {rows.map(r => (
                                <tr key={r.time}>
                                    <td>{formatTime(r.time)}</td>
                                    <td>{r.values[metric]?.toFixed(1) ?? 'Unavailable'}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </details>
        </div>
    );
}
