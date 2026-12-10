import { Button, Paper, Select, Stack, Text } from '@mantine/core';
import { useTranslation } from 'react-i18next';
import type { GameCharacterAsset } from '@shared/models';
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
  assets,
  hasCharacterPlacement,
  onResetCharacterPlacement,
  onChange
}: {
  player: Player;
  bracket: Matchup['bracket'];
  matchNumber: number;
  playerNumber: number;
  characters: string[];
  assets: GameCharacterAsset[];
  hasCharacterPlacement: boolean;
  onResetCharacterPlacement(): void;
  onChange(patch: Partial<Player>): void;
}) {
  const { t } = useTranslation('operator');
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
          onChange={(character) => onChange({ character: character || undefined, characterAssetId: undefined, characterPlacement: undefined })}
        />
        <CharacterOutfitSelect
          subject={player}
          assets={assets}
          includePortraits
          onChange={(characterAssetId) => onChange({ characterAssetId })}
        />
        {hasCharacterPlacement && (
          <Button variant="default" onClick={onResetCharacterPlacement}>
            {t('topEight.resetPlacement')}
          </Button>
        )}
      </Stack>
    </Paper>
  );
}
