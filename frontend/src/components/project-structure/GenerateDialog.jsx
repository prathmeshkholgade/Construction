import { generateStructureSchema, generateTotal, STRUCTURE_MAX_LEVEL } from '@construction/shared';
import { useEffect, useId, useRef, useState } from 'react';
import { useFieldArray, useWatch } from 'react-hook-form';
import checkIcon from '../../assets/project-structure/generated-check.svg';
import plusCircleIcon from '../../assets/project-structure/plus-circle.svg';
import { useAppForm } from '../../hooks/useAppForm.js';
import { applyServerErrors } from '../../utils/applyServerErrors.js';
import { Alert } from '../ui/Alert.jsx';
import { Dialog } from '../ui/Dialog.jsx';
import { DialogFrame } from '../ui/DialogFrame.jsx';
import { GenerateLevelCard } from './GenerateLevelCard.jsx';

const NEW_LEVEL = {
  itemType: '',
  quantity: '',
  prefix: '',
  numberFormat: 'two_digit',
  startAt: '01',
};
/** "Structure Generated" closes by itself after this time (figma.md, 2019:37880). */
export const GENERATED_SHOWN_MS = 2000;

/** The items the levels make, or null while a quantity is not a whole number from 1 up. */
function totalOf(levels) {
  const quantities = levels.map(({ quantity }) => Number(quantity));
  if (quantities.some((quantity) => !Number.isInteger(quantity) || quantity < 1)) return null;
  return generateTotal(quantities.map((quantity) => ({ quantity })));
}
const items = (count) => `${count.toLocaleString('en-US')} ${count === 1 ? 'item' : 'items'}`;

/** "Generating Project Structure" (Figma 2019:37858): a spinner instead of the "65%" ring. */
function GeneratingDialog({ total }) {
  const titleId = useId();
  return (
    <DialogFrame
      className="w-[calc(100%-2rem)] max-w-101.25 rounded-card"
      aria-labelledby={titleId}
      aria-busy="true"
      isBusy
      onCancel={() => {}}
    >
      <div className="flex flex-col items-center px-6 py-10 text-center" role="status">
        <span className="flex size-18 items-center justify-center" aria-hidden="true">
          <span className="size-17 animate-spin rounded-full border-5 border-control-soft border-t-primary motion-reduce:animate-none" />
        </span>
        <h2 className="pt-8 pb-2 text-dialog-title font-semibold text-primary-strong" id={titleId}>
          Generating Project Structure
        </h2>
        <p className="pb-5 text-action leading-4.5 tracking-normal text-text-muted">
          Please wait while we create your project structure.
        </p>
        <span className="flex items-center gap-2 rounded-full bg-control-soft px-3 py-1">
          <span className="relative flex size-2" aria-hidden="true">
            <span className="absolute inset-0 animate-ping rounded-full bg-warm opacity-75 motion-reduce:animate-none" />
            <span className="relative size-2 rounded-full bg-accent" />
          </span>
          <span className="text-field-caps text-text-muted uppercase">
            Creating {items(total)}…
          </span>
        </span>
      </div>
    </DialogFrame>
  );
}

/** "Structure Generated" (Figma 2019:37880): closes after 2 seconds, on a click or on Escape. */
function GeneratedDialog({ onDone }) {
  const titleId = useId();
  // The page re-renders when the new items arrive: the timer keeps running.
  const done = useRef(onDone);
  done.current = onDone;
  useEffect(() => {
    const timer = setTimeout(() => done.current(), GENERATED_SHOWN_MS);
    return () => clearTimeout(timer);
  }, []);
  return (
    <DialogFrame
      className="w-[calc(100%-2rem)] max-w-92.25 cursor-pointer rounded-card"
      aria-labelledby={titleId}
      onCancel={onDone}
      onClick={onDone}
    >
      <div className="flex flex-col items-center gap-2 px-6 py-11 text-center" role="status">
        <span className="flex size-12 items-center justify-center rounded-full border border-emerald-100 bg-active-soft">
          <img src={checkIcon} alt="" />
        </span>
        <h2
          className="leading-5.625 pt-1.75 text-dialog-title font-bold tracking-normal"
          id={titleId}
        >
          Structure Generated
        </h2>
        <p className="max-w-67.5 text-sm leading-5.25 text-text-muted">
          Your project structure has been created successfully.
        </p>
      </div>
    </DialogFrame>
  );
}

/**
 * Generate (Figma 2019:36973, 2019:37100, 2019:37269): one GenerateLevelCard per level below
 * `parent` (null: the project root), down to level 3. "Add Hierarchy Level (Ln)" adds the next
 * level; the last card after the first can be removed. Shows the total the levels create, and
 * refuses more than 500 with the shared message. While onGenerate(values) runs, the waiting
 * dialog; then "Structure Generated", and onDone(). onGenerate rejects with the API error: field
 * errors go under their fields, others in the alert.
 */
export function GenerateDialog({ parent = null, onGenerate, onDone, onClose }) {
  const formId = useId();
  const [phase, setPhase] = useState('form');
  const [formError, setFormError] = useState(null);
  const firstLevel = (parent?.level ?? 0) + 1;
  const form = useAppForm({
    schema: generateStructureSchema,
    defaultValues: { parentId: parent?.id ?? null, levels: [NEW_LEVEL] },
  });
  const { control, handleSubmit, formState } = form;
  const { fields, append, remove } = useFieldArray({ control, name: 'levels' });
  const levels = useWatch({ control, name: 'levels' }) ?? [];
  const total = totalOf(levels);
  const nextLevel = firstLevel + fields.length;
  const canAdd = nextLevel <= STRUCTURE_MAX_LEVEL;
  const levelsError = formState.errors.levels?.message ?? formState.errors.levels?.root?.message;

  const submit = handleSubmit(async (values) => {
    setFormError(null);
    setPhase('generating');
    try {
      await onGenerate(values);
      setPhase('done');
    } catch (error) {
      setPhase('form');
      setFormError(applyServerErrors(error, form));
    }
  });

  if (phase === 'generating') return <GeneratingDialog total={total ?? 0} />;
  if (phase === 'done') return <GeneratedDialog onDone={onDone} />;

  return (
    <Dialog
      size="large"
      title="Generate Project Structure"
      description="Define the hierarchy and quantities you want to generate for this project."
      confirmLabel="Generate Structure"
      formId={formId}
      isLoading={formState.isSubmitting}
      error={formError}
      onCancel={onClose}
    >
      <form
        id={formId}
        className="flex flex-col gap-4"
        noValidate
        onSubmit={submit}
        aria-label={parent ? `Generate under ${parent.name}` : 'Generate under the project root'}
      >
        {fields.map((field, index) => (
          <GenerateLevelCard
            key={field.id}
            control={control}
            index={index}
            level={firstLevel + index}
            withConnector={index < fields.length - 1 || canAdd}
            onRemove={index > 0 && index === fields.length - 1 ? () => remove(index) : undefined}
          />
        ))}
        {canAdd ? (
          <button
            type="button"
            className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-control bg-secondary py-3 text-action font-bold text-primary-strong shadow-xs outline-none hover:bg-tint focus-visible:ring-2 focus-visible:ring-primary"
            onClick={() => append(NEW_LEVEL)}
          >
            <img src={plusCircleIcon} alt="" />
            Add Hierarchy Level (L{nextLevel})
          </button>
        ) : (
          <p className="rounded-sm bg-tint/14 px-2 py-1 text-badge leading-5.5 tracking-normal text-black/60 uppercase">
            <span className="text-black/80">Note :</span> A maximum of {STRUCTURE_MAX_LEVEL}{' '}
            hierarchy levels can be created per structure.
          </p>
        )}
        {levelsError && <Alert>{levelsError}</Alert>}
        {total !== null && (
          <p className="text-caption text-text-muted" aria-live="polite">
            Creates <span className="font-semibold text-text">{items(total)}</span>
            {parent ? ` under ${parent.name}.` : '.'}
          </p>
        )}
      </form>
    </Dialog>
  );
}
