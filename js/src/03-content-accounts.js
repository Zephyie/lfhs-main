/* ===== Live content: notices, exam countdown, featured resources, contacts (edited by creators) ===== */
var NOTICE_TYPES={exam:['Exam',215],circular:['Circular',35],result:['Result',150],event:['Event',275],general:['Notice',220]};
var CS={loaded:false,failed:false,stale:false,rev:0,data:{notices:[],countdown:[],featured:[],contacts:[],updates:[]},updAll:false,draft:null,pass:null,creator:false,dirty:false,showAll:false,panel:'notices',saving:false};
function cloneC(o){return JSON.parse(JSON.stringify(o))}
function normContent(c){c=c||{};return {notices:Array.isArray(c.notices)?c.notices:[],countdown:Array.isArray(c.countdown)?c.countdown:[],featured:Array.isArray(c.featured)?c.featured:[],contacts:Array.isArray(c.contacts)?c.contacts:[],updates:Array.isArray(c.updates)?c.updates:[]}}
function cur(){return CS.creator&&CS.draft?CS.draft:CS.data}
function safeUrl(u){u=String(u||'').trim();return /^(https?:\/\/|#|\/(?!\/))/i.test(u)?u:''}
function newId(){return 'x'+Date.now().toString(36)+Math.floor(Math.random()*46656).toString(36)}
function fmtNoticeDate(s){var d=new Date(s+'T00:00:00');return isNaN(d.getTime())?'':d.toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'})}
function daysUntil(s){var d=new Date(s+'T00:00:00');var t=new Date();t.setHours(0,0,0,0);return Math.round((d-t)/86400000)}
function callApi(method,body){
  var opt={method:method,headers:{'Content-Type':'application/json'},cache:'no-store',credentials:'same-origin'};
  if(typeof AC!=='undefined'&&AC.token)opt.headers.Authorization='Bearer '+AC.token;
  if(body)opt.body=JSON.stringify(body);
  return fetch('/api/content',opt).then(function(r){return r.json().catch(function(){return {}}).then(function(d){return {ok:r.ok,status:r.status,data:d}})}).catch(function(){return {ok:false,status:0,data:{}}});
}
/* Loading rule: content only counts as "loaded" when the server really answered. A failed request is never treated as "no content":
   it is retried, and shows a clear message (members may see their last good copy), and creators cannot save until a real read succeeded. */
var CS_CACHE='lfhs.contentCache',csTries=0,csLoading=false,csTimer=null;
function csCacheRead(){var c=store.get(CS_CACHE,null);return c&&c.data&&typeof c.data==='object'?normContent(c.data):null}
function csRetryBtn(){return ' <button class="btn btn-outline btn-sm" type="button" data-content-retry>Try again</button>'}
function csErrorHtml(){return '<p class="section-note">Couldn\u2019t load this right now. Nothing has been lost. Check your connection.'+csRetryBtn()+'</p>'}
function csStaleHtml(){return CS.stale?'<p class="section-note">Showing your last saved copy. Reconnecting\u2026'+csRetryBtn()+'</p>':''}
function csAfterLoad(){
  if(CS.creator&&!CS.dirty){CS.draft=cloneC(CS.data);if(typeof creatorBack!=='undefined'&&creatorBack&&creatorBack.classList.contains('show'))creatorEditorView(true)}
  renderAllContent();
}
function csFail(){
  csTries++;
  if(csTries<3){csTimer=setTimeout(loadContent,900*csTries);return}
  CS.failed=true;
  if(!CS.loaded&&!CS.creator){var c=csCacheRead();if(c){CS.data=c;CS.loaded=true;CS.stale=true}}
  renderAllContent();
  csTimer=setTimeout(function(){csTries=2;loadContent()},20000);
}
function loadContent(){
  if(csLoading)return;
  csLoading=true;clearTimeout(csTimer);
  callApi('GET').then(function(r){
    csLoading=false;
    if(r.ok&&r.data&&r.data.content&&typeof r.data.content==='object'){
      CS.data=normContent(r.data.content);CS.rev=+r.data.rev||0;
      CS.loaded=true;CS.failed=false;CS.stale=false;csTries=0;
      if(r.data.storage!==false)store.set(CS_CACHE,{t:Date.now(),data:CS.data});
      csAfterLoad();return;
    }
    csFail();
  });
}
document.addEventListener('click',function(e){
  var b=e.target.closest&&e.target.closest('[data-content-retry]');if(!b)return;
  csTries=0;CS.failed=false;if(!CS.loaded)renderAllContent();loadContent();
});
function csRecheck(){if((!CS.loaded||CS.stale)&&!csLoading){csTries=0;loadContent()}}
window.addEventListener('online',csRecheck);
document.addEventListener('visibilitychange',function(){if(document.visibilityState==='visible')csRecheck()});

/* ---- public display ---- */
function activeNotices(){
  var t=todayStr();
  return cur().notices.filter(function(n){return n&&n.title&&(CS.creator||!n.until||n.until>=t)})
    .sort(function(a,b){return (b.pin?1:0)-(a.pin?1:0)||String(b.date||'').localeCompare(String(a.date||''))});
}
function noticeRow(n){
  var T=NOTICE_TYPES[n.type]||NOTICE_TYPES.general;var u=safeUrl(n.url);var ext=/^https?:/i.test(u);
  var title=u?'<a class="notice-title" href="'+esc(u)+'"'+(ext?' target="_blank" rel="noopener noreferrer"':'')+'>'+esc(n.title)+(ext?' <i class="fa-solid fa-arrow-up-right-from-square" aria-hidden="true" style="font-size:.7em"></i><span class="sr-only"> (opens in a new tab)</span>':'')+'</a>':'<span class="notice-title">'+esc(n.title)+'</span>';
  var isNew=n.date&&n.date<=todayStr()&&daysUntil(n.date)>=-3;
  var expired=n.until&&n.until<todayStr();
  var aud = n.aud || (n.type === 'circular' ? 'parents' : n.type === 'exam' ? 'students' : 'all');
  return '<div class="notice-row" data-aud="'+esc(aud)+'"><span class="tag" style="--h:'+T[1]+'">'+(n.pin?'<i class="fa-solid fa-thumbtack" aria-hidden="true"></i> ':'')+T[0]+'</span><div class="notice-main">'+title+(isNew?'<span class="notice-new">NEW</span>':'')
    +'<div class="notice-meta">'+esc(fmtNoticeDate(n.date))+(n.until?' &middot; until '+esc(fmtNoticeDate(n.until)):'')+(expired?' <span class="ed-expired">Expired (hidden from students)</span>':'')+'</div></div></div>';
}
function renderNoticeBoard(){
  var box=$('noticeBoard');if(!box)return;
  if(!CS.loaded){$('noticeList').innerHTML=CS.failed?csErrorHtml():skelRows(3);$('noticeMore').hidden=true;$('noticeCreatorBar').hidden=true;return}
  var list=activeNotices();
  var shown=CS.showAll?list:list.slice(0,4);
  $('noticeList').innerHTML=csStaleHtml()+(shown.length?shown.map(noticeRow).join(''):'<p class="section-note">'+(CS.creator?'No notices yet. Use Edit notices to add one.':'No new notices right now. Check back for exam dates, circulars and results.')+'</p>');
  var more=$('noticeMore');more.hidden=list.length<=4;more.textContent=CS.showAll?'Show fewer':'View all ('+list.length+')';
  $('noticeCreatorBar').hidden=!CS.creator;
  applyNoticeAudienceFilter();
}
// Exact dates are supplied through creator-managed content only after the school confirms them.
var EXAM_MILESTONES = [];

function renderCountdown(){
  var box=$('countdownBar');if(!box)return;
  var list=cur().countdown.filter(function(e){return e&&e.title&&e.date&&daysUntil(e.date)>=0}).sort(function(a,b){return a.date<b.date?-1:1}).slice(0,3);
  if(!list.length && typeof EXAM_MILESTONES !== 'undefined' && EXAM_MILESTONES.length){
    list = EXAM_MILESTONES.filter(function(m){ return daysUntil(m.date) >= 0; }).map(function(m){ return { title: m.label, date: m.date.slice(0, 10) }; }).slice(0, 3);
  }
  if(!list.length){box.hidden=true;box.innerHTML='';return}
  box.hidden=false;
  box.innerHTML=list.map(function(e){
    var n=daysUntil(e.date);var t=n===0?'Today':n===1?'Tomorrow':n+' days to go';
    return '<div class="cd-chip"><span class="cd-num">'+esc(t)+'</span><span class="cd-label">'+esc(e.title)+'</span><span class="cd-date">'+esc(fmtNoticeDate(e.date))+'</span></div>';
  }).join('');
}
function renderFeatured(){
  var sec=$('featuredSection');if(!sec)return;
  var seen={};
  var items=cur().featured.map(function(id){return BYID[canon(id)]||BYID[id]}).filter(function(r){if(!r||seen[r.id])return false;seen[r.id]=1;return true});
  if(!items.length){sec.hidden=true;$('homeFeatured').innerHTML='';return}
  sec.hidden=false;$('homeFeatured').innerHTML=items.map(resourceCard).join('');
}
function renderContacts(){
  var el=$('contactList');if(!el)return;
  if(!CS.loaded){el.innerHTML=CS.failed?csErrorHtml():skelRows(2);return}
  var list=cur().contacts.filter(function(c){return c&&c.name});
  if(!list.length){el.innerHTML='<p class="section-note">No contacts added yet.</p>';return}
  el.innerHTML=list.map(function(c){
    var tel=String(c.phone||'').replace(/[^0-9+]/g,'');
    var mail=/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(c.email||'')?c.email:'';
    return '<div class="notice-row"><span class="tag" style="--h:215"><i class="fa-solid fa-user" aria-hidden="true"></i></span><div class="notice-main"><span class="notice-title">'+esc(c.name)+'</span>'
      +(c.role?'<div class="notice-meta">'+esc(c.role)+'</div>':'')
      +'<div class="contact-links">'+(tel?'<a href="tel:'+esc(tel)+'"><i class="fa-solid fa-phone" aria-hidden="true"></i> '+esc(c.phone)+'</a>':'')+(mail?'<a href="mailto:'+esc(mail)+'"><i class="fa-solid fa-envelope" aria-hidden="true"></i> '+esc(mail)+'</a>':'')+'</div></div></div>';
  }).join('');
}
function renderAllContent(){
  renderNoticeBoard();renderCountdown();renderFeatured();renderContacts();renderUpdates();
  var b=$('creatorLogin');
  if(b)b.innerHTML='<i class="fa-solid fa-sliders" aria-hidden="true"></i> Open creator panel';
}

/* ---- Update log (members read it in the Creators tab; creators edit it in the creator panel) ---- */
var UPD_TYPES={new:['New',150],improved:['Improved',215],fix:['Fix',35],content:['Content',275]};
function updSorted(){return cur().updates.filter(function(u){return u&&(u.title||u.notes)}).slice().sort(function(a,b){return String(b.date||'').localeCompare(String(a.date||''))})}
function updSeen(){var v=store.get('lfhs.updSeen',[]);return Array.isArray(v)?v:[]}
function updIsNew(u,seen){return !!u.id&&seen.indexOf(u.id)===-1&&u.date&&daysUntil(u.date)>=-21&&daysUntil(u.date)<=0}
function updLines(t){return String(t||'').split(/\r?\n/).map(function(l){return l.replace(/^\s*[-*\u2022]\s*/,'').trim()}).filter(Boolean).slice(0,15)}
function updCard(u,seen,compact){
  var T=UPD_TYPES[u.type]||UPD_TYPES.new,lines=compact?[]:updLines(u.notes);
  return '<li class="upd"><span class="upd-dot" aria-hidden="true"></span><article class="upd-card"><div class="upd-head">'
    +(u.version?'<span class="upd-ver">'+esc(u.version)+'</span>':'')+'<span class="tag" style="--h:'+T[1]+'">'+T[0]+'</span>'+(updIsNew(u,seen)?'<span class="notice-new">NEW</span>':'')
    +'<time class="upd-date">'+esc(fmtNoticeDate(u.date))+'</time></div>'
    +'<h3 class="upd-title">'+esc(u.title||'Update')+'</h3>'
    +(lines.length?'<ul class="upd-list">'+lines.map(function(l){return '<li>'+esc(l)+'</li>'}).join('')+'</ul>':'')+'</article></li>';
}
function renderUpdates(){
  var box=$('updList');if(!box)return;
  $('updManage').hidden=!CS.creator;
  if(!CS.loaded){box.innerHTML=CS.failed?'<li class="section-note" style="padding-left:0">Couldn\u2019t load updates right now. Nothing has been lost.'+csRetryBtn()+'</li>':'<li><span class="skel" style="height:96px;border-radius:16px"></span></li>';$('updMore').hidden=true;return}
  var list=updSorted(),seen=updSeen(),more=$('updMore');
  box.classList.toggle('upd-empty',!list.length);
  if(!list.length){box.innerHTML='<li class="section-note" style="padding-left:0">'+(CS.creator?'No updates yet. Open Manage log to post the first one.':'No updates posted yet. Check back soon.')+'</li>';more.hidden=true}
  else if(CS.updAll){
    box.innerHTML=list.map(function(u){return updCard(u,seen)}).join('');
    more.hidden=false;more.innerHTML='<i class="fa-solid fa-chevron-down" aria-hidden="true"></i> Show less';more.classList.add('open');more.setAttribute('aria-expanded','true');
  }else{
    var u0=list[0],T=UPD_TYPES[u0.type]||UPD_TYPES.new,expandable=list.length>1||updLines(u0.notes).length>0;
    var inner=(u0.version?'<span class="upd-ver">'+esc(u0.version)+'</span>':'')+'<span class="tag" style="--h:'+T[1]+'">'+T[0]+'</span>'+(updIsNew(u0,seen)?'<span class="notice-new">NEW</span>':'')
      +'<span class="upd-peek-t">'+esc(u0.title||'Update')+'</span><time class="upd-peek-d">'+esc(fmtNoticeDate(u0.date))+'</time>'
      +(expandable?'<i class="fa-solid fa-chevron-down upd-peek-arrow" aria-hidden="true"></i>':'');
    box.innerHTML='<li class="upd-peek-li">'+(expandable?'<button class="upd-peek" type="button" data-upd-toggle aria-expanded="false" aria-label="Show all updates">'+inner+'</button>':'<div class="upd-peek">'+inner+'</div>')+'</li>';
    more.hidden=true;more.classList.remove('open');
  }
  updateUpdBadge();
}
function updateUpdBadge(){
  var seen=updSeen(),n=CS.data.updates.filter(function(u){return u&&u.title&&updIsNew(u,seen)}).length;
  ['updBadge','updBadge2'].forEach(function(id){var b=$(id);if(!b)return;b.hidden=!n||state.tab==='creators';b.textContent=n})
}
function markUpdatesSeen(){
  if(!CS.loaded)return;
  var ids=CS.data.updates.map(function(u){return u&&u.id}).filter(Boolean).slice(0,80);
  store.set('lfhs.updSeen',ids);updateUpdBadge();
}
function panelUpdates(){
  var rows=CS.draft.updates.map(function(u,i){
    return '<div class="ed-row">'+fld('Version / label','updates',i,'version',u.version,{max:20,ph:'e.g. v21'})
      +'<div><label>Type</label><select data-k="updates" data-i="'+i+'" data-f="type">'+Object.keys(UPD_TYPES).map(function(k){return optHtml(k,u.type||'new',UPD_TYPES[k][0])}).join('')+'</select></div>'
      +fld('Date','updates',i,'date',u.date,{type:'date'})+fld('Title','updates',i,'title',u.title,{max:100,ph:'e.g. New About Us page'})
      +'<div class="full"><label>What changed (one point per line)</label></div><textarea data-k="updates" data-i="'+i+'" data-f="notes" maxlength="900" rows="4" placeholder="Added the About Us tab&#10;Faster loading on phones">'+esc(u.notes||'')+'</textarea>'
      +'<div class="full" style="text-align:right">'+delBtn('updates',i)+'</div></div>';
  }).join('');
  return '<h3>Update log</h3><p class="section-note">Shown to every member in the Creators tab under “What’s new”, newest date first. Entries from the last 3 weeks get a NEW badge until a member has opened the tab.</p><div style="display:grid;gap:.6rem">'+(rows||'<p class="section-note">No updates yet.</p>')+'</div>'+addBtn('updates','Add update');
}
/* Unlock audio on the visitor's first click/tap/key anywhere in the hub, so the About page can play its build sounds without asking. */
(function(){
  function prime(){
    try{
      var AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;
      if(!window.__lfhsAC)window.__lfhsAC=new AC();
      if(window.__lfhsAC.state==='suspended')window.__lfhsAC.resume();
    }catch(e){}
  }
  ['pointerdown','touchend','click','keydown'].forEach(function(ev){document.addEventListener(ev,prime,{capture:true,passive:true})});
})();
/* About Us tab logic lives in 10-about-story.js */
var AB={full:false};
function aboutPushActive(){abxTab(state.tab==='about')}
function setAboutFull(){}
function initAbout(){abxTab(true)}
$('updMore').addEventListener('click',function(){CS.updAll=!CS.updAll;renderUpdates();if(!CS.updAll){var bd=$('updBoard');if(bd&&bd.scrollIntoView)bd.scrollIntoView({block:'nearest'})}});
$('updList').addEventListener('click',function(e){if(e.target.closest('[data-upd-toggle]')){CS.updAll=true;renderUpdates()}});
$('updManage').addEventListener('click',function(){CS.panel='updates';creatorEditorView()});

/* ---- creator panel ---- */
var creatorBack=null,creatorLastFocused=null;
function creatorShell(){
  if(creatorBack)return creatorBack;
  creatorBack=document.createElement('div');creatorBack.className='modal-back';
  creatorBack.innerHTML='<div class="modal" role="dialog" aria-modal="true" aria-label="Creator panel" style="width:min(680px,100%);max-height:92vh;overflow:auto"></div>';
  document.body.appendChild(creatorBack);
  if(window.LFHSA11y)window.LFHSA11y.bindDialogTrap(creatorBack.firstChild);
  creatorBack.addEventListener('click',function(e){if(e.target===creatorBack)requestClose()});
  creatorBack.addEventListener('input',onEdInput);creatorBack.addEventListener('change',onEdInput);
  creatorBack.addEventListener('click',onEdClick);
  return creatorBack;
}
function hideCreator(){
  if(creatorBack)creatorBack.classList.remove('show');
  if(!document.querySelector('.modal-back.show, .pdf-modal-back.show'))document.body.classList.remove('modal-open');
  var lf=creatorLastFocused;creatorLastFocused=null;
  if(lf&&lf.isConnected&&lf.focus){try{lf.focus()}catch(e){}}
}
function requestClose(){
  if(CS.creator&&CS.dirty&&!window.confirm('You have unsaved changes. Close without saving? They stay in the panel until you exit creator mode.'))return;
  hideCreator();
}
function showCreator(html){
  var b=creatorShell();
  var wasOpen=b.classList.contains('show');
  if(!wasOpen)creatorLastFocused=document.activeElement;
  b.firstChild.innerHTML=html;b.classList.add('show');document.body.classList.add('modal-open');
  if(!wasOpen){var f=b.firstChild.querySelector('a,button,input,select,textarea');if(f&&f.focus)setTimeout(function(){f.focus({preventScroll:true})},0)}
}
function setStatus(msg,kind){var el=$('crStatus');if(el){el.textContent=msg;el.className='cr-status '+(kind||'')}}
function markDirty(){CS.dirty=true;setStatus('Unsaved changes','warn')}

function creatorLoginView(msg){openAccount(msg)}
var CR_TABS=[['notices','Notices','fa-bullhorn'],['countdown','Countdown','fa-hourglass-half'],['featured','Featured','fa-star'],['updates','Update log','fa-clock-rotate-left'],['feedback','Feedback','fa-flag']];
function isOwnerCreator(){return !!AC.username&&AC.role==='creator'&&AC.isOwner===true;}
function optHtml(v,curV,label){return '<option value="'+v+'"'+(v===curV?' selected':'')+'>'+label+'</option>'}
function fld(label,k,i,f,val,o){
  o=o||{};
  return '<div'+(o.full?' class="full"':'')+'><label>'+label+'</label><input data-k="'+k+'" data-i="'+i+'" data-f="'+f+'"'+(o.type?' type="'+o.type+'"':'')+(o.ph?' placeholder="'+o.ph+'"':'')+(o.max?' maxlength="'+o.max+'"':'')+' value="'+esc(val||'')+'"></div>';
}
function delBtn(k,i){return '<button class="btn btn-ghost btn-sm" type="button" data-cr="del" data-k="'+k+'" data-i="'+i+'" aria-label="Delete"><i class="fa-solid fa-trash" aria-hidden="true"></i> Delete</button>'}
function addBtn(k,label){return '<div class="modal-actions" style="justify-content:flex-start;margin:.6rem 0"><button class="btn btn-outline" type="button" data-cr="add" data-k="'+k+'"><i class="fa-solid fa-plus" aria-hidden="true"></i> '+label+'</button></div>'}
function panelNotices(){
  var rows=CS.draft.notices.map(function(n,i){
    var audience=n.aud||(n.type==='circular'?'parents':n.type==='exam'?'students':'all');
    return '<div class="ed-row">'+fld('Title','notices',i,'title',n.title,{full:1,max:140})
      +'<div><label>Type</label><select data-k="notices" data-i="'+i+'" data-f="type">'+Object.keys(NOTICE_TYPES).map(function(k){return optHtml(k,n.type||'general',NOTICE_TYPES[k][0])}).join('')+'</select></div>'
      +'<div><label>Audience</label><select data-k="notices" data-i="'+i+'" data-f="aud">'+[['all','Everyone'],['students','Students'],['parents','Parents'],['teachers','Teachers']].map(function(x){return optHtml(x[0],audience,x[1])}).join('')+'</select></div>'
      +fld('Date','notices',i,'date',n.date,{type:'date'})+fld('Hide after (optional)','notices',i,'until',n.until,{type:'date'})+fld('Link (optional)','notices',i,'url',n.url,{ph:'https://...',max:300})
      +'<div class="full" style="display:flex;justify-content:space-between;align-items:center"><label style="display:flex;gap:6px;align-items:center"><input type="checkbox" style="width:auto;min-height:0" data-k="notices" data-i="'+i+'" data-f="pin"'+(n.pin?' checked':'')+'> Pin to top</label>'+delBtn('notices',i)+'</div></div>';
  }).join('');
  return '<h3>Notice board</h3><p class="section-note">Shown on the dashboard under "Latest from LFHS". Audience labels only filter the public board; they do not restrict access. Do not include private student, parent, or staff information.</p><div style="display:grid;gap:.6rem">'+(rows||'<p class="section-note">No notices yet.</p>')+'</div>'+addBtn('notices','Add notice');
}
function panelCountdown(){
  var rows=CS.draft.countdown.map(function(e,i){
    return '<div class="ed-row">'+fld('Event name','countdown',i,'title',e.title,{full:1,max:80,ph:'e.g. SSLC Public Exam'})+fld('Date','countdown',i,'date',e.date,{type:'date'})+'<div style="display:flex;align-items:flex-end;justify-content:flex-end">'+delBtn('countdown',i)+'</div></div>';
  }).join('');
  return '<h3>Exam countdown</h3><p class="section-note">The nearest 3 upcoming dates show as countdown cards on the dashboard. Add an exact date only after the school officially confirms it. Past dates hide by themselves.</p><div style="display:grid;gap:.6rem">'+(rows||'<p class="section-note">No dates yet.</p>')+'</div>'+addBtn('countdown','Add date');
}
function panelContacts(){
  var rows=CS.draft.contacts.map(function(c,i){
    return '<div class="ed-row">'+fld('Name','contacts',i,'name',c.name,{max:80})+fld('Role','contacts',i,'role',c.role,{max:80,ph:'e.g. Class 10 teacher'})+fld('Phone','contacts',i,'phone',c.phone,{max:30,type:'tel'})+fld('Email','contacts',i,'email',c.email,{max:160,type:'email'})+'<div class="full" style="text-align:right">'+delBtn('contacts',i)+'</div></div>';
  }).join('');
  return '<h3>Contact for help</h3><p class="section-note">Shown in the Creators tab under "Contact For Help".</p><div style="display:grid;gap:.6rem">'+(rows||'<p class="section-note">No contacts yet.</p>')+'</div>'+addBtn('contacts','Add contact');
}
function featLabel(r){return esc(r.title)+' <span class="notice-meta">'+((r.cls==='8-10'||r.cls==='8-9')?'Classes '+r.cls:'Class '+r.cls)+(r.subj&&has(SUBJ,r.subj)?' &middot; '+esc(SUBJ[r.subj].n):'')+(r.isPdf?' &middot; PDF':'')+'</span>'}
function panelFeatured(){
  var f=CS.draft.featured;
  var sel=f.map(function(id,i){
    var r=BYID[canon(id)]||BYID[id];
    return '<div class="ed-line"><div class="notice-main"><span class="notice-title">'+(r?featLabel(r):esc(id)+' <span class="ed-expired">not found</span>')+'</span></div>'
      +'<div class="ed-acts">'
      +'<button class="btn btn-ghost btn-sm" type="button" data-cr="fup" data-i="'+i+'" aria-label="Move up"'+(i===0?' disabled':'')+'><i class="fa-solid fa-arrow-up" aria-hidden="true"></i></button>'
      +'<button class="btn btn-ghost btn-sm" type="button" data-cr="fdown" data-i="'+i+'" aria-label="Move down"'+(i===f.length-1?' disabled':'')+'><i class="fa-solid fa-arrow-down" aria-hidden="true"></i></button>'
      +'<button class="btn btn-ghost btn-sm" type="button" data-cr="fdel" data-i="'+i+'" aria-label="Remove"><i class="fa-solid fa-xmark" aria-hidden="true"></i></button></div></div>';
  }).join('');
  return '<h3>Featured resources</h3><p class="section-note">Shown on the dashboard under "Featured by LFHS" (up to 12, in this order).</p>'+(sel||'<p class="section-note">Nothing featured yet.</p>')
    +'<div style="margin-top:.7rem"><label for="crFeatSearch">Add a resource</label><input id="crFeatSearch" autocomplete="off" placeholder="Search, e.g. physics notes" style="width:100%;min-height:42px;padding:.4rem .7rem;border:1px solid var(--border);border-radius:var(--r-sm);background:var(--bg);color:var(--text-heading);font-size:16px"></div><div id="crFeatResults"></div>';
}
function featResults(q){
  q=String(q||'').toLowerCase().trim();if(!q)return '<p class="section-note">Type to search the resource directory.</p>';
  var toks=q.split(/\s+/).map(normalizeToken);var seen={};var chosen={};CS.draft.featured.forEach(function(id){chosen[canon(id)]=1});
  var out=[];
  ALL.forEach(function(r){
    var c=canon(r.id);if(seen[c]||chosen[c])return;
    var hay=((r.id||'')+' '+r.title+' '+(r.subj&&has(SUBJ,r.subj)?SUBJ[r.subj].n:'')+' class '+r.cls+' '+(r.desc||'')).toLowerCase();
    if(toks.every(function(t){return tokenHit(hay,t)})){seen[c]=1;out.push(BYID[c]||r)}
  });
  if(!out.length)return '<p class="section-note">No resources match.</p>';
  return out.slice(0,8).map(function(r){return '<div class="ed-line"><div class="notice-main"><span class="notice-title">'+featLabel(r)+'</span></div><button class="btn btn-outline btn-sm" type="button" data-cr="fadd" data-id="'+esc(r.id)+'"'+(CS.draft.featured.length>=12?' disabled':'')+'>Add</button></div>'}).join('')+(CS.draft.featured.length>=12?'<p class="ed-expired">You can feature up to 12 resources.</p>':'');
}
function panelFeedback(){return '<h3>Student feedback queue</h3><p class="section-note">Issues flagged by students on PDFs or AI answers. Resolve entries after verifying or fixing the resource.</p><div class="modal-actions" style="justify-content:flex-start"><button class="btn btn-outline" type="button" data-cr="fb-refresh"><i class="fa-solid fa-rotate" aria-hidden="true"></i> Refresh feedback</button></div><div id="crFeedbackList" style="margin-top:.8rem"><p class="section-note">Loading feedback…</p></div>';}
function loadFeedback(){
  var box=$('crFeedbackList');if(!box)return;
  box.innerHTML='<p class="section-note">Loading feedback…</p>';
  callApi('POST',{action:'listFeedback'}).then(function(r){
    var el=$('crFeedbackList');if(!el)return;
    if(!r.ok){el.innerHTML='<p class="cr-status err">'+esc((r.data&&r.data.error)||'Could not load feedback.')+'</p>';return}
    var items=(r.data&&r.data.items)||[];
    el.innerHTML=items.length?items.map(function(f){
      return '<div class="ed-line"><div class="notice-main"><span class="notice-title">['+esc(String(f.kind||'other').toUpperCase())+'] '+esc(f.topic||f.refId||'Report')+'</span><div class="notice-meta">'+esc(f.note||'No note added')+(f.created?' &middot; '+esc(new Date(f.created).toLocaleString()):'')+'</div></div><button type="button" class="btn btn-outline btn-sm" data-cr="fb-resolve" data-id="'+esc(f.id)+'">Resolve</button></div>';
    }).join(''):'<p class="section-note">No open feedback items.</p>';
  });
}
function panelMembers(){return '<h3>Members</h3><p class="section-note">Owner-only account tools. View a member’s study summary, grant or remove creator access, reset a password, or permanently delete an account and its synced study data. Role changes sign the member out; they must log in again for the change to take effect.</p><div class="modal-actions" style="justify-content:flex-start"><button class="btn btn-outline" type="button" data-cr="members-refresh"><i class="fa-solid fa-rotate" aria-hidden="true"></i> Refresh members & requests</button></div><div style="margin-top:1rem"><h4>Member accounts</h4><div id="crMembersList"><p class="section-note">Loading members…</p></div></div><div id="crResetRequests" style="margin-top:1rem"><p class="section-note">Loading password-help requests…</p></div>'; }
function creatorEditorView(keepStatus){
  if(!CS.loaded||CS.stale||!CS.draft){toast('Content is still loading. Try again in a moment.');csTries=0;loadContent();return}
  var allowed=CR_TABS.slice();if(isOwnerCreator())allowed=allowed.concat([['contacts','Contacts','fa-address-book'],['members','Members','fa-users']]);
  if(allowed.every(function(t){return t[0]!==CS.panel}))CS.panel='notices';
  var tabs='<div class="cr-tabs" role="tablist" aria-label="Creator tools">'+allowed.map(function(t){return '<a href="#" role="tab" data-cr="panel" data-p="'+t[0]+'"'+(t[0]===CS.panel?' aria-current="true"':'')+'><i class="fa-solid '+t[2]+'" aria-hidden="true"></i><span>'+t[1]+'</span></a>'}).join('')+'</div>';
  var body=CS.panel==='countdown'?panelCountdown():CS.panel==='featured'?panelFeatured():CS.panel==='updates'?panelUpdates():CS.panel==='feedback'?panelFeedback():CS.panel==='contacts'&&isOwnerCreator()?panelContacts():CS.panel==='members'&&isOwnerCreator()?panelMembers():panelNotices();
  var foot='<div class="cr-foot"><span id="crStatus" class="cr-status" role="status"></span><div class="modal-actions" style="margin:0"><button class="btn btn-ghost" type="button" data-cr="close">Close</button><button class="btn btn-ghost" type="button" data-cr="discard">Discard</button><button class="btn btn-primary" type="button" data-cr="save"><i class="fa-solid fa-floppy-disk" aria-hidden="true"></i> Save changes</button></div></div>';
  var head='<div class="cr-head"><div class="acc-ico"><i class="fa-solid fa-sliders" aria-hidden="true"></i></div><div><h3>Creator panel</h3><p class="section-note">Signed in as '+esc(AC.username||'')+'. Changes go live when you save.</p></div></div>';
  showCreator(head+tabs+body+foot);
  try{var on=document.querySelector('.cr-tabs a[aria-current="true"]');if(on&&on.scrollIntoView)on.scrollIntoView({inline:'center',block:'nearest'})}catch(e){}
  if(!keepStatus)setStatus(CS.dirty?'Unsaved changes':'All changes saved',CS.dirty?'warn':'');
}
var edRenderTimer=null;
function onEdInput(e){
  var t=e.target;
  if(t.id==='crFeatSearch'){if(e.type==='input')$('crFeatResults').innerHTML=featResults(t.value);return}
  var k=t.dataset&&t.dataset.k;if(!k)return;
  var item=CS.draft[k]&&CS.draft[k][+t.dataset.i];if(!item)return;
  var f=t.dataset.f;
  item[f]=f==='pin'?t.checked:t.value;
  markDirty();
  clearTimeout(edRenderTimer);
  edRenderTimer=setTimeout(renderAllContent,150);
}
function validateDraft(){
  var d=CS.draft,i;
  for(i=0;i<d.notices.length;i++){var n=d.notices[i];
    if(!String(n.title||'').trim())return {p:'notices',m:'A notice has no title. Fill it in or delete it.'};
    if(n.url&&!safeUrl(n.url))return {p:'notices',m:'Notice links must start with https://'};}
  for(i=0;i<d.countdown.length;i++){var c=d.countdown[i];
    if(!String(c.title||'').trim()||!c.date)return {p:'countdown',m:'Every countdown needs a name and a date.'};}
  for(i=0;i<d.updates.length;i++){if(!String(d.updates[i].title||'').trim())return {p:'updates',m:'An update has no title. Fill it in or delete it.'}}
  for(i=0;i<d.contacts.length;i++){var p=d.contacts[i];
    if(!String(p.name||'').trim())return {p:'contacts',m:'A contact has no name. Fill it in or delete it.'};
    if(p.email&&!/^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/.test(p.email))return {p:'contacts',m:'One of the email addresses looks wrong.'};}
  return null;
}
var CS_SECS=['notices','countdown','featured','contacts','updates'];
var CS_CAP={notices:50,countdown:10,featured:12,contacts:12,updates:60};
function csChanged(){
  var out={};
  CS_SECS.forEach(function(k){
    if(k==='contacts'&&!isOwnerCreator())return;
    if(JSON.stringify(CS.draft[k])!==JSON.stringify(CS.data[k]))out[k]=CS.draft[k];
  });
  return out;
}
/* Three-way merge by item id: keep the other creator's newest list, then re-apply what this creator added, edited or deleted. */
function mergeSection(base,mine,theirs,cap){
  function key(x){return x&&typeof x==='object'?String(x.id||''):String(x)}
  var bm={},mm={};
  base.forEach(function(x){bm[key(x)]=x});mine.forEach(function(x){mm[key(x)]=x});
  var added=mine.filter(function(x){return !bm[key(x)]}),res=[];
  theirs.forEach(function(x){
    var id=key(x);
    if(bm[id]&&!mm[id])return;
    if(bm[id]&&mm[id]&&JSON.stringify(bm[id])!==JSON.stringify(mm[id])){res.push(cloneC(mm[id]));return}
    res.push(cloneC(x));
  });
  return added.map(cloneC).concat(res).slice(0,cap);
}
function csResolveConflict(d){
  var old=CS.data,srv=normContent(d.content),hit=[];
  CS_SECS.forEach(function(k){
    var changed=JSON.stringify(CS.draft[k])!==JSON.stringify(old[k]);
    if(!changed){CS.draft[k]=cloneC(srv[k]);return}
    if((d.conflicts||[]).indexOf(k)!==-1){CS.draft[k]=mergeSection(old[k],CS.draft[k],srv[k],CS_CAP[k]);hit.push(k)}
  });
  CS.data=srv;CS.rev=+d.rev||CS.rev;CS.dirty=true;
  renderAllContent();creatorEditorView(true);
  setStatus('Another creator saved changes to '+hit.join(', ')+' while you were editing. Their changes are now included with yours. Check the list, then press Save again.','warn');
}
function doSave(){
  if(CS.saving)return;
  if(!CS.loaded||CS.stale||!CS.draft){setStatus('The latest content has not loaded, so saving is paused to protect what is already published. Reconnect and try again.','err');csTries=0;loadContent();return}
  var bad=validateDraft();
  if(bad){CS.panel=bad.p;creatorEditorView(true);setStatus(bad.m,'err');return}
  var secs=csChanged();
  if(!Object.keys(secs).length){CS.dirty=false;setStatus('No changes to save.','ok');return}
  CS.saving=true;setStatus('Saving...','');
  var btn=document.querySelector('[data-cr="save"]');if(btn)btn.disabled=true;
  callApi('POST',{action:'save',base:CS.rev,sections:secs}).then(function(r){
    CS.saving=false;
    if(r.ok&&r.data.content){
      var dropped=CS.draft.updates.length&&!(r.data.content.updates&&r.data.content.updates.length);
      var keepDraft=dropped?cloneC(CS.draft):null;
      CS.data=normContent(r.data.content);CS.rev=+r.data.rev||CS.rev;CS.draft=keepDraft||cloneC(CS.data);CS.dirty=!!dropped;
      renderAllContent();creatorEditorView(!!dropped);
      if(dropped)setStatus('Saved, but the server did not keep the update log. Allow the "updates" list in /api/content, then save again.','err');
      else{setStatus('Saved. Live for everyone now.','ok');toast('Saved')}return;
    }
    if(btn)btn.disabled=false;
    if(r.status===409&&r.data.code==='conflict'&&r.data.content){csResolveConflict(r.data);return}
    if(r.status===401||r.status===403){CS.creator=false;hideCreator();renderAllContent();openAccount('Your creator session ended. Log in again. Your edits were not saved.');return}
    setStatus(r.data.code==='no_storage'?'Storage is not connected yet. Finish the setup first.':r.status===0?'No connection. Your edits are still here. Try again.':(r.data.error||'Could not save. Try again.'),'err');
  });
}
function onEdClick(e){
  var b=e.target.closest('[data-cr]');if(!b)return;var a=b.dataset.cr;
  if(b.tagName==='A')e.preventDefault();
  var k=b.dataset.k,i=+b.dataset.i;
  if(a==='close'){requestClose();return}
  if(a==='panel'){var permitted=['notices','countdown','featured','updates','feedback'];if(isOwnerCreator())permitted=permitted.concat(['contacts','members']);if(permitted.indexOf(b.dataset.p)===-1)return;CS.panel=b.dataset.p;creatorEditorView();if(CS.panel==='members')loadMembers();if(CS.panel==='feedback')loadFeedback();return}
  if(a==='fb-refresh'){loadFeedback();return}
  if(a==='fb-resolve'){var fbId=b.dataset.id;if(!fbId)return;callApi('POST',{action:'resolveFeedback',id:fbId}).then(function(r){if(r.ok){setStatus('Feedback resolved.','ok');loadFeedback()}else setStatus((r.data&&r.data.error)||'Could not resolve feedback.','err')});return}
  if(a==='members-refresh'){loadMembers();return}
  if(a==='reset-request-resolve'){var requestId=b.dataset.id;if(!requestId)return;acctCall({action:'resolvePasswordReset',id:requestId}).then(function(r){if(r.ok){setStatus('Password-help request marked as reviewed.','ok');loadResetRequests()}else setStatus(r.data.error||'Could not update request.','err')});return}
  if(a==='member-reset'){var username=b.dataset.user;var np=window.prompt('Set a temporary password for '+username+' (at least 6 characters). Share it privately.');if(np===null)return;if(np.length<6){setStatus('Use at least 6 characters.','err');return}acctCall({action:'resetPassword',username:username,newPassword:np}).then(function(r){if(r.ok){setStatus('Password reset for '+username+'.','ok');toast('Member password reset')}else setStatus(r.data.error||'Could not reset password.','err')});return}
  if(a==='member-profile'){
    var profileBox=$('crMemberProfile'+b.dataset.index),profileUser=b.dataset.user;
    if(!profileBox||!profileUser)return;
    if(!profileBox.hidden){profileBox.hidden=true;b.setAttribute('aria-expanded','false');return}
    profileBox.hidden=false;
    b.setAttribute('aria-expanded','true');
    if(profileBox.dataset.loaded==='true')return;
    profileBox.innerHTML='<div class="member-profile-summary">Loading profile…</div>';
    acctCall({action:'memberProfile',username:profileUser}).then(function(r){
      if(!document.body.contains(profileBox))return;
      if(!r.ok){profileBox.innerHTML='<div class="member-profile-summary">'+esc(r.data.error||'Could not load this profile.')+'</div>';return}
      var p=r.data.profile||{},minutes=Number(p.focusMinutes)||0;
      var focus=minutes>=60?Math.floor(minutes/60)+' hr '+(minutes%60)+' min':minutes+' min';
      var last=p.lastStudyUpdate?new Date(p.lastStudyUpdate).toLocaleString():'No saved study activity yet';
      var quiz=p.quizAverage===null||p.quizAverage===undefined?'No quiz history':esc(String(p.quizAverage))+'% average';
      profileBox.innerHTML='<div class="member-profile-summary"><p><strong>Profile:</strong> '+esc(p.username||profileUser)+' · '+(p.class?'Class '+esc(p.class):'Class not set')+' · '+esc(p.role||'member')+'</p>'
        +'<p><strong>Joined:</strong> '+esc(p.created?new Date(p.created).toLocaleDateString():'Date unavailable')+'</p>'
        +'<p><strong>Study data:</strong> '+esc(String(p.completedTasks||0))+'/'+esc(String(p.tasks||0))+' tasks complete · '+esc(String(p.savedResources||0))+' saved resources · '+esc(String(p.completedTopics||0))+'/'+esc(String(p.trackedTopics||0))+' topics complete</p>'
        +'<p><strong>Practice:</strong> '+esc(String(p.flashcards||0))+' flashcards · '+esc(String(p.quizAttempts||0))+' recent quizzes · '+quiz+'</p>'
        +'<p><strong>Focus time:</strong> '+esc(focus)+' · <strong>Last saved:</strong> '+esc(last)+'</p></div>';
      profileBox.dataset.loaded='true';
    });return;
  }
  if(a==='member-role'){
    var roleUser=b.dataset.user,grant=b.dataset.creator==='true';
    if(!roleUser)return;
    if(!window.confirm((grant?'Grant creator access to ':'Remove creator access from ')+roleUser+'? The member will need to log in again.'))return;
    b.disabled=true;
    acctCall({action:'setMemberCreator',username:roleUser,creator:grant}).then(function(r){
      if(r.ok){setStatus(grant?'Creator access granted to '+roleUser+'.':'Creator access removed from '+roleUser+'.','ok');loadMembers()}
      else{b.disabled=false;setStatus(r.data.error||'Could not update creator access.','err')}
    });return;
  }
  if(a==='member-delete'){
    var deleteUser=b.dataset.user;
    if(!deleteUser||!window.confirm('Permanently delete '+deleteUser+' and all synced study data? This cannot be undone. Local copies already stored in the member’s browsers will remain on those devices.'))return;
    var typed=window.prompt('Type the username '+deleteUser+' to confirm permanent deletion.');
    if(typed===null)return;
    if(typed.trim().toLowerCase()!==deleteUser){setStatus('Username did not match. The account was not deleted.','err');return}
    b.disabled=true;
    acctCall({action:'deleteMember',username:deleteUser}).then(function(r){
      if(r.ok){setStatus('Account '+deleteUser+' and its synced data were deleted.','ok');loadMembers()}
      else{b.disabled=false;setStatus(r.data.error||'Could not delete the account.','err')}
    });return;
  }
  if(a==='save'){doSave();return}
  if(a==='discard'){CS.draft=cloneC(CS.data);CS.dirty=false;renderAllContent();creatorEditorView();toast('Changes discarded');return}
  if(a==='add'){
    var tpl={notices:{id:newId(),type:'general',aud:'all',title:'',date:todayStr(),until:'',url:'',pin:false},countdown:{id:newId(),title:'',date:''},contacts:{id:newId(),name:'',role:'',phone:'',email:''},updates:{id:newId(),version:'',type:'new',date:todayStr(),title:'',notes:''}};
    CS.draft[k].unshift(tpl[k]);markDirty();renderAllContent();creatorEditorView(true);setStatus('Unsaved changes','warn');return;
  }
  if(a==='del'){CS.draft[k].splice(i,1);markDirty();renderAllContent();creatorEditorView(true);setStatus('Unsaved changes','warn');return}
  if(a==='fadd'){if(CS.draft.featured.length<12)CS.draft.featured.push(b.dataset.id);markDirty();renderAllContent();creatorEditorView(true);setStatus('Unsaved changes','warn');return}
  if(a==='fdel'){CS.draft.featured.splice(i,1);markDirty();renderAllContent();creatorEditorView(true);setStatus('Unsaved changes','warn');return}
  if(a==='fup'||a==='fdown'){
    var j=a==='fup'?i-1:i+1,f=CS.draft.featured;
    if(j>=0&&j<f.length){var tmp=f[i];f[i]=f[j];f[j]=tmp;markDirty();renderAllContent();creatorEditorView(true);setStatus('Unsaved changes','warn')}return;
  }
}
function loadMembers(){
  if(!isOwnerCreator())return;
  var el=$('crMembersList');if(el)el.innerHTML='<p class="section-note">Loading members…</p>';
  acctCall({action:'listMembers'}).then(function(r){
    var box=$('crMembersList');if(!box)return;
    if(!r.ok){box.innerHTML='<p class="cr-status err">'+esc(r.data.error||'Could not load members.')+'</p>';return}
    var members=r.data.members||[];
    box.innerHTML=members.length?members.map(function(m,index){
      var username=esc(m.username),owner=!!m.isOwner,creator=m.role==='creator';
      var actions='<button type="button" class="btn btn-outline btn-sm" data-cr="member-profile" data-user="'+username+'" data-index="'+index+'" aria-controls="crMemberProfile'+index+'" aria-expanded="false"><i class="fa-solid fa-id-card" aria-hidden="true"></i> View profile</button>';
      if(!owner){
        actions+='<button type="button" class="btn btn-outline btn-sm" data-cr="member-role" data-user="'+username+'" data-creator="'+(!creator)+'"><i class="fa-solid '+(creator?'fa-user-minus':'fa-user-shield')+'" aria-hidden="true"></i> '+(creator?'Remove creator':'Grant creator')+'</button>'
          +'<button type="button" class="btn btn-outline btn-sm" data-cr="member-reset" data-user="'+username+'"><i class="fa-solid fa-key" aria-hidden="true"></i> Reset password</button>'
          +'<button type="button" class="btn btn-danger btn-sm" data-cr="member-delete" data-user="'+username+'"><i class="fa-solid fa-trash" aria-hidden="true"></i> Delete account</button>';
      }
      return '<div class="ed-line member-admin-row"><div class="notice-main"><span class="notice-title">'+username+'</span><div class="notice-meta">'+esc(m.role)+' · joined '+esc(m.created?new Date(m.created).toLocaleDateString():'date unavailable')+(owner?' · protected owner account':'')+(m.classAccount?' · class account':'')+'</div><div id="crMemberProfile'+index+'" hidden></div></div><div class="member-admin-actions">'+actions+'</div></div>';
    }).join(''):'<p class="section-note">No accounts found.</p>';
  });
  loadResetRequests();
}
function loadResetRequests(){if(!isOwnerCreator())return;var box=$('crResetRequests');if(box)box.innerHTML='<p class="section-note">Loading password-help requests…</p>';acctCall({action:'listPasswordResetRequests'}).then(function(r){var el=$('crResetRequests');if(!el)return;if(!r.ok){el.innerHTML='<p class="cr-status err">'+esc(r.data.error||'Could not load password-help requests.')+'</p>';return}var requests=r.data.requests||[];el.innerHTML='<h4>Password-help requests</h4>'+ (requests.length?requests.map(function(q){return '<div class="ed-line"><div class="notice-main"><span class="notice-title">'+esc(q.username)+'</span><div class="notice-meta">Requested '+esc(q.created?new Date(q.created).toLocaleString():'recently')+'</div></div><button type="button" class="btn btn-outline btn-sm" data-cr="member-reset" data-user="'+esc(q.username)+'">Reset password</button><button type="button" class="btn btn-ghost btn-sm" data-cr="reset-request-resolve" data-id="'+esc(q.id)+'">Reviewed</button></div>'}).join(''):'<p class="section-note">No pending password-help requests.</p>');});}
function exitCreator(){
  if(CS.dirty&&!window.confirm('Exit creator mode and discard unsaved changes?'))return;
  CS.creator=false;CS.draft=null;CS.dirty=false;hideCreator();renderAllContent();
}
$('creatorLogin').addEventListener('click',openCreatorPanel);
$('noticeEdit').addEventListener('click',function(){CS.panel='notices';creatorEditorView()});
$('noticeExit').addEventListener('click',exitCreator);
$('noticeMore').addEventListener('click',function(){CS.showAll=!CS.showAll;renderNoticeBoard()});
document.addEventListener('keydown',function(e){if(e.key==='Escape'&&creatorBack&&creatorBack.classList.contains('show'))requestClose()});
/* ===== Accounts: log in on any device, sync study data, guest mode, creator access ===== */
var SYNC_KEYS=['lfhs.tasks','lfhs.progress','lfhs.saved','lfhs.recent','lfhs.recentSearch','lfhs.class','lfhs.theme','lfhs.palette','lfhs.focusStats','lfhs.flashcards','lfhs.quizHistory','lfhs.mockExams','lfhs.aiSaved','lfhs.updSeen','lfhs.ict.done','lfhs.ict.steps','lfhs.cr.ask','lfhs.chapters','lfhs.mistakes','lfhs.pdfPages'];
var AC={token:null,username:null,role:null,isOwner:false,classAccount:false,timer:null,pending:false,last:'',statusIssue:'',syncVersion:0};
function acctCall(body,keepalive){
  var h={'Content-Type':'application/json'};if(AC.token)h.Authorization='Bearer '+AC.token;
  var payload=JSON.stringify(body);
  var allowKeepalive=!!keepalive&&payload.length<=60000;
  return fetch('/api/account',{method:'POST',headers:h,body:payload,cache:'no-store',credentials:'same-origin',keepalive:allowKeepalive})
    .then(function(r){return r.json().catch(function(){return {}}).then(function(d){return {ok:r.ok,status:r.status,data:d}})})
    .catch(function(){return {ok:false,status:0,data:{}}});
}
function localData(){var d={};SYNC_KEYS.forEach(function(k){var v=store.getRaw(k,null);if(v!==null){try{d[k.slice(5)]=JSON.parse(v)}catch(e){}}});return d}
function applyRemote(d){
  SYNC_KEYS.forEach(function(k){var n=k.slice(5);if(d&&d[n]!==undefined){try{localStorage.setItem(k,JSON.stringify(d[n]))}catch(e){}if(store.clearCache)store.clearCache(k)}});
  if(typeof gxLoad==='function'){if(typeof ictDone!=='undefined')ictDone=gxLoad('lfhs.ict.done');if(typeof ictSteps!=='undefined')ictSteps=gxLoad('lfhs.ict.steps');if(typeof crAsked!=='undefined')crAsked=gxLoad('lfhs.cr.ask')}
}
function hasLocal(){return SYNC_KEYS.some(function(k){return store.getRaw(k,null)!==null})}
function clearSyncLocal(){SYNC_KEYS.forEach(function(k){store.remove(k)});store.remove('lfhs.mockActive');store.remove('lfhs.syncBase');store.remove('lfhs.syncDirty');store.remove('lfhs.syncRev')}
/* Three-way merge: "base" is the last copy both sides agreed on, so additions AND deletions from either side survive. */
function syncSame(a,b){return JSON.stringify(a)===JSON.stringify(b)}
function syncObj(v){return !!v&&typeof v==='object'&&!Array.isArray(v)}
function syncItemKey(x){return x&&typeof x==='object'?String(x.id||x.q||JSON.stringify(x)):String(x)}
function syncMerge(base,local,remote){
  if(syncSame(local,base))return remote===undefined?local:remote;
  if(syncSame(remote,base)||remote===undefined)return local;
  if(local===undefined)return remote;
  if(Array.isArray(local)&&Array.isArray(remote)){
    var b=new Map(),l=new Map(),out=new Map();
    (Array.isArray(base)?base:[]).forEach(function(x){b.set(syncItemKey(x),x)});
    local.forEach(function(x){l.set(syncItemKey(x),x)});
    remote.forEach(function(x){var k=syncItemKey(x);if(!(b.has(k)&&!l.has(k)))out.set(k,x)});
    local.forEach(function(x){var k=syncItemKey(x);if(!b.has(k)||!syncSame(b.get(k),x))out.set(k,x)});
    return Array.from(out.values());
  }
  if(syncObj(local)&&syncObj(remote)){
    var res={},bo=syncObj(base)?base:{};
    Object.keys(Object.assign({},remote,local)).forEach(function(k){
      var v;
      if(!(k in local))v=(k in bo)?undefined:remote[k];
      else if(!(k in remote))v=(k in bo)&&syncSame(local[k],bo[k])?undefined:local[k];
      else v=syncMerge(bo[k],local[k],remote[k]);
      if(v!==undefined)res[k]=v;
    });
    return res;
  }
  return local;
}
function setSession(s){AC.token=s.token;AC.username=s.username;AC.role=s.role;AC.isOwner=s.isOwner===true;AC.classAccount=s.classAccount===true;store.set('lfhs.session',{token:s.token,username:s.username,role:s.role,classAccount:AC.classAccount});updateAccountLabel();applyRole()}
function clearSession(){AC.token=null;AC.username=null;AC.role=null;AC.isOwner=false;AC.classAccount=false;store.remove('lfhs.session');updateAccountLabel();applyRole()}
function setSyncNote(msg){
  AC.last=msg;
  if(/not saved|could not|failed|unable to|not connected/i.test(msg))AC.statusIssue=msg;
  else if(/saving|all changes saved|merged and saved|signed in|synced|loaded/i.test(msg))AC.statusIssue='';
  var el=$('accSync');if(el)el.textContent=msg;updateStorageCopy();
}
function syncStatusText(){
  if(!navigator.onLine)return AC.token&&AC.username?'Offline · local changes will sync when you reconnect.':'Offline · changes are saved on this device.';
  if(AC.statusIssue)return esc(AC.statusIssue);
  if(AC.token&&AC.username){
    return AC.pending
      ? 'Saved locally · Syncing to @'+esc(AC.username)+'…'
      : 'Synced to your LFHS account (@'+esc(AC.username)+').';
  }
  return 'Saved on this device only. <button type="button" class="linkbtn" data-open-login>Log in</button> to sync across devices.';
}
function updateStorageCopy(){
  var t=syncStatusText();
  var dash=$('dashStorageStatus');if(dash)dash.innerHTML=t;
  var planner=$('plannerSyncNote')||document.querySelector('#tab-planner .section-header .page-sub');
  var saved=$('savedSyncNote')||document.querySelector('#tab-saved .section-header .page-sub');
  var progressSub=$('progressSub');
  if(planner)planner.innerHTML=t;
  if(saved)saved.innerHTML=t;
  if(progressSub&&progressSub.textContent){
    if(/in progress\./.test(progressSub.textContent)){
      progressSub.textContent=progressSub.textContent.replace(/in progress\..*$/,'in progress. '+(AC.token?(AC.pending?'Cloud sync is pending; your local progress is preserved.':'Syncs to your account (@'+AC.username+') when saved.'):'Saved on this device only.'));
    }
  }
}
function updateAccountLabel(){
  var l=$('accountLabel');if(!l)return;
  l.textContent=AC.token?AC.username:'Guest';
  $('accountBtn').setAttribute('aria-label',AC.token?'Account: '+AC.username:'Guest. Log in or create an account');
  updateStorageCopy();
}
function applyRole(){
  var card=$('creatorCard');if(card)card.hidden=AC.role!=='creator';
  if(AC.role==='creator'){CS.creator=true;if(!CS.draft&&CS.loaded&&!CS.stale)CS.draft=cloneC(CS.data)}
  else{CS.creator=false;CS.draft=null;CS.dirty=false}
  renderAllContent();
}

/* ---- sync: save every change to the account, a moment after the last change ---- */
store.set=(function(orig){return function(k,v){orig.call(store,k,v);if(AC.token&&SYNC_KEYS.indexOf(k)!==-1)scheduleSync()}})(store.set);
function scheduleSync(){AC.syncVersion++;AC.pending=true;store.set('lfhs.syncDirty',AC.username);setSyncNote('Saving...');clearTimeout(AC.timer);AC.timer=setTimeout(pushSync,1200)}
function retrySync(ms){clearTimeout(AC.timer);AC.timer=setTimeout(pushSync,ms)}
function pushSync(keepalive){
  clearTimeout(AC.timer);AC.timer=null;if(!AC.token)return Promise.resolve();
  if(AC.holding){retrySync(800);return Promise.resolve()}
  if(AC.needsReconcile)return reconcileSync();
  var tokenAtSend=AC.token,versionAtSend=AC.syncVersion,sent=localData();
  return acctCall({action:'save',data:sent,baseRev:store.get('lfhs.syncRev',undefined)},keepalive===true).then(function(r){
    if(AC.token!==tokenAtSend)return;
    if(r.status===409){AC.needsReconcile=true;return reconcileSync()}
    if(r.status===401){setSyncNote('Session ended');clearSession();showIntro();openAccount('Your session ended. Log in again to keep syncing.');return}
    if(r.ok){store.set('lfhs.syncBase',sent);if(r.data&&typeof r.data.rev==='number')store.set('lfhs.syncRev',r.data.rev)}
    if(r.ok&&AC.syncVersion===versionAtSend){AC.pending=false;store.remove('lfhs.syncDirty');setSyncNote('All changes saved')}
    else{
      AC.pending=true;
      if(!r.ok)AC.needsReconcile=true; /* the cloud may move on before the retry, so merge first */
      if(!r.ok)setSyncNote('Not saved yet — your changes remain on this device. Retrying…');
      if(!AC.timer)retrySync(r.ok?1200:5000);
    }
  });
}
/* Pull the cloud copy. Changes made on this device that never uploaded are merged in, not overwritten. */
function reconcileSync(){
  if(AC.reconciling)return AC.reconciling;
  var tokenAtStart=AC.token;
  AC.reconciling=acctCall({action:'load'}).then(function(l){
    AC.reconciling=null;
    if(AC.token!==tokenAtStart)return;
    if(!l.ok){setSyncNote('Could not load synced data. Your local data remains on this device.');retrySync(5000);return}
    var remote=(l.data&&l.data.data)||{};
    if(l.data&&typeof l.data.rev==='number')store.set('lfhs.syncRev',l.data.rev);
    AC.needsReconcile=false;
    if(Object.keys(remote).length===0&&hasLocal())return pushSync();
    var before=JSON.stringify(localData());
    var dirty=store.get('lfhs.syncDirty',null)===AC.username;
    applyRemote(dirty?syncMerge(store.get('lfhs.syncBase',{}),localData(),remote):remote);
    var done;
    if(dirty){AC.pending=true;done=pushSync()}
    else{store.set('lfhs.syncBase',remote);setSyncNote('Account data synced');done=Promise.resolve()}
    return done.then(function(){
      var startup=AC.startup;AC.startup=false;
      if(!startup){if(JSON.stringify(localData())!==before)refreshAfterSync();return}
      try{
        if(JSON.stringify(localData())!==before&&!sessionStorage.getItem('lfhs.reloaded')){sessionStorage.setItem('lfhs.reloaded','1');location.reload()}
        else sessionStorage.removeItem('lfhs.reloaded');
      }catch(e){}
    });
  });
  return AC.reconciling;
}
window.addEventListener('online',function(){if(AC.pending&&AC.token)pushSync()});
document.addEventListener('keydown',function(e){if(e.key==='Escape'&&accBack&&accBack.classList.contains('show'))closeAccount()});
document.addEventListener('visibilitychange',function(){if(document.hidden&&AC.pending&&AC.token)pushSync(true)});

/* ---- account modal ---- */
var accBack=null,accLastFocused=null;
function openModal(html,label){
  if(!accBack||!accBack.classList.contains('show'))accLastFocused=document.activeElement;
  if(!accBack){
    accBack=document.createElement('div');accBack.className='modal-back';
    accBack.innerHTML='<div class="modal acc-modal" role="dialog" aria-modal="true"></div>';
    document.body.appendChild(accBack);
    accBack.addEventListener('click',function(e){if(e.target===accBack)closeAccount()});
    accBack.addEventListener('click',onAccClick);
    accBack.addEventListener('keydown',function(e){
      if(e.key==='Enter'&&e.target.dataset&&e.target.dataset.enter){e.preventDefault();var b=accBack.querySelector('[data-acc="'+e.target.dataset.enter+'"]');if(b)b.click()}
    });
    accBack.addEventListener('submit',function(e){
      var f=e.target&&e.target.closest&&e.target.closest('[data-acc-form]');if(!f)return;
      e.preventDefault();
      var btn=f.querySelector('[data-acc="'+f.dataset.accForm+'"]');if(btn&&!btn.disabled)btn.click();
    });
  }
  accBack.firstChild.innerHTML=html;accBack.firstChild.setAttribute('aria-label',label||'Account');
  if(window.LFHSA11y)window.LFHSA11y.bindDialogTrap(accBack.firstChild);
  accBack.classList.add('show');document.body.classList.add('modal-open');
  setTimeout(function(){var f=accBack.querySelector('input:not([type=checkbox]), button:not([disabled])');if(f&&f.focus)f.focus()},0);
}
function closeAccount(){
  if(!accBack||!accBack.classList.contains('show'))return;
  accBack.classList.remove('show');
  if(!document.querySelector('.modal-back.show, .pdf-modal-back.show'))document.body.classList.remove('modal-open');
  var lf=accLastFocused;accLastFocused=null;
  if(lf&&lf.isConnected&&lf.focus){try{lf.focus()}catch(e){}}
}
function accMsg(msg,kind){var el=$('accMsg');if(el){el.textContent=msg;el.className='acc-msg '+(kind||'')}}
function openAccount(msg){
  if(AC.token)return viewAccount(msg);
  viewAuth('login',msg);
}
function authBrand(){
  return '<div class="auth-brandline"><div class="auth-brandmark">LFHS</div><div><strong>LFHS Academic Hub</strong><span>Study smarter. Stay organized. Keep moving.</span></div></div>';
}
function authBottom(tab){
  if(tab==='login')return '<div class="auth-bottom"><p>Don\'t have an account? <button type="button" class="auth-link" data-acc="tab" data-t="signup">Sign up.</button></p><button type="button" class="auth-guest-link" data-acc="tab" data-t="guest"><i class="fa-solid fa-user-clock" aria-hidden="true"></i> Continue as guest</button><p class="auth-trust"><i class="fa-solid fa-circle-info" aria-hidden="true"></i><span>Guest data stays in this browser on this device. It is not synced to an account and may be lost if browser data is cleared or the device changes.</span></p></div>';
  if(tab==='signup')return '<div class="auth-bottom"><p>Already have an account? <button type="button" class="auth-link" data-acc="tab" data-t="login">Log in.</button></p><p class="auth-trust"><i class="fa-solid fa-cloud" aria-hidden="true"></i><span>Create an account to save supported study data with your account. Use a password you do not use elsewhere.</span></p></div>';
  if(tab==='guest')return '<div class="auth-bottom"><p>Changed your mind? <button type="button" class="auth-link" data-acc="tab" data-t="login">Back to log in</button></p></div>';
  if(tab==='forgot')return '<div class="auth-bottom"><p><button type="button" class="auth-link" data-acc="tab" data-t="login">Back to log in</button></p></div>';
  return '';
}
function viewAuth(tab,msg){
  var body='',title='Welcome back',subtitle='Log in to pick up where you left off.';
  if(tab==='login'){
    body='<form class="acc-form" data-acc-form="login" novalidate>'
      +'<div class="acc-field"><label for="accUser">Username</label><input id="accUser" autocomplete="username" autocapitalize="none" spellcheck="false" maxlength="20" placeholder="Your username"></div>'
      +'<div class="acc-field"><label for="accPass">Password</label><input id="accPass" type="password" autocomplete="current-password" placeholder="Your password"></div>'
      +'<div style="display:flex;justify-content:flex-end;margin:-.35rem 0 .65rem"><button type="button" class="auth-link" data-acc="tab" data-t="forgot">Forgot Password?</button></div>'
      +'<button class="btn btn-primary acc-submit" type="submit" data-acc="login"><i class="fa-solid fa-right-to-bracket" aria-hidden="true"></i> Log in</button>'
      +'<p class="acc-hint">Your account can keep supported study data available across devices.</p></form>';
  } else if(tab==='signup'){
    title='Create your account';subtitle='A few details, then your Academic Hub is ready.';
    body='<form class="acc-form" data-acc-form="signup" novalidate>'
      +'<div class="acc-field"><label for="accUser">Choose a username</label><input id="accUser" autocomplete="username" autocapitalize="none" spellcheck="false" maxlength="20" placeholder="e.g. ayesha.k"><span class="acc-help">3–20 characters: letters, numbers, dots or underscores.</span></div>'
      +'<div class="acc-field"><label for="accPass">Create a password</label><input id="accPass" type="password" autocomplete="new-password" maxlength="100" placeholder="At least 6 characters"><span class="acc-help">Choose a strong password you do not use on another site.</span></div>'
      +'<div class="acc-field"><label for="accPass2">Confirm password</label><input id="accPass2" type="password" autocomplete="new-password" maxlength="100" placeholder="Type it again"></div>'
      +'<label class="acc-classopt" for="accClass"><input type="checkbox" id="accClass"><span><strong>Class Account</strong><small>A shared login for a whole class. Change password and Log out are hidden; they sit in Settings, which needs this password to open.</small></span></label>'
      +'<button class="btn btn-primary acc-submit" type="submit" data-acc="signup"><i class="fa-solid fa-user-plus" aria-hidden="true"></i> Sign up</button></form>';
  } else if(tab==='guest'){
    title='Continue as guest';subtitle='You can explore without creating an account.';
    body='<div class="acc-warn" role="note"><i class="fa-solid fa-triangle-exclamation" aria-hidden="true"></i><div><strong>Guest data stays on this device</strong><p>Your tasks, progress and saved resources are stored only in this browser. They will not sync to other devices or an account. Clearing browser data, using private browsing, changing browsers or reinstalling may permanently remove them.</p></div></div>'
      +'<label class="acc-check"><input type="checkbox" id="accAck"> I understand that guest data is local-only and may be lost.</label>'
      +'<button class="btn btn-primary acc-submit" type="button" data-acc="guest" disabled id="accGuestBtn"><i class="fa-solid fa-arrow-right" aria-hidden="true"></i> Continue as guest</button>';
  } else if(tab==='forgot'){
    title='Forgot your password?';subtitle='Send a password-help request to the account administrator.';
    body='<form class="acc-form" data-acc-form="forgot" novalidate><p class="auth-title-note">Enter your account username. For privacy, the confirmation message is the same whether or not the username exists. An account administrator will review your request.</p>'
      +'<div class="acc-field"><label for="accResetUser">Username</label><input id="accResetUser" autocomplete="username" autocapitalize="none" spellcheck="false" maxlength="20" placeholder="Your account username"></div>'
      +'<button class="btn btn-primary acc-submit" type="submit" data-acc="forgot"><i class="fa-solid fa-paper-plane" aria-hidden="true"></i> Request password help</button></form>';
  }
  openModal(authBrand()+'<div class="acc-head"><div class="acc-ico"><i class="fa-solid '+(tab==='signup'?'fa-user-plus':tab==='guest'?'fa-user-clock':tab==='forgot'?'fa-life-ring':'fa-user-graduate')+'" aria-hidden="true"></i></div><div><h3>'+title+'</h3><p class="section-note">'+subtitle+'</p></div></div>'
    +(msg?'<p class="acc-msg" id="accMsg" role="status">'+esc(msg)+'</p>':'<p class="acc-msg" id="accMsg" role="status"></p>')+body+authBottom(tab)
    +'<div class="acc-foot"><button class="btn btn-ghost" type="button" data-acc="close">Close</button></div>','Account');
  if(tab==='guest'){var cb=$('accAck');cb.addEventListener('change',function(){$('accGuestBtn').disabled=!cb.checked})}
}
function acctStats(){
  function arr(k){var v=store.get(k,[]);return Array.isArray(v)?v:[]}
  var tasks=arr('lfhs.tasks'),saved=arr('lfhs.saved'),quiz=getQuizHistory(),cards=getFlashcardLibrary();
  var pr=store.get('lfhs.progress',{});var pv=pr&&typeof pr==='object'&&!Array.isArray(pr)?Object.keys(pr).map(function(k){return pr[k]}):[];
  var fs=store.get('lfhs.focusStats',{});
  var avg=quiz.length?Math.round(quiz.reduce(function(a,q){return a+(Number(q.score)/Math.max(1,Number(q.total)||1))*100},0)/quiz.length):null;
  return {cls:state.dashClass,tasks:tasks.length,doneTasks:tasks.filter(function(t){return t&&t.done}).length,saved:saved.length,tracked:pv.length,doneTopics:pv.filter(function(v){return v==='done'}).length,cards:cards.length,quizzes:quiz.length,avg:avg,mins:Math.max(0,Math.floor(Number(fs&&fs.minutes)||0))};
}
function fmtMins(m){return m>=60?Math.floor(m/60)+' hr'+(m%60?' '+(m%60)+' min':''):m+' min'}
function statsHtml(){
  var s=acctStats();
  function tile(v,l,wide){return '<div class="acc-stat'+(wide?' wide':'')+'"><b>'+v+'</b><span>'+l+'</span></div>'}
  return '<div class="acc-stats" role="group" aria-label="Study summary">'
    +tile('Class '+esc(s.cls),'Selected class')
    +tile(s.doneTasks+' / '+s.tasks,'Planner tasks done')
    +tile(s.doneTopics+' / '+s.tracked,'Topics completed')
    +tile(s.saved,'Saved resources')
    +tile(s.cards,'Flashcards')
    +tile(s.quizzes?s.avg+'%':'&ndash;','Quiz average ('+s.quizzes+')')
    +tile(fmtMins(s.mins),'Focus time',true)
    +'</div>';
}
function viewAccount(msg){
  var creator=AC.role==='creator';
  openModal('<div class="acc-head"><div class="acc-ico"><i class="fa-solid fa-user-graduate" aria-hidden="true"></i></div><div><h3>'+esc(AC.username)+'</h3><p class="section-note">'+(creator?'Creator account':AC.classAccount?'Class account':'Student account')+' &middot; <span id="accSync">'+esc(AC.last||'Synced')+'</span></p></div></div>'
    +'<p class="acc-msg" id="accMsg" role="status">'+(msg?esc(msg):'')+'</p>'
    +statsHtml()
    +(creator?'<button class="btn btn-primary acc-submit" type="button" data-acc="creator"><i class="fa-solid fa-sliders" aria-hidden="true"></i> Open creator panel</button>':'')
    +'<div class="acc-foot"><button class="btn btn-ghost" type="button" data-acc="close">Close</button><button class="btn btn-outline" type="button" data-acc="settings"><i class="fa-solid fa-gear" aria-hidden="true"></i> Settings'+(AC.classAccount?' <i class="fa-solid fa-lock" aria-hidden="true"></i>':'')+'</button></div>','Account');
}
function viewSettings(msg){
  openModal('<div class="acc-head"><div class="acc-ico"><i class="fa-solid fa-gear" aria-hidden="true"></i></div><div><h3>Settings</h3><p class="section-note">'+esc(AC.username)+(AC.classAccount?' &middot; class account':'')+'</p></div></div>'
    +'<p class="acc-msg" id="accMsg" role="status">'+(msg?esc(msg):'')+'</p>'
    +'<div class="acc-section"><h4>Change password</h4><div class="acc-field"><label for="accOld">Current password</label><input id="accOld" type="password" autocomplete="current-password"></div><div class="acc-field"><label for="accNew">New password</label><input id="accNew" type="password" autocomplete="new-password" maxlength="100"></div><button class="btn btn-outline acc-submit" type="button" data-acc="changepw">Update password</button></div>'
    +'<div class="acc-foot"><button class="btn btn-ghost" type="button" data-acc="back"><i class="fa-solid fa-arrow-left" aria-hidden="true"></i> Back</button><button class="btn btn-danger" type="button" data-acc="logout"><i class="fa-solid fa-right-from-bracket" aria-hidden="true"></i> Log out</button></div>','Account');
}
function viewSettingsLock(msg){
  openModal('<div class="acc-head"><div class="acc-ico"><i class="fa-solid fa-lock" aria-hidden="true"></i></div><div><h3>Settings are locked</h3><p class="section-note">'+esc(AC.username)+' &middot; class account</p></div></div>'
    +'<p class="acc-msg" id="accMsg" role="status">'+(msg?esc(msg):'')+'</p>'
    +'<div class="acc-locknote"><i class="fa-solid fa-circle-info" aria-hidden="true"></i><span>Enter this account\'s password to open Settings (change password and log out).</span></div>'
    +'<div class="acc-field"><label for="accUnlock">Password</label><input id="accUnlock" type="password" autocomplete="current-password" data-enter="unlock" placeholder="Class account password"></div>'
    +'<button class="btn btn-primary acc-submit" type="button" data-acc="unlock"><i class="fa-solid fa-unlock" aria-hidden="true"></i> Unlock settings</button>'
    +'<div class="acc-foot"><button class="btn btn-ghost" type="button" data-acc="back"><i class="fa-solid fa-arrow-left" aria-hidden="true"></i> Back</button></div>','Account');
  var f=$('accUnlock');if(f)setTimeout(function(){try{f.focus()}catch(e){}},50);
}
function onAccClick(e){
  var b=e.target.closest?e.target.closest('[data-acc]'):null;if(!b)return;
  var a=b.dataset.acc;
  if(a==='close'){closeAccount();return}
  if(a==='tab'){viewAuth(b.dataset.t);return}
  if(a==='login'){
    var u=($('accUser').value||'').trim(),p=$('accPass').value;
    if(!u||!p){accMsg('Enter your username and password.','err');return}
    b.disabled=true;accMsg('Checking...');
    acctCall({action:'login',username:u,password:p}).then(function(r){
      b.disabled=false;
      if(!r.ok){accMsg(r.data.error||(r.status===0?'No connection. Check your internet and try again.':'Could not log in.'),'err');return}
      afterSignIn(r.data);
    });return;
  }
  if(a==='signup'){
    var su=($('accUser').value||'').trim().toLowerCase(),sp=$('accPass').value,sp2=$('accPass2').value;
    if(sp!==sp2){accMsg('The two passwords do not match.','err');return}
    b.disabled=true;accMsg('Creating your account...');
    acctCall({action:'register',username:su,password:sp,classAccount:!!($('accClass')&&$('accClass').checked)}).then(function(r){
      b.disabled=false;
      if(!r.ok){accMsg(r.data.error||'Could not create the account.','err');return}
      afterSignIn(r.data);
    });return;
  }
  if(a==='forgot'){
    var resetUser=($('accResetUser').value||'').trim().toLowerCase();
    if(!/^[a-z0-9_.]{3,20}$/.test(resetUser)){accMsg('Enter a valid username (3–20 letters, numbers, dots or underscores).','err');return}
    b.disabled=true;accMsg('Sending your request…');
    acctCall({action:'requestPasswordReset',username:resetUser}).then(function(r){
      b.disabled=false;
      if(!r.ok){accMsg(r.data.error||'Could not send the request. Please try again later.','err');return}
      accMsg("The owner has received your request. Please wait for a response.",'ok');
      var form=$('accResetUser');if(form)form.value='';
      var submit=accBack&&accBack.querySelector('[data-acc="forgot"]');if(submit)submit.disabled=true;
    });return;
  }
  if(a==='guest'){
    if(!$('accAck')||!$('accAck').checked){accMsg('Please confirm that you understand guest data is stored only on this device.','err');return}
    store.setRaw('lfhs.guestAck','1');clearSession();closeAccount();dismissIntro();toast('Using guest mode on this device');return;
  }
  if(a==='settings'){if(AC.classAccount)viewSettingsLock();else viewSettings();return}
  if(a==='back'){viewAccount();return}
  if(a==='unlock'){
    var up=($('accUnlock')||{}).value;
    if(!up){accMsg('Enter the password.','err');return}
    b.disabled=true;accMsg('Checking...');
    acctCall({action:'verifyPassword',password:up}).then(function(r){
      b.disabled=false;
      if(r.ok){viewSettings();return}
      if(r.status===401){clearSession();viewAuth('login','Please log in again.');return}
      accMsg(r.data.error||(r.status===0?'No connection. Check your internet and try again.':'Could not check the password.'),'err');
      var f=$('accUnlock');if(f){f.value='';f.focus()}
    });return;
  }
  if(a==='logout'){
    if(!navigator.onLine&&!window.confirm('You are offline. Logging out will remove local study data on this device even though the server session cannot be closed yet. Log out anyway?'))return;
    if(AC.pending&&!window.confirm('Some changes are not saved yet. Log out anyway?'))return;
    acctCall({action:'logout',token:AC.token}).then(function(){clearSession();clearSyncLocal();location.reload()});return;
  }
  if(a==='changepw'){
    var o=$('accOld').value,n=$('accNew').value;
    if(!o||!n){accMsg('Fill in both passwords.','err');return}
    if(AC.pending){accMsg('Wait for your study data to finish syncing before changing your password.','err');return}
    acctCall({action:'changePassword',oldPassword:o,newPassword:n}).then(function(r){
      if(r.ok){
        if(r.data&&r.data.token){
          AC.token=r.data.token;
          store.set('lfhs.session',{token:AC.token,username:AC.username,role:AC.role,classAccount:AC.classAccount});
        }
        $('accOld').value='';$('accNew').value='';accMsg('Password updated.','ok')
      }
      else accMsg(r.data.error||'Could not update the password.','err');
    });return;
  }
  if(a==='creator'){closeAccount();openCreatorPanel();return}
}
function mergeGuestData(local,remote){
  local=local||{};remote=remote||{};
  var out={};
  var lTasks=Array.isArray(local.tasks)?local.tasks:[];
  var rTasks=Array.isArray(remote.tasks)?remote.tasks:[];
  var tMap={};
  rTasks.forEach(function(t){if(t&&t.id)tMap[t.id]=t});
  lTasks.forEach(function(t){if(t&&t.id&&!tMap[t.id])tMap[t.id]=t});
  out.tasks=Object.keys(tMap).map(function(k){return tMap[k]});
  var rank={'todo':1,'progress':2,'done':3};
  var lProg=(local.progress&&typeof local.progress==='object')?local.progress:{};
  var rProg=(remote.progress&&typeof remote.progress==='object')?remote.progress:{};
  var pOut=Object.assign({},rProg);
  Object.keys(lProg).forEach(function(k){
    if(!pOut[k]||(rank[lProg[k]]||0)>(rank[pOut[k]]||0)){pOut[k]=lProg[k];}
  });
  out.progress=pOut;
  var lSaved=Array.isArray(local.saved)?local.saved:[];
  var rSaved=Array.isArray(remote.saved)?remote.saved:[];
  var sSeen={};out.saved=[];
  rSaved.concat(lSaved).forEach(function(x){if(x&&!sSeen[x]){sSeen[x]=1;out.saved.push(x)}});
  out.recent=Array.isArray(remote.recent)&&remote.recent.length?remote.recent:(Array.isArray(local.recent)?local.recent:[]);
  out.recentSearch=Array.isArray(remote.recentSearch)&&remote.recentSearch.length?remote.recentSearch:(Array.isArray(local.recentSearch)?local.recentSearch:[]);
  out.class=remote.class||local.class||'10';
  out.theme=remote.theme||local.theme||'light';
  out.palette=remote.palette||local.palette||'ink';
  if(remote.focusStats||local.focusStats)out.focusStats=remote.focusStats||local.focusStats;
  var cards={};(Array.isArray(remote.flashcards)?remote.flashcards:[]).concat(Array.isArray(local.flashcards)?local.flashcards:[]).forEach(function(c){if(c&&c.id){var prev=cards[c.id];if(!prev||Number(c.updatedAt||c.lastReviewed||0)>=Number(prev.updatedAt||prev.lastReviewed||0))cards[c.id]=c}});
  out.flashcards=Object.keys(cards).map(function(k){return cards[k]}).sort(function(a,b){return Number(a.updatedAt||0)-Number(b.updatedAt||0)}).slice(-30);
  var quizzes={};(Array.isArray(remote.quizHistory)?remote.quizHistory:[]).concat(Array.isArray(local.quizHistory)?local.quizHistory:[]).forEach(function(q){if(q&&q.id){var prev=quizzes[q.id];if(!prev||Number(q.date||0)>=Number(prev.date||0))quizzes[q.id]=q}});
  out.quizHistory=Object.keys(quizzes).map(function(k){return quizzes[k]}).sort(function(a,b){return Number(a.date||0)-Number(b.date||0)}).slice(-5);
  var aiSeen={},aiAll=(Array.isArray(remote.aiSaved)?remote.aiSaved:[]).concat(Array.isArray(local.aiSaved)?local.aiSaved:[]);
  out.aiSaved=aiAll.filter(function(x){if(!x||!x.q)return false;var ak=String(x.id||x.q);if(aiSeen[ak])return false;aiSeen[ak]=1;return true}).slice(-30);
  var mxMap={};(Array.isArray(remote.mockExams)?remote.mockExams:[]).concat(Array.isArray(local.mockExams)?local.mockExams:[]).forEach(function(e){if(e&&e.id)mxMap[e.id]=e});
  out.mockExams=Object.keys(mxMap).map(function(k){return mxMap[k]}).sort(function(a,b){return Number(a.date||0)-Number(b.date||0)}).slice(-40);
  out['ict.done']=Object.assign({},remote['ict.done'],local['ict.done']);
  out['ict.steps']=Object.assign({},remote['ict.steps'],local['ict.steps']);
  out['cr.ask']=Object.assign({},remote['cr.ask'],local['cr.ask']);
  out.chapters=Object.assign({},local.chapters,remote.chapters);
  out.pdfPages=Object.assign({},remote.pdfPages,local.pdfPages);
  var mist={};(local.mistakes||[]).concat(remote.mistakes||[]).forEach(function(m){if(m&&m.id)mist[m.id]=m});
  out.mistakes=Object.keys(mist).map(function(k){return mist[k]}).slice(-100);
  var uSeen={};out.updSeen=(Array.isArray(remote.updSeen)?remote.updSeen:[]).concat(Array.isArray(local.updSeen)?local.updSeen:[]).filter(function(id){if(!id||uSeen[id])return false;uSeen[id]=1;return true}).slice(0,80);
  return out;
}
function refreshAfterSync(){
  var cls=store.get('lfhs.class',null);
  if(cls&&CLASSES.indexOf(cls)!==-1)state.dashClass=cls;
  var th=store.get('lfhs.theme',null);
  if(th)applyTheme(th);
  var pal=store.get('lfhs.palette',null);
  if(pal)applyPalette(pal);
  updateSavedCount();updatePlannerCount();updateAccountLabel();applyRole();route();
}
function afterSignIn(s){
  var migrateGuest=hasLocal();
  var localBefore=localData();
  setSession(s);dismissIntro();closeAccount();
  store.remove('lfhs.guestAck');
  AC.holding=true;AC.needsReconcile=false;
  acctCall({action:'load'}).then(function(l){
    AC.holding=false;
    if(!l.ok){AC.needsReconcile=true;store.set('lfhs.syncDirty',AC.username);setSyncNote('Signed in, but cloud data could not be loaded. Your device data is still here.');retrySync(5000);return}
    var remote=(l.data&&l.data.data)||{};
    if(migrateGuest){
      var merged=mergeGuestData(localBefore,remote);applyRemote(merged);
      return acctCall({action:'save',data:merged,baseRev:l.data.rev}).then(function(saved){
        if(saved.status===409){AC.needsReconcile=true;store.set('lfhs.syncDirty',AC.username);return reconcileSync()}
        if(saved.ok){if(saved.data&&typeof saved.data.rev==='number')store.set('lfhs.syncRev',saved.data.rev);AC.pending=false;store.set('lfhs.syncBase',merged);store.remove('lfhs.syncDirty');setSyncNote('Guest data merged and saved to your account');refreshAfterSync();toast('Signed in and synced')}
        else{AC.pending=true;setSyncNote('Guest data is on this device but cloud save failed. Keep this tab open and retry.');AC.timer=setTimeout(pushSync,3000);}
      });
    }
    if(Object.keys(remote).length===0&&hasLocal()){
      return pushSync().then(function(){if(!AC.pending){refreshAfterSync();toast('Signed in and synced')}else setSyncNote('Your local data is preserved; cloud save will retry.');});
    }
    applyRemote(remote);store.set('lfhs.syncBase',remote);if(typeof l.data.rev==='number')store.set('lfhs.syncRev',l.data.rev);
    refreshAfterSync();
    toast('Signed in as @'+(AC.username||'member'));
  });
}
function openCreatorPanel(){
  if(AC.role!=='creator'){openAccount('Creator access is issued by the owner. Sign in to your member account after they grant it.');return}
  CS.creator=true;if(!CS.draft&&CS.loaded&&!CS.stale)CS.draft=cloneC(CS.data);
  CS.panel='notices';creatorEditorView();
}

/* ---- start-up: restore the session and pull the latest data ---- */
function initAccount(){
  var s=store.get('lfhs.session',null);
  updateAccountLabel();applyRole();
  if(!s||!s.token)return;
  AC.needsReconcile=true;AC.startup=true;AC.token=s.token;AC.username=s.username;AC.role=s.role;AC.isOwner=false;AC.classAccount=s.classAccount===true;updateAccountLabel();applyRole();
  acctCall({action:'me'}).then(function(r){
    if(r.status===401){clearSession();showIntro();return}
    if(!r.ok){setSyncNote('Could not verify your account sync. Your local data remains on this device.');return}
    AC.username=r.data.username;AC.role=r.data.role;AC.isOwner=!!r.data.isOwner;AC.classAccount=r.data.classAccount===true;
    store.set('lfhs.session',{token:AC.token,username:AC.username,role:AC.role,classAccount:AC.classAccount});
    applyRole();updateAccountLabel();
    return reconcileSync();
  });
}

$('accountBtn').addEventListener('click',function(){openAccount()});
var INTRO={active:false,bound:false};
function siteInert(on){['.site-header','.app-container','.site-footer','.bottom-nav','.skip-link','#toTopBtn'].forEach(function(q){document.querySelectorAll(q).forEach(function(el){if(on)el.setAttribute('inert','');else el.removeAttribute('inert')})})}
function hasStoredSession(){var t=store.get('lfhs.session',null);return !!(t&&t.token)}
