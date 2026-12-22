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

// Editorial motion: one-time, lightweight reveals; content stays visible without JavaScript.
const revealGroups = [
  ['.service-intro',0], ['.service-list details',85],
  ['.about-head',0], ['.about-image',0], ['.about-copy',90],
  ['.section-head',0], ['.project',90],
  ['.process-title',0], ['.steps li',70],
  ['.contact-copy',0], ['.contacts > div',70]
];
let revealObserver;
const running = new Map();
const ease = 'cubic-bezier(.22,1,.36,1)';
function animateIn(element, delay = 0, distance = 18) {
  if (motion.matches || !element.animate || element.contains(document.activeElement)) return;
  const animation = element.animate(
    [{opacity:.42, transform:`translateY(${distance}px)`}, {opacity:1, transform:'translateY(0)'}],
    {duration:720, delay, easing:ease, fill:'backwards'}
  );
  running.set(element, animation);
  const cleanup = () => { if (running.get(element) === animation) running.delete(element); };
  animation.addEventListener('finish', cleanup, {once:true});
  animation.addEventListener('cancel', cleanup, {once:true});
}
function stopReveals() {
  revealObserver?.disconnect();
  for (const animation of running.values()) animation.cancel();
  running.clear();
}
function initReveals() {
  stopReveals();
  if (motion.matches || !('IntersectionObserver' in window)) return;
  const targets = new Map();
  revealGroups.forEach(([selector, stagger]) => {
    document.querySelectorAll(selector).forEach((element,i) => targets.set(element, Math.min(i * stagger,160)));
  });
  const compact = matchMedia('(max-width:650px)').matches;
  revealObserver = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      revealObserver.unobserve(entry.target);
      entry.target.dataset.motionSeen = 'true';
      // Don't replay when revisiting or arriving from the bottom of the page.
      if (entry.boundingClientRect.top >= header.offsetHeight) {
        animateIn(entry.target, compact ? 0 : targets.get(entry.target), compact ? 12 : 22);
      }
    }
  }, {rootMargin:'0px 0px -5% 0px',threshold:0});
  for (const element of targets.keys()) {
    if (element.getBoundingClientRect().top > innerHeight - 12 && !element.dataset.motionSeen) {
      revealObserver.observe(element);
    }
  }
  if (!location.hash && scrollY < 20 && !document.documentElement.dataset.introSeen) {
    document.documentElement.dataset.introSeen = 'true';
    animateIn(document.querySelector('.hero-top'),0,10);
    animateIn(document.querySelector('.hero-heading'),70,16);
    animateIn(document.querySelector('.hero-figure'),130,14);
  }
}
// Never leave a focused keyboard control visually in transition.
document.addEventListener('focusin', event => {
  for (const [element,animation] of running) if (element.contains(event.target)) animation.cancel();
});
motion.addEventListener('change', initReveals);
initReveals();

// A small reading-progress line and contextual navigation, without scroll locking.
const navLinks = [...nav.querySelectorAll('a[href^="#"]')];
const sections = navLinks.map(link => document.querySelector(link.hash));
let navigationFrame = 0;
let currentSection = -2;
function updateNavigation() {
  navigationFrame = 0;
  const limit = document.documentElement.scrollHeight - innerHeight;
  header.style.setProperty('--reading-progress', String(limit > 0 ? Math.max(0,Math.min(1,scrollY / limit)) : 0));
  const marker = header.offsetHeight + Math.min(innerHeight * .28, 220);
  let active = -1;
  sections.forEach((section,index) => {
    if (section && section.getBoundingClientRect().top <= marker) active = index;
  });
  // The process section belongs to the journey between portfolio and contact.
  if (active !== currentSection) {
    navLinks.forEach((link,index) => {
      if (index === active) link.setAttribute('aria-current','location');
      else link.removeAttribute('aria-current');
    });
    currentSection = active;
  }
}
function queueNavigation() {
  if (!navigationFrame) navigationFrame = requestAnimationFrame(updateNavigation);
}
window.addEventListener('scroll',queueNavigation,{passive:true});
window.addEventListener('resize',queueNavigation,{passive:true});
window.addEventListener('load',queueNavigation,{once:true});
document.fonts?.ready.then(queueNavigation);
document.querySelectorAll('.service-list details').forEach(detail => detail.addEventListener('toggle',queueNavigation));
updateNavigation();
