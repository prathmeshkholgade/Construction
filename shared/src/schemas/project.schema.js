import Joi from 'joi';
import { PROJECT_TYPES } from '../constants/project.constants.js';
import { valuesOf } from '../constants/valuesOf.js';
import { LIMITS } from '../limits.js';
import { projectMessages as m } from '../messages/project.messages.js';
import { paginationKeys } from './common.schema.js';
import { choice, optional, requiredLine } from './fields.js';

const { project } = LIMITS;

// Dates stay text (YYYY-MM-DD), because a Date would move to another day in some time zones.
const isCalendarDate = (text) => {
  if (!/^[1-9][0-9]{3}-[0-9]{2}-[0-9]{2}$/.test(text)) return false;
  const date = new Date(`${text}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(text);
};

const calendarDate = (message) =>
  Joi.string()
    .custom((value, helpers) => (isCalendarDate(value) ? value : helpers.error('date.invalid')))
    .required()
    .messages({ '*': message });

export const createProjectSchema = Joi.object({
  name: requiredLine(project.name, m.name),
  type: choice(valuesOf(PROJECT_TYPES), m.type.invalid).required(),
  location: requiredLine(project.location, m.location),
  // Not .precision(2): it would round the number instead of refusing it.
  value: Joi.number()
    .greater(0)
    .max(project.maxValue)
    .custom((value, helpers) =>
      Number(value.toFixed(2)) === value ? value : helpers.error('number.precision'),
    )
    .required()
    .messages({
      'any.required': m.value.required,
      'number.base': m.value.required,
      'number.greater': m.value.positive,
      'number.precision': m.value.decimals,
      'number.max': m.value.max,
      'number.unsafe': m.value.max,
      'number.infinity': m.value.max,
    }),
  startDate: calendarDate(m.startDate.invalid),
  expectedCompletionDate: calendarDate(m.expectedCompletionDate.invalid)
    .custom((value, helpers) => {
      const { startDate } = helpers.state.ancestors[0];
      return isCalendarDate(startDate) && value < startDate
        ? helpers.error('date.beforeStart')
        : value;
    })
    .messages({ 'date.beforeStart': m.expectedCompletionDate.beforeStart }),
  description: optional(Joi.string().trim().max(project.description)).messages({
    '*': m.description.invalid,
    'string.max': m.description.max,
  }),
});

export const listProjectsQuerySchema = Joi.object(paginationKeys);
