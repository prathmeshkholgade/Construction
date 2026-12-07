import { PROJECT_STRUCTURE_LIMITS } from '../constants/projectStructure.constants.js';

const { item, generate, specification, maxItemsPerProject } = PROJECT_STRUCTURE_LIMITS;

export const projectStructureMessages = {
  parentId: { invalid: 'Choose a valid parent item' },
  itemType: {
    required: 'Item type is required',
    max: `Item type must be at most ${item.itemType} characters`,
    // Generate adds " <number>" to the item type, so its field stops earlier.
    generateMax: `Item type must be at most ${generate.itemType} characters`,
  },
  name: {
    required: 'Name is required',
    max: `Name must be at most ${item.name} characters`,
  },
  code: {
    required: 'Code is required',
    max: `Code must be at most ${item.code} characters`,
    // From the API (uq_structure_items_project_structure_id_scope_id_code).
    taken: 'Another item at this place already uses this code',
  },
  specifications: {
    invalid: 'Specifications must be a list',
    max: `An item can have at most ${specification.perItem} specifications`,
  },
  specificationName: {
    required: 'Specification name is required',
    max: `Specification name must be at most ${specification.name} characters`,
    taken: 'This item already has a specification with this name',
  },
  specificationValue: {
    required: 'Value is required',
    max: `Value must be at most ${specification.value} characters`,
  },
  levels: {
    invalid: 'Add at least one level',
    max: 'Generate can create at most 3 levels',
    tooManyItems: `One Generate can create at most ${generate.maxItems} items. Lower the quantities`,
  },
  quantity: {
    invalid: `Quantity must be a whole number from 1 to ${generate.maxQuantity}`,
  },
  prefix: {
    required: 'Prefix is required',
    max: `Prefix must be at most ${generate.prefix} characters`,
  },
  numberFormat: { invalid: 'Select a number format' },
  startAt: {
    number: `Starting point must be a whole number from 0 to ${generate.maxStartNumber}`,
    letter: 'Starting point must be one letter from A to Z',
  },
  position: { invalid: 'Position must be a whole number of 1 or more' },

  // Answers of the API that belong to no field (409 CONFLICT, shown in an alert).
  tooDeep: 'Items can be at most 3 levels deep',
  tooManyItems: `A project can have at most ${maxItemsPerProject.toLocaleString('en-US')} items`,
  positionOutOfRange: 'This position is beyond the last item at this place',
  publishEmpty: 'Add at least one item before publishing.',
  /** Generate: new codes that siblings already use, named in the message. */
  codesTaken: (codes) => `These codes are already used at this place: ${codes.join(', ')}`,

  // Help texts of the Generate dialog (Figma tooltips).
  generateHelp: {
    itemType: 'Name of nodes at this hierarchy level. (e.g. Tower, Block, place, etc)',
    quantity: 'Number of nodes to generate at this hierarchy level. (e.g. 1,2,3 or etc)',
    prefix: 'Short identifier added before the generated sequence.',
    numberFormat: 'Format used to number generated nodes.',
    startAt: 'Number or character from which the sequence begins.',
  },
};
