import darkLogo from '../../assets/brand/logo-dark.png';
import lightLogo from '../../assets/brand/logo-light.png';

// The files are square with a lot of empty space around the logo, cropped as in Figma.
const TONES = {
  dark: {
    src: darkLogo,
    frame: 'h-[34px] w-[113px]',
    image: 'top-[-177.03%] left-[-16.9%] h-[448.18%] w-[133.22%]',
  },
  light: {
    src: lightLogo,
    frame: 'h-9 w-[106px]',
    image: 'top-[-146.87%] left-[-17.02%] h-[389.58%] w-[132.62%]',
  },
};

/** tone: light is for a dark background. */
export function Logo({ tone = 'dark' }) {
  const { src, frame, image } = TONES[tone];
  return (
    <div className={`relative shrink-0 overflow-hidden ${frame}`}>
      <img className={`absolute max-w-none ${image}`} src={src} alt="Fyinders" />
    </div>
  );
}
