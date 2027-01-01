/* ---- v20: PWA Service Worker & Offline Detection ---- */
var offlinePrepareBusy=false;
function announceOfflineStatus(message){
  var sr=$('offlineActionStatus');
  if(sr)sr.textContent=message;
}
function setOfflinePrepareLabel(label){
  document.querySelectorAll('[data-offline-label]').forEach(function(el){el.textContent=label});
}
function waitForOfflineWorker(worker){
  return new Promise(function(resolve,reject){
    if(!worker){reject(new Error('The offline service worker is unavailable.'));return}
    if(worker.state==='activated'){resolve(worker);return}
    var timer=setTimeout(function(){cleanup();reject(new Error('The offline service worker is taking too long to start.'))},15000);
    function cleanup(){clearTimeout(timer);worker.removeEventListener('statechange',onState)}
    function onState(){
      if(worker.state==='activated'){cleanup();resolve(worker)}
      else if(worker.state==='redundant'){cleanup();reject(new Error('The offline service worker could not start.'))}
    }
    worker.addEventListener('statechange',onState);
    onState();
  });
}
function postOfflineWorkerMessage(worker,type,timeoutMs){
  return new Promise(function(resolve,reject){
    if(!('MessageChannel' in window)){reject(new Error('This browser cannot check offline storage.'));return}
    var channel=new MessageChannel(),timer=setTimeout(function(){channel.port1.close();reject(new Error('The offline check timed out.'))},timeoutMs||20000);
    channel.port1.onmessage=function(event){clearTimeout(timer);channel.port1.close();resolve(event.data||{})};
    try{worker.postMessage({type:type},[channel.port2])}catch(err){clearTimeout(timer);channel.port1.close();reject(err)}
  });
}
var offlineProgressTimer=null,offlinePopupStarted=0,offlineProgressLastFocused=null;
function closeOfflineProgress(){
  if(offlineProgressTimer){clearInterval(offlineProgressTimer);offlineProgressTimer=null;}
  var overlay=$('offlineProgressOverlay');
  if(overlay)overlay.remove();
  var lf=offlineProgressLastFocused;offlineProgressLastFocused=null;
  if(lf&&lf.isConnected&&lf.focus){try{lf.focus()}catch(e){}}
}
function showOfflineProgress(){
  var existing=$('offlineProgressOverlay');
  if(!existing)offlineProgressLastFocused=document.activeElement;
  else existing.remove();
  var overlay=document.createElement('div');overlay.id='offlineProgressOverlay';overlay.className='offline-progress-overlay';overlay.setAttribute('role','dialog');overlay.setAttribute('aria-modal','true');overlay.setAttribute('aria-labelledby','offlineProgressTitle');overlay.tabIndex=-1;
  overlay.innerHTML='<div class="offline-progress-card"><button type="button" class="offline-progress-close" id="offlineProgressClose" aria-label="Hide offline progress window"><i class="fa-solid fa-xmark" aria-hidden="true"></i></button><div class="offline-progress-icon"><i class="fa-solid fa-cloud-arrow-down" aria-hidden="true"></i></div><h3 id="offlineProgressTitle">Preparing your offline space</h3><p class="offline-progress-copy">Saving the app shell on this device (continues in background if hidden). Some external resources, AI, sign-in, and syncing still need an internet connection.</p><div class="offline-progress-track" role="progressbar" aria-label="Saving app for offline use" aria-valuemin="0" aria-valuemax="100" aria-valuenow="4"><span id="offlineProgressFill"></span></div><div class="offline-progress-meta"><span id="offlineProgressStatus">Getting things ready…</span><strong id="offlineProgressPercent">4%</strong></div></div>';
  document.body.appendChild(overlay);
  var closeBtn=$('offlineProgressClose');
  if(closeBtn)closeBtn.addEventListener('click',closeOfflineProgress);
  if(window.LFHSA11y)window.LFHSA11y.bindDialogTrap(overlay);
  try{overlay.focus()}catch(e){}
  offlinePopupStarted=Date.now();var value=4;
  offlineProgressTimer=setInterval(function(){value=Math.min(92,value+Math.max(1,(92-value)*.09));var fill=$('offlineProgressFill'),pct=$('offlineProgressPercent'),track=overlay.querySelector('[role=progressbar]');if(fill)fill.style.width=value+'%';if(pct)pct.textContent=Math.round(value)+'%';if(track)track.setAttribute('aria-valuenow',String(Math.round(value)));},130);
}
function finishOfflineProgress(success,message){
  if(offlineProgressTimer){clearInterval(offlineProgressTimer);offlineProgressTimer=null;}
  var overlay=$('offlineProgressOverlay');if(!overlay)return;
  var elapsed=Date.now()-offlinePopupStarted,wait=Math.max(0,2000-elapsed);
  setTimeout(function(){var fill=$('offlineProgressFill'),pct=$('offlineProgressPercent'),status=$('offlineProgressStatus'),track=overlay.querySelector('[role=progressbar]');if(fill)fill.style.width=(success?100:0)+'%';if(pct)pct.textContent=success?'100%':'Retry';if(track)track.setAttribute('aria-valuenow',success?'100':'0');if(status)status.textContent=message;overlay.classList.add('is-finishing');setTimeout(closeOfflineProgress,success?500:900);},wait);
}
function prepareOfflineApp(){
  if(offlinePrepareBusy)return;
  if(!('serviceWorker' in navigator)||!window.isSecureContext){
    announceOfflineStatus('Offline preparation needs a supported browser on HTTPS or localhost.');
    toast('Offline preparation is unavailable here.');
    return;
  }
  if(!navigator.onLine){
    announceOfflineStatus('You are offline. Cached pages may open, but reconnect to prepare the full app shell.');
    toast('Reconnect to prepare the app for offline use.');
    return;
  }
  offlinePrepareBusy=true;
  showOfflineProgress();
  document.querySelectorAll('[data-offline-prepare]').forEach(function(button){button.disabled=true});
  setOfflinePrepareLabel('Preparing…');
  announceOfflineStatus('Saving the app shell on this device…');
  navigator.serviceWorker.register('/sw.js').then(function(reg){
    return waitForOfflineWorker(reg.installing||reg.waiting||reg.active);
  }).then(function(worker){return postOfflineWorkerMessage(worker,'PREPARE_OFFLINE')}).then(function(result){
    if(!result.ok)throw new Error(result.error||'The app shell could not be saved.');
    setOfflinePrepareLabel('Ready offline');
    announceOfflineStatus('The app shell is saved on this device. Some external resources, AI, sign-in, and syncing still need internet.');
    finishOfflineProgress(true,'Saved on this device. You’re ready to go offline.');
    toast('App shell saved for offline use on this device.');
  }).catch(function(err){
    console.warn('[Offline preparation]',err);
    setOfflinePrepareLabel('Prepare for offline');
    announceOfflineStatus('Could not save the app shell. Stay online and try again.');
    finishOfflineProgress(false,'Could not save everything. Reconnect and try again.');
    toast('Could not prepare offline use. Please try again online.');
  }).then(function(){
    offlinePrepareBusy=false;
    document.querySelectorAll('[data-offline-prepare]').forEach(function(button){button.disabled=false});
  });
}
function initServiceWorker(){
  if('serviceWorker' in navigator && window.location.protocol.startsWith('http')){
    navigator.serviceWorker.register('/sw.js').catch(function(err){
      console.warn('[SW Registration]', err);
    });
    navigator.serviceWorker.ready.then(function(reg){
      if(!reg.active)return null;
      return postOfflineWorkerMessage(reg.active,'CHECK_OFFLINE',3500);
    }).then(function(result){
      if(result&&result.ok&&result.ready&&!offlinePrepareBusy){
        setOfflinePrepareLabel('Ready offline');
        announceOfflineStatus('The app shell is saved on this device. Some external resources, AI, sign-in, and syncing still need internet.');
      }
    }).catch(function(){});
    document.querySelectorAll('[data-offline-prepare]').forEach(function(button){button.addEventListener('click',prepareOfflineApp)});
  }
  function updateOnlineStatus(){
    var isOff = !navigator.onLine;
    document.body.classList.toggle('is-offline', isOff);
    var banner = $('offlineBanner');
    if(banner) banner.style.display = isOff ? 'block' : 'none';
    if(typeof updateStorageCopy==='function')updateStorageCopy();
  }
  window.addEventListener('online', updateOnlineStatus);
  window.addEventListener('offline', updateOnlineStatus);
  updateOnlineStatus();
}


/* ---- v19b: fade sections in on scroll ---- */
function initReveals(){
  var items=document.querySelectorAll('.rv');
  if(!('IntersectionObserver' in window)){items.forEach(function(el){el.classList.add('in')});return}
  var io=new IntersectionObserver(function(entries){entries.forEach(function(en){if(en.isIntersecting){en.target.classList.add('in');io.unobserve(en.target)}})},{threshold:.12});
  items.forEach(function(el){io.observe(el)});
}

/* ---- In-App PDF Reader Modal & lfhs-4 Remote Catalog Sync ---- */
var PDFR={
  id:null,
  doc:null,
  loadingTask:null,
  engine:'pdfjs',
  zoomMode:'fit',
  scale:1,
  baseScale:1,
  page:1,
  total:0,
  io:null,
  ctl:null,
  libPromise:null,
  wraps:[],
  renderTasks:{},
  lastFocused:null,
  nativeTimer:null,
  jumpUntil:0,
  scrollRaf:0,
  seq:0
};

/* True only where the browser can show a PDF inside an <iframe> (desktop Chrome/Edge/Firefox, Safari on a Mac). Android Chrome and iOS
   cannot: the frame stays empty or shows a broken-page icon, so those devices always use the built-in LFHS reader (pdf.js). */
function canNativePdf(){return !isTouchReaderDevice()&&navigator.pdfViewerEnabled!==false}
/* The "Answer key" button of the reader. On phones it switches the reader to the key; the button then becomes "Question paper". */
function pdfSetKeyButton(btn,pair,back){
  if(!btn)return;
  var target=back||pair;
  btn.hidden=!target;btn.dataset.pairId=target?target.id:'';btn.dataset.mode=back?'back':'key';
  var ic=btn.querySelector('i'),lb=btn.querySelector('span'),name=back?'Question paper':'Answer key';
  if(ic)ic.className='fa-solid '+(back?'fa-file-lines':'fa-key');
  if(lb)lb.textContent=name;
  btn.title=back?'Back to the question paper':'Compare paired answer key';btn.setAttribute('aria-label',name);
}
function isTouchReaderDevice(){
  return (window.matchMedia&&matchMedia('(pointer: coarse)').matches)||/Android|iPhone|iPad|iPod/i.test(navigator.userAgent||'');
}

function fmtMb(bytes){
  return (bytes/(1024*1024)).toFixed(1)+' MB';
}

function ensurePdfJs(){
  if(window.pdfjsLib){
    if(!window.pdfjsLib.GlobalWorkerOptions.workerSrc){
      window.pdfjsLib.GlobalWorkerOptions.workerSrc='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
    }
    return Promise.resolve(window.pdfjsLib);
  }
  if(PDFR.libPromise)return PDFR.libPromise;
  PDFR.libPromise=new Promise(function(resolve,reject){
    var s=document.createElement('script');
    s.src='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js';
    s.async=true;
    s.onload=function(){
      if(window.pdfjsLib){
        window.pdfjsLib.GlobalWorkerOptions.workerSrc='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
        resolve(window.pdfjsLib);
      }else{
        PDFR.libPromise=null;
        reject(new Error('PDF engine did not initialize.'));
      }
    };
    s.onerror=function(){
      PDFR.libPromise=null;
      reject(new Error('Could not load the PDF reader script.'));
    };
    document.head.appendChild(s);
  });
  return PDFR.libPromise;
}

function pdfSetProgress(pct,text){
  var bar=$('pdfLoadBar'),meta=$('pdfLoadMeta');
  if(bar)bar.style.width=Math.max(4,Math.min(100,Math.round(pct)))+'%';
  if(meta&&text!=null)meta.textContent=text;
}

function pdfUnloadFrame(frame){
  if(!frame)return Promise.resolve();
  return new Promise(function(resolve){
    var finished=false,graceTimer=null,timeoutTimer=null;
    function finish(){
      if(finished)return;
      finished=true;
      if(graceTimer)clearTimeout(graceTimer);
      if(timeoutTimer)clearTimeout(timeoutTimer);
      frame.removeEventListener('load',onLoad);
      resolve();
    }
    function onLoad(){
      if(graceTimer)return;
      /* Give the browser a short turn after the blank document commits so its
         built-in PDF plugin has a chance to release the previous document. */
      graceTimer=setTimeout(finish,180);
    }
    frame.addEventListener('load',onLoad);
    timeoutTimer=setTimeout(finish,4000);
    try{frame.src='about:blank'}catch(e){finish()}
  });
}

function pdfCleanupDoc(){
  if(PDFR.ctl){try{PDFR.ctl.abort()}catch(e){}PDFR.ctl=null}
  if(PDFR.nativeTimer){clearTimeout(PDFR.nativeTimer);PDFR.nativeTimer=null}
  if(PDFR.io){PDFR.io.disconnect();PDFR.io=null}
  PDFR.jumpUntil=0;
  if(PDFR.scrollRaf){cancelAnimationFrame(PDFR.scrollRaf);PDFR.scrollRaf=0}

  /* Stop PDF.js work and wait for its cancellation to settle before opening
     another document. destroy() is asynchronous and must be awaited too;
     otherwise the old worker can overlap the next PDF's worker/rendering. */
  var pending=[];
  Object.keys(PDFR.renderTasks).forEach(function(k){
    var task=PDFR.renderTasks[k];
    try{task.cancel()}catch(e){}
    if(task&&task.promise)pending.push(Promise.resolve(task.promise).catch(function(){}));
  });
  PDFR.renderTasks={};
  var oldDoc=PDFR.doc;
  PDFR.doc=null;
  var oldTask=PDFR.loadingTask;
  PDFR.loadingTask=null;
  if(oldTask){
    try{pending.push(Promise.resolve(oldTask.destroy()).catch(function(){}))}
    catch(e){}
  }else if(oldDoc){
    try{pending.push(Promise.resolve(oldDoc.destroy()).catch(function(){}))}
    catch(e){}
  }

  PDFR.wraps=[];
  var st=$('pdfStage');
  if(st){
    st.querySelectorAll('canvas').forEach(function(canvas){
      canvas.width=0;
      canvas.height=0;
    });
    st.innerHTML='';
  }
  var fr=$('pdfFrame');
  var split=$('pdfSplitFrame');
  if(fr){fr.hidden=true;fr.onload=null}
  if(split){split.hidden=true;split.onload=null}
  var modal=$('pdfModal'),box=modal&&modal.querySelector('.pdf-modal');
  if(box)box.classList.remove('has-split');
  var splitOpen=$('pdfSplitOpen');
  if(splitOpen)splitOpen.href='#';

  pending.push(pdfUnloadFrame(fr),pdfUnloadFrame(split));
  return Promise.all(pending);
}

function pdfSyncHeaderButtons(r){
  var saved=isSaved(r.id);
  var saveBtn=$('pdfModalSave');
  if(saveBtn){
    saveBtn.dataset.save=r.id;
    saveBtn.className='rc-act star'+(saved?' on':'');
    saveBtn.setAttribute('aria-pressed',String(saved));
    var si=saveBtn.querySelector('i');
    if(si)si.className='fa-'+(saved?'solid':'regular')+' fa-star';
  }
  var progSlot=$('pdfModalProgSlot');
  if(progSlot)progSlot.innerHTML=progressBtnHTML(r.id,r.title);
  var planBtn=$('pdfModalPlan');
  if(planBtn)planBtn.dataset.plan=r.id;
  var engLbl=$('pdfModalEngineLbl');
  if(engLbl)engLbl.textContent=PDFR.engine==='native'?'LFHS reader':'Native viewer';
}

function pdfUpdateZoomUI(){
  var zv=$('pdfZoomVal');
  if(zv)zv.textContent=PDFR.zoomMode==='fit'?'Fit':Math.round(PDFR.scale*100)+'%';
}

function pdfEvictFarPages(activeIdx){
  var KEEP=3;
  for(var i=0;i<PDFR.wraps.length;i++){
    if(Math.abs(i-activeIdx)<=KEEP)continue;
    var w=PDFR.wraps[i];
    if(!w||w.dataset.rendered!=='1')continue;
    var num=i+1;
    if(PDFR.renderTasks[num]){try{PDFR.renderTasks[num].cancel()}catch(e){}delete PDFR.renderTasks[num]}
    var cv=w.querySelector('canvas');
    if(cv){cv.width=0;cv.height=0;cv.remove()}
    w.dataset.rendered='0';
    w.dataset.rendering='0';
  }
}

function pdfUpdatePageUI(p){
  PDFR.page=p;
  var inp=$('pdfPageInput'),tot=$('pdfPageTotal');
  if(inp&&document.activeElement!==inp)inp.value=p;
  if(inp)inp.max=Math.max(1,PDFR.total);
  if(tot)tot.textContent='/ '+Math.max(1,PDFR.total);
  var prev=$('pdfPrevBtn'),next=$('pdfNextBtn');
  if(prev)prev.disabled=p<=1;
  if(next)next.disabled=p>=PDFR.total;
  if(PDFR.wraps.length>12)pdfEvictFarPages(p-1);
}

function pdfSyncActivePageFromScroll(){
  if(!PDFR.doc||!PDFR.wraps.length)return;
  if(PDFR.jumpUntil&&Date.now()<PDFR.jumpUntil)return;
  var stage=$('pdfStage');if(!stage)return;
  if(stage.scrollTop<=4){if(PDFR.page!==1)pdfUpdatePageUI(1);return}
  var sr=stage.getBoundingClientRect();
  var targetY=sr.top+Math.min(sr.height*0.35,220);
  var best=0,bestDist=1e9;
  for(var i=0;i<PDFR.wraps.length;i++){
    var r=PDFR.wraps[i].getBoundingClientRect();
    if(r.top<=targetY&&r.bottom>=targetY){best=i;break}
    var mid=(r.top+r.bottom)/2;
    var d=Math.abs(mid-targetY);
    if(d<bestDist){bestDist=d;best=i}
  }
  var active=best+1;
  if(PDFR.page!==active)pdfUpdatePageUI(active);
}

function pdfJumpToPage(num){
  var target=Math.max(1,Math.min(PDFR.total||1,Math.floor(Number(num)||1)));
  var wrap=PDFR.wraps[target-1];
  if(wrap){
    PDFR.jumpUntil=Date.now()+750;
    pdfUpdatePageUI(target);
    var inp=$('pdfPageInput');if(inp)inp.value=target;
    pdfRenderPage(target-1);
    if(target<PDFR.wraps.length)pdfRenderPage(target);
    var calm=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    wrap.scrollIntoView({behavior:calm?'auto':'smooth',block:'start'});
  }
}

function pdfRenderPage(idx){
  var wrap=PDFR.wraps[idx];
  if(!wrap||wrap.dataset.rendered==='1'||wrap.dataset.rendering==='1'||!PDFR.doc)return;
  wrap.dataset.rendering='1';
  var num=idx+1;
  var mySeq=PDFR.seq;
  PDFR.doc.getPage(num).then(function(page){
    if(mySeq!==PDFR.seq||!wrap.isConnected)return;
    var stage=$('pdfStage');
    var availW=Math.max(260,(stage?stage.clientWidth:800)-32);
    var rawVp=page.getViewport({scale:1});
    var scale=PDFR.zoomMode==='fit'?Math.min(2.4,Math.max(0.45,availW/rawVp.width)):(PDFR.baseScale*PDFR.scale);
    var vp=page.getViewport({scale:scale});
    var dpr=Math.min(window.devicePixelRatio||1,2);
    wrap.style.width=Math.round(vp.width)+'px';
    wrap.style.height=Math.round(vp.height)+'px';
    var canvas=wrap.querySelector('canvas');
    if(!canvas){
      canvas=document.createElement('canvas');
      wrap.insertBefore(canvas,wrap.firstChild);
    }
    canvas.width=Math.max(1,Math.round(vp.width*dpr));
    canvas.height=Math.max(1,Math.round(vp.height*dpr));
    var ctx=canvas.getContext('2d');
    ctx.setTransform(dpr,0,0,dpr,0,0);
    if(PDFR.renderTasks[num]){try{PDFR.renderTasks[num].cancel()}catch(e){}}
    var task=page.render({canvasContext:ctx,viewport:vp});
    PDFR.renderTasks[num]=task;
    return task.promise.then(function(){
      if(mySeq!==PDFR.seq)return;
      delete PDFR.renderTasks[num];
      wrap.dataset.rendering='0';
      wrap.dataset.rendered='1';
    });
  }).catch(function(){
    if(wrap)wrap.dataset.rendering='0';
  });
}

function pdfLayoutPages(){
  if(!PDFR.doc)return;
  var mySeq=PDFR.seq;
  PDFR.doc.getPage(1).then(function(firstPage){
    if(mySeq!==PDFR.seq)return;
    var stage=$('pdfStage');if(!stage)return;
    var availW=Math.max(260,stage.clientWidth-32);
    var vp1=firstPage.getViewport({scale:1});
    PDFR.baseScale=Math.min(2.4,Math.max(0.45,availW/vp1.width));
    var curScale=PDFR.zoomMode==='fit'?PDFR.baseScale:(PDFR.baseScale*PDFR.scale);
    var estW=Math.round(vp1.width*curScale);
    var estH=Math.round(vp1.height*curScale);

    if(PDFR.io){PDFR.io.disconnect();PDFR.io=null}
    Object.keys(PDFR.renderTasks).forEach(function(k){try{PDFR.renderTasks[k].cancel()}catch(e){}});
    PDFR.renderTasks={};
    stage.innerHTML='';
    PDFR.wraps=[];
    var frag=document.createDocumentFragment();
    for(var i=1;i<=PDFR.total;i++){
      var w=document.createElement('div');
      w.className='pdf-page-wrap';
      w.dataset.page=String(i);
      w.style.width=estW+'px';
      w.style.height=estH+'px';
      var lbl=document.createElement('span');
      lbl.className='pdf-page-num';
      lbl.textContent=i+' / '+PDFR.total;
      w.appendChild(lbl);
      frag.appendChild(w);
      PDFR.wraps.push(w);
    }
    stage.appendChild(frag);
    pdfUpdateZoomUI();
    var initialPage=Math.min(PDFR.page||1,PDFR.total);
    pdfUpdatePageUI(initialPage);
    if(initialPage===1)stage.scrollTop=0;

    if('IntersectionObserver' in window){
      PDFR.io=new IntersectionObserver(function(entries){
        entries.forEach(function(en){
          if(en.isIntersecting){
            var idx=Number(en.target.dataset.page)-1;
            pdfRenderPage(idx);
          }
        });
      },{root:stage,rootMargin:'360px 0px',threshold:0.01});
      PDFR.wraps.forEach(function(el){PDFR.io.observe(el)});
    }else{
      for(var j=0;j<Math.min(10,PDFR.wraps.length);j++)pdfRenderPage(j);
    }
    pdfRenderPage(Math.max(0,initialPage-1));
    if(PDFR.page>1)pdfJumpToPage(PDFR.page);
  }).catch(function(){/* the document was closed while its first page was loading */});
}

function pdfFetchBytes(url,expectedBytes,ctl,onProgress){
  return fetch(url,{signal:ctl.signal,mode:'cors',credentials:'omit'}).then(function(res){
    if(!res.ok)throw new Error('HTTP '+res.status);
    var hdrLen=Number(res.headers.get('content-length'))||expectedBytes||0;
    if(!res.body||!res.body.getReader){
      return res.arrayBuffer().then(function(buf){
        onProgress(buf.byteLength,buf.byteLength);
        return new Uint8Array(buf);
      });
    }
    var reader=res.body.getReader();
    var chunks=[];var loaded=0;
    function pump(){
      return reader.read().then(function(step){
        if(step.done){
          var out=new Uint8Array(loaded);
          var off=0;
          chunks.forEach(function(c){out.set(c,off);off+=c.byteLength});
          onProgress(loaded,loaded);
          return out;
        }
        chunks.push(step.value);
        loaded+=step.value.byteLength;
        onProgress(loaded,hdrLen);
        return pump();
      });
    }
    return pump();
  });
}

function pdfRenderError(r,msg){
  var box=$('pdfLoading');if(!box)return;
  box.hidden=false;
  var lt=$('pdfLoadTitle'),lm=$('pdfLoadMeta'),bar=$('pdfLoadBar');
  if(lt)lt.textContent='Could not load inside reader';
  if(bar)bar.style.width='0%';
  if(lm){
    lm.innerHTML=esc(msg||'Check your internet connection and try again.')
      +'<div class="pdf-err-actions">'
      +'<button class="btn btn-primary btn-sm" type="button" id="pdfErrRetry"><i class="fa-solid fa-rotate" aria-hidden="true"></i> Retry</button>'
      +(PDFR.engine!=='native'&&canNativePdf()?'<button class="btn btn-outline btn-sm" type="button" id="pdfErrNative">Try browser viewer</button>':'')
      +(safeUrl(r.url)?'<a class="btn btn-ghost btn-sm" href="'+esc(safeUrl(r.url))+'" target="_blank" rel="noopener noreferrer">Open file <i class="fa-solid fa-arrow-up-right-from-square" aria-hidden="true"></i></a>':'')
      +'</div>';
    var rb=$('pdfErrRetry');if(rb)rb.addEventListener('click',function(){pdfLoadActive()});
    var nb=$('pdfErrNative');if(nb)nb.addEventListener('click',function(){PDFR.engine='native';pdfLoadActive()});
  }
}

function pdfLoadActive(){
  var r=BYID[PDFR.id];if(!r)return;
  if(PDFR.engine==='native'&&!canNativePdf())PDFR.engine='pdfjs';
  var mySeq=++PDFR.seq;
  pdfCleanupDoc().then(function(){
    if(mySeq!==PDFR.seq)return;
    pdfStartActiveLoad(r,mySeq);
  });
}

function pdfStartActiveLoad(r,mySeq){
  if(!r||mySeq!==PDFR.seq)return;
  pdfSyncHeaderButtons(r);
  var loading=$('pdfLoading'),stage=$('pdfStage'),frame=$('pdfFrame'),tools=$('pdfTools');
  var lt=$('pdfLoadTitle');if(lt)lt.textContent=r.title;
  if(PDFR.engine==='native'){
    if(tools)tools.hidden=true;
    if(stage)stage.hidden=true;
    if(frame){
      frame.hidden=false;
      if(loading)loading.hidden=false;
      pdfSetProgress(65,'Opening document stream…');
      var safe=safeUrl(r.url);
      if(!safe){pdfRenderError(r,'Invalid PDF URL.');return}
      frame.onload=function(){if(mySeq===PDFR.seq&&loading)loading.hidden=true};
      PDFR.nativeTimer=setTimeout(function(){if(mySeq===PDFR.seq&&loading)loading.hidden=true},1800);
      frame.src=safe+'#toolbar=1&navpanes=0&view=FitH'+(PDFR.startPage?'&page='+PDFR.startPage:'');PDFR.startPage=0;
    }
    return;
  }
  if(tools)tools.hidden=false;
  if(stage)stage.hidden=false;
  if(frame)frame.hidden=true;
  if(loading)loading.hidden=false;
  pdfSetProgress(8,'Preparing PDF reader…');

  var ctl=window.AbortController?new AbortController():{signal:undefined,abort:function(){}};
  PDFR.ctl=ctl;
  var safe=safeUrl(r.url);
  if(!safe){pdfRenderError(r,'Invalid PDF URL.');return}

  function mountDoc(doc){
    if(mySeq!==PDFR.seq){try{doc.destroy()}catch(e){}return}
    PDFR.doc=doc;
    PDFR.total=doc.numPages||r.pages||1;
    PDFR.page=Math.max(1,Math.min(PDFR.startPage||1,PDFR.total));PDFR.startPage=0;
    PDFR.zoomMode='fit';
    PDFR.scale=1;
    if(loading)loading.hidden=true;
    pdfLayoutPages();
  }
  function fallbackFetch(lib){
    if(mySeq!==PDFR.seq)return;
    pdfSetProgress(12,'Downloading PDF…');
    return pdfFetchBytes(safe,r.bytes||0,ctl,function(got,tot){
      if(mySeq!==PDFR.seq)return;
      if(tot>0){
        var pct=12+Math.min(82,(got/tot)*82);
        pdfSetProgress(pct,'Loading… '+Math.round((got/tot)*100)+'% ('+fmtMb(got)+' / '+fmtMb(tot)+')');
      }else{
        pdfSetProgress(50,'Loading… '+fmtMb(got));
      }
    }).then(function(bytes){
      if(mySeq!==PDFR.seq)return;
      pdfSetProgress(96,'Rendering pages…');
      var t=lib.getDocument({data:bytes,isEvalSupported:false});
      PDFR.loadingTask=t;
      return t.promise.then(mountDoc);
    });
  }

  ensurePdfJs().then(function(lib){
    if(mySeq!==PDFR.seq)return;
    pdfSetProgress(10,'Streaming PDF…');
    var task=lib.getDocument({url:safe,rangeChunkSize:65536,isEvalSupported:false,disableAutoFetch:true,withCredentials:false});
    PDFR.loadingTask=task;
    task.onProgress=function(p){
      if(mySeq!==PDFR.seq||!p)return;
      var tot=p.total||r.bytes||0;
      if(tot>0)pdfSetProgress(10+Math.min(84,(p.loaded/tot)*84),'Streaming… '+Math.round((p.loaded/tot)*100)+'% ('+fmtMb(p.loaded)+' / '+fmtMb(tot)+')');
      else pdfSetProgress(45,'Streaming… '+fmtMb(p.loaded||0));
    };
    return task.promise.then(mountDoc).catch(function(err){
      if(mySeq!==PDFR.seq||(err&&err.name==='AbortError'))return;
      PDFR.loadingTask=null;
      try{task.destroy()}catch(e){}
      return fallbackFetch(lib);
    });
  }).catch(function(err){
    if(mySeq!==PDFR.seq||(err&&err.name==='AbortError'))return;
    pdfRenderError(r,'Could not stream this PDF ('+(err&&err.message?err.message:'network error')+').');
  });
}

function findPairedAnswerKey(r){
  if(!r)return null;
  if(r.pairId&&BYID[r.pairId])return BYID[r.pairId];
  if(!r.isPdf||r.hasAnswerKey)return null;
  var cands=ALL.filter(function(x){
    return x.isPdf&&x.id!==r.id&&x.cls===r.cls&&x.subj===r.subj&&(!r.year||!x.year||x.year===r.year)&&(x.hasAnswerKey||x.types.indexOf('answers')!==-1);
  });
  return cands.length===1?cands[0]:null;
}

function openPdfViewer(id,page){
  var r=BYID[id];
  if(!r){toast('PDF resource not found.');return}
  var cleanUrl=safeUrl(r.url);
  if(!cleanUrl){toast('Invalid PDF link.');return}
  addRecent(r.id);
  if(state.tab==='home'){
    var recent=store.get('lfhs.recent',[]).map(function(rid){return BYID[rid]}).filter(Boolean).slice(0,4);
    if($('dashRecent'))$('dashRecent').innerHTML=recent.length?recent.map(miniRow).join(''):'<div class="task-empty">Nothing opened yet. Open a resource and it will show up here.</div>';
  }
  PDFR.id=r.id;
  PDFR.startPage=Math.max(0,Math.floor(Number(page)||0));
  if(!($('pdfModal')&&$('pdfModal').classList.contains('show')))PDFR.lastFocused=document.activeElement;
  var canNative=canNativePdf()&&window.innerWidth>900;
  PDFR.engine=(canNative&&r.bytes&&r.bytes>20*1024*1024)?'native':'pdfjs';
  var S=r.subj&&SUBJ[r.subj]?SUBJ[r.subj]:null;
  var ico=$('pdfModalIco');
  if(ico)ico.innerHTML='<i class="fa-solid '+(S?S.ic:'fa-file-pdf')+'" aria-hidden="true"></i>';
  $('pdfModalTitle').textContent=r.title;
  $('pdfModalSub').textContent=[clsLabel(r.cls),S?S.n:'',r.pages?(r.pages+' pages'):'',r.size||''].filter(Boolean).join(' \u00b7 ');
  var dl=$('pdfModalDl');if(dl){dl.href=cleanUrl;dl.setAttribute('download',r.file||'document.pdf')}
  var modal=$('pdfModal');
  var box=modal.querySelector('.pdf-modal');if(box)box.classList.remove('has-split');
  var spFrame=$('pdfSplitFrame');if(spFrame)pdfUnloadFrame(spFrame);
  var pair=findPairedAnswerKey(r);
  var back=PDFR.nextBack&&BYID[PDFR.nextBack]&&PDFR.nextBack!==r.id?BYID[PDFR.nextBack]:null;PDFR.nextBack='';
  pdfSetKeyButton($('pdfModalKey'),pair,back);
  var engBtn=$('pdfModalEngine');if(engBtn)engBtn.hidden=!canNativePdf();
  modal.classList.add('show');
  modal.setAttribute('aria-hidden','false');
  mxReaderSync();
  document.body.classList.add('modal-open');
  pdfLoadActive();
  setTimeout(function(){var c=$('pdfModalClose');if(c&&c.focus)c.focus()},0);
}

function closePdfModal(){
  var modal=$('pdfModal');if(!modal||!modal.classList.contains('show'))return;
  PDFR.seq++;
  pdfCleanupDoc();
  modal.classList.remove('show','is-full');
  var box=modal.querySelector('.pdf-modal');if(box)box.classList.remove('has-split');
  var spFrame=$('pdfSplitFrame');if(spFrame)pdfUnloadFrame(spFrame);
  modal.setAttribute('aria-hidden','true');
  var fullBtn=$('pdfModalFull');
  if(fullBtn)fullBtn.innerHTML='<i class="fa-solid fa-expand" aria-hidden="true"></i>';
  if(!document.querySelector('.modal-back.show, .pdf-modal-back.show'))document.body.classList.remove('modal-open');
  var lf=PDFR.lastFocused;PDFR.lastFocused=null;
  if(lf&&lf.isConnected&&lf.focus){try{lf.focus()}catch(e){}}
  PDFR.id=null;
  mxSync();
}

function initPdfReader(){
  var modal=$('pdfModal');if(!modal||modal.dataset.init)return;
  modal.dataset.init='1';
  $('pdfModalClose').addEventListener('click',closePdfModal);
  modal.addEventListener('click',function(e){if(e.target===modal)closePdfModal()});
  $('pdfModalFull').addEventListener('click',function(){
    var on=!modal.classList.contains('is-full');
    modal.classList.toggle('is-full',on);
    $('pdfModalFull').innerHTML='<i class="fa-solid '+(on?'fa-compress':'fa-expand')+'" aria-hidden="true"></i>';
    if(PDFR.engine==='pdfjs'&&PDFR.doc&&PDFR.zoomMode==='fit')setTimeout(pdfLayoutPages,60);
  });
  $('pdfModalAskAi').addEventListener('click',function(){
    var r=BYID[PDFR.id];if(!r)return;
    var subj=r.subj&&SUBJ[r.subj]?SUBJ[r.subj].n+' ':'';
    closePdfModal();
    if(typeof dismissIntro==='function')dismissIntro();
    askAiAbout('Help me study and summarize key points for '+clsLabel(r.cls)+' '+subj+': '+r.title);
  });
  var keyBtn=$('pdfModalKey');
  if(keyBtn){
    keyBtn.addEventListener('click',function(){
      var pair=BYID[keyBtn.dataset.pairId||''];if(!pair)return;
      if(!canNativePdf()){          // phones and tablets cannot show a PDF in a frame: switch the reader to the other document
        var toKey=keyBtn.dataset.mode!=='back';
        PDFR.nextBack=toKey?PDFR.id:'';
        openPdfViewer(pair.id);
        if(toKey)toast('Answer key opened. Tap the page icon at the top to go back to the question paper.');
        return;
      }
      var box=modal.querySelector('.pdf-modal'),spFrame=$('pdfSplitFrame'),spTitle=$('pdfSplitTitle'),spOpen=$('pdfSplitOpen');
      if(!box||!spFrame)return;
      var on=!box.classList.contains('has-split');
      box.classList.toggle('has-split',on);
      if(on){
        var u=safeUrl(pair.url);
        if(spTitle)spTitle.textContent=pair.title||'Answer key';
        if(spOpen)spOpen.href=u||'#';
        if(u)spFrame.src=u+'#toolbar=1&navpanes=0&view=FitH';
      }else{pdfUnloadFrame(spFrame);}
      if(PDFR.engine==='pdfjs'&&PDFR.doc&&PDFR.zoomMode==='fit')setTimeout(pdfLayoutPages,80);
    });
  }
  var spClose=$('pdfSplitClose');
  if(spClose){
    spClose.addEventListener('click',function(){
      var box=modal.querySelector('.pdf-modal'),spFrame=$('pdfSplitFrame');
      if(box)box.classList.remove('has-split');
      if(spFrame)pdfUnloadFrame(spFrame);
      if(PDFR.engine==='pdfjs'&&PDFR.doc&&PDFR.zoomMode==='fit')setTimeout(pdfLayoutPages,80);
    });
  }
  var flagBtn=$('pdfModalFlag');
  if(flagBtn){
    flagBtn.addEventListener('click',function(){
      var id=PDFR.id;if(!id)return;
      closePdfModal();
      openPdfReport(id);
    });
  }
  $('pdfModalEngine').addEventListener('click',function(){
    if(!canNativePdf())return;
    PDFR.engine=PDFR.engine==='native'?'pdfjs':'native';
    pdfLoadActive();
  });
  $('pdfPrevBtn').addEventListener('click',function(){pdfJumpToPage((PDFR.page||1)-1)});
  $('pdfNextBtn').addEventListener('click',function(){pdfJumpToPage((PDFR.page||1)+1)});
  $('pdfPageInput').addEventListener('change',function(){pdfJumpToPage(this.value)});
  var stageEl=$('pdfStage');
  if(stageEl){
    stageEl.addEventListener('scroll',function(){
      if(PDFR.scrollRaf)return;
      PDFR.scrollRaf=requestAnimationFrame(function(){
        PDFR.scrollRaf=0;
        pdfSyncActivePageFromScroll();
      });
    },{passive:true});
  }
  $('pdfZoomOut').addEventListener('click',function(){
    if(!PDFR.doc)return;
    if(PDFR.zoomMode==='fit'){PDFR.zoomMode='custom';PDFR.scale=0.85}
    else PDFR.scale=Math.max(0.6,Number((PDFR.scale-0.15).toFixed(2)));
    pdfLayoutPages();
  });
  $('pdfZoomIn').addEventListener('click',function(){
    if(!PDFR.doc)return;
    if(PDFR.zoomMode==='fit'){PDFR.zoomMode='custom';PDFR.scale=1.2}
    else PDFR.scale=Math.min(2.25,Number((PDFR.scale+0.15).toFixed(2)));
    pdfLayoutPages();
  });
  $('pdfZoomFit').addEventListener('click',function(){
    if(!PDFR.doc)return;
    PDFR.zoomMode='fit';PDFR.scale=1;
    pdfLayoutPages();
  });
  var resizeTimer=null;
  window.addEventListener('resize',function(){
    if(!modal.classList.contains('show')||PDFR.engine!=='pdfjs'||!PDFR.doc||PDFR.zoomMode!=='fit')return;
    clearTimeout(resizeTimer);
    resizeTimer=setTimeout(pdfLayoutPages,180);
  });
}

function sanitizeRemotePdf(item){
  if(!item||typeof item!=='object')return null;
  var id=String(item.id||'').trim();
  var title=String(item.title||'').trim();
  var cls=String(item.cls||'').trim();
  var url=safeUrl(item.url);
  if(!id||!/^[A-Za-z0-9_-]{1,60}$/.test(id)||!title||!/^(?:8|9|10|8-9|8-10)$/.test(cls)||!/^https:\/\//i.test(url))return null;
  var host='';
  try{host=new URL(url).hostname.toLowerCase()}catch(e){return null}
  if(['zephyie.github.io','scert.kerala.gov.in','www.scert.kerala.gov.in'].indexOf(host)===-1)return null;
  var cleanYear=item.year&&/^\d{4}(?:-\d{2,4})?$/.test(String(item.year).trim())?String(item.year).trim():'';
  var cleanTypes=normTypes(Array.isArray(item.types)?item.types:(item.type?[item.type]:[]));
  var cleanSubj=item.subj&&has(SUBJ,item.subj)?String(item.subj):'';
  var cleanSrc=item.src&&has(SRC,item.src)?String(item.src):'curated';
  return {
    id:id,isPdf:true,cls:cls,subj:cleanSubj,types:cleanTypes,
    year:cleanYear,medium:item.medium?String(item.medium):'English',
    src:cleanSrc,url:url,title:title,
    kind:item.kind?String(item.kind):'',desc:item.desc?String(item.desc):'',
    pages:isFinite(Number(item.pages))&&Number(item.pages)>0?Math.floor(Number(item.pages)):0,
    size:item.size?String(item.size):'',
    bytes:isFinite(Number(item.bytes))&&Number(item.bytes)>=0?Math.floor(Number(item.bytes)):0,
    cat:item.cat?String(item.cat):'',file:item.file?String(item.file):'',
    examType:item.examType&&has(EXAM_TYPE_LABEL,item.examType)?String(item.examType):'',
    hasAnswerKey:!!item.hasAnswerKey,
    pairId:item.pairId&&/^[A-Za-z0-9_-]{1,60}$/.test(String(item.pairId))?String(item.pairId):''
  };
}
function syncRemoteManifest(){
  try{
    var lastChk=Number(store.getRaw('lfhs.manifestAt','0'))||0;
    if(lastChk&&Date.now()-lastChk<10*60*1000)return;
  }catch(e){}
  fetch('https://zephyie.github.io/lfhs-4/manifest.json',{mode:'cors',cache:'default'})
    .then(function(r){if(!r.ok)return null;try{store.setRaw('lfhs.manifestAt',String(Date.now()))}catch(e){}return r.json()})
    .then(function(data){
      if(!data||!Array.isArray(data.resources))return;
      var remVer=Number(data.version)||0,locVer=Number(window.LFHS_CATALOG_VERSION)||1;
      var remGen=String(data.generated||''),locGen=String(window.LFHS_CATALOG_GENERATED||'');
      var allowOverwrite=(remVer>locVer)||(remVer===locVer&&!!locGen&&remGen>locGen);
      var changed=0,added=0;
      data.resources.forEach(function(raw){
        var item=sanitizeRemotePdf(raw);
        if(!item)return;
        if(!BYID[item.id]){
          add(item);
          added++;changed++;
        }else if(allowOverwrite){
          var ex=BYID[item.id];
          ['bytes','size','pages','title','desc','url','examType','hasAnswerKey','year','medium'].forEach(function(k){
            if(item[k]!=null&&ex[k]!==item[k]){ex[k]=item[k];changed++}
          });
          if(Array.isArray(item.types)&&JSON.stringify(ex.types)!==JSON.stringify(item.types)){
            ex.types=item.types;changed++;
          }
        }
      });
      if(changed){
        rebuildCanon();SEARCH_INDEX=null;syncSourceModeUI();
        if(added&&(location.hash||'').indexOf('#pdf/')===0&&(!$('pdfModal')||!$('pdfModal').classList.contains('show'))){
          route();return;
        }
        if(state.tab==='notes')renderNotes();
        else if(state.tab==='papers')renderPapers();
        else if(state.tab==='home')renderDashboard();
      }
    }).catch(function(){});
}


function initNotesPageIntro(){
  var moreBtn = $('notesSubMoreBtn');
  if(moreBtn){
    moreBtn.addEventListener('click', function(){
      var sub = $('notesPageSub');
      if(!sub) return;
      var exp = sub.classList.toggle('expanded');
      moreBtn.textContent = exp ? 'Less' : 'More';
      moreBtn.setAttribute('aria-expanded', exp ? 'true' : 'false');
    });
  }
  var infoBtn = $('notesInfoToggleBtn');
  if(infoBtn){
    infoBtn.addEventListener('click', function(){
      var tn = $('tab-notes');
      if(!tn) return;
      var open = tn.classList.toggle('show-info');
      infoBtn.classList.toggle('active', open);
      infoBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
  }
  var bc = $('notesBreadcrumb');
  if(bc){
    bc.addEventListener('click', function(e){
      if(window.innerWidth > 768) return;
      var a = e.target.closest('[data-filter-sec]');
      if(!a) return;
      e.preventDefault();
      var sec = a.dataset.filterSec;
      var subjList = subjectsFor(state.cls, state.sourceMode);
      var typeList = (state.sourceMode === 'pdfs') ? PDF_TYPE_KEYS : LINK_TYPE_KEYS;
      openResourceFilterSheet(state.cls, state.subj, state.type, subjList, typeList, sec);
    });
  }
}

initPdfReader();
initNotesSubNav();

function initPaperMobileFilters(){
  var btn = $('paperFilterCollapseBtn');
  var panel = $('paperMobileFilterPanel');
  var chevron = $('paperFilterChevron');
  if(btn && panel){
    btn.addEventListener('click', function(){
      var isHidden = panel.hidden;
      panel.hidden = !isHidden;
      btn.setAttribute('aria-expanded', isHidden ? 'true' : 'false');
      if(chevron) chevron.style.transform = isHidden ? 'rotate(180deg)' : 'none';
    });
  }
  var tSel = $('mobilePaperTypeSelect');
  if(tSel){
    tSel.addEventListener('change', function(){
      state.paperType = tSel.value;
      renderPapers();
    });
  }
  var sSel = $('mobilePaperSubjectSelect');
  if(sSel){
    sSel.addEventListener('change', function(){
      state.paperSubject = sSel.value;
      renderPapers();
    });
  }
  var ySel = $('mobilePaperYearSelect');
  if(ySel){
    ySel.addEventListener('change', function(){
      state.paperYear = ySel.value;
      renderPapers();
    });
  }
  var aSel = $('mobilePaperAnswersSelect');
  if(aSel){
    aSel.addEventListener('change', function(){
      state.paperAnswers = aSel.value;
      renderPapers();
    });
  }
  var rBtn = $('mobilePaperResetBtn');
  if(rBtn){
    rBtn.addEventListener('click', function(){
      state.paperType = 'all';
      state.paperSubject = 'all';
      state.paperYear = 'all';
      state.paperAnswers = 'all';
      renderPapers();
      toast('Filters reset');
    });
  }
}

initPaperMobileFilters();
initNotesPageIntro();
initFlashcards();
initFocusSound();
initVoiceInput();
initNoticeAudience();
initReadAloud();
initServiceWorker();

initReveals();
route();
onScrollToTop();
syncRemoteManifest();
