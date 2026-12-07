import {
  createStructureItemSchema,
  PROJECT_STRUCTURE_LIMITS,
  updateStructureItemSchema,
} from '@construction/shared';
import { useId, useState } from 'react';
import { useWatch } from 'react-hook-form';
import plusIcon from '../../assets/icons/plus.svg';
import { useAppForm } from '../../hooks/useAppForm.js';
import { applyServerErrors } from '../../utils/applyServerErrors.js';
import { FormInput, FormLook } from '../form/index.js';
import { Dialog } from '../ui/Dialog.jsx';
import { SpecificationRows } from './SpecificationRows.jsx';

const LIMITS = PROJECT_STRUCTURE_LIMITS.item;
const FIELDS = [
  { name: 'itemType', label: 'Item type', placeholder: 'e.g. Tower, Floor, Unit' },
  { name: 'name', label: 'Name', placeholder: 'e.g. Tower A, Floor 01' },
  { name: 'code', label: 'Code', placeholder: 'e.g. T-A, FL-01' },
];

/** "0 / 60" next to a label (Figma), counting what is typed. */
function counter(max) {
  return function Counter(value) {
    return (
      <span className="text-tree-count font-bold whitespace-nowrap text-placeholder">
        {String(value ?? '').length} / {max}
      </span>
    );
  };
}

/**
 * Add Level and Edit Level (Figma 2019:36559, 2019:36626, 2019:37751): item type, name and code
 * (design answer 1), and on Add the optional specification rows. parent: the item to add under,
 * null for level 1; item: the item to edit. onSave(values) returns a promise that rejects with
 * the API error (toApiError): field errors go under their fields, others in the alert.
 */
export function ItemDialog({ parent = null, item = null, onSave, onClose }) {
  const isEdit = Boolean(item);
  const formId = useId();
  const [formError, setFormError] = useState(null);
  const form = useAppForm({
    schema: isEdit ? updateStructureItemSchema : createStructureItemSchema,
    defaultValues: isEdit
      ? { itemType: item.itemType, name: item.name, code: item.code }
      : { parentId: parent?.id ?? null, itemType: '', name: '', code: '', specifications: [] },
  });
  const { control, handleSubmit, formState } = form;
  const [itemType, name, code, specifications] = useWatch({
    control,
    name: ['itemType', 'name', 'code', 'specifications'],
  });
  const filled = [itemType, name, code].every((value) => String(value ?? '').trim() !== '');
  const level = (parent?.level ?? 0) + 1;

  const submit = handleSubmit(async (values) => {
    setFormError(null);
    try {
      await onSave(values);
    } catch (error) {
      setFormError(applyServerErrors(error, form));
    }
  });

  return (
    <Dialog
      title={isEdit ? 'Edit Level' : level === 1 ? 'Add Level' : `Add Level ${level}`}
      description={
        isEdit
          ? 'Update the details of this item.'
          : 'Create a new level in your project hierarchy.'
      }
      confirmLabel={isEdit ? 'Save Changes' : 'Add Level'}
      confirmIcon={isEdit ? undefined : plusIcon}
      formId={formId}
      isLoading={formState.isSubmitting}
      isConfirmDisabled={!filled || (isEdit && !formState.isDirty)}
      error={formError}
      onCancel={onClose}
    >
      <form id={formId} className="flex flex-col gap-4" noValidate onSubmit={submit}>
        {/* Switch to the "dialog" look after feature/project reaches testing (STATUS). */}
        <FormLook value="onboarding">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {FIELDS.map((field) => (
              <div key={field.name} className={field.name === 'itemType' ? 'sm:col-span-2' : ''}>
                <FormInput
                  name={field.name}
                  control={control}
                  label={field.label}
                  placeholder={field.placeholder}
                  aside={counter(LIMITS[field.name])}
                />
              </div>
            ))}
          </div>
        </FormLook>
        {!isEdit && (
          <div className={specifications?.length > 0 ? 'rounded-xl bg-control-soft/40 p-2' : ''}>
            <SpecificationRows control={control} />
          </div>
        )}
      </form>
    </Dialog>
  );
}
