(() => {
  'use strict';

  const form = document.getElementById('bookingForm');
  if (!form || form.dataset.bookingReady) return;
  form.dataset.bookingReady = 'true';

  const dateInput = form.querySelector('input[name="date"]');
  const submit = form.querySelector('button[type="submit"]');
  const status = form.querySelector('.form-status');
  const whatsapp = form.querySelector('#bookingWhatsapp');
  const csrf = form.querySelector('[name="csrfmiddlewaretoken"]');

  const clinicPhone = '918586912788';
  let busy = false;

  function setMinDate() {
    if (!dateInput) return;

    const now = new Date();
    const localDate = new Date(
      now.getTime() - now.getTimezoneOffset() * 60000
    );

    dateInput.min = localDate.toISOString().split('T')[0];
  }

  setMinDate();

  dateInput?.addEventListener('focus', setMinDate);

  function show(message, success) {
    status.textContent = message;
    status.style.color = success ? '#16803d' : '#b91c1c';
  }

  form.addEventListener('submit', async (event) => {

    event.preventDefault();

    if (busy) return;

    setMinDate();

    if (!form.reportValidity()) return;

    const data = Object.fromEntries(new FormData(form));

    delete data.csrfmiddlewaretoken;

    for (const name of Object.keys(data)) {
      data[name] = String(data[name]).trim();
    }

    if (!/^(?:\+?91)?[6-9]\d{9}$/.test(
      data.phone.replace(/[\s-]/g, '')
    )) {
      show('Please enter a valid 10-digit Indian mobile number.', false);
      return;
    }

    busy = true;
    submit.disabled = true;

    const oldLabel = submit.innerHTML;

    submit.textContent = 'Sending enquiry…';
    status.textContent = '';

    if (whatsapp) whatsapp.hidden = true;

    try {

      const response = await fetch(form.action, {
        method: 'POST',
        credentials: 'same-origin',

        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
          'X-CSRFToken': csrf?.value || ''
        },

        body: JSON.stringify(data)
      });

      const result = await response.json().catch(() => null);

      if (!response.ok || !result?.ok) {
        throw new Error(
          result?.error ||
          (response.status === 403
            ? 'Please refresh the page and try again.'
            : 'Could not submit your enquiry. Please try again.')
        );
      }

      show(
        'Enquiry received! Reference #' + result.id +
        '. The clinic team will contact you to confirm an appointment.',
        true
      );

      form.reset();
      setMinDate();

      if (whatsapp) {

        const message =
          'Hello Brain Clinic, I submitted an appointment enquiry. ' +
          'My reference number is #' + result.id +
          '. Please contact me to discuss the appointment.';

        whatsapp.href =
          'https://wa.me/' + clinicPhone +
          '?text=' + encodeURIComponent(message);

        whatsapp.hidden = false;
      }

    } catch (error) {

      show(
        error.message ||
        'Unable to send enquiry. Please check your connection.',
        false
      );

    } finally {

      busy = false;
      submit.disabled = false;
      submit.innerHTML = oldLabel;

    }

  });

})();