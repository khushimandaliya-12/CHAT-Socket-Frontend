import { fireEvent, render, screen } from '@testing-library/react';
import Composer from './Composer';

const setup = (props) => {
  const fns = { onDoodle: jest.fn(), onSchedule: jest.fn(), onToggleSilent: jest.fn(), onEffectChange: jest.fn() };
  render(<Composer text="" onTextChange={() => {}} onPickFiles={() => {}} voice={{ recording: false }} {...fns} {...props} />);
  return fns;
};
const openMenu = () => fireEvent.click(screen.getByRole('button', { name: 'More options' }));

test('＋ menu: private chat ma poll nahi, doodle dabavta kaam thay ane menu bandh', () => {
  const { onDoodle } = setup();
  openMenu();
  expect(screen.queryByText('Poll')).not.toBeInTheDocument();
  expect(screen.getByRole('menuitem', { name: /Schedule/ })).toBeDisabled(); // kai lakhyu nathi
  fireEvent.click(screen.getByText('Doodle'));
  expect(onDoodle).toHaveBeenCalled();
  expect(screen.queryByRole('menu')).not.toBeInTheDocument();
});

test('lakhelu hoy to schedule, group ma poll, ane effect pasand thay', () => {
  const { onSchedule, onEffectChange } = setup({ text: 'hello', onCreatePoll: () => {} });
  openMenu();
  expect(screen.getByText('Poll')).toBeInTheDocument();
  fireEvent.click(screen.getByText('Send with effect'));
  fireEvent.click(screen.getByText('Hearts'));
  expect(onEffectChange).toHaveBeenCalledWith('hearts');
  openMenu();
  fireEvent.click(screen.getByText('Schedule'));
  expect(onSchedule).toHaveBeenCalled();
});

test('chalu setting chip ma dekhay ane ✕ thi bandh thay', () => {
  const { onToggleSilent, onEffectChange } = setup({ silent: true, effect: 'snow' });
  fireEvent.click(screen.getByTitle('Turn off silent mode'));
  fireEvent.click(screen.getByTitle('Remove effect'));
  expect(onToggleSilent).toHaveBeenCalled();
  expect(onEffectChange).toHaveBeenCalledWith(null);
});
