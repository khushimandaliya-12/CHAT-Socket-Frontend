// Chat theme (wallpaper): dar chat no alag rang. Aa browser ma j yaad rahe (localStorage),
// samne vala ne nathi dekhato. Rang CSS ma: .chat.wall-<key> (light ane dark banne mate).
export const WALLPAPERS = [
  { key: 'default', name: 'Default' },
  { key: 'sky', name: 'Sky' },
  { key: 'mint', name: 'Mint' },
  { key: 'peach', name: 'Peach' },
  { key: 'lavender', name: 'Lavender' },
  { key: 'rose', name: 'Rose' },
  { key: 'sand', name: 'Sand' },
];

const STORAGE_KEY = 'chatWallpapers';

// { chatKey: wallpaperKey }
export function loadWallpapers() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || {};
  } catch {
    return {};
  }
}

export function saveWallpapers(map) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(map));
}
