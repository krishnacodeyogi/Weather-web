# Advanced Weather App

A fast, edge-cached weather application.

**Stack:** React + Vite · Tailwind CSS · Vercel Serverless Functions (Node.js) · OpenWeatherMap API · Upstash Redis.

---

## How it works

```
Browser ──▶ /api/weather ──▶ Upstash Redis (coord-quantized cache)
                │  hit ─────────────────────────▶ return cached JSON
                │  miss
                ├──▶ OWM Geocoding (only when ?city=)
                ├──▶ OWM Current Weather  (/data/2.5/weather)
                └──▶ OWM 5-Day Forecast   (/data/2.5/forecast)
                          │
                          ▼  reduce 40 timestamps → 5 daily summaries
                          ▼  map weather.id → theme token
                     cache + return  ──▶  Vercel CDN (s-maxage=1800, SWR=86400)
```

### Backend (`api/weather.js`)
- **Location resolution:** `?lat&lon` → `?city` (via OWM Geocoding) → Vercel Edge Geo headers (`x-vercel-ip-*`) for zero-click location.
- **Coordinate quantization:** coords are snapped to a ~1.11 km grid (`Math.floor(v*100 + 0.5)/100`) and used as the Redis cache key, so nearby users share a cache entry and we save OWM calls.
- **Data reduction:** the 40-entry 3-hourly forecast is grouped by local calendar date into min/max temp + the day's primary condition.
- **Theme mapping:** the 3-digit `weather.id` is mapped to a design token (`thunderstorm`, `rainy`, `snowy`, `sunny`/`clear-night`, `cloudy`, `misty`).
- **Caching:** 30-min in Redis **and** on Vercel's CDN (`Vercel-CDN-Cache-Control: s-maxage=1800, stale-while-revalidate=86400`); the browser is told `Cache-Control: public, max-age=0`.

### Frontend (`src/`)
- **Instant render:** fetches `/api/weather` with no params on mount (Edge geolocation), then silently upgrades to high-accuracy `navigator.geolocation` if the user grants it.
- **Dynamic theming:** the backend `theme` token drives a full-screen gradient with `transition-all duration-700`.
- Components: debounced `SearchBar`, `CurrentWeather`, `ForecastGrid`.

---

## Setup

```bash
npm install
cp .env.example .env.local   # fill in your keys
```

Required env vars (see `.env.example`): `OPENWEATHER_API_KEY`, `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`.

### Local development

The serverless function needs the Vercel runtime, so run it with the Vercel CLI:

```bash
npm i -g vercel
vercel dev            # serves the API (and the built app) on :3000
```

For a hot-reloading frontend, run Vite alongside it — `vite.config.js` already proxies `/api` → `localhost:3000`:

```bash
npm run dev           # :5173, proxies /api to vercel dev
```

> Note: Vercel Edge geolocation headers are only present on deployed/`vercel dev` requests. Locally, use the search bar or grant browser location to test.

### Deploy

Push to a Git repo and import into Vercel, or:

```bash
vercel --prod
```

Add the three env vars in **Vercel → Project → Settings → Environment Variables**.
