/* LFHS easter egg loader (Hall Runner + VANGUARD).
   Drop-in and zero cost: nothing else loads until a secret is found.
   Hall Runner (a book pops up): Konami code, the word "runner", 6 quick taps in the bottom-right corner, or the link #hallrunner
   VANGUARD (a gun pops up): the word "shooter" or W W S S A D A D Enter on desktop, 5 quick taps in the bottom-left corner, or #vanguard */
(function () {
  'use strict';
  if (window.LFHSEgg) return;
  var CFG = Object.assign({
    src: '/hall-runner', hash: '#hallrunner', konami: true, corner: 'br', cornerSize: 56, cornerTaps: 6, tapWindow: 2600, word: 'runner',
    shooterSrc: '/vanguard', shooterHash: '#vanguard', shooterWord: 'shooter', shooterSeq: true,
    profile: '', profileTaps: 5, profileWindow: 3000, profileAnyDevice: false,
    aetherSrc: '/aethervane', aetherWord: 'explore', aetherTaps: 5, aetherWindow: 6000,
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
      '.lfhs-ae-blade{position:absolute;left:8.6px;top:-62px;width:57px;height:181px;pointer-events:none;opacity:0;will-change:transform}' +
      '.lfhs-egg-pop .lfhs-ae-blade svg{width:100%;height:100%;animation:none;filter:none}' +
      '.lfhs-egg-pop.lfhs-ae-pop:not(.done),.lfhs-egg-pop.lfhs-ae-mover{-webkit-backdrop-filter:none;backdrop-filter:none}' +
      '.lfhs-ae-pop::before,.lfhs-ae-pop::after{content:"";position:absolute;inset:0;border-radius:50%;pointer-events:none;z-index:1}' +
      '.lfhs-ae-pop::after{background:radial-gradient(circle at 30% 24%,rgba(255,255,255,.5),transparent 30%),radial-gradient(circle,rgba(56,189,248,.04) 40%,rgba(99,102,241,.5));box-shadow:inset 0 0 12px rgba(186,230,253,.65)}' +
      '.lfhs-ae-pop.done::before,.lfhs-ae-pop.done::after{display:none}.lfhs-ae-pop.done .lfhs-ae-blade{display:none}' +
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
      try { f.contentWindow.postMessage({ lfhs: 'safe-area', t: p.t, r: p.r, b: p.b, l: p.l }, location.origin); } catch (e) {}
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
  // wavy kris, drawn in the same flat outlined style as the book and gun
  var DAGGER = '<svg viewBox="0 0 64 64" aria-hidden="true"><g transform="translate(32 32) rotate(42) scale(1.4 1.08) translate(-33 -32)" stroke="#0f172a" stroke-width="2.4" stroke-linejoin="round">' +
    '<path d="M32 1C39 7 31 11 36 17S34 26 38 31S37 37 40 40H23C27 37 29 34 27 29S31 22 27 17S33 8 32 1Z" fill="#e2e8f0"/>' +
    '<path d="M32 7C35 11 29 15 32 20S31 28 33 32S32 36 32 38" fill="none" stroke="#64748b" stroke-width="1.8" stroke-linecap="round"/>' +
    '<path d="M19 39C26 42 36 39 47 36L43 45L23 47Z" fill="#fbbf24"/>' +
    '<path d="M28 46H37C36 53 40 55 46 55C45 63 33 65 29 57C28 54 28 50 28 46Z" fill="#b45309"/></g></svg>';
  function aether() {
    if (ov || fx) return; css(); hidePop(true);
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'lfhs-egg-pop lfhs-ae-pop'; b.setAttribute('aria-label', 'Open AETHERVANE');
    b.innerHTML = '<span class="lfhs-ae-blade">' + SWORD + '</span>';
    b.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); open('aether'); });
    b.style.pointerEvents = 'none'; document.body.appendChild(b); pop = b;
    var sword = b.firstChild, cx = b.offsetLeft + 38, cy = b.offsetTop + 38;
    function arm() { b.style.pointerEvents = ''; b.style.transition = ''; b.classList.add('hit'); popT = setTimeout(function () { hidePop(false); }, CFG.popMs); }
    var reduced = false;
    try { reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}
    if (!b.animate || reduced) { b.classList.add('on', 'done'); b.insertAdjacentHTML('beforeend', DAGGER); arm(); return; }
    // Only transform and opacity are animated, so the phone's GPU does the work.
    var pads = probe(), st = fx = { els: [], raf: 0 }, left = Math.max(22, parseFloat(pads.l) || 0) + 38, right = innerWidth - Math.max(22, parseFloat(pads.r) || 0) - 38;
    var slides = [['gun', left], ['book', right]].map(function (o) {
      var n = document.createElement('div'); n.className = 'lfhs-egg-pop lfhs-ae-mover'; n.innerHTML = ICONS[o[0]];
      n.style.cssText = 'left:' + (o[1] - 38) + 'px;top:' + (cy - 38) + 'px;right:auto;bottom:auto;opacity:1;transform:none;transition:none;animation:none;pointer-events:none';
      document.body.appendChild(n); st.els.push(n);
      n.animate([{ opacity: 0, transform: 'scale(.4)' }, { opacity: 1, transform: 'scale(1.08)', offset: .75 }, { opacity: 1, transform: 'scale(1)' }], { duration: 380, easing: 'ease-out' });
      return n.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(' + (cx - o[1]) + 'px)' }],
        { duration: Math.min(1200, 750 + Math.abs(cx - o[1]) / 2), delay: 1050, easing: 'cubic-bezier(.45,0,.25,1)', fill: 'forwards' });
    });
    slides[1].onfinish = function () {
      if (fx !== st) return;
      b.style.transition = 'opacity .2s'; b.classList.add('on');                       // two become one
      st.els.forEach(function (n) { n.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200, fill: 'forwards' }); });
      sword.style.opacity = 1;
      var fall = sword.animate([{ transform: 'translateY(' + -(cy + 130) + 'px)' }, { transform: 'translateY(0)', offset: .84 }, { transform: 'translateY(-5px)', offset: .92 }, { transform: 'translateY(0)' }],
        { duration: 620, delay: 180, easing: 'cubic-bezier(.5,0,.75,.75)', fill: 'backwards' });
      storm(fall);
    };
    // Lightning and dust on one narrow canvas. Bolt shapes are built once and only fade, so they look smooth.
    // No canvas blur or per-frame gradients; weaker or struggling phones get a lighter tier.
    function storm(fall) {
      var cv = document.createElement('canvas'), g = cv.getContext('2d'), W = 260, H = cy + 110;
      if (!g) { fall.onfinish = finish; return; }
      var low = (navigator.deviceMemory || 8) <= 4 || (navigator.hardwareConcurrency || 8) <= 4, dpr = low ? 1 : Math.min(1.5, devicePixelRatio || 1);
      cv.width = W * dpr; cv.height = H * dpr; g.scale(dpr, dpr); g.lineJoin = g.lineCap = 'round';
      cv.style.cssText = 'position:fixed;top:0;left:' + (cx - W / 2) + 'px;width:' + W + 'px;height:' + H + 'px;pointer-events:none;z-index:2147482999';
      document.body.appendChild(cv); st.els.push(cv);
      var halo = document.createElement('canvas'), hg = halo.getContext('2d'), gr = hg.createRadialGradient(32, 32, 0, 32, 32, 32);   // drawn once, reused
      halo.width = halo.height = 64; gr.addColorStop(0, 'rgba(224,242,254,1)'); gr.addColorStop(.35, 'rgba(96,165,250,.5)'); gr.addColorStop(1, 'rgba(59,130,246,0)'); hg.fillStyle = gr; hg.fillRect(0, 0, 64, 64);
      var bloom = document.createElement('canvas'), bg = bloom.getContext('2d'), queue = [];
      var mid = W / 2, top = cy - 99, bolts = [], bits = [], hit = 0, last = 0, slow = 16, owed = 0, struck = 0, icon = null;
      var COLORS = ['#ffffff', '#e5e7eb', '#cbd5e1', '#9ca3af', '#f1f5f9', '#b8c2cc'];   // silver, white, greys
      fall.onfinish = function () { if (fx === st) hit = -1; };
      function jag(x1, y1, x2, y2, rough) {
        var p = [[x1, y1], [x2, y2]];
        for (var d = rough; d > 4; d *= .54) for (var i = p.length - 1; i > 0; i--) {
          var u = p[i - 1], v = p[i], len = Math.hypot(v[0] - u[0], v[1] - u[1]) || 1, o = (Math.random() - .5) * d;
          p.splice(i, 0, [(u[0] + v[0]) / 2 - (v[1] - u[1]) / len * o, (u[1] + v[1]) / 2 + (v[0] - u[0]) / len * o]);
        }
        return p;
      }
      function bolt(x1, y1, x2, y2, w, now, life, forks) {
        var p = jag(x1, y1, x2, y2, Math.min(46, Math.hypot(x2 - x1, y2 - y1) * .3));
        bolts.push({ p: p, w: w, born: now, life: life });
        for (var i = 1; i <= (low ? forks >> 1 : forks); i++) { var q = p[p.length * i / (forks + 1) | 0]; bolt(q[0], q[1], q[0] + (Math.random() - .5) * 110, q[1] + 30 + Math.random() * 60, w * .45, now + 40, life * .7, 0); }
      }
      function stroke(p, n, w, a) { queue.push({ p: p, n: n, w: w, a: Math.max(0, Math.min(1, a)) }); }
      function trace(c, q) {                               // n may be fractional: the tip glides between points
        var p = q.p, n = Math.min(q.n, p.length), whole = Math.floor(n);
        c.beginPath(); c.moveTo(p[0][0], p[0][1]);
        for (var i = 1; i < whole; i++) c.lineTo(p[i][0], p[i][1]);
        if (whole < p.length && n > whole) { var u = p[whole - 1], v = p[whole], f = n - whole; c.lineTo(u[0] + (v[0] - u[0]) * f, u[1] + (v[1] - u[1]) * f); }
        c.stroke();
      }
      function flush() {
        if (!queue.length) return;
        var sc = low ? .18 : .25, bw = Math.ceil(W * sc), bh = Math.ceil(H * sc);
        if (bloom.width !== bw || bloom.height !== bh) { bloom.width = bw; bloom.height = bh; }
        bg.setTransform(1, 0, 0, 1, 0, 0); bg.clearRect(0, 0, bw, bh); bg.setTransform(sc, 0, 0, sc, 0, 0); bg.lineJoin = bg.lineCap = 'round'; bg.globalCompositeOperation = 'lighter';
        queue.forEach(function (q) {
          bg.globalAlpha = q.a * .35; bg.strokeStyle = '#1d4ed8'; bg.lineWidth = q.w * 11; trace(bg, q);
          bg.globalAlpha = q.a * .75; bg.strokeStyle = '#3b82f6'; bg.lineWidth = q.w * 5; trace(bg, q);
        });
        g.globalAlpha = 1; g.imageSmoothingEnabled = true; g.drawImage(bloom, 0, 0, bw, bh, 0, 0, bw / sc, bh / sc);
        queue.forEach(function (q) {
          g.globalAlpha = q.a * .8; g.strokeStyle = '#93c5fd'; g.lineWidth = q.w * 2.2; trace(g, q);
          g.globalAlpha = q.a; g.strokeStyle = '#ffffff'; g.lineWidth = q.w * .9; trace(g, q);
        });
        queue.length = 0;
      }
      function light(x, y, r, a) { g.globalAlpha = a; g.drawImage(halo, x - r, y - r, r * 2, r * 2); }
      function arc(now, r, turn, a) {                     // current circling the bubble, moving continuously
        var p = [], n = low ? 22 : 34;
        for (var i = 0; i <= n; i++) { var k = turn + i / n * 2.2, q = r + (Math.sin(i * .9 + now / 70) * 3.5 + Math.sin(i * 2.1 - now / 110) * 2) * Math.sin(Math.PI * i / n); p.push([mid + Math.cos(k) * q, cy + Math.sin(k) * q]); }
        stroke(p, p.length, 1.1, a);
      }
      function frame(now) {
        if (fx !== st) return;
        st.raf = requestAnimationFrame(frame);
        var step = last ? now - last : 16, dt = Math.min(.05, step / 1000); last = now;
        slow += (step - slow) * .1; if (slow > 28) low = true;
        g.clearRect(0, 0, W, H);
        if (hit < 0) {                                     // impact
          hit = now; bolt(mid, 0, mid, cy - 90, 3.2, now, 620, 3); bolt(mid - 80, 0, mid - 6, cy - 38, 1.8, now + 60, 520, 1); bolt(mid + 80, 0, mid + 6, cy - 38, 1.8, now + 110, 520, 1);
          for (var i = 0, n = low ? 5 : 8; i < n; i++) { var a = i / n * 6.283 + .3; bolt(mid + Math.cos(a) * 36, cy + Math.sin(a) * 36, mid + Math.cos(a) * (80 + Math.random() * 40), cy + Math.sin(a) * (80 + Math.random() * 30), 1.5, now, 600, 0); }
          try { navigator.vibrate && navigator.vibrate(40); } catch (e) {}
        }
        var t = hit ? now - hit : -1;
        g.globalCompositeOperation = 'lighter';
        if (!hit) {                                        // falling: two strikes chase the pommel
          var ft = Number(fall.currentTime) - 180, y = top - (cy + 130) * (1 - Math.pow(Math.min(1, Math.max(0, ft) / 520), 1.7));
          if (ft > 60 + struck * 170 && struck < 2) { struck++; bolt(mid + (struck === 1 ? -55 : 55), 0, mid, Math.max(20, y + 60), 2, now, 380, 1); }
          if (ft > 0) light(mid, y + 16, 34, .7);
        } else {
          if (t < 400) { var f = 1 - t / 400; light(mid, cy, 40 + 80 * (1 - f * f), f); g.globalAlpha = f; g.strokeStyle = '#bfdbfe'; g.lineWidth = 4 * f + .5; g.beginPath(); g.arc(mid, cy, 38 + 80 * (1 - f * f * f), 0, 6.283); g.stroke(); }
          if (t < 1900) { var v = t < 500 ? 1 : 1 - (t - 500) / 1400; light(mid, cy, 62, .3 * v); arc(now, 44, now / 260, .9 * v); arc(now, 49, -now / 330 + 3, .7 * v); }
        }
        bolts = bolts.filter(function (p) { return now - p.born < p.life; });
        bolts.forEach(function (p) {
          var age = now - p.born; if (age < 0) return;
          var lead = 110, grow = Math.min(1, age / lead);   // dim leader feels its way down, bright return stroke, one soft restrike, afterglow
          var a = age < lead ? .35 + .3 * grow : Math.exp(-(age - lead) / 190) + .55 * Math.exp(-Math.pow((age - lead - 150) / 35, 2));
          a *= Math.min(1, (p.life - age) / 90);
          stroke(p.p, Math.max(1.01, p.p.length * grow), p.w * (age < lead ? .6 : 1.15 - .5 * age / p.life), a);
        });
        flush();
        g.globalCompositeOperation = 'source-over';
        if (t >= 500 && t < 2100) {                        // dissolve from hilt to tip
          var k = (t - 500) / 1600, front = k * 181, half = front > 35 && front < 58 ? 27 : 8;
          sword.style.clipPath = 'inset(' + k * 100 + '% -20px -20px -20px)';
          light(mid, top + front, half + 14, .8);
          for (owed += dt * (low ? 320 : 850); owed >= 1; owed--) bits.push({ x: mid + (Math.random() - .5) * half * 2, y: top + front + Math.random() * 5, vx: (Math.random() - .5) * 140, vy: 5 - Math.random() * 85, born: now, life: 900 + Math.random() * 700, s: 1 + Math.random() * 2.4, c: Math.random() * 6 | 0, glint: Math.random() < (low ? .02 : .04) });
        }
        if (t >= 2100) sword.style.opacity = 0;
        if (t >= 1900 && !icon) {                          // the kris forms from the dust
          b.insertAdjacentHTML('beforeend', DAGGER); icon = b.lastChild; b.classList.add('done');
          icon.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 700 });
        }
        bits = bits.filter(function (p) { return now - p.born < p.life; });
        bits.forEach(function (p) {                        // drift, then get drawn into the bubble
          var age = (now - p.born) / p.life, pull = Math.max(0, age - .25) * 14, drag = Math.pow(.95, dt * 30);
          p.vx = (p.vx + (mid - p.x) * pull * dt) * drag; p.vy = (p.vy + (cy - p.y) * pull * dt) * drag; p.x += p.vx * dt; p.y += p.vy * dt;
          g.globalAlpha = (1 - age * age) * (.75 + .25 * Math.sin(now / 60 + p.born + p.s * 9)); g.fillStyle = COLORS[p.c]; g.fillRect(p.x - p.s / 2, p.y - p.s / 2, p.s, p.s);
          if (p.glint) { g.fillRect(p.x - p.s * 2.2, p.y - .4, p.s * 4.4, .8); g.fillRect(p.x - .4, p.y - p.s * 2.2, .8, p.s * 4.4); }
        });
        g.globalAlpha = 1;
        if (t > 2700 && !bits.length) finish();
      }
      st.raf = requestAnimationFrame(frame);
    }
    function finish() { if (fx !== st) return; killFx(); arm(); }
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
  function hookFrame(f) {
    if (!f || f.tagName !== 'IFRAME' || (f.closest && f.closest('.lfhs-egg-ov'))) return;
    if (!f.__lfhsEggL) { f.__lfhsEggL = 1; f.addEventListener('load', function (ev) { try { hook(ev.target.contentWindow); } catch (e) {} }); }
    try { if (f.contentWindow && f.contentDocument) hook(f.contentWindow); } catch (e) {}
  }
  function hookFrames() {
    var fs = document.querySelectorAll('iframe');
    for (var i = 0; i < fs.length; i++) hookFrame(fs[i]);
  }
  function onMut(recs) {
    for (var i = 0; i < recs.length; i++) {
      var added = recs[i].addedNodes;
      for (var j = 0; j < added.length; j++) {
        var n = added[j];
        if (!n || n.nodeType !== 1) continue;
        if (n.tagName === 'IFRAME') hookFrame(n);
        else if (n.querySelectorAll && n.firstChild) {
          var sub = n.querySelectorAll('iframe');
          for (var k = 0; k < sub.length; k++) hookFrame(sub[k]);
        }
      }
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
  function boot() { fromHash(); hookFrames(); try { new MutationObserver(onMut).observe(document.documentElement, { childList: true, subtree: true }); } catch (e) {} }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
