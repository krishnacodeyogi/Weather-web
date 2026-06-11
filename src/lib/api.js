// -----------------------------------------------------------------------------
//  Thin client for the /api/weather serverless function.
// -----------------------------------------------------------------------------

/**
 * Fetch weather for a set of params.
 * @param {{ lat?: number, lon?: number, city?: string }} [params]
 *        Pass nothing to let the backend use Vercel Edge geolocation.
 * @param {AbortSignal} [signal]
 * @returns {Promise<object>} the reduced weather payload
 */
export async function fetchWeather(params = {}, signal) {
  const search = new URLSearchParams();
  if (params.city) search.set('city', params.city);
  if (params.lat != null && params.lon != null) {
    search.set('lat', String(params.lat));
    search.set('lon', String(params.lon));
  }

  const qs = search.toString();
  const res = await fetch(`/api/weather${qs ? `?${qs}` : ''}`, { signal });

  let body;
  try {
    body = await res.json();
  } catch {
    throw new Error('Unexpected response from the weather service.');
  }

  if (!res.ok) {
    throw new Error(body?.error ?? `Request failed (${res.status}).`);
  }
  return body;
}
