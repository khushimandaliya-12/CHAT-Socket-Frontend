// 🎂 Birthday madad

// "12-25" (mahino-divas) -> "25 Dec"
export function formatBirthday(monthDay) {
  if (!monthDay) return '';
  const [m, d] = monthDay.split('-').map(Number);
  return new Date(2000, m - 1, d).toLocaleDateString([], { day: 'numeric', month: 'short' });
}

// Mari birthday ("YYYY-MM-DD") aaje che?
export function isBirthdayToday(isoDate) {
  if (!isoDate) return false;
  const [, m, d] = isoDate.split('-').map(Number);
  const now = new Date();
  return now.getMonth() + 1 === m && now.getDate() === d;
}

// "Aaje ek vaar j" (yaad / confetti): key aaje pehli vaar hoy to true aape ane yaad rakhe
export function firstTimeToday(key) {
  const today = new Date().toDateString();
  const storeKey = `once:${key}`;
  if (localStorage.getItem(storeKey) === today) return false;
  localStorage.setItem(storeKey, today);
  return true;
}
