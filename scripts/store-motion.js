/* Shared stable button lighting and bounded storefront entrance motion. */
(function(){
  'use strict';
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const admin=document.body.classList.contains('admin-motion-ready') || !!document.getElementById('sidebar');
  const controls='button,a.btn,a.btn-primary,a.btn-outline,a.shader-btn-primary,a.shader-btn-ghost,a.nav-cta,a.promo-card-cta,a[class*="btn"],[role="button"]';
  const running=new Set();
  function off(){return reduced.matches || document.body.classList.contains('admin-motion-reduced');}
  function decorate(root){
    const nodes=root.matches?.(controls)?[root,...root.querySelectorAll(controls)]:[...root.querySelectorAll(controls)];
    nodes.forEach(button=>{
      button.classList.add('oz-glass-control');
      button.classList.remove('oz-liquid');
      button.removeAttribute('data-liquid-tone');
      button.removeAttribute('data-liquid-pressed');
      button.style.removeProperty('--liquid-x');
      if(button.querySelector(':scope > .oz-button-glass'))return;
      const surface=getComputedStyle(button);
      const rgb=(surface.color.match(/[\d.]+/g)||[]).slice(0,3).map(Number);
      button.classList.toggle('oz-glass-on-colour',rgb.length===3&&rgb.reduce((a,b)=>a+b,0)>600);
      if(surface.position==='static')button.style.position='relative';
      const reflection=document.createElement('span');
      reflection.className='oz-button-glass';reflection.setAttribute('aria-hidden','true');
      button.appendChild(reflection);
    });
  }
  decorate(document);
  new MutationObserver(records=>{
    records.forEach(record=>{
      if(record.target.matches?.(controls))decorate(record.target);
      record.addedNodes.forEach(node=>{if(node.nodeType===1)decorate(node);});
    });
  }).observe(document.body,{childList:true,subtree:true});
  function stop(){running.forEach(a=>a.cancel());running.clear();}
  function play(el,frames,options){if(off())return;const a=el.animate(frames,options);running.add(a);a.finished.catch(()=>{}).finally(()=>running.delete(a));}
  if(!admin){
    let active=null;
    function enter(){
      const page=document.querySelector('.page.active,[id^="page-"].active');
      if(!page || page===active)return;
      active=page;stop();
      play(page,[{opacity:.4,clipPath:'inset(0 0 12px 0)'},{opacity:1,clipPath:'inset(0)'}],{duration:430,easing:'cubic-bezier(.22,1,.36,1)'});
      page.querySelectorAll('h1,.section-title').forEach((el,i)=>{if(i<4)play(el,[{opacity:0,transform:'translateY(18px)'},{opacity:1,transform:'translateY(0)'}],{duration:550,delay:i*70,easing:'cubic-bezier(.22,1,.36,1)'});});
    }
    new MutationObserver(enter).observe(document.body,{attributes:true,attributeFilter:['class'],subtree:true});
    enter();
    // Scroll reveal: a soft rise and fade, staggered across siblings, so
    // sections settle in rather than snapping. Anything already on screen
    // when it is first observed is left alone, so nothing flashes on load.
    const seen=new WeakSet();
    const REVEAL='.section-hdr,.trust-grid,.shader-content,.products-grid,.cat-grid-new,.cat-grid-marketing,.cert-grid,.refer-card,.ab-card,.value-card';
    const ease='cubic-bezier(.16,1,.3,1)';
    const observer=new IntersectionObserver(entries=>entries.forEach(({target,isIntersecting})=>{
      if(!isIntersecting || target.closest('.page:not(.active)'))return;
      observer.unobserve(target);
      if(seen.has(target))return;seen.add(target);
      if(target.__ozBorn && performance.now()-target.__ozBorn<120)return;
      const parent=target.parentElement;
      const index=parent?Array.prototype.indexOf.call(parent.children,target)%4:0;
      play(target,[{opacity:0,transform:'translate3d(0,22px,0) scale(.985)'},{opacity:1,transform:'none'}],{duration:760,delay:index*65,easing:ease,fill:'backwards'});
    }),{threshold:.08,rootMargin:'0px 0px -6% 0px'});
    function watch(root){
      const nodes=root.matches?.(REVEAL)?[root]:[];
      if(root.querySelectorAll)nodes.push(...root.querySelectorAll(REVEAL));
      nodes.forEach(el=>{if(seen.has(el))return;el.__ozBorn=performance.now();observer.observe(el);});
    }
    watch(document);
    new MutationObserver(records=>records.forEach(r=>r.addedNodes.forEach(n=>{if(n.nodeType===1)watch(n);}))).observe(document.body,{childList:true,subtree:true});
    document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();});
  }
  reduced.addEventListener('change',()=>{if(off())stop();});
})();
