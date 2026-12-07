import { structureSpecificationsSchema } from '@construction/shared';
import { useId, useState } from 'react';
import { useAppForm } from '../../hooks/useAppForm.js';
import { applyServerErrors } from '../../utils/applyServerErrors.js';
import { Dialog } from '../ui/Dialog.jsx';
import { SpecificationRows } from './SpecificationRows.jsx';

/**
 * Add Specification (Figma 2019:37635, 2019:37685): the item's saved specifications as rows, to
 * add, change and remove; Save sends the whole list. Title "Add Specification" while the item
 * has none, "Specifications" when it has some. onSave(specifications) rejects with the API
 * error: row errors go under their fields, others in the alert.
 */
export function SpecificationDialog({ item, onSave, onClose }) {
  const formId = useId();
  const [formError, setFormError] = useState(null);
  const form = useAppForm({
    schema: structureSpecificationsSchema,
    defaultValues: {
      specifications: item.specifications.map(({ name, value }) => ({ name, value })),
    },
  });
  const { control, handleSubmit, formState } = form;

  const submit = handleSubmit(async ({ specifications }) => {
    setFormError(null);
    try {
      await onSave(specifications);
    } catch (error) {
      setFormError(applyServerErrors(error, form));
    }
  });

  return (
    <Dialog
      title={item.specifications.length > 0 ? 'Specifications' : 'Add Specification'}
      description="Attach dynamic, user-defined attribute keys and quantitative measurements to this structural node."
      confirmLabel="Save"
      formId={formId}
      isLoading={formState.isSubmitting}
      isConfirmDisabled={!formState.isDirty}
      error={formError}
      onCancel={onClose}
    >
      <form
        id={formId}
        // Figma has 8 px above and below the rows here; the shared Dialog body has 20 px.
        className="-my-3"
        noValidate
        onSubmit={submit}
        aria-label={`Specifications of ${item.name}`}
      >
        <SpecificationRows control={control} />
      </form>
    </Dialog>
  );
}
