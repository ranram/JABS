import { Button, Group, Modal, Select, Stack, Text, TextInput } from '@mantine/core';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { QueueEntry } from '@shared/matchQueue';
import type { CountryOption } from '@shared/models';
import { sortByLabel } from '../operator/operatorUtils';
import { queueEntrantKnown } from './multistreamMatches';

export function MultistreamDetailsModal({
  entry,
  countries,
  busy,
  error,
  onClose,
  onSave
}: {
  entry: QueueEntry;
  countries: CountryOption[];
  busy: boolean;
  error?: string;
  onClose(): void;
  onSave(round: string, flags: [string, string], names: [string, string]): Promise<boolean>;
}) {
  const { t, i18n } = useTranslation('operator');
  const [round, setRound] = useState(entry.boardDetails?.round ?? entry.round ?? '');
  const [flags, setFlags] = useState<[string, string]>(entry.boardDetails?.flags ?? ['', '']);
  const [names, setNames] = useState<[string, string]>(entry.temporaryNames ?? ['', '']);
  const locale = i18n.resolvedLanguage ?? i18n.language;
  const options = useMemo(
    () =>
      sortByLabel(countries, (country) => country.name, locale).map((country) => ({
        value: country.code,
        label: `${country.emoji} ${country.name} · ${country.code}`.trim()
      })),
    [countries, locale]
  );

  return (
    <Modal opened onClose={onClose} title={`${entry.playerOne} vs ${entry.playerTwo}`}>
      <Stack>
        <TextInput
          label={t('multistream.round')}
          value={round}
          maxLength={100}
          disabled={busy}
          onChange={(event) => setRound(event.currentTarget.value)}
        />
        {([0, 1] as const).map((index) => {
          const name = index === 0 ? entry.playerOne : entry.playerTwo;
          const disabled = busy || !queueEntrantKnown(entry, index);
          const flag =
            entry.scoreboardPlayers?.find(
              (player) => player.entrantId === (index === 0 ? entry.entrantOneId : entry.entrantTwoId)
            )?.country ?? entry.countries?.[index];
          return (
            <Group key={index} grow align="flex-start">
              <TextInput
                label={t('multistream.broadcastName', { player: name })}
                placeholder={name}
                value={names[index]}
                disabled={disabled}
                maxLength={100}
                onChange={(event) => {
                  const value = event.currentTarget.value;
                  setNames(index === 0 ? [value, names[1]] : [names[0], value]);
                }}
              />
              <Select
                searchable
                clearable
                data={options}
                label={t('multistream.playerFlag', { player: name })}
                nothingFoundMessage={t('selector.none')}
                placeholder={options.find((option) => option.value === flag)?.label ?? t('multistream.automaticFlag')}
                value={flags[index] || null}
                disabled={disabled}
                onChange={(value) => setFlags(index === 0 ? [value ?? '', flags[1]] : [flags[0], value ?? ''])}
              />
            </Group>
          );
        })}
        <Text size="xs" c="dimmed">
          {t('multistream.temporaryNames')}
        </Text>
        {error && (
          <Text c="red" role="alert">
            {error}
          </Text>
        )}
        <Stack className="modal-action-footer">
          <Button
            loading={busy}
            onClick={async () => {
              const allowed = (values: [string, string]): [string, string] => [
                queueEntrantKnown(entry, 0) ? values[0] : '',
                queueEntrantKnown(entry, 1) ? values[1] : ''
              ];
              if (await onSave(round, allowed(flags), allowed(names))) onClose();
            }}
          >
            {t('multistream.save')}
          </Button>
        </Stack>
      </Stack>
    </Modal>
  );
}
