/* Garcia's Car Detailing - scroll flow choreography
   Lerped per-element scroll progress, transform + opacity only. */
'use strict';

(function () {
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduceMotion) return;

  var selector = [
    '.proof-band__inner',
    '.depth__content',
    '.inout__header',
    '.inout__layout',
    '.compare-section__layout',
    '.process__media-wrap',
    '.process__copy-col',
    '.services__header',
    '.services__grid',
    '.gallery__header',
    '.gallery__strip',
    '.gallery__footer',
    '.booking__header',
    '.booking__module',
    '.location__layout'
  ].join(',');

  var els = Array.prototype.slice.call(document.querySelectorAll(selector));
  if (!els.length) return;

  document.documentElement.classList.add('flow-on');

  var items = els.map(function (el, i) {
    el.classList.add('flow-item');
    return { el: el, cur: null, i: i };
  });

  var running = false;
  var last = 0;

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function ease(t) { return t * t * (3 - 2 * t); }

  function measure(vh) {
    for (var k = 0; k < items.length; k++) {
      var it = items[k];
      var r = it.el.getBoundingClientRect();
      // 0 when the element's top sits at the bottom edge, 1 once it has risen into view
      var enterRaw = clamp((vh - r.top) / (vh * 0.55), 0, 1);
      var enter = ease(enterRaw);
      // gentle exit drift as the element leaves through the top
      var exitRaw = clamp((vh * 0.28 - r.bottom) / (vh * 0.28), 0, 1);
      var exit = ease(exitRaw);
      it.targetY = (1 - enter) * 38 - exit * 16;
      it.targetO = 0.78 + 0.22 * enter;
      it.targetS = 0.975 + 0.025 * enter;
      it.near = r.bottom > -vh * 0.5 && r.top < vh * 1.5;
    }
  }

  function frame(now) {
    var dt = last ? Math.min(64, now - last) : 16.7;
    last = now;
    var vh = window.innerHeight;
    measure(vh);
    // frame-rate independent lerp
    var a = 1 - Math.pow(1 - 0.12, dt / 16.7);
    var moving = false;
    for (var k = 0; k < items.length; k++) {
      var it = items[k];
      if (it.cur === null) {
        it.cur = { y: it.targetY, o: it.targetO, s: it.targetS };
      } else {
        it.cur.y += (it.targetY - it.cur.y) * a;
        it.cur.o += (it.targetO - it.cur.o) * a;
        it.cur.s += (it.targetS - it.cur.s) * a;
      }
      if (Math.abs(it.targetY - it.cur.y) > 0.05 || Math.abs(it.targetO - it.cur.o) > 0.002) moving = true;
      var settled = it.cur.o > 0.998 && Math.abs(it.cur.y) < 0.05;
      if (settled) {
        if (it.written !== 'settled') {
          it.el.style.transform = 'translate3d(0,0,0)';
          it.el.style.opacity = '1';
          it.written = 'settled';
        }
      } else {
        it.el.style.transform = 'translate3d(0,' + it.cur.y.toFixed(2) + 'px,0) scale(' + it.cur.s.toFixed(4) + ')';
        it.el.style.opacity = it.cur.o.toFixed(3);
        it.written = 'moving';
      }
    }
    if (moving) {
      requestAnimationFrame(frame);
    } else {
      running = false;
      last = 0;
    }
  }

  function kick() {
    if (running) return;
    running = true;
    requestAnimationFrame(frame);
  }

  window.addEventListener('scroll', kick, { passive: true });
  window.addEventListener('resize', kick);
  window.addEventListener('load', kick);
  kick();

  /* Hero media drifts and softens as it scrolls away, so the hero
     hands off to the next band instead of sliding out as a slab. */
  var heroMedia = document.querySelector('.hero__media');
  var hero = document.getElementById('hero');
  if (heroMedia && hero) {
    var heroCur = 0;
    var heroRun = false;
    function heroFrame() {
      var vh = window.innerHeight;
      var p = clamp(window.scrollY / Math.max(1, hero.offsetHeight), 0, 1);
      heroCur += (p - heroCur) * 0.14;
      heroMedia.style.setProperty('--hero-drift', (heroCur * 60).toFixed(2) + 'px');
      if (Math.abs(p - heroCur) > 0.001) {
        requestAnimationFrame(heroFrame);
      } else {
        heroRun = false;
      }
    }
    function heroKick() {
      if (heroRun) return;
      heroRun = true;
      requestAnimationFrame(heroFrame);
    }
    window.addEventListener('scroll', heroKick, { passive: true });
  }
})();
