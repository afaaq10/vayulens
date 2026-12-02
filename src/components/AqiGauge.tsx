import type { CSSProperties } from 'react';
import { AQI_LIMITS, COLORS, INDIAN_CATEGORIES, US_CATEGORIES } from '../lib/aqi.js';
import { useAnimatedNumber } from '../hooks.js';
import { AqiMoodFace } from './Icons.js';

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
    const rad = (angleDeg * Math.PI) / 180;
    return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
}

function describeArc(cx: number, cy: number, r: number, startAngle: number, endAngle: number) {
    const start = polarToCartesian(cx, cy, r, startAngle);
    const end = polarToCartesian(cx, cy, r, endAngle);
    const largeArc = endAngle - startAngle <= 180 ? '0' : '1';
    return `M ${start.x.toFixed(2)} ${start.y.toFixed(2)} A ${r} ${r} 0 ${largeArc} 1 ${end.x.toFixed(2)} ${end.y.toFixed(2)}`;
}

export function AqiGauge({ value, severe, standard, color, label, index }: {
    value: number | null;
    severe: boolean;
    standard: 'IN' | 'US';
    color: string;
    label: string;
    index: number;
}) {
    const numeric = severe ? 420 : value;
    const animated = useAnimatedNumber(numeric);
    const maxScale = standard === 'IN' ? 500 : 400;
    const clamped = numeric === null ? 0 : Math.max(0, Math.min(1, numeric / maxScale));

    // 220° arc from 160° to 380° (bottom-left to bottom-right)
    const startAngle = 160;
    const totalSpan = 220;
    const cx = 130;
    const cy = 118;
    const radius = 94;

    const bounds = AQI_LIMITS[standard];
    const names = standard === 'US' ? US_CATEGORIES : INDIAN_CATEGORIES;
    const edges = [0, ...bounds, maxScale];

    const dotAngle = startAngle + clamped * totalSpan;
    const dotPos = polarToCartesian(cx, cy, radius, dotAngle);
    const activeEnd = startAngle + Math.max(0.015, clamped) * totalSpan;

    return (
        <div className="aqi-gauge-wrap" style={{ '--aqi-color': color } as CSSProperties}>
            <svg className="aqi-gauge-svg" viewBox="0 0 260 198" role="img" aria-label={`AQI gauge: ${severe ? 'Over 400' : value === null ? 'Unavailable' : Math.round(value)} (${label})`}>
                {/* Background segmented track */}
                {names.map((name, i) => {
                    const segStart = startAngle + (Math.min(edges[i], maxScale) / maxScale) * totalSpan;
                    const segEnd = startAngle + (Math.min(edges[i + 1], maxScale) / maxScale) * totalSpan;
                    if (segEnd <= segStart) return null;
                    return (
                        <path
                            key={name}
                            d={describeArc(cx, cy, radius, segStart + 1.5, segEnd - 1.5)}
                            fill="none"
                            stroke={COLORS[i]}
                            strokeWidth="12"
                            strokeLinecap="round"
                            opacity={index === i ? 0.36 : 0.16}
                        />
                    );
                })}

                {/* Active value arc */}
                {numeric !== null && (
                    <path
                        className="gauge-active-arc"
                        d={describeArc(cx, cy, radius, startAngle, activeEnd)}
                        fill="none"
                        stroke={color}
                        strokeWidth="14"
                        strokeLinecap="round"
                    />
                )}

                {/* Indicator knob */}
                {numeric !== null && (
                    <g className="gauge-knob">
                        <circle cx={dotPos.x} cy={dotPos.y} r="9" fill="var(--surface)" stroke={color} strokeWidth="4" />
                    </g>
                )}

                {/* Scale edge labels */}
                <text x="32" y="176" className="gauge-edge-label" textAnchor="middle">0</text>
                <text x="228" y="176" className="gauge-edge-label" textAnchor="middle">{maxScale}+</text>
            </svg>

            <div className="gauge-center">
                <AqiMoodFace index={index} color={color} />
                <strong className="aqi-value" style={{ color }}>
                    {severe ? '>400' : animated === null ? '—' : animated}
                </strong>
                <span className="status-badge" style={{ '--status-color': color } as CSSProperties}>
                    {label}
                </span>
            </div>
        </div>
    );
}

