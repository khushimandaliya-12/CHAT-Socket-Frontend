import { API_URL } from '../config';
import { getSession } from './session';

// 1536 -> "1.5 KB"
export function formatSize(bytes) {
  if (!bytes) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

// File kai jaat ni che: 'image' | 'video' | 'audio' | 'file'
export function fileKind(type = '') {
  if (type.startsWith('image/')) return 'image';
  if (type.startsWith('video/')) return 'video';
  if (type.startsWith('audio/')) return 'audio';
  return 'file';
}

// File na naam/type pramane icon
const ICONS = {
  pdf: '📕',
  doc: '📘', docx: '📘',
  xls: '📊', xlsx: '📊', csv: '📊',
  ppt: '📙', pptx: '📙',
  zip: '🗜️', rar: '🗜️',
  txt: '📝',
};
export function fileIcon(name = '', type = '') {
  const kind = fileKind(type);
  if (kind === 'image') return '🖼️';
  if (kind === 'video') return '🎬';
  if (kind === 'audio') return '🎵';
  const ext = name.split('.').pop().toLowerCase();
  return ICONS[ext] || '📄';
}

// Server ni file nu pura URL. File login vagar na khule, ane <img>/<video> header nathi mokli shakta,
// etle token URL ma jaay.
export function fileUrl(path) {
  const token = getSession()?.token || '';
  return `${API_URL}${path}?token=${encodeURIComponent(token)}`;
}

// Voice message nu naam: "voice-2026-12-11-15-30-05.webm"
export function voiceFileName(ext) {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `voice-${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}-${pad(d.getHours())}-${pad(
    d.getMinutes()
  )}-${pad(d.getSeconds())}.${ext}`;
}

// 75 -> "1:15"
export function formatDuration(sec) {
  return `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;
}
