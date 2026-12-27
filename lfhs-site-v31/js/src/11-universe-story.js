/* Antigravity Universe tab: five short explainers with live figures, then the simulator opens by burning in.
   Facts follow NASA (gravity assists, black holes) and standard mechanics (inverse-square law, three-body problem).
   Styles: styles/universe.css. The simulator itself is antigravity.html?direct=1, shown in an overlay. */
function uvsTab(on){if(window.UVS)UVS.tab(on)}
var UVS=(function(){
  var RM=!!(window.matchMedia&&matchMedia('(prefers-reduced-motion:reduce)').matches);
  var figs=[],raf=0,inited=false,active=false,bg,bx,BW=0,BH=0;
  var btn,ov,clip,rough,ring,sparks,sx,ifr,ox=0,oy=0,run=false,closing=false,fsOn=false;
  function Q(s,r){return(r||document).querySelector(s)}
  function R(s){s=Math.sin(s*127.1+311.7)*43758.5453;return s-Math.floor(s)}
  var FONT='12px Inter, system-ui, sans-serif';

  /* ---------- canvas helpers ---------- */
  function fit(cv){
    var d=Math.min(1.5,window.devicePixelRatio||1),w=cv.clientWidth,h=cv.clientHeight;if(!w||!h)return null;
    if(cv.width!==Math.round(w*d)||cv.height!==Math.round(h*d)){cv.width=Math.round(w*d);cv.height=Math.round(h*d)}
    var c=cv.getContext('2d');c.setTransform(d,0,0,d,0,0);return{c:c,w:w,h:h};
  }
  function text(c,s,x,y,col,al){c.font=FONT;c.fillStyle=col||'#cfd8ee';c.textAlign=al||'left';c.fillText(s,x,y)}
  function dot(c,x,y,r,col){c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,6.2832);c.fill()}
  function line(c,pts,n,col,w){if(n<2)return;c.strokeStyle=col;c.lineWidth=w||1.2;c.lineJoin='round';c.beginPath();c.moveTo(pts[0][0],pts[0][1]);for(var i=1;i<n;i++)c.lineTo(pts[i][0],pts[i][1]);c.stroke()}

  /* ---------- physics used by the figures (computed once) ---------- */
  var orbitData,slingData,threeData;
  function orbits(){
    if(orbitData)return orbitData;
    orbitData=[.45,1,1.2].map(function(v){
      var x=0,y=-1,vx=v,vy=0,dt=.004,p=[[x,y,0]];
      for(var i=1;i<4000;i++){
        var r2=x*x+y*y,r=Math.sqrt(r2),a=-1/(r2*r);
        vx+=a*x*dt;vy+=a*y*dt;x+=vx*dt;y+=vy*dt;
        if(Math.sqrt(x*x+y*y)<.35)break;
        if(i%5===0)p.push([x,y,i*dt]);
      }
      return p;
    });
    return orbitData;
  }
  function sling(){
    if(slingData)return slingData;
    var px=0,py=-5,pvy=1,sx_=-6,sy_=-1.2,vx=1.2,vy=0,dt=.005,out=[];
    for(var i=0;i<=2000;i++){
      if(i%4===0)out.push({px:px,py:py,x:sx_,y:sy_,v:Math.hypot(vx,vy)});
      var rx=px-sx_,ry=py-sy_,d=Math.hypot(rx,ry)+.001,a=1/(d*d*d);
      vx+=a*rx*dt;vy+=a*ry*dt;sx_+=vx*dt;sy_+=vy*dt;py+=pvy*dt;
    }
    slingData=out;return out;
  }
  function three(){
    if(threeData)return threeData;
    var X0=[[-1.108,-.562],[1.284,.481],[-.176,.081]],V0=[[-.128,-.057],[.225,.064],[-.097,-.006]];
    function go(nudge){
      var x=X0.map(function(a){return a.slice()}),v=V0.map(function(a){return a.slice()}),dt=.002,out=[];
      x[0][0]+=nudge;
      function acc(){var a=[[0,0],[0,0],[0,0]];for(var i=0;i<3;i++)for(var j=0;j<3;j++)if(i!==j){var rx=x[j][0]-x[i][0],ry=x[j][1]-x[i][1],d=Math.sqrt(rx*rx+ry*ry+.0064),k=1/(d*d*d);a[i][0]+=rx*k;a[i][1]+=ry*k}return a}
      var a=acc();
      for(var s=0;s<=11000;s++){
        if(s%20===0)out.push(x.map(function(b){return b.slice()}));
        for(var i=0;i<3;i++){v[i][0]+=.5*dt*a[i][0];v[i][1]+=.5*dt*a[i][1];x[i][0]+=dt*v[i][0];x[i][1]+=dt*v[i][1]}
        a=acc();
        for(i=0;i<3;i++){v[i][0]+=.5*dt*a[i][0];v[i][1]+=.5*dt*a[i][1]}
      }
      return out;
    }
    threeData={A:go(0),B:go(.001)};return threeData;
  }

  /* ---------- the figures ---------- */
  function drawSolar(c,w,h,t){
    c.clearRect(0,0,w,h);var cx=w/2,cy=h/2,R0=Math.min(w,h)/2*.94,F=[.2,.33,.48,.66],col=['#9fb4d8','#e8c27a','#5b8dee','#d98c6a'];
    for(var i=0;i<F.length;i++){
      var r=F[i]*R0,th=t*1.3*Math.pow(.2/F[i],1.5)+i*1.7;
      c.strokeStyle='rgba(190,205,235,.16)';c.lineWidth=1;c.beginPath();c.arc(cx,cy,r,0,6.2832);c.stroke();
      c.strokeStyle=col[i];c.globalAlpha=.55;c.lineWidth=1.6;c.beginPath();c.arc(cx,cy,r,th-.55,th);c.stroke();c.globalAlpha=1;
      dot(c,cx+Math.cos(th)*r,cy+Math.sin(th)*r,3.4,col[i]);
    }
    dot(c,cx,cy,6,'#f5c451');
  }
  function drawInverse(c,w,h,t){
    c.clearRect(0,0,w,h);var u=w*.13,ax=w*.2,y=h*.46,L=3.4;
    var seq=[1,2,3,2],st=2.6,k=Math.floor(t/st)%4,prev=seq[(k+3)%4],f=Math.min(1,(t%st)/.8);f=f*f*(3-2*f);
    var d=prev+(seq[k]-prev)*f,tgt=seq[k];
    for(var i=1;i<=3;i++){c.strokeStyle='rgba(190,205,235,.25)';c.beginPath();c.moveTo(ax+i*u,y+18);c.lineTo(ax+i*u,y+26);c.stroke();text(c,String(i),ax+i*u,y+40,'#8d9ab8','center')}
    c.strokeStyle='rgba(190,205,235,.2)';c.beginPath();c.moveTo(ax,y+22);c.lineTo(ax+3*u,y+22);c.stroke();
    dot(c,ax,y,12,'#f5c451');var bx_=ax+d*u;dot(c,bx_,y,7,'#6aa9ff');
    var len=Math.max(5,70/(d*d));c.strokeStyle='#ff9a3c';c.fillStyle='#ff9a3c';c.lineWidth=2;
    c.beginPath();c.moveTo(bx_-10,y);c.lineTo(bx_-10-len,y);c.stroke();
    c.beginPath();c.moveTo(bx_-10-len,y);c.lineTo(bx_-10-len+7,y-4);c.lineTo(bx_-10-len+7,y+4);c.closePath();c.fill();
    var pull=tgt===1?'1':tgt===2?'1/4':'1/9';
    text(c,'Distance \u00d7'+tgt,12,h-34,'#cfd8ee');text(c,'Pull \u00d7'+pull,12,h-16,'#ff9a3c');
  }
  function drawOrbit(c,w,h,t){
    c.clearRect(0,0,w,h);var P=orbits(),u=h*.2,cx=w*.5,cy=h*.62,tt=(t%16)*.9,cols=['#e5736a','#e8eefc','#6aa9ff'],names=['too slow','circular orbit','faster'];
    dot(c,cx,cy,.35*u,'#3b6fd8');
    for(var i=0;i<3;i++){
      var p=P[i],n=0;while(n<p.length&&p[n][2]<=tt)n++;
      var pts=p.slice(0,n).map(function(q){return[cx+q[0]*u,cy-q[1]*u]});
      line(c,pts,pts.length,cols[i],1.5);
      if(pts.length)dot(c,pts[pts.length-1][0],pts[pts.length-1][1],3,cols[i]);
      c.fillStyle=cols[i];c.fillRect(12,14+i*16-4,12,2);text(c,names[i],30,14+i*16,'#cfd8ee');
    }
  }
  function drawSling(c,w,h,t){
    c.clearRect(0,0,w,h);var S=sling(),k=Math.min(w/17,h/14),tt=Math.min(10,t%12),i=Math.min(S.length-1,Math.floor(tt/.02)),cur=S[i];
    function X(x){return w/2+(x-1)*k}function Y(y){return h/2-(y+1)*k}
    c.strokeStyle='rgba(190,205,235,.2)';c.beginPath();c.moveTo(X(0),Y(-5));c.lineTo(X(0),Y(S[S.length-1].py));c.stroke();
    var pts=[];for(var j=0;j<=i;j++)pts.push([X(S[j].x),Y(S[j].y)]);
    line(c,pts,pts.length,'#ff9a3c',1.6);
    dot(c,X(cur.px),Y(cur.py),.5*k,'#3b6fd8');dot(c,X(cur.x),Y(cur.y),3.2,'#ffd2a1');
    text(c,'Spacecraft speed: '+cur.v.toFixed(1),12,18,'#ffd2a1');text(c,'(it entered at 1.2)',12,34,'#8d9ab8');
  }
  var holeP=null;
  function drawHole(c,w,h,t){
    c.clearRect(0,0,w,h);var cx=w/2,cy=h/2,R0=Math.min(w,h)/2,rh=.1*R0;
    if(!holeP){holeP=[];for(var i=0;i<150;i++)holeP.push({r:R0*(.16+.8*Math.pow(R(i+3),1.6)),a:R(i+90)*6.28,s:.7+R(i+40)*.6})}
    var last=holeP.last||t;holeP.last=t;var dt=Math.min(.05,Math.max(0,t-last));
    for(var j=0;j<holeP.length;j++){
      var p=holeP[j],om=1.5*Math.pow(.25*R0/p.r,1.5),a0=p.a;p.a+=om*dt;p.r-=dt*R0*(.012+.02*Math.pow(.16*R0/p.r,2));
      if(p.r<rh*1.15){p.r=R0*(.7+.28*R(j+t));p.a=R(j*7+t)*6.28}
      var x0=cx+Math.cos(a0)*p.r,y0=cy+Math.sin(a0)*p.r*.42,x1=cx+Math.cos(p.a)*p.r,y1=cy+Math.sin(p.a)*p.r*.42;
      var al=Math.min(1,.25+.9*(1-p.r/R0));c.strokeStyle='rgba(255,'+(170+Math.round(60*(1-p.r/R0)))+',120,'+al.toFixed(2)+')';c.lineWidth=1.4*p.s;c.beginPath();c.moveTo(x0,y0);c.lineTo(x1,y1);c.stroke();
    }
    dot(c,cx,cy,rh,'#000');c.strokeStyle='rgba(255,255,255,.55)';c.lineWidth=1;c.beginPath();c.arc(cx,cy,rh,0,6.2832);c.stroke();
    c.strokeStyle='rgba(190,205,235,.4)';c.beginPath();c.moveTo(cx+rh*.75,cy-rh*.75);c.lineTo(cx+rh+14,cy-rh-12);c.stroke();text(c,'event horizon',cx+rh+18,cy-rh-9,'#cfd8ee');
  }
  function drawThree(c,w,h,t){
    c.clearRect(0,0,w,h);var D=three(),k=Math.min(w,h)*.33,n=D.A.length,p=Math.min(1,(t%16)/13),idx=Math.min(n-1,Math.floor(p*(n-1)));
    function X(x){return w/2+x*k}function Y(y){return h/2+y*k}
    var runs=[['A','#cfe0ff'],['B','#ff9a3c']];
    for(var r=0;r<2;r++){
      var arr=D[runs[r][0]];
      for(var b=0;b<3;b++){var pts=[];for(var s=0;s<=idx;s++)pts.push([X(arr[s][b][0]),Y(arr[s][b][1])]);c.globalAlpha=.8;line(c,pts,pts.length,runs[r][1],1);c.globalAlpha=1;dot(c,pts[pts.length-1][0],pts[pts.length-1][1],3,runs[r][1])}
    }
    var g=0;for(var b2=0;b2<3;b2++)g=Math.max(g,Math.hypot(D.A[idx][b2][0]-D.B[idx][b2][0],D.A[idx][b2][1]-D.B[idx][b2][1]));
    text(c,'Run A',12,18,'#cfe0ff');text(c,'Run B',60,18,'#ff9a3c');text(c,'Gap between runs: '+(g<.01?g.toFixed(3):g.toFixed(2)),12,h-14,'#cfd8ee');
  }
  var FIG={solar:drawSolar,inverse:drawInverse,orbit:drawOrbit,sling:drawSling,hole:drawHole,three:drawThree};

  /* ---------- faint orbit arcs in the top right (the page's quiet background motion) ---------- */
  function sizeBg(){var d=Math.min(1.5,window.devicePixelRatio||1);BW=innerWidth;BH=innerHeight;bg.width=BW*d;bg.height=BH*d;bx.setTransform(d,0,0,d,0,0)}
  function drawBg(t){
    bx.clearRect(0,0,BW,BH);var dark=document.documentElement.dataset.theme==='dark',ink=dark?'200,215,255':'40,70,140',cx=BW+30,cy=-30,diag=Math.hypot(BW,BH)+60;
    for(var i=0,r=150;r<diag;i++,r+=105){
      bx.strokeStyle='rgba('+ink+','+(dark?.09:.08)+')';bx.lineWidth=1;bx.beginPath();bx.arc(cx,cy,r,0,6.2832);bx.stroke();
      var th=2.2+R(i+5)*1.2+t*.18*Math.pow(150/r,1.5);bx.fillStyle='rgba('+ink+','+(dark?.4:.3)+')';bx.beginPath();bx.arc(cx+Math.cos(th)*r,cy+Math.sin(th)*r,2.2,0,6.2832);bx.fill();
    }
  }
  function loop(now){
    raf=0;if(!active)return;var t=now/1000;
    if(!RM)drawBg(t);
    for(var i=0;i<figs.length;i++){var f=figs[i];if(!f.vis)continue;var o=fit(f.cv);if(o)f.draw(o.c,o.w,o.h,RM?9:t)}
    if(!RM)raf=requestAnimationFrame(loop);
  }
  function kick(){if(!raf)raf=requestAnimationFrame(loop)}

  /* ---------- chapter navigation ---------- */
  var cur=0,TT=['Distance','Orbits','Slingshots','Black holes','Three bodies','The simulator'];
  function show(i,focus){
    var tabs=document.querySelectorAll('#uvsTabs [role=tab]'),panels=document.querySelectorAll('.uvs-p');
    if(i<0||i>=panels.length)return;cur=i;
    Array.prototype.forEach.call(tabs,function(t,k){t.setAttribute('aria-selected',k===i?'true':'false');t.tabIndex=k===i?0:-1});
    Array.prototype.forEach.call(panels,function(p,k){p.hidden=k!==i});
    var p=panels[i];p.classList.remove('uvs-anim');void p.offsetWidth;p.classList.add('uvs-anim');
    var prev=Q('#uvsPrev'),next=Q('#uvsNext');
    prev.hidden=i===0;prev.textContent='\u2190 '+(i>0?TT[i-1]:'');
    next.hidden=i===panels.length-1;next.textContent=(i<panels.length-1?TT[i+1]:'')+' \u2192';
    Q('#uvsCount').textContent=(i+1)+' of '+panels.length;
    if(focus){tabs[i].focus();var r=Q('#uvsTabs').getBoundingClientRect();if(r.top<70)window.scrollTo({top:window.scrollY+r.top-90,behavior:'smooth'})}
    kick();
  }
  function wireTabs(){
    var bar=Q('#uvsTabs');if(!bar)return;
    bar.addEventListener('click',function(e){var b=e.target.closest('[role=tab]');if(b)show(+b.dataset.i,false)});
    bar.addEventListener('keydown',function(e){
      var n=document.querySelectorAll('#uvsTabs [role=tab]').length,k=-1;
      if(e.key==='ArrowRight')k=(cur+1)%n;else if(e.key==='ArrowLeft')k=(cur+n-1)%n;else if(e.key==='Home')k=0;else if(e.key==='End')k=n-1;
      if(k>=0){e.preventDefault();show(k,true)}
    });
    Q('#uvsPrev').addEventListener('click',function(){show(cur-1,true)});
    Q('#uvsNext').addEventListener('click',function(){show(cur+1,true)});
    var sx0=0,sy0=0,area=Q('.uvs');
    area.addEventListener('touchstart',function(e){sx0=e.touches[0].clientX;sy0=e.touches[0].clientY},{passive:true});
    area.addEventListener('touchend',function(e){var dx=e.changedTouches[0].clientX-sx0,dy=e.changedTouches[0].clientY-sy0;if(Math.abs(dx)>70&&Math.abs(dx)>Math.abs(dy)*1.8&&!e.target.closest('.uvs-tabs')){show(cur+(dx<0?1:-1),false)}},{passive:true});
    show(cur,false);
  }

  /* ---------- reveal ---------- */
  function reveal(){
    var k=0;Array.prototype.forEach.call(document.querySelectorAll('.uvs-r'),function(el){
      el.classList.remove('in');
      if(el.getBoundingClientRect().top<innerHeight*.95)setTimeout(function(){el.classList.add('in')},60+(k++)*120);
    });
  }

  /* ---------- burn reveal of the simulator ---------- */
  function ns(){return document.createElementNS('http://www.w3.org/2000/svg','svg')}
  function makeOv(){
    document.body.insertAdjacentHTML('beforeend','<svg width="0" height="0" style="position:absolute" aria-hidden="true"><filter id="uvsRoughF" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence id="uvsTurb" type="fractalNoise" baseFrequency=".012 .03" numOctaves="2" seed="5"/><feDisplacementMap in="SourceGraphic" scale="80"/></filter></svg><div class="uvs-ov" id="uvsOv" aria-hidden="true"><div class="uvs-rough"><div class="uvs-clip"></div></div><div class="uvs-ring"></div><canvas class="uvs-sparks"></canvas><button type="button" class="uvs-exit" id="uvsExit" aria-label="Exit the simulation" title="Exit the simulation"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>');
    ov=Q('#uvsOv');rough=Q('.uvs-rough',ov);clip=Q('.uvs-clip',ov);ring=Q('.uvs-ring',ov);sparks=Q('.uvs-sparks',ov);sx=sparks.getContext('2d');
    Q('#uvsExit').addEventListener('click',close);
  }
  function preload(){
    if(ifr||!clip)return;ifr=document.createElement('iframe');ifr.title='Antigravity Universe simulator';ifr.setAttribute('allow','autoplay; fullscreen');
    ifr.src='/antigravity.html?direct=1';clip.appendChild(ifr);
  }
  function dropFrame(){if(ifr){ifr.src='about:blank';ifr.remove();ifr=null}}
  function maxR(x,y){return Math.hypot(Math.max(x,innerWidth-x),Math.max(y,innerHeight-y))+160}
  function setR(r,cool){
    clip.style.clipPath='circle('+r.toFixed(1)+'px at '+ox.toFixed(1)+'px '+oy.toFixed(1)+'px)';
    var a=Math.max(0,r-36),b=Math.max(0,r-6),c1=cool?'rgba(235,246,255,.95)':'rgba(255,244,214,.95)',c2=cool?'rgba(120,190,255,.9)':'#ff9a3c',c3=cool?'rgba(60,110,200,.4)':'rgba(179,38,30,.6)',c4=cool?'rgba(10,20,50,.5)':'rgba(24,10,8,.7)';
    ring.style.background='radial-gradient(circle at '+ox.toFixed(1)+'px '+oy.toFixed(1)+'px,transparent '+a+'px,'+c1+' '+b+'px,'+c2+' '+r.toFixed(1)+'px,'+c3+' '+(r+34)+'px,'+c4+' '+(r+70)+'px,transparent '+(r+140)+'px)';
    sx.clearRect(0,0,sparks.width,sparks.height);if(r<4)return;
    for(var i=0;i<70;i++){
      var an=Math.random()*6.2832,rr=r+Math.random()*44-30,x=ox+Math.cos(an)*rr,y=oy+Math.sin(an)*rr,l=3+Math.random()*9;
      if(x<-20||y<-20||x>sparks.width+20||y>sparks.height+20)continue;
      sx.strokeStyle=cool?'rgba(170,215,255,'+(.3+Math.random()*.6).toFixed(2)+')':'rgba(255,'+(150+Math.round(Math.random()*90))+',90,'+(.35+Math.random()*.6).toFixed(2)+')';
      sx.lineWidth=1+Math.random()*1.4;sx.beginPath();sx.moveTo(x,y);sx.lineTo(x+Math.cos(an)*l,y+Math.sin(an)*l);sx.stroke();
    }
  }
  function anim(T,upd,done){
    var s=performance.now(),g=0;
    (function step(now){
      if(!run)return;var p=Math.min(1,(now-s)/T);upd(p);
      if(now-g>90){g=now;var t=Q('#uvsTurb');if(t)t.setAttribute('seed',Math.floor(Math.random()*60));rough.style.transform='translate('+((Math.random()-.5)*10).toFixed(1)+'px,0)'}
      if(p<1)requestAnimationFrame(step);else done();
    })(s);
  }
  function enter(){
    if(run||!btn)return;run=true;closing=false;
    try{var de=document.documentElement,rq=de.requestFullscreen||de.webkitRequestFullscreen;if(rq&&!document.fullscreenElement&&!document.webkitFullscreenElement){var pr=rq.call(de);if(pr&&pr.catch)pr.catch(function(){})}}catch(e){}
    preload();setTimeout(burn,RM?0:240);
  }
  function origin(){var r=btn.getBoundingClientRect();ox=r.left+r.width/2;oy=r.top+r.height/2}
  function burn(){
    if(!run)return;origin();
    sparks.width=innerWidth;sparks.height=innerHeight;ov.classList.add('on');document.body.style.overflow='hidden';setR(0,false);
    var big=maxR(ox,oy);rough.style.filter=RM?'':'url(#uvsRoughF)';
    anim(RM?1:1900,function(p){setR(big*Math.pow(p,1.6),false)},function(){
      rough.style.filter='';rough.style.transform='';ring.style.background='none';sx.clearRect(0,0,sparks.width,sparks.height);clip.style.clipPath='none';ov.classList.add('shown');
    });
  }
  function close(){
    if(!run||closing)return;closing=true;ov.classList.remove('shown');
    try{if(document.fullscreenElement||document.webkitFullscreenElement){(document.exitFullscreen||document.webkitExitFullscreen).call(document)}}catch(e){}
    setTimeout(function(){
      if(!run)return;origin();var big=maxR(ox,oy);rough.style.filter=RM?'':'url(#uvsRoughF)';
      anim(RM?1:1400,function(p){origin();setR(big*Math.pow(1-p,1.4),true)},finish);
    },120);
  }
  function finish(){
    rough.style.filter='';rough.style.transform='';ring.style.background='none';sx.clearRect(0,0,sparks.width,sparks.height);
    ov.classList.remove('on','shown');document.body.style.overflow='';dropFrame();run=false;closing=false;
  }
  function abort(){run=false;closing=false;ov.classList.remove('on','shown');rough.style.filter='';document.body.style.overflow='';dropFrame();try{if(document.fullscreenElement)document.exitFullscreen()}catch(e){}}
  function onFs(){
    var on=!!(document.fullscreenElement||document.webkitFullscreenElement);
    if(on)fsOn=true;else if(fsOn){fsOn=false;if(run&&!closing)close()}
  }

  function init(){
    inited=true;
    bg=document.createElement('canvas');bg.id='uvsBg';bg.setAttribute('aria-hidden','true');document.body.appendChild(bg);bx=bg.getContext('2d');sizeBg();
    var rt;window.addEventListener('resize',function(){clearTimeout(rt);rt=setTimeout(function(){if(active){sizeBg();if(RM)kick()}},150)});
    btn=Q('#uvsEnter');if(!btn)return;
    Array.prototype.forEach.call(document.querySelectorAll('#tab-universe canvas[data-fig]'),function(cv){figs.push({cv:cv,draw:FIG[cv.dataset.fig],vis:false})});
    if('IntersectionObserver' in window){
      var io=new IntersectionObserver(function(en){en.forEach(function(x){var f=figs.filter(function(g){return g.cv===x.target})[0];if(f){f.vis=x.isIntersecting;if(x.isIntersecting)kick()}if(x.isIntersecting)x.target.closest('.uvs-r')&&x.target.closest('.uvs-r').classList.add('in')})},{threshold:.05});
      figs.forEach(function(f){io.observe(f.cv)});
      var io2=new IntersectionObserver(function(en){en.forEach(function(x){if(x.isIntersecting)x.target.classList.add('in')})},{threshold:.1});
      Array.prototype.forEach.call(document.querySelectorAll('.uvs-r'),function(el){io2.observe(el)});
    }else{figs.forEach(function(f){f.vis=true});Array.prototype.forEach.call(document.querySelectorAll('.uvs-r'),function(el){el.classList.add('in')})}
    makeOv();wireTabs();
    btn.addEventListener('click',enter);
    var top=Q('#uvsEnterTop');
    if(top){
      var main=btn;
      main.addEventListener('pointerdown',function(){btn=main});main.addEventListener('keydown',function(){btn=main});
      top.addEventListener('click',function(){if(run)return;btn=top;enter()});
      ['pointerenter','focus','touchstart'].forEach(function(e){top.addEventListener(e,preload,{passive:true})});
    }
    ['pointerenter','focus','touchstart'].forEach(function(e){btn.addEventListener(e,preload,{passive:true})});
    document.addEventListener('fullscreenchange',onFs);document.addEventListener('webkitfullscreenchange',onFs);
    document.addEventListener('keydown',function(e){if(e.key==='Escape'&&run&&!closing&&!fsOn)close()});
  }
  function tab(on){
    if(!inited)init();if(!bg)return;
    if(on&&!active){active=true;bg.style.display='';reveal();kick()}
    else if(!on&&active){active=false;if(raf)cancelAnimationFrame(raf);raf=0;bg.style.display='none';if(run)abort()}
  }
  if(typeof state!=='undefined'&&state.tab==='universe')setTimeout(function(){tab(true)},0);
  return{tab:tab};
})();
