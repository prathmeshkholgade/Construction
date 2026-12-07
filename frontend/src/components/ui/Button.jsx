import { Link } from 'react-router';
import { Spinner } from './Spinner.jsx';

const VARIANTS = {
  primary: 'bg-primary text-on-primary hover:bg-primary-strong',
  secondary: 'bg-secondary text-text hover:bg-tint-strong',
  outline: 'border border-primary bg-surface text-text hover:bg-control-soft',
  /** Cancel of the Figma dialogs. */
  quiet: 'border border-line-soft bg-surface hover:bg-control-soft', // text color from className
  /** The action of an empty state. */
  plain: 'border border-outline-cool/60 bg-surface text-primary-strong hover:bg-control-soft',
  danger: 'bg-destructive text-on-primary hover:bg-destructive/90',
};
const SIZES = {
  small: 'gap-1.5 rounded-control px-4 py-3 text-action font-semibold',
  compact: 'h-9 gap-1 rounded-control px-3 text-action font-semibold',
  medium: 'gap-2 rounded-control px-6 py-3 text-action font-semibold',
  tall: 'h-12 gap-2 rounded-control px-6 font-ui text-sm font-semibold',
  large: 'h-12 gap-2 rounded-button px-6 text-base',
  social: 'h-12 gap-2.5 rounded-button px-2 text-action font-semibold',
  /** The footer buttons of the Figma dialogs (44 px; delete: 40 px). Weight from className. */
  dialog: 'h-11 gap-1.5 rounded-control px-4 text-action',
  dialogSmall: 'h-10 gap-1.5 rounded-control px-3.5 text-action',
  /** The action of an empty state. */
  empty: 'h-9 gap-1.5 rounded-control px-3.25 text-action font-semibold',
};

/**
 * With `to` it is a link that looks like a button. Icons are images from assets.
 * isLoading disables the button and shows a spinner instead of its last icon.
 */
export function Button({
  variant = 'primary',
  size = 'medium',
  className = '',
  startIcon,
  endIcon,
  isLoading = false,
  disabled = false,
  to,
  children,
  ...props
}) {
  const classes = `inline-flex cursor-pointer items-center justify-center text-center outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60 ${VARIANTS[variant]} ${SIZES[size]} ${className}`;
  const content = (
    <>
      {startIcon && <img src={startIcon} alt="" />}
      {children}
      {isLoading && <Spinner />}
      {endIcon && !isLoading && <img src={endIcon} alt="" />}
    </>
  );
  if (to) {
    return (
      <Link className={classes} to={to} {...props}>
        {content}
      </Link>
    );
  }
  return (
    <button
      className={classes}
      type="button"
      disabled={disabled || isLoading}
      aria-busy={isLoading || undefined}
      {...props}
    >
      {content}
    </button>
  );
}
