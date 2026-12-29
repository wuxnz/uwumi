import { describe, expect, it } from '@jest/globals';
import { episodeHeading, playerTitle } from './episodes';

describe('playerTitle', () => {
  it('names the show, season and episode', () => {
    expect(playerTitle('Demon Slayer', 1, 3)).toBe('Demon Slayer | Season 1 Episode 3');
  });

  it('leaves out a season the show doesn’t have', () => {
    expect(playerTitle('One Piece', undefined, 1100)).toBe('One Piece | Episode 1100');
  });

  it('is just the title for a movie', () => {
    expect(playerTitle('Inception', undefined, undefined)).toBe('Inception');
  });
});

describe('episodeHeading', () => {
  it('numbers a named episode, as Netflix does', () => {
    expect(episodeHeading(1, 'Pilot')).toBe('1. Pilot');
  });

  it('keeps a title that is only the number as it is', () => {
    expect(episodeHeading(3, 'Episode 3')).toBe('Episode 3');
    expect(episodeHeading(3, 'EP 3')).toBe('EP 3');
  });

  it('names an untitled episode by its number', () => {
    expect(episodeHeading(7, undefined)).toBe('Episode 7');
  });

  it('leaves a title alone when there is no number', () => {
    expect(episodeHeading(undefined, 'Special')).toBe('Special');
  });
});
