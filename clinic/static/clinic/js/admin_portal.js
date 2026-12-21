// === ADMIN PORTAL LOGIC (CONNECTED TO REAL DJANGO API) ===
(() => {
  const root = document.getElementById('admin');
  if (!root) return;

  const side = document.getElementById('adSide');
  const topBar = document.getElementById('adTop');
  const body = document.getElementById('adBody');


  const getCookie = (name) => {
    const m = document.cookie.match('(^|;)\\s*' + name + '\\s*=\\s*([^;]+)');
    return m ? decodeURIComponent(m.pop()) : '';
  };

  let authed = false;
  let activeTab = 'dashboard';
  let searchQ = '';
  let store = { patients: [], appointments: [], payments: [], enquiries: [], therapists: [] };

  const tabs = [
    { id: 'dashboard', label: 'Dashboard', icon: '📊' },
    { id: 'patients', label: 'Patients', icon: '👶' },
    { id: 'appointments', label: 'Appointments', icon: '📅' },
    { id: 'payments', label: 'Payments', icon: '💳' },
    { id: 'enquiries', label: 'Enquiries', icon: '📥' },
    { id: 'therapists', label: 'Team', icon: '👥' }
  ];

  const toast = (msg) => {
    const t = document.createElement('div');
    t.className = 'ad-toast';
    t.textContent = msg;
    document.body.appendChild(t);
    setTimeout(() => t.remove(), 2600);
  };

  const loadData = async () => {
    try {
      const res = await fetch('/api/data/');
      if (res.status === 401 || res.status === 403) {
        authed = false;
        render();
        return;
      }
      if (!res.ok) throw new Error('Failed to load');
      store = await res.json();
      authed = true;
      render();
    } catch (e) {
      toast('Error loading clinic data');
      render();
    }
  };

  const saveItem = async (modelName, payload) => {
    const res = await fetch(`/api/${modelName}/save/`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-CSRFToken': getCookie('csrftoken')
      },
      body: JSON.stringify(payload)
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      toast(err.error || 'Failed to save');
      return false;
    }
    await loadData();
    return true;
  };

  const deleteItem = async (modelName, id) => {
    if (!confirm('Delete this record?')) return;
    const res = await fetch(`/api/${modelName}/${id}/delete/`, {
      method: 'DELETE',
      headers: { 'X-CSRFToken': getCookie('csrftoken') }
    });
    if (res.ok) {
      toast('Deleted successfully');
      await loadData();
    } else {
      toast('Failed to delete');
    }
  };

  const openModal = () => {
    root.hidden = false;
    document.body.style.overflow = 'hidden';
    loadData();
  };

  const closeModal = () => {
    root.hidden = true;
    document.body.style.overflow = '';
    if (location.hash === '#admin') history.replaceState(null, '', ' ');
  };

  const checkHash = () => {
    if (location.hash === '#admin') openModal();
  };

  const renderLogin = () => {
    root.classList.remove('authed');
    body.innerHTML = `
      <form class="ad-login" id="adLoginForm">
        <h2>Staff Sign In</h2>
        <small>Brain Clinic Admin Portal</small>
        <input name="username" placeholder="Username" required autocomplete="username">
        <input name="password" type="password" placeholder="Password" required autocomplete="current-password">
        <div class="ad-err" id="adLoginErr"></div>
        <button class="ad-b p" type="submit">Sign In →</button>
        <button class="ad-b" type="button" id="adLoginCancel">Back to Website</button>
      </form>
    `;
    document.getElementById('adLoginCancel').onclick = closeModal;
    document.getElementById('adLoginForm').onsubmit = async (e) => {
      e.preventDefault();
      const errEl = document.getElementById('adLoginErr');
      const f = new FormData(e.target);
      errEl.textContent = '';

      try {
        const res = await fetch('/api/login/', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-CSRFToken': getCookie('csrftoken')
          },
          body: JSON.stringify({
            username: f.get('username'),
            password: f.get('password')
          })
        });
        if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          errEl.textContent = data.error || 'Invalid credentials.';
          return;
        }
        await loadData();
      } catch (err) {
        errEl.textContent = 'Network error. Please try again.';
      }
    };
  };

  const renderShell = () => {
    root.classList.add('authed');
    const newEnq = (store.enquiries || []).filter(e => e.status === 'New').length;

    side.innerHTML = `
      <div class="ad-brand">
        <div class="ad-brand-mark">BC</div>
        <div><b>Brain Clinic</b><small>Admin Panel</small></div>
      </div>
      <div class="ad-sec">Menu</div>
      <nav>
        ${tabs.map(t => `
          <button class="ad-n" data-tab="${t.id}" aria-pressed="${activeTab === t.id}">
            <span>${t.icon}</span> ${t.label}
            ${t.id === 'enquiries' && newEnq ? `<span class="bd">${newEnq}</span>` : ''}
          </button>
        `).join('')}
      </nav>
      <div class="ad-side-foot">
        <button class="ad-n" id="adLogout">🚪 Sign Out</button>
        <button class="ad-n" id="adClose">← Back to Site</button>
      </div>
    `;

    side.querySelectorAll('[data-tab]').forEach(btn => {
      btn.onclick = () => {
        activeTab = btn.dataset.tab;
        searchQ = '';
        render();
      };
    });

    document.getElementById('adLogout').onclick = async () => {
      await fetch('/api/logout/', {
        method: 'POST',
        headers: { 'X-CSRFToken': getCookie('csrftoken') }
      });
      authed = false;
      render();
    };
    document.getElementById('adClose').onclick = closeModal;

    topBar.innerHTML = `
      <div class="ad-top">
        <div class="ad-sr">
          <span>🔍</span>
          <input id="adSearch" placeholder="Search ${activeTab}..." value="${searchQ}">
        </div>
        <div class="ad-act">
          <button class="ad-b p" id="adAddBtn" ${!['patients','payments','appointments'].includes(activeTab) ? 'hidden' : ''}>+ Add New</button>
        </div>
      </div>
    `;

    const sInput = document.getElementById('adSearch');
    if (sInput) {
      sInput.oninput = (e) => {
        searchQ = e.target.value.toLowerCase();
        renderContent();
      };
    }
    const addBtn = document.getElementById('adAddBtn');
    if (addBtn) addBtn.onclick = () => openAddDialog(activeTab);
  };

  const renderContent = () => {
    const q = searchQ.trim();
    const patients = store.patients || [];
    const appointments = store.appointments || [];
    const payments = store.payments || [];
    const enquiries = store.enquiries || [];
    const therapists = store.therapists || [];

    if (activeTab === 'dashboard') {
      const totalRev = payments.reduce((s, p) => s + (+p.amount || 0), 0);
      const completed = appointments.filter(a => a.status === 'Completed').length;
      const newEnq = enquiries.filter(e => e.status === 'New').length;

      body.innerHTML = `
        <div class="ad-h"><div><div class="ad-crumb">Overview</div><h2>Dashboard</h2></div></div>
        <div class="ad-cards">
          <div class="ad-card"><div class="lbl">Total Patients</div><b>${patients.length}</b><small>Active records</small></div>
          <div class="ad-card"><div class="lbl">Completed Sessions</div><b>${completed}</b><small>Across all therapies</small></div>
          <div class="ad-card"><div class="lbl">Revenue Collected</div><b>₹${totalRev.toLocaleString('en-IN')}</b><small>Total recorded</small></div>
          <div class="ad-card"><div class="lbl">New Enquiries</div><b>${newEnq}</b><small>Pending follow-up</small></div>
        </div>
        <div class="ad-grid">
          <div class="ad-pn">
            <h3>Recent Enquiries</h3>
            ${enquiries.slice(0, 5).map(e => `
              <div class="ad-li">
                <div><b>${e.parent} (${e.child || 'N/A'})</b><small>${e.service || ''} · ${e.phone}</small></div>
                <span class="ad-tag">${e.status}</span>
              </div>
            `).join('') || '<p class="ad-empty">No enquiries yet.</p>'}
          </div>
          <div class="ad-pn">
            <h3>Upcoming Sessions</h3>
            ${appointments.filter(a => a.status === 'Scheduled').slice(0, 5).map(a => `
              <div class="ad-li">
                <div><b>${a.patient}</b><small>${a.date} at ${a.time || ''} · ${a.therapy || ''}</small></div>
                <span class="ad-tag">${a.status}</span>
              </div>
            `).join('') || '<p class="ad-empty">No upcoming sessions.</p>'}
          </div>
        </div>
      `;
      return;
    }

    if (activeTab === 'patients') {
      const list = patients.filter(p => !q || (p.name || '').toLowerCase().includes(q) || (p.parent || '').toLowerCase().includes(q) || (p.phone || '').includes(q));
      body.innerHTML = `
        <div class="ad-h"><div><h2>Patients</h2><small>${list.length} records</small></div></div>
        <div class="ad-wrap"><table>
          <thead><tr><th>Patient</th><th>Parent</th><th>Phone</th><th>Therapy</th><th>Fee/Session</th><th>Action</th></tr></thead>
          <tbody>${list.map(p => `
            <tr>
              <td><b>${p.name}</b><br><small>${p.age || ''}</small></td>
              <td>${p.parent || ''}</td>
              <td>${p.phone || ''}</td>
              <td>${p.therapy || ''}</td>
              <td>₹${p.fee || 0}</td>
              <td><button class="ad-b sm d" data-del="patients" data-id="${p.id}">Delete</button></td>
            </tr>
          `).join('') || '<tr><td colspan="6" class="ad-empty">No patients found.</td></tr>'}</tbody>
        </table></div>
      `;
    } else if (activeTab === 'appointments') {
      const list = appointments.filter(a => !q || (a.patient || '').toLowerCase().includes(q) || (a.therapy || '').toLowerCase().includes(q) || (a.status || '').toLowerCase().includes(q));
      body.innerHTML = `
        <div class="ad-h"><div><h2>Appointments</h2><small>${list.length} sessions</small></div></div>
        <div class="ad-wrap"><table>
          <thead><tr><th>Date & Time</th><th>Patient</th><th>Therapy</th><th>Therapist</th><th>Status</th><th>Action</th></tr></thead>
          <tbody>${list.map(a => `
            <tr>
              <td><b>${a.date}</b><br><small>${a.time || ''}</small></td>
              <td>${a.patient}</td>
              <td>${a.therapy || ''}</td>
              <td>${a.therapist || ''}</td>
              <td><select data-appointment-status="${a.id}">${['Scheduled','Completed','Cancelled','No-show'].map(st => `<option ${a.status === st ? 'selected' : ''}>${st}</option>`).join('')}</select></td>
              <td><button class="ad-b sm d" data-del="appointments" data-id="${a.id}">Delete</button></td>
            </tr>
          `).join('') || '<tr><td colspan="6" class="ad-empty">No appointments found.</td></tr>'}</tbody>
        </table></div>
      `;
    } else if (activeTab === 'payments') {
      const list = payments.filter(p => !q || (p.patient || '').toLowerCase().includes(q) || (p.mode || '').toLowerCase().includes(q));
      body.innerHTML = `
        <div class="ad-h"><div><h2>Payments</h2><small>${list.length} transactions</small></div></div>
        <div class="ad-wrap"><table>
          <thead><tr><th>Date</th><th>Patient</th><th>For</th><th>Mode</th><th>Amount</th><th>Action</th></tr></thead>
          <tbody>${list.map(p => `
            <tr>
              <td>${p.date}</td>
              <td><b>${p.patient}</b></td>
              <td>${p.for || ''}</td>
              <td>${p.mode || ''}</td>
              <td><b>₹${p.amount}</b></td>
              <td><button class="ad-b sm d" data-del="payments" data-id="${p.id}">Delete</button></td>
            </tr>
          `).join('') || '<tr><td colspan="6" class="ad-empty">No payments found.</td></tr>'}</tbody>
        </table></div>
      `;
    } else if (activeTab === 'enquiries') {
      const list = enquiries.filter(e => !q || (e.parent || '').toLowerCase().includes(q) || (e.phone || '').includes(q) || (e.service || '').toLowerCase().includes(q));
      body.innerHTML = `
        <div class="ad-h"><div><h2>Enquiries</h2><small>${list.length} submissions</small></div></div>
        <div class="ad-wrap"><table>
          <thead><tr><th>Date</th><th>Parent / Child</th><th>Phone</th><th>Service</th><th>Status</th><th>Action</th></tr></thead>
          <tbody>${list.map(e => `
            <tr>
              <td>${e.date}</td>
              <td><b>${e.parent}</b><br><small>${e.child || '-'}</small></td>
              <td>${e.phone}</td>
              <td>${e.service || ''}</td>
              <td><span class="ad-tag">${e.status}</span></td>
              <td class="ad-ac">
                ${e.status === 'New' ? `<button class="ad-b sm" data-mark-enq="${e.id}">Mark Contacted</button>` : ''}
                <button class="ad-b sm d" data-del="enquiries" data-id="${e.id}">Delete</button>
              </td>
            </tr>
          `).join('') || '<tr><td colspan="6" class="ad-empty">No enquiries found.</td></tr>'}</tbody>
        </table></div>
      `;
      body.querySelectorAll('[data-mark-enq]').forEach(btn => {
        btn.onclick = () => saveItem('enquiries', { id: btn.dataset.markEnq, status: 'Contacted' });
      });
    } else if (activeTab === 'therapists') {
      const list = therapists.filter(t => !q || (t.name || '').toLowerCase().includes(q) || (t.role || '').toLowerCase().includes(q));
      body.innerHTML = `
        <div class="ad-h"><div><h2>Team & Therapists</h2><small>${list.length} members</small></div></div>
        <div class="ad-wrap"><table>
          <thead><tr><th>Name</th><th>Role</th><th>Phone</th><th>Joined</th><th>Action</th></tr></thead>
          <tbody>${list.map(t => `
            <tr>
              <td><b>${t.name}</b></td>
              <td>${t.role || ''}</td>
              <td>${t.phone || ''}</td>
              <td>${t.joined || ''}</td>
              <td><button class="ad-b sm d" data-del="therapists" data-id="${t.id}">Delete</button></td>
            </tr>
          `).join('') || '<tr><td colspan="5" class="ad-empty">No team members found.</td></tr>'}</tbody>
        </table></div>
      `;
    }

    body.querySelectorAll('[data-appointment-status]').forEach(select => {
      select.onchange = async () => {
        select.disabled = true;
        try {
          const ok = await saveItem('appointments', {id: select.dataset.appointmentStatus, status: select.value});
          if (ok) toast('Attendance updated');
          else renderContent();
        } catch (err) { toast('Network error'); renderContent(); }
      };
    });
    body.querySelectorAll('[data-del]').forEach(btn => {
      btn.onclick = () => deleteItem(btn.dataset.del, btn.dataset.id);
    });
  };

const openAddDialog = (tab) => {
    const dlg = document.getElementById('adDlg');
    if (!dlg) {
        console.error('Dialog not found');
        return;
    }
    let dlgForm = dlg.querySelector('#adForm');
    if (!dlgForm) {
        dlgForm = document.createElement('form');
        dlgForm.id = 'adForm';
        dlgForm.method = 'dialog';
        dlg.appendChild(dlgForm);
    }

    if (tab === 'patients') {
      dlgForm.innerHTML = `
        <h3>Add Patient</h3>
        <label>Child Name <input name="name" required></label>
        <label>Age <input name="age" placeholder="e.g. 5 yrs" required></label>
        <label>Parent Name <input name="parent" required></label>
        <label>Phone <input name="phone" required></label>
        <label>Therapy <input name="therapy" value="Occupational Therapy" required></label>
        <label>Fee per Session (₹) <input name="fee" type="number" value="800" required></label>
        <div class="ad-act" style="margin-top:16px">
          <button class="ad-b p" type="submit">Save</button>
          <button class="ad-b" type="button" onclick="document.getElementById('adDlg').close()">Cancel</button>
        </div>
      `;
      dlgForm.onsubmit = async (e) => {
        e.preventDefault();
        const ok = await saveItem('patients', Object.fromEntries(new FormData(dlgForm)));
        if (ok) { dlg.close(); toast('Patient saved'); }
      };
      dlg.showModal();
    } else if (tab === 'appointments') {
      dlgForm.innerHTML = `
        <h3>Add Appointment</h3>
        <label>Patient <select name="patient" required><option value="">Select Patient</option></select></label>
        <label>Date <input type="date" name="date" required></label>
        <label>Time <input type="time" name="time" required></label>
        <label>Therapy <select name="therapy" required>${['Occupational Therapy','Speech Therapy','ABA Therapy','Special Education','Physiotherapy','Oral Placement Therapy','Not sure — need guidance'].map(t => `<option>${t}</option>`).join('')}</select></label>
        <label>Therapist <select name="therapist"><option value="">Select Therapist</option></select></label>
        <label>Status <select name="status"><option>Scheduled</option><option>Completed</option><option>Cancelled</option><option>No-show</option></select></label>
        <div class="ad-act" style="margin-top:16px"><button class="ad-b p" type="submit">Save Appointment</button><button class="ad-b" type="button" id="cancelAppointment">Cancel</button></div>`;
      const patientSelect = dlgForm.elements.namedItem('patient');
      const therapistSelect = dlgForm.elements.namedItem('therapist');
      (store.patients || []).forEach(p => patientSelect.add(new Option(p.name, p.name)));
      (store.therapists || []).forEach(t => therapistSelect.add(new Option(t.name, t.name)));
      patientSelect.onchange = () => {
        const p = (store.patients || []).find(p => p.name === patientSelect.value);
        if (p && p.therapy) dlgForm.elements.namedItem('therapy').value = p.therapy;
      };
      dlgForm.querySelector('#cancelAppointment').onclick = () => dlg.close();
      dlgForm.onsubmit = async e => {
        e.preventDefault();
        try {
          if (await saveItem('appointments', Object.fromEntries(new FormData(dlgForm)))) {
            dlg.close(); toast('Appointment saved');
          }
        } catch (err) { toast('Network error'); }
      };
      dlg.showModal();
    } else if (tab === 'payments') {
      dlgForm.innerHTML = `
        <h3>Record Payment</h3>
        <label>Patient Name <input name="patient" required></label>
        <label>Amount (₹) <input name="amount" type="number" required></label>
        <label>Mode <select name="mode"><option>UPI</option><option>Cash</option><option>Card</option></select></label>
        <label>Description <input name="for" placeholder="e.g. 3 OT sessions" required></label>
        <div class="ad-act" style="margin-top:16px">
          <button class="ad-b p" type="submit">Save</button>
          <button class="ad-b" type="button" onclick="document.getElementById('adDlg').close()">Cancel</button>
        </div>
      `;
      dlgForm.onsubmit = async (e) => {
        e.preventDefault();
        const ok = await saveItem('payments', Object.fromEntries(new FormData(dlgForm)));
        if (ok) { dlg.close(); toast('Payment recorded'); }
      };
      dlg.showModal();
    } else {
      toast('Quick add available for Patients, Appointments & Payments.');
    }
  };

  const render = () => {
    if (!authed) {
      renderLogin();
    } else {
      renderShell();
      renderContent();
    }
  };

  // Sabse last mein initialize karo taaki ReferenceError na aaye
  addEventListener('hashchange', checkHash);
  checkHash();
})();