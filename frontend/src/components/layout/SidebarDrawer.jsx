import { useEffect, useRef } from 'react';
import collapseIcon from '../../assets/icons/sidebar-collapse.svg';

/**
 * The menu of small screens: a modal dialog, so the focus stays inside and Escape closes it.
 * A dialog opened from inside it (log out) handles its own Escape.
 */
export function SidebarDrawer({ onClose, children }) {
  const ref = useRef(null);
  useEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  const onKeyDown = (event) => {
    if (event.key === 'Escape' && event.target.closest('dialog') === ref.current) {
      event.preventDefault();
      onClose();
    }
  };

  return (
    <dialog
      ref={ref}
      className="m-0 h-dvh max-h-none w-[249px] max-w-[calc(100%-3rem)] bg-transparent p-2 backdrop:bg-text/40 lg:hidden"
      aria-label="Menu"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onKeyDown={onKeyDown}
      onClick={(event) => {
        if (event.target === ref.current) onClose(); // a click on the backdrop
      }}
    >
      <div className="relative h-full">
        {children}
        <button
          type="button"
          className="absolute top-[22px] right-2 flex size-[26px] cursor-pointer items-center justify-center rounded-[7px] bg-control-soft shadow-[0_0_4px_0_rgb(0_0_0/0.08)] outline-none focus-visible:ring-2 focus-visible:ring-primary"
          aria-label="Close menu"
          onClick={onClose}
        >
          <img src={collapseIcon} alt="" />
        </button>
      </div>
    </dialog>
  );
}
