(() => {
const progress = document.querySelector('.prog');
if (progress) window.addEventListener('scroll', () => {
  const root = document.documentElement;
  const total = root.scrollHeight - root.clientHeight;
  progress.style.width = total > 0 ? root.scrollTop / total * 100 + '%' : '0%';
}, {passive:true});
})();
