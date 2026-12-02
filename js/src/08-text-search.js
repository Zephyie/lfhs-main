/* ===== Search inside textbooks =====
   Shown at the top of the search results. Calls /api/textsearch, which finds passages in the textbook library (no AI used), and
   opens the PDF reader at the page that matched. Everything here is declared before the start-up calls in 09-pwa-reader.js run. */
var TS={shownFor:'',ctl:null};
function tsBox(){return $('textSearch')}
function textSearchReset(){
  var b=tsBox();if(!b)return;
  if(TS.ctl){try{TS.ctl.abort()}catch(e){}TS.ctl=null}
  TS.shownFor='';b.hidden=true;b.innerHTML='';
}
function textSearchRefresh(q){
  var b=tsBox();if(!b)return;
  q=String(q||'').trim();
  if(q.length<2){textSearchReset();return}
  if(TS.shownFor===q&&!b.hidden)return;
  if(TS.ctl){try{TS.ctl.abort()}catch(e){}TS.ctl=null}
  TS.shownFor=q;b.hidden=false;
  b.innerHTML='<button type="button" class="result ts-offer" data-ts-run style="--h:215;width:100%;text-align:left;cursor:pointer">'
    +'<span class="r-ic"><i class="fa-solid fa-book-open-reader" aria-hidden="true"></i></span>'
    +'<span class="r-main"><strong>Search inside Class '+esc(state.dashClass||'10')+' textbooks</strong>'
    +'<small>Find the pages that mention “'+esc(q.slice(0,40))+'”</small></span></button>'
    +'<div class="ts-out" aria-live="polite"></div>';
}
function textSearchNote(out,msg){out.innerHTML='<p class="ts-note">'+esc(msg)+'</p>'}
function textSearchRun(){
  var b=tsBox();if(!b||b.hidden)return;
  var q=TS.shownFor,out=b.querySelector('.ts-out');if(!out||!q)return;
  if(typeof navigator!=='undefined'&&navigator.onLine===false){textSearchNote(out,'Searching inside textbooks needs an internet connection.');return}
  var cls=state.dashClass||'10';
  textSearchNote(out,'Searching textbooks…');
  var ctl=('AbortController' in window)?new AbortController():null;TS.ctl=ctl;
  var timer=setTimeout(function(){if(ctl)ctl.abort()},9000);
  fetch('/api/textsearch?q='+encodeURIComponent(q)+'&cls='+encodeURIComponent(cls),ctl?{signal:ctl.signal}:{})
    .then(function(r){return r.json().then(function(j){return {ok:r.ok,status:r.status,j:j}})})
    .then(function(x){
      clearTimeout(timer);if(TS.shownFor!==q||TS.ctl!==ctl)return;TS.ctl=null;
      if(!x.ok){textSearchNote(out,x.status===429?'Too many searches just now. Please wait a minute and try again.':'Textbook search is not available right now. Please try again in a moment.');return}
      out.innerHTML=textSearchHtml(x.j.results||[],q,cls);
    })
    .catch(function(){clearTimeout(timer);if(TS.shownFor!==q)return;TS.ctl=null;textSearchNote(out,'Could not reach textbook search. Check your connection and try again.')});
}
function textSearchHtml(rows,q,cls){
  var shortQ=q.slice(0,40);
  if(!rows.length)return '<p class="ts-note">'+esc('No pages found for “'+shortQ+'” in Class '+cls+' textbooks. Try different words, or ask the AI assistant.')+'</p>';
  var words=q.split(/\s+/).filter(function(w){return w.length>=3}).map(function(w){return w.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')});
  var re=words.length?new RegExp('('+words.join('|')+')','gi'):null;
  return '<p class="ts-note">'+rows.length+' page'+(rows.length===1?'':'s')+' found in Class '+esc(cls)+' textbooks</p>'+rows.map(function(r){
    var res=BYID[r.id];var title=res?view(res).title:r.id;var S=SUBJ[r.subj]||null;
    var snip=re?String(r.snippet).split(re).map(function(p,i){return i%2?'<mark>'+esc(p)+'</mark>':esc(p)}).join(''):esc(r.snippet);
    var meta=['Page '+r.page,r.chapter,S?S.n:''].filter(Boolean).join(' · ');
    return '<button type="button" class="result ts-row" data-ts-id="'+esc(String(r.id))+'" data-ts-page="'+esc(String(r.page))+'" style="--h:'+(S?S.h:215)+';width:100%;text-align:left;cursor:pointer">'
      +'<span class="r-ic"><i class="fa-solid '+(S?S.ic:'fa-book-open')+'" aria-hidden="true"></i></span>'
      +'<span class="r-main"><strong>'+esc(title)+'</strong><small>'+esc(meta)+'</small><span class="ts-snip">'+snip+'</span></span></button>';
  }).join('');
}
document.addEventListener('click',function(e){
  var t=e.target&&e.target.closest?e.target.closest('[data-ts-run],[data-ts-id]'):null;if(!t)return;
  if(t.hasAttribute('data-ts-run')){textSearchRun();return}
  openPdfViewer(t.getAttribute('data-ts-id'),Number(t.getAttribute('data-ts-page'))||1);
});
