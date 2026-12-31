// Older scheduled articles may lack a static navigation bar.
(() => {
  if (document.getElementById('tb-nav')) return;
  /*NP_FALLBACK*/
  document.body.insertAdjacentHTML('afterbegin',
    document.documentElement.lang.startsWith('en') ? EN_HTML : ZH_HTML);
})();
