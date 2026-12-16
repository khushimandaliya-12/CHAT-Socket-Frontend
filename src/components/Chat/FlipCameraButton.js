import { FlipCameraIcon } from './Icons';

// Aagal no <-> pachhal no camera (camera = hooks/useCameraSwitch). Ek j camera hoy to button nahi.
function FlipCameraButton({ camera }) {
  if (!camera.canSwitch) return null;
  const title = camera.facing === 'user' ? 'Use back camera' : 'Use front camera';
  return (
    <button type="button" className="call-btn" onClick={camera.switchCamera} disabled={camera.switching} title={title}>
      <FlipCameraIcon />
      <small>Flip</small>
    </button>
  );
}

export default FlipCameraButton;
