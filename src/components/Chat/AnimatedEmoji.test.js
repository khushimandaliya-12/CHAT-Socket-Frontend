import { fireEvent, render, screen } from '@testing-library/react';
import AnimatedEmoji from './AnimatedEmoji';

test('emoji badlay (message edit) to navu emoji fari halta chitra thi sharu thay', () => {
  const { rerender } = render(<AnimatedEmoji emoji="🇮🇳" />);
  while (screen.queryByRole('img')) fireEvent.error(screen.getByRole('img')); // aa emoji nu animation nathi
  expect(screen.getByText('🇮🇳')).toBeInTheDocument();

  rerender(<AnimatedEmoji emoji="😃" />);
  expect(screen.getByRole('img', { name: '😃' })).toBeInTheDocument();
});
