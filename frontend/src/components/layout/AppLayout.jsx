import { useCallback, useEffect, useRef, useState } from 'react';
import { useSelector } from 'react-redux';
import { useImageUrl } from '../../hooks/useImageUrl.js';
import { selectUser } from '../../slices/authSlice.js';
import { AppHeader } from './AppHeader.jsx';
import { AppSidebar } from './AppSidebar.jsx';
import { SidebarDrawer } from './SidebarDrawer.jsx';

/**
 * The layout of the pages of one open project: the sidebar (a menu dialog on small screens), the
 * top bar with the project and the user, and the page in <main>. Like SignedInLayout it reads the
 * user and the photo itself. project: null while it loads (the top bar shows a placeholder).
 */
export function AppLayout({ projectId, project, children }) {
  const user = useSelector(selectUser);
  const role = useSelector((state) => state.auth.organization?.role ?? '');
  const photoUrl = useImageUrl(user.photoPath);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const menuButtonRef = useRef(null);

  const closeMenu = useCallback(() => setIsMenuOpen(false), []);
  // Back to the menu button once the menu is gone: while it is open the rest of the page is inert.
  const wasMenuOpen = useRef(false);
  useEffect(() => {
    if (isMenuOpen) wasMenuOpen.current = true;
    else if (wasMenuOpen.current) {
      wasMenuOpen.current = false;
      menuButtonRef.current?.focus();
    }
  }, [isMenuOpen]);

  const sidebar = (onNavigate) => (
    <AppSidebar
      projectId={projectId}
      user={user}
      role={role}
      photoUrl={photoUrl}
      onNavigate={onNavigate}
    />
  );

  return (
    <div className="flex min-h-dvh gap-4 bg-page p-2 lg:pr-[15px]">
      <aside className="sticky top-2 hidden h-[calc(100dvh-16px)] w-[233px] shrink-0 lg:flex">
        {sidebar()}
      </aside>
      {isMenuOpen && <SidebarDrawer onClose={closeMenu}>{sidebar(closeMenu)}</SidebarDrawer>}
      <div className="flex min-w-0 flex-1 flex-col gap-[9px]">
        <AppHeader
          project={project}
          user={user}
          role={role}
          photoUrl={photoUrl}
          menuButtonRef={menuButtonRef}
          onOpenMenu={() => setIsMenuOpen(true)}
        />
        <main className="px-0 py-2.5 sm:px-1.5">{children}</main>
      </div>
    </div>
  );
}
