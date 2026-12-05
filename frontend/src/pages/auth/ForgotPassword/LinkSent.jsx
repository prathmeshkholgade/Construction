import { useState } from 'react';
import mailIcon from '../../../assets/icons/mail-outline.svg';
import { AuthLayout } from '../../../components/layout/AuthLayout.jsx';
import { Alert } from '../../../components/ui/Alert.jsx';
import { BackToSignIn } from './BackToSignIn.jsx';
import { RESET_BRAND_DESCRIPTION } from './brandDescription.js';
import { ResendLink } from './ResendLink.jsx';

/**
 * "Check your email". The text is the same whether or not the address has an account, because
 * the API answers the same. onResend(email) resolves to an error, or null.
 */
export function LinkSent({ email, resendAt, onResend, onChangeEmail }) {
  const [notice, setNotice] = useState(null);
  const [isResending, setIsResending] = useState(false);

  const resend = async () => {
    setNotice(null);
    setIsResending(true);
    const error = await onResend(email);
    setIsResending(false);
    setNotice(
      error
        ? { tone: 'error', message: error.message }
        : {
            tone: 'success',
            message: 'If an account exists for this email, a new link is on its way.',
          },
    );
  };

  return (
    <AuthLayout brandDescription={RESET_BRAND_DESCRIPTION}>
      <div className="flex flex-col gap-1">
        <h1 className="text-title font-bold">Check Your Email</h1>
        <p className="text-body text-text-muted">
          If an account exists for this email, we have sent it a link to set a new password. The
          link is valid for 30 minutes.
        </p>
      </div>
      <div className="flex items-center gap-3 rounded-xl border border-line bg-panel p-[15px]">
        <span className="flex size-8 shrink-0 items-center justify-center rounded-control border border-line bg-surface">
          <img src={mailIcon} alt="" />
        </span>
        <p className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="text-micro leading-normal font-medium tracking-wider text-hint uppercase">
            Email
          </span>
          <span className="font-ui text-sm font-semibold wrap-anywhere text-ink">{email}</span>
        </p>
        <button
          type="button"
          className="shrink-0 cursor-pointer rounded-sm font-ui text-caption font-semibold text-primary outline-none hover:underline focus-visible:ring-2 focus-visible:ring-primary"
          onClick={onChangeEmail}
        >
          Change
        </button>
      </div>
      {notice && <Alert tone={notice.tone}>{notice.message}</Alert>}
      <ResendLink key={resendAt} resendAt={resendAt} isLoading={isResending} onResend={resend} />
      <BackToSignIn />
    </AuthLayout>
  );
}
