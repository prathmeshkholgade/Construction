import { Link, useNavigate } from 'react-router';
import membersIcon from '../../../assets/icons/members.svg';
import emptyIcon from '../../../assets/project/empty-organizations.svg';
import organizationsIcon from '../../../assets/project/organizations.svg';
import { orDash } from '../../../components/project/emptyValue.js';
import {
  membersText,
  partnerRoleLabel,
  partnerTypeLabel,
} from '../../../components/project/labels.js';
import { Avatar } from '../../../components/ui/Avatar.jsx';
import { Badge } from '../../../components/ui/Badge.jsx';
import { CountPill } from '../../../components/ui/CountPill.jsx';
import { DataTableCard } from '../../../components/ui/DataTableCard.jsx';
import { EmptyState } from '../../../components/ui/EmptyState.jsx';
import { organizationPath } from '../../../constants/routePaths.js';
import { HeaderAction } from './HeaderAction.jsx';

const nounOf = (total) => (total === 1 ? 'entity' : 'entities');

/**
 * The partners of the project (design answers 9 and 12). A click anywhere on a row but "⋮" opens
 * Organization Detail: the name is the link for the keyboard; the other cells are the same link
 * for the mouse only. The row menu has View Details, and with partners.manage Deactivate or
 * Activate (on this project only, after confirming).
 */
export function OrganizationsTable({ projectId, list, canManage, onAdd, onToggleStatus, onRetry }) {
  const navigate = useNavigate();
  const { items, meta, status, error } = list;
  const pathOf = (row) => organizationPath(projectId, row.partnerId);
  const greyed = (row) => (row.status === 'inactive' ? 'opacity-60' : '');
  const mouseLink = (row, content, className = '') => (
    <Link
      to={pathOf(row)}
      tabIndex={-1}
      aria-hidden="true"
      className={`-my-3 block py-3 ${greyed(row)} ${className}`}
    >
      {content}
    </Link>
  );

  const columns = [
    {
      key: 'organization',
      header: 'Organization',
      render: (row) => (
        <div className={`flex min-w-[220px] items-center gap-3 ${greyed(row)}`}>
          <Avatar name={row.name} shape="square" />
          <div className="flex min-w-0 flex-col">
            <span className="flex flex-wrap items-center gap-2">
              <Link
                to={pathOf(row)}
                className="text-action font-semibold text-text outline-none hover:underline focus-visible:ring-2 focus-visible:ring-primary"
              >
                {row.name}
              </Link>
              {row.status === 'inactive' && <Badge tone="closed">INACTIVE</Badge>}
            </span>
            <span className="text-caption tracking-[0.12px] text-text-muted">
              {partnerRoleLabel(row.partnerRole)} · ID #{row.code}
            </span>
          </div>
        </div>
      ),
    },
    {
      key: 'type',
      header: 'Contract Type',
      render: (row) => mouseLink(row, <Badge variant="type">{partnerTypeLabel(row.type)}</Badge>),
    },
    {
      key: 'headcount',
      header: 'Allocated Headcount',
      render: (row) =>
        mouseLink(
          row,
          <CountPill icon={membersIcon}>{membersText(row.activeMemberCount)}</CountPill>,
        ),
    },
    {
      key: 'contact',
      header: 'Contact Person',
      render: (row) => mouseLink(row, orDash(row.primaryContact?.fullName)),
    },
    {
      key: 'email',
      header: 'Official Email',
      render: (row) =>
        mouseLink(row, orDash(row.primaryContact?.email), 'break-all text-[#5a8cd9]'),
    },
  ];

  const total = meta?.total ?? items.length;
  return (
    <DataTableCard
      headingLevel={3}
      icon={organizationsIcon}
      title="Organizations"
      description={`${total} assigned partner ${nounOf(total)} and prime trade firms`}
      actions={canManage && <HeaderAction onClick={onAdd}>+ Add Organization</HeaderAction>}
      columns={columns}
      rows={items}
      getRowKey={(row) => row.partnerId}
      rowMenu={(row) => ({
        label: `Actions for ${row.name}`,
        items: [
          { label: 'View Details', onSelect: () => navigate(pathOf(row)) },
          // Hidden without partners.manage (figma.md, "Row menus").
          ...(canManage
            ? [
                row.status === 'inactive'
                  ? { label: 'Activate', onSelect: () => onToggleStatus(row) }
                  : { label: 'Deactivate', tone: 'danger', onSelect: () => onToggleStatus(row) },
              ]
            : []),
        ],
      })}
      isLoading={status === 'loading' || status === 'idle'}
      error={status === 'failed' ? error : null}
      onRetry={onRetry}
      emptyState={
        <EmptyState
          icon={emptyIcon}
          title="No Organizations Added"
          description="Add organizations that will participate in this project."
          actionLabel={canManage ? 'Add Organization' : undefined}
          onAction={onAdd}
          headingLevel={4}
        />
      }
    />
  );
}
