/* ---- Focus / Pomodoro Study Timer (AUD 4.4) ---- */
var FOCUS={min:25,sec:0,total:1500,running:false,timer:null};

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
    document.title=formatFocusTime(secRem)+' · Focus · LFHS Academic Hub';
  }
}

function focusTick(){
  if(FOCUS.sec>0){
    FOCUS.sec--;
  }else if(FOCUS.min>0){
    FOCUS.min--;
    FOCUS.sec=59;
  }else{
    clearInterval(FOCUS.timer);
    FOCUS.running=false;
    if(typeof stopFocusSound === 'function') stopFocusSound();
    updateFocusDisplay();
    document.title=(state.tab==='home'?'Dashboard':TITLES[state.tab])+' - LFHS Academic Hub';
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
    clearInterval(FOCUS.timer);
    FOCUS.running=false;
    if(typeof stopFocusSound === 'function') stopFocusSound();
    updateFocusDisplay();
    document.title=(state.tab==='home'?'Dashboard':TITLES[state.tab])+' - LFHS Academic Hub';
  }else{
    if(FOCUS.min===0&&FOCUS.sec===0)resetFocus();
    FOCUS.running=true;
    updateFocusDisplay();
    if(typeof playFocusSound === 'function'){
      var sel = $('focusSoundSelect');
      if(sel) playFocusSound(sel.value);
    }
    clearInterval(FOCUS.timer);
    FOCUS.timer=setInterval(focusTick,1000);
  }
}

function resetFocus(){
  clearInterval(FOCUS.timer);
  FOCUS.running=false;
  if(typeof stopFocusSound === 'function') stopFocusSound();
  var activeBtn=document.querySelector('.focus-mode.on');
  var m=activeBtn?Number(activeBtn.dataset.min)||25:25;
  FOCUS.min=m;FOCUS.sec=0;FOCUS.total=m*60;
  updateFocusDisplay();
  document.title=(state.tab==='home'?'Dashboard':TITLES[state.tab])+' - LFHS Academic Hub';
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
  document.title=(state.tab==='home'?'Dashboard':TITLES[state.tab])+' - LFHS Academic Hub';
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
    var t=$('taskTitle').value;var s=$('taskSubject').value;var d=$('taskDue').value;
    if(addTask(t,s,d)){$('taskTitle').value='';$('taskDue').value='';renderPlanner()}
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
  button.addEventListener('click',function(){toastEl.classList.remove('show');action()},{once:true});
  toastEl.appendChild(text);toastEl.appendChild(button);toastEl.classList.add('has-action','show');
  toastTimer=setTimeout(function(){toastEl.classList.remove('show','has-action')},7000);
}

var WELCOME_MESSAGE='Namaskaram! I am your LFHS Academic Assistant. Ask me about your lessons and I will look through your class textbooks and papers, and show you the pages I used.';
var chatHistory=[];var isSending=false;
function askAiAbout(promptText){
  location.hash='#ai';
  if(isSending){toast('Please wait for the current AI reply to finish.');return}
  $('userInput').value=promptText;
  setTimeout(sendMessage,0);
}
var aiQuickIndex=0,aiQuickTimer=null;
function renderAiQuick(){
  var box=$('chatQuick');if(!box)return;
  var QL=aiQuickList();if(!QL.length){box.innerHTML='';return}
  var count=Math.min(4,QL.length),items=[];
  for(var i=0;i<count;i++)items.push(QL[(aiQuickIndex+i)%QL.length]);
  box.innerHTML=items.map(function(q){return '<button class="qchip" type="button" data-ask="'+esc(q)+'" title="Use suggestion">'+esc(q)+'</button>'}).join('');
}
function startAiQuickRotation(){if(aiQuickTimer)clearInterval(aiQuickTimer);aiQuickTimer=setInterval(function(){if(!document.hidden&&!isSending&&document.querySelector('.chat-container:not(.ai-full)')){var QL=aiQuickList();aiQuickIndex=(aiQuickIndex+Math.min(4,QL.length))%QL.length;renderAiQuick()}},4200)}
function inlineFormat(str,tokens){
  var stash=function(html){
    if(!tokens)return html;
    var id=tokens.push(html)-1;
    return '\u0000CODE_'+id+'\u0000';
  };
  return str.replace(/`([^`]+)`/g,function(_,code){return stash('<code>'+code+'</code>')})
    .replace(/\*\*([^*]+)\*\*/g,'<strong>$1</strong>')
    .replace(/(^|[^*])\*([^*\n]+)\*/g,'$1<em>$2</em>');
}
function renderMarkdown(text,grounded){
  var tokens=[];
  var stash=function(chunk){
    var id=tokens.push(chunk)-1;
    return '\u0000CODE_'+id+'\u0000';
  };
  var safe=esc(text).replace(/\u0000/g,'');
  var blocks=safe.split(/```/);var html='';
  blocks.forEach(function(block,i){
    if(i%2===1){html+=stash('<pre><code>'+block.replace(/^[a-zA-Z0-9]*\r?\n/,'')+'</code></pre>');return}
    var listType=null;var paragraph=[];
    var flushParagraph=function(){if(paragraph.length)html+='<p>'+paragraph.map(function(l){return inlineFormat(l,tokens)}).join('<br>')+'</p>';paragraph=[]};
    var closeList=function(){if(listType)html+='</'+listType+'>';listType=null};
    block.split('\n').forEach(function(rawLine){
      var line=rawLine.trim();
      var bullet=line.match(/^[-*]\s+(.*)/);
      var numbered=line.match(/^\d+[.)]\s+(.*)/);
      var heading=line.match(/^#{1,6}\s+(.*)/);
      if(!line){flushParagraph();closeList()}
      else if(heading){flushParagraph();closeList();html+='<h4>'+inlineFormat(heading[1],tokens)+'</h4>'}
      else if(bullet||numbered){flushParagraph();var type=bullet?'ul':'ol';if(listType!==type){closeList();html+='<'+type+'>';listType=type}html+='<li>'+inlineFormat((bullet||numbered)[1],tokens)+'</li>'}
      else{closeList();paragraph.push(line)}
    });
    flushParagraph();closeList();
  });
  if(grounded)html=html.replace(/\[(\d{1,2})\]/g,'<sup class="cite">$1</sup>');
  return html.replace(/\u0000CODE_(\d+)\u0000/g,function(_,idx){return tokens[Number(idx)]});
}
function appendBubble(className,content,asHtml){
  var chatMessages=$('chatMessages');
  var bubble=document.createElement('div');
  bubble.className='chat-bubble '+className;
  if(asHtml)bubble.innerHTML=content;else bubble.innerText=content;
  if(className==='bot'){
    var btn=document.createElement('button');
    btn.className='speech-bubble-btn';
    btn.type='button';
    btn.setAttribute('data-read-aloud','1');
    btn.setAttribute('aria-label','Read answer aloud');
    btn.title='Read aloud';
    btn.innerHTML='<i class="fa-solid fa-volume-high"></i>';
    bubble.appendChild(btn);
  }
  chatMessages.appendChild(bubble);chatMessages.scrollTop=chatMessages.scrollHeight;return bubble;
}
function clearChat(){chatHistory=[];$('chatMessages').innerHTML='';$('chatStatus').textContent='Ready';appendBubble('bot',WELCOME_MESSAGE,false)}
var AI_ANS=[];
function aiCtx(extra){var c={cls:state.dashClass,action:'chat'};for(var k in extra)c[k]=extra[k];return c}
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
function kbCall(ctx,messages){
  var ctl=window.AbortController?new AbortController():null;var timer=ctl?setTimeout(function(){ctl.abort()},27000):0;
  return fetch('/api/chat?provider=auto',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({messages:messages||[{role:'user',text:ctx.topic||'topic'}],ctx:ctx}),signal:ctl?ctl.signal:undefined})
    .then(function(res){return res.json().catch(function(){return {}}).then(function(d){return {ok:res.ok,status:res.status,data:d}})})
    .catch(function(){return {ok:false,status:0,data:{}}})
    .then(function(r){clearTimeout(timer);if(r.ok||(r.data&&r.data.noEvidence))return r.data;var e=new Error((r.data&&r.data.error)||('http '+r.status));e.status=r.status;e.data=r.data;throw e});
}
function srcMedium(s){return s&&s.medium&&s.medium!=='english'?({malayalam:'Malayalam textbook',hindi:'Hindi textbook'}[s.medium]||s.medium):''}
function srcName(s){var r=BYID[s.id];return (r?r.title:s.id)+' p.'+Number(s.page)+(srcMedium(s)?' ('+srcMedium(s)+')':'')}
function srcHtml(sources){
  if(!sources||!sources.length)return '';
  var cited=sources.filter(function(s){return s.cited}),list=cited.length?cited:sources,seen={},items=[];
  list.forEach(function(s){var r=BYID[s.id];if(!r)return;var k=s.id+':'+s.page;if(seen[k])return;seen[k]=1;
    items.push('<li><button type="button" class="ai-srclink" data-open-src="'+esc(s.id)+'" data-page="'+Number(s.page)+'">'+esc(r.title)+' &middot; p.'+Number(s.page)+(s.chapter?' &middot; '+esc(s.chapter):'')+(srcMedium(s)?' &middot; '+esc(srcMedium(s)):'')+'</button></li>')});
  return items.length?'<details class="ai-src"><summary><i class="fa-solid fa-book-open" aria-hidden="true"></i> Sources ('+items.length+')</summary><ul>'+items.join('')+'</ul></details>':'';
}
function sendMessage(opts){
  opts=(opts&&typeof opts==='object'&&!opts.target&&!opts.type)?opts:{};
  var input=$('userInput');var sendBtn=$('sendBtn');
  var action=opts.action||'chat';
  var text=(opts.text||input.value).trim();if(!text||isSending)return;
  var topic=opts.topic||text;
  setAiTools(false);
  isSending=true;sendBtn.disabled=true;
  appendBubble('user',text,false);if(!opts.text)input.value='';
  if(action==='chat')chatHistory.push({role:'user',text:text});
  var typingBubble=appendBubble('bot','<i class="fa-solid fa-circle-notch fa-spin" aria-hidden="true"></i> <em>Thinking...</em>',true);
  var ctx=aiCtx(action==='chat'?{}:{action:action,topic:topic,passage:opts.passage||''});
  function setModel(name){$('chatStatus').textContent=name}
  var LABEL={gemini:'Gemini',groq:'Groq',openrouter:'OpenRouter'};
  function dropHistory(){if(action==='chat')chatHistory.pop()}
  function showReply(d){
    typingBubble.remove();
    if(action==='chat')chatHistory.push({role:'model',text:d.reply});
    setModel(d.cached?'Cached':(d.provider?(LABEL[d.provider]||'AI'):(d.noAi?'Your papers':'AI')));
    var idx=AI_ANS.push({q:text,a:d.reply,s:(d.sources||[]).map(function(x){return {id:x.id,page:x.page}})})-1;
    var body=renderMarkdown(d.reply,d.grounded);
    var badge='';
    if(d.supplementary)badge='<div class="ai-badge gen"><i class="fa-solid fa-triangle-exclamation" aria-hidden="true"></i> General answer, not from your textbooks. It may go beyond your syllabus.</div>';
    else if(d.unverified)badge='<div class="ai-badge warn">I could not tie this to a page. Please check your textbook.</div>';
    var more=d.grounded&&action==='chat'?'<button type="button" data-aifollow="revision" data-q="'+esc(text)+'">Revision sheet</button>':'';
    var acts='<div class="ai-acts"><button type="button" data-aicopy="'+idx+'" aria-label="Copy answer" title="Copy"><i class="fa-regular fa-copy" aria-hidden="true"></i></button><button type="button" data-aisave="'+idx+'" aria-label="Save answer" title="Save"><i class="fa-regular fa-bookmark" aria-hidden="true"></i></button>'+
      (action==='chat'?'<button type="button" data-aifollow="chat" data-q="Explain that again in simpler words">Simpler</button>':'')+more+'</div>';
    appendBubble('bot',body+srcHtml(d.sources)+badge+acts,true);
  }
  function showNoEvidence(d){
    typingBubble.remove();dropHistory();setModel('No match');
    appendBubble('bot',esc(d.reply||'I could not find enough information in your materials.'),true);
  }
  function showError(e){
    typingBubble.remove();dropHistory();
    var st=e&&e.status,d=e&&e.data;
    if(st===0){setModel('Offline');appendBubble('bot error','<i class="fa-solid fa-plug-circle-xmark" aria-hidden="true"></i> <strong>The AI helper is offline right now.</strong><br>You can still <a href="'+nhash(state.dashClass,'-','all')+'">browse Class '+state.dashClass+' resources</a> or use the search bar.',true);return}
    setModel('Unavailable');
    appendBubble('bot error','<i class="fa-solid fa-triangle-exclamation" aria-hidden="true"></i> '+esc((d&&d.error)||'The AI assistant could not answer right now. Please try again.')+' Your resource library and PDFs still work.',true);
  }
  setModel('AI assistant');
  kbCall(ctx,action==='chat'?chatHistory:[{role:'user',text:topic}]).then(function(d){
    if(d&&d.noEvidence)showNoEvidence(d);else if(d&&d.reply)showReply(d);else showError({status:502,data:{}});
  }).catch(showError).then(function(){
    isSending=false;sendBtn.disabled=false;
    if(state.tab==='ai'&&!document.body.classList.contains('modal-open')&&!document.body.classList.contains('sheet-open')&&!document.querySelector('.modal-back.show,.pdf-modal-back.show')){
      input.focus();
    }
  });
}
function aiSavedList(){var v=store.get('lfhs.aiSaved',[]);return Array.isArray(v)?v:[]}
function showSavedAnswers(){
  var l=aiSavedList();
  if(!l.length){appendBubble('bot','No saved answers yet. Tap the bookmark under an answer to keep it on this device.',false);return}
  appendBubble('bot','<strong>Saved answers</strong>'+l.slice().reverse().map(function(x){return '<div class="ai-saved-item"><strong>'+esc(x.q)+'</strong><br>'+esc(String(x.a).slice(0,220))+(String(x.a).length>220?'...':'')+'<div class="ai-acts"><button type="button" data-aisaved-del="'+x.t+'">Delete</button></div></div>'}).join(''),true);
}
document.addEventListener('click',function(e){
  var tools=$('aiTools');
  if(tools&&!tools.hidden&&!e.target.closest('#aiTools,#aiToolsBtn'))setAiTools(false);
  var t=e.target.closest('#aiToolsBtn,[data-aiact],[data-open-src],[data-aicopy],[data-aisave],[data-aifollow],[data-aisaved-del]');if(!t)return;
  if(t.id==='aiToolsBtn'){setAiTools(tools.hidden);return}
  if(t.dataset.openSrc){openPdfViewer(t.dataset.openSrc,Number(t.dataset.page)||1);return}
  if(t.dataset.aicopy!==undefined){var a=AI_ANS[Number(t.dataset.aicopy)];if(!a)return;var txt=a.a+(a.s.length?'\n\nSources:\n'+a.s.map(srcName).join('\n'):'');
    (navigator.clipboard&&navigator.clipboard.writeText?navigator.clipboard.writeText(txt):Promise.reject()).then(function(){toast('Answer copied')}).catch(function(){toast('Could not copy on this device')});return}
  if(t.dataset.aisave!==undefined){var s=AI_ANS[Number(t.dataset.aisave)];if(!s)return;var l=aiSavedList();l.push({q:s.q,a:s.a,s:s.s,t:Date.now()});store.set('lfhs.aiSaved',l.slice(-30));toast('Answer saved on this device');return}
  if(t.dataset.aisavedDel){
    store.set('lfhs.aiSaved',aiSavedList().filter(function(x){return String(x.t)!==t.dataset.aisavedDel}));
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
  var typed=($('userInput').value||'').trim();
  if(act==='explain'){var p=window.prompt('Paste the textbook passage you want explained:');if(!p||!p.trim())return;sendMessage({action:'explain',text:'Explain this passage: '+p.trim().slice(0,100),topic:p.trim().slice(0,160),passage:p.trim()});return}
  if(!typed){toast('Type a chapter or topic first, like "Electricity"');$('userInput').focus();return}
  if(act==='revision')sendMessage({action:'revision',text:'Revision sheet: '+typed,topic:typed});
  else if(act==='important')sendMessage({action:'important',text:'Past questions on: '+typed,topic:typed});
});
var AI_API=false;
function fsEl(){return document.fullscreenElement||document.webkitFullscreenElement||null}
function paintAiFull(on){
  var c=document.querySelector('.chat-container');if(!c)return;
  c.classList.toggle('ai-full',!!on);
  document.body.classList.toggle('ai-open',!!on);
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
  var c=document.querySelector('.chat-container');
  if(!c||!c.classList.contains('ai-full'))return;
  if($('offlineProgressOverlay')||document.querySelector('.modal-back.show,.pdf-modal-back.show,.sheet:not([hidden]),.filter-bottom-sheet:not([hidden])'))return;
  setFullScreen(false);
});
function handleKeyPress(e){if(e.key==='Enter'&&!e.isComposing)sendMessage()}
if($('chatNewBtn'))$('chatNewBtn').addEventListener('click',function(){clearChat()});
if($('sendBtn'))$('sendBtn').addEventListener('click',function(){sendMessage()});
if($('userInput'))$('userInput').addEventListener('keydown',handleKeyPress);


