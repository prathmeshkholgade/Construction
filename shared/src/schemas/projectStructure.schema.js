import Joi from 'joi';
import {
  PROJECT_STRUCTURE_LIMITS,
  STRUCTURE_MAX_LEVEL,
  STRUCTURE_NUMBER_FORMATS,
} from '../constants/projectStructure.constants.js';
import { valuesOf } from '../constants/valuesOf.js';
import { LIMITS } from '../limits.js';
import { projectStructureMessages as m } from '../messages/projectStructure.messages.js';
import { generateTotal } from '../projectStructureNumbers.js';
import { idSchema } from './common.schema.js';
import { choice, requiredLine } from './fields.js';

// Project Structure module (docs/modules/project-structure/README.md, "Interfaces").
const { item, generate, specification, maxItemsPerProject } = PROJECT_STRUCTURE_LIMITS;

// Same comparison as the utf8mb4_unicode_ci UNIQUE key: case and accents do not count.
const sameName = (a, b) =>
  typeof a === 'string' &&
  typeof b === 'string' &&
  a.trim().localeCompare(b.trim(), undefined, { sensitivity: 'base' }) === 0;

// A list's own "required" message would also reach the fields inside it, because Joi prefers a
// specific code over a field's '*'. So each field inside a list names its "required" message too.
const field = (max, messages) =>
  requiredLine(max, messages).messages({ 'any.required': messages.required });

// --- Params --------------------------------------------------------------------------------------

export const structureParamsSchema = Joi.object({ projectId: idSchema });
export const structureItemParamsSchema = Joi.object({ projectId: idSchema, itemId: idSchema });

// --- Items ---------------------------------------------------------------------------------------

/** null (or left out) = directly under the project root, level 1. */
const parentId = Joi.number()
  .integer()
  .min(1)
  .max(LIMITS.id.max)
  .allow(null)
  .default(null)
  .messages({ '*': m.parentId.invalid });

const itemFields = {
  itemType: requiredLine(item.itemType, m.itemType),
  name: requiredLine(item.name, m.name),
  code: requiredLine(item.code, m.code),
};

const specificationSchema = Joi.object({
  name: field(specification.name, m.specificationName)
    .custom((value, helpers) => {
      // The error goes on the later row: specifications.<n>.name.
      const [list] = helpers.state.ancestors.slice(1);
      const index = helpers.state.path.at(-2);
      const earlier = list.slice(0, index);
      return earlier.some((row) => sameName(row?.name, value))
        ? helpers.error('name.taken')
        : value;
    })
    .messages({ 'name.taken': m.specificationName.taken }),
  value: field(specification.value, m.specificationValue),
});

/** The whole list of one item, in the order shown. Empty removes them all. */
const specifications = Joi.array()
  .items(specificationSchema)
  .max(specification.perItem)
  .default([])
  .messages({
    'any.required': m.specifications.invalid,
    'array.base': m.specifications.invalid,
    'array.max': m.specifications.max,
  });

export const createStructureItemSchema = Joi.object({
  parentId,
  ...itemFields,
  specifications,
});

export const updateStructureItemSchema = Joi.object(itemFields);

export const structureSpecificationsSchema = Joi.object({
  specifications: specifications.required(),
});

/** The place among its siblings after the move, 1 = first. Move up is the current place - 1. */
export const moveStructureItemSchema = Joi.object({
  position: Joi.number()
    .integer()
    .min(1)
    .max(maxItemsPerProject)
    .required()
    .messages({ '*': m.position.invalid }),
});

// --- Generate ------------------------------------------------------------------------------------

const generateLevelSchema = Joi.object({
  itemType: field(generate.itemType, { ...m.itemType, max: m.itemType.generateMax }),
  quantity: Joi.number()
    .integer()
    .min(1)
    .max(generate.maxQuantity)
    .required()
    .messages({ '*': m.quantity.invalid, 'any.required': m.quantity.invalid }),
  prefix: field(generate.prefix, m.prefix),
  numberFormat: choice(valuesOf(STRUCTURE_NUMBER_FORMATS), m.numberFormat.invalid)
    .required()
    .messages({ 'any.required': m.numberFormat.invalid }),
  startAt: Joi.when('numberFormat', {
    is: 'letters',
    then: Joi.string()
      .trim()
      .uppercase()
      .pattern(/^[A-Z]$/)
      .required()
      .messages({ '*': m.startAt.letter, 'any.required': m.startAt.letter }),
    otherwise: Joi.number()
      .integer()
      .min(0)
      .max(generate.maxStartNumber)
      .required()
      .messages({ '*': m.startAt.number, 'any.required': m.startAt.number }),
  }),
});

export const generateStructureSchema = Joi.object({
  parentId,
  // One block per level, from the level below the parent down. The service checks the depth.
  levels: Joi.array()
    .items(generateLevelSchema)
    .min(1)
    .max(STRUCTURE_MAX_LEVEL)
    .required()
    .custom((levels, helpers) =>
      generateTotal(levels) > generate.maxItems ? helpers.error('levels.tooManyItems') : levels,
    )
    .messages({
      'any.required': m.levels.invalid,
      'array.base': m.levels.invalid,
      'array.min': m.levels.invalid,
      'array.max': m.levels.max,
      'levels.tooManyItems': m.levels.tooManyItems,
    }),
});
