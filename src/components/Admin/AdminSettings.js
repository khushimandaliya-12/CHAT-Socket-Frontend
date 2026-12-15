import { useEffect, useState } from 'react';
import useAdminFetch, { adminAction } from './useAdminFetch';

// ⚙️ App settings: navu registration chalu / bandh, max file size
function AdminSettings() {
  const { data, error, setData } = useAdminFetch('/admin/settings');
  const [maxMb, setMaxMb] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    if (data) setMaxMb(String(data.max_file_size_mb));
  }, [data]);

  const save = async (changes) => {
    const { data: res, error: err } = await adminAction('/admin/settings', 'PUT', changes);
    if (err) return setNotice(err);
    setData(res);
    setNotice('Saved ✓');
  };

  if (error) return <p className="form-error">{error}</p>;
  if (!data) return <p className="hint">Loading...</p>;

  return (
    <div className="admin-section">
      <div className="admin-section-head">
        <h2>Settings</h2>
      </div>

      <div className="admin-card setting-line">
        <div>
          <h3>New registrations</h3>
          <small className="hint">When off, nobody can create a new account. Existing users can still log in.</small>
        </div>
        <label className="switch">
          <input
            type="checkbox"
            checked={data.registration_open}
            onChange={(e) => save({ registration_open: e.target.checked })}
          />
          <span>{data.registration_open ? 'Open' : 'Closed'}</span>
        </label>
      </div>

      <form
        className="admin-card setting-line"
        onSubmit={(e) => {
          e.preventDefault();
          save({ max_file_size_mb: Number(maxMb) });
        }}
      >
        <div>
          <h3>Max file size</h3>
          <small className="hint">
            Biggest file a user can send (1 to {data.max_upload_limit_mb} MB, server limit in .env).
          </small>
        </div>
        <div className="admin-search">
          <input
            type="number"
            min={1}
            max={data.max_upload_limit_mb}
            value={maxMb}
            onChange={(e) => setMaxMb(e.target.value)}
          />
          <span className="hint">MB</span>
          <button type="submit" className="btn-primary" disabled={Number(maxMb) === data.max_file_size_mb}>
            Save
          </button>
        </div>
      </form>
      {notice && <p className="admin-notice">{notice}</p>}
    </div>
  );
}

export default AdminSettings;
