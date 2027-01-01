
var CLASSES = ['8','9','10'];
var ROMAN = { '8':'VIII','9':'IX','10':'X' };
var SUBJ = {
  physics:{n:'Physics',lab:'PHYSICS',ic:'fa-bolt',h:200,kw:'science'},
  chemistry:{n:'Chemistry',lab:'CHEMISTRY',ic:'fa-flask',h:35,kw:'science'},
  biology:{n:'Biology',lab:'BIOLOGY',ic:'fa-dna',h:140,kw:'science'},
  science:{n:'Basic Science',lab:'BASIC SCIENCE',ic:'fa-atom',h:185,kw:'basic science physics chemistry biology'},
  maths:{n:'Mathematics',lab:'MATHEMATICS',ic:'fa-square-root-variable',h:275,kw:'maths math mathematics'},
  ss:{n:'Social Science',lab:'SOCIAL SCIENCE',ic:'fa-earth-asia',h:345,kw:'social sst history geography'},
  english:{n:'English',lab:'ENGLISH',ic:'fa-language',h:215,kw:''},
  malayalam:{n:'Malayalam',lab:'MALAYALAM',ic:'fa-book-bookmark',h:20,kw:'malayalam kerala padavali adisthana'},
  hindi:{n:'Hindi',lab:'HINDI',ic:'fa-language',h:50,kw:'hindi'},
  ict:{n:'ICT',lab:'IT',ic:'fa-laptop-code',h:170,kw:'it computer information technology'},
  art:{n:'Art, Health & Work Ed.',lab:'ART HEALTH WORK',ic:'fa-palette',h:315,kw:'art health physical work education'},
  career:{n:'Career Guidance',lab:'CAREER',ic:'fa-compass',h:255,kw:'career guidance my decision'},
  general:{n:'Exam Blueprint',lab:'EXAM BLUEPRINT',ic:'fa-clipboard-list',h:220,kw:'exam blueprint syllabus weightage all subjects'}
};
var LINK_SUBJ_KEYS = ['physics','chemistry','biology','maths','ss','english','malayalam','hindi','ict'];
var PDF_SUBJ_ORDER = ['physics','chemistry','biology','science','maths','ss','english','malayalam','hindi','ict','art','career','general'];
var TYPES = {
  notes:{n:'Notes',full:'Notes & Study Material',ic:'fa-book-open'},
  textbook:{n:'Textbook',full:'Official Textbook',ic:'fa-book'},
  papers:{n:'Question Papers',full:'Question Papers',ic:'fa-file-lines'},
  model:{n:'Model Exams',full:'Model Exam Papers',ic:'fa-pen-ruler'},
  previous:{n:'Previous Exams',full:'Previous Year Papers',ic:'fa-clock-rotate-left'},
  questionbank:{n:'Question Banks',full:'Question Bank',ic:'fa-layer-group'},
  worksheets:{n:'Worksheets',full:'Practice Worksheet',ic:'fa-pen-to-square'},
  answers:{n:'Answer Keys',full:'Question Paper + Answer Key',ic:'fa-circle-check'}
};
var LINK_TYPE_KEYS = ['notes','textbook','papers','model','previous','answers'];
var PDF_TYPE_KEYS = ['textbook','notes','papers','model','previous','questionbank','worksheets','answers'];
var TYPE_ORDER = ['textbook','notes','papers','model','previous','questionbank','worksheets','answers'];
var SRC = {
  samagra:{n:'Samagra (KITE Kerala)',official:true,type:'official'},
  scert:{n:'SCERT Kerala',official:true,type:'official'},
  diet:{n:'DIET Kerala',official:true,type:'official'},
  teacher:{n:'Teacher-Curated (LFHS / State)',official:false,type:'pdf'},
  curated:{n:'LFHS PDF Library',official:false,type:'pdf'},
  aplus:{n:'A+ Blog / Aplus Educare',official:false,type:'third-party'}
};
var TYPE_ALIASES = { exampaper:'papers', modelpaper:'model', prevpaper:'previous', answerkey:'answers', bridgecourse:'notes' };
function normTypes(raw){
  var arr = Array.isArray(raw) ? raw : (raw ? [raw] : []);
  var seen = {}, out = [];
  arr.forEach(function(t){
    var k = TYPE_ALIASES[t] || t;
    if(Object.prototype.hasOwnProperty.call(TYPES, k) && !seen[k]){ seen[k] = 1; out.push(k); }
  });
  return out.length ? out : ['notes'];
}
var EXAM_TYPE_LABEL = {public:'Public Exam',model:'Model Exam',annual:'Annual',term1:'First Term',term2:'Second Term',chapter:'Chapter-wise'};

var U = {
  scertModelQ:'https://scert.kerala.gov.in/sslc2026modq/',
  samagra:'https://samagra.kite.kerala.gov.in/#/textbook/page',
  label:function(name){return 'https://www.aplusblog.in/search/label/'+encodeURIComponent(name)},
  sslc26:'https://apluseducare.blogspot.com/p/sslc-exam-2026-question-paper-answer_28.html',
  sslc25:'https://apluseducare.blogspot.com/p/sslc-exam-2025-question-paper-answer.html',
  sslc24:'https://apluseducare.blogspot.com/p/sslc-exam-2024-question-paper-answer_1.html',
  sslc23:'https://www.aplusblog.in/search/label/SSLC%20EXAM%202023%20QNS%20AND%20ANS%20KEYS',
  qbHub:'https://www.aplusblog.in/p/question-bank-2018-2020.html',
  model26:'https://www.aplusblog.in/2026/02/sslc-model-examination-2026-question.html',
  model25:'https://apluseducare.blogspot.com/p/sslc-model-exam-2025-question-paper.html',
  term1_26:'https://www.aplusblog.in/p/summative-assessment-term-i-2026-27.html',
  term2_25:'https://apluseducare.blogspot.com/p/second-term-exam-2025-26-question-paper.html',
  annual26:'https://www.aplusblog.in/p/annual-exam-2026-question-paper-and.html',
  annual25:'https://apluseducare.blogspot.com/p/annual-examination-2024-2024-annual.html',
  class8FirstTerm:'https://www.aplusblog.in/2026/08/class-8-first-term-exam-2026-27.html',
  phyQP:'https://www.aplusblog.in/2026/03/blog-post_15.html',
  mathQP:'https://www.aplusblog.in/2026/03/blog-post_16.html',
  cheQP:'https://www.aplusblog.in/2026/03/sslc-examination-2026-chemistry.html',
  phyNotes:'https://www.aplusblog.in/2026/03/sslc-examination-20226-physics-chapter.html',
  mathNotes:'https://www.aplusblog.in/2026/03/sslc-exam-mathematics-sure-study_13.html',
  phyTerm:'https://www.aplusblog.in/2026/08/sslc-physics-first-term-exam-sure-study.html'
};
function labelName(s,c){
  if(s==='ss'&&c==='9')return 'SOCIAL SCIENCE -IX';
  if(s==='malayalam'&&c==='8')return 'MALAYALAM -VIII';
  return SUBJ[s].lab+'-'+ROMAN[c];
}

var ALL = [];
var BYID = {};
var seenIds = {};
function add(o){
  if(!o.id||!o.title||!o.cls||!o.url){console.warn('Malformed resource',o);return}
  if(seenIds[o.id]){console.warn('Duplicate ID',o.id);return}
  seenIds[o.id]=true;
  o.types=normTypes(o.types||[o.type]);
  o.isPdf=!!o.isPdf;
  ALL.push(o);BYID[o.id]=o;return o;
}
if(Array.isArray(window.LFHS_PDFS)){
  window.LFHS_PDFS.forEach(function(p){add(Object.assign({isPdf:true},p))});
}
var EMMM='English & Malayalam';
var EMMM_VAR='English & Malayalam (varies)';

add({id:'qp26-physics',cls:'10',subj:'physics',types:['papers','answers'],examType:'public',year:'2026',medium:EMMM,src:'aplus',url:U.phyQP,hasAnswerKey:true,title:'SSLC Physics 2026 Question Paper',kind:'Question Paper + Answer Key',desc:'Final SSLC Physics paper with answer key, EM & MM.'});
add({id:'qp26-chemistry',cls:'10',subj:'chemistry',types:['papers','answers'],examType:'public',year:'2026',medium:EMMM,src:'aplus',url:U.cheQP,hasAnswerKey:true,title:'SSLC Chemistry 2026 Question Paper',kind:'Question Paper + Answer Key',desc:'Final SSLC Chemistry paper with answer key, EM & MM.'});
add({id:'qp26-maths',cls:'10',subj:'maths',types:['papers','answers'],examType:'public',year:'2026',medium:EMMM,src:'aplus',url:U.mathQP,hasAnswerKey:true,title:'SSLC Mathematics 2026 Question Paper',kind:'Question Paper + Answer Key',desc:'Final SSLC Mathematics paper with answer key, EM & MM.'});
add({id:'notes-physics-chapters',cls:'10',subj:'physics',types:['notes'],year:'2026',medium:EMMM,src:'aplus',url:U.phyNotes,title:'Physics Chapter-wise Notes',kind:'Chapter Notes',desc:'Chapter-by-chapter SSLC Physics notes for revision.'});
add({id:'notes-physics-term1',cls:'10',subj:'physics',types:['notes'],year:'2026',medium:EMMM_VAR,src:'aplus',url:U.phyTerm,title:'Physics First Term Study Material',kind:'Exam Revision Material',desc:'Final-touch revision material for the First Term exam.'});
add({id:'notes-maths-study',cls:'10',subj:'maths',types:['notes'],year:'2026',medium:EMMM,src:'aplus',url:U.mathNotes,title:'Mathematics A+ Study Material',kind:'Study Material',desc:'Focused SSLC Mathematics study material.'});
add({id:'scert-modelq-10',cls:'10',subj:'',hub:true,types:['model','answers'],examType:'model',year:'2026',medium:EMMM,src:'scert',url:U.scertModelQ,hasAnswerKey:true,title:'SCERT Class X Model Question Papers 2026',kind:'Official Model Questions + Answer Keys',desc:'Official SCERT Kerala Class X model question papers for all subjects.'});

var hub=function(o){return add(Object.assign({cls:'10',subj:'',hub:true,medium:EMMM_VAR,src:'aplus'},o))};
hub({id:'pb-sslc26',types:['papers','answers','previous'],examType:'public',year:'2026',hasAnswerKey:true,title:'SSLC Exam 2026 All Subjects',kind:'Question Papers + Answer Keys',url:U.sslc26,desc:'Every subject 2026 SSLC paper with answer key.'});
hub({id:'pb-sslc25',types:['previous','answers'],examType:'public',year:'2025',hasAnswerKey:true,title:'SSLC Exam 2025 All Subjects',kind:'Question Papers + Answer Keys',url:U.sslc25,desc:'Every subject 2025 SSLC paper with answer key.'});
hub({id:'pb-sslc24',types:['previous','answers'],examType:'public',year:'2024',hasAnswerKey:true,title:'SSLC Exam 2024 All Subjects',kind:'Question Papers + Answer Keys',url:U.sslc24,desc:'Every subject 2024 SSLC paper with answer key.'});
hub({id:'pb-sslc23',types:['previous','answers'],examType:'public',year:'2023',hasAnswerKey:true,title:'SSLC Exam 2023 Papers & Keys',kind:'Older Papers',url:U.sslc23,desc:'All 2023 SSLC papers and answer keys.'});
hub({id:'pb-qb-hub',types:['previous'],examType:'public',year:'2018-2020',title:'Question Bank Archive (older papers)',kind:'Older Papers',url:U.qbHub,desc:'Index page of older SSLC, model, annual and term question papers.'});
hub({id:'pb-model26',types:['model','answers'],examType:'model',year:'2026',hasAnswerKey:true,title:'SSLC Model Exam 2026 Papers & Keys',kind:'Model Exam + Answer Key',url:U.model26,desc:'All 2026 model exam papers and answer keys, EM & MM.'});
hub({id:'pb-model25',types:['model'],examType:'model',year:'2025',title:'SSLC Model Exam 2025',kind:'Model Exam Papers',url:U.model25,desc:'Question papers for the 2025 SSLC model examination.'});

var termHub=function(o){return add(Object.assign({cls:'8-10',subj:'',hub:true,medium:EMMM_VAR,src:'aplus',types:['papers','previous']},o))};
termHub({id:'pb-term1-26',examType:'term1',year:'2026-27',title:'First Term Exam 2026-27',kind:'Term Exam Papers',url:U.term1_26,desc:'First Term papers and answer keys. Choose your class on the page.'});
termHub({id:'pb-term2-25',examType:'term2',year:'2025-26',title:'Second Term Exam 2025-26',kind:'Term Exam Papers',url:U.term2_25,desc:'Second Term papers and answer keys. Choose your class on the page.'});
termHub({id:'pb-annual26',examType:'annual',year:'2026',title:'Annual Exam 2026',kind:'Annual Exam Papers',url:U.annual26,desc:'Annual question papers and answers. Covers Class IX and Class VIII sections.'});
termHub({id:'pb-annual25',examType:'annual',year:'2025',title:'Annual Exam 2025',kind:'Annual Exam Papers',url:U.annual25,desc:'Annual question papers and answers. Choose your class on the page.'});

add({id:'class8-term1-26',cls:'8',subj:'',hub:true,types:['papers','answers'],examType:'term1',year:'2026-27',medium:EMMM_VAR,src:'aplus',url:U.class8FirstTerm,hasAnswerKey:true,title:'Class 8 First Term Exam 2026-27',kind:'Question Papers + Answer Keys',desc:'Class 8 First Term papers and answer keys.'});

['physics','chemistry','biology','maths','ss'].forEach(function(s){
  add({id:'cw-'+s,cls:'10',subj:s,types:['papers'],examType:'chapter',medium:EMMM_VAR,src:'aplus',url:U.label(labelName(s,'10')),title:SUBJ[s].n+' Chapter-wise Questions',kind:'Chapter-wise Questions',desc:'Class 10 '+SUBJ[s].n+' unit tests, worksheets and chapter-wise questions.'});
});

CLASSES.forEach(function(c){
  LINK_SUBJ_KEYS.forEach(function(s){
    var S=SUBJ[s].n;
    add({id:c+'-'+s+'-textbook',cls:c,subj:s,types:['textbook'],medium:EMMM,src:'samagra',url:U.samagra,title:S+' Textbook (Samagra)',kind:'Official SCERT Textbook Portal',desc:'Official SCERT textbook. On Samagra choose: Medium, Class '+c+', then '+S+'.'});
    add({id:c+'-'+s+'-notes',cls:c,subj:s,types:['notes'],medium:EMMM_VAR,src:'aplus',url:U.label(labelName(s,c)),title:S+' Notes & Study Material',kind:'Notes & Study Material',desc:'All Class '+c+' '+S+' notes and study posts.'});
    if(c==='10'){
      add({id:c+'-'+s+'-papers',cls:c,subj:s,hub:true,types:['papers','answers'],examType:'public',year:'2026',medium:EMMM_VAR,src:'aplus',url:U.sslc26,hasAnswerKey:true,title:'SSLC Exam 2026 All Subjects',kind:'Question Papers + Answer Keys',desc:'Open and pick the '+S+' paper and answer key.'});
      add({id:c+'-'+s+'-previous',cls:c,subj:s,hub:true,types:['previous'],examType:'public',year:'2025',medium:EMMM_VAR,src:'aplus',url:U.sslc25,title:'SSLC Exam 2025 All Subjects',kind:'Previous Year Papers',desc:'Open and pick the '+S+' paper and answer key.'});
      add({id:c+'-'+s+'-model',cls:c,subj:s,hub:true,types:['model'],examType:'model',year:'2026',medium:EMMM_VAR,src:'aplus',url:U.model26,title:'SSLC Model Exam 2026 All Subjects',kind:'Model Exam Papers',desc:'Open and pick the '+S+' model paper.'});
    } else {
      add({id:c+'-'+s+'-papers',cls:c,subj:s,hub:true,types:['papers'],examType:'annual',year:'2026',medium:EMMM_VAR,src:'aplus',url:U.annual26,title:'Annual Exam 2026 All Subjects',kind:'Question Papers',desc:'Open and pick Class '+c+' and the '+S+' paper.'});
      add({id:c+'-'+s+'-previous',cls:c,subj:s,hub:true,types:['previous'],examType:'annual',year:'2025',medium:EMMM_VAR,src:'aplus',url:U.annual25,title:'Annual Exam 2025 All Subjects',kind:'Previous Year Papers',desc:'Open and pick Class '+c+' and the '+S+' paper.'});
    }
  });
});

var CANON={},SIBS={},FIRST_BY_URL={};
function rebuildCanon(){
  CANON={};SIBS={};FIRST_BY_URL={};
  ALL.forEach(function(r){
    if(!FIRST_BY_URL[r.url])FIRST_BY_URL[r.url]=r.id;
    var c=FIRST_BY_URL[r.url];CANON[r.id]=c;(SIBS[c]=SIBS[c]||[]).push(r.id);
  });
}
rebuildCanon();
function canon(id){return CANON[id]||id}
function matchesClass(r,c){return r.cls===c||(r.cls==='8-9'&&(c==='8'||c==='9'))||(r.cls==='8-10'&&(c==='8'||c==='9'||c==='10'))}
function has(o,k){return Object.prototype.hasOwnProperty.call(o,k)}
function subjectsFor(cls,mode){
  if(mode==='links')return LINK_SUBJ_KEYS;
  return PDF_SUBJ_ORDER.filter(function(s){
    return ALL.some(function(r){return r.isPdf&&matchesClass(r,cls)&&r.subj===s});
  });
}
var CHAPTERS = [
  {id:'ch-physics',subj:'physics',title:'Effects of Electric Current',desc:'Heating effect, safety fuses, electric power and household wiring.',notes:U.phyNotes,papers:U.phyQP,pdfNotes:'LFHS-310',pdfPapers:'LFHS-345',ask:'Explain Effects of Electric Current from SSLC Physics'},
  {id:'ch-chemistry',subj:'chemistry',title:'Periodic Table & Electronic Configuration',desc:'Subshell configuration, s, p, d, f blocks and periodic trends.',notes:U.label('CHEMISTRY-X'),papers:U.cheQP,pdfNotes:'LFHS-281',pdfPapers:'LFHS-339',ask:'Explain Subshell Electronic Configuration in Chemistry'},
  {id:'ch-biology',subj:'biology',title:'Sensations and Responses',desc:'Neuron structure, impulse transmission, brain regions and reflex actions.',notes:U.label('BIOLOGY-X'),papers:U.sslc26,pdfNotes:'LFHS-277',pdfPapers:'LFHS-326',ask:'Explain Neuron structure and Reflex Action in Biology'},
  {id:'ch-maths',subj:'maths',title:'Arithmetic Sequences',desc:'Algebraic form, common difference and the sum of the first n terms.',notes:U.mathNotes,papers:U.mathQP,pdfNotes:'LFHS-301',pdfPapers:'LFHS-343',ask:'How to find the sum of n terms in an Arithmetic Progression'},
  {id:'ch-ss',subj:'ss',title:'Revolutions That Shaped the World',desc:'American War of Independence, French Revolution and Latin American struggles.',notes:U.label('SOCIAL SCIENCE-X'),papers:U.sslc26,pdfNotes:'LFHS-320',pdfPapers:'LFHS-346',ask:'Summarize the French Revolution causes and effects for SSLC'},
  {id:'ch-malayalam',subj:'malayalam',title:'നരബലി (Narabali)',desc:'ഉലകിന്നുയിരാം ഉണർവുകൾ — ശാസ്ത്ര സാങ്കേതിക മുന്നേറ്റങ്ങളും മനുഷ്യനും.',notes:U.label('MALAYALAM-X'),papers:U.sslc26,pdfNotes:'LFHS-370',pdfPapers:'',ask:'Explain Narabali chapter from Class 10 Malayalam Kerala Padavali'},
  {id:'ch-hindi',subj:'hindi',title:'खिड़की (Khidki)',desc:'लघुकथा — मानवीय संवेदना और जीवन के अनुभव.',notes:U.label('HINDI-X'),papers:U.sslc26,pdfNotes:'LFHS-372',pdfPapers:'',ask:'Explain Khidki chapter summary from Class 10 Hindi'}
];

var AI_QUICK = ["Explain Ohm's Law with an example",'SSLC Physics chapter list','Explain Narabali from Class 10 Malayalam','Toota Hua Aadmi summary in Hindi','How to make a maze game in PictoBlox?','Careers after +2 Science in Kerala','Summarize the French Revolution','Tips to score A+ in Maths'];

function $(id){return document.getElementById(id)}
function esc(s){
  return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');
}
var store = window.LFHSStore || {
  get:function(k,d){try{var v=localStorage.getItem(k);return v?JSON.parse(v):d}catch(e){return d}},
  set:function(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}},
  getRaw:function(k,d){try{var v=localStorage.getItem(k);return v===null?d:v}catch(e){return d}},
  setRaw:function(k,v){try{localStorage.setItem(k,String(v))}catch(e){}},
  remove:function(k){try{localStorage.removeItem(k)}catch(e){}}
};
function clsLabel(c){return /^\d+$/.test(c)?'Class '+c:'Classes '+c}
function rank(r){return Math.min.apply(null,r.types.map(function(t){return TYPE_ORDER.indexOf(t)}))}
function view(r){return r.hub?Object.assign({},r,{subj:''}):r}
function dedupeByUrl(list){var seen={};return list.filter(function(r){if(seen[r.url])return false;seen[r.url]=true;return true})}
function haptic(){if(navigator.vibrate){try{navigator.vibrate(8)}catch(e){}}}

function getProgress(){return store.get('lfhs.progress',{})}
function getProgressState(id){
  var p=getProgress(),c=canon(id);
  if(p[c])return p[c];
  var s=SIBS[c]||[];
  for(var i=0;i<s.length;i++){if(p[s[i]])return p[s[i]]}
  return null;
}
var PROG={
  none:{icon:'fa-regular fa-circle',label:'Not started',cls:''},
  todo:{icon:'fa-solid fa-circle-dot',label:'To study',cls:' todo on'},
  progress:{icon:'fa-solid fa-circle-half-stroke',label:'In progress',cls:' progress on'},
  done:{icon:'fa-solid fa-circle-check',label:'Completed',cls:' done on'}
};
function progressBtnHTML(id,title){
  var s=getProgressState(id)||'none';var P=PROG[s];
  return '<button class="rc-act'+P.cls+'" type="button" data-progress="'+esc(id)+'" data-title="'+esc(title)+'" title="Progress: '+P.label+' (tap to change)" aria-label="Progress for '+esc(title)+': '+P.label+'. Tap to change."><i class="'+P.icon+'"></i></button>';
}
function paintProgressButton(btn,stateVal){
  var P=PROG[stateVal||'none'];
  btn.className='rc-act'+P.cls;
  var i=btn.querySelector('i');if(i)i.className=P.icon;
  btn.title='Progress: '+P.label+' (tap to change)';
  btn.setAttribute('aria-label','Progress for '+(btn.dataset.title||'this resource')+': '+P.label+'. Tap to change.');
}
function cycleProgress(id){
  var c=canon(id);var p=getProgress();var cur=getProgressState(c);
  var next=!cur?'todo':cur==='todo'?'progress':cur==='progress'?'done':null;
  Object.keys(p).forEach(function(k){if(canon(k)===c)delete p[k]});
  if(next)p[c]=next;
  store.set('lfhs.progress',p);
  document.querySelectorAll('[data-progress]').forEach(function(b){if(canon(b.dataset.progress)===c)paintProgressButton(b,next)});
  updateDashProgress();
  haptic();
  toast(!next?'Cleared':next==='todo'?'Marked: To Study':next==='progress'?'Marked: In Progress':'Marked: Completed');
}
function classResources(c){
  var seen={},out=[],wantPdf=(state.sourceMode==='pdfs');
  ALL.forEach(function(r){
    if(!!r.isPdf!==wantPdf)return;
    if(!matchesClass(r,c))return;
    var k=canon(r.id);if(seen[k])return;seen[k]=1;out.push(k);
  });
  return out;
}
function renderDashSubjectTiles(){
  var el=$('dashSubjects');if(!el)return;
  var cls=state.dashClass,wantPdf=(state.sourceMode==='pdfs');
  var subjList=subjectsFor(cls,state.sourceMode);
  el.innerHTML=subjList.map(function(s){
    var list=ALL.filter(function(r){return !!r.isPdf===wantPdf&&matchesClass(r,cls)&&r.subj===s});
    var done=list.filter(function(r){return getProgressState(r.id)==='done'}).length;
    var pct=list.length?Math.round((done/list.length)*100):0;
    var badge=list.length?'<span class="tile-prog'+(pct===0?' zero':'')+'">'+pct+'%</span>':'';
    return '<a class="tile" href="'+nhash(cls,s,'all')+'" style="--h:'+SUBJ[s].h+'"><span class="tile-icon"><i class="fa-solid '+SUBJ[s].ic+'"></i></span><span class="tile-copy"><strong>'+SUBJ[s].n+'</strong>'+badge+'</span></a>';
  }).join('');
}
function updateDashProgress(){
  var cls=state.dashClass;var list=classResources(cls);
  var done=0,inProg=0;
  list.forEach(function(k){var s=getProgressState(k);if(s==='done')done++;else if(s==='progress')inProg++});
  var saved=savedList().length;
  var total=list.length;
  var pct=total?Math.round((done/total)*100):0;
  var elC=$('statCompleted');if(elC)elC.textContent=done;
  var elI=$('statInProgress');if(elI)elI.textContent=inProg;
  var elS=$('statSaved');if(elS)elS.textContent=saved;
  var ring=$('progressRingFg');var ringPct=$('progressRingPct');
  if(ring){var C=2*Math.PI*26;ring.setAttribute('stroke-dasharray',C.toFixed(2));ring.setAttribute('stroke-dashoffset',(C*(1-pct/100)).toFixed(2))}
  if(ringPct)ringPct.textContent=pct+'%';
  var headline=$('progressHeadline');var sub=$('progressSub');
  if(headline&&sub){
    var anyMarked=list.some(function(k){return getProgressState(k)});
    if(!anyMarked){
      headline.textContent='Start tracking your study';
      sub.textContent='Tap the circle on any resource to mark it To Study, In Progress or Completed.';
    } else {
      headline.textContent=done+' of '+total+' Class '+cls+' resources completed';
      sub.textContent=inProg+' in progress. Saved on this device only.';
    }
  }
  if(state.tab==='home'){renderDashSubjectTiles();renderDashMastery();}
}
function renderDashMastery(){
  var mount=$('dashMasteryMount');if(!mount)return;
  var cls=state.dashClass||'10',wantPdf=(state.sourceMode==='pdfs');
  var subjs=subjectsFor(cls,state.sourceMode);
  var quizzes=getQuizHistory(),cards=getFlashcardLibrary(),tasks=getTasks();
  var items=subjs.map(function(s){
    var S=SUBJ[s];if(!S)return null;
    var resList=ALL.filter(function(r){return !!r.isPdf===wantPdf&&matchesClass(r,cls)&&r.subj===s});
    var resPct=resList.length?Math.round((resList.filter(function(r){return getProgressState(r.id)==='done'}).length/resList.length)*100):null;
    var qSub=quizzes.filter(function(q){return q.cls===cls&&String(q.subj||'').toLowerCase().indexOf(s)!==-1});
    var qPct=qSub.length?Math.round(qSub.reduce(function(a,q){return a+(Number(q.score)/Math.max(1,Number(q.total)||1))*100},0)/qSub.length):null;
    var cSub=cards.filter(function(c){return c.cls===cls&&String(c.subj||'').toLowerCase().indexOf(s)!==-1});
    var cPct=cSub.length?Math.round((cSub.filter(function(c){return Number(c.reps)>0}).length/cSub.length)*100):null;
    var parts=[resPct,qPct,cPct].filter(function(v){return v!==null});
    var pct=parts.length?Math.round(parts.reduce(function(a,b){return a+b},0)/parts.length):0;
    return {s:s,n:S.n,pct:pct,resCount:resList.length};
  }).filter(Boolean).slice(0,8);
  var overdue=tasks.find(function(t){return !t.done&&taskStatus(t)==='overdue'});
  var dueCards=dueFlashcardReviews();
  var weakQuiz=quizzes.slice().reverse().find(function(q){return q.total>0&&(q.score/q.total)<0.6});
  var nextTitle,nextMeta,nextHref,nextLabel;
  if(overdue){nextTitle='Finish overdue task: '+overdue.title;nextMeta='From your Study Planner';nextHref='#planner';nextLabel='Open Planner';}
  else if(dueCards.length){nextTitle='Review '+dueCards.length+' due flashcard'+(dueCards.length===1?'':'s');nextMeta='Spaced-repetition queue ready';nextHref='#quiz';nextLabel='Review Now';}
  else if(weakQuiz){nextTitle='Boost quiz score on '+weakQuiz.topic;nextMeta='Last score: '+weakQuiz.score+'/'+weakQuiz.total;nextHref='#quiz';nextLabel='Retry Quiz';}
  else{nextTitle='Explore Class '+cls+' high-yield notes & papers';nextMeta='Track resources, quizzes, and focus sessions to fill mastery bars';nextHref=nhash(cls,'-','all');nextLabel='Browse Study';}
  mount.innerHTML='<div class="mastery-card">'
    +'<div class="today-panel-head" style="margin-bottom:.25rem"><h3><i class="fa-solid fa-chart-line" aria-hidden="true"></i> Curriculum Mastery &middot; Class '+esc(cls)+'</h3><span class="section-note" style="margin:0">Resources + Quizzes + Flashcards</span></div>'
    +'<div class="mastery-bars">'+items.map(function(it){
      return '<a class="mastery-item" href="'+nhash(cls,it.s,'all')+'"><div class="mastery-item-head"><span>'+esc(it.n)+'</span><span>'+it.pct+'%</span></div><div class="mastery-track"><span style="width:'+it.pct+'%"></span></div></a>';
    }).join('')+'</div>'
    +'<div class="next-step-banner"><div><strong style="display:block;font-size:.88rem;color:var(--text-heading)">Recommended next step</strong><span style="font-size:.82rem;color:var(--text-muted)">'+esc(nextTitle)+' &middot; '+esc(nextMeta)+'</span></div><a class="btn btn-primary btn-sm" href="'+esc(nextHref)+'">'+esc(nextLabel)+' <i class="fa-solid fa-arrow-right" aria-hidden="true"></i></a></div>'
    +'</div>';
}

function savedList(){
  var seen={},out=[];
  store.get('lfhs.saved',[]).forEach(function(id){var c=canon(id);if(BYID[c]&&!seen[c]){seen[c]=1;out.push(c)}});
  return out;
}
function isSaved(id){return savedList().indexOf(canon(id))!==-1}
function toggleSave(id){
  var c=canon(id);var list=savedList();var wasSaved=list.indexOf(c)!==-1;
  list=wasSaved?list.filter(function(x){return x!==c}):[c].concat(list);
  store.set('lfhs.saved',list);
  document.querySelectorAll('[data-save]').forEach(function(b){
    if(canon(b.dataset.save)!==c)return;
    b.classList.toggle('on',!wasSaved);b.setAttribute('aria-pressed',String(!wasSaved));
    var i=b.querySelector('i');if(i)i.className='fa-'+(!wasSaved?'solid':'regular')+' fa-star';
  });
  updateSavedCount();updateDashProgress();haptic();
  if(state.tab==='saved')renderSaved();
  toast(wasSaved?'Removed from saved':'Saved');
}
function updateSavedCount(){
  var n=savedList().length;
  var el=$('savedCount');if(el){el.textContent=n;el.hidden=n===0;}
  var sheetEl=$('sheetSavedCount');if(sheetEl){sheetEl.textContent=n;sheetEl.hidden=n===0;}
}
function addRecent(id){
  var list=[id].concat(store.get('lfhs.recent',[]).filter(function(x){return x!==id})).slice(0,6);
  store.set('lfhs.recent',list);
}

function getRecentSearches(){return store.get('lfhs.recentSearch',[])}
function pushRecentSearch(q){
  q=String(q||'').trim();if(q.length<2)return;
  var list=[q].concat(getRecentSearches().filter(function(x){return x.toLowerCase()!==q.toLowerCase()})).slice(0,6);
  store.set('lfhs.recentSearch',list);
}
function showRecentSearches(){
  var list=getRecentSearches();var el=$('searchRecent');
  if(!list.length){el.classList.remove('show');return}
  el.innerHTML='<div class="sr-label">Recent searches</div>'+list.map(function(q){return '<button type="button" data-recent-q="'+esc(q)+'"><i class="fa-solid fa-clock-rotate-left"></i> '+esc(q)+'</button>'}).join('');
  el.classList.add('show');
}
function hideRecentSearches(){$('searchRecent').classList.remove('show')}

function sourceBadge(srcKey,isPdf){
  var src=SRC[srcKey];if(!src)return '';
  var cls='source';var icon='fa-arrow-up-right-from-square';var label='Third-party, '+src.n;
  if(src.official){cls+=' official';icon='fa-circle-check';label='Official, '+src.n+(isPdf?' (PDF)':'')}
  else if(isPdf||src.type==='pdf'){cls+=' pdf-lib';icon='fa-file-pdf';label=src.n}
  else{cls+=' third-party'}
  return '<span class="'+cls+'"><i class="fa-solid '+icon+'"></i> '+label+'</span>';
}

function resourceCard(r0){
  var r=view(r0);
  var S=r.subj?SUBJ[r.subj]:null;
  var saved=isSaved(r.id);
  var pstate=getProgressState(r.id);
  var typeInfo=TYPES[r.types[0]]||TYPES.notes;
  var showExamType=r.examType&&EXAM_TYPE_LABEL[r.examType];
  var out='<article class="rc" style="--h:'+(S?S.h:220)+'">';
  out+='<div class="rc-top"><div class="rc-badges">';
  out+='<span class="tag"><i class="fa-solid '+(S?S.ic:'fa-layer-group')+'"></i> '+(S?S.n:'All subjects')+'</span>';
  if(r.cls)out+='<span class="tag kind">'+esc(clsLabel(r.cls))+'</span>';
  if(showExamType)out+='<span class="tag kind">'+esc(EXAM_TYPE_LABEL[r.examType])+'</span>';
  if(r.hasAnswerKey)out+='<span class="tag answers" title="Includes answer key"><i class="fa-solid fa-circle-check"></i> Key</span>';
  out+='</div><div class="rc-top-actions">';
  out+=progressBtnHTML(r.id,r.title);
  out+='<button class="rc-act" type="button" data-plan="'+esc(r.id)+'" aria-label="Add to study planner: '+esc(r.title)+'" title="Add to Study Planner"><i class="fa-regular fa-calendar-plus"></i></button>';
  out+='<button class="rc-act" type="button" data-share="'+esc(r.id)+'" aria-label="Share: '+esc(r.title)+'" title="Share"><i class="fa-solid fa-share-nodes"></i></button>';
  out+='<button class="rc-act star'+(saved?' on':'')+'" type="button" data-save="'+esc(r.id)+'" aria-pressed="'+saved+'" aria-label="Save: '+esc(r.title)+'" title="Save"><i class="fa-'+(saved?'solid':'regular')+' fa-star"></i></button>';
  out+='</div></div>';
  out+='<h3>'+esc(r.title)+'</h3>';
  out+='<p class="meta"><span><i class="fa-solid fa-graduation-cap"></i> '+esc(clsLabel(r.cls))+'</span>';
  if(r.year)out+='<span><i class="fa-regular fa-calendar"></i> '+esc(r.year)+'</span>';
  out+='<span><i class="fa-solid fa-language"></i> '+esc(r.medium)+'</span>';
  if(r.isPdf&&r.pages)out+='<span><i class="fa-regular fa-file-pdf"></i> '+esc(r.pages)+'p &middot; '+esc(r.size)+'</span>';
  out+='</p>';
  out+='<p class="type"><i class="fa-solid '+typeInfo.ic+'"></i> '+esc(r.kind||typeInfo.full)+'</p>';
  out+='<p class="desc">'+esc(r.desc)+'</p>';
  out+='<div class="rc-foot">'+sourceBadge(r.src,r.isPdf);
  if(r.isPdf){
    var isExamPaper=(r.types.indexOf('papers')!==-1||r.types.indexOf('model')!==-1||r.types.indexOf('previous')!==-1)&&r.types[0]!=='answers'&&!r.hasAnswerKey&&!/answer key/i.test(r.title||'');
    if(isExamPaper){
      out+='<button class="btn btn-outline btn-sm" type="button" data-exam-sim="'+esc(r.id)+'" title="Start a mock exam"><i class="fa-solid fa-stopwatch" aria-hidden="true"></i> Timed</button>';
    }
    out+='<button class="btn btn-primary btn-sm" type="button" data-open-pdf="'+esc(r.id)+'" data-rid="'+esc(r.id)+'">Open PDF <i class="fa-solid fa-book-open-reader" aria-hidden="true"></i></button>';
  }else{
    out+='<a class="btn btn-primary btn-sm" href="'+esc(r.url)+'" target="_blank" rel="noopener noreferrer" data-rid="'+esc(r.id)+'">Open <i class="fa-solid fa-arrow-up-right-from-square" aria-hidden="true"></i><span class="sr-only"> (opens in a new tab)</span></a>';
  }
  out+='</div></article>';
  return out;
}

function chapterCard(ch, idx){
  var S=SUBJ[ch.subj];
  var usePdf=(state.sourceMode==='pdfs'&&ch.pdfNotes&&BYID[ch.pdfNotes]);
  var hidClass = (idx !== undefined && idx >= 3) ? ' rc-ch-more' : '';
  var out='<article class="rc rc-chapter'+hidClass+'" style="--h:'+S.h+'">';
  out+='<div class="rc-top"><span class="tag"><i class="fa-solid '+S.ic+'"></i> '+esc(S.n).toUpperCase()+' &middot; CLASS 10</span></div>';
  out+='<h3>'+esc(ch.title)+'</h3>';
  out+='<p class="meta"><span><i class="fa-solid fa-graduation-cap"></i> Class 10</span></p>';
  out+='<p class="desc">'+esc(ch.desc)+'</p>';
  out+='<div class="rc-actions">';
  if(usePdf){
    out+='<button class="btn btn-primary btn-sm" type="button" data-open-pdf="'+esc(ch.pdfNotes)+'" data-rid="'+esc(ch.pdfNotes)+'">Notes PDF</button>';
    if(ch.pdfPapers&&BYID[ch.pdfPapers])out+='<button class="btn btn-outline btn-sm" type="button" data-open-pdf="'+esc(ch.pdfPapers)+'" data-rid="'+esc(ch.pdfPapers)+'">Papers PDF</button>';
    else out+='<a class="btn btn-outline btn-sm" href="'+esc(ch.papers)+'" target="_blank" rel="noopener noreferrer">Papers (Web) <i class="fa-solid fa-arrow-up-right-from-square" aria-hidden="true"></i></a>';
  }else{
    out+='<a class="btn btn-primary btn-sm" href="'+esc(ch.notes)+'" target="_blank" rel="noopener noreferrer">Notes <i class="fa-solid fa-arrow-up-right-from-square" aria-hidden="true"></i></a>';
    out+='<a class="btn btn-outline btn-sm" href="'+esc(ch.papers)+'" target="_blank" rel="noopener noreferrer">Papers <i class="fa-solid fa-arrow-up-right-from-square" aria-hidden="true"></i></a>';
  }
  out+='<button class="btn btn-ghost btn-sm" type="button" data-ask="'+esc(ch.ask)+'"><i class="fa-solid fa-robot"></i> Ask AI</button>';
  out+='</div></article>';
  return out;
}

function miniRow(r0){
  var r=view(r0);var S=r.subj?SUBJ[r.subj]:null;
  var tInfo=TYPES[r.types[0]]||TYPES.notes;
  var srcName=SRC[r.src]?SRC[r.src].n.split(' /')[0]:'LFHS';
  var inner='<span class="r-ic"><i class="fa-solid '+(S?S.ic:'fa-layer-group')+'"></i></span>'
    +'<span class="r-main"><strong>'+esc(r.title)+'</strong><small>'+(S?S.n:'All subjects')+', '+esc(clsLabel(r.cls))+', '+esc(r.kind||tInfo.full)+'</small></span>'
    +'<span class="r-src">'+(r.isPdf?'PDF · ':'')+esc(srcName)+'</span>';
  if(r.isPdf){
    return '<button type="button" class="mini" data-open-pdf="'+esc(r.id)+'" data-rid="'+esc(r.id)+'" style="--h:'+(S?S.h:220)+';width:100%;text-align:left;cursor:pointer">'+inner+'</button>';
  }
  return '<a class="mini" href="'+esc(r.url)+'" target="_blank" rel="noopener noreferrer" data-rid="'+esc(r.id)+'" style="--h:'+(S?S.h:220)+'">'+inner+'</a>';
}

function chip(href,label,active,icon){
  return '<a class="chip'+(active?' active':'')+'" href="'+href+'"'+(active?' aria-current="true"':'')+'>'+(icon?'<i class="fa-solid '+icon+'"></i> ':'')+label+'</a>';
}

function getTasks(){return store.get('lfhs.tasks',[])}
function setTasks(list){store.set('lfhs.tasks',list);updatePlannerCount();updateDashTasks()}
function updatePlannerCount(){
  var open=getTasks().filter(function(t){return !t.done}).length;
  var el=$('plannerCount');if(el){el.textContent=open;el.hidden=open===0;}
  var mobEl=$('mobilePlannerCount');if(mobEl){mobEl.textContent=open;mobEl.hidden=open===0;}
}
function addTask(title,subj,due){
  title=String(title||'').trim();
  if(!title){toast('Enter a task');return false}
  var tasks=getTasks();
  tasks.unshift({id:'t'+Date.now().toString(36),title:title,subj:subj||'',due:due||'',done:false,createdAt:Date.now()});
  setTasks(tasks);haptic();toast('Task added');return true;
}
function toggleTaskDone(id){var tasks=getTasks();var t=tasks.find(function(x){return x.id===id});if(!t)return;t.done=!t.done;setTasks(tasks);haptic()}
function deleteTask(id){setTasks(getTasks().filter(function(t){return t.id!==id}));haptic()}
function clearDoneTasks(){setTasks(getTasks().filter(function(t){return !t.done}));toast('Completed tasks cleared')}
function taskStatus(t){
  if(t.done||!t.due)return '';
  var today=new Date();today.setHours(0,0,0,0);
  var due=new Date(t.due+'T00:00:00');
  if(due<today)return 'overdue';
  var diff=(due-today)/(1000*60*60*24);
  if(diff<=2)return 'due-soon';
  return '';
}
function todayStr(){var d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}
function fmtDue(s){
  var d=new Date(s+'T00:00:00');if(isNaN(d.getTime()))return s;
  var t0=new Date();t0.setHours(0,0,0,0);
  var diff=Math.round((d-t0)/86400000);
  if(diff===0)return 'today';if(diff===1)return 'tomorrow';if(diff===-1)return 'yesterday';
  return d.toLocaleDateString('en-IN',{day:'numeric',month:'short'});
}
function sortTasks(list){
  return list.slice().sort(function(a,b){
    if(!!a.done!==!!b.done)return a.done?1:-1;
    var ad=a.due||'9999',bd=b.due||'9999';
    if(ad!==bd)return ad<bd?-1:1;
    return (b.createdAt||0)-(a.createdAt||0);
  });
}
function taskRowHTML(t){
  var subjName=t.subj&&has(SUBJ,t.subj)?SUBJ[t.subj].n:'';
  var status=taskStatus(t);
  var dueLabel='';
  if(t.due){
    var cls=status==='overdue'?'overdue-label':'';
    var prefix=status==='overdue'?'Overdue \u00b7 ':'Due ';
    dueLabel=(subjName?' &middot; ':'')+'<span class="'+cls+'">'+prefix+esc(fmtDue(t.due))+'</span>';
  }
  var tid=esc(t.id);
  return '<li class="task-row'+(t.done?' done':'')+(status?' '+status:'')+'" data-task-id="'+tid+'">'
    +'<button class="task-check'+(t.done?' done':'')+'" type="button" data-task-toggle="'+tid+'" aria-label="'+(t.done?'Mark as not done':'Mark as done')+': '+esc(t.title)+'"><i class="fa-solid fa-check"></i></button>'
    +'<span class="task-main"><span class="task-title">'+esc(t.title)+'</span><span class="task-sub">'+esc(subjName)+dueLabel+'</span></span>'
    +'<button class="task-edit" type="button" data-task-edit="'+tid+'" aria-label="Edit task: '+esc(t.title)+'" title="Edit task"><i class="fa-solid fa-pen"></i></button>'
    +'<button class="task-del" type="button" data-task-del="'+tid+'" aria-label="Delete task: '+esc(t.title)+'"><i class="fa-solid fa-xmark"></i></button>'
    +'</li>';
}
function updateDashTasks(){
  var ul=$('dashTodayTasks');if(!ul)return;
  var today=todayStr();
  var todayOpen=sortTasks(getTasks().filter(function(t){return !t.done&&(!t.due||t.due<=today)})).slice(0,4);
  if(!todayOpen.length){ul.innerHTML='<li class="task-empty">Nothing due. <button class="today-add-btn" type="button" data-open-add-task>Add a task</button></li>';return}
  ul.innerHTML=todayOpen.map(taskRowHTML).join('');
}

var state={tab:'home',sourceMode:'pdfs',cls:'10',subj:'-',type:'all',ready:false,dashClass:(function(){var c=store.get('lfhs.class','10');return CLASSES.indexOf(c)!==-1?c:'10'})(),paperType:'all',paperSubject:'all',paperYear:'all',paperAnswers:'all',savedFilter:'all',taskFilter:'open'};
var TABS=['home','notes','papers','planner','coding','careers','ai','saved','connect','creators','quiz','universe','about','study'];
var HOME_TITLE=document.title;
var TITLES={home:'Dashboard',notes:'Study Resources',papers:'Question Bank',planner:'Study Planner',coding:'PictoBlox & ICT',careers:'Career & Colleges',ai:'AI Study Assistant',saved:'Saved Resources',connect:'School Socials',creators:'Creators',quiz:'Quiz Me',universe:'Antigravity Universe',about:'About Us'};
function nhash(c,s,t){return '#notes/'+c+'/'+(s||'-')+'/'+(t||'all')}
function syncSourceModeUI(){
  var isPdf=(state.sourceMode==='pdfs');
  document.querySelectorAll('[data-source-mode]').forEach(function(b){
    var on=(b.dataset.sourceMode===state.sourceMode);
    b.classList.toggle('active',on);
    b.setAttribute('aria-selected',on?'true':'false');
  });
  var badge=$('pdfTotalBadge');
  if(badge)badge.textContent=ALL.filter(function(r){return r.isPdf}).length;
  var nh=$('notesModeHint'),ph=$('papersModeHint');
  if(nh)nh.textContent=isPdf?'In-app PDF reader \u00b7 Opens inside LFHS Hub':'External web links \u00b7 Opens official & blog portals';
  if(ph)ph.textContent=isPdf?'In-app PDF reader \u00b7 Opens inside LFHS Hub':'External web links \u00b7 Opens in a new tab';
}
function setSourceMode(mode){
  if(mode!=='pdfs'&&mode!=='links')return;
  if(state.sourceMode===mode)return;
  state.sourceMode=mode;
  var fixedHash=false;
  if(mode==='links'&&LINK_TYPE_KEYS.indexOf(state.type)===-1){state.type='all';fixedHash=true}
  if(mode==='links'&&state.subj!=='-'&&LINK_SUBJ_KEYS.indexOf(state.subj)===-1){state.subj='-';fixedHash=true}
  if(mode==='pdfs'&&state.subj!=='-'&&subjectsFor(state.cls,'pdfs').indexOf(state.subj)===-1){state.subj='-';fixedHash=true}
  if(fixedHash&&state.tab==='notes'&&window.history&&history.replaceState){
    history.replaceState(null,'',nhash(state.cls,state.subj,state.type));
  }
  syncSourceModeUI();
  if(state.tab==='notes')renderNotes();
  else if(state.tab==='papers')renderPapers();
  else if(state.tab==='home')renderDashboard();
}

function renderDashboard(){
  renderAllContent();
  syncSourceModeUI();
  var ci=$('campusImg');if(ci&&!ci.getAttribute('src')){var bl=document.querySelector('.brand-logo');if(bl&&bl.getAttribute('src'))ci.src=bl.getAttribute('src')}
  var hour=new Date().getHours();
  var greeting=hour<5?'Studying late?':hour<12?'Good morning.':hour<17?'Good afternoon.':hour<21?'Good evening.':"Let's Study!";
  $('dashGreeting').textContent=greeting;
  var cls=state.dashClass;
  var wantPdf=(state.sourceMode==='pdfs');
  $('dashClassLabel').textContent='Class '+cls;
  $('dashPrimaryCta').href=nhash(cls,'-','all');
  $('dashPrimaryCta').innerHTML='Open Class '+cls+' resources <i class="fa-solid fa-arrow-right"></i>';
  document.querySelectorAll('[data-dash-class]').forEach(function(b){b.classList.toggle('active',b.dataset.dashClass===cls)});
  var popularIds;
  if(wantPdf){
    popularIds=cls==='10'?['LFHS-345','LFHS-343','LFHS-339','LFHS-228','LFHS-258','LFHS-353']
      :cls==='9'?['LFHS-100','LFHS-098','LFHS-197','LFHS-198','LFHS-148','LFHS-177']
      :['LFHS-004','LFHS-010','LFHS-069','LFHS-072','LFHS-050','LFHS-084'];
  }else{
    popularIds=cls==='10'?['qp26-physics','qp26-maths','qp26-chemistry','pb-model26','scert-modelq-10','notes-physics-chapters']
      :['pb-annual26','pb-term1-26',cls==='8'?'class8-term1-26':'pb-annual25',cls+'-maths-textbook',cls+'-maths-notes',cls+'-physics-notes'];
  }
  var popular=popularIds.map(function(id){return BYID[id]}).filter(Boolean);
  $('homePopularNote').textContent=cls==='10'?'Frequently needed SSLC resources.':'Frequently needed Class '+cls+' resources.';
  document.querySelectorAll('[data-cls-href]').forEach(function(a){a.href=nhash(cls,'-',a.dataset.clsHref)});
  var papersHref=cls==='10'?'#papers':nhash(cls,'-','papers');
  document.querySelectorAll('[data-cls-papers]').forEach(function(a){a.href=papersHref});
  $('dashPapersCta').textContent=cls==='10'?'SSLC question papers':'Class '+cls+' question papers';
  $('homePopular').innerHTML=popular.map(resourceCard).join('');
  renderDashSubjectTiles();
  var recent=store.get('lfhs.recent',[]).map(function(id){return BYID[id]}).filter(Boolean).slice(0,4);
  $('dashRecent').innerHTML=recent.length?recent.map(miniRow).join(''):'<div class="task-empty">Nothing opened yet. Open a resource and it will show up here.</div>';
  updateDashTasks();updateDashProgress();renderStudyShortcuts();updateStorageCopy();
}

function renderStudyShortcuts(){
  var box=$('dashStudyShortcuts');if(!box)return;
  var due=dueFlashcardReviews(),history=getQuizHistory();
  var html='';
  if(due.length){var batch=Math.min(due.length,10);html+='<button class="chip active" type="button" data-review-due><i class="fa-solid fa-rotate" aria-hidden="true"></i> Review '+(due.length>10?batch+' of ':'')+due.length+' due flashcard'+(due.length===1?'':'s')+'</button>';}
  else {
    var lib=getFlashcardLibrary();
    if(lib.length){var next=Math.min.apply(null,lib.map(function(c){return Number(c.dueAt)||Date.now()}));html+='<span class="section-note">Flashcards are scheduled next for '+esc(new Date(next).toLocaleDateString(undefined,{month:'short',day:'numeric'}))+'.</span>';}
  }
  if(history.length){var latest=history[history.length-1];html+='<button class="chip" type="button" data-continue-quiz="'+esc(latest.id)+'"><i class="fa-solid fa-arrow-rotate-right" aria-hidden="true"></i> Continue: '+esc(latest.topic)+' · '+Number(latest.score||0)+'/'+Number(latest.total||0)+'</button>';}
  box.innerHTML=html?'<div class="study-shortcuts">'+html+'</div>':'';
}

function renderNotes(){
  syncSourceModeUI();
  var cls=state.cls,subj=state.subj,type=state.type,mode=state.sourceMode,wantPdf=(mode==='pdfs');
  var nBody = $('notesBody'), nAux = $('notesAuxView'), nNav = $('notesSubNav');
  if(nBody && nAux && nNav){
    nBody.style.display = 'block';
    nAux.hidden = true;
    nAux.innerHTML = '';
    nNav.querySelectorAll('[data-notes-view]').forEach(function(b){
      var on = b.dataset.notesView === 'resources';
      b.classList.toggle('active', on);
      b.setAttribute('aria-selected', on ? 'true' : 'false');
    });
  }
  var subjList=subjectsFor(cls,mode);
  var typeList=wantPdf?PDF_TYPE_KEYS:LINK_TYPE_KEYS;
  if(subj!=='-'&&subjList.indexOf(subj)===-1){subj='-';state.subj='-';}
  if(type!=='all'&&typeList.indexOf(type)===-1){type='all';state.type='all';}
  var bc=$('notesBreadcrumb');
  var subjName=subj==='-'?'All subjects':(SUBJ[subj]?SUBJ[subj].n:subj);
  var typeName=type==='all'?'All types':(TYPES[type]?TYPES[type].n:type);
  bc.innerHTML='<a href="#notes" class="bc-link">Study Resources</a>'
    +'<span class="sep">/</span><a href="'+nhash(cls,subj,'all')+'" class="bc-link" data-filter-sec="cls">Class '+cls+'</a>'
    +'<span class="sep">/</span><a href="'+nhash(cls,subj,type)+'" class="bc-link" data-filter-sec="subj">'+subjName+'</a>'
    +(type!=='all'?'<span class="sep">/</span><a href="'+nhash(cls,subj,type)+'" class="bc-link" data-filter-sec="type">'+typeName+'</a>':'<span class="sep">/</span><a href="'+nhash(cls,subj,'all')+'" class="bc-link" data-filter-sec="type">All types</a>');

  // Active filter indicators
  var activeFilters = [];
  if(subj !== '-') activeFilters.push({ label: subjName, resetHash: nhash(cls, '-', type) });
  if(type !== 'all') activeFilters.push({ label: typeName, resetHash: nhash(cls, subj, 'all') });

  // Desktop Class Pills
  var classChips = CLASSES.map(function(c){
    return '<a class="chip'+(c===cls?' active':'')+'" href="'+nhash(c,subj,type)+'">Class '+c+'</a>';
  }).join('');

  // Dropdown Selects for Desktop Toolbar
  var subjOptions = '<option value="-">All Subjects</option>' + subjList.map(function(s){
    return '<option value="'+s+'"'+(s===subj?' selected':'')+'>'+(SUBJ[s]?SUBJ[s].n:s)+'</option>';
  }).join('');

  var typeOptions = '<option value="all">All Types</option>' + typeList.map(function(t){
    return '<option value="'+t+'"'+(t===type?' selected':'')+'>'+(TYPES[t]?TYPES[t].n:t)+'</option>';
  }).join('');

  var activeChipsHtml = activeFilters.map(function(af){
    return '<a class="active-filter-chip" href="'+af.resetHash+'" title="Remove filter">'+esc(af.label)+' <i class="fa-solid fa-xmark"></i></a>';
  }).join('');

  var mobileActiveBadge = activeFilters.length ? '<span class="filter-count-badge">'+activeFilters.length+'</span>' : '';
  
  var calloutMsg=wantPdf
    ?'All PDFs open directly in the built-in <strong>LFHS PDF Reader</strong> — no external redirects. Need external portals or Malayalam links? Switch to <strong>Links</strong> above.'
    :'Cards marked <strong>Official</strong> lead to SCERT or Samagra. <strong>Third-party</strong> resources open external sites such as A+ Blog in a new tab.';

  var html = '<div class="notes-filter-container">'
    // Desktop Toolbar
    + '<div class="desktop-filter-toolbar">'
    + '<div class="dft-group"><span class="dft-label">Class</span><div class="chip-group">' + classChips + '</div></div>'
    + '<div class="dft-group"><span class="dft-label">Subject</span><select id="desktopSubjSelect" class="dft-select">' + subjOptions + '</select></div>'
    + '<div class="dft-group"><span class="dft-label">Resource Type</span><select id="desktopTypeSelect" class="dft-select">' + typeOptions + '</select></div>'
    + (activeFilters.length ? '<div style="display:flex;gap:.35rem;align-items:center;margin-left:auto;">' + activeChipsHtml + '<a href="' + nhash(cls, '-', 'all') + '" class="btn btn-ghost btn-sm" style="font-size:.74rem;padding:.2rem .4rem;">Reset all</a></div>' : '')
    + '</div>'
    
    // Mobile Compact Toolbar
    + '<div class="mobile-filter-toolbar">'
    + '<div class="mft-row">'
    + '<div class="mft-class-pills">' + classChips + '</div>'
    + '<button type="button" class="btn btn-filter-trigger" id="openResourceFilterSheetBtn">'
    + '<i class="fa-solid fa-sliders"></i> Filters ' + mobileActiveBadge
    + '</button>'
    + '</div>'
    + (activeFilters.length ? '<div class="mft-active-row">' + activeChipsHtml + '<a href="' + nhash(cls, '-', 'all') + '" class="mft-clear-all">Clear</a></div>' : '')
    + '</div>'
    + '</div>'
    + '<div class="callout"><i class="fa-solid fa-circle-info"></i><span>'+calloutMsg+'</span></div>';

  if(subj==='-'&&type==='all'){
    var totalClassCount=ALL.filter(function(r){return !!r.isPdf===wantPdf&&matchesClass(r,cls)}).length;
    html+='<div class="results-head" style="margin-bottom:.5rem;"><h3>Choose a subject for Class '+cls+'</h3><span>'+totalClassCount+' '+(wantPdf?'PDFs':'links')+'</span></div>'
      +'<div class="tile-grid compact" style="margin-top:.7rem;">'+subjList.map(function(s){
        var list=ALL.filter(function(r){return !!r.isPdf===wantPdf&&matchesClass(r,cls)&&r.subj===s});
        var done=list.filter(function(r){return getProgressState(r.id)==='done'}).length;
        var pct=list.length?Math.round((done/list.length)*100):0;
        var badge=list.length?(wantPdf?'<span class="tile-prog'+(pct===0?' zero':'')+'">'+list.length+' PDF'+(list.length===1?'':'s')+(pct>0?' &middot; '+pct+'%':'')+'</span>':'<span class="tile-prog'+(pct===0?' zero':'')+'">'+pct+'%</span>'):'';
        return '<a class="tile" href="'+nhash(cls,s,'all')+'" style="--h:'+(SUBJ[s]?SUBJ[s].h:200)+'"><span class="tile-icon"><i class="fa-solid '+(SUBJ[s]?SUBJ[s].ic:'fa-book')+'"></i></span><span class="tile-copy"><strong>'+(SUBJ[s]?SUBJ[s].n:s)+'</strong>'+badge+'</span></a>';
      }).join('')+'</div>';
    if(cls==='10'){
      html+='<div class="block"><h3 class="section-title">Popular chapters (Class 10)</h3>'
        +'<p class="section-note" style="margin:.2rem 0 .7rem;">Chapter names follow the textbook edition used to build this page.</p>'
        +'<div class="resource-grid" id="popularChaptersGrid">'+CHAPTERS.map(function(ch, i){ return chapterCard(ch, i); }).join('')+'</div>'
        +'<button type="button" class="btn btn-ghost more-chapters-btn" id="showMoreChaptersBtn"><i class="fa-solid fa-chevron-down"></i> Show more chapters</button>'
        +'</div>';
    }
  } else {
    var items=ALL.filter(function(r){
      if(!!r.isPdf!==wantPdf)return false;
      if(!matchesClass(r,cls))return false;
      var termHub=!r.subj&&r.hub&&(r.examType==='term1'||r.examType==='term2'||r.examType==='annual');
      if(!(subj==='-'||r.subj===subj||termHub))return false;
      return type==='all'||(r.types && r.types.indexOf(type)!==-1);
    });
    items.sort(function(a,b){
      var rd=rank(a)-rank(b);
      if(rd!==0)return rd;
      if(wantPdf){
        var yd=String(b.year||'').localeCompare(String(a.year||''));
        if(yd!==0)return yd;
        return String(a.title||'').localeCompare(String(b.title||''));
      }
      return 0;
    });
    items=dedupeByUrl(items);
    var title='Class '+cls+' / '+(subj==='-'?'All subjects':(SUBJ[subj]?SUBJ[subj].n:subj))+(type==='all'?'':' / '+(TYPES[type]?TYPES[type].n:type));
    html+='<div class="results-head"><h2>'+esc(title)+'</h2><span>'+items.length+' resource'+(items.length===1?'':'s')+'</span></div>';
    if(!items.length){
      html+='<div class="empty-state"><i class="fa-solid fa-folder-open"></i><h3>No resources found</h3><p>Try switching to another type or class above.</p></div>';
    } else {
      html+='<div class="resource-grid">'+items.map(resourceCard).join('')+'</div>';
    }
  }
  
  $('notesBody').innerHTML = html;
  var mChBtn = $('showMoreChaptersBtn');
  if(mChBtn){
    mChBtn.addEventListener('click', function(){
      var g = $('popularChaptersGrid');
      if(g) g.classList.add('all-shown');
      mChBtn.style.display = 'none';
    });
  }

  
  // Attach Desktop Select Handlers
  var dSubj = $('desktopSubjSelect');
  if(dSubj){
    dSubj.addEventListener('change', function(){
      location.hash = nhash(cls, dSubj.value, type);
    });
  }
  var dType = $('desktopTypeSelect');
  if(dType){
    dType.addEventListener('change', function(){
      location.hash = nhash(cls, subj, dType.value);
    });
  }
  
  // Attach Mobile Sheet Trigger
  var mFilterBtn = $('openResourceFilterSheetBtn');
  if(mFilterBtn){
    mFilterBtn.addEventListener('click', function(){
      openResourceFilterSheet(cls, subj, type, subjList, typeList);
    });
  }
}

var rfsLastFocused=null;
function closeResourceFilterSheet(restoreFocus){
  var sheet=$('resourceFilterSheet');
  if(!sheet||sheet.hidden)return;
  sheet.hidden=true;
  document.body.classList.remove('sheet-open');
  var lf=rfsLastFocused;rfsLastFocused=null;
  if(restoreFocus&&lf&&lf.isConnected&&lf.focus){try{lf.focus()}catch(e){}}
}
function openResourceFilterSheet(cls, subj, type, subjList, typeList, activeSec){
  var sheet = $('resourceFilterSheet');
  if(!sheet) return;
  if(sheet.hidden) rfsLastFocused = document.activeElement;
  var tempCls = cls, tempSubj = subj, tempType = type;
  var initSubjs = subjectsFor(tempCls, state.sourceMode);
  if(tempSubj !== '-' && initSubjs.indexOf(tempSubj) === -1) tempSubj = '-';
  var initTypes = (state.sourceMode === 'pdfs') ? PDF_TYPE_KEYS : LINK_TYPE_KEYS;
  if(tempType !== 'all' && initTypes.indexOf(tempType) === -1) tempType = 'all';
  var openSec = activeSec || 'subj';
  
  function getFilteredCount(c, s, t){
    var wantPdf = (state.sourceMode === 'pdfs');
    return ALL.filter(function(r){
      if(!!r.isPdf !== wantPdf) return false;
      if(!matchesClass(r, c)) return false;
      var termHub = !r.subj && r.hub && (r.examType==='term1'||r.examType==='term2'||r.examType==='annual');
      if(!(s === '-' || r.subj === s || termHub)) return false;
      return t === 'all' || (r.types && r.types.indexOf(t) !== -1);
    }).length;
  }

  function renderSheetContent(){
    var sName = tempSubj === '-' ? 'All Subjects' : (SUBJ[tempSubj] ? SUBJ[tempSubj].n : tempSubj);
    var tName = tempType === 'all' ? 'All Types' : (TYPES[tempType] ? TYPES[tempType].n : tempType);
    
    var valCls = $('fbsValCls'); if(valCls) valCls.textContent = 'Class ' + tempCls;
    var valSubj = $('fbsValSubj'); if(valSubj) valSubj.textContent = sName;
    var valType = $('fbsValType'); if(valType) valType.textContent = tName;
    
    var liveCount = getFilteredCount(tempCls, tempSubj, tempType);
    var applyBtn = $('applyResourceFiltersBtn');
    if(applyBtn) applyBtn.textContent = 'Apply Filters (' + liveCount + ')';
    
    sheet.querySelectorAll('.fbs-accordion-row').forEach(function(row){
      var k = row.dataset.fbsRow;
      var isOpen = (k === openSec);
      row.classList.toggle('is-open', isOpen);
      var btn = row.querySelector('.fbs-accordion-btn');
      if(btn) btn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
    });

    var classPills = CLASSES.map(function(c){
      return '<button type="button" class="chip '+(c===tempCls?'active':'')+'" data-ms-cls="'+c+'">Class '+c+'</button>';
    }).join('');
    
    var curSubjList = subjectsFor(tempCls, state.sourceMode);
    var subjPills = '<button type="button" class="chip '+('-'===tempSubj?'active':'')+'" data-ms-subj="-">All Subjects</button>'
      + curSubjList.map(function(s){
        return '<button type="button" class="chip '+(s===tempSubj?'active':'')+'" data-ms-subj="'+s+'">'+(SUBJ[s]?SUBJ[s].n:s)+'</button>';
      }).join('');
      
    var curTypeList = (state.sourceMode === 'pdfs') ? PDF_TYPE_KEYS : LINK_TYPE_KEYS;
    var typePills = '<button type="button" class="chip '+('all'===tempType?'active':'')+'" data-ms-type="all">All Types</button>'
      + curTypeList.map(function(t){
        return '<button type="button" class="chip '+(t===tempType?'active':'')+'" data-ms-type="'+t+'">'+(TYPES[t]?TYPES[t].n:t)+'</button>';
      }).join('');
      
    sheet.querySelector('.rfs-classes').innerHTML = classPills;
    sheet.querySelector('.rfs-subjects').innerHTML = subjPills;
    sheet.querySelector('.rfs-types').innerHTML = typePills;
    
    sheet.querySelectorAll('[data-ms-cls]').forEach(function(b){
      b.onclick = function(){
        tempCls = b.dataset.msCls;
        var allowedSubjs = subjectsFor(tempCls, state.sourceMode);
        if(tempSubj !== '-' && allowedSubjs.indexOf(tempSubj) === -1) tempSubj = '-';
        var allowedTypes = (state.sourceMode === 'pdfs') ? PDF_TYPE_KEYS : LINK_TYPE_KEYS;
        if(tempType !== 'all' && allowedTypes.indexOf(tempType) === -1) tempType = 'all';
        renderSheetContent();
      };
    });
    sheet.querySelectorAll('[data-ms-subj]').forEach(function(b){
      b.onclick = function(){ tempSubj = b.dataset.msSubj; renderSheetContent(); };
    });
    sheet.querySelectorAll('[data-ms-type]').forEach(function(b){
      b.onclick = function(){ tempType = b.dataset.msType; renderSheetContent(); };
    });
  }
  
  sheet.querySelectorAll('.fbs-accordion-btn').forEach(function(btn){
    btn.onclick = function(){
      var sec = btn.dataset.fbsSec;
      openSec = (openSec === sec) ? null : sec;
      renderSheetContent();
    };
  });
  
  renderSheetContent();
  sheet.hidden = false;
  document.body.classList.add('sheet-open');
  setTimeout(function(){ var closeBtn = sheet.querySelector('.rfs-close-btn'); if(closeBtn && closeBtn.focus) closeBtn.focus(); }, 0);
  
  sheet.querySelector('#applyResourceFiltersBtn').onclick = function(){
    closeResourceFilterSheet(false);
    location.hash = nhash(tempCls, tempSubj, tempType);
  };
  sheet.querySelector('#resetResourceFiltersBtn').onclick = function(){
    tempSubj = '-';
    tempType = 'all';
    renderSheetContent();
    closeResourceFilterSheet(false);
    location.hash = nhash(tempCls, '-', 'all');
  };
  sheet.querySelector('.rfs-close-btn').onclick = function(){
    closeResourceFilterSheet(true);
  };
  sheet.onclick = function(e){
    if(e.target === sheet){
      closeResourceFilterSheet(true);
    }
  };
}

function centerActiveChips(){
  document.querySelectorAll('.tab-content.active .chip-row.scroll').forEach(function(row){
    var a=row.querySelector('.chip.active');
    if(!a||row.scrollWidth<=row.clientWidth)return;
    var off=a.getBoundingClientRect().left-row.getBoundingClientRect().left+row.scrollLeft;
    row.scrollLeft=off-(row.clientWidth-a.offsetWidth)/2;
  });
}

function paperPool(){
  var wantPdf=(state.sourceMode==='pdfs');
  return ALL.filter(function(r){
    if(!!r.isPdf!==wantPdf)return false;
    if(wantPdf){
      if(r.cls!=='10')return false;
      return r.types.indexOf('papers')!==-1||r.types.indexOf('model')!==-1||r.types.indexOf('previous')!==-1||r.types.indexOf('answers')!==-1||r.types.indexOf('questionbank')!==-1;
    }
    if(r.cls!=='10'&&r.cls!=='8-10')return false;
    return r.types.indexOf('papers')!==-1||r.types.indexOf('model')!==-1||r.types.indexOf('previous')!==-1||r.types.indexOf('answers')!==-1;
  });
}

function itemPaperType(r){
  if(r.examType)return r.examType;
  if(r.types.indexOf('questionbank')!==-1)return 'questionbank';
  return '';
}

var PAPER_PAGE=10,paperOpen={},paperAll={};
function renderPapers(){
  syncSourceModeUI();
  var wantPdf=(state.sourceMode==='pdfs');
  var calloutEl=$('papersCallout');
  if(calloutEl){
    calloutEl.innerHTML=wantPdf
      ?'<i class="fa-solid fa-circle-info" aria-hidden="true"></i><span>All PDFs open directly in the built-in reader. Looking for Class 8 or 9 PDFs? Open <a href="#notes/8/-/papers" style="text-decoration:underline;font-weight:600;">Class 8 papers</a> or <a href="#notes/9/-/papers" style="text-decoration:underline;font-weight:600;">Class 9 papers</a>.</span>'
      :'<i class="fa-solid fa-circle-info" aria-hidden="true"></i><span>These links open external educational websites in a new tab. The files are not hosted by LFHS. Looking for Class 8 or 9? Open <a href="#notes/8/-/papers" style="text-decoration:underline;font-weight:600;">Class 8 papers</a> or <a href="#notes/9/-/papers" style="text-decoration:underline;font-weight:600;">Class 9 papers</a>.</span>';
  }
  var pool=paperPool();
  var types={};pool.forEach(function(r){var t=itemPaperType(r);if(t)types[t]=true});
  var years={};pool.forEach(function(r){if(r.year)years[r.year]=true});
  var subjects={};pool.forEach(function(r){if(r.subj)subjects[r.subj]=true});
  var hasKeys=pool.some(function(r){return r.hasAnswerKey});
  var typeLabels=Object.assign({questionbank:'Question Bank'},EXAM_TYPE_LABEL);
  var typeOrder=['public','model','questionbank','term1','term2','annual','chapter'];
  if(state.paperType!=='all'&&!types[state.paperType])state.paperType='all';
  if(state.paperSubject!=='all'&&!subjects[state.paperSubject])state.paperSubject='all';
  if(state.paperYear!=='all'&&!years[state.paperYear])state.paperYear='all';
  var typeChips=[['all','All types']].concat(typeOrder.filter(function(t){return types[t]}).map(function(t){return [t,typeLabels[t]||t]}));
  $('paperTypeFilters').innerHTML=typeChips.map(function(p){var v=p[0],l=p[1];return '<button class="chip'+(state.paperType===v?' active':'')+'" type="button" data-paper-type="'+esc(v)+'">'+esc(l)+'</button>'}).join('');
  var subjOrder=wantPdf?PDF_SUBJ_ORDER:Object.keys(subjects);
  var subjKeys=subjOrder.filter(function(k){return subjects[k]});
  var subjChips=[['all','All subjects']].concat(subjKeys.map(function(k){return [k,SUBJ[k].n]}));
  $('paperSubjectFilters').innerHTML=subjKeys.length
    ? subjChips.map(function(p){var v=p[0],l=p[1];return '<button class="chip'+(state.paperSubject===v?' active':'')+'" type="button" data-paper-subject="'+esc(v)+'">'+esc(l)+'</button>'}).join('')
    : '<span class="chip" style="cursor:default;opacity:.7">No subject options</span>';
  var yearList=Object.keys(years).sort(function(a,b){return String(b).localeCompare(String(a))});
  var yearChips=[['all','Any year']].concat(yearList.map(function(y){return [y,y]}));
  $('paperYearFilters').innerHTML=yearChips.map(function(p){var v=p[0],l=p[1];return '<button class="chip'+(state.paperYear===v?' active':'')+'" type="button" data-paper-year="'+esc(v)+'">'+esc(l)+'</button>'}).join('');
  $('paperAnswerFilters').innerHTML=hasKeys
    ? '<button class="chip'+(state.paperAnswers==='all'?' active':'')+'" type="button" data-paper-answers="all">Any</button>'
      +'<button class="chip'+(state.paperAnswers==='with'?' active':'')+'" type="button" data-paper-answers="with"><i class="fa-solid fa-circle-check"></i> With answer key</button>'
    : '<span class="chip" style="cursor:default;opacity:.7">No answer-key filter</span>';

  // Populate Mobile Selects (Phase 7: 2x2 grid of full-width 44px selects with visible labels)
  var mobileTypeSelect = $('mobilePaperTypeSelect');
  if(mobileTypeSelect){
    mobileTypeSelect.innerHTML = typeChips.map(function(p){
      return '<option value="' + esc(p[0]) + '"' + (state.paperType === p[0] ? ' selected' : '') + '>' + esc(p[1]) + '</option>';
    }).join('');
  }
  var mobileSubjSelect = $('mobilePaperSubjectSelect');
  if(mobileSubjSelect){
    mobileSubjSelect.innerHTML = subjChips.map(function(p){
      return '<option value="' + esc(p[0]) + '"' + (state.paperSubject === p[0] ? ' selected' : '') + '>' + esc(p[1]) + '</option>';
    }).join('');
  }
  var mobileYearSelect = $('mobilePaperYearSelect');
  if(mobileYearSelect){
    mobileYearSelect.innerHTML = yearChips.map(function(p){
      return '<option value="' + esc(p[0]) + '"' + (state.paperYear === p[0] ? ' selected' : '') + '>' + esc(p[1]) + '</option>';
    }).join('');
  }
  var mobileAnsSelect = $('mobilePaperAnswersSelect');
  if(mobileAnsSelect){
    mobileAnsSelect.innerHTML = '<option value="all"' + (state.paperAnswers === 'all' ? ' selected' : '') + '>Any</option>'
      + (hasKeys ? '<option value="with"' + (state.paperAnswers === 'with' ? ' selected' : '') + '>With answer key</option>' : '');
  }

  // Active filter badge count for mobile collapsible trigger
  var activeCount = 0;
  if(state.paperType !== 'all') activeCount++;
  if(state.paperSubject !== 'all') activeCount++;
  if(state.paperYear !== 'all') activeCount++;
  if(state.paperAnswers !== 'all') activeCount++;
  var pBadge = $('paperFilterActiveCount');
  if(pBadge){
    pBadge.textContent = activeCount ? (activeCount + ' active') : 'All papers';
    pBadge.style.background = activeCount ? 'var(--primary)' : 'var(--primary-soft)';
    pBadge.style.color = activeCount ? '#fff' : 'var(--primary)';
  }
  var items=pool.filter(function(r){
    if(state.paperType!=='all'&&itemPaperType(r)!==state.paperType)return false;
    if(state.paperSubject!=='all'&&r.subj!==state.paperSubject)return false;
    if(state.paperYear!=='all'&&r.year!==state.paperYear)return false;
    if(state.paperAnswers==='with'&&!r.hasAnswerKey)return false;
    return true;
  });
  var GROUPS;
  if(wantPdf){
    GROUPS=[
      {id:'latest',title:'SSLC 2026 Papers & Keys',icon:'fa-bolt',sub:'Most recent 2026 SSLC public exam question papers and answer keys.',ids:pool.filter(function(r){return r.examType==='public'&&r.year==='2026'}).map(function(r){return r.id})},
      {id:'model',title:'Model Examinations (2026)',icon:'fa-pen-ruler',sub:'Official SCERT 2026 Sets A/B/C, Official 2026 model exams, IT practicals and Set 2.',ids:pool.filter(function(r){return r.examType==='model'}).map(function(r){return r.id})},
      {id:'questionbank',title:'Question Banks (DIET EQIP & Vijayabheri)',icon:'fa-layer-group',sub:'Comprehensive SSLC question banks and practice modules.',ids:pool.filter(function(r){return r.types.indexOf('questionbank')!==-1}).map(function(r){return r.id})},
      {id:'previous',title:'Previous Years (SSLC 2025)',icon:'fa-clock-rotate-left',sub:'2025 SSLC public exam question papers and answer keys.',ids:pool.filter(function(r){return r.examType==='public'&&r.year!=='2026'}).map(function(r){return r.id})}
    ];
  }else{
    GROUPS=[
      {id:'latest',title:'Latest Papers',icon:'fa-bolt',sub:'Most recent exam papers first.',ids:['qp26-physics','qp26-chemistry','qp26-maths','pb-sslc26']},
      {id:'previous',title:'Previous Years',icon:'fa-clock-rotate-left',sub:'Older public exam papers and answer keys.',ids:['pb-sslc25','pb-sslc24','pb-sslc23','pb-qb-hub']},
      {id:'model',title:'Model Examinations',icon:'fa-pen-ruler',sub:'2026 model exam and the official SCERT model papers.',ids:['pb-model26','pb-model25','scert-modelq-10']},
      {id:'term',title:'Term & Annual',icon:'fa-calendar-check',sub:'First Term, Second Term and Annual papers.',ids:['pb-term1-26','pb-term2-25','pb-annual26','pb-annual25']},
      {id:'chapter',title:'Chapter-wise',icon:'fa-list-check',sub:'Unit tests and chapter-wise questions by subject.',ids:['cw-physics','cw-chemistry','cw-biology','cw-maths','cw-ss']}
    ];
  }
  var filteredIds={};items.forEach(function(r){filteredIds[r.id]=true});
  $('paperJump').innerHTML=GROUPS.map(function(g){return '<a class="chip" href="#papers/'+g.id+'"><i class="fa-solid '+g.icon+'"></i> '+g.title+'</a>'}).join('');
  var filtering=state.paperType!=='all'||state.paperSubject!=='all'||state.paperYear!=='all'||state.paperAnswers!=='all';
  var shown=0;
  var body=GROUPS.map(function(g){
    var ids=g.ids.filter(function(id){return filteredIds[id]&&BYID[id]});
    if(!ids.length)return '';
    var first=shown++===0;
    var open=paperOpen[g.id]!==undefined?paperOpen[g.id]:(filtering||first);
    var limit=paperAll[g.id]?ids.length:PAPER_PAGE;
    return '<section class="group paper-group" id="grp-'+g.id+'">'
      +'<div class="group-head"><h3><button type="button" class="grp-toggle" data-grp-toggle="'+g.id+'" aria-expanded="'+(open?'true':'false')+'"><i class="fa-solid '+g.icon+'"></i> <span>'+g.title+'</span><span class="pill">'+ids.length+'</span><i class="fa-solid fa-chevron-down grp-caret" aria-hidden="true"></i></button></h3><p>'+g.sub+'</p></div>'
      +(open?'<div class="resource-grid">'+ids.slice(0,limit).map(function(id){return BYID[id]}).map(resourceCard).join('')+'</div>'
        +(ids.length>limit?'<button type="button" class="btn btn-outline grp-more" data-grp-more="'+g.id+'">Show '+(ids.length-limit)+' more</button>':''):'')
      +'</section>';
  }).join('');
  var resetBtn='<p style="margin-top:.7rem;"><button class="btn btn-outline" type="button" data-paper-reset>Reset filters</button></p>';
  $('papersBody').innerHTML=body||'<div class="empty"><i class="fa-solid fa-filter-circle-xmark"></i><p>No papers match those filters.</p>'+resetBtn+'</div>';
  centerActiveChips();
}

function renderSaved(){
  var all=savedList().map(function(id){return BYID[id]}).filter(Boolean);
  if(!all.length){
    $('savedFilters').innerHTML='';
    $('savedGrid').innerHTML='<div class="sv-empty" style="grid-column:1/-1;"><span class="sv-ic"><i class="fa-regular fa-star"></i></span><strong>Nothing saved yet.</strong><span>Tap the star on any resource and it will wait for you here.</span><a class="btn btn-outline" style="margin-top:.4rem" href="'+nhash(state.dashClass,'-','all')+'">Browse resources</a></div>';
    return;
  }
  var subjKeys={};all.forEach(function(r){subjKeys[r.subj||'_all']=true});
  var keys=Object.keys(subjKeys);
  if(state.savedFilter!=='all'&&!subjKeys[state.savedFilter])state.savedFilter='all';
  var chips=[['all','All ('+all.length+')']].concat(keys.map(function(k){return [k,(k==='_all'?'All subjects':SUBJ[k].n)+' ('+all.filter(function(r){return (r.subj||'_all')===k}).length+')']}));
  $('savedFilters').innerHTML=chips.map(function(p){var v=p[0],l=p[1];return '<button class="chip'+(state.savedFilter===v?' active':'')+'" type="button" data-saved-filter="'+v+'">'+l+'</button>'}).join('');
  var filtered=state.savedFilter==='all'?all:all.filter(function(r){return (r.subj||'_all')===state.savedFilter});
  $('savedGrid').innerHTML=filtered.map(resourceCard).join('');
}

var OFFICIAL=[
  ['HSCAP (+1 admission)','https://hscap.kerala.gov.in/','Higher Secondary Centralised Admission Process'],
  ['VHSE (+1 Vocational)','https://www.vhse.kerala.gov.in/','Vocational Higher Secondary admission'],
  ['Polytechnic admission','https://polyadmission.org/','Kerala Polytechnic diploma admission'],
  ['ITI admission (Kerala)','https://itiadmissions.kerala.gov.in/','Kerala Government ITI admission portal'],
  ['CEE Kerala (KEAM)','https://cee.kerala.gov.in/','KEAM, NEET state counselling'],
  ['NEET UG (NTA)','https://neet.nta.nic.in/','National medical entrance'],
  ['CLAT (NLUs)','https://consortiumofnlus.ac.in/','Integrated 5-year LLB'],
  ['ICAI (CA)','https://www.icai.org/','Chartered Accountancy'],
  ['UPSC','https://upsc.gov.in/','Civil Services']
];
var CAREERS=[
  {g:'general',tag:'Higher Secondary',title:'Choosing your +1 stream',desc:'After Class 10 you can join +1 Science, Commerce or Humanities, or a Vocational Higher Secondary (VHSE) course. Kerala uses a single-window allotment process.',key:'Portal: HSCAP Kerala',src:'HSCAP',url:'https://hscap.kerala.gov.in/',ask:'How do I choose between Science, Commerce and Humanities after Class 10 in Kerala?'},
  {g:'general',tag:'Vocational',title:'VHSE (Vocational Higher Secondary)',desc:'2-year vocational courses in streams such as agriculture, commerce, engineering technology, health and paramedical. Leads to jobs or further study.',key:'Portal: VHSE Kerala',src:'VHSE Kerala',url:'https://www.vhse.kerala.gov.in/',ask:'Explain VHSE courses and career options after Class 10 in Kerala'},
  {g:'polytechnic',tag:'Diploma',title:'Polytechnic Engineering Diplomas',desc:'3-year technical diplomas after Class 10 in branches such as Mechanical, Electrical, Civil, Computer, Chemical. Diploma holders may be able to join B.Tech in second year. Check current rules.',key:'Admission: Kerala Polytechnic',src:'Kerala Polytechnic',url:'https://polyadmission.org/',ask:'Explain Polytechnic Diploma admissions and career prospects in Kerala'},
  {g:'iti',tag:'ITI',title:'Industrial Training Institute (ITI)',desc:'Short vocational training (usually 1-2 years) in trades like electrician, fitter, welder, mechanic, COPA. Good for early entry into skilled trades.',key:'Portal: ITI admissions, Kerala',src:'ITI Admissions Kerala',url:'https://itiadmissions.kerala.gov.in/',ask:'Explain ITI courses and job options after Class 10 in Kerala'},
  {g:'science',tag:'Bio-Science',title:'Medicine & Healthcare (MBBS, BDS, Nursing)',desc:'Usually needs Physics, Chemistry and Biology in +2. Medical admission is through NEET UG followed by state counselling.',key:'Entrance: NEET UG',src:'NEET UG (NTA)',url:'https://neet.nta.nic.in/',ask:'Explain NEET preparation and medical career options after 10th'},
  {g:'science',tag:'Computer Science',title:'Software, AI & Computing',desc:'Common routes: +2 Science with Maths or Computer Science, then B.Tech through KEAM or JEE, or a BCA or B.Sc Computer Science degree.',key:'Entrance: KEAM / JEE',src:'CEE Kerala',url:'https://cee.kerala.gov.in/',ask:'How to become a Software Developer starting from Class 10?'},
  {g:'commerce',tag:'Commerce',title:'Chartered Accountancy (CA) & Finance',desc:'You can register for CA Foundation with ICAI after Class 10 and sit the exam after Class 12. Check ICAI for current rules and fees.',key:'Exam: CA Foundation',src:'ICAI',url:'https://www.icai.org/',ask:'Explain Chartered Accountant (CA) career path and exams after 10th'},
  {g:'humanities',tag:'Humanities & Law',title:'Law & Civil Services',desc:'Integrated 5-year LLB admission uses CLAT after +2. UPSC Civil Services (IAS, IPS, IFS) needs a degree in any stream.',key:'Exams: CLAT / UPSC',src:'UPSC',url:'https://upsc.gov.in/',ask:'How to prepare for Law/CLAT entrance and Civil Services after 10th?'}
];
var FILTERS=[['all','All pathways'],['general','Higher Secondary'],['science','Science'],['commerce','Commerce & CA'],['humanities','Humanities & Law'],['polytechnic','Polytechnic'],['iti','ITI']];
var COLLEGES=[
  {tag:'Engineering',h:200,title:'College of Engineering, Trivandrum (CET)',desc:'Government engineering college offering B.Tech and B.Arch. Admission via KEAM rank list.',url:'https://www.cet.ac.in/',src:'CET official site'},
  {tag:'Medical',h:140,title:'Government Medical College, Kozhikode',desc:'Government medical college. MBBS admission via NEET UG and state counselling.',url:'https://cee.kerala.gov.in/',src:'CEE Kerala (admissions)'},
  {tag:'Arts & Science',h:275,title:'Sacred Heart College, Thevara (Kochi)',desc:'Arts and science college with programmes such as B.Sc Computer Science, B.Com, BBA. Check the college prospectus for current courses.',url:'https://shcollege.ac.in/',src:'College website'},
  {tag:'Arts & Commerce',h:345,title:'St Teresas College, Ernakulam',desc:'Women arts, science and commerce college. Check the college prospectus for current courses.',url:'https://teresas.ac.in/',src:'College website'}
];
var careerFilter='all';
var CAREER_PIE_COLORS={general:'#2563eb',science:'#10b981',commerce:'#f59e0b',humanities:'#a855f7',polytechnic:'#ef4444',iti:'#0891b2'};
var CAREER_PIE_LABELS={general:'Higher Sec / Vocational',science:'Science',commerce:'Commerce & CA',humanities:'Humanities & Law',polytechnic:'Polytechnic',iti:'ITI'};
var CAREER_BARS=[
  {label:'+1 & +2',years:2,color:'#2563eb'},
  {label:'ITI',years:2,color:'#0891b2'},
  {label:'Diploma',years:3,color:'#ef4444'},
  {label:'Bachelor',years:3,color:'#10b981'},
  {label:'B.Tech',years:4,color:'#0ea5e9'},
  {label:'MBBS*',years:5.5,color:'#f59e0b'},
  {label:'Integrated LLB',years:5,color:'#a855f7'}
];
function renderCareerCharts(){
  var counts={};CAREERS.forEach(function(c){counts[c.g]=(counts[c.g]||0)+1});
  var groups=Object.keys(counts).filter(function(g){return CAREER_PIE_COLORS[g]});
  var total=groups.reduce(function(a,g){return a+counts[g]},0);
  var cum=0;var stops=[];
  groups.forEach(function(g){var start=(cum/total)*100;cum+=counts[g];var end=(cum/total)*100;stops.push(CAREER_PIE_COLORS[g]+' '+start+'% '+end+'%')});
  $('careerPie').style.background='conic-gradient('+stops.join(', ')+')';
  $('careerPieLegend').innerHTML=groups.map(function(g){
    var pct=Math.round((counts[g]/total)*100);
    return '<li><span class="swatch" style="background:'+CAREER_PIE_COLORS[g]+'"></span><span class="lg-label">'+CAREER_PIE_LABELS[g]+'</span><span class="lg-val">'+counts[g]+' ('+pct+'%)</span></li>';
  }).join('');
  var maxYears=Math.max.apply(null,CAREER_BARS.map(function(b){return b.years}));
  $('careerBars').innerHTML=CAREER_BARS.map(function(b){
    return '<div class="bar-row">'
      +'<span class="bar-label" title="'+b.label+'">'+b.label+'</span>'
      +'<span class="bar-track"><span class="bar-fill" style="width:'+((b.years/maxYears)*100)+'%;background:'+b.color+'"></span></span>'
      +'<span class="bar-value">'+b.years+' yr'+(b.years===1?'':'s')+'</span></div>';
  }).join('');
}
function renderCareers(){
  $('officialLinks').innerHTML=OFFICIAL.map(function(o){
    return '<a class="chip" href="'+o[1]+'" target="_blank" rel="noopener noreferrer" title="'+esc(o[2])+'">'+esc(o[0])+' <i class="fa-solid fa-arrow-up-right-from-square"></i></a>';
  }).join('');
  $('careerFilters').innerHTML=FILTERS.map(function(f){
    return '<button class="chip'+(careerFilter===f[0]?' active':'')+'" type="button" data-cf="'+f[0]+'" aria-pressed="'+(careerFilter===f[0])+'">'+f[1]+'</button>';
  }).join('');
  var list=CAREERS.filter(function(c){return careerFilter==='all'||c.g===careerFilter});
  $('careerGrid').innerHTML=list.map(function(c){
    return '<article class="rc" style="--h:235">'
      +'<div class="rc-top"><span class="tag ctag-'+c.g+'" style="background:'+CAREER_PIE_COLORS[c.g]+'22"><i class="fa-solid fa-compass"></i> '+esc(c.tag)+'</span></div>'
      +'<h3>'+esc(c.title)+'</h3>'
      +'<p class="meta"><span><i class="fa-solid fa-key"></i> '+esc(c.key)+'</span></p>'
      +'<p class="desc">'+esc(c.desc)+'</p>'
      +'<div class="rc-actions">'
      +'<a class="btn btn-primary btn-sm" href="'+esc(c.url)+'" target="_blank" rel="noopener noreferrer">Official: '+esc(c.src)+'</a>'
      +'<button class="btn btn-ghost btn-sm" type="button" data-ask="'+esc(c.ask)+'"><i class="fa-solid fa-robot"></i> Ask AI</button></div></article>';
  }).join('');
  $('collegeGrid').innerHTML=COLLEGES.map(function(c){
    var out='<article class="rc" style="--h:'+c.h+'">';
    out+='<div class="rc-top"><span class="tag">'+esc(c.tag)+'</span></div>';
    out+='<h3>'+esc(c.title)+'</h3>';
    out+='<p class="desc">'+esc(c.desc)+'</p>';
    if(c.url){
      out+='<div class="rc-foot"><span class="source">'+esc(c.src)+'</span><a class="btn btn-outline btn-sm" href="'+esc(c.url)+'" target="_blank" rel="noopener noreferrer">Visit</a></div>';
    } else {
      out+='<div class="rc-foot"><span class="source">Check the college official website for its prospectus.</span></div>';
    }
    out+='</article>';
    return out;
  }).join('');
  renderCareerCharts();
}

function renderPlanner(){
  var tasks=getTasks();
  var list=tasks;
  if(state.taskFilter==='open')list=tasks.filter(function(t){return !t.done});
  else if(state.taskFilter==='done')list=tasks.filter(function(t){return t.done});
  else if(state.taskFilter==='overdue')list=tasks.filter(function(t){return !t.done&&taskStatus(t)==='overdue'});
  if(state.plannerSubjectFilter){
    list=list.filter(function(t){return t.subj===state.plannerSubjectFilter});
  }
  list=sortTasks(list);
  document.querySelectorAll('[data-task-filter]').forEach(function(b){b.classList.toggle('active',b.dataset.taskFilter===state.taskFilter)});
  var subjFilterEl=$('plannerSubjFilter');
  if(subjFilterEl&&!subjFilterEl.dataset.init){
    subjFilterEl.dataset.init='1';
    subjFilterEl.innerHTML='<option value="">All Subjects</option>'+Object.keys(SUBJ).map(function(k){return '<option value="'+k+'">'+SUBJ[k].n+'</option>'}).join('');
    subjFilterEl.addEventListener('change',function(){
      state.plannerSubjectFilter=subjFilterEl.value;
      renderPlanner();
    });
  }
  if(subjFilterEl)subjFilterEl.value=state.plannerSubjectFilter||'';
  var focusTaskSel=$('focusTaskSelect');
  if(focusTaskSel){
    var curVal=focusTaskSel.value;
    var openTasks=tasks.filter(function(t){return !t.done});
    focusTaskSel.innerHTML='<option value="">General Study (No task)</option>'+openTasks.map(function(t){
      return '<option value="'+esc(t.id)+'">'+esc(t.title)+'</option>';
    }).join('');
    if(curVal&&openTasks.some(function(t){return t.id===curVal}))focusTaskSel.value=curVal;
  }
  if(!list.length){
    var msg=state.taskFilter==='done'?'No completed tasks yet.':state.taskFilter==='overdue'?'No overdue tasks.':state.taskFilter==='open'?'No open tasks. Add one above to get started.':'No tasks yet.';
    $('plannerList').innerHTML='<div class="empty"><i class="fa-regular fa-clipboard"></i><p>'+msg+'</p></div>';
    return;
  }
  $('plannerList').innerHTML='<ul class="task-list" style="gap:6px;">'+list.map(taskRowHTML).join('')+'</ul>';
}

var SECTIONS=[
  {id:'s-about',title:'About Us',sub:'Section, the story behind the Academic Hub',url:'#about',kw:'about us story team mission students school lfhs',ic:'fa-circle-info',h:215},
  {id:'s-updates',title:'What’s new (update log)',sub:'Section, latest updates in the Creators tab',url:'#creators',kw:'update log changelog whats new updates version release',ic:'fa-clock-rotate-left',h:150},
  {id:'s-creators',title:'Creators',sub:'Section, the LFHS community',url:'#creators',kw:'creators credits sourav aibel team',ic:'fa-users',h:235},
  {id:'s-careers',title:'Career Guidance & Colleges',sub:'Section, streams, entrance exams, colleges',url:'#careers',kw:'career college stream neet keam polytechnic iti vhse diploma ca law',ic:'fa-compass',h:235},
  {id:'s-coding',title:'PictoBlox & ICT Coding Corner',sub:'Section, projects and coding help',url:'#coding',kw:'pictoblox coding scratch ict ai robotics',ic:'fa-laptop-code',h:170},
  {id:'s-planner',title:'Study Planner',sub:'Section, your personal task list',url:'#planner',kw:'planner task todo study list',ic:'fa-list-check',h:235},
  {id:'s-ai',title:'AI Study Assistant',sub:'Section, ask a question',url:'#ai',kw:'ai chatbot doubt help assistant',ic:'fa-robot',h:345},
  {id:'s-social',title:'School Socials',sub:'Section, YouTube and Instagram',url:'#connect',kw:'youtube instagram school social',ic:'fa-share-nodes',h:20}
];
var SEARCH_SUGGESTIONS=['Physics','Class 10 Maths','2026 model exam','PictoBlox','Career','Textbook','Answer key'];
var COMMON_ALIASES={'math':'mathematics','maths':'mathematics','phy':'physics','chem':'chemistry','bio':'biology','sst':'social science','ss':'social science','sci':'science','x':'10','ix':'9','viii':'8','sslc':'10','10th':'10','9th':'9','8th':'8'};
var ML_ALIASES={'ഭൗതികശാസ്ത്രം':'physics','രസതന്ത്രം':'chemistry','ജീവശാസ്ത്രം':'biology','ഗണിതം':'mathematics','ഗണിതശാസ്ത്രം':'mathematics','സാമൂഹ്യശാസ്ത്രം':'social science','ഇംഗ്ലീഷ്':'english','ഹിന്ദി':'hindi','മലയാളം':'malayalam'};
Object.assign(COMMON_ALIASES,{'pyq':'previous','pyqs':'previous','qp':'question'},ML_ALIASES);
function normalizeToken(t){t=String(t||'').toLowerCase();return has(COMMON_ALIASES,t)?COMMON_ALIASES[t]:t}
/* "electricity" should find "Electric Energy": try the word, then the word without a common ending */
function stemToken(t){var m=/^([a-z]{5,}?)(?:ity|ism|ation|ations|ing|ical|es|s)$/.exec(t);return m?m[1]:t}
function tokenHit(hay,t){
  if(/^\d{1,2}$/.test(t))return new RegExp('(^|[^0-9])'+t+'([^0-9]|$)').test(hay);
  return hay.indexOf(t)!==-1||hay.indexOf(stemToken(t))!==-1;
}
function searchItems(){
  var res=ALL.map(function(r){
    var v=view(r);var S=v.subj?SUBJ[v.subj]:null;
    var tInfo=TYPES[v.types[0]]||TYPES.notes;
    var srcLabel=SRC[v.src]?SRC[v.src].n:'LFHS';
    return {title:v.title,sub:(S?S.n:'All subjects')+', '+clsLabel(v.cls)+', '+(v.kind||tInfo.full),url:v.url,ext:!r.isPdf,isPdf:!!r.isPdf,rid:r.id,ic:S?S.ic:'fa-layer-group',h:S?S.h:220,src:(r.isPdf?'PDF · ':'')+srcLabel.split(' /')[0],exactTitle:v.title.toLowerCase(),
      hay:[r.id,v.title,v.kind,v.desc,S?S.n+' '+S.kw:'all subjects','class '+v.cls,v.year,v.medium,v.examType,r.isPdf?'pdf':'link',r.file||'',r.hasAnswerKey?'answer key answers':'',srcLabel,v.types.map(function(t){return (TYPES[t]&&TYPES[t].full)||t}).join(' ')].join(' ').toLowerCase()};
  });
  var chs=CHAPTERS.map(function(c){
    var usePdf=!!(c.pdfNotes&&BYID[c.pdfNotes]);
    return {title:c.title,sub:SUBJ[c.subj].n+', Class 10, Chapter notes',url:c.notes,ext:!usePdf,isPdf:usePdf,rid:usePdf?c.pdfNotes:'',ic:SUBJ[c.subj].ic,h:SUBJ[c.subj].h,src:usePdf?'PDF · Chapter':'A+ Blog',exactTitle:c.title.toLowerCase(),
      hay:[c.title,c.desc,SUBJ[c.subj].n,SUBJ[c.subj].kw,'class 10 chapter notes pdf'].join(' ').toLowerCase()};
  });
  var secs=SECTIONS.map(function(s){return {title:s.title,sub:s.sub,url:s.url,ext:false,isPdf:false,ic:s.ic,h:s.h,src:'LFHS',exactTitle:s.title.toLowerCase(),hay:(s.title+' '+s.kw).toLowerCase()}});
  return secs.concat(chs,res);
}
var SEARCH_INDEX=null;
function runSearch(q){
  if(!SEARCH_INDEX)SEARCH_INDEX=searchItems();
  var tokens=q.toLowerCase().split(/\s+/).filter(Boolean).map(normalizeToken);
  var hits=SEARCH_INDEX.filter(function(it){var hay=it.hay+' '+(it.exactTitle||'');return tokens.every(function(t){return tokenHit(hay,t)})})
    .map(function(it){
      var score=0;var title=it.exactTitle||'';
      tokens.forEach(function(t){
        if(title===t)score+=30;
        else if(title.indexOf(t+' ')===0)score+=16;
        else if(title.indexOf(t)!==-1)score+=8;
        else if(title.indexOf(stemToken(t))!==-1)score+=12;
        else if(tokenHit(it.hay,t))score+=3;
      });
      if(it.isPdf)score+=4;
      if(it.src.indexOf('SCERT Kerala')!==-1)score+=2;
      return {it:it,score:score};
    })
    .sort(function(a,b){return b.score-a.score}).map(function(x){return x.it});
  var seen={};
  return hits.filter(function(h){var k=h.rid||h.url;if(seen[k])return false;seen[k]=true;return true}).slice(0,40);
}
function onSearch(){
  var q=$('searchInput').value.trim();
  $('searchClear').hidden=!q;hideRecentSearches();
  if(!q){document.body.classList.remove('searching');$('searchSummary').textContent='';$('searchResults').innerHTML='';textSearchReset();return}
  var hits=runSearch(q);
  document.body.classList.add('searching');
  textSearchRefresh(q);
  $('searchSummary').textContent=hits.length?hits.length+' result'+(hits.length===1?'':'s')+' for '+q:'No results for '+q+'. Try a subject, class or year.';
  if(!hits.length){
    $('searchResults').innerHTML='<div class="empty"><i class="fa-solid fa-magnifying-glass"></i>'
      +'<p>Nothing matched that search.</p><p style="margin-top:.4rem;font-size:.82rem;">Try one of these:</p>'
      +'<div class="chip-row">'+SEARCH_SUGGESTIONS.map(function(s){return '<button class="chip" type="button" data-search-suggest="'+esc(s)+'">'+esc(s)+'</button>'}).join('')+'</div></div>';
    return;
  }
  $('searchResults').innerHTML=hits.map(function(h){
    var inner='<span class="r-ic"><i class="fa-solid '+h.ic+'"></i></span>'
      +'<span class="r-main"><strong>'+esc(h.title)+'</strong><small>'+esc(h.sub)+'</small></span>'
      +'<span class="r-src">'+esc(h.src)+'</span>';
    if(h.isPdf&&h.rid){
      return '<button type="button" class="result" data-open-pdf="'+esc(h.rid)+'" data-rid="'+esc(h.rid)+'" style="--h:'+h.h+';width:100%;text-align:left;cursor:pointer">'+inner+'</button>';
    }
    return '<a class="result" href="'+esc(h.url)+'" '+(h.ext?'target="_blank" rel="noopener noreferrer"':'')+' '+(h.rid?'data-rid="'+esc(h.rid)+'"':'')+' style="--h:'+h.h+'">'+inner+'</a>';
  }).join('');
}
function clearSearch(){
  $('searchInput').value='';$('searchClear').hidden=true;document.body.classList.remove('searching');
  $('searchSummary').textContent='';$('searchResults').innerHTML='';textSearchReset();hideRecentSearches();
}

function route(){
  var rawHash=(location.hash||'#home').slice(1);
  if(rawHash.indexOf('search?')===0){
    var qm=/(?:^|&)q=([^&]+)/.exec(rawHash.slice(7));
    var sq='';
    if(qm){try{sq=decodeURIComponent(qm[1].replace(/\+/g,' '))}catch(e){sq=qm[1].replace(/\+/g,' ')}}
    state.tab='home';state.ready=true;
    document.querySelectorAll('.tab-content').forEach(function(s){s.classList.toggle('active',s.id==='tab-home')});
    document.querySelectorAll('[data-tab]').forEach(function(a){if(a.dataset.tab==='home')a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')});
    document.querySelectorAll('[data-seg]').forEach(function(a){
      if(a.dataset.seg==='papers')a.href=state.dashClass==='10'?'#papers':nhash(state.dashClass,'-','papers');
      a.removeAttribute('aria-current');
    });
    document.title=HOME_TITLE;
    closeMore();
    if($('moreBtn'))$('moreBtn').classList.remove('on-tab');
    renderDashboard();
    if(sq){$('searchInput').value=sq;onSearch()}
    else clearSearch();
    window.scrollTo({top:0,left:0,behavior:'instant'});
    return;
  }
  var parts=rawHash.split('/');
  if($('pdfModal')&&$('pdfModal').classList.contains('show')&&parts[0]!=='pdf')closePdfModal();
  if(parts[0]==='pdf'&&parts[1]&&BYID[parts[1]]&&BYID[parts[1]].isPdf){
    var targetPdf=BYID[parts[1]];
    state.sourceMode='pdfs';
    state.cls=CLASSES.indexOf(targetPdf.cls)!==-1?targetPdf.cls:state.dashClass;
    state.subj=has(SUBJ,targetPdf.subj)?targetPdf.subj:'-';
    state.type='all';
    parts=['notes',state.cls,state.subj,'all'];
    setTimeout(function(){openPdfViewer(targetPdf.id)},0);
  }
  var rawTab=parts[0];
  var validTab=TABS.indexOf(rawTab)!==-1;
  var tab=validTab?rawTab:'home';
  if(rawTab&&rawTab!=='home'&&!validTab&&rawTab!=='pdf'&&rawTab.indexOf('search?')!==0){
    setTimeout(function(){
      var existing=$('lfhsNotFoundNote');if(existing)existing.remove();
      var host=$('tab-home');if(!host)return;
      var note=document.createElement('div');note.id='lfhsNotFoundNote';note.className='callout';note.setAttribute('role','status');
      note.innerHTML='<i class="fa-solid fa-compass" aria-hidden="true"></i><span><h1>Page not found</h1><p>We could not find “#'+esc(rawTab.slice(0,40))+'”. Showing the dashboard instead.</p></span><button type="button" class="btn btn-ghost btn-sm" aria-label="Dismiss" onclick="this.parentElement.remove()">Dismiss</button>';
      host.insertBefore(note,host.firstChild);
    },0);
  } else {
    var oldNf=$('lfhsNotFoundNote');if(oldNf)oldNf.remove();
  }
  var changed=tab!==state.tab||!state.ready;
  state.tab=tab;state.ready=true;
  if(tab==='notes'){
    state.cls=CLASSES.indexOf(parts[1])!==-1?parts[1]:state.dashClass;
    if(CLASSES.indexOf(parts[1])!==-1&&state.dashClass!==parts[1]){state.dashClass=parts[1];store.set('lfhs.class',parts[1])}
    var validSubjs=subjectsFor(state.cls,state.sourceMode);
    var validTypes=state.sourceMode==='pdfs'?PDF_TYPE_KEYS:LINK_TYPE_KEYS;
    state.subj=(has(SUBJ,parts[2])&&validSubjs.indexOf(parts[2])!==-1)?parts[2]:'-';
    state.type=(has(TYPES,parts[3])&&validTypes.indexOf(parts[3])!==-1)?parts[3]:'all';
    if((parts[2]&&parts[2]!=='-'&&state.subj==='-')||(parts[3]&&parts[3]!=='all'&&state.type==='all')){
      if(window.history&&history.replaceState)history.replaceState(null,'',nhash(state.cls,state.subj,state.type));
    }
  }
  clearSearch();
  document.querySelectorAll('.tab-content').forEach(function(s){s.classList.toggle('active',s.id==='tab-'+tab)});
  if(typeof onAiTabShown==='function')onAiTabShown(tab==='ai');
  var navTab=tab==='papers'?'notes':tab;
  document.querySelectorAll('[data-tab]').forEach(function(a){if(a.dataset.tab===navTab)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')});
  var papersOn=tab==='papers'||(tab==='notes'&&state.type==='papers');
  document.querySelectorAll('[data-seg]').forEach(function(a){
    if(a.dataset.seg==='papers')a.href=state.dashClass==='10'?'#papers':nhash(state.dashClass,'-','papers');
    if((a.dataset.seg==='papers')===papersOn)a.setAttribute('aria-current','true');else a.removeAttribute('aria-current');
  });
  document.title=tab==='home'?HOME_TITLE:(TITLES[tab]||'Subjects')+' - LFHS Hub';
  closeMore();
  $('moreBtn').classList.toggle('on-tab',['home','notes','papers','planner','ai'].indexOf(tab)===-1);
  if(tab==='home')renderDashboard();
  else if(tab==='notes')renderNotes();
  else if(tab==='papers'){if(parts[1])paperOpen[parts[1]]=true;renderPapers();if(parts[1]&&$('grp-'+parts[1])){$('grp-'+parts[1]).scrollIntoView();return}}
  else if(tab==='planner')renderPlanner();
  else if(tab==='saved')renderSaved();
  else if(tab==='quiz'){initQuiz();if(QZ.pendingTopic)launchPendingTopic();if(FC.pendingReview)launchDueReview()}
  else if(tab==='universe')initUniverse();
  else if(tab==='about')initAbout();
  else if(tab==='creators'){renderUpdates();markUpdatesSeen()}
  else if(tab==='careers'){renderCareers();careersInit()}
  else if(tab==='coding')renderCoding();
  if(tab!=='about'&&AB.full)setAboutFull(false);
  uvsTab(tab==='universe');
  aboutPushActive();
  window.scrollTo({top:0,left:0,behavior:'instant'});
}
window.addEventListener('hashchange',route);

function applyTheme(t){
  var h=document.documentElement;h.dataset.theme=t;
  var dark=t==='dark',volt=h.dataset.palette==='volt';
  $('themeBtn').setAttribute('aria-label',(dark?'Switch to light mode':'Switch to dark mode')+'. Hold for '+(volt?'Ink':'Volt')+' colours');
  $('themeBtn').setAttribute('aria-pressed',dark);
  $('themeBtn').title='Tap: light or dark. Hold: switch colours';
  $('themeBtn').querySelector('i').className='fa-solid '+(dark?'fa-sun':'fa-moon');
  $('themeBtn2').querySelector('i').className='fa-solid '+(dark?'fa-sun':'fa-moon');
  var meta=document.querySelector('meta[name="theme-color"]');
  if(meta)meta.setAttribute('content',volt?(dark?'#07080a':'#2bff88'):(dark?'#0a0a16':'#4338ca'));
}
function toggleTheme(){var next=document.documentElement.dataset.theme==='dark'?'light':'dark';applyTheme(next);store.set('lfhs.theme',next)}
function applyPalette(p){
  var h=document.documentElement;
  if(p==='volt')h.dataset.palette='volt';else delete h.dataset.palette;
  applyTheme(h.dataset.theme||'light');
}
var paletteBusy=false;
/* Volt arrives as shattering obsidian shards; Ink returns as a spreading drop. */
function togglePalette(btn){
  if(paletteBusy)return;
  var h=document.documentElement,next=h.dataset.palette==='volt'?'ink':'volt';
  var r=btn.getBoundingClientRect(),x=r.width?r.left+r.width/2:innerWidth/2,y=r.width?r.top+r.height/2:0;
  function swap(){h.classList.add('palette-swap');applyPalette(next);h.classList.remove('theme-anim')}
  function done(){paletteBusy=false;h.classList.remove('palette-swap')}
  store.set('lfhs.palette',next);
  if(navigator.vibrate)navigator.vibrate(next==='volt'?[20,40,35]:30);
  var calm=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
  if(!document.startViewTransition||!h.animate||calm){swap();requestAnimationFrame(done);return}
  paletteBusy=true;h.classList.add('palette-swap');
  var vt=document.startViewTransition(swap);
  vt.ready.then(function(){
    var R=Math.hypot(Math.max(x,innerWidth-x),Math.max(y,innerHeight-y))*1.06,from,to;
    if(next==='volt'){
      var a=[],b=[];
      for(var i=0;i<28;i++){var g=i/28*Math.PI*2,k=R*(i%2?1:1.3+Math.random()*.5);a.push(x+'px '+y+'px');b.push((x+Math.cos(g)*k)+'px '+(y+Math.sin(g)*k)+'px')}
      from='polygon('+a.join()+')';to='polygon('+b.join()+')';
    }else{from='circle(0px at '+x+'px '+y+'px)';to='circle('+R+'px at '+x+'px '+y+'px)'}
    h.animate({clipPath:[from,to]},{duration:850,easing:'cubic-bezier(.65,0,.25,1)',fill:'both',pseudoElement:'::view-transition-new(root)'});
  }).catch(function(){});
  vt.finished.then(done,done);
}
function bindThemeButton(btn){
  var HOLD=650,raf=0,t0=0,held=false,sx=0,sy=0;
  function stop(){cancelAnimationFrame(raf);raf=0;btn.classList.remove('holding');btn.style.removeProperty('--hold')}
  function tick(){
    var p=(performance.now()-t0)/HOLD;
    if(p>=1){held=true;stop();togglePalette(btn);return}
    if(p>.2){btn.classList.add('holding');btn.style.setProperty('--hold',(p*100)+'%')}
    raf=requestAnimationFrame(tick);
  }
  function start(){stop();held=false;t0=performance.now();raf=requestAnimationFrame(tick)}
  btn.addEventListener('pointerdown',function(e){if(e.button)return;sx=e.clientX;sy=e.clientY;start()});
  btn.addEventListener('pointermove',function(e){if(raf&&Math.hypot(e.clientX-sx,e.clientY-sy)>12)stop()});
  ['pointerup','pointercancel','pointerleave','blur'].forEach(function(n){btn.addEventListener(n,stop)});
  btn.addEventListener('contextmenu',function(e){e.preventDefault()});
  btn.addEventListener('keydown',function(e){if(e.key==='Enter'||e.key===' '){e.preventDefault();if(!e.repeat)start()}});
  btn.addEventListener('keyup',function(e){if(e.key!=='Enter'&&e.key!==' ')return;e.preventDefault();var tap=raf&&!held;stop();if(tap)toggleTheme()});
  btn.addEventListener('click',function(e){if(held&&e.detail){held=false;return}held=false;toggleTheme()});
}
var moreLastFocused=null;
function closeMore(restoreFocus){
  var sheet=$('moreSheet');if(!sheet||sheet.hidden)return;
  sheet.hidden=true;$('moreBtn').setAttribute('aria-expanded','false');document.body.classList.remove('sheet-open');
  if(restoreFocus){var lf=moreLastFocused||$('moreBtn');moreLastFocused=null;if(lf&&lf.isConnected&&lf.focus)try{lf.focus()}catch(e){}}
}

function syncModalScrollLock(){
  var anyOpen=!!document.querySelector('.modal-back.show, .pdf-modal-back.show');
  document.body.classList.toggle('modal-open',anyOpen);
}
var lastFocused=null;
var editingTaskId=null;
function openTaskModal(){
  var sel=$('modalTaskSubject');
  sel.innerHTML='<option value="">No specific subject</option>'+Object.keys(SUBJ).map(function(k){return '<option value="'+k+'">'+SUBJ[k].n+'</option>'}).join('');
  if(!editingTaskId){
    $('taskModalTitle').textContent='Add a study task';
    $('modalAddTaskBtn').textContent='Add task';
    $('modalTaskTitle').value='';$('modalTaskDue').value='';
  }
  $('modalTaskTitle').removeAttribute('aria-invalid');
  lastFocused=document.activeElement;
  $('taskModal').classList.add('show');
  syncModalScrollLock();
  setTimeout(function(){$('modalTaskTitle').focus()},0);
}
function closeTaskModal(){
  $('taskModal').classList.remove('show');
  syncModalScrollLock();
  editingTaskId=null;
  var lf=lastFocused;lastFocused=null;
  if(lf&&lf.isConnected&&lf.focus){try{lf.focus()}catch(e){}}
}
function setDueDateOffset(days, inputId){
  var d=new Date();
  d.setDate(d.getDate()+days);
  var str=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
  var el=$(inputId);
  if(el){el.value=str;el.dispatchEvent(new Event('input'));}
}
if(window.LFHSA11y){
  window.LFHSA11y.bindDialogTrap($('taskModal'));
  window.LFHSA11y.bindDialogTrap($('pdfModal'));
  window.LFHSA11y.bindDialogTrap($('moreSheet'));
  window.LFHSA11y.bindDialogTrap($('resourceFilterSheet'));
}
var campusEl=$('campusImg');
if(campusEl){
  campusEl.addEventListener('error',function(){
    var photoWrap=campusEl.closest('.cm-photo');
    if(photoWrap)photoWrap.style.display='none';
  });
}

document.addEventListener('click',function(e){
  if(e.target.closest('.skip-link')){e.preventDefault();var mainEl=$('main');mainEl.focus();mainEl.scrollIntoView();return}
  var srcBtn=e.target.closest('[data-source-mode]');if(srcBtn){setSourceMode(srcBtn.dataset.sourceMode);return}
  var pdfBtn=e.target.closest('[data-open-pdf]');if(pdfBtn){e.preventDefault();openPdfViewer(pdfBtn.dataset.openPdf);return}
  if(e.target.closest('[data-review-due]')){var due=dueFlashcardReviews().slice(0,10);if(!due.length){toast('No flashcards are due right now.');return}FC.pendingReview=due;if(state.tab==='quiz')launchDueReview();else location.hash='#quiz';return}
  var continueQuiz=e.target.closest('[data-continue-quiz]');if(continueQuiz){studyHistoryTopic(continueQuiz.dataset.continueQuiz);return}
  var reportQuiz=e.target.closest('[data-report-quiz]');if(reportQuiz){openAnswerReport('quiz',Number(reportQuiz.dataset.reportQuiz));return}
  var reportCard=e.target.closest('[data-report-card]');if(reportCard){openAnswerReport('card',Number(reportCard.dataset.reportCard));return}
  if(e.target.closest('[data-report-copy]')){copyAnswerReport();return}
  if(e.target.closest('[data-report-submit]')){submitAnswerReport();return}
  if(e.target.closest('[data-print-study]')||e.target.closest('[data-print-page]')){window.print();return}
  var simBtn=e.target.closest('[data-exam-sim]');if(simBtn){startExamSim(simBtn.dataset.examSim);return}
  if(e.target.closest('[data-open-add-task]')){editingTaskId=null;openTaskModal();return}
  if(e.target.closest('[data-open-login]')){openAccount();return}
  var sdue=e.target.closest('[data-set-due]');
  if(sdue){setDueDateOffset(Number(sdue.dataset.setDue)||0,'taskDue');return}
  var sduem=e.target.closest('[data-set-due-modal]');
  if(sduem){setDueDateOffset(Number(sduem.dataset.setDueModal)||0,'modalTaskDue');return}
  var plan=e.target.closest('[data-plan]');
  if(plan){
    var r=BYID[plan.dataset.plan];
    if(r){
      editingTaskId=null;
      openTaskModal();
      $('taskModalTitle').textContent='Add a study task';
      $('modalAddTaskBtn').textContent='Add task';
      $('modalTaskTitle').value='Study: '+r.title;
      $('modalTaskSubject').value=r.subj||'';
      $('modalTaskDue').value=todayStr();
    }
    return;
  }
  var tedit=e.target.closest('[data-task-edit]');
  if(tedit){
    var tid=tedit.dataset.taskEdit;
    var t=getTasks().find(function(x){return x.id===tid});
    if(t){
      editingTaskId=t.id;
      openTaskModal();
      $('taskModalTitle').textContent='Edit study task';
      $('modalAddTaskBtn').textContent='Save changes';
      $('modalTaskTitle').value=t.title||'';
      $('modalTaskSubject').value=t.subj||'';
      $('modalTaskDue').value=t.due||'';
    }
    return;
  }
  if(e.target.closest('[data-close-task-modal]')||e.target.id==='taskModal'){closeTaskModal();return}
  if(e.target.id==='modalAddTaskBtn'){
    var t=($('modalTaskTitle').value||'').trim();var s=$('modalTaskSubject').value;var d=$('modalTaskDue').value;
    if(!t){$('modalTaskTitle').setAttribute('aria-invalid','true');$('modalTaskTitle').focus();toast('Enter a task');return;}
    $('modalTaskTitle').removeAttribute('aria-invalid');
    if(editingTaskId){
      var tasks=getTasks();
      var item=tasks.find(function(x){return x.id===editingTaskId});
      if(item){
        item.title=t;item.subj=s||'';item.due=d||'';
        setTasks(tasks);haptic();toast('Task updated');
      }
      closeTaskModal();renderPlanner();updateDashTasks();
      return;
    }
    if(addTask(t,s,d))closeTaskModal();
    return;
  }
  var save=e.target.closest('[data-save]');if(save){toggleSave(save.dataset.save);return}
  var prog=e.target.closest('[data-progress]');if(prog){cycleProgress(prog.dataset.progress);return}
  var share=e.target.closest('[data-share]');if(share){shareResource(share.dataset.share);return}
  var sug=e.target.closest('[data-search-suggest]');if(sug){$('searchInput').value=sug.dataset.searchSuggest;pushRecentSearch(sug.dataset.searchSuggest);onSearch();$('searchInput').focus();return}
  var rec=e.target.closest('[data-recent-q]');if(rec){$('searchInput').value=rec.dataset.recentQ;hideRecentSearches();onSearch();$('searchInput').focus();return}
  if(e.target.closest('[data-clear-recent]')){store.set('lfhs.recent',[]);renderDashboard();toast('Recent history cleared');return}
  var ask=e.target.closest('[data-ask]');if(ask){askAiAbout(ask.dataset.ask);return}
  var cf=e.target.closest('[data-cf]');if(cf){careerFilter=cf.dataset.cf;renderCareers();return}
  var dcls=e.target.closest('[data-dash-class]');if(dcls){state.dashClass=dcls.dataset.dashClass;store.set('lfhs.class',state.dashClass);renderDashboard();return}
  var pt=e.target.closest('[data-paper-type]');if(pt){state.paperType=pt.dataset.paperType;renderPapers();return}
  var ps=e.target.closest('[data-paper-subject]');if(ps){state.paperSubject=ps.dataset.paperSubject;renderPapers();return}
  var py=e.target.closest('[data-paper-year]');if(py){state.paperYear=py.dataset.paperYear;renderPapers();return}
  var pa=e.target.closest('[data-paper-answers]');if(pa){state.paperAnswers=pa.dataset.paperAnswers;renderPapers();return}
  var grp=e.target.closest('[data-grp-toggle]');if(grp){var gid=grp.getAttribute('data-grp-toggle');paperOpen[gid]=grp.getAttribute('aria-expanded')!=='true';renderPapers();var nb=document.querySelector('[data-grp-toggle="'+gid+'"]');if(nb)nb.focus({preventScroll:true});return}
  var more=e.target.closest('[data-grp-more]');if(more){paperAll[more.getAttribute('data-grp-more')]=true;renderPapers();return}
  if(e.target.closest('[data-paper-reset]')){state.paperType='all';state.paperSubject='all';state.paperYear='all';state.paperAnswers='all';renderPapers();toast('Filters reset');return}
  var sf=e.target.closest('[data-saved-filter]');if(sf){state.savedFilter=sf.dataset.savedFilter;renderSaved();return}
  var tt=e.target.closest('[data-task-toggle]');if(tt){toggleTaskDone(tt.dataset.taskToggle);renderPlanner();updateDashTasks();return}
  var td=e.target.closest('[data-task-del]');if(td){deleteTask(td.dataset.taskDel);renderPlanner();updateDashTasks();return}
  var tf=e.target.closest('[data-task-filter]');if(tf){state.taskFilter=tf.dataset.taskFilter;renderPlanner();return}
  if(e.target.closest('[data-task-clear-done]')){clearDoneTasks();renderPlanner();return}
  if(e.target.closest('#toTopBtn')){window.scrollTo({top:0,behavior:'smooth'});return}
  var link=e.target.closest('a[data-rid]');if(link)addRecent(link.dataset.rid);
  if(!e.target.closest('#moreSheet')&&!e.target.closest('#moreBtn')&&!e.target.closest('.search'))closeMore();
  if(!e.target.closest('.search'))hideRecentSearches();
});
document.addEventListener('keydown',function(e){
  if(e.key==='Escape'){
    if($('offlineProgressOverlay')){closeOfflineProgress();return}
    if($('taskModal')&&$('taskModal').classList.contains('show')){closeTaskModal();return}
    if($('pdfModal')&&$('pdfModal').classList.contains('show')){closePdfModal();return}
    if($('resourceFilterSheet')&&!$('resourceFilterSheet').hidden){closeResourceFilterSheet(true);return}
    closeMore(true);hideRecentSearches();if($('searchInput').value)clearSearch();
  }
  if((e.key==='/'&&!e.ctrlKey&&!e.metaKey&&!e.altKey)||((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k')){
    var tag=(e.target&&e.target.tagName||'').toLowerCase();
    if(tag==='input'||tag==='textarea'||e.target.isContentEditable)return;
    e.preventDefault();$('searchInput').focus();$('searchInput').select();
  }
});
$('modalTaskTitle').addEventListener('keydown',function(e){if(e.key==='Enter'&&!e.isComposing){e.preventDefault();$('modalAddTaskBtn').click()}});
if(window.matchMedia){var mqDesk=window.matchMedia('(min-width:901px)');var onDesk=function(){closeMore()};if(mqDesk.addEventListener)mqDesk.addEventListener('change',onDesk);else if(mqDesk.addListener)mqDesk.addListener(onDesk)}
$('searchInput').addEventListener('input',onSearch);
$('searchInput').addEventListener('focus',function(){if(!$('searchInput').value)showRecentSearches()});
$('searchInput').addEventListener('keydown',function(e){if(e.key==='Enter')pushRecentSearch($('searchInput').value)});
$('searchClear').addEventListener('click',function(){clearSearch();$('searchInput').focus()});
bindThemeButton($('themeBtn'));
bindThemeButton($('themeBtn2'));
$('moreBtn').addEventListener('click',function(){
  var open=$('moreSheet').hidden;
  if(open){
    moreLastFocused=document.activeElement;
    $('moreSheet').hidden=false;
    $('moreBtn').setAttribute('aria-expanded','true');
    document.body.classList.add('sheet-open');
    var first=$('moreSheet').querySelector('a[href],button:not([disabled])');
    if(first&&first.focus)setTimeout(function(){first.focus()},0);
  } else {
    closeMore(true);
  }
});

var lastScrollTop=0;
function onScrollToTop(){
  var btn=$('toTopBtn');
  var y=window.pageYOffset||document.documentElement.scrollTop;
  if(btn){
    var threshold = (window.innerWidth <= 768) ? 900 : 400;
    if(y > threshold) btn.classList.add('show'); else btn.classList.remove('show');
  }
  lastScrollTop=Math.max(0,y);
}
window.addEventListener('scroll',onScrollToTop,{passive:true});


