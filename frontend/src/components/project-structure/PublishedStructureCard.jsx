import collapseAllIcon from '../../assets/project-structure/collapse-all.svg';
import expandAllIcon from '../../assets/project-structure/expand-all.svg';
import levelsIcon from '../../assets/project-structure/levels.svg';
import publishedCheckIcon from '../../assets/project-structure/published-check.svg';
import { CountPill } from '../ui/CountPill.jsx';
import { SearchInput } from '../ui/SearchInput.jsx';
import { StructureTree } from './StructureTree.jsx';

const TOOL =
  'flex h-7 shrink-0 cursor-pointer items-center gap-1 rounded-xs px-2.5 text-tree-count font-bold text-text-muted outline-none hover:bg-control-soft focus-visible:ring-2 focus-visible:ring-primary';

const count = (n, one, many) => `${n} ${n === 1 ? one : many}`;

/**
 * The published structure (Figma 2019:35761): search, Expand All and Collapse All, the counts,
 * the tree, and the footer. view: the tree state of useStructure. canManage shows the ⋯ menus
 * and the root's "Add Level".
 */
export function PublishedStructureCard({ structure, view, canManage, onAction, onMove }) {
  return (
    <section
      className="overflow-hidden rounded-2xl border border-outline-cool/50 bg-surface shadow-control"
      aria-label="Project structure"
    >
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-outline-cool/40 px-4 pt-2.5 pb-2.75">
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <SearchInput
            className="w-full sm:w-83.5"
            label="Search structure"
            placeholder="Search structure..."
            value={view.search}
            onChange={view.setSearch}
            shortcutKey="f"
          />
          <span
            className="hidden h-4 w-px bg-outline-cool/40 sm:mx-1 sm:block"
            aria-hidden="true"
          />
          <button type="button" className={TOOL} onClick={view.expandAll}>
            <img src={expandAllIcon} alt="" />
            Expand All
          </button>
          <button type="button" className={TOOL} onClick={view.collapseAll}>
            <img src={collapseAllIcon} alt="" />
            Collapse All
          </button>
        </div>
        <div className="flex items-center gap-3">
          <CountPill variant="plain" icon={levelsIcon}>
            {count(structure.levelCount, 'Level', 'Levels')}
          </CountPill>
          <span className="text-badge font-bold text-outline-cool/60" aria-hidden="true">
            •
          </span>
          <CountPill variant="plain">
            {count(structure.itemCount, 'Node Total', 'Nodes Total')}
          </CountPill>
        </div>
      </div>

      <div className="px-4 pt-3 pb-3">
        <StructureTree
          structure={structure}
          mode="published"
          canManage={canManage}
          expandedIds={view.expandedIds}
          onToggle={view.toggle}
          search={view.search}
          onClearSearch={() => view.setSearch('')}
          onAction={onAction}
          onMove={onMove}
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-t border-outline-cool/40 bg-control-soft px-4 pt-2.75 pb-2.5">
        <p className="flex items-center gap-2 text-tree-leaf text-placeholder">
          <img src={publishedCheckIcon} alt="" />
          Hierarchy is published.
        </p>
        {canManage && (
          <p className="text-tree-count font-bold text-placeholder">
            Drag to reorder · Use ⋯ for item actions
          </p>
        )}
      </div>
    </section>
  );
}
