import type { CSSProperties } from 'react';
import { useImageFallback } from './useImageFallback';
import './playerPhoto.css';

export function CatalogImage({
  src,
  className,
  entrance,
  fallbackSrc,
  exportMirrorX,
  style
}: {
  src: string;
  className?: string;
  entrance?: string;
  fallbackSrc?: string;
  exportMirrorX?: boolean;
  style?: CSSProperties;
}) {
  const image = useImageFallback(src, fallbackSrc);
  return (
    <img
      className={[className, 'is-loaded', image.placeholder && 'is-placeholder'].filter(Boolean).join(' ')}
      src={image.src}
      style={style}
      data-entrance={entrance}
      data-export-mirror-x={exportMirrorX || undefined}
      alt=""
      aria-hidden="true"
      onLoad={image.onLoad}
      onError={image.onError}
    />
  );
}
