const button = document.querySelector('#menu-toggle');
const nav = document.querySelector('#navigation');
const header = document.querySelector('.site-header');
const desktop = matchMedia('(min-width:901px)');

function isOpen() {
  return button.getAttribute('aria-expanded') === 'true';
}
function setMenu(open) {
  button.setAttribute('aria-expanded', String(open));
  nav.classList.toggle('open', open);
}
function closeMenu() {
  setMenu(false);
}

button.addEventListener('click', () => setMenu(!isOpen()));
nav.querySelectorAll('a').forEach(link => {
  link.addEventListener('click', event => {
    if (!isOpen() || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    closeMenu();
    const target = document.getElementById(link.hash.slice(1));
    target?.focus({preventScroll:true});
  });
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && isOpen()) {
    closeMenu();
    button.focus();
  }
});
document.addEventListener('click', event => {
  if (isOpen() && !header.contains(event.target)) closeMenu();
});
document.addEventListener('focusin', event => {
  if (isOpen() && !header.contains(event.target)) closeMenu();
});
desktop.addEventListener('change', () => {
  if (isOpen()) closeMenu();
});

// Mouse-wheel inertia: leave trackpads, touch, keyboard, and reduced-motion users native.
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const precise = matchMedia('(pointer: fine)');
let frame = 0, destination = 0, current = 0;
function cancelInertia() {
  if (frame) cancelAnimationFrame(frame);
  frame = 0;
  document.documentElement.style.scrollBehavior = '';
}
function tick() {
  current += (destination - current) * .14;
  if (Math.abs(destination - current) < .7) {
    window.scrollTo(0, destination);
    cancelInertia();
    return;
  }
  window.scrollTo(0, current);
  frame = requestAnimationFrame(tick);
}
window.addEventListener('wheel', event => {
  if (motion.matches || !precise.matches || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey ||
      Math.abs(event.deltaX) > 0 || !event.cancelable || event.target.closest?.('nav.open, input, textarea, select, [contenteditable]')) {
    cancelInertia(); return;
  }
  // Discrete mouse wheels commonly use line mode or large integer increments.
  const mouse = event.deltaMode === 1 || (event.deltaMode === 0 && Number.isInteger(event.deltaY) && Math.abs(event.deltaY) >= 80);
  if (!mouse) { cancelInertia(); return; }
  event.preventDefault();
  if (!frame) { current = window.scrollY; destination = current; document.documentElement.style.scrollBehavior = 'auto'; }
  const delta = event.deltaMode === 1 ? event.deltaY * 38 : event.deltaY;
  destination = Math.max(0, Math.min(document.documentElement.scrollHeight - window.innerHeight, destination + delta));
  if (!frame) frame = requestAnimationFrame(tick);
}, {passive:false});
['keydown','touchstart','pointerdown','hashchange','resize'].forEach(name => window.addEventListener(name, cancelInertia, {passive:true}));
motion.addEventListener('change', cancelInertia);
