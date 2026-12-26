const ID = /^[\w-]{11}$/;

// YouTube ni koi pan link mathi video id: watch?v=, youtu.be/, shorts/, live/, embed/. Na male to null.
export function youtubeId(text) {
  const value = text.trim();
  let url;
  try {
    url = new URL(/^https?:\/\//i.test(value) ? value : `https://${value}`);
  } catch {
    return null;
  }
  const host = url.hostname.toLowerCase().replace(/^(www|m|music)\./, '');
  const parts = url.pathname.split('/').filter(Boolean);
  let id = null;
  if (host === 'youtu.be') id = parts[0];
  else if (host === 'youtube.com' || host === 'youtube-nocookie.com') {
    id = ['shorts', 'live', 'embed'].includes(parts[0]) ? parts[1] : url.searchParams.get('v');
  }
  return ID.test(id || '') ? id : null;
}
