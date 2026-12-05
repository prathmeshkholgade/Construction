/** An icon over the left end of a control with pl-11. Clicks go through it. */
export function ControlIcon({ src }) {
  return (
    <span className="pointer-events-none absolute inset-y-0 left-0 flex w-11 items-center justify-center">
      <img src={src} alt="" />
    </span>
  );
}
