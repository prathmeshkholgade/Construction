import { createContext, useContext } from 'react';
import chevronLargeIcon from '../../assets/icons/chevron-down-large.svg';
import chevronSmallIcon from '../../assets/icons/chevron-down-small.svg';
import selectChevronIcon from '../../assets/project-structure/select-chevron.svg';

const control =
  'w-full min-w-0 outline-none placeholder:text-placeholder focus-visible:ring-2 focus-visible:ring-primary aria-invalid:ring-2 aria-invalid:ring-danger';

// Figma has six looks for the same fields. A page picks one with <FormLook value="...">.
const LOOKS = {
  /** Log in, sign up and the pages based on them. Does not mark required fields. */
  auth: {
    field: 'gap-1.5',
    label: 'text-label font-semibold text-text-muted uppercase',
    control: `${control} h-12 rounded-control bg-control px-4 text-body text-text shadow-control`,
    textarea: `${control} rounded-control bg-control p-3 text-body text-text shadow-control`,
  },
  /** Profile and organization. */
  onboarding: {
    field: 'gap-1',
    label: 'text-action font-semibold text-text',
    control: `${control} h-[42px] rounded-control bg-control-soft px-3 text-body text-text`,
    textarea: `${control} rounded-control bg-control-soft p-3 text-body text-text`,
    required: 'text-action font-semibold text-accent',
    optional: 'ml-auto text-micro text-text-muted',
    optionalText: 'Optional',
  },
  /** Verify email. Its boxes are in FormCode. */
  code: {
    field: 'gap-3 font-ui',
    label: 'text-label font-semibold text-strong uppercase',
    required: 'text-label font-semibold text-required',
  },
  /** Create project. */
  project: {
    field: 'gap-1.5 font-ui',
    label: 'text-base text-ink',
    control: `${control} h-12 rounded-control bg-control-soft px-3 text-base text-ink`,
    textarea: `${control} rounded-xl bg-control-soft p-3 text-base text-ink`,
    required: 'text-base text-ink',
    optional: 'ml-1 text-caption text-ink',
    optionalText: '(Optional)',
    chevron: chevronLargeIcon,
  },
  /** Project structure, Generate: small capitals with the ⓘ help right after the label. */
  structureGenerate: {
    field:
      'gap-1 [&>div:first-child]:justify-start [&>div:first-child]:gap-1 [&>div:first-child>div:first-child]:flex-none',
    label: 'text-field-caps text-text-muted uppercase',
    control: `${control} h-9 rounded-control bg-control-soft px-2 text-action font-semibold text-text`,
    chevron: selectChevronIcon,
  },
  /** Project structure, specification rows: the column headers name the fields. */
  structureRow: {
    field: 'gap-1 [&>div:first-child]:sr-only',
    label: '',
    control: `${control} h-10 rounded-control border border-tint-strong bg-surface px-4 text-action text-text`,
  },
  /** The forms inside the app, such as Add Organization (Figma 2057:46038): 40 px fields. */
  app: {
    field: 'gap-1',
    label: 'text-action font-semibold text-text',
    control: `${control} h-10 rounded-control bg-control-soft px-3 text-sm text-text shadow-control`,
    textarea: `${control} rounded-xl bg-control-soft p-3 text-sm leading-[22px] text-text shadow-control`,
    required: 'text-action font-bold text-destructive',
    optional: 'ml-auto text-micro leading-4 text-placeholder',
    optionalText: 'Optional',
  },
  /** The fields of the dialogs, such as Add Milestone (Figma 2019:35491): 44 px on the page color. */
  dialog: {
    field: 'gap-1.5',
    label: 'text-action font-semibold text-text',
    control: `${control} h-11 rounded-control bg-page px-3.5 text-cell text-text`,
    textarea: `${control} rounded-control bg-page px-3.5 py-3 text-cell text-text`,
    required: 'text-action font-bold text-destructive',
    chevron: chevronSmallIcon,
  },
};

const FormLookContext = createContext('auth');
export const FormLook = FormLookContext.Provider;
export const useFormLook = () => LOOKS[useContext(FormLookContext)];
