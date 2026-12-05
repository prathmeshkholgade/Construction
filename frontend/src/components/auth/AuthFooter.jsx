import { Link } from 'react-router';
import { FooterLinks } from '../layout/FooterLinks.jsx';

/** Below the form: a question with the link to the other page, and the footer links. */
export function AuthFooter({ question, linkText, to }) {
  return (
    <div className="flex flex-col gap-4 pt-2">
      <p className="text-center font-ui text-caption text-note">
        {question}{' '}
        <Link
          className="rounded-sm font-semibold text-primary outline-none hover:underline focus-visible:ring-2 focus-visible:ring-primary"
          to={to}
        >
          {linkText}
        </Link>
      </p>
      <FooterLinks look="auth" />
    </div>
  );
}
