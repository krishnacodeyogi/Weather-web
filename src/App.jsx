import { useCallback } from 'react';
import { useWeather } from './hooks/useWeather.js';
import { getTheme } from './lib/themes.js';
import SearchBar from './components/SearchBar.jsx';
import CurrentWeather from './components/CurrentWeather.jsx';
import ForecastGrid from './components/ForecastGrid.jsx';
import { Loader, ErrorState } from './components/StatusViews.jsx';

export default function App() {
  const { data, loading, error, searchCity, requestPreciseLocation } = useWeather();

  // Resolve the backend `theme` token to a gradient + text color. While the
  // first request is in flight we still render a sensible default background.
  const theme = getTheme(data?.theme);

  const handleSearch = useCallback((city) => searchCity(city), [searchCity]);
  const handleUseLocation = useCallback(
    () => requestPreciseLocation(false),
    [requestPreciseLocation]
  );

  return (
    <div
      // `transition-all duration-700` smoothly cross-fades the gradient as the
      // weather theme changes between locations / conditions.
      className={`min-h-full w-full transition-all duration-700 ${theme.text}`}
      style={{ backgroundImage: theme.gradient }}
    >
      <main className="mx-auto flex min-h-full w-full max-w-3xl flex-col gap-6 px-4 py-8 sm:py-12">
        <header className="flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold uppercase tracking-[0.2em] opacity-70">
              Weather
            </span>
            {data && (
              <span className={`text-sm font-medium ${theme.accent}`}>
                {theme.label}
                {data.cached ? ' · cached' : ''}
              </span>
            )}
          </div>
          <SearchBar onSearch={handleSearch} onUseMyLocation={handleUseLocation} />
        </header>

        {/* On the very first paint we show a skeleton; subsequent (background)
            refetches keep the existing data visible. */}
        {loading && !data ? (
          <Loader />
        ) : error && !data ? (
          <ErrorState message={error} onRetry={() => searchCity(data?.location?.name ?? '')} />
        ) : data ? (
          <>
            <CurrentWeather location={data.location} current={data.current} />
            <ForecastGrid forecast={data.forecast} />
            {error && (
              <p className="text-center text-sm opacity-70">
                Couldn’t refresh: {error}
              </p>
            )}
          </>
        ) : null}

        <footer className="mt-auto pt-6 text-center text-xs opacity-60">
          Data by OpenWeatherMap · Edge-cached on Vercel
        </footer>
      </main>
    </div>
  );
}
