import { PROJECT_STATUSES, PROJECT_TYPES } from '@construction/shared';
import { Link } from 'react-router';
import arrowIcon from '../../../assets/icons/arrow-right-small.svg';
import locationIcon from '../../../assets/icons/location-small.svg';
import { dashboardPath } from '../../../constants/routePaths.js';

const labelsOf = (list) => Object.fromEntries(list.map(({ value, label }) => [value, label]));
const TYPE_LABELS = labelsOf(PROJECT_TYPES);
const STATUS_LABELS = labelsOf(PROJECT_STATUSES);

// Figma shows In Progress and Planning; the other colours are agreed in figma.md.
const STATUS_LOOKS = {
  in_progress: {
    badge: 'bg-status-progress-soft text-status-progress',
    dot: 'bg-status-progress-dot',
  },
  planning: {
    badge: 'bg-status-planning-soft text-status-planning',
    dot: 'bg-status-planning-dot',
  },
  on_hold: { badge: 'bg-status-hold-soft text-status-hold', dot: 'bg-status-hold-dot' },
  completed: { badge: 'bg-status-closed-soft text-status-closed', dot: 'bg-status-closed-dot' },
  cancelled: { badge: 'bg-status-closed-soft text-status-closed', dot: 'bg-status-closed-dot' },
};

/** One project of the list. "⋮" is hidden until the projects module gives it actions (answer 3). */
export function ProjectCard({ project }) {
  const look = STATUS_LOOKS[project.status] ?? STATUS_LOOKS.planning;
  const titleId = `project-${project.id}`;
  return (
    <li className="rounded-[14px] bg-surface p-4" aria-labelledby={titleId}>
      <div className="grid items-center gap-4 md:grid-cols-3">
        <div className="flex min-w-0 flex-col gap-1.5">
          <p className="flex flex-wrap items-center gap-2 text-micro leading-[22px]">
            <span className="rounded-sm bg-secondary px-2 py-0.5 font-mono font-bold text-primary-strong">
              {project.code}
            </span>
            <span className="rounded-sm bg-control-soft px-2 py-0.5 font-semibold tracking-[0.55px] text-text-muted uppercase">
              {TYPE_LABELS[project.type] ?? project.type}
            </span>
          </p>
          <h2
            className="text-[17px] leading-[22px] font-bold tracking-[-0.425px] break-words text-text"
            id={titleId}
          >
            {project.name}
          </h2>
          <p className="flex min-w-0 items-center gap-1.5 text-action leading-[22px] tracking-normal text-text-muted">
            <img className="shrink-0" src={locationIcon} alt="" />
            <span className="truncate">{project.location}</span>
          </p>
        </div>
        <div className="flex items-center justify-between gap-2 rounded-control bg-control-soft/60 p-3">
          <span
            className={`flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-caption leading-[22px] font-semibold ${look.badge}`}
          >
            <span className={`size-1.5 rounded-full ${look.dot}`} aria-hidden="true" />
            {STATUS_LABELS[project.status] ?? project.status}
          </span>
          <span className="font-mono text-action leading-[22px] font-bold tracking-[-0.325px] text-primary-strong">
            {project.progressPercent}% Progress
          </span>
        </div>
        <div className="flex justify-end md:pl-3">
          <Link
            className="flex items-center gap-1 rounded-sm bg-control-soft px-3 py-2 text-action font-semibold text-primary-strong outline-none hover:bg-secondary focus-visible:ring-2 focus-visible:ring-primary"
            to={dashboardPath(project.id)}
            aria-describedby={titleId}
          >
            Open Project
            <img src={arrowIcon} alt="" />
          </Link>
        </div>
      </div>
    </li>
  );
}
