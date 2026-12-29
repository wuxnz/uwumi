import { describe, expect, it } from '@jest/globals';
import { splitSectionTitle } from './format';

describe('splitSectionTitle', () => {
  it('splits the first word from the rest', () => {
    expect(splitSectionTitle('Continue watching')).toEqual(['Continue', ' watching']);
    expect(splitSectionTitle('New from your favorites')).toEqual(['New', ' from your favorites']);
  });

  it('keeps a one-word title whole', () => {
    expect(splitSectionTitle('Trending')).toEqual(['Trending', '']);
  });

  it('ignores surrounding spaces', () => {
    expect(splitSectionTitle('  Popular   anime ')).toEqual(['Popular', ' anime']);
  });
});
