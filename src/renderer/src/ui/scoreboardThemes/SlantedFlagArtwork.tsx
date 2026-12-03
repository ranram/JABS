import { useId, type CSSProperties } from 'react';

type FlagDesign = {
  field: string;
  stripe: string;
  stripes: number;
  canton: string;
  cantonRows: number;
  cantonWidth: number;
  starRows: number;
  starsPerRow: number;
};

const flagDesigns: ReadonlyMap<string, FlagDesign> = new Map([
  ['US', {
    field: '#bd3d44',
    stripe: 'white',
    stripes: 13,
    canton: '#192f5d',
    cantonRows: 7,
    cantonWidth: 0.4,
    starRows: 9,
    starsPerRow: 6
  }]
]);

export function SlantedFlagArtwork({ url, label, right }: { url: string; label?: string; right: boolean }) {
  const design = label ? flagDesigns.get(label) : undefined;
  if (!design) {
    return (
      <span
        className="scoreboard-flag-image"
        style={{ '--scoreboard-flag-image': `url(${JSON.stringify(url)})` } as CSSProperties}
        aria-hidden="true"
      />
    );
  }
  return <StripedFlag design={design} right={right} />;
}

function StripedFlag({ design, right }: { design: FlagDesign; right: boolean }) {
  const star = useId();
  const { field, stripe, stripes, canton, cantonRows, cantonWidth, starRows, starsPerRow } = design;
  const cantonHeight = cantonRows / stripes;
  const cut = 'var(--flag-cut)';
  const offset = (y: number) => `calc(${cut} * ${right ? 1 - y : y})`;
  const cantonSpan = `(100% - ${cut}) * ${cantonWidth}`;
  const edge = (y: number) => `calc(${offset(y)} + ${cantonSpan})`;
  return (
    <svg className="scoreboard-flag-design" width="100%" height="100%" aria-hidden="true">
      <defs>
        <symbol id={star} viewBox="-1 -1 2 2">
          <path fill="white" d="M0 -1 .225 -.31 .951 -.309 .364 .118 .588 .809 0 .383 -.588 .809 -.364 .118 -.951 -.309 -.225 -.31Z" />
        </symbol>
      </defs>
      <rect width="100%" height="100%" fill={field} />
      {Array.from({ length: Math.floor(stripes / 2) }, (_, i) => (
        <rect key={i} y={`${(2 * i + 1) * 100 / stripes}%`} width="100%" height={`${100 / stripes}%`} fill={stripe} />
      ))}
      <rect width="100%" height="100%" fill={canton} style={{
        clipPath: `polygon(0 0, ${edge(0)} 0, ${edge(cantonHeight)} ${cantonHeight * 100}%, 0 ${cantonHeight * 100}%)`
      }} />
      {Array.from({ length: starRows }, (_, row) => {
        const y = (row + 1) * cantonHeight / (starRows + 1);
        return Array.from({ length: starsPerRow - row % 2 }, (_, column) => {
          const fraction = (1 + row % 2 + column * 2) / (starsPerRow * 2);
          const style = { transform: `translateX(calc(${offset(y)} + (${cantonSpan}) * ${fraction} - 3%))` };
          return <use key={`${row}-${column}`} href={`#${star}`} style={style}
            y={`${100 * y - 3.08}%`} width="6%" height="6.16%" />;
        });
      })}
    </svg>
  );
}
