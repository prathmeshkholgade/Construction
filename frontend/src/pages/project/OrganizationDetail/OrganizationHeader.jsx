import { Link } from 'react-router';
import deactivateIcon from '../../../assets/project/deactivate.svg';
import editIcon from '../../../assets/project/edit-outline.svg';
import {
  activeStatusBadge,
  partnerRoleLabel,
  partnerTypeLabel,
} from '../../../components/project/labels.js';
import { Badge } from '../../../components/ui/Badge.jsx';
import { editPartnerPath } from '../../../constants/routePaths.js';

const BUTTON =
  'inline-flex h-10 cursor-pointer items-center justify-center gap-2 rounded-control bg-surface px-4 text-action font-semibold outline-none hover:bg-control-soft focus-visible:ring-2 focus-visible:ring-primary';

/**
 * Name, status, "<type> · <partner role>" (design answer 8), and with partners.manage "Edit
 * Organization" and "Deactivate" (or "Activate"). The "⋯" button of Figma is hidden.
 */
export function OrganizationHeader({ projectId, partner, canManage, onToggleStatus }) {
  const status = activeStatusBadge(partner.status);
  const isActive = partner.status !== 'inactive';
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="flex min-w-0 flex-col gap-1">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="min-w-0 text-[24px] leading-8 font-semibold tracking-[-0.6px] break-words text-primary-strong">
            {partner.name}
          </h3>
          <Badge tone={status.tone}>{status.text}</Badge>
        </div>
        <p className="text-cell text-text-muted">
          {partnerTypeLabel(partner.type)} · {partnerRoleLabel(partner.partnerRole)}
        </p>
      </div>
      {canManage && (
        <div className="flex flex-wrap items-center gap-2">
          <Link
            to={editPartnerPath(projectId, partner.partnerId)}
            className={`${BUTTON} text-primary-strong`}
          >
            <img src={editIcon} alt="" />
            Edit Organization
          </Link>
          <button
            type="button"
            className={`${BUTTON} ${isActive ? 'text-destructive' : 'text-primary-strong'}`}
            onClick={onToggleStatus}
          >
            {isActive && <img src={deactivateIcon} alt="" />}
            {isActive ? 'Deactivate' : 'Activate'}
          </button>
        </div>
      )}
    </div>
  );
}
