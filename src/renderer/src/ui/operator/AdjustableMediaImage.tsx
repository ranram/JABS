import { useMemo, useRef, type CSSProperties, type Ref } from 'react';
import { useImageFallback } from '../useImageFallback';
import { mediaTransformCss, type MediaCoordinateSpace } from '../mediaTransformCss';
import '../playerPhoto.css';
import { mediaMirrorX, type MediaTransform } from '@shared/mediaPlacement';
import { useMediaAdjustment, type MediaImageControls } from './useMediaAdjustment';

export type { MediaImageControls } from './useMediaAdjustment';

type AdjustableMediaImageProps = {
  controlsRef?: Ref<MediaImageControls>;
  clampTransform?(transform: MediaTransform): MediaTransform;
  src: string;
  fallbackSrc?: string;
  className: string;
  label: string;
  transform: MediaTransform;
  selected: boolean;
  mirrorX?: boolean;
  baseScale?: number;
  coordinateSpace?: MediaCoordinateSpace;
  zoomAroundCenter?: boolean;
  style?: CSSProperties;
  onSelect(): void;
  onChange(transform: MediaTransform): void;
};

export function AdjustableMediaImage({
  controlsRef,
  clampTransform,
  src,
  fallbackSrc,
  className,
  label,
  transform,
  selected,
  mirrorX = false,
  baseScale = 1,
  coordinateSpace,
  zoomAroundCenter,
  style,
  onSelect,
  onChange
}: AdjustableMediaImageProps) {
  const image = useImageFallback(src, fallbackSrc);
  const effectiveMirrorX = mediaMirrorX(mirrorX, transform);
  const imageRef = useRef<HTMLImageElement>(null);
  const interactionKey = useMemo(
    () => [src, label, baseScale, mirrorX, coordinateSpace],
    [src, label, baseScale, mirrorX, coordinateSpace]
  );
  const { dragging, ...controls } = useMediaAdjustment({
    elementRef: imageRef,
    clampTransform,
    zoomAroundCenter,
    controlsRef,
    transform,
    selected,
    onSelect,
    onChange,
    dragSize: coordinateSpace === 'frame' ? (element) => element.parentElement!.getBoundingClientRect() : undefined,
    interactionKey,
    preview(next) {
      if (imageRef.current)
        imageRef.current.style.transform = mediaTransformCss(
          next,
          mediaMirrorX(mirrorX, next),
          baseScale,
          coordinateSpace
        );
    }
  });
  return (
    <img
      ref={imageRef}
      className={`${className} keyboard-adjustable-media is-loaded${image.placeholder ? ' is-placeholder' : ''}${selected ? ' is-selected' : ''}${dragging ? ' is-dragging' : ''}`}
      src={image.src}
      alt=""
      aria-label={label}
      tabIndex={selected ? 0 : -1}
      draggable={false}
      data-export-mirror-x={effectiveMirrorX || undefined}
      style={{ ...style, transform: mediaTransformCss(transform, effectiveMirrorX, baseScale, coordinateSpace) }}
      {...controls}
      onLoad={image.onLoad}
      onError={image.onError}
    />
  );
}
