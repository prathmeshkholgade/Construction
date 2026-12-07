import { STRUCTURE_MAX_LEVEL } from '@construction/shared';
import { RowMenu } from '../ui/RowMenu.jsx';

/**
 * The ⋯ menu of a tree row (README, "The ⋯ menu"), built on the shared RowMenu. Its ⋮ icon is
 * turned a quarter, so it shows Figma's ⋯. onAction(action, item), with action one of
 * specifications, addChild, generate, edit, moveUp, moveDown, delete.
 * withGenerate adds Generate, for narrow screens where the row's own button is hidden.
 * className sizes the white box (Figma: 32 px, 28 px on level 3).
 */
export function StructureItemMenu({
  item,
  siblingIndex,
  siblingCount,
  limitReached = false,
  withGenerate = false,
  className = 'size-8',
  onAction,
}) {
  const canHaveChildren = item.level < STRUCTURE_MAX_LEVEL;
  const entries = [
    { action: 'specifications', label: 'Add specification' },
    canHaveChildren && { action: 'addChild', label: 'Add Level', disabled: limitReached },
    canHaveChildren &&
      withGenerate && { action: 'generate', label: 'Generate', disabled: limitReached },
    { action: 'edit', label: 'Edit' },
    siblingIndex > 0 && { action: 'moveUp', label: 'Move up' },
    siblingIndex < siblingCount - 1 && { action: 'moveDown', label: 'Move down' },
    { action: 'delete', label: 'Delete', tone: 'danger' },
  ].filter(Boolean);

  return (
    <span
      className={`flex shrink-0 items-center justify-center rounded-control bg-surface [&_img]:rotate-90 ${className}`}
    >
      <RowMenu
        label={`Actions for ${item.name}`}
        items={entries.map(({ action, ...entry }) => ({
          ...entry,
          onSelect: () => onAction(action, item),
        }))}
      />
    </span>
  );
}
