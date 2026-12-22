import { Component } from 'react';

// Screen banavta (render ma) koi pan bhool aave to React aakhu page khali kari de che.
// Aa "ErrorBoundary" e bhool pakde ane khali page ne badle karan + upay batave.
class ErrorBoundary extends Component {
  state = { error: null };

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    console.error('App crashed:', error, info.componentStack);
  }

  // Browser ma save thayela settings (login, theme, wallpaper...) kadhi ne fari sharu.
  // Message server par j che, e nathi jata.
  resetAndReload = () => {
    localStorage.clear();
    window.location.reload();
  };

  render() {
    const { error } = this.state;
    if (!error) return this.props.children;

    return (
      <div className="crash-screen" role="alert">
        <h2>Something went wrong</h2>
        <p>The app hit an error and could not show this screen.</p>
        <pre className="crash-detail">{String(error?.stack || error).split('\n').slice(0, 4).join('\n')}</pre>
        <div className="crash-actions">
          <button type="button" className="btn-primary" onClick={() => window.location.reload()}>
            Reload
          </button>
          <button type="button" className="btn-ghost" onClick={this.resetAndReload}>
            Clear saved settings &amp; reload (you will need to log in again)
          </button>
        </div>
      </div>
    );
  }
}

export default ErrorBoundary;
