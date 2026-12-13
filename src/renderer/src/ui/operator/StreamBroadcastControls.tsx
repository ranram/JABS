import { FourThreeControls } from '../fourThree/FourThreeControls';
import { Checkbox, Select, SimpleGrid, Stack } from '@mantine/core';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { LogoAsset, SelectedSetState } from '@shared/models';
import { BufferedTextInput } from './BufferedTextInput';
import { emptyToUndefined, sortByLabel } from './operatorUtils';
import { scoreboardPhotoLayout } from '@shared/scoreboardPhotos';
import { useScoreboardPhotos } from '../../hooks/useScoreboardPhotos';
import { useOperatorNotifications } from './useOperatorNotifications';
import { api } from '../../api';

type Broadcast = NonNullable<SelectedSetState['broadcast']>;

const builtInVisibility = [
  ['flagsVisible', 'flags'],
  ['sponsorsVisible', 'sponsors'],
  ['xHandlesVisible', 'xHandles'],
  ['pronounsVisible', 'pronouns']
] as const;

export function StreamBroadcastControls({
  logoSelectId,
  selectedSet,
  broadcast,
  customScoresDefault,
  isExhibition,
  logos,
  onChange
}: {
  logoSelectId?: string;
  selectedSet?: SelectedSetState;
  broadcast?: Broadcast;
  customScoresDefault?: boolean;
  isExhibition: boolean;
  logos: LogoAsset[];
  onChange(patch: Partial<Broadcast>): void;
}) {
  const { t, i18n } = useTranslation('operator');
  const locale = i18n.resolvedLanguage ?? i18n.language;
  const custom = Boolean(selectedSet?.customScoreboardId);
  const cabinets = !custom && selectedSet?.cabinets;
  const scoreField = custom ? 'customScoresVisible' : 'scoresVisible';
  const showCharacterNames = Boolean(
    selectedSet &&
    !custom &&
    !cabinets &&
    (selectedSet.stylingGameId ?? selectedSet.gameId) === 'street-fighter-6' &&
    scoreboardPhotoLayout(selectedSet)?.gameId === 'street-fighter-6'
  );
  const logoOptions = useMemo(
    () => sortByLabel(logos, (logo) => logo.label, locale).map((logo) => ({ value: logo.id, label: logo.label })),
    [logos, locale]
  );

  const logoSelect = (
    <Select
      className="broadcast-logo-select"
      id={logoSelectId}
      styles={{ input: { scrollMarginTop: 'calc(var(--workspace-header-height, 100px) + 40px)' } }}
      data-testid="editor-logo-asset"
      label={t(isExhibition ? 'editor.exhibitionLogo' : 'broadcast.logo')}
      description={logos.length === 0 ? t('broadcast.logoHint') : undefined}
      inputWrapperOrder={['label', 'input', 'description', 'error']}
      data={logoOptions}
      value={broadcast?.logoAssetId ?? null}
      disabled={logos.length === 0}
      placeholder={t('broadcast.chooseLogo')}
      searchable
      clearable
      onChange={(value) => onChange({ logoAssetId: value ?? undefined })}
    />
  );

  return (
    <Stack gap="xs" data-testid="broadcast-extras">
      {cabinets && <FourThreeControls logoSelect={logoSelect} />}
      <SimpleGrid
        className="stream-broadcast-options"
        type="container"
        cols={{ base: 1, '18rem': 2, '40rem': 3 }}
        spacing="xs"
        verticalSpacing={5}
      >
        <Checkbox
          size="xs"
          label={t('customScoreboard.visibility.scores')}
          checked={broadcast?.[scoreField] ?? customScoresDefault ?? true}
          disabled={custom && customScoresDefault === undefined}
          onChange={(event) => onChange({ [scoreField]: event.currentTarget.checked })}
        />
        {!custom &&
          builtInVisibility.map(([field, label]) => (
            <Checkbox
              key={field}
              size="xs"
              label={t(`customScoreboard.visibility.${label}`)}
              checked={broadcast?.[field] !== false}
              onChange={(event) => onChange({ [field]: event.currentTarget.checked })}
            />
          ))}
        {!isExhibition && (
          <Checkbox
            size="xs"
            data-testid="editor-seeds-enabled"
            checked={broadcast?.seedsEnabled ?? true}
            label={t('broadcast.showSeeds')}
            onChange={(event) => onChange({ seedsEnabled: event.currentTarget.checked })}
          />
        )}
        {!custom && (
          <Checkbox
            size="xs"
            label={t('customScoreboard.visibility.round')}
            checked={broadcast?.roundVisible !== false}
            onChange={(event) => onChange({ roundVisible: event.currentTarget.checked })}
          />
        )}
        <Checkbox
          size="xs"
          data-testid="editor-logo-enabled"
          checked={broadcast?.logoEnabled ?? false}
          disabled={logos.length === 0}
          label={t(isExhibition ? 'editor.showExhibitionLogo' : 'broadcast.showLogo')}
          onChange={(event) =>
            onChange({
              logoEnabled: event.currentTarget.checked,
              logoAssetId: broadcast?.logoAssetId ?? logos[0]?.id
            })
          }
        />
        {showCharacterNames && <CharacterNamesCheckbox />}
        {!custom && !cabinets && (
          <Checkbox
            size="xs"
            label={t('customScoreboard.sponsorThemeColors')}
            checked={broadcast?.sponsorThemeColors !== false}
            disabled={broadcast?.sponsorsVisible === false}
            onChange={(event) => onChange({ sponsorThemeColors: event.currentTarget.checked })}
          />
        )}
        {!cabinets && (
          <Checkbox
            size="xs"
            data-testid="editor-info-bar-enabled"
            checked={broadcast?.infoBarEnabled ?? false}
            label={t('broadcast.showRails')}
            onChange={(event) => onChange({ infoBarEnabled: event.currentTarget.checked })}
          />
        )}
      </SimpleGrid>
      {!cabinets && (
        <SimpleGrid className="broadcast-text-fields" type="container" cols={{ base: 1, '36rem': 3 }}>
          <BufferedTextInput
            data-stream-free-text="infoLeft"
            data-testid="editor-info-left"
            label={t('broadcast.leftRail')}
            value={broadcast?.infoLeft ?? ''}
            disabled={!broadcast?.infoBarEnabled}
            placeholder={t('broadcast.leftPlaceholder')}
            onCommit={(value) => onChange({ infoLeft: emptyToUndefined(value) })}
          />
          <BufferedTextInput
            data-stream-free-text="infoRight"
            data-testid="editor-info-right"
            label={t('broadcast.rightRail')}
            value={broadcast?.infoRight ?? ''}
            disabled={!broadcast?.infoBarEnabled}
            placeholder={t('broadcast.rightPlaceholder')}
            onCommit={(value) => onChange({ infoRight: emptyToUndefined(value) })}
          />
          {logoSelect}
        </SimpleGrid>
      )}
    </Stack>
  );
}

function CharacterNamesCheckbox() {
  const { t } = useTranslation('operator');
  const { state, setState } = useScoreboardPhotos();
  const [saving, setSaving] = useState(false);
  const notify = useOperatorNotifications();
  async function save(showCharacterNames: boolean) {
    if (!state || saving) return;
    setSaving(true);
    try {
      setState(await api.updateScoreboardPhotoSettings({ ...state, showCharacterNames }));
    } catch {
      notify(t('scoreboardPhotos.saveFailed'), 'error');
    } finally {
      setSaving(false);
    }
  }
  return (
    <Checkbox
      size="xs"
      data-testid="editor-character-names-enabled"
      label={t('scoreboardPhotos.showCharacterNames')}
      checked={state?.showCharacterNames ?? false}
      disabled={!state || saving}
      onChange={(event) => void save(event.currentTarget.checked)}
    />
  );
}
