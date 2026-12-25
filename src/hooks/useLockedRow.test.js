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

test('search ma sacho PIN: thodi vaar dekhay, bahar nikalta ke refresh ma fari chhupay', async () => {
  reply(200);
  const row = setup();
  expect(row.current.visible).toBe(true);
  act(() => row.current.hide());
  expect(row.current.visible).toBe(false);

  expect(await reveal(row, ' Khushi@12 ')).toBe(true);
  expect(JSON.parse(global.fetch.mock.calls[0][1].body)).toEqual({ pin: 'Khushi@12' });
  expect(row.current).toMatchObject({ visible: true, revealed: true, hidden: true });
  expect(setup().current.visible).toBe(false); // refresh

  act(() => row.current.conceal());
  expect(row.current.visible).toBe(false);
});

test('unhide karo to j kayam dekhay', async () => {
  reply(200);
  const row = setup();
  act(() => row.current.hide());
  await reveal(row, '1234');
  act(() => row.current.unhide());
  expect(row.current).toMatchObject({ visible: true, revealed: false, hidden: false });
  expect(setup().current.visible).toBe(true); // refresh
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
