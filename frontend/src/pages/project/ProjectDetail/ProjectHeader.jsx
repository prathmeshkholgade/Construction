import { Link } from 'react-router';
import pencilIcon from '../../../assets/project/edit-pencil.svg';
import { projectStatusBadge, projectTypeLabel } from '../../../components/project/labels.js';
import { Badge } from '../../../components/ui/Badge.jsx';
import { editProjectPath } from '../../../constants/routePaths.js';

/**
 * Name, code, status, "<type> construction project" and "Edit Project" (hidden without
 * projects.edit). The top bar holds the page's h1, so the name is an h2.
 */
export function ProjectHeader({ project, canEdit }) {
  const status = projectStatusBadge(project.status);
  const type = projectTypeLabel(project.type);
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 pt-3">
      <div className="flex min-w-0 flex-col gap-1">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="min-w-0 text-[24px] leading-8 font-semibold tracking-[-0.6px] break-words text-primary-strong">
            {project.name}
          </h2>
          <Badge variant="code">{project.code}</Badge>
          <Badge tone={status.tone}>{status.text}</Badge>
        </div>
        {type && <p className="text-cell text-text-muted">{type} construction project</p>}
      </div>
      {canEdit && (
        <Link
          to={editProjectPath(project.id)}
          className="inline-flex h-9 items-center gap-2 rounded-control bg-surface px-4 text-action font-semibold text-primary-strong outline-none hover:bg-control-soft focus-visible:ring-2 focus-visible:ring-primary"
        >
          <img src={pencilIcon} alt="" />
          Edit Project
        </Link>
      )}
    </div>
  );
}
