import { MILESTONE_STATUSES, milestoneSchema } from '@construction/shared';
import { useId, useState } from 'react';
import { useWatch } from 'react-hook-form';
import { useDispatch } from 'react-redux';
import calendarIcon from '../../assets/project/calendar-hint.svg';
import { useAppForm } from '../../hooks/useAppForm.js';
import { createMilestone, deleteMilestone, updateMilestone } from '../../slices/projectSlice.js';
import { applyServerErrors } from '../../utils/applyServerErrors.js';
import {
  FormCheckbox,
  FormDate,
  FormInput,
  FormLook,
  FormSelect,
  FormTextarea,
} from '../form/index.js';
import { ConfirmDialog } from '../ui/ConfirmDialog.jsx';
import { Dialog } from '../ui/Dialog.jsx';

// Design answer 4: Add starts empty at Upcoming, the gate unticked.
const EMPTY = {
  name: '',
  description: '',
  plannedDate: '',
  status: 'upcoming',
  actualDate: '',
  criticalPathGate: false,
};

const valuesOf = (milestone) => ({
  name: milestone.name,
  description: milestone.description ?? '',
  plannedDate: milestone.plannedDate,
  status: milestone.status,
  actualDate: milestone.actualDate ?? '',
  criticalPathGate: milestone.criticalPathGate,
});

/**
 * Add Milestone (Figma 2019:35491) and, with milestone, Edit Milestone (same fields, filled in,
 * the gate code under the title). The actual date is asked for only while the status is
 * Completed; otherwise it is not sent. onSaved(milestone) after saving. Render it only while open.
 */
export function MilestoneDialog({ projectId, milestone, onSaved, onCancel }) {
  const dispatch = useDispatch();
  const formId = useId();
  const [alert, setAlert] = useState(null);
  const isEdit = Boolean(milestone);
  const form = useAppForm({
    schema: milestoneSchema,
    defaultValues: isEdit ? valuesOf(milestone) : EMPTY,
    // The hidden actual date leaves the values, as the schema forbids it unless Completed.
    shouldUnregister: true,
  });
  const { control, handleSubmit, formState } = form;
  const status = useWatch({ control, name: 'status' });

  const submit = async (values) => {
    setAlert(null);
    const result = await dispatch(
      isEdit
        ? updateMilestone({ projectId, milestoneId: String(milestone.id), values })
        : createMilestone({ projectId, values }),
    );
    if (result.meta.requestStatus === 'fulfilled') {
      onSaved(result.payload);
      return;
    }
    const message = applyServerErrors(result.payload, form);
    if (message) setAlert(message);
  };

  return (
    <Dialog
      title={isEdit ? 'Edit Milestone' : 'Add Milestone'}
      description={
        isEdit
          ? milestone.gateCode
          : 'Define a major project gate, contractual deadline, or completion checkpoint.'
      }
      confirmLabel={isEdit ? 'Save Changes' : 'Add Milestone'}
      formId={formId}
      isLoading={formState.isSubmitting}
      error={alert}
      onCancel={onCancel}
    >
      <form id={formId} className="flex flex-col gap-4" noValidate onSubmit={handleSubmit(submit)}>
        <FormLook value="dialog">
          <FormInput
            name="name"
            control={control}
            label="Milestone Name"
            placeholder="e.g. Foundation Completion"
          />
          <FormTextarea
            name="description"
            control={control}
            label="Description"
            optional
            rows={3}
            placeholder="Full reinforcement verification, waterstop installation sign-off by Third-Party Quality Auditor, and structural sign-off prior to continuous raft pour."
          />
          {/* FormDate's date text takes the size of its wrapper: the field text size. */}
          <div className="grid gap-4 text-cell text-text sm:grid-cols-2">
            <FormDate
              name="plannedDate"
              control={control}
              label="Planned Start"
              icon={calendarIcon}
              iconAtEnd
              emptyText="DD MMM YYYY"
            />
            <FormSelect
              name="status"
              control={control}
              label="Status"
              options={MILESTONE_STATUSES}
            />
          </div>
          {status === 'completed' && (
            <div className="text-cell text-text">
              <FormDate
                name="actualDate"
                control={control}
                label="Actual Date"
                icon={calendarIcon}
                iconAtEnd
                emptyText="DD MMM YYYY"
              />
            </div>
          )}
          <div className="rounded-xs bg-control-soft p-2">
            <FormCheckbox
              name="criticalPathGate"
              control={control}
              isSmallAtTop
              label={
                <span className="flex flex-col">
                  <span className="text-action font-semibold text-text">Critical Path Gate</span>
                  <span className="text-micro leading-[18px] text-text-muted">
                    Link this milestone to the schedule baseline critical path. Any variance
                    triggers real-time delay notifications to the Project Director.
                  </span>
                </span>
              }
            />
          </div>
        </FormLook>
      </form>
    </Dialog>
  );
}

/** "Delete <name> (GATE-01)?" (figma.md). A hard delete (DEC-015). onDeleted() after it. */
export function DeleteMilestoneDialog({ projectId, milestone, onDeleted, onCancel }) {
  const dispatch = useDispatch();
  const [isDeleting, setIsDeleting] = useState(false);
  const [error, setError] = useState(null);

  const confirm = async () => {
    setIsDeleting(true);
    setError(null);
    const result = await dispatch(
      deleteMilestone({ projectId, milestoneId: String(milestone.id) }),
    );
    setIsDeleting(false);
    if (deleteMilestone.fulfilled.match(result)) onDeleted();
    else setError(result.payload.message);
  };

  return (
    <ConfirmDialog
      title={`Delete ${milestone.name} (${milestone.gateCode})?`}
      confirmLabel="Delete"
      isLoading={isDeleting}
      error={error}
      onConfirm={confirm}
      onCancel={onCancel}
    >
      The milestone is removed from this project. Its gate code is not given again.
    </ConfirmDialog>
  );
}
