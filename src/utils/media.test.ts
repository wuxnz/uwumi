import { describe, expect, it, jest } from '@jest/globals';
import { MediaStatus } from 'react-native-consumet/core';
import { MediaType } from '@/constants/types';
import { resultDetails } from './media';

// babel-jest hoists this above the imports. The package loads its native module as it's imported; these tests need only its enums
jest.mock('react-native-consumet/core', () => ({
  MediaStatus: { ONGOING: 'Ongoing', COMPLETED: 'Completed', NOT_YET_AIRED: 'Not yet aired' },
  MediaFormat: { TV: 'TV', MOVIE: 'MOVIE', ONA: 'ONA', OVA: 'OVA', SPECIAL: 'SPECIAL', MANGA: 'MANGA' },
  TvType: { TVSERIES: 'TV Series', MOVIE: 'Movie', ANIME: 'Anime' },
}));

describe('resultDetails', () => {
  it('joins the year, the length and the score as the redesign does', () => {
    expect(
      resultDetails({ id: '1', releaseDate: '2026', totalEpisodes: 12, rating: 87 } as never, MediaType.ANIME),
    ).toBe('2026 · 12 eps | ★ 8.7');
  });

  it('leaves out what a result doesn’t have', () => {
    expect(resultDetails({ id: '1', releaseDate: '2010' } as never, MediaType.MOVIE)).toBe('2010');
  });

  it('says when it isn’t out yet', () => {
    expect(resultDetails({ id: '1', status: MediaStatus.NOT_YET_AIRED } as never, MediaType.ANIME)).toBe(
      'Not yet released',
    );
  });
});
