import diamondIcon from '../../assets/project/gate-diamond.svg';

/**
 * The first cell of the Milestone table: the critical path diamond, the name and the gate code.
 * Other milestones keep the diamond's space empty, so the names line up (figma.md design
 * answer 6). Only the code is shown under the name, without the phase.
 */
export function MilestoneName({ name, code, isCriticalPath }) {
  return (
    <div className="flex items-center gap-2">
      {isCriticalPath ? (
        <img className="shrink-0" src={diamondIcon} alt="Critical path gate" />
      ) : (
        <span className="w-[14.4375px] shrink-0" aria-hidden="true" />
      )}
      <div className="min-w-0">
        <p className="text-section font-semibold break-words text-text">{name}</p>
        <p className="text-badge font-normal text-text-muted uppercase">{code}</p>
      </div>
    </div>
  );
}
