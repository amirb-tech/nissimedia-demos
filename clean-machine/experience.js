/**
 * Clean Machine motion layer
 * WebGL gloss sweep, 3D tilt, inside and out reels, comparison slider.
 */
(function () {
  'use strict';

  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function playVideo(video) {
    if (!video) return;
    video.muted = true;
    video.defaultMuted = true;
    video.playsInline = true;
    var attempt = video.play();
    if (attempt && typeof attempt.catch === 'function') {
      attempt.catch(function () {});
    }
  }

  function startVideos() {
    var videos = document.querySelectorAll('video');
    videos.forEach(function (video) {
      if (reduce) {
        video.removeAttribute('autoplay');
        video.pause();
        return;
      }
      playVideo(video);
      video.addEventListener('canplay', function () { playVideo(video); }, { once: true });
    });
  }

  /* ---------- WebGL gloss coat ---------- */
  function initGloss() {
    var canvas = document.getElementById('heroGloss');
    if (!canvas || reduce) return;
    var gl = canvas.getContext('webgl', { alpha: true, antialias: false, premultipliedAlpha: true });
    if (!gl) return;

    var vs = 'attribute vec2 a; void main(){ gl_Position = vec4(a, 0.0, 1.0); }';
    var fs = [
      'precision mediump float;',
      'uniform vec2 uRes;',
      'uniform vec2 uPointer;',
      'uniform float uTime;',
      'uniform float uScroll;',
      'void main(){',
      '  vec2 uv = gl_FragCoord.xy / uRes;',
      '  vec2 p = uv - uPointer;',
      '  float sweep = sin((uv.x * 1.6 + uv.y * 0.7) * 6.2831 - uTime * 0.55 - uScroll * 2.4);',
      '  float band = smoothstep(0.72, 0.98, sweep);',
      '  float band2 = smoothstep(0.86, 1.0, sin((uv.x * 0.8 - uv.y * 1.4) * 9.0 + uTime * 0.35));',
      '  float spot = exp(-dot(p, p) * 7.5);',
      '  float rim = smoothstep(0.15, 0.0, abs(uv.y - (0.35 + 0.08 * sin(uTime * 0.4 + uv.x * 3.0))));',
      '  float light = band * 0.22 + band2 * 0.10 + spot * 0.38 + rim * 0.08;',
      '  vec3 col = vec3(0.78, 0.90, 1.0) * light;',
      '  gl_FragColor = vec4(col, light);',
      '}'
    ].join('\n');

    function compile(type, src) {
      var sh = gl.createShader(type);
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) return null;
      return sh;
    }
    var vsh = compile(gl.VERTEX_SHADER, vs);
    var fsh = compile(gl.FRAGMENT_SHADER, fs);
    if (!vsh || !fsh) return;
    var prog = gl.createProgram();
    gl.attachShader(prog, vsh);
    gl.attachShader(prog, fsh);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
    gl.useProgram(prog);

    var buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    var loc = gl.getAttribLocation(prog, 'a');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

    var uRes = gl.getUniformLocation(prog, 'uRes');
    var uPointer = gl.getUniformLocation(prog, 'uPointer');
    var uTime = gl.getUniformLocation(prog, 'uTime');
    var uScroll = gl.getUniformLocation(prog, 'uScroll');

    var pointer = { x: 0.62, y: 0.48 };
    var target = { x: 0.62, y: 0.48 };
    var running = true;

    function resize() {
      var dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      var w = canvas.clientWidth;
      var h = canvas.clientHeight;
      canvas.width = Math.max(1, Math.floor(w * dpr));
      canvas.height = Math.max(1, Math.floor(h * dpr));
      gl.viewport(0, 0, canvas.width, canvas.height);
    }
    resize();
    window.addEventListener('resize', resize);

    window.addEventListener('pointermove', function (e) {
      var rect = canvas.getBoundingClientRect();
      if (rect.width < 1 || rect.height < 1) return;
      target.x = (e.clientX - rect.left) / rect.width;
      target.y = 1 - (e.clientY - rect.top) / rect.height;
    }, { passive: true });

    document.addEventListener('visibilitychange', function () {
      running = !document.hidden;
      if (running) requestAnimationFrame(frame);
    });

    var start = performance.now();
    function frame(now) {
      if (!running) return;
      pointer.x += (target.x - pointer.x) * 0.06;
      pointer.y += (target.y - pointer.y) * 0.06;
      var scroll = Math.min(1, window.scrollY / Math.max(1, window.innerHeight));
      gl.uniform2f(uRes, canvas.width, canvas.height);
      gl.uniform2f(uPointer, pointer.x, pointer.y);
      gl.uniform1f(uTime, (now - start) / 1000);
      gl.uniform1f(uScroll, scroll);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
    canvas.setAttribute('data-webgl', 'ready');
  }

  /* ---------- 3D tilt + specular ---------- */
  function addSpecular(el) {
    if (el.querySelector(':scope > .specular')) return;
    var s = document.createElement('span');
    s.className = 'specular';
    s.setAttribute('aria-hidden', 'true');
    el.appendChild(s);
  }

  function initTilt() {
    if (reduce) return;
    var cards = document.querySelectorAll('.service-card, .tap-card, .tilt-surface');
    cards.forEach(function (card) {
      addSpecular(card);
      card.addEventListener('pointermove', function (e) {
        var r = card.getBoundingClientRect();
        var x = (e.clientX - r.left) / r.width;
        var y = (e.clientY - r.top) / r.height;
        var ry = (x - 0.5) * 10;
        var rx = (0.5 - y) * 8;
        card.style.setProperty('--ry', ry.toFixed(2) + 'deg');
        card.style.setProperty('--rx', rx.toFixed(2) + 'deg');
        card.style.setProperty('--sx', (x * 100).toFixed(1) + '%');
        card.style.setProperty('--sy', (y * 100).toFixed(1) + '%');
        card.classList.add('is-tilting');
      });
      card.addEventListener('pointerleave', function () {
        card.style.setProperty('--rx', '0deg');
        card.style.setProperty('--ry', '0deg');
        card.classList.remove('is-tilting');
      });
    });
  }

  /* ---------- Inside and out reels ---------- */
  function initReels() {
    var stage = document.getElementById('reelStage');
    var scrub = document.getElementById('reelScrub');
    var section = document.getElementById('inside-out');
    if (!stage || !scrub) return;
    var exterior = stage.querySelector('.reel-exterior');
    var interior = stage.querySelector('.reel-interior');
    var tabs = document.querySelectorAll('[data-reel-target]');
    var mix = 0;
    var userLock = false;

    function apply(value) {
      mix = Math.max(0, Math.min(1, value));
      var deg = mix * 78;
      exterior.style.transform = 'rotateY(' + (-deg).toFixed(2) + 'deg) translateZ(' + (mix * -80).toFixed(1) + 'px)';
      exterior.style.opacity = String(1 - mix * 0.92);
      interior.style.transform = 'rotateY(' + ((1 - mix) * 78).toFixed(2) + 'deg) translateZ(' + ((1 - mix) * -80).toFixed(1) + 'px)';
      interior.style.opacity = String(0.08 + mix * 0.92);
      exterior.style.pointerEvents = mix < 0.5 ? 'auto' : 'none';
      interior.style.pointerEvents = mix >= 0.5 ? 'auto' : 'none';
      var pct = Math.round(mix * 100);
      if (String(scrub.value) !== String(pct)) scrub.value = String(pct);
      scrub.setAttribute('aria-valuenow', String(pct));
      var interiorOn = mix >= 0.5;
      tabs.forEach(function (tab) {
        var on = tab.getAttribute('data-reel-target') === (interiorOn ? 'interior' : 'exterior');
        tab.classList.toggle('is-active', on);
        tab.setAttribute('aria-selected', on ? 'true' : 'false');
      });
    }

    scrub.addEventListener('input', function () {
      userLock = true;
      apply(Number(scrub.value) / 100);
    });

    tabs.forEach(function (tab) {
      tab.addEventListener('click', function () {
        userLock = true;
        apply(tab.getAttribute('data-reel-target') === 'interior' ? 1 : 0);
      });
    });

    function onScroll() {
      if (reduce || userLock || !section) return;
      if (window.innerWidth <= 640) return;
      var rect = section.getBoundingClientRect();
      var travel = section.offsetHeight - window.innerHeight;
      if (travel <= 0) return;
      var progress = (-rect.top) / travel;
      if (progress < -0.05 || progress > 1.05) return;
      apply(Math.max(0, Math.min(1, (progress - 0.12) / 0.72)));
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    apply(0);
  }

  /* ---------- Comparison slider ---------- */
  function initCompare() {
    var box = document.getElementById('compare');
    var handle = document.getElementById('compareHandle');
    if (!box || !handle) return;

    function setSplit(pct) {
      pct = Math.max(4, Math.min(96, pct));
      box.style.setProperty('--split', pct.toFixed(2) + '%');
      handle.style.left = pct.toFixed(2) + '%';
      handle.setAttribute('aria-valuenow', String(Math.round(pct)));
      var before = box.querySelector('.compare-before');
      if (before) before.style.width = box.clientWidth + 'px';
    }

    function fromEvent(e) {
      var r = box.getBoundingClientRect();
      var x = (e.clientX - r.left) / r.width;
      setSplit(x * 100);
    }

    var dragging = false;
    box.addEventListener('pointerdown', function (e) {
      dragging = true;
      box.setPointerCapture(e.pointerId);
      fromEvent(e);
    });
    box.addEventListener('pointermove', function (e) {
      if (!dragging) return;
      fromEvent(e);
    });
    box.addEventListener('pointerup', function () { dragging = false; });
    box.addEventListener('pointercancel', function () { dragging = false; });

    handle.addEventListener('keydown', function (e) {
      var now = Number(handle.getAttribute('aria-valuenow') || '52');
      if (e.key === 'ArrowLeft') { setSplit(now - 4); e.preventDefault(); }
      if (e.key === 'ArrowRight') { setSplit(now + 4); e.preventDefault(); }
      if (e.key === 'Home') { setSplit(4); e.preventDefault(); }
      if (e.key === 'End') { setSplit(96); e.preventDefault(); }
    });

    window.addEventListener('resize', function () { setSplit(Number(handle.getAttribute('aria-valuenow') || '52')); });
    setSplit(52);
  }

  /* ---------- Scroll depth parallax ---------- */
  function initParallax() {
    if (reduce) return;
    var heroVideo = document.querySelector('.hero-video');
    var reels = document.querySelectorAll('.reel-video');
    var ticking = false;
    function update() {
      ticking = false;
      var y = window.scrollY;
      if (heroVideo) heroVideo.style.setProperty('--hero-shift', (y * 0.16).toFixed(1) + 'px');
      reels.forEach(function (v) {
        var r = v.getBoundingClientRect();
        var mid = r.top + r.height / 2 - window.innerHeight / 2;
        v.style.setProperty('--reel-shift', (mid * -0.06).toFixed(1) + 'px');
      });
    }
    window.addEventListener('scroll', function () {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(update);
      }
    }, { passive: true });
    update();
  }

  startVideos();
  initGloss();
  initTilt();
  initReels();
  initCompare();
  initParallax();
})();
