(() => {
const menuButton = document.querySelector('.menu-toggle');
const navigation = document.querySelector('.nav');
function setMenu(isOpen) {
  if (!navigation || !menuButton) return;
  navigation.classList.toggle('open', isOpen);
  menuButton.setAttribute('aria-expanded', isOpen);
  menuButton.setAttribute('aria-label', isOpen ? 'Close menu' : 'Open menu');
  menuButton.textContent = isOpen ? '✕' : '☰';
}
if (menuButton && navigation) menuButton.onclick = () => setMenu(!navigation.classList.contains('open'));
document.querySelectorAll('.nav a').forEach(link => link.addEventListener('click', () => setMenu(false)));
window.addEventListener('keydown', event => { if (event.key === 'Escape') setMenu(false); });
})();
