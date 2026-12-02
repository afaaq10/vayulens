import { useEffect, useRef, useState } from 'react';
import { cities, type City } from '../domain.js';
import { savedCities, searchCities, writeLocal } from '../services/air.js';
import { CloseIcon, PinIcon, StarIcon } from './Icons.js';

const POPULAR_IDS = ['srinagar', 'delhi', 'mumbai', 'bengaluru', 'jammu', 'leh', 'kolkata', 'hyderabad', 'chennai'];

export function Search({ city, select }: {
    city: City;
    select: (city: City) => void;
}) {
    const [query, setQuery] = useState('');
    const [results, setResults] = useState<City[]>([]);
    const [open, setOpen] = useState(false);
    const [active, setActive] = useState(-1);
    const [status, setStatus] = useState('');
    const [locating, setLocating] = useState(false);
    const [favorites, setFavorites] = useState(() => savedCities('favorites'));
    const [recents, setRecents] = useState(() => savedCities('recents'));
    const root = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (!query.trim()) {
            setResults([]);
            setStatus('');
            return;
        }
        const controller = new AbortController();
        setActive(-1);
        setResults([]);
        const timer = setTimeout(() => {
            setStatus('Searching cities…');
            searchCities(query, controller.signal).then(value => {
                if (!controller.signal.aborted) {
                    setResults(value);
                    setActive(value.length ? 0 : -1);
                    setStatus(value.length ? '' : 'No matching Indian cities found. Try another spelling.');
                }
            }).catch(() => {
                if (!controller.signal.aborted) {
                    const local = cities.filter(c => `${c.name} ${c.state}`.toLowerCase().includes(query.toLowerCase()));
                    setResults(local);
                    setActive(local.length ? 0 : -1);
                    setStatus(local.length ? 'Showing matching featured cities.' : 'Nationwide search unavailable offline.');
                }
            });
        }, 280);
        return () => { clearTimeout(timer); controller.abort(); };
    }, [query]);

    const choices = query.trim()
        ? results
        : [...favorites, ...recents, ...cities]
            .filter((c, i, a) => a.findIndex(v => v.id === c.id) === i)
            .slice(0, 12);

    const choose = (c: City) => {
        select(c);
        setOpen(false);
        setQuery('');
        const next = [c, ...recents.filter(v => v.id !== c.id)].slice(0, 8);
        setRecents(next);
        writeLocal('recents', next);
    };

    const favorite = favorites.some(c => c.id === city.id);

    const toggleFavorite = () => {
        const next = favorite ? favorites.filter(c => c.id !== city.id) : [city, ...favorites].slice(0, 12);
        setFavorites(next);
        writeLocal('favorites', next);
    };

    function locate() {
        if (!navigator.geolocation) {
            setStatus('Geolocation is unavailable in this browser. Search for a city instead.');
            return;
        }
        setLocating(true);
        setStatus('Getting approximate location…');
        navigator.geolocation.getCurrentPosition(p => {
            setLocating(false);
            // Round before sending to provider or including in a share URL (~1 km).
            const lat = Number(p.coords.latitude.toFixed(2)), lon = Number(p.coords.longitude.toFixed(2));
            choose({ id: `location-${lat}-${lon}`, name: 'Your approximate location', state: 'Coordinates rounded for privacy', lat, lon });
            setStatus('Approximate location selected.');
        }, () => {
            setLocating(false);
            setStatus('Location permission denied or unavailable. Search for your city instead.');
        }, { enableHighAccuracy: false, timeout: 10000, maximumAge: 600000 });
    }

    const quickCities = [
        ...favorites,
        ...POPULAR_IDS.map(id => cities.find(c => c.id === id)).filter((c): c is City => !!c),
    ].filter((c, i, a) => a.findIndex(v => v.id === c.id) === i).slice(0, 10);

    return (
        <div
            ref={root}
            className="search-area"
            onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setOpen(false); }}
        >
            <div className="search-row">
                <div className="search-input">
                    <input
                        aria-label="Search cities"
                        role="combobox"
                        aria-expanded={open}
                        aria-controls="city-options"
                        aria-autocomplete="list"
                        aria-activedescendant={active >= 0 ? `city-${active}` : undefined}
                        placeholder="Search any Indian city (e.g. Srinagar, Delhi, Mumbai)…"
                        value={query}
                        onFocus={() => setOpen(true)}
                        onChange={e => { setQuery(e.target.value); setOpen(true); }}
                        onKeyDown={e => {
                            if (e.key === 'Escape') setOpen(false);
                            if (e.key === 'ArrowDown') {
                                e.preventDefault();
                                setOpen(true);
                                setActive(i => Math.min(i + 1, choices.length - 1));
                            }
                            if (e.key === 'ArrowUp') {
                                e.preventDefault();
                                setActive(i => Math.max(0, i - 1));
                            }
                            if (e.key === 'Enter' && open && active >= 0 && choices[active]) {
                                e.preventDefault();
                                choose(choices[active]);
                            }
                        }}
                    />
                    {query && (
                        <button
                            type="button"
                            className="clear-search"
                            aria-label="Clear search"
                            onMouseDown={e => e.preventDefault()}
                            onClick={() => { setQuery(''); setResults([]); setStatus(''); }}
                        >
                            <CloseIcon size={15} />
                        </button>
                    )}
                </div>
                <button
                    type="button"
                    className={`icon-button fav-button ${favorite ? 'is-fav' : ''}`}
                    aria-label={favorite ? 'Remove favourite city' : 'Save favourite city'}
                    aria-pressed={favorite}
                    title={favorite ? 'Saved in favourites' : 'Save city to favourites'}
                    onClick={toggleFavorite}
                >
                    <StarIcon size={18} filled={favorite} />
                </button>
                <button type="button" className="locate-button" onClick={locate} disabled={locating}>
                    <PinIcon size={16} />
                    <span>{locating ? 'Locating…' : 'Near me'}</span>
                </button>
            </div>

            {open && choices.length > 0 && (
                <div className="search-results">
                    <p className="search-results-label">{query ? 'Matching cities' : 'Favourites, recent & featured cities'}</p>
                    <ul id="city-options" role="listbox">
                        {choices.map((c, i) => {
                            const isFav = favorites.some(f => f.id === c.id);
                            return (
                                <li
                                    key={c.id}
                                    id={`city-${i}`}
                                    role="option"
                                    aria-selected={active === i}
                                    onMouseDown={e => e.preventDefault()}
                                    onClick={() => choose(c)}
                                    className={active === i ? 'active' : ''}
                                >
                                    <span className="result-name">
                                        {isFav && <StarIcon size={13} filled className="inline-star" />}
                                        {c.name}
                                    </span>
                                    <small>{c.state}</small>
                                </li>
                            );
                        })}
                    </ul>
                </div>
            )}

            <div className="quick-cities" aria-label="Quick city switch">
                {quickCities.map(c => {
                    const isFav = favorites.some(f => f.id === c.id);
                    const isActive = c.id === city.id;
                    return (
                        <button
                            key={c.id}
                            type="button"
                            className={`quick-city-pill ${isActive ? 'active' : ''}`}
                            aria-pressed={isActive}
                            onClick={() => choose(c)}
                        >
                            {isFav && <StarIcon size={12} filled />}
                            <span>{c.name}</span>
                        </button>
                    );
                })}
            </div>

            {status && <span role="status" className="search-status">{status}</span>}
        </div>
    );
}
