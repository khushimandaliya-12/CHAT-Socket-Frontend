import { act, renderHook } from '@testing-library/react';
import { clearDrafts, useDrafts } from './useDrafts';

beforeEach(() => localStorage.clear());

test('dar chat nu draft alag, refresh pachhi pan rahe, ane bija user ne na dekhay', () => {
  const { result } = renderHook(() => useDrafts(1));
  act(() => result.current.setDraft('u5', 'kem'));
  act(() => result.current.setDraft('g7', 'hello'));
  act(() => result.current.setDraft('g7', '')); // mokli didhu
  expect(result.current.drafts).toEqual({ u5: 'kem' });
  expect(renderHook(() => useDrafts(1)).result.current.drafts).toEqual({ u5: 'kem' });
  expect(renderHook(() => useDrafts(2)).result.current.drafts).toEqual({});
  clearDrafts(1);
  expect(renderHook(() => useDrafts(1)).result.current.drafts).toEqual({});
});

test('storage ma khoto data hoy to pan chale', () => {
  localStorage.setItem('chatDrafts:1', '{tutelu');
  expect(renderHook(() => useDrafts(1)).result.current.drafts).toEqual({});
});
