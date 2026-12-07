import emptyIcon from '../../../assets/project/empty-milestones.svg';
import flagIcon from '../../../assets/project/milestone-flag.svg';
import { orDash } from '../../../components/project/emptyValue.js';
import { milestoneStatusLabel, milestoneStatusTone } from '../../../components/project/labels.js';
import { MilestoneCountdown } from '../../../components/project/MilestoneCountdown.jsx';
import { MilestoneName } from '../../../components/project/MilestoneName.jsx';
import { Badge } from '../../../components/ui/Badge.jsx';
import { DataTableCard } from '../../../components/ui/DataTableCard.jsx';
import { EmptyState } from '../../../components/ui/EmptyState.jsx';
import { formatDate } from '../../../utils/formatDate.js';
import { HeaderAction } from './HeaderAction.jsx';

const columns = [
  {
    key: 'name',
    header: 'Milestone',
    render: (row) => (
      <div className="min-w-[200px]">
        <MilestoneName name={row.name} code={row.gateCode} isCriticalPath={row.criticalPathGate} />
      </div>
    ),
  },
  {
    key: 'description',
    header: 'Description',
    render: (row) => (
      <p className="max-w-[264px] min-w-[180px] text-caption leading-[19.5px] tracking-[0.12px] break-words text-text-muted">
        {orDash(row.description)}
      </p>
    ),
  },
  {
    key: 'plannedDate',
    header: 'Planned Date',
    className: 'w-40',
    render: (row) => <MilestoneCountdown plannedDate={row.plannedDate} status={row.status} />,
  },
  {
    key: 'actualDate',
    header: 'Actual Date',
    className: 'w-40 whitespace-nowrap text-text-muted',
    render: (row) => orDash(formatDate(row.actualDate ?? '')),
  },
  {
    key: 'status',
    header: 'Status',
    className: 'w-40',
    render: (row) => (
      <Badge tone={milestoneStatusTone(row.status)}>
        {milestoneStatusLabel(row.status).toUpperCase()}
      </Badge>
    ),
  },
];

/**
 * The project's milestones, with the "Showing N of N" footer (design answers 5, 6 and 10). With
 * milestones.manage: "+ Add Milestone" and a row menu with Edit and Delete.
 */
export function MilestonesTable({ list, canManage, onAdd, onEdit, onDelete, onRetry }) {
  const { items, meta, status, error } = list;
  const total = meta?.total ?? items.length;
  return (
    <DataTableCard
      headingLevel={3}
      icon={flagIcon}
      title="Milestone"
      description="Track key project-level milestones and important contractual completion dates. Milestones represent contractual delivery gates independent of detailed operational tasks."
      actions={canManage && <HeaderAction onClick={onAdd}>+ Add Milestone</HeaderAction>}
      columns={columns}
      rows={items}
      rowMenu={
        canManage
          ? (row) => ({
              label: `Actions for ${row.name}`,
              items: [
                { label: 'Edit', onSelect: () => onEdit(row) },
                { label: 'Delete', tone: 'danger', onSelect: () => onDelete(row) },
              ],
            })
          : undefined
      }
      isLoading={status === 'loading' || status === 'idle'}
      error={status === 'failed' ? error : null}
      onRetry={onRetry}
      footer={
        items.length > 0 && (
          <p className="text-badge font-bold text-text-muted uppercase">
            Showing {items.length} of {total} milestone checkpoints
          </p>
        )
      }
      emptyState={
        <EmptyState
          icon={emptyIcon}
          title="No Milestone Added"
          description="Add key milestones to track important project checkpoints."
          actionLabel={canManage ? 'Add Milestones' : undefined}
          onAction={onAdd}
          headingLevel={4}
        />
      }
    />
  );
}
