import { act, renderHook } from '@testing-library/react';
import useLockedRow from './useLockedRow';

const reply = (status) => {
  global.fetch = jest.fn(() => Promise.resolve({ ok: status === 200, status, json: () => Promise.resolve({ error: 'x' }) }));
};
const setup = () => renderHook(() => useLockedRow(1)).result;
const reveal = async (row, text) => {
  let found;
  await act(async () => {
    found = await row.current.reveal(text);
  });
  return found;
};

beforeEach(() => localStorage.clear());

test('hide pachhi refresh ma pan chhupi, akshar valo sacho PIN lakho to pachhi dekhay', async () => {
  reply(200);
  const first = setup();
  expect(first.current.hidden).toBe(false);
  act(() => first.current.hide());

  const row = setup(); // refresh
  expect(row.current.hidden).toBe(true);
  expect(await reveal(row, ' Khushi@12 ')).toBe(true);
  expect(JSON.parse(global.fetch.mock.calls[0][1].body)).toEqual({ pin: 'Khushi@12' });
  expect(row.current.hidden).toBe(false);
  expect(setup().current.hidden).toBe(false);
  expect(row.current.takeVerified()).toBe(true); // pehli vaar PIN vagar khule
  expect(row.current.takeVerified()).toBe(false); // pachhi PIN joie
});

test('hide na karyu hoy ke fari hide karo to PIN joie', async () => {
  reply(200);
  const row = setup();
  expect(row.current.takeVerified()).toBe(false);
  act(() => row.current.hide());
  await reveal(row, '1234');
  act(() => row.current.hide());
  expect(row.current.takeVerified()).toBe(false);
});

test('khoto PIN: chhupi j rahe', async () => {
  reply(403);
  const row = setup();
  act(() => row.current.hide());
  expect(await reveal(row, 'khoto')).toBe(false);
  expect(row.current.hidden).toBe(true);
});

test('line dekhati hoy ke lakhan tunku hoy to server ne na puchhe', async () => {
  reply(200);
  const row = setup();
  await reveal(row, 'tisha');
  act(() => row.current.hide());
  await reveal(row, 'abc');
  expect(global.fetch).not.toHaveBeenCalled();
});
