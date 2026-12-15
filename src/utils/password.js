// Password na niyam screen par batavva mate. Aakhri nirnay server no (backend/utils/password.js), banne sathe badalvu.
export const PASSWORD_MIN = 8;

// Dar niyam: { label, ok }
export function passwordRules(password) {
  return [
    { label: `At least ${PASSWORD_MIN} characters`, ok: password.length >= PASSWORD_MIN },
    { label: 'A letter and a number', ok: /\p{L}/u.test(password) && /\d/.test(password) },
  ];
}

// 0 = niyam pura nathi, 1 = chale, 2 = saru, 3 = majboot (lambai sauthi vadhu kaam ni)
export function passwordStrength(password) {
  if (!passwordRules(password).every((r) => r.ok)) return 0;
  const mixed = /\p{Ll}/u.test(password) && /\p{Lu}/u.test(password);
  const symbol = /[^\p{L}\d]/u.test(password);
  const points = (password.length >= 12 ? 1 : 0) + (password.length >= 16 ? 1 : 0) + (mixed ? 1 : 0) + (symbol ? 1 : 0);
  return points >= 3 ? 3 : points >= 1 ? 2 : 1;
}
