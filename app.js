const button = document.querySelector('#menu-toggle');
const nav = document.querySelector('#navigation');
const header = document.querySelector('.site-header');
const desktop = matchMedia('(min-width:851px)');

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
