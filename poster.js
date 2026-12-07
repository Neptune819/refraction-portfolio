(() => {
  'use strict';

  const works = [
    {slug:'lunaria', title:'Lunaria', name:'银叶', medium:'Botanical collage', kind:'植物拼贴'},
    {slug:'phase', title:'Phase Shift', name:'相位', medium:'Optical study', kind:'光学构成'},
    {slug:'strata', title:'Strata', name:'层理', medium:'Contour study', kind:'地形线刻'}
  ];
  const number = i => String(i + 1).padStart(2,'0');
  const clamp = (v,a=0,b=1) => Math.max(a,Math.min(b,v));
  let jumpTo, getQuad;

  // A lightweight folded-paper renderer for devices without WebGL and for reduced motion.
  function paperModels() {
    const fan=[],loop=[],strata=[];
    const face=(model,points,rgb)=>model.push({points,rgb});
    const cream=[247,242,224], blue=[31,61,196], pale=[162,178,232], rim=[217,205,180];
    function wing(i,t) {
      const f=i/36;
      const angle=-1.85+f*3.96;
      const length=1.58+1.4*Math.pow(Math.sin(Math.PI*f),.67)+.24*Math.cos(f*9);
      return [-.6+Math.cos(angle)*t*length, -.18+Math.sin(angle)*t*length*.81,
        .36*Math.sin(angle*1.5)*t+(i%2)*.29*t+.42*t*t];
    }
    for(let i=0;i<36;i++) {
      for(let j=0;j<4;j++) {
        const a=.13+j*.218,b=a+.218;
        face(fan,[wing(i,a),wing(i+1,a),wing(i+1,b),wing(i,b)],
          i%7===0?blue:i%2?rim:cream);
      }
    }
    function band(i,side) {
      const a=Math.PI*2*i/52;
      const s=side*.52;
      const r=1.75+s*Math.cos(a*1.5+.3)+(i%2)*.06;
      return [Math.cos(a)*r*1.25,Math.sin(a)*r*.83,
        .47*Math.sin(2*a-.4)+s*Math.sin(a*1.5+.3)];
    }
    for(let i=0;i<52;i++) {
      face(loop,[band(i,-1),band(i,1),band(i+1,1),band(i+1,-1)],
        i<18?blue:i<26?pale:i<35?cream:i%2?[69,99,226]:blue);
    }
    const slices=16,sides=36;
    function contour(i,j,inside,bottom) {
      const a=j/sides*Math.PI*2, f=i/(slices-1);
      const wave=.17*Math.sin(a*3+f*.9)+.09*Math.cos(a*5-f);
      const r=(inside?.72:1.8)+wave+f*.10;
      return [1.32*r*Math.cos(a)+(f-.5)*.63,
        (f-.5)*1.84-(bottom?.052:0), r*Math.sin(a)*.97];
    }
    for(let i=0;i<slices;i++) for(let j=0;j<sides;j++) {
      const top=i===4?blue:cream,edge=i===4?blue:rim;
      face(strata,[contour(i,j,false,false),contour(i,j+1,false,false),contour(i,j+1,true,false),contour(i,j,true,false)],top);
      for(const inside of [false,true]) face(strata,[contour(i,j,inside,false),contour(i,j+1,inside,false),contour(i,j+1,inside,true),contour(i,j,inside,true)],edge);
    }
    return [fan,loop,strata];
  }

  function drawPaper(canvas,models,p,x,y) {
    const box=canvas.getBoundingClientRect(), w=box.width,h=box.height, dpr=Math.min(1.6,devicePixelRatio||1);
    if(!w||!h)return;
    const cols=Math.round(w*dpr),rows=Math.round(h*dpr);
    if(canvas.width!==cols||canvas.height!==rows){canvas.width=cols;canvas.height=rows;}
    const ctx=canvas.getContext('2d');
    ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);
    const phone=w/h<.88;
    const size=Math.min(w*(phone?.181:.101),h*(phone?.13:.197));
    const station=p*2;
    for(let k=0;k<3;k++){
      const distance=station-k;
      if(Math.abs(distance)>1)continue;
      const alpha=clamp((.94-Math.abs(distance))/.57);
      if(alpha<=0)continue;
      const cx=w*(phone?.548:.708)-distance*w*.82+x*size*.13;
      const cy=h*(phone?.471:.468)-distance*h*.12+y*size*.055;
      const scale=size*(1+distance*.19);
      const ax=[-.28,-.5,.51][k]+y*.20, ay=[-.64,.07,.25][k]+x*.36+distance*.75,az=[-.34,-.58,.10][k]+distance*.14;
      const sx=Math.sin(ax),cxA=Math.cos(ax),sy=Math.sin(ay),cyA=Math.cos(ay),sz=Math.sin(az),cz=Math.cos(az);
      function rotate(pos){
        const [px,py,pz]=pos;
        const y1=py*cxA-pz*sx,z1=py*sx+pz*cxA;
        const x1=px*cyA+z1*sy,z=-px*sy+z1*cyA;
        return [x1*cz-y1*sz,x1*sz+y1*cz,z];
      }
      ctx.save();ctx.globalAlpha=alpha;
      const parts=models[k].map(f=>{
        const points=f.points.map(rotate);
        return {points,rgb:f.rgb,z:points.reduce((a,b)=>a+b[2],0)/points.length};
      }).sort((a,b)=>a.z-b.z);
      for(const {points,rgb} of parts) {
        const [a,b,c]=points;
        const u=b.map((n,i)=>n-a[i]),v=c.map((n,i)=>n-a[i]);
        const n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
        const length=Math.hypot(...n)||1,sign=n[2]<0?-1:1;
        const light=.67+.36*Math.max(0,(-n[0]*.39+n[1]*.68+n[2]*.62)*sign/length);
        const color='rgb('+rgb.map(value=>Math.min(255,Math.round(value*light))).join(',')+')';
        ctx.fillStyle=color;ctx.strokeStyle=color;ctx.lineWidth=.48;ctx.beginPath();
        points.forEach(([xx,yy,z],i)=>{
          const f=scale*8/(8-z);
          const dx=cx+xx*f,dy=cy-yy*f;
          if(i)ctx.lineTo(dx,dy);else ctx.moveTo(dx,dy);
        });
        ctx.closePath();ctx.fill();ctx.stroke();
      }
      ctx.restore();
    }
  }

  function backgroundTitle(work,i) {
    const id='word-'+i;
    return '<div class="folio-backword '+id+'" aria-hidden="true"><span class="folio-typo-face">'+work.title+'</span></div>';
  }
  function info(work,i) {
    return '<div class="folio-titleplate" data-title="'+i+'" aria-hidden="true"><div class="folio-medium"><span>'+work.kind+'</span><b>/</b><span>'+work.medium+'</span></div><div class="folio-cname">'+work.name+'</div></div>';
  }
  function choice(work,i) {
    return '<button type="button" class="folio-stop" data-stop="'+i+'" aria-label="滚动至作品 '+number(i)+' '+work.title+' '+work.name+'"><span>'+number(i)+'</span><em>'+work.name+'</em></button>';
  }
  function mount(root){
    root.innerHTML='<section class="folio-runway" aria-label="Rén 个人作品展场"><div class="folio-stage" data-slug="lunaria" data-renderer="paper">'+
      '<h1 class="folio-sr">Rén 个人视觉作品集</h1><div class="folio-field" aria-hidden="true"></div>'+
      '<div class="folio-press"><span>作品选集</span><i></i><span lang="en">Selected Works</span></div>'+
      '<div class="folio-backtype">'+works.map(backgroundTitle).join('')+'</div><canvas class="folio-paper-model" aria-hidden="true"></canvas><canvas class="folio-world" aria-hidden="true"></canvas>'+
      '<a class="folio-hit" href="#work/lunaria" data-work="lunaria" aria-hidden="true" tabindex="-1"></a>'+
      '<div class="folio-caption-sheet" aria-hidden="true"></div><div class="folio-copy">'+works.map(info).join('')+'</div>'+
      '<a class="folio-open" href="#work/lunaria" data-work="lunaria"><span>查看作品</span><i aria-hidden="true">↗</i></a>'+
      '<div class="folio-controls"><button type="button" class="folio-next"><i aria-hidden="true">↓</i><span>滚动探索</span></button><div class="folio-ruler" aria-hidden="true"><i></i></div><nav class="folio-selector" aria-label="选择作品">'+works.map(choice).join('')+'</nav></div>'+
      '<div class="folio-live folio-sr" aria-live="polite"></div></div></section>';
    const runway=root.firstElementChild,stage=runway.firstElementChild,canvas=stage.querySelector('.folio-world'),paper=stage.querySelector('.folio-paper-model');
    const list=selector=>[...stage.querySelectorAll(selector)];
    const titles=list('.folio-titleplate'),words=list('.folio-backword'),stops=list('.folio-stop'),links=list('a[data-work]');
    const next=stage.querySelector('.folio-next'), announce=stage.querySelector('.folio-live');
    const reduce=matchMedia('(prefers-reduced-motion: reduce)'),fine=matchMedia('(hover:hover) and (pointer:fine)');
    const abort=new AbortController(),on={signal:abort.signal},passive={...on,passive:true};
    let width=0,height=0,top=0,distance=1,frame=0,previousTime=0;
    let x=0,y=0,tx=0,ty=0,p=-1,velocity=0,active=-1,hover=false,running=true,world=null,models;
    function request(){if(running&&!frame&&!document.hidden)frame=requestAnimationFrame(tick);}
    function dimensions(){
      const box=runway.getBoundingClientRect(); width=stage.clientWidth;height=stage.clientHeight;
      top=scrollY+box.top;distance=Math.max(1,box.height-height);p=-1;request();
    }
    function travel(i,options={}){
      window.scrollTo({top:top+clamp(i/2)*distance,behavior:options.behavior || (reduce.matches?'instant':'smooth')});
    }
    const navigate=(slug,options)=>{const i=works.findIndex(work=>work.slug===slug);if(i>=0)travel(i,options);};
    jumpTo=navigate;getQuad=()=>world?.activeQuad?.();
    function place(progress){
      const station=progress*2,selected=Math.round(station);
      stage.dataset.progress=progress.toFixed(4);stage.style.setProperty('--journey',progress);
      words.forEach((word,i)=>{
        const d=station-i;
        word.style.setProperty('--pass',reduce.matches?0:d.toFixed(3));
        word.style.opacity=clamp((.69-Math.abs(d))/.33).toFixed(3);
        titles[i].hidden=i!==selected;
      });
      if(active===selected)return;
      active=selected;
      const work=works[active];stage.dataset.slug=work.slug;
      links.forEach(a=>{a.href='#work/'+work.slug;a.dataset.work=work.slug;a.setAttribute('aria-label','查看作品 '+work.title+' · '+work.name);});
      stops.forEach((button,i)=>{if(i===active)button.setAttribute('aria-current','step');else button.removeAttribute('aria-current');});
      next.querySelector('span').textContent=active===2?'回到开头':'滚动探索';
      next.querySelector('i').textContent=active===2?'↑':'↓';
      next.setAttribute('aria-label',active===2?'滚动回到第一件作品':'滚动至下一件作品');
      announce.textContent='作品 '+number(active)+' / 03，'+work.title+'，'+work.name;
    }
    function tick(now){
      frame=0;if(!running||document.hidden)return;
      const dt=Math.min(.065,(now-previousTime)/1000||.016);previousTime=now;
      const value=clamp((scrollY-top)/distance),moved=p!==value, prev=p<0?value:p;
      const ease=1-Math.exp(-dt*9);
      velocity+=(clamp((value-prev)/Math.max(.01,dt),-1,1)-velocity)*ease;
      if(Math.abs(velocity)<.0002)velocity=0;
      const ex=x,ey=y;x+=(tx-x)*ease;y+=(ty-y)*ease;
      if(Math.abs(x-tx)<.0002)x=tx;if(Math.abs(y-ty)<.0002)y=ty;
      const pointed=ex!==x||ey!==y;
      if(pointed){stage.style.setProperty('--look-x',x.toFixed(4));stage.style.setProperty('--look-y',y.toFixed(4));}
      if(moved){place(value);p=value;}
      const rendererBefore=stage.dataset.renderer;
      if(world){
        try{
          if(canvas.dataset.failed==='true')dropWorld();
          else world.update({progress:p,x,y,velocity,time:now/1000,hover:hover?1:0});
        }catch{dropWorld();}
      }
      const renderer=canvas.dataset.ready==='true'?'webgl':'paper';
      if(renderer!==rendererBefore)stage.dataset.renderer=renderer;
      if(renderer==='paper'&&(moved||pointed||renderer!==rendererBefore)){
        models ||= paperModels();drawPaper(paper,models,p,x,y);
      }
      if(world||velocity||x!==tx||y!==ty)request();
    }
    function point(event){
      if(event.pointerType==='touch'||reduce.matches||!fine.matches)return;
      const box=stage.getBoundingClientRect();
      tx=clamp(2*(event.clientX-box.left)/width-1,-1,1);ty=clamp(2*(event.clientY-box.top)/height-1,-1,1);
      hover=!!event.target.closest('a[data-work]');request();
    }
    function leave(){tx=0;ty=0;hover=false;request();}
    function dropWorld(){
      const old=world;world=null;old?.dispose?.();delete canvas.dataset.ready;canvas.style.opacity='0';
    }
    function loadWorld(){
      dropWorld();delete canvas.dataset.failed;
      if(!reduce.matches&&window.FolioWorld){try{world=window.FolioWorld.mount(canvas);}catch{}}
      p=-1;request();
    }
    stage.addEventListener('pointermove',point,passive);stage.addEventListener('pointerleave',leave,passive);
    next.addEventListener('click',()=>travel(active===2?0:active+1),on);
    stops.forEach((button,i)=>button.addEventListener('click',()=>travel(i),on));
    window.addEventListener('scroll',request,passive);
    window.addEventListener('keydown',event=>{
      if(event.defaultPrevented||event.altKey||event.metaKey||event.ctrlKey||document.querySelector('#ref-intro')||!['ArrowLeft','ArrowRight'].includes(event.key))return;
      event.preventDefault();travel(clamp(active+(event.key==='ArrowRight'?1:-1),0,2));
    },on);
    document.addEventListener('visibilitychange',request,on);
    reduce.addEventListener('change',()=>{leave();loadWorld();},on);
    canvas.addEventListener('webglcontextlost',()=>{if(world){canvas.dataset.failed='true';request();}},on);
    const resize=new ResizeObserver(dimensions);resize.observe(runway);resize.observe(stage);
    dimensions();place(clamp((scrollY-top)/distance));loadWorld();
    return ()=>{running=false;if(jumpTo===navigate){jumpTo=null;getQuad=null;}abort.abort();resize.disconnect();cancelAnimationFrame(frame);world?.dispose?.();};
  }
  window.RefPoster={mount,scrollToWork:(slug,options)=>jumpTo?.(slug,options),activeQuad:()=>getQuad?.()};
})();
