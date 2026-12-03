import { describe, expect, it } from 'vitest';
import { characterTeamSelection, maxCharactersForGame, playerCharacters, playerPortraitCharacters } from './characterTeams';
import { characterOutfitOptions, selectedCharacterAssetId, selectedCharacterOutfitId, selectedCharacterPortraitId } from './characterAssets';

describe('character teams', () => {
  it('applies team limits and keeps legacy lead-character state compatible', () => {
    expect([maxCharactersForGame('2xko'), maxCharactersForGame('ultimate-marvel-vs-capcom-3'), maxCharactersForGame('marvel-tokon')]).toEqual([2, 3, 4]);
    expect(playerCharacters({ character: 'Ryu' })).toEqual(['Ryu']);
    expect(characterTeamSelection(['Ryu', 'Ken'])).toEqual({
      character: 'Ryu',
      characters: ['Ryu', 'Ken'],
      characterAssetId: undefined,
      portraitAssetId: undefined
    });
    expect(characterTeamSelection([])).toEqual({
      character: undefined,
      characters: undefined,
      characterAssetId: undefined,
      portraitAssetId: undefined
    });
    expect(characterTeamSelection(['Ryu'], {
      character: 'Ryu',
      characterAssetId: 'Ryu (3).png'
    }).characterAssetId).toBe('Ryu (3).png');
    expect(characterTeamSelection(['Ken'], {
      character: 'Ryu', characterAssetId: 'Ryu (3).png', portraitAssetId: 'Ryu-3.png'
    })).toMatchObject({ character: 'Ken', characterAssetId: undefined, portraitAssetId: undefined });
    expect(characterTeamSelection(['Ryu', 'Ken'], {
      character: 'Ryu', portraitAssetId: 'Ryu-3.png'
    }).portraitAssetId).toBe('Ryu-3.png');
    expect(maxCharactersForGame('samurai-shodown')).toBe(1);
    expect(maxCharactersForGame('constructor')).toBe(1);
    const assets = [{
      character: 'Ryu',
      assetId: 'Ryu (1).png',
      variants: [
        { label: '1', assetId: 'Ryu (1).png' },
        { label: '2', assetId: 'Ryu (2).png' }
      ]
    }];
    expect(characterOutfitOptions({ character: 'Ryu' }, assets)).toHaveLength(2);
    expect(selectedCharacterAssetId({
      character: 'Ryu',
      characterAssetId: 'Ryu (2).png'
    }, assets)).toBe('Ryu (2).png');
    expect(playerPortraitCharacters({ character: 'Ryu', characters: ['Ryu', 'Ken', 'Chun-Li'] })).toEqual(['Ken', 'Chun-Li']);
  });
});

it('uses prepared portraits for the selected outfit and offers portrait-only outfits in Top 8 Matchups', () => {
  const assets = [{
    character: 'Ryu',
    assetId: 'Ryu.png',
    portraitAssetId: 'Ryu.webp',
    variants: [
      { label: 'Default', assetId: 'Ryu.png', portraitAssetId: 'Ryu.webp' },
      { label: '2', assetId: 'Ryu-2.png', portraitAssetId: 'Ryu-2.webp' },
      { label: '3', portraitAssetId: 'Ryu-3.webp' }
    ]
  }];
  const player = { character: 'Ryu', characterAssetId: 'Ryu-2.png' };
  expect(selectedCharacterPortraitId(player, assets)).toBe('Ryu-2.webp');
  expect(selectedCharacterPortraitId({ character: 'Ryu' }, assets)).toBe('Ryu.webp');
  expect(characterOutfitOptions(player, assets)).toHaveLength(2);
  expect(characterOutfitOptions(player, assets, true)).toContainEqual({ value: 'Ryu-3.webp', label: '3' });
  expect(selectedCharacterOutfitId({ ...player, characterAssetId: 'Ryu-3.webp' }, assets)).toBe('Ryu-3.webp');
});
