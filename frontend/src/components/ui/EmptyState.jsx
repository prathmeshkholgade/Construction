import plusIcon from '../../assets/icons/plus-dark.svg';
import { Button } from './Button.jsx';

/**
 * "Nothing here yet", as in Figma ("No Organizations Added"): an icon, a title, a line of text
 * and an optional action. icon: an image from assets. The action is a button (onAction) or a
 * link (actionTo); leave both out for no action, for example without the permission to add.
 */
export function EmptyState({
  icon,
  title,
  description,
  actionLabel,
  actionIcon = plusIcon,
  onAction,
  actionTo,
  headingLevel = 3,
}) {
  const Heading = `h${headingLevel}`;
  return (
    <section className="flex w-full flex-col items-center rounded-card bg-control-soft p-12 text-center shadow-control">
      {icon && (
        <span className="mb-3 flex size-12 items-center justify-center rounded-xl bg-empty-icon">
          <img src={icon} alt="" />
        </span>
      )}
      <Heading className="mb-1 text-empty-title font-semibold text-text">{title}</Heading>
      {description && (
        <p className="mb-4 max-w-empty-text text-empty-text text-text-muted">{description}</p>
      )}
      {actionLabel && (onAction || actionTo) && (
        <Button
          variant="plain"
          size="empty"
          startIcon={actionIcon}
          to={actionTo}
          onClick={onAction}
        >
          {actionLabel}
        </Button>
      )}
    </section>
  );
}
