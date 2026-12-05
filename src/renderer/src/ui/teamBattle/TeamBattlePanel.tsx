import { BufferedTextInput } from '../operator/BufferedTextInput';
import type { NoticeSink } from '../operator/operatorNotice';
import { ScoreboardFontSelect } from '../fonts/ScoreboardFontSelect';
import { Button, Center, Group, NumberInput, Paper, SimpleGrid, Stack, Text } from '@mantine/core';
import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { CountryOption } from '@shared/models';
import type { BattleTeam, TeamBattle } from '@shared/teamBattle';
import { DisplayFlagSelect } from '../operator/DisplayFlagSelect';
import { OverlaySetup } from '../operator/OverlaySetup';
import { TeamBattleBoard } from './TeamBattleBoard';
import { saveBoard, useTeamBattle } from './useTeamBattle';

export function TeamBattlePanel({
  countries,
  localBaseUrl,
  onMessage
}: {
  countries: CountryOption[];
  localBaseUrl?: string;
  onMessage: NoticeSink;
}) {
  const { t } = useTranslation('operator');
  const { state, setState, error } = useTeamBattle();
  const [draft, setDraft] = useState<TeamBattle>();
  const [saving, setSaving] = useState(false);
  const [catalogFailed, setCatalogFailed] = useState(false);
  const [failure, setFailure] = useState('');
  const board = draft?.revision === state?.revision ? (draft ?? state) : state;
  const timer = useRef<number | undefined>(undefined);
  function change(next?: TeamBattle) {
    setDraft(next);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => void publish(next), 450);
  }
  // Allow a pending edit to finish saving when the operator switches tabs.
  function edited(index: number, patch: Partial<BattleTeam>) {
    if (!board) return;
    const teams: TeamBattle['teams'] = [...board.teams];
    teams[index] = { ...teams[index], ...patch };
    return { ...board, teams };
  }
  async function publish(next?: TeamBattle) {
    window.clearTimeout(timer.current);
    if (!next || saving) return;
    setSaving(true);
    setFailure('');
    try {
      const saved = await saveBoard(next);
      setState((current) => (current && current.revision > saved.revision ? current : saved));
      setDraft(undefined);
    } catch (e) {
      const message = e instanceof Error ? e.message : String(e);
      setFailure(message);
      onMessage(message, 'error');
    } finally {
      setSaving(false);
    }
  }
  return (
    <Stack data-tutorial="team-battle-panel">
      {(failure || error) && (
        <Text role="alert" c="red">
          {failure || error}
        </Text>
      )}
      {catalogFailed && <Text role="alert" c="red">{t('teamBattle.sponsorsFailed')}</Text>}
      {board && (
        <>
          <Center>
            <TeamBattleBoard board={board} onCatalogError={setCatalogFailed} />
          </Center>
          <ScoreboardFontSelect
            label={t('teamBattle.font')}
            value={board.font ?? 'bebas-neue'}
            disabled={saving}
            onChange={(font) => change({ ...board, font })}
          />
          <Stack gap="xs">
            {board.teams.map((team, i) => (
              <Paper key={i} withBorder p="sm">
                <Text fw={700}>{t('teamBattle.team', { number: i + 1 })}</Text>
                <SimpleGrid type="container" cols={{ base: 1, '36rem': 3 }} spacing="sm">
                  <BufferedTextInput
                    label={t('teamBattle.name')}
                    value={team.name}
                    maxLength={64}
                    disabled={saving}
                    onCommit={(name) => change(edited(i, { name, logo: null }))}
                  />
                  <DisplayFlagSelect
                    countries={countries}
                    country={team.country ?? undefined}
                    displayFlag={team.displayFlag ?? undefined}
                    label={t('teamBattle.flag')}
                    placeholder={t('teamBattle.flag')}
                    disabled={saving}
                    onChange={({ country, displayFlag }) =>
                      change(
                        edited(i, {
                          country: country ?? null,
                          displayFlag: displayFlag ?? null
                        })
                      )
                    }
                  />
                  <Group align="end" gap="xs" wrap="nowrap">
                    <NumberInput
                      label={t('teamBattle.score')}
                      min={0}
                      max={Number.MAX_SAFE_INTEGER}
                      allowDecimal={false}
                      allowNegative={false}
                      hideControls
                      value={team.score}
                      disabled={saving}
                      onChange={(value) => change(edited(i, { score: Number(value) }))}
                    />
                    {([-1, 1] as const).map((delta) => (
                      <Button
                        key={delta}
                        variant="light"
                        aria-label={`${team.name || t('teamBattle.team', { number: i + 1 })} ${delta > 0 ? '+1' : '−1'}`}
                        disabled={saving || (delta < 0 ? team.score === 0 : team.score >= Number.MAX_SAFE_INTEGER)}
                        onClick={() => void publish(edited(i, { score: team.score + delta }))}
                      >
                        {delta > 0 ? '+' : '−'}
                      </Button>
                    ))}
                  </Group>
                </SimpleGrid>
              </Paper>
            ))}
          </Stack>
          <Button disabled={!draft || draft !== board || saving} onClick={() => void publish(board)}>
            {t('teamBattle.apply')}
          </Button>
        </>
      )}
      <OverlaySetup localBaseUrl={localBaseUrl} source="team-battle" />
    </Stack>
  );
}
