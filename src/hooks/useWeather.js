import { useCallback, useEffect, useRef, useState } from 'react';
import { fetchWeather } from '../lib/api.js';

/**
 * Owns all weather data-fetching + the progressive-location strategy:
 *
 *   1. On mount, immediately call /api/weather with NO params so the backend
 *      can resolve location from Vercel Edge geolocation -> zero-delay paint.
 *   2. In parallel, ask the browser for high-accuracy GPS. If the user grants
 *      it, silently re-fetch with exact coordinates for a more precise result.
 *
 * Exposes imperative helpers for the search bar (`searchCity`) and a manual
 * "use my precise location" trigger (`requestPreciseLocation`).
 */
export function useWeather() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Track the in-flight request so a newer query can cancel an older one.
  const abortRef = useRef(null);

  const run = useCallback(async (params, { background = false } = {}) => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    // A "background" refetch (e.g. the GPS upgrade) shouldn't flash a spinner
    // over already-rendered data.
    if (!background) setLoading(true);
    setError(null);

    try {
      const result = await fetchWeather(params, controller.signal);
      setData(result);
      return result;
    } catch (err) {
      if (err.name !== 'AbortError') setError(err.message);
      return null;
    } finally {
      if (!background) setLoading(false);
    }
  }, []);

  /** Ask the browser for precise GPS; on success, refetch in the background. */
  const requestPreciseLocation = useCallback(
    (background = true) => {
      if (!('geolocation' in navigator)) return;
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          run(
            { lat: pos.coords.latitude, lon: pos.coords.longitude },
            { background }
          );
        },
        () => {
          /* Permission denied / unavailable — keep the Edge-geo result. */
        },
        { enableHighAccuracy: true, timeout: 10_000, maximumAge: 5 * 60_000 }
      );
    },
    [run]
  );

  /** Search by city name (already debounced by the caller). */
  const searchCity = useCallback((city) => run({ city }), [run]);

  // ---- Initial load strategy ------------------------------------------------
  useEffect(() => {
    // 1. Instant render from Edge geolocation.
    run({});
    // 2. Quietly upgrade to precise GPS if the user allows it.
    requestPreciseLocation(true);
    // run/requestPreciseLocation are stable (useCallback) — run once on mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return { data, loading, error, searchCity, requestPreciseLocation };
}
