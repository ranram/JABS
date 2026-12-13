import { isTauriRuntime } from '../../desktopRuntime';
import { invokeNative } from '../../nativeCommand';
import { downloadBlob } from '../../downloadBlob';
import { Alert, Anchor, Button, Checkbox, Group, SimpleGrid, Stack, Table, Text } from '@mantine/core';
import { useContext, useState } from 'react';
import { Trans, useTranslation } from 'react-i18next';
import { api } from '../../api';
import { useScoreboardPhotos } from '../../hooks/useScoreboardPhotos';
import { useOperatorNotifications } from '../operator/useOperatorNotifications';
import type { SelectedSetState } from '@shared/models';
import { scoreboardPhotoLayout, type ScoreboardPhotoSettings } from '@shared/scoreboardPhotos';
import { cameraMask, maskSides, type MaskSide } from './cameraMask';
import { PlayerLibraryLauncherContext } from '../players/PlayerLibraryLauncherContext';
import { PlayerLibraryDialog } from '../players/PlayerLibraryModal';

export function ScoreboardPhotoControls({
  selectedSet,
  logoSelectId,
  isExhibition = false
}: {
  selectedSet?: SelectedSetState;
  logoSelectId?: string;
  isExhibition?: boolean;
}) {
  const { t } = useTranslation('operator');
  const { state, setState, error } = useScoreboardPhotos();
  const [saving, setSaving] = useState(false);
  const [libraryOpened, setLibraryOpened] = useState(false);
  const openPlayers = useContext(PlayerLibraryLauncherContext);
  const notify = useOperatorNotifications();
  const layout = selectedSet && scoreboardPhotoLayout(selectedSet);
  const mask = cameraMask(layout);
  const cameras = Boolean(state?.cameraWindows && mask);
  const [downloading, setDownloading] = useState<MaskSide>();
  async function downloadMask(side: MaskSide) {
    const url = cameraMask(layout, side);
    if (!url || !layout || downloading) return;
    setDownloading(side);
    try {
      const maskId = layout.maskId;
      if (isTauriRuntime()) {
        const filename = await invokeNative<string>('save_camera_mask', { maskId, side });
        notify(t('scoreboardPhotos.maskSaved', { filename }), 'success');
      } else {
        const response = await fetch(url);
        const blob = await response.blob();
        if (!response.ok || blob.type !== 'image/png') throw new Error('Invalid camera mask');
        const label = { both: 'cameras', left: 'p1', right: 'p2' }[side];
        const filename = `JABS-${maskId}-${label}.png`;
        downloadBlob(blob, filename);
        notify(t('scoreboardPhotos.maskStarted', { filename }), 'info');
      }
    } catch {
      notify(t('scoreboardPhotos.maskFailed'), 'error');
    } finally {
      setDownloading(undefined);
    }
  }
  async function save(
    patch: Partial<Pick<ScoreboardPhotoSettings, 'enabled' | 'cameraWindows' | 'logoBackdrop' | 'sponsorBackdrop'>>
  ) {
    if (!state || saving) return;
    setSaving(true);
    try {
      setState(await api.updateScoreboardPhotoSettings({ ...state, ...patch }));
    } catch {
      notify(t('scoreboardPhotos.saveFailed'), 'error');
    } finally {
      setSaving(false);
    }
  }
  return (
    <>
      <Stack gap="xs">
        <SimpleGrid
          className="scoreboard-visibility-options scoreboard-photo-options"
          type="container"
          cols={{ base: 1, '28rem': 2, '48rem': 4 }}
        >
          <Checkbox
            label={t('scoreboardPhotos.enabled')}
            description={
              <Trans
                t={t}
                i18nKey="scoreboardPhotos.help"
                components={{
                  players: (
                    <Anchor
                      component="button"
                      type="button"
                      inherit
                      underline="always"
                      onClick={() => (openPlayers ? openPlayers() : setLibraryOpened(true))}
                    />
                  )
                }}
              />
            }
            checked={Boolean(state?.enabled && !cameras)}
            disabled={!state || saving}
            onChange={(event) => void save({ enabled: event.currentTarget.checked, cameraWindows: false })}
          />
          {mask && (
            <Checkbox
              label={t('scoreboardPhotos.cameraWindows')}
              checked={cameras}
              disabled={!state || saving}
              onChange={(event) => void save({ cameraWindows: event.currentTarget.checked })}
            />
          )}
          {state?.enabled && !cameras && (
            <>
              <Checkbox
                label={t(isExhibition ? 'editor.exhibitionLogoBackdrop' : 'scoreboardPhotos.logoBackdrop')}
                description={
                  selectedSet?.broadcast?.logoAssetId ? undefined : (
                    <Trans
                      t={t}
                      i18nKey={isExhibition ? 'editor.chooseExhibitionLogo' : 'scoreboardPhotos.chooseLogo'}
                      components={{
                        extras: logoSelectId ? (
                          <Anchor href={`#${logoSelectId}`} inherit underline="always" />
                        ) : (
                          <span />
                        )
                      }}
                    />
                  )
                }
                checked={state.logoBackdrop}
                disabled={saving || (!selectedSet?.broadcast?.logoAssetId && !state.logoBackdrop)}
                onChange={(event) => void save({ logoBackdrop: event.currentTarget.checked, sponsorBackdrop: false })}
              />
              <Checkbox
                label={t('scoreboardPhotos.sponsorBackdrop')}
                checked={state.sponsorBackdrop}
                disabled={saving}
                onChange={(event) => void save({ sponsorBackdrop: event.currentTarget.checked, logoBackdrop: false })}
              />
            </>
          )}
        </SimpleGrid>
        {cameras && layout && mask && (
          <Stack gap="xs">
            <Group justify="space-between" gap="xs">
              <Text size="sm" fw={600}>{t('scoreboardPhotos.cameraSetup')}</Text>
              <Group gap="xs">
                <Text size="xs" c="dimmed">{t('scoreboardPhotos.downloadMask')}</Text>
                {maskSides.map((side) => (
                  <Button
                    key={side}
                    size="compact-xs"
                    variant="default"
                    loading={downloading === side}
                    disabled={Boolean(downloading)}
                    onClick={() => void downloadMask(side)}
                  >
                    {t(`scoreboardPhotos.maskSides.${side}`)}
                  </Button>
                ))}
              </Group>
            </Group>
            <Text size="xs" c="dimmed">{t('scoreboardPhotos.cameraHelp')}</Text>
            <Table fz="xs" verticalSpacing={4} withTableBorder>
              <Table.Thead>
                <Table.Tr>
                  <Table.Th>{t('scoreboardPhotos.camera')}</Table.Th>
                  <Table.Th>{t('scoreboardPhotos.cameraSize')}</Table.Th>
                  <Table.Th>X</Table.Th>
                  <Table.Th>Y</Table.Th>
                </Table.Tr>
              </Table.Thead>
              <Table.Tbody>
                {(['left', 'right'] as const).map((side, index) => {
                  const [x, y, width, height] = layout.sides[side].bounds;
                  return (
                    <Table.Tr key={side}>
                      <Table.Th scope="row">P{index + 1}</Table.Th>
                      <Table.Td>{width} × {height}</Table.Td>
                      <Table.Td>{x}</Table.Td>
                      <Table.Td>{y}</Table.Td>
                    </Table.Tr>
                  );
                })}
              </Table.Tbody>
            </Table>
            <Text size="xs" c="dimmed">{t('scoreboardPhotos.maskHelp')}</Text>
          </Stack>
        )}
        {state?.enabled && selectedSet && !layout && (
          <Text size="xs" c="dimmed">
            {t('scoreboardPhotos.unsupported')}
          </Text>
        )}
        {error && <Alert color="red">{t('scoreboardPhotos.loadFailed')}</Alert>}
      </Stack>
      <PlayerLibraryDialog selectedSet={selectedSet} opened={libraryOpened} onClose={() => setLibraryOpened(false)} />
    </>
  );
}
