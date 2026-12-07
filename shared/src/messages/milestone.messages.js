import { LIMITS } from '../limits.js';

const { milestone } = LIMITS;

export const milestoneMessages = {
  name: {
    required: 'Milestone name is required',
    max: `Milestone name must be at most ${milestone.name} characters`,
  },
  description: {
    invalid: 'Description must be text',
    max: `Description must be at most ${milestone.description} characters`,
  },
  plannedDate: { invalid: 'Enter a valid planned date' },
  status: { invalid: 'Select a milestone status' },
  actualDate: {
    invalid: 'Enter a valid actual date',
    required: 'Actual date is required for a completed milestone',
    notAllowed: 'Leave the actual date empty unless the milestone is completed',
    future: 'Actual date cannot be after today',
  },
  criticalPathGate: { invalid: 'Critical path gate must be yes or no' },
};
