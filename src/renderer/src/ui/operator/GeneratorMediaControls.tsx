import { Button, Group, Select, SimpleGrid, Stack } from '@mantine/core';
import { useTranslation } from 'react-i18next';
import type { MediaLayerKind } from '@shared/mediaPlacement';
import { OperatorDisclosure } from './OperatorDisclosure';
import { ImageIcon } from '../icons';
import { MediaControlHint } from './MediaControlHint';

type MediaSelection<Layer> = { index: number; layer: Layer };
type GeneratorMediaControlsProps<Layer> = {
  options: Array<{ value: string; label: string }>;
  selection?: MediaSelection<Layer>;
  label: string;
  resetLabel: string;
  onSelect(selection?: MediaSelection<Layer>): void;
  onReset(): void;
};

const noSelection = '__none__';

export function GeneratorMediaControls<Layer extends string = MediaLayerKind>({
  options,
  selection,
  label,
  resetLabel,
  onSelect,
  onReset
}: GeneratorMediaControlsProps<Layer>) {
  const { t } = useTranslation('common');
  if (!options.length) return null;

  function select(value: string | null) {
    if (!value || value === noSelection) return onSelect(undefined);
    if (!options.some((option) => option.value === value)) return;
    const [index, layer] = value.split(':');
    const position = Number(index);
    if (!Number.isInteger(position) || position < 0 || !layer) return;
    onSelect({ index: position, layer: layer as Layer });
  }

  return (
    <OperatorDisclosure
      title={label}
      icon={ImageIcon}
      expandWhen
      className="generator-media-controls"
    >
      <Stack gap="xs">
        <SimpleGrid spacing="sm" type="container" cols={{ base: 1, '34rem': 2 }}>
          <Select
            aria-label={label}
            value={selection ? `${selection.index}:${selection.layer}` : noSelection}
            placeholder={t('actions.select')}
            clearable
            data={[{ value: noSelection, label: t('actions.select') }, ...options]}
            onChange={select}
          />
          <Group align="flex-end">
            <Button fullWidth variant="default" disabled={!selection} onClick={onReset}>
              {resetLabel}
            </Button>
          </Group>
        </SimpleGrid>
        <MediaControlHint showOverlapSelection />
      </Stack>
    </OperatorDisclosure>
  );
}
