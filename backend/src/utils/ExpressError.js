import { ERROR_CODES } from '@construction/shared';

/** An expected failure. The status and default message come from the shared error code. */
export class ExpressError extends Error {
  constructor(code, { message, fields, details, retryAfter, cause } = {}) {
    const definition = ERROR_CODES[code];
    if (!definition) throw new TypeError(`Unknown error code: ${code}`);
    super(message ?? definition.message, { cause });
    this.name = 'ExpressError';
    this.code = code;
    this.status = definition.status;
    this.fields = fields;
    /** Extra data the client acts on, such as the id of an existing record. Optional. */
    this.details = details;
    /** Seconds, for the Retry-After header of a 429. */
    this.retryAfter = retryAfter;
  }
}
