import { validateSchema } from '@construction/shared';
import { ExpressError } from '../utils/ExpressError.js';

/** validate({ body, params, query }) with shared Joi schemas. Parsed data goes to req.validated. */
export function validate(schemas) {
  return (req, _res, next) => {
    const validated = {};
    const fields = {};
    for (const [source, schema] of Object.entries(schemas)) {
      const result = validateSchema(schema, req[source] ?? {});
      if (result.fields) Object.assign(fields, result.fields);
      else validated[source] = result.value;
    }
    if (Object.keys(fields).length > 0) throw new ExpressError('VALIDATION_ERROR', { fields });
    req.validated = { ...req.validated, ...validated };
    next();
  };
}
