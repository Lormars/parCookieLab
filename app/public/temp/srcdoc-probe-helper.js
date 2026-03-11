(function () {
  function readName() {
    try {
      if (!window.name) return null;
      var o = JSON.parse(window.name);
      if (!o || typeof o !== 'object') return null;
      return {
        target: o.target || null,
        nonce: o.nonce || null,
      };
    } catch (e) {
      return null;
    }
  }

  function readParams() {
    var fromName = readName();
    if (fromName && fromName.target && fromName.nonce) {
      return {
        target: String(fromName.target),
        nonce: String(fromName.nonce),
      };
    }
    try {
      var src = (document.currentScript && document.currentScript.src) || '';
      var u = new URL(src);
      return {
        target: u.searchParams.get('target') || 'xxx.aaa.lab',
        nonce: u.searchParams.get('nonce') || '',
      };
    } catch (e) {
      return { target: 'xxx.aaa.lab', nonce: '' };
    }
  }

  var p = readParams();
  var jsOrigin;
  try { jsOrigin = location.origin; } catch (e) { jsOrigin = 'error:' + e.message; }

  fetch('https://' + p.target + '/echo-cookies?nonce=' + encodeURIComponent(p.nonce), { credentials: 'include' })
    .then(function (r) { return r.json(); })
    .then(function (d) {
      parent.postMessage({ type: 'probe_srcdoc_done', nonce: p.nonce, result: d, jsOrigin: jsOrigin }, '*');
    })
    .catch(function (e) {
      parent.postMessage({ type: 'probe_srcdoc_done', nonce: p.nonce, error: (e && e.message) ? e.message : String(e), jsOrigin: jsOrigin }, '*');
    });
})();
