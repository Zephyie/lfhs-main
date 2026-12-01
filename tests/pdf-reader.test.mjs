import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const readerSource = fs.readFileSync(new URL('../js/src/08-pwa-reader.js', import.meta.url), 'utf8');
const htmlSource = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const bundleSource = fs.readFileSync(new URL('../js/app.js', import.meta.url), 'utf8');

function cleanupFunctionSource() {
  const start = readerSource.indexOf('function pdfUnloadFrame(frame){');
  const end = readerSource.indexOf('\nfunction pdfSyncHeaderButtons', start);
  assert.notEqual(start, -1, 'PDF iframe cleanup helper exists');
  assert.notEqual(end, -1, 'PDF cleanup has a following function boundary');
  return readerSource.slice(start, end);
}

test('PDF cleanup waits for render cancellation, document destruction, and both iframe unloads', async () => {
  let finishRender, destroyed = false, cancelled = false, aborted = false, disconnected = false;
  const canvas = { width: 1200, height: 1600 };
  function makeFrame(src) {
    const listeners = new Set();
    let currentSrc = src;
    const frame = { hidden: false, onload: () => {}, contentWindow: { location: { href: 'https://pdf-viewer.invalid/' } },
      addEventListener(type, fn) { if (type === 'load') listeners.add(fn); },
      removeEventListener(type, fn) { if (type === 'load') listeners.delete(fn); },
      fireLoad() { [...listeners].forEach(fn => fn()); } };
    Object.defineProperty(frame, 'src', { get() { return currentSrc; }, set(value) { currentSrc = value; if (value === 'about:blank') frame.contentWindow.location.href = 'about:blank'; } });
    return frame;
  }
  const modalBox = { classList: { removed: false, remove(name) { if (name === 'has-split') this.removed = true; } } };
  const elements = {
    pdfStage: { innerHTML: '<canvas></canvas>', querySelectorAll() { return [canvas]; } },
    pdfFrame: makeFrame('paper.pdf'), pdfSplitFrame: makeFrame('answer.pdf'),
    pdfModal: { querySelector() { return modalBox; } },
  };
  const context = {
    Promise, setTimeout, clearTimeout,
    PDFR: { cleanupPromise: Promise.resolve(), ctl: { abort() { aborted = true; } }, nativeTimer: null,
      io: { disconnect() { disconnected = true; } }, jumpUntil: 100, scrollRaf: 0,
      renderTasks: { 1: { cancel() { cancelled = true; }, promise: new Promise(resolve => { finishRender = resolve; }) } },
      doc: { destroy() { destroyed = true; return Promise.resolve(); } }, wraps: [] },
    $(id) { return elements[id] || null; }, cancelAnimationFrame() {},
  };
  vm.runInNewContext(cleanupFunctionSource(), context);
  let complete = false;
  const pending = context.pdfCleanupDoc().then(() => { complete = true; });
  await Promise.resolve();
  assert.equal(cancelled, true); assert.equal(aborted, true); assert.equal(disconnected, true);
  assert.equal(destroyed, false, 'document destruction waits for render cancellation');
  assert.equal(elements.pdfFrame.src, 'about:blank'); assert.equal(elements.pdfSplitFrame.src, 'about:blank');
  assert.equal(elements.pdfFrame.hidden, true); assert.equal(elements.pdfStage.innerHTML, '');
  assert.equal(canvas.width, 0); assert.equal(canvas.height, 0);
  assert.equal(modalBox.classList.removed, true);
  finishRender(); await new Promise(resolve => setImmediate(resolve));
  assert.equal(destroyed, true);
  assert.equal(complete, false, 'cleanup waits for native PDF iframe unloads');
  elements.pdfFrame.fireLoad(); assert.equal(complete, false, 'both iframes must finish unloading');
  elements.pdfSplitFrame.fireLoad(); await pending;
  assert.equal(complete, true);
});

test('PDF loads wait for cleanup and discard stale load requests', () => {
  const start = readerSource.indexOf('function pdfLoadActive(){');
  const end = readerSource.indexOf('\nfunction pdfLoadActiveAfterCleanup', start);
  const wrapper = readerSource.slice(start, end);
  assert.match(wrapper, /pdfCleanupDoc\(\)\.then/);
  assert.match(wrapper, /if\(mySeq!==PDFR\.seq\)return/);
  assert.match(wrapper, /pdfLoadActiveAfterCleanup\(r,mySeq\)/);
});

test('resource card footer keeps source badges above action buttons', () => {
  assert.match(htmlSource, /\.rc-foot>\.source\{flex:1 1 100%/);
  assert.match(htmlSource, /\.rc-foot>\.btn\{flex:1 1 120px;min-width:0;white-space:normal/);
});

test('generated bundle includes iframe unload sequencing and canvas release', () => {
  assert.match(bundleSource, /function pdfUnloadFrame\(frame\)/);
  assert.match(bundleSource, /pdfUnloadFrame\(fr\),pdfUnloadFrame\(split\)/);
  assert.match(bundleSource, /canvases\[ci\]\.width=0;canvases\[ci\]\.height=0/);
});
