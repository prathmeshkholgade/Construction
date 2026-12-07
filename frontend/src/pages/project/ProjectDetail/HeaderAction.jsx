/** "+ Add Organization" and "+ Add Milestone" at the right of a table's header, as in Figma. */
export function HeaderAction({ onClick, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex h-[38px] cursor-pointer items-center rounded-control bg-control-soft px-5 text-caption font-semibold tracking-[0.13px] whitespace-nowrap text-text outline-none hover:bg-secondary focus-visible:ring-2 focus-visible:ring-primary"
    >
      {children}
    </button>
  );
}
