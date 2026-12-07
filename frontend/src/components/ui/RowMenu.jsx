import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import dotsIcon from '../../assets/icons/row-menu.svg';

const GAP = 4;

/**
 * The "⋮" button of a table row and its menu (Figma "Options"). label names the row for screen
 * readers, for example "Actions for ABC Construction". items: [{ label, onSelect, tone, disabled }],
 * tone "danger" is red. The menu floats above the page (position fixed), so a scrolling table
 * does not cut it off. Arrow keys move, Enter chooses, Escape closes and returns to the button.
 */
export function RowMenu({ label, items }) {
  const id = useId();
  const buttonRef = useRef(null);
  const menuRef = useRef(null);
  const [position, setPosition] = useState(null); // null: closed
  const isOpen = position !== null;

  const close = useCallback((returnFocus = false) => {
    setPosition(null);
    if (returnFocus) buttonRef.current?.focus();
  }, []);

  const open = () => {
    const rect = buttonRef.current.getBoundingClientRect();
    setPosition({ top: rect.bottom + GAP, right: window.innerWidth - rect.right, anchor: rect });
  };

  // Above the button when there is no room below; then the first item gets the focus.
  useLayoutEffect(() => {
    if (!isOpen) return;
    const menu = menuRef.current;
    const { height } = menu.getBoundingClientRect();
    const { anchor } = position;
    if (anchor.bottom + GAP + height > window.innerHeight && anchor.top - GAP - height >= 0) {
      menu.style.top = `${anchor.top - GAP - height}px`;
    }
    // Without scrolling: a browser that scrolls the table to the focused item would fire a
    // scroll, and any scroll closes the menu.
    menu.querySelector('[role="menuitem"]:not(:disabled)')?.focus({ preventScroll: true });
  }, [isOpen, position]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const onPointerDown = (event) => {
      if (!menuRef.current?.contains(event.target) && !buttonRef.current?.contains(event.target)) {
        close();
      }
    };
    const onMove = () => close();
    document.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('resize', onMove);
    window.addEventListener('scroll', onMove, true);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('resize', onMove);
      window.removeEventListener('scroll', onMove, true);
    };
  }, [isOpen, close]);

  const onMenuKeyDown = (event) => {
    const enabled = [...menuRef.current.querySelectorAll('[role="menuitem"]:not(:disabled)')];
    const index = enabled.indexOf(document.activeElement);
    const moves = {
      ArrowDown: (index + 1) % enabled.length,
      ArrowUp: (index - 1 + enabled.length) % enabled.length,
      Home: 0,
      End: enabled.length - 1,
    };
    if (event.key in moves) {
      event.preventDefault();
      enabled[moves[event.key]]?.focus();
    } else if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation(); // not the Escape of a dialog around the table
      close(true);
    } else if (event.key === 'Tab') {
      close();
    }
  };

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        className="flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-xs outline-none hover:bg-control-soft focus-visible:ring-2 focus-visible:ring-primary"
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={isOpen}
        aria-controls={isOpen ? `${id}-menu` : undefined}
        onClick={() => (isOpen ? close() : open())}
      >
        <img src={dotsIcon} alt="" />
      </button>
      {isOpen && (
        <div
          ref={menuRef}
          id={`${id}-menu`}
          role="menu"
          aria-label={label}
          className="fixed z-30 flex min-w-38.75 flex-col overflow-hidden rounded-control bg-surface pt-2 shadow-menu"
          style={{ top: position.top, right: position.right }}
          onKeyDown={onMenuKeyDown}
        >
          {items.map((item) => (
            <button
              key={item.label}
              type="button"
              role="menuitem"
              tabIndex={-1}
              disabled={item.disabled}
              className={`cursor-pointer px-3 py-2 text-left text-menu font-semibold outline-none hover:bg-control-soft/50 focus:bg-control-soft/50 disabled:cursor-not-allowed disabled:opacity-60 ${item.tone === 'danger' ? 'text-destructive' : 'text-text'}`}
              onClick={() => {
                close(true);
                item.onSelect();
              }}
            >
              {item.label}
            </button>
          ))}
        </div>
      )}
    </>
  );
}
