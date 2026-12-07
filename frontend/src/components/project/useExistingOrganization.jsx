import { partnerMessages } from '@construction/shared';
import { useState } from 'react';
import { useDispatch } from 'react-redux';
import { loadAvailablePartners } from '../../slices/projectSlice.js';
import { ChooseOrganizationDialog } from './ChooseOrganizationDialog.jsx';

/**
 * A name already used (README, "Partners"): after a 422 with details.existingPartnerId, offers
 * "Choose the existing organization", which opens the choose dialog with that partner chosen,
 * or says it is already on this project. Used by Add and Edit Organization.
 * Returns offer(error, name) to call after a failed save, the note for under the name, and the
 * dialog to render.
 */
export function useExistingOrganization({ projectId, onAdded }) {
  const dispatch = useDispatch();
  // The partner with the name just refused: { partnerId, name, note }.
  const [taken, setTaken] = useState(null);
  const [choose, setChoose] = useState(null);

  const offer = (error, name) => {
    const partnerId = error?.details?.existingPartnerId;
    setTaken(partnerId ? { partnerId, name, note: null } : null);
  };

  const chooseExisting = async () => {
    const result = await dispatch(loadAvailablePartners({ projectId, search: taken.name }));
    if (!loadAvailablePartners.fulfilled.match(result)) {
      setTaken({ ...taken, note: result.payload.message });
      return;
    }
    const isAvailable = result.payload.partners.some(({ id }) => id === taken.partnerId);
    if (isAvailable) setChoose({ search: taken.name, partnerId: taken.partnerId });
    else setTaken({ ...taken, note: partnerMessages.partnerId.alreadyOnProject });
  };

  const nameNote = taken && (
    <p className="text-caption text-text-muted">
      <button
        type="button"
        className="cursor-pointer font-semibold text-primary underline-offset-2 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-primary"
        onClick={chooseExisting}
      >
        Choose the existing organization
      </button>
      {taken.note && (
        <span role="status" className="block pt-1">
          {taken.note}
        </span>
      )}
    </p>
  );

  const dialog = choose && (
    <ChooseOrganizationDialog
      projectId={projectId}
      initialSearch={choose.search}
      chosenPartnerId={choose.partnerId}
      onAdded={onAdded}
      onCancel={() => setChoose(null)}
    />
  );

  return { offer, nameNote, dialog };
}
