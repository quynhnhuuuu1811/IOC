import { useEffect, useState } from 'react';

const KEY = 'aioc_theme';
export function useTheme() {
  const [dark, setDark] = useState(() => document.documentElement.classList.contains('dark'));
  useEffect(() => { document.documentElement.classList.toggle('dark', dark); localStorage.setItem(KEY, dark ? 'dark' : 'light'); }, [dark]);
  return { dark, toggle: () => setDark((d) => !d) };
}
export const applyStoredTheme = () => document.documentElement.classList.toggle('dark', localStorage.getItem(KEY) === 'dark');
