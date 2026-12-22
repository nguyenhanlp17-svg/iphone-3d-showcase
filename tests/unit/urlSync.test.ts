import { describe, expect, it } from 'vitest';
import { buildUrlQueryFromState, parseStateFromUrl } from '@/lib/urlSync';

describe('urlSync', () => {
  it('round-trips lineup URL state cleanly and omits default en locale', () => {
    const query = buildUrlQueryFromState({
      view: 'lineup',
      modelId: 'iphone-15',
      locale: 'en',
    });
    expect(query).toBe('?view=lineup&model=iphone-15');
    expect(parseStateFromUrl(query)).toEqual({
      view: 'lineup',
      modelId: 'iphone-15',
    });
  });

  it('round-trips detail URL state including color, teardown tab, and vi locale', () => {
    const query = buildUrlQueryFromState({
      view: 'detail',
      modelId: 'iphone-15-pro',
      colorId: 'natural-titanium',
      tab: 'teardown',
      locale: 'vi',
    });
    expect(query).toBe(
      '?view=detail&model=iphone-15-pro&color=natural-titanium&tab=teardown&lang=vi'
    );
    expect(parseStateFromUrl(query)).toEqual({
      view: 'detail',
      modelId: 'iphone-15-pro',
      colorId: 'natural-titanium',
      tab: 'teardown',
      locale: 'vi',
    });
  });

  it('round-trips compare URL state cleanly', () => {
    const query = buildUrlQueryFromState({
      view: 'compare',
      modelId: 'iphone-6',
      leftModelId: 'iphone-6',
      rightModelId: 'iphone-duo',
      locale: 'en',
    });
    expect(query).toBe('?view=compare&left=iphone-6&right=iphone-duo');
    expect(parseStateFromUrl(query)).toEqual({
      view: 'compare',
      leftModelId: 'iphone-6',
      rightModelId: 'iphone-duo',
    });
  });

  it('ignores invalid query params and handles leading question mark optionality', () => {
    const parsed = parseStateFromUrl(
      'view=invalid&model=bad_slug!&tab=hack&lang=fr&left=iphone-6&right=iphone-18-pro-max'
    );
    expect(parsed).toEqual({
      leftModelId: 'iphone-6',
      rightModelId: 'iphone-18-pro-max',
    });
  });
});
