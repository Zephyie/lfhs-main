/* ---- New first-visit hero (plays once per browser; the original intro below is untouched) ---- */
var HERO={on:false,done:null};
function heroWanted(){
  if(!window.LFHSHero||!$('lfhsHero'))return false;
  if(/[?&]hero=1(&|$)/.test(location.search))return true;           // ?hero=1 replays it for testing
  return !store.getRaw('lfhs.heroSeen','')&&store.getRaw('lfhs.guestAck','')!=='1'&&!hasStoredSession();
}
function playHero(done){
  var h=$('lfhsHero');
  store.setRaw('lfhs.heroSeen','1');
  try{
    HERO.on=true;HERO.done=done;
    h.classList.remove('leaving');h.classList.add('show');h.setAttribute('aria-hidden','false');
    window.LFHSHero.show(h,{login:function(){openAccount()},enter:function(){endHero('enter')}});
    return true;
  }catch(err){
    if(window.console)console.warn('[LFHS] hero failed to start',err);
    HERO.on=false;HERO.done=null;h.classList.remove('show','leaving');h.setAttribute('aria-hidden','true');
    try{window.LFHSHero.stop()}catch(_){}
    return false;
  }
}
function endHero(mode){
  if(!HERO.on)return;HERO.on=false;
  var h=$('lfhsHero'),cb=HERO.done;HERO.done=null;
  h.classList.add('leaving');
  if(mode==='enter'&&cb)cb();                                        // reveal the original intro underneath while the hero fades
  setTimeout(function(){if(!HERO.on){h.classList.remove('show','leaving');h.setAttribute('aria-hidden','true');try{window.LFHSHero.stop()}catch(_){}}},650);
}
function showIntro(){
  var root=$('lfhsIntro');if(!root||INTRO.active)return;
  if(heroWanted()){
    INTRO.active=true;document.body.classList.add('intro-open');siteInert(true);
    if(playHero(function(){INTRO.active=false;revealIntro()}))return;
    INTRO.active=false;document.body.classList.remove('intro-open');siteInert(false);
  }
  revealIntro();
}
function revealIntro(){
  var root=$('lfhsIntro');if(!root||INTRO.active)return;
  INTRO.active=true;
  root.classList.remove('leaving');root.classList.add('show');root.setAttribute('aria-hidden','false');
  document.body.classList.add('intro-open');siteInert(true);root.scrollTop=0;
  root.querySelectorAll('.intro-reveal').forEach(function(el){el.classList.remove('in-view');if(INTRO.io)INTRO.io.observe(el)});
}
function dismissIntro(){
  var root=$('lfhsIntro');if(!root||!INTRO.active)return;
  INTRO.active=false;
  endHero('dismiss');
  root.classList.add('leaving');document.body.classList.remove('intro-open');siteInert(false);
  setTimeout(function(){if(!INTRO.active){root.classList.remove('show','leaving');root.setAttribute('aria-hidden','true')}},700);
}
function initIntro(){
  var root=$('lfhsIntro');if(!root)return;
  var reduce=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  INTRO.io=('IntersectionObserver' in window)?new IntersectionObserver(function(entries){entries.forEach(function(en){if(en.isIntersecting){en.target.classList.add('in-view');INTRO.io.unobserve(en.target)}})},{root:root,threshold:.12}):null;
  root.querySelectorAll('.intro-section').forEach(function(sec){sec.querySelectorAll('.intro-reveal').forEach(function(el,i){el.style.setProperty('--d',Math.min(i,6))})});
  if(!INTRO.io)root.querySelectorAll('.intro-reveal').forEach(function(el){el.classList.add('in-view')});
  // Logging in is the only way through (guests continue from the login window). Closing that window just lands back here.
  $('introLogin').addEventListener('click',function(){openAccount()});
  $('introTopLogin').addEventListener('click',function(){openAccount()});
  var raf=0;
  root.addEventListener('scroll',function(){
    if(raf)return;
    raf=requestAnimationFrame(function(){raf=0;var max=root.scrollHeight-root.clientHeight;var pct=max>0?root.scrollTop/max*100:0;$('introProgress').style.width=pct+'%';if(!reduce)root.style.setProperty('--sy',root.scrollTop)});
  },{passive:true});
  root.querySelectorAll('a[href^="#intro"]').forEach(function(a){a.addEventListener('click',function(e){var target=$(a.getAttribute('href').slice(1));if(target){e.preventDefault();target.scrollIntoView({behavior:reduce?'auto':'smooth'})}})});
  var guestAck=store.getRaw('lfhs.guestAck','')==='1';
  if(!hasStoredSession()&&!guestAck)showIntro();
}
/* Site-wide motion polish: only animate elements when motion is allowed. */
(function initSiteMotion(){
  if(window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  document.documentElement.classList.add('motion-ready');
  document.querySelectorAll('.tile-grid').forEach(function(grid){grid.querySelectorAll('.tile').forEach(function(tile,i){tile.style.setProperty('--motion-i',Math.min(i,8))})});
})();

loadContent();
initAccount();
initIntro();
var savedTheme=store.get('lfhs.theme',null);
var sysDark=window.matchMedia&&window.matchMedia('(prefers-color-scheme: dark)').matches;
if(store.get('lfhs.palette',null)==='volt')document.documentElement.dataset.palette='volt';
applyTheme(savedTheme||(sysDark?'dark':'light'));
(function(){var _apply=applyTheme,_themeTimer;applyTheme=function(t){var h=document.documentElement;h.classList.add('theme-anim');_apply(t);clearTimeout(_themeTimer);var reduced=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;_themeTimer=setTimeout(function(){h.classList.remove('theme-anim')},reduced?20:1120)}})();
(function(){var hd=document.querySelector('.site-header');if(!hd)return;function f(){hd.classList.toggle('scrolled',window.scrollY>6)}f();window.addEventListener('scroll',f,{passive:true})})();
ensureToastRegion();
updateSavedCount();
updatePlannerCount();
setupPlannerForm();
clearChat();
renderAiQuick();startAiQuickRotation();

