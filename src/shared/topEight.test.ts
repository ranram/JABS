import { describe, expect, it } from 'vitest';
import { createTopEightDraft, topEightDisplayEventUrl, validateTopEightDraft } from './topEight';

describe('Top 8 model', () => {
  it('accepts a complete Top 8 and rejects duplicate placements', () => {
    const draft = createTopEightDraft();
    expect(validateTopEightDraft(draft)).toBeUndefined();
    const six = draft.entrants.slice(0, 6);
    expect(validateTopEightDraft({ ...draft, entrants: six })).toBeUndefined();
    expect(validateTopEightDraft({ ...draft, entrants: [] })).toBe('entrantCount');
    draft.entrants[4] = { ...draft.entrants[4], placement: 2 };
    expect(validateTopEightDraft(draft)).toBe('placements');
  });

  it('uses the reserved series link for display and validates it independently of the imported event', () => {
    const imported = 'https://start.gg/tournament/week-1/event/singles';
    const draft = { ...createTopEightDraft(), eventUrl: imported, customEventUrl: ' start.gg/SeriesName ' };
    expect(validateTopEightDraft(draft)).toBeUndefined();
    expect(topEightDisplayEventUrl(draft)).toBe('https://start.gg/SeriesName');
    expect(topEightDisplayEventUrl({ ...draft, customEventUrl: '' })).toBe(imported);
    expect(validateTopEightDraft({ ...draft, customEventUrl: 'https://start.gg.example.org/SeriesName' })).toBe(
      'customEventUrl'
    );
  });
});
