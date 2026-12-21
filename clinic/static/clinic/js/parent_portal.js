// === PARENT PORTAL LOGIC ===
(() => {
  const root = document.getElementById('parentPortal');
  const wrap = document.getElementById('ppWrap');
  if (!root || !wrap) return;

  let currentData = null;
  let activeRecordIdx = 0;

  const openPortal = () => {
    root.hidden = false;
    document.body.style.overflow = 'hidden';
    render();
  };

  const closePortal = () => {
    root.hidden = true;
    document.body.style.overflow = '';
    if (location.hash === '#parent') history.replaceState(null, '', ' ');
  };

  const checkHash = () => {
    if (location.hash === '#parent') openPortal();
  };
  addEventListener('hashchange', checkHash);
  checkHash();

  const renderLogin = () => {
    wrap.innerHTML = `
      <form class="pp-login" id="ppLoginForm">
        <div class="pp-brand" style="margin-bottom:4px">
          <div class="pp-mark">BC</div>
          <div><b>Parent Portal</b><small>Brain Clinic</small></div>
        </div>
        <h2>Track Progress &amp; Fees</h2>
        <small>Enter your registered mobile number to view sessions and payments.</small>
        <div class="pp-hint">
          <strong>Demo Numbers:</strong><br>
          <code>9876543210</code> (Aarav Sharma) &nbsp;|&nbsp; <code>9811122233</code> (Diya Verma)
        </div>
        <input name="phone" type="tel" placeholder="10-digit mobile number" required value="9876543210">
        <div class="pp-err" id="ppErr"></div>
        <button class="pp-btn p" type="submit">View Records →</button>
        <button class="pp-btn" type="button" id="ppBack">Back to Website</button>
      </form>
    `;

    document.getElementById('ppBack').onclick = closePortal;
    document.getElementById('ppLoginForm').onsubmit = async (e) => {
      e.preventDefault();
      const errEl = document.getElementById('ppErr');
      const phone = new FormData(e.target).get('phone');
      errEl.textContent = '';

      try {
        const res = await fetch('/api/parent/summary', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ phone })
        });
        const data = await res.json();
        if (!res.ok) {
          errEl.textContent = data.error || 'Could not fetch records.';
          return;
        }
        currentData = data;
        activeRecordIdx = 0;
        render();
      } catch (err) {
        errEl.textContent = 'Network error. Please try again.';
      }
    };
  };

  const renderCalendar = (appointments) => {
    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth();
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const monthName = now.toLocaleString('en-IN', { month: 'long', year: 'numeric' });

    const byDay = {};
    appointments.forEach(a => {
      if (!a.date) return;
      const [y, m, d] = a.date.split('-').map(Number);
      if (y === year && m - 1 === month) {
        byDay[d] = a.status;
      }
    });

    let cells = '';
    for (let i = 0; i < firstDay; i++) {
      cells += `<div class="pp-day empty"></div>`;
    }
    for (let d = 1; d <= daysInMonth; d++) {
      const st = byDay[d];
      let cls = 'pp-day';
      let tag = '';
      if (st === 'Completed') { cls += ' done'; tag = '<small>Done</small>'; }
      else if (st === 'Scheduled') { cls += ' sched'; tag = '<small>Next</small>'; }
      else if (st === 'No-show' || st === 'Cancelled') { cls += ' miss'; tag = `<small>${st === 'Cancelled' ? 'Off' : 'Miss'}</small>`; }
      cells += `<div class="${cls}"><span>${d}</span>${tag}</div>`;
    }

    return `
      <div class="pp-cal-head">
        <strong>${monthName}</strong>
        <small>Attendance View</small>
      </div>
      <div class="pp-cal-grid">
        <div class="pp-cal-dow">Sun</div><div class="pp-cal-dow">Mon</div><div class="pp-cal-dow">Tue</div>
        <div class="pp-cal-dow">Wed</div><div class="pp-cal-dow">Thu</div><div class="pp-cal-dow">Fri</div>
        <div class="pp-cal-dow">Sat</div>
        ${cells}
      </div>
      <div class="pp-legend">
        <span><i class="pp-dot" style="background:#0a0a0a"></i>Completed</span>
        <span><i class="pp-dot" style="background:#f2f2f2;border:1px solid #0a0a0a"></i>Scheduled</span>
        <span><i class="pp-dot" style="background:#fff;border:1px dashed #999"></i>Missed / Cancelled</span>
      </div>
    `;
  };

  const renderDashboard = () => {
    const rec = currentData.records[activeRecordIdx];
    const { patient, summary, appointments, payments } = rec;

    wrap.innerHTML = `
      <div class="pp-top">
        <div class="pp-brand">
          <div class="pp-mark">BC</div>
          <div>
            <b>${patient.name}</b>
            <small>${patient.therapy} · Parent: ${patient.parent}</small>
          </div>
        </div>
        <div style="display:flex;gap:8px">
          <button class="pp-btn" id="ppSwitch">Change Number</button>
          <button class="pp-btn p" id="ppClose">Back to Site</button>
        </div>
      </div>

      ${currentData.records.length > 1 ? `
        <div style="margin-bottom:16px;display:flex;gap:8px">
          ${currentData.records.map((r, i) => `
            <button class="pp-btn ${i === activeRecordIdx ? 'p' : ''}" data-rec="${i}">${r.patient.name}</button>
          `).join('')}
        </div>
      ` : ''}

      <div class="pp-cards">
        <div class="pp-card"><div class="lbl">Completed Sessions</div><b>${summary.completed}</b><small>Fee: ₹${patient.fee}/session</small></div>
        <div class="pp-card"><div class="lbl">Total Billed</div><b>₹${summary.billed.toLocaleString('en-IN')}</b><small>Based on completed</small></div>
        <div class="pp-card"><div class="lbl">Total Paid</div><b>₹${summary.paid.toLocaleString('en-IN')}</b><small>Recorded payments</small></div>
        <div class="pp-card"><div class="lbl">Balance Due</div><b>₹${summary.due.toLocaleString('en-IN')}</b><small>${summary.due === 0 ? 'All clear' : 'Pending amount'}</small></div>
      </div>

      <div class="pp-grid">
        <div class="pp-panel">
          <h3>Session Calendar</h3>
          <small>Your child's therapy schedule &amp; attendance</small>
          ${renderCalendar(appointments)}
        </div>
        <div class="pp-panel">
          <h3>Payment History</h3>
          <small>Recent fee receipts</small>
          <div style="margin-top:12px">
            ${payments.map(p => `
              <div class="pp-pay-item">
                <div>
                  <b style="display:block;font-size:13.5px">${p.for}</b>
                  <small style="color:#666;font-size:12px">${p.date} · ${p.mode}</small>
                </div>
                <span class="pp-badge">₹${p.amount.toLocaleString('en-IN')}</span>
              </div>
            `).join('') || '<p style="color:#666;font-size:13px;padding:16px 0">No payments recorded yet.</p>'}
          </div>
        </div>
      </div>
    `;

    document.getElementById('ppSwitch').onclick = () => { currentData = null; render(); };
    document.getElementById('ppClose').onclick = closePortal;
    wrap.querySelectorAll('[data-rec]').forEach(btn => {
      btn.onclick = () => { activeRecordIdx = +btn.dataset.rec; render(); };
    });
  };

  const render = () => {
    if (!currentData) renderLogin();
    else renderDashboard();
  };
})();