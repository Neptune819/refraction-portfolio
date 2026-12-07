(() => {
  'use strict';

  const works = [
    {slug:'lunaria', title:'Lunaria', name:'银叶', medium:'Botanical collage', kind:'植物拼贴', proof:'lunaria'},
    {slug:'phase', title:'Phase Shift', name:'相位', medium:'Optical study', kind:'光学构成', proof:'phase'},
    {slug:'strata', title:'Strata', name:'层理', medium:'Contour study', kind:'地形线刻', proof:'strata'}
  ];
  const total = works.length;
  const num = index => String(index + 1).padStart(2,'0');
  const clamp = (v,min=0,max=1) => Math.max(min,Math.min(max,v));
  const smooth = value => { const p = clamp(value); return p*p*(3-2*p); };
  const art = slug => 'assets/folio-' + slug + '.webp';
  let goToWork = null, inspectQuad = null;

  function fallback(work,index) {
    return '<div class="folio-neg neg-'+index+'" style="--plate:url('+art(work.slug)+');--proof:url(assets/'+work.proof+'.webp);--etch:url(assets/etch-'+work.slug+'.webp)"><div class="folio-atmos"></div><div class="folio-distant-etch"></div><div class="folio-frame"><i></i></div><div class="folio-shard"><i></i></div><div class="folio-etch"></div></div>';
  }
  function caption(work,index) {
    return '<div class="folio-titleplate" data-title="'+index+'" aria-hidden="true"><div class="folio-medium"><i></i><span>'+work.medium+'</span><b>/</b><span lang="zh">'+work.kind+'</span></div><div class="folio-word" lang="en">'+work.title+'<sup>'+num(index)+'</sup></div><div class="folio-cname">'+work.name+'</div></div>';
  }
  function stop(work,index) {
    return '<button type="button" class="folio-stop" data-stop="'+index+'" aria-label="滚动至作品 '+num(index)+' '+work.title+' '+work.name+'"><span>'+num(index)+'</span><i></i></button>';
  }
  function contact(work,index){
    return '<div class="folio-contact-print contact-'+index+'"><div class="folio-splice"><i style="background-image:url(assets/process-'+work.slug+'.webp),url('+art(work.slug)+')"></i><b style="background-image:url(assets/'+work.proof+'.webp)"></b><em style="background-image:url(assets/etch-'+work.slug+'.webp)"></em></div><span>'+num(index)+'　 /　'+work.medium+'</span></div>';
  }
  function mount(root) {
    root.innerHTML = '<section class="folio-runway" aria-label="Rén 个人视觉作品展场"><div class="folio-stage" data-progress="0" data-slug="lunaria" data-renderer="photographic">'+
      '<h1 class="folio-sr">Rén 个人视觉作品集</h1><div class="folio-opticals" aria-hidden="true">'+works.map(fallback).join('')+'</div><canvas class="folio-world" aria-hidden="true"></canvas><div class="folio-veil" aria-hidden="true"></div>'+
      '<a class="folio-hit" href="#work/lunaria" data-work="lunaria" aria-hidden="true" tabindex="-1"></a>'+
      '<div class="folio-foreground" aria-hidden="true"><div class="folio-registration"><i></i><i></i></div><div class="folio-filmedge">'+works.map(contact).join('')+'</div><svg class="folio-ink" aria-hidden="true"><path/><path/><path/></svg></div>'+
      '<div class="folio-copy">'+works.map(caption).join('')+'</div>'+
      '<a class="folio-open" href="#work/lunaria" data-work="lunaria"><span>查看作品</span><i aria-hidden="true">↗</i></a>'+
      '<div class="folio-controls"><button type="button" class="folio-next" aria-label="滚动至下一件作品"><i aria-hidden="true"><b></b></i><span>滚动探索</span><em aria-hidden="true">Scroll</em></button><div class="folio-ruler" aria-hidden="true"><i></i></div><nav class="folio-selector" aria-label="选择展场作品">'+works.map(stop).join('')+'</nav></div>'+
      '<div class="folio-glass" aria-hidden="true"><svg viewBox="0 0 76 76" fill="none"><path d="M22 12H12v10m42-10h10v10m0 32v10H54M12 54v10h10" stroke="currentColor"/><path d="M32 38h12m-6-6v12" stroke="currentColor"/></svg></div>'+
      '<div class="folio-live folio-sr" aria-live="polite"></div></div></section>';

    const runway=root.querySelector('.folio-runway'),stage=runway.firstElementChild;
    const canvas=stage.querySelector('.folio-world'), glass=stage.querySelector('.folio-glass');
    const inkPaths=[...stage.querySelectorAll('.folio-ink path')], samples=[];
    const list = selector => [...stage.querySelectorAll(selector)];
    const titles=list('.folio-titleplate'), negatives=list('.folio-neg'), contacts=list('.folio-contact-print');
    const stops=list('.folio-stop'), links=list('a[data-work]');
    const next=stage.querySelector('.folio-next'), announce=stage.querySelector('.folio-live');
    const reduce=matchMedia('(prefers-reduced-motion: reduce)'), fine=matchMedia('(hover:hover) and (pointer:fine)');
    const cleanup=new AbortController(), on={signal:cleanup.signal}, passive={...on,passive:true};
    let world=null, running=true, frame=0, oldTime=0, restTime=0, active=-1, previous=0, distance=1, top=0;
    let width=stage.clientWidth,height=stage.clientHeight, cssProgress=-1, velocity=0, speedTo=0;
    let tx=0,ty=0,x=0,y=0,hover=false, intent='idle',mouseLeft=0,mouseTop=0,rx=0,ry=0,hasPointer=false;
    function drawInk(t){
      while(samples.length && t-samples[0].t>210) samples.shift();
      if(samples.length<2){
        if(inkPaths[0].hasAttribute('d'))inkPaths.forEach(path=>path.removeAttribute('d'));
        return;
      }
      const tail=Math.pow(1-clamp((t-samples.at(-1).t)/200),2);
      // The outer fibres spread as the pen accelerates. The last point remains under the nib.
      for(let strand=0;strand<3;strand++){
        let stroke='';
        samples.forEach((point,i)=>{
          const prev=samples[Math.max(0,i-1)],dx=point.x-prev.x,dy=point.y-prev.y;
          const length=Math.max(1,Math.hypot(dx,dy)),age=clamp((t-point.t)/210);
          const spread=(strand-1)*Math.min(8,length*.16)*Math.sin(Math.PI*age);
          stroke+=(i?'L':'M')+(point.x-dy/length*spread).toFixed(1)+' '+(point.y+dx/length*spread).toFixed(1);
        });
        inkPaths[strand].setAttribute('d',stroke);inkPaths[strand].style.opacity=tail.toFixed(2);
      }
    }
    function dimensions(){
      const rect=runway.getBoundingClientRect(),view=stage.getBoundingClientRect();
      width=view.width;height=view.height;top=scrollY+rect.top;distance=Math.max(1,rect.height-view.height);
      cssProgress=-1;request();
    }
    function scrollTo(index,options={}) {
      window.scrollTo({top:top+clamp(index/(total-1))*distance,behavior:options.behavior || (reduce.matches?'instant':'smooth')});
    }
    const navigate=(slug,options)=>{const index=works.findIndex(w=>w.slug===slug);if(index!==-1)scrollTo(index,options);};
    goToWork=navigate;
    inspectQuad=()=>canvas.dataset.ready==='true'?world?.activeQuad?.():undefined;
    function select(index){
      if(index===active)return;
      const enteringFrom=active;active=index;
      const work=works[index];stage.dataset.slug=work.slug;
      if(enteringFrom!==-1&&!reduce.matches){
        titles[enteringFrom].getAnimations().forEach(animation=>animation.cancel());
        titles[index].getAnimations().forEach(animation=>animation.cancel());
        titles[index].animate([{clipPath:'inset(0 35% 0 0)',opacity:.65},{clipPath:'inset(0)',opacity:1}],{duration:200,easing:'cubic-bezier(.2,.75,.2,1)'});
      }
      links.forEach(link=>{link.href='#work/'+work.slug;link.dataset.work=work.slug;link.setAttribute('aria-label','查看作品 '+work.title+' · '+work.name);});
      stops.forEach((button,i)=>{if(i===index)button.setAttribute('aria-current','step');else button.removeAttribute('aria-current');});
      next.querySelector('span').textContent=index===total-1?'回到开头':'滚动探索';
      next.querySelector('em').textContent=index===total-1?'Rewind':'Scroll';
      next.setAttribute('aria-label',index===total-1?'滚动回到第一件作品':'滚动至下一件作品');
      const text='作品 '+num(index)+' / '+num(total-1)+'，'+work.title+'，'+work.name;
      announce.textContent=text;
    }
    function place(p){
      const station=p*(total-1),selected=Math.round(station),simple=reduce.matches;
      stage.dataset.progress=p.toFixed(4);
      stage.style.setProperty('--journey',p);
      for(let i=0;i<total;i++){
        const d=station-i,abs=Math.abs(d);
        const titleAlpha=smooth((.525-abs)/.20);
        titles[i].style.opacity=i===selected?'1':'0';
        titles[i].style.transform=simple?'none':'translate3d('+(-d*Math.min(44,width*.05)).toFixed(2)+'px,'+(-d*26).toFixed(2)+'px,0)';
        const opacity=smooth((.91-abs)/.82);
        negatives[i].style.opacity=opacity.toFixed(3);
        negatives[i].style.visibility=opacity===0?'hidden':'visible';
        negatives[i].style.setProperty('--pass',simple?'0':d.toFixed(3));
        contacts[i].style.opacity=(titleAlpha*.90).toFixed(3);
        contacts[i].style.transform=simple?'none':'translateY('+(-d*37)+'%)';
        stops[i].style.setProperty('--fill',clamp(1-abs).toFixed(3));
      }
      select(selected);
    }
    function tick(t){
      frame=0;if(!running||document.hidden)return;
      const delta=oldTime?Math.min(.065,(t-oldTime)/1000):.016;oldTime=t;
      const p=clamp((window.scrollY-top)/distance);
      if(cssProgress!==p){
        speedTo=clamp((p-previous)/Math.max(.01,delta)*1.1,-1,1);
        restTime=t;place(p);cssProgress=p;previous=p;
      } else if(t-restTime>60)speedTo=0;
      const damping=1-Math.exp(-delta*10.5),pointerEase=1-Math.exp(-delta*8);
      velocity+=(speedTo-velocity)*damping;
      if(Math.abs(velocity)<.0007)velocity=0;
      x+=(tx-x)*pointerEase;y+=(ty-y)*pointerEase;
      if(Math.abs(x-tx)<.0002)x=tx;if(Math.abs(y-ty)<.0002)y=ty;
      stage.style.setProperty('--look-x',x.toFixed(4));stage.style.setProperty('--look-y',y.toFixed(4));
      if(hasPointer){rx+=(mouseLeft-rx)*damping*1.12;ry+=(mouseTop-ry)*damping*1.12;
        glass.style.transform='translate3d('+rx.toFixed(1)+'px,'+ry.toFixed(1)+'px,0) translate(-50%,-50%) rotate('+(-velocity*18).toFixed(1)+'deg)';}
      drawInk(t);
      if(world){
        try {
          if(canvas.dataset.failed==='true')dropWorld();
          else world.update({progress:p,x,y,velocity,time:t*.001,hover:hover?1:0});
        }catch{dropWorld();}
        const renderer=canvas.dataset.ready==='true'?'webgl':'photographic';
        if(stage.dataset.renderer!==renderer)stage.dataset.renderer=renderer;
      }
      if(world&&!reduce.matches || velocity|| samples.length || x!==tx||y!==ty || t-restTime<250 || hasPointer&&Math.abs(rx-mouseLeft)+Math.abs(ry-mouseTop)>.28)request();
    }
    function request(){if(!frame&&running&&!document.hidden)frame=requestAnimationFrame(tick);}
    function enterPointer(event){
      if(event.pointerType==='touch'||reduce.matches||!fine.matches)return;
      const bounds=stage.getBoundingClientRect();mouseLeft=event.clientX-bounds.left;mouseTop=event.clientY-bounds.top;
      tx=clamp(2*mouseLeft/width-1,-1,1);ty=clamp(2*mouseTop/height-1,-1,1);
      if(!hasPointer){rx=mouseLeft;ry=mouseTop;} hasPointer=true;
      intent=event.target.closest('.folio-open')?'link':event.target.closest('.folio-hit')?'art':'idle';
      if(intent==='art'){
        const last=samples.at(-1);
        if(!last||Math.hypot(mouseLeft-last.x,mouseTop-last.y)>1.75){
          samples.push({x:mouseLeft,y:mouseTop,t:performance.now()});
          if(samples.length>32)samples.shift();
        }
      }
      hover=intent==='link'||intent==='art';glass.dataset.intent=intent;request();
    }
    function releasePointer(){tx=ty=0;hasPointer=false;hover=false;samples.length=0;glass.dataset.intent='idle';request();}
    function dropWorld(){
      const previousWorld=world;world=null;
      try{previousWorld?.dispose?.();}finally{
        delete canvas.dataset.ready;canvas.style.opacity='0';stage.dataset.renderer='photographic';
      }
    }
    function loadWorld(){
      dropWorld();delete canvas.dataset.failed;
      if(!reduce.matches&&window.FolioWorld&&(location.protocol!=='file:'||window.FolioOfflinePlates)){
        try {world=window.FolioWorld.mount(canvas);}catch{world=null;}
      }
      cssProgress=-1;request();
    }
    stage.addEventListener('pointermove',enterPointer,passive);
    stage.addEventListener('pointerleave',releasePointer,passive);
    stage.addEventListener('pointerdown',event=>{if(event.pointerType==='touch'||reduce.matches)return;
      if(event.target.closest('a,button')) glass.animate([{scale:'1'},{scale:'.70'},{scale:'1'}],{duration:230});},on);
    stops.forEach((stop,i)=>stop.addEventListener('click',()=>scrollTo(i),on));
    next.addEventListener('click',()=>scrollTo(active===total-1?0:active+1),on);
    window.addEventListener('scroll',request,passive);
    window.addEventListener('keydown',event=>{
      if(event.defaultPrevented||event.altKey||event.ctrlKey||event.metaKey||document.querySelector('#ref-intro')||!['ArrowLeft','ArrowRight'].includes(event.key))return;
      event.preventDefault();scrollTo(clamp(active+(event.key==='ArrowRight'?1:-1),0,total-1));
    },on);
    reduce.addEventListener('change',()=>{releasePointer();loadWorld();},on);
    document.addEventListener('visibilitychange',()=>{if(!document.hidden){oldTime=0;request();}},on);
    canvas.addEventListener('webglcontextlost',()=>{if(world){canvas.dataset.failed='true';request();}},on);
    const size=new ResizeObserver(dimensions);size.observe(stage);size.observe(runway);
    dimensions();place(clamp((scrollY-top)/distance));
    // Give the first film exposure a committed compositor frame before building the WebGL scene beneath it.
    // FirstProjection also releases on Skip, decode failure or its 1.8-second timeout.
    const projection=window.RefIntro?.firstProjection;
    if(projection)projection.then(()=>{if(running&&!world)loadWorld();});
    else loadWorld();
    return ()=>{running=false;if(goToWork===navigate){goToWork=null;inspectQuad=null;}cleanup.abort();size.disconnect();cancelAnimationFrame(frame);world?.dispose?.();};
  }
  window.RefPoster={mount,scrollToWork:(slug,options)=>goToWork?.(slug,options),activeQuad:()=>inspectQuad?.()};
})();
