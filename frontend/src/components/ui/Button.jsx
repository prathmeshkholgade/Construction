export function Button({ type = 'button', ...props }) {
  return (
    <button
      className="cursor-pointer rounded-control bg-primary px-4 py-2 text-on-primary disabled:cursor-not-allowed disabled:opacity-60"
      type={type}
      {...props}
    />
  );
}
