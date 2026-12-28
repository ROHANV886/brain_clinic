(() => {
document.addEventListener('click', event => {
  const link = event.target.closest('[data-service]');
  if (!link) return;
  const serviceSelect = document.querySelector('select[name="service"]');
  if (serviceSelect) serviceSelect.value = link.dataset.service;
});
const therapyButtons = document.querySelectorAll('.chips button');
therapyButtons.forEach(button => {
  button.onclick = () => {
    therapyButtons.forEach(item => item.setAttribute('aria-pressed', item === button));
    const service = button.dataset.s;
    const output = document.querySelector('.finder-out');
    if (!output) return;
    const serviceName = document.createElement('b');
    serviceName.textContent = service;
    const appointmentLink = document.createElement('a');
    appointmentLink.href = '#appointment';
    appointmentLink.textContent = 'Ask about this ↗';
    appointmentLink.dataset.service = service;
    const note = document.createElement('small');
    note.textContent = 'Only an assessment can confirm what’s right for your child.';
    output.replaceChildren('A good place to start: ', serviceName, '. ', appointmentLink, document.createElement('br'), note);
  };
});
})();
