// =============================================================================
//  /api/weather.js  —  Vercel Serverless Function (Node.js runtime)
// -----------------------------------------------------------------------------
//  Data orchestrator for the Advanced Weather App.
//
//  Responsibilities:
//    1. Resolve a location from (lat, lon) | city | Vercel Edge Geo headers.
//    2. Quantize coordinates to a ~1.11 km grid and use them as a Redis key.
//    3. On cache hit  -> return the cached, reduced payload immediately.
//       On cache miss -> fetch Current Weather + 5-Day Forecast from OWM,
//                        reduce the forecast, map a UI theme, cache & return.
//    4. Emit CDN edge-cache headers so Vercel serves repeat requests for free.
//
//  Env vars required:
//    OPENWEATHER_API_KEY
//    UPSTASH_REDIS_REST_URL
//    UPSTASH_REDIS_REST_TOKEN
// =============================================================================

import { Redis } from '@upstash/redis';

// -----------------------------------------------------------------------------
//  Constants
// -----------------------------------------------------------------------------
const OWM_BASE = 'https://api.openweathermap.org';
const UNITS = 'metric'; // °C / m·s⁻¹  — change to 'imperial' for °F / mph
const CACHE_TTL_SECONDS = 30 * 60; // 30 minutes — matches the CDN s-maxage

// Redis is initialised once per warm container (re-used across invocations).
// `fromEnv()` reads UPSTASH_REDIS_REST_URL + UPSTASH_REDIS_REST_TOKEN.
let redis = null;
try {
  redis = Redis.fromEnv();
} catch (err) {
  // Missing Upstash credentials shouldn't take the whole API down — we simply
  // run without a cache and log the misconfiguration.
  console.warn('[weather] Upstash Redis not configured — caching disabled.', err?.message);
}

// =============================================================================
//  Helpers
// =============================================================================

/**
 * Quantize a coordinate onto a ~0.01° (~1.11 km) grid.
 * Formula per spec: Math.floor(v * 100 + 0.5) / 100  (round-half-up to 2 dp).
 */
function quantize(value) {
  return Math.floor(value * 100 + 0.5) / 100;
}

/**
 * Map an OpenWeatherMap 3-digit `weather.id` to a UI design-token theme.
 * @see https://openweathermap.org/weather-conditions
 */
function mapTheme(weatherId, isDaytime = true) {
  if (weatherId >= 200 && weatherId <= 232) return 'thunderstorm';
  if (weatherId >= 300 && weatherId <= 321) return 'rainy';   // drizzle
  if (weatherId >= 500 && weatherId <= 531) return 'rainy';
  if (weatherId >= 600 && weatherId <= 622) return 'snowy';
  if (weatherId >= 701 && weatherId <= 781) return 'misty';   // fog / haze / etc.
  if (weatherId === 800) return isDaytime ? 'sunny' : 'clear-night';
  if (weatherId >= 801 && weatherId <= 804) return 'cloudy';
  return 'sunny';
}

/**
 * Geocode a free-text city name to coordinates via OWM's Geocoding API.
 * The legacy `?q=` city search on /data/2.5/weather is deprecated, so we
 * resolve coordinates first, then drive everything off lat/lon.
 */
async function geocodeCity(city, apiKey) {
  const raw = String(city).trim();
  // India-focused default: a bare city name ("Kanpur") is qualified to ",IN" so
  // OWM's limit=1 geocoder doesn't resolve to a same-named place abroad. An
  // explicit "City, CC" (e.g. "Paris, FR") is used as-is. encodeURIComponent
  // turns the comma into %2C, which the Geocoding API accepts.
  const searchQuery = raw.includes(',') ? raw : `${raw},IN`;

  const url = `${OWM_BASE}/geo/1.0/direct?q=${encodeURIComponent(searchQuery)}&limit=1&appid=${apiKey}`;
  const res = await fetch(url);
  if (!res.ok) throw httpError(res.status, `Geocoding failed (${res.status}).`);

  const results = await res.json();
  if (!Array.isArray(results) || results.length === 0) {
    throw httpError(404, 'City not found. Please try adding a country code (e.g. "Kanpur, IN").');
  }

  const { lat, lon, name, country, state } = results[0];
  return { lat, lon, name, country, state };
}

/**
 * Reduce the 40-entry 3-hourly forecast into one summary object per calendar
 * day: min/max temperature + the most representative weather condition.
 *
 * "Primary" condition = the most frequently occurring weather.id for that day,
 * preferring an entry near local midday so the icon reflects daytime weather.
 */
function reduceForecast(forecastList, timezoneOffsetSeconds = 0) {
  const days = new Map();

  for (const entry of forecastList) {
    // Shift the UTC timestamp into the location's local time before bucketing
    // by date, so days don't bleed across midnight in distant time zones.
    const localMs = (entry.dt + timezoneOffsetSeconds) * 1000;
    const dateKey = new Date(localMs).toISOString().slice(0, 10); // YYYY-MM-DD
    const localHour = new Date(localMs).getUTCHours();

    if (!days.has(dateKey)) {
      days.set(dateKey, {
        date: dateKey,
        min: entry.main.temp_min,
        max: entry.main.temp_max,
        conditionCounts: new Map(), // weather.id -> { count, sample, distToNoon }
      });
    }

    const day = days.get(dateKey);
    day.min = Math.min(day.min, entry.main.temp_min);
    day.max = Math.max(day.max, entry.main.temp_max);

    const w = entry.weather?.[0];
    if (w) {
      const distToNoon = Math.abs(localHour - 12);
      const existing = day.conditionCounts.get(w.id);
      if (!existing) {
        day.conditionCounts.set(w.id, { count: 1, sample: w, distToNoon });
      } else {
        existing.count += 1;
        // Keep the sample closest to midday as the icon representative.
        if (distToNoon < existing.distToNoon) {
          existing.sample = w;
          existing.distToNoon = distToNoon;
        }
      }
    }
  }

  // Collapse each day's condition map down to a single primary condition.
  return Array.from(days.values()).map((day) => {
    let primary = null;
    for (const [, info] of day.conditionCounts) {
      if (
        !primary ||
        info.count > primary.count ||
        (info.count === primary.count && info.distToNoon < primary.distToNoon)
      ) {
        primary = info;
      }
    }

    const w = primary?.sample;
    return {
      date: day.date,
      min: Math.round(day.min),
      max: Math.round(day.max),
      description: w?.description ?? 'n/a',
      icon: w?.icon ?? '01d',
      weatherId: w?.id ?? 800,
      theme: mapTheme(w?.id ?? 800, true),
    };
  });
}

/** Small helper to attach a status code to an Error. */
function httpError(status, message) {
  const err = new Error(message);
  err.status = status;
  return err;
}

/**
 * Resolve the request's location from query params, falling back to Vercel's
 * Edge Geolocation headers. Returns { lat, lon, label } or null.
 */
function resolveLocation(req) {
  const { lat, lon, city } = req.query ?? {};

  if (lat != null && lon != null) {
    const pLat = Number(lat);
    const pLon = Number(lon);
    if (Number.isFinite(pLat) && Number.isFinite(pLon)) {
      return { source: 'coords', lat: pLat, lon: pLon };
    }
  }

  if (city) {
    return { source: 'city', city: String(city) };
  }

  // Zero-click geolocation from Vercel's Edge network headers.
  const h = req.headers ?? {};
  const ipLat = Number(h['x-vercel-ip-latitude']);
  const ipLon = Number(h['x-vercel-ip-longitude']);
  if (Number.isFinite(ipLat) && Number.isFinite(ipLon)) {
    const ipCity = h['x-vercel-ip-city'] ? decodeURIComponent(h['x-vercel-ip-city']) : undefined;
    return { source: 'edge-geo', lat: ipLat, lon: ipLon, label: ipCity };
  }

  return null;
}

// =============================================================================
//  Handler
// =============================================================================
export default async function handler(req, res) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ error: 'Method not allowed.' });
  }

  const apiKey = process.env.OPENWEATHER_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: 'Server is missing OPENWEATHER_API_KEY.' });
  }

  try {
    // ---- 1. Resolve location -------------------------------------------------
    let location = resolveLocation(req);
    if (!location) {
      return res.status(400).json({
        error:
          'Unable to determine location. Provide ?city=, or ?lat=&lon=, or deploy on Vercel for automatic geolocation.',
      });
    }

    // Resolve a city name into coordinates via the Geocoding API.
    let placeLabel = location.label;
    if (location.source === 'city') {
      const geo = await geocodeCity(location.city, apiKey);
      location = { source: 'city', lat: geo.lat, lon: geo.lon };
      placeLabel = [geo.name, geo.state, geo.country].filter(Boolean).join(', ');
    }

    // ---- 2. Quantize coordinates + build cache key ---------------------------
    const qLat = quantize(location.lat);
    const qLon = quantize(location.lon);
    const cacheKey = `weather:${UNITS}:${qLat}:${qLon}`;

    // ---- 3. Cache lookup -----------------------------------------------------
    if (redis) {
      try {
        const cached = await redis.get(cacheKey); // @upstash/redis auto-deserializes JSON
        if (cached) {
          setEdgeCacheHeaders(res);
          res.setHeader('X-Cache', 'HIT');
          return res.status(200).json({ ...cached, cached: true });
        }
      } catch (err) {
        console.warn('[weather] Redis GET failed — falling through to OWM.', err?.message);
      }
    }

    // ---- 4. Fetch Current Weather + 5-Day/3-Hour Forecast in parallel --------
    const commonQuery = `lat=${qLat}&lon=${qLon}&units=${UNITS}&appid=${apiKey}`;
    const [currentRes, forecastRes] = await Promise.all([
      fetch(`${OWM_BASE}/data/2.5/weather?${commonQuery}`),
      fetch(`${OWM_BASE}/data/2.5/forecast?${commonQuery}`),
    ]);

    if (!currentRes.ok) {
      throw httpError(currentRes.status, `Current weather lookup failed (${currentRes.status}).`);
    }
    if (!forecastRes.ok) {
      throw httpError(forecastRes.status, `Forecast lookup failed (${forecastRes.status}).`);
    }

    const current = await currentRes.json();
    const forecast = await forecastRes.json();

    // ---- 5. Reduce + shape the response payload ------------------------------
    const tzOffset = current.timezone ?? 0; // seconds from UTC for this location
    const nowUtc = current.dt;
    const isDaytime = nowUtc >= current.sys?.sunrise && nowUtc < current.sys?.sunset;
    const currentWeatherId = current.weather?.[0]?.id ?? 800;

    const payload = {
      location: {
        name: placeLabel || current.name || 'Your location',
        country: current.sys?.country ?? null,
        lat: qLat,
        lon: qLon,
        timezone: tzOffset,
      },
      current: {
        temp: Math.round(current.main.temp),
        feelsLike: Math.round(current.main.feels_like),
        humidity: current.main.humidity,
        pressure: current.main.pressure,
        windSpeed: current.wind?.speed ?? 0,
        windDeg: current.wind?.deg ?? 0,
        description: current.weather?.[0]?.description ?? 'n/a',
        icon: current.weather?.[0]?.icon ?? '01d',
        weatherId: currentWeatherId,
        sunrise: current.sys?.sunrise ?? null,
        sunset: current.sys?.sunset ?? null,
        isDaytime,
      },
      // Backend-computed daily summaries (typically 5–6 days). Slice to 5 days.
      forecast: reduceForecast(forecast.list ?? [], tzOffset).slice(0, 5),
      theme: mapTheme(currentWeatherId, isDaytime),
      units: UNITS,
      generatedAt: Date.now(),
    };

    // ---- 6. Persist to cache (best-effort) -----------------------------------
    if (redis) {
      redis
        .set(cacheKey, payload, { ex: CACHE_TTL_SECONDS })
        .catch((err) => console.warn('[weather] Redis SET failed.', err?.message));
    }

    // ---- 7. Edge cache headers + respond -------------------------------------
    setEdgeCacheHeaders(res);
    res.setHeader('X-Cache', 'MISS');
    return res.status(200).json({ ...payload, cached: false });
  } catch (err) {
    const status = err.status ?? 500;
    console.error('[weather] Error:', err);
    return res.status(status).json({ error: err.message ?? 'Internal server error.' });
  }
}

/**
 * Cache the response on Vercel's CDN for 30 min (serving stale for up to a day
 * while revalidating), but tell the browser never to reuse a stale copy.
 */
function setEdgeCacheHeaders(res) {
  res.setHeader('Vercel-CDN-Cache-Control', 's-maxage=1800, stale-while-revalidate=86400');
  res.setHeader('CDN-Cache-Control', 's-maxage=1800, stale-while-revalidate=86400');
  res.setHeader('Cache-Control', 'public, max-age=0, must-revalidate');
}
