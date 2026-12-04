import lockIcon from '../../assets/icons/lock-secure.svg';
import userIcon from '../../assets/icons/user-light.svg';
import { Logo } from '../ui/Logo.jsx';
import { LogoutButton } from './LogoutButton.jsx';

/** Top of the onboarding and project pages. photoUrl: an image the browser can show, or nothing. */
export function TopBar({ photoUrl }) {
  return (
    <header className="sticky top-0 z-10 bg-header shadow-header backdrop-blur-xl">
      <div className="flex h-16 items-center justify-between px-4 sm:px-6">
        <Logo />
        <div className="flex items-center gap-3">
          <p className="hidden items-center gap-1 rounded-full bg-secondary px-3 py-1 text-action font-semibold text-text-muted sm:flex">
            <img src={lockIcon} alt="" />
            256-bit Encrypted Connection
          </p>
          <div className="flex items-center gap-1 sm:pl-3">
            <span className="flex size-8 items-center justify-center overflow-hidden rounded-full bg-primary-strong">
              <img
                className={photoUrl ? 'size-full object-cover' : ''}
                src={photoUrl ?? userIcon}
                alt=""
              />
            </span>
            <LogoutButton />
          </div>
        </div>
      </div>
    </header>
  );
}
