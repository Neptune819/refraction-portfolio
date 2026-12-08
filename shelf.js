(() => {
  'use strict';
  const galleries = new WeakMap();
  const planeWidth = 400, planeHeight = 348;

  // Project a 400 × 348 plane (including its caption) onto four measured
  // screen corners. The perspective division preserves the cover's proportions.
  function transformFor(quad, width, height) {
    const [[ax,ay],[bx,by],[cx,cy],[dx,dy]] =
      quad.map(([x,y]) => [x*width/100,y*height/100]);
    const ex=bx-cx, ey=by-cy, fx=dx-cx, fy=dy-cy;
    const kx=ax-bx+cx-dx, ky=ay-by+cy-dy;
    const det=ex*fy-fx*ey;
    if (Math.abs(det)<.01) return null;
    const g=(kx*fy-fx*ky)/det, h=(ex*ky-kx*ey)/det;
    if (1+g<=0 || 1+h<=0 || 1+g+h<=0) return null;
    return 'matrix3d('+[
      (bx-ax+g*bx)/planeWidth,(by-ay+g*by)/planeWidth,0,g/planeWidth,
      (dx-ax+h*dx)/planeHeight,(dy-ay+h*dy)/planeHeight,0,h/planeHeight,
      0,0,1,0,ax,ay,0,1
    ].join(',')+')';
  }

  function makePlane(work,index,count) {
    const anchor=document.createElement('a');
    anchor.className='scene-work-plane';
    anchor.dataset.sceneWork=anchor.dataset.work=work.slug;
    anchor.href=work.href;
    anchor.setAttribute('aria-label','查看作品 · '+work.name);
    anchor.style.zIndex=String(count-index);
    anchor.hidden=true;
    anchor.draggable=false;

    const image=new Image();
    image.className='scene-work-image';
    image.alt='';
    image.decoding='async';
    image.draggable=false;
    // The textured WebGL plane already carries its cover. Load this image on
    // demand only when the visible scene is using the photographic fallback.
    image.dataset.src=work.cover;
    const caption=document.createElement('span');
    caption.className='scene-work-caption';
    const number=document.createElement('small');
    number.textContent=String(index+1).padStart(2,'0');
    const title=document.createElement('strong');
    title.textContent=work.name;
    const arrow=document.createElement('span');
    arrow.textContent='↗';
    caption.append(number,title,arrow);
    const face=document.createElement('span');
    face.className='scene-work-face';
    face.setAttribute('aria-hidden','true');
    face.append(image,caption);
    anchor.append(face);
    return {work,anchor,image,quad:null};
  }

  function mount(stage,works) {
    galleries.get(stage)?.dispose();
    const layer=document.createElement('nav');
    layer.className='scene-work-layer';
    layer.setAttribute('aria-label','展场中的作品');
    const hero=document.createElement('div');
    hero.className='scene-gallery-hero';
    hero.setAttribute('aria-hidden','true');
    hero.innerHTML='<span>刘明昊　/　LIU MINGHAO</span><strong lang="en">Portfolio<i>.</i></strong>';
    const entries=works.map((work,i)=>makePlane(work,i,works.length));
    layer.append(...entries.map(item=>item.anchor));
    stage.append(hero,layer);
    stage.classList.add('has-scene-works');
    let initialized=false, pendingFocus=null;

    function update(quads,webgl,progress=0) {
      layer.dataset.renderMode=webgl?'webgl':'flat';
      hero.style.opacity=String(Math.max(0,1-progress/.16));
      const width=stage.clientWidth, height=stage.clientHeight;
      if (!width || !height) return;
      for (let i=0;i<entries.length;i++) {
        const item=entries[i], q=quads?.[i];
        item.quad=null;
        let transform=null, focusable=false;
        if(q?.length===4 && q.every(pt=>pt.length===2 && pt.every(Number.isFinite))) {
          const xs=q.map(pt=>pt[0]), ys=q.map(pt=>pt[1]);
          const visibleWidth=(Math.min(100,Math.max(...xs))-Math.max(0,Math.min(...xs)))*width/100;
          const visibleHeight=(Math.min(100,Math.max(...ys))-Math.max(0,Math.min(...ys)))*height/100;
          if(visibleWidth>=3 && visibleHeight>=3) {
            transform=transformFor(q,width,height);
            focusable=visibleWidth>=24 && visibleHeight>=24;
          }
        }
        item.anchor.hidden=!transform;
        if(!transform)continue;
        item.quad=q;
        item.anchor.tabIndex=focusable?0:-1;
        item.anchor.style.transform=transform;
        if(!webgl && !item.image.hasAttribute('src'))item.image.src=item.image.dataset.src;
      }
      initialized ||= entries.some(item=>item.quad);
      if(pendingFocus){
        const item=entries.find(entry=>entry.work.slug===pendingFocus);
        if(item?.quad){
          item.anchor.focus({preventScroll:true});
          pendingFocus=null;
        }
      }
    }
    function focusWork(slug) {
      const item=entries.find(entry=>entry.work.slug===slug);
      if(!item)return false;
      if(item.quad){item.anchor.focus({preventScroll:true});return true;}
      if(!initialized){pendingFocus=slug;return true;}
      return false;
    }
    function dispose() {
      pendingFocus=null;
      layer.remove();hero.remove();stage.classList.remove('has-scene-works');
      galleries.delete(stage);
    }
    galleries.set(stage,{focusWork,quad:slug=>entries.find(entry=>entry.work.slug===slug)?.quad||null,dispose});
    return {update,dispose};
  }
  window.WorkShelf={
    mount, focusWork:(stage,slug)=>galleries.get(stage)?.focusWork(slug) || false,
    quad:(stage,slug)=>galleries.get(stage)?.quad(slug) || null
  };
})();

