(function () {
  var C = window.WebrunoAgent;
  if (!C || !C.url) return;
  var S = C.s || {};
  var history = [];
  var order = null;
  var busy = false;

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function field(type, ph, name) {
    var i = el('input');
    i.type = type; i.placeholder = ph; i.name = name;
    i.setAttribute('aria-label', ph);
    return i;
  }
  function post(path, data) {
    return fetch(C.url + path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) { j._status = r.status; return j; });
    });
  }

  var root = el('div', 'wra-root');
  root.dir = C.rtl ? 'rtl' : 'ltr';
  var btn = el('button', 'wra-btn', '\u{1F4AC}');
  btn.type = 'button';
  btn.setAttribute('aria-label', S.open || 'Chat');

  var box = el('div', 'wra-box');
  box.hidden = true;
  box.setAttribute('role', 'dialog');
  box.setAttribute('aria-label', C.name);

  var head = el('div', 'wra-head');
  head.appendChild(el('strong', '', C.name));
  var x = el('button', 'wra-x', '\u00D7');
  x.type = 'button';
  x.setAttribute('aria-label', S.close || 'Close');
  head.appendChild(x);

  var list = el('div', 'wra-list');
  list.setAttribute('aria-live', 'polite');
  var note = el('div', 'wra-note', S.disclosure || '');

  var chat = el('div', 'wra-chat');
  var row = el('form', 'wra-row');
  var input = el('input');
  input.type = 'text'; input.maxLength = 1000; input.placeholder = S.placeholder || '';
  input.setAttribute('aria-label', S.placeholder || 'Message');
  var send = el('button', 'wra-send', S.send || 'Send');
  send.type = 'submit';
  row.appendChild(input); row.appendChild(send);

  var links = el('div', 'wra-links');
  var humanLink = el('button', 'wra-link', S.human || '');
  humanLink.type = 'button';
  links.appendChild(humanLink);
  var orderLink = null;
  if (C.orders) {
    orderLink = el('button', 'wra-link', S.order || '');
    orderLink.type = 'button';
    links.appendChild(orderLink);
  }
  chat.appendChild(list); chat.appendChild(row); chat.appendChild(links);

  function panel(title, fields, submitText, onSubmit) {
    var p = el('form', 'wra-panel');
    p.hidden = true;
    p.appendChild(el('div', 'wra-ptitle', title));
    fields.forEach(function (f) { p.appendChild(f); });
    var ok = el('button', 'wra-send', submitText); ok.type = 'submit';
    var back = el('button', 'wra-link', S.back || ''); back.type = 'button';
    back.addEventListener('click', function () { show(chat); });
    p.appendChild(ok); p.appendChild(back);
    p.addEventListener('submit', function (e) { e.preventDefault(); onSubmit(p); });
    return p;
  }

  var oId = field('text', S.orderNumber || '', 'oid');
  var oMail = field('email', S.orderEmail || '', 'omail');
  var orderPanel = C.orders ? panel(S.order || '', [oId, oMail], S.check || '', function () {
    if (!oId.value.trim() || !oMail.value.trim()) return;
    order = { order_id: oId.value.trim(), order_email: oMail.value.trim() };
    show(chat);
    ask(S.orderMsg || 'Order status');
  }) : null;

  var lName = field('text', S.name || '', 'name');
  var lContact = field('text', S.contact || '', 'contact');
  var lMsg = el('textarea'); lMsg.rows = 3; lMsg.placeholder = S.message || ''; lMsg.maxLength = 1000;
  lMsg.setAttribute('aria-label', S.message || 'Message');
  var trap = field('text', '', 'website');
  trap.className = 'wra-trap'; trap.tabIndex = -1; trap.setAttribute('autocomplete', 'off');
  var leadPanel = panel(S.human || '', [lName, lContact, lMsg, trap], S.send || 'Send', function () {
    if (!lContact.value.trim()) { lContact.focus(); return; }
    post('lead', { name: lName.value, contact: lContact.value, message: lMsg.value, website: trap.value }).then(function (j) {
      if (j && j.ok) {
        lName.value = lContact.value = lMsg.value = '';
        show(chat);
        add('assistant', S.leadOk || 'OK');
      } else {
        show(chat);
        add('assistant', (j && j.message) || S.error);
      }
    }).catch(function () { show(chat); add('assistant', S.error); });
  });

  var views = [chat, orderPanel, leadPanel].filter(Boolean);
  function show(v) { views.forEach(function (n) { n.hidden = n !== v; }); }

  box.appendChild(head); box.appendChild(note); box.appendChild(chat);
  if (orderPanel) box.appendChild(orderPanel);
  box.appendChild(leadPanel);
  root.appendChild(box); root.appendChild(btn);
  document.body.appendChild(root);

  function add(role, text) {
    var m = el('div', 'wra-msg wra-' + role, text);
    list.appendChild(m);
    list.scrollTop = list.scrollHeight;
    return m;
  }

  function ask(text) {
    if (busy || !text) return;
    busy = true; send.disabled = true;
    add('user', text);
    var wait = add('assistant', '\u2026');
    var data = { message: text, history: history.slice(-8) };
    if (order) { data.order_id = order.order_id; data.order_email = order.order_email; }
    post('chat', data).then(function (j) {
      if (j && j.ok && j.reply) {
        wait.textContent = j.reply;
        history.push({ role: 'user', text: text }, { role: 'assistant', text: j.reply });
      } else {
        wait.textContent = (j && j.message) || S.error;
      }
    }).catch(function () { wait.textContent = S.error; })
      .then(function () { busy = false; send.disabled = false; list.scrollTop = list.scrollHeight; });
  }

  row.addEventListener('submit', function (e) {
    e.preventDefault();
    var t = input.value.trim();
    if (!t) return;
    input.value = '';
    ask(t);
  });
  humanLink.addEventListener('click', function () { show(leadPanel); });
  if (orderLink) orderLink.addEventListener('click', function () { show(orderPanel); });

  var greeted = false;
  function toggle(open) {
    box.hidden = !open;
    btn.hidden = open;
    if (open) {
      if (!greeted) { add('assistant', C.greeting); greeted = true; }
      show(chat);
      input.focus();
    }
  }
  btn.addEventListener('click', function () { toggle(true); });
  x.addEventListener('click', function () { toggle(false); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !box.hidden) toggle(false); });
})();
