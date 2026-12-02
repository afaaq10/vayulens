import { useState, type CSSProperties, type ReactNode } from 'react';
import { DAY, HOUR, formatTime, type AirData } from '../domain.js';
import { category } from '../lib/aqi.js';
import { ACTIVITIES, activityGuidance, planHours, selectWindows, type Activity } from '../lib/planner.js';
import { freshness } from '../lib/quality.js';
import { BikeIcon, CalendarIcon, DumbbellIcon, HeartPulseIcon, RunIcon, WalkIcon, WindIcon } from '../components/Icons.js';

const ACTIVITY_ICONS: Record<Activity, ReactNode> = {
    Walking: <WalkIcon size={18} />,
    Running: <RunIcon size={18} />,
    Cycling: <BikeIcon size={18} />,
    'Outdoor workout': <DumbbellIcon size={18} />,
    'General outdoor activity': <WindIcon size={18} />,
};

const TIME_PRESETS = [
    { id: 'all', label: 'All Day (06–21)', start: 6, end: 21 },
    { id: 'morning', label: 'Morning (05–11)', start: 5, end: 11 },
    { id: 'afternoon', label: 'Afternoon (11–17)', start: 11, end: 17 },
    { id: 'evening', label: 'Evening (17–22)', start: 17, end: 22 },
    { id: 'any', label: 'Any Hour (24h)', start: 0, end: 0 },
];

export function Planner({ data, now }: { data: AirData; now: number }) {
    const [activity, setActivity] = useState<Activity>('Walking');
    const [preset, setPreset] = useState('all');
    const [start, setStart] = useState(6);
    const [end, setEnd] = useState(21);
    const [duration, setDuration] = useState(1);
    const [sensitive, setSensitive] = useState(false);

    const stale = freshness(data.fetchedAt, now) !== 'recent' || freshness(data.current.time, now) !== 'recent';
    const plans = stale ? [] : planHours(data.hourly, now, start, end, duration);
    const windows = selectWindows(plans, 3);

    const timelineHours = data.hourly.filter(r => r.time >= now && r.time < now + DAY);
    const best = windows[0];

    return (
        <div className="planner-stack">
            <section className="panel planner-hero">
                <div className="section-heading">
                    <div>
                        <p className="eyebrow">Smart scheduling</p>
                        <h2>Find the cleanest time to go outside</h2>
                    </div>
                </div>

                {/* Activity Selector */}
                <div className="planner-field">
                    <span className="field-label">1. Choose your activity</span>
                    <div className="activity-pills" role="group" aria-label="Activity">
                        {ACTIVITIES.map(a => (
                            <button
                                key={a}
                                type="button"
                                className={`activity-pill ${activity === a ? 'is-active' : ''}`}
                                aria-pressed={activity === a}
                                onClick={() => setActivity(a)}
                            >
                                {ACTIVITY_ICONS[a]}
                                <span>{a}</span>
                            </button>
                        ))}
                    </div>
                </div>

                {/* Time & Duration Row */}
                <div className="planner-options-grid">
                    <div className="planner-field">
                        <span className="field-label">2. Preferred time of day</span>
                        <div className="pill-group" role="group" aria-label="Time of day">
                            {TIME_PRESETS.map(p => (
                                <button
                                    key={p.id}
                                    type="button"
                                    className={preset === p.id ? 'is-active' : ''}
                                    aria-pressed={preset === p.id}
                                    onClick={() => { setPreset(p.id); setStart(p.start); setEnd(p.end); }}
                                >
                                    {p.label}
                                </button>
                            ))}
                            <button
                                type="button"
                                className={preset === 'custom' ? 'is-active' : ''}
                                aria-pressed={preset === 'custom'}
                                onClick={() => setPreset('custom')}
                            >
                                Custom
                            </button>
                        </div>

                        {preset === 'custom' && (
                            <div className="controls custom-time-controls">
                                <label>
                                    From (IST)
                                    <select value={start} onChange={e => setStart(Number(e.target.value))}>
                                        {Array.from({ length: 24 }, (_, i) => (
                                            <option key={i} value={i}>{String(i).padStart(2, '0')}:00</option>
                                        ))}
                                    </select>
                                </label>
                                <label>
                                    Until (IST)
                                    <select value={end} onChange={e => setEnd(Number(e.target.value))}>
                                        {Array.from({ length: 24 }, (_, i) => (
                                            <option key={i} value={i}>{String(i).padStart(2, '0')}:00</option>
                                        ))}
                                    </select>
                                </label>
                            </div>
                        )}
                    </div>

                    <div className="planner-field">
                        <span className="field-label">3. Duration</span>
                        <div className="pill-group" role="group" aria-label="Duration">
                            {[1, 2, 3].map(d => (
                                <button
                                    key={d}
                                    type="button"
                                    className={duration === d ? 'is-active' : ''}
                                    aria-pressed={duration === d}
                                    onClick={() => setDuration(d)}
                                >
                                    {d} {d === 1 ? 'hour' : 'hours'}
                                </button>
                            ))}
                        </div>
                    </div>
                </div>

                <label className="switch-row">
                    <input type="checkbox" checked={sensitive} onChange={e => setSensitive(e.target.checked)} />
                    <HeartPulseIcon size={18} />
                    <span>Show stricter guidance for sensitive groups (children, older adults, asthma/heart conditions)</span>
                </label>
            </section>

            {/* 24h Visual Strip */}
            {!stale && timelineHours.length > 0 && (
                <section className="panel timeline-strip-panel" aria-label="Next 24 hours air quality strip">
                    <div className="timeline-strip-head">
                        <strong>Next 24 hours at a glance</strong>
                        <small>Hover or tap a block to inspect · Best window highlighted</small>
                    </div>
                    <div className="hour-blocks">
                        {timelineHours.map(r => {
                            const val = r.values.us_aqi;
                            const cat = category(val);
                            const inBest = !!best && r.time >= best.time && r.time < best.end;
                            const h = new Date(r.time + 5.5 * HOUR).getUTCHours();
                            return (
                                <div
                                    key={r.time}
                                    className={`hour-block ${inBest ? 'is-best' : ''}`}
                                    title={`${formatTime(r.time)} IST: ${val === null ? 'N/A' : Math.round(val)} US AQI (${cat.label})`}
                                >
                                    <span className="hour-color" style={{ background: cat.color }} />
                                    <small className="hour-val">{val === null ? '—' : Math.round(val)}</small>
                                    <small className="hour-label">{String(h).padStart(2, '0')}h</small>
                                </div>
                            );
                        })}
                    </div>
                </section>
            )}

            {/* Recommended Windows */}
            {!windows.length ? (
                <section className="panel empty-state">
                    <CalendarIcon size={28} />
                    <h3>No matching windows</h3>
                    <p>
                        {stale
                            ? 'Forecast data is currently stale. Refresh the city data before planning.'
                            : 'No complete forecast windows match your selected hours and duration. Try choosing "Any Hour" or a shorter duration.'}
                    </p>
                </section>
            ) : (
                <div className="planner-results-grid">
                    {windows.map((p, i) => {
                        const cat = category(p.peak);
                        const isBest = i === 0;
                        return (
                            <section
                                key={p.time}
                                className={`panel plan-card ${isBest ? 'is-best-plan' : ''}`}
                                style={{ '--plan-color': cat.color } as CSSProperties}
                            >
                                <div className="plan-card-top">
                                    <span className="badge" style={isBest ? { background: cat.color, color: '#fff' } : undefined}>
                                        {isBest ? '★ Best predicted window' : `Alternative #${i + 1}`}
                                    </span>
                                    <span className="plan-cat" style={{ color: cat.color }}>{cat.label}</span>
                                </div>

                                <div className="plan-time-range">
                                    <strong>{formatTime(p.time)}</strong>
                                    <span>to {formatTime(p.end, true)} IST</span>
                                </div>

                                <div className="plan-score-row">
                                    <strong className="plan-value" style={{ color: cat.color }}>
                                        {Math.round(p.peak)}
                                    </strong>
                                    <small>peak US AQI · avg {Math.round(p.average)}</small>
                                </div>

                                <p className="plan-guidance">{activityGuidance(p.peak, sensitive, activity)}</p>
                            </section>
                        );
                    })}
                </div>
            )}

            <p className="meta">
                Ranked by lowest peak US AQI across complete {duration}-hour windows in the next 48 hours. Forecasts are estimates—follow local advisories.
            </p>
        </div>
    );
}

