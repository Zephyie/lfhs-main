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
    aetherSrc: 'aethervane.html', aetherTaps: 5, aetherWindow: 6000,
    popMs: 15000, hint: true
  }, window.LFHS_EGG || {});
  var KONAMI = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'];
  var WASD = ['w', 'w', 's', 's', 'a', 'd', 'a', 'd', 'Enter'];
  var GAMES = {
    runner: { title: 'Hall Runner', src: CFG.src, icon: 'book', sandbox: false },
    vanguard: { title: 'VANGUARD', src: CFG.shooterSrc, icon: 'gun', sandbox: false },
    aether: { title: 'AETHERVANE', src: CFG.aetherSrc, sandbox: false, immersive: true }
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
      '.lfhs-ae{position:fixed;inset:0;z-index:2147482999;overflow:hidden;background:radial-gradient(circle at 50% 50%,rgba(30,27,75,.86),rgba(2,6,23,.95));touch-action:none;-webkit-tap-highlight-color:transparent;user-select:none}' +
      '.lfhs-ae canvas{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:4}' +
      '.lfhs-ae-orb{position:absolute;border-radius:50%;padding:0;border:1px solid rgba(255,255,255,.4);background:radial-gradient(circle at 30% 25%,rgba(255,255,255,.35),rgba(30,41,59,.75));display:grid;place-items:center;box-shadow:0 0 30px rgba(96,165,250,.6)}' +
      '.lfhs-ae-orb svg{width:60%;height:60%}' +
      '.lfhs-ae-core{z-index:3;cursor:pointer;opacity:0;background:radial-gradient(circle at 30% 24%,rgba(255,255,255,.55),rgba(125,211,252,.22) 22%,rgba(79,70,229,.42) 62%,rgba(167,139,250,.75));box-shadow:0 0 45px rgba(99,102,241,.8),inset 0 0 28px rgba(186,230,253,.6)}' +
      '.lfhs-ae-core::before,.lfhs-ae-core::after{content:"";position:absolute;left:50%;width:34%;height:9%;border-radius:50%;background:radial-gradient(closest-side,#fff,rgba(125,211,252,.8),transparent);transform:translateX(-50%);opacity:0}' +
      '.lfhs-ae-core::before{top:-3%}.lfhs-ae-core::after{bottom:-3%}.lfhs-ae.hit .lfhs-ae-core::before,.lfhs-ae.hit .lfhs-ae-core::after{opacity:1}' +
      '.lfhs-ae-sword{position:absolute;z-index:2;opacity:0;cursor:pointer;filter:drop-shadow(0 0 10px rgba(125,211,252,.85))}' +
      '.lfhs-ae-tip{position:absolute;left:0;right:0;z-index:5;text-align:center;color:#e0f2fe;font:700 13px/1.4 ' + FONT + ';letter-spacing:.14em;opacity:0;transition:opacity .5s;pointer-events:none}' +
      '.lfhs-ae.hit .lfhs-ae-tip{opacity:1}' +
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
    clearTimeout(popT); if (!pop) return;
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
    cancelAnimationFrame(f.raf); f.timers.forEach(clearTimeout); f.el.remove(); lock(false);
  }
  function aether() {
    if (ov || fx) return; css(); hidePop(true);
    var calm = !document.body.animate || matchMedia('(prefers-reduced-motion:reduce)').matches;
    var W = innerWidth, H = innerHeight, sh = Math.min(340, H * 0.7), k = sh / 320, D = sh * 0.42, cx = W / 2, cy = H / 2;
    var el = document.createElement('div'); el.className = 'lfhs-ae';
    function add(tag, cls, html, css_) { var n = document.createElement(tag); n.className = cls; n.innerHTML = html; n.style.cssText = css_; el.appendChild(n); return n; }
    var sword = add('div', 'lfhs-ae-sword', SWORD, 'width:' + 100 * k + 'px;height:' + sh + 'px;left:' + (cx - 50 * k) + 'px;top:' + (cy - 175 * k) + 'px');
    var core = add('button', 'lfhs-ae-orb lfhs-ae-core', '', 'width:' + D + 'px;height:' + D + 'px;left:' + (cx - D / 2) + 'px;top:' + (cy - D / 2) + 'px');
    core.type = 'button'; core.setAttribute('aria-label', 'Open AETHERVANE');
    add('div', 'lfhs-ae-tip', 'TAP TO ENTER AETHERVANE', 'top:' + Math.min(H - 24, cy - 175 * k + sh + 8) + 'px');
    var cv = add('canvas', '', '', ''), g = cv.getContext('2d'), dpr = Math.min(2, devicePixelRatio || 1);
    cv.width = W * dpr; cv.height = H * dpr; if (g) g.scale(dpr, dpr);
    var st = fx = { el: el, timers: [], raf: 0, landed: false }, bolts = [];
    function later(ms, fn) { st.timers.push(setTimeout(fn, ms)); }
    function path(x1, y1, x2, y2, j) {
      var p = [[x1, y1], [x2, y2]];
      for (; j > 3; j /= 2) for (var i = p.length - 1; i > 0; i--) p.splice(i, 0, [(p[i - 1][0] + p[i][0]) / 2 + (Math.random() - .5) * j, (p[i - 1][1] + p[i][1]) / 2 + (Math.random() - .5) * j]);
      return p;
    }
    function zap(x1, y1, x2, y2, width, life, branch) {
      if (calm) return; var p = path(x1, y1, x2, y2, Math.hypot(x2 - x1, y2 - y1) * .28);
      bolts.push({ p: p, w: width, t: performance.now(), life: life });
      for (var i = 0; i < (branch || 0); i++) { var q = p[1 + Math.floor(Math.random() * (p.length - 2))]; if (q) zap(q[0], q[1], q[0] + (Math.random() - .5) * 180, q[1] + Math.random() * 120, width * .4, life * .7); }
    }
    function frame(now) {
      if (fx !== st || !g) return;
      g.clearRect(0, 0, W, H); g.lineJoin = 'round'; g.shadowColor = '#60a5fa';
      bolts = bolts.filter(function (b) { return now - b.t < b.life; });
      bolts.forEach(function (b) {
        g.globalAlpha = (1 - (now - b.t) / b.life) * (.65 + Math.random() * .35);
        g.beginPath(); b.p.forEach(function (q, i) { g[i ? 'lineTo' : 'moveTo'](q[0], q[1]); });
        g.shadowBlur = 22; g.strokeStyle = '#7dd3fc'; g.lineWidth = b.w * 2.2; g.stroke();
        g.shadowBlur = 0; g.strokeStyle = '#fff'; g.lineWidth = b.w * .8; g.stroke();
      });
      st.raf = requestAnimationFrame(frame);
    }
    function idle() {
      var a = Math.random() * 6.283, r = D / 2;
      zap(cx + Math.cos(a) * r, cy + Math.sin(a) * r, cx + Math.cos(a) * r * 1.9, cy + Math.sin(a) * r * 1.9, 1.3, 220);
      zap(cx, cy - 170 * k, cx + (Math.random() - .5) * D, cy - D / 2, 1, 180);
      if (Math.random() < .12) zap(cx + (Math.random() - .5) * W * .6, 0, cx, cy - 165 * k, 2, 260, 2);
      later(170 + Math.random() * 260, idle);
    }
    function burst(x, y, n, spread) {
      for (var i = 0; i < n; i++) (function () {
        var d = add('div', '', '', 'position:absolute;z-index:4;width:5px;height:5px;border-radius:50%;background:#e0f2fe;box-shadow:0 0 10px #38bdf8;left:' + x + 'px;top:' + y + 'px');
        var a = Math.random() * 6.283, r = spread * (.4 + Math.random());
        d.animate([{ transform: 'none', opacity: 1 }, { transform: 'translate(' + Math.cos(a) * r + 'px,' + Math.sin(a) * r + 'px) scale(.2)', opacity: 0 }], { duration: 500 + Math.random() * 300, easing: 'cubic-bezier(.15,.8,.3,1)', fill: 'forwards' });
      })();
    }
    function flash(o) { add('div', '', '', 'position:absolute;inset:0;z-index:6;background:#dbeafe;pointer-events:none;opacity:0').animate([{ opacity: o }, { opacity: 0 }], { duration: 320, fill: 'forwards' }); }
    function land() {
      sword.style.opacity = 1; core.style.opacity = 1; st.landed = true; el.classList.add('hit');
      if (calm) return;
      flash(.85); zap(cx + (Math.random() - .5) * 120, 0, cx, cy - 170 * k, 4, 450, 5); burst(cx, cy - D / 2, 18, D); burst(cx, cy + D / 2, 14, D * .8);
      add('div', '', '', 'position:absolute;z-index:1;border:3px solid #7dd3fc;border-radius:50%;box-sizing:border-box;pointer-events:none;left:' + (cx - D / 2) + 'px;top:' + (cy - D / 2) + 'px;width:' + D + 'px;height:' + D + 'px').animate([{ transform: 'scale(1)', opacity: 1 }, { transform: 'scale(4)', opacity: 0 }], { duration: 650, easing: 'ease-out', fill: 'forwards' });
      el.animate([{ transform: 'translate(0,0)' }, { transform: 'translate(-7px,9px)' }, { transform: 'translate(6px,-5px)' }, { transform: 'translate(-3px,3px)' }, { transform: 'translate(0,0)' }], { duration: 340 });
      try { navigator.vibrate && navigator.vibrate([30, 40, 80]); } catch (e) {}
      later(250, idle);
    }
    function dismiss() { if (st.landed) killFx(); }
    function enter(e) { e.stopPropagation(); if (st.landed) open('aether'); }
    core.addEventListener('click', enter); sword.addEventListener('click', enter);
    el.addEventListener('click', function (e) { e.stopPropagation(); if (e.target === el) dismiss(); });
    document.body.appendChild(el); lock(true); al = []; ar = [];
    later(30000, killFx);
    if (calm) { land(); return; }
    st.raf = requestAnimationFrame(frame);
    el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 250 });
    var pads = probe(), side = Math.max(22, parseFloat(pads.l) || 0), rside = Math.max(22, parseFloat(pads.r) || 0), by = H - 96 - (parseFloat(pads.b) || 0) - 76;
    [['gun', side, 1], ['book', W - rside - 76, -1]].forEach(function (s) {
      var o = add('div', 'lfhs-ae-orb', ICONS[s[0]], 'z-index:3;width:76px;height:76px;left:' + s[1] + 'px;top:' + by + 'px');
      var dx = cx - 38 - s[1], dy = cy - 38 - by;
      o.animate([{ transform: 'scale(.4)', opacity: 0 }, { transform: 'scale(1)', opacity: 1, offset: .2 }, { transform: 'translate(' + dx * .35 + 'px,' + dy * .65 + 'px) rotate(' + 200 * s[2] + 'deg)', offset: .65 }, { transform: 'translate(' + dx + 'px,' + dy + 'px) rotate(' + 540 * s[2] + 'deg) scale(.7)', opacity: 1 }], { duration: 950, easing: 'cubic-bezier(.55,0,.4,1)', fill: 'forwards' });
      later(960, function () { o.remove(); });
    });
    [450, 620, 760, 860].forEach(function (ms) { later(ms, function () { var t = ms / 950, x = (cx - side - 38) * (1 - t) + 20; zap(cx - x, cy + (by - cy) * (1 - t), cx + x, cy + (by - cy) * (1 - t), 2, 160, 1); }); });
    later(950, function () {
      flash(.6); burst(cx, cy, 24, D * 1.2); core.style.opacity = 1;
      core.animate([{ transform: 'scale(.2)' }, { transform: 'scale(1.22)' }, { transform: 'scale(1)' }], { duration: 420, easing: 'ease-out' });
    });
    later(1450, function () {
      sword.style.opacity = 1;
      sword.animate([{ transform: 'translateY(' + -(cy + sh) + 'px)' }, { transform: 'translateY(0)' }], { duration: 430, easing: 'cubic-bezier(.6,0,1,.6)' });
      zap(cx, 0, cx, cy - 100 * k, 2, 420, 3);
      later(430, land);
    });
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
    if (e.key === 'Escape' && fx) { killFx(); return; }
    if (e.key === 'Escape' && pop) { hidePop(false); return; }
    if (CFG.konami) { if (k === KONAMI[ki]) { if (++ki === KONAMI.length) { ki = 0; unlock('runner'); return; } } else ki = (k === KONAMI[0]) ? 1 : 0; }
    if (CFG.shooterSeq) { if (k === WASD[wi]) { if (++wi === WASD.length) { wi = 0; unlock('vanguard'); return; } } else wi = (k === WASD[0]) ? 1 : 0; }
    if (k.length === 1) {
      typed = (typed + k).slice(-16);
      if (CFG.word && typed.slice(-CFG.word.length) === CFG.word) { typed = ''; unlock('runner'); }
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
