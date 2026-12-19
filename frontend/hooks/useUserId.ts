import { useEffect, useState } from 'react';

import { ensureSession } from '@/lib/auth';

/** Stable per-install user id (null until loaded from storage). */
export function useUserId(): string | null {
  const [userId, setUserId] = useState<string | null>(null);
  useEffect(() => {
    let mounted = true;
    ensureSession().then((id) => mounted && setUserId(id));
    return () => {
      mounted = false;
    };
  }, []);
  return userId;
}
