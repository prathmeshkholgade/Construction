import { createContext, useContext } from 'react';
import chevronLargeIcon from '../../assets/icons/chevron-down-large.svg';
import selectChevronIcon from '../../assets/project-structure/select-chevron.svg';

const control =
  'w-full min-w-0 outline-none placeholder:text-placeholder focus-visible:ring-2 focus-visible:ring-primary aria-invalid:ring-2 aria-invalid:ring-danger';

// Figma has four looks for the same fields. A page picks one with <FormLook value="...">.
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
};

const FormLookContext = createContext('auth');
export const FormLook = FormLookContext.Provider;
export const useFormLook = () => LOOKS[useContext(FormLookContext)];
