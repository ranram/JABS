import { Badge, Group, Pagination, Stack, Table, Text, TextInput } from '@mantine/core';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { MatchPage } from '@shared/matchHistory';
import { PlayerPicker, type Choice } from './MatchPlayerPicker';

const pageSize = 8;
export function MatchImportPreview({
  batch,
  labels,
  added,
  missing,
  mapping,
  busy,
  choose
}: {
  batch: MatchPage;
  labels?: Record<string, string>;
  added: number;
  missing: [string, MatchPage['players'][string]][];
  mapping: Record<string, Choice | undefined>;
  busy: boolean;
  choose: (id: string, choice?: Choice) => void;
}) {
  const { t } = useTranslation('operator');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [profilePage, setProfilePage] = useState(1);
  const { players, results } = batch;
  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return query
      ? results.filter((row) =>
          [players[row.winner].name, players[row.loser].name, row.round, labels?.[row.id] ?? ''].some((s) =>
            s.toLowerCase().includes(query)
          )
        )
      : results;
  }, [results, players, search, labels]);
  const first = (page - 1) * pageSize;
  return (
    <Stack gap="xs">
      <Group gap="xs">
        <Badge variant="light" size="lg">
          {t('matches.sets', { count: results.length })}
        </Badge>
        <Badge variant="light" color="teal" size="lg">
          {t('matches.profiles', { count: added })}
        </Badge>
        <Badge variant="light" color="gray" size="lg">
          {t('matches.skipped', { count: batch.skipped })}
        </Badge>
      </Group>
      <Text size="xs" c="dimmed">
        {t('matches.policy')}
      </Text>
      {missing.length > 0 && (
        <Stack gap="xs">
          <Text fw={600}>{t('matches.unlinked', { count: missing.filter(([id]) => !mapping[id]).length })}</Text>
          {missing.slice((profilePage - 1) * 3, profilePage * 3).map(([id, p]) => (
            <PlayerPicker
              key={id}
              disabled={busy}
              label={t('matches.link', {
                name:
                  (p.name || id) +
                  (labels ? ' · ' + labels[results.find((row) => row.winner === id || row.loser === id)?.id ?? ''] : '')
              })}
              player={mapping[id]}
              choose={(choice) => choose(id, choice)}
            />
          ))}
          {missing.length > 3 && (
            <Pagination size="xs" value={profilePage} onChange={setProfilePage} total={Math.ceil(missing.length / 3)} />
          )}
        </Stack>
      )}
      {results.length > 0 && (
        <>
          <TextInput
            aria-label={t('matches.search')}
            placeholder={t('matches.search')}
            value={search}
            onChange={(e) => {
              setSearch(e.currentTarget.value);
              setPage(1);
            }}
          />
          <Table striped withTableBorder layout="fixed" verticalSpacing={5} fz="sm">
            <Table.Thead>
              <Table.Tr>
                <Table.Th w="30%">{t('matches.round')}</Table.Th>
                <Table.Th>{t('matches.winner')}</Table.Th>
                <Table.Th w="12%" ta="center">
                  {t('matches.score')}
                </Table.Th>
                <Table.Th>{t('matches.loser')}</Table.Th>
                <Table.Th w="16%">{t('matches.mode')}</Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {filtered.slice(first, first + pageSize).map((row) => (
                <Table.Tr key={row.id}>
                  <Table.Td>
                    <Text size="sm" truncate title={row.round}>
                      {row.round || '—'}
                    </Text>
                    {labels && (
                      <Text size="xs" c="dimmed" truncate title={labels[row.id]}>
                        {labels[row.id]}
                      </Text>
                    )}
                  </Table.Td>
                  <Table.Td>
                    <Text size="sm" fw={600} truncate title={players[row.winner].name}>
                      {players[row.winner].name}
                    </Text>
                  </Table.Td>
                  <Table.Td ta="center">{row.high === null ? '—' : row.high + '–' + row.low}</Table.Td>
                  <Table.Td>
                    <Text size="sm" truncate title={players[row.loser].name}>
                      {players[row.loser].name}
                    </Text>
                  </Table.Td>
                  <Table.Td>
                    {row.online === null ? '—' : row.online ? t('matches.online') : t('matches.offline')}
                  </Table.Td>
                </Table.Tr>
              ))}
            </Table.Tbody>
          </Table>
          {!filtered.length ? (
            <Text size="sm">{t('matches.empty')}</Text>
          ) : (
            <Group justify="space-between">
              <Text size="xs" c="dimmed">
                {first + 1}–{Math.min(first + pageSize, filtered.length)} / {filtered.length}
              </Text>
              {filtered.length > pageSize && (
                <Pagination
                  size="sm"
                  siblings={1}
                  total={Math.ceil(filtered.length / pageSize)}
                  value={page}
                  onChange={setPage}
                />
              )}
            </Group>
          )}
        </>
      )}
    </Stack>
  );
}
