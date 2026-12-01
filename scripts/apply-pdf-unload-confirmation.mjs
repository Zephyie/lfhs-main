import fs from 'node:fs';
import { spawnSync } from 'node:child_process';

const sourcePath = 'js/src/08-pwa-reader.js';
const source = fs.readFileSync(sourcePath, 'utf8');
const before = `function pdfUnloadFrame(frame){
  if(!frame)return Promise.resolve();
  return new Promise(function(resolve){
    var done=false,timer=setTimeout(finish,1500);
    function finish(){
      if(done)return;
      done=true;
      clearTimeout(timer);
      try{frame.removeEventListener('load',finish)}catch(e){}
      try{frame.onload=null}catch(e){}
      resolve();
    }
    try{frame.addEventListener('load',finish,{once:true})}catch(e){}
    try{frame.src='about:blank'}catch(e){finish()}
    try{
      if(frame.contentWindow&&frame.contentWindow.location.href==='about:blank')setTimeout(finish,0);
    }catch(e){}
  });
}`;
const after = `function pdfUnloadFrame(frame){
  if(!frame)return Promise.resolve();
  return new Promise(function(resolve){
    var done=false,fallbackTimer=setTimeout(finish,1500),graceTimer=null;
    function finish(){
      if(done)return;
      done=true;
      clearTimeout(fallbackTimer);
      if(graceTimer)clearTimeout(graceTimer);
      try{frame.removeEventListener('load',onLoad)}catch(e){}
      try{frame.onload=null}catch(e){}
      resolve();
    }
    function onLoad(){
      if(!done)graceTimer=setTimeout(finish,120);
    }
    try{frame.addEventListener('load',onLoad,{once:true})}catch(e){}
    try{frame.src='about:blank'}catch(e){finish()}
  });
}`;
if (source.split(before).length !== 2) throw new Error('Expected exactly one pdfUnloadFrame implementation');
fs.writeFileSync(sourcePath, source.replace(before, after));

const testPath = 'tests/pdf-reader.test.mjs';
let tests = fs.readFileSync(testPath, 'utf8');
const oldFrame = `    return { src, hidden: false, onload: () => {}, contentWindow: { location: { href: 'https://pdf-viewer.invalid/' } },
      addEventListener(type, fn) { if (type === 'load') listeners.add(fn); },
      removeEventListener(type, fn) { if (type === 'load') listeners.delete(fn); },
      fireLoad() { [...listeners].forEach(fn => fn()); } };`;
const newFrame = `    let currentSrc = src;
    const frame = { hidden: false, onload: () => {}, contentWindow: { location: { href: 'https://pdf-viewer.invalid/' } },
      addEventListener(type, fn) { if (type === 'load') listeners.add(fn); },
      removeEventListener(type, fn) { if (type === 'load') listeners.delete(fn); },
      fireLoad() { [...listeners].forEach(fn => fn()); } };
    Object.defineProperty(frame, 'src', { get() { return currentSrc; }, set(value) { currentSrc = value; if (value === 'about:blank') frame.contentWindow.location.href = 'about:blank'; } });
    return frame;`;
if (tests.split(oldFrame).length !== 2) throw new Error('Expected exactly one PDF test iframe mock');
tests = tests.replace(oldFrame, newFrame);
fs.writeFileSync(testPath, tests);

function run(command, args) {
  const result = spawnSync(command, args, { stdio: 'inherit' });
  if (result.status !== 0) throw new Error(`Command failed: ${command} ${args.join(' ')}`);
}
run('node', ['scripts/build-js.mjs']);
run('node', ['scripts/build-js.mjs', '--check']);
run('node', ['--check', sourcePath]);
run('node', ['--check', 'js/app.js']);
run('node', ['--test', 'tests/*.test.mjs']);

fs.rmSync('.github/workflows/verify-pdf-unload-confirmation.yml');
fs.rmSync('scripts/apply-pdf-unload-confirmation.mjs');
