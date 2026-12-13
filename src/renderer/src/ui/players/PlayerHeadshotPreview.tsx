import { useRef, useState } from 'react';
import { Button, Group, Stack } from '@mantine/core';
import { useTranslation } from 'react-i18next';
import type { MediaTransform } from '@shared/mediaPlacement';
import type { GameId } from '@shared/gameProfiles';
import {
  photoPlacementTransform,
  scoreboardPhotoPlacement,
  scoreboardPhotoViewport,
  type photoCropViewBox,
  type ScoreboardPhotoLayout,
  type PhotoFraming
} from '@shared/scoreboardPhotos';
import { ScoreboardPhotoSide } from '../scoreboardPhotos/ScoreboardPlayerPhotos';
import type { LoadedScoreboardPhoto } from '../scoreboardPhotos/useScoreboardPhotoMedia';
import { useMediaAdjustment } from '../operator/useMediaAdjustment';
import { useAppearanceStyle } from '../appearance/AppearanceProvider';
import '../operator/adjustableMedia.css';

type Props = {
  photo: LoadedScoreboardPhoto;
  layout: ScoreboardPhotoLayout;
  side: 'left' | 'right';
  framing?: PhotoFraming;
  placement: MediaTransform;
  stylingGameId?: GameId;
  onChange(transform: MediaTransform): void;
  onReset(): void;
  onAutoFrame?(): void;
};

export function PlayerHeadshotPreview(props: Props) {
  const appearanceStyle = useAppearanceStyle();
  const { t } = useTranslation('operator');
  const [x, y, width, height] = props.layout.sides[props.side].bounds;
  const photoViewport = scoreboardPhotoViewport(props.layout, props.side, props.framing);
  const extraTop = props.framing === 'extendAbove' ? height * 0.2 : 0;
  const previewTop = photoViewport.y - extraTop;
  const previewHeight = photoViewport.height + extraTop;
  return (
    <Stack gap="xs">
      <svg
        className="headshot-framing-preview"
        style={{
          ...appearanceStyle,
          aspectRatio: width / previewHeight,
          maxWidth: (240 * width) / previewHeight
        }}
        viewBox={`${x} ${previewTop} ${width} ${previewHeight}`}
      >
        <ScoreboardPhotoSide
          side={props.side}
          layout={props.layout}
          stylingGameId={props.stylingGameId}
          photo={props.photo}
          framing={props.framing}
          renderImage={(box) => <AdjustableHeadshot {...props} box={box} />}
        />
        {props.framing === 'extendAbove' && (
          <path
            data-photo-frame-top
            d={`M ${x} ${y} H ${x + width}`}
            fill="none"
            stroke="#fff"
            strokeOpacity={0.7}
            strokeDasharray="4 3"
            vectorEffect="non-scaling-stroke"
            pointerEvents="none"
          />
        )}
      </svg>
      <Group justify="center" gap="xs">
        <Button
          size="compact-sm"
          variant="default"
          disabled={!props.onAutoFrame}
          onClick={props.onAutoFrame}
        >
          {t('scoreboardPhotos.autoFrame')}
        </Button>
        <Button size="compact-sm" variant="default" onClick={props.onReset}>
          {t('scoreboardPhotos.reset')}
        </Button>
      </Group>
    </Stack>
  );
}

function AdjustableHeadshot({
  photo,
  placement,
  onChange,
  box,
  layout,
  side,
  framing
}: Props & { box: ReturnType<typeof photoCropViewBox> }) {
  const { t } = useTranslation('operator');
  const element = useRef<SVGGElement>(null);
  const [selected, setSelected] = useState(false);
  const { dragging, ...controls } = useMediaAdjustment({
    elementRef: element,
    transform: placement,
    selected,
    onSelect: () => setSelected(true),
    onChange,
    interactionKey: JSON.stringify([photo.url, photo.fingerprint, layout.gameId, layout.maskId, side, framing]),
    preview(next) {
      const visiblePlacement = scoreboardPhotoPlacement(photo, layout.gameId, side, framing, next);
      element.current?.setAttribute('transform', photoPlacementTransform(box, visiblePlacement));
    },
    dragSize(group) {
      const bounds = group.closest('.headshot-framing-preview')!.getBoundingClientRect();
      const { width: panelWidth, height: panelHeight } = scoreboardPhotoViewport(layout, side, framing);
      return {
        width: bounds.width / 2,
        height: framing === 'extendAbove' ? (bounds.width * panelHeight) / panelWidth : bounds.height
      };
    }
  });
  return (
    <g
      ref={element}
      className={`keyboard-adjustable-media${selected ? ' is-selected' : ''}${dragging ? ' is-dragging' : ''}`}
      transform={photoPlacementTransform(box, placement)}
      role="img"
      aria-label={t('scoreboardPhotos.preparation')}
      tabIndex={0}
      {...controls}
    >
      <image href={photo.url} width={photo.width} height={photo.height} />
    </g>
  );
}
