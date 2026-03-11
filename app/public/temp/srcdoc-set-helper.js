(function () {
  function readName() {
    try {
      if (!window.name) return null;
      var o = JSON.parse(window.name);
      if (!o || typeof o !== 'object') return null;
      return {
        target: o.target || null,
        nonce: o.nonce || null,
        value: o.value || null,
      };
    } catch (e) {
      return null;
    }
  }

  function readParams() {
    var fromName = readName();
    if (fromName && fromName.target && fromName.nonce) {
      return {
        target: fromName.target,
        nonce: String(fromName.nonce),
        value: String(fromName.value || 'case_value'),
      };
    }
    try {
      var src = (document.currentScript && document.currentScript.src) || '';
      var u = new URL(src);
      return {
        target: u.searchParams.get('target') || 'xxx.aaa.lab',
        nonce: u.searchParams.get('nonce') || '',
        value: u.searchParams.get('value') || 'case_value',
      };
    } catch (e) {
      return { target: 'xxx.aaa.lab', nonce: '', value: 'case_value' };
    }
  }

  var p = readParams();
  var url = 'https://' + p.target + '/set-cookie?name=partitioned_cookie&value=' + encodeURIComponent(p.value) + '&partitioned=1&samesite=None&_=' + Date.now();

  fetch(url, { credentials: 'include' })
    .then(function () {
      parent.postMessage({ type: 'set_cookie_done', nonce: p.nonce }, '*');
    })
    .catch(function (e) {
      parent.postMessage({ type: 'set_cookie_done', nonce: p.nonce, error: (e && e.message) ? e.message : String(e) }, '*');
    });
})();
