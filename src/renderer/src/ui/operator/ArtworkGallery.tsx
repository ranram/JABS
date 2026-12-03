import {
  Accordion,
  Alert,
  Button,
  Card,
  Center,
  Group,
  Image,
  Loader,
  Pagination,
  Progress,
  ScrollArea,
  Select,
  SimpleGrid,
  Skeleton,
  Stack,
  Text,
  TextInput
} from '@mantine/core';
import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { ArtworkDownloadProgress, ArtworkImportResult, StreamHelperGallery } from '@shared/artworkImport';
import { applyCatalogRevision } from '../../api';
import { blobDataUrl } from '../../blobDataUrl';
import { BoundedPromiseCache } from '../../boundedPromiseCache';
import {
  browseStreamHelperAssets,
  cancelStreamHelperDownload,
  downloadStreamHelperAssets,
  importStreamHelperEyePositions,
  previewStreamHelperImage
} from '../../desktopRuntime';

const PAGE_SIZE = 6;
const thumbnails = new BoundedPromiseCache<string>(48, {
  maxWeight: 6 * 1024 * 1024,
  weigh: (url) => url.length * 2
});
const digitFormat = (language: string) =>
  new Intl.NumberFormat(language, {
    style: 'unit',
    unit: 'megabyte',
    maximumFractionDigits: 1
  });

export function ArtworkGallery({
  game,
  videogameId,
  setModalBusy
}: {
  game: string;
  videogameId?: string;
  setModalBusy(busy: boolean): void;
}) {
  const { t, i18n } = useTranslation('operator', { keyPrefix: 'artworkImport' });
  const [gallery, setGallery] = useState<StreamHelperGallery>();
  const [catalogError, setCatalogError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [folder, setFolder] = useState('full');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [progress, setProgress] = useState<ArtworkDownloadProgress>();
  const [cancelling, setCancelling] = useState(false);
  const [importingEyes, setImportingEyes] = useState(false);
  const [eyesSaved, setEyesSaved] = useState<number>();
  const [error, setError] = useState('');
  const [result, setResult] = useState<ArtworkImportResult>();
  const pack = gallery?.packs.find((entry) => entry.folder === folder) ?? gallery?.packs[0];
  const activeFolder = pack?.folder;
  const images = useMemo(
    () =>
      gallery?.images
        .filter((image) => image.folder === activeFolder)
        .sort((a, b) => a.outfit - b.outfit || a.character.localeCompare(b.character, i18n.language)) ?? [],
    [gallery, activeFolder, i18n.language]
  );
  const remaining = images.filter((image) => !image.inLibrary);
  const canImportEyePositions = images.some((image) => image.canImportEyePosition);
  const busy = Boolean(progress) || importingEyes;
  const downloadLabel = remaining.length
    ? t(remaining.length < images.length ? 'downloadRemaining' : 'downloadPack')
    : t('packInLibrary');
  const plannedOutfits = new Set(remaining.map((image) => image.libraryOutfit));
  const plannedLabel = (outfit: number) =>
    outfit === 0 ? t('willSetDefault') : t('willSetOutfit', { number: outfit });
  const filtered = images.filter((image) =>
    image.character.toLocaleLowerCase().includes(search.trim().toLocaleLowerCase())
  );
  const totalPages = Math.ceil(filtered.length / PAGE_SIZE);
  const activePage = Math.min(page, totalPages || 1);

  useEffect(() => {
    let active = true;
    void browseStreamHelperAssets(game, videogameId)
      .then((next) => {
        if (active) setGallery(next);
      })
      .catch((failure: Error) => {
        if (active) setCatalogError(failure.message);
      });
    return () => {
      active = false;
    };
  }, [game, videogameId, attempt]);

  async function download() {
    if (!activeFolder || busy) return;
    setModalBusy(true);
    setError('');
    setResult(undefined);
    setEyesSaved(undefined);
    setProgress({ percent: 0, saving: false });
    try {
      const outcome = await downloadStreamHelperAssets({ game, videogameId, folder: activeFolder }, setProgress);
      if (outcome.installed > 0) applyCatalogRevision(outcome.revision);
      setResult(outcome);
      setGallery(await browseStreamHelperAssets(game, videogameId));
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : t('errors.onlineUnavailable'));
    } finally {
      setProgress(undefined);
      setCancelling(false);
      setModalBusy(false);
    }
  }

  async function importEyePositions() {
    if (!activeFolder || busy) return;
    setModalBusy(true);
    setImportingEyes(true);
    setError('');
    setResult(undefined);
    setEyesSaved(undefined);
    try {
      const { saved, revision } = await importStreamHelperEyePositions({ game, videogameId, folder: activeFolder });
      if (saved > 0) applyCatalogRevision(revision);
      setEyesSaved(saved);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : t('errors.storage'));
    } finally {
      setImportingEyes(false);
      setModalBusy(false);
    }
  }

  async function cancel() {
    setCancelling(true);
    try {
      await cancelStreamHelperDownload();
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : t('errors.onlineUnavailable'));
      setCancelling(false);
    }
  }

  if (catalogError) {
    return (
      <Alert color="yellow" role="alert">
        <Stack gap="xs">
          <Text size="sm">{catalogError}</Text>
          <Button
            size="compact-sm"
            variant="light"
            onClick={() => {
              setCatalogError('');
              setAttempt(attempt + 1);
            }}
          >
            {t('tryAgain')}
          </Button>
        </Stack>
      </Alert>
    );
  }
  if (!gallery) {
    return (
      <Group justify="center" mih={150} role="status">
        <Loader size="sm" />
        <Text size="sm">{t('loadingGallery')}</Text>
      </Group>
    );
  }

  return (
    <Stack gap="md">
      {remaining.length > 0 && (
        <Text size="sm" fw={500}>
          {plannedOutfits.size === 1 ? plannedLabel(remaining[0].libraryOutfit) : t('willSetSeveralOutfits')}
        </Text>
      )}
      <Group justify="space-between" align="end">
        <Select
          label={t('packDirectory')}
          value={activeFolder}
          disabled={busy}
          allowDeselect={false}
          onChange={(value) => {
            if (value) setFolder(value);
            setPage(1);
            setError('');
            setResult(undefined);
            setEyesSaved(undefined);
          }}
          data={gallery.packs.map((entry) => ({
            value: entry.folder,
            label: entry.name ? `${entry.name} (${entry.folder})` : entry.folder
          }))}
        />
        <Button disabled={busy || !remaining.length} onClick={() => void download()}>
          {downloadLabel}
          {remaining.length > 0 && (
            <>
              {' · '}
              {digitFormat(i18n.language).format(remaining.reduce((total, image) => total + image.bytes, 0) / 1_000_000)}
            </>
          )}
        </Button>
      </Group>
      {canImportEyePositions && (
        <Group justify="flex-end">
          <Button variant="default" loading={importingEyes} disabled={busy} onClick={() => void importEyePositions()}>
            {t('importEyePositions')}
          </Button>
        </Group>
      )}
      {progress && (
        <Stack gap="xs">
          <Group justify="space-between">
            <Text size="sm" role="status">
              {t(progress.saving ? 'saving' : cancelling ? 'cancelling' : 'downloading')}
            </Text>
            {!progress.saving && (
              <Button size="compact-sm" variant="subtle" disabled={cancelling} onClick={() => void cancel()}>
                {t('cancelDownload')}
              </Button>
            )}
          </Group>
          <Progress
            aria-label={t(progress.saving ? 'saving' : 'downloading')}
            value={progress.percent}
            animated={progress.saving}
          />
        </Stack>
      )}
      {error && (
        <Alert color="red" role="alert">
          {error}
        </Alert>
      )}
      {result && (
        <Alert color={result.needsRetry ? 'yellow' : 'green'} role="status">
          {t('downloadResult', result)}
          {result.needsRetry && <Text size="sm">{t('downloadRetry')}</Text>}
        </Alert>
      )}
      {eyesSaved !== undefined && (
        <Alert color={eyesSaved ? 'green' : 'blue'} role="status">
          {t('eyePositionsSaved', { count: eyesSaved })}
        </Alert>
      )}
      <Accordion defaultValue="credits">
        <Accordion.Item value="credits">
          <Accordion.Control>{t('credits')}</Accordion.Control>
          <Accordion.Panel>
            <ScrollArea.Autosize mah={128}>
              <Text size="sm" style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>
                {pack?.credits.trim() || t('creditsMissing')}
              </Text>
            </ScrollArea.Autosize>
          </Accordion.Panel>
        </Accordion.Item>
      </Accordion>
      <TextInput
        aria-label={t('findCharacter')}
        placeholder={t('findCharacter')}
        disabled={busy}
        value={search}
        onChange={(event) => {
          setSearch(event.currentTarget.value);
          setPage(1);
        }}
      />
      {filtered.length === 0 && (
        <Text size="sm" c="dimmed">
          {t('noMatchingArtwork')}
        </Text>
      )}
      <SimpleGrid cols={{ base: 2, sm: 3 }}>
        {filtered.slice((activePage - 1) * PAGE_SIZE, activePage * PAGE_SIZE).map((image) => (
          <Card key={image.id} withBorder padding="sm">
            <Stack gap="xs" h="100%">
              <ArtworkThumbnail game={game} videogameId={videogameId} imageId={image.id} />
              <div>
                <Text size="sm" fw={600}>
                  {image.character}
                </Text>
                <Text size="xs" c="dimmed">
                  {image.inLibrary
                    ? image.libraryOutfit
                      ? t('numberedOutfit', { number: image.libraryOutfit })
                      : t('defaultOutfit')
                    : plannedLabel(image.libraryOutfit)}
                </Text>
              </div>
              {image.inLibrary && (
                <Text size="xs" c="dimmed">
                  {t('inLibrary')}
                </Text>
              )}
            </Stack>
          </Card>
        ))}
      </SimpleGrid>
      {totalPages > 1 && (
        <Pagination total={totalPages} value={activePage} disabled={busy} onChange={setPage} size="sm" m="auto" />
      )}
    </Stack>
  );
}

function ArtworkThumbnail({ game, videogameId, imageId }: { game: string; videogameId?: string; imageId: number }) {
  const { t } = useTranslation('operator', { keyPrefix: 'artworkImport' });
  const [url, setUrl] = useState<string>();
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let active = true;
    void thumbnails
      .getOrCreate(`${game}/${videogameId ?? ''}/${imageId}`, async () => {
        const bytes = await previewStreamHelperImage(game, imageId, videogameId);
        return blobDataUrl(new Blob([bytes], { type: 'image/png' }));
      })
      .then((imageUrl) => {
        if (active) setUrl(imageUrl);
      })
      .catch(() => {
        if (active) setFailed(true);
      });
    return () => {
      active = false;
    };
  }, [game, videogameId, imageId]);

  if (failed)
    return (
      <Center h={116}>
        <Text size="xs" c="dimmed">
          {t('previewUnavailable')}
        </Text>
      </Center>
    );
  if (!url) return <Skeleton h={116} />;
  return <Image src={url} alt="" fit="contain" h={116} />;
}
