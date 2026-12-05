import { authMessages } from '@construction/shared';
import { useState } from 'react';
import appleIcon from '../../assets/brand/apple.svg';
import googleIcon from '../../assets/brand/google.svg';
import { Alert } from '../ui/Alert.jsx';
import { Button } from '../ui/Button.jsx';

/** The divider and the Google and Apple buttons, which do not work yet (product owner, Stage 1). */
export function SocialSignIn() {
  const [isMessageShown, setIsMessageShown] = useState(false);
  const showMessage = () => setIsMessageShown(true);
  return (
    <>
      <div className="flex items-center gap-4 text-action font-semibold text-placeholder">
        <span className="h-px flex-1 bg-tint" />
        OR CONTINUE WITH
        <span className="h-px flex-1 bg-tint" />
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <Button variant="outline" size="social" startIcon={googleIcon} onClick={showMessage}>
          Continue With Google
        </Button>
        <Button variant="outline" size="social" startIcon={appleIcon} onClick={showMessage}>
          Continue With Apple
        </Button>
        {isMessageShown && (
          <div className="sm:col-span-2">
            <Alert tone="info">{authMessages.socialNotAvailable}</Alert>
          </div>
        )}
      </div>
    </>
  );
}
