import { fileKind } from './file';
import { mediaKindOf, mediaLabel } from './media';

const FILE_LABELS = { image: '📷 Photo', video: '🎥 Video', audio: '🎵 Audio', file: '📄 File' };

function fileLine(m) {
  if (m.view_once) return '① View once photo';
  if (mediaKindOf(m)) return mediaLabel(mediaKindOf(m));
  if (!m.file_name) return '';
  if (m.file_name.startsWith('voice-')) return '🎤 Voice message';
  return `${FILE_LABELS[fileKind(m.file_type || '')]}: ${m.file_name}`;
}

// Ek message nu lakhan: file nu naam, lakhan, ane poll / checklist / plan ni vigat
function messageBody(m) {
  if (m.deleted_at) return '🚫 This message was deleted';
  return [
    fileLine(m),
    m.text,
    ...(m.poll?.options.map((o) => `  - ${o.text} (${o.voters.length})`) || []),
    ...(m.checklist?.items.map((i) => `  [${i.done_by ? 'x' : ' '}] ${i.text}`) || []),
    m.event && `  ${new Date(m.event.starts_at).toLocaleString()}${m.event.location ? ` · ${m.event.location}` : ''}`,
  ]
    .filter(Boolean)
    .join('\n');
}

// "[25/12/2026, 10:30:00 am] Khushi: kem cho"   nameOf(message) = mokalnar nu naam
export function chatToText(chatName, messages, nameOf) {
  const lines = messages.map((m) => `[${new Date(m.created_at).toLocaleString()}] ${nameOf(m)}: ${messageBody(m)}`);
  return [`Chat with ${chatName}`, `Exported on ${new Date().toLocaleString()} · ${messages.length} messages`, '', ...lines, ''].join('\n');
}

// File na naam ma na chale eva akshar ( / : * ? vagere) kadho
export const exportFileName = (chatName) => `Chat with ${chatName.replace(/[\\/:*?"<>|]/g, '_')}.txt`;

export function downloadText(fileName, text) {
  // \uFEFF: Notepad / Excel ne kahe ke UTF-8 che, jethi Gujarati ane emoji sacha dekhay
  const url = URL.createObjectURL(new Blob(['\uFEFF', text], { type: 'text/plain;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}
