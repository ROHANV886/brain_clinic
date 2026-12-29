// === REAL DJANGO ENQUIRY API ===
const getCookie = (name) => {
  const m = document.cookie.match('(^|;)\\s*' + name + '\\s*=\\s*([^;]+)');
  return m ? decodeURIComponent(m.pop()) : '';
};

const form = document.getElementById('bookingForm');
const st = document.querySelector('.form-status');

if (form) {
  form.onsubmit = async (e) => {
    e.preventDefault();
    const f = new FormData(form);
    const ph = String(f.get('phone') || '').trim();
    const d = ph.replace(/\D/g, '');

    if (!/^[0-9+\s-]+$/.test(ph) || d.length < 10 || d.length > 13) {
      st.textContent = 'Please enter a valid phone number.';
      st.style.color = '#b3261e';
      form.elements.phone.focus();
      return;
    }

    const payload = {
      parent: f.get('parent'),
      patient: f.get('patient') || '',
      phone: ph,
      service: f.get('service') || '',
      date: f.get('date') || '',
      message: f.get('message') || ''
    };

    try {
      const res = await fetch('/api/enquiry/', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-CSRFToken': getCookie('csrftoken') || f.get('csrfmiddlewaretoken')
        },
        body: JSON.stringify(payload)
      });

      const data = await res.json();
      if (!res.ok) {
        st.style.color = '#b3261e';
        st.textContent = data.error || 'Failed to save enquiry. Please try again.';
        return;
      }

      const L = [
        'Hello Brain Clinic, I would like to enquire about an appointment.',
        'Parent / Guardian: ' + payload.parent,
        'Child / Patient: ' + (payload.patient || 'Not provided'),
        'Phone: ' + payload.phone,
        'Service: ' + payload.service,
        'Preferred date: ' + (payload.date || 'Flexible'),
        'Message: ' + (payload.message || 'Not provided')
      ];
      const u = 'https://wa.me/918586912788?text=' + encodeURIComponent(L.join('\n'));
      st.style.color = '';
      st.replaceChildren(
        'Enquiry saved! ',
        Object.assign(document.createElement('a'), {
          href: u,
          target: '_blank',
          rel: 'noopener',
          textContent: 'Open WhatsApp ↗'
        })
      );
      form.reset();
    } catch (err) {
      st.style.color = '#b3261e';
      st.textContent = 'Network error. Please try again.';
    }
  };
}