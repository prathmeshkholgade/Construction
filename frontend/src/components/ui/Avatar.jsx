import { initialsOf } from '../../utils/initialsOf.js';

/**
 * Initials (or a photo) as in the Figma tables.
 * - shape square: 32 px with small corners (organizations).
 * - shape round: 36 px with round corners (members).
 * tone: navy, brown, sky or blue. Without one, the name picks a tone, so the same name always
 * gets the same color. The name is for the eyes only: the row shows the name next to it.
 */
const SHAPES = {
  square: 'size-8 rounded-xs',
  round: 'size-9 rounded-xl',
};
export const AVATAR_TONES = {
  navy: 'bg-primary-strong text-on-primary',
  brown: 'bg-accent text-on-primary',
  sky: 'bg-tint-strong text-primary-strong',
  blue: 'bg-secondary text-primary-strong',
};
const TONE_NAMES = Object.keys(AVATAR_TONES);

/** A stable tone for a name: the sum of its character codes picks one of the four. */
export function toneForName(name) {
  const sum = [...(name ?? '')].reduce((total, char) => total + char.codePointAt(0), 0);
  return TONE_NAMES[sum % TONE_NAMES.length];
}

export function Avatar({ name, shape = 'square', tone, photoUrl }) {
  return (
    <span
      className={`flex shrink-0 items-center justify-center overflow-hidden text-action font-bold ${SHAPES[shape]} ${AVATAR_TONES[tone ?? toneForName(name)]}`}
      aria-hidden="true"
    >
      {photoUrl ? (
        <img className="size-full object-cover" src={photoUrl} alt="" />
      ) : (
        initialsOf(name)
      )}
    </span>
  );
}
