import { describe, expect, it } from 'vitest';
import { expandPageRanges } from './bookPages';

describe('expandPageRanges', () => {
  it('covers every page of a single range', () => {
    expect(expandPageRanges('12–15')).toEqual([12, 13, 14, 15]);
  });
  it('keeps several ranges in the order the map lists them', () => {
    expect(expandPageRanges('54–56; 92–93')).toEqual([54, 55, 56, 92, 93]);
  });
  it('gives no pages for topics outside the books', () => {
    expect(expandPageRanges('—')).toEqual([]);
  });
});
