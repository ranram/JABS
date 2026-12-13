import { useEffect, useState } from 'react';
import { Select } from '@mantine/core';
import { useTranslation } from 'react-i18next';
import { playerLabel } from '@shared/playerLibrary';
import { useCatalogRevision } from '../../hooks/useCatalogRevision';
import { api } from '../../api';
export type Choice = { value: string; label: string };
export function PlayerPicker({
  label,
  player,
  choose,
  disabled
}: {
  label: string;
  player?: Choice;
  choose: (p?: Choice) => void;
  disabled?: boolean;
}) {
  const { t } = useTranslation('operator');
  const [search, setSearch] = useState('');
  const [options, setOptions] = useState<Choice[]>([]);
  const [failed, setFailed] = useState(false);
  const revision = useCatalogRevision();
  useEffect(() => {
    let current = true;
    const timer = setTimeout(
      () =>
        void api
          .searchPlayers(search)
          .then(({ players }) => {
            if (!current) return;
            setFailed(false);
            setOptions(
              players.map((p) => ({
                value: p.localId,
                label: playerLabel(p) + ' · ' + (p.playerId ? '#' + p.playerId : p.localId.slice(0, 6))
              }))
            );
          })
          .catch(() => {
            if (current) setFailed(true);
          }),
      180
    );
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [search, revision]);
  const data = player ? [player, ...options.filter((p) => p.value !== player.value)] : options;
  return (
    <Select
      searchable
      clearable
      disabled={disabled}
      label={label}
      data={data}
      value={player?.value ?? null}
      placeholder={t('players.search')}
      error={failed ? t('matches.failed') : undefined}
      nothingFoundMessage={t('players.noMatches')}
      onSearchChange={setSearch}
      onChange={(value) => choose(data.find((p) => p.value === value))}
    />
  );
}
