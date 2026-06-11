// -----------------------------------------------------------------------------
//  Presentation helpers shared by the weather components.
// -----------------------------------------------------------------------------

const DEG_SYMBOL = '°';

/** "23°" */
export function temp(value) {
  return `${Math.round(value)}${DEG_SYMBOL}`;
}

/** OWM `metric` wind speed is m/s -> show km/h. */
export function windKmh(metersPerSecond) {
  return `${Math.round(metersPerSecond * 3.6)} km/h`;
}

/** Compass direction from degrees. */
export function windDirection(deg) {
  const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  return dirs[Math.round((deg % 360) / 45) % 8];
}

/** "Mon", "Tue", ... — from a YYYY-MM-DD date string, plus "Today". */
export function weekday(dateStr, index) {
  if (index === 0) return 'Today';
  const d = new Date(`${dateStr}T12:00:00`);
  return d.toLocaleDateString(undefined, { weekday: 'short' });
}

/** OWM icon code -> hosted icon URL (@2x). */
export function iconUrl(code) {
  return `https://openweathermap.org/img/wn/${code}@2x.png`;
}
