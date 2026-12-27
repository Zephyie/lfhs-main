/* About Us tab: light-blue vines, thorned Agentic Chaos button, burn transition into about.html?chaos=1, and the return. Styles: styles/about.css */
function abxTab(on){if(window.ABX)ABX.tab(on)}
var ABX=(function(){
  var RM=!!(window.matchMedia&&matchMedia('(prefers-reduced-motion:reduce)').matches);
  var cv,cx,W=0,H=0,vines=[],raf=0,t0=0,active=false,inited=false;
  var ov,clip,rough,ring,ifr,btn,bw,cd,vid,ox=0,oy=0,run=false,locked=false,loaded=false,wantStart=false;
  function R(s){s=Math.sin(s*127.1+311.7)*43758.5453;return s-Math.floor(s)}
  function Q(s,r){return(r||document).querySelector(s)}
  function ns(t,a){var e=document.createElementNS('http://www.w3.org/2000/svg',t);for(var k in a)e.setAttribute(k,a[k]);return e}

  /* ---- vines: spread from the top right down the right edge ---- */
  function size(){
    var d=Math.min(1.5,window.devicePixelRatio||1);W=innerWidth;H=innerHeight;
    cv.width=W*d;cv.height=H*d;cx.setTransform(d,0,0,d,0,0);build();
  }
  function build(){
    vines=[];var mob=W<640,n=mob?6:11,gut=mob?Math.min(52,W*.14):Math.min(170,W*.16);
    for(var i=0;i<n;i++){
      var band=W-4-gut*(.1+R(i+2)*.9),x=W-6-R(i+7)*20,y=-12,ph=R(i+4)*6.28,p=[[x,y]],t=[],s=0;
      while(y<H+14&&s<900){
        s++;x+=Math.sin(s*.07+ph)*1.5+(band-x)*.035;y+=1.5+R(i*9+s*.01)*.9;if(x>W-2)x=W-2;p.push([x,y]);
        if(s%13===7){
          var L=5+Math.floor(R(i*31+s)*9),dir=R(i*17+s)>.35?-1:1,tx=x,ty=y,tp=[[x,y]];
          for(var k=1;k<=L;k++){tx+=dir*(1.9+Math.sin(k*.5+ph)*.9)*(1-k/(L+2))*1.6;ty+=1.1+k*.18;if(tx>W-1)tx=W-1;tp.push([tx,ty])}
          t.push({a:p.length-1,p:tp});
        }
      }
      vines.push({p:p,t:t,d:i*.045,ph:ph});
    }
  }
  function trace(p,n){cx.beginPath();cx.moveTo(p[0][0],p[0][1]);for(var i=1;i<n;i++)cx.lineTo(p[i][0],p[i][1])}
  function draw(now){
    raf=0;if(!active)return;
    var e=RM?1:Math.min(1,(now-t0)/3400),grow=1-Math.pow(1-e,3);
    var light=document.documentElement.dataset.theme==='light',c=light?'30,120,230':'120,205,255',base=(W<640?.34:.5)*(light?.55:1);
    cx.clearRect(0,0,W,H);cx.lineCap='round';cx.lineJoin='round';
    for(var i=0;i<vines.length;i++){
      var v=vines[i],f=Math.max(0,Math.min(1,grow*1.25-v.d)),n=Math.floor(v.p.length*f);
      if(n<2)continue;
      var pu=.6+.4*Math.sin(now*.002+v.ph*2);
      trace(v.p,n);cx.strokeStyle='rgba('+c+','+(.14*base*pu)+')';cx.lineWidth=7;cx.stroke();
      cx.strokeStyle='rgba('+c+','+(base*pu)+')';cx.lineWidth=1.3;cx.stroke();
      for(var j=0;j<v.t.length;j++){
        var t=v.t[j];if(t.a>=n)continue;
        var m=Math.min(t.p.length,Math.floor((n-t.a)*.9));if(m<2)continue;
        trace(t.p,m);cx.lineWidth=.9;cx.stroke();
        var q=t.p[m-1];cx.fillStyle='rgba('+c+','+(base*pu)+')';cx.beginPath();cx.arc(q[0],q[1],1.8+pu,0,6.3);cx.fill();
      }
      var hp=v.p[(Math.floor(now*.06)+i*53)%n],g=cx.createRadialGradient(hp[0],hp[1],0,hp[0],hp[1],14);
      g.addColorStop(0,'rgba('+c+','+(base*1.3)+')');g.addColorStop(1,'rgba('+c+',0)');cx.fillStyle=g;cx.fillRect(hp[0]-14,hp[1]-14,28,28);
    }
    if(!RM)raf=requestAnimationFrame(draw);
  }
  function startVines(){cancelAnimationFrame(raf);cv.classList.add('on');t0=performance.now();raf=requestAnimationFrame(draw)}
  function stopVines(){cancelAnimationFrame(raf);raf=0;cv.classList.remove('on')}

  /* ---- reveal of the story cards ---- */
  function reveal(){
    var k=0;Array.prototype.forEach.call(document.querySelectorAll('.abx-r'),function(el){
      el.classList.remove('in');
      if(el.getBoundingClientRect().top<innerHeight*.95)setTimeout(function(){el.classList.add('in')},60+(k++)*130);
    });
  }

  /* ---- thorned vines + roots around the button ---- */
  function perim(w,h){
    var r=h/2,s=w-2*r,L=2*s+2*Math.PI*r,pr=Math.PI*r;
    return{L:L,at:function(d){d=((d%L)+L)%L;var x,y,nx,ny,a;
      if(d<s){x=r+d;y=0;nx=0;ny=-1}
      else if((d-=s)<pr){a=-Math.PI/2+d/r;nx=Math.cos(a);ny=Math.sin(a);x=w-r+nx*r;y=r+ny*r}
      else if((d-=pr)<s){x=w-r-d;y=h;nx=0;ny=1}
      else{d-=s;a=Math.PI/2+d/r;nx=Math.cos(a);ny=Math.sin(a);x=r+nx*r;y=r+ny*r}
      return[x,y,nx,ny]}};
  }
  function frame(sv,w,h){var P=22;sv.setAttribute('viewBox',(-P)+' '+(-P)+' '+(w+2*P)+' '+(h+2*P));sv.setAttribute('width',w+2*P);sv.setAttribute('height',h+2*P);sv.innerHTML=''}
  function drawThorns(){
    var w=btn.offsetWidth,h=btn.offsetHeight,sv=Q('#abxThorns'),pr=perim(w,h);frame(sv,w,h);
    for(var k=0;k<2;k++){
      var d='',ph=k*2.4,bias=k?4:-1,amp=5+k*2,s;
      for(s=0;s<=pr.L;s+=5){var p=pr.at(s+k*40),o=Math.sin(s*.11+ph)*amp+bias;d+=(s?'L':'M')+(p[0]+p[2]*o).toFixed(1)+' '+(p[1]+p[3]*o).toFixed(1)}
      sv.appendChild(ns('path',{d:d+'Z',pathLength:1,style:'animation-delay:'+k*.25+'s'}));
      for(s=10+k*9;s<pr.L;s+=19+R(s+k)*8){
        var q=pr.at(s+k*40),oo=Math.sin(s*.11+ph)*amp+bias,bx=q[0]+q[2]*oo,by=q[1]+q[3]*oo,L=7+R(s*3+k)*7,tx=-q[3],ty=q[2],sg=R(s)>.5?1:-1;
        sv.appendChild(ns('path',{'class':'th',d:'M'+(bx-tx*2.6).toFixed(1)+' '+(by-ty*2.6).toFixed(1)+'L'+(bx+q[2]*L+sg*tx*3).toFixed(1)+' '+(by+q[3]*L+sg*ty*3).toFixed(1)+'L'+(bx+tx*2.6).toFixed(1)+' '+(by+ty*2.6).toFixed(1)+'Z'}));
      }
    }
  }
  function drawRoots(){
    var w=btn.offsetWidth,h=btn.offsetHeight,sv=Q('#abxRoots'),pr=perim(w,h);frame(sv,w,h);
    sv.appendChild(ns('rect',{'class':'veil',x:-3,y:-3,width:w+6,height:h+6,rx:h/2+3}));
    for(var i=0;i<20;i++){
      var s0=R(i+50)*pr.L,a=pr.at(s0),b=pr.at(s0+pr.L*(.3+R(i+60)*.4));
      var ax=a[0]+a[2]*7,ay=a[1]+a[3]*7,bx=b[0]+b[2]*7,by=b[1]+b[3]*7,mx=(ax+bx)/2+(R(i+9)-.5)*w*.35,my=(ay+by)/2+(R(i+19)-.5)*h*1.4;
      var dl=(i*.06).toFixed(2),d='M'+ax.toFixed(1)+' '+ay.toFixed(1)+'Q'+mx.toFixed(1)+' '+my.toFixed(1)+' '+bx.toFixed(1)+' '+by.toFixed(1);
      sv.appendChild(ns('path',{'class':'rt',d:d,pathLength:1,style:'stroke-width:'+(2.2+R(i+3)*3.4).toFixed(1)+';animation-delay:'+dl+'s'}));
      sv.appendChild(ns('path',{'class':'rl',d:d,pathLength:1,style:'animation-delay:'+dl+'s'}));
      var rx=(ax+2*mx+bx)/4,ry=(ay+2*my+by)/4;
      sv.appendChild(ns('path',{'class':'rt',d:'M'+rx.toFixed(1)+' '+ry.toFixed(1)+'q'+((R(i+7)-.5)*34).toFixed(1)+' '+((R(i+8)-.5)*22).toFixed(1)+' '+((R(i+11)-.5)*40).toFixed(1)+' '+((R(i+12)-.5)*26).toFixed(1),pathLength:1,style:'stroke-width:1.6;animation-delay:'+(i*.06+.3).toFixed(2)+'s'}));
    }
  }

  /* ---- the overlay that holds about.html?chaos=1 ---- */
  function makeOverlay(){
    document.body.insertAdjacentHTML('beforeend','<svg width="0" height="0" style="position:absolute" aria-hidden="true"><filter id="abxRoughF" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence id="abxTurb" type="fractalNoise" baseFrequency=".012 .03" numOctaves="2" seed="3"/><feDisplacementMap in="SourceGraphic" scale="90"/></filter></svg><div class="abx-ov" id="abxOv" aria-hidden="true"><div class="abx-rough"><div class="abx-clip"></div></div><div class="abx-ring"></div></div><div class="abx-flash" id="abxFlash"></div>');
    ov=Q('#abxOv');rough=Q('.abx-rough',ov);clip=Q('.abx-clip',ov);ring=Q('.abx-ring',ov);
  }
  function post(m){try{ifr.contentWindow.postMessage(m,'*')}catch(e){}}
  function begin(){post({type:'ab-active',on:true});post({type:'ab-start'})}
  function preload(){
    if(ifr||!clip)return;loaded=false;ifr=document.createElement('iframe');
    ifr.title='Agentic Chaos build';ifr.setAttribute('allow','autoplay');
    ifr.addEventListener('load',function(){loaded=true;if(wantStart)begin();else post({type:'ab-active',on:false})});
    ifr.src='/about.html?chaos=1';clip.appendChild(ifr);
  }
  function dropFrame(){if(ifr){ifr.src='about:blank';ifr.remove();ifr=null}loaded=false;wantStart=false}
  function setR(r,heal){
    clip.style.clipPath='circle('+r.toFixed(1)+'px at '+ox.toFixed(1)+'px '+oy.toFixed(1)+'px)';
    var a=Math.max(0,r-34),b=Math.max(0,r-6),c1=heal?'rgba(255,255,255,.95)':'rgba(255,205,130,.95)',c2=heal?'rgba(120,200,255,.9)':'#ff2a3d',c3=heal?'rgba(80,150,255,.35)':'rgba(110,0,24,.6)';
    ring.style.background='radial-gradient(circle at '+ox.toFixed(1)+'px '+oy.toFixed(1)+'px,transparent '+a+'px,'+c1+' '+b+'px,'+c2+' '+r.toFixed(1)+'px,'+c3+' '+(r+46)+'px,transparent '+(r+120)+'px)';
  }
  function glitch(){
    rough.style.transform='translate('+((Math.random()-.5)*14).toFixed(1)+'px,0)';
    var t=Q('#abxTurb');if(t)t.setAttribute('seed',Math.floor(Math.random()*60));
  }
  function maxR(x,y){return Math.hypot(Math.max(x,W-x),Math.max(y,H-y))+160}
  function anim(T,upd,done){
    var s=performance.now(),g=0;
    (function step(now){
      if(!run)return;var p=Math.min(1,(now-s)/T);upd(p);
      if(now-g>90){g=now;glitch()}
      if(p<1)requestAnimationFrame(step);else done();
    })(s);
  }
  function chaos(){
    if(run||locked||!btn)return;run=true;preload();
    var r=btn.getBoundingClientRect();ox=r.left+r.width/2;oy=r.top+r.height/2;
    bw.classList.add('abx-ignite');setTimeout(burn,RM?0:650);
  }
  function burn(){
    if(!run)return;
    ov.classList.add('on');document.body.style.overflow='hidden';setR(0,false);
    var big=maxR(ox,oy);wantStart=true;if(loaded)begin();
    rough.style.filter=RM?'':'url(#abxRoughF)';
    anim(RM?1:1700,function(p){setR(big*Math.pow(p,1.5),false)},function(){
      rough.style.filter='';rough.style.transform='';ring.style.background='none';clip.style.clipPath='none';
    });
  }
  function onMsg(e){if(ifr&&e.source===ifr.contentWindow&&e.data&&e.data.type==='ab-done'&&run)heal()}
  function heal(){
    var x0=ox,y0=oy,tx=W/2,ty=Math.min(H*.32,230),big=maxR(x0,y0);
    window.scrollTo({top:0,left:0,behavior:'instant'});
    rough.style.filter=RM?'':'url(#abxRoughF)';
    anim(RM?1:1500,function(p){var e=p*p*(3-2*p);ox=x0+(tx-x0)*e;oy=y0+(ty-y0)*e;setR(big*(1-e),true)},function(){
      rough.style.filter='';rough.style.transform='';ring.style.background='none';
      ov.classList.remove('on');document.body.style.overflow='';dropFrame();
      var f=Q('#abxFlash');f.style.left=tx+'px';f.style.top=ty+'px';f.classList.remove('go');void f.offsetWidth;f.classList.add('go');
      run=false;bw.classList.remove('abx-ignite');
      if(active){startVines();reveal()}
      lock(10);setTimeout(preload,1500);
    });
  }
  function abort(){
    run=false;ov.classList.remove('on');rough.style.filter='';rough.style.transform='';document.body.style.overflow='';
    bw.classList.remove('abx-ignite');dropFrame();setTimeout(preload,800);
  }

  /* ---- 10 second root lock ---- */
  function lock(sec){
    locked=true;btn.disabled=true;bw.classList.remove('unroot','rooted');void bw.offsetWidth;bw.classList.add('rooted');
    var end=Date.now()+sec*1000;
    (function tk(){
      var left=Math.ceil((end-Date.now())/1000);
      if(left<=0){cd.textContent='';bw.classList.add('unroot');setTimeout(function(){bw.classList.remove('rooted','unroot');btn.disabled=false;locked=false},900);return}
      cd.textContent='The roots are holding… '+left+'s';setTimeout(tk,250);
    })();
  }

  function init(){
    inited=true;
    cv=document.createElement('canvas');cv.id='abxVines';cv.setAttribute('aria-hidden','true');document.body.appendChild(cv);cx=cv.getContext('2d');size();
    var rt;addEventListener('resize',function(){clearTimeout(rt);rt=setTimeout(function(){if(active){size();if(RM)draw(0)}},150)});
    btn=Q('#abxChaos');bw=Q('#abxBw');cd=Q('#abxCd');vid=Q('#tab-about video');if(!btn)return;
    makeOverlay();if(btn.offsetWidth){drawThorns();drawRoots()}
    btn.addEventListener('click',chaos);
    var pl=Q('#abxPlay');
    pl.addEventListener('click',function(){vid.play()});
    vid.addEventListener('play',function(){pl.hidden=true});
    vid.addEventListener('pause',function(){if(!vid.ended)pl.hidden=false});
    vid.addEventListener('ended',function(){pl.hidden=false});
    if('IntersectionObserver' in window){
      var io=new IntersectionObserver(function(en){en.forEach(function(x){if(x.isIntersecting)x.target.classList.add('in')})},{threshold:.12});
      Array.prototype.forEach.call(document.querySelectorAll('.abx-r'),function(el){io.observe(el)});
      new IntersectionObserver(function(en){if(en[0].isIntersecting)preload()},{rootMargin:'700px 0px'}).observe(bw);
    }else{Array.prototype.forEach.call(document.querySelectorAll('.abx-r'),function(el){el.classList.add('in')});preload()}
    document.addEventListener('keydown',function(e){if(e.key==='Escape'&&run)abort()});
    window.addEventListener('message',onMsg);
  }
  function tab(on){
    if(!inited)init();if(!cv)return;
    if(on&&!active){active=true;reveal();startVines();if(btn)setTimeout(function(){if(btn.offsetWidth){drawThorns();drawRoots()}},80)}
    else if(!on&&active){active=false;stopVines();if(vid&&!vid.paused)vid.pause();if(run)abort()}
  }
  if(typeof state!=='undefined'&&state.tab==='about')setTimeout(function(){tab(true)},0);
  return{tab:tab};
})();
