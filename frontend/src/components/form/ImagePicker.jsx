import { IMAGE_MIME_TYPES } from '@construction/shared';
import { useId, useRef } from 'react';
import cameraIcon from '../../assets/icons/camera.svg';
import uploadIcon from '../../assets/icons/upload.svg';

/**
 * A round image with initials when there is none, "Upload" and "Remove". Not a form field: the
 * file goes next to the form values, because the shared schema does not check files.
 * label: the name of the image, for example "Profile photo". progress: a percentage while sending.
 * onSelect(file) gets the chosen file unchecked: check it with checkImage from shared.
 */
export function ImagePicker({
  label,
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

  return (
    <div className="flex gap-4 rounded-2xl bg-control-soft p-4 shadow-control">
      <div className="relative size-24 shrink-0">
        <span className="flex size-full items-center justify-center overflow-hidden rounded-full bg-linear-135 from-primary-strong to-primary text-[28px] font-bold text-on-primary shadow-md">
          {imageUrl ? (
            <img className="size-full object-cover" src={imageUrl} alt={`${label}: preview`} />
          ) : (
            <span aria-hidden="true">{initials}</span>
          )}
        </span>
        <span className="absolute -right-1 -bottom-1 flex size-7 items-center justify-center rounded-full bg-primary-strong shadow-control">
          <img src={cameraIcon} alt="" />
        </span>
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-[3px]">
        <div className="flex flex-wrap items-center gap-2">
          <button
            ref={uploadRef}
            type="button"
            className="flex cursor-pointer items-center gap-1.5 rounded-control bg-tint-strong px-3 py-1.5 text-action font-semibold text-primary-strong outline-none hover:bg-tint focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-not-allowed disabled:opacity-60"
            aria-describedby={describedBy}
            disabled={disabled}
            onClick={() => inputRef.current.click()}
          >
            <img src={uploadIcon} alt="" />
            {uploadText}
          </button>
          {imageUrl && (
            <button
              type="button"
              className="cursor-pointer rounded-control px-2 py-1.5 text-action font-semibold text-text-muted outline-none hover:bg-secondary focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-not-allowed disabled:opacity-60"
              aria-label={`Remove ${label.toLowerCase()}`}
              disabled={disabled}
              onClick={remove}
            >
              Remove
            </button>
          )}
        </div>
        <p className="text-caption leading-[19.5px] text-text-muted" id={hintId}>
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
