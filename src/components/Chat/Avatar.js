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

function Avatar({ name, url, size = 'md', group = false, online = false, onClick }) {
  const cls = `avatar ${size}${group ? ' group' : ''}${onClick ? ' clickable' : ''}`;
  return (
    <span className={cls} onClick={onClick}>
      {url ? <img src={fileUrl(url)} alt={name} /> : group ? initials(name) : (name || '?')[0].toUpperCase()}
      {online && <span className="online-dot" />}
    </span>
  );
}

export default Avatar;
