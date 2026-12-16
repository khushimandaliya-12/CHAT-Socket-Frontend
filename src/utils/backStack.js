// ======================================================================
//  Phone nu "back" (swipe ke button): app bandh karva ne badle chhelle khulelu bandh karo.
//
//  layers = atyare khulela screen / popup, khulya e kram ma (chhello = sauthi upar).
//  Dar khulela mate browser history ma ek pagathiyu. Back thay -> ek pagathiyu ghate -> upar nu bandh.
//  Button (✕ / ←) thi bandh karo to vadharanu pagathiyu jate kadhi nakhiye.
// ======================================================================
const layers = []; // [{ close }]
const stepsNow = () => window.history.state?.backSteps || 0;

let steps = stepsNow(); // history ma aapna ketla pagathiya (refresh pachhi pan rahe che)
let removing = false; // history.go() chalu che, popstate ni raah
let queued = false;

function sync() {
  queued = false;
  if (removing) return; // popstate aavshe tyare fari
  if (steps > layers.length) {
    removing = true;
    window.history.go(layers.length - steps);
  }
  while (steps < layers.length) {
    steps += 1;
    window.history.pushState({ ...window.history.state, backSteps: steps }, '');
  }
}

// Ek sathe ek bandh + biju khule to history ne be vaar na adakvu
function queueSync() {
  if (queued) return;
  queued = true;
  setTimeout(sync, 0);
}

window.addEventListener('popstate', () => {
  const before = steps;
  steps = stepsNow();
  if (removing) {
    removing = false;
  } else if (steps < before) {
    layers.slice(steps - before).reverse().forEach((layer) => layer.close());
  }
  queueSync(); // bandh na thayu hoy (jem ke call chalu) ke "forward" dabavyu hoy to pacho mel besado
});

queueSync(); // refresh pachhi juna pagathiya saaf

// atBottom = sauthi niche: bija badha bandh thai jay pachhi j eno varo
export function openLayer(layer, { atBottom = false } = {}) {
  if (atBottom) layers.unshift(layer);
  else layers.push(layer);
  queueSync();
  return () => {
    layers.splice(layers.indexOf(layer), 1);
    queueSync();
  };
}
