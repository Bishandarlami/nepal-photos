'use client';

import { useEffect, useState } from 'react';

export type Theme = 'dark' | 'light';

const DARK = '(prefers-color-scheme: dark)';

const read = (): Theme =>
  typeof window !== 'undefined' && window.matchMedia(DARK).matches
    ? 'dark'
    : 'light';

/** follows the visitor's device setting, including live changes */
export function useTheme() {
  const [theme, setTheme] = useState<Theme>(read);

  useEffect(() => {
    const media = window.matchMedia(DARK);
    const update = () => setTheme(read());
    update();
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, []);

  return theme;
}
