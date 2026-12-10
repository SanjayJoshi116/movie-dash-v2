import { useState } from 'react';
import { readPref, writePref } from '../utils/preferences';

/**
 * A page size remembered in this browser (`preferences.ts`): the saved size if it is still one of
 * `options`, else `fallback`. The setter saves only a size the user changed.
 */
export function usePageSizePref(key: string, options: readonly string[], fallback: number): [number, (size: number) => void] {
  const [size, setSize] = useState(() => Number(readPref(key, options) ?? fallback));
  const update = (next: number) => {
    if (next !== size) writePref(key, String(next));
    setSize(next);
  };
  return [size, update];
}
