import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { hasUpdate } from './playStore';

/** Long enough that a trip to the email app or the file picker never counts as a new visit. */
export const NEW_VISIT_MS = 30 * 60_000;

/** True once Google Play has a newer version. Checked at each visit: on opening, and on coming back after a while. */
export function useUpdateCheck(): boolean {
  const [ready, setReady] = useState(false);
  const leftAt = useRef<number | null>(null);

  const check = useCallback(() => {
    hasUpdate().then(found => {
      if (found) setReady(true);
    });
  }, []);

  useEffect(() => {
    check();
    const { remove } = AppState.addEventListener('change', state => {
      if (state === 'background') leftAt.current = Date.now();
      if (state !== 'active' || leftAt.current === null) return;
      if (Date.now() - leftAt.current >= NEW_VISIT_MS) check();
      leftAt.current = null;
    });
    return remove;
  }, [check]);

  return ready;
}
