import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  addItem,
  deleteItem,
  editItem,
  generateItems,
  moveErrorCleared,
  moveItem,
  saveSpecifications,
  selectMoveError,
} from '../../slices/projectStructureSlice.js';
import { Alert } from '../ui/Alert.jsx';
import { DeleteItemDialog } from './DeleteItemDialog.jsx';
import { GenerateDialog } from './GenerateDialog.jsx';
import { ItemDialog } from './ItemDialog.jsx';
import { SpecificationDialog } from './SpecificationDialog.jsx';

/**
 * The actions of the tree's buttons and ⋯ menus, for the editor and the published page:
 * onAction(action, item) opens the dialog of that action, and `dialogs` is the open dialog to
 * render. onMove(item, position) moves a row among its siblings (drag); Move up and Move down
 * come through onAction. The row moves at once; if saving fails it goes back and moveAlert says
 * why, until the next move or Dismiss. structure: the one shown, for the sibling positions.
 * onShown(parentId): called after an item was added, so the page opens its parent.
 */
export function useStructureActions(projectId, { structure, onShown } = {}) {
  const dispatch = useDispatch();
  const moveError = useSelector(selectMoveError);
  // A failed move of another page or project is not shown here.
  useEffect(() => () => dispatch(moveErrorCleared()), [dispatch]);

  const onMove = (item, position) => dispatch(moveItem({ projectId, item, position }));
  const moveBy = (item, step) => {
    const siblings = structure.items.filter(({ parentId }) => parentId === item.parentId);
    const place = siblings.findIndex(({ id }) => id === item.id) + 1;
    onMove(item, place + step);
  };
  const [dialog, setDialog] = useState(null);
  const close = () => setDialog(null);

  const onAction = (action, item) => {
    if (action === 'addChild') setDialog({ type: 'add', parent: item });
    else if (action === 'edit') setDialog({ type: 'edit', item });
    else if (action === 'specifications') setDialog({ type: 'specifications', item });
    else if (action === 'delete') setDialog({ type: 'delete', item });
    else if (action === 'generate') setDialog({ type: 'generate', parent: item });
    else if (action === 'moveUp') moveBy(item, -1);
    else if (action === 'moveDown') moveBy(item, 1);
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
  } else if (dialog?.type === 'specifications') {
    dialogs = (
      <SpecificationDialog
        item={dialog.item}
        onClose={close}
        onSave={async (specifications) => {
          await dispatch(
            saveSpecifications({ projectId, itemId: dialog.item.id, specifications }),
          ).unwrap();
          close();
        }}
      />
    );
  } else if (dialog?.type === 'delete') {
    dialogs = (
      <DeleteItemDialog
        item={dialog.item}
        structure={structure}
        onClose={close}
        onDelete={async () => {
          await dispatch(deleteItem({ projectId, itemId: dialog.item.id })).unwrap();
          close();
        }}
      />
    );
  }

  if (dialog?.type === 'generate') {
    dialogs = (
      <GenerateDialog
        parent={dialog.parent}
        onClose={close}
        onGenerate={(values) => dispatch(generateItems({ projectId, values })).unwrap()}
        onDone={() => {
          close();
          if (dialog.parent) onShown?.(dialog.parent.id);
        }}
      />
    );
  }

  const moveAlert = moveError && (
    <Alert>
      <span className="font-semibold">The item could not be moved. </span>
      {moveError.message}{' '}
      <button
        type="button"
        className="cursor-pointer font-semibold underline outline-none focus-visible:ring-2 focus-visible:ring-primary"
        onClick={() => dispatch(moveErrorCleared())}
      >
        Dismiss
      </button>
    </Alert>
  );

  return { onAction, onMove, dialogs, moveAlert };
}
