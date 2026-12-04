/**
 * Shows API field errors on the matching form fields, with the API's exact text.
 * Takes the error from toApiError. Returns a message for the form-level alert, or null when
 * every error was placed on a field of the form.
 */
export function applyServerErrors(error, { setError, getValues }) {
  const entries = Object.entries(error.fields ?? {});
  if (entries.length === 0) return error.message;

  const unplaced = [];
  let focused = false;
  for (const [path, [message]] of entries) {
    if (getValues(path) === undefined) {
      unplaced.push(message);
    } else {
      setError(path, { type: 'server', message }, { shouldFocus: !focused });
      focused = true;
    }
  }
  return unplaced.length > 0 ? unplaced.join('. ') : null;
}
