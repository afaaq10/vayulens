import { AQI_LIMITS, COLORS, INDIAN_CATEGORIES, US_CATEGORIES } from '../lib/aqi.js';

export function AqiScale({ standard, active }: { standard: 'IN' | 'US'; active: number }) {
    const limits = AQI_LIMITS[standard];
    const names = standard === 'US' ? US_CATEGORIES : INDIAN_CATEGORIES;

    return (
        <div className="band-guide" aria-label={`${standard === 'US' ? 'US' : 'Indian CPCB'} AQI scale`}>
            <div className="band-segments">
                {names.map((name, i) => {
                    const range = `${i ? limits[i - 1] + 1 : 0}${i < limits.length ? `–${limits[i]}` : '+'}`;
                    const isCurrent = i === active;
                    return (
                        <div
                            key={name}
                            className={`band-segment ${isCurrent ? 'is-current' : ''}`}
                            aria-current={isCurrent ? 'true' : undefined}
                        >
                            <span className="band-bar" style={{ background: COLORS[i] }}>
                                {isCurrent && <i className="band-pin" aria-hidden="true" />}
                            </span>
                            <div className="band-meta">
                                <small className="band-range">{range}</small>
                                <span className="band-name">{name}</span>
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
}
