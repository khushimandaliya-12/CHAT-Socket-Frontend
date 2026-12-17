import { fileUrl } from '../../utils/file';

// Gol avatar: photo hoy to photo, nahi to naam na akshar ("Tisha Kumar" -> "TK")
//   size: 'sm' | 'md' (default) | 'lg', group = group no avatar (alag rang), online = lilo dot
export const initials = (name = '') =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() || '')
    .join('') || '?';

// Dar vyakti no potano rang (naam parthi), jethi list ma badha alag dekhay
const AVATAR_COLORS = ['#4f7cff', '#f97066', '#22b573', '#f59e0b', '#8b5cf6', '#06b6d4', '#ec4899', '#14b8a6'];
export const avatarColor = (name = '') => {
  let h = 0;
  for (const ch of name) h = (h * 31 + ch.codePointAt(0)) >>> 0;
  return AVATAR_COLORS[h % AVATAR_COLORS.length];
};

function Avatar({ name, url, size = 'md', group = false, online = false, onClick }) {
  const cls = `avatar ${size}${group ? ' group' : ''}${onClick ? ' clickable' : ''}`;
  return (
    <span className={cls} onClick={onClick} style={url ? undefined : { background: avatarColor(name) }}>
      {url ? <img src={fileUrl(url)} alt={name} /> : group ? initials(name) : [...(name || '?')][0].toUpperCase() /* [...]: emoji thi sharu thatu naam pan barabar */}
      {online && <span className="online-dot" />}
    </span>
  );
}

export default Avatar;
