import { PLANNING_LIMITS } from '../constants/planning.constants.js';

// Planning & Scheduling module (docs/modules/planning/README.md, "Interfaces").
const {
  name,
  approvalNote,
  maxActivitiesPerProject,
  maxSubActivitiesPerProject,
  maxLocationsPerSubActivity,
  maxPredecessorsPerSubActivity,
  lagDays,
} = PLANNING_LIMITS;

const count = (number) => number.toLocaleString('en-US');
const plural = (number, one, many) => `${count(number)} ${number === 1 ? one : many}`;

export const planningMessages = {
  activityName: {
    required: 'Activity name is required',
    max: `Activity name must be at most ${name} characters`,
  },
  subActivityName: {
    required: 'Sub-activity name is required',
    max: `Sub-activity name must be at most ${name} characters`,
  },
  activities: {
    invalid: 'Add at least one activity',
    max: `A project can have at most ${count(maxActivitiesPerProject)} activities`,
  },
  subActivities: {
    invalid: 'Sub-activities must be a list',
    required: 'Add at least one sub-activity',
    max: `A project can have at most ${count(maxSubActivitiesPerProject)} sub-activities`,
  },
  position: { invalid: 'Position must be a whole number of 1 or more' },
  plannedStart: {
    invalid: 'Enter a valid planned start date',
    required: 'Enter a planned start date too',
    notWorkingDay: 'Planned start must be a working day (Monday to Saturday)',
    /** From the API (DEC-046): this save would start the sub-activity before a predecessor allows. */
    breaksPredecessor: (code, typeLabel, date) =>
      `${code} (${typeLabel}) needs this to start on or after ${date}`,
  },
  plannedFinish: {
    invalid: 'Enter a valid planned finish date',
    required: 'Enter a planned finish date too',
    notWorkingDay: 'Planned finish must be a working day (Monday to Saturday)',
    // Wording of the product owner (README, "Working days and dates").
    beforeStart: 'Finish date must be on or after start date.',
    /** From the API (DEC-046): this save would finish the sub-activity before a predecessor allows. */
    breaksPredecessor: (code, typeLabel, date) =>
      `${code} (${typeLabel}) needs this to finish on or after ${date}`,
  },
  responsiblePartnerId: {
    invalid: 'Choose a responsible organization',
    // From the API: not a partner of this project, or inactive on it.
    notActive: 'Choose an active organization of this project',
  },
  assignedPersonId: {
    invalid: 'Choose a person',
    withoutOrganization: 'Choose a responsible organization before a person',
    // From the API: not a person of the responsible organization on this project, or inactive.
    notActive: 'Choose an active person of the responsible organization',
  },
  estimatedCost: {
    invalid: 'Enter the estimated cost as a number',
    positive: 'Estimated cost must be more than 0',
    decimals: 'Estimated cost can have at most 2 decimals',
    max: 'Estimated cost is too large',
  },
  structureItemIds: {
    invalid: 'Locations must be a list',
    item: 'Choose a valid location',
    max: `A sub-activity can have at most ${maxLocationsPerSubActivity} locations`,
    duplicate: 'This location is already selected',
    // From the API: the id is not an item of this project's structure.
    notInStructure: "This location is not in the project's structure",
  },
  predecessors: {
    invalid: 'Predecessors must be a list',
    max: `A sub-activity can have at most ${maxPredecessorsPerSubActivity} predecessors`,
    /** From the API: the codes of the loop, first and last the same: ACT-004 → ACT-007 → ACT-004. */
    cycle: (codes) => `These predecessors would make a loop: ${codes.join(' → ')}`,
  },
  predecessorId: {
    invalid: 'Choose a sub-activity',
    duplicate: 'This sub-activity is already a predecessor',
    // From the API.
    self: 'A sub-activity cannot be its own predecessor',
    notInPlan: 'Choose a sub-activity of this plan',
  },
  dependencyType: { invalid: 'Select a dependency type' },
  lagDays: {
    invalid: `Lag must be a whole number of working days from ${lagDays.min} to ${lagDays.max}`,
  },
  note: {
    invalid: 'Note must be text',
    max: `Note must be at most ${count(approvalNote)} characters`,
  },
  // A hidden field of the Approve and Reject dialogs: shown in the dialog's alert.
  lastEditedAt: { invalid: 'Reload the plan and try again' },
  reason: {
    required: 'Rejection reason is required',
    max: `Rejection reason must be at most ${count(approvalNote)} characters`,
  },

  // Answers of the API that belong to no field (409 CONFLICT, shown in an alert).
  tooManyActivities: `A project can have at most ${count(maxActivitiesPerProject)} activities`,
  tooManySubActivities: `A project can have at most ${count(maxSubActivitiesPerProject)} sub-activities`,
  positionOutOfRange: 'This position is beyond the last item at this place',
  activityHasApproved: 'This activity has an approved sub-activity, so it cannot be deleted',
  approvedCannotBeDeleted:
    'An approved sub-activity cannot be deleted. Edit it first, which sends it back for approval',
  notPending: 'Only a pending sub-activity can be approved or rejected',
  planChanged: 'This plan changed after you opened it. Review it again before you decide',
  selfApproval: 'You last changed this plan, so another approver must review it.',
  structureNotPublished: 'Publish the project structure to assign locations.',
  /** Project Structure's item delete, refused while sub-activities link to the branch (DEC-043). */
  structureItemLinked: (subActivityCount) =>
    `This item or an item below it is linked to ${plural(subActivityCount, 'sub-activity', 'sub-activities')}. Remove it from their locations first`,
};
