/** "Project Structure" and its intro (Figma 2019:36102). The top bar holds the page's h1. */
export function StructurePageTitle() {
  return (
    <div className="flex flex-col gap-0.5 pt-3 pb-2">
      <h2 className="text-page-title font-semibold text-primary-strong">Project Structure</h2>
      <p className="max-w-139 text-cell text-text-muted">
        Define how your project is organized. Create a structure that matches the way your project
        is planned, managed, and executed.
      </p>
    </div>
  );
}
