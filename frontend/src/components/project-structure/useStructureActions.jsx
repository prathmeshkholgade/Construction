import { useState } from 'react';
import { useDispatch } from 'react-redux';
import { addItem, editItem } from '../../slices/projectStructureSlice.js';
import { ItemDialog } from './ItemDialog.jsx';

/**
 * The actions of the tree's buttons and ⋯ menus, for the editor and the published page:
 * onAction(action, item) opens the dialog of that action, and `dialogs` is the open dialog to
 * render. onShown(parentId): called after an item was added, so the page opens its parent.
 */
export function useStructureActions(projectId, { onShown } = {}) {
  const dispatch = useDispatch();
  const [dialog, setDialog] = useState(null);
  const close = () => setDialog(null);

  const onAction = (action, item) => {
    if (action === 'addChild') setDialog({ type: 'add', parent: item });
    else if (action === 'edit') setDialog({ type: 'edit', item });
  };

  let dialogs = null;
  if (dialog?.type === 'add') {
    dialogs = (
      <ItemDialog
        parent={dialog.parent}
        onClose={close}
        onSave={async (values) => {
          await dispatch(addItem({ projectId, values })).unwrap();
          close();
          if (dialog.parent) onShown?.(dialog.parent.id);
        }}
      />
    );
  } else if (dialog?.type === 'edit') {
    dialogs = (
      <ItemDialog
        item={dialog.item}
        onClose={close}
        onSave={async (values) => {
          await dispatch(editItem({ projectId, itemId: dialog.item.id, values })).unwrap();
          close();
        }}
      />
    );
  }

  return { onAction, dialogs };
}
