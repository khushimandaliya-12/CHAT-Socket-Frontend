import { useState } from 'react';
import useWatchSync from '../../hooks/useWatchSync';
import { youtubeId } from '../../utils/youtube';

// 📺 Link muko -> banne ma video. Play / pause / aagal-pachal YouTube na potana button thi.
function WatchTogether({ video, me, disabled, onNotice }) {
  const { boxRef, videoId, needsTap, changeVideo } = useWatchSync({ video, me, onError: onNotice });
  const [link, setLink] = useState('');
  const [error, setError] = useState('');

  const submit = (e) => {
    e.preventDefault();
    const id = youtubeId(link);
    if (!id) return setError('Paste a YouTube video link');
    setError('');
    setLink('');
    changeVideo(id);
  };

  return (
    <div className="together-body watch">
      <div className="watch-player">
        <div ref={boxRef} className="watch-frame" />
        {!videoId && <p>Paste a YouTube link below. It will start for both of you.</p>}
      </div>
      {needsTap && (
        <p className="watch-hint" role="status">
          ▶ Tap play on the video to catch up
        </p>
      )}
      <form className="watch-form" onSubmit={submit}>
        <input
          value={link}
          onChange={(e) => setLink(e.target.value)}
          placeholder={videoId ? 'Paste another YouTube link' : 'Paste a YouTube link'}
          aria-label="YouTube link"
          inputMode="url"
          autoComplete="off"
        />
        <button type="submit" className="btn-primary" disabled={!link.trim() || disabled}>
          {videoId ? 'Change' : 'Play'}
        </button>
      </form>
      {error && <small className="form-error">{error}</small>}
    </div>
  );
}

export default WatchTogether;
