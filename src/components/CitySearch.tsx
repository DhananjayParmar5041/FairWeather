import { Loader2, Search, X } from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';
import { formatCityDisplay, searchCities, type SavedCity } from '../lib/weather';

interface CitySearchProps {
  onSelectCity: (city: SavedCity) => void;
}

export function CitySearch({ onSelectCity }: CitySearchProps) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SavedCity[]>([]);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listboxId = useId();

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setResults([]);
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);

    const timer = window.setTimeout(async () => {
      try {
        const items = await searchCities(trimmed);
        if (!cancelled) {
          setResults(items);
          setActiveIndex(items.length > 0 ? 0 : -1);
          setOpen(true);
        }
      } catch {
        if (!cancelled) {
          setResults([]);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }, 260);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [query]);

  useEffect(() => {
    function handleOutsideClick(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  function commitSelection(city: SavedCity) {
    onSelectCity(city);
    setQuery('');
    setResults([]);
    setOpen(false);
    setActiveIndex(-1);
    inputRef.current?.blur();
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (!open || results.length === 0) {
      if (e.key === 'Escape') {
        setOpen(false);
      }
      return;
    }

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % results.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) => (prev <= 0 ? results.length - 1 : prev - 1));
    } else if (e.key === 'Enter' && activeIndex >= 0 && results[activeIndex]) {
      e.preventDefault();
      commitSelection(results[activeIndex]);
    } else if (e.key === 'Escape') {
      setOpen(false);
    }
  }

  return (
    <div ref={containerRef} className="relative w-full max-w-md">
      <div className="relative flex items-center">
        <Search
          className="w-4 h-4 text-slate-400 pointer-events-none absolute left-3.5"
          aria-hidden="true"
        />
        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          onFocus={() => {
            if (results.length > 0) setOpen(true);
          }}
          onKeyDown={handleKeyDown}
          placeholder="Search city or town..."
          aria-label="Search city"
          role="combobox"
          aria-expanded={open && (results.length > 0 || loading)}
          aria-controls={listboxId}
          aria-autocomplete="list"
          className="w-full h-11 pl-10 pr-9 rounded-lg bg-white border border-slate-200 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 transition-colors"
        />
        {loading ? (
          <Loader2
            className="w-4 h-4 text-slate-400 animate-spin absolute right-3"
            aria-label="Searching"
          />
        ) : query.length > 0 ? (
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setResults([]);
              setOpen(false);
              inputRef.current?.focus();
            }}
            aria-label="Clear search"
            className="absolute right-2.5 p-1 rounded text-slate-400 hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        ) : null}
      </div>

      {open && query.trim().length >= 2 && (results.length > 0 || !loading) && (
        <div
          id={listboxId}
          role="listbox"
          className="absolute z-30 left-0 right-0 mt-1.5 bg-white border border-slate-200 rounded-lg shadow-lg overflow-hidden"
        >
          {results.length === 0 ? (
            <div className="px-4 py-3 text-sm text-slate-500">
              No cities found for &ldquo;{query.trim()}&rdquo;
            </div>
          ) : (
            <ul className="divide-y divide-slate-100">
              {results.map((city, idx) => {
                const isSelected = idx === activeIndex;
                return (
                  <li key={city.id} role="option" aria-selected={isSelected}>
                    <button
                      type="button"
                      onMouseEnter={() => setActiveIndex(idx)}
                      onClick={() => commitSelection(city)}
                      className={`w-full text-left px-4 py-2.5 flex items-baseline justify-between gap-3 transition-colors ${
                        isSelected ? 'bg-slate-50 text-slate-900' : 'text-slate-800 hover:bg-slate-50'
                      }`}
                    >
                      <span className="text-sm font-medium truncate">
                        {formatCityDisplay(city)}
                      </span>
                      <span className="text-xs text-slate-500 whitespace-nowrap shrink-0">
                        {city.country}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
