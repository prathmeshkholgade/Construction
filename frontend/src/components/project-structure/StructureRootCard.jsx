import { projectStructureMessages as m } from '@construction/shared';
import generateIcon from '../../assets/project-structure/generate.svg';
import plusAddIcon from '../../assets/project-structure/plus-add.svg';
import rootIcon from '../../assets/project-structure/root-icon.svg';

const WHITE_BUTTON =
  'flex shrink-0 cursor-pointer items-center justify-center rounded-control bg-surface outline-none hover:bg-tint focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-not-allowed disabled:opacity-60';

/**
 * The project root above the tree (not an item): icon, project name, "PROJECT ROOT", the
 * structure's WBS ID and "Level 0". With canManage, the editor offers "Generate" (Figma 2019:36237)
 * and the published page "+ Add Level" (2019:35588). The root pencil is not built (figma.md).
 */
export function StructureRootCard({
  projectName,
  wbsId,
  mode = 'published',
  canManage = false,
  limitReached = false,
  onAddLevel,
  onGenerate,
}) {
  const limitTitle = limitReached ? m.tooManyItems : undefined;
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-control bg-control-soft p-3 drop-shadow-xs">
      <div className="flex min-w-0 items-center gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-control bg-primary">
          <img src={rootIcon} alt="" />
        </span>
        <div className="flex min-w-0 flex-col">
          <div className="flex flex-wrap items-center gap-1">
            <span className="min-w-0 text-section font-semibold break-words text-text">
              {projectName}
            </span>
            <span className="rounded-xs bg-tint-strong px-1.5 py-0.5 text-root-tag font-bold text-text-muted uppercase">
              Project root
            </span>
          </div>
          <span className="text-tree-count font-bold text-text-muted">ID: {wbsId}</span>
        </div>
      </div>

      {mode === 'editor' ? (
        <div className="flex items-center gap-1.5 pl-2">
          <span className="flex h-8 items-center rounded-control bg-surface px-3.5 text-tree-count font-bold text-text">
            Level 0
          </span>
          {canManage && (
            <button
              type="button"
              className={`${WHITE_BUTTON} h-8 gap-2 px-3.5 text-tool font-bold text-primary-strong`}
              disabled={limitReached}
              title={limitTitle}
              aria-label="Generate under the project root"
              onClick={onGenerate}
            >
              <img src={generateIcon} alt="" />
              Generate
            </button>
          )}
        </div>
      ) : (
        <div className="flex items-center gap-3">
          <span className="ml-2 flex h-5 items-center rounded-xs bg-surface px-2 text-tree-count font-bold text-text">
            Level 0
          </span>
          {canManage && (
            <button
              type="button"
              className={`${WHITE_BUTTON} h-10 gap-1.5 px-5 text-add font-semibold text-text-muted`}
              disabled={limitReached}
              title={limitTitle}
              onClick={onAddLevel}
            >
              <img src={plusAddIcon} alt="" />
              Add Level
            </button>
          )}
        </div>
      )}
    </div>
  );
}
