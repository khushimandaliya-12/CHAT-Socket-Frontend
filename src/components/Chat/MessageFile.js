import { fileIcon, fileKind, fileUrl, formatSize } from '../../utils/file';
import VoicePlayer from './VoicePlayer';

// Message ni andar ni file:
//   photo -> nani photo (click karo to moti khule)
//   video / audio -> chat ma j play thay (voice message ma speed pan)
//   biji file -> icon + naam + size, click karo to download
function MessageFile({ message, onOpenImage }) {
  const { file_url, file_name, file_type, file_size } = message;
  if (!file_url) return null;
  const url = fileUrl(file_url);

  switch (fileKind(file_type)) {
    case 'image':
      return (
        <button type="button" className="msg-image-btn" onClick={() => onOpenImage(message)}>
          <img className="msg-image" src={url} alt={file_name} loading="lazy" />
        </button>
      );
    case 'video':
      return <video className="msg-video" src={url} controls preload="metadata" />;
    case 'audio':
      if (file_name?.startsWith('voice-')) return <VoicePlayer src={url} />;
      return <audio className="msg-audio" src={url} controls preload="metadata" />;
    default:
      return (
        <a className="msg-file" href={url} target="_blank" rel="noreferrer" download={file_name}>
          <span className="msg-file-icon">{fileIcon(file_name, file_type)}</span>
          <span className="msg-file-info">
            <b>{file_name}</b>
            <small>{formatSize(file_size)}</small>
          </span>
          <span className="msg-file-download">⬇</span>
        </a>
      );
  }
}

export default MessageFile;
