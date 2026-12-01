import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const readerSource = fs.readFileSync(new URL('../js/src/08-pwa-reader.js', import.meta.url), 'utf8');
const htmlSource = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const bundleSource = fs.readFileSync(new URL('../js/app.js', import.meta.url), 'utf8');

function cleanupFunctionSource() {
  const start = readerSource.indexOf('function pdfCleanupDoc(){');
  const end = readerSource.indexOf('\nfunction pdfSyncHeaderButtons', start);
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
  const end = readerSource.indexOf('\nfunction pdfLoadActiveAfterCleanup', start);
  const wrapper = readerSource.slice(start, end);
  assert.match(wrapper, /pdfCleanupDoc\(\)\.then/);
  assert.match(wrapper, /if\(mySeq!==PDFR\.seq\)return/);
  assert.match(wrapper, /pdfLoadActiveAfterCleanup\(r,mySeq\)/);
});

test('resource card footer gives source badges a separate row and keeps action labels readable', () => {
  assert.match(htmlSource, /\.rc-foot>\.source\{flex:1 1 100%/);
  assert.match(htmlSource, /\.rc-foot>\.btn\{flex:1 1 120px;min-width:0;white-space:normal/);
  assert.match(htmlSource, /\.rc \.meta\{display:flex;flex-wrap:wrap/);
});

test('generated bundle includes the PDF cleanup and card layout fixes', () => {
  assert.match(bundleSource, /var split=\$\('pdfSplitFrame'\);if\(split\)\{split\.onload=null;split\.src='about:blank'\}/);
  assert.match(bundleSource, /function pdfLoadActiveAfterCleanup\(r,mySeq\)/);
});
