import {
  createProjectSchema,
  ERROR_CODES,
  LIMITS,
  PERMISSIONS,
  PROJECT_TYPES,
} from '@construction/shared';
import { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router';
import arrowLeftIcon from '../../../assets/icons/arrow-left.svg';
import arrowIcon from '../../../assets/icons/arrow-right.svg';
import buildingIcon from '../../../assets/icons/building.svg';
import completionIcon from '../../../assets/icons/calendar-check.svg';
import startIcon from '../../../assets/icons/calendar.svg';
import locationIcon from '../../../assets/icons/location.svg';
import typeIcon from '../../../assets/icons/shapes.svg';
import {
  FormDate,
  FormInput,
  FormLook,
  FormMoney,
  FormSelect,
  FormTextarea,
} from '../../../components/form/index.js';
import { Alert } from '../../../components/ui/Alert.jsx';
import { Button } from '../../../components/ui/Button.jsx';
import { dashboardPath, ROUTE_PATHS } from '../../../constants/routePaths.js';
import { useAppForm } from '../../../hooks/useAppForm.js';
import { createProject, selectHasPermission } from '../../../slices/authSlice.js';
import { applyServerErrors } from '../../../utils/applyServerErrors.js';

const DEFAULTS = {
  name: '',
  type: '',
  location: '',
  value: '',
  startDate: '',
  expectedCompletionDate: '',
  description: '',
};

function Card({ children }) {
  return (
    <div className="px-4 pt-5 pb-8 sm:px-6">
      <section
        className="mx-auto flex w-full max-w-[1104px] flex-col gap-6 rounded-card bg-surface p-4 sm:p-6"
        aria-labelledby="create-project-title"
      >
        <h1 className="text-title font-bold text-text" id="create-project-title">
          Create Project
        </h1>
        {children}
      </section>
    </div>
  );
}

/**
 * Without projects.create the page says what the API would answer; the API checks again.
 * Saving opens the dashboard of the new project.
 */
export function CreateProject() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const canCreate = useSelector(selectHasPermission(PERMISSIONS.projectsCreate));
  const [alert, setAlert] = useState(null);
  const form = useAppForm({ schema: createProjectSchema, defaultValues: DEFAULTS });
  const { control, handleSubmit, formState } = form;

  if (!canCreate) {
    return (
      <Card>
        <Alert>{ERROR_CODES.FORBIDDEN.message}</Alert>
        <div>
          <Button
            variant="secondary"
            size="small"
            startIcon={arrowLeftIcon}
            to={ROUTE_PATHS.projects}
          >
            Back
          </Button>
        </div>
      </Card>
    );
  }

  const submit = async (values) => {
    setAlert(null);
    const result = await dispatch(createProject(values));
    if (createProject.fulfilled.match(result)) {
      navigate(dashboardPath(result.payload.id));
      return;
    }
    const message = applyServerErrors(result.payload, form);
    if (message) setAlert(message);
  };

  return (
    <Card>
      {alert && <Alert>{alert}</Alert>}
      <form className="flex flex-col gap-6" noValidate onSubmit={handleSubmit(submit)}>
        <FormLook value="project">
          <div className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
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
          </div>
          <div className="pt-2">
            <FormTextarea
              name="description"
              control={control}
              label="Description"
              optional
              maxCharacters={LIMITS.project.description}
            />
          </div>
        </FormLook>
        <div className="flex items-center justify-between gap-3 pt-2">
          <Button
            variant="secondary"
            size="small"
            startIcon={arrowLeftIcon}
            to={ROUTE_PATHS.projects}
          >
            Back
          </Button>
          <Button type="submit" endIcon={arrowIcon} isLoading={formState.isSubmitting}>
            Create
          </Button>
        </div>
      </form>
    </Card>
  );
}
