import { chatToText, exportFileName } from './exportChat';

const at = '2026-12-25T05:00:00Z';
const nameOf = (m) => m.sender_name;

test('lakhan, file, delete thayelo message ane poll file ma aave che', () => {
  const text = chatToText('Family', [
    { created_at: at, sender_name: 'Asha', text: 'કેમ છો' },
    { created_at: at, sender_name: 'Ravi', text: 'jo', file_name: 'a.png', file_type: 'image/png' },
    { created_at: at, sender_name: 'Ravi', text: '', deleted_at: at },
    { created_at: at, sender_name: 'Asha', text: '📊 Kyare?', poll: { options: [{ text: 'Kale', voters: [1, 2] }] } },
  ], nameOf);
  expect(text).toContain('Asha: કેમ છો');
  expect(text).toContain('Ravi: 📷 Photo: a.png\njo');
  expect(text).toContain('Ravi: 🚫 This message was deleted');
  expect(text).toContain('📊 Kyare?\n  - Kale (2)');
});

test('file na naam mathi khota akshar nikle', () => {
  expect(exportFileName('A/B: C?')).toBe('Chat with A_B_ C_.txt');
});
