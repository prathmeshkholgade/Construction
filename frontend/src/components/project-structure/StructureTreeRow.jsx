import { projectStructureMessages as m, STRUCTURE_MAX_LEVEL } from '@construction/shared';
import caretDownIcon from '../../assets/project-structure/caret-down.svg';
import caretDownSmallIcon from '../../assets/project-structure/caret-down-small.svg';
import caretRightIcon from '../../assets/project-structure/caret-right.svg';
import caretRightSmallIcon from '../../assets/project-structure/caret-right-small.svg';
import dragHandleIcon from '../../assets/project-structure/drag-handle.svg';
import generateIcon from '../../assets/project-structure/generate.svg';
import level1Icon from '../../assets/project-structure/level1-icon.svg';
import level1OpenIcon from '../../assets/project-structure/level1-icon-open.svg';
import level2Icon from '../../assets/project-structure/level2-icon.svg';
import level3Icon from '../../assets/project-structure/level3-icon.svg';
import pencilIcon from '../../assets/project-structure/pencil.svg';
import plusSmallIcon from '../../assets/project-structure/plus-small.svg';
import { StructureItemMenu } from './StructureItemMenu.jsx';
import { highlightParts, LEVEL_ROLES } from './structureTree.js';

// The three row looks of Figma (frames 2019:36237 and 2019:35588): one per level, and an open
// look for an expanded level 1 or 2 row. Item types are free text, so the icon is per level.
const LOOKS = {
  1: {
    // Closed: 40 px high (Figma "Branch Item"), open: 48 px with its tools.
    row: 'px-2',
    closed: 'min-h-10 rounded-sm py-1',
    open: 'min-h-12 rounded-control bg-control-soft py-2',
    caret: 'size-5',
    caretIcons: [caretRightIcon, caretDownIcon],
    name: 'text-action font-bold text-text',
    openName: 'text-section font-bold text-primary-strong',
    count: 'text-placeholder',
    openCount: 'text-text-muted',
    tool: 'size-8',
  },
  2: {
    // 40 px with the 32 px tools inside (Figma: 6 px padding around 28 px of content).
    row: 'min-h-10 rounded-md px-1.5 py-1',
    open: 'bg-control-soft/70',
    caret: 'size-4',
    caretIcons: [caretRightSmallIcon, caretDownSmallIcon],
    name: 'text-action font-semibold text-text',
    count: 'text-placeholder',
    tool: 'size-8',
  },
  3: {
    row: 'min-h-9 rounded-control bg-control-soft/40 p-1',
    name: 'text-tree-leaf font-medium text-text',
    count: 'text-placeholder',
    tool: 'size-7',
  },
};

const CHIP =
  'inline-flex shrink-0 items-center rounded-xs px-1.5 text-chip whitespace-nowrap text-text-muted';
const TOOL_BUTTON =
  'flex shrink-0 cursor-pointer items-center justify-center rounded-control bg-surface outline-none hover:bg-tint focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-not-allowed disabled:opacity-60';
const TEXT_TOOL = `${TOOL_BUTTON} h-8 gap-2 px-3.5 text-tool font-bold whitespace-nowrap text-primary-strong`;

/** The search match in a name or code, marked. */
function Highlighted({ value, search }) {
  return highlightParts(value, search).map((part, index) =>
    part.match ? (
      <mark key={index} className="rounded-xs bg-tint-strong text-inherit">
        {part.text}
      </mark>
    ) : (
      part.text
    ),
  );
}

/** The type icon of a level: a box on level 1 (orange when open), a plain icon below. */
function TypeIcon({ item, isOpen }) {
  if (item.level === 1) {
    return (
      <span
        className={`flex size-6 shrink-0 items-center justify-center ${isOpen ? 'rounded-sm bg-warm' : 'rounded-xs bg-secondary'}`}
        title={item.itemType}
      >
        <img src={isOpen ? level1OpenIcon : level1Icon} alt={item.itemType} />
      </span>
    );
  }
  return (
    <span className="flex shrink-0 items-center justify-center" title={item.itemType}>
      <img src={item.level === 2 ? level2Icon : level3Icon} alt={item.itemType} />
    </span>
  );
}

/**
 * One item of the tree: caret, type icon, name, level label, code, specification values, counts
 * of what is below, and the tools. mode "editor" shows Figma's row buttons, "published" only the
 * ⋯ menu; both only with canManage. Tools show on hover and keyboard focus, and always on an open
 * row, a level 3 row, a touch screen or a narrow screen (then only ⋯).
 */
export function StructureTreeRow({
  item,
  counts,
  hasChildren,
  isOpen,
  onToggle,
  mode = 'published',
  canManage = false,
  isNarrow = false,
  siblingIndex,
  siblingCount,
  limitReached = false,
  search = '',
  onAction,
}) {
  const look = LOOKS[item.level];
  const open = isOpen && hasChildren;
  const canHaveChildren = item.level < STRUCTURE_MAX_LEVEL;
  const rowTools = mode === 'editor' && !isNarrow;
  const alwaysShown = open || item.level === STRUCTURE_MAX_LEVEL || isNarrow;
  const limitTitle = limitReached ? m.tooManyItems : undefined;

  return (
    <div
      className={`group flex w-full items-center justify-between gap-2 ${look.row} ${open ? look.open : `${look.closed ?? ''} focus-within:bg-control-soft/50 hover:bg-control-soft/50`}`}
    >
      <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
        {item.level < STRUCTURE_MAX_LEVEL &&
          (hasChildren ? (
            <button
              type="button"
              className={`flex shrink-0 cursor-pointer items-center justify-center rounded-xs outline-none focus-visible:ring-2 focus-visible:ring-primary ${look.caret}`}
              aria-expanded={isOpen}
              aria-label={`${isOpen ? 'Collapse' : 'Expand'} ${item.name}`}
              onClick={onToggle}
            >
              <img src={look.caretIcons[isOpen ? 1 : 0]} alt="" />
            </button>
          ) : (
            <span className={`shrink-0 ${look.caret}`} aria-hidden="true" />
          ))}
        <TypeIcon item={item} isOpen={open} />
        <span
          className={`min-w-0 break-words ${open && look.openName ? look.openName : look.name}`}
        >
          <Highlighted value={item.name} search={search} />
        </span>
        {item.level === 1 && (
          <span className="inline-flex shrink-0 items-center rounded-xs bg-peach px-2 py-0.5 text-level font-bold whitespace-nowrap text-on-peach uppercase">
            {LEVEL_ROLES[1]}
          </span>
        )}
        <span className={`${CHIP} bg-secondary ${item.level === 1 ? 'h-5' : ''}`}>
          <Highlighted value={item.code} search={search} />
        </span>
        {item.specifications.map(({ name, value }) => (
          <span key={name} className={`${CHIP} bg-control-soft`} title={name}>
            {value}
          </span>
        ))}
        {counts && (
          <span
            className={`text-tree-count font-bold whitespace-nowrap ${open && look.openCount ? look.openCount : look.count}`}
          >
            {counts}
          </span>
        )}
      </div>

      {canManage && (
        <div
          className={`flex shrink-0 items-center gap-1 ${alwaysShown ? '' : 'opacity-0 group-focus-within:opacity-100 group-hover:opacity-100 pointer-coarse:opacity-100'}`}
        >
          {rowTools && canHaveChildren && (
            <button
              type="button"
              className={TEXT_TOOL}
              disabled={limitReached}
              title={limitTitle}
              onClick={() => onAction('addChild', item)}
            >
              <img src={plusSmallIcon} alt="" />
              Add Level {item.level + 1}
            </button>
          )}
          {rowTools && canHaveChildren && (
            <button
              type="button"
              className={TEXT_TOOL}
              disabled={limitReached}
              title={limitTitle}
              aria-label={`Generate under ${item.name}`}
              onClick={() => onAction('generate', item)}
            >
              <img src={generateIcon} alt="" />
              Generate
            </button>
          )}
          {rowTools && (
            <button
              type="button"
              className={`${TOOL_BUTTON} ${look.tool}`}
              aria-label={`Edit ${item.name}`}
              onClick={() => onAction('edit', item)}
            >
              <img src={pencilIcon} alt="" />
            </button>
          )}
          {rowTools && (
            <span
              className={`flex shrink-0 cursor-grab items-center justify-center rounded-control bg-surface ${look.tool}`}
              title="Drag to reorder"
              aria-hidden="true"
            >
              <img src={dragHandleIcon} alt="" />
            </span>
          )}
          <StructureItemMenu
            item={item}
            siblingIndex={siblingIndex}
            siblingCount={siblingCount}
            limitReached={limitReached}
            withGenerate={mode === 'editor' && isNarrow}
            className={look.tool}
            onAction={onAction}
          />
        </div>
      )}
    </div>
  );
}
