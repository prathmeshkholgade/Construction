import { Link, NavLink, useLocation } from 'react-router';
import sidebarLogo from '../../assets/brand/sidebar-logo.png';
import auditIcon from '../../assets/icons/nav-audit.svg';
import campIcon from '../../assets/icons/nav-camp.svg';
import cateringIcon from '../../assets/icons/nav-catering.svg';
import communicationIcon from '../../assets/icons/nav-communication.svg';
import costIcon from '../../assets/icons/nav-cost.svg';
import dashboardIcon from '../../assets/icons/nav-dashboard.svg';
import documentsIcon from '../../assets/icons/nav-documents.svg';
import drawingsIcon from '../../assets/icons/nav-drawings.svg';
import handoverIcon from '../../assets/icons/nav-handover.svg';
import inspectionIcon from '../../assets/icons/nav-inspection.svg';
import inventoryIcon from '../../assets/icons/nav-inventory.svg';
import permissionsIcon from '../../assets/icons/nav-permissions.svg';
import procurementIcon from '../../assets/icons/nav-procurement.svg';
import progressIcon from '../../assets/icons/nav-progress.svg';
import projectIcon from '../../assets/icons/nav-project.svg';
import reportsIcon from '../../assets/icons/nav-reports.svg';
import rfiIcon from '../../assets/icons/nav-rfi.svg';
import safetyIcon from '../../assets/icons/nav-safety.svg';
import scheduleIcon from '../../assets/icons/nav-schedule.svg';
import chevronIcon from '../../assets/icons/nav-section-chevron.svg';
import settingsIcon from '../../assets/icons/nav-settings.svg';
import structureIcon from '../../assets/icons/nav-structure.svg';
import tasksIcon from '../../assets/icons/nav-tasks.svg';
import usersIcon from '../../assets/icons/nav-users.svg';
import violationIcon from '../../assets/icons/nav-violation.svg';
import warehouseIcon from '../../assets/icons/nav-warehouse.svg';
import { dashboardPath, projectPath, projectStructurePath } from '../../constants/routePaths.js';
import { LogoutButton } from './LogoutButton.jsx';
import { UserAvatar } from './UserAvatar.jsx';

/** pathname is `path` or a page below it. */
const isAtOrBelow = (pathname, path) => pathname === path || pathname.startsWith(`${path}/`);

/** Project Structure: /projects/:id/structure and every page below it (both modules). */
const isStructurePage = (pathname, projectId) =>
  isAtOrBelow(pathname, projectStructurePath(projectId));

/**
 * Project: /projects/:id and every page below it (Edit Project, the organizations...), except
 * the pages of Project Structure and the Dashboard, which have their own entries.
 */
const isProjectPage = (pathname, projectId) =>
  isAtOrBelow(pathname, projectPath(projectId)) &&
  !isStructurePage(pathname, projectId) &&
  !isAtOrBelow(pathname, dashboardPath(projectId));

/**
 * The menu of Figma. An entry with `to` is a link (Dashboard, Project, Project Structure); the
 * others become links when their modules are built (auth figma.md, answer 10). The sections
 * cannot be folded yet.
 */
const SECTIONS = [
  {
    title: 'Project Setup',
    items: [
      { label: 'Project', icon: projectIcon, to: projectPath, isActiveAt: isProjectPage },
      {
        label: 'Project Structure',
        icon: structureIcon,
        to: projectStructurePath,
        isActiveAt: isStructurePage,
      },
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
const ACTIVE = 'bg-primary font-medium text-on-primary shadow-control';
const INACTIVE = 'text-subtle hover:bg-control-soft';
const LINK =
  'outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2';

/**
 * A menu icon in the color of the text, so it is white on the dark row of the open page. The
 * files are drawn in one color, so they are used as a mask; like the former <img>, the icon fills
 * the 16 px box.
 */
function NavIcon({ icon }) {
  return (
    <span
      className="size-4 shrink-0 bg-current"
      style={{
        maskImage: `url("${icon}")`,
        maskSize: '100% 100%',
        maskRepeat: 'no-repeat',
      }}
      aria-hidden="true"
    />
  );
}

/** A menu link. isActive: given, it decides the marking; otherwise the link's own address does. */
function NavItem({ to, end, isActive, icon, label, onNavigate, leading }) {
  if (isActive !== undefined) {
    return (
      <Link
        to={to}
        aria-current={isActive ? 'page' : undefined}
        className={`${ROW} ${LINK} ${isActive ? ACTIVE : INACTIVE}`}
        onClick={onNavigate}
      >
        <NavIcon icon={icon} />
        <span className={leading}>{label}</span>
      </Link>
    );
  }
  return (
    <NavLink
      to={to}
      end={end}
      className={({ isActive }) => `${ROW} ${LINK} ${isActive ? ACTIVE : INACTIVE}`}
      onClick={onNavigate}
    >
      <NavIcon icon={icon} />
      <span className={leading}>{label}</span>
    </NavLink>
  );
}

/**
 * The white column of the app layout: name, menu, and the user with log out.
 * onNavigate: called when a link is chosen, so the menu of small screens closes.
 */
export function AppSidebar({ projectId, user, role, photoUrl, onNavigate }) {
  const { pathname } = useLocation();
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
        <div className="shrink-0">
          <NavItem
            to={dashboardPath(projectId)}
            icon={dashboardIcon}
            label="Dashboard"
            onNavigate={onNavigate}
            leading="leading-6"
          />
        </div>
        {SECTIONS.map((section) => (
          <section key={section.title} className="shrink-0" aria-label={section.title}>
            <h2 className="flex items-center justify-between px-2.5 pt-3.5 pb-1 font-ui text-[10px] leading-[15px] font-bold tracking-[0.5px] text-faint uppercase">
              {section.title}
              <img className="size-3" src={chevronIcon} alt="" />
            </h2>
            <ul>
              {section.items.map((item) =>
                item.to ? (
                  <li key={item.label}>
                    <NavItem
                      to={item.to(projectId)}
                      isActive={item.isActiveAt?.(pathname, String(projectId))}
                      icon={item.icon}
                      label={item.label}
                      onNavigate={onNavigate}
                      leading="leading-[18px]"
                    />
                  </li>
                ) : (
                  <li key={item.label} className={`${ROW} text-subtle`}>
                    <img className="size-4" src={item.icon} alt="" />
                    <span className="leading-[18px]">{item.label}</span>
                  </li>
                ),
              )}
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
