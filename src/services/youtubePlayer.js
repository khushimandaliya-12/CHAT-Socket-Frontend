// YouTube nu official player API. Pehli vaar joie tyare j load thay (chat dhimi na pade).
let loading = null;

function loadApi() {
  if (window.YT?.Player) return Promise.resolve(window.YT);
  loading ??= new Promise((resolve, reject) => {
    window.onYouTubeIframeAPIReady = () => resolve(window.YT);
    const script = document.createElement('script');
    script.src = 'https://www.youtube.com/iframe_api';
    script.onerror = () => {
      loading = null; // fari prayatna thai shake
      script.remove();
      reject(new Error("Can't load YouTube. Check your internet connection"));
    };
    document.head.append(script);
  });
  return loading;
}

// box ni andar player banavo. iframe jate banaviye: YouTube ne "kai site par chale che" (referrer) joie,
// nahi to video chalva na de, ane backend ni suraksha policy e mool rite chhupave che.
export async function createPlayer(box, videoId, events) {
  const YT = await loadApi();
  const params = new URLSearchParams({ enablejsapi: 1, origin: window.location.origin, playsinline: 1, rel: 0 });
  const iframe = document.createElement('iframe');
  iframe.referrerPolicy = 'strict-origin-when-cross-origin';
  iframe.allow = 'autoplay; encrypted-media; fullscreen; picture-in-picture';
  iframe.allowFullscreen = true;
  iframe.title = 'YouTube video';
  iframe.src = `https://www.youtube.com/embed/${videoId}?${params}`;
  box.replaceChildren(iframe);
  return new YT.Player(iframe, { events });
}
