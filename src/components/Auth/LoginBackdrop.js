const BUBBLES = ['👋', '', '😂', '', '❤️', '', '🎉', ''];

// Login pachhal dhime dhime upar jata chat bubble. Khali = "typing..." na tran tapka. Fakt shobha (CSS: animations.css)
function LoginBackdrop() {
  return (
    <div className="login-bubbles" aria-hidden="true">
      {BUBBLES.map((emoji, i) => (
        <span key={i} className={emoji ? 'emoji' : 'dots'}>
          {emoji || (
            <>
              <i />
              <i />
              <i />
            </>
          )}
        </span>
      ))}
    </div>
  );
}

export default LoginBackdrop;
