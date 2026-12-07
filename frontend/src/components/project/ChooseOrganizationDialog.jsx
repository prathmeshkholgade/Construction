import { addPartnerToProjectSchema, PARTNER_ROLES, partnerMessages } from '@construction/shared';
import { useEffect, useId, useRef, useState } from 'react';
import { useDispatch } from 'react-redux';
import { Link } from 'react-router';
import { newPartnerPath } from '../../constants/routePaths.js';
import { useAppForm } from '../../hooks/useAppForm.js';
import { addPartnerToProject, loadAvailablePartners } from '../../slices/projectSlice.js';
import { applyServerErrors } from '../../utils/applyServerErrors.js';
import { FormInput, FormLook, FormSelect } from '../form/index.js';
import { Dialog } from '../ui/Dialog.jsx';
import { LoadFailed } from '../ui/LoadFailed.jsx';
import { SearchInput } from '../ui/SearchInput.jsx';
import { PartnerPicker } from './PartnerPicker.jsx';

const SEARCH_DELAY_MS = 300;

/**
 * Choose an organization (figma.md, no frame; based on the Add Milestone dialog): one of the
 * organization's partners not on this project, its role here and the optional project role of its
 * primary contact. Render it only while open.
 * - initialSearch and chosenPartnerId: opened from "Choose the existing organization".
 * - onAdded(partner): called after saving.
 */
export function ChooseOrganizationDialog({
  projectId,
  initialSearch = '',
  chosenPartnerId = null,
  onAdded,
  onCancel,
}) {
  const dispatch = useDispatch();
  const formId = useId();
  const [search, setSearch] = useState(initialSearch);
  const [list, setList] = useState({ status: 'loading', partners: [], total: 0, error: null });
  const [alert, setAlert] = useState(null);
  const [attempt, setAttempt] = useState(0);
  const lastRequest = useRef(0);
  const form = useAppForm({
    schema: addPartnerToProjectSchema,
    defaultValues: { partnerId: chosenPartnerId ?? '', partnerRole: '', projectRole: '' },
  });
  const { control, handleSubmit, formState } = form;

  useEffect(() => {
    const request = lastRequest.current + 1;
    lastRequest.current = request;
    setList((current) => ({ ...current, status: 'loading', error: null }));
    const timer = setTimeout(
      async () => {
        const result = await dispatch(loadAvailablePartners({ projectId, search: search.trim() }));
        // An answer to an older search is dropped.
        if (lastRequest.current !== request) return;
        if (loadAvailablePartners.fulfilled.match(result)) {
          const { partners, meta } = result.payload;
          setList({
            status: 'loaded',
            partners,
            total: meta?.total ?? partners.length,
            error: null,
          });
        } else {
          setList({ status: 'failed', partners: [], total: 0, error: result.payload });
        }
      },
      attempt === 0 && search === initialSearch ? 0 : SEARCH_DELAY_MS,
    );
    return () => clearTimeout(timer);
  }, [dispatch, projectId, search, initialSearch, attempt]);

  const submit = async (values) => {
    setAlert(null);
    const result = await dispatch(addPartnerToProject({ projectId, values }));
    if (addPartnerToProject.fulfilled.match(result)) {
      onAdded(result.payload);
      return;
    }
    const message = applyServerErrors(result.payload, form);
    if (message) setAlert(message);
  };

  const { status, partners, total, error } = list;
  const isEmpty = status === 'loaded' && partners.length === 0;
  const addNew = (
    <Link
      to={newPartnerPath(projectId)}
      className="font-semibold text-primary underline-offset-2 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-primary"
    >
      Add a new organization
    </Link>
  );

  return (
    <Dialog
      title="Add Organization"
      description="Choose one of your organizations for this project, or add a new one."
      size="large"
      confirmLabel="Add Organization"
      formId={formId}
      isLoading={formState.isSubmitting}
      isConfirmDisabled={status !== 'loaded' || partners.length === 0}
      error={alert}
      onCancel={onCancel}
    >
      <form id={formId} className="flex flex-col gap-4" noValidate onSubmit={handleSubmit(submit)}>
        <SearchInput
          label="Search organizations"
          placeholder="Search by organization name"
          value={search}
          onChange={setSearch}
        />
        {status === 'loading' && (
          <p role="status" className="py-6 text-center text-caption text-text-muted">
            Loading organizations…
          </p>
        )}
        {status === 'failed' && (
          <LoadFailed message={error?.message} onRetry={() => setAttempt((n) => n + 1)} />
        )}
        {isEmpty && (
          <div className="flex flex-col items-center gap-1 rounded-control bg-control-soft px-4 py-6 text-center">
            <p className="text-cell font-semibold text-text">
              {search.trim()
                ? 'No organization matches your search'
                : 'No organization left to choose'}
            </p>
            <p className="text-caption text-text-muted">{addNew}</p>
          </div>
        )}
        <FormLook value="app">
          {status === 'loaded' && partners.length > 0 && (
            <div className="flex flex-col gap-2">
              <PartnerPicker
                name="partnerId"
                control={control}
                label="Organization"
                partners={partners}
              />
              {total > partners.length && (
                <p className="text-caption text-text-muted">{partnerMessages.moreResults}</p>
              )}
            </div>
          )}
          {status === 'loaded' && partners.length > 0 && (
            <p className="text-caption text-text-muted">Not in the list? {addNew}</p>
          )}
          <div className="grid gap-x-4 gap-y-4 sm:grid-cols-2">
            <FormSelect
              name="partnerRole"
              control={control}
              label="Organization Role"
              options={PARTNER_ROLES}
              placeholder="Select Role...."
            />
            <FormInput
              name="projectRole"
              control={control}
              label="Project Role"
              optional
              placeholder="e.g. Site Engineer"
            />
          </div>
        </FormLook>
      </form>
    </Dialog>
  );
}
