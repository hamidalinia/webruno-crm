(function () {
  var C = window.WebrunoAgentAdmin;
  if (!C) return;
  var buttons = document.querySelectorAll('.wra-test');
  Array.prototype.forEach.call(buttons, function (btn) {
    btn.addEventListener('click', function () {
      var row = btn.closest('tr');
      var out = row.querySelector('.wra-test-out');
      var fd = new FormData();
      fd.append('action', 'webruno_agent_test');
      fd.append('nonce', C.nonce);
      fd.append('provider', btn.getAttribute('data-provider'));
      fd.append('key', row.querySelector('input[type=password]').value);
      fd.append('model', row.querySelector('input[type=text]').value);
      var ep = document.getElementById('webruno_agent_custom_endpoint');
      if (ep) fd.append('endpoint', ep.value);
      btn.disabled = true;
      out.style.color = '';
      out.textContent = C.s.testing;
      fetch(C.ajax, { method: 'POST', credentials: 'same-origin', body: fd })
        .then(function (r) { return r.json(); })
        .then(function (j) {
          var ok = !!(j && j.success);
          out.textContent = (j && j.data && j.data.message) || C.s.fail;
          out.style.color = ok ? '#0a7d33' : '#b32d2e';
        })
        .catch(function () { out.textContent = C.s.fail; out.style.color = '#b32d2e'; })
        .then(function () { btn.disabled = false; });
    });
  });
})();
