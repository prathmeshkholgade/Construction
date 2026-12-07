import { useState } from 'react';
import { useDispatch } from 'react-redux';
import { setPartnerStatus } from '../../slices/projectSlice.js';
import { ConfirmDialog } from '../ui/ConfirmDialog.jsx';

/**
 * Asks before deactivating or activating a partner on this project only (figma.md, "Screens
 * without a Figma frame"). partner: { partnerId, name, status }. onChanged(row) after saving.
 * Render it only while open.
 */
export function PartnerStatusDialog({ projectId, partner, onChanged, onCancel }) {
  const dispatch = useDispatch();
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState(null);
  const willDeactivate = partner.status !== 'inactive';
  const action = willDeactivate ? 'Deactivate' : 'Activate';

  const confirm = async () => {
    setIsSaving(true);
    setError(null);
    const result = await dispatch(
      setPartnerStatus({
        projectId,
        partnerId: String(partner.partnerId),
        status: willDeactivate ? 'inactive' : 'active',
      }),
    );
    setIsSaving(false);
    if (setPartnerStatus.fulfilled.match(result)) onChanged(result.payload);
    else setError(result.payload.message);
  };

  return (
    <ConfirmDialog
      title={`${action} ${partner.name}?`}
      confirmLabel={action}
      isLoading={isSaving}
      error={error}
      onConfirm={confirm}
      onCancel={onCancel}
    >
      {willDeactivate
        ? `${partner.name} becomes inactive on this project only. Its people keep their status, and nobody new can be added until it is activated again. Other projects are not changed.`
        : `${partner.name} becomes active on this project again, and people can be added to it. Other projects are not changed.`}
    </ConfirmDialog>
  );
}
