import { useEffect } from 'react';

const MIN_KEYBOARD = 150; // aatla px thi vadhu dhankay to j keyboard gano (Safari ni patti nahi)

// iPhone (Safari) keyboard khule tyare page nanu nathi kartu, fakt upar khasede che -> header bahar jay.
// Etle kharekhar dekhato bhag mapi ne <html> par muko; CSS (.keyboard-open .chat-app) app ne e j bhag ma rakhe.
// Android ma browser pote page nanu kare che (index.html: interactive-widget), tya aa kai kartu nathi.
export default function useKeyboardView() {
  useEffect(() => {
    const view = window.visualViewport;
    if (!view) return undefined;
    const root = document.documentElement;

    const reset = () => {
      root.classList.remove('keyboard-open');
      root.style.removeProperty('--view-top');
      root.style.removeProperty('--view-height');
    };
    const update = () => {
      const zoomed = Math.abs(view.scale - 1) > 0.01; // be aangli thi zoom = keyboard nahi
      if (zoomed || root.clientHeight - view.height < MIN_KEYBOARD) return reset();
      root.style.setProperty('--view-top', `${view.offsetTop}px`);
      root.style.setProperty('--view-height', `${view.height}px`);
      root.classList.add('keyboard-open');
    };

    update();
    view.addEventListener('resize', update);
    view.addEventListener('scroll', update);
    return () => {
      view.removeEventListener('resize', update);
      view.removeEventListener('scroll', update);
      reset();
    };
  }, []);
}
