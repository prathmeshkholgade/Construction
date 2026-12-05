/*
 * EXAMPLE CONTENT, copied from the Figma frame "Dashboard" (2019:34151).
 * Nothing here is real data and nothing here does anything. The dashboard module replaces this
 * whole file with the real setup stages and figures (AUTH-014, "Out of scope").
 */
import arrowIcon from '../../../assets/icons/arrow-right.svg';
import checkIcon from '../../../assets/icons/stage-check.svg';
import structureIcon from '../../../assets/icons/structure-large.svg';
import videoIcon from '../../../assets/icons/video.svg';

const STAGES = [
  {
    number: '01',
    state: 'complete',
    title: '1. Project Info',
    text: 'Core project metadata, contract value, and milestones recorded.',
  },
  {
    number: '02',
    state: 'next',
    title: '2. Project Structure',
    text: 'Define phases, towers, floor plates, zones, and work packages.',
  },
  {
    number: '03',
    state: 'pending',
    title: '3. Team Directory',
    text: 'Add general contractors, sub-trades, and lead quality inspectors.',
  },
  {
    number: '04',
    state: 'pending',
    title: '4. Plan & Baselines',
    text: 'Bind critical path activities, durations, and dependencies.',
  },
];

const STAGE_LOOKS = {
  complete: {
    card: '',
    number: 'bg-primary',
    badge: 'bg-tint-strong text-primary-strong',
    label: 'Complete',
    title: 'font-bold text-text',
    text: 'text-text-muted',
  },
  next: {
    card: 'border border-primary shadow-control',
    number: 'bg-brand-glow text-on-primary',
    badge: 'bg-tint text-brand-glow',
    label: 'Required Next',
    title: 'font-bold text-primary-strong',
    text: 'text-text-muted',
  },
  pending: {
    card: 'opacity-80',
    number: 'bg-tint text-placeholder',
    badge: 'bg-secondary text-placeholder',
    label: 'Pending',
    title: 'font-semibold text-text',
    text: 'text-placeholder',
  },
};

function Stage({ number, state, title, text }) {
  const look = STAGE_LOOKS[state];
  return (
    <li className={`flex flex-col rounded-xl bg-surface p-3 ${look.card}`}>
      <div className="flex items-center justify-between pb-2">
        <span
          className={`flex size-6 items-center justify-center rounded-xl text-micro font-bold tracking-[0.44px] ${look.number}`}
        >
          {state === 'complete' ? <img src={checkIcon} alt="" /> : number}
        </span>
        <span
          className={`rounded-xs px-2 py-0.5 text-[10px] leading-3 font-bold tracking-[0.6px] uppercase ${look.badge}`}
        >
          {look.label}
        </span>
      </div>
      <h3 className={`text-action ${look.title}`}>{title}</h3>
      <p className={`pt-1 text-caption tracking-[0.12px] ${look.text}`}>{text}</p>
    </li>
  );
}

/** The example setup stages and the "Start With Project Structure" panel. */
export function ExampleContent() {
  return (
    <div className="flex flex-col gap-6">
      <ol className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4" aria-label="Setup stages">
        {STAGES.map((stage) => (
          <Stage key={stage.number} {...stage} />
        ))}
      </ol>
      <section className="flex flex-col items-center gap-[19px] rounded-card bg-surface px-4 py-8 shadow-control sm:px-10 xl:px-[152px]">
        <span className="flex size-16 items-center justify-center rounded-control bg-control-soft">
          <img src={structureIcon} alt="" />
        </span>
        <div className="flex max-w-[672px] flex-col gap-2 text-center">
          <h2 className="text-[28px] leading-10 font-semibold tracking-[-0.8px] text-primary-strong">
            Start With Project Structure
          </h2>
          <p className="pt-1 text-[13px] leading-[21.13px] text-neutral">
            Define how this project is structured before adding schedules, activities, and field
            progress. Structure is the prerequisite for all work breakdown packages, CAD/BIM drawing
            sheets, and quality assurance logs.
          </p>
        </div>
        <div className="flex flex-col items-center">
          <div className="flex flex-wrap items-center justify-center gap-3 pb-3">
            <span className="flex h-10 items-center gap-2 rounded-control bg-primary px-6 text-action font-semibold text-on-primary shadow-control">
              Setup Project Structure
              <img src={arrowIcon} alt="" />
            </span>
            <span className="flex h-10 items-center gap-2 rounded-control border border-primary bg-surface px-5 text-action font-semibold text-primary shadow-control">
              <span className="flex size-6 items-center justify-center">
                <img src={videoIcon} alt="" />
              </span>
              How to create a structure
            </span>
          </div>
          <p className="text-center text-caption tracking-[0.12px] text-placeholder">
            You can modify, reorder, or rename hierarchy levels at any point before baseline
            locking.
          </p>
        </div>
      </section>
    </div>
  );
}
