import { ActionIcon, Badge, Button, Group, Table, Text, Tooltip } from '@mantine/core';
import { useTranslation } from 'react-i18next';
import type { MatchList } from '@shared/matchHistory';
import { OperatorIcon, PencilSimpleIcon, TrashSimpleIcon, UsersIcon } from '../icons';
import type { Choice } from './MatchPlayerPicker';

export type RecordEntry = MatchList[number] & { winnerName?: string };

type Props = {
  rows: RecordEntry[];
  player?: string;
  paired: boolean;
  compare(opponent: Choice, winner?: Choice): void;
  edit(entry: RecordEntry, remove?: boolean): void;
};

export function MatchRecordTable({ rows, player, paired, compare, edit }: Props) {
  const { t, i18n } = useTranslation(['operator', 'overlay']);
  const date = new Intl.DateTimeFormat(i18n.language, { dateStyle: 'medium' });
  return (
    <Table.ScrollContainer minWidth={paired ? 460 : 690}>
      <Table
        striped
        highlightOnHover
        withTableBorder
        layout="fixed"
        verticalSpacing="xs"
        horizontalSpacing="xs"
        aria-label={t('matches.records')}
      >
        <Table.Thead>
          <Table.Tr>
            {!player ? (
              <Table.Th w="17%">{t('matches.winner')}</Table.Th>
            ) : (
              <Table.Th w={54} ta="center" aria-label={t('matches.result')}>
                W/L
              </Table.Th>
            )}
            <Table.Th w={player ? 92 : 64} ta="center">
              {t('matches.score')}
            </Table.Th>
            {!paired && <Table.Th w="19%">{t('matches.rival')}</Table.Th>}
            <Table.Th>{t('matches.eventColumn')}</Table.Th>
            <Table.Th w={148}>{t('matches.date')}</Table.Th>
            <Table.Th w={paired ? 88 : 210} ta="right">
              {t('matches.actions')}
            </Table.Th>
          </Table.Tr>
        </Table.Thead>
        <Table.Tbody>
          {rows.map((entry) => {
            const { result, source, opponent, winnerName } = entry;
            const won = !player || result.winner === player;
            const opponentId = won ? result.loser : result.winner;
            const score =
              result.high === null ? '—' : won ? `${result.high}–${result.low}` : `${result.low}–${result.high}`;
            const origin = source === 'manual' ? t('matches.manual') : source === 'jabs' ? 'JABS' : 'start.gg';
            const mode = result.online === null ? '' : t(result.online ? 'matches.online' : 'matches.offline');
            const action = source === 'manual' ? t('matches.edit') : t('matches.editScore');
            return (
              <Table.Tr key={result.id}>
                {!player ? (
                  <Table.Td>
                    <Text size="sm" fw={600} truncate title={winnerName}>
                      {winnerName}
                    </Text>
                  </Table.Td>
                ) : (
                  <Table.Td ta="center">
                    <Badge
                      color={won ? 'teal' : 'red'}
                      w={24}
                      px={0}
                      radius="sm"
                      aria-label={t(won ? 'matches.win' : 'matches.loss')}
                    >
                      {t(won ? 'overlay:versus.win' : 'overlay:versus.loss')}
                    </Badge>
                  </Table.Td>
                )}
                <Table.Td ta="center">
                  <Text size="sm" fw={700} style={{ fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}>
                    {score}
                  </Text>
                </Table.Td>
                {!paired && (
                  <Table.Td>
                    <Text size="sm" fw={600} truncate title={opponent}>
                      {opponent}
                    </Text>
                  </Table.Td>
                )}
                <Table.Td>
                  <Text size="sm" fw={600} truncate title={result.event}>
                    {result.event || '—'}
                  </Text>
                  {result.round && (
                    <Text size="xs" c="dimmed" truncate title={result.round}>
                      {result.round}
                    </Text>
                  )}
                </Table.Td>
                <Table.Td>
                  <Text size="sm">{date.format(result.played * 1000)}</Text>
                  <Text size="xs" c="dimmed">
                    {[mode, origin].filter(Boolean).join(' · ')}
                  </Text>
                </Table.Td>
                <Table.Td>
                  <Group justify="end" wrap="nowrap" gap={6}>
                    <Tooltip label={action} withArrow>
                      <ActionIcon variant="default" size="md" aria-label={action} onClick={() => edit(entry)}>
                        <OperatorIcon icon={PencilSimpleIcon} size={15} />
                      </ActionIcon>
                    </Tooltip>
                    <Tooltip label={t('matches.delete')} withArrow>
                      <ActionIcon
                        variant="light"
                        bd="1px solid var(--mantine-color-red-outline)"
                        color="red"
                        size="md"
                        aria-label={t('matches.delete')}
                        onClick={() => edit(entry, true)}
                      >
                        <OperatorIcon icon={TrashSimpleIcon} size={15} />
                      </ActionIcon>
                    </Tooltip>
                    {!paired && (
                      <Button
                        variant="default"
                        size="compact-sm"
                        leftSection={<OperatorIcon icon={UsersIcon} size={16} />}
                        styles={{ section: { marginInlineEnd: 4 } }}
                        aria-label={t('matches.compareWith', { opponent })}
                        onClick={() =>
                          compare(
                            { label: opponent, value: opponentId },
                            winnerName ? { label: winnerName, value: result.winner } : undefined
                          )
                        }
                      >
                        {t('matches.compare')}
                      </Button>
                    )}
                  </Group>
                </Table.Td>
              </Table.Tr>
            );
          })}
        </Table.Tbody>
      </Table>
    </Table.ScrollContainer>
  );
}
