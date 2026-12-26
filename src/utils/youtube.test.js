import { youtubeId } from './youtube';

test.each([
  ['https://www.youtube.com/watch?v=M7lc1UVf-VE&t=30s', 'M7lc1UVf-VE'],
  ['https://youtu.be/M7lc1UVf-VE?si=abc', 'M7lc1UVf-VE'],
  ['m.youtube.com/watch?list=x&v=M7lc1UVf-VE', 'M7lc1UVf-VE'],
  ['https://youtube.com/shorts/M7lc1UVf-VE', 'M7lc1UVf-VE'],
  ['https://www.youtube.com/live/M7lc1UVf-VE?feature=share', 'M7lc1UVf-VE'],
  ['https://example.com/watch?v=M7lc1UVf-VE', null],
  ['https://www.youtube.com/watch?v=short', null],
  ['hello there', null],
  ['', null],
])('%s -> %s', (link, id) => expect(youtubeId(link)).toBe(id));
