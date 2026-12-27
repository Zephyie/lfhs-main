/* ICT & Coding Corner and Career Guidance, redesigned UI. Data tables (ICT_PROJ, CR_FIELDS, ...) stay in 12-ict-careers.js.
   This file is later in the bundle, so where a function or table has the same name as one in 12 (renderCoding, careersInit, ictProjects,
   CR_STREAMS, CR_PLAN, ...), the version here is the one that runs. Styles: styles/guides.css.
   Deep links: the app runs route() part-way through the bundle, before the data tables exist. renderCoding() and careersInit()
   return early until they do (gxLate remembers which tab asked) and the boot call at the end of this file renders it. */
var gxLate;
var GX_ICON={block:'puzzle-piece',py:'terminal',web:'globe',design:'pen-nib',robot:'microchip',ai:'brain'};
function gxIco(hue,icon){return '<span class="gx-ico gx-h-'+hue+'" aria-hidden="true"><i class="fa-solid fa-'+icon+'"></i></span>'}
function gxLoad(k){var v;try{v=JSON.parse(localStorage.getItem(k)||'{}')}catch(e){v={}}return v&&typeof v==='object'?v:{}}
function gxSave(k,v){if(typeof store!=='undefined'&&store.set){store.set(k,v);return}try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}
function gxFind(list,id){for(var i=0;i<list.length;i++){if(list[i][0]===id)return list[i]}return null}
function gxTrim(tab,sub,note){
  var t=document.getElementById(tab);if(!t)return;
  var s=t.querySelector('.page-sub');if(s)s.textContent=sub;
  if(note){var c=t.querySelector('.callout.warn span');if(c)c.innerHTML=note}
}

var gxDlg=null,gxAfter=null;
function gxClose(){if(!gxDlg)return;if(gxDlg.close)gxDlg.close();else{gxDlg.removeAttribute('open');gxEnd()}}
function gxEnd(){document.documentElement.classList.remove('gx-lock');var f=gxAfter;gxAfter=null;if(f)f()}
function gxSheet(){
  if(gxDlg)return gxDlg;
  var d=document.createElement('dialog');d.className='gx-sheet';d.setAttribute('aria-labelledby','gxTitle');
  d.addEventListener('click',function(e){
    if(e.target===d||e.target.closest('[data-gxclose]')){gxClose();return}
    if(e.target.closest('[data-ask]'))gxClose();
    var sd=e.target.closest('[data-sdone]');if(sd&&gxCur)gxToggleDone(gxCur);
  });
  d.addEventListener('change',function(e){var c=e.target;if(c.matches&&c.matches('[data-step]')&&gxCur)gxStep(gxCur,+c.dataset.step,c.checked)});
  d.addEventListener('close',gxEnd);
  window.addEventListener('hashchange',function(){if(d.open)gxClose()});
  document.body.appendChild(d);gxDlg=d;return d;
}
var gxCur='';
function gxShow(html,after){
  var d=gxSheet();d.innerHTML=html;gxAfter=after||null;
  if(!d.open){if(d.showModal)d.showModal();else d.setAttribute('open','')}
  document.documentElement.classList.add('gx-lock');
  var b=d.querySelector('.gx-sh-body');if(b)b.scrollTop=0;
}
function gxHead(hue,icon,title,pills){
  return '<div class="gx-sh-head">'+gxIco(hue,icon)+'<div class="gx-sh-ttl"><h3 id="gxTitle">'+esc(title)+'</h3>'+(pills?'<div class="gx-pills">'+pills+'</div>':'')+'</div><button type="button" class="gx-x" data-gxclose aria-label="Close"><i class="fa-solid fa-xmark" aria-hidden="true"></i></button></div>';
}
function gxPill(t,icon){return '<span class="gx-pill">'+(icon?'<i class="fa-regular fa-'+icon+'" aria-hidden="true"></i> ':'')+esc(t)+'</span>'}


/* ---- ICT tab ---- */
var ictCat='all',ictLvl='all',ICT_KEY='lfhs.ict.done',ICT_STEP_KEY='lfhs.ict.steps',ictDone={},ictSteps={};
ictDone=gxLoad(ICT_KEY);ictSteps=gxLoad(ICT_STEP_KEY);
function ictSave(){gxSave(ICT_KEY,ictDone);gxSave(ICT_STEP_KEY,ictSteps)}
var ICT_CAT_NAME={};ICT_CATS.forEach(function(c){ICT_CAT_NAME[c[0]]=c[1]});
var ICT_LV={Beginner:1,Intermediate:2,Advanced:3};
function ictNeed(){return typeof ICT_PROJ==='undefined'||typeof ICT_SYL==='undefined'}
function ictProjects(){
  var n=Object.keys(ictDone).filter(function(k){return ictDone[k]}).length,all=ICT_PROJ.length;
  $('ictFilters').innerHTML='<div class="chip-row scroll" role="group" aria-label="Project category">'+ICT_CATS.map(function(c){return '<button type="button" class="chip'+(ictCat===c[0]?' active':'')+'" data-ic="'+c[0]+'" aria-pressed="'+(ictCat===c[0])+'">'+c[1]+'</button>'}).join('')+'</div>'+
   '<div class="chip-row scroll" style="margin-top:.5rem" role="group" aria-label="Level">'+ICT_LVLS.map(function(c){return '<button type="button" class="chip'+(ictLvl===c[0]?' active':'')+'" data-il="'+c[0]+'" aria-pressed="'+(ictLvl===c[0])+'">'+c[1]+'</button>'}).join('')+'</div>'+
   '<div class="gd-progress"><span>'+n+' of '+all+' done</span><span class="gd-bar"><i style="width:'+Math.round(n/all*100)+'%"></i></span></div>';
  var list=ICT_PROJ.filter(function(p){return(ictCat==='all'||p[1]===ictCat)&&(ictLvl==='all'||p[2]===ictLvl)});
  var g=$('codingGrid');g.className='gx-groups';
  g.innerHTML=list.length?ICT_CATS.slice(1).map(function(c){
    var items=list.filter(function(p){return p[1]===c[0]});if(!items.length)return '';
    return '<section class="gx-grp" aria-label="'+esc(c[1])+'"><h4>'+esc(c[1])+' <span>'+items.length+'</span></h4><div class="gx-tiles">'+items.map(ictTile).join('')+'</div></section>';
  }).join(''):'<div class="empty"><p>No projects match these filters.</p></div>';
}
function ictTile(p){
  var done=!!ictDone[p[0]],st=ictSteps[p[0]]||[],k=st.filter(Boolean).length,lv=ICT_LV[p[2]]||1;
  return '<button type="button" class="gx-tile gx-ic'+(done?' is-done':'')+'" data-open="'+p[0]+'">'+gxIco(p[1],GX_ICON[p[1]])+
   '<span class="gx-tt">'+esc(p[3])+'</span><span class="gx-ds">'+esc(p[6])+'</span>'+
   '<span class="gx-ft"><span class="gx-lvl" data-l="'+lv+'" aria-hidden="true"><i></i><i></i><i></i></span><span>'+esc(p[2])+'</span><span class="gx-sp"></span><span>'+(k&&!done?k+' of '+p[8].length+' steps':esc(p[5]))+'</span></span>'+
   (done?'<span class="gx-chk"><i class="fa-solid fa-check" aria-hidden="true"></i><span class="gx-sr">Done</span></span>':'')+'</button>';
}
function ictSheet(id){
  var p=gxFind(ICT_PROJ,id);if(!p)return;gxCur=id;
  var st=ictSteps[id]||[],done=!!ictDone[id];
  gxShow(gxHead(p[1],GX_ICON[p[1]],p[3],gxPill(ICT_CAT_NAME[p[1]])+gxPill(p[2])+gxPill(p[5],'clock'))+
   '<div class="gx-sh-body"><p class="gx-sum">'+esc(p[6])+'</p>'+
   '<dl class="gx-facts"><div><dt>Tool</dt><dd>'+esc(p[4])+'</dd></div><div><dt>You will practise</dt><dd>'+esc(p[7])+'</dd></div></dl>'+
   '<div class="gx-steps-h"><h4>Steps</h4><span class="gx-count" id="gxCount" aria-live="polite"></span></div><span class="gd-bar gx-bar"><i id="gxBar"></i></span>'+
   '<ol class="gx-steplist">'+p[8].map(function(s,i){return '<li><label><input type="checkbox" data-step="'+i+'"'+(st[i]?' checked':'')+'><span class="gx-box" aria-hidden="true"><i class="fa-solid fa-check"></i></span><span class="gx-st">'+esc(s)+'</span></label></li>'}).join('')+'</ol></div>'+
   '<div class="gx-sh-foot"><button type="button" class="btn btn-sm btn-outline gd-done" data-sdone aria-pressed="'+done+'">'+(done?'Done':'Mark done')+'</button>'+
   '<button type="button" class="btn btn-sm btn-primary" data-ask="'+esc('Help me build this ICT project step by step: '+p[3]+'. '+p[6])+'"><i class="fa-solid fa-wand-magic-sparkles" aria-hidden="true"></i> Ask AI</button></div>',
   function(){var t=document.querySelector('[data-open="'+id+'"]');if(t)t.focus()});
  ictMeter(id);
}
function ictMeter(id){
  var p=gxFind(ICT_PROJ,id),st=ictSteps[id]||[],k=st.filter(Boolean).length,n=p[8].length,c=document.getElementById('gxCount'),b=document.getElementById('gxBar');
  if(c)c.textContent=k+' of '+n+' done';if(b)b.style.width=Math.round(k/n*100)+'%';
  var d=document.querySelector('.gx-sheet [data-sdone]');if(d){d.setAttribute('aria-pressed',String(!!ictDone[id]));d.textContent=ictDone[id]?'Done':'Mark done'}
}
function gxStep(id,i,on){
  var p=gxFind(ICT_PROJ,id),n=p[8].length,st=(ictSteps[id]||[]).slice();while(st.length<n)st.push(false);
  var was=st.every(Boolean);st[i]=!!on;
  if(st.some(Boolean))ictSteps[id]=st;else delete ictSteps[id];
  var all=st.every(Boolean);if(all)ictDone[id]=true;else if(was)delete ictDone[id];
  ictSave();ictMeter(id);ictProjects();
}
function gxToggleDone(id){
  ictDone[id]=!ictDone[id];if(!ictDone[id])delete ictDone[id];
  ictSave();ictMeter(id);ictProjects();
}
var ICT_SYL_META=[['design','pen-nib'],['design','newspaper'],['web','globe'],['py','terminal'],['robot','microchip'],['design','film'],['robot','database'],['sec','shield-halved']];
function ictSyllabus(){
  var rows=ICT_SYL.map(function(r,i){
    var m=ICT_SYL_META[i]||['py','book'],ids=r[3]?r[3].split(','):[];
    var chips=ids.length?ids.map(function(id){var p=gxFind(ICT_PROJ,id);return p?'<button type="button" class="gx-chip" data-goproj="'+id+'">'+esc(p[3])+'</button>':''}).join(''):'<button type="button" class="gx-chip" data-gotab="ictRef">Quick reference</button>';
    return '<li class="gx-syl">'+gxIco(m[0],m[1])+'<div class="gx-syl-b"><h4>'+esc(r[0])+'</h4><p>'+esc(r[1])+'</p><div class="gx-syl-m"><span class="gx-tag"><i class="fa-solid fa-wrench" aria-hidden="true"></i> '+esc(r[2])+'</span>'+chips+'</div></div></li>';
  }).join('');
  $('ictSyllabusBox').innerHTML='<h3 class="section-title">Class 10 ICT at a glance</h3><p class="gd-note">Topics follow the 2025 Class 10 textbook from SCERT Kerala and KITE. Chapter order can differ, so follow your own textbook.</p>'+
   '<ul class="gx-sylist">'+rows+'</ul>'+
   '<details class="gx-more"><summary>About this map</summary><p>Based on the topics of the 2025 Class 10 ICT textbook from SCERT Kerala and KITE: graphic designing, desktop publishing, web pages and CSS, Python, robotics, animation, databases, cyber space and software freedom. Chapter names and order can differ, so follow your own textbook. Robotics is now part of ICT for every Class 10 student in Kerala.</p></details>'+
   '<h3 class="section-title">Other classes</h3><p class="gd-note">Coding moves from blocks to Python as you go up, and the newer textbooks add AI ideas.</p>'+
   '<div class="chip-row"><a class="chip" href="'+nhash('8','ict','all')+'">Class 8 ICT resources</a><a class="chip" href="'+nhash('9','ict','all')+'">Class 9 ICT resources</a><a class="chip" href="'+nhash('10','ict','all')+'">Class 10 ICT resources</a></div>';
}
var ICT_TOOL_GRP=[['Code','terminal','py',['PictoBlox','Scratch','Python','Thonny']],['Design and media','palette','design',['Inkscape','GIMP','Scribus','LMMS','Pencil2D','Synfig Studio']],['Robotics and AI','microchip','robot',['Tinkercad Circuits','Teachable Machine']],['Reference','book','web',['MDN Web Docs']]];
function ictTools(){
  var seen={},groups=ICT_TOOL_GRP.map(function(g){return [g[0],g[1],g[2],g[3].map(function(n){var t=ICT_TOOLS.filter(function(x){return x[0]===n})[0];if(t)seen[n]=1;return t}).filter(Boolean)]});
  var rest=ICT_TOOLS.filter(function(t){return!seen[t[0]]});if(rest.length)groups.push(['More tools','toolbox','py',rest]);
  $('ictToolsBox').innerHTML='<h3 class="section-title">Tools you will meet</h3><p class="gd-note">Most are free and open source, like the software on school computers. Download only from the official site.</p>'+
   groups.map(function(g){return '<section class="gx-grp"><h4>'+gxIco(g[2],g[1])+esc(g[0])+'</h4><div class="gx-tiles gx-tiles-s">'+g[3].map(function(t){
     return '<a class="gx-tile gx-toolcard" href="'+esc(t[3])+'" target="_blank" rel="noopener noreferrer"><span class="gx-tt">'+esc(t[0])+'<i class="fa-solid fa-arrow-up-right-from-square" aria-hidden="true"></i><span class="gx-sr"> (opens in a new tab)</span></span><span class="gx-ds">'+esc(t[1])+'</span><span class="gx-ft"><span class="gx-pill">'+esc(t[2])+'</span></span></a>';
   }).join('')+'</div></section>'}).join('');
}
var ICT_REF_TEASER=['Input, decisions, loops, lists and functions','A page skeleton and the styles that go with it','Binary, bytes and quick conversions','Flowchart symbols and how to trace an algorithm','LAN, WAN, IP addresses, DNS and HTTP','Passwords, phishing and where to report','Keys, a little SQL and spreadsheet formulas','The four freedoms and licences'];
var ICT_REF_META=[['py','terminal'],['web','globe'],['robot','calculator'],['design','diagram-project'],['robot','network-wired'],['sec','shield-halved'],['robot','database'],['web','code-branch']];
function ictRef(){
  $('ictRefBox').innerHTML='<div class="gx-acc-list">'+ICT_REF.map(function(r,i){
    var m=ICT_REF_META[i]||['py','book'];
    return '<details class="gx-acc"><summary>'+gxIco(m[0],m[1])+'<span class="gx-acc-t"><strong>'+esc(r[0])+'</strong><span>'+esc(ICT_REF_TEASER[i]||'')+'</span></span></summary><div class="gx-acc-b">'+r[1].map(function(b){
      return b[0]==='code'?'<div class="gx-code"><button type="button" class="gx-copy" data-copy>Copy</button><pre><code>'+esc(b[1])+'</code></pre></div>':'<p>'+b[1].replace(/&/g,'&amp;').replace(/<(?!\/?a[ >])/g,'&lt;')+'</p>';
    }).join('')+'<button type="button" class="btn btn-sm btn-outline" data-ask="'+esc(r[2])+'"><i class="fa-solid fa-wand-magic-sparkles" aria-hidden="true"></i> Ask AI to explain</button></div></details>';
  }).join('')+'</div>';
}
function gxCopy(btn){
  var code=btn.parentNode.querySelector('code'),txt=code?code.textContent:'';
  function ok(){btn.textContent='Copied';setTimeout(function(){btn.textContent='Copy'},1600)}
  function fallback(){var t=document.createElement('textarea');t.value=txt;t.style.cssText='position:fixed;opacity:0';document.body.appendChild(t);t.select();try{if(document.execCommand('copy'))ok()}catch(x){}document.body.removeChild(t)}
  if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(txt).then(ok,fallback)}else{fallback()}
}
var ictInited=false;
function renderCoding(){
  if(ictNeed()){gxLate='coding';return}
  if(!ictInited){
    ictInited=true;ictSyllabus();ictTools();ictRef();gdTabs('ictTabs');
    gxTrim('tab-coding','Hands-on projects with step-by-step guides, plus the syllabus, tools and quick references.');
    document.getElementById('tab-coding').addEventListener('click',function(e){
      var c=e.target.closest('[data-ic]');if(c){ictCat=c.dataset.ic;ictProjects();return}
      var l=e.target.closest('[data-il]');if(l){ictLvl=l.dataset.il;ictProjects();return}
      var o=e.target.closest('[data-open]');if(o){ictSheet(o.dataset.open);return}
      var cp=e.target.closest('[data-copy]');if(cp){gxCopy(cp);return}
      var t=e.target.closest('[data-gotab]');if(t){$('ictTabs')._pick(t.dataset.gotab);return}
      var g=e.target.closest('[data-goproj]');if(g){ictCat='all';ictLvl='all';$('ictTabs')._pick('ictProjects');ictProjects();ictSheet(g.dataset.goproj)}
    });
  }
  ictProjects();
}


/* ---- Careers tab ---- */
var CR_STREAMS=[
 {id:'science',name:'Science',icon:'flask',hue:'py',tag:'Experiments, maths and how things work',
  core:['Physics','Chemistry'],pair:['Mathematics','Biology','Computer Science','Electronics'],more:'Some schools also offer Statistics, Geology or Home Science.',
  fit:'You enjoy experiments, problem solving and finding out how things work.',
  doors:['Engineering and architecture','Medicine and allied health','Pharmacy','Agriculture','B.Sc programmes','Computer science','Defence (NDA)'],
  mind:'Engineering entrance (KEAM, JEE Main) needs Mathematics. Medical entrance (NEET) needs Biology. Computer Science as a subject helps with B.Sc and BCA but does not replace Mathematics for engineering.'},
 {id:'commerce',name:'Commerce',icon:'chart-pie',hue:'robot',tag:'Business, money and accounts',
  core:['Business Studies','Accountancy','Economics'],pair:['Mathematics','Computer Application'],more:'The fourth subject and the options vary by school.',
  fit:'You like numbers, money, business and organising things.',
  doors:['B.Com and BBA','Banking and finance','Economics','Chartered Accountancy (ICAI)','Cost and Management Accountancy','Company Secretary','Integrated law degrees'],
  mind:'CA, CMA and CS have their own Foundation, Intermediate and Final stages. Check the registration rules with ICAI, ICMAI and ICSI.'},
 {id:'humanities',name:'Humanities',icon:'book-open-reader',hue:'ai',tag:'Society, language and ideas',
  core:['History','Political Science','Economics','Sociology','Geography','Psychology','Languages'],pair:[],more:'Combinations vary by school.',
  fit:'You like reading, writing, debate and understanding people and society.',
  doors:['BA programmes','Law (CLAT)','Journalism and media','Teaching','Social work','Psychology','Civil services (any degree)','Design and fine arts by entrance test'],
  mind:'Humanities leads to as many careers as the other streams. Marks and entrance scores such as CUET decide admission to good colleges, so keep your grades strong.'},
 {id:'voc',name:'Vocational (VHSE)',icon:'screwdriver-wrench',hue:'web',tag:'Learn by doing',
  core:['A vocational course','English','Core subjects'],pair:[],more:'Courses include engineering, agriculture, health and commerce trades, with a lot of practical work.',
  fit:'You learn best by doing and want skills you can use early.',
  doors:['Jobs with a skills certificate','Higher education where the course rules allow it'],
  mind:'Entrance exams have subject conditions. Read the prospectus of each exam before you choose VHSE if a particular degree is your goal.'}
];
var CR_ROUTE_META=[['graduation-cap','py',2,2],['screwdriver-wrench','web',2,2],['gears','robot',3,3],['wrench','block',1,2]];
var CR_FIELD_META=[
 ['gears','py',['Plus Two with PCM','KEAM or JEE Main','B.Tech']],
 ['stethoscope','sec',['Plus Two with PCB','NEET UG','MBBS, BDS, AYUSH']],
 ['pills','web',['Plus Two with PCM or PCB','KEAM','B.Pharm']],
 ['laptop-code','ai',['Plus Two','KEAM, JEE Main or CUET','B.Tech, B.Sc or BCA']],
 ['compass-drafting','design',['Plus Two','NATA, NIFT or NID','B.Arch or design degree']],
 ['scale-balanced','block',['Any stream','CLAT','BA LLB (5 years)']],
 ['chart-line','robot',['Plus Two','B.Com or BBA','CA, CMA or CS']],
 ['chalkboard-user','py',['Plus Two or degree','D.El.Ed or B.Ed','KTET or CTET']],
 ['shield-halved','sec',['Plus Two','NDA (UPSC)','Army, Navy, Air Force']],
 ['landmark','block',['Any degree','UPSC or Kerala PSC','Civil and state services']],
 ['seedling','web',['Plus Two','KEAM','B.Sc (Hons) Agriculture']],
 ['screwdriver-wrench','robot',['ITI or VHSE','Apprenticeship','Technician or trade jobs']]
];
var CR_PLAN=[
 ['Class 10',['Learn the four routes and where each one leads.','Talk to teachers, family and people in fields you like.','Note the HSCAP, VHSE, polytechnic and ITI dates early.']],
 ['Plus One',['Build strong basics in every subject.','Read the prospectus of the exams you may want.','Try small projects, clubs or courses.']],
 ['Plus Two',['Plan boards and entrance prep week by week.','Apply on time and keep every form and receipt.','Shortlist courses: a safe option and a stretch one.']],
 ['After Plus Two',['Read each allotment carefully in counselling.','Check approval, fees and course details before you pay.','Keep a backup: a repeat attempt or a related course.']]
];
var crSel={},crInited=false,crStream='science',CR_ASK_KEY='lfhs.cr.ask',crAsked={};
crAsked=gxLoad(CR_ASK_KEY);
function crNeed(){return typeof CR_ROUTES==='undefined'||typeof CR_FIELDS==='undefined'}
function crRoutes(){
  $('routeTable').innerHTML='<div class="gx-routes">'+CR_ROUTES.map(function(r,i){
    var m=CR_ROUTE_META[i]||['graduation-cap','py',2,2],nm=r[0].split(' ('),yrs='';
    for(var y=1;y<=3;y++)yrs+='<i class="'+(y<=m[2]?'on':(y<=m[3]?'may':''))+'"></i>';
    return '<article class="gx-route">'+gxIco(m[1],m[0])+'<h4>'+esc(nm[0])+(nm[1]?'<span> ('+esc(nm[1])+'</span>':'')+'</h4>'+
     '<div class="gx-years"><span class="gx-yb" role="img" aria-label="'+esc(r[1])+'">'+yrs+'</span><span>'+esc(r[1])+'</span></div>'+
     '<dl class="gx-facts"><div><dt>Open to</dt><dd>'+esc(r[2])+'</dd></div><div><dt>Leads to</dt><dd>'+esc(r[4])+'</dd></div></dl>'+
     '<p class="gx-apply">Apply through '+r[3]+'</p></article>';
  }).join('')+'</div>'+
  '<p class="gd-note" style="margin-top:.8rem">From 2027-28, ITI and diploma holders in Kerala can apply for degree courses without Plus Two: ITI into the first year, diploma into the third semester (lateral entry). Check the university notice for how it applies to you.</p>';
}
function crStreams(){
  var s=CR_STREAMS.filter(function(x){return x.id===crStream})[0]||CR_STREAMS[0];
  function pills(a,cls){return a.map(function(x){return '<span class="gx-pill'+(cls?' '+cls:'')+'">'+esc(x)+'</span>'}).join('')}
  $('streamBox').innerHTML='<h3 class="section-title">The four streams</h3><p class="gd-note">Subject combinations differ from school to school. The HSCAP prospectus lists what each school offers.</p>'+
   '<div class="gx-streams" role="group" aria-label="Stream">'+CR_STREAMS.map(function(x){return '<button type="button" class="gx-stream'+(crStream===x.id?' on':'')+'" data-st="'+x.id+'" aria-pressed="'+(crStream===x.id)+'">'+gxIco(x.hue,x.icon)+'<span class="gx-tt">'+esc(x.name)+'</span><span class="gx-ds">'+esc(x.tag)+'</span></button>'}).join('')+'</div>'+
   '<div class="gx-detail"><div class="gx-fit"><span class="gx-h">Good fit if</span><p>'+esc(s.fit)+'</p></div>'+
   '<div class="gx-row"><h5>Subjects</h5><div class="gx-pills">'+pills(s.core)+(s.pair.length?'<span class="gx-with">with</span>'+pills(s.pair,'soft'):'')+'</div><p class="gx-small">'+esc(s.more)+'</p></div>'+
   '<div class="gx-row"><h5>Doors it opens</h5><div class="gx-pills">'+pills(s.doors,'soft')+'</div></div>'+
   '<div class="gx-mind"><i class="fa-solid fa-circle-info" aria-hidden="true"></i><p><strong>Keep in mind.</strong> '+esc(s.mind)+'</p></div></div>'+
   '<h3 class="section-title">Not sure where to start?</h3><p class="gd-note">Pick what you enjoy. It is a conversation starter for you, your family and your teachers, not a test.</p>'+
   '<div class="gd-pick" id="crPick">'+CR_INT.map(function(i){return '<button type="button" data-in="'+i[0]+'" aria-pressed="'+(!!crSel[i[0]])+'">'+esc(i[1])+'</button>'}).join('')+'</div><div class="gx-matches" id="crResult" aria-live="polite"></div>';
  crResult();
}
function crResult(){
  var sc={};CR_INT.forEach(function(i){if(crSel[i[0]])Object.keys(i[2]).forEach(function(k){sc[k]=(sc[k]||0)+i[2][k]})});
  var keys=Object.keys(sc).sort(function(a,b){return sc[b]-sc[a]}).slice(0,3),el=$('crResult');
  el.innerHTML=keys.length?keys.map(function(k){
    var stream=CR_STREAMS.filter(function(x){return x.id===k})[0],attr=stream?'data-gostream="'+k+'"':'data-gopath="1"';
    return '<button type="button" class="gx-match" '+attr+'><strong>'+esc(CR_MATCH[k][0])+'</strong><span>'+esc(CR_MATCH[k][1])+'</span><i class="fa-solid fa-chevron-right" aria-hidden="true"></i></button>';
  }).join(''):'<p class="gd-note">Choose one or more interests to see suggestions.</p>';
}
function crFields(){
  $('fieldBox').innerHTML='<h3 class="section-title">Careers and how to get there</h3><p class="gd-note">Typical routes in Kerala. Tap a career for the steps. Rules, marks and dates change every year, so confirm on the official site.</p>'+
   '<div class="gx-tiles">'+CR_FIELDS.map(function(f,i){var m=CR_FIELD_META[i]||['compass','py',[]];
     return '<button type="button" class="gx-tile gx-ic gx-career" data-field="'+i+'">'+gxIco(m[1],m[0])+'<span class="gx-tt">'+esc(f[0])+'</span><span class="gx-chain">'+m[2].map(function(x,j){return '<span class="gx-n">'+(j?'<b aria-hidden="true">&rsaquo;</b>':'')+'<span>'+esc(x)+'</span></span>'}).join('')+'</span></button>';
   }).join('')+'</div>'+
   '<h3 class="section-title">Entrance exams at a glance</h3><div class="gx-exams">'+CR_EXAMS.map(function(x){
     return '<a class="gx-exam" href="'+esc(x[4])+'" target="_blank" rel="noopener noreferrer"><span class="gx-ex-n">'+esc(x[0])+'</span><span class="gx-ex-f">'+esc(x[1])+'</span><span class="gx-ex-m"><span class="gx-pill">'+esc(x[2])+'</span><span class="gx-pill">'+esc(x[3])+'</span></span><i class="fa-solid fa-arrow-up-right-from-square" aria-hidden="true"></i><span class="gx-sr"> (opens in a new tab)</span></a>';
   }).join('')+'</div><p class="gd-note" style="margin-top:.7rem">Syllabus, dates, age limits and minimum marks change. Always read the current notification.</p>';
}
function crFieldSheet(i){
  var f=CR_FIELDS[i],m=CR_FIELD_META[i]||['compass','py',[]];if(!f)return;gxCur='';
  gxShow(gxHead(m[1],m[0],f[0])+
   '<div class="gx-sh-body"><h4 class="gx-sub">The route in short</h4><div class="gx-chain gx-chain-l">'+m[2].map(function(x,j){return '<span class="gx-n">'+(j?'<b aria-hidden="true">&rsaquo;</b>':'')+'<span>'+esc(x)+'</span></span>'}).join('')+'</div>'+
   '<h4 class="gx-sub">Step by step</h4><ol class="gx-steplist gx-plain">'+f[1].map(function(x){return '<li><span class="gx-st">'+esc(x)+'</span></li>'}).join('')+'</ol></div>'+
   '<div class="gx-sh-foot">'+gdLink(f[2],'<span class="btn btn-sm btn-outline">Official: '+esc(f[3])+'</span>')+
   '<button type="button" class="btn btn-sm btn-primary" data-ask="'+esc('Explain the career path for '+f[0]+' after Class 10 in Kerala, step by step.')+'"><i class="fa-solid fa-wand-magic-sparkles" aria-hidden="true"></i> Ask AI</button></div>',
   function(){var t=document.querySelector('[data-field="'+i+'"]');if(t)t.focus()});
}
function crPlan(){
  var k=CR_ASK.filter(function(x,i){return crAsked[i]}).length;
  $('planBox').innerHTML='<h3 class="gd-h section-title">A simple plan from Class 10</h3><ol class="gx-time">'+CR_PLAN.map(function(p){return '<li><h4>'+esc(p[0])+'</h4><ul>'+p[1].map(function(x){return '<li>'+esc(x)+'</li>'}).join('')+'</ul></li>'}).join('')+'</ol>'+
   '<h3 class="gd-h section-title">Before you choose a college</h3><p class="gd-note">Tick each question once you have an answer. <span id="crAskCount">'+k+' of '+CR_ASK.length+' answered.</span></p>'+
   '<ul class="gx-check">'+CR_ASK.map(function(x,i){return '<li><label><input type="checkbox" data-q="'+i+'"'+(crAsked[i]?' checked':'')+'><span class="gx-box" aria-hidden="true"><i class="fa-solid fa-check"></i></span><span class="gx-st">'+esc(x)+'</span></label></li>'}).join('')+'</ul>'+
   '<h3 class="gd-h section-title">Help with costs</h3><div class="gx-tiles gx-tiles-s">'+CR_AID.map(function(a){
     var inner='<span class="gx-tt">'+esc(a[0])+(a[2]?'<i class="fa-solid fa-arrow-up-right-from-square" aria-hidden="true"></i><span class="gx-sr"> (opens in a new tab)</span>':'')+'</span><span class="gx-ds">'+esc(a[1])+'</span>';
     return a[2]?'<a class="gx-tile gx-toolcard" href="'+esc(a[2])+'" target="_blank" rel="noopener noreferrer">'+inner+'</a>':'<div class="gx-tile gx-static">'+inner+'</div>';
   }).join('')+'</div>';
}
function careersInit(){
  if(crNeed()){gxLate='careers';return}
  if(crInited)return;crInited=true;crRoutes();crStreams();crFields();crPlan();gdTabs('careerTabs');
  gxTrim('tab-careers','Streams, diplomas and courses after Class 10, with links to official admission sites.','<strong>General overview.</strong> Rules, dates and fees change every year, so confirm on the official site.');
  var tab=document.getElementById('tab-careers');
  tab.addEventListener('click',function(e){
    var s=e.target.closest('[data-st]');if(s){crStream=s.dataset.st;crStreams();return}
    var i=e.target.closest('[data-in]');if(i){var id=i.dataset['in'];crSel[id]=!crSel[id];i.setAttribute('aria-pressed',String(!!crSel[id]));crResult();return}
    var gs=e.target.closest('[data-gostream]');if(gs){crStream=gs.dataset.gostream;crStreams();var st=tab.querySelector('.gx-streams');if(st)st.scrollIntoView({behavior:'smooth',block:'center'});return}
    if(e.target.closest('[data-gopath]')){$('careerTabs')._pick('cpPaths');return}
    var f=e.target.closest('[data-field]');if(f)crFieldSheet(+f.dataset.field);
  });
  tab.addEventListener('change',function(e){
    var q=e.target.closest&&e.target.closest('[data-q]');if(!q)return;
    var n=q.dataset.q;if(q.checked)crAsked[n]=true;else delete crAsked[n];gxSave(CR_ASK_KEY,crAsked);
    var c=document.getElementById('crAskCount');if(c)c.textContent=CR_ASK.filter(function(x,j){return crAsked[j]}).length+' of '+CR_ASK.length+' answered.';
  });
}
/* Boot: a direct load of #careers or #coding reaches the functions above before this file has run. */
if(gxLate==='careers')careersInit();else if(gxLate==='coding')renderCoding();
gxLate='';
