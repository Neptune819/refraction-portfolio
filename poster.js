(() => {
  'use strict';

  const stops = [
    {slug:'lunaria', title:'Lunaria', name:'银叶', category:'植物拼贴', detail:'银叶果荚', layer:0},
    {slug:'phase', title:'Phase Shift', name:'相位', category:'光学构成', detail:'光学孔径', layer:0},
    {slug:'strata', title:'Strata', name:'层理', category:'地形线刻', detail:'地形剖面', layer:0},
    {slug:'about', title:'Liu Minghao', name:'刘明昊', category:'动画与互动媒体', detail:'个人介绍', layer:1},
    {slug:'contact', title:'Contact', name:'联系方式', category:'微信与其他联系方式', detail:'联系入口', layer:2}
  ].map((station,i)=>({...station,at:window.FolioJourney.stops[i]}));
  const layers = ['作品集','个人介绍','联系方式'];
  const chapters = stops.map((_,i)=>i).filter(i=>i===0 || stops[i].layer!==stops[i-1].layer);
  const clamp = (x,a=0,b=1) => Math.max(a,Math.min(b,x));
  const num = i => String(i+1).padStart(2,'0');
  const href = s => s.layer===0 ? '#work/'+s.slug : '#'+s.slug;
  const media = ['Botanical collage','Optical study','Contour study','Personal profile','Contact sheet'];
  let navigate, getQuad, getPrint;

  function studyShape(i) {
    if (i===3) return '<g transform="rotate(-6 177 145)"><rect x="90" y="15" width="181" height="251" fill="#8ca1ee"/><image href="assets/liu-minghao.webp" x="84" y="11" width="181" height="248" preserveAspectRatio="xMidYMid slice"/></g>';
    return '<g transform="rotate(-11 182 145)"><path d="M40 66L309 64 320 231 48 242Z" fill="#566eda"/><path d="M31 54L305 54 305 220 31 220Z" fill="url(#leaf-metal)"/><path d="M31 54L166 152 305 54M31 220L128 128M305 220L205 130" stroke="#4a5d81" fill="none" stroke-width="2"/></g>';
  }

  const defs = '<svg class="folio-defs" aria-hidden="true"><defs>'+
    [['leaf-metal','#e5e8d9','#79878d','#cbd4d3'],['aperture-metal','#dde0ec','#3d5179','#b2bfde'],['terrain-metal','#d0dae1','#637797','#9baabc']].map(([id,a,b,c])=>`<linearGradient id="${id}" x2=".93" y2=".85"><stop stop-color="${a}"/><stop offset=".55" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></linearGradient>`).join('')+'</defs></svg>';

  function mount(root) {
    root.innerHTML = `<section class="folio-runway" aria-label="刘明昊个人作品集 · 纵深展场"><div class="folio-stage" data-progress="0" data-renderer="photographic">
      <h1 class="folio-sr">刘明昊个人作品集</h1>
      <div class="folio-opticals" aria-hidden="true">${defs}<div class="folio-light"></div><div class="folio-surface"></div>
      ${stops.slice(3).map((s,j)=>{const i=j+3;return `<div class="folio-neg" data-flat="${i}"><svg viewBox="0 0 360 290"><g class="folio-flat-form">${studyShape(i)}</g></svg></div>`}).join('')}</div>
      <canvas class="folio-world" aria-hidden="true"></canvas><div class="folio-veil" aria-hidden="true"></div>
      <div class="folio-neighbours" aria-hidden="true">${stops.map((s,i)=>`<a href="${href(s)}" class="folio-neighbour" draggable="false" data-station="${i}" ${s.layer===0?'data-work="'+s.slug+'"':''} tabindex="-1" aria-label="${s.name}" hidden></a>`).join('')}</div>
      <a class="folio-print-hit" draggable="false" aria-hidden="true" tabindex="-1"></a>
      <a class="folio-hit" draggable="false" aria-hidden="true" tabindex="-1"></a>
      <div class="folio-pin" aria-hidden="true"><i></i><span></span></div>
      <div class="folio-glass" aria-hidden="true"><svg viewBox="0 0 70 70" fill="none"><path d="M20 9H9v11m41-11h11v11m0 30v11H50M9 50v11h11" stroke="currentColor"/><path d="M30 35h10m-5-5v10" stroke="currentColor" opacity=".7"/></svg></div>
      <div class="folio-copy"><p class="folio-edition"><b></b><i></i><span></span></p><div class="folio-word"><span lang="en"></span><sup aria-hidden="true"></sup></div><p class="folio-cname"></p><a class="folio-open"></a></div>
      <nav class="folio-selector" aria-label="展场章节">
        <div class="folio-ruler" aria-hidden="true"><i></i><b></b></div>
        ${chapters.map(i=>`<button type="button" class="folio-stop" data-stop="${i}" style="--pos:${stops[i].at*100}%" aria-label="移至${layers[stops[i].layer]}"><i></i><span>${layers[stops[i].layer]}</span></button>`).join('')}
      </nav>
      <div class="folio-controls"><span class="folio-drag-hint"><i aria-hidden="true">◎</i><span class="drag-desktop">滚轮或拖动 · 向内探索</span><span class="drag-touch">滑动 · 向内探索</span></span><button type="button" class="folio-next"></button></div>
      <div class="folio-live folio-sr" aria-live="polite"></div></div></section>`;
    const runway=root.querySelector('.folio-runway'), stage=runway.firstElementChild;
    const canvas=stage.querySelector('canvas'), flats=[...stage.querySelectorAll('.folio-neg')];
    const pin=stage.querySelector('.folio-pin'),buttons=[...stage.querySelectorAll('.folio-stop')];
    const hit=stage.querySelector('.folio-hit'),open=stage.querySelector('.folio-open'),copy=stage.querySelector('.folio-copy');
    const neighbours=[...stage.querySelectorAll('.folio-neighbour')];
    const disposeIndex=window.FolioIndex.mount(stage,window.PortfolioParts.catalogue);
    const shelf=window.WorkShelf.mount(stage,window.PortfolioParts.catalogue);
    const indexDialog=document.querySelector('dialog.work-index');
    neighbours.forEach((link,i)=>{link.style.zIndex=String(neighbours.length-i);});
    const next=stage.querySelector('.folio-next'),live=stage.querySelector('.folio-live');
    const printHit=stage.querySelector('.folio-print-hit'), glass=stage.querySelector('.folio-glass');

    const reduce=matchMedia('(prefers-reduced-motion: reduce)'),fine=matchMedia('(hover:hover) and (pointer:fine)');
    const controller=new AbortController(),on={signal:controller.signal},passive={...on,passive:true};
    let world=null, running=true, raf=0, width=1,height=1, travel=1,origin=0,active=-1;
    let prevTime=0,prevP=-1,v=0, targetX=0,targetY=0,x=0,y=0,drag=null,consumeClick=false;
    let bounds=null, printBounds=null, hover=false;

    function measure(){
      const r=runway.getBoundingClientRect(),box=stage.getBoundingClientRect();
      width=box.width;height=box.height;origin=r.top+scrollY;travel=Math.max(1,r.height-height);prevP=-1;request();
    }
    function go(i,opts={}){
      window.scrollTo({top:origin+stops[i].at*travel,behavior:opts.behavior||(reduce.matches?'instant':'smooth')});
    }
    const seek=(slug,options)=>{const i=stops.findIndex(s=>s.slug===slug);if(i>=0)go(i,options);};
    const quad=()=>bounds;
    navigate=seek;getQuad=quad;getPrint=()=>printBounds;
    function select(i){
      if(i===active)return;
      const first=active===-1;
      active=i;const s=stops[i];stage.dataset.slug=s.slug;stage.dataset.layer=String(s.layer+1);
      copy.querySelector('.folio-edition b').textContent=media[i];
      copy.querySelector('.folio-edition span').textContent=s.category;
      copy.querySelector('.folio-word span').textContent=s.title;
      copy.querySelector('.folio-word sup').textContent=num(i);
      copy.querySelector('.folio-cname').textContent=s.name;

      open.innerHTML=(s.layer===0?'查看作品':s.layer===1?'阅读介绍':'打开联系方式')+' <i aria-hidden="true">↗</i>';
      for(const el of [open,hit,printHit]){
        el.href=href(s);if(!s.layer)el.dataset.work=s.slug;else delete el.dataset.work;
        el.setAttribute('aria-label',open.textContent.trim()+' · '+s.name);
      }
      if(s.layer===0){
        for(const el of [open,hit,printHit]){el.removeAttribute('href');delete el.dataset.work;}
      }
      pin.querySelector('span').textContent=s.detail;
      buttons.forEach(btn=>{if(stops[Number(btn.dataset.stop)].layer===s.layer)btn.setAttribute('aria-current','step');else btn.removeAttribute('aria-current');});
      const nextChapter=chapters[(s.layer+1)%chapters.length];
      next.textContent=i===stops.length-1?'返回入口　↶':'向前 · '+layers[stops[nextChapter].layer]+'　›';
      live.textContent=s.layer===0?'精选作品':layers[s.layer];
      if(!first&&!reduce.matches)copy.animate([{opacity:.35},{opacity:1}],{duration:240,easing:'ease-out'});
    }
    function flatLayout(p) {
      let selected,anchor;
      const layout=window.FolioJourney.perspective(p,width/height);
      const quads=[];
      for(const el of flats){
        const i=Number(el.dataset.flat), station=layout.stations[i], near=station.scale;
        el.hidden=station.distance<1.8 || near<.14;
        if(el.hidden)continue;
        const w=Math.min(width*(width/height<.84?.84:.44),height*.78)*near,h=w*290/360;
        const cx=width*(station.x-x*.033*near),cy=height*(station.y-y*.023*near);
        el.style.width=w+'px';el.style.transform=`translate(${cx-w/2}px,${cy-h/2}px)`;
        el.style.opacity=String(clamp(.4+.6*near,.4,1));
        quads[i]=[[-.35,-.42],[.35,-.42],[.35,.42],[-.35,.42]].map(([u,v])=>[(cx+u*w)/width*100,(cy+v*h)/height*100]);
        if(i===active){selected=quads[i];anchor=[cx/width*100,cy/height*100];}
      }
      project(selected,anchor,null);
      projectNeighbours(i=>quads[i]);
    }
    function projectNeighbours(getQuad){
      neighbours.forEach((link,i)=>{
        const quad=i===active||stops[i].layer===0?null:getQuad(i);
        if(!quad || !quad.every(pt=>pt.every(Number.isFinite))){link.hidden=true;return;}
        const xs=quad.map(pt=>pt[0]),ys=quad.map(pt=>pt[1]);
        const w=Math.min(100,Math.max(...xs))-Math.max(0,Math.min(...xs));
        const h=Math.min(100,Math.max(...ys))-Math.max(0,Math.min(...ys));
        link.hidden=w*width<2200 || h*height<2200;
        if(!link.hidden)link.style.clipPath='polygon('+quad.map(([u,v])=>u.toFixed(2)+'% '+v.toFixed(2)+'%').join(',')+')';
      });
    }
    function project(q,anchor,plate){
      printBounds=active<3 && plate?.length===4 && plate.every(pt=>pt.length===2 && pt.every(Number.isFinite)) ? plate : null;
      printHit.style.visibility=printBounds?'visible':'hidden';
      if(printBounds)printHit.style.clipPath='polygon('+printBounds.map(([u,v])=>u.toFixed(2)+'% '+v.toFixed(2)+'%').join(',')+')';
      bounds=q?.length===4&&q.every(pt=>Array.isArray(pt)&&pt.length===2&&pt.every(Number.isFinite))?q:null;
      if(!bounds){hit.style.visibility=pin.style.visibility='hidden';return;}
      hit.style.visibility='visible';hit.style.clipPath='polygon('+q.map(([a,b])=>a.toFixed(2)+'% '+b.toFixed(2)+'%').join(',')+')';
      const [u,w]=Array.isArray(anchor)&&anchor.length===2&&anchor.every(Number.isFinite) ? anchor :
        [(q[0][0]+q[2][0])/2,(q[0][1]+q[2][1])/2];
      const visible=u>4&&u<82&&w>(width<680?15:12)&&w<64;
      pin.style.visibility=visible?'visible':'hidden';
      if(visible)pin.style.transform='translate('+Math.round(u/100*width)+'px,'+Math.round(w/100*height)+'px)';
    }
    function dropWorld(){const old=world;world=null;old?.dispose?.();delete canvas.dataset.ready;canvas.style.opacity='0';stage.dataset.renderer='photographic';}
    function mountWorld(){
      dropWorld();delete canvas.dataset.failed;
      if(!reduce.matches&&window.FolioWorld&&(location.protocol!=='file:'||window.FolioOfflinePlates)){
        try{world=window.FolioWorld.mount(canvas);}catch{world=null;}
      }
      request();
    }
    function request(){if(running&&!raf&&!document.hidden)raf=requestAnimationFrame(tick);}
    function tick(t){
      raf=0;if(!running||document.hidden||indexDialog.open)return;
      const dt=Math.min(.07,Math.max(.001,(t-prevTime)/1000||.016));prevTime=t;
      const p=clamp((scrollY-origin)/travel),gain=1-Math.exp(-dt*11);
      const speed=prevP<0?0:clamp((p-prevP)/dt,-1,1);v+=(speed-v)*gain;
      x+=(targetX-x)*gain;y+=(targetY-y)*gain;
      stage.style.setProperty('--look-x',x.toFixed(4));stage.style.setProperty('--look-y',y.toFixed(4));
      if(prevP!==p){stage.dataset.progress=p.toFixed(4);stage.style.setProperty('--journey',p);
        select(window.FolioJourney.perspective(p,width/height).active);prevP=p;
      }
      if(world){try{if(canvas.dataset.failed==='true') dropWorld();else world.update({progress:p,x,y,velocity:v,time:t*.001,hover:hover?1:0});}catch{dropWorld();}}
      if(world&&canvas.dataset.ready==='true'){
        stage.dataset.renderer='webgl';
        project(world.activeQuad?.(),world.stationAnchor?.(active),null);
        projectNeighbours(i=>world.stationQuad(i));
        shelf.update(window.PortfolioParts.catalogue.map((_,i)=>world.workQuad(i)),true,p);
      }else{
        const stopsForMotion=[...window.FolioJourney.workStops,stops[3].at,1];
        const flatP=reduce.matches?stopsForMotion.reduce((a,b)=>Math.abs(b-p)<Math.abs(a-p)?b:a):p;
        flatLayout(flatP);
        shelf.update(window.FolioJourney.flatWorkQuads(flatP,width/height,x,y),false,p);
      }
      if(world||Math.abs(x-targetX)+Math.abs(y-targetY)+Math.abs(v)>.001)request();
    }
    function begin(e){
      consumeClick=false;
      if(!e.isPrimary||e.button!==0||e.pointerType==='touch'||e.target.closest('button,.folio-open'))return;
      drag={id:e.pointerId,startY:e.clientY,startX:e.clientX,scroll:scrollY,moved:false};
    }
    function move(e){
      if(!drag&&!stage.contains(e.target))return;
      if(drag?.id===e.pointerId){
        const dy=e.clientY-drag.startY,dx=e.clientX-drag.startX;
        if(!drag.moved&&Math.abs(dy)>6&&Math.abs(dy)>=Math.abs(dx)*.6){
          drag.moved=true;stage.setPointerCapture(e.pointerId);stage.dataset.dragging='true';
        }
        if(drag.moved){window.scrollTo({top:clamp(drag.scroll+dy*travel/(height*3.1),origin,origin+travel),behavior:'instant'});request();}
      }
      if(e.pointerType==='touch'||!fine.matches||reduce.matches)return;
      const box=stage.getBoundingClientRect();
      targetX=clamp((e.clientX-box.left)/width*2-1,-1,1);targetY=clamp((e.clientY-box.top)/height*2-1,-1,1);
      hover=!!e.target.closest('.folio-hit,.folio-print-hit,.folio-open')&&!drag?.moved;
      const inspect=!!e.target.closest('.folio-hit,.folio-print-hit')&&active<3&&!drag?.moved;
      glass.toggleAttribute('data-inspect',inspect);
      if(inspect)glass.style.transform=`translate(${e.clientX-box.left}px,${e.clientY-box.top}px) translate(-50%,-50%)`;
      request();
    }
    function end(e){
      if(!drag||e.pointerId!==drag.id)return;
      consumeClick=drag.moved;drag=null;delete stage.dataset.dragging;
      if(stage.hasPointerCapture(e.pointerId)) stage.releasePointerCapture(e.pointerId);
    }
    stage.addEventListener('pointerdown',begin,on);
    window.addEventListener('pointermove',move,passive);
    window.addEventListener('pointerup',end,on);window.addEventListener('pointercancel',end,on);
    stage.addEventListener('lostpointercapture',end,on);
    window.addEventListener('blur',()=>{if(drag)end({pointerId:drag.id});},on);
    stage.addEventListener('pointerleave',()=>{glass.removeAttribute('data-inspect');if(!drag){targetX=targetY=0;hover=false;request();}},passive);
    stage.addEventListener('click',e=>{if(consumeClick&&e.detail){consumeClick=false;e.preventDefault();e.stopPropagation();}}, {...on,capture:true});
    stage.addEventListener('dragstart',e=>e.preventDefault(),on);
    buttons.forEach(btn=>btn.addEventListener('click',()=>go(Number(btn.dataset.stop)),on));
    next.addEventListener('click',()=>go(chapters[(stops[active].layer+1)%chapters.length]),on);
    window.addEventListener('scroll',request,passive);
    indexDialog.addEventListener('close',()=>{prevTime=0;request();},on);
    window.addEventListener('keydown',e=>{
      if(indexDialog.open||e.defaultPrevented||e.altKey||e.ctrlKey||e.metaKey||document.querySelector('#ref-intro')||document.documentElement.classList.contains('folio-boot'))return;
      if(['ArrowDown','ArrowRight','ArrowUp','ArrowLeft'].includes(e.key)){
        e.preventDefault();
        const points=[...window.FolioJourney.workStops,stops[3].at,1], p=clamp((scrollY-origin)/travel);
        const forward=['ArrowDown','ArrowRight'].includes(e.key);
        const at=forward?(points.find(t=>t>p+.006)??1):([...points].reverse().find(t=>t<p-.006)??0);
        window.scrollTo({top:origin+at*travel,behavior:reduce.matches?'instant':'smooth'});
      }
    },on);
    reduce.addEventListener('change',()=>{targetX=targetY=x=y=0;mountWorld();},on);
    document.addEventListener('visibilitychange',()=>{if(!document.hidden){prevTime=0;request();}},on);
    canvas.addEventListener('webglcontextlost',()=>{canvas.dataset.failed='true';request();},on);
    const resize=new ResizeObserver(measure);resize.observe(stage);resize.observe(runway);
    measure();select(0);mountWorld();
    return ()=>{running=false;drag=null;if(navigate===seek){navigate=null;getQuad=null;getPrint=null;}shelf.dispose();disposeIndex();controller.abort();resize.disconnect();cancelAnimationFrame(raf);world?.dispose?.();};
  }
  window.RefPoster={mount,hasStation:slug=>stops.some(s=>s.slug===slug),scrollToWork:(slug,opts)=>navigate?.(slug,opts),activeQuad:()=>getQuad?.(),printQuad:()=>getPrint?.()};
})();

