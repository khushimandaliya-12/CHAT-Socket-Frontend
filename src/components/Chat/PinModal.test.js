import { fireEvent, render, screen } from '@testing-library/react';
import PinModal from './PinModal';

test('PIN ma akshar ane ank banne chale, 4 thi ochha nahi', async () => {
  const onSubmit = jest.fn(() => Promise.resolve(null));
  const onClose = jest.fn();
  render(<PinModal mode="verify" title="Hide locked chats" submitLabel="Hide" onSubmit={onSubmit} onClose={onClose} />);
  const type = (value) => fireEvent.change(screen.getByPlaceholderText('Enter PIN'), { target: { value } });
  type('abc');
  fireEvent.click(screen.getByText('Hide'));
  expect(screen.getByText('PIN must be 4 to 20 characters')).toBeInTheDocument();
  type('khushi12');
  fireEvent.click(screen.getByText('Hide'));
  await screen.findByText('Hide');
  expect(onSubmit).toHaveBeenCalledWith({ pin: 'khushi12', current_pin: '' });
  expect(onClose).toHaveBeenCalled();
});
