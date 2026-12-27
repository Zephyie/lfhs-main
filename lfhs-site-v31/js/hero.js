/* ===== LFHS hero — WebGL glass intro with scroll sections. Mounted by showIntro(); fully torn down by dismissIntro(). ===== */
(function () {
'use strict';
if (window.LFHSHero) return;

/* ───────────── Content (verbatim from the old hero; edit freely) ───────────── */
var CONFIG = {
  word: 'LFHS',
  words: { study: 'STUDY', school: 'SCHOOL' },
  tagline: 'Little Flower High School · Panaikulam',
  hero: {
    kicker: 'Little Flower High School · Panaikulam',
    line: 'Your next chapter starts here.',
    copy: 'A calmer place to find your study resources, plan your next move, save what matters, and get help when a tough topic needs another explanation.'
  },
  sections: { hero: 'Academic Hub', study: 'Study', school: 'School', end: 'Enter' },
  statement: {
    kicker: 'One hub, more momentum',
    lines: ['Less searching.', 'More learning.'],
    copy: 'Move from “Where do I find it?” to “I’m ready to study.” Your existing LFHS Hub tools are here when you need them.'
  },
  features: [
    { kind: 'res',  title: 'Resources that make sense', copy: 'Find notes, question papers, answer keys and class resources without jumping between tabs.', tags: ['Study', 'Notes & question bank'] },
    { kind: 'plan', title: 'A plan you can follow',     copy: 'Organize tasks, keep useful links close, and build steady study habits one step at a time.', tags: ['Plan', 'Tasks & progress'] },
    { kind: 'help', title: 'Help when you’re stuck',    copy: 'Use the AI Study Assistant for explanations, coding basics, exam prep and career questions.', tags: ['AI assistant', 'Exam prep'] },
    { kind: 'sim',  title: 'Explore what’s next',       copy: 'ICT & future pathways: PictoBlox projects, career and college guidance, and the Antigravity Universe.', tags: ['Explore', 'ICT & future pathways'] }
  ],
  school: {
    kicker: 'Rooted in our school community',
    lines: ['A place to learn.', 'Room to become.'],
    copy: 'Inspired by the classrooms, library and curious minds of Little Flower High School, Panaikulam.',
    image: '/pictures/campus.webp', alt: 'Little Flower High School, Panaikulam',
    facts: [['8–10', 'Classes'], ['Kerala', 'State syllabus'], ['25105', 'School code']],
    link: { label: 'School profile & photos', href: 'https://schoolwiki.in/Little_Flower_H._S._Panaikulam' }
  },
  end: {
    kicker: 'Built by students, for learners',
    lines: ['Your goals.', 'Your next step.'],
    copy: 'Sign in to continue your journey, or create an account to keep supported study data with you across devices. You can also explore as a guest after reviewing how local-only storage works.',
    note: 'This website was created by students of LFHS. All students from all schools are welcome to use our services. Thank you for being here — we hope the Hub makes learning a little easier, more organized and more enjoyable.',
    cta: 'Enter Academic Hub',
    foot: ['Little Flower High School · Panaikulam · School Code 25105', 'Student-built learning tools, study resources, planning and ICT exploration.']
  }
};

/* ───────────── Helpers ───────────── */
var clamp = function (x, a, b) { a = a === undefined ? 0 : a; b = b === undefined ? 1 : b; return Math.min(b, Math.max(a, x)); };
var seg = function (t, a, b) { return clamp((t - a) / (b - a)); };
var lerp = function (a, b, k) { return a + (b - a) * k; };
var E = {
  outCubic: function (x) { return 1 - Math.pow(1 - x, 3); },
  inCubic: function (x) { return x * x * x; },
  inOutCubic: function (x) { return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; },
  outExpo: function (x) { return x >= 1 ? 1 : 1 - Math.pow(2, -10 * x); },
  outBack: function (x, s) { s = s || 1.35; var c = s + 1, y = x - 1; return 1 + c * y * y * y + s * y * y; }
};
var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
var reduced = function () { return !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches); };

/* masked word reveals (the "Alche" text motion) */
function words(text, o) {
  o = o || {}; var i = o.start || 0;
  return String(text).split(' ').map(function (w) {
    return '<span class="lh-lw"><span class="lh-wi' + (o.cls ? ' ' + o.cls : '') + '" style="--i:' + (i++) + '">' + esc(w) + '</span></span>';
  }).join(' ');
}
function titleHtml(lines, gradLine) {
  var i = 0;
  return lines.map(function (ln, k) {
    var h = '<span class="lh-line">' + words(ln, { start: i, cls: k === gradLine ? 'lh-g' : '' }) + '</span>';
    i += ln.split(' ').length; return h;
  }).join('');
}
var copyHtml = function (t) { return '<p class="lh-copy" style="--s:13ms;--b:380ms">' + words(t, { start: 0 }) + '</p>'; };

/* ───────────── Inline icons ───────────── */
var IC = {
  doc: '<svg viewBox="0 0 24 24"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h4"/></svg>',
  paper: '<svg viewBox="0 0 24 24"><path d="M4 4h12l4 4v12H4z"/><path d="M8 12h8M8 16h5"/></svg>',
  key: '<svg viewBox="0 0 24 24"><circle cx="8" cy="15" r="4"/><path d="M11 12l8-8M16 7l3 3"/></svg>',
  code: '<svg viewBox="0 0 24 24"><path d="M8 8l-4 4 4 4M16 8l4 4-4 4M13.5 5l-3 14"/></svg>',
  cap: '<svg viewBox="0 0 24 24"><path d="M3 9l9-5 9 5-9 5z"/><path d="M7 11.5V16c0 1.5 2.2 3 5 3s5-1.5 5-3v-4.5"/></svg>',
  atom: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="1.6"/><ellipse cx="12" cy="12" rx="9" ry="3.6"/><ellipse cx="12" cy="12" rx="9" ry="3.6" transform="rotate(60 12 12)"/><ellipse cx="12" cy="12" rx="9" ry="3.6" transform="rotate(120 12 12)"/></svg>',
  send: '<svg viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
  arrow: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 8h10M9 4l4 4-4 4"/></svg>',
  ffwd: '<svg viewBox="0 0 16 16" fill="currentColor"><path d="M2 3.2v9.6a.6.6 0 0 0 .95.5L9 8.8v3.9a.6.6 0 0 0 .95.5l6-4.2a.6.6 0 0 0 0-1l-6-4.2A.6.6 0 0 0 9 4.3v3.9L2.95 2.7A.6.6 0 0 0 2 3.2z"/></svg>',
  ext: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M5 11l6-6M6 5h5v5"/></svg>'
};

/* ───────────── Shaders ───────────── */
const VERT = `#version 300 es
void main(){
  vec2 pos = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  gl_Position = vec4(pos * 2.0 - 1.0, 0.0, 1.0);
}`;

const FRAG = `#version 300 es
precision highp float;
precision highp sampler2D;
out vec4 outColor;

uniform vec2  uRes;
uniform float uT;
uniform vec4  uShape;   // cy, a, b, -
uniform vec4  uInner;   // cy, a, b, appear
uniform vec4  uOrb;     // R, alive, morph, lens
uniform vec4  uBgP;     // bg amount, mode, glow, grain
uniform vec4  uTxt;     // reveal, rough, -, texAspect
uniform vec4  uFx;      // glitch, yaw, shrink, brightness
uniform vec3  uTxtL;    // txtY, wordW, lod
uniform vec4  uSec;     // outside text brightness, slant, wall, -
uniform vec4  uWord;    // idxA, idxB, rows, mix
uniform vec2  uPtr;
uniform sampler2D uTex0;

float hash21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vnoise(vec2 p){
  vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash21(i), hash21(i + vec2(1.0, 0.0)), f.x),
             mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), f.x), f.y);
}
float ndot(vec2 a, vec2 b){ return a.x * b.x - a.y * b.y; }
float sdRhombus(vec2 p, vec2 b){
  p = abs(p);
  float h = clamp(ndot(b - 2.0 * p, b) / dot(b, b), -1.0, 1.0);
  float d = length(p - 0.5 * b * vec2(1.0 - h, 1.0 + h));
  return d * sign(p.x * b.y + p.y * b.x - b.x * b.y);
}
vec3 spectrum(float x){ return 0.5 + 0.5 * cos(6.28318 * (x + vec3(0.0, 0.33, 0.67))); }

vec3 bgCol(vec2 p){
  float t = uT;
  float r = length(p);
  vec2 g = p;
  g.x += sin(g.y * 2.6 + t * 0.12) * 0.030;
  g.y += sin(g.x * 2.2 - t * 0.10) * 0.026;
  g += p * (0.30 * r * r);
  g += uPtr * 0.012;
  float cs = 0.085;
  vec2 cell = g / cs;
  vec2 id = floor(cell);
  vec2 f = fract(cell);
  float h = hash21(id);
  vec2 dl = min(f, 1.0 - f);
  float px = 1.3 / (uRes.y * cs);
  float ln = 1.0 - smoothstep(0.0, px * 1.6, min(dl.x, dl.y));
  float glow = exp(-r * r * 4.2);
  float sweep = exp(-pow((g.y + 0.9 - mod(t * 0.045, 2.4)) * 7.0, 2.0));
  vec3 col;
  if (uBgP.y < 0.5) {
    float tile = 0.55 + 0.9 * h * h + uSec.z * (h - 0.45) * 0.8;
    col  = vec3(0.012, 0.012, 0.075) + vec3(0.07, 0.05, 0.62) * glow * tile;
    col += vec3(0.20, 0.28, 0.95) * ln * (0.07 + 0.30 * glow) * (1.0 + uSec.z * 0.8);
    col += vec3(0.10, 0.12, 0.50) * sweep * 0.18 * (0.3 + glow);
    float on = step(0.90, h) * (0.5 + 0.5 * sin(t * 0.9 + h * 40.0));
    float dg = sdRhombus(f - 0.5, vec2(0.16, 0.26));
    col += vec3(0.35, 0.45, 1.0) * on * (1.0 - smoothstep(0.0, px * 1.3, abs(dg))) * 0.35;
    col += vec3(0.07, 0.015, 0.16) * smoothstep(0.1, 0.7, abs(p.x * 1.2)) * 0.5;
  } else {
    float tile = 0.25 + 0.95 * h;
    float lum = (glow * 1.25 + 0.06) * tile;
    lum *= 1.0 - 0.9 * ln;
    float arcs = smoothstep(0.0, 0.12, sin(r * 7.5 - 1.2 + t * 0.04));
    lum *= mix(0.12, 1.0, arcs);
    lum += sweep * 0.12;
    float halfCap = uTxtL.y * 0.1075;
    lum *= 0.16 + 0.84 * smoothstep(halfCap * 1.25, halfCap * 3.4, abs(p.y - uTxtL.x));
    col = vec3(lum);
  }
  return col;
}

float sampleWord(vec2 uv, float idx){
  float rows = uWord.z;
  return textureLod(uTex0, vec2(uv.x, (rows - 1.0 - idx + uv.y) / rows), uTxtL.z).r;
}
float textA(vec2 p, float rv){
  float rough = uTxt.y;
  float gl = uFx.x;
  vec2 q = p - vec2(0.0, uTxtL.x);
  q.x += q.y * uSec.y;
  float tick = floor(uT * 22.0);
  float band = floor(q.y * 60.0);
  float on = step(0.55, hash21(vec2(band + 7.0, tick)));
  q.x += (hash21(vec2(band, tick)) - 0.5) * gl * 0.12 * on;
  q.x += (vnoise(vec2(q.y * 55.0, 3.0)) - 0.5) * rough * 0.07;
  vec2 uv = q / vec2(uTxtL.y, uTxtL.y / uTxt.w) + 0.5;
  if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) return 0.0;
  float a0 = sampleWord(uv, uWord.x);
  float a1 = sampleWord(uv, uWord.y);
  float swap = uWord.w;
  if (gl > 0.02) swap = step(0.5, swap);
  float a = mix(a0, a1, swap);
  float n2 = vnoise(q * vec2(20.0, 60.0) + 7.0) - 0.5;
  float w = mix(0.07, 0.5, rough);
  a = smoothstep(0.5 - w, 0.5 + w, a + n2 * rough * 0.9);
  float edge = rv * (0.62 * uTxtL.y + 0.09) - 0.09;
  float vis = 1.0 - smoothstep(edge - 0.03, edge + 0.03, abs(q.x) + (vnoise(vec2(q.y * 40.0, 9.0)) - 0.5) * 0.05 * (1.0 - rv));
  vis *= step(0.0005, rv);
  return a * vis;
}
vec3 scene(vec2 p, float rv, float tb){
  vec3 c = bgCol(p) * uBgP.x;
  return mix(c, vec3(1.0), textA(p, rv) * tb);
}

vec2 toShape(vec2 p){
  vec2 q = p - vec2(0.0, uShape.x);
  float s = sin(uFx.y), c = cos(uFx.y);
  float w = 1.0 + clamp(q.x, -0.35, 0.35) * s * 1.6;   // clamped so the perspective never folds over on wide screens
  q.x = q.x / max(c, 0.25) * w;
  q.y *= w;
  q.x *= 1.0 + uFx.z * 14.0;
  q.y *= 1.0 + uFx.z * 0.5;
  q *= 1.0 + 0.008 * sin(uT * 0.9);
  return q;
}
float sdShape(vec2 q){ return mix(length(q) - uOrb.x, sdRhombus(q, uShape.yz), uOrb.z); }

void main(){
  vec2 p  = (gl_FragCoord.xy - 0.5 * uRes) / uRes.y;
  vec2 cw = vec2(0.0, uShape.x);
  vec2 q  = toShape(p);
  float d = sdShape(q);
  float aa = 1.5 / uRes.y * (1.0 + uFx.z * 14.0);
  float alive = uOrb.y;
  float inside = alive * (1.0 - smoothstep(-aa, aa, d));
  vec2 n = vec2(0.0, 1.0);
  vec3 base = vec3(0.0);
  vec3 outc = vec3(0.0);

  if (d > -aa * 2.0) {
    outc = scene(p, uTxt.x, uSec.x);
    if (uFx.x > 0.02) {
      outc.r = scene(p + vec2(uFx.x * 0.010, 0.0), uTxt.x, uSec.x).r;
      outc.b = scene(p - vec2(uFx.x * 0.010, 0.0), uTxt.x, uSec.x).b;
    }
  }
  if (d < 0.08) {
    vec2 e = vec2(0.002, 0.0);
    n = normalize(vec2(sdShape(q + e.xy) - sdShape(q - e.xy), sdShape(q + e.yx) - sdShape(q - e.yx)) + 1e-5);
    float bevel = 1.0 - smoothstep(0.0, 0.07, -d);
    float Rn = max(mix(uOrb.x, uShape.z, uOrb.z), 0.02);
    vec2 pl = (p - cw) / Rn;
    float r2 = min(dot(pl, pl), 1.0);
    float Lz = uOrb.w;
    float mg = mix(1.0, 0.30 + 0.70 * r2, Lz);
    vec2 lc = mix(cw, vec2(0.0, uTxtL.x), Lz);
    vec2 sp = lc + (p - cw) * mg;
    sp -= n * bevel * bevel * (0.004 + 0.05 * Lz);
    float disp = 0.0015 + 0.005 * bevel + 0.006 * Lz + uFx.x * 0.04;
    base.r = scene(lc + (sp - lc) * (1.0 + disp), 1.0, 1.0).r;
    base.g = scene(sp, 1.0, 1.0).g;
    base.b = scene(lc + (sp - lc) * (1.0 - disp), 1.0, 1.0).b;
    base = base * (0.96 + 0.10 * bevel);
    float vg = 0.5 + 0.5 * clamp(-q.y / max(uShape.z, 0.05), -1.0, 1.0);
    base += vec3(0.05, 0.07, 0.26) * uBgP.x * (1.0 - uBgP.y) * (0.35 + 0.65 * vg) * uOrb.z;
    float sh = exp(-pow((q.x * 0.9 + q.y * 0.55 - (fract(uT * 0.06) * 2.4 - 1.2) * 0.5) * 9.0, 2.0));
    base += mix(vec3(0.45, 0.55, 1.0), vec3(0.8), uBgP.y) * sh * 0.10 * uOrb.z * uBgP.x;
    base += smoothstep(0.55, 0.0, length(pl - vec2(-0.38, 0.42))) * 0.22 * Lz;
  }

  vec3 col = mix(outc, base, inside);

  float halo = alive * exp(-max(d, 0.0) * 8.5) * uBgP.z;
  vec3 haloC = uBgP.y < 0.5 ? vec3(0.30, 0.36, 1.0) : vec3(0.85);
  col += haloC * halo * 0.55 * (1.0 - inside);

  vec2 Ld = normalize(vec2(0.55, -0.83));
  float rim = alive * (1.0 - smoothstep(0.0, aa * 2.4, abs(d)));
  float k = pow(max(dot(n, Ld), 0.0), 2.5);
  float ang = atan(n.y, n.x) / 6.28318;
  vec3 spec = spectrum(ang + uT * 0.03 + uPtr.x * 0.25);
  col += mix(vec3(1.0), spec, 0.9 * k) * rim * (0.50 + 1.1 * k);
  col += vec3(0.5, 0.6, 1.0) * alive * exp(-max(-d, 0.0) * 55.0) * 0.10 * step(d, 0.0) * uBgP.x * (1.0 - uBgP.y);

  if (uInner.w > 0.001) {
    vec2 q2 = q - vec2(0.0, uInner.x - uShape.x);
    float d2 = sdRhombus(q2, uInner.yz);
    if (d2 < 0.06) {
      float in2 = 1.0 - smoothstep(-aa, aa, d2);
      vec2 e = vec2(0.0015, 0.0);
      vec2 n2 = normalize(vec2(sdRhombus(q2 + e.xy, uInner.yz) - sdRhombus(q2 - e.xy, uInner.yz),
                               sdRhombus(q2 + e.yx, uInner.yz) - sdRhombus(q2 - e.yx, uInner.yz)) + 1e-5);
      vec2 c2 = vec2(0.0, uInner.x);
      float bev2 = 1.0 - smoothstep(0.0, 0.05, -d2);
      vec2 sp2 = c2 + (p - c2) * 0.86 - n2 * bev2 * 0.022;
      float dd = 0.09 + 0.12 * bev2 + uFx.x * 0.05;
      vec3 b2;
      b2.r = scene(c2 + (sp2 - c2) * (1.0 + dd), 1.0, 1.0).r;
      b2.g = scene(sp2, 1.0, 1.0).g;
      b2.b = scene(c2 + (sp2 - c2) * (1.0 - dd), 1.0, 1.0).b;
      b2 = pow(max(b2, 0.0), vec3(1.75)) * 1.04 + vec3(0.006, 0.012, 0.07) * (1.0 - uBgP.y) * uBgP.x;
      col = mix(col, b2, in2);
      float rim2 = 1.0 - smoothstep(0.0, aa * 2.6, abs(d2));
      float k2 = pow(max(dot(n2, Ld), 0.0), 2.0);
      vec3 spec2 = spectrum(atan(n2.y, n2.x) / 6.28318 * 1.3 + uT * 0.05 + uPtr.x * 0.3);
      col += mix(vec3(1.0), spec2, 0.95 * k2) * rim2 * (0.45 + 1.4 * k2) * uInner.w;
    }
  }

  col *= 1.0 - 0.38 * smoothstep(0.30, 1.0, length(p * vec2(0.75, 1.0)));
  float scrimB = smoothstep(-0.10, -0.48, p.y);
  float scrimT = smoothstep(0.36, 0.5, p.y);
  float sm = 0.4 + 0.6 * uBgP.y;
  col *= 1.0 - 0.55 * scrimB * sm - 0.40 * scrimT * sm;
  col *= uFx.w;
  col += (hash21(gl_FragCoord.xy + floor(uT * 60.0)) - 0.5) * uBgP.w;
  outColor = vec4(max(col, 0.0), 1.0);
}`;


/* ───────────── Procedural art (sim canvas + offline fallback for the campus photo) ───────────── */
const DISP = '"Unbounded","Helvetica Neue",Arial,sans-serif';
function rr(g, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
}
function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function artBase(g, w, h, gy = 0.38) {
  const gr = g.createLinearGradient(0, 0, 0, h);
  gr.addColorStop(0, '#1b15b4'); gr.addColorStop(.55, '#0d0a6e'); gr.addColorStop(1, '#04041c');
  g.fillStyle = gr; g.fillRect(0, 0, w, h);
  const rg = g.createRadialGradient(w * .5, h * gy, 0, w * .5, h * gy, h * .62);
  rg.addColorStop(0, 'rgba(100,120,255,.5)'); rg.addColorStop(1, 'rgba(100,120,255,0)');
  g.fillStyle = rg; g.fillRect(0, 0, w, h);
  g.strokeStyle = 'rgba(150,170,255,.10)'; g.lineWidth = 1; g.beginPath();
  const s = w / 6;
  for (let x = s / 2; x < w; x += s) { g.moveTo(x, 0); g.lineTo(x, h); }
  for (let y = s / 2; y < h; y += s) { g.moveTo(0, y); g.lineTo(w, y); }
  g.stroke();
}
function artSim(g, t, w, h, st) {
  if (!st.p) { const r = rng(11); st.p = Array.from({ length: 24 }, () => ({ x: r() * w, y: r() * h, vx: (r() - .5) * 60, vy: (r() - .5) * 60, r: w * (.012 + r() * .022) })); st.last = t; st.init = false; }
  const dt = clamp(t - st.last, 0, .06); st.last = t;
  if (!st.init) { artBase(g, w, h, .5); st.init = true; }
  g.fillStyle = 'rgba(4,4,32,.30)'; g.fillRect(0, 0, w, h);
  for (const p of st.p) {
    p.vy -= 26 * dt; p.vx += Math.sin(t * .7 + p.y * .02) * 8 * dt;
    p.x += p.vx * dt; p.y += p.vy * dt;
    if (p.x < p.r) { p.x = p.r; p.vx = Math.abs(p.vx) * .95; } if (p.x > w - p.r) { p.x = w - p.r; p.vx = -Math.abs(p.vx) * .95; }
    if (p.y < p.r) { p.y = p.r; p.vy = Math.abs(p.vy) * .8 + 20; } if (p.y > h - p.r) { p.y = h - p.r; p.vy = -Math.abs(p.vy) * .95; }
    const rg = g.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 3);
    rg.addColorStop(0, 'rgba(255,255,255,.95)'); rg.addColorStop(.25, 'rgba(160,180,255,.6)'); rg.addColorStop(1, 'rgba(160,180,255,0)');
    g.fillStyle = rg; g.beginPath(); g.arc(p.x, p.y, p.r * 3, 0, 6.2832); g.fill();
  }
  g.strokeStyle = 'rgba(180,195,255,.9)'; g.lineWidth = 1.2; g.strokeRect(w * .06, h * .06, w * .88, h * .88);
}
function artCampus(g, t, w, h, v) {
  const sets = [['#1a1b86', '#5b4bd6', '#f4b08f'], ['#0d1152', '#3945c8', '#a9bcff'], ['#26196f', '#7c50ca', '#ffb8a2']][v % 3];
  const sky = g.createLinearGradient(0, 0, 0, h * .78);
  sky.addColorStop(0, sets[0]); sky.addColorStop(.62, sets[1]); sky.addColorStop(1, sets[2]);
  g.fillStyle = sky; g.fillRect(0, 0, w, h);
  const sx = w * (.76 - .2 * v), sy = h * .3;
  const sg = g.createRadialGradient(sx, sy, 0, sx, sy, h * .3);
  sg.addColorStop(0, 'rgba(255,244,225,.95)'); sg.addColorStop(.18, 'rgba(255,230,200,.5)'); sg.addColorStop(1, 'rgba(255,230,200,0)');
  g.fillStyle = sg; g.fillRect(0, 0, w, h);
  const r = rng(v * 97 + 3);
  const gy = h * .8;
  g.fillStyle = '#060722';
  const bx = w * .1, bw = w * .8, by = h * .52;
  g.fillRect(bx, by, bw, gy - by);
  const cols = 9, rows = 3;
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
    const lit = r() > .4; g.fillStyle = lit ? 'rgba(255,214,150,.88)' : 'rgba(120,140,255,.28)';
    g.fillRect(bx + bw * (.04 + i * .105), by + (gy - by) * (.12 + j * .28), bw * .055, (gy - by) * .16);
  }
  g.fillStyle = '#060722';
  if (v % 3 === 0) {                               // clock tower
    const tw = w * .13, tx = w / 2 - tw / 2, ty = h * .22;
    g.fillRect(tx, ty, tw, by - ty + 2);
    g.beginPath(); g.moveTo(tx - 4, ty); g.lineTo(w / 2, ty - h * .1); g.lineTo(tx + tw + 4, ty); g.closePath(); g.fill();
    g.beginPath(); g.arc(w / 2, ty + tw * .62, tw * .3, 0, 6.2832); g.fillStyle = 'rgba(255,236,200,.92)'; g.fill();
    g.strokeStyle = '#060722'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(w / 2, ty + tw * .62); g.lineTo(w / 2, ty + tw * .4); g.moveTo(w / 2, ty + tw * .62); g.lineTo(w / 2 + tw * .15, ty + tw * .62); g.stroke();
  } else if (v % 3 === 1) {                        // columns + pediment
    g.beginPath(); g.moveTo(w * .26, by); g.lineTo(w / 2, by - h * .13); g.lineTo(w * .74, by); g.closePath(); g.fill();
    for (let i = 0; i < 6; i++) { g.fillRect(w * (.29 + i * .08), by, w * .028, gy - by); }
  } else {                                         // dome
    g.beginPath(); g.arc(w / 2, by, w * .18, Math.PI, 0); g.fill();
    g.fillRect(w / 2 - 2, by - w * .18 - h * .06, 4, h * .06);
  }
  for (let i = 0; i < 9; i++) {                    // trees
    const tx = w * (.04 + i * .12 + r() * .04), tr = w * (.045 + r() * .03);
    g.fillStyle = '#04051a'; g.beginPath(); g.arc(tx, gy - tr * .3, tr, 0, 6.2832); g.fill();
  }
  g.fillStyle = '#04051a'; g.fillRect(0, gy, w, h - gy);
  const fog = g.createLinearGradient(0, gy - h * .06, 0, gy + h * .08);
  fog.addColorStop(0, 'rgba(150,170,255,0)'); fog.addColorStop(.5, 'rgba(150,170,255,.22)'); fog.addColorStop(1, 'rgba(150,170,255,0)');
  g.fillStyle = fog; g.fillRect(0, gy - h * .06, w, h * .14);
}


/* ───────────── Module state (rebuilt on every show) ───────────── */
var inst = 0, mounted = false, host = null, opts = {};
var root, canvas, svg, tagEl, scroller, track, stage, progI, skipBtn;
var gl, prog, atlas, U = {};
var S, L = {}, SC = {}, CUT1, CUT2, CUT3;
var arts = [], cards = [], bp = [], stateEl, stateStmt, infoEl, infoItems = [], campEl, campMedia, campInfo, campBeats = [], endEl, endSec, sectEls = [];
var ro = null, onVis = null, onOri = null;
var bpDirty = true, secLast = '', huLast = '', progLast = '', fontOK = false;
var SCALES = [1, 0.85, 0.7, 0.58];
var AT_W = 2048, AT_ROW = 512;
var WORDS = function () { return [CONFIG.word, CONFIG.words.study, CONFIG.words.school]; };
var FIT = [1900, 1800, 1760];

var fontsPromise = null;
function ensureFonts() {
  if (fontsPromise) return fontsPromise;
  fontsPromise = new Promise(function (res) {
    var fin = false, done = function () { if (!fin) { fin = true; res(); } };
    setTimeout(done, 2600);
    try {
      var ln = document.createElement('link');
      ln.rel = 'stylesheet';
      ln.href = 'https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500&family=Unbounded:wght@800&display=swap';
      ln.onload = function () {
        if (document.fonts && document.fonts.load) {
          Promise.all([document.fonts.load('800 100px "Unbounded"', 'LFHSTUDYCOLENR'), document.fonts.load('400 12px "JetBrains Mono"', 'a')]).then(done, done);
        } else done();
      };
      ln.onerror = done;
      document.head.appendChild(ln);
    } catch (e) { done(); }
  });
  return fontsPromise;
}

/* ───────────── Template ───────────── */
function template() {
  var C = CONFIG;
  var feat = C.features.map(function (f, i) {
    return '<div class="lh-item" data-i="' + i + '"><span class="lh-num lh-mono lh-fade" style="--k:0">' + String(i + 1).padStart(2, '0') + ' / ' + String(C.features.length).padStart(2, '0') + '</span>' +
      '<h2 class="lh-title">' + words(f.title) + '</h2>' + copyHtml(f.copy) +
      '<div class="lh-tags lh-fade lh-mono" style="--k:3">' + f.tags.map(function (t) { return '<span>' + esc(t) + '</span>'; }).join('') + '</div></div>';
  }).join('');
  var sch = C.school;
  return '' +
  '<canvas class="lh-gl" aria-hidden="true"></canvas>' +
  '<div class="lh-fallback" aria-hidden="true"><span>LFHS</span></div>' +
  '<svg class="lh-bp" aria-hidden="true" xmlns="http://www.w3.org/2000/svg"></svg>' +
  '<p class="lh-tag lh-mono" aria-hidden="true"></p>' +
  '<div class="lh-progress" aria-hidden="true"><i></i></div>' +
  '<div class="lh-scroll" tabindex="0" role="document" aria-label="LFHS Academic Hub. Scroll to explore.">' +
    '<div class="lh-track"><div class="lh-stage">' +
      '<section class="lh-sec lh-sec-state" aria-label="Overview"><div class="lh-state">' +
        '<div class="lh-kick lh-fade lh-mono" style="--k:0">' + esc(C.statement.kicker) + '</div>' +
        '<h2 class="lh-title">' + titleHtml(C.statement.lines, 1) + '</h2>' + copyHtml(C.statement.copy) +
      '</div></section>' +
      '<section class="lh-sec lh-sec-study" aria-label="Study tools"><div class="lh-cards"></div><div class="lh-info">' + feat + '</div></section>' +
      '<section class="lh-sec lh-sec-school" aria-label="Our school">' +
        '<div class="lh-camp"><div class="lh-media"><canvas aria-hidden="true"></canvas><img alt="' + esc(sch.alt) + '" decoding="async"></div></div>' +
        '<div class="lh-info lh-cinfo">' +
          '<div class="lh-item"><div class="lh-kick lh-fade lh-mono" style="--k:0">' + esc(sch.kicker) + '</div><h2 class="lh-title">' + titleHtml(sch.lines, 1) + '</h2>' + copyHtml(sch.copy) + '</div>' +
          '<div class="lh-item">' + sch.facts.map(function (f, i) { return '<div class="lh-fact lh-fade" style="--k:' + i + '"><b>' + esc(f[0]) + '</b><span class="lh-mono">' + esc(f[1]) + '</span></div>'; }).join('') +
            '<a class="lh-link lh-fade" style="--k:3" href="' + esc(sch.link.href) + '" target="_blank" rel="noopener noreferrer">' + esc(sch.link.label) + ' ' + IC.ext.replace('<svg', '<svg width="12" height="12"') + '</a></div>' +
        '</div>' +
      '</section>' +
      '<section class="lh-sec lh-sec-end" aria-label="Get started"><div class="lh-end"><div class="lh-end-in">' +
        '<div class="lh-kick lh-fade lh-mono" style="--k:0">' + esc(C.end.kicker) + '</div>' +
        '<h2 class="lh-title">' + titleHtml(C.end.lines, 1) + '</h2>' + copyHtml(C.end.copy) +
        '<p class="lh-note lh-fade" style="--k:3">' + esc(C.end.note) + '</p>' +
        '<button type="button" class="lh-cta lh-fade" style="--k:4"><span>' + esc(C.end.cta) + '</span>' + IC.arrow + '</button>' +
        '<p class="lh-foot lh-mono lh-fade" style="--k:5">' + C.end.foot.map(esc).join('<br>') + '</p>' +
      '</div></div></section>' +
    '</div></div>' +
  '</div>' +
  '<header class="lh-head">' +
    '<div class="lh-left">' +
      '<button type="button" class="lh-skip" aria-label="Skip intro (plays it fast)">' + IC.ffwd + '<span>Skip intro</span></button>' +
      '<div class="lh-brand" aria-hidden="true"><svg width="18" height="24" viewBox="0 0 18 24" fill="none" stroke="#fff" stroke-width="1.4"><path d="M9 1.5 16.5 12 9 22.5 1.5 12Z"/><path d="M9 8.6 12.2 12 9 15.4 5.8 12Z"/></svg><span>LFHS</span></div>' +
    '</div>' +
    '<div class="lh-sect lh-mono" aria-hidden="true"></div>' +
    '<button type="button" class="lh-login">Log in ' + IC.arrow + '</button>' +
  '</header>' +
  '<div class="lh-bottom">' +
    '<div class="lh-strip lh-rev" style="--d:.2s"><span class="lab lh-mono">' + esc(C.hero.kicker) + '</span><span class="line">' + esc(C.hero.line) + '</span>' +
      '<span class="copy">' + esc(C.hero.copy) + '</span><span class="hint lh-mono">Tap the crystal</span></div>' +
    '<button type="button" class="lh-hint lh-rev" style="--d:.45s" aria-label="Scroll to explore"><span class="txt lh-mono">Scroll to explore</span><i></i></button>' +
  '</div>';
}

/* ───────────── Layout ───────────── */
function layout() {
  L.W = root.clientWidth; L.H = root.clientHeight;
  if (!L.W || !L.H) return false;
  var asp = L.W / L.H;
  L.asp = asp; L.land = asp >= 1.15;
  L.b = 0.235; L.a = Math.min(0.142, asp * 0.315);
  L.cy = 0.05; L.txtY = -0.032;
  L.wordW = Math.min(asp * 1.12, 1.0); L.capH = L.wordW * 0.215;
  L.ai = L.a * 0.36; L.bi = L.b * 0.30;
  L.R = Math.min(0.245, asp * 0.52);
  L.X = function (x) { return L.W / 2 + x * L.H; };
  L.Y = function (y) { return L.H / 2 - y * L.H; };

  L.secWordW = Math.min(asp * 1.12, 1.0) * (L.land ? 0.5 : 0.88);
  L.secTxtY = L.land ? 0.375 : 0.335;
  var pad = L.W >= 700 ? 36 : 20;
  if (!L.land) {
    L.infoH = clamp(L.H * 0.275, 190, 260);
    L.cTop = L.H * 0.225;
    var cw0 = Math.min(L.W * 0.72, 360);
    L.ch = Math.max(180, Math.min(cw0 * 1.28, L.H * 0.45, L.H - 26 - L.infoH - 16 - L.cTop));
    L.cw = L.ch / 1.28;
    L.cx = L.W / 2; L.cCy = L.cTop + L.ch / 2;
    L.step = L.cw * 0.92;
    L.pw = L.W - pad * 2; L.ph = L.ch;
  } else {
    L.infoH = 340;
    L.ch = Math.min(L.H * 0.58, L.W * 0.4); L.cw = L.ch / 1.24;
    L.cx = L.W * 0.67; L.cCy = L.H * 0.54;
    L.cTop = L.cCy - L.ch / 2;
    L.step = L.cw * 0.94;
    L.ph = L.ch; L.pw = Math.min(L.W * 0.42, L.ch * 1.45);
  }
  L.campTop = L.cCy - L.ph / 2;
  return true;
}

/* ───────────── Blueprint (SVG line-draw loader) ───────────── */
function mk(d, t0, t1, op, kind) {
  var el = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  el.setAttribute('d', d); el.setAttribute('pathLength', '1');
  el.style.strokeDasharray = '1 1'; el.style.strokeDashoffset = '1'; el.style.opacity = '0';
  svg.appendChild(el);
  bp.push({ el: el, t0: t0, t1: t1, op: op, kind: kind });
}
function buildBlueprint() {
  while (svg.firstChild) svg.removeChild(svg.firstChild);
  bp = [];
  svg.setAttribute('viewBox', '0 0 ' + L.W + ' ' + L.H);
  var X = L.X, Y = L.Y, a = L.a, b = L.b, cy = L.cy;
  var far = Math.max(L.W, L.H) * 1.4;
  var ext = function (px, py, dx, dy, off) {
    var len = Math.hypot(dx, dy), ux = dx / len, uy = dy / len;
    return 'M' + (px + off - ux * far) + ',' + (py - uy * far) + ' L' + (px + off + ux * far) + ',' + (py + uy * far);
  };
  var topX = X(0), topY = Y(cy + b), botY = Y(cy - b);
  var ex = a * L.H, ey = b * L.H, off = Math.max(5, L.H * 0.0075);
  [[topY, .30, .55], [botY, .17, .95]].forEach(function (r) {
    var py = r[0], op = r[1], delay = r[2];
    [-off, off].forEach(function (o, i) {
      mk(ext(topX, py, ex, ey, o), delay + i * .06, delay + 1.0 + i * .06, op, 'guide');
      mk(ext(topX, py, ex, -ey, o), delay + .1 + i * .06, delay + 1.1 + i * .06, op, 'guide');
    });
  });
  var hl = function (y, t0, op) { mk('M-20,' + y + ' L' + (L.W + 20) + ',' + y, t0, t0 + 1.1, op, 'guide'); };
  hl(Y(cy + b), .15, .20); hl(Y(cy), .25, .13); hl(Y(cy - b), .35, .20);
  hl(Y(L.txtY + L.capH / 2), .45, .10); hl(Y(L.txtY - L.capH / 2), .5, .10);
  mk('M' + X(0) + ',-20 L' + X(0) + ',' + (L.H + 20), .2, 1.5, .12, 'guide');
  var r = b * L.H * 1.26, cxp = X(0), cyp = Y(cy);
  mk('M' + cxp + ',' + (cyp - r) + ' A' + r + ',' + r + ' 0 1 1 ' + cxp + ',' + (cyp + r) + ' A' + r + ',' + r + ' 0 1 1 ' + cxp + ',' + (cyp - r), .3, 2.0, .13, 'guide');
  var rh = function (cx, cyy, ra, rb) { return 'M' + X(cx) + ',' + Y(cyy + rb) + ' L' + X(cx + ra) + ',' + Y(cyy) + ' L' + X(cx) + ',' + Y(cyy - rb) + ' L' + X(cx - ra) + ',' + Y(cyy) + ' Z'; };
  mk(rh(0, cy, a, b), .55, 1.75, 1.0, 'mark');
  mk(rh(0, L.txtY, L.ai, L.bi), 1.15, 2.05, .9, 'mark2');
  tagEl.style.top = (Y(cy - b) + L.H * 0.07) + 'px';
  bpDirty = true;
}
function updateBlueprint(t) {
  var gFade = 1 - .8 * seg(t, 2.45, 3.25);
  for (var i = 0; i < bp.length; i++) {
    var o = bp[i], p = E.inOutCubic(seg(t, o.t0, o.t1));
    o.el.style.strokeDashoffset = (1 - p).toFixed(4);
    var op = o.op * clamp(p * 6);
    if (o.kind === 'guide') op *= gFade;
    else if (o.kind === 'mark') op *= 1 - seg(t, 2.85, 3.3);
    else if (o.kind === 'mark2') op *= 1 - seg(t, 2.95, 3.4);
    o.el.style.opacity = op.toFixed(3);
  }
  var w = E.outCubic(seg(t, .35, 1.25)), fo = 1 - seg(t, 2.0, 2.45);
  tagEl.style.opacity = (w > 0 ? fo : 0).toFixed(3);
  tagEl.style.clipPath = 'inset(0 ' + ((1 - w) * 100).toFixed(2) + '% 0 0)';
  bpDirty = t < 3.5;
}

/* ───────────── WebGL ───────────── */
function compile(type, src) {
  var s = gl.createShader(type);
  gl.shaderSource(s, src); gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
  return s;
}
function initGL() {
  try { gl = canvas.getContext('webgl2', { antialias: false, alpha: false, depth: false, stencil: false, powerPreference: 'high-performance' }); } catch (e) { gl = null; }
  if (!gl) return false;
  try {
    prog = gl.createProgram();
    gl.attachShader(prog, compile(gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
  } catch (err) { if (window.console) console.warn('[LFHS hero] shader error:', err.message); return false; }
  gl.useProgram(prog);
  ['uRes', 'uT', 'uShape', 'uInner', 'uOrb', 'uBgP', 'uTxt', 'uFx', 'uTxtL', 'uSec', 'uWord', 'uPtr', 'uTex0'].forEach(function (n) { U[n] = gl.getUniformLocation(prog, n); });
  atlas = gl.createTexture();
  gl.uniform1i(U.uTex0, 0);
  buildAtlas();
  return true;
}
function drawWord(word, fitW) {
  var c = document.createElement('canvas'); c.width = AT_W; c.height = AT_ROW;
  var g = c.getContext('2d', { willReadFrequently: true });
  g.fillStyle = '#000'; g.fillRect(0, 0, AT_W, AT_ROW);
  var family = '"Unbounded","Helvetica Neue",Helvetica,Arial,sans-serif', trk = 0.03, letters = Array.from(word);
  var measure = function (sz) { g.font = '800 ' + sz + 'px ' + family; return letters.reduce(function (a, ch) { return a + g.measureText(ch).width; }, 0) + sz * trk * (letters.length - 1); };
  var size = 400, w = measure(size);
  size *= fitW / w; w = measure(size);
  g.font = '800 ' + size + 'px ' + family;
  var cap = g.measureText('H').actualBoundingBoxAscent || size * 0.72;
  if (cap > 410) { size *= 410 / cap; w = measure(size); g.font = '800 ' + size + 'px ' + family; cap = g.measureText('H').actualBoundingBoxAscent || size * 0.72; }
  g.fillStyle = '#fff'; g.strokeStyle = '#fff'; g.lineJoin = 'round'; g.lineWidth = size * 0.022; g.textBaseline = 'alphabetic';
  var x = (AT_W - w) / 2, y = AT_ROW / 2 + cap / 2;
  letters.forEach(function (ch) { g.fillText(ch, x, y); g.strokeText(ch, x, y); x += g.measureText(ch).width + size * trk; });
  return g.getImageData(0, 0, AT_W, AT_ROW).data;
}
function buildAtlas() {
  if (!gl) return;
  var ws = WORDS(), rows = ws.length, data = new Uint8Array(AT_W * AT_ROW * rows);
  ws.forEach(function (w, k) {
    var px = drawWord(w, FIT[k]);
    for (var y = 0; y < AT_ROW; y++) {
      var dst = (rows * AT_ROW - 1 - (k * AT_ROW + y)) * AT_W, src = y * AT_W * 4;
      for (var x = 0; x < AT_W; x++) data[dst + x] = px[src + x * 4];
    }
  });
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, atlas);
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, AT_W, AT_ROW * rows, 0, gl.RED, gl.UNSIGNED_BYTE, data);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
}

/* ───────────── Frames: the site's real components, re-drawn artistically ───────────── */
function frameHtml(kind) {
  if (kind === 'res') {
    var rows = [['Notes', 'Chemistry · Chapter 2', IC.doc, 'd'], ['Question papers', 'SSLC · model set', IC.paper, 'p'], ['Answer keys', 'Model exam', IC.key, '']];
    return '<div class="lh-bgart"></div><div class="lh-layer" data-k="3"><div class="ui fl1" style="left:7%;right:7%;top:9%">' +
      '<div class="ui-seg lh-mono"><span>Class 8</span><span>Class 9</span><span class="a">Class 10</span></div>' +
      '<div class="ui-crumb lh-mono">Class 10 › Chemistry</div>' +
      rows.map(function (r) { return '<div class="ui-file"><span class="ui-ic">' + r[2] + '</span><div><b>' + r[0] + '</b><small>' + r[1] + '</small></div><span class="ui-st ' + r[3] + '"></span></div>'; }).join('') +
      '<div class="ui-count lh-mono"><span><b>6</b>To study</span><span><b>3</b>In progress</span><span><b>12</b>Completed</span></div></div></div>';
  }
  if (kind === 'plan') {
    return '<div class="lh-bgart"></div><div class="lh-layer" data-k="3"><div class="ui fl1" style="left:6%;right:6%;top:7%">' +
      '<div class="ui-h"><span>Today</span><em class="lh-mono">3 tasks</em></div>' +
      '<div class="ui-row d"><i></i><b>Revise Chemistry · Chapter 2</b></div><div class="ui-row"><i></i><b>Maths model question paper</b></div><div class="ui-row"><i></i><b>PictoBlox mini project</b></div></div></div>' +
      '<div class="lh-layer" data-k="9"><div class="ui ui-ring fl2" style="right:7%;bottom:7%;width:46%;padding:1.1em .8em .95em"><svg viewBox="0 0 56 56"><circle class="bg" cx="28" cy="28" r="24"/><circle class="fg" cx="28" cy="28" r="24"/></svg><span class="ui-pct">72%</span><small>Class 10 progress</small></div></div>';
  }
  if (kind === 'help') {
    return '<div class="lh-bgart"></div><div class="lh-layer" data-k="3"><div style="position:absolute;left:6%;right:6%;top:8%">' +
      '<div class="ui-bub u fl1">Explain Ohm’s law simply</div>' +
      '<div class="ui-bub b fl2"><span class="ui-dot"></span><span class="ui-type">Voltage pushes current through a resistor. That’s V = I × R.</span></div></div></div>' +
      '<div class="lh-layer" data-k="8"><div style="position:absolute;left:6%;right:6%;bottom:7%"><div class="ui-chips" style="margin-bottom:.8em"><span>Coding basics</span><span>Exam prep</span><span>Careers</span></div>' +
      '<div class="ui-input fl3"><span>Ask anything…</span><i>' + IC.send + '</i></div></div></div>';
  }
  return '<div class="lh-bgart"></div><div class="lh-media lh-simwrap"><canvas aria-hidden="true"></canvas></div><div class="lh-layer" data-k="6"><div style="position:absolute;left:9%;right:9%;top:27%;display:grid;gap:.8em">' +
    '<div class="ui-pill fl1">' + IC.code + '<span>PictoBlox &amp; ICT</span></div><div class="ui-pill fl2" style="margin-left:8%">' + IC.cap + '<span>Career &amp; Colleges</span></div><div class="ui-pill fl3" style="margin-right:6%">' + IC.atom + '<span>Antigravity Universe</span></div></div></div>';
}

function addArt(cv, draw, live, owner) {
  var a = { canvas: cv, g: cv.getContext('2d'), draw: draw, st: {}, live: live, active: false, dirty: true, owner: owner, cssW: 0, cssH: 0 };
  arts.push(a); return a;
}

function buildSections() {
  var cardsEl = root.querySelector('.lh-cards');
  CONFIG.features.forEach(function (f, i) {
    var a = document.createElement('div'); a.className = 'lh-card'; a.setAttribute('aria-hidden', 'true');
    a.innerHTML = frameHtml(f.kind) + '<i class="lh-sheen"></i><span class="lh-chip lh-mono">' + String(i + 1).padStart(2, '0') + '</span>';
    cardsEl.appendChild(a);
    var card = { a: a, vis: false, live: false, sheen: a.querySelector('.lh-sheen'), layers: Array.prototype.slice.call(a.querySelectorAll('.lh-layer')), media: a.querySelector('.lh-simwrap'), art: null };
    var cv = a.querySelector('.lh-simwrap canvas');
    if (cv) card.art = addArt(cv, artSim, true, 'card');
    cards.push(card);
  });
  infoEl = root.querySelector('.lh-sec-study .lh-info');
  infoItems = Array.prototype.slice.call(infoEl.querySelectorAll('.lh-item'));

  campEl = root.querySelector('.lh-camp');
  campMedia = campEl.querySelector('.lh-media');
  var ccv = campEl.querySelector('canvas'), img = campEl.querySelector('img');
  var campArt = addArt(ccv, function (g, t, w, h) { artCampus(g, t, w, h, 0); }, false, 'camp');
  cards.campArt = campArt;
  img.addEventListener('load', function () { img.classList.add('ok'); campArt.hidden = true; });
  img.addEventListener('error', function () { img.remove(); });
  img.src = CONFIG.school.image;
  campInfo = root.querySelector('.lh-cinfo');
  campBeats = Array.prototype.slice.call(campInfo.querySelectorAll('.lh-item'));
  stateEl = root.querySelector('.lh-sec-state'); stateStmt = stateEl.querySelector('.lh-state');
  endSec = root.querySelector('.lh-sec-end'); endEl = endSec.querySelector('.lh-end');
  sectEls = ['hero', 'study', 'school', 'end'].map(function (k) { var s = document.createElement('span'); s.textContent = CONFIG.sections[k]; s.dataset.k = k; root.querySelector('.lh-sect').appendChild(s); return s; });
  sectEls[0].classList.add('on');
}

function sizeSections() {
  var r = root.style;
  r.setProperty('--cx', L.cx + 'px'); r.setProperty('--cw', L.cw + 'px'); r.setProperty('--ch', L.ch + 'px'); r.setProperty('--cy', L.cCy + 'px');
  r.setProperty('--cTop', L.campTop + 'px'); r.setProperty('--pw', L.pw + 'px'); r.setProperty('--ph', L.ph + 'px'); r.setProperty('--infoH', L.infoH + 'px');
  stage.style.height = L.H + 'px';
  track.style.height = ((SC.MAX + 1) * L.H) + 'px';
  var ar = Math.min(window.devicePixelRatio || 1, 1.5);
  arts.forEach(function (art) {
    var w = art.owner === 'card' ? L.cw * 1.12 : L.pw * 1.18, h = art.owner === 'card' ? L.ch * 1.12 : L.ph * 1.18;
    art.cssW = Math.round(w); art.cssH = Math.round(h);
    art.canvas.width = Math.round(w * ar); art.canvas.height = Math.round(h * ar);
    art.g.setTransform(ar, 0, 0, ar, 0, 0); art.st.p = null; art.dirty = true;
  });
  // closing section: size & place the crystal in whatever room the text leaves
  var endH = endEl.offsetHeight, top = 66, bottom = L.H - endH - 12, A = Math.max(60, bottom - top);
  L.endCy = (L.H / 2 - (top + A / 2)) / L.H;
  L.endKs = clamp((A * 0.86) / (2 * L.b * L.H), 0.28, 0.66);
}

/* ───────────── Scroll map (in screens) ───────────── */
function buildScrollMap() {
  var NF = CONFIG.features.length;
  SC.A0 = .04; SC.A1 = .95;
  SC.G0 = 1.95; SC.STEP = .62; SC.G1 = SC.G0 + (NF - 1) * SC.STEP;
  SC.B0 = SC.G1 + .1; SC.B1 = SC.B0 + .72;
  SC.K0 = SC.B1 + .3; SC.K1 = SC.K0 + .95;
  SC.C0 = SC.K1 + .85; SC.C1 = SC.C0 + .7; SC.MAX = SC.C1 + .35;
  CUT1 = .32; CUT2 = (SC.B0 + SC.B1) / 2; CUT3 = (SC.C0 + SC.C1) / 2;
}

function setItem(el, st) {
  if (el._st === st) return;
  el._st = st;
  el.classList.toggle('lh-on', st === 1); el.classList.toggle('lh-past', st === 2);
}

function scrollFx(s, P) {
  var a = E.inOutCubic(seg(s, SC.A0, SC.A1)), b = E.inOutCubic(seg(s, SC.B0, SC.B1)), c = E.inOutCubic(seg(s, SC.C0, SC.C1)), ac = a * (1 - c);
  P.yaw += ((0.78 * (1 - b) - 0.72 * b) + 0.06 * Math.sin(s * 1.7)) * ac;
  P.shrink = Math.max(P.shrink, 0.07 * ac);
  var ks = lerp(1 + 0.45 * a, L.endKs, c);
  P.crystalB = L.b * ks;
  P.cy = lerp(lerp(L.cy, 0.06, a), L.endCy, c);
  P.txtY = lerp(lerp(L.txtY, L.secTxtY, a), L.endCy, c);
  P.wordW = lerp(lerp(L.wordW, L.secWordW, a), L.wordW * 0.8, c);
  P.txtOut = lerp(1 - 0.70 * a, 0.14, c);
  P.slant = ((0.20 * (1 - b)) - 0.20 * b) * ac;
  P.wall = a * (1 - 0.6 * c);
  P.bg *= (1 - 0.22 * ac) * (1 - 0.72 * c) * (1 - 0.5 * S.mode * a);
  P.glow *= 1 - 0.5 * c;
  P.inner *= 1 - seg(s, 0.03, 0.25);
  P.wordIdx = s < CUT1 ? 0 : s < CUT2 ? 1 : s < CUT3 ? 2 : 0;
  var pulse = function (cut, w0, w1) { return seg(s, cut - w0, cut - 0.01) * (1 - seg(s, cut + 0.01, cut + w1)); };
  var g = reduced() ? 0 : Math.max(pulse(CUT1, 0.22, 0.3), pulse(CUT2, 0.3, 0.38), pulse(CUT3, 0.3, 0.38));
  P.glitch = Math.max(P.glitch, g * 0.95);
}

function compute(t) {
  var P = {};
  P.R = Math.max(0.0001, L.R * E.outBack(seg(t, 2.45, 3.3)));
  P.alive = t > 2.45 ? 1 : 0;
  P.morph = E.inOutCubic(seg(t, 3.0, 3.95));
  P.lens = 1 - E.inOutCubic(seg(t, 2.9, 4.05));
  var bg = E.outCubic(seg(t, 2.55, 3.7));
  P.glow = bg * (1 - 0.55 * seg(t, 3.2, 4.3));
  P.reveal = E.outExpo(seg(t, 2.85, 3.75));
  P.rough = 1 - E.outCubic(seg(t, 2.9, 4.6));
  P.inner = E.outBack(seg(t, 3.75, 4.5), 1.1);
  P.yaw = S.ptrS * 0.26; P.shrink = 0; P.fade = 1; P.glitch = 0;
  P.crystalB = L.b; P.cy = L.cy; P.txtY = L.txtY; P.wordW = L.wordW; P.txtOut = 1; P.slant = 0; P.wall = 0; P.wordIdx = 0;
  P.bg = bg;
  scrollFx(S.s, P);
  P.glitch = Math.max(P.glitch, S.burst * 0.8);
  return P;
}

function draw(t) {
  if (!gl) return;
  var P = compute(t), W = canvas.width, H = canvas.height;
  gl.viewport(0, 0, W, H);
  gl.uniform2f(U.uRes, W, H);
  gl.uniform1f(U.uT, t);
  gl.uniform4f(U.uShape, P.cy, L.a, P.crystalB, 0);
  gl.uniform4f(U.uInner, P.txtY, L.ai * P.inner, L.bi * P.inner, clamp(P.inner));
  gl.uniform4f(U.uOrb, P.R, P.alive, P.morph, P.lens);
  gl.uniform4f(U.uBgP, P.bg, S.mode, P.glow, 0.028);
  gl.uniform4f(U.uTxt, P.reveal, P.rough, 0, AT_W / AT_ROW);
  gl.uniform4f(U.uFx, P.glitch, P.yaw, P.shrink, P.fade);
  gl.uniform3f(U.uTxtL, P.txtY, P.wordW, Math.max(0, Math.log2(AT_W / (P.wordW * H)) - 0.35));
  gl.uniform4f(U.uSec, P.txtOut, P.slant, P.wall, 0);
  gl.uniform4f(U.uWord, P.wordIdx, P.wordIdx, WORDS().length, 0);
  gl.uniform2f(U.uPtr, S.ptrS, 0);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
}

/* ───────────── Per-frame DOM state ───────────── */
function updateScroll(s) {
  var hu = clamp(1 - s / 0.14).toFixed(3);
  if (hu !== huLast) { huLast = hu; root.style.setProperty('--hu', hu); }
  var pg = (clamp(s / SC.MAX) * 100).toFixed(1) + '%';
  if (pg !== progLast) { progLast = pg; progI.style.width = pg; }

  var NF = cards.length;
  var inState = s > 0.55 && s < 1.95, inStudy = s > 1.3 && s < SC.B1 + 0.05, inSchool = s > SC.B0 + 0.05 && s < SC.C1 + 0.05, inEnd = s > SC.C0 - 0.1;
  stateEl.classList.toggle('vis', inState);
  root.querySelector('.lh-sec-study').classList.toggle('vis', inStudy);
  root.querySelector('.lh-sec-school').classList.toggle('vis', inSchool);
  endSec.classList.toggle('vis', inEnd);

  // statement beat
  setItem(stateStmt, s < 0.82 ? 0 : s < 1.5 ? 1 : 2);

  // study cards
  if (inStudy) {
    var f = clamp((s - SC.G0) / SC.STEP, 0, NF - 1);
    var e = E.outCubic(seg(s, 1.5, SC.G0)), x = E.inOutCubic(seg(s, SC.B0, SC.B1 - 0.1));
    cards.forEach(function (c, i) {
      var d = i - f, ad = Math.abs(d);
      var op = e * (1 - x) * clamp(1.2 - 0.5 * ad, 0, 1);
      if (L.land && d < 0) op *= clamp(1 + d * 1.7, 0, 1);
      var show = op > 0.01;
      if (show !== c.vis) { c.vis = show; c.a.style.visibility = show ? 'visible' : 'hidden'; }
      var live = show && ad < 0.75;
      if (live !== c.live) { c.live = live; c.a.classList.toggle('lh-live', live); }
      if (c.art) c.art.active = show && ad < 1.45;
      if (!show) return;
      var dd = clamp(d, -1.8, 1.8);
      var tx = d * L.step + (1 - e) * L.W * 0.7 - x * L.W * 1.2;
      var tz = -Math.min(ad, 2.4) * 130 - (1 - e) * 220;
      var sc = 1 - 0.05 * Math.min(ad, 2), ty = Math.min(ad, 2) * 8 + (1 - e) * 36;
      c.a.style.transform = 'translate3d(' + tx.toFixed(1) + 'px,' + ty.toFixed(1) + 'px,' + tz.toFixed(1) + 'px) rotateY(' + (-dd * 24).toFixed(2) + 'deg) scale(' + sc.toFixed(4) + ')';
      c.a.style.opacity = op.toFixed(3);
      var zi = String(50 - Math.round(ad * 10)); if (c.zi !== zi) { c.zi = zi; c.a.style.zIndex = zi; }
      c.sheen.style.transform = 'translate3d(' + (-dd * 60).toFixed(1) + '%,0,0)';
      for (var k = 0; k < c.layers.length; k++) { var ly = c.layers[k]; ly.style.transform = 'translate3d(' + (-dd * (+ly.dataset.k || 4)).toFixed(2) + '%,0,0)'; }
      if (c.media) c.media.style.transform = 'translate3d(' + (-dd * 5).toFixed(2) + '%,0,0) scale(1.02)';
    });
    var idx = clamp(Math.round(f), 0, NF - 1), showInfo = e > 0.7 && x < 0.3;
    infoItems.forEach(function (it, i) { setItem(it, showInfo ? (i === idx ? 1 : (i < idx ? 2 : 0)) : (s < SC.G0 ? 0 : 2)); });
  } else {
    cards.forEach(function (c) { if (c.vis) { c.vis = false; c.a.style.visibility = 'hidden'; } if (c.live) { c.live = false; c.a.classList.remove('lh-live'); } if (c.art) c.art.active = false; });
    infoItems.forEach(function (it) { setItem(it, s < SC.G0 ? 0 : 2); });
  }

  // campus frame + text beats
  var r = E.inOutCubic(seg(s, SC.B0 + 0.15, SC.K0)), out = E.inOutCubic(seg(s, SC.C0 - 0.15, SC.C1 - 0.2));
  var campShow = inSchool && r > 0.002 && out < 0.98;
  if (campShow !== campEl._v) { campEl._v = campShow; campEl.style.visibility = campShow ? 'visible' : 'hidden'; }
  if (cards.campArt) cards.campArt.active = campShow;
  if (campShow) {
    campEl.style.clipPath = 'inset(' + ((1 - r) * 100).toFixed(2) + '% 0 0 0 round 22px)';
    campEl.style.transform = 'translate3d(0,' + (-out * 40).toFixed(1) + 'px,0)';
    campEl.style.opacity = (1 - out).toFixed(3);
    campMedia.style.transform = 'translate3d(0,' + ((1 - r) * 9).toFixed(2) + '%,0) scale(' + (1.02 + 0.12 * (1 - seg(s, SC.B0 + 0.15, SC.K1))).toFixed(4) + ')';
  }
  var b1 = s < SC.K0 - 0.3 ? 0 : s < SC.K1 - 0.05 ? 1 : 2, b2 = s < SC.K1 - 0.05 ? 0 : s < SC.C0 - 0.2 ? 1 : 2;
  setItem(campBeats[0], inSchool ? b1 : (s < SC.B0 ? 0 : 2)); setItem(campBeats[1], inSchool ? b2 : (s < SC.B0 ? 0 : 2));

  // closing
  setItem(endEl, s > SC.C0 + 0.4 ? 1 : 0);

  var key = s < 0.5 ? 'hero' : s < CUT2 ? 'study' : s < CUT3 ? 'school' : 'end';
  if (key !== secLast) { secLast = key; sectEls.forEach(function (l) { l.classList.toggle('on', l.dataset.k === key); }); }
}

function drawArts(t) {
  S.frameN++;
  for (var i = 0; i < arts.length; i++) {
    var a = arts[i];
    if (a.hidden || !a.active) continue;
    if (a.live) { if (S.running && (S.frameN % 2)) continue; } else if (!a.dirty) continue;
    a.dirty = false; a.draw(a.g, t, a.cssW, a.cssH, a.st);
  }
}

function resize() {
  if (!mounted || !root) return;
  var keep = S.sT;
  if (!layout()) return;
  dpr = Math.min(window.devicePixelRatio || 1, 1.75) * SCALES[S.scaleIdx];
  if (gl) {
    var w = Math.max(2, Math.round(L.W * dpr)), h = Math.max(2, Math.round(L.H * dpr));
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
  }
  sizeSections();
  scroller.scrollTop = keep * L.H;
  buildBlueprint(); updateBlueprint(S.t);
  if (!S.running) renderOnce();
}
var dpr = 1;
function renderOnce() { if (!mounted || !root) return; updateBlueprint(S.t); syncUI(); updateScroll(S.s); drawArts(S.t); draw(S.t); }

function syncUI() {
  var run = S.t < 4.5;
  if (run !== root._run) { root._run = run; root.classList.toggle('run', run); }
  if (S.t > 0.35 && !root._sk) { root._sk = 1; root.classList.add('sk-on'); }
  if (S.t >= 3.95 && !root._ui) { root._ui = 1; root.classList.add('ui-on'); }
  var on = S.t >= 4.4;
  if (on !== scroller._on) { scroller._on = on; scroller.classList.toggle('on', on); }
}

/* ───────────── Main loop ───────────── */
function frame(now) {
  if (!S.running || !mounted || !root) return;
  S.raf = requestAnimationFrame(frame);
  // the login popup blurs whatever is behind it — don't burn GPU re-rendering underneath
  if (document.body.classList.contains('modal-open')) { S.last = now; return; }
  var raw = Math.min((now - S.last) / 1000, 0.1); S.last = now;
  var dt = Math.min(raw, 0.05);
  S.speed += (S.speedT - S.speed) * (1 - Math.exp(-dt * 9));
  S.t += dt * S.speed;
  if (!fontOK && !S.skipping && S.t > 2.4) S.t = 2.4;       // hold the reveal until the brand font is ready
  if (S.skipping && S.t >= 4.6) { S.skipping = false; if (!S.auto) S.speedT = 1; }
  if (S.auto && !S.skipping) {                                   // auto-play every section, at the skip speed multiplier
    var maxTop = SC.MAX * L.H, nxt = Math.min(maxTop, scroller.scrollTop + dt * S.speed * 0.8 * L.H);
    scroller.scrollTop = nxt; S.sT = nxt / L.H;
    if (nxt >= maxTop - 1) { S.auto = false; S.speedT = 1; }
  }
  S.ptrS += (S.ptrT - S.ptrS) * (1 - Math.exp(-dt * 7));
  if (S.burst > 0) S.burst = Math.max(0, S.burst - dt / 0.38);
  S.s += (S.sT - S.s) * (1 - Math.exp(-dt * 9));
  if (Math.abs(S.sT - S.s) < 0.0004) S.s = S.sT;
  if (bpDirty) updateBlueprint(S.t);
  syncUI(); updateScroll(S.s); drawArts(S.t);
  if (S.t > 2.4 || !S.glOK) draw(S.t);
  if (S.glOK && S.t > 2.8 && !S.skipping) {
    S.ema = S.ema * 0.92 + raw * 0.08;
    if (S.ema > 0.0225) { if (++S.slow > 50 && S.scaleIdx < SCALES.length - 1) { S.scaleIdx++; S.slow = 0; S.ema = 0.0167; resize(); } }
    else S.slow = Math.max(0, S.slow - 2);
  }
}
function start() { if (S.running) return; S.running = true; S.last = performance.now(); S.raf = requestAnimationFrame(frame); }
function stopLoop() { if (S) { S.running = false; cancelAnimationFrame(S.raf); } }

/* ───────────── Interaction ───────────── */
function skipIntro() {
  if (!mounted || !root || S.skipping || S.t >= 4.5 || reduced()) return;
  S.skipping = true; S.auto = true; fontOK = true;
  skipBtn.disabled = true; skipBtn.querySelector('span').textContent = 'Skipping…';
  S.speedT = clamp((4.6 - S.t) / 2.0, 2.0, 6);              // whatever is left of the intro plays in ~2s; the scroll then plays at the same multiplier
}
function cancelAuto() { if (S && S.auto && !S.skipping) { S.auto = false; S.speedT = 1; } }
function hitCrystal(cx, cy) {
  var x = (cx - L.W / 2) / L.H, y = (L.H / 2 - cy) / L.H - L.cy;
  return Math.abs(x) / L.a + Math.abs(y) / L.b <= 1.18;
}
function setPtr(e) { if (!mounted || !root) return; S.ptrT = clamp((e.clientX / L.W - 0.5) * 2, -1, 1); if (!S.running) renderOnce(); }
function flip() {
  if (!mounted || !root) return;
  S.mode = S.mode ? 0 : 1; S.burst = reduced() ? 0 : 1;
  root.classList.add('hint-off');
  if (navigator.vibrate) { try { navigator.vibrate(8); } catch (_) {} }
  if (!S.running) renderOnce();
}
function doLogin() {
  if (!mounted) return;
  if (!reduced()) S.burst = 0.7;
  if (opts.login) opts.login();
}
function bind() {
  root.addEventListener('pointerdown', function (e) {
    if (e.target.closest('button, a') || S.t < 4.4) return;
    if (S.s < 0.04 && hitCrystal(e.clientX, e.clientY)) flip();
    S.dragging = true; setPtr(e);
  });
  root.addEventListener('pointermove', function (e) { if (S.dragging || e.pointerType === 'mouse') setPtr(e); });
  var rel = function (e) { S.dragging = false; if (e.pointerType !== 'mouse') S.ptrT = 0; };
  root.addEventListener('pointerup', rel); root.addEventListener('pointercancel', rel);
  root.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse') S.ptrT = 0; });
  scroller.addEventListener('scroll', function () {
    if (!mounted || !root) return;
    S.sT = scroller.scrollTop / L.H;
    if (!S.running || reduced()) { S.s = S.sT; if (!S.running) renderOnce(); }
  }, { passive: true });
  ['wheel', 'touchstart', 'pointerdown', 'keydown'].forEach(function (ev) { scroller.addEventListener(ev, cancelAuto, { passive: true }); });
  skipBtn.addEventListener('click', skipIntro);
  root.querySelector('.lh-login').addEventListener('click', doLogin);
  root.querySelector('.lh-cta').addEventListener('click', function () { if (mounted && opts.enter) opts.enter(); });
  root.querySelector('.lh-hint').addEventListener('click', function () {
    scroller.scrollTo({ top: 1.05 * L.H, behavior: reduced() ? 'auto' : 'smooth' });
  });
}

/* ───────────── Public API ───────────── */
function show(h, o) {
  if (mounted) destroy();
  mounted = true; host = h; opts = o || {}; var my = ++inst;
  buildScrollMap();
  S = { t: 0, speed: 1, speedT: 1, skipping: false, auto: false, s: 0, sT: 0, mode: 0, burst: 0, ptrT: 0, ptrS: 0, dragging: false, last: 0, raf: 0, running: false, scaleIdx: 0, ema: 0.0167, slow: 0, glOK: false, frameN: 0 };
  arts = []; cards = []; bp = []; U = {}; secLast = ''; huLast = ''; progLast = ''; fontOK = false;
  root = document.createElement('div'); root.className = 'lh-root';
  root.innerHTML = template();
  host.appendChild(root); host.classList.add('lh-mounted');
  canvas = root.querySelector('.lh-gl'); svg = root.querySelector('.lh-bp'); tagEl = root.querySelector('.lh-tag');
  scroller = root.querySelector('.lh-scroll'); track = root.querySelector('.lh-track'); stage = root.querySelector('.lh-stage');
  progI = root.querySelector('.lh-progress i'); skipBtn = root.querySelector('.lh-skip');
  tagEl.textContent = CONFIG.tagline;
  if (!layout()) { /* host not laid out yet; resize observer will catch up */ L.W = L.W || 390; L.H = L.H || 844; }
  buildSections();
  S.glOK = initGL();
  if (!S.glOK) { root.classList.add('no-gl'); S.t = 6; }
  bind(); resize();
  ro = new ResizeObserver(function () { if (my === inst) resize(); }); ro.observe(root);
  onOri = function () { setTimeout(function () { if (my === inst) resize(); }, 120); }; window.addEventListener('orientationchange', onOri);
  if (S.glOK) canvas.addEventListener('webglcontextlost', function (e) { e.preventDefault(); if (my !== inst || !mounted || !root) return; gl = null; S.glOK = false; root.classList.add('no-gl'); });
  ensureFonts().then(function () {
    if (my !== inst) return;
    fontOK = true;
    if (S.glOK) { buildAtlas(); if (!S.running) renderOnce(); }
  });
  onVis = function () { if (document.hidden) stopLoop(); else if (mounted && !opts.freeze && !reduced()) start(); };
  document.addEventListener('visibilitychange', onVis);
  if (reduced()) { S.t = 6; fontOK = true; renderOnce(); return; }
  if (opts.freeze) { renderOnce(); return; }
  start();
}
function destroy() {
  if (!mounted) return;
  mounted = false; inst++;
  stopLoop();
  if (ro) { ro.disconnect(); ro = null; }
  if (onOri) window.removeEventListener('orientationchange', onOri);
  if (onVis) document.removeEventListener('visibilitychange', onVis);
  try { if (gl) { var ext = gl.getExtension('WEBGL_lose_context'); if (ext) ext.loseContext(); } } catch (_) {}
  gl = null; prog = null; atlas = null;
  if (root && root.parentNode) root.parentNode.removeChild(root);
  if (host) host.classList.remove('lh-mounted');
  root = canvas = svg = tagEl = scroller = track = stage = progI = skipBtn = null;
  arts = []; cards = []; bp = []; infoItems = []; campBeats = []; sectEls = [];
}

window.LFHSHero = {
  show: show,
  stop: destroy,
  get mounted() { return mounted; },
  /* test helpers */
  dbg: {
    seek: function (t) { S.t = t; renderOnce(); },
    seekScroll: function (s) { S.s = S.sT = s; scroller.scrollTop = s * L.H; renderOnce(); },
    get state() { return S; }, get map() { return SC; }
  }
};
})();

