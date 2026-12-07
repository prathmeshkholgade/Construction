import Joi from 'joi';
import { DEPENDENCY_TYPES, PLANNING_LIMITS } from '../constants/planning.constants.js';
import { valuesOf } from '../constants/valuesOf.js';
import { LIMITS } from '../limits.js';
import { planningMessages as m } from '../messages/planning.messages.js';
import { isWorkingDay } from '../planningDates.js';
import { idSchema } from './common.schema.js';
import { choice, isCalendarDate, optional, requiredLine } from './fields.js';

// Planning & Scheduling module (docs/modules/planning/README.md, "Interfaces").
const {
  name,
  approvalNote,
  maxActivitiesPerProject,
  maxSubActivitiesPerProject,
  maxLocationsPerSubActivity,
  maxPredecessorsPerSubActivity,
  lagDays,
  estimatedCost,
} = PLANNING_LIMITS;

/** An id that may be left empty: stored as null. */
const optionalId = (message) =>
  optional(Joi.number().integer().min(1).max(LIMITS.id.max)).messages({ '*': message });

// --- Params --------------------------------------------------------------------------------------

export const planParamsSchema = Joi.object({ projectId: idSchema });
export const activityParamsSchema = Joi.object({ projectId: idSchema, activityId: idSchema });
export const subActivityParamsSchema = Joi.object({ projectId: idSchema, subActivityId: idSchema });

// --- Activities and sub-activities ---------------------------------------------------------------

const activityName = requiredLine(name, m.activityName);
const subActivityName = requiredLine(name, m.subActivityName);

const subActivityRows = Joi.array().items(Joi.object({ name: subActivityName }));

/** Add Activity: one block per activity, each with its sub-activity names (may be none). */
export const createActivitiesSchema = Joi.object({
  activities: Joi.array()
    .items(
      Joi.object({
        name: activityName,
        subActivities: subActivityRows.max(maxSubActivitiesPerProject).default([]).messages({
          'any.required': m.subActivities.invalid,
          'array.base': m.subActivities.invalid,
          'array.max': m.subActivities.max,
        }),
      }),
    )
    .min(1)
    .max(maxActivitiesPerProject)
    .required()
    .custom((activities, helpers) => {
      // Runs also when a row has errors, so a row may still be raw input.
      const total = activities.reduce(
        (sum, row) => sum + (Array.isArray(row?.subActivities) ? row.subActivities.length : 0),
        0,
      );
      return total > maxSubActivitiesPerProject
        ? helpers.error('activities.tooManySub')
        : activities;
    })
    .messages({
      'any.required': m.activities.invalid,
      'array.base': m.activities.invalid,
      'array.min': m.activities.invalid,
      'array.max': m.activities.max,
      'activities.tooManySub': m.subActivities.max,
    }),
});

/** Add Sub-Activity: one or more names under one activity. */
export const createSubActivitiesSchema = Joi.object({
  subActivities: subActivityRows.min(1).max(maxSubActivitiesPerProject).required().messages({
    'any.required': m.subActivities.required,
    'array.base': m.subActivities.required,
    'array.min': m.subActivities.required,
    'array.max': m.subActivities.max,
  }),
});

export const renameActivitySchema = Joi.object({ name: activityName });

/**
 * Activities and sub-activities: the place among their siblings after the move, 1 = first.
 * Move up sends the current place - 1, Move down + 1. The API refuses a place past the last.
 */
export const movePlanItemSchema = Joi.object({
  position: Joi.number()
    .integer()
    .min(1)
    .max(maxSubActivitiesPerProject)
    .required()
    .messages({ '*': m.position.invalid }),
});

// --- Sub Activity form ---------------------------------------------------------------------------

/** An optional planned date: a calendar date on Monday to Saturday, or empty (null). */
const plannedDate = (messages) =>
  optional(
    Joi.string().custom((value, helpers) => {
      if (!isCalendarDate(value)) return helpers.error('date.invalid');
      return isWorkingDay(value) ? value : helpers.error('date.notWorkingDay');
    }),
  ).messages({ '*': messages.invalid, 'date.notWorkingDay': messages.notWorkingDay });

// Not .precision(2): it would round the number instead of refusing it (as project value).
const estimatedCostField = optional(
  Joi.number()
    .greater(0)
    .max(estimatedCost.max)
    .custom((value, helpers) =>
      Number(value.toFixed(2)) === value ? value : helpers.error('number.precision'),
    ),
).messages({
  '*': m.estimatedCost.invalid,
  'number.greater': m.estimatedCost.positive,
  'number.precision': m.estimatedCost.decimals,
  'number.max': m.estimatedCost.max,
  'number.unsafe': m.estimatedCost.max,
  'number.infinity': m.estimatedCost.max,
});

const predecessorSchema = Joi.object({
  predecessorId: idSchema
    .custom((value, helpers) => {
      // The error goes on the later row: predecessors.<n>.predecessorId.
      const [list] = helpers.state.ancestors.slice(1);
      const index = helpers.state.path.at(-2);
      return list.slice(0, index).some((row) => row?.predecessorId === value)
        ? helpers.error('predecessor.duplicate')
        : value;
    })
    .messages({
      '*': m.predecessorId.invalid,
      'any.required': m.predecessorId.invalid,
      'predecessor.duplicate': m.predecessorId.duplicate,
    }),
  type: choice(valuesOf(DEPENDENCY_TYPES), m.dependencyType.invalid)
    .default('fs')
    .messages({ 'any.required': m.dependencyType.invalid }),
  lagDays: Joi.number()
    .integer()
    .min(lagDays.min)
    .max(lagDays.max)
    .default(0)
    .messages({ '*': m.lagDays.invalid }),
});

/**
 * Save Changes of the Sub Activity form. Every planned field is sent; an empty one is stored as
 * null. `predecessors` is the whole list in order; left out, the predecessors do not change (the
 * form sends it from build stage 2 on).
 */
export const updateSubActivitySchema = Joi.object({
  name: subActivityName,
  plannedStart: plannedDate(m.plannedStart),
  plannedFinish: plannedDate(m.plannedFinish),
  /** The partner's id, as `:partnerId` in the project module: a partner is on a project once. */
  responsiblePartnerId: optionalId(m.responsiblePartnerId.invalid),
  /** An assigned person (the project module's member id) of the responsible organization. */
  assignedPersonId: Joi.when('responsiblePartnerId', {
    is: null,
    then: optional(Joi.any().forbidden()).messages({
      '*': m.assignedPersonId.withoutOrganization,
    }),
    otherwise: optionalId(m.assignedPersonId.invalid),
  }),
  estimatedCost: estimatedCostField,
  predecessors: Joi.array().items(predecessorSchema).max(maxPredecessorsPerSubActivity).messages({
    'any.required': m.predecessors.invalid,
    'array.base': m.predecessors.invalid,
    'array.max': m.predecessors.max,
  }),
})
  // Both dates or neither, the finish not before the start. Each error under the field to fix.
  .custom((value, helpers) => {
    const { plannedStart: start, plannedFinish: finish } = value;
    // Runs also when a date already failed: then that date's own message is enough.
    const usable = (date) => date === null || isWorkingDay(date);
    if (!usable(start) || !usable(finish)) return value;
    const at = (field, code) =>
      helpers.error(code, {}, helpers.state.localize([...helpers.state.path, field]));
    if (start !== null && finish === null) return at('plannedFinish', 'plannedFinish.required');
    if (start === null && finish !== null) return at('plannedStart', 'plannedStart.required');
    if (start !== null && finish < start) return at('plannedFinish', 'plannedFinish.beforeStart');
    return value;
  })
  .messages({
    'plannedStart.required': m.plannedStart.required,
    'plannedFinish.required': m.plannedFinish.required,
    'plannedFinish.beforeStart': m.plannedFinish.beforeStart,
  });

// --- Locations -----------------------------------------------------------------------------------

/** Save Location: the whole list of ticked structure items, in order. Empty removes them all. */
export const subActivityLocationsSchema = Joi.object({
  structureItemIds: Joi.array()
    // Not idSchema: a required item type would make the array need at least one item.
    .items(
      Joi.number().integer().min(1).max(LIMITS.id.max).messages({ '*': m.structureItemIds.item }),
    )
    .unique()
    .max(maxLocationsPerSubActivity)
    .required()
    .messages({
      'any.required': m.structureItemIds.invalid,
      'array.base': m.structureItemIds.invalid,
      'array.max': m.structureItemIds.max,
      'array.unique': m.structureItemIds.duplicate,
    }),
});

// --- Approve and reject --------------------------------------------------------------------------

/** "Executive Authorization Note": optional, stored as null when empty. */
/**
 * The sub-activity's `lastEditedAt` as the approver saw it. If the plan changed since, the API
 * refuses (409 `planChanged`), so nobody approves a plan they have not seen. Not a visible field.
 */
const lastEditedAt = Joi.string()
  .isoDate()
  .required()
  .messages({ '*': m.lastEditedAt.invalid, 'any.required': m.lastEditedAt.invalid });

/** "Executive Authorization Note": optional, stored as null when empty. */
export const approveSubActivitySchema = Joi.object({
  lastEditedAt,
  note: optional(Joi.string().trim().max(approvalNote)).messages({
    '*': m.note.invalid,
    'string.max': m.note.max,
  }),
});

export const rejectSubActivitySchema = Joi.object({
  lastEditedAt,
  reason: Joi.string().trim().max(approvalNote).required().messages({
    '*': m.reason.required,
    'any.required': m.reason.required,
    'string.max': m.reason.max,
  }),
});
