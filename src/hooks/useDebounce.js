import { useEffect, useState } from 'react';

/**
 * Return a debounced copy of `value` that only updates after `delay` ms of
 * inactivity. Used to avoid firing a geocode/search request on every keystroke.
 */
export function useDebounce(value, delay = 500) {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const id = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(id);
  }, [value, delay]);

  return debounced;
}
