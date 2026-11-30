/* EasyKick: script condiviso (menu, ritaglio delle schermate d'esempio, fascia iscritti, bottone fisso, link store Android). Nessun tracciamento. */
(function () {
  'use strict';
  var IO = 'IntersectionObserver' in window;

  /* Menu */
  var h = document.querySelector('.site-header');
  if (h) {
    var b = h.querySelector('.burger');
    var nav = h.querySelector('.nav');
    var closeDD = function () {
      h.querySelectorAll('.dd').forEach(function (y) {
        y.classList.remove('open');
        var t = y.querySelector('button');
        if (t) t.setAttribute('aria-expanded', 'false');
      });
    };
    var setMenu = function (o) {
      h.classList.toggle('menu-open', o);
      if (b) {
        b.setAttribute('aria-expanded', String(o));
        b.setAttribute('aria-label', o ? 'Chiudi il menu' : 'Apri il menu');
      }
    };
    if (b) b.addEventListener('click', function () {
      var o = !h.classList.contains('menu-open');
      setMenu(o);
      if (o && nav) { var f = nav.querySelector('a,button'); if (f) f.focus(); }
    });
    h.querySelectorAll('.dd>button').forEach(function (x) {
      x.addEventListener('click', function (e) {
        var d = x.parentNode, o = !d.classList.contains('open');
        closeDD();
        if (o) { d.classList.add('open'); x.setAttribute('aria-expanded', 'true'); }
        e.stopPropagation();
      });
    });
    /* un link del menu chiude il menu (anche se porta a un'ancora della stessa pagina) */
    if (nav) nav.addEventListener('click', function (e) {
      if (e.target.closest('a')) { setMenu(false); closeDD(); }
    });
    /* il focus che esce da una tendina la chiude */
    h.querySelectorAll('.dd').forEach(function (d) {
      d.addEventListener('focusout', function (e) {
        if (e.relatedTarget && !d.contains(e.relatedTarget)) {
          d.classList.remove('open');
          var t = d.querySelector('button');
          if (t) t.setAttribute('aria-expanded', 'false');
        }
      });
    });
    document.addEventListener('click', function (e) { if (!h.contains(e.target)) closeDD(); });
    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape') return;
      closeDD();
      if (h.classList.contains('menu-open')) { setMenu(false); if (b) b.focus(); }
    });
  }

  /* Schermate d'esempio: ritaglio delle foto (data-c = file|largh|alt|x|y|largh. ritaglio).
     La foto si carica solo quando il ritaglio e' davvero in vista. */
  var crop = function (e) {
    var p = e.dataset.c.split('|'), W = +p[1], H = +p[2], x = +p[3], y = +p[4], w = +p[5], s = e.parentElement.clientWidth / w;
    e.style.backgroundImage = 'url(' + p[0] + ')';
    e.style.backgroundSize = (W * s) + 'px ' + (H * s) + 'px';
    e.style.backgroundPosition = (-x * s) + 'px ' + (-y * s) + 'px';
  };
  var crops = document.querySelectorAll('[data-c]');
  if (IO) {
    var cio = new IntersectionObserver(function (en) {
      en.forEach(function (r) { if (r.isIntersecting) { crop(r.target); cio.unobserve(r.target); } });
    }, { rootMargin: '200px' });
    crops.forEach(function (e) { cio.observe(e); });
  } else {
    crops.forEach(crop);
  }

  /* Fascia iscritti: il numero sta nel testo della pagina (HTML), qui solo l'effetto contatore.
     Senza JavaScript, o con prefers-reduced-motion, resta il numero scritto. */
  var num = document.querySelector('.proof-n');
  if (num && IO && !(window.matchMedia && matchMedia('(prefers-reduced-motion:reduce)').matches)) {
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

  /* Bottone fisso «Richiedi una demo» (telefono): compare dopo i pulsanti dell'hero e sparisce
     quando il modulo e' in vista; mentre c'e', il bottone dell'header si nasconde. */
  var st = document.querySelector('.sticky-demo');
  var demo = document.getElementById('demo');
  var heroCta = document.querySelector('.hero-s .cta-row');
  if (st && IO && demo && heroCta) {
    var inDemo = false, inHero = true;
    var upd = function () {
      var on = !inDemo && !inHero;
      st.classList.toggle('on', on);
      if (h) h.classList.toggle('has-sticky', on);
    };
    new IntersectionObserver(function (en) { inDemo = en[0].isIntersecting; upd(); }).observe(demo);
    new IntersectionObserver(function (en) { inHero = en[0].isIntersecting; upd(); }).observe(heroCta);
  }

  /* Pulsante «Scarica l'app»: su Android porta a Google Play */
  var app = document.getElementById('btn-app');
  if (app && /android/i.test(navigator.userAgent)) app.href = 'https://play.google.com/store/apps/details?id=it.easykick.app';
})();
