import { commonMessages } from './messages/common.messages.js';

// The same options are used by the API (validate middleware) and the forms (useAppForm).
export const VALIDATION_OPTIONS = {
  abortEarly: false,
  convert: true,
  allowUnknown: false,
  messages: { 'object.unknown': commonMessages.unknownField },
};

/**
 * Validates data with a shared Joi schema.
 * Returns { value, fields }: fields is null when valid, else { 'dotted.path': [messages] }.
 */
export function validateSchema(schema, data) {
  const { value, error } = schema.validate(data, VALIDATION_OPTIONS);
  if (!error) return { value, fields: null };

  const fields = {};
  for (const { path, message } of error.details) {
    const key = path.join('.') || '_form';
    fields[key] ??= [];
    if (!fields[key].includes(message)) fields[key].push(message);
  }
  return { value: undefined, fields };
}
