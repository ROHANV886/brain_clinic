(() => {
const themeButton = document.querySelector('.theme-btn');
const rootElement = document.documentElement;
const darkMode = matchMedia('(prefers-color-scheme: dark)');
let savedTheme = null;
try { savedTheme = localStorage.getItem('bc-theme'); } catch (error) {}
if (savedTheme) rootElement.dataset.theme = savedTheme;
function currentTheme() { return rootElement.dataset.theme || (darkMode.matches ? 'dark' : 'light'); }
function updateThemeIcon() { if (themeButton) themeButton.textContent = currentTheme() === 'dark' ? '☀️' : '🌙'; }
updateThemeIcon();
if (themeButton) themeButton.onclick = () => {
  const newTheme = currentTheme() === 'dark' ? 'light' : 'dark';
  rootElement.dataset.theme = newTheme;
  try { localStorage.setItem('bc-theme', newTheme); } catch (error) {}
  updateThemeIcon();
};
})();
