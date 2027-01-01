/* ===== Study companion: subject and chapter pages, mistake notebook, revision plan, resume reading =====
   Loaded after the other sections and hooks into them without changing their behaviour. */
var ST_CHAPTERS={
  '10':{physics:['Sound Waves','Lens','World of Colours and Vision','Magnetic Effect of Electric Current','Electric Energy','Electromagnetic Induction','Mechanical Advantage in Action'],
    chemistry:['Organic Nomenclature and Isomerism','Chemical Reactions of Organic Compounds','Periodic Table and Electronic Configuration','Gas Laws and Mole Concept','Electrochemistry','Metals','Some Compounds of Industrial Importance'],
    biology:['Genetics of Life','Paths of Evolution','Behind Sensations','Chemoreception in Organisms','Immunity and Healthcare','Biology and Technology'],
    maths:['Arithmetic Sequences','Circles and Angles','Mathematics of Chance','Second Degree Equations','Trigonometry','Coordinates','Tangents','Circles and Lines','Geometry and Algebra','Solids','Statistics'],
    ss:['Humanism','Liberty, Equality, Fraternity','Public Opinion in Democracy','Mass Movement for Freedom','Democracy: An Indian Experience','Know the Indian Social System','Weather and Climate','Climate Regions and Climate Change','Money and Economy','Sustainability']},
  '9':{physics:['Refraction of Light','Equations of Motion','Laws of Motion','Gravitation','Sound'],chemistry:['Structure of Atom','Periodic Table','Chemical Bonding','Redox Reactions'],
    biology:['To Life Processes','Digestion','Respiration and Excretion','Behind Movements'],maths:['Pairs of Equations','New Numbers','Parallel Lines','Multiplication Identities','Irrational Multiplication','Similar Triangles','Negative Numbers','Circle Measures','Real Numbers'],
    ss:['Stone Age','Early States','Land Grants','Distribution of Power','Roof of the World','Expansive Plain','Plateau','Human Resources']},
  '8':{maths:['Equal Triangles','Square Identities','Polygons','Solutions of Equations','New Numbers','Bisectors','Ratio','Circles'],
    ss:['Europe on the World Map','Invasion and Resistance','National Movement','Movements of the Earth','Basic Economic Problems','Constitution of India','Resource Utilisation','Media and Social Reflections','Democracy: Meaning and Scope']}
};
var ST_SUBJ=[['physics','Physics','fa-bolt','#2563eb'],['chemistry','Chemistry','fa-flask','#b45309'],['biology','Biology','fa-dna','#15803d'],['maths','Mathematics','fa-square-root-variable','#7c3aed'],['ss','Social Science','fa-globe','#be123c']];
var ST_QUIZ={physics:'Physics',chemistry:'Chemistry',biology:'Biology',maths:'Maths',ss:'Social Science'};
var ST_STATUS=[['new','Not started'],['learning','Learning'],['sure','Confident']];
var ST_DAY=86400000,ST_GAPS=[1,3,7];

function stGet(k,d){var v=store.get(k,d);return v&&typeof v==='object'?v:d}
function stKey(cls,subj,title){return cls+':'+subj+':'+title}
function stStatus(k){return stGet('lfhs.chapters',{})[k]||'new'}
function stSetStatus(k,v){var m=Object.assign({},stGet('lfhs.chapters',{}));if(v==='new')delete m[k];else m[k]=v;store.set('lfhs.chapters',m)}
function stChapters(cls,subj){return ((ST_CHAPTERS[cls]||{})[subj])||[]}
function stProgress(cls,subj){var l=stChapters(cls,subj);if(!l.length)return 0;var s=0;l.forEach(function(t){var v=stStatus(stKey(cls,subj,t));s+=v==='sure'?1:v==='learning'?0.5:0});return Math.round(s/l.length*100)}
function stSubj(id){return ST_SUBJ.filter(function(s){return s[0]===id})[0]}

/* ---- mistake notebook: wrong answers come back after 1, 3 and 7 days ---- */
function stMistakes(){var l=store.get('lfhs.mistakes',[]);return Array.isArray(l)?l:[]}
function stDue(now){return stMistakes().filter(function(m){return (m.due||0)<=(now||Date.now())})}
function stMistakeId(q){var h=0,s=String(q);for(var i=0;i<s.length;i++)h=(h*31+s.charCodeAt(i))|0;return 'm'+(h>>>0).toString(36)}
function stAddMistakes(quiz,answers,now){
  now=now||Date.now();var list=stMistakes().slice();
  quiz.items.forEach(function(it,i){
    if(answers[i]===it.answer)return;
    var id=stMistakeId(it.q),old=list.filter(function(m){return m.id===id})[0];
    var rec={id:id,cls:String(quiz.cls),subj:quiz.subj||'',topic:String(quiz.topic||'').replace(/ \(Retry\)$/,''),q:it.q,options:it.options,answer:it.answer,explain:it.explain||'',box:0,due:now+ST_DAY};
    if(old)list[list.indexOf(old)]=rec;else list.push(rec);
  });
  store.set('lfhs.mistakes',list.slice(-100));
}
function stReview(id,right,now){
  now=now||Date.now();var list=stMistakes().slice();
  list.forEach(function(m,i){
    if(m.id!==id)return;
    var box=right?(m.box||0)+1:0;
    list[i]=box>=ST_GAPS.length?null:Object.assign({},m,{box:box,due:now+ST_GAPS[box]*ST_DAY});
  });
  store.set('lfhs.mistakes',list.filter(Boolean));
}

/* ---- revision plan: unfinished chapters spread over the days before the exam ---- */
function stPlan(cls,examISO,todayISO){
  var start=new Date(todayISO+'T00:00:00'),end=new Date(examISO+'T00:00:00');
  var days=Math.round((end-start)/ST_DAY)-3;if(!(days>0))return [];
  var queues=ST_SUBJ.map(function(s){return stChapters(cls,s[0]).filter(function(t){return stStatus(stKey(cls,s[0],t))!=='sure'}).map(function(t){return {subj:s[0],title:t}})});
  var all=[],more=true;
  for(var i=0;more;i++){more=false;queues.forEach(function(q){if(q[i]){all.push(q[i]);more=true}})}
  return all.map(function(c,n){
    var d=new Date(start.getTime()+Math.floor(n*days/all.length)*ST_DAY);
    var iso=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
    return {id:'rp-'+stMistakeId(stKey(cls,c.subj,c.title)),title:'Revise: '+c.title,subj:c.subj,due:iso,done:false,createdAt:Date.now()+n};
  });
}
function stToday(){var d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}
/* calendar files must use CRLF and lines of at most 75 bytes, or some phone apps refuse them */
function stFold(line){
  var out='',size=0,enc=new TextEncoder();
  Array.from(line).forEach(function(ch){var n=enc.encode(ch).length;if(size+n>73){out+='\r\n ';size=1}out+=ch;size+=n});
  return out;
}
function stIcs(tasks){
  var clean=function(s){return String(s).replace(/[\\;,]/g,function(c){return '\\'+c}).replace(/[\r\n]+/g,' ')};
  var day=function(iso,add){var d=new Date(iso+'T00:00:00Z');d.setUTCDate(d.getUTCDate()+add);return d.toISOString().slice(0,10).replace(/-/g,'')};
  var stamp=new Date().toISOString().replace(/[-:]|\.\d{3}/g,'');
  var out=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//LFHS Academic Hub//EN','CALSCALE:GREGORIAN','METHOD:PUBLISH'];
  stDated(tasks).forEach(function(t){
    out.push('BEGIN:VEVENT','UID:'+t.id+'@lfhs-site.vercel.app','DTSTAMP:'+stamp,'DTSTART;VALUE=DATE:'+day(t.due,0),'DTEND;VALUE=DATE:'+day(t.due,1),'SUMMARY:'+clean(t.title),'TRANSP:TRANSPARENT','END:VEVENT');
  });
  out.push('END:VCALENDAR');return out.map(stFold).join('\r\n')+'\r\n';
}
function stDated(tasks){return tasks.filter(function(t){return /^\d{4}-\d{2}-\d{2}$/.test(t.due||'')&&!t.done})}
/* phones: hand the file straight to the share sheet so a calendar app can take it; otherwise download it */
function stExportCalendar(){
  var tasks=getTasks();
  if(!stDated(tasks).length){toast('No dated tasks yet. Tap "Make my plan" first.');return}
  var text=stIcs(tasks),name='lfhs-study-plan.ics';
  try{
    var file=new File([text],name,{type:'text/calendar'});
    if(window.matchMedia&&window.matchMedia('(pointer:coarse)').matches&&navigator.canShare&&navigator.canShare({files:[file]})){
      navigator.share({files:[file],title:'LFHS study plan'}).catch(function(e){if(!e||e.name!=='AbortError')stDownload(name,'text/calendar;charset=utf-8',text)});
      return;
    }
  }catch(e){}
  stDownload(name,'text/calendar;charset=utf-8',text);
}
function stDownload(name,type,text){var a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type:type}));a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(function(){URL.revokeObjectURL(a.href)},4000)}

/* ---- pages ---- */
function stRing(p,color){return '<span class="st-ring" style="--p:'+p+';--c:'+color+'" role="img" aria-label="'+p+'% covered"><b>'+p+'%</b></span>'}
function stSubjectGrid(cls){
  return '<div class="st-grid">'+ST_SUBJ.map(function(s){
    var n=stChapters(cls,s[0]).length;
    return '<a class="st-tile" style="--c:'+s[3]+'" href="'+(n?'#study/'+cls+'/'+s[0]:nhash(cls,s[0],'all'))+'"><i class="fa-solid '+s[2]+'"></i><span><strong>'+s[1]+'</strong><small>'+(n?n+' chapters':'Resources')+'</small></span>'+(n?stRing(stProgress(cls,s[0]),s[3]):'')+'</a>';
  }).join('')+'</div>';
}
var ST_REVIEW=null;
function stRenderReview(){
  var due=stDue();
  if(!ST_REVIEW||!stMistakes().some(function(m){return m.id===ST_REVIEW.id}))ST_REVIEW=due[0]?{id:due[0].id,pick:null,item:due[0]}:null;
  var h='<div class="section-header"><h2 class="page-title">Mistake notebook</h2><p>Questions you got wrong come back after 1, 3 and 7 days.</p></div>';
  if(!ST_REVIEW){
    var n=stMistakes().length;
    return h+'<div class="empty"><i class="fa-solid fa-circle-check"></i><p>'+(n?'Nothing is due right now. '+n+' waiting for later.':'No mistakes saved yet. Take a quiz and wrong answers will appear here.')+'</p><a class="btn btn-primary" href="#quiz">Take a quiz</a></div>';
  }
  var m=ST_REVIEW.item,p=ST_REVIEW.pick;
  return h+'<p class="st-count">'+due.length+' due</p><div class="st-card"><p class="st-meta">Class '+esc(m.cls)+' · '+esc(m.subj)+' · '+esc(m.topic)+'</p><h3>'+esc(m.q)+'</h3><div class="st-opts">'
    +(m.options||[]).map(function(o,i){var c=p===null?'':i===m.answer?' right':i===p?' wrong':'';return '<button type="button" class="st-opt'+c+'" data-st-pick="'+i+'"'+(p===null?'':' disabled')+'>'+esc(o)+'</button>'}).join('')
    +'</div>'+(p===null?'':'<p class="st-why" role="status">'+(p===m.answer?'Correct. ':'Not quite. ')+esc(m.explain)+'</p><button type="button" class="btn btn-primary" data-st-next>Next</button>')+'</div>';
}
function renderStudy(parts){
  var box=$('studyBody');if(!box)return;
  if(parts[1]==='review'){box.innerHTML=stRenderReview();return}
  var cls=CLASSES.indexOf(parts[1])!==-1?parts[1]:state.dashClass,s=stSubj(parts[2]);
  var seg='<div class="st-classes" role="group" aria-label="Class">'+['8','9','10'].map(function(c){return '<a class="st-chip'+(c===cls?' active':'')+'" href="#study/'+c+(s?'/'+s[0]:'')+'">Class '+c+'</a>'}).join('')+'</div>';
  if(!s){box.innerHTML='<div class="section-header"><h2 class="page-title">Subjects</h2><p>Pick a subject to see its chapters.</p></div>'+seg+stSubjectGrid(cls);return}
  var list=stChapters(cls,s[0]);
  box.innerHTML='<a class="st-back" href="#study/'+cls+'"><i class="fa-solid fa-arrow-left"></i> Subjects</a><div class="section-header st-head" style="--c:'+s[3]+'"><h2 class="page-title">'+s[1]+'</h2>'+stRing(stProgress(cls,s[0]),s[3])+'</div>'+seg
    +'<p><a class="btn btn-outline btn-sm" href="'+nhash(cls,s[0],'all')+'">All '+s[1]+' files</a></p>'
    +(list.length?'<ol class="st-list">'+list.map(function(t){
      var k=stKey(cls,s[0],t),v=stStatus(k),a=' data-cls="'+cls+'" data-subj="'+s[0]+'" data-title="'+esc(t)+'"';
      return '<li class="st-card"><h3>'+esc(t)+'</h3><div class="st-status" role="group" aria-label="How well do you know '+esc(t)+'">'+ST_STATUS.map(function(x){return '<button type="button" class="st-chip'+(x[0]===v?' active':'')+'" aria-pressed="'+(x[0]===v)+'" data-st-status="'+x[0]+'" data-key="'+esc(k)+'">'+x[1]+'</button>'}).join('')+'</div>'
        +'<div class="st-actions"><button type="button" class="btn btn-outline btn-sm" data-st-act="pages"'+a+'><i class="fa-solid fa-book-open"></i> Textbook</button><button type="button" class="btn btn-outline btn-sm" data-st-act="quiz"'+a+'><i class="fa-solid fa-circle-question"></i> Quiz</button><button type="button" class="btn btn-outline btn-sm" data-st-act="ask"'+a+'><i class="fa-solid fa-robot"></i> Ask AI</button></div></li>';
    }).join('')+'</ol>':'<div class="empty"><p>No chapter list for this class yet. Use the files link above.</p></div>');
}
function stSetClass(c){if(CLASSES.indexOf(c)!==-1&&state.dashClass!==c){state.dashClass=c;store.set('lfhs.class',c)}}
function stAct(kind,cls,subj,title){
  stSetClass(cls);
  if(kind==='pages'){location.hash='#search?q='+encodeURIComponent(title);setTimeout(function(){var b=document.querySelector('[data-ts-run]');if(b)b.click()},350)}
  else if(kind==='quiz'){location.hash='#quiz';setTimeout(function(){var b=document.querySelector('[data-quiz-class="'+cls+'"]');if(b)b.click();QZ.cls=cls;$('quizSubj').value=ST_QUIZ[subj];$('quizTopic').value=title;stTopicList()},80)}
  else{location.hash='#ai';setTimeout(function(){var i=$('userInput');if(i){i.value='Explain the chapter "'+title+'" from Class '+cls+' '+stSubj(subj)[1]+' simply, with the key points.';i.dispatchEvent(new Event('input',{bubbles:true}));i.focus()}},80)}
}
function stTopicList(){
  var dl=$('quizTopicList');if(!dl||!$('quizSubj'))return;
  var subj=Object.keys(ST_QUIZ).filter(function(k){return ST_QUIZ[k]===$('quizSubj').value})[0];
  dl.innerHTML=stChapters(String((typeof QZ!=='undefined'&&QZ.cls)||state.dashClass),subj).map(function(t){return '<option value="'+esc(t)+'">'}).join('');
}

/* ---- home panel ---- */
var ST_INSTALL=null;
function stRenderHome(){
  var box=$('studyHome');if(!box)return;
  var cls=state.dashClass,pages=stGet('lfhs.pdfPages',{}),recent=store.get('lfhs.recent',[]);
  var last=(Array.isArray(recent)?recent:[]).map(function(id){return BYID[id]}).filter(function(r){return r&&r.isPdf})[0];
  var today=stToday(),tasks=getTasks().filter(function(t){return !t.done&&t.due&&t.due<=today}).slice(0,3),due=stDue().length,h='';
  if(last)h+='<a class="st-next" href="#pdf/'+esc(last.id)+'"><i class="fa-solid fa-book-open-reader"></i><span><small>Continue reading</small><strong>'+esc(last.title)+'</strong>'+(pages[last.id]>1?'<small>Page '+pages[last.id]+'</small>':'')+'</span></a>';
  if(due)h+='<a class="st-next" href="#study/review"><i class="fa-solid fa-rotate-left"></i><span><small>Mistake notebook</small><strong>'+due+' question'+(due===1?'':'s')+' to try again</strong></span></a>';
  if(tasks.length)h+='<a class="st-next" href="#planner"><i class="fa-solid fa-list-check"></i><span><small>Due today</small><strong>'+tasks.map(function(t){return esc(t.title)}).join(' · ')+'</strong></span></a>';
  box.innerHTML=h+'<div class="st-row"><h3>Class '+cls+' subjects</h3><a href="#study/'+cls+'">All chapters</a></div>'+stSubjectGrid(cls)+(ST_INSTALL?'<button type="button" class="btn btn-outline btn-sm" data-st-install><i class="fa-solid fa-mobile-screen"></i> Add to home screen</button>':'');
}
function stExamDate(){
  try{var e=cur().countdown.filter(function(x){return /sslc|public|annual/i.test(x.title)&&x.date>stToday()})[0];if(e)return e.date}catch(x){}
  return '2027-03-01';
}
function stRenderPlanner(){
  var box=$('revisionPlan');if(!box||box.firstChild)return;
  box.innerHTML='<details class="st-card"><summary><strong>Build a revision plan</strong></summary><p class="st-meta">Spreads chapters you have not marked Confident over the days before your exam. Running it again replaces unfinished plan tasks.</p><div class="st-actions"><label>Class <select id="rpCls"><option>10</option><option>9</option><option>8</option></select></label><label>Exam date <input type="date" id="rpDate" value="'+stExamDate()+'"></label></div><div class="st-actions"><button type="button" class="btn btn-primary btn-sm" data-st-plan>Make my plan</button><button type="button" class="btn btn-outline btn-sm" data-st-ics>Add to phone calendar</button></div></details>';
  $('rpCls').value=state.dashClass;
}
function stMakePlan(){
  var plan=stPlan($('rpCls').value,$('rpDate').value,stToday());
  if(!plan.length){toast('Pick an exam date at least four days away, with some chapters left.');return}
  var keep=getTasks().filter(function(t){return !(String(t.id).indexOf('rp-')===0&&!t.done)});
  var have={};keep.forEach(function(t){have[t.id]=1});
  setTasks(keep.concat(plan.filter(function(t){return !have[t.id]})));
  if(typeof renderPlanner==='function')renderPlanner();
  toast(plan.length+' chapters added to your planner.');
}

/* ---- wiring ---- */
function stRoute(){
  var p=(location.hash||'#home').slice(1).split('/');
  if(p[0]==='study')renderStudy(p);
  else if(p[0]==='home'||p[0]==='')stRenderHome();
  else if(p[0]==='planner')stRenderPlanner();
  else if(p[0]==='quiz')stTopicList();
  if(p[1]!=='review')ST_REVIEW=null;
}
function initStudy(){
  var origSave=saveQuizHistory;
  saveQuizHistory=function(q,answers,score){origSave(q,answers,score);try{stAddMistakes(q,answers)}catch(e){}};
  /* reopen a file on the page where it was left */
  var openId='',openedAt=0,origOpen=openPdfViewer,origPage=pdfUpdatePageUI;
  openPdfViewer=function(id,page){openId=id;openedAt=Date.now();return origOpen(id,page||stGet('lfhs.pdfPages',{})[id])};
  var saveTimer=null;
  pdfUpdatePageUI=function(p){
    origPage(p);
    if(!openId||Date.now()-openedAt<2500)return;
    clearTimeout(saveTimer);var id=openId;
    saveTimer=setTimeout(function(){var m=Object.assign({},stGet('lfhs.pdfPages',{}));if(p>1)m[id]=p;else delete m[id];Object.keys(m).slice(0,-60).forEach(function(k){delete m[k]});store.set('lfhs.pdfPages',m)},800);
  };
  document.addEventListener('click',function(e){
    var t=e.target.closest('[data-st-status],[data-st-act],[data-st-pick],[data-st-next],[data-st-plan],[data-st-ics],[data-st-export],[data-st-install],[data-st-night],[data-aihint],[data-dash-class]');if(!t)return;
    if(t.dataset.stStatus){stSetStatus(t.dataset.key,t.dataset.stStatus);var y=window.scrollY;stRoute();window.scrollTo(0,y)}
    else if(t.dataset.stAct)stAct(t.dataset.stAct,t.dataset.cls,t.dataset.subj,t.dataset.title);
    else if(t.dataset.stPick!==undefined&&ST_REVIEW&&ST_REVIEW.pick===null){ST_REVIEW.pick=Number(t.dataset.stPick);stReview(ST_REVIEW.id,ST_REVIEW.pick===ST_REVIEW.item.answer);$('studyBody').innerHTML=stRenderReview()}
    else if(t.hasAttribute('data-st-next')){ST_REVIEW=null;$('studyBody').innerHTML=stRenderReview()}
    else if(t.hasAttribute('data-st-plan'))stMakePlan();
    else if(t.hasAttribute('data-st-ics'))stExportCalendar();
    else if(t.hasAttribute('data-st-export'))stDownload('lfhs-my-data.json','application/json',JSON.stringify(localData(),null,2));
    else if(t.hasAttribute('data-st-install')&&ST_INSTALL){ST_INSTALL.prompt();ST_INSTALL=null;t.remove()}
    else if(t.hasAttribute('data-st-night')){var on=$('pdfModal').classList.toggle('pdf-night');t.setAttribute('aria-pressed',on?'true':'false')}
    else if(t.hasAttribute('data-aihint')){window.LFHS_HINT=!window.LFHS_HINT;t.setAttribute('aria-pressed',window.LFHS_HINT?'true':'false');t.classList.toggle('on',window.LFHS_HINT);aiMarkTools();setAiTools(false);toast(window.LFHS_HINT?'Hint first is on. The AI will guide you before giving answers.':'Hint first is off.')}
    else if(t.dataset.dashClass)setTimeout(stRenderHome,0);
  });
  if($('quizSubj'))$('quizSubj').addEventListener('change',stTopicList);
  window.addEventListener('beforeinstallprompt',function(e){e.preventDefault();ST_INSTALL=e;stRenderHome()});
  window.addEventListener('hashchange',stRoute);
  /* on phones the header tucks away while reading down and returns on scrolling up */
  var lastY=0;
  window.addEventListener('scroll',function(){var y=window.scrollY;if(Math.abs(y-lastY)<8)return;document.body.classList.toggle('hdr-hide',y>lastY&&y>160);lastY=y},{passive:true});
  stRoute();
}
/* tell the server about broken screens (a few per visit, no personal data) */
var ST_ERRORS=0;
function stSendError(msg,at){
  if(ST_ERRORS>=3||!msg)return;ST_ERRORS++;
  try{fetch('/api/account',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'clientError',message:String(msg).slice(0,200),at:String(at||'').slice(0,80),page:(location.hash||'').split('?')[0].slice(0,40)})}).catch(function(){})}catch(x){}
}
window.addEventListener('error',function(e){
  stSendError(e.message,String(e.filename||'').split('/').pop()+':'+(e.lineno||0));
});
window.addEventListener('unhandledrejection',function(e){
  var r=e&&e.reason;
  stSendError(r&&r.message?r.message:String(r||'Unhandled promise rejection'),'promise');
});
initStudy();
