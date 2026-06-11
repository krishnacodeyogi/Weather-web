import { temp, weekday, iconUrl } from '../lib/format.js';

/** One day's summary tile (data pre-reduced by the backend). */
function ForecastCard({ day, index }) {
  return (
    <div
      className="glass flex flex-col items-center rounded-2xl px-3 py-5 text-center text-readable
                 transition-all duration-300 ease-out hover:-translate-y-2 hover:bg-white/25
                 hover:shadow-2xl sm:px-4 sm:py-6"
    >
      <div className="text-sm font-semibold">{weekday(day.date, index)}</div>
      <img
        src={iconUrl(day.icon)}
        alt={day.description}
        width="64"
        height="64"
        className="my-2 h-16 w-16 drop-shadow-lg"
      />
      <div className="text-xs capitalize opacity-75">{day.description}</div>
      <div className="mt-2 flex items-baseline gap-1.5">
        <span className="text-base font-bold">{temp(day.max)}</span>
        <span className="text-sm opacity-60">{temp(day.min)}</span>
      </div>
    </div>
  );
}

/** Responsive 5-day forecast grid: 2-up on mobile, 3-up on small, 5-up on md+. */
export default function ForecastGrid({ forecast }) {
  if (!forecast?.length) return null;

  return (
    <section className="animate-fade-in-up text-readable">
      <h2 className="mb-3 px-1 text-sm font-semibold uppercase tracking-wide opacity-80">
        5-Day Forecast
      </h2>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 md:grid-cols-5">
        {forecast.map((day, i) => (
          <ForecastCard key={day.date} day={day} index={i} />
        ))}
      </div>
    </section>
  );
}
