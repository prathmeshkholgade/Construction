import arrowRightIcon from '../../assets/icons/arrow-right.svg';
import { Button } from '../ui/Button.jsx';

/**
 * "Build your project structure" (Figma 2019:36053): the module's own hero card, used only on
 * the structure page (product owner, 2026-12-07: the shared EmptyState has no badge, footnote
 * or large title). createTo: the editor's path, only for a user who can manage; without it the
 * card says the structure is not published yet.
 */
export function StructureEmptyState({ createTo }) {
  return (
    <section className="flex w-full flex-col items-center gap-4.75 rounded-card bg-surface px-4 py-8 text-center shadow-control sm:px-10 lg:px-38">
      <div className="flex w-full max-w-168 flex-col items-center gap-2">
        <p className="mb-3 inline-flex items-center gap-2 rounded-xl bg-control-soft px-3 py-1 text-hero-tag font-semibold text-primary-strong uppercase">
          <span className="size-1.5 shrink-0 rounded-xl bg-accent" aria-hidden="true" />
          Unconfigured work breakdown structure (WBS)
        </p>
        <h3 className="text-hero-title font-semibold text-primary-strong">
          Build your project structure
        </h3>
        <p className="max-w-158 pt-1 pb-5 text-body text-text-muted">
          Every construction project is organized differently. Create your own hierarchy of phases,
          buildings, floors, areas, work packages, or any custom levels required for this project.
        </p>
      </div>
      <div className="flex flex-col items-center">
        {createTo ? (
          <>
            <Button to={createTo} size="medium" endIcon={arrowRightIcon} className="shadow-control">
              Create Project Structure
            </Button>
            <p className="pt-3 text-tree-leaf text-placeholder">
              You can add, rename, reorder or remove items at any time.
            </p>
          </>
        ) : (
          <p className="text-tree-leaf text-placeholder">
            The project structure has not been published yet.
          </p>
        )}
      </div>
    </section>
  );
}
