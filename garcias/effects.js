/* Garcia's Car Detailing - motion, 3D and video effects */
'use strict';

(function () {
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  /* ---------------------------------------------
     VIDEOS: keep loops playing, pause when offscreen
     --------------------------------------------- */
  var videos = Array.prototype.slice.call(document.querySelectorAll('video[data-loop]'));

  function tryPlay(v) {
    if (reduceMotion) { v.pause(); return; }
    var p = v.play();
    if (p && p.catch) p.catch(function () {});
  }

  videos.forEach(function (v) {
    v.muted = true;
    v.defaultMuted = true;
    v.setAttribute('muted', '');
    v.playsInline = true;
    if (reduceMotion) {
      v.removeAttribute('autoplay');
      v.pause();
    }
  });

  if ('IntersectionObserver' in window) {
    var vio = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        var v = en.target;
        if (en.isIntersecting) {
          /* keep both showcase loops decoding */
          tryPlay(v);
        } else {
          v.pause();
        }
      });
    }, { threshold: 0.05 });
    videos.forEach(function (v) { vio.observe(v); });
  } else {
    videos.forEach(tryPlay);
  }

  // Resume after tab switches
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) return;
    videos.forEach(function (v) {
      /* keep both showcase loops decoding */
      var r = v.getBoundingClientRect();
      if (r.bottom > 0 && r.top < window.innerHeight) tryPlay(v);
    });
  });

  /* ---------------------------------------------
     HERO: subtle pointer depth on the video plane
     --------------------------------------------- */
  var hero = document.getElementById('hero');
  var heroMedia = hero ? hero.querySelector('.hero__media') : null;
  if (hero && heroMedia && finePointer && !reduceMotion) {
    var hx = 0, hy = 0, tx = 0, ty = 0, hraf = null;
    function heroTick() {
      hx += (tx - hx) * 0.06;
      hy += (ty - hy) * 0.06;
      heroMedia.style.transform = 'scale(1.06) translate3d(' + hx.toFixed(2) + 'px,' + hy.toFixed(2) + 'px,0)';
      if (Math.abs(tx - hx) > 0.05 || Math.abs(ty - hy) > 0.05) {
        hraf = requestAnimationFrame(heroTick);
      } else {
        hraf = null;
      }
    }
    hero.addEventListener('pointermove', function (e) {
      var r = hero.getBoundingClientRect();
      tx = -((e.clientX - r.left) / r.width - 0.5) * 26;
      ty = -((e.clientY - r.top) / r.height - 0.5) * 18;
      if (!hraf) hraf = requestAnimationFrame(heroTick);
    });
    hero.addEventListener('pointerleave', function () {
      tx = 0; ty = 0;
      if (!hraf) hraf = requestAnimationFrame(heroTick);
    });
  }

  /* ---------------------------------------------
     WEBGL: bronze metallic specular light-field
     --------------------------------------------- */
  (function initDepthStage() {
    var canvas = document.getElementById('depth-canvas');
    var stage = document.getElementById('depth');
    if (!canvas || !stage) return;

    var gl = null;
    try {
      gl = canvas.getContext('webgl', { antialias: false, alpha: true, premultipliedAlpha: false, powerPreference: 'high-performance' }) ||
           canvas.getContext('experimental-webgl');
    } catch (e) { gl = null; }
    if (!gl) {
      stage.classList.add('depth--fallback');
      return;
    }

    var vs = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.0,1.0);}';
    var fs = [
      'precision highp float;',
      'uniform vec2 u_res;',
      'uniform vec2 u_mouse;',
      'uniform float u_time;',
      'uniform float u_scroll;',
      'uniform float u_layer;',
      'uniform float u_alpha;',
      'float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}',
      'float noise(vec2 p){vec2 i=floor(p);vec2 f=fract(p);f=f*f*(3.0-2.0*f);',
      ' float a=hash(i);float b=hash(i+vec2(1.0,0.0));float c=hash(i+vec2(0.0,1.0));float d=hash(i+vec2(1.0,1.0));',
      ' return mix(mix(a,b,f.x),mix(c,d,f.x),f.y);}',
      'void main(){',
      ' vec2 uv=gl_FragCoord.xy/u_res;',
      ' float asp=u_res.x/u_res.y;',
      ' float lx=mix(0.22,0.78,u_mouse.x)+(u_layer-1.0)*0.16+(u_scroll-0.5)*0.10;',
      ' float tilt=(u_mouse.y-0.5)*0.10+(u_layer-1.0)*0.05;',
      ' float x=(uv.x-lx)+(uv.y-0.5)*tilt*2.0;',
      ' float core=exp(-pow(x*asp*34.0,2.0));',
      ' float soft=exp(-pow(x*asp*9.0,2.0));',
      ' float wide=exp(-pow(x*asp*3.2,2.0));',
      ' float vshape=smoothstep(0.02,0.35,uv.y)*smoothstep(1.02,0.62,uv.y);',
      ' float grain=(noise(uv*vec2(u_res.x*0.35,u_res.y*0.35))-0.5);',
      ' float streak=(noise(vec2(uv.x*3.0, uv.y*220.0))-0.5);',
      ' vec3 silver=vec3(0.70,0.68,0.65);',
      ' vec3 bronze=vec3(0.62,0.43,0.30);',
      ' vec3 tint=mix(silver,bronze,0.35+0.125*u_layer);',
      ' float clarity=0.55+0.22*u_layer;',
      ' float light=(core*0.62+soft*0.20+wide*0.045)*vshape*clarity;',
      ' light+=streak*0.025*soft*vshape;',
      ' light=clamp(light,0.0,0.58);',
      ' vec3 col=tint*light;',
      ' col+=vec3(0.5)*grain*0.012;',
      ' float al=clamp(light*1.15,0.0,0.62)*u_alpha;',
      ' gl_FragColor=vec4(col,al);',
      '}',
    ].join('\n');

    function compile(type, src) {
      var sh = gl.createShader(type);
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) return null;
      return sh;
    }
    var v = compile(gl.VERTEX_SHADER, vs);
    var f = compile(gl.FRAGMENT_SHADER, fs);
    if (!v || !f) { stage.classList.add('depth--fallback'); return; }
    var prog = gl.createProgram();
    gl.attachShader(prog, v);
    gl.attachShader(prog, f);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { stage.classList.add('depth--fallback'); return; }
    gl.useProgram(prog);

    var buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    var loc = gl.getAttribLocation(prog, 'p');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

    var uRes = gl.getUniformLocation(prog, 'u_res');
    var uMouse = gl.getUniformLocation(prog, 'u_mouse');
    var uTime = gl.getUniformLocation(prog, 'u_time');
    var uScroll = gl.getUniformLocation(prog, 'u_scroll');
    var uLayer = gl.getUniformLocation(prog, 'u_layer');
    var uAlpha = gl.getUniformLocation(prog, 'u_alpha');
    gl.clearColor(0.0, 0.0, 0.0, 0.0);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); // shader outputs premultiplied light

    var mouse = { x: 0.68, y: 0.55 };
    var target = { x: 0.68, y: 0.55 };
    var scrollN = 0;
    var layer = 0;
    var layerTarget = 0;
    var visible = false;
    var running = false;
    var start = performance.now();

    function resize() {
      var dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      var r = canvas.getBoundingClientRect();
      var w = Math.max(1, Math.round(r.width * dpr * 0.85));
      var h = Math.max(1, Math.round(r.height * dpr * 0.85));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
        gl.viewport(0, 0, w, h);
      }
    }

    function scrollProgress() {
      var r = stage.getBoundingClientRect();
      var vh = window.innerHeight;
      scrollN = 1 - (r.top + r.height) / (vh + r.height);
    }

    function draw(now) {
      resize();
      mouse.x += (target.x - mouse.x) * 0.07;
      mouse.y += (target.y - mouse.y) * 0.07;
      scrollProgress();
      layer += (layerTarget - layer) * 0.06;
      var t = reduceMotion ? 0 : (now - start) / 1000;
      if (!finePointer && !reduceMotion) {
        // touch devices: light drifts with time and scroll
        target.x = 0.5 + Math.sin(t * 0.45) * 0.28;
        target.y = 0.5 + Math.cos(t * 0.33) * 0.2 + (scrollN - 0.5) * 0.3;
      }
      gl.uniform2f(uRes, canvas.width, canvas.height);
      gl.uniform2f(uMouse, mouse.x, 1 - mouse.y);
      gl.uniform1f(uTime, t);
      gl.uniform1f(uScroll, scrollN);
      gl.uniform1f(uLayer, layer);
      gl.uniform1f(uAlpha, 1.0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }

    function loop(now) {
      if (!visible) { running = false; return; }
      draw(now);
      if (reduceMotion) { running = false; return; }
      requestAnimationFrame(loop);
    }
    function kick() {
      if (running) return;
      running = true;
      requestAnimationFrame(loop);
    }

    stage.addEventListener('pointermove', function (e) {
      if (!finePointer) return;
      var r = canvas.getBoundingClientRect();
      target.x = (e.clientX - r.left) / r.width;
      target.y = (e.clientY - r.top) / r.height;
    });

    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (en) {
        visible = en[0].isIntersecting;
        if (visible) kick();
      }, { threshold: 0.01 }).observe(stage);
    } else {
      visible = true;
      kick();
    }
    window.addEventListener('resize', function () { resize(); if (reduceMotion) draw(performance.now()); });
    if (reduceMotion) {
      window.addEventListener('scroll', function () { if (visible) draw(performance.now()); }, { passive: true });
    }
    var layers = Array.prototype.slice.call(stage.querySelectorAll('.inspect__layer'));
    var readout = document.getElementById('inspect-readout');
    function setLayer(i) {
      layerTarget = i;
      layers.forEach(function (btn, k) {
        var on = k === i;
        btn.classList.toggle('is-active', on);
        btn.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
      if (readout) readout.textContent = 'LAYER 0' + (i + 1);
      if (!running) { draw(performance.now()); if (!reduceMotion && visible) kick(); }
      if (reduceMotion) { layer = layerTarget; draw(performance.now()); }
    }
    layers.forEach(function (btn, i) {
      btn.addEventListener('pointerenter', function () { if (finePointer) setLayer(i); });
      btn.addEventListener('focus', function () { setLayer(i); });
      btn.addEventListener('click', function () { setLayer(i); });
    });

    resize();
    draw(performance.now());
    stage.classList.add('depth--webgl');
  })();

  /* ---------------------------------------------
     3D PERSPECTIVE TILT + SPECULAR GLARE
     --------------------------------------------- */
  var tiltEls = Array.prototype.slice.call(document.querySelectorAll('[data-tilt]'));
  tiltEls.forEach(function (el) {
    var glare = document.createElement('span');
    glare.className = 'tilt-glare';
    glare.setAttribute('aria-hidden', 'true');
    el.appendChild(glare);
    el.classList.add('tilt');
    if (!finePointer || reduceMotion) return;

    var raf = null;
    var cur = { rx: 0, ry: 0, gx: 50, gy: 50 };
    var tgt = { rx: 0, ry: 0, gx: 50, gy: 50 };
    var maxTilt = parseFloat(el.getAttribute('data-tilt')) || 9;

    function apply() {
      cur.rx += (tgt.rx - cur.rx) * 0.14;
      cur.ry += (tgt.ry - cur.ry) * 0.14;
      cur.gx += (tgt.gx - cur.gx) * 0.18;
      cur.gy += (tgt.gy - cur.gy) * 0.18;
      el.style.transform = 'perspective(1000px) rotateX(' + cur.rx.toFixed(2) + 'deg) rotateY(' + cur.ry.toFixed(2) + 'deg) translateZ(0)';
      el.style.setProperty('--gx', cur.gx.toFixed(1) + '%');
      el.style.setProperty('--gy', cur.gy.toFixed(1) + '%');
      if (Math.abs(tgt.rx - cur.rx) > 0.02 || Math.abs(tgt.ry - cur.ry) > 0.02 || Math.abs(tgt.gx - cur.gx) > 0.1) {
        raf = requestAnimationFrame(apply);
      } else {
        raf = null;
      }
    }
    el.addEventListener('pointerenter', function () { el.classList.add('is-tilting'); });
    el.addEventListener('pointermove', function (e) {
      var r = el.getBoundingClientRect();
      var px = (e.clientX - r.left) / r.width;
      var py = (e.clientY - r.top) / r.height;
      tgt.ry = (px - 0.5) * maxTilt * 2;
      tgt.rx = -(py - 0.5) * maxTilt * 2;
      tgt.gx = px * 100;
      tgt.gy = py * 100;
      if (!raf) raf = requestAnimationFrame(apply);
    });
    el.addEventListener('pointerleave', function () {
      tgt.rx = 0; tgt.ry = 0; tgt.gx = 50; tgt.gy = 30;
      el.classList.remove('is-tilting');
      if (!raf) raf = requestAnimationFrame(apply);
    });
  });

  /* ---------------------------------------------
     SCROLL-DRIVEN 3D PARALLAX DEPTH
     --------------------------------------------- */
  var pxEls = Array.prototype.slice.call(document.querySelectorAll('[data-parallax]'));
  if (pxEls.length && !reduceMotion) {
    var ticking = false;
    function parallax() {
      var vh = window.innerHeight;
      pxEls.forEach(function (el) {
        var r = el.getBoundingClientRect();
        if (r.bottom < -200 || r.top > vh + 200) return;
        var speed = parseFloat(el.getAttribute('data-parallax')) || 0.12;
        var center = r.top + r.height / 2 - vh / 2;
        var y = -center * speed;
        var z = Math.max(-60, Math.min(0, -Math.abs(center) * speed * 0.25));
        el.style.transform = 'translate3d(0,' + y.toFixed(1) + 'px,' + z.toFixed(1) + 'px)';
      });
      ticking = false;
    }
    function onScroll() {
      if (!ticking) { ticking = true; requestAnimationFrame(parallax); }
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    parallax();
  }

  /* ---------------------------------------------
     SCROLL REVEALS WITH DEPTH
     --------------------------------------------- */
  var revealEls = Array.prototype.slice.call(document.querySelectorAll('[data-reveal]'));
  if (revealEls.length) {
    if (reduceMotion || !('IntersectionObserver' in window)) {
      revealEls.forEach(function (el) { el.classList.add('is-revealed'); });
    } else {
      var rio = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) {
            en.target.classList.add('is-revealed');
            rio.unobserve(en.target);
          }
        });
      }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
      revealEls.forEach(function (el) { rio.observe(el); });
    }
  }

  /* ---------------------------------------------
     INSIDE & OUT VIDEO SWITCHER
     --------------------------------------------- */
  (function initSwitcher() {
    var root = document.getElementById('inside-out');
    if (!root) return;
    var tabs = Array.prototype.slice.call(root.querySelectorAll('[data-show]'));
    var panels = Array.prototype.slice.call(root.querySelectorAll('[data-panel]'));
    var caption = root.querySelector('[data-inout-caption]');
    var copy = {
      interior: 'Cabin reset in motion: brush, microfiber and careful work across the dash, console and seats.',
      exterior: 'Machine polishing across gloss black paint, chasing clarity panel by panel.'
    };

    function activate(name, focus) {
      tabs.forEach(function (t) {
        var on = t.getAttribute('data-show') === name;
        t.setAttribute('aria-selected', on ? 'true' : 'false');
        t.tabIndex = on ? 0 : -1;
        t.classList.toggle('is-active', on);
        if (on && focus) t.focus();
      });
      panels.forEach(function (p) {
        var on = p.getAttribute('data-panel') === name;
        p.classList.toggle('is-active', on);
        p.setAttribute('aria-hidden', on ? 'false' : 'true');
        var v = p.querySelector('video');
        if (v) {
          tryPlay(v);
        }
      });
      if (caption && copy[name]) caption.textContent = copy[name];
    }

    tabs.forEach(function (t, i) {
      t.addEventListener('click', function () { activate(t.getAttribute('data-show')); });
      t.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
          e.preventDefault();
          var next = tabs[(i + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length];
          activate(next.getAttribute('data-show'), true);
        }
      });
    });
    activate('interior');
  })();

  /* ---------------------------------------------
     DRAGGABLE BEFORE / AFTER COMPARISON
     --------------------------------------------- */
  (function initCompare() {
    var box = document.getElementById('compare');
    if (!box) return;
    var range = box.querySelector('.compare__range');
    var dragging = false;

    function setPos(pct) {
      pct = Math.max(0, Math.min(100, pct));
      box.style.setProperty('--pos', pct.toFixed(2) + '%');
      if (range && Math.round(parseFloat(range.value)) !== Math.round(pct)) range.value = String(Math.round(pct));
      box.setAttribute('data-pos', String(Math.round(pct)));
    }
    function fromEvent(e) {
      var r = box.getBoundingClientRect();
      setPos(((e.clientX - r.left) / r.width) * 100);
    }
    var userTouched = false;
    box.addEventListener('pointerdown', function (e) {
      userTouched = true;
      dragging = true;
      box.classList.add('is-dragging');
      if (box.setPointerCapture) { try { box.setPointerCapture(e.pointerId); } catch (err) {} }
      fromEvent(e);
    });
    box.addEventListener('pointermove', function (e) {
      if (!dragging) return;
      fromEvent(e);
    });
    function end() { dragging = false; box.classList.remove('is-dragging'); }
    box.addEventListener('pointerup', end);
    box.addEventListener('pointercancel', end);
    if (range) {
      range.addEventListener('input', function () { userTouched = true; setPos(parseFloat(range.value)); });
      range.addEventListener('pointerdown', function () { userTouched = true; });
    }
    setPos(50);

    // gentle hint sweep the first time it scrolls into view
    if (!reduceMotion && 'IntersectionObserver' in window) {
      var hinted = false;
      var hio = new IntersectionObserver(function (en) {
        if (!en[0].isIntersecting || hinted) return;
        hinted = true;
        hio.disconnect();
        var t0 = performance.now();
        function sweep(now) {
          if (dragging || userTouched) return;
          var k = Math.min(1, (now - t0) / 1600);
          var e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
          var val = 50 + Math.sin(e * Math.PI * 2) * 22;
          setPos(val);
          if (k < 1) requestAnimationFrame(sweep); else setPos(50);
        }
        requestAnimationFrame(sweep);
      }, { threshold: 0.5 });
      hio.observe(box);
    }
  })();
})();
