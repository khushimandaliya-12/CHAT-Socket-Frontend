import { fireEvent, render, screen } from '@testing-library/react';
import LockedChatsRow from './LockedChatsRow';

test('line par click kholo, ⋮ -> Hide chhupavo', () => {
  const onOpen = jest.fn();
  const onHide = jest.fn();
  render(<LockedChatsRow onOpen={onOpen} onHide={onHide} />);
  fireEvent.click(screen.getByRole('button', { name: 'Locked chats menu' }));
  fireEvent.click(screen.getByRole('menuitem', { name: /Hide locked chats/ }));
  expect(onHide).toHaveBeenCalledTimes(1);
  expect(onOpen).not.toHaveBeenCalled();
  expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  fireEvent.click(screen.getByText(/Locked chats/));
  expect(onOpen).toHaveBeenCalledTimes(1);
});

test('chhupayeli line ma Hide ni jagya e Unhide', () => {
  const onUnhide = jest.fn();
  render(<LockedChatsRow hidden onUnhide={onUnhide} />);
  fireEvent.click(screen.getByRole('button', { name: 'Locked chats menu' }));
  expect(screen.queryByText(/Hide locked chats/)).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole('menuitem', { name: /Unhide locked chats/ }));
  expect(onUnhide).toHaveBeenCalledTimes(1);
});
