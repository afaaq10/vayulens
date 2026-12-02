import type { ReactNode } from 'react';

interface IconProps {
    size?: number;
    className?: string;
}

function Svg({ size = 18, className, children }: IconProps & { children: ReactNode }) {
    return (
        <svg
            width={size}
            height={size}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
            className={className}
        >
            {children}
        </svg>
    );
}

export function SearchIcon(p: IconProps) {
    return <Svg {...p}><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></Svg>;
}

export function PinIcon(p: IconProps) {
    return <Svg {...p}><path d="M12 21s-6-5.3-6-11a6 6 0 1 1 12 0c0 5.7-6 11-6 11Z" /><circle cx="12" cy="10" r="2.2" /></Svg>;
}

export function StarIcon({ filled, ...p }: IconProps & { filled?: boolean }) {
    return (
        <svg width={p.size ?? 18} height={p.size ?? 18} viewBox="0 0 24 24" fill={filled ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={p.className}>
            <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
        </svg>
    );
}

export function SunIcon(p: IconProps) {
    return <Svg {...p}><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" /></Svg>;
}

export function MoonIcon(p: IconProps) {
    return <Svg {...p}><path d="M21 12.8A9 9 0 1 1 11.2 3 7 7 0 0 0 21 12.8Z" /></Svg>;
}

export function MonitorIcon(p: IconProps) {
    return <Svg {...p}><rect x="2" y="3" width="20" height="14" rx="2" /><path d="M8 21h8M12 17v4" /></Svg>;
}

export function DashboardIcon(p: IconProps) {
    return <Svg {...p}><path d="M12 14l4-4" /><path d="M3.34 19a10 10 0 1 1 17.32 0" /></Svg>;
}

export function MapIcon(p: IconProps) {
    return <Svg {...p}><polygon points="3 6 9 3 15 6 21 3 21 18 15 21 9 18 3 21" /><line x1="9" y1="3" x2="9" y2="18" /><line x1="15" y1="6" x2="15" y2="21" /></Svg>;
}

export function CalendarIcon(p: IconProps) {
    return <Svg {...p}><circle cx="12" cy="12" r="9" /><polyline points="12 7 12 12 15.5 14" /></Svg>;
}

export function CompareIcon(p: IconProps) {
    return <Svg {...p}><line x1="18" y1="20" x2="18" y2="10" /><line x1="12" y1="20" x2="12" y2="4" /><line x1="6" y1="20" x2="6" y2="14" /></Svg>;
}

export function BookIcon(p: IconProps) {
    return <Svg {...p}><path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20" /></Svg>;
}

export function RefreshIcon(p: IconProps) {
    return <Svg {...p}><path d="M3 12a9 9 0 0 1 15-6.7L21 8" /><path d="M21 3v5h-5" /><path d="M21 12a9 9 0 0 1-15 6.7L3 16" /><path d="M3 21v-5h5" /></Svg>;
}

export function WindIcon(p: IconProps) {
    return <Svg {...p}><path d="M17.7 7.7a2.5 2.5 0 1 1 1.8 4.3H2" /><path d="M9.6 4.6A2 2 0 1 1 11 8H2" /><path d="M12.6 19.4A2 2 0 1 0 14 16H2" /></Svg>;
}

export function ShieldIcon(p: IconProps) {
    return <Svg {...p}><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" /></Svg>;
}

export function HomeWindowIcon(p: IconProps) {
    return <Svg {...p}><path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1v-9.5Z" /><path d="M9 21V12h6v9" /></Svg>;
}

export function HeartPulseIcon(p: IconProps) {
    return <Svg {...p}><path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" /></Svg>;
}

export function WalkIcon(p: IconProps) {
    return <Svg {...p}><circle cx="13" cy="4" r="2" /><path d="m10 21 2-6 3 3v3" /><path d="m7 12 3-3 3 2 4-1" /></Svg>;
}

export function RunIcon(p: IconProps) {
    return <Svg {...p}><circle cx="15" cy="4" r="2" /><path d="m4 17 5-2 3-4 4 2 3-2" /><path d="m10 15 2 6" /></Svg>;
}

export function BikeIcon(p: IconProps) {
    return <Svg {...p}><circle cx="5.5" cy="17.5" r="3.5" /><circle cx="18.5" cy="17.5" r="3.5" /><path d="M15 6a1 1 0 1 0 0-2 1 1 0 0 0 0 2Zm-3 11.5V14l-3-3 4-3 2 3h2" /></Svg>;
}

export function DumbbellIcon(p: IconProps) {
    return <Svg {...p}><path d="m6.5 6.5 11 11" /><path d="m21 21-1-1" /><path d="m3 3 1 1" /><path d="m18 22 4-4" /><path d="m2 6 4-4" /><path d="m3 10 7-7" /><path d="m14 21 7-7" /></Svg>;
}

export function ShareIcon(p: IconProps) {
    return <Svg {...p}><circle cx="18" cy="5" r="3" /><circle cx="6" cy="12" r="3" /><circle cx="18" cy="19" r="3" /><line x1="8.59" y1="13.51" x2="15.42" y2="17.49" /><line x1="15.41" y1="6.51" x2="8.59" y2="10.49" /></Svg>;
}

export function CopyIcon(p: IconProps) {
    return <Svg {...p}><rect x="9" y="9" width="13" height="13" rx="2" /><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" /></Svg>;
}

export function DownloadIcon(p: IconProps) {
    return <Svg {...p}><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><polyline points="7 10 12 15 17 10" /><line x1="12" y1="15" x2="12" y2="3" /></Svg>;
}

export function DropletIcon(p: IconProps) {
    return <Svg {...p}><path d="M12 2.7 5.7 9a6.5 6.5 0 1 0 12.6 0L12 2.7Z" /></Svg>;
}

export function ThermometerIcon(p: IconProps) {
    return <Svg {...p}><path d="M14 14.76V3.5a2 2 0 0 0-4 0v11.26a4.5 4.5 0 1 0 4 0Z" /></Svg>;
}

export function CloseIcon(p: IconProps) {
    return <Svg {...p}><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></Svg>;
}

export function TrendArrowIcon({ direction, ...p }: IconProps & { direction: 'up' | 'down' | 'flat' }) {
    if (direction === 'up') return <Svg {...p}><polyline points="22 7 13.5 15.5 8.5 10.5 2 17" /><polyline points="16 7 22 7 22 13" /></Svg>;
    if (direction === 'down') return <Svg {...p}><polyline points="22 17 13.5 8.5 8.5 13.5 2 7" /><polyline points="16 17 22 17 22 11" /></Svg>;
    return <Svg {...p}><line x1="3" y1="12" x2="21" y2="12" /><polyline points="16 7 21 12 16 17" /></Svg>;
}

/** Expressive AQI mood face inspired by AQI.in */
export function AqiMoodFace({ index, color }: { index: number; color: string }) {
    const face = index <= 0
        ? 'happy'
        : index === 1
            ? 'calm'
            : index === 2
                ? 'mild'
                : index === 3
                    ? 'masked'
                    : index >= 4
                        ? 'alert'
                        : 'neutral';
    return (
        <svg className="aqi-mood-face" viewBox="0 0 64 64" width="56" height="56" aria-hidden="true">
            <circle cx="32" cy="32" r="28" fill={color} fillOpacity="0.14" stroke={color} strokeWidth="2.5" />
            <circle cx="23" cy="25" r="2.7" fill={color} />
            <circle cx="41" cy="25" r="2.7" fill={color} />
            {face === 'happy' && <path d="M21 36c3 5 8 7 11 7s8-2 11-7" fill="none" stroke={color} strokeWidth="2.8" strokeLinecap="round" />}
            {face === 'calm' && <path d="M22 37c3.5 2.8 7 3.5 10 3.5s6.5-.7 10-3.5" fill="none" stroke={color} strokeWidth="2.8" strokeLinecap="round" />}
            {face === 'mild' && <line x1="23" y1="39" x2="41" y2="39" stroke={color} strokeWidth="2.8" strokeLinecap="round" />}
            {face === 'masked' && (
                <>
                    <rect x="20" y="32" width="24" height="14" rx="6" fill={color} fillOpacity="0.22" stroke={color} strokeWidth="2.2" />
                    <path d="M13 33l7 3M51 33l-7 3M14 42l6-1M50 42l-6-1" stroke={color} strokeWidth="1.8" strokeLinecap="round" />
                </>
            )}
            {face === 'alert' && (
                <>
                    <path d="M19 20l7 3M45 20l-7 3" stroke={color} strokeWidth="2.2" strokeLinecap="round" />
                    <rect x="19" y="32" width="26" height="15" rx="6.5" fill={color} fillOpacity="0.28" stroke={color} strokeWidth="2.4" />
                    <path d="M26 39.5h12" stroke={color} strokeWidth="2" strokeLinecap="round" />
                </>
            )}
            {face === 'neutral' && <line x1="25" y1="39" x2="39" y2="39" stroke={color} strokeWidth="2.6" strokeLinecap="round" />}
        </svg>
    );
}

