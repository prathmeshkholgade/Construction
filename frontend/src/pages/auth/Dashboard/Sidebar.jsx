import { NavLink } from 'react-router';
import sidebarLogo from '../../../assets/brand/sidebar-logo.png';
import auditIcon from '../../../assets/icons/nav-audit.svg';
import campIcon from '../../../assets/icons/nav-camp.svg';
import cateringIcon from '../../../assets/icons/nav-catering.svg';
import communicationIcon from '../../../assets/icons/nav-communication.svg';
import costIcon from '../../../assets/icons/nav-cost.svg';
import dashboardIcon from '../../../assets/icons/nav-dashboard.svg';
import documentsIcon from '../../../assets/icons/nav-documents.svg';
import drawingsIcon from '../../../assets/icons/nav-drawings.svg';
import handoverIcon from '../../../assets/icons/nav-handover.svg';
import inspectionIcon from '../../../assets/icons/nav-inspection.svg';
import inventoryIcon from '../../../assets/icons/nav-inventory.svg';
import permissionsIcon from '../../../assets/icons/nav-permissions.svg';
import procurementIcon from '../../../assets/icons/nav-procurement.svg';
import progressIcon from '../../../assets/icons/nav-progress.svg';
import projectIcon from '../../../assets/icons/nav-project.svg';
import reportsIcon from '../../../assets/icons/nav-reports.svg';
import rfiIcon from '../../../assets/icons/nav-rfi.svg';
import safetyIcon from '../../../assets/icons/nav-safety.svg';
import scheduleIcon from '../../../assets/icons/nav-schedule.svg';
import chevronIcon from '../../../assets/icons/nav-section-chevron.svg';
import settingsIcon from '../../../assets/icons/nav-settings.svg';
import structureIcon from '../../../assets/icons/nav-structure.svg';
import tasksIcon from '../../../assets/icons/nav-tasks.svg';
import usersIcon from '../../../assets/icons/nav-users.svg';
import violationIcon from '../../../assets/icons/nav-violation.svg';
import warehouseIcon from '../../../assets/icons/nav-warehouse.svg';
import { LogoutButton } from '../../../components/layout/LogoutButton.jsx';
import { dashboardPath } from '../../../constants/routePaths.js';
import { initialsOf } from '../../../utils/initialsOf.js';

/**
 * The menu of Figma. Only Dashboard works: the other entries become links when their modules are
 * built (figma.md, answer 10), and the sections cannot be folded yet.
 */
const SECTIONS = [
  {
    title: 'Project Setup',
    items: [
      { label: 'Project', icon: projectIcon },
      { label: 'Project Structure', icon: structureIcon },
      { label: 'Planning & Scheduling', icon: scheduleIcon },
    ],
  },
  {
    title: 'Design & Documents',
    items: [
      { label: 'Drawings & Plans', icon: drawingsIcon },
      { label: 'Documents', icon: documentsIcon },
    ],
  },
  {
    title: 'Site Operations',
    items: [
      { label: 'Task Management', icon: tasksIcon },
      { label: 'Progress Management', icon: progressIcon },
      { label: 'Inspection & Quality', icon: inspectionIcon },
      { label: 'Violation & NCR', icon: violationIcon },
      { label: 'Daily Site Reports', icon: reportsIcon },
      { label: 'Safety Management', icon: safetyIcon },
    ],
  },
  {
    title: 'Camp & Facility',
    items: [
      { label: 'Camp Management', icon: campIcon },
      { label: 'Catering Management', icon: cateringIcon },
    ],
  },
  {
    title: 'Materials & Costs',
    items: [
      { label: 'Procurement', icon: procurementIcon },
      { label: 'Warehouse', icon: warehouseIcon },
      { label: 'Inventory', icon: inventoryIcon },
      { label: 'Cost Management', icon: costIcon },
    ],
  },
  {
    title: 'Communication & Closure',
    items: [
      { label: 'Communication', icon: communicationIcon },
      { label: 'RFI', icon: rfiIcon },
      { label: 'Handover & Closure', icon: handoverIcon },
    ],
  },
  {
    title: 'Administration',
    items: [
      { label: 'Organizations & Users', icon: usersIcon },
      { label: 'Roles & Permissions', icon: permissionsIcon },
      { label: 'Audit Trail', icon: auditIcon },
      { label: 'Settings', icon: settingsIcon },
    ],
  },
];

const ROW = 'flex h-10 items-center gap-3 rounded-control px-3 text-[13px]';

/** The user's photo, or initials without one. */
export function UserAvatar({ name, photoUrl, className }) {
  return (
    <span
      className={`flex shrink-0 items-center justify-center overflow-hidden bg-primary font-ui font-semibold text-on-primary ${className}`}
    >
      {photoUrl ? (
        <img className="size-full object-cover" src={photoUrl} alt="" />
      ) : (
        <span aria-hidden="true">{initialsOf(name)}</span>
      )}
    </span>
  );
}

/**
 * The white column of the dashboard: name, menu, and the user with log out.
 * onNavigate: called when Dashboard is chosen, so the menu of small screens closes.
 */
export function Sidebar({ projectId, user, role, photoUrl, onNavigate }) {
  return (
    <div className="flex h-full w-full flex-col overflow-hidden rounded-2xl bg-surface pt-[21px]">
      <div className="flex shrink-0 items-center gap-[5px] px-3 pb-[18px]">
        <img className="h-7 w-[38px] object-cover" src={sidebarLogo} alt="" />
        <div className="flex flex-col justify-end">
          <p className="font-brand text-[15px] leading-6 text-black">Real Construction</p>
          <p className="font-ui text-[9px] leading-[10px] font-medium text-faint">
            Enterprise Suite
          </p>
        </div>
      </div>

      <nav
        className="flex min-h-0 flex-1 flex-col overflow-y-auto border-t border-control-soft px-3 pt-1 pb-3"
        aria-label="Main"
      >
        <NavLink
          to={dashboardPath(projectId)}
          className={`${ROW} shrink-0 bg-primary font-medium text-on-primary shadow-control outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2`}
          onClick={onNavigate}
        >
          <img className="size-4" src={dashboardIcon} alt="" />
          <span className="leading-6">Dashboard</span>
        </NavLink>
        {SECTIONS.map((section) => (
          <section key={section.title} className="shrink-0" aria-label={section.title}>
            <h2 className="flex items-center justify-between px-2.5 pt-3.5 pb-1 font-ui text-[10px] leading-[15px] font-bold tracking-[0.5px] text-faint uppercase">
              {section.title}
              <img className="size-3" src={chevronIcon} alt="" />
            </h2>
            <ul>
              {section.items.map((item) => (
                <li key={item.label} className={`${ROW} text-subtle`}>
                  <img className="size-4" src={item.icon} alt="" />
                  <span className="leading-[18px]">{item.label}</span>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </nav>

      <div className="flex h-14 shrink-0 items-center justify-between gap-2 border-t border-divider bg-panel/50 px-3 pt-[9px] pb-2">
        <div className="flex min-w-0 items-center gap-2.5">
          <UserAvatar
            className="size-8 rounded-full text-caption"
            name={user.name}
            photoUrl={photoUrl}
          />
          <div className="flex min-w-0 flex-col font-ui">
            <p className="truncate text-caption font-semibold text-ink">{user.name}</p>
            <p className="truncate text-[10px] leading-[15px] text-faint">{role}</p>
          </div>
        </div>
        <LogoutButton look="signOut" />
      </div>
    </div>
  );
}
