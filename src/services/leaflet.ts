export interface Layer {
    addTo(map: LeafletMap): Layer;
    bindTooltip(content: string | HTMLElement, options?: Record<string, unknown>): Layer;
    on(event: string, fn: () => void): Layer;
    remove(): void;
}
export interface LeafletMap {
    setView(center: [number, number], zoom: number): LeafletMap;
    remove(): void;
    invalidateSize(): void;
}
export interface Leaflet {
    map(element: HTMLElement): LeafletMap;
    tileLayer(url: string, options: Record<string, unknown>): Layer;
    circleMarker(center: [number, number], options: Record<string, unknown>): Layer;
    divIcon?: (options: { className?: string; html: string | HTMLElement; iconSize?: [number, number]; iconAnchor?: [number, number] }) => unknown;
    marker?: (center: [number, number], options?: Record<string, unknown>) => Layer;
}
declare global {
    interface Window {
        L?: Leaflet;
    }
}
let loading: Promise<Leaflet> | undefined;
export function loadLeaflet(): Promise<Leaflet> {
    if (window.L) return Promise.resolve(window.L);
    if (!loading) {
        loading = new Promise<Leaflet>((resolve, reject) => {
            const css = document.createElement('link');
            css.rel = 'stylesheet';
            css.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
            css.integrity = 'sha256-p4NxAoJBhIIN+hmNHrzRCf9tD/miZyoHS5obTRR9BMY=';
            css.crossOrigin = '';
            const script = document.createElement('script');
            script.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
            script.integrity = 'sha256-20nQCchB9co0qIjJZRGuk2/Z9VM+kNiyxNV1lvTlZBo=';
            script.crossOrigin = '';
            const timer = setTimeout(() => { script.remove(); reject(Error('Map library timed out.')); }, 12000);
            script.onload = () => { clearTimeout(timer); window.L ? resolve(window.L) : reject(Error('Map unavailable.')); };
            script.onerror = () => { clearTimeout(timer); reject(Error('Map library unavailable.')); };
            document.head.append(css, script);
        }).catch(e => { loading = undefined; throw e; });
    }
    return loading;
}
