import { useCallback, useEffect, useState } from 'react';

/**
 * Load data with loading / error / retry states.
 * `loader` receives an AbortSignal. It re-runs when `deps` change or on `retry()`.
 * Loading is derived (the stored result belongs to an older key), so the effect
 * only sets state from async callbacks.
 */
export function useApi(loader, deps) {
  const [attempt, setAttempt] = useState(0);
  const key = JSON.stringify([...deps, attempt]);
  const [state, setState] = useState({ key: null, data: null, error: null });

  useEffect(() => {
    const controller = new AbortController();
    loader(controller.signal).then(
      (data) => !controller.signal.aborted && setState({ key, data, error: null }),
      (error) => !controller.signal.aborted && setState({ key, data: null, error }),
    );
    return () => controller.abort();
    // `loader` is recreated every render; `key` captures its real inputs.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const retry = useCallback(() => setAttempt((n) => n + 1), []);
  const setData = useCallback(
    (updater) => setState((s) => ({ ...s, data: typeof updater === 'function' ? updater(s.data) : updater })),
    [],
  );
  const loading = state.key !== key;
  return { data: loading ? null : state.data, error: loading ? null : state.error, loading, retry, setData };
}
