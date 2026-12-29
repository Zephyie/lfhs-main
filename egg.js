/* LFHS easter egg loader (Hall Runner + VANGUARD).
   Drop-in and zero cost: nothing else loads until a secret is found.
   Hall Runner (a book pops up): Konami code, the word "runner", 6 quick taps in the bottom-right corner, or the link #hallrunner
   VANGUARD (a gun pops up): the word "shooter" or W W S S A D A D Enter on desktop, 5 quick taps in the bottom-left corner, or #vanguard */
(function () {
  'use strict';
  if (window.LFHSEgg) return;
  var CFG = Object.assign({
    src: 'hall-runner.html', hash: '#hallrunner', konami: true, corner: 'br', cornerSize: 56, cornerTaps: 6, tapWindow: 2600, word: 'runner',
    shooterSrc: 'vanguard.html', shooterHash: '#vanguard', shooterWord: 'shooter', shooterSeq: true,
    profile: '', profileTaps: 5, profileWindow: 3000, profileAnyDevice: false,
    aetherSrc: 'aethervane.html', aetherWord: 'explore', aetherTaps: 5, aetherWindow: 6000,
    popMs: 15000, hint: true
  }, window.LFHS_EGG || {});
  var KONAMI = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'];
  var WASD = ['w', 'w', 's', 's', 'a', 'd', 'a', 'd', 'Enter'];
  var GAMES = {
    runner: { title: 'Hall Runner', src: CFG.src, icon: 'book', sandbox: false },
    vanguard: { title: 'VANGUARD', src: CFG.shooterSrc, icon: 'gun', sandbox: false },
    aether: { title: 'AETHERVANE', src: CFG.aetherSrc, sandbox: false }
  };
  var ICONS = {
    book: '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M32 14c-6-4-15-5-24-3v36c9-2 18-1 24 3 6-4 15-5 24-3V11c-9-2-18-1-24 3z" fill="#fef3c7" stroke="#b45309" stroke-width="2.4" stroke-linejoin="round"/><path d="M32 14v36" stroke="#b45309" stroke-width="2.4"/><path d="M13 20c5-1 10 0 15 2M13 27c5-1 10 0 15 2M13 34c5-1 10 0 15 2M51 20c-5-1-10 0-15 2M51 27c-5-1-10 0-15 2M51 34c-5-1-10 0-15 2" fill="none" stroke="#d97706" stroke-width="1.8" stroke-linecap="round" opacity=".75"/></svg>',
    gun: '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M6 20h44l4 3v9H33l-5 21c-.4 1.7-1.700 2.500-3.300 2.500h-4.200c-1.900 0-3.100-1.500-2.700-3.300L22 32h-4l-3 4H6z" fill="#e2e8f0" stroke="#0f172a" stroke-width="2.4" stroke-linejoin="round"/><rect x="10" y="22.5" width="30" height="3" rx="1.2" fill="#0f172a" opacity=".35"/><path d="M26 32c0 5 3 7 8 7" fill="none" stroke="#0f172a" stroke-width="2.2" stroke-linecap="round"/><circle cx="50" cy="26.500" r="1.700" fill="#f59e0b"/></svg>'
  };
  var fx = null, al = [], ar = [], ov = null, ovId = '', pushed = false, ki = 0, wi = 0, typed = '', taps = [], vtaps = [], ptaps = [], styled = false, prevOv = '', pop = null, popT = 0;
  var FONT = '-apple-system,BlinkMacSystemFont,"SF Pro Text","Inter",system-ui,sans-serif';

  function css() {
    if (styled) return; styled = true;
    var s = document.createElement('style'); s.id = 'lfhs-egg-css';
    s.textContent = '.lfhs-egg-ov{position:fixed;inset:0;z-index:2147483000;background:#05070d;opacity:0;transition:opacity .35s cubic-bezier(.2,.8,.2,1);overscroll-behavior:contain}' +
      '.lfhs-egg-ov.on{opacity:1}' +
      '.lfhs-egg-ov iframe{position:absolute;inset:0;width:100%;height:100%;border:0;background:#05070d;opacity:0;transform:scale(.97);transition:opacity .45s .08s,transform .55s cubic-bezier(.2,.8,.2,1)}' +
      '.lfhs-egg-ov.ready iframe{opacity:1;transform:none}' +
      '.lfhs-egg-load{position:absolute;inset:0;display:grid;place-items:center;text-align:center;color:#94a3b8;font:600 12px/1 ' + FONT + ';letter-spacing:.18em;transition:opacity .3s}' +
      '.lfhs-egg-ov.ready .lfhs-egg-load{opacity:0;pointer-events:none}' +
      '.lfhs-egg-ring{width:34px;height:34px;margin:0 auto 14px;border-radius:50%;border:2px solid rgba(148,163,184,.25);border-top-color:#38bdf8;animation:lfhsegg-spin .8s linear infinite}' +
      '.lfhs-egg-pop{position:fixed;right:max(22px,env(safe-area-inset-right,0px));bottom:calc(96px + env(safe-area-inset-bottom,0px));z-index:2147482998;width:76px;height:76px;padding:0;border-radius:50%;border:1px solid rgba(255,255,255,.3);background:radial-gradient(circle at 30% 25%,rgba(255,255,255,.3),rgba(15,23,42,.8));-webkit-backdrop-filter:blur(14px) saturate(1.6);backdrop-filter:blur(14px) saturate(1.6);box-shadow:0 10px 34px rgba(0,0,0,.45);display:grid;place-items:center;cursor:pointer;opacity:0;transform:translateY(26px) scale(.4) rotate(-14deg);transition:opacity .35s,transform .6s cubic-bezier(.2,1.4,.3,1);-webkit-tap-highlight-color:transparent;touch-action:manipulation;outline:none}' +
      '.lfhs-egg-pop.left{right:auto;left:max(22px,env(safe-area-inset-left,0px))}' +
      '@media (orientation:portrait) and (pointer:coarse){.lfhs-egg-ov.rot iframe,.lfhs-egg-ov.rot.ready iframe{inset:auto;left:50%;top:50%;width:100vh;width:100dvh;height:100vw;height:100dvw;transform:translate(-50%,-50%) rotate(90deg)}}' +
      '.lfhs-egg-pop.lfhs-ae-pop{right:auto;left:calc(50% - 38px)}' +
      '.lfhs-ae-blade{position:absolute;left:8.6px;top:-62px;width:57px;height:181px;pointer-events:none;opacity:0;transform-origin:50% 55%}' +
      '.lfhs-egg-pop .lfhs-ae-blade svg{width:100%;height:100%;animation:none;filter:drop-shadow(0 0 5px rgba(96,165,250,.95))}' +
      '.lfhs-ae-pop::before,.lfhs-ae-pop::after{content:"";position:absolute;inset:0;border-radius:50%;pointer-events:none;z-index:1}' +
      '.lfhs-ae-pop::after{background:radial-gradient(circle at 30% 24%,rgba(255,255,255,.5),transparent 30%),radial-gradient(circle,rgba(56,189,248,.04) 40%,rgba(99,102,241,.5));box-shadow:inset 0 0 12px rgba(186,230,253,.65)}' +
      '.lfhs-ae-pop.hit::before{background:radial-gradient(13px 4px at 50% 3%,#fff,transparent),radial-gradient(13px 4px at 50% 97%,#fff,transparent)}' +
      '.lfhs-egg-pop.on{opacity:1;transform:none;animation:lfhsegg-pulse 2.2s .7s infinite}' +
      '.lfhs-egg-pop.on:active{transform:scale(.92)}' +
      '.lfhs-egg-pop:focus-visible{box-shadow:0 0 0 3px #38bdf8,0 10px 34px rgba(0,0,0,.45)}' +
      '.lfhs-egg-pop svg{width:46px;height:46px;filter:drop-shadow(0 2px 5px rgba(0,0,0,.5));animation:lfhsegg-bob 2.4s ease-in-out infinite}' +
      '@keyframes lfhsegg-spin{to{transform:rotate(360deg)}}' +
      '@keyframes lfhsegg-bob{50%{transform:translateY(-3px) rotate(5deg)}}' +
      '@keyframes lfhsegg-pulse{0%{box-shadow:0 10px 34px rgba(0,0,0,.45),0 0 0 0 rgba(56,189,248,.5)}70%{box-shadow:0 10px 34px rgba(0,0,0,.45),0 0 0 20px rgba(56,189,248,0)}100%{box-shadow:0 10px 34px rgba(0,0,0,.45),0 0 0 0 rgba(56,189,248,0)}}' +
      '@media (prefers-reduced-motion:reduce){.lfhs-egg-ov,.lfhs-egg-ov iframe,.lfhs-egg-pop{transition:none}.lfhs-egg-ring,.lfhs-egg-pop.on,.lfhs-egg-pop svg{animation:none}}';
    document.head.appendChild(s);
  }
  function probe() {
    var d = document.createElement('div');
    d.style.cssText = 'position:fixed;visibility:hidden;padding:env(safe-area-inset-top,0px) env(safe-area-inset-right,0px) env(safe-area-inset-bottom,0px) env(safe-area-inset-left,0px)';
    document.body.appendChild(d); var c = getComputedStyle(d), r = { t: c.paddingTop, r: c.paddingRight, b: c.paddingBottom, l: c.paddingLeft }; d.remove(); return r;
  }
  function lock(on) {
    var h = document.documentElement;
    if (on) { prevOv = h.style.overflow; h.style.overflow = 'hidden'; } else h.style.overflow = prevOv;
  }
  function open(id) {
    id = GAMES[id] ? id : 'runner';
    if (ov) return; killFx(); hidePop(true); css();
    var g = GAMES[id];
    al = []; ar = [];
    var o = document.createElement('div'); o.className = 'lfhs-egg-ov'; o.setAttribute('role', 'dialog'); o.setAttribute('aria-modal', 'true'); o.setAttribute('aria-label', g.title);
    o.innerHTML = '<div class="lfhs-egg-load"><div><div class="lfhs-egg-ring"></div>LOADING</div></div>';
    var f = document.createElement('iframe'); f.title = g.title; f.setAttribute('allow', 'fullscreen; autoplay; gamepad; clipboard-write'); f.setAttribute('allowfullscreen', '');
    if (g.sandbox) f.setAttribute('sandbox', 'allow-scripts allow-pointer-lock allow-same-origin');
    f.addEventListener('load', function () {
      if (f.src.indexOf('about:blank') === 0) return;
      var p = probe();
      try { var d = f.contentDocument.documentElement.style; d.setProperty('--sat', p.t); d.setProperty('--sar', p.r); d.setProperty('--sab', p.b); d.setProperty('--sal', p.l); } catch (e) {}
      try { f.contentWindow.postMessage({ lfhs: 'safe-area', t: p.t, r: p.r, b: p.b, l: p.l }, '*'); } catch (e) {}
      o.classList.add('ready');
      setTimeout(function () { try { f.focus(); f.contentWindow.focus(); } catch (e) {} }, 60);
    });
    f.src = g.src; o.insertBefore(f, o.firstChild); document.body.appendChild(o); lock(true);
    requestAnimationFrame(function () { o.classList.add('on'); });
    if (g.immersive) immersive(o);
    ov = o; ovId = id; try { history.pushState({ lfhsEgg: 1 }, ''); pushed = true; } catch (e) {}
  }
  function close(fromPop) {
    if (!ov) return; var o = ov; ov = null; ovId = ''; o.classList.remove('on', 'ready'); lock(false);
    try { if (document.fullscreenElement) document.exitFullscreen(); } catch (e) {}
    unlockOri();
    setTimeout(function () { var f = o.querySelector('iframe'); if (f) f.src = 'about:blank'; o.remove(); }, 340);
    if (pushed && !fromPop) { pushed = false; try { history.back(); } catch (e) {} } else pushed = false;
  }
  function hidePop(now) {
    killFx(); clearTimeout(popT); if (!pop) return;
    var p = pop; pop = null; p.classList.remove('on');
    if (now) p.remove(); else setTimeout(function () { p.remove(); }, 420);
  }
  function showPop(id) {                       // the secret was found: a book (runner) or a gun (shooter) pops up; click it to open
    id = GAMES[id] ? id : 'runner';
    if (ov || fx) return; css(); hidePop(true);
    var g = GAMES[id], b = document.createElement('button');
    b.type = 'button'; b.className = 'lfhs-egg-pop' + (id === 'vanguard' ? ' left' : ''); b.setAttribute('aria-label', 'Open ' + g.title); b.innerHTML = ICONS[g.icon];
    b.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); hidePop(true); open(id); });
    document.body.appendChild(b); pop = b;
    requestAnimationFrame(function () { requestAnimationFrame(function () { b.classList.add('on'); }); });
    try { navigator.vibrate && navigator.vibrate([12, 40, 12]); } catch (e) {}
    popT = setTimeout(function () { hidePop(false); }, CFG.popMs);
  }
  // Full screen + landscape; must run inside a tap. Where the browser cannot lock (iPhone), portrait screens get a rotated frame.
  function immersive(o) {
    function rot() { if (o.isConnected && coarse()) o.classList.add('rot'); }
    function lock() { try { screen.orientation.lock('landscape').catch(rot); } catch (e) { rot(); } }
    var r = o.requestFullscreen || o.webkitRequestFullscreen, p;
    try { p = r && r.call(o, { navigationUI: 'hide' }); } catch (e) {}
    if (p && p.then) p.then(lock, lock); else lock();
  }
  function unlockOri() { try { screen.orientation.unlock(); } catch (e) {} }

  // AETHERVANE: the two bubbles fly to the centre, fuse, and a storm sword pierces the result.
  var SWORD = '<svg viewBox="0 0 100 320" width="100%" height="100%" aria-hidden="true"><defs>' +
    '<linearGradient id="aeS" x1="0" x2="1"><stop offset="0" stop-color="#64748b"/><stop offset=".28" stop-color="#f8fafc"/><stop offset=".5" stop-color="#cbd5e1"/><stop offset=".5" stop-color="#7c8aa0"/><stop offset=".78" stop-color="#e2e8f0"/><stop offset="1" stop-color="#475569"/></linearGradient>' +
    '<linearGradient id="aeG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fef3c7"/><stop offset=".45" stop-color="#d4a017"/><stop offset="1" stop-color="#713f12"/></linearGradient></defs>' +
    '<path d="M39 92H61L59 282L50 318L41 282Z" fill="url(#aeS)" stroke="#334155" stroke-width=".8"/>' +
    '<path d="M50 100V276" stroke="#475569" stroke-width="3.4" stroke-linecap="round" opacity=".7"/><path d="M51.6 102V274M41.5 96L43.3 281L50 314" stroke="#fff" stroke-width=".8" fill="none" opacity=".8"/>' +
    '<rect x="43" y="28" width="14" height="52" rx="4" fill="#3b2416"/><path d="M43 36l14 7M43 46l14 7M43 56l14 7M43 66l14 7M57 36l-14 7M57 46l-14 7M57 56l-14 7M57 66l-14 7" stroke="#8b5a2b" stroke-width="2.6"/>' +
    '<path d="M50 74C62 76 76 74 94 62C92 78 84 88 66 90L58 98H42L34 90C16 88 8 78 6 62C24 74 38 76 50 74Z" fill="url(#aeG)" stroke="#713f12" stroke-width="1.4"/>' +
    '<path d="M50 80l7 8-7 9-7-9z" fill="#38bdf8" stroke="#e0f2fe"/><rect x="41" y="25" width="18" height="6" rx="2" fill="url(#aeG)"/>' +
    '<circle cx="50" cy="15" r="12" fill="url(#aeG)" stroke="#713f12" stroke-width="1.4"/><circle cx="50" cy="15" r="5.5" fill="#38bdf8" stroke="#e0f2fe"/></svg>';
  function killFx() {
    if (!fx) return; var f = fx; fx = null;
    cancelAnimationFrame(f.raf); f.els.forEach(function (n) { n.remove(); });
  }
  // The final bubble is an ordinary pop (same size, height, timeout, Esc); only the short intro is drawn around it.
  function aether() {
    if (ov || fx) return; css(); hidePop(true);
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'lfhs-egg-pop lfhs-ae-pop'; b.setAttribute('aria-label', 'Open AETHERVANE');
    b.innerHTML = '<span class="lfhs-ae-blade">' + SWORD + '</span>';
    b.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); open('aether'); });
    b.style.pointerEvents = 'none'; document.body.appendChild(b); pop = b;
    var sword = b.firstChild, W = innerWidth, H = innerHeight, cx = b.offsetLeft + 38, cy = b.offsetTop + 38;
    function arm() { b.style.pointerEvents = ''; b.classList.add('hit'); popT = setTimeout(function () { hidePop(false); }, CFG.popMs); }
    var cv = document.createElement('canvas'), g = cv.getContext('2d'), dpr = Math.min(2, devicePixelRatio || 1);
    if (!g || !b.animate || matchMedia('(prefers-reduced-motion:reduce)').matches) { sword.style.opacity = 1; b.classList.add('on'); arm(); return; }
    cv.setAttribute('aria-hidden', 'true'); cv.style.cssText = 'position:fixed;left:0;top:0;width:100%;height:100%;pointer-events:none;z-index:2147482999';
    cv.width = W * dpr; cv.height = H * dpr; g.scale(dpr, dpr); document.body.appendChild(cv);
    // Beats (ms): charge 0-420, helix 420-1500, implode 1500-1900, blade summoned 1900-2600, plunge 2600-2920, settle.
    var pads = probe(), st = fx = { els: [cv], raf: 0 }, vt = 0, last = 0, hold = 0, beat = 0, sparks = [], waves = [], bolts = [], trails = [[], []];
    var CYAN = '56,189,248', GOLD = '251,191,36', VIO = '167,139,250', ICE = '224,242,254';
    var mx = cy - Math.min(150, H * .24), top0 = Math.max(70, H * .2);   // helix height, summoning portal height
    var orbs = [['gun', Math.max(22, parseFloat(pads.l) || 0) + 38, -1, CYAN], ['book', W - Math.max(22, parseFloat(pads.r) || 0) - 38, 1, GOLD]].map(function (o) {
      var n = document.createElement('div'); n.className = 'lfhs-egg-pop'; n.innerHTML = ICONS[o[0]];
      n.style.cssText = 'left:0;top:0;right:auto;bottom:auto;opacity:1;transition:none;animation:none;transform:scale(0);pointer-events:none';
      document.body.appendChild(n); st.els.push(n);
      return { n: n, x0: o[1], side: o[2], c: o[3], x: o[1], y: cy };
    });
    function clamp01(u) { return u < 0 ? 0 : u > 1 ? 1 : u; }
    function ease(u) { return u < .5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2; }
    function glow(x, y, r, c, a) {
      var gr = g.createRadialGradient(x, y, 0, x, y, r);
      gr.addColorStop(0, 'rgba(255,255,255,' + a + ')'); gr.addColorStop(.25, 'rgba(' + c + ',' + a * .75 + ')'); gr.addColorStop(1, 'rgba(' + c + ',0)');
      g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
    }
    function zap(x1, y1, x2, y2, w, life) {
      var p = [[x1, y1], [x2, y2]];
      for (var j = Math.hypot(x2 - x1, y2 - y1) * .28; j > 3; j /= 2) for (var i = p.length - 1; i > 0; i--) p.splice(i, 0, [(p[i - 1][0] + p[i][0]) / 2 + (Math.random() - .5) * j, (p[i - 1][1] + p[i][1]) / 2 + (Math.random() - .5) * j]);
      bolts.push({ p: p, w: w, born: vt, life: life });
    }
    function spray(x, y, n, speed, c, grav, shard) {
      for (var i = 0; i < n; i++) { var a = Math.random() * 6.283, v = speed * (.25 + Math.random()); sparks.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - grav * .2, gy: grav, r: 1 + Math.random() * 2.4, c: c, born: vt, life: 420 + Math.random() * 600, shard: shard }); }
    }
    function wave(x, y, r0, r1, life, c, flat, w) { waves.push({ x: x, y: y, r0: r0, r1: r1, born: vt, life: life, c: c, flat: flat, w: w }); }
    function sigil(x, y, r, flat, a, spin) {          // rotating rune circle
      if (a <= 0 || r <= 1) return;
      g.save(); g.translate(x, y); g.scale(1, flat); g.strokeStyle = 'rgba(' + VIO + ',' + a + ')'; g.lineWidth = 1.6;
      [r, r * .78].forEach(function (q) { g.beginPath(); g.arc(0, 0, q, 0, 6.283); g.stroke(); });
      for (var i = 0; i < 24; i++) { var t = i / 24 * 6.283 + spin, q = i % 3 ? .9 : 1.14; g.beginPath(); g.moveTo(Math.cos(t) * r * .8, Math.sin(t) * r * .8); g.lineTo(Math.cos(t + .07) * r * q, Math.sin(t + .07) * r * q); g.stroke(); }
      g.strokeStyle = 'rgba(' + CYAN + ',' + a + ')';
      for (var k = 0; k < 2; k++) { g.beginPath(); for (var m = 0; m < 4; m++) { var u = m / 3 * 6.283 - spin * 1.6 + k * 1.047; g[m ? 'lineTo' : 'moveTo'](Math.cos(u) * r * .76, Math.sin(u) * r * .76); } g.stroke(); }
      g.restore();
    }
    function frame(now) {
      if (fx !== st) return;
      var real = last ? Math.min(50, now - last) : 0; last = now;
      var step = hold > 0 ? real * .06 : real; hold -= real; vt += step;      // hit-stop
      var t = vt, dt = step / 1000;
      g.clearRect(0, 0, W, H); g.lineJoin = g.lineCap = 'round'; g.globalCompositeOperation = 'source-over';
      if (t < 1500) orbs.forEach(function (o, i) {
        var x, y, sc = 1;
        if (t < 420) {                                              // charge: tremble, pull energy inward
          var a = t / 420; sc = Math.min(1, a * 3) * (1 - .12 * a);
          x = o.x0 + (Math.random() - .5) * 6 * a; y = cy + (Math.random() - .5) * 6 * a;
          var q = Math.random() * 6.283; sparks.push({ x: x + Math.cos(q) * 70, y: y + Math.sin(q) * 70, vx: -Math.cos(q) * 210, vy: -Math.sin(q) * 210, gy: 0, r: 2, c: o.c, born: t, life: 320 });
          sigil(o.x0, cy, 34 + 20 * a, 1, a * .9, t / 260 * o.side);
        } else {                                                    // double helix into one point
          var u = ease(clamp01((t - 420) / 1080)), rad = (1 - u) * Math.min(90, W * .2), an = u * u * 5 * Math.PI, m = clamp01(u * 1.7);
          x = o.x0 + (cx - o.x0) * m + o.side * Math.cos(an) * rad * m;
          y = cy + (mx - cy) * m + o.side * Math.sin(an) * rad * .6 * m - Math.sin(m * Math.PI) * 50 * (i + 1);
          sc = .88 - .4 * u;
        }
        o.x = x; o.y = y; if (t > 420) trails[i].push([x, y, t]);
        o.n.style.transform = 'translate(' + (x - 38) + 'px,' + (y - 38) + 'px) scale(' + sc + ') rotate(' + o.side * Math.max(0, t - 420) * .35 + 'deg)';
      });
      if (t > 750 && t < 1500 && Math.random() < .55) zap(orbs[0].x, orbs[0].y, orbs[1].x, orbs[1].y, 1.8, 100);
      if (beat === 0 && t >= 1500) {                                // collision
        beat = 1; hold = 130; orbs.forEach(function (o) { o.n.remove(); });
        wave(cx, mx, 8, 150, 520, CYAN, 1, 7); wave(cx, mx, 8, 120, 640, GOLD, 1, 4); wave(cx, mx, 4, 190, 700, VIO, .3, 3);
        spray(cx, mx, 34, 330, CYAN, 300, 1); spray(cx, mx, 34, 300, GOLD, 300, 1);
        for (var j = 0; j < 9; j++) { var q2 = j * .7; zap(cx, mx, cx + Math.cos(q2) * 120, mx + Math.sin(q2) * 120, 2, 260); }
      }
      if (beat >= 1 && t < 1960) {                                  // core collapses, then drops into place as one bubble
        var u2 = clamp01((t - 1560) / 340), oy = mx + (cy - mx) * u2 * u2 * u2;
        glow(cx, oy, 95 - 60 * clamp01((t - 1500) / 350) + Math.sin(t / 25) * 5, VIO, 1);
        if (u2 < 1) spray(cx, oy, 2, 50, ICE, 0);
      }
      if (beat === 1 && t >= 1900) { beat = 2; b.classList.add('on'); wave(cx, cy, 20, 100, 450, VIO, 1, 5); wave(cx, cy + 36, 10, 130, 500, CYAN, .28, 4); spray(cx, cy, 26, 190, VIO, 120); }
      var sig = clamp01((t - 1900) / 300) * (1 - clamp01((t - 3300) / 450));
      sigil(cx, cy + 42, 72 * ease(sig), .28, sig, t / 420);
      var open_ = clamp01((t - 1950) / 350) * (1 - clamp01((t - 2850) / 350));     // portal above
      if (open_ > 0) {
        glow(cx, top0, 110 * open_, VIO, .55 * open_); sigil(cx, top0, 66 * ease(open_), .34, open_, -t / 190);
        if (Math.random() < .5) { var q3 = Math.random() * 6.283; zap(cx + Math.cos(q3) * 66 * open_, top0 + Math.sin(q3) * 22, cx, top0, 1.2, 130); }
      }
      if (beat >= 2 && t > 2050 && beat < 4) {                      // blade forms in the portal, rears up, plunges
        var born = clamp01((t - 2050) / 350), rear = Math.sin(clamp01((t - 2350) / 250) * Math.PI / 2), w = clamp01((t - 2600) / 320);
        var from = top0 - cy - rear * 34, off = from * (1 - w * w * w);
        sword.style.opacity = born; sword.style.transform = 'translateY(' + off + 'px) scale(' + (1.35 - .35 * w) + ',' + (.3 + .7 * born + Math.sin(w * Math.PI) * .25) + ')';
        var tip = cy + 80 + off, hilt = cy - 95 + off;
        if (w > 0) { var gr = g.createLinearGradient(0, top0 - 130, 0, tip); gr.addColorStop(0, 'rgba(' + VIO + ',0)'); gr.addColorStop(1, 'rgba(' + ICE + ',.85)'); g.fillStyle = gr; g.beginPath(); g.moveTo(cx - 26 * (1 - w) - 5, top0 - 130); g.lineTo(cx - 13, hilt + 40); g.lineTo(cx, tip); g.lineTo(cx + 13, hilt + 40); g.lineTo(cx + 26 * (1 - w) + 5, top0 - 130); g.fill(); }
        if (Math.random() < .7) { zap(cx, hilt, cx + (Math.random() - .5) * 150, hilt + (Math.random() - .3) * 130, 1.3, 100); }
        if (w === 1) {                                              // impact
          beat = 4; hold = 150; st.hit = now; st.at = t; arm();
          zap(cx, 0, cx, cy - 92, 5, 360); zap(cx - 70, 0, cx, cy - 36, 2.6, 300); zap(cx + 70, 0, cx, cy - 36, 2.6, 300);
          for (var k = 0; k < 10; k++) { var a2 = k * .628 + Math.random() * .4, len = 80 + Math.random() * 70; zap(cx, cy, cx + Math.cos(a2) * len, cy + Math.sin(a2) * len * .75, 2, 240 + Math.random() * 300); }
          wave(cx, cy, 30, 170, 480, ICE, 1, 9); wave(cx, cy, 20, 120, 700, VIO, 1, 4); wave(cx, cy + 42, 20, 210, 620, CYAN, .24, 6); wave(cx, cy + 42, 10, 140, 850, VIO, .24, 4);
          spray(cx, cy - 34, 40, 380, ICE, 700, 1); spray(cx, cy + 34, 34, 300, VIO, 650, 1); spray(cx, cy, 24, 240, GOLD, 500);
          b.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.42,.62)' }, { transform: 'scale(.8,1.22)' }, { transform: 'scale(1.12,.9)' }, { transform: 'scale(.96,1.04)' }, { transform: 'scale(1)' }], { duration: 700, easing: 'ease-out' });
          try { navigator.vibrate && navigator.vibrate([40, 40, 90]); } catch (e) {}
        }
      }
      if (beat === 4) {                                             // follow-through: quiver, light column, embers
        var s2 = t - st.at, fade = 1 - clamp01(s2 / 520);
        sword.style.transform = s2 > 800 ? '' : 'translateY(' + Math.sin(s2 / 22) * 8 * Math.exp(-s2 / 110) + 'px) rotate(' + Math.sin(s2 / 30) * 11 * Math.exp(-s2 / 200) + 'deg)';
        if (fade > 0) { g.save(); g.translate(cx, cy); g.scale(.2 * fade + .02, 1); glow(0, -90, 190, CYAN, fade); g.restore(); glow(cx, cy, 120 * fade + 1, VIO, fade); }
        if (s2 < 700 && Math.random() < .8) sparks.push({ x: cx + (Math.random() - .5) * 110, y: cy + 40, vx: (Math.random() - .5) * 20, vy: -60 - Math.random() * 90, gy: 0, r: 1.6, c: CYAN, born: t, life: 800 });
        if (s2 > 1500) { killFx(); return; }
      }
      function alive(p) { return t - p.born < p.life; }
      sparks = sparks.filter(alive); waves = waves.filter(alive); bolts = bolts.filter(alive);
      trails.forEach(function (tr, i) {                             // tapered ribbons
        while (tr.length && t - tr[0][2] > 330) tr.shift();
        for (var j = 1; j < tr.length; j++) { var f = j / tr.length; g.strokeStyle = 'rgba(' + orbs[i].c + ',' + f * .9 + ')'; g.lineWidth = 15 * f * f + 1; g.beginPath(); g.moveTo(tr[j - 1][0], tr[j - 1][1]); g.lineTo(tr[j][0], tr[j][1]); g.stroke(); }
      });
      sparks.forEach(function (p) {
        var f = 1 - (t - p.born) / p.life; p.vy += p.gy * dt; p.x += p.vx * dt; p.y += p.vy * dt;
        g.strokeStyle = 'rgba(' + p.c + ',' + f + ')'; g.lineWidth = p.r * (p.shard ? 1.7 : 2) * f + .3;
        g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x - p.vx * (p.shard ? .045 : .012), p.y - p.vy * (p.shard ? .045 : .012)); g.stroke();
      });
      waves.forEach(function (p) {
        var u = (t - p.born) / p.life; g.strokeStyle = 'rgba(' + p.c + ',' + (1 - u) + ')'; g.lineWidth = p.w * (1 - u) + .5;
        g.beginPath(); g.ellipse(p.x, p.y, p.r0 + (p.r1 - p.r0) * (1 - Math.pow(1 - u, 4)), (p.r0 + (p.r1 - p.r0) * (1 - Math.pow(1 - u, 4))) * p.flat, 0, 0, 6.283); g.stroke();
      });
      bolts.forEach(function (p) {
        g.globalAlpha = (1 - (t - p.born) / p.life) * (.65 + Math.random() * .35);
        g.beginPath(); p.p.forEach(function (q, i) { g[i ? 'lineTo' : 'moveTo'](q[0], q[1]); });
        g.shadowColor = '#3b82f6'; g.shadowBlur = 18; g.strokeStyle = '#60a5fa'; g.lineWidth = p.w * 2.2; g.stroke();
        g.shadowBlur = 0; g.strokeStyle = '#fff'; g.lineWidth = p.w * .8; g.stroke(); g.globalAlpha = 1;
      });
      st.raf = requestAnimationFrame(frame);
    }
    st.raf = requestAnimationFrame(frame);
  }
  function unlock(id) { if (!ov) showPop(id); }
  function fromHash() {
    var h = location.hash.toLowerCase(), id = h === CFG.hash ? 'runner' : (h === CFG.shooterHash ? 'vanguard' : '');
    if (!id) return;
    try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {}
    open(id);
  }
  function typing(el) { return el && (/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName) || el.isContentEditable); }

  function onKey(e) {
    if (ov || !e || !e.key || typing(e.target) || e.ctrlKey || e.metaKey || e.altKey) return;
    var k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if (e.key === 'Escape' && pop) { hidePop(false); return; }
    if (CFG.konami) { if (k === KONAMI[ki]) { if (++ki === KONAMI.length) { ki = 0; unlock('runner'); return; } } else ki = (k === KONAMI[0]) ? 1 : 0; }
    if (CFG.shooterSeq) { if (k === WASD[wi]) { if (++wi === WASD.length) { wi = 0; unlock('vanguard'); return; } } else wi = (k === WASD[0]) ? 1 : 0; }
    if (k.length === 1) {
      typed = (typed + k).slice(-16);
      if (CFG.aetherWord && typed.slice(-CFG.aetherWord.length) === CFG.aetherWord) { typed = ''; e.preventDefault(); aether(); }
      else if (CFG.word && typed.slice(-CFG.word.length) === CFG.word) { typed = ''; unlock('runner'); }
      else if (CFG.shooterWord && typed.slice(-CFG.shooterWord.length) === CFG.shooterWord) { typed = ''; unlock('vanguard'); }
    }
  }
  function onPtr(e) {
    if (ov || fx || e.button > 0) return;
    var win = e.view || window, w = win.innerWidth, h = win.innerHeight, s = CFG.cornerSize, c = CFG.corner;
    if (e.target && e.target.closest && e.target.closest('.lfhs-egg-pop')) return;

    // AETHERVANE: quick taps in BOTH bottom corners (together, alternating, or one side then the other).
    var low = e.clientY > h - s, bl = low && e.clientX < s, br = low && e.clientX > w - s;
    if (bl || br) {
      var at = Date.now(), fresh = function (t) { return at - t < CFG.aetherWindow; };
      al = al.filter(fresh); ar = ar.filter(fresh); (bl ? al : ar).push(at);
      if (al.length >= CFG.aetherTaps && ar.length >= CFG.aetherTaps) { taps = []; vtaps = []; aether(); return; }
    } else if (!(c.charAt(0) === 't' && e.clientY < s)) { al = []; ar = []; }

    // VANGUARD: five quick taps in the bottom-left corner.
    var inVanguardCorner = e.clientX < s && e.clientY > h - s;
    if (inVanguardCorner) {
      taps = [];
      var vNow = Date.now();
      vtaps = vtaps.filter(function (t) { return vNow - t < CFG.tapWindow; });
      vtaps.push(vNow);
      if (vtaps.length >= 5) { vtaps = []; unlock('vanguard'); }
      return;
    }
    vtaps = [];

    // Hall Runner keeps its existing bottom-right corner trigger.
    var inX = c.charAt(1) === 'r' ? e.clientX > w - s : e.clientX < s;
    var inY = c.charAt(0) === 'b' ? e.clientY > h - s : e.clientY < s;
    if (!(inX && inY)) { taps = []; return; }
    var now = Date.now();
    taps = taps.filter(function (t) { return now - t < CFG.tapWindow; });
    taps.push(now);
    if (taps.length >= CFG.cornerTaps) { taps = []; unlock('runner'); }
  }
  var PSEL = '[data-profile],#accountBtn,#profile,#profile-btn,#profileBtn,#btn-profile,.profile-btn,.profile-button,[aria-label*="rofile" i],[title*="rofile" i],[id*="rofile" i],[class*="rofile" i],[href*="rofile" i]';
  function coarse() { try { return window.matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window; } catch (e) { return false; } }
  function profileEl(t) {
    if (!t || !t.closest) return null; var el = null;
    try { el = t.closest(CFG.profile || PSEL); } catch (e) { return null; }
    if (!el || CFG.profile) return el;
    return (el.matches('button,a,[role="button"],img,svg') || el.getBoundingClientRect().width <= 120) ? el : null;   // the button itself, not a big container
  }
  function onClick(e) {                        // phones: 5 quick taps on the profile button
    if (ov || (e.target && e.target.closest && e.target.closest('.lfhs-egg-pop'))) return;
    if (!CFG.profileAnyDevice && !coarse()) return;
    if (!profileEl(e.target)) { ptaps = []; return; }
    var now = Date.now(); ptaps = ptaps.filter(function (t) { return now - t < CFG.profileWindow; }); ptaps.push(now);
    if (ptaps.length >= CFG.profileTaps) { ptaps = []; unlock('vanguard'); }
  }
  function hook(w) {
    try { if (w.__lfhsEgg) return; w.__lfhsEgg = 1; w.addEventListener('keydown', onKey, true); w.addEventListener('pointerup', onPtr, { capture: true, passive: true }); w.addEventListener('click', onClick, true); } catch (e) {}
  }
  function hookFrames() {
    var fs = document.querySelectorAll('iframe');
    for (var i = 0; i < fs.length; i++) {
      var f = fs[i]; if (f.closest && f.closest('.lfhs-egg-ov')) continue;
      if (!f.__lfhsEggL) { f.__lfhsEggL = 1; f.addEventListener('load', function (ev) { try { hook(ev.target.contentWindow); } catch (e) {} }); }
      try { if (f.contentWindow && f.contentDocument) hook(f.contentWindow); } catch (e) {}
    }
  }
  hook(window);
  window.addEventListener('popstate', function () { if (ov) close(true); });
  window.addEventListener('hashchange', fromHash);
  window.addEventListener('message', function (e) {   // games ask to close: accepted only from the open overlay's own iframe
    var d = e.data, f = ov && ov.querySelector('iframe');
    if (!d || typeof d !== 'object' || !f || e.source !== f.contentWindow) return;
    if (d.lfhs === 'hall-runner-exit' || d.lfhs === 'vanguard-exit' || d.lfhs === 'aethervane-exit') close();
    if (d.lfhs === 'immersive') ov.classList.toggle('rot', !!d.on && !d.locked && coarse());
  });
  window.LFHSEgg = { open: function (id) { hidePop(true); open(id); }, show: showPop, close: function () { close(); }, isOpen: function () { return !!ov; } };
  if (CFG.hint) try { console.log('%cLFHS%c the hallway has two secrets. One starts with \u2191 \u2191 \u2193 \u2193 \u2190 \u2192 \u2190 \u2192 B A. The other is for shooters.', 'background:#2563eb;color:#fff;padding:2px 6px;border-radius:4px;font-weight:700', 'color:#64748b'); } catch (e) {}
  function boot() { fromHash(); hookFrames(); try { new MutationObserver(hookFrames).observe(document.documentElement, { childList: true, subtree: true }); } catch (e) {} }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
