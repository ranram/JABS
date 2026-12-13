import { Button, Paper, Select, Stack, Text } from '@mantine/core';
import { useTranslation } from 'react-i18next';
import { leadCharacterAsset, type CharacterCatalog } from '@shared/characterAssets';
import { ShareArtworkFraming } from './ShareArtworkFraming';
import type { TopEightMatchupsState } from '@shared/topEightMatchups';
import { BufferedTextInput } from './BufferedTextInput';
import { CharacterOutfitSelect } from './CharacterOutfitSelect';

type Matchup = TopEightMatchupsState['matchups'][number];
type Player = Matchup['players'][number];

export function TopEightMatchupPlayerEditor({
  player,
  bracket,
  matchNumber,
  playerNumber,
  characters,
  game,
  catalog,
  hasCharacterPlacement,
  onResetCharacterPlacement,
  onChange
}: {
  player: Player;
  bracket: Matchup['bracket'];
  matchNumber: number;
  playerNumber: number;
  characters: string[];
  game: string;
  catalog: CharacterCatalog;
  hasCharacterPlacement: boolean;
  onResetCharacterPlacement(): void;
  onChange(patch: Partial<Player>): void;
}) {
  const { t } = useTranslation('operator');
  const { assets } = catalog;
  const artwork = leadCharacterAsset(player, assets);
  return (
    <Paper className="operator-inset" p="md" radius="md" miw={0} withBorder>
      <Text fw={800} mb="sm">
        {t(`topEightMatchups.${bracket}`)} {matchNumber} · {t('topEightMatchups.player', { number: playerNumber })}
      </Text>
      <Stack gap="sm">
        <BufferedTextInput
          label={t('topEight.playerTag')}
          value={player.name}
          onCommit={(name) => onChange({ name })}
        />
        <BufferedTextInput
          label={t('topEight.sponsor')}
          value={player.sponsor ?? ''}
          onCommit={(sponsor) => onChange({ sponsor: sponsor || undefined })}
        />
        <Select
          searchable
          clearable
          label={t('topEight.character')}
          value={player.character ?? null}
          data={characters}
          onChange={(character) =>
            onChange({ character: character || undefined, characterAssetId: undefined, characterPlacement: undefined })
          }
        />
        <CharacterOutfitSelect
          subject={player}
          assets={assets}
          includePortraits
          onChange={(characterAssetId) => onChange({ characterAssetId })}
        />
        {artwork?.variants.some(({ assetId }) => assetId && assetId !== artwork.assetId) && (
          <ShareArtworkFraming game={game} player={player} artworkCatalog={catalog} />
        )}
        {hasCharacterPlacement && (
          <Button variant="default" onClick={onResetCharacterPlacement}>
            {t('topEight.resetPlacement')}
          </Button>
        )}
      </Stack>
    </Paper>
  );
}
