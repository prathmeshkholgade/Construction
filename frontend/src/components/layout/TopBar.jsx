import closeIcon from '../../assets/icons/close.svg';
import lockIcon from '../../assets/icons/lock-secure.svg';
import userIcon from '../../assets/icons/user-light.svg';
import { Logo } from '../ui/Logo.jsx';

/** Top of the onboarding and project pages. photoUrl: an image the browser can show, or nothing. */
export function TopBar({ photoUrl, onLogout }) {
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
            <button
              type="button"
              className="flex size-8 cursor-pointer items-center justify-center rounded-full outline-none hover:bg-secondary focus-visible:ring-2 focus-visible:ring-primary"
              aria-label="Log out"
              onClick={onLogout}
            >
              <img src={closeIcon} alt="" />
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
