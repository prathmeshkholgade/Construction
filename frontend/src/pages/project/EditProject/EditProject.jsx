import {
  ERROR_CODES,
  LIMITS,
  PERMISSIONS,
  PROJECT_EXECUTION_STAGES,
  PROJECT_STATUSES,
  PROJECT_TYPES,
  updateProjectSchema,
} from '@construction/shared';
import { useState } from 'react';
import { useDispatch } from 'react-redux';
import { useNavigate } from 'react-router';
import buildingIcon from '../../../assets/icons/building.svg';
import completionIcon from '../../../assets/icons/calendar-check.svg';
import startIcon from '../../../assets/icons/calendar.svg';
import locationIcon from '../../../assets/icons/location.svg';
import ownerIcon from '../../../assets/icons/owner.svg';
import typeIcon from '../../../assets/icons/shapes.svg';
import managerIcon from '../../../assets/icons/user.svg';
import contactIcon from '../../../assets/project/contact-card.svg';
import projectIcon from '../../../assets/project/organization-light.svg';
import {
  FormDate,
  FormInput,
  FormLook,
  FormMoney,
  FormSelect,
  FormTextarea,
} from '../../../components/form/index.js';
import { BackTitle } from '../../../components/project/BackTitle.jsx';
import { FormActionBar } from '../../../components/project/FormActionBar.jsx';
import { NumberedFormCard } from '../../../components/project/NumberedFormCard.jsx';
import { Alert } from '../../../components/ui/Alert.jsx';
import { Badge } from '../../../components/ui/Badge.jsx';
import { Button } from '../../../components/ui/Button.jsx';
import { projectPath } from '../../../constants/routePaths.js';
import { useAppForm } from '../../../hooks/useAppForm.js';
import { useOpenProject } from '../../../hooks/useOpenProject.js';
import { usePermission } from '../../../hooks/usePermission.js';
import { updateProject } from '../../../slices/projectSlice.js';
import { applyServerErrors } from '../../../utils/applyServerErrors.js';

/** The form's values from the project: every key of updateProjectSchema, "" for an empty one. */
const valuesOf = (project) => ({
  name: project.name ?? '',
  type: project.type ?? '',
  location: project.location ?? '',
  value: project.value ?? '',
  startDate: project.startDate ?? '',
  expectedCompletionDate: project.expectedCompletionDate ?? '',
  description: project.description ?? '',
  clientName: project.clientName ?? '',
  projectManagerName: project.projectManagerName ?? '',
  executionStage: project.executionStage ?? '',
  status: project.status ?? '',
});

/**
 * Edit Project (/projects/:projectId/edit), inside ProjectRoute. No Figma frame: built from the
 * Add Organization layout (figma.md, "Screens without a Figma frame"). Saving loads the project
 * again and opens the project page. Without projects.edit the page says what the API would answer.
 */
export function EditProject() {
  const { project, reloadProject } = useOpenProject();
  const canEdit = usePermission(PERMISSIONS.projectsEdit);
  const backTo = projectPath(project.id);
  const title = (
    <BackTitle title="Edit Project" backTo={backTo} backLabel="Back to project">
      <Badge variant="code">{project.code}</Badge>
    </BackTitle>
  );

  return (
    <div className="flex flex-col gap-6 pb-4 sm:px-1">
      {title}
      {canEdit ? (
        <EditProjectForm project={project} reloadProject={reloadProject} backTo={backTo} />
      ) : (
        <>
          <Alert>{ERROR_CODES.FORBIDDEN.message}</Alert>
          <FormActionBar backTo={backTo} />
        </>
      )}
    </div>
  );
}

function EditProjectForm({ project, reloadProject, backTo }) {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [alert, setAlert] = useState(null);
  const form = useAppForm({ schema: updateProjectSchema, defaultValues: valuesOf(project) });
  const { control, handleSubmit, formState } = form;

  const submit = async (values) => {
    setAlert(null);
    const result = await dispatch(updateProject({ projectId: String(project.id), values }));
    if (updateProject.fulfilled.match(result)) {
      navigate(backTo);
      reloadProject();
      return;
    }
    const message = applyServerErrors(result.payload, form);
    if (message) setAlert(message);
  };

  return (
    <form className="flex flex-col gap-6" noValidate onSubmit={handleSubmit(submit)}>
      {alert && <Alert>{alert}</Alert>}
      <FormLook value="app">
        <NumberedFormCard
          part={1}
          icon={projectIcon}
          title="Project Information"
          description="Name, classification, location, value and the planned dates of the project."
        >
          {/* text-sm: FormDate shows its date in the inherited size. */}
          <div className="grid gap-x-6 gap-y-4 pt-1 text-sm text-text md:grid-cols-2 xl:grid-cols-3">
            <FormInput name="name" control={control} label="Project Name" icon={buildingIcon} />
            <FormSelect
              name="type"
              control={control}
              label="Project Type"
              icon={typeIcon}
              options={PROJECT_TYPES}
              placeholder="Select a type"
            />
            <FormInput name="location" control={control} label="Location" icon={locationIcon} />
            <FormMoney name="value" control={control} label="Project Value" />
            <FormDate name="startDate" control={control} label="Start Date" icon={startIcon} />
            <FormDate
              name="expectedCompletionDate"
              control={control}
              label="Expected Completion"
              icon={completionIcon}
            />
            <div className="md:col-span-2 xl:col-span-3">
              <FormTextarea
                name="description"
                control={control}
                label="Description"
                optional
                maxCharacters={LIMITS.project.description}
              />
            </div>
          </div>
        </NumberedFormCard>
        <NumberedFormCard
          part={2}
          icon={contactIcon}
          tone="soft"
          title="Client and Progress"
          description="Who the project is for, who manages it, and how far it has come."
        >
          <div className="grid gap-x-6 gap-y-4 pt-1 md:grid-cols-2">
            <FormInput
              name="clientName"
              control={control}
              label="Project Owner"
              optional
              icon={ownerIcon}
            />
            <FormInput
              name="projectManagerName"
              control={control}
              label="Project Manager"
              optional
              icon={managerIcon}
            />
            <FormSelect
              name="executionStage"
              control={control}
              label="Execution Stage"
              options={PROJECT_EXECUTION_STAGES}
              placeholder="Select a stage"
            />
            <FormSelect
              name="status"
              control={control}
              label="Status"
              options={PROJECT_STATUSES}
              placeholder="Select a status"
            />
          </div>
        </NumberedFormCard>
      </FormLook>
      <FormActionBar backTo={backTo}>
        <Button
          type="submit"
          size="dialog"
          className="px-8 font-semibold"
          isLoading={formState.isSubmitting}
        >
          Save Changes
        </Button>
      </FormActionBar>
    </form>
  );
}
