import { IMAGE_MIME_TYPES } from '@construction/shared';
import { useId, useRef } from 'react';
import cameraIcon from '../../assets/icons/camera.svg';
import fileIcon from '../../assets/icons/file-upload.svg';
import uploadIcon from '../../assets/icons/upload.svg';

// Figma has two pickers: a round profile photo and a square organization logo.
const LOOKS = {
  avatar: {
    box: 'gap-4 rounded-2xl bg-control-soft p-4 shadow-control',
    image:
      'size-24 rounded-full bg-linear-135 from-primary-strong to-primary text-[28px] font-bold text-on-primary shadow-md',
    text: 'gap-[3px]',
    hint: 'text-caption leading-[19.5px] text-text-muted',
    upload:
      'gap-1.5 bg-tint-strong px-3 py-1.5 text-action font-semibold text-primary-strong hover:bg-tint',
    uploadIcon,
    remove: 'px-2 py-1.5 text-action font-semibold hover:bg-secondary',
  },
  logo: {
    box: 'items-center gap-4 rounded-xl bg-control-soft p-3',
    image:
      'size-20 rounded-xl bg-primary text-2xl font-bold tracking-[-0.48px] text-on-primary inset-shadow-sm',
    text: 'gap-1',
    hint: 'text-action leading-[17.88px] tracking-normal text-text-muted',
    upload: 'gap-1 bg-tint px-3 py-1.5 text-action font-semibold text-text hover:bg-tint-strong',
    uploadIcon: fileIcon,
    remove: 'p-1 text-caption leading-[22px] hover:bg-secondary',
  },
};

/**
 * An image with initials when there is none, "Upload" and "Remove". Not a form field: the file
 * goes next to the form values, because the shared schema does not check files.
 * label: the name of the image, for example "Profile photo". title: a heading over the hint
 * (logo look). progress: a percentage while sending. onSelect(file) gets the chosen file
 * unchecked: check it with checkImage from shared.
 */
export function ImagePicker({
  look: lookName = 'avatar',
  label,
  title,
  uploadText,
  imageUrl,
  initials,
  hint,
  error,
  progress = null,
  disabled = false,
  onSelect,
  onRemove,
}) {
  const look = LOOKS[lookName];
  const id = useId();
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;
  const inputRef = useRef(null);
  const uploadRef = useRef(null);
  const describedBy = error ? `${hintId} ${errorId}` : hintId;

  const choose = (event) => {
    const [file] = event.target.files;
    event.target.value = ''; // so the same file can be chosen again after an error
    if (file) onSelect(file);
  };
  const remove = () => {
    onRemove();
    uploadRef.current.focus(); // the Remove button disappears
  };

  const buttons = (
    <div className={`flex flex-wrap items-center gap-2 ${lookName === 'logo' ? 'pt-1' : ''}`}>
      <button
        ref={uploadRef}
        type="button"
        className={`flex cursor-pointer items-center rounded-control outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-not-allowed disabled:opacity-60 ${look.upload}`}
        aria-describedby={describedBy}
        disabled={disabled}
        onClick={() => inputRef.current.click()}
      >
        <img src={look.uploadIcon} alt="" />
        {uploadText}
      </button>
      {imageUrl && (
        <button
          type="button"
          className={`cursor-pointer rounded-control text-text-muted outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-not-allowed disabled:opacity-60 ${look.remove}`}
          aria-label={`Remove ${label.toLowerCase()}`}
          disabled={disabled}
          onClick={remove}
        >
          Remove
        </button>
      )}
    </div>
  );

  return (
    <div className={`flex ${look.box}`}>
      <div className={`relative shrink-0 ${lookName === 'avatar' ? 'self-start' : ''}`}>
        <span className={`flex items-center justify-center overflow-hidden ${look.image}`}>
          {imageUrl ? (
            <img className="size-full object-cover" src={imageUrl} alt={`${label}: preview`} />
          ) : (
            <span aria-hidden="true">{initials}</span>
          )}
        </span>
        {lookName === 'avatar' && (
          <span className="absolute -right-1 -bottom-1 flex size-7 items-center justify-center rounded-full bg-primary-strong shadow-control">
            <img src={cameraIcon} alt="" />
          </span>
        )}
      </div>
      <div className={`flex min-w-0 flex-1 flex-col ${look.text}`}>
        {title && (
          <p className="flex flex-wrap items-center gap-1">
            <span className="text-action font-semibold text-text">{title}</span>
            <span className="text-caption leading-[22px] text-text-muted">(Optional)</span>
          </p>
        )}
        {lookName === 'avatar' && buttons}
        <p className={look.hint} id={hintId}>
          {hint}
        </p>
        {progress !== null && (
          <div className="flex items-center gap-2" role="status">
            <span className="h-1 flex-1 overflow-hidden rounded-full bg-tint-strong">
              <span className="block h-full bg-primary" style={{ width: `${progress}%` }} />
            </span>
            <span className="text-caption text-text-muted">Uploading {progress}%</span>
          </div>
        )}
        {error && (
          <p className="font-body text-caption text-danger" id={errorId} role="alert">
            {error}
          </p>
        )}
        {lookName === 'logo' && buttons}
        <input
          ref={inputRef}
          className="sr-only"
          type="file"
          tabIndex={-1}
          accept={IMAGE_MIME_TYPES.join(',')}
          aria-label={label}
          aria-invalid={Boolean(error)}
          aria-describedby={describedBy}
          onChange={choose}
        />
      </div>
    </div>
  );
}
