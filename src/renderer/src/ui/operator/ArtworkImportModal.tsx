import { Accordion, Alert, Button, Checkbox, Group, Modal, ScrollArea, Stack, Table, Tabs, Text } from '@mantine/core';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type {
  ArtworkImportKind,
  ArtworkImportPreview,
  ArtworkImportResult,
  ArtworkImportStatus
} from '@shared/artworkImport';
import { gameProfiles, type GameId } from '@shared/gameProfiles';
import { applyCatalogRevision } from '../../api';
import {
  importStreamHelperArtwork,
  openNativeMediaDirectory,
  previewStreamHelperArtwork,
  streamHelperAssetsRelease
} from '../../desktopRuntime';
import { DownloadSimpleIcon, IconLabel } from '../icons';
import '../panelHeader.css';
import { ArtworkGallery } from './ArtworkGallery';
import { ExternalLink } from './ExternalLink';

const kinds = ['render', 'portrait'] as const;

function countArtwork(preview: ArtworkImportPreview) {
  const counts = {
    render: { ready: 0, present: 0, conflict: 0 },
    portrait: { ready: 0, present: 0, conflict: 0 }
  };
  for (const character of preview.characters) {
    for (const outfit of character.outfits) {
      for (const kind of kinds) {
        const status = outfit[kind];
        if (status) counts[kind][status]++;
      }
    }
  }
  return counts;
}

export function ArtworkImportModal({
  game,
  videogameId,
  onClose
}: {
  game: string;
  videogameId?: string;
  onClose(): void;
}) {
  const { t } = useTranslation('operator', { keyPrefix: 'artworkImport' });
  const [busy, setBusy] = useState(false);
  return (
    <Modal
      opened
      onClose={onClose}
      title={
        <Text component="span" fw={800} size="lg">
          <IconLabel icon={DownloadSimpleIcon} size={18}>
            {t('title')}
          </IconLabel>
        </Text>
      }
      centered
      classNames={{ header: 'operator-section-header', title: 'operator-section-header-title' }}
      padding="md"
      styles={{ body: { paddingTop: 'var(--mantine-spacing-md)' } }}
      size="xl"
      closeOnClickOutside={!busy}
      closeOnEscape={!busy}
      withCloseButton={!busy}
    >
      <Stack gap="md">
        <Text fw={600}>{gameProfiles[game as GameId]?.label ?? game}</Text>
        <Group gap="xs">
          <Text size="sm">{t('thanks')}</Text>
          <ExternalLink href={streamHelperAssetsRelease} size="sm">
            {t('upstreamRelease')}
          </ExternalLink>
        </Group>
        <Tabs defaultValue="gallery" keepMounted={false}>
          <Tabs.List>
            <Tabs.Tab value="gallery" disabled={busy}>
              {t('gallery')}
            </Tabs.Tab>
            <Tabs.Tab value="folder" disabled={busy}>
              {t('fromFolder')}
            </Tabs.Tab>
          </Tabs.List>
          <Tabs.Panel value="gallery" pt="md">
            <ArtworkGallery game={game} videogameId={videogameId} setModalBusy={setBusy} />
          </Tabs.Panel>
          <Tabs.Panel value="folder" pt="md">
            <ArtworkFolderImport game={game} setModalBusy={setBusy} />
          </Tabs.Panel>
        </Tabs>
      </Stack>
    </Modal>
  );
}

function ArtworkFolderImport({ game, setModalBusy }: { game: string; setModalBusy(busy: boolean): void }) {
  const { t } = useTranslation('operator', { keyPrefix: 'artworkImport' });
  const [preview, setPreview] = useState<ArtworkImportPreview | null>(null);
  const [result, setResult] = useState<{ gameId: string; outcome: ArtworkImportResult } | null>(null);
  const [busy, setBusy] = useState<'pick' | 'install'>();
  const [error, setError] = useState('');
  const [selected, setSelected] = useState({ render: false, portrait: false });
  const counts = preview ? countArtwork(preview) : null;
  const importCount = counts ? kinds.reduce((total, kind) => total + (selected[kind] ? counts[kind].ready : 0), 0) : 0;

  async function choose(browse = false) {
    setError('');
    setBusy('pick');
    setModalBusy(true);
    try {
      const next = await previewStreamHelperArtwork({
        game,
        browse,
        folderTitle: t('browse')
      });
      if (next) {
        if (next.gameId !== game) {
          setPreview(null);
          throw new Error(t('wrongGame'));
        }
        const nextCounts = countArtwork(next);
        setSelected({ render: nextCounts.render.ready > 0, portrait: nextCounts.portrait.ready > 0 });
        setPreview(next);
        setResult(null);
      }
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : t('errors.invalidFolder'));
    } finally {
      setBusy(undefined);
      setModalBusy(false);
    }
  }

  async function install() {
    if (!preview || !importCount) return;
    setError('');
    setBusy('install');
    setModalBusy(true);
    try {
      const outcome = await importStreamHelperArtwork(preview.id, selected.render, selected.portrait);
      if (outcome.installed) applyCatalogRevision(outcome.revision);
      setResult({ gameId: preview.gameId, outcome });
      setPreview(null);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : t('errors.storage'));
    } finally {
      setBusy(undefined);
      setModalBusy(false);
    }
  }

  return (
    <Stack gap="md">
      <Text size="sm">{t('instructions', { game: gameProfiles[game as GameId]?.label ?? game })}</Text>
      <Group>
        <Button loading={busy === 'pick'} disabled={!!busy} onClick={() => void choose()}>
          {t('chooseFolder')}
        </Button>
      </Group>
      {error && (
        <Alert color="red" role="alert">
          {error}
          <Button disabled={!!busy} variant="subtle" onClick={() => void choose(true)}>
            {t('browse')}
          </Button>
        </Alert>
      )}
      {result && (
        <Alert color={result.outcome.needsRetry ? 'yellow' : 'green'} role="status">
          <Stack gap="xs">
            <Text size="sm">{t('result', result.outcome)}</Text>
            {result.outcome.needsRetry && <Text size="sm">{t('retry', { count: result.outcome.failed })}</Text>}
            {result.outcome.installed > 0 && (
              <Button
                variant="light"
                size="compact-sm"
                onClick={() =>
                  void openNativeMediaDirectory('game-assets', result.gameId).catch((failure: Error) =>
                    setError(failure.message)
                  )
                }
              >
                {t('openFolder')}
              </Button>
            )}
          </Stack>
        </Alert>
      )}
      {preview && counts && (
        <>
          <ArtworkPreview preview={preview} counts={counts} />
          <Group>
            {kinds.map((kind) => (
              <Checkbox
                key={kind}
                label={t(`select.${kind}`, { count: counts[kind].ready })}
                checked={selected[kind]}
                disabled={!!busy || counts[kind].ready === 0}
                onChange={(event) => setSelected({ ...selected, [kind]: event.currentTarget.checked })}
              />
            ))}
          </Group>
          <Group className="modal-action-footer" justify="flex-end">
            <Button onClick={() => void install()} loading={busy === 'install'} disabled={!!busy || importCount === 0}>
              {t('confirm', { count: importCount })}
            </Button>
          </Group>
        </>
      )}
    </Stack>
  );
}

function ArtworkPreview({
  preview,
  counts
}: {
  preview: ArtworkImportPreview;
  counts: Record<ArtworkImportKind, Record<ArtworkImportStatus, number>>;
}) {
  const { t } = useTranslation('operator', { keyPrefix: 'artworkImport' });
  const gameName = gameProfiles[preview.gameId as GameId]?.label ?? preview.credits[0].name;
  return (
    <Stack gap="sm">
      <Text fw={600}>{gameName}</Text>
      {!preview.knownGame && <Text size="sm">{t('filenameBased', { game: preview.gameId })}</Text>}
      <Text size="sm">
        {t('summary', {
          ready: counts.render.ready + counts.portrait.ready,
          present: counts.render.present + counts.portrait.present,
          conflict: counts.render.conflict + counts.portrait.conflict,
          skipped: preview.skipped.length
        })}
      </Text>
      {preview.characters.length > 0 && (
        <ScrollArea.Autosize mah={260} type="auto" tabIndex={0} aria-label={t('artworkTable')}>
          <Table stickyHeader>
            <Table.Thead>
              <Table.Tr>
                <Table.Th>{t('character')}</Table.Th>
                <Table.Th>{t('outfitLabel')}</Table.Th>
                <Table.Th>{t('render')}</Table.Th>
                <Table.Th>{t('portrait')}</Table.Th>
              </Table.Tr>
            </Table.Thead>
            {preview.characters.map((character) => (
              <Table.Tbody key={character.name}>
                {character.outfits.map((outfit, index) => (
                  <Table.Tr key={outfit.number}>
                    {index === 0 && (
                      <Table.Th scope="rowgroup" rowSpan={character.outfits.length}>
                        {character.name}
                      </Table.Th>
                    )}
                    <Table.Td>{outfit.number === 0 ? t('defaultOutfit') : outfit.number}</Table.Td>
                    {kinds.map((kind) => (
                      <Table.Td key={kind}>{t(`status.${outfit[kind] ?? 'missing'}`)}</Table.Td>
                    ))}
                  </Table.Tr>
                ))}
              </Table.Tbody>
            ))}
          </Table>
        </ScrollArea.Autosize>
      )}
      <Stack gap="xs">
        <Text size="sm" fw={600}>
          {t('credits')}
        </Text>
        {preview.credits.map((pack, index) => (
          <Stack key={index} gap={2}>
            <Text size="sm" fw={500}>
              {pack.name || t(pack.kind ?? 'baseConfig')} · {pack.version}
            </Text>
            <Text size="sm" style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>
              {pack.credits.trim() || t('creditsMissing')}
            </Text>
          </Stack>
        ))}
      </Stack>
      {preview.skipped.length > 0 && <SkippedArtwork skipped={preview.skipped} />}
    </Stack>
  );
}

function SkippedArtwork({ skipped }: { skipped: ArtworkImportPreview['skipped'] }) {
  const { t } = useTranslation('operator', { keyPrefix: 'artworkImport' });
  const [limit, setLimit] = useState(100);
  return (
    <Accordion>
      <Accordion.Item value="skips">
        <Accordion.Control>{t('skippedDetails')}</Accordion.Control>
        <Accordion.Panel>
          <ScrollArea.Autosize mah={180} type="auto">
            <Stack gap="xs">
              {skipped.slice(0, limit).map(({ source, reason }, index) => (
                <div key={index}>
                  <Text size="sm" fw={500} style={{ overflowWrap: 'anywhere' }}>
                    {source}
                  </Text>
                  <Text size="sm">{t(`skip.${reason}`)}</Text>
                </div>
              ))}
              {skipped.length > limit && (
                <Button variant="subtle" onClick={() => setLimit(limit + 100)}>
                  {t('showMore')}
                </Button>
              )}
            </Stack>
          </ScrollArea.Autosize>
        </Accordion.Panel>
      </Accordion.Item>
    </Accordion>
  );
}
