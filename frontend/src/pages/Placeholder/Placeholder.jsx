/** Stands in for a page that a later ticket builds. Deleted with the last one. */
export function Placeholder({ title }) {
  return (
    <div className="p-4">
      <h1 className="text-title font-bold">{title}</h1>
      <p className="text-body text-text-muted">This page is not built yet.</p>
    </div>
  );
}
