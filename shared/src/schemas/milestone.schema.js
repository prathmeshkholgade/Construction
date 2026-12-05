import Joi from 'joi';
import { MILESTONE_STATUSES } from '../constants/milestone.constants.js';
import { valuesOf } from '../constants/valuesOf.js';
import { LIMITS } from '../limits.js';
import { milestoneMessages as m } from '../messages/milestone.messages.js';
import { idSchema } from './common.schema.js';
import {
  calendarDate,
  choice,
  isCalendarDate,
  latestToday,
  optional,
  requiredLine,
} from './fields.js';

const { milestone } = LIMITS;

const actualDate = Joi.when('status', {
  is: 'completed',
  // One rule, so a wrong date does not also get "after today".
  then: Joi.string()
    .empty(Joi.valid('', null))
    .required()
    .custom((value, helpers) => {
      if (!isCalendarDate(value)) return helpers.error('date.invalid');
      return value > latestToday() ? helpers.error('date.future') : value;
    })
    .messages({
      '*': m.actualDate.invalid,
      'any.required': m.actualDate.required,
      'date.future': m.actualDate.future,
    }),
  // Any other status, or a wrong one: the date must be empty, and is stored as null.
  otherwise: optional(Joi.any().forbidden()).messages({ '*': m.actualDate.notAllowed }),
});

/** Add Milestone and Edit Milestone. The gate code is given by the server. */
export const milestoneSchema = Joi.object({
  name: requiredLine(milestone.name, m.name),
  description: optional(Joi.string().trim().max(milestone.description)).messages({
    '*': m.description.invalid,
    'string.max': m.description.max,
  }),
  plannedDate: calendarDate(m.plannedDate.invalid),
  status: choice(valuesOf(MILESTONE_STATUSES), m.status.invalid).required(),
  actualDate,
  criticalPathGate: Joi.boolean().default(false).messages({ '*': m.criticalPathGate.invalid }),
});

export const milestoneParamsSchema = Joi.object({ projectId: idSchema, milestoneId: idSchema });
