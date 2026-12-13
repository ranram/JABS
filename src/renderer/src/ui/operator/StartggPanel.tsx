import { useOperatorWorkspaces } from './useOperatorWorkspaces';
import { TeamBattlePanel } from '../teamBattle/TeamBattlePanel';
import { ResultConflictBanner } from './ResultConflictBanner';
import { useTutorialActive } from '../tutorials/tutorialActivity';
import { ImportEventPlayers } from '../players/ImportEventPlayers';
import { useStreamDeck } from '../../integrations/useStreamDeck';
import type { StreamDeckMatchControls } from '../../integrations/streamDeckCommands';
import { ShortcutConfirmation } from './ShortcutConfirmation';
import { useWorkspaceShortcuts } from './useWorkspaceShortcuts';
import { MatchQueueContext } from './matchQueueContext';
import { LoadedTournamentContext } from '../players/LoadedTournamentContext';
import { PlayerLibraryLauncherContext } from '../players/PlayerLibraryLauncherContext';
import { PlayerLibraryDialog } from '../players/PlayerLibraryModal';
import { SetSelectorLauncherContext } from './SetSelectorButton';
import { DestructiveButton } from '../DestructiveButton';
import type { NoticeSink } from './operatorNotice';
import {
  Badge,
  Button,
  Group,
  Modal,
  NumberInput,
  Paper,
  PasswordInput,
  Select,
  SimpleGrid,
  Stack,
  Tabs,
  Text,
  TextInput
} from '@mantine/core';
import { useContext, useEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from 'react';
import { useTranslation } from 'react-i18next';
import { gameProfiles, resolveStartggGameProfileId, type GameId, type GameProfile } from '@shared/gameProfiles';
import type { CountryOption, LogoAsset, SelectedSetState } from '@shared/models';
import { PaginationControls } from './ScoreControls';
import { sortByLabel } from './operatorUtils';
import { OtherOverlaysPanel } from './WorkspacePanels';
import { ThumbnailGenerator } from './ThumbnailGenerator';
import { useThumbnailDraft } from './useThumbnailDraft';
import { TopEightGenerator } from './TopEightGenerator';
import { useTopEightDraft } from './useTopEightDraft';
import { useGameAssetPreparation, type GameAssetSelection } from './useGameAssetPreparation';
import { GameSelect } from './GameSelect';
import { useAssetRefreshOnReturn } from './useAssetRefreshOnReturn';
import { generatorGameContext, standaloneGameContext } from './generatorGameContext';
import { CustomScoreboardPanel } from './CustomScoreboardPanel';
import { WorkspaceMaintenanceBar } from './WorkspaceMaintenanceBar';
import type { LocalHandoffUrl } from '../../desktopRuntime';
import { BracketRefreshStatus } from './BracketRefreshStatus';
import type { BracketController } from './bracketController';
import { displayPhaseName } from '@shared/matchContext';
import type { CharacterCatalogOptions } from './useCharacterCatalogOptions';
import { PanelHeader } from '../PanelHeader';
import {
  OperatorIcon,
  PlugsConnectedIcon,
  FlagCheckeredIcon,
  GameControllerIcon,
  KeyIcon,
} from '../icons';

type StartggPanelProps = {
  bracket: BracketController;
  keyboardShortcuts: { enabled: boolean; setEnabled(value: boolean): void };
  tokenInputRef: RefObject<HTMLInputElement | null>;
  tokenConfigured: boolean;
  tokenStorageAvailable: boolean;
  tokenInputReady: boolean;
  detectedGameId?: GameId;
  detectedProfile?: GameProfile;
  profiles: GameProfile[];
  localBaseUrl?: string;
  copiedHandoff?: LocalHandoffUrl;
  activeSet?: SelectedSetState;
  streamDraft?: SelectedSetState;
  streamCharacterCatalog?: CharacterCatalogOptions;
  streamPending?: boolean;
  onPatchStream?(patch: Partial<SelectedSetState>): void;
  logos: LogoAsset[];
  loading: boolean;
  reloadingAssets: boolean;
  reloadSelectedSetDisabled: boolean;
  unloadTournamentDisabled: boolean;
  assetCatalogRevision: number;
  moderationRevision: number;
  countries: CountryOption[];
  onReloadAssets(): void;
  onTokenInputReady(ready: boolean): void;
  onSaveToken(): void;
  onRemoveToken(): void;
  onClearPlayers?(): void | boolean | Promise<void | boolean>;
  multistream?: ReactNode;
  streamDeckControls?: StreamDeckMatchControls;
  onReloadSelectedSet(): void;
  onPatchBroadcast?(patch: Partial<NonNullable<SelectedSetState['broadcast']>>): void;
  onCustomScoreboard(scoreboardId?: string, revision?: string): void;
  onMessage: NoticeSink;
  onModerationApplied(): void;
  onCopy(kind: LocalHandoffUrl): void;
  setSelector?: ReactNode;
  children?: ReactNode;
};

export function StartggPanel({
  bracket,
  keyboardShortcuts,
  tokenInputRef,
  tokenConfigured,
  tokenStorageAvailable,
  tokenInputReady,
  detectedGameId,
  detectedProfile,
  profiles,
  localBaseUrl,
  copiedHandoff,
  activeSet,
  streamDraft,
  streamCharacterCatalog,
  streamPending,
  onPatchStream,
  logos,
  loading,
  reloadingAssets,
  reloadSelectedSetDisabled,
  unloadTournamentDisabled,
  assetCatalogRevision,
  countries,
  onReloadAssets,
  onTokenInputReady,
  onSaveToken,
  onRemoveToken,
  onClearPlayers,
  multistream,
  streamDeckControls,
  onReloadSelectedSet,
  onPatchBroadcast,
  onCustomScoreboard,
  onMessage,
  moderationRevision,
  onModerationApplied,
  onCopy,
  setSelector,
  children
}: StartggPanelProps) {
  const {
    bracketRefresh,
    tournamentSlug,
    tournamentLoaded,
    recentTournaments,
    events,
    selectedEventId,
    selectionGameId,
    phases,
    selectedPhaseId,
    phaseGroups,
    selectedPhaseGroupId,
    phaseGroupPageInfo,
    stationNumber,
    setScope
  } = bracket.state;
  const [workspace, setWorkspace] = useState('bracket');
  const stickyHeader = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const header = stickyHeader.current;
    if (!header) return;
    const parent = header.closest<HTMLElement>('.operator-workspaces');
    const measure = () => parent?.style.setProperty('--workspace-header-height', `${header.offsetHeight}px`);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(header);
    return () => observer.disconnect();
  }, []);
  const { t, i18n } = useTranslation(['operator', 'common']);
  const tutorialActive = useTutorialActive();
  const [setSelectorOpen, setSetSelectorOpen] = useState(false);
  const [playersOpen, setPlayersOpen] = useState(false);
  const refreshSelector = useRef(bracket.actions.loadSets);
  refreshSelector.current = () =>
    bracket.state.setScope && !loading ? bracket.actions.loadSets(undefined, 1, true) : Promise.resolve();
  useEffect(() => {
    if (setSelectorOpen) void refreshSelector.current();
  }, [setSelectorOpen]);
  useEffect(() => {
    if (!tournamentLoaded) setSetSelectorOpen(false);
  }, [tournamentLoaded]);
  const closeSetSelector = () => setSetSelectorOpen(false);
  const queue = useContext(MatchQueueContext);
  const openSelector = () => {
    setSetSelectorOpen(true);
    requestAnimationFrame(() =>
      document.querySelector<HTMLInputElement>('[data-tutorial="set-selector"] [data-testid="set-search"]')?.focus()
    );
  };
  const shortcutConfirmation = useWorkspaceShortcuts({
    enabled: keyboardShortcuts.enabled,
    navigationBlocked: loading || Boolean(streamPending),
    selectorAvailable: tournamentLoaded && Boolean(setSelector),
    onOpenSelector: openSelector,
    queue,
    onOpenPlayers: () => setPlayersOpen(true),
    onClearPlayers,
    onResetScores: streamDeckControls?.reset,
  });
  useStreamDeck({
    selectedSet: activeSet,
    blocked: loading || Boolean(streamPending),
    selectorAvailable: tournamentLoaded && Boolean(setSelector),
    openSelector,
    openPlayers: () => setPlayersOpen(true),
    queue,
    confirmation: shortcutConfirmation,
    controls: streamDeckControls,
  });
  const selectedEvent = events.find((event) => String(event.id) === selectedEventId);
  const locale = i18n.resolvedLanguage ?? i18n.language;
  const sortedEvents = useMemo(() => sortByLabel(events, (event) => event.name, locale), [events, locale]);
  const sortedGameProfiles = useMemo(
    () => sortByLabel(profiles, (profile) => profile.label, locale),
    [profiles, locale]
  );
  const sortedPhases = useMemo(
    () => sortByLabel(phases, (phase) => displayPhaseName(phase.name), locale),
    [phases, locale]
  );
  const sortedPhaseGroups = useMemo(
    () => sortByLabel(phaseGroups, (group) => group.displayIdentifier, locale),
    [phaseGroups, locale]
  );
  const gameContext = generatorGameContext({
    selectedEventId,
    tournamentLoaded,
    selectedEvent,
    detectedGameId,
    selectionGameId,
    activeSet
  });
  const assetCatalogSlug = gameContext.assetCatalogSlug;
  const workspaces = useOperatorWorkspaces();
  const [topEightGameSelection, setTopEightGameSelection] = useState<GameAssetSelection>();
  const [thumbnailGameSelection, setThumbnailGameSelection] = useState<GameAssetSelection>();
  const topEight = useTopEightDraft(gameContext.gameId ?? activeSet?.gameId);
  const thumbnail = useThumbnailDraft(activeSet, tournamentLoaded && assetCatalogSlug ? gameContext : undefined);
  const eventVideogameId = selectedEvent?.videogame?.id;
  const eventGameSelection = { assetCatalogSlug, videogameId: eventVideogameId };
  const topEightPreparation = useGameAssetPreparation(
    tournamentLoaded ? assetCatalogSlug : topEight.draft.assetCatalogSlug,
    tournamentLoaded ? eventGameSelection : topEightGameSelection
  );
  const thumbnailPreparation = useGameAssetPreparation(
    tournamentLoaded ? assetCatalogSlug : thumbnail.draft.assetCatalogSlug,
    tournamentLoaded ? eventGameSelection : thumbnailGameSelection
  );
  const workspaceDraft = workspace === 'top-eight'
    ? topEight.draft
    : workspace === 'thumbnail' ? thumbnail.draft : undefined;
  const workspaceGame = workspace === 'top-eight'
    ? topEightGameSelection
    : workspace === 'thumbnail' ? thumbnailGameSelection : undefined;
  const artworkCatalogSlug = workspaceDraft?.assetCatalogSlug ?? assetCatalogSlug;
  const eventGame = artworkCatalogSlug === assetCatalogSlug && selectedEventId ? selectedEvent?.videogame : undefined;
  const standaloneGame = !tournamentLoaded && workspaceGame?.assetCatalogSlug === artworkCatalogSlug
    ? workspaceGame : undefined;
  const selectedSetGame = !tournamentLoaded && activeSet &&
    (activeSet.assetCatalogSlug || activeSet.videogameId || activeSet.gameName) &&
    (activeSet.assetCatalogSlug ?? activeSet.gameId) === artworkCatalogSlug ? activeSet : undefined;
  const artworkGame = artworkCatalogSlug && (eventGame || standaloneGame || selectedSetGame) ? {
    name: eventGame?.name ?? (standaloneGame ? workspaceDraft?.gameName : selectedSetGame?.gameName)
      ?? gameProfiles[artworkCatalogSlug as GameId]?.label ?? artworkCatalogSlug.replaceAll('-', ' '),
    videogameId: eventGame?.id ?? standaloneGame?.videogameId ?? selectedSetGame?.videogameId
  } : undefined;
  useAssetRefreshOnReturn();
  useEffect(() => {
    if (!tournamentLoaded || !assetCatalogSlug) return;
    if (eventVideogameId) {
      const selection = { videogameId: eventVideogameId, assetCatalogSlug };
      setTopEightGameSelection(selection);
      setThumbnailGameSelection(selection);
    }
    topEight.setGameContext(gameContext.gameId, gameContext.gameName, assetCatalogSlug);
    thumbnail.setGameContext(gameContext.gameId, gameContext.gameName, assetCatalogSlug);
  }, [tournamentLoaded, gameContext.gameId, gameContext.gameName, assetCatalogSlug, eventVideogameId]);
  return (
    <PlayerLibraryLauncherContext.Provider value={() => setPlayersOpen(true)}>
      <details className="startgg-panel operator-disclosure operator-setup" open={!tournamentLoaded}>
        <summary>
          <OperatorIcon icon={PlugsConnectedIcon} />
          <div className="operator-setup-summary">
            <Text fw={700}>{t('operator:ux.setup')}</Text>
            {tournamentLoaded && selectedEvent && <span className="operator-setup-context">{selectedEvent.name}</span>}
          </div>
          <BracketRefreshStatus refresh={bracketRefresh} />
        </summary>
        <div className="operator-disclosure-content">
          <SimpleGrid type="container" cols={{ base: 1, '48rem': 2 }}>
            <Stack gap="sm" className="startgg-entry-block operator-inset" data-tutorial="api-access">
              <PanelHeader title={t('operator:startgg.apiAccess')} icon={KeyIcon} order={3} inset="sm" />
              <PasswordInput
                ref={tokenInputRef}
                autoComplete="off"
                placeholder={t('operator:startgg.tokenPlaceholder')}
                disabled={loading}
                onChange={(event) => onTokenInputReady(Boolean(event.currentTarget.value.trim()))}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' && tokenInputReady) onSaveToken();
                }}
              />
              <Group grow preventGrowOverflow={false}>
                <Button disabled={loading || !tokenInputReady} onClick={onSaveToken}>
                  {tokenStorageAvailable ? t('operator:startgg.saveToken') : t('operator:startgg.useForSession')}
                </Button>
                {tokenConfigured && (
                  <DestructiveButton disabled={loading} onClick={onRemoveToken}>
                    {t('operator:startgg.removeToken')}
                  </DestructiveButton>
                )}
              </Group>
              <div>
                <Text size="xs" c="dimmed">
                  {t('operator:startgg.tokenLocal')}
                </Text>
                <Text size="xs" c="dimmed">
                  {t('operator:startgg.publicHelp')}
                </Text>
                {!tokenStorageAvailable && (
                  <Text size="sm" c="dimmed">
                    {t('operator:startgg.sessionStorage')}
                  </Text>
                )}
              </div>
            </Stack>

            <Stack gap="sm" className="startgg-entry-block operator-inset">
              <PanelHeader title={t('operator:startgg.tournament')} icon={FlagCheckeredIcon} order={3} inset="sm" />
              <Group align="flex-end" wrap="wrap" className="tournament-lookup-row">
                <TextInput
                  data-testid="tournament-input"
                  value={tournamentSlug}
                  placeholder={t('operator:startgg.tournamentPlaceholder')}
                  onChange={(event) => bracket.actions.setTournamentSlug(event.currentTarget.value)}
                  style={{ flex: 1 }}
                />
                <Button
                  data-testid="load-events"
                  disabled={loading || !tournamentSlug}
                  onClick={() => bracket.actions.loadEvents()}
                >
                  {t('operator:startgg.loadEvents')}
                </Button>
              </Group>
              {recentTournaments.length > 0 && (
                <Group gap="xs" aria-label={t('operator:startgg.recentAria')}>
                  <Text size="xs" c="dimmed">
                    {t('operator:startgg.recent')}
                  </Text>
                  {recentTournaments.map((tournament) => (
                    <Button
                      key={tournament.slug}
                      variant="subtle"
                      size="compact-xs"
                      disabled={loading}
                      onClick={() => bracket.actions.loadEvents(tournament.slug)}
                    >
                      {tournament.slug}
                    </Button>
                  ))}
                </Group>
              )}
            </Stack>
          </SimpleGrid>
        </div>
      </details>

      <Tabs
        className="operator-workspaces"
        value={workspace}
        onChange={(value) => value && setWorkspace(value)}
        keepMounted={false}
        mt="md"
      >
        <div ref={stickyHeader} className="workspace-sticky-header">
          <LoadedTournamentContext.Provider value={bracket.state}>
            <WorkspaceMaintenanceBar
              activeSet={activeSet}
              assetCatalogSlug={artworkCatalogSlug}
              importGame={artworkGame}
              keyboardShortcuts={keyboardShortcuts}
              reloadWarning={!activeSet?.setId ? t('editor.selectMatch') : streamPending ? t('editor.waitSave') : undefined}
              loading={loading}
              reloadingAssets={reloadingAssets}
              reloadSelectedSetDisabled={reloadSelectedSetDisabled}
              unloadTournamentDisabled={unloadTournamentDisabled}
              tournamentLoaded={tournamentLoaded}
              setScope={setScope}
              localBaseUrl={localBaseUrl}
              copiedHandoff={copiedHandoff}
              onReloadAssets={onReloadAssets}
              onReloadBracketData={bracket.actions.loadSets}
              onReloadSelectedSet={onReloadSelectedSet}
              onUnloadTournament={bracket.actions.unloadTournament}
              onClearCache={bracket.actions.clearCachedBracketData}
              onModerationApplied={onModerationApplied}
              onCopy={onCopy}
              onTutorialWorkspace={setWorkspace}
              onOpenSetSelector={() => setSetSelectorOpen(true)}
              setSelectorDisabled={!tournamentLoaded || !setSelector}
            />
          </LoadedTournamentContext.Provider>
          <Tabs.List aria-label={t('operator:workspaces.aria')}>
            {workspaces.map((item) => (
              <Tabs.Tab key={item.id} value={item.id} leftSection={<OperatorIcon icon={item.icon} />}>
                {item.label}
              </Tabs.Tab>
            ))}
          </Tabs.List>
        </div>

        <Tabs.Panel value="bracket" pt="md">
          <SetSelectorLauncherContext.Provider
            value={{ disabled: !tournamentLoaded || !setSelector, open: () => setSetSelectorOpen(true) }}
          >
            {activeSet && <ResultConflictBanner activeSet={activeSet} blocked={loading || streamPending} prominent />}
            {children}
          </SetSelectorLauncherContext.Provider>
        </Tabs.Panel>

        <Tabs.Panel value="team-battle" pt="md">
          <TeamBattlePanel onMessage={onMessage} countries={countries} localBaseUrl={localBaseUrl} />
        </Tabs.Panel>

        <Tabs.Panel value="multistream" pt="md">
          {multistream}
        </Tabs.Panel>

        <Tabs.Panel value="custom-scoreboard" pt="md" keepMounted>
          <CustomScoreboardPanel
            activeSet={streamDraft ?? activeSet}
            activeScoreboardId={(streamDraft ?? activeSet)?.customScoreboardId}
            onPatchBroadcast={onPatchBroadcast}
            onSelect={onCustomScoreboard}
            onMessage={onMessage}
          />
        </Tabs.Panel>

        <Tabs.Panel value="overlays" pt="md">
          <OtherOverlaysPanel
            streamDraft={streamDraft}
            characterCatalog={streamCharacterCatalog}
            streamPending={streamPending}
            onPatchStream={onPatchStream}
            assetCatalogRevision={assetCatalogRevision}
            localBaseUrl={localBaseUrl}
            logos={logos}
            activeSet={activeSet}
            profiles={profiles}
            assetCatalogSlug={assetCatalogSlug}
            selectedEventId={selectedEventId}
            selectedEventName={selectedEvent?.name}
            phases={phases}
          />
        </Tabs.Panel>

        <Tabs.Panel value="top-eight" pt="md">
          <TopEightGenerator
            onStandingsGame={setTopEightGameSelection}
            gameContextReady={!tournamentLoaded || Boolean(selectedEvent?.videogame)}
            gameSelector={
              <GameSelect
                tournamentLoaded={tournamentLoaded}
                eventGameName={selectedEvent?.videogame?.name}
                gameName={topEight.draft.gameName}
                preparation={topEightPreparation}
                onChange={(game) => {
                  const context = standaloneGameContext(game);
                  setTopEightGameSelection({ videogameId: game.videogameId, assetCatalogSlug: context.assetCatalogSlug });
                  topEight.setGameContext(context.gameId, context.gameName, context.assetCatalogSlug);
                }}
              />
            }
            controller={topEight}
            profiles={profiles}
            selectedEventId={selectedEventId}
            moderationRevision={moderationRevision}
            logos={logos}
            assetCatalogRevision={assetCatalogRevision}
            countries={countries}
          />
        </Tabs.Panel>

        <Tabs.Panel value="thumbnail" pt="md">
          <ThumbnailGenerator
            gameContextReady={!tournamentLoaded || Boolean(selectedEvent?.videogame)}
            gameSelector={
              <GameSelect
                tournamentLoaded={tournamentLoaded}
                eventGameName={selectedEvent?.videogame?.name}
                gameName={thumbnail.draft.gameName}
                preparation={thumbnailPreparation}
                onChange={(game) => {
                  const context = standaloneGameContext(game);
                  setThumbnailGameSelection({ videogameId: game.videogameId, assetCatalogSlug: context.assetCatalogSlug });
                  thumbnail.setGameContext(context.gameId, context.gameName, context.assetCatalogSlug);
                }}
              />
            }
            controller={thumbnail}
            selectedEventId={selectedEventId}
            profiles={profiles}
            activeSet={activeSet}
            moderationRevision={moderationRevision}
            logos={logos}
            assetCatalogRevision={assetCatalogRevision}
            countries={countries}
          />
        </Tabs.Panel>
      </Tabs>
      <ShortcutConfirmation
        kind={shortcutConfirmation.confirmation}
        onConfirm={shortcutConfirmation.confirm}
        onCancel={shortcutConfirmation.cancel}
      />
      {setSelectorOpen && (
        <Modal
          opened
          onClose={closeSetSelector}
          title={t('operator:selector.title')}
          size="min(1700px, 96vw)"
          trapFocus={!tutorialActive}
          closeOnEscape={!tutorialActive}
          closeOnClickOutside={false}
        >
          <div className="bracket-overview-grid set-selector-modal" data-tutorial="set-selector">
            <Paper className="panel bracket-workspace" p="md" radius="lg" withBorder>
              {detectedProfile && (
                <PanelHeader title={t('operator:startgg.detectedProfile')} icon={GameControllerIcon} inset="md">
                  <Badge variant="light" h="auto" maw="100%" styles={{ label: { whiteSpace: 'normal' } }}>
                    {detectedProfile.label}
                  </Badge>
                </PanelHeader>
              )}

              <Group mt="md" align="flex-end" gap="md">
                <Select
                  data-testid="event-select"
                  data-tutorial="event"
                  style={{ flex: '1 1 260px' }}
                  label={t('operator:startgg.selectEvent')}
                  value={selectedEventId || null}
                  disabled={loading}
                  aria-label={t('operator:startgg.eventAria')}
                  placeholder={t('operator:startgg.selectEvent')}
                  searchable
                  clearable
                  data={sortedEvents.map((event) => ({ value: String(event.id), label: event.name }))}
                  onChange={(value) => bracket.actions.selectEvent(value ?? '')}
                />

                {selectedEventId && <ImportEventPlayers eventId={selectedEventId} />}
              </Group>

              {selectedEventId && (
                <div className="bracket-browser">
                  <div className="bracket-filter-row">
                    {!detectedGameId && (
                      <Select
                        data-testid="selection-game-profile"
                        label={t('operator:browser.gameProfile')}
                        value={resolveStartggGameProfileId(selectedEvent?.videogame, selectionGameId)}
                        disabled={loading}
                        placeholder={t('operator:browser.chooseProfile')}
                        searchable
                        clearable
                        description={t('operator:browser.unknownGame')}
                        inputWrapperOrder={['label', 'input', 'description', 'error']}
                        data={sortedGameProfiles.map((profile) => ({ value: profile.id, label: profile.label }))}
                        onChange={(value) => bracket.actions.setSelectionGameId((value ?? '') as GameId | '')}
                      />
                    )}
                    <Select
                      label={t('operator:browser.phase')}
                      style={{ gridColumn: detectedGameId ? '1 / -1' : undefined }}
                      value={selectedPhaseId || null}
                      disabled={loading || phases.length === 0}
                      placeholder={t('operator:browser.allPhases')}
                      searchable
                      clearable
                      data={sortedPhases.map((phase) => ({
                        value: String(phase.id),
                        label: displayPhaseName(phase.name)
                      }))}
                      onChange={(value) => bracket.actions.selectPhase(value ?? '')}
                    />
                  </div>
                  <div className="bracket-filter-row bracket-station-row">
                    <Select
                      label={t('operator:browser.pool')}
                      value={selectedPhaseGroupId || null}
                      disabled={loading || !selectedPhaseId || phaseGroups.length === 0}
                      placeholder={t('operator:browser.allPools')}
                      searchable
                      clearable
                      data={sortedPhaseGroups.map((group) => ({
                        value: String(group.id),
                        label: group.displayIdentifier
                      }))}
                      onChange={(value) => bracket.actions.selectPhaseGroup(value ?? '')}
                    />
                    <NumberInput
                      label={t('operator:browser.stationNumber')}
                      min={1}
                      step={1}
                      value={stationNumber}
                      placeholder={t('operator:browser.stationPlaceholder')}
                      disabled={loading}
                      allowDecimal={false}
                      onChange={(value) => bracket.actions.setStationNumber(String(value))}
                      onKeyDown={(event) => {
                        if (event.key === 'Enter') bracket.actions.browseStation();
                      }}
                    />
                    <Button disabled={loading || !stationNumber} onClick={bracket.actions.browseStation}>
                      {t('operator:browser.browse')}
                    </Button>
                  </div>

                  {phaseGroupPageInfo && phaseGroupPageInfo.totalPages > 1 && (
                    <PaginationControls
                      label={t('operator:browser.poolPages')}
                      pageInfo={phaseGroupPageInfo}
                      disabled={loading}
                      onPage={bracket.actions.loadPhaseGroups}
                    />
                  )}
                  <Button fullWidth variant="default" disabled={loading} onClick={bracket.actions.browseAllEventSets}>
                    {t('operator:browser.allEventSets')}
                  </Button>
                </div>
              )}
            </Paper>
            {setSelector}
          </div>
        </Modal>
      )}
      <PlayerLibraryDialog selectedSet={activeSet} opened={playersOpen} onClose={() => setPlayersOpen(false)} />
    </PlayerLibraryLauncherContext.Provider>
  );
}
