import checkIcon from '../../assets/icons/check.svg';

const STEPS = ['Account Created', 'Email Verified', 'Personal Profile', 'Organization Setup'];
const LOOKS = {
  done: { mark: 'bg-primary', name: 'font-semibold text-text' },
  current: {
    mark: 'bg-primary-strong text-action font-semibold text-on-primary shadow-md ring-4 ring-halo/60',
    name: 'font-bold text-primary-strong',
  },
  upcoming: { mark: 'bg-tint-strong text-caption text-text-muted', name: 'text-placeholder' },
};

function stateOf(number, current) {
  if (number === current) return 'current';
  return number < current ? 'done' : 'upcoming';
}

/** current: 3 for the profile, 4 for the organization. */
export function OnboardingSteps({ current }) {
  return (
    <nav aria-label="Progress" className="isolate rounded-xl bg-surface p-4 sm:px-8">
      <ol className="mx-auto grid max-w-[512px] grid-cols-4">
        {STEPS.map((name, index) => {
          const number = index + 1;
          const state = stateOf(number, current);
          return (
            <li
              className="relative flex flex-col items-center gap-1 text-center text-micro"
              key={name}
              aria-current={state === 'current' ? 'step' : undefined}
            >
              {index > 0 && (
                <span
                  className={`absolute top-[15px] right-1/2 h-0.5 w-full ${state === 'upcoming' ? 'bg-tint-strong' : 'bg-primary'}`}
                />
              )}
              <span
                className={`relative z-10 flex size-8 items-center justify-center rounded-full ${LOOKS[state].mark}`}
              >
                {state === 'done' ? <img src={checkIcon} alt="Done:" /> : number}
              </span>
              <span className={LOOKS[state].name}>{name}</span>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
