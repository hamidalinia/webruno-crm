/**
 * Mani, the Webruno AI site manager: chat screen inside wp-admin.
 * Plain JavaScript, no build step. Everything the server sends is written with textContent / createTextNode,
 * never as HTML. Pure helpers live in mani-core.js (tested with node --test).
 */
(function () {
  'use strict';
  var C = window.WebrunoMani, K = window.WebrunoManiCore, root = document.getElementById('webruno-mani');
  if (!C || !K || !root) return;
  var S = C.s || {};
  var SVGNS = 'http://www.w3.org/2000/svg';
  var reduce = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  var ICONS = {
    spark: ['M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3z', 'M19 15l.7 1.8 1.8.7-1.8.7L19 20l-.7-1.8-1.8-.7 1.8-.7.7-1.8z'],
    up: ['M12 19V5', 'M6 11l6-6 6 6'],
    down: ['M12 5v14', 'M6 13l6 6 6-6'],
    check: ['M5 12.5l4.2 4.2L19 7'],
    x: ['M6 6l12 12', 'M18 6L6 18'],
    clock: ['M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z', 'M12 7v5l3 2'],
    chevron: ['M6 9l6 6 6-6'],
    copy: ['M9 9h10v10H9z', 'M5 15V5h10'],
    dots: ['M6 12h.01', 'M12 12h.01', 'M18 12h.01'],
  };

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function add(parent) {
    for (var i = 1; i < arguments.length; i++) if (arguments[i]) parent.appendChild(arguments[i]);
    return parent;
  }
  function icon(name, size) {
    var svg = document.createElementNS(SVGNS, 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('width', String(size || 18));
    svg.setAttribute('height', String(size || 18));
    svg.setAttribute('fill', 'none');
    svg.setAttribute('stroke', 'currentColor');
    svg.setAttribute('stroke-width', '2');
    svg.setAttribute('stroke-linecap', 'round');
    svg.setAttribute('stroke-linejoin', 'round');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('focusable', 'false');
    (ICONS[name] || []).forEach(function (d) {
      var p = document.createElementNS(SVGNS, 'path');
      p.setAttribute('d', d);
      svg.appendChild(p);
    });
    return svg;
  }
  function button(cls, label, text) {
    var b = el('button', cls, text);
    b.type = 'button';
    if (label) { b.setAttribute('aria-label', label); b.title = label; }
    return b;
  }

  // ── rich text (bold, code, https links, lists, headings), all through the DOM ──
  function tokens(parent, list) {
    list.forEach(function (t) {
      var n;
      if (t.t === 'bold') n = el('strong', '', t.v);
      else if (t.t === 'code') { n = el('code', 'wm-code', t.v); n.setAttribute('dir', 'ltr'); }
      else if (t.t === 'link') {
        n = el('a', '', t.v);
        n.href = t.href;
        n.target = '_blank';
        n.rel = 'noopener noreferrer';
      } else n = document.createTextNode(t.v);
      parent.appendChild(n);
    });
  }
  function renderRich(box, text) {
    box.textContent = '';
    K.blocks(text).forEach(function (b) {
      var row, body;
      if (b.type === 'gap') { box.appendChild(el('div', 'wm-gap')); return; }
      if (b.type === 'li') {
        row = el('div', 'wm-li');
        body = el('div', 'wm-li-b');
        body.setAttribute('dir', 'auto');
        tokens(body, b.tokens);
        add(row, el('span', 'wm-li-m', b.marker), body);
      } else {
        row = el('div', b.type === 'h' ? 'wm-h' : 'wm-p');
        row.setAttribute('dir', 'auto');
        tokens(row, b.tokens);
      }
      box.appendChild(row);
    });
  }

  // ── state ──
  var st = {
    messages: [], running: false, progress: '', live: [], agent: C.agentName || S.mani || 'Mani',
    account: null, noCredit: false, pending: null, sending: false, waiting: false, waitUntil: 0,
    errors: 0, tries: 0, first: true, stick: true, known: {}, rows: {}, open: {}, liveSig: '',
  };
  var ui = {}, timer = null, noticeTimer = null;

  // ── server calls (all go through admin-ajax.php with the nonce; the browser never sees the token) ──
  function call(op, extra) {
    var fd = new FormData();
    fd.append('action', 'webruno_mani');
    fd.append('nonce', C.nonce);
    fd.append('op', op);
    Object.keys(extra || {}).forEach(function (k) { fd.append(k, extra[k]); });
    return fetch(C.ajax, { method: 'POST', credentials: 'same-origin', body: fd })
      .then(function (r) { return r.json().catch(function () { return {}; }); })
      .catch(function () { return { success: false, data: { code: 'offline' } }; });
  }
  function errText(j) {
    var code = j && j.data && j.data.code;
    var m = { busy: S.busy, offline: S.offline, no_credit: S.credit, mani_unavailable: S.offline };
    return m[code] || S.error;
  }

  // ── build the screen once ──
  function build() {
    root.textContent = '';
    root.classList.add('wm-ready');
    var shell = el('div', 'wm-shell');

    var head = el('header', 'wm-head');
    var av = el('div', 'wm-avatar wm-avatar-lg');
    av.appendChild(icon('spark', 22));
    var tt = el('div', 'wm-headtext');
    add(tt, el('div', 'wm-title', S.mani), el('div', 'wm-sub', S.subtitle));
    ui.account = el('div', 'wm-account');
    ui.account.hidden = true;
    add(head, av, tt, ui.account);

    ui.banner = el('div', 'wm-banner');
    ui.banner.setAttribute('role', 'status');
    ui.banner.hidden = true;

    ui.scroll = el('div', 'wm-scroll');
    ui.scroll.setAttribute('role', 'log');
    ui.scroll.setAttribute('aria-label', S.mani);
    ui.scroll.tabIndex = 0;
    ui.thread = el('div', 'wm-thread');
    ui.tail = el('div', 'wm-tail');
    ui.thread.appendChild(ui.tail);
    ui.scroll.appendChild(ui.thread);
    ui.jump = button('wm-jump', S.jump);
    add(ui.jump, icon('down', 16), el('span', '', S.jump));
    ui.jump.hidden = true;

    ui.notice = el('div', 'wm-notice');
    ui.notice.setAttribute('role', 'alert');
    ui.notice.hidden = true;
    ui.noticeText = el('span', 'wm-notice-t');
    var nx = button('wm-notice-x', S.dismiss);
    nx.appendChild(icon('x', 14));
    nx.addEventListener('click', hideNotice);
    add(ui.notice, ui.noticeText, nx);

    ui.form = el('form', 'wm-composer');
    ui.form.setAttribute('novalidate', 'novalidate');
    var box = el('div', 'wm-inputbox');
    ui.input = el('textarea', 'wm-input');
    ui.input.rows = 1;
    ui.input.maxLength = K.MAX_LEN;
    ui.input.placeholder = S.placeholder_short || S.placeholder;
    ui.input.setAttribute('aria-label', S.placeholder);
    ui.input.setAttribute('dir', 'auto');
    ui.send = button('wm-send', S.send);
    ui.send.type = 'submit';
    add(box, ui.input, ui.send);
    var foot = el('div', 'wm-foot');
    ui.hint = el('span', 'wm-hint', S.hint);
    ui.count = el('span', 'wm-count');
    add(foot, ui.hint, ui.count);
    add(ui.form, box, foot);

    ui.sr = el('div', 'wm-sr');
    ui.sr.setAttribute('role', 'status');
    ui.sr.setAttribute('aria-live', 'polite');

    add(shell, head, ui.banner, ui.scroll, ui.jump, ui.notice, ui.form, ui.sr);
    root.appendChild(shell);

    ui.scroll.addEventListener('scroll', onScroll);
    ui.jump.addEventListener('click', function () { st.stick = true; toBottom(true); ui.jump.hidden = true; });
    ui.input.addEventListener('input', function () { autosize(); updateComposer(); });
    ui.input.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && e.keyCode !== 229) { e.preventDefault(); send(); }
    });
    ui.form.addEventListener('submit', function (e) { e.preventDefault(); send(); });
    document.addEventListener('visibilitychange', function () {
      if (!document.hidden && (isActive() || st.errors)) poll(true);
    });
  }

  function autosize() {
    ui.input.style.height = 'auto';
    ui.input.style.height = Math.min(ui.input.scrollHeight, 168) + 'px';
  }
  function onScroll() {
    var near = ui.scroll.scrollHeight - ui.scroll.scrollTop - ui.scroll.clientHeight < 80;
    st.stick = near;
    if (near) ui.jump.hidden = true;
  }
  function toBottom(force) {
    if (!force && !st.stick) { ui.jump.hidden = false; return; }
    ui.scroll.scrollTop = ui.scroll.scrollHeight;
  }

  function showNotice(text) {
    ui.noticeText.textContent = text;
    ui.notice.hidden = false;
    clearTimeout(noticeTimer);
    noticeTimer = setTimeout(hideNotice, 12000);
  }
  function hideNotice() { ui.notice.hidden = true; clearTimeout(noticeTimer); }

  // ── account strip + banners (plan, expiry, AI credit) ──
  function chip(text, cls) { return el('span', 'wm-chip' + (cls ? ' ' + cls : ''), text); }
  function renderAccount() {
    var d = st.account;
    if (!d) return;
    var a = ui.account, dt, txt;
    a.textContent = '';
    a.appendChild(chip((S.plan || 'Plan') + ': ' + ((S.plans && S.plans[d.plan]) || d.plan)));
    if (d.expireDate) {
      dt = new Date(d.expireDate);
      txt = isNaN(dt.getTime()) ? '' : dt.toLocaleDateString(document.documentElement.lang || undefined);
      if (txt) a.appendChild(chip((S.expires || 'Expires') + ': ' + txt + (!d.expired && d.daysLeft != null ? ' (' + K.fill(S.days_left, d.daysLeft) + ')' : ''), d.expired ? 'wm-chip-bad' : ''));
    }
    a.appendChild(chip((S.credit_left || 'AI credit') + ': ' + d.aiCredit, d.aiCredit <= 0 ? 'wm-chip-warn' : ''));
    a.hidden = false;
    st.noCredit = d.aiCredit <= 0;
    var msg = d.expired ? S.expired : (st.noCredit ? S.credit : '');
    ui.banner.textContent = '';
    if (msg) {
      ui.banner.appendChild(el('span', '', msg));
      if (C.upgradeUrl) {
        var l = el('a', 'wm-banner-a', S.upgrade);
        l.href = C.upgradeUrl;
        l.target = '_blank';
        l.rel = 'noopener noreferrer';
        ui.banner.appendChild(l);
      }
    }
    ui.banner.hidden = !msg;
    updateComposer();
  }
  function loadAccount() {
    call('account').then(function (j) {
      if (!j || !j.success) return;
      st.account = j.data;
      renderAccount();
    });
  }

  // ── steps: the work behind an answer, like a "thinking" line you can open ──
  function stepRow(s) {
    var row = el('div', 'wm-step wm-step-' + (s.status || 'ok'));
    var ic = s.status === 'running' ? el('span', 'wm-spin wm-spin-sm') : icon(s.status === 'error' ? 'x' : (s.kind === 'tool' ? 'check' : 'dots'), 15);
    var body = el('div', 'wm-step-b');
    body.appendChild(el('div', 'wm-step-l' + (s.kind === 'tool' ? ' wm-strong' : ''), s.label));
    if (s.say) body.appendChild(el('div', 'wm-step-s', s.say));
    if (s.kind === 'tool' && s.detail) body.appendChild(el('div', 'wm-step-d', s.detail));
    if (s.status === 'error' && s.summary) body.appendChild(el('div', 'wm-step-e', s.summary));
    add(row, el('span', 'wm-step-i', null), body);
    row.firstChild.appendChild(ic);
    if (s.ms) row.appendChild(el('span', 'wm-step-ms', K.fill(S.seconds, K.seconds(s.ms))));
    return row;
  }
  function stepsView(key, steps, live, label) {
    var sum = K.summarizeSteps(steps);
    if (!live && !sum.count) return null;
    var wrap = el('div', 'wm-steps' + (live ? ' wm-steps-live' : ''));
    var head = button('wm-steps-head');
    var open = !!st.open[key];
    head.setAttribute('aria-expanded', open ? 'true' : 'false');
    var txt = live ? (sum.running || label || S.thinking)
      : (sum.tools ? K.fill(S.steps_done, sum.tools) : S.thought) + ' · ' + K.fill(S.seconds, K.seconds(sum.ms));
    add(head, live ? el('span', 'wm-spin wm-spin-sm') : icon('dots', 16), el('span', 'wm-steps-t', txt), icon('chevron', 16));
    head.lastChild.setAttribute('class', 'wm-chev');
    var body = el('div', 'wm-steps-body');
    body.hidden = !open;
    steps.forEach(function (s) { if (s && typeof s === 'object') body.appendChild(stepRow(s)); });
    if (live && !sum.count) body.appendChild(el('div', 'wm-step-s', S.working));
    head.addEventListener('click', function () {
      var now = body.hidden;
      body.hidden = !now;
      st.open[key] = now;
      head.setAttribute('aria-expanded', now ? 'true' : 'false');
    });
    return add(wrap, head, body);
  }

  // ── cards: what Mani did, what waits for approval, undo ──
  function itemRow(it, iconName, cls) {
    var row = el('div', 'wm-crow ' + (cls || ''));
    var body = el('div', 'wm-crow-b');
    body.appendChild(el('div', 'wm-crow-l', it.label + (it.irreversible ? ' · ' + S.irreversible : '')));
    if (it.error) body.appendChild(el('div', 'wm-crow-e', it.error));
    else if (it.detail) body.appendChild(el('div', 'wm-crow-d', it.detail));
    add(row, el('span', 'wm-crow-i', null), body);
    row.firstChild.appendChild(icon(iconName, 16));
    return row;
  }
  function cardsView(m) {
    var out = [], box, btns;
    if (m.cards && m.cards.length) {
      box = el('div', 'wm-box');
      m.cards.forEach(function (c) { box.appendChild(itemRow(c, c.ok ? 'check' : 'x', c.ok ? 'wm-ok' : 'wm-bad')); });
      if (m.undo === 'available') {
        var u = button('wm-linkbtn', null, S.undo);
        u.addEventListener('click', function () { act(m.id, 'undo', [u]); });
        box.appendChild(u);
      } else if (m.undo === 'undone') box.appendChild(el('div', 'wm-muted', S.undone));
      out.push(box);
    }
    if (m.proposal) {
      var waiting = m.proposal.status === 'pending';
      box = el('div', 'wm-box wm-prop' + (waiting ? ' wm-prop-wait' : ''));
      if (waiting) box.appendChild(el('div', 'wm-prop-h', S.waiting));
      m.proposal.items.forEach(function (it) { box.appendChild(itemRow(it, 'clock', waiting ? 'wm-warn' : 'wm-dim')); });
      if (waiting) {
        var ok = button('wm-btn wm-btn-primary', null, S.approve), no = button('wm-btn', null, S.reject);
        btns = [ok, no];
        ok.addEventListener('click', function () { act(m.id, 'approve', btns); });
        no.addEventListener('click', function () { act(m.id, 'reject', btns); });
        box.appendChild(add(el('div', 'wm-actions'), ok, no));
      } else if (m.proposal.status === 'rejected' || m.proposal.status === 'approved') {
        box.appendChild(el('div', 'wm-muted', m.proposal.status === 'rejected' ? S.rejected : S.approved));
      }
      out.push(box);
    }
    return out;
  }

  // ── copy ──
  function copyText(text, btn) {
    function done() {
      btn.classList.add('wm-copied');
      btn.title = S.copied;
      btn.setAttribute('aria-label', S.copied);
      setTimeout(function () { btn.classList.remove('wm-copied'); btn.title = S.copy; btn.setAttribute('aria-label', S.copy); }, 1600);
    }
    function fallback() {
      var t = el('textarea', 'wm-sr');
      t.value = text;
      document.body.appendChild(t);
      t.select();
      try { if (document.execCommand('copy')) done(); } catch (e) { /* not possible here */ }
      document.body.removeChild(t);
    }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, fallback);
    else fallback();
  }

  // ── messages ──
  function typeInto(box, text) {
    var n = 0, total = text.length, step = K.revealStep(total), started = 0;
    function tick() {
      // the row is put into the page right after it is built: wait for it (a row that never arrives shows the full text)
      if (!box.isConnected) {
        if (++started > 20) renderRich(box, text);
        else setTimeout(tick, 16);
        return;
      }
      n = Math.min(total, n + step);
      renderRich(box, text.slice(0, n));
      toBottom(false);
      if (n < total) setTimeout(tick, 16);
    }
    setTimeout(tick, 0);
  }
  function buildRow(m, id, animate) {
    var row, bub, main, tools, cp, txt;
    if (m.role === 'owner') {
      row = el('div', 'wm-row wm-owner');
      bub = el('div', 'wm-obubble');
      renderRich(bub, m.text);
      return add(row, bub);
    }
    row = el('div', 'wm-row wm-agent');
    var av = el('div', 'wm-avatar');
    av.appendChild(icon('spark', 16));
    main = el('div', 'wm-main');
    main.appendChild(el('div', 'wm-name', st.agent));
    var steps = stepsView(id, m.steps || [], false);
    if (steps) main.appendChild(steps);
    txt = el('div', 'wm-text');
    if (animate && !reduce && m.text.length < 4000) typeInto(txt, m.text);
    else renderRich(txt, m.text);
    main.appendChild(txt);
    cardsView(m).forEach(function (c) { main.appendChild(c); });
    if (m.text) {
      tools = el('div', 'wm-tools');
      cp = button('wm-tool', S.copy);
      cp.appendChild(icon('copy', 15));
      cp.addEventListener('click', function () { copyText(K.plain(m.text), cp); });
      main.appendChild(add(tools, cp));
    }
    return add(row, av, main);
  }
  function syncMessages() {
    var seen = {};
    st.messages.forEach(function (m, i) {
      var id = m.id || 'm' + i, sig = K.messageSig(m), r = st.rows[id], fresh;
      seen[id] = true;
      if (!r) r = st.rows[id] = { el: null, sig: '' };
      if (r.sig === sig && r.el) return;
      fresh = !st.known[id];
      var node = buildRow(m, id, !st.first && fresh && m.role === 'agent');
      if (r.el && r.el.parentNode) r.el.parentNode.replaceChild(node, r.el);
      else ui.thread.insertBefore(node, ui.tail);
      r.el = node;
      r.sig = sig;
      if (fresh && !st.first && m.role === 'agent') announce(m);
      st.known[id] = true;
    });
    Object.keys(st.rows).forEach(function (id) {
      if (seen[id]) return;
      if (st.rows[id].el && st.rows[id].el.parentNode) st.rows[id].el.parentNode.removeChild(st.rows[id].el);
      delete st.rows[id];
    });
  }
  function announce(m) { ui.sr.textContent = K.plain(m.text).slice(0, 300); }

  // ── the end of the thread: my message while it is being sent, and the live "working" row ──
  function renderTail() {
    var t = ui.tail, sig, row, av, main, v;
    sig = JSON.stringify([st.pending && st.pending.text, st.sending || st.running || st.waiting, st.live, st.progress]);
    if (sig === st.liveSig) return;
    st.liveSig = sig;
    t.textContent = '';
    if (st.pending) {
      row = el('div', 'wm-row wm-owner');
      var b = el('div', 'wm-obubble wm-sending');
      renderRich(b, st.pending.text);
      t.appendChild(add(row, b));
    }
    if (st.sending || st.running || (st.waiting && Date.now() < st.waitUntil)) {
      row = el('div', 'wm-row wm-agent wm-liverow');
      av = el('div', 'wm-avatar');
      av.appendChild(icon('spark', 16));
      main = el('div', 'wm-main');
      v = stepsView('live', st.live, true, st.progress);
      main.appendChild(v);
      t.appendChild(add(row, av, main));
    }
  }
  function updateEmpty() {
    var has = st.messages.length || st.pending;
    if (has && ui.empty) { ui.empty.parentNode.removeChild(ui.empty); ui.empty = null; }
    if (!has && !ui.empty) {
      var e = el('div', 'wm-empty'), av = el('div', 'wm-avatar wm-avatar-xl'), chips = el('div', 'wm-suggest');
      av.appendChild(icon('spark', 30));
      (S.suggestions || []).forEach(function (s) {
        var c = button('wm-suggest-c', null, s);
        c.addEventListener('click', function () { send(s); });
        chips.appendChild(c);
      });
      add(e, av, el('h2', 'wm-empty-t', S.empty_title), el('p', 'wm-empty-p', S.empty_text), chips, el('p', 'wm-empty-n', S.about));
      ui.empty = e;
      ui.thread.insertBefore(e, ui.thread.firstChild);
    }
  }

  function updateComposer() {
    var len = ui.input.value.length, can = K.canSend({ text: ui.input.value, sending: st.sending, running: st.running, noCredit: st.noCredit });
    ui.send.disabled = !can;
    var busy = st.sending || st.running;
    ui.send.classList.toggle('wm-busy', busy);
    ui.send.textContent = '';
    ui.send.appendChild(busy ? el('span', 'wm-spin wm-spin-w') : icon('up', 20));
    ui.send.title = busy ? S.working : S.send;
    ui.count.textContent = len > K.MAX_LEN - 400 ? len + '/' + K.MAX_LEN : '';
  }

  function render() {
    syncMessages();
    renderTail();
    updateEmpty();
    updateComposer();
    toBottom(false);
  }

  // ── data flow ──
  function ownersCount() {
    return st.messages.filter(function (m) { return m.role === 'owner'; }).length;
  }
  function isActive() {
    return st.running || (st.waiting && Date.now() < st.waitUntil);
  }
  function apply(d) {
    var wasRunning = st.running;
    st.messages = d.messages || [];
    st.running = d.status === 'running';
    st.progress = d.progress || '';
    st.live = Array.isArray(d.live) ? d.live : [];
    if (d.agent) st.agent = String(d.agent);
    if (st.pending && K.pendingResolved(st.messages, st.pending)) st.pending = null;
    if (st.waiting && !st.pending && K.answerArrived(st.messages, st.running)) {
      st.waiting = false;
      loadAccount(); // the credit went down while Mani worked
    } else if (wasRunning && !st.running && !st.waiting) loadAccount();
    render();
    st.first = false;
  }
  function load() {
    return call('view').then(function (j) {
      if (!j || !j.success) {
        st.errors++;
        showNotice(errText(j));
        return false;
      }
      if (st.errors) hideNotice();
      st.errors = 0;
      apply(j.data);
      return true;
    });
  }
  function schedule() {
    clearTimeout(timer);
    if (st.errors > 8) return;
    var d = K.nextPollDelay({ active: isActive(), hidden: document.hidden, errors: st.errors, tries: st.tries });
    if (d) timer = setTimeout(tick, d);
  }
  function tick() {
    st.tries++;
    load().then(schedule);
  }
  function poll(now) {
    clearTimeout(timer);
    st.tries = 0;
    if (now) tick(); else schedule();
  }
  function expectAnswer() {
    st.waiting = true;
    st.waitUntil = Date.now() + 180000;
  }

  function send(textOverride) {
    var t = String(textOverride != null ? textOverride : ui.input.value).trim();
    if (!K.canSend({ text: t, sending: st.sending, running: st.running, noCredit: st.noCredit })) {
      if (st.noCredit) showNotice(S.credit);
      else if (st.running) showNotice(S.busy);
      return;
    }
    hideNotice();
    st.sending = true;
    st.pending = { text: t, ownersBefore: ownersCount() };
    if (textOverride == null) { ui.input.value = ''; autosize(); }
    st.stick = true;
    render();
    toBottom(true);
    call('send', { text: t }).then(function (j) {
      st.sending = false;
      if (!j || !j.success) {
        st.pending = null;
        if (textOverride == null) { ui.input.value = t; autosize(); }
        if (j && j.data && j.data.code === 'no_credit') { st.noCredit = true; loadAccount(); }
        showNotice(errText(j));
        if (j && j.data && j.data.code === 'busy') poll(true);
        render();
        return;
      }
      expectAnswer();
      render();
      poll(true);
    });
  }
  function act(id, a, btns) {
    btns.forEach(function (b) { b.disabled = true; });
    call('action', { messageId: id, act: a }).then(function (j) {
      if (!j || !j.success) {
        showNotice(errText(j));
        btns.forEach(function (b) { b.disabled = false; });
        return;
      }
      expectAnswer();
      render();
      poll(true);
    });
  }

  build();
  render();
  loadAccount();
  load().then(schedule);
})();
