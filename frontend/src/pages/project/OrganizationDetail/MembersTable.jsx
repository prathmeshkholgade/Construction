import addMemberIcon from '../../../assets/project/add-member.svg';
import starIcon from '../../../assets/project/primary-star.svg';
import { orDash } from '../../../components/project/emptyValue.js';
import { activeStatusBadge } from '../../../components/project/labels.js';
import { AccessPill, RolePill } from '../../../components/project/MemberPills.jsx';
import { Avatar } from '../../../components/ui/Avatar.jsx';
import { Badge } from '../../../components/ui/Badge.jsx';
import { Button } from '../../../components/ui/Button.jsx';
import { DataTableCard } from '../../../components/ui/DataTableCard.jsx';

const greyed = (row) => (row.status === 'inactive' ? 'opacity-60' : '');

const columns = [
  {
    key: 'fullName',
    header: 'Member',
    render: (row) => (
      <div className={`flex min-w-[180px] items-center gap-3 ${greyed(row)}`}>
        <Avatar name={row.fullName} shape="round" tone={row.isPrimary ? 'navy' : 'sky'} />
        <span className="flex min-w-0 items-center gap-1">
          <span className="text-action font-semibold break-words text-primary-strong">
            {row.fullName}
          </span>
          {row.isPrimary && <img src={starIcon} alt="Primary contact" />}
        </span>
      </div>
    ),
  },
  {
    key: 'projectRole',
    header: 'Project Role',
    render: (row) => (
      <div className={greyed(row)}>
        <RolePill hasDot={row.isPrimary}>{row.projectRole}</RolePill>
      </div>
    ),
  },
  {
    key: 'email',
    header: 'Email',
    render: (row) => (
      <span className={`text-cell whitespace-nowrap text-brand-glow ${greyed(row)}`}>
        {orDash(row.email)}
      </span>
    ),
  },
  {
    key: 'access',
    header: 'Platform Access',
    render: (row) => (
      <div className={greyed(row)}>
        <AccessPill />
      </div>
    ),
  },
  {
    key: 'status',
    header: 'Status',
    className: 'w-[124px]',
    render: (row) => {
      const status = activeStatusBadge(row.status);
      return <Badge tone={status.tone}>{status.text}</Badge>;
    },
  },
];

/**
 * The people assigned on this project, the primary first (README, "Partner detail"). With
 * partners.manage: "Add Member" (hidden while the organization is inactive here, figma.md) and a
 * row menu with Edit and Deactivate or Activate.
 */
export function MembersTable({ members, canManage, canAdd, onAdd, onEdit, onToggleStatus }) {
  return (
    <DataTableCard
      headingLevel={3}
      title="Project Members"
      description="Users from this organization assigned to this project."
      actions={
        canManage &&
        canAdd && (
          <Button
            size="compact"
            className="h-8 gap-1 px-3 whitespace-nowrap"
            startIcon={addMemberIcon}
            onClick={onAdd}
          >
            Add Member
          </Button>
        )
      }
      columns={columns}
      rows={members}
      rowMenu={
        canManage
          ? (row) => ({
              label: `Actions for ${row.fullName}`,
              items: [
                { label: 'Edit', onSelect: () => onEdit(row) },
                row.status === 'inactive'
                  ? { label: 'Activate', onSelect: () => onToggleStatus(row) }
                  : { label: 'Deactivate', tone: 'danger', onSelect: () => onToggleStatus(row) },
              ],
            })
          : undefined
      }
    />
  );
}
