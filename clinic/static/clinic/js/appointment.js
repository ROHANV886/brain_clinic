(() => {
const dateInput = document.querySelector('#dateInput') || document.querySelector('input[name="date"]');
const today = new Date();
if (dateInput) {
  const localDate = new Date(today - today.getTimezoneOffset() * 60000);
  dateInput.min = localDate.toISOString().split('T')[0];
}
// WhatsApp and API submission not yet implemented.
})();
