import { useEffect, useState } from 'react';
import { Accordion, Button, NumberInput, Stack, Text, TextInput } from '@mantine/core';
import { useTranslation } from 'react-i18next';
import { customTopEightEventUrl } from '@shared/topEight';
import type { TopEightDraftController } from './useTopEightDraft';
import { OperatorIcon, DownloadSimpleIcon } from '../icons';

type TopEightEventDetailsProps = {
  controller: TopEightDraftController;
  loadUrl: string;
  onLoadUrlChange: (value: string) => void;
  onLoad: () => void;
  loading: boolean;
  importRevision: number;
};

export function TopEightEventDetails({
  controller,
  loadUrl,
  onLoadUrlChange,
  onLoad,
  loading,
  importRevision
}: TopEightEventDetailsProps) {
  const { t } = useTranslation(['operator']);
  const { draft } = controller;
  const [opened, setOpened] = useState<string | null>('startgg');
  useEffect(() => {
    if (importRevision > 0) setOpened(null);
  }, [importRevision]);

  return (
    <Stack gap="sm">
      <Accordion variant="separated" radius="md" value={opened} onChange={setOpened}>
        <Accordion.Item className="operator-inset" value="startgg">
          <Accordion.Control icon={<OperatorIcon icon={DownloadSimpleIcon} />}>
            <Text fw={700} size="sm">
              {t('operator:topEight.loadFromStartgg')}
            </Text>
          </Accordion.Control>
          <Accordion.Panel>
            <div className="generator-event-load-row">
              <TextInput
                label={t('operator:topEight.eventUrl')}
                placeholder="https://start.gg/tournament/.../event/..."
                value={loadUrl}
                onChange={(event) => onLoadUrlChange(event.currentTarget.value)}
              />
              <Button variant="default" disabled={!loadUrl.trim() || loading} loading={loading} onClick={onLoad}>
                {t('operator:topEight.loadEventUrl')}
              </Button>
            </div>
          </Accordion.Panel>
        </Accordion.Item>
      </Accordion>
      <TextInput
        label={t('operator:topEight.customEventUrl')}
        description={t('operator:topEight.customEventUrlHint')}
        placeholder={draft.eventUrl || 'https://start.gg/your-series'}
        inputMode="url"
        value={draft.customEventUrl ?? ''}
        error={
          draft.customEventUrl?.trim() && !customTopEightEventUrl(draft.customEventUrl)
            ? t('operator:topEight.validation.customEventUrl')
            : undefined
        }
        onChange={(event) => controller.setCustomEventUrl(event.currentTarget.value)}
      />
      <NumberInput
        label={t('operator:topEight.participantCount')}
        value={draft.participantCount ?? ''}
        onChange={(value) => controller.setParticipantCount(typeof value === 'number' && value > 0 ? value : undefined)}
        min={1}
        allowDecimal={false}
        allowNegative={false}
      />
    </Stack>
  );
}
