import { CharacterSelect } from './CharacterSelect';
import { Alert, Button, Group, Modal, Paper, Select, SimpleGrid, Stack, Text, TextInput, Title } from '@mantine/core';
import { useTranslation } from 'react-i18next';
import { useMemo, type ReactNode } from 'react';
import { scoreLimitForMatch } from '@shared/gameProfiles';
import { maxCharactersForGame, playerCharacters } from '@shared/characterTeams';
import type { SelectedSetState, SetSummary, ReportOutcome } from '@shared/models';
import { startggReportReadiness, type StartggReportReadiness } from '@shared/startggReporting';
import { useReportOutcome, ResultOutcomeButtons, reportOutcomeText } from './ResultOutcomeControls';
import { QuickScore } from './ScoreControls';
import { ControlWarning } from './ControlWarning';
import { HintedButton } from './HintedButton';
import { DestructiveButton } from '../DestructiveButton';
import { phaseContext, setPhaseContext, localizedReadinessReason } from './operatorUtils';
import {
  ArrowCounterClockwiseIcon,
  CheckCircleIcon,
  CheckIcon,
  ListNumbersIcon,
  MonitorIcon,
  OperatorIcon,
  PlusIcon,
  type Icon
} from '../icons';

type QueueAction = {
  title: string;
  description: string;
  queued: boolean;
  reason?: string;
  loading: boolean;
  disabled: boolean;
  onClick(): void;
};

type SetActionsModalProps = {
  reportingEnabled: boolean;
  onAirSetId?: string;
  target?: SetSummary;
  quickScore?: SelectedSetState;
  receipt?: string;
  quickReadiness: StartggReportReadiness;
  quickReadinessReason: string;
  loading: boolean;
  quickScoreLoading: boolean;
  characterOptions: readonly string[];
  showSendToStream?: boolean;
  queueAction?: QueueAction;
  queueError?: string;
  renderCharacterSelect?(props: CharacterSelectRenderProps): ReactNode;
  onClose(): void;
  onSendToStream(setId: string): void;
  onBeginQuickScore(): void;
  onChangeFormat(bestOf: number): void;
  onChangeScore(side: 'one' | 'two', score: number): void;
  onChangeCharacters(side: 'one' | 'two', characters: string[]): void;
  onResetScores(): void;
  onReport(outcome?: ReportOutcome): void;
};

export function SetActionsModal({
  reportingEnabled,
  onAirSetId,
  target,
  quickScore,
  receipt,
  quickReadiness: scoreReadiness,
  quickReadinessReason: scoreReadinessReason,
  loading,
  quickScoreLoading,
  characterOptions,
  showSendToStream = true,
  renderCharacterSelect,
  queueAction,
  queueError,
  onClose,
  onSendToStream,
  onBeginQuickScore,
  onChangeFormat,
  onChangeScore,
  onChangeCharacters,
  onResetScores,
  onReport
}: SetActionsModalProps) {
  const { t, i18n } = useTranslation(['operator', 'common', 'errors']);
  const { outcome, choose, clear } = useReportOutcome(quickScore);
  const quickReadiness = outcome && quickScore ? startggReportReadiness(quickScore, outcome) : scoreReadiness;
  const quickReadinessReason = outcome ? localizedReadinessReason(quickReadiness) : scoreReadinessReason;
  const locale = i18n.resolvedLanguage ?? i18n.language;
  const characterData = useMemo(
    () =>
      [...characterOptions]
        .sort((left, right) => left.localeCompare(right, locale))
        .map((character) => ({ value: character, label: character })),
    [characterOptions, locale]
  );

  if (!target) return null;

  const onAir = target.id === onAirSetId;
  const reportWarning = onAir
    ? t('errors:startgg.reportUseLiveControls')
    : !reportingEnabled
      ? t('operator:startgg.reportToken')
      : undefined;
  const targetContext = [setPhaseContext(target), target.round ?? t('common:match.set', { id: target.id })]
    .filter(Boolean)
    .join(' · ');

  return (
    <Modal
      opened
      onClose={onClose}
      closeOnClickOutside={!quickScoreLoading}
      closeOnEscape={!quickScoreLoading}
      withCloseButton={!quickScoreLoading}
      title={
        <Stack gap={2}>
          <Text size="xs" c="dimmed">
            {targetContext}
          </Text>
          <Title order={2} size="h4" id="set-action-title">
            {target.entrantOne?.name ?? t('operator:selector.tbd')} {t('common:match.versus')}{' '}
            {target.entrantTwo?.name ?? t('operator:selector.tbd')}
          </Title>
        </Stack>
      }
      aria-labelledby="set-action-title"
      centered
      size="xl"
      overlayProps={{ backgroundOpacity: 0.72, blur: 5 }}
      classNames={{
        content: 'set-action-dialog',
        header: 'set-action-heading',
        body: 'set-action-body'
      }}
    >
      {!quickScore && !receipt ? (
        <Stack gap="md">
          <SimpleGrid className="set-action-choices" cols={1}>
            {showSendToStream && (
              <Button
                className="set-action-choice stream-choice"
                variant="default"
                disabled={loading || quickScoreLoading}
                onClick={() => onSendToStream(target.id)}
              >
                <SetActionLabel
                  icon={MonitorIcon}
                  title={t('operator:setActions.send')}
                  description={t('operator:setActions.sendHelp')}
                />
              </Button>
            )}
            <Button
              className="set-action-choice score-choice"
              variant="default"
              disabled={onAir || !reportingEnabled || quickScoreLoading || target.state === '3'}
              loading={quickScoreLoading}
              onClick={onBeginQuickScore}
            >
              <SetActionLabel
                icon={ListNumbersIcon}
                title={t(quickScoreLoading ? 'operator:setActions.loading' : 'operator:setActions.quick')}
                description={t('operator:setActions.quickHelp')}
              />
            </Button>
            {queueAction && (
              <HintedButton
                className="set-action-choice queue-choice"
                variant="default"
                fullWidth
                h="100%"
                reason={queueAction.reason}
                loading={queueAction.loading}
                disabled={queueAction.disabled}
                onClick={queueAction.onClick}
              >
                <SetActionLabel
                  icon={queueAction.queued ? CheckIcon : PlusIcon}
                  title={queueAction.title}
                  description={queueAction.description}
                />
              </HintedButton>
            )}
          </SimpleGrid>
          {queueError && (
            <Alert color="red">
              <Text size="sm">{queueError}</Text>
            </Alert>
          )}
          <ControlWarning message={reportWarning} />
          {target.state === '3' && (
            <Alert color="yellow" w="100%" miw={0}>
              {t('operator:setActions.alreadyComplete')}
            </Alert>
          )}
        </Stack>
      ) : receipt ? (
        <Alert
          color="green"
          w="100%"
          miw={0}
          style={{ overflowWrap: 'anywhere' }}
          title={t('operator:setActions.accepted')}
        >
          <Stack gap="sm">
            <Text fw={700}>{receipt}</Text>
            <Text size="sm">{t('operator:setActions.streamUnchanged')}</Text>
            <Button onClick={onClose} w="fit-content">
              {t('common:actions.done')}
            </Button>
          </Stack>
        </Alert>
      ) : quickScore ? (
        <Stack gap="md" className="quick-score-sheet">
          <Group justify="space-between" align="flex-end" wrap="wrap">
            {quickScore.offlineFormatConfirmed !== undefined && quickScore.state !== '3' ? (
              <Select
                data-testid="quick-best-of"
                label={t('operator:editor.matchLength')}
                description={t('operator:editor.offlineFormat')}
                data={[3, 5].map((count) => ({
                  value: String(count),
                  label: t('common:match.bestOf', { count }),
                  disabled: Math.max(quickScore.playerOne.score, quickScore.playerTwo.score) > Math.ceil(count / 2)
                }))}
                value={quickScore.offlineFormatConfirmed ? String(quickScore.bestOf) : null}
                placeholder={t('common:match.bestOf', { count: quickScore.bestOf })}
                disabled={quickScoreLoading}
                allowDeselect={false}
                onChange={(value) => { if (value) onChangeFormat(Number(value)); }}
              />
            ) : (
              <TextInput
                label={t('operator:editor.matchLength')}
                value={quickScore.startggBestOf
                  ? t('common:match.bestOf', { count: quickScore.startggBestOf })
                  : t('operator:editor.startggFormatUnavailable')}
                readOnly
              />
            )}
            <Text size="sm" c="dimmed">
              {[
                phaseContext(quickScore),
                quickScore.round ?? t('operator:setActions.bracketSet'),
                t('common:match.set', { id: quickScore.setId ?? '' })
              ]
                .filter(Boolean)
                .join(' · ')}
            </Text>
          </Group>

          {quickScore.gameHistory === undefined && !outcome && (
            <Alert color="yellow">{t('operator:setActions.historyWarning')}</Alert>
          )}

          <SimpleGrid type="container" cols={{ base: 1, '30rem': 2 }}>
            {(['one', 'two'] as const).map((side) => {
              const player = side === 'one' ? quickScore.playerOne : quickScore.playerTwo;
              const selectedCharacters = playerCharacters(player);
              const unavailable = selectedCharacters
                .filter((character) => !characterOptions.includes(character))
                .map((character) => ({
                  value: character,
                  label: t('operator:editor.unavailableCharacter', { character })
                }));
              return (
                <Stack key={side} gap="xs">
                  <QuickScore
                    resultControls={
                      <ResultOutcomeButtons
                        set={quickScore}
                        side={side}
                        outcome={outcome}
                        disabled={quickScoreLoading || !reportingEnabled}
                        onChange={choose}
                      />
                    }
                    label={player.name}
                    score={player.score}
                    maxScore={scoreLimitForMatch(quickScore)}
                    disabled={quickScoreLoading}
                    onChange={(score) => {
                      clear();
                      onChangeScore(side, score);
                    }}
                  />
                  {renderCharacterSelect ? (
                    renderCharacterSelect({
                      label: t('operator:setActions.charactersFor', { player: player.name }),
                      description: t('operator:setActions.characterHelp'),
                      options: [...unavailable, ...characterData],
                      value: selectedCharacters,
                      maxValues: maxCharactersForGame(quickScore.assetCatalogSlug ?? quickScore.gameId),
                      disabled: quickScoreLoading,
                      onChange: (characters) => onChangeCharacters(side, characters)
                    })
                  ) : (
                    <CharacterSelect
                      searchable
                      clearable
                      label={t('operator:setActions.charactersFor', { player: player.name })}
                      description={t('operator:setActions.characterHelp')}
                      inputWrapperOrder={['label', 'input', 'description', 'error']}
                      data={[...unavailable, ...characterData]}
                      value={selectedCharacters}
                      maxValues={maxCharactersForGame(quickScore.assetCatalogSlug ?? quickScore.gameId)}
                      disabled={quickScoreLoading}
                      onChange={(characters) => onChangeCharacters(side, characters)}
                    />
                  )}
                </Stack>
              );
            })}
          </SimpleGrid>

          <Paper className="operator-inset" withBorder p="md" w="100%" miw={0} style={{ overflowWrap: 'anywhere' }}>
            <Text size="xs" c="dimmed">
              {t('operator:setActions.resultCheck')}
            </Text>
            <Text fw={700}>
              {quickReadiness.ready
                ? outcome
                  ? reportOutcomeText(quickScore, outcome)
                  : t('operator:setActions.winner', {
                      winner: quickReadiness.result.winnerName,
                      winnerScore: quickReadiness.result.winnerScore,
                      loserScore: quickReadiness.result.loserScore
                    })
                : quickReadinessReason}
            </Text>
            <ControlWarning message={reportWarning} />
          </Paper>

          <Text size="xs" c="dimmed">
            {t('operator:setActions.safety')}
          </Text>
          <Group className="modal-action-footer" grow preventGrowOverflow={false}>
            <DestructiveButton
              disabled={quickScoreLoading}
              onClick={() => {
                clear();
                onResetScores();
              }}
              leftSection={<OperatorIcon icon={ArrowCounterClockwiseIcon} />}
            >
              {t('common:actions.resetScores')}
            </DestructiveButton>
            <Button
              data-testid="quick-report-startgg-result"
              loading={quickScoreLoading}
              disabled={onAir || !reportingEnabled || !quickReadiness.ready}
              onClick={() => onReport(outcome)}
              leftSection={<OperatorIcon icon={CheckCircleIcon} />}
            >
              {t('operator:setActions.confirm')}
            </Button>
          </Group>
        </Stack>
      ) : null}
    </Modal>
  );
}

function SetActionLabel({ icon, title, description }: { icon: Icon; title: string; description: string }) {
  return (
    <span className="set-action-content">
      <span className="set-action-symbol">
        <OperatorIcon icon={icon} size={20} />
      </span>
      <span className="set-action-copy">
        <span className="set-action-title">{title}</span>
        <span className="set-action-description">{description}</span>
      </span>
    </span>
  );
}

export type CharacterSelectRenderProps = {
  label: string;
  description: string;
  options: Array<{ value: string; label: string }>;
  value: string[];
  maxValues: number;
  disabled: boolean;
  onChange(value: string[]): void;
};
