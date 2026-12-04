import { ERROR_CODES } from '@construction/shared';

/** An expected failure. The status and default message come from the shared error code. */
export class AppError extends Error {
  constructor(code, { message, fields, cause } = {}) {
    const definition = ERROR_CODES[code];
    if (!definition) throw new TypeError(`Unknown error code: ${code}`);
    super(message ?? definition.message, { cause });
    this.name = 'AppError';
    this.code = code;
    this.status = definition.status;
    this.fields = fields;
  }
}
