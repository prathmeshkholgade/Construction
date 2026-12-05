import { ORGANIZATION_TYPES } from '@construction/shared';
import { useCallback, useEffect, useState } from 'react';
import { useDispatch } from 'react-redux';
import atSignIcon from '../../../assets/icons/at-sign.svg';
import boltIcon from '../../../assets/icons/bolt.svg';
import calendarIcon from '../../../assets/icons/calendar-small.svg';
import copyIcon from '../../../assets/icons/copy.svg';
import typeIcon from '../../../assets/icons/organization-type.svg';
import ownerIcon from '../../../assets/icons/owner.svg';
import crestImage from '../../../assets/icons/ready-crest.svg';
import rocketIcon from '../../../assets/icons/rocket.svg';
import roleIcon from '../../../assets/icons/shield.svg';
import { Button } from '../../../components/ui/Button.jsx';
import { LoadFailed } from '../../../components/ui/LoadFailed.jsx';
import { ROUTE_PATHS } from '../../../constants/routePaths.js';
import { useImageUrl } from '../../../hooks/useImageUrl.js';
import { loadCurrentOrganization } from '../../../slices/authSlice.js';

const TYPE_LABELS = Object.fromEntries(
  ORGANIZATION_TYPES.map(({ value, label }) => [value, label]),
);
const formatDate = (iso) =>
  new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }).format(
    new Date(iso),
  );
/** "Acme Technologies Inc." gives "AT". */
const initialsOf = (name) =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0] ?? '')
    .join('')
    .toUpperCase();

function Detail({ label, icon, children }) {
  return (
    <div className="flex min-w-0 flex-col gap-1 rounded-control bg-control-soft p-2">
      <dt className="text-label font-semibold text-text-muted uppercase">{label}</dt>
      <dd className="flex min-w-0 items-center gap-1 text-action font-semibold text-text">
        <img className="shrink-0" src={icon} alt="" />
        <span className="truncate">{children}</span>
      </dd>
    </div>
  );
}

/** Copies the ID and says so, also to screen readers. */
function CopyId({ value }) {
  const [message, setMessage] = useState('');
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setMessage('Organization ID copied');
    } catch {
      setMessage('Could not copy the organization ID');
    }
  };
  return (
    <div className="flex flex-col items-end gap-1">
      <p className="flex items-center gap-1 rounded-sm bg-surface px-3 py-1.5 text-caption text-text-muted shadow-control">
        Org ID:
        <span className="font-mono font-bold text-text">{value}</span>
        <button
          type="button"
          className="ml-1 flex cursor-pointer items-center rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-primary"
          aria-label="Copy organization ID"
          onClick={copy}
        >
          <img src={copyIcon} alt="" />
        </button>
      </p>
      <p className="text-caption text-text-muted" role="status">
        {message}
      </p>
    </div>
  );
}

function Loading() {
  return (
    <div className="flex flex-col gap-4 rounded-card bg-surface p-6" role="status">
      <span className="sr-only">Loading your organization…</span>
      <div className="h-[72px] animate-pulse rounded-xl bg-control-soft motion-reduce:animate-none" />
      <div className="grid gap-4 sm:grid-cols-3">
        {[1, 2, 3, 4, 5].map((key) => (
          <div
            key={key}
            className="h-[52px] animate-pulse rounded-control bg-control-soft motion-reduce:animate-none"
          />
        ))}
      </div>
    </div>
  );
}

function Summary({ organization }) {
  const logoUrl = useImageUrl(organization.logoPath);
  return (
    <section
      className="flex flex-col gap-4 rounded-card bg-surface p-4 sm:p-6"
      aria-labelledby="organization-name"
    >
      <div className="flex flex-col gap-3 rounded-xl bg-control-soft/50 px-3 pt-3 pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-control bg-primary text-2xl font-bold tracking-[-0.48px] text-on-primary shadow-control">
            {logoUrl ? (
              <img className="size-full object-cover" src={logoUrl} alt="" />
            ) : (
              <span aria-hidden="true">{initialsOf(organization.name)}</span>
            )}
          </span>
          <div className="flex min-w-0 flex-wrap items-center gap-1">
            <h2
              className="min-w-0 text-2xl font-semibold tracking-[-0.48px] break-words text-text"
              id="organization-name"
            >
              {organization.name}
            </h2>
            <span className="flex items-center gap-1 rounded-full bg-active-soft px-2 py-0.5 text-caption font-semibold text-active uppercase">
              <span className="size-1.5 rounded-full bg-active-dot" aria-hidden="true" />
              {organization.status}
            </span>
          </div>
        </div>
        <CopyId value={organization.publicId} />
      </div>
      <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Detail label="Organization type" icon={typeIcon}>
          {TYPE_LABELS[organization.type] ?? organization.type}
        </Detail>
        <Detail label="Organization owner" icon={ownerIcon}>
          {organization.ownerName}
        </Detail>
        <Detail label="Business email" icon={atSignIcon}>
          {organization.businessEmail}
        </Detail>
        <Detail label="Created date" icon={calendarIcon}>
          {formatDate(organization.createdAt)}
        </Detail>
        {/* "Cloud region" is hidden until the product owner supplies the text (figma.md). */}
        <Detail label="Your role" icon={roleIcon}>
          {organization.role}
        </Detail>
      </dl>
    </section>
  );
}

/** "Your organization is ready": the end of onboarding, and it also works after a reload. */
export function OrganizationReady() {
  const dispatch = useDispatch();
  const [state, setState] = useState({ organization: null, error: null });

  const load = useCallback(async () => {
    setState({ organization: null, error: null });
    const result = await dispatch(loadCurrentOrganization());
    if (loadCurrentOrganization.fulfilled.match(result)) {
      setState({ organization: result.payload, error: null });
    } else {
      setState({ organization: null, error: result.payload });
    }
  }, [dispatch]);

  useEffect(() => {
    load();
  }, [load]);

  let content = <Loading />;
  if (state.organization) content = <Summary organization={state.organization} />;
  else if (state.error) content = <LoadFailed message={state.error.message} onRetry={load} />;

  return (
    <div className="px-4 py-8 sm:px-6 lg:py-10">
      <div className="mx-auto flex w-full max-w-[1104px] flex-col gap-5">
        <header className="mx-auto flex max-w-[672px] flex-col items-center gap-1 pb-6 text-center">
          <span className="relative mb-3 size-20 shrink-0">
            <img src={crestImage} alt="" />
            <span className="absolute right-px bottom-px flex size-6 items-center justify-center rounded-full bg-warm shadow-md">
              <img src={boltIcon} alt="" />
            </span>
          </span>
          <h1 className="text-title font-bold text-text">Your Organization Is Ready!</h1>
          <p className="text-body leading-[24.38px] text-text-muted">
            Your organization has been successfully created. You can now manage your business
            workspace and access the applications available to your organization.
          </p>
        </header>
        {content}
        <div className="flex flex-col gap-4 rounded-xl bg-surface p-4 md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-3">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-secondary">
              <img src={rocketIcon} alt="" />
            </span>
            <div>
              <p className="text-action font-semibold text-text">
                Ready to start operational workflows?
              </p>
              <p className="text-caption text-text-muted">
                You can create your first project now or come back to it later.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-end gap-2">
            <Button variant="secondary" size="small" to={ROUTE_PATHS.projects}>
              <span aria-hidden="true">←</span> Back to home
            </Button>
            <Button to={ROUTE_PATHS.createProject}>
              Create Project <span aria-hidden="true">→</span>
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
