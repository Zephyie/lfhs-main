/* ===== Mock exam =====
   Practise a real past paper under exam conditions: cool-off time, a countdown that survives sleep and reload, a question tracker,
   self-marking against the answer key, and a saved history. Timing and scoring rules live in lib/mockexam.js (unit-tested);
   this file is the screens. Entry points: the "Mock exam" button on the Papers tab and the "Timed" button on a paper card.
   Everything here is declared before the start-up calls in 09-pwa-reader.js run. */
var MX={rules:null,rulesP:null,draft:null,active:null,view:'',timer:0,lastPhase:'',warned:{},arm:{},wake:null,wakeWanted:false,lastFocus:null};
var MX_HIST_KEY='lfhs.mockExams',MX_ACTIVE_KEY='lfhs.mockActive';

function mxNow(){return Date.now()}
function mxHistory(){var h=store.get(MX_HIST_KEY,[]);return Array.isArray(h)?h:[]}
function mxSave(){if(MX.active)store.set(MX_ACTIVE_KEY,MX.active);else store.remove(MX_ACTIVE_KEY)}
function mxLoadActive(){
  var a=store.get(MX_ACTIVE_KEY,null);
  if(a&&typeof a==='object'&&a.paperId&&Array.isArray(a.marks)&&isFinite(a.startAt)&&isFinite(a.examMs)&&mxNow()-a.startAt<7*86400000)MX.active=a;
  else if(a)store.remove(MX_ACTIVE_KEY);
}
function mxRules(){
  if(!MX.rulesP)MX.rulesP=fetch('/data/exam-rules.json').then(function(r){return r.ok?r.json():{}}).catch(function(){return {}}).then(function(j){MX.rules=j&&typeof j==='object'?j:{};return MX.rules});
  return MX.rulesP;
}
/* Question papers only: not answer keys, not textbooks. Same test as the "Timed" button on a card. */
function mxIsPaper(r){
  return !!(r&&r.isPdf&&(r.types.indexOf('papers')!==-1||r.types.indexOf('model')!==-1||r.types.indexOf('previous')!==-1)&&r.types[0]!=='answers'&&!r.hasAnswerKey&&!/answer key/i.test(r.title||''));
}
function mxPapers(cls,subj){
  return ALL.filter(function(r){return mxIsPaper(r)&&r.cls===cls&&(!subj||r.subj===subj)}).sort(function(a,b){return String(b.year||'').localeCompare(String(a.year||''))||String(a.title).localeCompare(String(b.title))});
}
function mxSubjects(cls){
  var seen={};ALL.forEach(function(r){if(mxIsPaper(r)&&r.cls===cls)seen[r.subj]=1});
  return Object.keys(seen).filter(function(k){return SUBJ[k]}).sort(function(a,b){return SUBJ[a].n.localeCompare(SUBJ[b].n)});
}
function mxTitle(id){var r=BYID[id];return r?r.title:'Question paper'}
function mxPair(id){var r=BYID[id];return r?findPairedAnswerKey(r):null}
function mxLocked(){var s=MX.active;return !!(s&&!s.submittedAt&&s.mode==='hall')}
function mxRunning(){var s=MX.active;return !!(s&&!s.submittedAt)}
function mxReaderOpen(){var m=$('pdfModal');return !!(m&&m.classList.contains('show'))}
function mxDialogOpen(){return $('mockModal').classList.contains('show')}

/* ---------- dialog shell ---------- */
function mxShow(){
  var m=$('mockModal');
  if(!m.classList.contains('show'))MX.lastFocus=document.activeElement;
  mxRender();
  m.classList.add('show');document.body.classList.add('modal-open');
  mxSync();
  setTimeout(function(){var f=m.querySelector('[data-mock-focus]')||m.querySelector('button,input,select');if(f&&f.focus)f.focus()},0);
}
function mxHide(){
  $('mockModal').classList.remove('show');
  if(!document.querySelector('.modal-back.show, .pdf-modal-back.show'))document.body.classList.remove('modal-open');
  MX.view='';mxSync();
  var lf=MX.lastFocus;MX.lastFocus=null;
  if(lf&&lf.isConnected&&lf.focus){try{lf.focus()}catch(e){}}
}
function mxRender(){
  var body=$('mockBody'),title=$('mockTitle');
  if(MX.view==='history'){title.textContent='My mock exams';body.innerHTML=mxHistoryHtml()}
  else if(MX.view==='result'){title.textContent=MX.active&&MX.active.timeUp?'Time is up':'Exam finished';body.innerHTML=mxResultHtml()}
  else if(MX.active&&MX.view==='setup'){title.textContent='Mock exam';body.innerHTML=mxInProgressHtml()}
  else{title.textContent='Mock exam';body.innerHTML=mxSetupHtml()}
}

/* ---------- setup ---------- */
function openMockSetup(paperId){
  var r=paperId&&BYID[paperId]&&mxIsPaper(BYID[paperId])?BYID[paperId]:null;
  var cls=r?r.cls:(['8','9','10'].indexOf(String(state.dashClass))!==-1?String(state.dashClass):'10');
  MX.draft={paperId:r?r.id:'',cls:cls,subj:r?r.subj:'',mode:'hall',pick:!r,q:20,mins:90,total:40,cool:15,found:false,touched:false};
  MX.view='setup';
  mxApplyRule();mxShow();
  mxRules().then(function(){if(MX.view==='setup'&&MX.draft&&!MX.draft.touched){mxApplyRule();mxRender()}});
}
function startExamSim(id){openMockSetup(id)}   /* the "Timed" button on a paper card */
function mxApplyRule(){
  var d=MX.draft,df=LFHSMock.defaults(MX.rules&&d.paperId?MX.rules[d.paperId]:null);
  d.mins=df.mins;d.total=df.total;d.cool=d.mode==='practice'?0:df.cool;d.found=df.found;
}
function mxInProgressHtml(){
  var s=MX.active,ph=LFHSMock.phase(s,mxNow());
  return '<p class="mock-lead">You have a mock exam in progress: <strong>'+esc(mxTitle(s.paperId))+'</strong> ('+(ph.name==='cool'?'cool-off':ph.name==='write'?'writing time':'finished')+').</p>'
    +'<div class="modal-actions"><button type="button" class="btn btn-ghost" data-mock-act="discard">Discard it</button><button type="button" class="btn btn-primary" data-mock-act="resume" data-mock-focus>'+(mxRunning()?'Go back to the exam':'Enter my score')+'</button></div>';
}
function mxSetupHtml(){
  var d=MX.draft,r=d.paperId?BYID[d.paperId]:null,S=r?SUBJ[r.subj]:null,out='';
  out+='<p class="mock-lead">Practise a real past paper under exam conditions. Your result is saved so you can watch your progress.</p>';
  if(d.pick||!r){
    out+='<div class="mock-field"><span class="mock-label">Class</span><div class="chip-row">'+['8','9','10'].map(function(c){return '<button type="button" class="chip'+(d.cls===c?' active':'')+'" data-mock-act="cls" data-v="'+c+'">Class '+c+'</button>'}).join('')+'</div></div>';
    var subs=mxSubjects(d.cls);
    out+='<div class="mock-field"><label class="mock-label" for="mockSubj">Subject</label><select id="mockSubj" class="mock-input" data-mock-focus><option value="">Choose a subject</option>'
      +subs.map(function(k){return '<option value="'+k+'"'+(d.subj===k?' selected':'')+'>'+esc(SUBJ[k].n)+'</option>'}).join('')+'</select></div>';
    if(d.subj){
      var list=mxPapers(d.cls,d.subj);
      out+='<div class="mock-field"><span class="mock-label">Paper</span><div class="mock-papers" role="radiogroup" aria-label="Choose a paper">'
        +(list.length?list.map(function(p){
          var has=!!findPairedAnswerKey(p)||!!p.pairId;
          return '<button type="button" class="mock-paper-row'+(p.id===d.paperId?' on':'')+'" role="radio" aria-checked="'+(p.id===d.paperId)+'" data-mock-act="pick" data-v="'+esc(p.id)+'"><span class="mock-paper-t">'+esc(p.title)+'</span><span class="mock-paper-m">'+esc((p.year||'')+(p.pages?' · '+p.pages+' pages':'')+(has?' · answer key linked':''))+'</span></button>';
        }).join(''):'<p class="mock-note">No question papers for this subject yet.</p>')+'</div></div>';
    }
  }else{
    out+='<div class="mock-paper-sel"><span class="r-ic" style="--h:'+(S?S.h:215)+'"><i class="fa-solid '+(S?S.ic:'fa-file-lines')+'" aria-hidden="true"></i></span><div class="mock-paper-sel-t"><strong>'+esc(r.title)+'</strong><small>Class '+esc(r.cls)+(S?' · '+esc(S.n):'')+(r.year?' · '+esc(r.year):'')+'</small></div><button type="button" class="btn btn-ghost btn-sm" data-mock-act="change">Change</button></div>';
  }
  if(r&&!d.pick){
    out+='<div class="mock-field"><span class="mock-label">Mode</span><div class="seg mock-seg" role="group" aria-label="Mode">'
      +'<button type="button" data-mock-act="mode" data-v="hall" aria-pressed="'+(d.mode==='hall')+'">Exam hall</button><button type="button" data-mock-act="mode" data-v="practice" aria-pressed="'+(d.mode==='practice')+'">Practice</button></div>'
      +'<p class="mock-note">'+(d.mode==='hall'?'Real exam rules: cool-off time first, no pause, and the answer key stays hidden until you hand in.':'Relaxed: you can pause, there is no cool-off, and the answer key stays available.')+'</p></div>';
    out+='<div class="mock-grid">'
      +'<div class="mock-field"><label class="mock-label" for="mockMins">Time (minutes)</label><input id="mockMins" class="mock-input" type="number" inputmode="numeric" min="5" max="300" value="'+d.mins+'" data-mock-in="mins"></div>'
      +'<div class="mock-field"><label class="mock-label" for="mockTotal">Total score</label><input id="mockTotal" class="mock-input" type="number" inputmode="numeric" min="1" max="200" value="'+d.total+'" data-mock-in="total"></div>'
      +'<div class="mock-field"><label class="mock-label" for="mockCool">Cool-off (minutes)</label><input id="mockCool" class="mock-input" type="number" inputmode="numeric" min="0" max="30" value="'+d.cool+'" data-mock-in="cool"></div>'
      +'<div class="mock-field"><label class="mock-label" for="mockQ">Questions in paper</label><input id="mockQ" class="mock-input" type="number" inputmode="numeric" min="1" max="60" value="'+d.q+'" data-mock-in="q"></div></div>';
    out+='<div class="chip-row mock-presets" aria-label="Common exam lengths">'+[45,60,90,120,150].map(function(m){return '<button type="button" class="chip" data-mock-act="mins" data-v="'+m+'">'+m+' min</button>'}).join('')+'</div>';
    out+='<p class="mock-note" id="mockRuleNote">'+(d.found?'Time and score were read from the paper\u2019s first page. Check them against your paper.':'Check the time and total score printed on the paper\u2019s first page, and change them here if needed.')+'</p>';
  }
  out+='<div class="modal-actions"><button type="button" class="btn btn-ghost" data-mock-act="close">Cancel</button>'+(r&&!d.pick?'<button type="button" class="btn btn-primary" data-mock-act="start" data-mock-focus>Start exam</button>':'')+'</div>';
  var h=mxHistory().slice(-3).reverse();
  if(h.length)out+='<div class="mock-recent"><div class="mock-label">Recent results</div>'+h.map(mxHistRow).join('')+'<button type="button" class="btn btn-ghost btn-sm" data-mock-act="history">See all</button></div>';
  return out;
}

/* ---------- running the exam ---------- */
function mxStart(){
  var d=MX.draft;if(!d||!d.paperId||!BYID[d.paperId]){toast('Choose a paper first.');return}
  MX.active=LFHSMock.create({paperId:d.paperId,mode:d.mode,mins:d.mins,coolMins:d.cool,total:d.total,questions:d.q,now:mxNow()});
  MX.active.timeUp=false;MX.warned={};MX.lastPhase='';MX.arm={};
  mxSave();mxHide();MX.draft=null;
  openPdfViewer(MX.active.paperId,1);
  mxStartTick();mxWake(true);
  mxRenderBar();mxSync();
  var ph=LFHSMock.phase(MX.active,mxNow());
  toast(ph.name==='cool'?'Cool-off time. Read the paper carefully.':'Exam started. Good luck!');
}
function mxStartTick(){clearInterval(MX.timer);MX.timer=setInterval(mxTick,1000);mxTick()}
function mxStopTick(){clearInterval(MX.timer);MX.timer=0}
function mxTick(){
  var s=MX.active;if(!s||s.submittedAt){mxStopTick();return}
  var now=mxNow(),ph=LFHSMock.phase(s,now);
  if(ph.name==='over'){mxFinish(true);return}
  if(MX.lastPhase&&MX.lastPhase!==ph.name&&ph.name==='write'){playFocusChime();toast('Cool-off is over. Start writing.');mxRenderBar()}
  MX.lastPhase=ph.name;
  if(ph.name==='write'){
    var left=Math.ceil(ph.left/60000),total=Math.round(s.examMs/60000);
    [10,5,1].forEach(function(m){if(left<=m&&total>m*2&&!MX.warned[m]){MX.warned[m]=1;toast(m===1?'1 minute left.':m+' minutes left.')}});
  }
  var clk=$('mockClock');if(clk)clk.textContent=LFHSMock.fmt(ph.left);
  var lab=$('mockPhase');if(lab)lab.textContent=mxPhaseLabel(s,ph);
  var pill=$('mockPill');if(pill&&!pill.hidden)pill.querySelector('.mock-pill-t').textContent=LFHSMock.fmt(ph.left);
}
function mxPhaseLabel(s,ph){
  if(s.pausedAt)return 'Paused';
  return ph.name==='cool'?'Cool-off \u00b7 read the paper':ph.name==='write'?'Writing time':'Finished';
}
function mxRenderBar(){
  var bar=$('mockBar');if(!bar)return;
  var s=MX.active;
  if(!s||s.submittedAt||!mxReaderOpen()){bar.hidden=true;bar.innerHTML='';return}
  var ph=LFHSMock.phase(s,mxNow());
  bar.hidden=false;
  bar.innerHTML='<div class="mock-bar-row"><div class="mock-clock-wrap"><span class="mock-phase" id="mockPhase">'+esc(mxPhaseLabel(s,ph))+'</span><span class="mock-clock" id="mockClock" aria-hidden="true">'+LFHSMock.fmt(ph.left)+'</span></div>'
    +'<div class="mock-bar-actions">'+(s.mode==='practice'?'<button type="button" class="btn btn-outline btn-sm" data-mock-act="pause">'+(s.pausedAt?'Resume':'Pause')+'</button>':'')
    +'<button type="button" class="btn btn-primary btn-sm" data-mock-act="submit" id="mockSubmit">Hand in</button></div></div>'
    +'<div class="mock-pills" role="group" aria-label="Question tracker. Tap a number to mark it answered, then flagged, then clear.">'
    +s.marks.map(function(m,i){var st=m==='a'?'answered':m==='f'?'flagged':'unseen';return '<button type="button" class="exam-omr-pill" data-mock-q="'+i+'" data-st="'+st+'" aria-label="Question '+(i+1)+': '+st+'">'+(i+1)+'</button>'}).join('')+'</div>'
    +'<span class="sr-only" id="mockLive" aria-live="polite"></span>';
}
function mxSubmitTap(){
  var now=mxNow(),b=$('mockSubmit');
  if(MX.arm.submit&&now<MX.arm.submit){MX.arm.submit=0;mxFinish(false);return}
  MX.arm.submit=now+4000;
  if(b){b.textContent='Tap again to hand in';setTimeout(function(){var x=$('mockSubmit');if(x&&(!MX.arm.submit||mxNow()>=MX.arm.submit)){x.textContent='Hand in';MX.arm.submit=0}},4100)}
}
function mxFinish(timeUp){
  var s=MX.active;if(!s)return;
  LFHSMock.submit(s,mxNow());s.timeUp=!!timeUp;
  mxSave();mxStopTick();mxWake(false);
  if(timeUp)playFocusChime();
  if(mxReaderOpen())closePdfModal();
  mxRenderBar();
  MX.view='result';mxShow();
}
function mxResume(){
  var s=MX.active;if(!s)return;
  if(s.submittedAt){MX.view='result';mxShow();return}
  mxHide();
  if(!mxReaderOpen())openPdfViewer(s.paperId,1);
  if(!MX.timer)mxStartTick();
  mxWake(true);mxRenderBar();mxSync();
}
function mxDiscard(){
  mxStopTick();mxWake(false);MX.active=null;mxSave();
  var bar=$('mockBar');if(bar){bar.hidden=true;bar.innerHTML=''}
  mxHide();toast('Mock exam discarded.');
}
function mxWake(on){
  MX.wakeWanted=!!on;
  try{
    if(on&&navigator.wakeLock&&!MX.wake)navigator.wakeLock.request('screen').then(function(l){
      if(!MX.wakeWanted){try{l.release()}catch(e){}return}
      MX.wake=l;l.addEventListener('release',function(){MX.wake=null});
    }).catch(function(){});
    else if(!on&&MX.wake){MX.wake.release();MX.wake=null}
  }catch(e){}
}

/* ---------- floating timer: shown whenever an exam is open but neither the reader nor a dialog is on screen ---------- */
function mxSync(){
  var pill=$('mockPill');if(!pill)return;
  var s=MX.active,show=!!s&&!mxReaderOpen()&&!mxDialogOpen();
  if(!show){pill.hidden=true;return}
  var ph=LFHSMock.phase(s,mxNow()),running=!s.submittedAt;
  pill.hidden=false;
  pill.innerHTML='<i class="fa-solid '+(running?'fa-stopwatch':'fa-flag-checkered')+'" aria-hidden="true"></i><span class="mock-pill-t">'+(running?LFHSMock.fmt(ph.left):'Done')+'</span><span class="mock-pill-s">'+(running?'Back to exam':'Enter score')+'</span>';
}

/* called by openPdfViewer: the exam bar and the locked buttons follow whatever the reader is showing */
function mxReaderSync(){
  var lock=mxLocked(),k=$('pdfModalKey'),a=$('pdfModalAskAi');
  if(lock){if(k)k.hidden=true;if(a)a.style.display='none'}else if(a)a.style.display='';
  mxRenderBar();
}

/* ---------- result and self-marking ---------- */
function mxResultHtml(){
  var s=MX.active;if(!s)return '<p class="mock-lead">Nothing to show.</p>';
  var c=LFHSMock.counts(s),now=mxNow(),used=LFHSMock.usedMs(s,now),pair=mxPair(s.paperId),out='';
  out+='<div class="mock-stats"><div><strong>'+LFHSMock.fmt(used)+'</strong><span>time used of '+LFHSMock.fmt(s.examMs)+'</span></div><div><strong>'+c.answered+' / '+s.q+'</strong><span>marked answered</span></div><div><strong>'+c.flagged+'</strong><span>flagged</span></div><div><strong>'+c.unseen+'</strong><span>not marked</span></div></div>';
  if(c.flaggedNumbers.length)out+='<p class="mock-note">You flagged question'+(c.flaggedNumbers.length>1?'s':'')+' '+c.flaggedNumbers.join(', ')+'. Check '+(c.flaggedNumbers.length>1?'those':'it')+' first in the answer key.</p>';
  out+='<div class="mock-field"><span class="mock-label">Mark your paper</span><div class="mock-btnrow">'
    +(pair?'<button type="button" class="btn btn-outline" data-mock-act="key" data-v="'+esc(pair.id)+'"><i class="fa-solid fa-key" aria-hidden="true"></i> Open answer key</button>':'')
    +'<button type="button" class="btn btn-outline" data-mock-act="paper"><i class="fa-solid fa-file-lines" aria-hidden="true"></i> Open question paper</button></div>'
    +(pair?'':'<p class="mock-note">No answer key is linked to this paper yet. Look under Question Papers for one, or ask your teacher.</p>')+'</div>';
  out+='<div class="mock-field"><label class="mock-label" for="mockScore">Your score</label><div class="mock-score"><input id="mockScore" class="mock-input" type="number" inputmode="decimal" min="0" max="'+s.total+'" step="0.5" placeholder="0" data-mock-focus aria-describedby="mockScoreMsg"><span>out of '+s.total+'</span></div><p class="mock-note mock-err" id="mockScoreMsg" role="alert" hidden></p></div>';
  out+='<div class="mock-field"><label class="mock-label" for="mockNote">What do you need to revise? (optional)</label><textarea id="mockNote" class="mock-input" rows="2" maxlength="200" placeholder="e.g. Chapter 3 formulas"></textarea></div>';
  out+='<div class="modal-actions"><button type="button" class="btn btn-ghost" data-mock-act="discard">Discard</button><button type="button" class="btn btn-primary" data-mock-act="save">Save result</button></div>';
  return out;
}
function mxSaveResult(){
  var s=MX.active;if(!s||!s.submittedAt)return;
  var msg=$('mockScoreMsg'),score=LFHSMock.validScore(($('mockScore')||{}).value,s.total);
  if(score===null){if(msg){msg.hidden=false;msg.textContent='Enter a score between 0 and '+s.total+'.'}var f=$('mockScore');if(f)f.focus();return}
  var e=LFHSMock.entry(s,score,($('mockNote')||{}).value,mxNow());
  store.set(MX_HIST_KEY,LFHSMock.addHistory(mxHistory(),e,30));
  MX.active=null;mxSave();
  MX.view='history';MX.justSaved=e.id;mxRender();mxSync();
  var p=LFHSMock.percent(score,s.total);
  toast('Saved: '+score+' / '+s.total+' ('+p+'%)');
}

/* ---------- history ---------- */
function mxHistRow(e){
  var r=BYID[e.paperId],S=r?SUBJ[r.subj]:null,p=LFHSMock.percent(e.score,e.total),d=new Date(e.date);
  return '<div class="mock-hist'+(MX.justSaved===e.id?' new':'')+'"><span class="r-ic" style="--h:'+(S?S.h:215)+'"><i class="fa-solid '+(S?S.ic:'fa-file-lines')+'" aria-hidden="true"></i></span>'
    +'<div class="mock-hist-t"><strong>'+esc(r?r.title:'Question paper')+'</strong><small>'+esc(d.toLocaleDateString(undefined,{day:'numeric',month:'short'}))+' \u00b7 '+(e.mode==='hall'?'Exam hall':'Practice')+' \u00b7 '+e.usedMin+' of '+e.allowedMin+' min'+(e.note?' \u00b7 '+esc(e.note):'')+'</small></div>'
    +'<div class="mock-hist-s"><strong>'+p+'%</strong><small>'+e.score+' / '+e.total+'</small></div></div>';
}
function mxHistoryHtml(){
  var h=mxHistory(),out='';
  if(!h.length)return '<p class="mock-lead">No results yet. Finish a mock exam and save your score to see your progress here.</p><div class="modal-actions"><button type="button" class="btn btn-ghost" data-mock-act="close">Close</button><button type="button" class="btn btn-primary" data-mock-act="new" data-mock-focus>Start a mock exam</button></div>';
  var by={};h.forEach(function(e){var r=BYID[e.paperId],k=r?r.subj:'other';(by[k]=by[k]||[]).push(LFHSMock.percent(e.score,e.total))});
  out+='<div class="mock-avgs">'+Object.keys(by).map(function(k){
    var a=by[k],avg=Math.round(a.reduce(function(x,y){return x+y},0)/a.length);
    return '<span class="mock-avg"><i class="fa-solid '+(SUBJ[k]?SUBJ[k].ic:'fa-file-lines')+'" aria-hidden="true"></i> '+esc(SUBJ[k]?SUBJ[k].n:'Other')+' <strong>'+avg+'%</strong> <small>('+a.length+')</small></span>';
  }).join('')+'</div>';
  out+='<div class="mock-histlist">'+h.slice().reverse().map(function(e){return mxHistRow(e)+'<button type="button" class="mock-del" data-mock-act="del" data-v="'+esc(e.id)+'" aria-label="Delete this result">Delete</button>'}).join('')+'</div>';
  out+='<div class="modal-actions"><button type="button" class="btn btn-ghost" data-mock-act="close">Close</button><button type="button" class="btn btn-primary" data-mock-act="new" data-mock-focus>Start a mock exam</button></div>';
  return out;
}

/* ---------- events ---------- */
function mxAct(act,v,el){
  var d=MX.draft;
  if(act==='close'){mxHide();return}
  if(act==='cls'&&d){d.cls=v;d.subj='';d.paperId='';d.pick=true;mxRender();return}
  if(act==='pick'&&d){d.paperId=v;d.pick=false;d.touched=false;d.mode='hall';mxApplyRule();mxRules().then(function(){if(MX.view==='setup'&&MX.draft&&!MX.draft.touched){mxApplyRule();mxRender()}});mxRender();return}
  if(act==='change'&&d){d.pick=true;d.paperId='';mxRender();return}
  if(act==='mode'&&d){d.mode=v;d.touched=false;mxApplyRule();mxRender();return}
  if(act==='mins'&&d){d.mins=Number(v);d.touched=true;var i=$('mockMins');if(i)i.value=d.mins;return}
  if(act==='start'){mxStart();return}
  if(act==='resume'){mxResume();return}
  if(act==='discard'){mxDiscard();return}
  if(act==='history'){MX.view='history';MX.justSaved='';mxRender();return}
  if(act==='new'){openMockSetup();return}
  if(act==='save'){mxSaveResult();return}
  if(act==='key'){var id=v;mxHide();openPdfViewer(id);return}
  if(act==='paper'){var s=MX.active;if(s){mxHide();openPdfViewer(s.paperId,1)}return}
  if(act==='del'){
    var key='del'+v;
    if(MX.arm[key]&&mxNow()<MX.arm[key]){store.set(MX_HIST_KEY,mxHistory().filter(function(e){return e.id!==v}));MX.arm[key]=0;mxRender();toast('Result deleted.');return}
    MX.arm[key]=mxNow()+4000;if(el)el.textContent='Tap again to delete';return;
  }
  if(act==='pause'){var a=MX.active;if(!a||a.mode!=='practice')return;if(a.pausedAt)LFHSMock.resume(a,mxNow());else LFHSMock.pause(a,mxNow());mxSave();mxRenderBar();mxTick();return}
  if(act==='submit'){mxSubmitTap();return}
}
document.addEventListener('click',function(e){
  var t=e.target&&e.target.closest?e.target.closest('[data-mock-act],[data-mock-q],[data-mock-open],[data-mock-history],#mockPill'):null;if(!t)return;
  if(t.id==='mockPill'){mxResume();return}
  if(t.hasAttribute('data-mock-open')){openMockSetup();return}
  if(t.hasAttribute('data-mock-history')){MX.view='history';MX.justSaved='';mxShow();return}
  if(t.hasAttribute('data-mock-q')){
    var s=MX.active;if(!s||s.submittedAt)return;
    var i=Number(t.getAttribute('data-mock-q'));LFHSMock.cycle(s,i);mxSave();
    var st=s.marks[i]==='a'?'answered':s.marks[i]==='f'?'flagged':'unseen';
    t.setAttribute('data-st',st);t.setAttribute('aria-label','Question '+(i+1)+': '+st);
    var live=$('mockLive');if(live)live.textContent='Question '+(i+1)+' '+st;
    return;
  }
  mxAct(t.getAttribute('data-mock-act'),t.getAttribute('data-v'),t);
});
document.addEventListener('input',function(e){
  var t=e.target;if(!t||!t.getAttribute)return;
  var k=t.getAttribute('data-mock-in');if(k&&MX.draft){MX.draft[k]=Number(t.value);MX.draft.touched=true}
});
document.addEventListener('change',function(e){var t=e.target;if(t&&t.id==='mockSubj'&&MX.draft){MX.draft.subj=t.value;MX.draft.paperId='';MX.draft.pick=true;mxRender()}});
document.addEventListener('keydown',function(e){if(e.key==='Escape'&&mxDialogOpen()){e.stopPropagation();mxHide()}},true);
document.addEventListener('visibilitychange',function(){
  if(document.visibilityState!=='visible'){mxStopTick();return}
  if(mxRunning()){if(!MX.timer)mxStartTick();else mxTick();if(MX.wakeWanted)mxWake(true)}
});
window.addEventListener('pageshow',function(){if(mxRunning())mxTick()});

/* ---------- start-up: pick up an exam that was running when the page was closed or reloaded ---------- */
(function mxInit(){
  if(window.LFHSA11y)window.LFHSA11y.bindDialogTrap($('mockModal'));
  mxLoadActive();
  var s=MX.active;if(!s)return;
  if(!s.submittedAt){
    var ph=LFHSMock.phase(s,mxNow());
    if(ph.name==='over'){LFHSMock.submit(s,mxNow());s.timeUp=true;mxSave();setTimeout(function(){toast('Your mock exam time ended. Enter your score.')},900)}
    else{MX.lastPhase=ph.name;mxStartTick()}
  }
  mxSync();
})();
