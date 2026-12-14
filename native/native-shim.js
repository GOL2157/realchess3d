/* Added by scripts/vendor.mjs for the Android app. Not part of the game. */
(function () {
  var d = document;
  /* The activity is already immersive fullscreen and landscape-only, so the page's own requests are no-ops. */
  Element.prototype.requestFullscreen = Element.prototype.webkitRequestFullscreen = function () { return Promise.resolve(); };
  var css = d.createElement('style');
  css.textContent = '#fsPrompt,#rotatePrompt{display:none!important}';
  d.head.appendChild(css);

  function el(id) { return d.getElementById(id); }
  function shown(e) { return !!e && !e.hidden && getComputedStyle(e).display !== 'none' && getComputedStyle(e).visibility !== 'hidden'; }
  function key(k) {
    d.body.dispatchEvent(new KeyboardEvent('keydown', { key: k, code: k, bubbles: true }));
  }
  /* Android back button. Returns true if the game handled it; false means minimise the app. */
  window.__appBack = function () {
    var wrap = d.querySelector('.wrap'), home = !wrap || wrap.classList.contains('home');
    if (shown(el('ask'))) { el('aNo').click(); return true; }
    if (shown(el('promo')) || shown(el('gmenu'))) { key('Escape'); return true; }
    if (el('phoneUI') && !el('phoneUI').classList.contains('phone-off')) { key('Escape'); return true; }
    if (el('chatp') && el('chatp').classList.contains('open')) { el('chatx').click(); return true; }
    if (home) {
      if (el('v-single') && el('v-single').parentNode.classList.contains('sub')) { key('Escape'); return true; }
      return false;
    }
    if (shown(el('menu'))) { el('menu').click(); return true; }
    return false;
  };
})();
