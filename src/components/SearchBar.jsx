import { useEffect, useMemo, useRef, useState } from 'react';
import { useDebounce } from '../hooks/useDebounce.js';
import { indianCities } from '../lib/cities.js';

const MAX_SUGGESTIONS = 8;

/**
 * Filter the city list for the current query. Prefix matches rank above
 * substring matches; everything is case-insensitive. Returns at most
 * MAX_SUGGESTIONS results.
 */
function getSuggestions(query) {
  const q = query.trim().toLowerCase();
  if (q.length < 1) return [];

  const prefix = [];
  const substring = [];
  for (const city of indianCities) {
    const lc = city.toLowerCase();
    if (lc.startsWith(q)) prefix.push(city);
    else if (lc.includes(q)) substring.push(city);
    if (prefix.length >= MAX_SUGGESTIONS) break;
  }
  return [...prefix, ...substring].slice(0, MAX_SUGGESTIONS);
}

/**
 * Debounced city search input with an auto-suggest dropdown of Indian cities.
 * - Typing filters the dropdown and (after a debounce) auto-searches.
 * - Selecting a suggestion (click / Enter) auto-fills and searches immediately.
 */
export default function SearchBar({ onSearch, onUseMyLocation }) {
  const [value, setValue] = useState('');
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const debounced = useDebounce(value, 600);
  const containerRef = useRef(null);

  const suggestions = useMemo(() => getSuggestions(value), [value]);

  // Auto-search as typing settles (free-text path; the dropdown is additive).
  useEffect(() => {
    const trimmed = debounced.trim();
    if (trimmed.length >= 2) onSearch(trimmed);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debounced]);

  // Close the dropdown when clicking outside the component.
  useEffect(() => {
    const onDocMouseDown = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocMouseDown);
    return () => document.removeEventListener('mousedown', onDocMouseDown);
  }, []);

  const select = (city) => {
    setValue(city);
    setOpen(false);
    setActiveIndex(-1);
    onSearch(city); // immediate — don't wait for the debounce
  };

  const submit = (e) => {
    e.preventDefault();
    // If a suggestion is highlighted, pick it; otherwise search the raw text.
    if (open && activeIndex >= 0 && suggestions[activeIndex]) {
      select(suggestions[activeIndex]);
      return;
    }
    const trimmed = value.trim();
    if (trimmed) {
      setOpen(false);
      onSearch(trimmed);
    }
  };

  const onKeyDown = (e) => {
    if (!open || suggestions.length === 0) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((i) => (i + 1) % suggestions.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((i) => (i <= 0 ? suggestions.length - 1 : i - 1));
    } else if (e.key === 'Escape') {
      setOpen(false);
      setActiveIndex(-1);
    }
  };

  const showDropdown = open && suggestions.length > 0;

  return (
    <div ref={containerRef} className="relative w-full">
      <form onSubmit={submit} className="flex w-full items-center gap-2">
        <div className="relative flex-1">
          <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-white/60">
            {/* search glyph */}
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="11" cy="11" r="7" />
              <path d="m21 21-4.3-4.3" strokeLinecap="round" />
            </svg>
          </span>
          <input
            type="text"
            value={value}
            onChange={(e) => {
              setValue(e.target.value);
              setOpen(true);
              setActiveIndex(-1);
            }}
            onFocus={() => setOpen(true)}
            onKeyDown={onKeyDown}
            placeholder="Search city…"
            aria-label="Search for a city"
            aria-expanded={showDropdown}
            aria-autocomplete="list"
            role="combobox"
            autoComplete="off"
            className="w-full rounded-full glass py-2.5 pl-10 pr-4 text-white placeholder-white/60
                       outline-none transition-all duration-300
                       hover:bg-white/[0.16]
                       focus:bg-white/[0.18] focus:ring-2 focus:ring-white/50 focus:shadow-lg"
          />
        </div>

        <button
          type="button"
          onClick={onUseMyLocation}
          title="Use my precise location"
          aria-label="Use my precise location"
          className="grid h-11 w-11 shrink-0 place-items-center rounded-full glass text-white
                     transition hover:bg-white/20 active:scale-95"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="12" cy="12" r="3" />
            <path d="M12 2v3M12 19v3M2 12h3M19 12h3" strokeLinecap="round" />
          </svg>
        </button>
      </form>

      {/* Auto-suggest dropdown — absolutely positioned so it floats over the
          cards below without pushing layout; animated entrance + thin scrollbar. */}
      {showDropdown && (
        <ul
          role="listbox"
          className="glass-strong animate-dropdown scrollbar-elegant absolute left-0 right-0 z-30 mt-2
                     max-h-64 overflow-auto rounded-2xl p-1.5 text-white"
        >
          {suggestions.map((city, i) => (
            <li key={city} role="option" aria-selected={i === activeIndex}>
              <button
                type="button"
                // onMouseDown (not onClick) so the selection fires before the
                // input's blur/outside-click handler can close the dropdown.
                onMouseDown={(e) => {
                  e.preventDefault();
                  select(city);
                }}
                onMouseEnter={() => setActiveIndex(i)}
                className={`flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left
                            transition-all duration-200
                            ${i === activeIndex
                              ? 'bg-white/25 translate-x-0.5'
                              : 'hover:bg-white/15'}`}
              >
                <svg
                  width="15" height="15" viewBox="0 0 24 24" fill="none"
                  stroke="currentColor" strokeWidth="2" className="shrink-0 opacity-70"
                >
                  <path d="M12 21s-6-5.7-6-10a6 6 0 1 1 12 0c0 4.3-6 10-6 10z" />
                  <circle cx="12" cy="11" r="2" />
                </svg>
                <span className="truncate">{city}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
