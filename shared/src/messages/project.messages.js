import { LIMITS } from '../limits.js';

const { project } = LIMITS;

export const projectMessages = {
  name: {
    required: 'Project name is required',
    max: `Project name must be at most ${project.name} characters`,
  },
  type: { invalid: 'Select a project type' },
  location: {
    required: 'Location is required',
    max: `Location must be at most ${project.location} characters`,
  },
  value: {
    required: 'Enter the project value as a number',
    positive: 'Project value must be more than 0',
    decimals: 'Project value can have at most 2 decimals',
    max: 'Project value is too large',
  },
  startDate: { invalid: 'Enter a valid start date' },
  expectedCompletionDate: {
    invalid: 'Enter a valid expected completion date',
    beforeStart: 'Expected completion cannot be before the start date',
  },
  description: {
    invalid: 'Description must be text',
    max: `Description must be at most ${project.description} characters`,
  },
};
