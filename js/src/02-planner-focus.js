/* ---- Focus / Pomodoro Study Timer (AUD 4.4) ---- */
var FOCUS={min:25,sec:0,total:1500,running:false,timer:null,endAt:0};

function formatFocusTime(secRemaining){
  var m=Math.floor(secRemaining/60);
  var s=secRemaining%60;
  return String(m).padStart(2,'0')+':'+String(s).padStart(2,'0');
}

function playFocusChime(){
  if(window.LFHSPlayChime){window.LFHSPlayChime();return}
  try{
    var AudioCtx=window.AudioContext||window.webkitAudioContext;
    if(!AudioCtx)return;
    var ctx=window.__lfhsAC||(window.__lfhsAC=new AudioCtx());
    if(ctx.state==='suspended')ctx.resume().catch(function(){});
    var o=ctx.createOscillator(),g=ctx.createGain();
    o.type='sine';o.frequency.setValueAtTime(587.33,ctx.currentTime);o.frequency.exponentialRampToValueAtTime(880,ctx.currentTime+0.3);
    g.gain.setValueAtTime(0.2,ctx.currentTime);g.gain.exponentialRampToValueAtTime(0.001,ctx.currentTime+1.2);
    o.connect(g);g.connect(ctx.destination);o.start();o.stop(ctx.currentTime+1.2);
  }catch(e){}
}

function updateFocusDisplay(){
  var timeEl=$('focusTime');
  var ringEl=$('focusRingFg');
  var secRem=FOCUS.min*60+FOCUS.sec;
  if(timeEl)timeEl.textContent=formatFocusTime(secRem);
  if(ringEl&&FOCUS.total>0){
    var C=175.93; // 2 * pi * 28
    var pct=secRem/FOCUS.total;
    ringEl.style.strokeDasharray=C;
    ringEl.style.strokeDashoffset=C*(1-pct);
  }
  var startBtn=$('focusStartBtn');
  if(startBtn){
    startBtn.innerHTML=FOCUS.running
      ?'<i class="fa-solid fa-pause" aria-hidden="true"></i> Pause'
      :'<i class="fa-solid fa-play" aria-hidden="true"></i> Start';
    startBtn.classList.toggle('btn-primary',!FOCUS.running);
    startBtn.classList.toggle('btn-ghost',FOCUS.running);
  }
  if(FOCUS.running){
    document.title=formatFocusTime(secRem)+' · Focus · LFHS Hub';
  }
}

function focusTick(){
  if(!FOCUS.running)return;
  var remSec=FOCUS.endAt?Math.max(0,Math.ceil((FOCUS.endAt-Date.now())/1000)):(FOCUS.min*60+FOCUS.sec-1);
  if(remSec>0){
    FOCUS.min=Math.floor(remSec/60);
    FOCUS.sec=remSec%60;
  }else{
    FOCUS.min=0;FOCUS.sec=0;FOCUS.endAt=0;
    clearInterval(FOCUS.timer);
    FOCUS.running=false;
    if(typeof stopFocusSound === 'function') stopFocusSound();
    updateFocusDisplay();
    document.title=state.tab==='home'?HOME_TITLE:(TITLES[state.tab]||'Subjects')+' - LFHS Hub';
    playFocusChime();
    haptic();
    var stats=store.get('lfhs.focusStats',{sessions:0,minutes:0,lastDate:''});
    var sessMin=Math.round(FOCUS.total/60);
    stats.sessions=(stats.sessions||0)+1;
    stats.minutes=(stats.minutes||0)+sessMin;
    stats.lastDate=todayStr();
    store.set('lfhs.focusStats',stats);
    var selTask=$('focusTaskSelect')?$('focusTaskSelect').value:'';
    if(selTask){
      var t=getTasks().find(function(x){return x.id===selTask});
      if(t&&!t.done){
        toastWithAction('Focus session complete for “'+t.title+'”.', 'Mark task completed', function(){
          var tasks=getTasks();var task=tasks.find(function(x){return x.id===selTask});
          if(!task||task.done){toast('This task is already complete or no longer available.');return}
          task.done=true;setTasks(tasks);renderPlanner();toast('Task marked completed. Enjoy your break!');
        });
        return;
      }
    }
    toast('Focus session complete! Take a well-earned break');
    return;
  }
  updateFocusDisplay();
}

function startFocus(){
  if(FOCUS.running){
    if(FOCUS.endAt){var left=Math.max(0,Math.ceil((FOCUS.endAt-Date.now())/1000));FOCUS.min=Math.floor(left/60);FOCUS.sec=left%60}
    FOCUS.endAt=0;
    clearInterval(FOCUS.timer);
    FOCUS.running=false;
    if(typeof stopFocusSound === 'function') stopFocusSound();
    updateFocusDisplay();
    document.title=state.tab==='home'?HOME_TITLE:(TITLES[state.tab]||'Subjects')+' - LFHS Hub';
  }else{
    if(FOCUS.min===0&&FOCUS.sec===0)resetFocus();
    FOCUS.running=true;
    FOCUS.endAt=Date.now()+(FOCUS.min*60+FOCUS.sec)*1000;
    updateFocusDisplay();
    if(typeof playFocusSound === 'function'){
      var sel = $('focusSoundSelect');
      if(sel) playFocusSound(sel.value);
    }
    clearInterval(FOCUS.timer);
    FOCUS.timer=setInterval(focusTick,1000);
  }
}

document.addEventListener('visibilitychange',function(){if(document.visibilityState==='visible'&&FOCUS.running)focusTick()});

function resetFocus(){
  clearInterval(FOCUS.timer);
  FOCUS.running=false;FOCUS.endAt=0;
  if(typeof stopFocusSound === 'function') stopFocusSound();
  var activeBtn=document.querySelector('.focus-mode.on');
  var m=activeBtn?Number(activeBtn.dataset.min)||25:25;
  FOCUS.min=m;FOCUS.sec=0;FOCUS.total=m*60;
  updateFocusDisplay();
  document.title=state.tab==='home'?HOME_TITLE:(TITLES[state.tab]||'Subjects')+' - LFHS Hub';
}

function setFocusMode(minVal){
  document.querySelectorAll('.focus-mode').forEach(function(b){
    var on=Number(b.dataset.min)===minVal;
    b.classList.toggle('on',on);
    b.setAttribute('aria-pressed',String(on));
  });
  clearInterval(FOCUS.timer);
  FOCUS.running=false;
  if(typeof stopFocusSound === 'function') stopFocusSound();
  FOCUS.min=minVal;FOCUS.sec=0;FOCUS.total=minVal*60;
  updateFocusDisplay();
  document.title=state.tab==='home'?HOME_TITLE:(TITLES[state.tab]||'Subjects')+' - LFHS Hub';
}

function initFocusTimer(){
  var card=$('focusCard');
  if(!card||card.dataset.init)return;
  card.dataset.init='1';
  $('focusStartBtn').addEventListener('click',startFocus);
  $('focusResetBtn').addEventListener('click',resetFocus);
  card.querySelectorAll('.focus-mode').forEach(function(b){
    b.addEventListener('click',function(e){
      e.preventDefault();
      setFocusMode(Number(b.dataset.min)||25);
    });
  });
  updateFocusDisplay();
}

function setupPlannerForm(){
  initFocusTimer();
  var sel=$('taskSubject');
  sel.innerHTML='<option value="">Subject</option>'+Object.keys(SUBJ).map(function(k){return '<option value="'+k+'">'+SUBJ[k].n+'</option>'}).join('');
  $('addTaskBtn').addEventListener('click',function(){
    var inp=$('taskTitle'),t=inp.value;var s=$('taskSubject').value;var d=$('taskDue').value;
    if(addTask(t,s,d)){inp.removeAttribute('aria-invalid');inp.value='';$('taskDue').value='';renderPlanner()}
    else{inp.setAttribute('aria-invalid','true');inp.focus()}
  });
  $('taskTitle').addEventListener('keydown',function(e){if(e.key==='Enter')$('addTaskBtn').click()});
}

function shareResource(id){
  var r=BYID[id];if(!r)return;
  var shareUrl=r.isPdf?(location.origin+location.pathname+'#pdf/'+encodeURIComponent(r.id)):r.url;
  var payload={title:r.title+' - LFHS Academic Hub',text:r.title,url:shareUrl};
  if(navigator.share){
    navigator.share(payload).catch(function(){});
    return;
  }
  if(navigator.clipboard&&navigator.clipboard.writeText){
    navigator.clipboard.writeText(shareUrl).then(function(){toast('Link copied')}).catch(function(){window.prompt('Copy this link:',shareUrl)});
    return;
  }
  window.prompt('Copy this link:',shareUrl);
}

var toastEl=null,toastTimer=null;
function ensureToastRegion(){
  toastEl=document.createElement('div');
  toastEl.id='lfhsToast';
  toastEl.className='toast';
  toastEl.setAttribute('role','status');
  toastEl.setAttribute('aria-live','polite');
  toastEl.setAttribute('aria-atomic','true');
  document.body.appendChild(toastEl);
}
function toast(msg){
  if(!toastEl)ensureToastRegion();
  toastEl.classList.remove('has-action');
  toastEl.textContent=msg;
  toastEl.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer=setTimeout(function(){toastEl.classList.remove('show')},1800);
}
function toastWithAction(msg,label,action){
  if(!toastEl)ensureToastRegion();
  clearTimeout(toastTimer);
  toastEl.textContent='';
  var text=document.createElement('span');text.textContent=msg;
  var button=document.createElement('button');button.type='button';button.className='toast-action-button';button.textContent=label;
  button.addEventListener('click',function(){toastEl.classList.remove('show','has-action');action()},{once:true});
  toastEl.appendChild(text);toastEl.appendChild(button);toastEl.classList.add('has-action','show');
  var schedule=function(){clearTimeout(toastTimer);toastTimer=setTimeout(function(){toastEl.classList.remove('show','has-action')},12000)};
  if(!toastEl.dataset.pauseBound){
    toastEl.dataset.pauseBound='1';
    toastEl.addEventListener('pointerenter',function(){if(toastEl.classList.contains('has-action'))clearTimeout(toastTimer)});
    toastEl.addEventListener('focusin',function(){if(toastEl.classList.contains('has-action'))clearTimeout(toastTimer)});
    toastEl.addEventListener('pointerleave',function(){if(toastEl.classList.contains('has-action'))schedule()});
    toastEl.addEventListener('focusout',function(){if(toastEl.classList.contains('has-action'))schedule()});
  }
  schedule();
}

/* ---------- AI assistant (v25): streaming replies, optional web search, honest labels, tappable citations ---------- */
var chatHistory=[];var isSending=false;
var aiStrongOn=false;   /* Strong reasoning switch: OFF by default, like web search */
var aiWebOn=false;      /* Web search switch: OFF by default and not remembered (every visit starts with it off) */
var aiMode=null;        /* 'revision' | 'important' | 'explain': the next message is a study-tool request */
var aiCtl=null;         /* AbortController of the reply that is streaming (Stop button) */
var aiGen=0;            /* bumps on New chat so a late reply never lands in a fresh chat */
var aiQuickIndex=0;
var AI_MODES={
  revision:{label:'Revision sheet',ph:'Which chapter or topic? e.g. Electricity'},
  important:{label:'Past questions',ph:'Which chapter or topic? e.g. Heredity'},
  explain:{label:'Explain a passage',ph:'Paste the passage from your textbook'}
};
function aiClassLabel(){return 'Class '+state.dashClass}
function aiPlaceholder(){return aiMode?AI_MODES[aiMode].ph:(aiWebOn?'Search the web for...':'Ask your question...')}
function setAiStatus(txt,dot){var s=$('chatStatus'),d=$('aiDot');if(s)s.textContent=txt;if(d)d.setAttribute('data-state',dot||'ready')}
function setAiIdle(){setAiStatus('',aiWebOn?'web':'ready');var s=$('chatStatus');if(s)s.removeAttribute('title')}
function askAiAbout(promptText){
  location.hash='#ai';
  if(isSending){toast('Please wait for the current AI reply to finish.');return}
  setAiMode(null);$('userInput').value=promptText;fitInput();
  setTimeout(sendMessage,0);
}

/* ----- start screen: replaces the empty chat with a short, useful list ----- */
function aiHeroHtml(){
  var QL=aiQuickList(),items=[];
  if(QL.length){var n=Math.min(4,QL.length);for(var i=0;i<n;i++)items.push(QL[(aiQuickIndex+i)%QL.length])}
  return '<div class="ai-hero" id="aiHero"><h3 class="ai-hero-title">Namaskaram. What shall we study today?</h3>'
    +'<p class="ai-hero-sub">Ask about any '+esc(aiClassLabel())+' lesson. I look through your textbooks first and show you the page I used.</p>'
    +(items.length?'<div class="ai-hero-list">'+items.map(function(q){return '<button type="button" class="ai-hero-item" data-ask="'+esc(q)+'"><span>'+esc(q)+'</span><i class="fa-solid fa-chevron-right" aria-hidden="true"></i></button>'}).join('')+'</div>':'')
    +'<div class="ai-hero-tools"><button type="button" data-aiact="revision"><i class="fa-solid fa-list-check" aria-hidden="true"></i> Revision sheet</button>'
    +'<button type="button" data-aiact="important"><i class="fa-solid fa-circle-question" aria-hidden="true"></i> Past questions</button>'
    +'<button type="button" data-aiact="explain"><i class="fa-solid fa-align-left" aria-hidden="true"></i> Explain a passage</button></div></div>';
}
function renderHero(){var box=$('chatMessages');if(!box)return;box.innerHTML=aiHeroHtml();box.classList.add('is-empty')}
function hideHero(){var h=$('aiHero'),box=$('chatMessages');if(h)h.remove();if(box)box.classList.remove('is-empty')}
function renderAiQuick(){if($('aiHero')&&!chatHistory.length&&!isSending)renderHero()}
function startAiQuickRotation(){}   /* suggestions no longer rotate by themselves: a list that changes while you read it is hard to tap */

/* ----- text formatting ----- */
function cleanMath(s){
  /* models sometimes answer in LaTeX; show it as plain school maths instead of raw backslashes */
  var SUB={'0':'\u2080','1':'\u2081','2':'\u2082','3':'\u2083','4':'\u2084','5':'\u2085','6':'\u2086','7':'\u2087','8':'\u2088','9':'\u2089'};
  var SYM={times:'\u00d7',cdot:'\u00b7',div:'\u00f7',pm:'\u00b1',approx:'\u2248',neq:'\u2260',leq:'\u2264',geq:'\u2265',rightarrow:'\u2192',to:'\u2192',Delta:'\u0394',theta:'\u03b8',pi:'\u03c0',alpha:'\u03b1',beta:'\u03b2',omega:'\u03c9',lambda:'\u03bb',mu:'\u03bc',rho:'\u03c1',sigma:'\u03c3',degree:'\u00b0'};
  if(s.indexOf('\\')<0&&s.indexOf('^')<0&&s.indexOf('_')<0)return s;
  s=s.replace(/\\[()[\]]/g,'');
  for(var k=0;k<2;k++)s=s.replace(/\\frac\{([^{}]*)\}\{([^{}]*)\}/g,function(m,a,b){return (/^[A-Za-z0-9.]+$/.test(a)&&/^[A-Za-z0-9.]+$/.test(b))?a+'/'+b:'('+a+')/('+b+')'});
  s=s.replace(/\\sqrt\{([^{}]*)\}/g,'\u221a($1)').replace(/\\(?:text|mathrm|mathbf)\{([^{}]*)\}/g,'$1').replace(/\\[,;:! ]/g,' ');
  s=s.replace(/\\([A-Za-z]+)/g,function(m,n){return SYM[n]||m});
  s=s.replace(/([A-Za-z0-9)\]])\^2(?![0-9])/g,'$1\u00b2').replace(/([A-Za-z0-9)\]])\^3(?![0-9])/g,'$1\u00b3');
  s=s.replace(/([A-Z][a-z]?)_\{?(\d+)\}?/g,function(m,a,d){return a+d.split('').map(function(x){return SUB[x]}).join('')});
  return s;
}
function inlineFormat(str,tokens){
  var stash=function(html){
    if(!tokens)return html;
    var id=tokens.push(html)-1;
    return '\u0000K'+id+'\u0000';
  };
  return cleanMath(str.replace(/`([^`]+)`/g,function(_,code){return stash('<code>'+code+'</code>')}))
    .replace(/\*\*([^*]+)\*\*/g,'<strong>$1</strong>')
    .replace(/(^|[^*])\*([^*\n]+)\*/g,'$1<em>$2</em>');
}
function aiSafeUrl(u){return /^https?:\/\//i.test(String(u||''))?String(u):''}
/* cites: optional {web:true, list:[{n,url,domain}]} or {list:[{n,id,page}]}; turns [1] into a tappable chip that opens that page or link */
function citeHtml(html,cites){
  return html.replace(/\[(\d{1,2})\]/g,function(m,n){
    var s=null;n=Number(n);
    if(cites&&cites.list)for(var i=0;i<cites.list.length;i++)if(Number(cites.list[i].n)===n){s=cites.list[i];break}
    if(s&&cites.web&&aiSafeUrl(s.url))return '<a class="ai-cite" href="'+esc(s.url)+'" target="_blank" rel="noopener noreferrer" aria-label="Open source '+n+'">'+n+'</a>';
    if(s&&!cites.web&&s.id&&BYID[s.id])return '<button type="button" class="ai-cite" data-open-src="'+esc(s.id)+'" data-page="'+Number(s.page)+'" aria-label="Open source '+n+', page '+Number(s.page)+'">'+n+'</button>';
    return '<sup class="cite">'+n+'</sup>';
  });
}
function renderMarkdown(text,grounded,cites){
  var tokens=[];
  var stash=function(chunk){
    var id=tokens.push(chunk)-1;
    return '\u0000K'+id+'\u0000';
  };
  var safe=esc(text).replace(/\u0000/g,'');
  var blocks=safe.split(/```/);var html='';
  blocks.forEach(function(block,i){
    if(i%2===1){html+=stash('<pre><button type="button" class="ai-copycode" data-aicopycode aria-label="Copy code">Copy</button><code>'+block.replace(/^[a-zA-Z0-9]*\r?\n/,'')+'</code></pre>');return}
    var listType=null;var paragraph=[];var table=[];
    var flushParagraph=function(){if(paragraph.length)html+='<p>'+paragraph.map(function(l){return inlineFormat(l,tokens)}).join('<br>')+'</p>';paragraph=[]};
    var closeList=function(){if(listType)html+='</'+listType+'>';listType=null};
    var cells=function(r){return r.replace(/^\||\|$/g,'').split('|').map(function(c){return c.trim()})};
    var flushTable=function(){
      if(!table.length)return;
      var head=null,rows=table.slice();
      if(rows.length>1&&/^\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?$/.test(rows[1])){head=cells(rows[0]);rows=rows.slice(2)}
      html+='<div class="ai-tablewrap"><table>'+(head?'<thead><tr>'+head.map(function(c){return '<th>'+inlineFormat(c,tokens)+'</th>'}).join('')+'</tr></thead>':'')
        +'<tbody>'+rows.map(function(r){return '<tr>'+cells(r).map(function(c){return '<td>'+inlineFormat(c,tokens)+'</td>'}).join('')+'</tr>'}).join('')+'</tbody></table></div>';
      table=[];
    };
    block.split('\n').forEach(function(rawLine){
      var line=rawLine.trim();
      var bullet=line.match(/^[-*]\s+(.*)/);
      var numbered=line.match(/^\d+[.)]\s+(.*)/);
      var heading=line.match(/^#{1,6}\s+(.*)/);
      if(/^\|.*\|$/.test(line)){flushParagraph();closeList();table.push(line);return}
      if(table.length)flushTable();
      if(!line){flushParagraph();closeList()}
      else if(heading){flushParagraph();closeList();html+='<h4>'+inlineFormat(heading[1],tokens)+'</h4>'}
      else if(bullet||numbered){flushParagraph();var type=bullet?'ul':'ol';if(listType!==type){closeList();html+='<'+type+'>';listType=type}html+='<li>'+inlineFormat((bullet||numbered)[1],tokens)+'</li>'}
      else{closeList();paragraph.push(line)}
    });
    flushTable();flushParagraph();closeList();
  });
  if(grounded)html=citeHtml(html,cites);
  return html.replace(/\u0000K(\d+)\u0000/g,function(_,idx){return tokens[Number(idx)]});
}

/* ----- bubbles ----- */
function nearBottom(el){return el.scrollHeight-el.scrollTop-el.clientHeight<90}
function scrollChat(force){var m=$('chatMessages');if(m&&(force||nearBottom(m)))m.scrollTop=m.scrollHeight}
function appendBubble(className,content,asHtml,noSpeech){
  var chatMessages=$('chatMessages');
  var stick=nearBottom(chatMessages)||className==='user';
  var bubble=document.createElement('div');
  bubble.className='chat-bubble '+className;
  if(asHtml)bubble.innerHTML=content;else bubble.innerText=content;
  if(className==='bot'&&!noSpeech){
    var btn=document.createElement('button');
    btn.className='speech-bubble-btn';
    btn.type='button';
    btn.setAttribute('data-read-aloud','1');
    btn.setAttribute('aria-label','Read answer aloud');
    btn.title='Read aloud';
    btn.innerHTML='<i class="fa-solid fa-volume-high"></i>';
    bubble.appendChild(btn);
  }
  chatMessages.appendChild(bubble);if(stick)chatMessages.scrollTop=chatMessages.scrollHeight;return bubble;
}
function newAnswerBubble(label){
  return appendBubble('bot ai-answer pending','<div class="ai-typing" role="status"><span class="ai-dots" aria-hidden="true"><i></i><i></i><i></i></span><span class="ai-typing-label">'+esc(label)+'</span></div>',true,true);
}
function setTypingLabel(b,label){var el=b&&b.querySelector('.ai-typing-label');if(el)el.textContent=label}
function streamPaint(b,text){
  var html=renderMarkdown(text,false).replace(/(<\/(?:p|li|h4)>)(?![\s\S]*<\/(?:p|li|h4)>)/,'<span class="ai-caret" aria-hidden="true"></span>$1');
  b.classList.remove('pending');b.classList.add('streaming');
  b.innerHTML='<div class="ai-body">'+html+'</div>';
}
function clearChat(){
  aiGen++;if(aiCtl){try{aiCtl.abort()}catch(e){}}aiCtl=null;
  if(typeof stopReadAloud==='function')stopReadAloud();
  if(aiThinkModalTarget==='live')closeThinkModal();
  activeLiveThink=null;
  isSending=false;setSendState(false,false);
  var cm=$('chatMessages');if(cm)cm.removeAttribute('aria-busy');
  chatHistory=[];var n=aiQuickList().length;aiQuickIndex=n?(aiQuickIndex+4)%n:0;
  setAiWeb(false);setAiStrong(false);window.LFHS_HINT=false;
  var hb=document.querySelector('[data-aihint]');if(hb){hb.setAttribute('aria-pressed','false');hb.classList.remove('on')}
  aiMarkTools();
  setAiMode(null);renderHero();setAiIdle();
}
var AI_ANS=[];
var activeLiveThink=null;
var aiThinkModalTarget=null;
function formatThinkDur(ms){return Math.max(1,Math.round((ms||0)/1000))+'s'}
function thinkSummaryHtml(label,live,enlargeVal){
  return '<span class="ai-think-lead">'
    +(live?'<span class="ai-think-dot" aria-hidden="true"></span>':'<i class="fa-solid fa-brain" aria-hidden="true"></i>')
    +'<span class="ai-think-label">'+esc(label)+'</span></span>'
    +'<span class="ai-think-tools">'
    +'<button type="button" class="ai-think-enlarge" data-aithink-enlarge="'+esc(String(enlargeVal))+'" aria-label="Enlarge reasoning" title="Enlarge reasoning"><i class="fa-solid fa-up-right-and-down-left-from-center" aria-hidden="true"></i></button>'
    +'<i class="fa-solid fa-chevron-down ai-think-chev" aria-hidden="true"></i></span>';
}
function thinkHtml(thought,idx,label,isOpen){
  if(!thought)return '';
  return '<details class="ai-think" data-ai-think'+(isOpen?' open':'')+'>'
    +'<summary class="ai-think-sum">'+thinkSummaryHtml(label||'Thought process',false,idx)+'</summary>'
    +'<div class="ai-think-body"><div class="ai-think-text">'+esc(thought)+'</div></div></details>';
}
function ensureThinkModal(){
  var m=$('aiThinkModal');if(m)return m;
  m=document.createElement('div');
  m.id='aiThinkModal';
  m.className='modal-back ai-think-back';
  m.setAttribute('role','dialog');
  m.setAttribute('aria-modal','true');
  m.setAttribute('aria-labelledby','aiThinkModalTitle');
  m.innerHTML='<div class="modal ai-think-modal">'
    +'<div class="ai-think-mhead">'
    +'<div class="ai-think-mmeta"><i class="fa-solid fa-brain" aria-hidden="true"></i><div><h3 id="aiThinkModalTitle">Reasoning</h3><span id="aiThinkModalSub"></span></div></div>'
    +'<div class="ai-think-macts">'
    +'<button type="button" class="btn btn-ghost btn-sm" id="aiThinkCopyBtn" aria-label="Copy reasoning"><i class="fa-regular fa-copy" aria-hidden="true"></i><span>Copy</span></button>'
    +'<button type="button" class="icon-btn ai-think-close" id="aiThinkCloseBtn" aria-label="Close reasoning"><i class="fa-solid fa-xmark" aria-hidden="true"></i></button>'
    +'</div></div>'
    +'<div class="ai-think-mbody" id="aiThinkModalBody"><div class="ai-think-mtext" id="aiThinkModalText"></div></div></div>';
  document.body.appendChild(m);
  m.addEventListener('click',function(e){if(e.target===m)closeThinkModal()});
  if(window.LFHSA11y)window.LFHSA11y.bindDialogTrap(m);
  m.querySelector('#aiThinkCloseBtn').addEventListener('click',closeThinkModal);
  m.querySelector('#aiThinkCopyBtn').addEventListener('click',function(){
    var el=$('aiThinkModalText'),txt=el?el.textContent:'';if(!txt)return;
    (navigator.clipboard&&navigator.clipboard.writeText?navigator.clipboard.writeText(txt):Promise.reject()).then(function(){toast('Reasoning copied')}).catch(function(){toast('Could not copy on this device')});
  });
  return m;
}
var aiThinkLastFocused=null;
function openThinkModal(target){
  var m=ensureThinkModal(),sub=$('aiThinkModalSub'),body=$('aiThinkModalBody'),txt=$('aiThinkModalText');
  var src=(target==='live')?activeLiveThink:AI_ANS[Number(target)];
  if(!src||!src.t)return;
  if(!m.classList.contains('show'))aiThinkLastFocused=document.activeElement;
  aiThinkModalTarget=target;
  if(sub)sub.textContent=src.tl||(target==='live'?'Thinking...':'Thought process');
  if(txt)txt.textContent=src.t;
  m.classList.add('show');
  if(typeof syncModalScrollLock==='function')syncModalScrollLock();else document.body.classList.add('modal-open');
  if(body)body.scrollTop=0;
  var cb=$('aiThinkCloseBtn');if(cb)cb.focus({preventScroll:true});
}
function syncLiveThinkModal(){
  if(aiThinkModalTarget!=='live'||!activeLiveThink)return;
  var m=$('aiThinkModal');if(!m||!m.classList.contains('show'))return;
  var body=$('aiThinkModalBody'),txt=$('aiThinkModalText'),sub=$('aiThinkModalSub');
  var stick=body?nearBottom(body):false;
  if(sub)sub.textContent=activeLiveThink.tl||'Thinking...';
  if(txt)txt.textContent=activeLiveThink.t||'';
  if(body&&stick)body.scrollTop=body.scrollHeight;
}
function closeThinkModal(){
  var m=$('aiThinkModal');
  if(m)m.classList.remove('show');
  aiThinkModalTarget=null;
  if(typeof syncModalScrollLock==='function')syncModalScrollLock();else if(!document.querySelector('.modal-back.show,.pdf-modal-back.show'))document.body.classList.remove('modal-open');
  var lf=aiThinkLastFocused;aiThinkLastFocused=null;
  if(lf&&lf.isConnected&&lf.focus){try{lf.focus()}catch(e){}}
}
function aiCtx(extra){var c={cls:state.dashClass,action:'chat'};for(var k in extra)c[k]=extra[k];if(window.LFHS_HINT&&c.action==='chat')c.hint=true;return c}
function aiQuickList(){
  var out=[],seen={};
  try{(window.LFHS_PDFS||[]).forEach(function(p){
    if(String(p.cls).split('-').indexOf(state.dashClass)===-1)return;
    var m=/\bCh\.?\s*\d+\s*[:.\-]\s*(.{4,40})$/i.exec(p.title||'');if(!m)return;
    var t=m[1].replace(/\s+/g,' ').replace(/\s*[\u2014\u2013-]\s*(question bank|notes?|worksheets?|revision|summary|mcq|previous).*$/i,'').trim();if(t.length<4)return;if(seen[t.toLowerCase()])return;seen[t.toLowerCase()]=1;out.push(t)});}catch(e){}
  var mix=[];out.sort(function(a,b){return a<b?-1:1});
  var step=Math.max(1,Math.floor(out.length/8));
  for(var i=0;i<out.length&&mix.length<8;i+=step)mix.push((mix.length%2?'Explain ':'Summarize ')+out[i]);
  return mix.concat(AI_QUICK);
}
function setAiTools(open){
  var m=$('aiTools'),b=$('aiToolsBtn');if(!m||!b)return;
  m.hidden=!open;b.setAttribute('aria-expanded',open?'true':'false');
  b.innerHTML=open?'<i class="fa-solid fa-xmark" aria-hidden="true"></i>':'<i class="fa-solid fa-plus" aria-hidden="true"></i>';
}
function kbCall(ctx,messages,ms){
  var ctl=window.AbortController?new AbortController():null;var timer=ctl?setTimeout(function(){ctl.abort()},ms||27000):0;
  return fetch('/api/chat?provider=auto',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({messages:messages||[{role:'user',text:ctx.topic||'topic'}],ctx:ctx}),signal:ctl?ctl.signal:undefined})
    .then(function(res){return res.json().catch(function(){return {}}).then(function(d){return {ok:res.ok,status:res.status,data:d}})})
    .catch(function(){return {ok:false,status:0,data:{}}})
    .then(function(r){clearTimeout(timer);if(r.ok||(r.data&&r.data.noEvidence))return r.data;var e=new Error((r.data&&r.data.error)||('http '+r.status));e.status=r.status;e.data=r.data;throw e});
}
/* streaming chat: the server sends small JSON lines (status, text pieces, done). Falls back to a normal reply if the server does not stream. */
function hasStream(){return !!(window.fetch&&window.AbortController&&window.TextDecoder&&window.ReadableStream)}
function chatStream(ctx,messages,h){
  var ctl=new AbortController();aiCtl=ctl;
  var timer=setTimeout(function(){h.timedOut=true;ctl.abort()},58000);
  return fetch('/api/chat?provider=auto',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({messages:messages,ctx:ctx,stream:true}),signal:ctl.signal}).then(function(res){
    var ct=res.headers.get('content-type')||'';
    if(!res.ok||ct.indexOf('ndjson')<0||!res.body||!res.body.getReader){
      return res.json().catch(function(){return {}}).then(function(d){
        if(res.ok&&d&&d.reply){h.done(d);return}
        var e=new Error((d&&d.error)||('http '+res.status));e.status=res.status;e.data=d;throw e;
      });
    }
    var reader=res.body.getReader(),dec=new TextDecoder('utf-8'),buf='';
    function line(raw){
      raw=raw.trim();if(!raw)return;var ev;try{ev=JSON.parse(raw)}catch(x){return}
      if(ev.type==='status')h.status(ev);
      else if(ev.type==='thought'){if(h.thought)h.thought(ev.text||'')}
      else if(ev.type==='thought_reset'){if(h.thoughtReset)h.thoughtReset()}
      else if(ev.type==='delta')h.delta(ev.text||'');
      else if(ev.type==='done')h.done(ev.data);
      else if(ev.type==='error'){var e=new Error(ev.error||'The AI could not answer right now.');e.status=502;e.data={error:ev.error};throw e}
    }
    function pump(){return reader.read().then(function(r){
      if(r.done){buf+=dec.decode();if(buf.trim())line(buf);h.ended();return}
      buf+=dec.decode(r.value,{stream:true});var i;
      while((i=buf.indexOf('\n'))>=0){var l=buf.slice(0,i);buf=buf.slice(i+1);line(l)}
      return pump();
    })}
    return pump();
  }).then(function(){clearTimeout(timer)},function(err){clearTimeout(timer);throw err});
}
function srcMedium(s){return s&&s.medium&&s.medium!=='english'?({malayalam:'Malayalam textbook',hindi:'Hindi textbook'}[s.medium]||s.medium):''}
function srcName(s){var r=BYID[s.id];return (r?r.title:s.id)+' p.'+Number(s.page)+(srcMedium(s)?' ('+srcMedium(s)+')':'')}
function srcHtml(d){
  var rows=[];
  if(d.web){
    var chip=function(s,numbered){var u=aiSafeUrl(s.url);if(!u)return '';return '<a class="ai-srclink ai-chip" href="'+esc(u)+'" target="_blank" rel="noopener noreferrer" title="'+esc(s.title||s.domain||u)+'">'+(numbered?'<b>'+Number(s.n)+'</b>':'<i class="fa-solid fa-link" aria-hidden="true"></i>')+'<span>'+esc(s.domain||s.title||u)+'</span></a>'};
    var ws=(d.webSources||[]).map(function(s){return chip(s,true)}).join(''),wo=(d.webOthers||[]).map(function(s){return chip(s,false)}).join('');
    if(ws)rows.push('<div class="ai-src-row"><span class="ai-src-label">Sources</span>'+ws+'</div>');
    if(wo)rows.push('<div class="ai-src-row"><span class="ai-src-label">'+(ws?'Also searched':'Pages searched')+'</span>'+wo+'</div>');
  }else if(d.sources&&d.sources.length){
    var cited=d.sources.filter(function(s){return s.cited}),list=cited.length?cited:d.sources,seen={},items=[];
    list.forEach(function(s){var r=BYID[s.id];if(!r)return;var k=s.id+':'+s.page;if(seen[k])return;seen[k]=1;
      items.push('<button type="button" class="ai-srclink ai-chip" data-open-src="'+esc(s.id)+'" data-page="'+Number(s.page)+'" title="'+esc(r.title+' \u00b7 p.'+Number(s.page)+(s.chapter?' \u00b7 '+s.chapter:'')+(srcMedium(s)?' \u00b7 '+srcMedium(s):''))+'"><b>'+Number(s.n)+'</b><span>'+esc(r.title)+' \u00b7 p.'+Number(s.page)+'</span></button>')});
    if(items.length)rows.push('<div class="ai-src-row"><span class="ai-src-label">Sources</span>'+items.join('')+'</div>');
  }
  return rows.length?'<div class="ai-src">'+rows.join('')+'</div>':'';
}
function aiNotes(d){
  var n=[];
  function note(kind,icon,txt){n.push('<div class="ai-badge ai-note '+kind+'"><i class="fa-solid '+icon+'" aria-hidden="true"></i><span>'+txt+'</span></div>')}
  if(d.web){
    note('web','fa-globe',d.webAuto?'Searched the web because you asked. This is not from your textbooks.':'From the web, not your textbooks.');
    if(d.unverified)note('warn','fa-triangle-exclamation','I could not match this to a source, so treat it as unconfirmed. Open the links to check it.');
    else if(d.unsure)note('warn','fa-circle-question','I am not fully sure about this. Please check the sources or ask a teacher.');
  }else{
    if(d.supplementary)note('gen','fa-triangle-exclamation','General answer, not from your textbooks. It may go beyond your syllabus.');
    if(d.unsure&&!d.supplementary&&d.unverified)note('warn','fa-circle-question','I am not fully sure about this and could not tie it to a page. Please check your textbook or ask a teacher.');
    else if(d.unsure)note('warn','fa-circle-question','I am not fully sure about this. Please check your textbook or ask a teacher.');
    else if(d.unverified&&!d.supplementary)note('warn','fa-triangle-exclamation','I could not tie this to a page. Please check your textbook.');
  }
  if(d.strongFallback)note('warn','fa-brain','Strong reasoning was unavailable just now, so a normal model answered.');
  if(d.cut)note('warn','fa-scissors','This reply was cut off. Say "continue" to get the rest.');
  if(d.stopped)note('gen','fa-circle-stop','You stopped this reply, so it may be incomplete.');
  return n.length?'<div class="ai-notes">'+n.join('')+'</div>':'';
}
function sendMessage(opts){
  opts=(opts&&typeof opts==='object'&&!opts.target&&!opts.type)?opts:{};
  var input=$('userInput');
  var action=opts.action||'chat';
  var typed=(opts.text||input.value).trim();
  if(isSending)return;
  if(!opts.action&&!opts.text&&aiMode){ /* a study tool was armed from the chips: the typed text is its topic or passage */
    if(!typed){toast('Type your answer in the box first.');return}
    var m=aiMode;setAiMode(null);input.value='';fitInput();
    if(m==='explain')return sendMessage({action:'explain',text:'Explain this passage: '+typed.slice(0,100),topic:typed.slice(0,160),passage:typed});
    return sendMessage({action:m,text:(m==='revision'?'Revision sheet: ':'Past questions on: ')+typed,topic:typed});
  }
  var text=typed;if(!text)return;
  var topic=opts.topic||text;
  setAiTools(false);hideHero();
  var gen=aiGen,useStream=action==='chat'&&hasStream(),webNow=action==='chat'&&aiWebOn,strongNow=aiStrongOn&&action!=='important';
  isSending=true;
  var cmStart=$('chatMessages');if(cmStart)cmStart.setAttribute('aria-busy','true');
  appendBubble('user',text,false);if(!opts.text){input.value='';fitInput()}
  if(action==='chat')chatHistory.push({role:'user',text:text});
  var bubble=newAnswerBubble(webNow?'Searching the web...':strongNow?'Thinking it through...':(action==='chat'?'Thinking...':(action==='explain'?'Reading your textbooks...':'Searching your textbooks...')));
  setAiStatus(webNow?'Searching the web...':'Working...',webNow?'web':'busy');
  setSendState(true,useStream);
  var ctx=aiCtx(action==='chat'?{web:aiWebOn}:{action:action,topic:topic,passage:opts.passage||''});if(strongNow)ctx.strong=true;
  var acc='',thoughtAcc='',thinkStart=0,thinkMs=0,thinkOpen=true,thinkTimer=0,queued=false,finished=false,lastProv='',h={};
  function alive(){return gen===aiGen}
  function stopThinkTimer(){if(thinkTimer){clearInterval(thinkTimer);thinkTimer=0}}
  function liveThinkLabel(){return thinkMs?('Thought for '+formatThinkDur(thinkMs)):thinkStart?('Thinking... '+formatThinkDur(Date.now()-thinkStart)):'Thinking...'}
  function finalThinkLabel(){return thinkMs?('Thought for '+formatThinkDur(thinkMs)):(thinkStart?('Thought for '+formatThinkDur(Date.now()-thinkStart)):'Thought process')}
  function ensureLiveThinkEl(){
    var el=bubble.querySelector('.ai-think');
    if(!el){
      el=document.createElement('details');
      el.className='ai-think';
      el.setAttribute('data-ai-think','1');
      if(thinkOpen)el.open=true;
      el.innerHTML='<summary class="ai-think-sum">'+thinkSummaryHtml(liveThinkLabel(),!acc,'live')+'</summary><div class="ai-think-body"><div class="ai-think-text"></div></div>';
      el.addEventListener('toggle',function(){thinkOpen=el.open});
      bubble.insertBefore(el,bubble.firstChild);
    }
    return el;
  }
  function updateLiveThinkDom(){
    if(!thoughtAcc)return;
    var typing=bubble.querySelector('.ai-typing');if(typing)typing.remove();
    bubble.classList.remove('pending');bubble.classList.add('streaming');
    var el=ensureLiveThinkEl(),live=!acc;
    el.setAttribute('data-live',live?'1':'0');
    var sum=el.querySelector('.ai-think-sum');
    if(sum){
      var wasLive=sum.getAttribute('data-is-live');
      var lbl=liveThinkLabel();
      if(wasLive!==String(live)){
        sum.setAttribute('data-is-live',String(live));
        sum.innerHTML=thinkSummaryHtml(lbl,live,'live');
      }else{
        var labEl=sum.querySelector('.ai-think-label');if(labEl)labEl.textContent=lbl;
      }
    }
    var box=el.querySelector('.ai-think-body'),txtEl=el.querySelector('.ai-think-text');
    var stickBox=box&&el.open?nearBottom(box):false;
    if(txtEl)txtEl.textContent=thoughtAcc;
    if(box&&stickBox)box.scrollTop=box.scrollHeight;
    activeLiveThink={gen:gen,t:thoughtAcc,tl:liveThinkLabel()};
    syncLiveThinkModal();
  }
  function dropHistory(){if(action==='chat'&&chatHistory.length&&chatHistory[chatHistory.length-1].role==='user')chatHistory.pop()}
  function paint(){
    queued=false;if(!alive()||finished)return;
    if(thoughtAcc)updateLiveThinkDom();
    if(acc){
      var typing=bubble.querySelector('.ai-typing');if(typing)typing.remove();
      bubble.classList.remove('pending');bubble.classList.add('streaming');
      var bodyEl=bubble.querySelector('.ai-body');
      if(!bodyEl){bodyEl=document.createElement('div');bodyEl.className='ai-body';bubble.appendChild(bodyEl)}
      var html=renderMarkdown(acc,false).replace(/(<\/(?:p|li|h4)>)(?![\s\S]*<\/(?:p|li|h4)>)/,'<span class="ai-caret" aria-hidden="true"></span>$1');
      bodyEl.innerHTML=html;
    }
    scrollChat(false);
  }
  function showReply(d){
    if(!alive()||finished)return;finished=true;stopThinkTimer();var stick=nearBottom($('chatMessages'));
    var fullThought=(d.thought&&String(d.thought).trim())||thoughtAcc.trim();
    var tl=fullThought?finalThinkLabel():'';
    if(action==='chat')chatHistory.push({role:'model',text:d.reply});
    var idx=AI_ANS.push({q:text,a:d.reply,t:fullThought,tl:tl,s:(d.sources||[]).map(function(x){return {id:x.id,page:x.page}}),w:(d.webSources||[]).map(function(x){return {t:x.domain,u:x.url}})})-1;
    if(activeLiveThink&&activeLiveThink.gen===gen){
      var wasLiveOpen=aiThinkModalTarget==='live';
      activeLiveThink=null;
      if(wasLiveOpen){if(fullThought){aiThinkModalTarget=String(idx);var ms=$('aiThinkModalSub'),mt=$('aiThinkModalText');if(ms)ms.textContent=tl;if(mt)mt.textContent=fullThought}else closeThinkModal()}
    }
    var cites=d.web?{web:true,list:d.webSources||[]}:{list:d.sources||[]};
    var body=renderMarkdown(d.reply,d.grounded,cites);
    var more=d.grounded&&!d.web&&action==='chat'?'<button type="button" class="tx" data-aifollow="revision" data-q="'+esc(text)+'">Revision sheet</button>':'';
    var acts='<div class="ai-acts"><button type="button" class="ic" data-aicopy="'+idx+'" aria-label="Copy answer" title="Copy"><i class="fa-regular fa-copy" aria-hidden="true"></i></button>'
      +'<button type="button" class="ic" data-aisave="'+idx+'" aria-label="Save answer" title="Save"><i class="fa-regular fa-bookmark" aria-hidden="true"></i></button>'
      +'<button type="button" class="ic speech-bubble-btn" data-read-aloud="1" aria-label="Read answer aloud" title="Read aloud"><i class="fa-solid fa-volume-high" aria-hidden="true"></i></button>'
      +(action==='chat'?'<button type="button" class="tx" data-aifollow="chat" data-q="Explain that again in simpler words">Simpler</button>':'')+more+'</div>';
    var suggest=d.web&&d.suggest?'<div class="ai-suggest"><iframe class="ai-suggest-frame" sandbox="allow-popups allow-popups-to-escape-sandbox" title="Google Search suggestions" referrerpolicy="no-referrer" loading="lazy"></iframe></div>':'';
    bubble.className='chat-bubble bot ai-answer';
    bubble.innerHTML=aiNotes(d)+thinkHtml(fullThought,idx,tl,false)+'<div class="ai-body">'+body+'</div>'+srcHtml(d)+suggest+acts;
    var fr=bubble.querySelector('.ai-suggest-frame');
    if(fr)fr.srcdoc='<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'; img-src https: data:;">'+d.suggest;
    if(d.provider){lastProv=d.provider;$('chatStatus').title='via '+d.provider}
    if(stick)scrollChat(true);
  }
  function showNoEvidence(d){
    if(!alive()||finished)return;finished=true;stopThinkTimer();activeLiveThink=null;if(aiThinkModalTarget==='live')closeThinkModal();dropHistory();
    bubble.className='chat-bubble bot ai-answer';bubble.innerHTML='<div class="ai-body"><p>'+esc(d.reply||'I could not find enough information in your materials.')+'</p></div>';
  }
  function showError(e){
    if(!alive()||finished)return;finished=true;stopThinkTimer();activeLiveThink=null;if(aiThinkModalTarget==='live')closeThinkModal();dropHistory();
    var st=e&&e.status,d=e&&e.data;
    bubble.className='chat-bubble bot error';
    if(st===0){bubble.innerHTML='<i class="fa-solid fa-plug-circle-xmark" aria-hidden="true"></i> <strong>The AI helper is offline right now.</strong><br>You can still <a href="'+nhash(state.dashClass,'-','all')+'">browse Class '+state.dashClass+' resources</a> or use the search bar.';return}
    bubble.innerHTML='<i class="fa-solid fa-triangle-exclamation" aria-hidden="true"></i> '+esc((d&&d.error)||'The AI assistant could not answer right now. Please try again.')+' Your resource library and PDFs still work.';
  }
  h.status=function(ev){
    if(!alive()||finished)return;
    if(ev.stage==='web'){setTypingLabel(bubble,'Searching the web...');setAiStatus('Searching the web...','web')}
    else if(ev.stage==='writing'){
      var l=ev.grounded?('Reading '+ev.passages+' passage'+(ev.passages===1?'':'s')+' from your '+aiClassLabel()+' textbooks...'):'Thinking...';
      if(bubble.classList.contains('pending'))setTypingLabel(bubble,l);
      setAiStatus(ev.grounded?'Reading your textbooks...':'Thinking...','busy');
    }
  };
  h.thought=function(t){
    if(!alive()||finished||!t)return;
    if(!thinkStart){
      thinkStart=Date.now();
      thinkTimer=setInterval(function(){
        if(!alive()||finished||acc){stopThinkTimer();return}
        var lbl=liveThinkLabel();
        var labEl=bubble.querySelector('.ai-think-label');if(labEl)labEl.textContent=lbl;
        if(activeLiveThink&&activeLiveThink.gen===gen){activeLiveThink.tl=lbl;syncLiveThinkModal()}
      },1000);
    }
    thoughtAcc+=t;
    if(!queued){queued=true;(window.requestAnimationFrame||setTimeout)(paint)}
  };
  h.thoughtReset=function(){
    if(!alive()||finished||acc)return;
    stopThinkTimer();thoughtAcc='';thinkStart=0;thinkMs=0;thinkOpen=true;
    var el=bubble.querySelector('.ai-think');if(el)el.remove();
    if(activeLiveThink&&activeLiveThink.gen===gen){activeLiveThink.t='';activeLiveThink.tl='Switching model...';syncLiveThinkModal()}
    if(!bubble.querySelector('.ai-typing')){
      bubble.classList.remove('streaming');bubble.classList.add('pending');
      bubble.innerHTML='<div class="ai-typing" role="status"><span class="ai-dots" aria-hidden="true"><i></i><i></i><i></i></span><span class="ai-typing-label">Trying another model...</span></div>';
    }
  };
  h.delta=function(t){
    if(!alive()||finished)return;
    if(thinkStart&&!thinkMs){thinkMs=Date.now()-thinkStart;stopThinkTimer()}
    acc+=t;if(!queued){queued=true;(window.requestAnimationFrame||setTimeout)(paint)}
  };
  h.done=function(d){if(d&&d.noEvidence)showNoEvidence(d);else if(d&&d.reply)showReply(d);else showError({status:502,data:{}})};
  h.ended=function(){};
  var run=useStream?chatStream(ctx,chatHistory,h):kbCall(ctx,action==='chat'?chatHistory:[{role:'user',text:topic}],webNow||strongNow?58000:0).then(h.done);
  run.catch(function(e){
    if(!alive()||finished)return;
    if(e&&e.name==='AbortError'){
      stopThinkTimer();
      if(h.timedOut){showError({status:504,data:{error:'The AI took too long to answer. Please try again.'}});return}
      if(acc){showReply({reply:acc,thought:thoughtAcc,sources:[],grounded:false,stopped:true});return}
      activeLiveThink=null;if(aiThinkModalTarget==='live')closeThinkModal();
      finished=true;bubble.remove();dropHistory();return;
    }
    showError(e&&e.status!=null?e:{status:0,data:{}});
  }).then(function(){
    if(!alive())return;
    stopThinkTimer();
    if(!finished){ /* the stream closed without a final line: keep what arrived */
      if(acc)showReply({reply:acc,thought:thoughtAcc,sources:[],grounded:false,cut:true});else showError({status:502,data:{}});
    }
    isSending=false;aiCtl=null;setSendState(false,false);setAiIdle();
    var cmDone=$('chatMessages');if(cmDone)cmDone.removeAttribute('aria-busy');
    if(lastProv&&$('chatStatus'))$('chatStatus').title='via '+lastProv;
    var isTouch=window.matchMedia&&window.matchMedia('(pointer: coarse)').matches;
    if(!isTouch&&state.tab==='ai'&&!document.body.classList.contains('modal-open')&&!document.body.classList.contains('sheet-open')&&!document.querySelector('.modal-back.show,.pdf-modal-back.show')){
      input.focus({preventScroll:true});
    }
  });
}
function setSendState(sending,canStop){
  var b=$('sendBtn');if(!b)return;
  b.classList.toggle('is-stop',!!canStop);b.disabled=!!sending&&!canStop;
  b.setAttribute('aria-label',canStop?'Stop the reply':'Send message');
  b.innerHTML=canStop?'<i class="fa-solid fa-stop" aria-hidden="true"></i>':'<i class="fa-solid fa-arrow-up" aria-hidden="true"></i>';
  var t=$('userInput');b.classList.toggle('is-empty',!canStop&&!(t&&t.value.trim()));
}
function fitInput(){
  var t=$('userInput');if(!t)return;
  t.style.height='auto';t.style.height=Math.min(t.scrollHeight,132)+'px';
  var b=$('sendBtn');if(b&&!isSending)b.classList.toggle('is-empty',!t.value.trim());
}
function setAiMode(m){
  aiMode=m||null;var chip=$('aiMode'),lab=$('aiModeLabel'),inp=$('userInput');
  if(chip)chip.hidden=!aiMode;if(lab)lab.textContent=aiMode?AI_MODES[aiMode].label:'';
  if(inp){inp.placeholder=aiPlaceholder();if(aiMode)inp.focus({preventScroll:true})}
}
/* the switches live in the + menu, so a dot on + shows when one is on */
function aiMarkTools(){var b=$('aiToolsBtn');if(!b)return;var on=aiWebOn||aiStrongOn||!!window.LFHS_HINT;b.classList.toggle('has-on',on);b.setAttribute('aria-label',on?'Study tools (some options on)':'Study tools')}
function setAiStrong(on){
  aiStrongOn=!!on;var b=$('aiStrongBtn');aiMarkTools();
  if(b){b.setAttribute('aria-checked',aiStrongOn?'true':'false');b.classList.toggle('on',aiStrongOn)}
}
function setAiWeb(on){
  aiWebOn=!!on;var b=$('aiWebBtn');aiMarkTools();
  if(b){b.setAttribute('aria-checked',aiWebOn?'true':'false');b.classList.toggle('on',aiWebOn)}
  var inp=$('userInput');if(inp)inp.placeholder=aiPlaceholder();
  if(!isSending)setAiIdle();
}
/* the chat fills the screen under the header on phones; recalculated when the tab opens, the phone turns or the keyboard moves things */
var fitQueued=false;
function fitAiHeight(){
  fitQueued=false;
  var c=document.querySelector('.chat-container');if(!c||c.classList.contains('ai-full'))return;
  if(window.innerWidth>720||state.tab!=='ai'){c.style.height='';return}
  var nav=document.querySelector('.bottom-nav'),vv=window.visualViewport,vh=(vv&&vv.height)||window.innerHeight;
  var kb=vv&&(window.innerHeight-vv.height)>120,navH=(!kb&&nav)?nav.getBoundingClientRect().height:0;
  var top=c.getBoundingClientRect().top-(vv?vv.offsetTop:0);
  c.style.height=Math.max(220,Math.floor(vh-Math.max(0,top)-navH-8))+'px';
}
function queueFit(){if(fitQueued)return;fitQueued=true;(window.requestAnimationFrame||setTimeout)(fitAiHeight)}
function onAiTabShown(isAi){
  document.body.classList.toggle('on-ai',!!isAi);
  if(!isAi){if(typeof stopReadAloud==='function')stopReadAloud();return}
  if(!chatHistory.length&&!isSending)renderHero();
  if(!isSending)setAiIdle();
  if(window.innerWidth<=720)window.scrollTo(0,0);
  queueFit();
}
window.addEventListener('resize',queueFit);window.addEventListener('orientationchange',queueFit);
if(window.visualViewport){window.visualViewport.addEventListener('resize',queueFit);window.visualViewport.addEventListener('scroll',queueFit)}
function aiSavedList(){var v=store.get('lfhs.aiSaved',[]);return Array.isArray(v)?v:[]}
function showSavedAnswers(){
  hideHero();
  var l=aiSavedList();
  if(!l.length){appendBubble('bot','No saved answers yet. Tap the bookmark under an answer to keep it on this device.',false);return}
  appendBubble('bot','<strong>Saved answers</strong>'+l.slice().reverse().map(function(x){return '<div class="ai-saved-item"><strong>'+esc(x.q)+'</strong><br>'+esc(String(x.a).slice(0,220))+(String(x.a).length>220?'...':'')+'<div class="ai-acts"><button type="button" data-aisaved-del="'+esc(String(x.id||x.t))+'">Delete</button></div></div>'}).join(''),true);
}
document.addEventListener('click',function(e){
  var tools=$('aiTools');
  if(tools&&!tools.hidden&&!e.target.closest('#aiTools,#aiToolsBtn'))setAiTools(false);
  var t=e.target.closest('#aiToolsBtn,#aiWebBtn,#aiStrongBtn,#aiModeX,[data-aiact],[data-open-src],[data-aicopy],[data-aisave],[data-aifollow],[data-aisaved-del],[data-aicopycode],[data-aithink-enlarge]');if(!t)return;
  if(t.dataset.aithinkEnlarge!==undefined){e.preventDefault();e.stopPropagation();openThinkModal(t.dataset.aithinkEnlarge);return}
  if(t.id==='aiToolsBtn'){setAiTools(tools.hidden);return}
  if(t.id==='aiWebBtn'){setAiWeb(!aiWebOn);if(aiWebOn)toast('Web search is on. Answers will come from the web, not your textbooks.');return}
  if(t.id==='aiStrongBtn'){setAiStrong(!aiStrongOn);if(aiStrongOn)toast('Strong reasoning is on. Answers think longer, so they take more time.');return}
  if(t.id==='aiModeX'){setAiMode(null);return}
  if(t.dataset.aicopycode!==undefined){var pre=t.closest('pre'),cd=pre&&pre.querySelector('code');if(!cd)return;
    (navigator.clipboard&&navigator.clipboard.writeText?navigator.clipboard.writeText(cd.textContent):Promise.reject()).then(function(){toast('Code copied')}).catch(function(){toast('Could not copy on this device')});return}
  if(t.dataset.openSrc){openPdfViewer(t.dataset.openSrc,Number(t.dataset.page)||1);return}
  if(t.dataset.aicopy!==undefined){var a=AI_ANS[Number(t.dataset.aicopy)];if(!a)return;
    var txt=a.a+(a.s.length?'\n\nSources:\n'+a.s.map(srcName).join('\n'):'')+((a.w&&a.w.length)?'\n\nSources:\n'+a.w.map(function(x){return x.t+' - '+x.u}).join('\n'):'');
    (navigator.clipboard&&navigator.clipboard.writeText?navigator.clipboard.writeText(txt):Promise.reject()).then(function(){toast('Answer copied')}).catch(function(){toast('Could not copy on this device')});return}
  if(t.dataset.aisave!==undefined){
    var s=AI_ANS[Number(t.dataset.aisave)];if(!s)return;
    var l=aiSavedList();
    var exists=l.some(function(x){return x&&x.q===s.q&&x.a===s.a});
    if(exists){
      l=l.filter(function(x){return !(x&&x.q===s.q&&x.a===s.a)});
      store.set('lfhs.aiSaved',l);
      t.setAttribute('aria-pressed','false');
      t.innerHTML='<i class="fa-regular fa-bookmark" aria-hidden="true"></i>';
      toast('Removed from saved answers');
    } else {
      var sid='ai'+Date.now().toString(36)+Math.floor(Math.random()*1296).toString(36);
      l.push({id:sid,q:s.q,a:s.a,s:s.s,w:s.w||[],t:Date.now()});
      store.set('lfhs.aiSaved',l.slice(-30));
      t.setAttribute('aria-pressed','true');
      t.innerHTML='<i class="fa-solid fa-bookmark" aria-hidden="true"></i>';
      toast('Answer saved on this device');
    }
    return;
  }
  if(t.dataset.aisavedDel){
    store.set('lfhs.aiSaved',aiSavedList().filter(function(x){return String(x.id||x.t)!==t.dataset.aisavedDel}));
    var item=t.closest('.ai-saved-item');
    if(item){
      var bubble=item.closest('.chat-bubble');
      item.remove();
      if(bubble&&!bubble.querySelector('.ai-saved-item')){
        var readBtn=bubble.querySelector('[data-read-aloud]');
        bubble.innerHTML='No saved answers yet. Tap the bookmark under an answer to keep it on this device.';
        if(readBtn)bubble.appendChild(readBtn);
      }
    }
    toast('Deleted');
    return;
  }
  if(t.dataset.aifollow){var q=t.dataset.q||'';if(t.dataset.aifollow==='chat'){sendMessage({text:q})}else sendMessage({action:t.dataset.aifollow,text:'Revision sheet: '+q.slice(0,80),topic:q});return}
  var act=t.dataset.aiact;setAiTools(false);if(act==='saved'){showSavedAnswers();return}
  if(isSending){toast('Please wait for the current AI reply to finish.');return}
  var inp=$('userInput'),typed=(inp.value||'').trim();
  if(!typed){setAiMode(act);return} /* nothing typed yet: arm the tool and ask for its topic in the box */
  setAiMode(null);inp.value='';fitInput();
  if(act==='explain')sendMessage({action:'explain',text:'Explain this passage: '+typed.slice(0,100),topic:typed.slice(0,160),passage:typed});
  else if(act==='revision')sendMessage({action:'revision',text:'Revision sheet: '+typed,topic:typed});
  else if(act==='important')sendMessage({action:'important',text:'Past questions on: '+typed,topic:typed});
});
var AI_API=false;
function fsEl(){return document.fullscreenElement||document.webkitFullscreenElement||null}
function paintAiFull(on){
  var c=document.querySelector('.chat-container');if(!c)return;
  c.classList.toggle('ai-full',!!on);
  document.body.classList.toggle('ai-open',!!on);
  if(on)c.style.height='';else queueFit();
  var b=$('aiFullBtn');
  if(b){b.innerHTML='<i class="fa-solid '+(on?'fa-compress':'fa-expand')+'" aria-hidden="true"></i>';b.setAttribute('aria-label',on?'Exit full screen':'Full screen')}
}
function setFullScreen(on){
  paintAiFull(!!on);
}
document.addEventListener('click',function(e){
  if(!e.target.closest('#aiFullBtn'))return;
  setFullScreen(!document.querySelector('.chat-container').classList.contains('ai-full'));
});
document.addEventListener('keydown',function(e){
  if(e.key!=='Escape')return;
  var tm=$('aiThinkModal');if(tm&&tm.classList.contains('show')){closeThinkModal();return}
  var c=document.querySelector('.chat-container');
  if(!c||!c.classList.contains('ai-full'))return;
  if($('offlineProgressOverlay')||document.querySelector('.modal-back.show,.pdf-modal-back.show,.sheet:not([hidden]),.filter-bottom-sheet:not([hidden])'))return;
  setFullScreen(false);
});
function handleKeyPress(e){if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();sendMessage()}}
if($('chatNewBtn'))$('chatNewBtn').addEventListener('click',function(){clearChat()});
if($('sendBtn'))$('sendBtn').addEventListener('click',function(){if(aiCtl)aiCtl.abort();else sendMessage()});
if($('userInput')){$('userInput').addEventListener('keydown',handleKeyPress);$('userInput').addEventListener('input',fitInput);$('userInput').addEventListener('focus',fitInput)}


