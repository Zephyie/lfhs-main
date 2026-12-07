/* ===== Motion helpers (styles/motion.css does the animating) =====
   The bottom navigation gets a pill that slides to the current item. It follows aria-current / aria-expanded, so it needs no hooks in
   the routing code, and it simply stays hidden where the bar itself is hidden (desktop). */
(function(){
  var nav=document.querySelector('.bottom-nav');if(!nav)return;
  var ind=document.createElement('span');ind.className='bn-ind no-anim';ind.setAttribute('aria-hidden','true');nav.insertBefore(ind,nav.firstChild);
  var raf=0,placed=false;
  function place(){
    raf=0;
    var cur=nav.querySelector('[aria-expanded="true"]')||nav.querySelector('[aria-current="page"]');
    var nr=nav.getBoundingClientRect(),r=cur?cur.getBoundingClientRect():null;
    if(!r||!nr.width||!r.width){ind.style.opacity='0';return}
    ind.style.width=r.width+'px';ind.style.height=r.height+'px';
    ind.style.transform='translate('+(r.left-nr.left-nav.clientLeft)+'px,'+(r.top-nr.top-nav.clientTop)+'px)';
    ind.style.opacity='1';nav.classList.add('has-ind');
    if(!placed){placed=true;requestAnimationFrame(function(){requestAnimationFrame(function(){ind.classList.remove('no-anim')})})}
  }
  function queue(){if(!raf)raf=requestAnimationFrame(place)}
  new MutationObserver(queue).observe(nav,{attributes:true,subtree:true,attributeFilter:['aria-current','aria-expanded','class','hidden']});
  window.addEventListener('resize',queue);window.addEventListener('orientationchange',queue);
  if(document.fonts&&document.fonts.ready)document.fonts.ready.then(queue);
  queue();
})();
