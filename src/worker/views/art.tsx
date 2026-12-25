/** Drawings for sidequests that don't have a photo yet, matched by the title. */
const Skateboard = () => (
  <>
    <path class="line" d="M30 78q12 14 28 14h84q16 0 28-14" />
    <circle class="fill" cx="68" cy="106" r="10" />
    <circle class="fill" cx="132" cy="106" r="10" />
    <path class="line thin" d="M20 128h160M8 60h24M2 74h16" />
  </>
);

const Dive = () => (
  <>
    <path class="flag" d="M60 34h84v60H60z" />
    <path class="stripe" d="M60 34h20l64 46v14h-20L60 48z" />
    <path class="line" d="M60 28v96" />
    <path class="line thin" d="M16 126q14-12 28 0t28 0 28 0 28 0 28 0 28 0" />
  </>
);

const Gamepad = () => (
  <>
    <path
      class="line"
      d="M62 50h76c22 0 34 22 36 46s-22 26-34 6l-6-8H66l-6 8c-12 20-36 18-34-6s14-46 36-46Z"
    />
    <path class="line" d="M66 62v20M56 72h20" />
    <circle class="fill" cx="128" cy="66" r="6" />
    <circle class="fill" cx="142" cy="80" r="6" />
  </>
);

const Drum = () => (
  <>
    <ellipse class="line" cx="100" cy="66" rx="58" ry="18" />
    <path class="line" d="M42 66v44c0 10 26 18 58 18s58-8 58-18V66" />
    <path class="line thin" d="m42 80 29 44 29-40 29 40 29-44" />
    <path class="line" d="M54 14l36 48M150 14l-40 48" />
  </>
);

const Compass = () => (
  <>
    <circle class="line" cx="100" cy="80" r="50" />
    <path class="flag" d="m122 58-14 30-30 14 14-30z" />
  </>
);

const ART: [RegExp, () => unknown][] = [
  [/skate/i, Skateboard],
  [/div|scuba/i, Dive],
  [/gam/i, Gamepad],
  [/percussion|drum|music/i, Drum],
];

export const SidequestArt = ({ title }: { title: string }) => {
  const Drawing = (ART.find(([pattern]) => pattern.test(title))?.[1] ?? Compass) as typeof Compass;
  return (
    <svg viewBox="0 0 200 150" aria-hidden="true">
      <Drawing />
    </svg>
  );
};
