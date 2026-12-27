import {
  Bookmark,
  BookmarkCheck,
  LocateFixed,
  RefreshCw,
  Sunrise,
  Sunset,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { CitySearch } from './components/CitySearch';
import { HourlyChart } from './components/HourlyChart';
import { WeatherIcon } from './components/WeatherIcon';
import {
  compassDirection,
  DEFAULT_CITIES,
  fetchCitySummaries,
  fetchWeather,
  formatCityDisplay,
  formatTemp,
  formatWind,
  getConditionInfo,
  reverseLookupCity,
  uvDescription,
  type CitySummary,
  type SavedCity,
  type TempUnit,
  type WeatherData,
} from './lib/weather';

const STORAGE_UNIT_KEY = 'fairweather_unit';
const STORAGE_CITY_KEY = 'fairweather_active_city';
const STORAGE_SAVED_KEY = 'fairweather_saved_cities';

function readStoredUnit(): TempUnit {
  try {
    const val = localStorage.getItem(STORAGE_UNIT_KEY);
    return val === 'C' || val === 'F' ? val : 'F';
  } catch {
    return 'F';
  }
}

function readStoredCity(): SavedCity {
  try {
    const raw = localStorage.getItem(STORAGE_CITY_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as SavedCity;
      if (parsed && typeof parsed.latitude === 'number' && typeof parsed.longitude === 'number') {
        return parsed;
      }
    }
  } catch {
    // ignore storage errors
  }
  return DEFAULT_CITIES[0];
}

function readStoredSavedCities(): SavedCity[] {
  try {
    const raw = localStorage.getItem(STORAGE_SAVED_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as SavedCity[];
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // ignore storage errors
  }
  return DEFAULT_CITIES;
}

export default function App() {
  const [unit, setUnit] = useState<TempUnit>(() => readStoredUnit());
  const [activeCity, setActiveCity] = useState<SavedCity>(() => readStoredCity());
  const [savedCities, setSavedCities] = useState<SavedCity[]>(() => readStoredSavedCities());

  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [locating, setLocating] = useState(false);
  const [locationNotice, setLocationNotice] = useState<string | null>(null);

  const [summaries, setSummaries] = useState<Record<string, CitySummary>>({});
  const [heroImageFailed, setHeroImageFailed] = useState(false);

  const loadWeather = useCallback(async (city: SavedCity, isRefresh = false) => {
    if (isRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }
    setError(null);
    setHeroImageFailed(false);

    try {
      const result = await fetchWeather(city);
      setWeather(result);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to load weather data. Please try again.'
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadWeather(activeCity);
  }, [activeCity, loadWeather]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_UNIT_KEY, unit);
    } catch {
      // ignore
    }
  }, [unit]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_CITY_KEY, JSON.stringify(activeCity));
    } catch {
      // ignore
    }
  }, [activeCity]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_SAVED_KEY, JSON.stringify(savedCities));
    } catch {
      // ignore
    }
  }, [savedCities]);

  useEffect(() => {
    if (savedCities.length === 0) {
      setSummaries({});
      return;
    }

    let cancelled = false;
    fetchCitySummaries(savedCities)
      .then((res) => {
        if (!cancelled) setSummaries(res);
      })
      .catch(() => {
        // leave previous summaries intact if background fetch fails
      });

    return () => {
      cancelled = true;
    };
  }, [savedCities]);

  const isCurrentSaved = useMemo(
    () => savedCities.some((c) => c.id === activeCity.id),
    [savedCities, activeCity.id]
  );

  function toggleSaveCurrent() {
    if (isCurrentSaved) {
      setSavedCities((prev) => prev.filter((c) => c.id !== activeCity.id));
    } else {
      setSavedCities((prev) => [activeCity, ...prev.filter((c) => c.id !== activeCity.id)]);
    }
  }

  function removeSavedCity(id: string) {
    setSavedCities((prev) => prev.filter((c) => c.id !== id));
  }

  function handleSelectCity(city: SavedCity) {
    setLocationNotice(null);
    setActiveCity(city);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleUseMyLocation() {
    if (!navigator.geolocation) {
      setLocationNotice('Location access is not supported by your browser. Search for a city instead.');
      return;
    }

    setLocating(true);
    setLocationNotice(null);

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const city = await reverseLookupCity(pos.coords.latitude, pos.coords.longitude);
          setActiveCity(city);
        } catch {
          setLocationNotice('Could not look up your location. Please search for your city.');
        } finally {
          setLocating(false);
        }
      },
      () => {
        setLocating(false);
        setLocationNotice('Location permission was declined. You can search for any city below.');
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 }
    );
  }

  const condition = weather
    ? getConditionInfo(weather.current.weatherCode, weather.current.isDay)
    : null;

  const weekBounds = useMemo(() => {
    if (!weather || weather.daily.length === 0) return { min: 0, max: 1 };
    const mins = weather.daily.map((d) => d.tempMinC);
    const maxs = weather.daily.map((d) => d.tempMaxC);
    return {
      min: Math.min(...mins),
      max: Math.max(...maxs),
    };
  }, [weather]);

  const updatedLabel = useMemo(() => {
    if (!weather) return '';
    return new Intl.DateTimeFormat('en-US', {
      hour: 'numeric',
      minute: '2-digit',
    }).format(weather.fetchedAt);
  }, [weather]);

  const windDisplay = weather ? formatWind(weather.current.windSpeedKmh, unit) : null;

  return (
    <div className="min-h-screen bg-[#f4f6f9] text-slate-900 flex flex-col">
      {/* Top Bar Contract: [Brand title] — [4 nav links] — [1 primary action] */}
      <header className="sticky top-0 z-20 bg-white/90 backdrop-blur-md border-b border-slate-200/80">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          <a
            href="#now"
            className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded"
          >
            Fairweather
          </a>

          <nav
            aria-label="Primary"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600"
          >
            <a
              href="#now"
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              Now
            </a>
            <a
              href="#today"
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              Today
            </a>
            <a
              href="#week"
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              7-Day
            </a>
            <a
              href="#saved"
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              Saved
            </a>
          </nav>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={handleUseMyLocation}
              disabled={locating}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-900 text-white text-sm font-medium hover:bg-slate-800 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
            >
              <LocateFixed
                className={`w-4 h-4 ${locating ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              <span>{locating ? 'Locating...' : 'Use Location'}</span>
            </button>
          </div>
        </div>
      </header>

      <main id="now" className="flex-1 w-full max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-8">
        {/* Workspace Toolbar: Search + Unit Toggle + Save City */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <CitySearch onSelectCity={handleSelectCity} />

          <div className="flex items-center gap-3 self-start sm:self-auto">
            <button
              type="button"
              onClick={toggleSaveCurrent}
              className={`inline-flex items-center gap-1.5 h-11 px-4 rounded-lg border text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                isCurrentSaved
                  ? 'bg-white border-slate-300 text-slate-900 hover:bg-slate-50'
                  : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300 hover:text-slate-900'
              }`}
            >
              {isCurrentSaved ? (
                <BookmarkCheck className="w-4 h-4 text-blue-700" aria-hidden="true" />
              ) : (
                <Bookmark className="w-4 h-4 text-slate-500" aria-hidden="true" />
              )}
              <span>{isCurrentSaved ? 'Saved' : 'Save City'}</span>
            </button>

            <div
              role="group"
              aria-label="Temperature unit"
              className="inline-flex items-center p-1 h-11 rounded-lg bg-slate-200/75"
            >
              <button
                type="button"
                onClick={() => setUnit('F')}
                aria-pressed={unit === 'F'}
                className={`px-3.5 h-full rounded-md text-sm font-medium tabular-nums transition-all whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                  unit === 'F'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                °F
              </button>
              <button
                type="button"
                onClick={() => setUnit('C')}
                aria-pressed={unit === 'C'}
                className={`px-3.5 h-full rounded-md text-sm font-medium tabular-nums transition-all whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                  unit === 'C'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                °C
              </button>
            </div>
          </div>
        </div>

        {locationNotice && (
          <div
            role="status"
            className="flex items-center justify-between gap-4 px-4 py-3 rounded-lg bg-white border border-slate-200 text-sm text-slate-700"
          >
            <span>{locationNotice}</span>
            <button
              type="button"
              onClick={() => setLocationNotice(null)}
              aria-label="Dismiss notice"
              className="p-1 text-slate-400 hover:text-slate-700 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        )}

        {/* Loading State */}
        {loading && !weather && (
          <section className="bg-white border border-slate-200 rounded-2xl p-8 sm:p-10 animate-pulse">
            <div className="h-5 w-44 bg-slate-200 rounded mb-3" />
            <div className="h-4 w-64 bg-slate-100 rounded mb-10" />
            <div className="h-24 w-48 bg-slate-200 rounded mb-6" />
            <div className="h-4 w-56 bg-slate-100 rounded" />
          </section>
        )}

        {/* Error State */}
        {error && !weather && (
          <section className="bg-white border border-slate-200 rounded-2xl p-8 sm:p-10 text-center space-y-4">
            <h1 className="font-display text-2xl font-semibold text-slate-900">
              Couldn&apos;t load temperature
            </h1>
            <p className="text-sm text-slate-600 max-w-md mx-auto">{error}</p>
            <button
              type="button"
              onClick={() => loadWeather(activeCity)}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-slate-900 text-white text-sm font-medium hover:bg-slate-800 transition-colors"
            >
              <RefreshCw className="w-4 h-4" aria-hidden="true" />
              Try again
            </button>
          </section>
        )}

        {/* Primary Weather View */}
        {weather && condition && (
          <>
            {/* Hero Split: Huge Current Temperature + Atmospheric Sky Photo */}
            <section className="bg-white border border-slate-200 rounded-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
              <div className="lg:col-span-7 p-6 sm:p-10 flex flex-col justify-between gap-8">
                <div className="space-y-2">
                  <div className="flex flex-wrap items-baseline justify-between gap-3">
                    <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900 text-balance">
                      {formatCityDisplay(weather.city)}
                    </h1>
                    <button
                      type="button"
                      onClick={() => loadWeather(activeCity, true)}
                      disabled={refreshing}
                      aria-label="Refresh weather"
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded px-1 py-0.5"
                    >
                      <RefreshCw
                        className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`}
                        aria-hidden="true"
                      />
                      <span>{refreshing ? 'Updating...' : 'Refresh'}</span>
                    </button>
                  </div>

                  <p className="text-sm text-slate-500 flex flex-wrap items-center gap-x-2 gap-y-1">
                    {weather.city.country && (
                      <>
                        <span>{weather.city.country}</span>
                        <span aria-hidden="true" className="text-slate-300">
                          ·
                        </span>
                      </>
                    )}
                    <span className="tabular-nums">Local time {weather.current.localTime}</span>
                    <span aria-hidden="true" className="text-slate-300">
                      ·
                    </span>
                    <span className="tabular-nums">Updated {updatedLabel}</span>
                  </p>
                </div>

                <div className="flex flex-wrap items-end gap-x-8 gap-y-4">
                  <div className="flex items-start">
                    <span className="font-display text-[clamp(4.5rem,11vw,7.25rem)] font-semibold leading-[0.9] tracking-[-0.04em] text-slate-900 tabular-nums">
                      {formatTemp(weather.current.tempC, unit)}
                    </span>
                    <span className="font-display text-3xl sm:text-4xl font-medium text-slate-400 mt-2 ml-1 tabular-nums">
                      °{unit}
                    </span>
                  </div>

                  <div className="pb-2 space-y-1.5">
                    <div className="flex items-center gap-2 text-lg font-medium text-slate-800">
                      <WeatherIcon
                        kind={condition.icon}
                        className="w-6 h-6 text-slate-700"
                        strokeWidth={1.75}
                      />
                      <span>{condition.label}</span>
                    </div>
                    <p className="text-sm text-slate-500 tabular-nums flex flex-wrap items-center gap-x-2">
                      <span>Feels like {formatTemp(weather.current.feelsLikeC, unit)}°</span>
                      <span aria-hidden="true" className="text-slate-300">
                        ·
                      </span>
                      <span>High {formatTemp(weather.today.highC, unit)}°</span>
                      <span aria-hidden="true" className="text-slate-300">
                        ·
                      </span>
                      <span>Low {formatTemp(weather.today.lowC, unit)}°</span>
                    </p>
                  </div>
                </div>
              </div>

              {/* Atmospheric Sky Photograph with Zero-Broken-Image Gradient Fallback */}
              <div
                className="lg:col-span-5 relative min-h-[240px] lg:min-h-full overflow-hidden"
                style={{ background: condition.fallbackGradient }}
              >
                {!heroImageFailed && (
                  <img
                    src={condition.image}
                    alt={`${condition.label} sky`}
                    referrerPolicy="no-referrer"
                    onError={() => setHeroImageFailed(true)}
                    className="absolute inset-0 w-full h-full object-cover"
                  />
                )}
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-slate-950/20 to-transparent"
                />
                <div className="relative h-full p-6 flex flex-col justify-end text-white">
                  <div className="flex items-center justify-between gap-4 text-sm tabular-nums">
                    <div className="flex items-center gap-2">
                      <Sunrise className="w-4 h-4 text-white/85" aria-hidden="true" />
                      <div>
                        <div className="text-xs text-white/75">Sunrise</div>
                        <div className="font-medium">{weather.today.sunrise}</div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Sunset className="w-4 h-4 text-white/85" aria-hidden="true" />
                      <div>
                        <div className="text-xs text-white/75">Sunset</div>
                        <div className="font-medium">{weather.today.sunset}</div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* Full-width 4-column Conditions Strip (flat hairline dividers, zero card nesting) */}
            <section
              aria-label="Current conditions"
              className="bg-white border border-slate-200 rounded-2xl grid grid-cols-2 lg:grid-cols-4 overflow-hidden"
            >
              <div className="p-5 sm:p-6 space-y-1 border-r border-b lg:border-b-0 border-slate-200">
                <div className="text-xs font-medium text-slate-500">Feels like</div>
                <div className="font-display text-2xl font-semibold text-slate-900 tabular-nums">
                  {formatTemp(weather.current.feelsLikeC, unit)}°{unit}
                </div>
                <div className="text-xs text-slate-500 tabular-nums">
                  Cloud cover {weather.current.cloudCover}%
                </div>
              </div>

              <div className="p-5 sm:p-6 space-y-1 border-b lg:border-b-0 lg:border-r border-slate-200">
                <div className="text-xs font-medium text-slate-500">Humidity</div>
                <div className="font-display text-2xl font-semibold text-slate-900 tabular-nums">
                  {weather.current.humidity}%
                </div>
                <div className="text-xs text-slate-500 tabular-nums">
                  Pressure {weather.current.pressureHpa} hPa
                </div>
              </div>

              <div className="p-5 sm:p-6 space-y-1 border-r border-slate-200">
                <div className="text-xs font-medium text-slate-500">Wind</div>
                <div className="font-display text-2xl font-semibold text-slate-900 tabular-nums">
                  {windDisplay?.value}{' '}
                  <span className="text-sm font-medium text-slate-500">{windDisplay?.label}</span>
                </div>
                <div className="text-xs text-slate-500">
                  From {compassDirection(weather.current.windDirection)}
                </div>
              </div>

              <div className="p-5 sm:p-6 space-y-1">
                <div className="text-xs font-medium text-slate-500">UV Index</div>
                <div className="font-display text-2xl font-semibold text-slate-900 tabular-nums">
                  {weather.today.uvIndexMax.toFixed(1)}
                </div>
                <div className="text-xs text-slate-500 tabular-nums">
                  {uvDescription(weather.today.uvIndexMax)} ·{' '}
                  {weather.today.precipitationProbabilityMax}% rain chance
                </div>
              </div>
            </section>

            {/* Today's Hourly Temperature Curve & Strip */}
            <section
              id="today"
              className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 scroll-mt-24 space-y-6"
            >
              <div className="flex items-baseline justify-between gap-4">
                <h2 className="font-display text-xl font-semibold text-slate-900">
                  Today&apos;s Temperature
                </h2>
                <span className="text-xs text-slate-500 tabular-nums">Next 24 hours</span>
              </div>

              <HourlyChart hourly={weather.hourly} unit={unit} />

              <div className="border-t border-slate-100 pt-5 overflow-x-auto hourly-scroll">
                <div className="flex items-stretch gap-6 min-w-max pb-1">
                  {weather.hourly.map((hour, idx) => {
                    const info = getConditionInfo(hour.weatherCode, hour.isDay);
                    return (
                      <div
                        key={hour.time}
                        className="flex flex-col items-center gap-2 min-w-[52px]"
                      >
                        <span
                          className={`text-xs tabular-nums ${
                            idx === 0 ? 'font-semibold text-blue-700' : 'text-slate-500'
                          }`}
                        >
                          {hour.hourLabel}
                        </span>
                        <WeatherIcon
                          kind={info.icon}
                          className={`w-5 h-5 ${idx === 0 ? 'text-blue-700' : 'text-slate-600'}`}
                        />
                        <span className="text-sm font-semibold text-slate-900 tabular-nums">
                          {formatTemp(hour.tempC, unit)}°
                        </span>
                        <span className="text-[11px] text-slate-400 tabular-nums min-h-[16px]">
                          {hour.precipitationProbability >= 10
                            ? `${hour.precipitationProbability}%`
                            : ''}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </section>

            {/* 7-Day Forecast List */}
            <section
              id="week"
              className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 scroll-mt-24"
            >
              <div className="flex items-baseline justify-between gap-4 mb-4">
                <h2 className="font-display text-xl font-semibold text-slate-900">
                  7-Day Forecast
                </h2>
                <span className="text-xs text-slate-500">Daily low and high</span>
              </div>

              <div className="divide-y divide-slate-100">
                {weather.daily.map((day, idx) => {
                  const info = getConditionInfo(day.weatherCode, true);
                  const totalSpan = Math.max(weekBounds.max - weekBounds.min, 1);
                  const leftPct = ((day.tempMinC - weekBounds.min) / totalSpan) * 100;
                  const widthPct = Math.max(
                    ((day.tempMaxC - day.tempMinC) / totalSpan) * 100,
                    6
                  );

                  return (
                    <div
                      key={day.date}
                      className="py-3.5 grid grid-cols-[110px_1fr_auto] sm:grid-cols-[135px_1fr_180px_88px] items-center gap-3 sm:gap-5"
                    >
                      <div>
                        <div
                          className={`text-sm ${
                            idx === 0 ? 'font-semibold text-slate-900' : 'font-medium text-slate-800'
                          }`}
                        >
                          {day.dayLabel}
                        </div>
                        <div className="text-xs text-slate-400 tabular-nums">{day.dateShort}</div>
                      </div>

                      <div className="flex items-center gap-2.5 min-w-0">
                        <WeatherIcon
                          kind={info.icon}
                          className="w-5 h-5 text-slate-600 shrink-0"
                        />
                        <span className="text-sm text-slate-700 truncate">{info.label}</span>
                        {day.precipitationProbability >= 15 && (
                          <span className="text-xs text-blue-700 tabular-nums shrink-0 hidden sm:inline">
                            {day.precipitationProbability}%
                          </span>
                        )}
                      </div>

                      {/* Relative weekly range bar (desktop/tablet) */}
                      <div className="hidden sm:flex items-center gap-2.5">
                        <span className="w-8 text-right text-xs text-slate-500 tabular-nums">
                          {formatTemp(day.tempMinC, unit)}°
                        </span>
                        <div className="relative flex-1 h-1.5 rounded-full bg-slate-100 overflow-hidden">
                          <div
                            className="absolute top-0 bottom-0 rounded-full bg-blue-600/80"
                            style={{ left: `${leftPct}%`, width: `${widthPct}%` }}
                          />
                        </div>
                        <span className="w-8 text-left text-xs font-semibold text-slate-900 tabular-nums">
                          {formatTemp(day.tempMaxC, unit)}°
                        </span>
                      </div>

                      {/* Mobile compact range text */}
                      <div className="flex sm:hidden items-center justify-end gap-2 text-sm tabular-nums">
                        <span className="text-slate-500">{formatTemp(day.tempMinC, unit)}°</span>
                        <span className="font-semibold text-slate-900">
                          {formatTemp(day.tempMaxC, unit)}°
                        </span>
                      </div>

                      <div className="hidden sm:block text-right text-xs text-slate-500 tabular-nums">
                        UV {day.uvIndexMax.toFixed(0)}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          </>
        )}

        {/* Saved Cities Comparison Section */}
        <section id="saved" className="scroll-mt-24 space-y-4">
          <div className="flex items-baseline justify-between gap-4 px-1">
            <h2 className="font-display text-xl font-semibold text-slate-900">Saved Cities</h2>
            <span className="text-xs text-slate-500 tabular-nums">
              {savedCities.length} {savedCities.length === 1 ? 'city' : 'cities'}
            </span>
          </div>

          {savedCities.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center text-sm text-slate-500">
              No saved cities yet. Search for a city and click &ldquo;Save City&rdquo; to keep its
              current temperature here.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {savedCities.map((city) => {
                const summary = summaries[city.id];
                const isActive = city.id === activeCity.id;
                const info = summary
                  ? getConditionInfo(summary.weatherCode, summary.isDay)
                  : null;

                return (
                  <div
                    key={city.id}
                    className={`group relative bg-white rounded-xl border transition-colors p-5 flex flex-col justify-between gap-4 ${
                      isActive
                        ? 'border-blue-600'
                        : 'border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => handleSelectCity(city)}
                      className="text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded-md flex flex-col justify-between gap-4 flex-1"
                    >
                      <div className="pr-6">
                        <div className="font-display text-base font-semibold text-slate-900 truncate">
                          {city.name}
                        </div>
                        <div className="text-xs text-slate-500 truncate">
                          {city.country || city.admin1 || 'Saved location'}
                        </div>
                      </div>

                      <div className="flex items-end justify-between gap-3">
                        {summary && info ? (
                          <>
                            <span className="font-display text-3xl font-semibold text-slate-900 tabular-nums leading-none">
                              {formatTemp(summary.tempC, unit)}°
                            </span>
                            <div className="text-right space-y-0.5">
                              <div className="inline-flex items-center justify-end gap-1.5 text-xs text-slate-600">
                                <WeatherIcon kind={info.icon} className="w-3.5 h-3.5" />
                                <span>{info.label}</span>
                              </div>
                              <div className="text-[11px] text-slate-400 tabular-nums">
                                H {formatTemp(summary.highC, unit)}° · L{' '}
                                {formatTemp(summary.lowC, unit)}°
                              </div>
                            </div>
                          </>
                        ) : (
                          <span className="text-sm text-slate-400">Loading...</span>
                        )}
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => removeSavedCity(city.id)}
                      aria-label={`Remove ${city.name}`}
                      className="absolute top-4 right-4 p-1 rounded text-slate-300 hover:text-slate-700 hover:bg-slate-100 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
                    >
                      <X className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </main>

      <footer className="border-t border-slate-200 bg-white mt-8">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
          <span>Fairweather · Live weather data provided by Open-Meteo</span>
          <span>
            {weather ? (
              <span className="tabular-nums">Last updated at {updatedLabel}</span>
            ) : (
              'Current temperature & forecast'
            )}
          </span>
        </div>
      </footer>
    </div>
  );
}
