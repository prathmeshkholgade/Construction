import {
  generatedItem,
  PROJECT_STRUCTURE_LIMITS,
  projectStructureMessages as m,
  STRUCTURE_NUMBER_FORMATS,
} from '@construction/shared';
import { useWatch } from 'react-hook-form';
import eyeIcon from '../../assets/project-structure/eye.svg';
import trashIcon from '../../assets/project-structure/trash.svg';
import { FormInput, FormLook, FormSelect } from '../form/index.js';
import { HelpTip } from './HelpTip.jsx';
import { LEVEL_ROLES } from './structureTree.js';

const PREVIEW_COUNT = 4;
const { maxQuantity, maxStartNumber } = PROJECT_STRUCTURE_LIMITS.generate;

/**
 * The codes the level will create for one parent, as the API makes them: "FL-01 · FL-02 · …".
 * Null while the values cannot make a code yet.
 */
export function previewCodes({ prefix, numberFormat, startAt, quantity }) {
  const count = Number(quantity);
  const cleanPrefix = String(prefix ?? '').trim();
  if (!cleanPrefix || !Number.isInteger(count) || count < 1 || count > maxQuantity) return null;
  let start;
  if (numberFormat === 'letters') {
    start = String(startAt ?? '')
      .trim()
      .toUpperCase();
    if (!/^[A-Z]$/.test(start)) return null;
  } else {
    start = String(startAt ?? '').trim() === '' ? NaN : Number(startAt);
    if (!Number.isInteger(start) || start < 0 || start > maxStartNumber) return null;
  }
  const level = { itemType: '', prefix: cleanPrefix, numberFormat, startAt: start };
  const codes = Array.from(
    { length: Math.min(count, PREVIEW_COUNT) },
    (_, index) => generatedItem(level, index).code,
  );
  return `${codes.join(' · ')}${count > PREVIEW_COUNT ? ' · …' : ''}`;
}

const label = (text, help, align) => ({
  label: text,
  aside: <HelpTip label={text} text={help} align={align} />,
});

/**
 * One level block of the Generate dialog (Figma 2019:36973, 2019:37269): level and role labels,
 * item type, quantity, prefix, number format, starting point and the sequence preview. The fields
 * are `levels.<index>.<field>` of the dialog's form (generateStructureSchema). onRemove: only on
 * the last card after the first. withConnector draws the line down to the next block.
 */
export function GenerateLevelCard({ control, index, level, onRemove, withConnector = false }) {
  const name = (field) => `levels.${index}.${field}`;
  const values = useWatch({ control, name: `levels.${index}` }) ?? {};
  const preview = previewCodes(values);
  const help = m.generateHelp;

  return (
    <section
      className="@container relative flex w-full flex-col gap-3 rounded-xl border border-secondary bg-surface p-4"
      aria-label={`Level ${level}`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-sm bg-peach px-2 py-0.5 text-level-tag font-bold tracking-[0.5px] text-level-ink uppercase">
            Level {level}
          </span>
          <span className="rounded-sm bg-tint px-2 py-0.5 text-level-tag font-semibold text-primary-strong uppercase">
            {LEVEL_ROLES[level]}
          </span>
        </div>
        {onRemove && (
          <button
            type="button"
            className="flex size-6 cursor-pointer items-center justify-center rounded-sm outline-none hover:bg-control-soft focus-visible:ring-2 focus-visible:ring-primary"
            aria-label={`Remove level ${level}`}
            onClick={onRemove}
          >
            <img src={trashIcon} alt="" />
          </button>
        )}
      </div>

      <FormLook value="structureGenerate">
        {/* Columns follow the card's width (Figma: 488 px inside), not the window's. */}
        <div className="grid grid-cols-1 gap-3 @md:grid-cols-2">
          <FormInput
            name={name('itemType')}
            control={control}
            {...label('Item type', help.itemType)}
            placeholder="e.g. Tower"
          />
          <FormInput
            name={name('quantity')}
            control={control}
            {...label('Node quantity', help.quantity)}
            type="number"
            inputMode="numeric"
          />
        </div>
        <div className="grid grid-cols-1 gap-3 @md:grid-cols-3">
          <FormInput
            name={name('prefix')}
            control={control}
            {...label('Prefix', help.prefix, 'start')}
            placeholder="e.g. T"
          />
          <FormSelect
            name={name('numberFormat')}
            control={control}
            {...label('Number format', help.numberFormat)}
            options={STRUCTURE_NUMBER_FORMATS}
          />
          <FormInput
            name={name('startAt')}
            control={control}
            {...label('Starting point', help.startAt, 'end')}
            inputMode={values.numberFormat === 'letters' ? 'text' : 'numeric'}
          />
        </div>
      </FormLook>

      <div className="flex flex-wrap items-center gap-2 rounded-control bg-control-soft p-2">
        <img src={eyeIcon} alt="" />
        <span className="text-field-caps font-semibold tracking-normal text-text-muted uppercase">
          Sequence preview:
        </span>
        <span
          className="text-preview font-semibold break-all text-primary-strong"
          aria-live="polite"
        >
          {preview ?? '—'}
        </span>
      </div>

      {withConnector && (
        <span
          className="absolute -bottom-6.25 left-7.75 h-6 w-0.5 bg-tint-strong"
          aria-hidden="true"
        />
      )}
    </section>
  );
}
