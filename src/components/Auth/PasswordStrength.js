import { passwordRules, passwordStrength } from '../../utils/password';

const LEVELS = ['Too weak', 'Fair', 'Good', 'Strong'];

// Navo password lakhta niche: majbooti ni patti ane niyam ni yaadi (✓ = puro thayo)
function PasswordStrength({ password }) {
  if (!password) return null;
  const level = passwordStrength(password);

  return (
    <div className={`password-strength level-${level}`} aria-live="polite">
      <div className="strength-bar">
        <span />
      </div>
      <b>{LEVELS[level]}</b>
      <ul>
        {passwordRules(password).map((r) => (
          <li key={r.label} className={r.ok ? 'ok' : ''}>
            {r.ok ? '✓' : '○'} {r.label}
          </li>
        ))}
      </ul>
    </div>
  );
}

export default PasswordStrength;
