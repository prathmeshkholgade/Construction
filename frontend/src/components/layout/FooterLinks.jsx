import { Fragment } from 'react';

const LOOKS = {
  auth: {
    className: 'font-ui text-micro leading-[17px] text-faint',
    separator: '·',
    items: ['Privacy Policy', 'Terms of Service', 'Help Center'],
  },
  onboarding: {
    className: 'gap-y-1 text-caption text-text-muted',
    separator: '•',
    items: ['Privacy Policy', 'Terms of Service', 'Security', 'Help Center'],
  },
};

/** Plain text until the product owner supplies the pages or addresses (figma.md, answer 6). */
export function FooterLinks({ look }) {
  const { className, separator, items } = LOOKS[look];
  return (
    <p className={`flex flex-wrap items-center justify-center gap-x-3 ${className}`}>
      {items.map((item, index) => (
        <Fragment key={item}>
          {index > 0 && <span aria-hidden="true">{separator}</span>}
          <span>{item}</span>
        </Fragment>
      ))}
    </p>
  );
}
