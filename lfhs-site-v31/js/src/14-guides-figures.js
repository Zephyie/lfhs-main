/* Figures and motion for the ICT and Career tabs: stat strips, ring filter, year-by-year chart, roadmap, stream "unlock" chains,
   a binary toggler and a packet diagram. Same-named functions here replace the ones in 13-guides-ui.js (this file is later in the bundle).
   Everything the base render touches is a hoisted function or built lazily (gxCfg), because 13 renders a direct #careers / #coding load
   before this file's top-level code has run. Motion is off under prefers-reduced-motion. Styles: styles/guides.css. */
function gxMo(){return!(window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches)}
function gxCfg(){
  if(gxCfg.c)return gxCfg.c;
  gxCfg.c={
    catShort:{all:'All',block:'Blocks',py:'Python',web:'Web',design:'Design',robot:'Robotics',ai:'AI & ML'},
    gantt:[
      ['Higher Secondary',[[0,2,'Plus One, Two','core'],[2,6,'Degree course','next']]],
      ['VHSE',[[0,2,'VHSE','core'],[2,4,'Job or study','next']]],
      ['Polytechnic',[[0,3,'Diploma','core'],[3,6,'Job or B.Tech','next']]],
      ['ITI',[[0,1,'ITI','core'],[1,2,'','range'],[2,4,'Job or trade','next']]]
    ],
    unlock:{
      science:{label:'Subjects that open entrance exams',rows:[['Mathematics','KEAM and JEE Main'],['Biology','NEET UG']],note:'Computer Science helps with B.Sc and BCA but does not replace Mathematics for engineering.'},
      commerce:{label:'CA, CMA and CS each have three stages',rows:[['Foundation','Intermediate','Final']],note:'Check the registration rules with ICAI, ICMAI and ICSI.'},
      humanities:{label:'What decides a place in a good college',rows:[['Plus Two marks','CUET score','Admission']],note:'Humanities opens as many careers as the other streams.'},
      voc:{label:'Before you choose VHSE',rows:[['Pick a target degree','Read the exam prospectus','Check subject conditions']],note:''}
    }
  };
  return gxCfg.c;
}

/* ---- reveal on scroll and count-up ---- */
function gxOn(el){
  el.classList.add('in');
  Array.prototype.forEach.call(el.querySelectorAll('.gx-num[data-count]'),gxCountUp);
  if(el.classList.contains('gx-num')&&el.hasAttribute('data-count'))gxCountUp(el);
}
function gxWatch(root){
  var els=(root||document).querySelectorAll('.gx-rv:not(.in)');
  if(!('IntersectionObserver' in window)||!gxMo()){Array.prototype.forEach.call(els,gxOn);return}
  if(!gxWatch.io)gxWatch.io=new IntersectionObserver(function(es){es.forEach(function(x){if(x.isIntersecting){gxWatch.io.unobserve(x.target);gxOn(x.target)}})},{threshold:.02});
  Array.prototype.forEach.call(els,function(e){gxWatch.io.observe(e)});
}
function gxCountUp(el){
  var to=+el.dataset.to||0;el.removeAttribute('data-count');
  if(!gxMo()||to<2){el.textContent=to;return}
  var t0=0;function f(t){if(!t0)t0=t;var p=Math.min(1,(t-t0)/800);el.textContent=Math.round(to*(1-Math.pow(1-p,3)));if(p<1)requestAnimationFrame(f)}
  requestAnimationFrame(f);
}
function gxStagger(list,mod){var i=0;Array.prototype.forEach.call(list,function(e){e.classList.add('gx-rv');e.style.setProperty('--i',i++%(mod||8))})}
function gxHero(id,stats){
  return '<div class="gx-hero gx-rv" id="'+id+'">'+stats.map(function(s){return '<div class="gx-stat"><b class="gx-num" data-count="1" data-to="'+s[0]+'"'+(s[2]?' data-k="'+s[2]+'"':'')+'>0</b><span>'+esc(s[1])+'</span></div>'}).join('')+'</div>';
}
function gxHeroDone(n){var d=document.querySelector('#gxHeroIct [data-k="done"]');if(d){d.dataset.to=n;if(!d.hasAttribute('data-count'))d.textContent=n}}

/* ---- ICT: ring filter, segmented level control, tiles ---- */
function gxRing(c,n,k,on){
  var off=n?132*(1-k/n):132,icon=c==='all'?'layer-group':GX_ICON[c],name=gxCfg().catShort[c];
  return '<button type="button" class="gx-cat gx-h-'+(c==='all'?'py':c)+(on?' on':'')+'" data-ic="'+c+'" aria-pressed="'+on+'" aria-label="'+esc(name+', '+n+' projects, '+k+' done')+'">'+
   '<span class="gx-ring"><svg viewBox="0 0 48 48" aria-hidden="true"><circle class="t" cx="24" cy="24" r="21"/><circle class="v" cx="24" cy="24" r="21" style="--off:'+off.toFixed(1)+'"/></svg><i class="fa-solid fa-'+icon+'" aria-hidden="true"></i></span><span class="gx-cl">'+esc(name)+'</span></button>';
}
function ictProjects(){
  var isDone=function(p){return!!ictDone[p[0]]},nDone=ICT_PROJ.filter(isDone).length,f=$('ictFilters'),again=!!f.firstChild;
  f.innerHTML='<div class="gx-cats gx-rv'+(again?' in':'')+'" role="group" aria-label="Skill area">'+ICT_CATS.map(function(c){
    var ps=c[0]==='all'?ICT_PROJ:ICT_PROJ.filter(function(p){return p[1]===c[0]});return gxRing(c[0],ps.length,ps.filter(isDone).length,ictCat===c[0]);
  }).join('')+'</div><div class="gx-seg" role="group" aria-label="Level">'+ICT_LVLS.map(function(l){return '<button type="button" data-il="'+l[0]+'" aria-pressed="'+(ictLvl===l[0])+'">'+esc(l[1])+'</button>'}).join('')+'</div>';
  gxHeroDone(nDone);
  var list=ICT_PROJ.filter(function(p){return(ictCat==='all'||p[1]===ictCat)&&(ictLvl==='all'||p[2]===ictLvl)});
  var g=$('codingGrid');g.className='gx-groups';
  g.innerHTML=list.length?ICT_CATS.slice(1).map(function(c){
    var items=list.filter(function(p){return p[1]===c[0]});if(!items.length)return '';
    return '<section class="gx-grp" aria-label="'+esc(c[1])+'"><h4>'+esc(c[1])+' <span>'+items.length+'</span></h4><div class="gx-tiles">'+items.map(ictTile).join('')+'</div></section>';
  }).join(''):'<div class="empty"><p>No projects match these filters.</p></div>';
  gxStagger(g.querySelectorAll('.gx-tile'),8);
  gxWatch(f);gxWatch(g);
}

/* ---- ICT reference: things to try ---- */
function gxBinary(){
  var bits='';[128,64,32,16,8,4,2,1].forEach(function(v){bits+='<button type="button" class="gx-bit" data-bit="'+v+'" aria-pressed="false" aria-label="Bit worth '+v+'"><b>0</b><small>'+v+'</small></button>'});
  return '<div class="gx-fig" id="gxBin"><div class="gx-fig-h"><strong>Try it</strong><span>Tap the bits to build a number</span></div><div class="gx-bits">'+bits+'</div><div class="gx-bin-out" aria-live="polite"><span class="gx-bv">00000000</span><span class="gx-eq">=</span><span class="gx-dv">0</span></div></div>';
}
function gxBitTap(btn){
  var on=btn.getAttribute('aria-pressed')!=='true';btn.setAttribute('aria-pressed',String(on));btn.firstChild.textContent=on?'1':'0';
  var box=document.getElementById('gxBin'),sum=0,s='';
  Array.prototype.forEach.call(box.querySelectorAll('.gx-bit'),function(b){var o=b.getAttribute('aria-pressed')==='true';s+=o?'1':'0';if(o)sum+=+b.dataset.bit});
  box.querySelector('.gx-bv').textContent=s;box.querySelector('.gx-dv').textContent=sum;
}
function gxNet(){
  var xs=[30,120,210,300],names=['You','Router','DNS','Website'],mo=gxMo();
  var nodes=xs.map(function(x,i){return '<circle class="gx-nd" cx="'+x+'" cy="34" r="15"/><text class="gx-svt" x="'+x+'" y="72">'+names[i]+'</text>'}).join('');
  var dots=mo?'<circle class="gx-pk" r="5"><animateMotion dur="3.6s" repeatCount="indefinite" path="M30,34 L300,34"/></circle><circle class="gx-pk b" r="5"><animateMotion dur="3.6s" begin="1.8s" repeatCount="indefinite" path="M300,34 L30,34"/></circle>':'<circle class="gx-pk" r="5" cx="30" cy="34"/>';
  return '<figure class="gx-fig"><div class="gx-fig-h"><strong>How a page reaches you</strong><span>The request goes out, the page comes back</span></div><svg viewBox="0 0 330 86" role="img" aria-label="A request travels from you through the router and DNS to the website, and the page travels back"><line class="gx-ln" x1="30" y1="34" x2="300" y2="34"/>'+nodes+dots+'</svg></figure>';
}

/* ---- Careers: year-by-year chart ---- */
function gxGantt(){
  var rows=gxCfg().gantt.map(function(r,ri){
    var segs=r[1].map(function(s,i){return '<span class="gx-gs '+s[3]+'" style="left:'+(s[0]/6*100).toFixed(2)+'%;width:'+((s[1]-s[0])/6*100).toFixed(2)+'%;--i:'+(ri+i)+'">'+esc(s[2])+'</span>'}).join('');
    var label=r[0]+': '+r[1].map(function(s){return s[2]}).filter(Boolean).join(', then ');
    return '<div class="gx-gr" role="group" aria-label="'+esc(label)+'"><span class="gx-gl">'+esc(r[0])+'</span><div class="gx-gt">'+segs+'</div></div>';
  }).join('');
  var ticks='';for(var y=0;y<=6;y++)ticks+='<span>'+y+'</span>';
  return '<figure class="gx-gantt gx-rv"><figcaption>After Class 10, year by year</figcaption>'+rows+'<div class="gx-gr gx-ax"><span></span><div class="gx-ticks" aria-hidden="true">'+ticks+'</div></div>'+
   '<div class="gx-legend"><span><i class="core"></i>Study</span><span><i class="range"></i>Longer in some trades</span><span><i class="next"></i>What can follow</span></div>'+
   '<p class="gx-small">Typical lengths. What follows depends on your marks, exams and that year\'s rules.</p></figure>';
}
function crRoutes(){
  $('routeTable').innerHTML=gxGantt()+'<div class="gx-routes">'+CR_ROUTES.map(function(r,i){
    var m=CR_ROUTE_META[i]||['graduation-cap','py'],nm=r[0].split(' (');
    return '<article class="gx-route gx-rv" style="--i:'+i+'">'+gxIco(m[1],m[0])+'<h4>'+esc(nm[0])+(nm[1]?'<span> ('+esc(nm[1])+'</span>':'')+'</h4><div class="gx-years"><span class="gx-pill">'+esc(r[1])+'</span></div>'+
     '<dl class="gx-facts"><div><dt>Open to</dt><dd>'+esc(r[2])+'</dd></div></dl><p class="gx-apply">Apply through '+r[3]+'</p></article>';
  }).join('')+'</div><p class="gd-note" style="margin-top:.8rem">From 2027-28, ITI and diploma holders in Kerala can apply for degree courses without Plus Two: ITI into the first year, diploma into the third semester (lateral entry). Check the university notice for how it applies to you.</p>';
}

/* ---- Careers: streams with an "unlock" chain instead of a paragraph ---- */
function crStreams(){
  var s=CR_STREAMS.filter(function(x){return x.id===crStream})[0]||CR_STREAMS[0],u=gxCfg().unlock[s.id]||{label:'',rows:[],note:''};
  function pills(a,cls,o){return a.map(function(x,i){return '<span class="gx-pill'+(cls?' '+cls:'')+'" style="--i:'+(i+(o||0))+'">'+esc(x)+'</span>'}).join('')}
  function chain(r){return '<div class="gx-chain gx-ul">'+r.map(function(x,j){return '<span class="gx-n">'+(j?'<b aria-hidden="true">&rsaquo;</b>':'')+'<span>'+esc(x)+'</span></span>'}).join('')+'</div>'}
  $('streamBox').innerHTML='<h3 class="section-title">The four streams</h3><p class="gd-note">Subject combinations differ from school to school. The HSCAP prospectus lists what each school offers.</p>'+
   '<div class="gx-streams" role="group" aria-label="Stream">'+CR_STREAMS.map(function(x){return '<button type="button" class="gx-stream'+(crStream===x.id?' on':'')+'" data-st="'+x.id+'" aria-pressed="'+(crStream===x.id)+'">'+gxIco(x.hue,x.icon)+'<span class="gx-tt">'+esc(x.name)+'</span><span class="gx-ds">'+esc(x.tag)+'</span></button>'}).join('')+'</div>'+
   '<div class="gx-detail"><div class="gx-fit"><span class="gx-h">Good fit if</span><p>'+esc(s.fit)+'</p></div>'+
   '<div class="gx-row"><h5>Subjects</h5><div class="gx-pills">'+pills(s.core)+(s.pair.length?'<span class="gx-with">with</span>'+pills(s.pair,'soft',s.core.length):'')+'</div><p class="gx-small">'+esc(s.more)+'</p></div>'+
   '<div class="gx-row"><h5>Doors it opens</h5><div class="gx-pills">'+pills(s.doors,'soft',2)+'</div></div>'+
   '<div class="gx-row gx-unl"><h5>'+esc(u.label)+'</h5>'+u.rows.map(chain).join('')+(u.note?'<p class="gx-small">'+esc(u.note)+'</p>':'')+'</div></div>'+
   '<h3 class="section-title">Not sure where to start?</h3><p class="gd-note">Pick what you enjoy. It is a conversation starter for you, your family and your teachers, not a test.</p>'+
   '<div class="gd-pick" id="crPick">'+CR_INT.map(function(i){return '<button type="button" data-in="'+i[0]+'" aria-pressed="'+(!!crSel[i[0]])+'">'+esc(i[1])+'</button>'}).join('')+'</div><div class="gx-matches" id="crResult" aria-live="polite"></div>';
  crResult();
}

/* ---- Post-render touches, run once after the base render ---- */
function gxIct(){
  if(typeof ictNeed!=='function'||ictNeed()||!ictInited||gxIct.done)return;gxIct.done=true;
  var tab=document.getElementById('tab-coding'),bar=document.getElementById('ictTabs'),done=Object.keys(ictDone).filter(function(k){return ictDone[k]}).length;
  bar.insertAdjacentHTML('beforebegin',gxHero('gxHeroIct',[[ICT_PROJ.length,'projects'],[ICT_CATS.length-1,'skill areas'],[done,'done','done']]));
  var road=document.querySelector('#ictSyllabusBox .gx-sylist');
  if(road){road.classList.add('gx-road','gx-rv');gxStagger(road.querySelectorAll('.gx-syl'),8)}
  gxStagger(document.querySelectorAll('#ictToolsBox .gx-grp'),4);
  var acc=document.querySelectorAll('#ictRefBox .gx-acc-b');
  if(acc[2])acc[2].insertAdjacentHTML('afterbegin',gxBinary());
  if(acc[4])acc[4].insertAdjacentHTML('afterbegin',gxNet());
  tab.addEventListener('click',function(e){var b=e.target.closest('[data-bit]');if(b)gxBitTap(b)});
  gxWatch(tab);
}
function gxCar(){
  if(typeof crNeed!=='function'||crNeed()||!crInited||gxCar.done)return;gxCar.done=true;
  var tab=document.getElementById('tab-careers'),bar=document.getElementById('careerTabs');
  bar.insertAdjacentHTML('beforebegin',gxHero('gxHeroCar',[[CR_ROUTES.length,'routes'],[CR_STREAMS.length,'streams'],[CR_FIELDS.length,'careers'],[CR_EXAMS.length,'exams']]));
  gxStagger(document.querySelectorAll('#fieldBox .gx-career'),6);
  gxStagger(document.querySelectorAll('#fieldBox .gx-exam'),8);
  gxStagger(document.querySelectorAll('#planBox .gx-time'),1);
  gxStagger(document.querySelectorAll('#planBox .gx-check li'),6);
  gxWatch(tab);
}
var gxBaseCoding=renderCoding;renderCoding=function(){gxBaseCoding();gxIct()};
var gxBaseCareers=careersInit;careersInit=function(){gxBaseCareers();gxCar()};
gxIct();gxCar();
