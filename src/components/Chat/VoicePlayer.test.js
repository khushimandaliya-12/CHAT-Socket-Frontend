import { fireEvent, render, screen } from '@testing-library/react';
import MessageFile from './MessageFile';

test('voice message ni speed 1x -> 1.5x -> 2x -> 1x fare che', () => {
  const { container } = render(<MessageFile message={{ file_url: '/uploads/a.webm', file_name: 'voice-1.webm', file_type: 'audio/webm' }} />);
  const audio = container.querySelector('audio');
  const button = screen.getByRole('button');
  for (const speed of [1.5, 2, 1]) {
    fireEvent.click(button);
    expect(audio.playbackRate).toBe(speed);
    expect(button).toHaveTextContent(`${speed}x`);
  }
});

test('biji audio file ma speed button nathi', () => {
  render(<MessageFile message={{ file_url: '/uploads/a.mp3', file_name: 'song.mp3', file_type: 'audio/mpeg' }} />);
  expect(screen.queryByRole('button')).not.toBeInTheDocument();
});
