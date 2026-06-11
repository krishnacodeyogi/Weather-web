import { temp, windKmh, windDirection, iconUrl } from '../lib/format.js';

/** A labelled metric tile used in the stats row. */
function Stat({ label, value }) {
  return (
    <div className="glass rounded-2xl px-3 py-3 text-center transition-all duration-300 ease-out hover:-translate-y-1 hover:bg-white/25 sm:px-4">
      <div className="text-xs uppercase tracking-widest opacity-80">{label}</div>
      <div className="mt-1 text-lg font-bold sm:text-xl">{value}</div>
    </div>
  );
}

/**
 * Hero "current conditions" card: big temperature, the location, the condition
 * icon/description, and a row of secondary stats. Fully responsive: stacks and
 * scales typography down on mobile, expands on larger screens.
 */
export default function CurrentWeather({ location, current }) {
  return (
    <section className="glass animate-fade-in-up rounded-3xl p-5 text-readable sm:p-8">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h1 className="truncate text-2xl font-bold leading-tight sm:text-3xl">{location.name}</h1>
          {location.country && <p className="opacity-70">{location.country}</p>}
          <p className="mt-1 capitalize opacity-90">{current.description}</p>
        </div>
        <img
          src={iconUrl(current.icon)}
          alt={current.description}
          width="128"
          height="128"
          className="-mt-2 -mr-2 h-28 w-28 shrink-0 sm:h-32 sm:w-32 [filter:drop-shadow(0_12px_28px_rgba(0,0,0,0.45))]"
        />
      </div>

      <div className="mt-2 flex flex-wrap items-end gap-x-3 gap-y-1">
        <span className="text-6xl font-extralight leading-none sm:text-8xl">
          {temp(current.temp)}
        </span>
        <span className="mb-2 text-sm opacity-75">Feels like {temp(current.feelsLike)}</span>
      </div>

      <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
        <Stat label="Humidity" value={`${current.humidity}%`} />
        <Stat label="Wind" value={`${windKmh(current.windSpeed)} ${windDirection(current.windDeg)}`} />
        <Stat label="Pressure" value={`${current.pressure} hPa`} />
        <Stat label="Sky" value={current.isDaytime ? 'Daytime' : 'Night'} />
      </div>
    </section>
  );
}
