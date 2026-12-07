import { PROJECT_STRUCTURE_LIMITS, projectStructureMessages as m } from '@construction/shared';
import { useMemo, useState } from 'react';
import generateIcon from '../../assets/project-structure/generate.svg';
import plusAddIcon from '../../assets/project-structure/plus-add.svg';
import { StructureRootCard } from './StructureRootCard.jsx';
import { StructureTreeRow } from './StructureTreeRow.jsx';
import { childrenByParent, countByType, countsText, searchItems } from './structureTree.js';
import { useIsNarrow } from './useIsNarrow.js';

// Spacing and connector lines per list level, from Figma 2019:36237. stem: the height of the
// horizontal line from the top of a row; gap: the space between rows.
const LISTS = {
  1: { wrapper: 'pl-6', top: 16, gap: 6 },
  2: { wrapper: 'pl-[46px] pt-1', top: 0, gap: 4 },
  3: { wrapper: 'pl-9 pt-0.5', top: 8, gap: 8 },
};
const STEM = { 1: 16, 2: 19, 3: 18, add: 20 };
// A closed level 1 row has 4 px above and below it (Figma "Branch Item:margin").
const closedLevel1Pad = 4;

const ADD_BUTTON =
  'flex h-10 shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-control bg-control-soft px-5 text-add font-semibold text-text-muted outline-none hover:bg-tint focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-not-allowed disabled:opacity-60';

/** What is below each item: "3 Floors · 8 Units", one pass over the items. */
function countsPerItem(items) {
  const byId = new Map(items.map((item) => [item.id, item]));
  const below = new Map();
  for (const item of items) {
    for (let parent = byId.get(item.parentId); parent; parent = byId.get(parent.parentId)) {
      if (!below.has(parent.id)) below.set(parent.id, []);
      below.get(parent.id).push(item);
    }
  }
  return new Map([...below].map(([id, list]) => [id, countsText(countByType(list))]));
}

/** One list entry with its connector lines: a vertical line down to its stem, and the stem. */
function Branch({
  isFirst,
  isLast,
  padTop = 0,
  padBottom = 0,
  gap,
  firstTop,
  stem,
  children,
  ...props
}) {
  const top = (isFirst ? firstTop : 0) + padTop;
  return (
    <li
      className="relative"
      style={{ paddingTop: top, paddingBottom: (isLast ? 0 : gap) + padBottom }}
      {...props}
    >
      <span
        className="absolute top-0 -left-4 w-px bg-tint-strong"
        style={{ height: isLast ? top + stem + 1 : '100%' }}
        aria-hidden="true"
      />
      <span
        className="absolute -left-4 h-px w-4 bg-tint-strong"
        style={{ top: top + stem }}
        aria-hidden="true"
      />
      {children}
    </li>
  );
}

/**
 * The whole tree of a structure under its root card (README, "The structure"). The page keeps
 * which rows are open (expandedIds, onToggle) for Expand All and Collapse All, and the search
 * text. While searching, the matches and their ancestors are shown open, with the match marked.
 * onAction(action, item) for the rows and the root (item null: "addChild" or "generate").
 * onMove(item, position): a row dropped on a sibling, position 1 = first.
 */
export function StructureTree({
  structure,
  mode = 'published',
  canManage = false,
  expandedIds,
  onToggle,
  search = '',
  onClearSearch,
  onAction,
  onMove,
}) {
  const isNarrow = useIsNarrow();
  const [dragged, setDragged] = useState(null);
  const [dropTargetId, setDropTargetId] = useState(null);
  const { items } = structure;
  const children = useMemo(() => childrenByParent(items), [items]);
  const counts = useMemo(() => countsPerItem(items), [items]);
  const found = useMemo(() => searchItems(items, search), [items, search]);
  const limitReached = structure.itemCount >= PROJECT_STRUCTURE_LIMITS.maxItemsPerProject;
  const canDrag = canManage && !found && Boolean(onMove);

  const dragProps = (item, siblings) =>
    canDrag
      ? {
          draggable: true,
          onDragStart: (event) => {
            event.dataTransfer.effectAllowed = 'move';
            event.dataTransfer.setData('text/plain', String(item.id));
            setDragged(item);
          },
          onDragEnd: () => {
            setDragged(null);
            setDropTargetId(null);
          },
          onDragOver: (event) => {
            if (!dragged || dragged.parentId !== item.parentId || dragged.id === item.id) return;
            event.preventDefault();
            event.stopPropagation();
            setDropTargetId(item.id);
          },
          onDrop: (event) => {
            if (!dragged || dragged.parentId !== item.parentId) return;
            event.preventDefault();
            event.stopPropagation();
            const position = siblings.findIndex(({ id }) => id === item.id) + 1;
            const from = siblings.findIndex(({ id }) => id === dragged.id) + 1;
            if (position !== from) onMove(dragged, position);
            setDragged(null);
            setDropTargetId(null);
          },
        }
      : {};

  function renderList(parentId, level) {
    const siblings = children.get(parentId) ?? [];
    const shown = found ? siblings.filter(({ id }) => found.visible.has(id)) : siblings;
    const list = LISTS[level];
    const withAdd = level === 1 && mode === 'editor' && canManage && !found;
    if (shown.length === 0 && !withAdd) return null;

    return (
      <div className={list.wrapper}>
        <ul className="relative flex flex-col pl-4">
          {shown.map((item, index) => {
            const hasChildren = (children.get(item.id) ?? []).length > 0;
            const isOpen = found ? hasChildren : expandedIds.has(item.id);
            const closedPad = level === 1 && !(isOpen && hasChildren) ? closedLevel1Pad : 0;
            return (
              <Branch
                key={item.id}
                isFirst={index === 0}
                isLast={index === shown.length - 1 && !withAdd}
                firstTop={list.top}
                padTop={closedPad}
                padBottom={closedPad}
                gap={list.gap}
                stem={STEM[level]}
              >
                <div
                  className={`rounded-control ${dropTargetId === item.id ? 'ring-2 ring-primary' : ''} ${dragged?.id === item.id ? 'opacity-50' : ''}`}
                  {...dragProps(item, siblings)}
                >
                  <StructureTreeRow
                    item={item}
                    counts={counts.get(item.id)}
                    hasChildren={hasChildren}
                    isOpen={isOpen}
                    onToggle={() => onToggle(item.id)}
                    mode={mode}
                    canManage={canManage}
                    isNarrow={isNarrow}
                    siblingIndex={siblings.indexOf(item)}
                    siblingCount={siblings.length}
                    limitReached={limitReached}
                    search={found?.text ?? ''}
                    onAction={onAction}
                  />
                </div>
                {hasChildren && isOpen && renderList(item.id, level + 1)}
              </Branch>
            );
          })}
          {withAdd && (
            <Branch
              isFirst={shown.length === 0}
              isLast
              firstTop={list.top}
              padTop={6}
              gap={0}
              stem={STEM.add}
            >
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  className={ADD_BUTTON}
                  disabled={limitReached}
                  title={limitReached ? m.tooManyItems : undefined}
                  onClick={() => onAction('addChild', null)}
                >
                  <img src={plusAddIcon} alt="" />
                  {shown.length === 0 ? 'Add Level' : 'Add Level 1'}
                </button>
                {shown.length === 0 && (
                  <button
                    type="button"
                    className={ADD_BUTTON}
                    disabled={limitReached}
                    title={limitReached ? m.tooManyItems : undefined}
                    onClick={() => onAction('generate', null)}
                  >
                    <img src={generateIcon} alt="" />
                    Generate
                  </button>
                )}
              </div>
            </Branch>
          )}
        </ul>
      </div>
    );
  }

  return (
    <div className="flex flex-col">
      <StructureRootCard
        projectName={structure.projectName}
        wbsId={structure.wbsId}
        mode={mode}
        canManage={canManage}
        limitReached={limitReached}
        onAddLevel={() => onAction('addChild', null)}
        onGenerate={() => onAction('generate', null)}
      />
      {found && found.matches.size === 0 ? (
        <p className="flex flex-wrap items-center gap-2 px-6 pt-4 text-action text-text-muted">
          No items match &lsquo;{search.trim()}&rsquo;.
          <button
            type="button"
            className="cursor-pointer font-semibold text-primary underline outline-none focus-visible:ring-2 focus-visible:ring-primary"
            onClick={onClearSearch}
          >
            Clear search
          </button>
        </p>
      ) : (
        renderList(null, 1)
      )}
    </div>
  );
}
