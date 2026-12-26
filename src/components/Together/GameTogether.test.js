import { fireEvent, render, screen } from '@testing-library/react';
import GameTogether from './GameTogether';

const base = { round: 1, players: [1, 2], scores: { 1: 0, 2: 0 }, winner: null, line: [], picked: [], hands: {} };
const four = { ...base, type: 'four', cols: 7, cells: Array(42).fill(null), turn: 1 };
const show = (game, props) => {
  const onMove = jest.fn();
  const onStart = jest.fn();
  render(<GameTogether game={game} me={1} peerName="Asha" joined onMove={onMove} onStart={onStart} {...props} />);
  return { onMove, onStart };
};

test('four in a row: any cell plays its column', () => {
  const { onMove } = show(four);
  fireEvent.click(screen.getByLabelText('Row 4, column 3, empty'));
  expect(onMove).toHaveBeenCalledWith(2);
});

test("cannot play on the other person's turn", () => {
  show({ ...four, turn: 2 });
  expect(screen.getByText("Asha's turn")).toBeInTheDocument();
  expect(screen.getByLabelText('Row 1, column 1, empty')).toBeDisabled();
});

test('rock paper scissors: a locked choice stays hidden', () => {
  show({ ...base, type: 'rps', cells: null, turn: null, picked: [2] });
  expect(screen.getByText('🔒')).toBeInTheDocument();
});

test('finished round offers a new one', () => {
  const { onStart } = show({ ...four, turn: null, winner: 2 });
  expect(screen.getByText('Asha won')).toBeInTheDocument();
  fireEvent.click(screen.getByText('Play again'));
  expect(onStart).toHaveBeenCalledWith('four');
});
