// The only two functions that write a JSON response, so every answer has the same shape.

/** { success: true, data, meta? }. Use status 201 after creating something. */
export function sendSuccess(res, data, { status = 200, meta } = {}) {
  return res.status(status).json({ success: true, data, ...(meta && { meta }) });
}

/** { success: false, error: { code, message, fields? } }. Only the global error handler calls it. */
export function sendError(res, { status, code, message, fields }) {
  return res.status(status).json({
    success: false,
    error: { code, message, ...(fields && { fields }) },
  });
}
