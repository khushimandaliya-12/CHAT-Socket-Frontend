import { useState } from 'react';

// Password nu khanu + 👁 (batavo / chhupavo). Baki badha props sidha <input> ne jaay.
function PasswordInput(props) {
  const [visible, setVisible] = useState(false);
  const label = visible ? 'Hide password' : 'Show password';

  return (
    <div className="password-input">
      <input {...props} type={visible ? 'text' : 'password'} />
      <button type="button" onClick={() => setVisible(!visible)} title={label} aria-label={label}>
        {visible ? '🙈' : '👁'}
      </button>
    </div>
  );
}

export default PasswordInput;
