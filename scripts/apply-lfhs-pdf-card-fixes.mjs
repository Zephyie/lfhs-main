import fs from 'node:fs';
import { spawnSync } from 'node:child_process';

const read = p => fs.readFileSync(p, 'utf8');
const write = (p, s) => fs.writeFileSync(p, s);
function replaceOnce(path, before, after) {
  const source = read(path);
  const first = source.indexOf(before);
  if (first < 0 || source.indexOf(before, first + before.length) >= 0) {
    throw new Error(`Expected exactly one safe patch point in ${path}`);
  }
  write(path, source.slice(0, first) + after + source.slice(first + before.length));
}

replaceOnce('js/src/08-pwa-reader.js', '  seq:0\n};', '  seq:0,\n  cleanupPromise:Promise.resolve()\n};');

const oldCleanup = `function pdfCleanupDoc(){
  if(PDFR.ctl){try{PDFR.ctl.abort()}catch(e){}PDFR.ctl=null}
  if(PDFR.nativeTimer){clearTimeout(PDFR.nativeTimer);PDFR.nativeTimer=null}
  if(PDFR.io){PDFR.io.disconnect();PDFR.io=null}
  PDFR.jumpUntil=0;
  if(PDFR.scrollRaf){cancelAnimationFrame(PDFR.scrollRaf);PDFR.scrollRaf=0}
  Object.keys(PDFR.renderTasks).forEach(function(k){
    try{PDFR.renderTasks[k].cancel()}catch(e){}
  });
  PDFR.renderTasks={};
  if(PDFR.doc){try{PDFR.doc.destroy()}catch(e){}PDFR.doc=null}
  PDFR.wraps=[];
  var st=$('pdfStage');if(st)st.innerHTML='';
  var fr=$('pdfFrame');if(fr){fr.src='about:blank';fr.hidden=true}
}
`;
const newCleanup = `function pdfCleanupDoc(){
  var previous=PDFR.cleanupPromise||Promise.resolve();
  if(PDFR.ctl){try{PDFR.ctl.abort()}catch(e){}PDFR.ctl=null}
  if(PDFR.nativeTimer){clearTimeout(PDFR.nativeTimer);PDFR.nativeTimer=null}
  if(PDFR.io){PDFR.io.disconnect();PDFR.io=null}
  PDFR.jumpUntil=0;
  if(PDFR.scrollRaf){cancelAnimationFrame(PDFR.scrollRaf);PDFR.scrollRaf=0}
  var tasks=Object.keys(PDFR.renderTasks).map(function(k){return PDFR.renderTasks[k]});
  tasks.forEach(function(task){try{task.cancel()}catch(e){}});
  PDFR.renderTasks={};
  var doc=PDFR.doc;PDFR.doc=null;
  PDFR.wraps=[];
  var st=$('pdfStage');if(st)st.innerHTML='';
  var fr=$('pdfFrame');if(fr){fr.onload=null;fr.src='about:blank';fr.hidden=true}
  var split=$('pdfSplitFrame');if(split){split.onload=null;split.src='about:blank'}
  var taskWaits=tasks.map(function(task){return task&&task.promise?Promise.resolve(task.promise).catch(function(){}):Promise.resolve()});
  var current=Promise.all(taskWaits).then(function(){
    if(doc&&typeof doc.destroy==='function')return Promise.resolve(doc.destroy()).catch(function(){});
  });
  PDFR.cleanupPromise=Promise.all([Promise.resolve(previous).catch(function(){}),current]).then(function(){return undefined});
  return PDFR.cleanupPromise;
}
`;
replaceOnce('js/src/08-pwa-reader.js', oldCleanup, newCleanup);
replaceOnce('js/src/08-pwa-reader.js',
`function pdfLoadActive(){
  var r=BYID[PDFR.id];if(!r)return;
  var mySeq=++PDFR.seq;
  pdfCleanupDoc();
  pdfSyncHeaderButtons(r);`,
`function pdfLoadActive(){
  var r=BYID[PDFR.id];if(!r)return;
  var mySeq=++PDFR.seq;
  pdfCleanupDoc().then(function(){
    if(mySeq!==PDFR.seq)return;
    pdfLoadActiveAfterCleanup(r,mySeq);
  });
}

function pdfLoadActiveAfterCleanup(r,mySeq){
  pdfSyncHeaderButtons(r);`);

replaceOnce('index.html', '.rc-foot .btn{flex:1}', `.rc-foot .btn{flex:1}
.rc-foot{justify-content:flex-start;align-items:stretch}
.rc-foot>.source{flex:1 1 100%;min-width:0;max-width:100%;width:max-content}
.rc-foot>.btn{flex:1 1 120px;min-width:0;white-space:normal;line-height:1.25;text-align:center;padding-left:.55rem;padding-right:.55rem}
.rc .meta{display:flex;flex-wrap:wrap;gap:.35rem .7rem;min-width:0}
.rc .meta>span{min-width:0;overflow-wrap:anywhere}
.rc h3,.rc .desc,.rc .type{overflow-wrap:anywhere;word-break:normal}`);

const testFile = `import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const readerSource = fs.readFileSync(new URL('../js/src/08-pwa-reader.js', import.meta.url), 'utf8');
const htmlSource = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const bundleSource = fs.readFileSync(new URL('../js/app.js', import.meta.url), 'utf8');

function cleanupFunctionSource() {
  const start = readerSource.indexOf('function pdfCleanupDoc(){');
  const end = readerSource.indexOf('\\nfunction pdfSyncHeaderButtons', start);
  assert.notEqual(start, -1, 'pdfCleanupDoc exists');
  assert.notEqual(end, -1, 'pdfCleanupDoc has a following function boundary');
  return readerSource.slice(start, end);
}

test('PDF cleanup cancels renders, waits for them, destroys the document, and unloads both iframes', async () => {
  let finishRender;
  let destroyed = false;
  let cancelled = false;
  let aborted = false;
  let disconnected = false;
  const elements = {
    pdfStage: { innerHTML: '<canvas></canvas>' },
    pdfFrame: { src: 'paper.pdf', hidden: false, onload: () => {} },
    pdfSplitFrame: { src: 'answer.pdf', hidden: false, onload: () => {} },
  };
  const context = {
    Promise,
    PDFR: {
      cleanupPromise: Promise.resolve(), ctl: { abort() { aborted = true; } },
      nativeTimer: null, io: { disconnect() { disconnected = true; } },
      jumpUntil: 100, scrollRaf: 0,
      renderTasks: { 1: { cancel() { cancelled = true; }, promise: new Promise(resolve => { finishRender = resolve; }) } },
      doc: { destroy() { destroyed = true; return Promise.resolve(); } }, wraps: [],
    },
    $(id) { return elements[id] || null; },
    cancelAnimationFrame() {},
  };
  vm.runInNewContext(cleanupFunctionSource(), context);
  const pending = context.pdfCleanupDoc();
  await Promise.resolve();
  assert.equal(cancelled, true);
  assert.equal(aborted, true);
  assert.equal(disconnected, true);
  assert.equal(destroyed, false, 'document destruction waits for render cancellation to settle');
  assert.equal(elements.pdfFrame.src, 'about:blank');
  assert.equal(elements.pdfSplitFrame.src, 'about:blank');
  assert.equal(elements.pdfFrame.hidden, true);
  assert.equal(elements.pdfStage.innerHTML, '');
  finishRender();
  await pending;
  assert.equal(destroyed, true);
});

test('PDF loads wait for cleanup and discard stale load requests', () => {
  const start = readerSource.indexOf('function pdfLoadActive(){');
  const end = readerSource.indexOf('\\nfunction pdfLoadActiveAfterCleanup', start);
  const wrapper = readerSource.slice(start, end);
  assert.match(wrapper, /pdfCleanupDoc\\(\\)\\.then/);
  assert.match(wrapper, /if\\(mySeq!==PDFR\\.seq\\)return/);
  assert.match(wrapper, /pdfLoadActiveAfterCleanup\\(r,mySeq\\)/);
});

test('resource card footer gives source badges a separate row and keeps action labels readable', () => {
  assert.match(htmlSource, /\\.rc-foot>\\.source\\{flex:1 1 100%/);
  assert.match(htmlSource, /\\.rc-foot>\\.btn\\{flex:1 1 120px;min-width:0;white-space:normal/);
  assert.match(htmlSource, /\\.rc \\.meta\\{display:flex;flex-wrap:wrap/);
});

test('generated bundle includes the PDF cleanup and card layout fixes', () => {
  assert.match(bundleSource, /var split=\\$\\('pdfSplitFrame'\\);if\\(split\\)\\{split\\.onload=null;split\\.src='about:blank'\\}/);
  assert.match(bundleSource, /function pdfLoadActiveAfterCleanup\\(r,mySeq\\)/);
});
`;
write('tests/pdf-reader.test.mjs', testFile);

function run(command, args) {
  const result = spawnSync(command, args, { stdio: 'inherit' });
  if (result.status !== 0) throw new Error(`Command failed: ${command} ${args.join(' ')}`);
}
run('node', ['scripts/build-js.mjs']);
run('node', ['--check', 'js/src/08-pwa-reader.js']);
run('node', ['--check', 'js/app.js']);
run('node', ['scripts/build-js.mjs', '--check']);
run('node', ['--test', 'tests/*.test.mjs']);

fs.rmSync('.github/workflows/apply-lfhs-pdf-card-fixes.yml');
fs.rmSync('scripts/apply-lfhs-pdf-card-fixes.mjs');
