/* ---- v19: Quiz Me (AI practice questions) ---- */
var QZ={cls:'10',subj:'Maths',n:5,busy:false,quiz:null,answers:{},init:false,runId:0,pendingTopic:null};
var QZ_SUBJECTS=['Maths','Physics','Chemistry','Biology','Social Science','English','Malayalam','Hindi','ICT / Computer Science'];
function getQuizHistory(){var h=store.get('lfhs.quizHistory',[]);return Array.isArray(h)?h:[]}
function saveQuizHistory(q,answers,score){
  var missed=[];q.items.forEach(function(it,i){if(answers[i]!==it.answer)missed.push({q:it.q,options:it.options,answer:it.answer,explain:it.explain||''})});
  var history=getQuizHistory();history.push({id:'qh'+Date.now().toString(36)+Math.random().toString(36).slice(2,6),cls:q.cls,subj:q.subj,topic:q.topic,score:score,total:q.items.length,date:Date.now(),missed:missed.slice(0,10)});
  store.set('lfhs.quizHistory',history.slice(-5));
}
function renderQuizHistory(){
  var box=$('quizHistory');if(!box)return;
  var history=getQuizHistory().slice().reverse().slice(0,5);
  if(!history.length){box.innerHTML='<div class="quiz-history-heading"><h3 class="section-title">Recent quiz progress</h3><button type="button" class="btn btn-ghost btn-sm" data-quiz-history-clear disabled>Clear progress</button></div><p class="section-note">Your recent quiz scores and missed questions will appear here.</p>';return}
  box.innerHTML='<div class="quiz-history-heading"><h3 class="section-title">Recent quiz progress</h3><button type="button" class="btn btn-ghost btn-sm" data-quiz-history-clear>Clear progress</button></div><div class="quiz-history-list">'+history.map(function(h){
    var date=new Date(h.date);var when=isNaN(date.getTime())?'Recently':date.toLocaleDateString(undefined,{month:'short',day:'numeric'});
    var actions='<button type="button" class="btn btn-ghost btn-sm" data-quiz-history-topic="'+esc(h.id)+'">Study topic again</button>';
    if(h.missed&&h.missed.length)actions+='<button type="button" class="btn btn-outline btn-sm" data-quiz-history-retry="'+esc(h.id)+'">Retry '+h.missed.length+' missed</button>';
    return '<article class="quiz-history-row"><div class="quiz-history-meta"><strong>'+esc(h.topic)+'</strong>Class '+esc(h.cls)+' · '+esc(h.subj)+' · '+when+' · Score '+Number(h.score||0)+'/'+Number(h.total||0)+'</div><div style="display:flex;gap:.4rem;flex-wrap:wrap">'+actions+'</div></article>';
  }).join('')+'</div>';
}
function retryHistoryQuiz(id){
  var h=getQuizHistory().find(function(x){return x.id===id});if(!h||!Array.isArray(h.missed)||!h.missed.length)return;
  QZ.cls=h.cls;QZ.subj=h.subj;QZ.n=h.total===10?10:5;QZ.quiz={cls:h.cls,subj:h.subj,topic:h.topic+' (Retry)',items:h.missed};QZ.answers={};
  FC.active=false;$('quizModeMcq').classList.add('active');$('quizModeCards').classList.remove('active');$('quizModeMcq').setAttribute('aria-pressed','true');$('quizModeCards').setAttribute('aria-pressed','false');
  $('quizSubj').value=QZ_SUBJECTS.indexOf(h.subj)!==-1?h.subj:QZ_SUBJECTS[0];$('quizTopic').value=h.topic;
  $('quizForm').style.display='block';$('quizOut').style.display='block';$('quizHistory').style.display='block';$('flashcardWrap').hidden=true;paintQuiz();renderQuiz();
}
function studyHistoryTopic(id){
  var h=getQuizHistory().find(function(x){return x.id===id});if(!h)return;
  QZ.pendingTopic={cls:h.cls,subj:h.subj,topic:h.topic,n:h.total};
  if(state.tab==='quiz')launchPendingTopic();else location.hash='#quiz';
}
function launchPendingTopic(){
  var p=QZ.pendingTopic;if(!p)return;QZ.pendingTopic=null;FC.active=false;
  QZ.cls=p.cls;QZ.n=p.n===10?10:5;
  $('quizSubj').value=QZ_SUBJECTS.indexOf(p.subj)!==-1?p.subj:QZ_SUBJECTS[0];
  $('quizTopic').value=p.topic;
  $('quizModeMcq').classList.add('active');$('quizModeCards').classList.remove('active');$('quizModeMcq').setAttribute('aria-pressed','true');$('quizModeCards').setAttribute('aria-pressed','false');
  $('quizForm').style.display='block';$('quizOut').style.display='block';$('quizHistory').style.display='block';$('flashcardWrap').hidden=true;
  paintQuiz();startQuiz();
}
function skelRows(n){var row='<div class="notice-row"><span class="skel" style="width:42px;height:42px;border-radius:12px;flex:none"></span><div class="notice-main" style="flex:1"><span class="skel" style="height:14px;width:68%"></span><span class="skel" style="height:10px;width:38%;margin-top:9px"></span></div></div>';var out='';for(var i=0;i<n;i++)out+=row;return out}
function quizSkel(){var card='<div class="qz-card"><span class="skel" style="height:14px;width:80%"></span><span class="skel" style="height:40px;width:100%;margin-top:14px;border-radius:14px"></span><span class="skel" style="height:40px;width:100%;margin-top:8px;border-radius:14px"></span></div>';return card+card}
var activeAnswerReport='',activeReportMeta={kind:'quiz',refId:'',topic:''};
function openAnswerReport(type,index){
  var item=type==='quiz'?QZ.quiz&&QZ.quiz.items[index]:FLASHCARDS[index];if(!item)return;
  var correct=type==='quiz'&&item.options?item.options[item.answer]:item.a;
  var cls=type==='quiz'?QZ.quiz.cls:FC.cls,subj=type==='quiz'?QZ.quiz.subj:FC.subj,topic=type==='quiz'?QZ.quiz.topic:FC.topic;
  activeReportMeta={kind:type==='quiz'?'quiz':'ai',refId:String(cls)+':'+String(subj),topic:(topic||item.q||'').slice(0,120)};
  activeAnswerReport='LFHS Academic Hub AI answer feedback\nClass '+cls+' · '+subj+' · '+topic+'\nQuestion: '+item.q+'\nAnswer shown: '+(correct||'Not revealed');
  openModal('<div class="acc-head"><div class="acc-ico"><i class="fa-regular fa-flag" aria-hidden="true"></i></div><div><h3>Flag an AI answer</h3><p class="section-note">Send a note directly to creators or copy it for a teacher.</p></div></div>'
    +'<label class="acc-field" for="answerReportNote">What should be checked?</label><textarea id="answerReportNote" maxlength="500" rows="3" placeholder="Optional: describe the issue" style="width:100%;padding:.65rem .8rem;border:1px solid var(--border);background:var(--bg);color:var(--text-heading);font:inherit;resize:vertical"></textarea>'
    +'<p class="section-note" style="margin:.65rem 0">You can send this directly to the LFHS review queue or copy it to share.</p><textarea id="answerReportCopy" readonly rows="4" aria-label="Report details to copy" style="width:100%;padding:.65rem .8rem;border:1px solid var(--border);background:var(--surface-2);color:var(--text-muted);font:inherit;resize:vertical">'+esc(activeAnswerReport)+'</textarea>'
    +'<div class="acc-foot"><button type="button" class="btn btn-outline" data-report-copy><i class="fa-regular fa-copy" aria-hidden="true"></i> Copy</button><button type="button" class="btn btn-primary" data-report-submit><i class="fa-solid fa-paper-plane" aria-hidden="true"></i> Send to creators</button></div>', 'Flag an AI answer');
}
function openPdfReport(id){
  var r=BYID[id];if(!r)return;
  activeReportMeta={kind:'pdf',refId:r.id,topic:(r.id+' '+r.title).slice(0,120)};
  activeAnswerReport='LFHS Academic Hub PDF report\nResource: '+r.id+' · '+r.title+'\nClass '+r.cls+(r.subj?' · '+r.subj:'');
  openModal('<div class="acc-head"><div class="acc-ico"><i class="fa-regular fa-flag" aria-hidden="true"></i></div><div><h3>Report PDF issue</h3><p class="section-note">Let creators know about broken pages, wrong subject/class tags, or missing keys.</p></div></div>'
    +'<label class="acc-field" for="answerReportNote">What is wrong with this PDF?</label><textarea id="answerReportNote" maxlength="500" rows="3" placeholder="e.g. Wrong class tag, blurry scan, or missing pages" style="width:100%;padding:.65rem .8rem;border:1px solid var(--border);background:var(--bg);color:var(--text-heading);font:inherit;resize:vertical"></textarea>'
    +'<textarea id="answerReportCopy" readonly rows="3" aria-label="Report details" style="margin-top:.65rem;width:100%;padding:.65rem .8rem;border:1px solid var(--border);background:var(--surface-2);color:var(--text-muted);font:inherit;resize:vertical">'+esc(activeAnswerReport)+'</textarea>'
    +'<div class="acc-foot"><button type="button" class="btn btn-outline" data-report-copy><i class="fa-regular fa-copy" aria-hidden="true"></i> Copy</button><button type="button" class="btn btn-primary" data-report-submit><i class="fa-solid fa-paper-plane" aria-hidden="true"></i> Submit report</button></div>', 'Report PDF issue');
}
function submitAnswerReport(){
  var btn=accBack&&accBack.querySelector('[data-report-submit]');
  var noteEl=$('answerReportNote');var note=noteEl?noteEl.value.trim().slice(0,500):'';
  if(btn)btn.disabled=true;
  callApi('POST',{action:'submitFeedback',kind:activeReportMeta.kind||'other',refId:activeReportMeta.refId||'',topic:activeReportMeta.topic||'',note:note||activeAnswerReport.slice(0,500)}).then(function(r){
    if(btn)btn.disabled=false;
    if(r.ok){closeAccount();toast('Report sent to creators. Thank you!');}
    else toast((r.data&&r.data.error)||'Could not submit online right now — use Copy instead.');
  });
}
function answerReportText(){var note=$('answerReportNote');return activeAnswerReport+(note&&note.value.trim()?'\nStudent note: '+note.value.trim().slice(0,500):'')}
function copyAnswerReport(){
  var text=answerReportText(),done=function(){closeAccount();toast('Report copied. You can share it with a teacher.')};
  if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(text).then(done).catch(function(){var box=$('answerReportCopy');box.value=text;box.focus();box.select();if(document.execCommand&&document.execCommand('copy'))done();else toast('Select and copy the report details above.')});return}
  var area=$('answerReportCopy');area.value=text;area.focus();area.select();if(document.execCommand&&document.execCommand('copy'))done();else toast('Select and copy the report details above.');
}
function paintQuiz(){
  document.querySelectorAll('[data-quiz-class]').forEach(function(b){b.classList.toggle('active',b.dataset.quizClass===String(QZ.cls))});
  document.querySelectorAll('[data-quiz-n]').forEach(function(b){b.classList.toggle('active',Number(b.dataset.quizN)===QZ.n)});
}
function renderQuiz(){
  var q=QZ.quiz;if(!q)return;
  var done=Object.keys(QZ.answers).length;
  var score=0;q.items.forEach(function(it,i){if(QZ.answers[i]===it.answer)score++});
  if(done===q.items.length&&!q.saved){q.saved=true;saveQuizHistory(q,QZ.answers,score);renderQuizHistory();renderStudyShortcuts()}
  var head='<div class="qz-head"><div><strong>'+esc(q.topic)+'</strong><span class="qz-meta">Class '+esc(q.cls)+' &middot; '+esc(q.subj)+' &middot; '+q.items.length+' questions</span></div>'
    +(done===q.items.length?'<span class="qz-score">Score '+score+' / '+q.items.length+'</span>':'<span class="qz-meta">'+done+' of '+q.items.length+' answered</span>')+'</div>';
  var body=q.items.map(function(it,i){
    var picked=QZ.answers[i];var answered=picked!==undefined;
    var opts=it.options.map(function(o,j){
      var c='qz-opt';
      if(answered){if(j===it.answer)c+=' correct';else if(j===picked)c+=' wrong'}
      return '<button type="button" class="'+c+'" data-quiz-pick="'+i+':'+j+'"'+(answered?' disabled':'')+'><span class="qz-letter">'+'ABCD'.charAt(j)+'</span><span>'+esc(o)+'</span></button>';
    }).join('');
    var exp=answered&&it.explain
      ? '<p class="qz-explain"><i class="fa-solid fa-lightbulb" aria-hidden="true"></i> '+esc(it.explain)
        +'<button type="button" class="btn btn-ghost btn-sm" style="margin-top:.4rem;display:flex;align-items:center;gap:6px" data-ask-explain="'+i+'"><i class="fa-solid fa-robot" aria-hidden="true"></i> Ask AI to explain step-by-step</button></p>'
      : '';
    return '<article class="qz-card"><p class="qz-q"><span class="qz-num">'+(i+1)+'.</span>'+esc(it.q)+(it.general?'<span class="gen-tag" title="Not taken from your textbooks">general answer*</span>':'')+'</p><div class="qz-opts">'+opts+'</div>'+exp+'<button type="button" class="btn btn-ghost btn-sm answer-report" data-report-quiz="'+i+'"><i class="fa-regular fa-flag" aria-hidden="true"></i> Flag a problem with this question</button></article>';
  }).join('');
  var retryBtn='';
  if(done===q.items.length&&score<q.items.length){
    retryBtn='<button type="button" class="btn btn-outline btn-sm" data-quiz-retry-missed><i class="fa-solid fa-rotate-left" aria-hidden="true"></i> Retry missed questions ('+(q.items.length-score)+')</button>';
  }
  var foot='<div class="qz-foot"><p class="section-note">AI-generated practice questions. Check important answers in your textbook.'+(q.items.some(function(x){return x.general})?' * General answer: not taken from your textbooks.':'')+'</p><div style="display:flex;gap:.5rem;flex-wrap:wrap">'+retryBtn+'<button type="button" class="btn btn-ghost btn-sm" data-quiz-reset><i class="fa-solid fa-rotate-left" aria-hidden="true"></i> New quiz</button></div></div>';
  $('quizOut').innerHTML=head+body+foot;
}
function setQuizErr(msg){
  var el=$('quizTopicErr');if(!el)return;
  el.textContent=msg||'';el.hidden=!msg;
}
function startQuiz(){
  if(QZ.busy)return;
  var topic=($('quizTopic').value||'').trim().slice(0,120);
  if(topic.length<3){setQuizErr('Enter a topic (at least 3 characters), like "Electricity" or "Quadratic equations".');toast('Enter a topic, like "Electricity" or "Quadratic equations"');$('quizTopic').focus();return}
  setQuizErr('');
  QZ.subj=$('quizSubj').value;QZ.busy=true;QZ.quiz=null;QZ.answers={};
  var cls=QZ.cls,subj=QZ.subj,count=QZ.n;
  var runId=++QZ.runId;
  var btn=$('quizStart');btn.disabled=true;
  $('quizOut').innerHTML='<p class="section-note" style="margin-bottom:12px">Writing your questions...</p>'+quizSkel();
  var prompt='Create exactly '+count+' multiple-choice questions for Class '+cls+' students in Kerala (SCERT syllabus). Subject: '+subj+'. Topic: '+topic+'. Keep the full response compact: each question under 18 words, each option under 8 words, each explanation under 20 words. Include exactly 4 options and one correct answer per question. Reply with ONLY valid JSON, no markdown or text outside it, in this shape: {"questions":[{"q":"...","options":["...","...","...","..."],"answer":0,"explain":"..."}]} where answer is the index (0 to 3) of the correct option.';
  kbCall({cls:cls,subj:subj,subjLabel:subj,action:'quiz',topic:topic,count:count,qtype:'mcq'}).then(function(d){
    if(runId!==QZ.runId||FC.active)return;
    if(d.noEvidence||!d.items||!d.items.length){$('quizOut').innerHTML='<div class="empty"><i class="fa-solid fa-book-open"></i><p>'+esc(d.reply||'Not enough material found for this topic.')+'</p></div>';return}
    var src=d.sources||[];
    var qs=d.items.map(function(x){var ex=x.explain||'';if(x.src&&x.src.length){var s0=src[x.src[0]-1];if(s0)ex=(ex?ex+' ':'')+'[Source: '+srcName(s0)+']'}return {q:x.q,options:x.options,answer:x.answer,explain:ex,general:x.general===true}});
    QZ.quiz={cls:cls,subj:subj,topic:topic,items:qs};
    renderQuiz();
    if(d.shortfall)toast('Only '+d.returned+' reliable question'+(d.returned===1?'':'s')+' found in your materials');
  }).catch(function(){
    if(runId===QZ.runId&&!FC.active)$('quizOut').innerHTML='<div class="empty"><i class="fa-solid fa-triangle-exclamation"></i><p>The quiz could not be made right now. Try again, or use a shorter topic.</p></div>';
  }).then(function(){if(runId===QZ.runId){QZ.busy=false;btn.disabled=false}});
}
function startFlashcards(){
  if(QZ.busy)return;
  var topic=($('quizTopic').value||'').trim().slice(0,120);
  if(topic.length<3){setQuizErr('Enter a topic (at least 3 characters), like "Electricity" or "Quadratic equations".');toast('Enter a topic, like "Electricity" or "Quadratic equations"');$('quizTopic').focus();return}
  setQuizErr('');
  QZ.subj=$('quizSubj').value;QZ.busy=true;
  var cls=QZ.cls,subj=QZ.subj,count=QZ.n;
  var runId=++QZ.runId,btn=$('quizStart');btn.disabled=true;
  $('flashcardWrap').hidden=false;
  $('flashcardWrap').innerHTML='<p class="section-note" style="max-width:580px;margin:1.4rem auto">Creating your flashcards...</p>'+quizSkel();
  var prompt='Create exactly '+count+' active-recall flashcards for Class '+cls+' students in Kerala (SCERT syllabus). Subject: '+subj+'. Topic: '+topic+'. Make each question focused and each answer clear, accurate, and concise (prefer under 70 words). Avoid multiple-choice questions. Reply with ONLY valid JSON, no markdown or text outside it, in this shape: {"cards":[{"q":"...","a":"..."}]}.';
  kbCall({cls:cls,subj:subj,subjLabel:subj,action:'flashcards',topic:topic,count:count}).then(function(d){
    if(runId!==QZ.runId||!FC.active)return;
    if(d.noEvidence||!d.items||!d.items.length){$('flashcardWrap').innerHTML='<div class="empty"><i class="fa-solid fa-book-open"></i><p>'+esc(d.reply||'Not enough material found for this topic.')+'</p></div>';return}
    var srcF=d.sources||[];
    var cards=d.items.map(function(x){var s0=x.src&&x.src.length?srcF[x.src[0]-1]:null;return {q:x.q,a:x.a+(s0?' ['+srcName(s0)+']':''),gen:x.general===true}});
    if(d.shortfall)toast('Only '+d.returned+' reliable card'+(d.returned===1?'':'s')+' found in your materials');
    FLASHCARDS=storeGeneratedFlashcards(cards,cls,subj,topic);
    FC.idx=0;FC.flipped=false;FC.mastered=0;FC.review=0;FC.cls=cls;FC.subj=subj;FC.topic=topic;FC.sessionType='generated';
    renderStudyShortcuts();
    renderFlashcardUI();
  }).catch(function(){
    if(runId===QZ.runId&&FC.active)$('flashcardWrap').innerHTML='<div class="empty"><i class="fa-solid fa-triangle-exclamation"></i><p>Flashcards could not be made right now. Try again, or use a shorter topic.</p></div>';
  }).then(function(){if(runId===QZ.runId){QZ.busy=false;btn.disabled=false}});
}
function initQuiz(){
  if(!QZ.init){
    QZ.init=true;
    QZ.cls=state.dashClass||'10';
    $('quizSubj').innerHTML=QZ_SUBJECTS.map(function(s){return '<option>'+esc(s)+'</option>'}).join('');
    var tab=$('tab-quiz');
    $('quizTopic').addEventListener('input',function(){if(($('quizTopic').value||'').trim().length>=3)setQuizErr('')});
    $('quizForm').addEventListener('submit',function(e){e.preventDefault();if(FC.active)startFlashcards();else startQuiz()});
    $('quizModeMcq').addEventListener('click',function(){
      if(FC.active){FC.active=false;QZ.runId++;QZ.busy=false;$('quizStart').disabled=false}
      $('quizModeMcq').classList.add('active');$('quizModeCards').classList.remove('active');
      $('quizModeMcq').setAttribute('aria-pressed','true');$('quizModeCards').setAttribute('aria-pressed','false');
      $('quizForm').style.display='block';$('quizOut').style.display='block';$('quizHistory').style.display='block';$('flashcardWrap').hidden=true;$('flashcardWrap').innerHTML='';renderQuizHistory();
      $('quizStart').innerHTML='<i class="fa-solid fa-wand-magic-sparkles" aria-hidden="true"></i> Generate quiz';
    });
    $('quizModeCards').addEventListener('click',function(){
      FC.active=true;QZ.runId++;QZ.busy=false;$('quizStart').disabled=false;QZ.quiz=null;QZ.answers={};
      $('quizModeCards').classList.add('active');$('quizModeMcq').classList.remove('active');
      $('quizModeCards').setAttribute('aria-pressed','true');$('quizModeMcq').setAttribute('aria-pressed','false');
      $('quizOut').style.display='none';$('quizOut').innerHTML='';$('quizHistory').style.display='none';$('flashcardWrap').hidden=true;$('flashcardWrap').innerHTML='';
      $('quizStart').innerHTML='<i class="fa-solid fa-wand-magic-sparkles" aria-hidden="true"></i> Generate flashcards';
    });
    tab.addEventListener('click',function(e){
      var clearQuizHistory=e.target.closest('[data-quiz-history-clear]');if(clearQuizHistory){if(getQuizHistory().length&&confirm('Clear all recent quiz progress on this device?')){store.set('lfhs.quizHistory',[]);renderQuizHistory();renderStudyShortcuts();toast('Quiz progress cleared.')}return}
      var historyRetry=e.target.closest('[data-quiz-history-retry]');if(historyRetry){retryHistoryQuiz(historyRetry.dataset.quizHistoryRetry);return}
      var historyTopic=e.target.closest('[data-quiz-history-topic]');if(historyTopic){studyHistoryTopic(historyTopic.dataset.quizHistoryTopic);return}
      var pick=e.target.closest('[data-quiz-pick]');
      if(pick){
        if(!QZ.quiz)return;
        var p=pick.dataset.quizPick.split(':');var qi=+p[0],oj=+p[1];
        if(QZ.answers[qi]===undefined){QZ.answers[qi]=oj;renderQuiz();haptic()}
        return;
      }
      var askExp=e.target.closest('[data-ask-explain]');
      if(askExp&&QZ.quiz){
        var idx=+askExp.dataset.askExplain;
        var it=QZ.quiz.items[idx];
        if(it){
          var questionText=it.q;
          var correctOpt=it.options[it.answer];
          var promptText="Please explain step-by-step why this answer is correct for Class "+QZ.cls+" "+QZ.subj+":\nQuestion: "+questionText+"\nCorrect Answer: "+correctOpt+"\nExplanation: "+it.explain;
          askAiAbout(promptText);
        }
        return;
      }
      if(e.target.closest('[data-quiz-retry-missed]')&&QZ.quiz){
        var missed=[];
        QZ.quiz.items.forEach(function(it,i){
          if(QZ.answers[i]!==it.answer)missed.push(it);
        });
        if(missed.length){
          QZ.quiz={cls:QZ.quiz.cls,subj:QZ.quiz.subj,topic:QZ.quiz.topic+' (Retry)',items:missed};
          QZ.answers={};
          renderQuiz();
          toast('Retrying '+missed.length+' missed question'+(missed.length>1?'s':''));
        }
        return;
      }
      var cb=e.target.closest('[data-quiz-class]');if(cb){QZ.cls=cb.dataset.quizClass;paintQuiz();return}
      var nb=e.target.closest('[data-quiz-n]');if(nb){QZ.n=Number(nb.dataset.quizN);paintQuiz();return}
      if(e.target.closest('[data-quiz-reset]')){QZ.quiz=null;QZ.answers={};$('quizOut').innerHTML='';return}
    });
  }
  paintQuiz();
  renderQuizHistory();
}

/* ---- v19: Antigravity Universe tab (loads the simulation only when opened) ---- */
var UV={css:false};
function initUniverse(){var f=$('universeFrame');if(f&&!f.getAttribute('src'))f.src=f.dataset.src;uvFit();requestAnimationFrame(uvFit)}
/* The simulation sits edge to edge between the header, the sidebar and the bottom nav (all stay visible).
   It is fixed to those measured edges, so phone toolbars and page scroll cannot make it jump. */
function uvFit(){
  var f=$('universeFrame');if(!f)return;
  var on=state.tab==='universe';
  document.body.classList.toggle('uv-tab',on);
  if(!on||UV.css)return;
  var h=document.querySelector('.site-header'),sb=document.querySelector('.sidebar'),bn=document.querySelector('.bottom-nav');
  var vh=(window.visualViewport&&window.visualViewport.height)||window.innerHeight;
  var top=h?Math.max(0,Math.round(h.getBoundingClientRect().bottom)):0;
  var left=0;if(sb&&getComputedStyle(sb).display!=='none')left=Math.max(0,Math.round(sb.getBoundingClientRect().right));
  var bottom=0;if(bn&&getComputedStyle(bn).display!=='none')bottom=Math.max(0,Math.round(window.innerHeight-bn.getBoundingClientRect().top));
  f.style.setProperty('--uv-t',top+'px');f.style.setProperty('--uv-l',left+'px');f.style.setProperty('--uv-b',bottom+'px');
}
window.addEventListener('resize',function(){uvFit()});
window.addEventListener('orientationchange',function(){setTimeout(uvFit,250)});
if(window.visualViewport)window.visualViewport.addEventListener('resize',function(){uvFit()});
function uvFrame(){return $('universeFrame')}
function uvIsFull(){var f=uvFrame();return !!f&&(fsEl()===f||f.classList.contains('uv-full'))}
function uvPushActive(){
  var f=uvFrame();
  try{if(f&&f.contentWindow)f.contentWindow.postMessage({type:'uv-active',on:state.tab==='universe'},'*')}catch(e){}
}
function uvSync(){
  var f=uvFrame(),on=uvIsFull(),b=$('uvFullBtn');
  if(b){b.innerHTML='<i class="fa-solid '+(on?'fa-compress':'fa-expand')+'" aria-hidden="true"></i> <span>'+(on?'Exit full screen':'Full screen')+'</span>';b.setAttribute('aria-label',on?'Exit full screen':'Full screen')}
  document.body.classList.toggle('uv-open',UV.css);
  if(!on)setTimeout(uvFit,60);
  try{if(f&&f.contentWindow)f.contentWindow.postMessage({type:'uv-fs-state',on:on},'*')}catch(e){}
}
function setUniverseFull(on){
  var f=uvFrame();if(!f)return;
  if(on){
    initUniverse();
    var cssFull=function(){UV.css=true;f.classList.add('uv-full');uvSync()};
    var req=f.requestFullscreen||f.webkitRequestFullscreen;
    if(req){
      try{var r=req.call(f);if(r&&r.then)r.then(uvSync,cssFull);else uvSync()}catch(e){cssFull()}
    }else cssFull();
  }else{
    if(fsEl()){var ex=document.exitFullscreen||document.webkitExitFullscreen;try{var r2=ex.call(document);if(r2&&r2.catch)r2.catch(function(){})}catch(e){}}
    UV.css=false;f.classList.remove('uv-full');
    uvSync();
  }
}
document.addEventListener('click',function(e){if(e.target.closest('#uvFullBtn'))setUniverseFull(!uvIsFull())});
window.addEventListener('message',function(e){
  var f=uvFrame();if(!f||e.source!==f.contentWindow)return;
  var d=e.data||{};
  if(d.type==='uv-fs-toggle')setUniverseFull(!uvIsFull());
  else if(d.type==='uv-ready'){uvSync();uvPushActive()}
});
function onFullChange(){
  if(!fsEl()&&AI_API){AI_API=false;paintAiFull(false)}
  uvSync();
}
document.addEventListener('fullscreenchange',onFullChange);
document.addEventListener('webkitfullscreenchange',onFullChange);
document.addEventListener('keydown',function(e){if(e.key==='Escape'&&UV.css)setUniverseFull(false)});


