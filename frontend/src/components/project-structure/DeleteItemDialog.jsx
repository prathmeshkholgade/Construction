import { useState } from 'react';
import deleteHeaderIcon from '../../assets/project-structure/delete-header.svg';
import deleteWhiteIcon from '../../assets/project-structure/delete-white.svg';
import { CountPill } from '../ui/CountPill.jsx';
import { Dialog } from '../ui/Dialog.jsx';
import { childrenByParent, countByType, descendantsOf, plural } from './structureTree.js';

const items = (count) => `${count} ${count === 1 ? 'item' : 'items'}`;

/**
 * "Delete item?" (Figma 2019:37816): names the item, the items directly below it and how many
 * more are below those, and counts per item type what is removed, the item itself first, from
 * the loaded tree. onDelete() rejects with the API error, shown in the dialog.
 */
export function DeleteItemDialog({ item, structure, onDelete, onClose }) {
  const [isDeleting, setIsDeleting] = useState(false);
  const [error, setError] = useState(null);
  const children = childrenByParent(structure.items).get(item.id) ?? [];
  const below = descendantsOf(structure.items, item.id);
  const deeper = below.length - children.length;
  const impact = countByType(below).sort(
    (a, b) => a.level - b.level || a.itemType.localeCompare(b.itemType),
  );

  const confirm = async () => {
    setIsDeleting(true);
    setError(null);
    try {
      await onDelete();
    } catch (apiError) {
      setError(apiError.message);
      setIsDeleting(false);
    }
  };

  return (
    <Dialog
      tone="danger"
      size="small"
      icon={deleteHeaderIcon}
      title="Delete item?"
      description={
        <>
          You are about to delete{' '}
          <span className="font-semibold text-text">&apos;{item.name}&apos;</span>.
        </>
      }
      confirmLabel="Delete"
      confirmIcon={deleteWhiteIcon}
      isLoading={isDeleting}
      error={error}
      onConfirm={confirm}
      onCancel={onClose}
    >
      <div className="flex flex-col gap-2 rounded-sm bg-destructive-soft/20 p-3">
        <p className="text-tree-leaf text-text">
          {children.length === 0 ? (
            'This item has no items below it.'
          ) : (
            <>
              This item contains{' '}
              <span className="font-semibold">{items(children.length)} directly below it</span> (
              {children.map(({ name }) => name).join(', ')})
              {deeper > 0 && (
                <>
                  {' '}
                  and <span className="font-semibold">{items(deeper)} below those</span>
                </>
              )}
              . Deleting it removes all of them from the structure.
            </>
          )}
        </p>
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <span className="text-badge font-bold text-placeholder uppercase">Impact:</span>
          <ul className="flex flex-wrap items-center gap-1.5">
            {[{ itemType: item.itemType, count: 1, isItem: true }, ...impact].map(
              ({ itemType, count, isItem }, index) => (
                <li key={`${itemType}-${index}`} className="flex items-center gap-1.5">
                  {index > 0 && (
                    <span
                      className="text-tree-count font-bold text-outline-cool"
                      aria-hidden="true"
                    >
                      •
                    </span>
                  )}
                  <CountPill variant="raised" tone={isItem ? 'danger' : 'default'}>
                    {count} {plural(itemType, count)}
                  </CountPill>
                </li>
              ),
            )}
          </ul>
        </div>
      </div>
    </Dialog>
  );
}
