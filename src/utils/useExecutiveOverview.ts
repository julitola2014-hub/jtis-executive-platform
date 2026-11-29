import { useCallback, useEffect, useState } from 'react';
import { appFetch } from './apiResolution';
import type { ExecutiveOverview } from '../../shared/executiveOverview';

/**
 * Loads GET /api/executive/overview: census and lens metrics computed by the server from the real stores.
 * Pass a changing refreshKey (for example a mutation tick) to reload.
 */
export function useExecutiveOverview(refreshKey: number | string = 0) {
  const [overview, setOverview] = useState<ExecutiveOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await appFetch('/api/executive/overview');
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.overview) {
        setError(data?.error || `The overview could not be loaded (HTTP ${res.status}).`);
        return;
      }
      setOverview(data.overview as ExecutiveOverview);
      setError(null);
    } catch {
      setError('The overview could not be loaded. Check your connection and try again.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load, refreshKey]);

  return { overview, loading, error, reload: load };
}
