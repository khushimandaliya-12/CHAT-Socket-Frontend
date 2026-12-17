// Phone nu keyboard khulu rakho: tap thi lakhvana box nu focus na jay, to keyboard bandh na thay.
// onMouseDown ma vaapro (browser focus e j vakhte badle che, click pachhi pan chale j).
export const keepFocus = (e) => e.preventDefault();

// Message ni yaadi par tap: fakt phone ma, nahi to computer par mouse thi lakhan pasand na thay.
// Button, link ke photo par tap hoy to kai nahi (popup / photo mate keyboard bandh thavu joie).
const onPhone = () => window.matchMedia?.('(pointer: coarse)').matches;
export const keepFocusOnPhone = (e) => {
  if (onPhone() && !e.target.closest('button, a, img, video, audio, input')) e.preventDefault();
};
