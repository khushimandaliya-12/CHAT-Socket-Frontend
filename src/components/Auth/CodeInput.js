import { useEffect, useState } from 'react';

const RESEND_SECONDS = 60;
const LENGTH = 6;

// Email ma aavelo 6 ank no code. Asal input EK j che (paste / phone nu auto-fill chale), pan dekhato nathi;
// upar 6 khana fakt ena ank batave che. + "Resend" (60 second pachhi j). onResend() = true hoy to ganatri fari sharu.
function CodeInput({ value, onChange, onResend, disabled }) {
  const [left, setLeft] = useState(RESEND_SECONDS);

  useEffect(() => {
    if (left <= 0) return undefined;
    const timer = setTimeout(() => setLeft(left - 1), 1000);
    return () => clearTimeout(timer);
  }, [left]);

  const resend = async () => {
    if (await onResend()) {
      onChange('');
      setLeft(RESEND_SECONDS);
    }
  };

  return (
    <div className="code-input">
      <div className={'code-boxes' + (value.length === LENGTH ? ' full' : '')}>
        <input
          value={value}
          onChange={(e) => onChange(e.target.value.replace(/\D/g, '').slice(0, LENGTH))}
          inputMode="numeric"
          autoComplete="one-time-code"
          pattern="\d{6}"
          title="6-digit code"
          aria-label="6-digit code"
          autoFocus
          required
        />
        {Array.from({ length: LENGTH }, (_, i) => (
          <span key={i} className={i === value.length ? 'next' : value[i] ? 'filled' : ''} aria-hidden="true">
            {value[i] && <b key={value[i]}>{value[i]}</b>}
          </span>
        ))}
      </div>
      <button type="button" onClick={resend} disabled={disabled || left > 0}>
        {left > 0 ? `Resend code in ${left}s` : 'Resend code'}
      </button>
    </div>
  );
}

export default CodeInput;
