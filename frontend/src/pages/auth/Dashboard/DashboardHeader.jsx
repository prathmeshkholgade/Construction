import bellIcon from '../../../assets/icons/bell.svg';
import helpIcon from '../../../assets/icons/help.svg';
import menuIcon from '../../../assets/icons/menu.svg';
import buildingIcon from '../../../assets/icons/project-building.svg';
import searchIcon from '../../../assets/icons/search.svg';
import switcherChevron from '../../../assets/icons/switcher-chevron.svg';
import userChevron from '../../../assets/icons/user-chevron.svg';
import { UserAvatar } from './Sidebar.jsx';

const BOX = 'rounded-[10px] border border-outline/40 bg-control-soft';

/**
 * The open project. The switcher of Figma belongs to the dashboard module: until then this only
 * shows the project.
 */
function OpenProject({ project }) {
  return (
    <div className={`flex h-11 min-w-0 shrink items-center gap-5 px-[13px] ${BOX}`}>
      <div className="flex min-w-0 items-center gap-3">
        <img className="shrink-0" src={buildingIcon} alt="" />
        {project ? (
          <div className="flex min-w-0 flex-col">
            <h1 className="truncate text-label leading-[16.25px] font-semibold tracking-[0.13px] text-text">
              {project.name}
            </h1>
            <p className="text-[9px] leading-[10px] tracking-[0.6px] text-subtle">{project.code}</p>
          </div>
        ) : (
          <span className="h-[26px] w-32 animate-pulse rounded-sm bg-tint motion-reduce:animate-none" />
        )}
      </div>
      <img className="shrink-0" src={switcherChevron} alt="" />
    </div>
  );
}

/** As in Figma, but it does not search yet (figma.md, answer 10). */
function Search() {
  return (
    <div className="hidden min-w-0 flex-1 justify-center px-6 xl:flex">
      <div className="relative w-full max-w-[494px]">
        <img
          className="pointer-events-none absolute top-1/2 left-[14.25px] -translate-y-1/2"
          src={searchIcon}
          alt=""
        />
        <input
          className={`h-11 w-full ${BOX} rounded-xl pr-[57px] pl-[37px] text-[13px] text-text placeholder:text-search-text disabled:cursor-default`}
          type="search"
          aria-label="Search"
          placeholder="Search drawings, RFIs, submittals, documents..."
          disabled
        />
        <kbd className="pointer-events-none absolute top-1/2 right-[8.66px] -translate-y-1/2 rounded-xs border border-outline/60 bg-secondary px-[7px] py-[3px] font-body text-[10px] leading-3 font-bold tracking-[0.6px] text-subtle">
          ⌘K
        </kbd>
      </div>
    </div>
  );
}

function IconBox({ icon }) {
  return (
    <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-control-soft">
      <img src={icon} alt="" />
    </span>
  );
}

/** Top of the dashboard. onOpenMenu opens the sidebar on small screens. */
export function DashboardHeader({ project, user, role, photoUrl, menuButtonRef, onOpenMenu }) {
  return (
    <header className="flex h-[59px] shrink-0 items-center gap-2 rounded-2xl bg-surface px-2">
      <button
        ref={menuButtonRef}
        type="button"
        className="flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-xl bg-control-soft outline-none focus-visible:ring-2 focus-visible:ring-primary lg:hidden"
        aria-label="Open menu"
        onClick={onOpenMenu}
      >
        <img src={menuIcon} alt="" />
      </button>
      <OpenProject project={project} />
      <Search />
      <div className="ml-auto flex shrink-0 items-center gap-2 pr-[2.39px]">
        {/* Help and notifications come with their modules. */}
        <span className="hidden items-center gap-2 sm:flex" aria-hidden="true">
          <IconBox icon={helpIcon} />
          <IconBox icon={bellIcon} />
          <span className="mx-1 h-5 w-px bg-outline/60" />
        </span>
        <div className="flex items-center gap-4 rounded-sm p-1">
          <div className="flex items-center gap-2">
            <span className="relative shrink-0">
              <UserAvatar
                className="size-11 rounded-xl text-sm"
                name={user.name}
                photoUrl={photoUrl}
              />
              <span className="absolute right-0 bottom-0 size-2.5 rounded-xl border-2 border-surface bg-status-progress-dot" />
            </span>
            <div className="hidden min-w-0 flex-col md:flex">
              <p className="max-w-40 truncate text-[13px] leading-[16.25px] font-semibold text-text">
                {user.name}
              </p>
              <p className="max-w-40 truncate text-[8px] leading-[10px] text-subtle">{role}</p>
            </div>
          </div>
          <img className="hidden sm:block" src={userChevron} alt="" />
        </div>
      </div>
    </header>
  );
}
