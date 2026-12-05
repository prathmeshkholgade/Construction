import { FooterLinks } from './FooterLinks.jsx';
import { OnboardingSteps } from './OnboardingSteps.jsx';

/** The steps, then a card with the heading of the step, then the footer links. step: 3 or 4. */
export function OnboardingPage({ step, title, description, children }) {
  return (
    <div className="px-4 pt-[26px] pb-2 sm:px-6">
      <div className="mx-auto flex w-full max-w-[576px] flex-col gap-4">
        <OnboardingSteps current={step} />
        <section
          className="flex flex-col gap-6 rounded-card bg-surface p-4 sm:p-6"
          aria-labelledby="onboarding-title"
        >
          <header className="flex flex-col gap-1">
            <p className="flex flex-wrap items-center gap-1 text-micro leading-[22px]">
              <span className="rounded-sm bg-tint px-1 py-0.5 font-bold tracking-[0.55px] text-primary-strong uppercase">
                Enterprise Cloud
              </span>
              <span className="text-text-muted">Central Workspaces</span>
            </p>
            <h1 className="text-title font-bold text-text" id="onboarding-title">
              {title}
            </h1>
            <p className="text-body text-text-muted">{description}</p>
          </header>
          {children}
        </section>
        <div className="pb-2">
          <FooterLinks look="onboarding" />
        </div>
      </div>
    </div>
  );
}
