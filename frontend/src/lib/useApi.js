import { useCallback, useEffect, useState } from 'react';
import { api } from './api';

// Data-fetching hook handling loading / error / success.
export function useApi(endpoint, deps = []) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const load = useCallback(() => {
    let active = true;
    setLoading(true);
    setError(null);
    api
      .get(endpoint)
      .then((res) => active && setData(res.data))
      .catch((err) => active && setError(err.message))
      .finally(() => active && setLoading(false));
    return () => { active = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [endpoint]);

  useEffect(() => {
    const cleanup = load();
    return cleanup;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  return { data, loading, error, reload: load, setData };
}

// Shared helpers for score banding/colour across pages.
export function bandColor(value) {
  if (value >= 70) return { text: 'text-emerald-700', bg: 'bg-emerald-500', soft: 'bg-emerald-50' };
  if (value >= 45) return { text: 'text-amber-700', bg: 'bg-amber-500', soft: 'bg-amber-50' };
  return { text: 'text-red-700', bg: 'bg-red-500', soft: 'bg-red-50' };
}

export function bandLabel(value) {
  if (value >= 70) return 'Strong';
  if (value >= 45) return 'Developing';
  return 'At Risk';
}
