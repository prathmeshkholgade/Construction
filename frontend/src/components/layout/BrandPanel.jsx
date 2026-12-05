import buildBetterIcon from '../../assets/brand/build-better.svg';
import globe from '../../assets/brand/globe.png';
import worldMap from '../../assets/brand/world-map.png';
import { Logo } from '../ui/Logo.jsx';

const FACTS = [
  ['10K+', 'Our Customers'],
  ['4.8/5', 'Customer Rating'],
  ['06+', 'Applications'],
];

/** The blue side of the split layout. Hidden on small screens, where its pictures do not load. */
export function BrandPanel({ description }) {
  return (
    <aside className="relative hidden overflow-hidden bg-linear-to-b from-brand-from to-brand-to text-on-primary lg:block">
      <img
        className="absolute bottom-[-53px] left-[-35px] h-[550px] w-[938px] max-w-none object-cover opacity-20"
        src={worldMap}
        alt=""
        loading="lazy"
      />
      <div className="absolute bottom-[-485px] left-1/2 size-[864px] -translate-x-1/2 rounded-full bg-[radial-gradient(closest-side,#fff_0%,#c6d1e9_17.6%,#8da2d3_35.1%,#708bc8_43.9%,#5474bd_52.7%,#375cb2_61.5%,#1a45a7_70.2%)] blur-[183.5px]" />
      <img
        className="absolute bottom-[-4px] left-1/2 h-[707px] w-[max(1061px,127%)] max-w-none -translate-x-1/2 object-cover opacity-40"
        src={globe}
        alt=""
        loading="lazy"
      />
      <div className="absolute right-[30px] bottom-[-50px] size-80 rounded-full bg-brand-glow opacity-30 blur-3xl" />
      <div className="absolute top-[-128px] left-[-128px] size-96 rounded-full bg-primary opacity-50 blur-3xl" />

      <div className="relative mx-auto flex w-full max-w-[736px] flex-col gap-[29px] px-8 pt-[66px] pb-8">
        <Logo tone="light" />
        <div className="flex flex-col gap-11">
          <div className="flex flex-col gap-[9px] pb-1.5">
            <p className="text-headline font-semibold italic">
              One Account. All Your Business{' '}
              <span className="inline-flex flex-wrap items-center gap-x-2.5">
                Applications.
                <span className="inline-flex h-8 items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3 text-micro font-bold tracking-[0.48px] uppercase not-italic">
                  <img className="size-[19px]" src={buildBetterIcon} alt="" />
                  Build Better
                </span>
              </span>
            </p>
            <p className="max-w-[536px] text-base text-halo">{description}</p>
          </div>
          <dl className="grid grid-cols-3 gap-6">
            {FACTS.map(([value, name]) => (
              <div
                className="flex h-[110px] flex-col-reverse justify-between rounded-2xl border border-white/10 bg-white/10 p-4"
                key={name}
              >
                <dt className="text-action font-medium">{name}</dt>
                <dd className="text-title font-semibold">{value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </aside>
  );
}
