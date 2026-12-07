import { useEffect, useRef } from 'react';
import searchIcon from '../../assets/icons/search-small.svg';

const isMac = () => /Mac|iPhone|iPad/.test(globalThis.navigator?.userAgent ?? '');

/**
 * The search box of Figma ("Search structure…"). It only reports what is typed: the page
 * filters. label: read by screen readers (the box has no visible label).
 * shortcutKey (for example "f"): Ctrl or ⌘ with that key focuses the box, and the key is shown
 * at the right ("⌘F" on a Mac, "Ctrl F" elsewhere).
 */
export function SearchInput({ label, value, onChange, placeholder, shortcutKey, className = '' }) {
  const ref = useRef(null);

  useEffect(() => {
    if (!shortcutKey) return undefined;
    const onKeyDown = (event) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === shortcutKey) {
        event.preventDefault();
        ref.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [shortcutKey]);

  const keyLabel = shortcutKey && `${isMac() ? '⌘' : 'Ctrl '}${shortcutKey.toUpperCase()}`;

  return (
    <div className={`relative h-10 ${className}`}>
      <img
        className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2"
        src={searchIcon}
        alt=""
      />
      <input
        ref={ref}
        className={`h-full w-full rounded-control border border-outline-cool/40 bg-control-soft pl-8.25 text-caption text-text outline-none placeholder:text-placeholder focus-visible:ring-2 focus-visible:ring-primary ${keyLabel ? 'pr-12.25' : 'pr-3'}`}
        type="search"
        aria-label={label}
        aria-keyshortcuts={
          keyLabel
            ? `Control+${shortcutKey.toUpperCase()} Meta+${shortcutKey.toUpperCase()}`
            : undefined
        }
        placeholder={placeholder}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
      {keyLabel && (
        <kbd className="pointer-events-none absolute top-1/2 right-2 -translate-y-1/2 rounded-xs border border-outline-cool/60 bg-surface px-1.25 py-px font-body text-kbd text-placeholder">
          {keyLabel}
        </kbd>
      )}
    </div>
  );
}
