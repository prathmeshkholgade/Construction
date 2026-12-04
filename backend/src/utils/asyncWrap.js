/** Wraps a controller so anything it throws or rejects with goes to the global error handler. */
export function asyncWrap(handler) {
  return async (req, res, next) => {
    try {
      await handler(req, res, next);
    } catch (error) {
      next(error);
    }
  };
}
