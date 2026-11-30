/* EasyKick: script condiviso (menu, ritaglio delle schermate d'esempio, fascia iscritti, link store Android). Nessun tracciamento. */
(function () {
  'use strict';
  /* Menu */
  var h = document.querySelector('.site-header');
  if (h) {
    var b = h.querySelector('.burger');
    if (b) b.addEventListener('click', function () { var o = h.classList.toggle('menu-open'); b.setAttribute('aria-expanded', o); });
    h.querySelectorAll('.dd>button').forEach(function (x) {
      x.addEventListener('click', function (e) {
        var d = x.parentNode, o = !d.classList.contains('open');
        h.querySelectorAll('.dd').forEach(function (y) { y.classList.remove('open'); y.firstChild.setAttribute('aria-expanded', false); });
        if (o) { d.classList.add('open'); x.setAttribute('aria-expanded', true); }
        e.stopPropagation();
      });
    });
    document.addEventListener('click', function (e) { if (!h.contains(e.target)) h.querySelectorAll('.dd').forEach(function (y) { y.classList.remove('open'); }); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') h.querySelectorAll('.dd').forEach(function (y) { y.classList.remove('open'); }); });
  }

  /* Schermate d'esempio: ritaglio delle foto (data-c = file|largh|alt|x|y|largh. ritaglio) */
  document.querySelectorAll('[data-c]').forEach(function (e) {
    var p = e.dataset.c.split('|'), W = +p[1], H = +p[2], x = +p[3], y = +p[4], w = +p[5], s = e.parentElement.clientWidth / w;
    e.style.backgroundImage = 'url(' + p[0] + ')';
    e.style.backgroundSize = (W * s) + 'px ' + (H * s) + 'px';
    e.style.backgroundPosition = (-x * s) + 'px ' + (-y * s) + 'px';
  });

  /* Fascia iscritti: il numero sta nel testo della pagina (HTML), qui solo l'effetto contatore.
     Senza JavaScript, o con prefers-reduced-motion, resta il numero scritto. */
  var num = document.querySelector('.proof-n');
  if (num && 'IntersectionObserver' in window && !(window.matchMedia && matchMedia('(prefers-reduced-motion:reduce)').matches)) {
    var n = parseInt(num.textContent, 10), raf = 0;
    if (n > 0) {
      num.style.minWidth = String(n).length + 'ch';
      var run = function () {
        var t0 = null;
        num.textContent = 0;
        raf = requestAnimationFrame(function f(t) {
          if (!t0) t0 = t;
          var p = Math.min((t - t0) / 1400, 1);
          num.textContent = Math.round(n * (1 - Math.pow(1 - p, 3)));
          if (p < 1) raf = requestAnimationFrame(f); else num.textContent = n;
        });
      };
      new IntersectionObserver(function (en, ob) { if (en[0].isIntersecting) { ob.disconnect(); run(); } }, { threshold: 0.5 }).observe(num.closest('.proof-band'));
    }
  }

  /* Pulsante «Scarica l'app»: su Android porta a Google Play */
  var app = document.getElementById('btn-app');
  if (app && /android/i.test(navigator.userAgent)) app.href = 'https://play.google.com/store/apps/details?id=it.easykick.app';
})();
