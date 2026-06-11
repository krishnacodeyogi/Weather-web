// -----------------------------------------------------------------------------
//  Theme tokens -> concrete styling.
//
//  The backend returns a single `theme` string (e.g. "rainy"). The frontend
//  maps that token to a background gradient + text color + a friendly label.
//  Keep this in sync with mapTheme() in api/weather.js.
// -----------------------------------------------------------------------------

export const THEMES = {
  thunderstorm: {
    label: 'Thunderstorm',
    gradient: 'linear-gradient(135deg, #1f2937, #4b5563)',
    text: 'text-slate-50',
    accent: 'text-amber-300',
  },
  rainy: {
    label: 'Rain',
    gradient: 'linear-gradient(135deg, #1e3a8a, #3b82f6)',
    text: 'text-sky-50',
    accent: 'text-sky-200',
  },
  snowy: {
    label: 'Snow',
    gradient: 'linear-gradient(135deg, #64748b, #cbd5e1)',
    text: 'text-slate-900',
    accent: 'text-slate-700',
  },
  misty: {
    label: 'Mist',
    gradient: 'linear-gradient(135deg, #6b7280, #9ca3af)',
    text: 'text-slate-50',
    accent: 'text-slate-200',
  },
  sunny: {
    label: 'Clear',
    gradient: 'linear-gradient(135deg, #f59e0b, #fbbf24, #38bdf8)',
    text: 'text-amber-50',
    accent: 'text-amber-100',
  },
  'clear-night': {
    label: 'Clear Night',
    gradient: 'linear-gradient(135deg, #0f172a, #1e293b, #312e81)',
    text: 'text-indigo-50',
    accent: 'text-indigo-200',
  },
  cloudy: {
    label: 'Clouds',
    gradient: 'linear-gradient(135deg, #475569, #94a3b8)',
    text: 'text-slate-50',
    accent: 'text-slate-200',
  },
};

export const DEFAULT_THEME = 'cloudy';

/** Safely resolve a theme token to its style descriptor. */
export function getTheme(token) {
  return THEMES[token] ?? THEMES[DEFAULT_THEME];
}
