import { useEffect, useState } from 'react';
import resendIcon from '../../../assets/icons/resend.svg';

const formatTime = (seconds) =>
  `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;

/** Counts down to resendAt, then lets the user ask for a new code. Give it key={resendAt}. */
export function ResendCode({ resendAt, isLoading, onResend }) {
  const [now, setNow] = useState(Date.now);
  const seconds = Math.max(0, Math.ceil((resendAt - now) / 1000));
  const isWaiting = seconds > 0;
  useEffect(() => {
    if (!isWaiting) return undefined;
    const timer = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(timer);
  }, [isWaiting]);

  return (
    <div className="flex flex-wrap items-center justify-between gap-2 text-caption">
      <p className="text-note">Didn&apos;t receive the verification code?</p>
      <button
        type="button"
        className="flex cursor-pointer items-center gap-1 rounded-sm font-semibold text-primary outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
        disabled={isWaiting || isLoading}
        aria-busy={isLoading || undefined}
        onClick={onResend}
      >
        <img src={resendIcon} alt="" />
        {isWaiting ? `Resend in ${formatTime(seconds)}` : 'Resend Code'}
      </button>
    </div>
  );
}
