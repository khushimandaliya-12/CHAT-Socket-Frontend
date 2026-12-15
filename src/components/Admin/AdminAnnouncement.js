import { useState } from 'react';
import useAdminFetch, { adminAction } from './useAdminFetch';

// 📢 Announcement: badha users ni screen par upar patti (navi muko etle juni jaay)
function AdminAnnouncement() {
  const { data: current, reload } = useAdminFetch('/messages/announcement');
  const [text, setText] = useState('');
  const [level, setLevel] = useState('info');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const run = async (path, method, body) => {
    setSaving(true);
    const { error: err } = await adminAction(path, method, body);
    setSaving(false);
    setError(err || '');
    if (!err) {
      setText('');
      reload();
    }
  };

  return (
    <div className="admin-section">
      <div className="admin-section-head">
        <h2>Announcement</h2>
      </div>

      <div className="admin-card">
        <h3>Now showing to everyone</h3>
        {current ? (
          <>
            <div className={'announce-bar preview ' + current.level}>
              {current.level === 'warning' ? '⚠️' : '📢'} {current.text}
            </div>
            <div className="admin-actions">
              <button
                type="button"
                className="danger"
                disabled={saving}
                onClick={() => run('/admin/announcement', 'DELETE')}
              >
                Remove announcement
              </button>
            </div>
          </>
        ) : (
          <p className="hint">No announcement right now.</p>
        )}
      </div>

      <form
        className="admin-card"
        onSubmit={(e) => {
          e.preventDefault();
          run('/admin/announcement', 'POST', { text, level });
        }}
      >
        <h3>New announcement</h3>
        <label className="field">
          Message ({text.length}/300)
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            maxLength={300}
            placeholder="e.g. Server will be down tonight at 10 PM for 15 minutes"
          />
        </label>
        <div className="schedule-quick">
          <button type="button" className={level === 'info' ? 'on' : ''} onClick={() => setLevel('info')}>
            📢 Info
          </button>
          <button type="button" className={level === 'warning' ? 'on' : ''} onClick={() => setLevel('warning')}>
            ⚠️ Warning
          </button>
        </div>
        {text.trim() && (
          <div className={'announce-bar preview ' + level}>
            {level === 'warning' ? '⚠️' : '📢'} {text}
          </div>
        )}
        {error && <small className="form-error">{error}</small>}
        <div className="modal-actions">
          <button type="submit" className="btn-primary" disabled={saving || !text.trim()}>
            {saving ? 'Sending...' : 'Show to everyone'}
          </button>
        </div>
      </form>
    </div>
  );
}

export default AdminAnnouncement;
