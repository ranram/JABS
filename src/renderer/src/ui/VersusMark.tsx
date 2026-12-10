import { useLayoutEffect, useRef, useState } from 'react';
import mark from '../assets/thumbnail-versus.svg?raw';

const defaultAccent = '#ff554d';

export function VersusMark({
  primary,
  accentOverride,
  className,
  exportLayer = false,
  theme
}: {
  primary: string;
  accentOverride?: string;
  className: string;
  exportLayer?: boolean;
  theme: string;
}) {
  const image = useRef<HTMLImageElement>(null);
  const [accent, setAccent] = useState(defaultAccent);
  useLayoutEffect(() => {
    if (!image.current || accentOverride) return;
    const color = getComputedStyle(image.current).getPropertyValue('--broadcast-right').trim();
    setAccent(/^#[0-9a-f]{6}$/i.test(color) ? color : defaultAccent);
  }, [theme, accentOverride]);

  const color = /^#[0-9a-f]{6}$/i.test(primary) ? primary : '#f7b733';
  const secondary = accentOverride && /^#[0-9a-f]{6}$/i.test(accentOverride) ? accentOverride : accent;
  const artwork = mark.replace(/#f7b733|#ff554d/g, (fill) => fill === '#f7b733' ? color : secondary);
  return (
    <img
      ref={image}
      className={className}
      src={`data:image/svg+xml,${encodeURIComponent(artwork)}`}
      alt="VS"
      data-export-image-layer={exportLayer ? 'foreground' : undefined}
    />
  );
}
