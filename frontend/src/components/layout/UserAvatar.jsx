import { initialsOf } from '../../utils/initialsOf.js';

/** The signed-in user's photo, or initials without one (sidebar and header of the app layout). */
export function UserAvatar({ name, photoUrl, className }) {
  return (
    <span
      className={`flex shrink-0 items-center justify-center overflow-hidden bg-primary font-ui font-semibold text-on-primary ${className}`}
    >
      {photoUrl ? (
        <img className="size-full object-cover" src={photoUrl} alt="" />
      ) : (
        <span aria-hidden="true">{initialsOf(name)}</span>
      )}
    </span>
  );
}
