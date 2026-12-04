import { Logo } from '../ui/Logo.jsx';
import { BrandPanel } from './BrandPanel.jsx';

/** Split layout: the brand panel at the left, and the form of the page at the right. */
export function AuthLayout({ brandDescription, children }) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[836fr_604fr]">
      <BrandPanel description={brandDescription} />
      <main className="flex items-center justify-center bg-surface px-4 py-5 sm:px-10">
        <div className="flex w-full max-w-[475px] flex-col gap-7">
          <div className="lg:hidden">
            <Logo />
          </div>
          {children}
        </div>
      </main>
    </div>
  );
}
