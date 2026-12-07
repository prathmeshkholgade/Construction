import { useSyncExternalStore } from 'react';

// Below Tailwind's sm (640 px) the tree rows keep only their ⋯ menu (figma.md, "Narrow screens").
const QUERY = '(max-width: 639.98px)';

const subscribe = (onChange) => {
  if (typeof window.matchMedia !== 'function') return () => {};
  const list = window.matchMedia(QUERY);
  list.addEventListener('change', onChange);
  return () => list.removeEventListener('change', onChange);
};
const isNarrow = () => typeof window.matchMedia === 'function' && window.matchMedia(QUERY).matches;

/** True on narrow screens. False where the browser cannot tell (jsdom). */
export function useIsNarrow() {
  return useSyncExternalStore(subscribe, isNarrow, () => false);
}
