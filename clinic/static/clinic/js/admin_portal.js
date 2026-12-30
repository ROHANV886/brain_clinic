// Brain Clinic staff portal — real Django APIs
(() => {
  'use strict';

  const A = document.getElementById('admin');
  if (!A) return;

  const B = document.getElementById('adBody'),
        S = document.getElementById('adSide'),
        TOP = document.getElementById('adTop'),
        D = document.getElementById('adDlg');

  if (!B || !S || !TOP || !D) {
    console.error('Staff portal HTML IDs are missing.');
    return;
  }

  if (A.dataset.bcStaffPortal === 'monochrome-v2') return;
  A.dataset.bcStaffPortal = 'monochrome-v2';

  let F = D.querySelector('#adForm');

  if (!F) {
    F = document.createElement('form');
    F.id = 'adForm';
    F.method = 'dialog';
    D.append(F);
  }

  const TH = [
    'Occupational Therapy',
    'Speech Therapy',
    'ABA Therapy',
    'Special Education',
    'Physiotherapy',
    'Oral Placement Therapy',
    'Not sure — need guidance'
  ];

  const STATUS = [
    'Scheduled',
    'Completed',
    'Cancelled',
    'No-show'
  ];

  const ENQ = ['New', 'Contacted', 'Closed'];

  const MODE = ['Cash', 'UPI', 'Card', 'Bank transfer'];

  const labels = {
    home: 'Clinic overview',
    appointments: 'Appointments',
    calendar: 'Calendar',
    patients: 'Patients',
    therapists: 'Therapists',
    enquiries: 'Enquiries',
    payments: 'Payments',
    dues: 'Dues'
  };

  // FORM FIELDS

  const fields = {

    patients: [
      ['name', 'Child name', 'text', null, true, 120],
      ['age', 'Age', 'text', null, false, 30],
      ['parent', 'Parent / Guardian', 'text', null, true, 120],
      ['phone', 'Phone', 'tel', null, true, 20],
      ['email', 'Parent Email', 'email', null, false, 254],
      ['therapy', 'Therapy', 'select', TH],
      ['fee', 'Fee per session (INR)', 'number'],
      ['joined', 'Joining date', 'date'],
      ['notes', 'Notes', 'textarea']
    ],

    appointments: [
      ['date', 'Date', 'date', null, true],
      ['time', 'Time', 'time', null, true],
      ['patient', 'Patient', 'patient', null, true],
      ['therapy', 'Therapy', 'select', TH, true],
      ['therapist', 'Therapist', 'therapist', null, true],
      ['status', 'Status', 'select', STATUS],
      ['notes', 'Notes', 'textarea']
    ],

    therapists: [
      ['name', 'Name', 'text', null, true, 120],
      ['role', 'Role / speciality', 'text', null, false, 120],
      ['phone', 'Phone', 'tel', null, false, 20],
      ['joined', 'Joining date', 'date']
    ],

    enquiries: [
      ['parent', 'Parent / Guardian', 'text', null, true, 120],
      ['phone', 'Phone', 'tel', null, true, 20],
      ['child', 'Child name', 'text', null, false, 120],
      ['service', 'Service', 'select', TH],
      ['status', 'Status', 'select', ENQ],
      ['notes', 'Notes', 'textarea']
    ],

    payments: [
      ['date', 'Date', 'date', null, true],
      ['patient', 'Patient', 'patient', null, true],
      ['amount', 'Amount (INR)', 'number', null, true],
      ['mode', 'Mode', 'select', MODE],
      ['for', 'Paid for', 'text', null, false, 150]
    ],

    dues: [
      ['name', 'Patient'],
      ['fee', 'Fee/session (INR)'],
      ['sessions', 'Sessions done'],
      ['billed', 'Billed (INR)'],
      ['paid', 'Paid (INR)'],
      ['due', 'Due (INR)']
    ]

  };

  const columns = {

patients: [
  ['name', 'Patient'],
  ['age', 'Age'],
  ['parent', 'Parent / Guardian'],
  ['phone', 'Phone'],
  ['email', 'Email'],
  ['therapy', 'Therapy'],
  ['fee', 'Fee/Session (INR)']
],

    appointments: [
      ['date', 'Date'],
      ['time', 'Time'],
      ['patient', 'Patient'],
      ['therapy', 'Therapy'],
      ['therapist', 'Therapist'],
      ['status', 'Status']
    ],

    therapists: fields.therapists,

    enquiries: [
      ['date', 'Date'],
      ['preferred_date', 'Preferred date'],
      ...fields.enquiries.slice(0, 5)
    ],

    payments: fields.payments,
    dues: fields.dues

  };

  // SVG ICONS

  const iconPaths = {

    home:
      '<rect x="3" y="3" width="7" height="7" rx="1"/>' +
      '<rect x="14" y="3" width="7" height="7" rx="1"/>' +
      '<rect x="3" y="14" width="7" height="7" rx="1"/>' +
      '<rect x="14" y="14" width="7" height="7" rx="1"/>',

    patients:
      '<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/>' +
      '<circle cx="9" cy="7" r="4"/>',

    appointments:
      '<rect x="3" y="4" width="18" height="18" rx="2"/>' +
      '<path d="M16 2v4M8 2v4M3 10h18"/>',

    calendar:
      '<rect x="3" y="4" width="18" height="18" rx="2"/>' +
      '<path d="M16 2v4M8 2v4M3 10h18M8 14h2m4 0h2m-8 4h2m4 0h2"/>',

    payments:
      '<rect x="2" y="5" width="20" height="14" rx="2"/>' +
      '<path d="M2 10h20"/>',

    therapists:
      '<path d="M22 12h-4l-3 9L9 3l-3 9H2"/>',

    dues:
      '<circle cx="12" cy="12" r="10"/>' +
      '<path d="M12 6v6l4 2"/>',

    enquiries:
      '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',

    logout:
      '<path d="M10 17l5-5-5-5M15 12H3M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"/>',

    exit:
      '<path d="m12 19-7-7 7-7M5 12h15"/>',

    search:
      '<circle cx="11" cy="11" r="8"/>' +
      '<path d="m21 21-4.35-4.35"/>'

  };

  // ELEMENT CREATOR

  const E = (tag, attrs = {}, ...children) => {

    const e = document.createElement(tag);

    for (const [k, v] of Object.entries(attrs)) {

      if (k.startsWith('on')) {
        e[k] = v;
      } else if (k === 'class') {
        e.className = v;
      } else if (v !== null && v !== undefined && v !== false) {
        e.setAttribute(k, v === true ? '' : String(v));
      }

    }

    for (const c of children.flat(Infinity)) {

      if (c !== null && c !== undefined && c !== false) {
        e.append(c instanceof Node ? c : String(c));
      }

    }

    return e;
  };

  function icon(k) {

    const t = document.createElement('template');

    t.innerHTML =
      '<svg viewBox="0 0 24 24" fill="none" ' +
      'stroke="currentColor" stroke-width="2" aria-hidden="true">' +
      iconPaths[k] + '</svg>';

    return t.content.firstElementChild;
  }

  const btn = (label, cb, cls = '', attrs = {}) =>
    E('button', {
      class: 'ad-b ' + cls,
      type: 'button',
      onclick: cb,
      ...attrs
    }, label);

  const norm = v => String(v ?? '').trim().toLowerCase();

  const phoneDigits = v =>
    String(v ?? '').replace(/\D/g, '').slice(-10);

  const money = n =>
    'INR ' + Number(n || 0).toLocaleString('en-IN');

  const sum = (rows, fn) =>
    rows.reduce((s, r) => s + (Number(fn(r)) || 0), 0);

  const day = d => [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, '0'),
    String(d.getDate()).padStart(2, '0')
  ].join('-');

  const today = () => day(new Date());

  const shift = n => {
    const d = new Date();
    d.setDate(d.getDate() + n);
    return day(d);
  };

  const emptyStore = () => ({
    patients: [],
    appointments: [],
    payments: [],
    enquiries: [],
    therapists: []
  });

  let store = emptyStore(),
      authed = false,
      tab = 'home',
      query = '',
      range = 7,
      opening = 0,
      isOpen = false;

  let calendarMonth = new Date(
    new Date().getFullYear(),
    new Date().getMonth(),
    1
  );

  let calendarSelected = today();

  // CSRF TOKEN

  const csrf = () => {

    const match = document.cookie
      .split(';')
      .map(s => s.trim())
      .find(s => s.startsWith('csrftoken='));

    return match
      ? decodeURIComponent(match.slice(10))
      : (
          document.querySelector('[name=csrfmiddlewaretoken]')?.value ||
          ''
        );
  };

  // TOAST

  function toast(message) {

    const t = E('div', {
      class: 'ad-toast',
      role: 'status'
    }, message);

    A.append(t);

    setTimeout(() => t.remove(), 3500);
  }

  function lockLogin() {

    authed = false;
    store = emptyStore();

    A.classList.remove('authed');

    S.replaceChildren();
    TOP.replaceChildren();

    if (D.open) D.close();
  }

  // DJANGO API

  async function api(url, method = 'GET', payload) {

    const headers = {
      'Accept': 'application/json'
    };

    if (method !== 'GET') {

      headers['X-CSRFToken'] = csrf();
      headers['Content-Type'] = 'application/json';

    }

    const res = await fetch(url, {

      method,
      headers,
      credentials: 'same-origin',
      cache: 'no-store',

      ...(payload === undefined
        ? {}
        : { body: JSON.stringify(payload) })

    });

    const data = await res.json().catch(() => null);

    if (!res.ok || !data || data.ok === false) {

      const err = new Error(
        data?.error ||
        (
          res.status === 403
            ? 'Access denied or CSRF expired. Refresh the page.'
            : 'Request failed (' + res.status + ').'
        )
      );

      err.status = res.status;

      throw err;
    }

    return data;
  }

  // LOAD DATABASE RECORDS

  async function loadData() {

    const token = opening;
    const data = await api('/api/data/');

    if (token !== opening || A.hidden) return;

    const next = emptyStore();

    for (const k of Object.keys(next)) {

      if (!Array.isArray(data[k])) {
        throw new Error('Unexpected data from server.');
      }

      next[k] = data[k];
    }

    store = next;
    authed = true;

    if (!A.hidden) render();
  }

  async function update(model, payload, onError = null) {

    try {

      await api('/api/' + model + '/save/', 'POST', payload);

    } catch (err) {

      if (onError) onError(err.message);

      handleError(err);

      return false;
    }

    try {

      await loadData();

    } catch (err) {

      handleError(
        err,
        'Saved, but could not refresh records. Reopen the portal.'
      );

    }

    return true;
  }

  function handleError(err, message) {

    if (err.status === 401 || err.status === 403) {

      lockLogin();

      if (!A.hidden) login();

    }

    toast(message || err.message || 'Network error. Please try again.');
  }

  function goto(k, q = '') {

    tab = k;
    query = q;

    render();
  }

  // OPEN AND CLOSE PORTAL

  function close() {

    opening++;

    isOpen = false;
    A.hidden = true;

    if (D.open) D.close();

    if (location.hash === '#admin') {

      history.replaceState(
        null,
        '',
        location.pathname + location.search
      );

    }

    if (location.hash !== '#parent') {
      document.body.style.overflow = '';
    }

    lockLogin();

    B.replaceChildren();
  }

  async function open() {

    if (isOpen) return;

    isOpen = true;

    const token = ++opening;

    A.hidden = false;

    document.body.style.overflow = 'hidden';

    lockLogin();

    B.replaceChildren(
      E('p', { class: 'ad-empty' }, 'Loading…')
    );

    try {

      await loadData();

    } catch (err) {

      if (token === opening && !A.hidden) {

        lockLogin();

        login(err.status === 401 ? '' : err.message);

      }

    }

    if (token !== opening && A.hidden) {

      lockLogin();

      B.replaceChildren();

    }
  }

  // STAFF LOGIN

  function login(message = '') {

    lockLogin();

    const user = E('input', {
      name: 'username',
      placeholder: 'Username',
      autocomplete: 'username',
      required: true,
      'aria-label': 'Username'
    });

    const pass = E('input', {
      name: 'password',
      type: 'password',
      placeholder: 'Password',
      autocomplete: 'current-password',
      required: true,
      'aria-label': 'Password'
    });

    const err = E('div', {
      class: 'ad-err',
      role: 'alert'
    }, message);

    const submit = E('button', {
      class: 'ad-b p',
      type: 'submit'
    }, 'Login');

    const form = E('form', {

      class: 'ad-login',

      onsubmit: async ev => {

        ev.preventDefault();

        submit.disabled = true;
        err.textContent = '';

        try {

          await api('/api/login/', 'POST', {
            username: user.value.trim(),
            password: pass.value
          });

          pass.value = '';

          await loadData();

        } catch (e) {

          err.textContent = e.message;

        } finally {

          submit.disabled = false;

        }
      }

    },

      E('h2', {}, 'Staff login'),
      E('small', {}, 'Brain Clinic admin portal'),
      user,
      pass,
      err,
      submit,
      btn('← Back to website', close)

    );

    B.replaceChildren(form);
  }

  // LOGOUT

  async function logout() {

    try {

      await api('/api/logout/', 'POST');

      lockLogin();

      tab = 'home';
      query = '';

      login();

    } catch (err) {

      handleError(err);

    }
  }

  // PATIENT LOOKUP

  const getPatient = name => {

    const matches = store.patients.filter(
      p => norm(p.name) === norm(name)
    );

    return matches.length === 1 ? matches[0] : null;
  };

  // PENDING FEES CALCULATION

  function getDues() {

    return store.patients.map(p => {

      const ambiguous = !getPatient(p.name);

      const sessions = ambiguous
        ? null
        : store.appointments.filter(
            a =>
              norm(a.patient) === norm(p.name) &&
              a.status === 'Completed'
          ).length;

      const fee = Number(p.fee) || 0;

      const billed = ambiguous ? null : sessions * fee;

      const paid = ambiguous
        ? null
        : sum(
            store.payments.filter(
              x => norm(x.patient) === norm(p.name)
            ),
            x => x.amount
          );

      return {
        id: p.id,
        name: p.name,
        fee,
        sessions,
        billed,
        paid,
        due: ambiguous ? null : Math.max(0, billed - paid),
        ambiguous
      };

    });
  }

  // SIDEBAR AND TOPBAR

  function shell() {

    A.classList.add('authed');

    const nT = store.appointments.filter(
      a => a.date === today() && a.status !== 'Cancelled'
    ).length;

    const nE = store.enquiries.filter(
      e => e.status === 'New'
    ).length;

    const nav = (k, count = 0) => E('button', {

      class: 'ad-n',
      type: 'button',
      'aria-pressed': String(k === tab),
      onclick: () => goto(k)

    },

      icon(k),
      labels[k],
      count ? E('span', { class: 'bd' }, count) : null

    );

    S.replaceChildren(

      E('div', { class: 'ad-brand' },

        E('div', { class: 'ad-brand-mark' }, 'BC'),

        E('div', {},
          E('b', {}, 'Brain Clinic'),
          E('small', {}, 'Admin portal')
        )

      ),

      E('nav', {},

        E('div', { class: 'ad-sec' }, 'Dashboards'),

        nav('home'),

        E('div', { class: 'ad-sec' }, 'Clinic'),

        nav('appointments', nT),
        nav('calendar'),
        nav('patients'),
        nav('therapists'),
        nav('enquiries', nE),

        E('div', { class: 'ad-sec' }, 'Finance'),

        nav('payments'),
        nav('dues')

      ),

      E('div', { class: 'ad-side-foot' },

        E('button', {
          class: 'ad-n',
          type: 'button',
          onclick: logout
        }, icon('logout'), 'Logout'),

        E('button', {
          class: 'ad-n',
          type: 'button',
          onclick: close
        }, icon('exit'), 'Exit admin')

      )

    );

    const si = E('input', {

      placeholder: 'Search patients, parents, phone...',
      'aria-label': 'Search patients',

      onkeydown: e => {
        if (e.key === 'Enter') goto('patients', si.value);
      }

    });

    TOP.replaceChildren(

      E('div', { class: 'ad-top' },

        E('label', { class: 'ad-sr' },
          icon('search'),
          si
        ),

        btn('+ New appointment', () => {

          goto('appointments');

          edit('appointments');

        }, 'p')

      )

    );
  }

  // DASHBOARD GRAPH

  function graph(eligible) {

    const keys = range === 180

      ? Array.from({ length: 6 }, (_, i) => {

          const d = new Date();

          d.setDate(1);
          d.setMonth(d.getMonth() - (5 - i));

          return day(d).slice(0, 7);

        })

      : Array.from(
          { length: range },
          (_, i) => shift(i - range + 1)
        );

    const series = rows => keys.map(
      k => rows.filter(
        r => String(r.date || '').startsWith(k)
      ).length
    );

    const all = series(eligible);

    const done = series(
      eligible.filter(a => a.status === 'Completed')
    );

    const missed = series(
      eligible.filter(a => a.status === 'No-show')
    );

    const max = Math.max(1, ...all);

    const svg = document.createElementNS(
      'http://www.w3.org/2000/svg',
      'svg'
    );

    svg.setAttribute('class', 'ch');
    svg.setAttribute('viewBox', '0 0 600 190');
    svg.setAttribute('preserveAspectRatio', 'none');
    svg.setAttribute('role', 'img');

    svg.setAttribute(
      'aria-label',
      'Patient visits, completed sessions and missed visits'
    );

    const line = (values, stroke, width, dash) => {

      const p = document.createElementNS(
        svg.namespaceURI,
        'polyline'
      );

      p.setAttribute('fill', 'none');
      p.setAttribute('stroke', stroke);
      p.setAttribute('stroke-width', width);
      p.setAttribute('vector-effect', 'non-scaling-stroke');

      if (dash) p.setAttribute('stroke-dasharray', dash);

      p.setAttribute(
        'points',

        values.map(
          (v, i) =>
            (
              i * 600 /
              Math.max(1, values.length - 1)
            ) +
            ',' +
            (186 - v / max * 178)

        ).join(' ')
      );

      svg.append(p);
    };

    line(all, '#0a0a0a', '2.5');
    line(done, '#737373', '2', '5 5');
    line(missed, '#a3a3a3', '1.8', '2 4');

    return E('div', {},

      svg,

      E('div', { class: 'ad-chart-legend' },
        E('span', {}, '— All visits'),
        E('span', {}, '╌ Completed'),
        E('span', {}, '··· No-show')
      )

    );
  }

  const card = (label, value, sub) => E('div', {

    class: 'ad-card'

  },

    E('span', { class: 'lbl' }, label),
    E('b', {}, value),
    E('small', {}, sub)

  );

  const row = (title, sub, action) => E('div', {

    class: 'ad-li'

  },

    E('div', {},
      E('b', {}, title),
      sub ? E('small', {}, sub) : null
    ),

    action

  );

  const heading = (crumb, title, sub, actions) => E('div', {

    class: 'ad-h'

  },

    E('div', {},
      E('div', { class: 'ad-crumb' }, crumb),
      E('h2', {}, title),
      E('small', {}, sub)
    ),

    E('div', { class: 'ad-act' }, actions)

  );

  // DASHBOARD HOME

  function home() {

    const hour = new Date().getHours();

    const d = today();

    const month = d.slice(0, 7);

    const eligible = store.appointments.filter(
      a => a.status !== 'Cancelled'
    );

    const ap = eligible.filter(
      a => a.date === d
    ).sort(
      (a, b) => String(a.time || '').localeCompare(String(b.time || ''))
    );

    const done = ap.filter(
      a => a.status === 'Completed'
    ).length;

    const waiting = ap.filter(
      a => a.status === 'Scheduled'
    ).length;

    const ne = store.enquiries.filter(
      e => e.status === 'New'
    );

    const dues = getDues();

    const owe = dues.filter(
      x => x.due > 0
    ).sort(
      (a, b) => b.due - a.due
    );

    const due = sum(owe, x => x.due);

    const billed = sum(dues, x => x.billed);

    const paid = sum(dues, x => x.paid);

    const rate = billed
      ? Math.min(100, Math.round(paid / billed * 100))
      : 0;

    const rev = sum(

      store.payments.filter(
        p => String(p.date || '').startsWith(month)
      ),

      p => p.amount

    );

    const insights = [];

    if (owe.length) {

      insights.push(

        row(
          owe.length + ' patient(s) have ' + money(due) +
          ' pending dues. Highest: ' + owe[0].name +
          ' (' + money(owe[0].due) + ').',

          '',

          btn('Action', () => goto('dues'), 'sm')
        )

      );
    }

    if (ne.length) {

      insights.push(

        row(
          ne.length + ' new enquiry awaiting follow-up: ' +
          ne[0].parent + ' (' + ne[0].phone + ').',

          '',

          btn('Action', () => goto('enquiries'), 'sm')
        )

      );
    }

    const nx = ap.find(r => r.status === 'Scheduled');

    if (nx) {

      insights.push(

        row(
          'Next session today: ' +
          (nx.time || 'TBD') + ' · ' + nx.patient + '.',

          '',

          btn('Action', () => goto('appointments'), 'sm')
        )

      );
    }

    if (dues.some(x => x.ambiguous)) {

      insights.push(

        row(
          'Duplicate patient names: some dues cannot be reliably attributed.',
          'Review patient and payment records.',
          btn('Action', () => goto('patients'), 'sm')
        )

      );
    }

    if (!insights.length) {

      insights.push(
        E('p', { class: 'ad-empty' }, 'No pending actions right now.')
      );

    }

    B.replaceChildren(

      heading(

        'Dashboards / Clinic overview',

        hour < 12
          ? 'Good morning'
          : hour < 17
            ? 'Good afternoon'
            : 'Good evening',

        new Date().toLocaleDateString('en-IN', {
          weekday: 'long',
          day: 'numeric',
          month: 'long',
          year: 'numeric'
        }),

        btn(
          'Export CSV',
          () => csv('appointments', store.appointments)
        )

      ),

      E('div', { class: 'ad-live' },

        [
          ['Today', ap.length],
          ['Completed', done],
          ['Waiting', waiting],
          ['New enquiries', ne.length],
          ['Pending dues', money(due)]

        ].map(([l, v]) => E('span', {}, l, E('b', {}, v)))

      ),

      E('div', { class: 'ad-cards' },

        card(
          'Appointments today',
          ap.length,
          done + ' completed · ' + waiting + ' waiting'
        ),

        card(
          'Total patients',
          store.patients.length,
          store.therapists.length + ' therapists active'
        ),

        card(
          'Collected this month',
          money(rev),
          'This calendar month'
        ),

        card(
          'Collection rate',
          rate + '%',
          money(due) + ' pending'
        )

      ),

      E('div', { class: 'ad-grid' },

        E('div', { class: 'ad-pn' },

          E('div', { class: 'ad-rg' },

            E('div', {},
              E('h3', {}, 'Patient visits'),
              E('small', {}, 'Appointments over time')
            ),

            E('div', { class: 'ad-seg' },

              [
                [7, '7D'],
                [30, '30D'],
                [180, '6M']

              ].map(([n, l]) => btn(

                l,

                () => {
                  range = n;
                  home();
                },

                '',

                { 'aria-pressed': String(range === n) }

              ))

            )

          ),

          graph(eligible)

        ),

        E('div', { class: 'ad-pn' },

          E('h3', {}, 'Clinic Insights'),

          E('small', {}, 'Key operational updates'),

          E('div', { class: 'ad-insights' }, insights),

          E('h3', { class: 'ad-today-title' }, 'Today'),

          ap.length

            ? ap.slice(0, 5).map(r => row(

                r.patient,
                (r.time || '') + ' · ' + (r.therapy || ''),
                E('span', { class: 'ad-tag' }, r.status)

              ))

            : E(
                'div',
                { class: 'ad-empty' },
                'No appointments scheduled today.'
              )

        )

      )

    );
  }

  // TABLE DATA

  function rowsFor(k) {

    return k === 'dues' ? getDues() : store[k];

  }

  function filtered(k) {

    return rowsFor(k).filter(r =>

      !query || Object.values(r).some(
        v => norm(v).includes(norm(query))
      )

    ).slice().sort((a, b) =>

      String(b.date || b.joined || '').localeCompare(
        String(a.date || a.joined || '')
      ) || Number(b.id) - Number(a.id)

    );
  }

  // LIST PAGES

  function list() {

    const k = tab;

    const q = E('input', {

      class: 'ad-q',
      type: 'search',
      placeholder: 'Search...',
      'aria-label': 'Search ' + labels[k]

    });

    q.value = query;

    const area = E('div', { class: 'ad-wrap' });

    const count = E('small', {}, '');

    function refresh() {

      const rows = filtered(k);

      count.textContent =
        rows.length + ' records' +

        (
          k === 'dues'
            ? ' · Due = completed sessions × fee − payments'
            : ''
        );

      const cols = columns[k];

      const bodyRows = rows.map(r => {

        const cells = cols.map(([key]) => {

          if (k === 'appointments' && key === 'status') {

            const select = E('select', {

              'aria-label': 'Attendance status for ' + r.patient,
              class: 'ad-status-select'

            },

              STATUS.map(
                s => E('option', { value: s }, s)
              )

            );

            select.value = r.status;

            select.onchange = async () => {

              select.disabled = true;

              if (await update(k, {
                id: r.id,
                status: select.value
              })) {

                toast('Attendance updated');

              } else {

                select.value = r.status;
                select.disabled = false;

              }
            };

            return E('td', {}, select);
          }

          return E('td', {},

            r.ambiguous &&
            ['sessions', 'billed', 'paid', 'due'].includes(key)

              ? 'Review name'

              : (r[key] ?? '')

          );

        });

        if (k !== 'dues') {

          const actions = [];

          if (k === 'enquiries' && r.status === 'New') {

            actions.push(

              btn(
                'Mark Contacted',
                () => update(k, { id: r.id, status: 'Contacted' }),
                'sm'
              )

            );
          }

          const linked = k === 'enquiries' &&

            store.appointments.find(
              a => Number(a.enquiry_id) === Number(r.id)
            );

          if (
            k === 'enquiries' &&
            r.status !== 'Closed' &&
            !linked
          ) {

            actions.push(
              btn('Convert to patient', () => convert(r), 'sm')
            );

            actions.push(
              btn('Book appointment', () => book(r), 'sm p')
            );

          }

          if (linked) {

            actions.push(

              btn('View booking', () => {

                goto('appointments');
                edit('appointments', linked);

              }, 'sm')

            );
          }

          if (k === 'appointments' || k === 'enquiries' || k === 'payments' ) {

            actions.push(
              btn('WhatsApp', () => whatsapp(k, r), 'sm')
            );

          }

          actions.push(

            btn('Edit', () => edit(k, r), 'sm'),

            btn('Delete', () => remove(k, r), 'sm d')

          );

          cells.push(
            E('td', {}, E('div', { class: 'ad-ac' }, actions))
          );
        }

        return E('tr', {}, cells);

      });

      area.replaceChildren(

        rows.length

          ? E('table', {},

              E('thead', {},

                E('tr', {},

                  cols.map(f => E('th', {}, f[1])),

                  k === 'dues'
                    ? null
                    : E('th', {}, 'Actions')

                )

              ),

              E('tbody', {}, bodyRows)

            )

          : E('div', { class: 'ad-empty' },

              'No records found.' +

              (
                k === 'dues'
                  ? ''
                  : ' Click "+ Add" to create one.'
              )

            )

      );
    }

    q.oninput = () => {

      query = q.value;

      refresh();

    };

    B.replaceChildren(

      E('div', { class: 'ad-h' },

        E('div', {},

          E('div', { class: 'ad-crumb' }, 'Clinic / ' + labels[k]),

          E('h2', {}, labels[k]),

          count

        ),

        E('div', { class: 'ad-act' },

          q,

          btn('Export CSV', () => csv(k, filtered(k))),

          k === 'dues'
            ? null
            : btn('+ Add', () => edit(k), 'p')

        )

      ),

      area

    );

    refresh();
  }

  // DELETE RECORD

  async function remove(k, r) {

    if (!confirm('Delete this record?')) return;

    try {

      await api(
        '/api/' + k + '/' + encodeURIComponent(r.id) + '/delete/',
        'DELETE'
      );

      await loadData();

      toast('Deleted successfully');

    } catch (err) {

      handleError(err);

    }
  }

  // FORM INPUTS

  function inputField(f, value) {

    const [key, label, type, opts, required, length] = f;

    let el;

    if (
      type === 'select' ||
      type === 'patient' ||
      type === 'therapist'
    ) {

      let values = type === 'select'

        ? opts

        : type === 'patient'

          ? store.patients.map(p => p.name)

          : store.therapists.map(p => p.name);

      if (value && !values.includes(value)) {
        values = [value, ...values];
      }

      el = E('select', {

        name: key,
        required

      },

        E('option', { value: '' }, '— Select —'),

        [...new Set(values)].map(
          s => E('option', { value: s }, s)
        )

      );

    } else if (type === 'textarea') {

      el = E('textarea', {

        name: key,
        rows: 3,
        required

      });

    } else {

      el = E('input', {

        name: key,
        type,
        required,
        maxlength: length,
        min: type === 'number' ? 0 : null,
        step: type === 'number' ? 1 : null

      });

    }

    el.value = value ?? '';

    if (type === 'tel') el.inputMode = 'tel';

    return E(
      'label',
      {},
      label + (required ? ' *' : ''),
      el
    );
  }

  // ADD / EDIT FORM

  function edit(k, r = null, after = null, booking = null) {

    if (!fields[k] || k === 'dues') return;

    const v = r ? { ...r } : {

      date: today(),
      joined: today(),
      status: k === 'enquiries' ? 'New' : 'Scheduled',
      mode: 'UPI',
      fee: 0

    };

    const err = E('div', {
      class: 'ad-err',
      role: 'alert'
    });

    const save = E('button', {

      class: 'ad-b p',
      type: 'submit'

    }, booking ? 'Confirm appointment' : 'Save');

    F.replaceChildren(

      E('h3', {},

        booking

          ? 'Book enquiry #' + booking.id

          : (r && r.id ? 'Edit ' : 'Add ') + ({

              patients: 'patient',
              appointments: 'appointment',
              therapists: 'therapist',
              payments: 'payment',
              enquiries: 'enquiry'

            }[k])

      ),

      ...fields[k].map(f => inputField(f, v[f[0]])),

      err,

      E('div', { class: 'ad-act ad-dialog-actions' },

        btn('Cancel', () => D.close()),

        save

      )

    );

    if (k === 'appointments') {

    const p = F.querySelector('[name="patient"]');

if (!p) {
  toast('Patient dropdown could not be created.');
  return;
}

p.onchange = () => {
  const pt = getPatient(p.value);
  const therapy = F.querySelector('[name="therapy"]');

  if (pt?.therapy && therapy) {
    therapy.value = pt.therapy;
  }
};
      if (booking) {

        p.replaceChildren(
          E('option', { value: v.patient }, v.patient)
        );

        p.value = v.patient;

        const s = F.elements.namedItem('status');

        s.replaceChildren(
          E('option', { value: 'Scheduled' }, 'Scheduled')
        );

        s.value = 'Scheduled';

        F.elements.namedItem('date').min = today();

      }
    }

    F.onsubmit = async e => {

      e.preventDefault();

      err.textContent = '';

      const payload = Object.fromEntries(new FormData(F));

      for (const key of Object.keys(payload)) {

        payload[key] = String(payload[key]).trim();

      }

      if (
        payload.phone &&
        !/^[+0-9\s-]{10,20}$/.test(payload.phone)
      ) {

        err.textContent = 'Enter a valid phone number.';

        return;
      }

      if (

        (k === 'appointments' || k === 'payments') &&

        (!r?.id || payload.patient !== r.patient) &&

        !getPatient(payload.patient)

      ) {

        err.textContent =
          'Select a patient with a unique registered name.';

        return;
      }

      if (k === 'payments') {

        payload.amount = Number(payload.amount);

      }

      if (k === 'patients') {

        payload.fee = Number(payload.fee || 0);

      }

      if (r?.id) payload.id = r.id;

      save.disabled = true;

      try {

        let saved = false;

        if (booking) {

          try {

            await api(
              '/api/enquiries/' + booking.id + '/book/',
              'POST',
              payload
            );

            saved = true;

          } catch (e) {

            err.textContent = e.message;

            handleError(e);

          }

          if (saved) {

            try {

              await loadData();

            } catch (e) {

              handleError(
                e,
                'Appointment saved. Reopen the portal to refresh.'
              );

            }
          }

        } else {

          saved = await update(
            k,
            payload,
            message => {
              err.textContent = message;
            }
          );
        }

        if (saved) {

          if (D.open) D.close();

          toast(
            booking
              ? 'Appointment confirmed'
              : 'Saved successfully'
          );

          if (after) await after();

          if (
  (k === 'appointments' || k === 'payments') &&
  !r?.id
) {

            const box = E('div', {
              class: 'ad-toast',
              role: 'status'
            },

             k === 'payments' ? 'Payment received' : 'Appointment saved',

              btn('Send WhatsApp', () => {

                whatsapp(k, payload);

                box.remove();

              }, 'sm'),

              btn('Close', () => box.remove(), 'sm')

            );

            A.append(box);

            setTimeout(() => box.remove(), 12000);

          }

        } else if (D.open && !err.textContent) {

          err.textContent =
            'Could not save. Please check the error and try again.';

        }

      } finally {

        save.disabled = false;

      }
    };

    if (!D.open) D.showModal();
  }

  // FIND REGISTERED PATIENT FOR ENQUIRY

  function enquiryPatient(r) {

    const matches = store.patients.filter(

      p =>

        norm(p.name) === norm(r.child) &&

        phoneDigits(p.phone) === phoneDigits(r.phone)

    );

    if (
      matches.length !== 1 ||
      !getPatient(matches[0].name)
    ) {
      return null;
    }

    return matches[0];
  }

  // CONVERT ENQUIRY TO PATIENT

  function convert(r) {

    if (!r.child?.trim()) {

      toast('Add the child name to this enquiry before converting.');

      return;
    }

    if (enquiryPatient(r)) {

      toast('Patient already registered. Select Book appointment.');

      return;
    }

    if (
      store.patients.some(p => norm(p.name) === norm(r.child))
    ) {

      toast(
        'A patient with this name exists. Review patient details before booking.'
      );

      return;
    }

    edit('patients', {

      name: r.child,
      parent: r.parent,
      phone: r.phone,
      therapy: r.service,
      joined: today(),
      fee: 0

    },

      async () => {

        if (!(await update('enquiries', {

          id: r.id,
          status: 'Contacted'

        }))) {

          toast('Patient saved; enquiry status could not be updated.');

        } else {

          toast('Patient registered. Now select Book appointment.');

        }
      }

    );
  }

  // BOOK APPOINTMENT FROM ENQUIRY

  function book(r) {

    if (!r.child?.trim()) {

      toast('Edit the enquiry to add a patient name first.');

      return;
    }

    const patient = enquiryPatient(r);

    if (!patient) {

      toast('Register the matching patient first: use Convert to patient.');

      return;
    }

    const date =
      r.preferred_date && r.preferred_date >= today()

        ? r.preferred_date

        : today();

    edit('appointments', {

      date,
      time: '',
      patient: patient.name,
      therapy: r.service || patient.therapy || '',
      therapist: '',
      status: 'Scheduled',
      notes: r.notes || ''

    }, null, r);
  }

  // MONTHLY CALENDAR

 // MONTHLY CALENDAR

function calendar() {

  const year = calendarMonth.getFullYear();
  const month = calendarMonth.getMonth();

  const start = (new Date(year, month, 1).getDay() + 6) % 7;
  const days = new Date(year, month + 1, 0).getDate();

  const title = calendarMonth.toLocaleDateString('en-IN', {
    month: 'long',
    year: 'numeric'
  });

  const grid = E('div', { class: 'ad-cal-grid' },

    ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
      .map(d => E('div', { class: 'ad-cal-week' }, d))

  );

  for (let i = 0; i < start; i++) {
    grid.append(E('div', { 'aria-hidden': 'true' }));
  }

  for (let n = 1; n <= days; n++) {

    const date = day(new Date(year, month, n));

    const records = store.appointments.filter(
      a => a.date === date
    );

    const active = records.filter(
      a => a.status !== 'Cancelled'
    );

    grid.append(

      E('button', {

        type: 'button',

        class: 'ad-cal-day' +
          (date === today() ? ' is-today' : ''),

        'aria-pressed': String(calendarSelected === date),

        'aria-label': date + ', ' +
          records.length + ' appointments',

        onclick: (event) => {

          event.preventDefault();
          event.stopPropagation();

          calendarSelected = date;

          calendar();

          showCalendarPopup(date);

        }

      },

        E('b', {}, n),

        records.length

          ? E('span', { class: 'ad-cal-count' },

              active.length + ' visit' +
              (active.length === 1 ? '' : 's') +

              (records.length !== active.length

                ? ' · ' +
                  (records.length - active.length) +
                  ' cancelled'

                : '')

            )

          : null

      )

    );

  }

  const selected = store.appointments.filter(
    a => a.date === calendarSelected
  ).sort(
    (a, b) =>
      String(a.time || '').localeCompare(String(b.time || ''))
  );

  const details = E('div', { class: 'ad-cal-details' },

    E('h3', {}, 'Appointments · ' + calendarSelected),

    selected.length

      ? selected.map(a => row(

          a.patient + ' · ' + (a.time || 'Time TBD'),

          [a.therapy, a.therapist, a.status]
            .filter(Boolean)
            .join(' · '),

          E('div', { class: 'ad-ac' },

            btn('Edit', () => edit('appointments', a), 'sm'),

            btn('WhatsApp', () => whatsapp('appointments', a), 'sm')

          )

        ))

      : E('p', {
          class: 'ad-empty'
        }, 'No appointments for this date.')

  );

  const move = delta => {

    calendarMonth = new Date(year, month + delta, 1);

    calendarSelected = day(calendarMonth);

    calendar();

  };

  B.replaceChildren(

    heading(

      'Clinic / Calendar',

      'Calendar',

      'Manage scheduled sessions by date',

      btn('+ New appointment', () => {

        edit('appointments', {

          date: calendarSelected,

          status: 'Scheduled'

        });

      }, 'p')

    ),

    E('div', { class: 'ad-pn' },

      E('div', { class: 'ad-cal-top' },

        btn('← Previous', () => move(-1)),

        E('h3', {}, title),

        E('div', { class: 'ad-act' },

          btn('Today', () => {

            calendarMonth = new Date(

              new Date().getFullYear(),

              new Date().getMonth(),

              1

            );

            calendarSelected = today();

            calendar();

          }),

          btn('Next →', () => move(1))

        )

      ),

      grid,

      details

    )

  );

}


// CALENDAR APPOINTMENT POPUP

function showCalendarPopup(date) {

  const records = store.appointments.filter(
    a => a.date === date
  ).sort(
    (a, b) =>
      String(a.time || '').localeCompare(String(b.time || ''))
  );

  const content = E('div', {
    class: 'ad-cal-details'
  });

  if (records.length === 0) {

    content.append(

      E('p', { class: 'ad-empty' },

        'No appointments scheduled for this date.'

      )

    );

  } else {

    records.forEach(a => {

      const item = E('div', { class: 'ad-pn' },

        E('h3', {}, a.patient),

        E('p', {}, 'Time: ' + (a.time || 'Not assigned')),

        E('p', {}, 'Therapy: ' + (a.therapy || '')),

        E('p', {}, 'Therapist: ' + (a.therapist || '')),

        E('p', {}, 'Status: ' + a.status),

        E('div', { class: 'ad-act' },

          btn('Edit', () => {

            edit('appointments', a);

          }, 'sm'),

          btn('WhatsApp', () => {

            whatsapp('appointments', a);

          }, 'sm')

        )

      );

      content.append(item);

    });

  }

  F.onsubmit = event => event.preventDefault();

  F.replaceChildren(

    E('h3', {}, 'Appointments — ' + date),

    E('small', {}, records.length + ' appointment(s)'),

    content,

    E('div', { class: 'ad-act ad-dialog-actions' },

      btn('Close', () => D.close()),

      btn('+ New appointment', () => {

        edit('appointments', {

          date: date,

          status: 'Scheduled'

        });

      }, 'p')

    )

  );

  if (!D.open) {

    D.showModal();

  }

}

  // WHATSAPP CONFIRMATION

 function whatsapp(k, r) {

  const isPatient = k === 'appointments' || k === 'payments';

  const p = isPatient ? getPatient(r.patient) : null;

  if (isPatient && !p) {
    toast('Patient not found or duplicate patient name.');
    return;
  }

  const digits = String(
    isPatient ? (p.phone || '') : (r.phone || '')
  ).replace(/\D/g, '');

  const ph = digits.length === 10
    ? '91' + digits
    : digits;

  if (!/^91[6-9]\d{9}$/.test(ph)) {
    toast('Invalid registered mobile number.');
    return;
  }

  const name = isPatient ? p.parent : r.parent;

  let message = '';

  // PAYMENT CONFIRMATION
  if (k === 'payments') {

    message =
      'Dear Parent / Guardian,\n\n' +
      'Your payment has been successfully received.\n\n' +
      'Amount: Rs. ' + r.amount + '\n' +
      'Payment Mode: ' + r.mode + '\n' +
      'Payment Date: ' + r.date + '\n\n' +
      'Thank you for choosing Brain Clinic.\n' +
      'Brain Clinic - Autism & Rehabilitation Centre';

  }

  // ENQUIRY CONFIRMATION
  else if (k === 'enquiries') {

    message =
      'Namaste ' + name +
      ', thank you for your enquiry at Brain Clinic. ' +
      'Please let us know a suitable time to discuss an appointment.';

  }

  // CANCELLED APPOINTMENT
  else if (r.status === 'Cancelled') {

    message =
      'Namaste ' + name +
      ', your appointment on ' + r.date +
      ' has been cancelled. Please contact Brain Clinic to reschedule.';

  }

  // COMPLETED APPOINTMENT
  else if (r.status === 'Completed') {

    message =
      'Namaste ' + name +
      ', your session at Brain Clinic is completed. Thank you.';

  }

  // MISSED APPOINTMENT
  else if (r.status === 'No-show') {

    message =
      'Namaste ' + name +
      ', please contact Brain Clinic to reschedule your missed appointment.';

  }

  // SCHEDULED APPOINTMENT
  else {

    message =
      'Namaste ' + name +
      ', your appointment at Brain Clinic is scheduled for ' +
      r.date +
      (r.time ? ' at ' + r.time : '') +
      '. Please contact us if you need to reschedule.';

  }

  // OPEN WHATSAPP
  window.open(
    'https://wa.me/' + ph +
    '?text=' + encodeURIComponent(message),
    '_blank',
    'noopener,noreferrer'
  );

}

  // CSV EXPORT

  function csv(k, rows) {

    const fs = k === 'enquiries'

      ? [
          ['date', 'Date'],
          ['preferred_date', 'Preferred date'],
          ...fields[k]
        ]

      : fields[k];

    const quote = v => {

      let s = String(v ?? '');

      if (/^\s*[=+\-@\t\r]/.test(s)) {

        s = "'" + s;

      }

      return '"' + s.replace(/"/g, '""') + '"';
    };

    const csvText = [

      fs.map(f => quote(f[1])),

      ...rows.map(r =>
        fs.map(f => quote(r[f[0]]))
      )

    ].map(row => row.join(',')).join('\r\n');

    const url = URL.createObjectURL(

      new Blob(
        ['\ufeff' + csvText],
        { type: 'text/csv;charset=utf-8' }
      )

    );

    const link = E('a', {

      href: url,
      download: 'brain-clinic-' + k + '-' + today() + '.csv'

    });

    document.body.append(link);

    link.click();

    link.remove();

    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  // RENDER PAGE

  function render() {

    if (!authed) {

      login();

      return;
    }

    shell();

    if (tab === 'home') {

      home();

    } else if (tab === 'calendar') {

      calendar();

    } else {

      list();

    }
  }

  // HASH ROUTING

  function route() {

    if (location.hash === '#admin') {

      open();

    } else if (isOpen) {

      close();

    }
  }

  document.addEventListener('click', e => {

    if (e.target.closest?.('a[href="#admin"]')) {

      e.preventDefault();

      if (location.hash === '#admin') {

        open();

      } else {

        location.hash = 'admin';

      }
    }

  });

  window.addEventListener('hashchange', route);

  route();

})();