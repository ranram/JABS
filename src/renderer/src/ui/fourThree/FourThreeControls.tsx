import type { ReactNode } from 'react';
import { Checkbox, Select, SimpleGrid, Stack, Text } from '@mantine/core';
import { useTranslation } from 'react-i18next';
import type { AppearancePreferences } from '@shared/appearancePreferences';
import { useAppearance } from '../appearance/AppearanceProvider';
import { useOperatorNotifications } from '../operator/useOperatorNotifications';

export function FourThreeControls({ logoSelect }: { logoSelect: ReactNode }) {
  const { state, ready, update } = useAppearance();
  const { t } = useTranslation('operator');
  const notify = useOperatorNotifications();
  function save(change: Partial<AppearancePreferences>) {
    void update(change).then((ok) => {
      if (!ok) notify(t('editor.sideError'), 'error');
    });
  }
  return (
    <Stack gap="xs">
      <SimpleGrid type="container" cols={{ base: 1, '18rem': 2 }} spacing="xs">
        <Select
          label={t('editor.sideMedia')}
          disabled={!ready}
          value={state.fourThree ?? 'open'}
          allowDeselect={false}
          data={[
            { value: 'open', label: t('editor.openSides') },
            { value: 'character', label: t('editor.sideCharacters') },
            { value: 'photo', label: t('editor.sidePhotos') }
          ]}
          onChange={(value) => {
            if (value === 'open' || value === 'character' || value === 'photo') save({ fourThree: value });
          }}
        />
        {logoSelect}
      </SimpleGrid>
      <SimpleGrid type="container" cols={{ base: 1, '18rem': 2 }} spacing="xs">
        <Checkbox
          size="xs"
          disabled={!ready}
          checked={state.fourThreeTint ?? true}
          label={t('editor.tintSides')}
          onChange={(event) => save({ fourThreeTint: event.currentTarget.checked })}
        />
        <Checkbox
          size="xs"
          disabled={!ready}
          checked={state.fourThreeBorders ?? true}
          label={t('topEight.showBorders')}
          onChange={(event) => save({ fourThreeBorders: event.currentTarget.checked })}
        />
      </SimpleGrid>
      <Text size="xs" c="dimmed">
        {t('editor.sideHelp')}
      </Text>
    </Stack>
  );
}
