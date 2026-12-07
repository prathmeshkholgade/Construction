import { PROJECT_STRUCTURE_LIMITS } from '@construction/shared';
import { useFieldArray } from 'react-hook-form';
import plusIcon from '../../assets/project-structure/plus-spec.svg';
import trashIcon from '../../assets/project-structure/trash.svg';
import { FormInput, FormLook } from '../form/index.js';
import { CountPill } from '../ui/CountPill.jsx';

const MAX_ROWS = PROJECT_STRUCTURE_LIMITS.specification.perItem;
const COLUMNS = 'grid grid-cols-[36px_minmax(0,1fr)_minmax(0,1fr)_36px] gap-x-2';
const rowsText = (count) => `${count} ${count === 1 ? 'row' : 'rows'}`;

/**
 * The name and value rows of an item's specifications (Figma 2019:37685), for the Add Level and
 * Add Specification dialogs: numbered rows, a delete button on each, the row count and
 * "Add Another Specification" (up to 20 rows). The fields are `<name>.<n>.name` and
 * `<name>.<n>.value` of the dialog's form, so the shared messages show under each field.
 */
export function SpecificationRows({ control, name = 'specifications' }) {
  const { fields, append, remove } = useFieldArray({ control, name });

  return (
    <div className="flex w-full flex-col">
      {fields.length > 0 && (
        // 16 px high as in Figma (2019:36626, 2019:37635): the count's line box is taller.
        <div className={`${COLUMNS} mb-2 h-4 items-center`}>
          <span className="col-span-2 text-action font-semibold text-text">Specification Name</span>
          <span className="text-action font-semibold text-text">Value</span>
          <span className="justify-self-end uppercase">
            <CountPill variant="plain">{rowsText(fields.length)}</CountPill>
          </span>
        </div>
      )}

      <FormLook value="structureRow">
        <ol className="flex flex-col gap-2">
          {fields.map((field, index) => (
            <li key={field.id} className={`${COLUMNS} items-start`}>
              <span
                className="flex h-10 items-center justify-center rounded-control bg-secondary text-action font-bold text-text-muted"
                aria-hidden="true"
              >
                {index + 1}
              </span>
              <FormInput
                name={`${name}.${index}.name`}
                control={control}
                label={`Specification name ${index + 1}`}
                placeholder="e.g. Total Area"
              />
              <FormInput
                name={`${name}.${index}.value`}
                control={control}
                label={`Value ${index + 1}`}
                placeholder="e.g. 10,000 sq.ft."
              />
              <button
                type="button"
                className="flex size-9 cursor-pointer items-center justify-center self-start rounded-xl outline-none hover:bg-control-soft focus-visible:ring-2 focus-visible:ring-primary"
                aria-label={`Remove specification ${index + 1}`}
                onClick={() => remove(index)}
              >
                <img src={trashIcon} alt="" />
              </button>
            </li>
          ))}
        </ol>
      </FormLook>

      <div className={fields.length > 0 ? 'pt-3' : ''}>
        <button
          type="button"
          className="flex h-10 cursor-pointer items-center justify-center gap-1.5 rounded-sm border border-dashed border-line-strong bg-control-soft px-4.25 text-empty-text font-semibold text-primary-strong outline-none hover:bg-tint focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-not-allowed disabled:opacity-60"
          disabled={fields.length >= MAX_ROWS}
          onClick={() => append({ name: '', value: '' })}
        >
          <img src={plusIcon} alt="" />
          {fields.length > 0 ? 'Add Another Specification' : 'Add Specification'}
        </button>
      </div>
    </div>
  );
}
