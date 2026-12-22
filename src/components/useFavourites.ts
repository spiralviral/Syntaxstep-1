import { useEffect, useState } from 'react';
import { VISUAL_STYLES } from '../visuals/catalog';

const FAVOURITES_KEY = 'syntaxstep_favourites_v1';
// Starred on first load; after that the saved list wins
const DEFAULT_FAVOURITES = '1,2,4,6-9,11-13,15,19,20,23,24,26,28,30-43,48,51,53-55,57,59,61,66-71,77-79,81,84,86-88,91,96-98,101,103-105,107,110-112,114,116,117,119-127,129,131-138,141-148,150,154,156,161,163,164,167,172,173,175,178,179,182,184,186,189,194-196,198,199,201,204,205,207,209,210,212,216,218,220,221,229,231,237,238,241,242,244,246,247,249,251,253,256,259,261,267-270,273,282';

function loadFavourites(): Set<string> {
  try {
    const saved = localStorage.getItem(FAVOURITES_KEY);
    if (saved) return new Set<string>(JSON.parse(saved));
  } catch {
    // storage unavailable or corrupt: fall back to defaults
  }
  const liked = new Set<number>();
  for (const part of DEFAULT_FAVOURITES.split(',')) {
    const [a, b = a] = part.split('-').map(Number);
    for (let n = a; n <= b; n++) liked.add(n);
  }
  return new Set(VISUAL_STYLES.filter((st) => liked.has(Number(st.index))).map((st) => st.id));
}

const CHANGED = 'syntaxstep-favourites';

/** Favourites shared by the catalog and the stage bar */
export function useFavourites() {
  const [favourites, setFavourites] = useState(loadFavourites);
  useEffect(() => {
    const sync = (e: Event) => setFavourites((e as CustomEvent<Set<string>>).detail);
    window.addEventListener(CHANGED, sync);
    return () => window.removeEventListener(CHANGED, sync);
  }, []);
  const toggle = (id: string) => {
    const next = new Set(favourites);
    if (!next.delete(id)) next.add(id);
    try {
      localStorage.setItem(FAVOURITES_KEY, JSON.stringify([...next]));
    } catch {
      // keep for this session only
    }
    window.dispatchEvent(new CustomEvent(CHANGED, { detail: next }));
  };
  return [favourites, toggle] as const;
}
