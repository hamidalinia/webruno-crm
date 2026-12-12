(function () {
  var C = window.WebrunoMani; var root = document.getElementById('webruno-mani');
  if (!C || !root) return;
  var list = root.querySelector('.wm-list'), statusEl = root.querySelector('.wm-status'),
      input = root.querySelector('.wm-input'), btn = root.querySelector('.wm-send');
  btn.textContent = C.s.send; input.placeholder = C.s.placeholder;
  var timer = null, waiting = false, tries = 0, lastCount = -1;

  function call(op, extra) {
    var fd = new FormData();
    fd.append('action', 'webruno_mani'); fd.append('nonce', C.nonce); fd.append('op', op);
    Object.keys(extra || {}).forEach(function (k) { fd.append(k, extra[k]); });
    return fetch(C.ajax, { method: 'POST', credentials: 'same-origin', body: fd })
      .then(function (r) { return r.json().catch(function () { return {}; }); });
  }
  function say(code) {
    var m = { busy: C.s.busy, offline: C.s.offline, no_credit: C.s.credit };
    return m[code] || C.s.error;
  }
  var acc = root.querySelector('.wm-account');
  function loadAccount() {
    if (!acc) return;
    call('account').then(function (j) {
      if (!j || !j.success) return;
      var d = j.data, parts = [];
      parts.push(C.s.plan + ': ' + ((C.s.plans && C.s.plans[d.plan]) || d.plan));
      if (d.expireDate) {
        var dt = new Date(d.expireDate), txt = isNaN(dt.getTime()) ? '' : dt.toLocaleDateString(document.documentElement.lang || undefined);
        if (txt) parts.push(C.s.expires + ': ' + txt + (!d.expired && d.daysLeft != null ? ' (' + C.s.days_left.replace('%d', d.daysLeft) + ')' : ''));
      }
      parts.push(C.s.credit_left + ': ' + d.aiCredit);
      acc.textContent = '';
      acc.appendChild(el('span', '', parts.join('  ·  ')));
      if (d.expired) acc.appendChild(el('strong', 'wm-expired', C.s.expired));
      acc.classList.toggle('wm-low', d.aiCredit <= 0);
      acc.hidden = false;
    });
  }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }

  function render(d) {
    var atBottom = list.scrollHeight - list.scrollTop - list.clientHeight < 80;
    list.textContent = '';
    if (!d.messages.length) list.appendChild(el('div', 'wm-msg wm-agent')).appendChild(el('div', 'wm-bubble', C.s.empty));
    d.messages.forEach(function (m) {
      var row = el('div', 'wm-msg wm-' + m.role), b = el('div', 'wm-bubble'); b.setAttribute('dir', 'auto');
      b.appendChild(document.createTextNode(m.text));
      (m.cards || []).forEach(function (c) {
        b.appendChild(el('span', 'wm-chip ' + (c.ok ? 'ok' : 'bad'), (c.ok ? C.s.done : C.s.failed) + ' ' + c.label + (c.detail ? ' ' + c.detail : '') + (!c.ok && c.error ? ' (' + c.error + ')' : '')));
      });
      if (m.proposal && m.proposal.status === 'pending') {
        var p = el('div', 'wm-prop'); p.appendChild(el('strong', '', C.s.waiting));
        m.proposal.items.forEach(function (it) { p.appendChild(el('div', '', '• ' + it.label + (it.detail ? ' ' + it.detail : ''))); });
        p.appendChild(act(m.id, 'approve', C.s.approve, 'button button-primary')); p.appendChild(act(m.id, 'reject', C.s.reject, 'button'));
        b.appendChild(p);
      }
      if (m.undo === 'available') b.appendChild(act(m.id, 'undo', C.s.undo, 'button-link'));
      row.appendChild(b); list.appendChild(row);
    });
    if (atBottom || d.messages.length !== lastCount) list.scrollTop = list.scrollHeight;
    lastCount = d.messages.length;
    statusEl.hidden = d.status !== 'running'; statusEl.textContent = d.status === 'running' ? (d.progress || C.s.working) : '';
  }
  function act(id, a, label, cls) {
    var b = el('button', cls, label); b.type = 'button';
    b.addEventListener('click', function () {
      b.disabled = true;
      call('action', { messageId: id, act: a }).then(function (j) { if (!j.success) showError(j); poll(true); });
    });
    return b;
  }
  function showError(j) { statusEl.hidden = false; statusEl.textContent = say(j && j.data && j.data.code); }

  function load() {
    return call('view').then(function (j) {
      if (!j.success) { showError(j); return null; }
      render(j.data); return j.data;
    });
  }
  function poll(fast) {
    clearTimeout(timer); tries = 0;
    (function tick() {
      load().then(function (d) {
        tries++;
        var running = d && d.status === 'running';
        var last = d && d.messages[d.messages.length - 1];
        if (waiting && !running && last && last.role === 'agent') waiting = false;
        if ((running || waiting) && tries < 90) timer = setTimeout(tick, 2500);
      });
    })();
  }
  function send() {
    var t = input.value.trim(); if (!t || btn.disabled) return;
    btn.disabled = true;
    call('send', { text: t }).then(function (j) {
      btn.disabled = false;
      if (!j.success) { showError(j); return; }
      input.value = ''; waiting = true; poll(true);
    });
  }
  btn.addEventListener('click', send);
  input.addEventListener('keydown', function (e) { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) send(); });
  loadAccount();
  poll(false);
})();
