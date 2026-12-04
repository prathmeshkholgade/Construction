import Joi from 'joi';
import { LIMITS } from '../limits.js';
import { commonMessages as m } from '../messages/common.messages.js';

// '*' replaces every Joi message of the rule, so no default Joi text reaches a user.
export const idSchema = Joi.number()
  .integer()
  .min(1)
  .max(LIMITS.id.max)
  .required()
  .messages({ '*': m.id.invalid });

export const idParamsSchema = Joi.object({ id: idSchema });

// Spread into a module's list query schema: Joi.object({ ...paginationKeys, status: ... }).
export const paginationKeys = {
  page: Joi.number().integer().min(1).default(1).messages({ '*': m.page.invalid }),
  pageSize: Joi.number()
    .integer()
    .min(1)
    .max(LIMITS.pagination.maxPageSize)
    .default(LIMITS.pagination.defaultPageSize)
    .messages({ '*': m.pageSize.invalid }),
};

export const paginationQuerySchema = Joi.object(paginationKeys);
