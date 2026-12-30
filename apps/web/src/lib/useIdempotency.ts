'use client';

import { useCallback, useRef } from 'react';

export function useIdempotencyKey() {
  const keyRef = useRef<string | null>(null);
  const get = useCallback(() => {
    keyRef.current ??= globalThis.crypto.randomUUID();
    return keyRef.current;
  }, []);
  const rotate = useCallback(() => {
    keyRef.current = globalThis.crypto.randomUUID();
  }, []);
  return { get, rotate };
}
