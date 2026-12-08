/* Photographic emulsion: sample the plate once; lift ink at the point of contact. */
(() => {
  'use strict';

  const plates = new Map();
  const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
  const lerp = (a, b, t) => a + (b - a) * t;

  function loadPlate(slug) {
    if (plates.has(slug)) return plates.get(slug);
    const data = { atlas: null, tones: null };
    plates.set(slug, data);
    const source = location.protocol === 'file:' ? window.FolioOfflinePlates?.['folio-'+slug] : 'assets/folio-' + slug + '.webp';
    if (!source) return data;
    const image = new Image();
    image.onload = () => {
      const atlas = document.createElement('canvas');
      atlas.width = 768;
      atlas.height = Math.max(1, Math.round(atlas.width * image.height / image.width));
      const ctx = atlas.getContext('2d', {willReadFrequently: true});
      if (!ctx) return;
      ctx.drawImage(image, 0, 0, atlas.width, atlas.height);
      try {
        data.tones = ctx.getImageData(0, 0, atlas.width, atlas.height).data;
        data.atlas = atlas;
      } catch { /* The static photograph remains interactive through the camera. */ }
    };
    image.src = source;
    return data;
  }

  // Recover local texture coordinates on the projected quadrilateral, including shear.
  function plateUV(quad, x, y) {
    const [a,b,c,d] = quad;
    const bx=b[0]-a[0], by=b[1]-a[1], dx=d[0]-a[0], dy=d[1]-a[1];
    const kx=a[0]-b[0]+c[0]-d[0], ky=a[1]-b[1]+c[1]-d[1];
    let u=.5, v=.5;
    for (let i=0;i<3;i++) {
      const rx=x-a[0]-bx*u-dx*v-kx*u*v, ry=y-a[1]-by*u-dy*v-ky*u*v;
      const ux=bx+kx*v, uy=by+ky*v, vx=dx+kx*u, vy=dy+ky*u;
      const det=ux*vy-uy*vx;
      if (Math.abs(det)<.00001) return null;
      u+=(rx*vy-ry*vx)/det;
      v+=(ux*ry-uy*rx)/det;
    }
    return u>=0 && u<=1 && v>=0 && v<=1 ? [u,v] : null;
  }

  let published = null;
  const settings = {
    // Different cut angles keep the pulled material related to its source print.
    lunaria: { tilt: -.30, ribs: 13, ink: '#788cff' },
    phase:   { tilt:  .32, ribs: 19, ink: '#4d69ff' },
    strata:  { tilt: -.14, ribs: 11, ink: '#8eb2ff' }
  };

  function mount(stage) {
    if (!stage) return () => {};
    const fine = matchMedia('(hover:hover) and (pointer:fine)');
    const reduced = matchMedia('(prefers-reduced-motion:reduce)');
    const canvas = document.createElement('canvas');
    canvas.className = 'folio-emulsion';
    canvas.setAttribute('aria-hidden','true');
    canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;z-index:2;pointer-events:none';
    const ctx = canvas.getContext('2d');
    if (!ctx) return () => {};
    if (fine.matches && !reduced.matches) {
      for (const slug of Object.keys(settings)) loadPlate(slug);
    }
    stage.append(canvas);

    const sample = { x:.5, y:.5, dx:1, dy:0, strength:0, phase:0 };
    published = sample;
    let w = 0, h = 0, ox = 0, oy = 0, frame = 0, alive = true;
    let old = null, pending = null, previousStamp = null, energy = 0, pathLength = 0;
    let currentSlug = '', head = null, traces = [], flakes = [];

    function clear() {
      old = null; pending = null; head = null; previousStamp = null;
      energy = 0; traces = []; flakes = []; sample.strength = 0;
      cancelAnimationFrame(frame); frame = 0; ctx.clearRect(0,0,w,h);
    }
    function resize() {
      const rect = stage.getBoundingClientRect();
      w=rect.width; h=rect.height; ox=rect.left; oy=rect.top;
      const dpr=Math.min(devicePixelRatio||1,1.35);
      canvas.width=Math.max(1,Math.round(w*dpr)); canvas.height=Math.max(1,Math.round(h*dpr));
      ctx.setTransform(dpr,0,0,dpr,0,0);
      clear();
    }
    const observer = new ResizeObserver(resize);
    observer.observe(stage); resize();

    function emit(point, pulse, now) {
      const slug = stage.dataset.slug;
      if (!settings[slug]) return;
      if (currentSlug !== slug) {
        traces=[]; flakes=[]; previousStamp=null; head=null; old=null;
        currentSlug=slug;
      }
      if (!old || point.time-old.time>180) {
        old=point; previousStamp=null;
        if (!pulse) return;
      }
      const vx=point.x-old.x, vy=point.y-old.y, distance=Math.hypot(vx,vy);
      if (distance<.65 && !pulse) return;
      const dx=distance>.65?vx/distance:sample.dx;
      const dy=distance>.65?vy/distance:sample.dy;
      const speed=clamp(distance/Math.max(7,point.time-old.time)/1.75,0,1);
      energy=pulse?1:lerp(energy,speed,.53);
      const strength=pulse?1:.37+.63*Math.sqrt(energy);
      const atlas=loadPlate(slug);
      const corners=window.RefPoster?.printQuad?.();
      if (corners?.length!==4 || !atlas.atlas) { old=null; return; }
      const quad=corners.map(([u,v])=>[u/100,v/100]);
      const steps=Math.min(17,Math.max(1,Math.ceil(distance/13)));
      const breadth=Math.min(1,Math.max(.65,h/680));
      for (let step=1;step<=steps;step++) {
        const x=lerp(old.x,point.x,step/steps), y=lerp(old.y,point.y,step/steps);
        const uv=plateUV(quad,x/w,y/h);
        if (!uv) { previousStamp=null; continue; }
        const impact=strength;
        pathLength+=distance/steps;
        const phase=pathLength*.016;
        const r=(24+impact*57)*breadth;
        const u=clamp(uv[0],.015,.985);
        const v=clamp(uv[1],.015,.985);
        const stamp={x,y,dx,dy,r,phase,impact,u,v,atlas,born:now,slug,pulse,inside:true};
        head=stamp;
        if (!previousStamp || Math.hypot(x-previousStamp.x,y-previousStamp.y)>2.15 || pulse) {
          traces.push(stamp); previousStamp=stamp;
          if(atlas.atlas) scatter(stamp);
        }
      }
      if(traces.length>68) traces.splice(0,traces.length-68);
      if(flakes.length>680) flakes.splice(0,flakes.length-680);
      old=point;
    }

    function scatter(s) {
      const a=s.atlas.atlas, colors=s.atlas.tones;
      const count=Math.ceil(4+s.impact*8+(s.pulse?65:0));
      for(let i=0;i<count;i++){
        const side=Math.random()<.52?-1:1;
        const rad=s.r*(.25+.84*Math.sqrt(Math.random()));
        const forward=(Math.random()-.55)*s.r*.82;
        const col=clamp(Math.round(s.u*a.width+forward*.42),0,a.width-1);
        const row=clamp(Math.round(s.v*a.height+side*rad*.24),0,a.height-1);
        const tone=(row*a.width+col)*4;
        const glint=Math.random();
        const lift=(.5+Math.random()*1.55)*s.r;
        const magnify=Math.random()**2;
        const shade=glint>.90?settings[s.slug].ink:glint<.19?'#f2f4fa':
          'rgb('+colors[tone]+','+colors[tone+1]+','+colors[tone+2]+')';
        flakes.push({x:s.x+s.dx*forward-s.dy*rad*side*.60,
          y:s.y+s.dy*forward+s.dx*rad*side*.60, dx:s.dx,dy:s.dy,side,
          lift,reach:(.8+Math.random()*1.55)*s.r,curve:Math.random()*3.8,
          born:s.born,life:430+s.impact*210+Math.random()*250,
          angle:Math.atan2(s.dy,s.dx)+side*Math.random()*.6,
          kind:glint,col,row,a,size:1+magnify*(3+s.impact*2.5),shade});
      }
    }

    // Sections of a single swept ribbon. The normal belongs to the gesture,
    // so reversing a stroke reverses the exposed underside of the print as well.
    function ribbon(now) {
      const nodes=traces.map(s=>{
        const f=clamp((now-s.born)/630,0,1), fall=(1-f)**1.4;
        const width=s.r*fall*(.88+.12*Math.cos(s.phase));
        return {s,width,roll:(.36*Math.sin(s.phase-.65)+.10)*width,fall};
      });
      for(let i=1;i<nodes.length;i++){
        const a=nodes[i-1],b=nodes[i];
        if(b.s.born-a.s.born>110||Math.hypot(a.s.x-b.s.x,a.s.y-b.s.y)>115) continue;
        function vertex(n,t) {
          const d=n.roll+t*n.width;
          return [n.s.x-n.s.dy*d,n.s.y+n.s.dx*d];
        }
        function band(lo,hi,color,alpha){
          const p=vertex(a,lo),q=vertex(a,hi),r=vertex(b,hi),s=vertex(b,lo);
          ctx.beginPath();ctx.moveTo(...p);ctx.lineTo(...q);ctx.lineTo(...r);ctx.lineTo(...s);
          ctx.closePath();ctx.fillStyle=color;ctx.globalAlpha=alpha*b.fall;ctx.fill();
        }
        band(-.83,.59,'#0a0b16',.81);
        band(-.82,-.68,'#ccd9f7',.84);
        band(.32,.59,settings[b.s.slug].ink,.81);
        band(.55,.61,'#f2f3fa',.91);
        for(let j=0;j<5;j++){
          const k=-.56+j*.13;
          band(k,k+.016, j===1?'#516afa':'#a9b6d1',.61);
        }
      }
    }

    function pullPhotograph(now) {
      if(!head?.atlas.atlas) return;
      const age=now-head.born, fade=clamp(1-age/610,0,1);
      if(!fade) return;
      const s=head,a=s.atlas.atlas, material=settings[s.slug];
      const radius=s.r*(1.02+Math.sin((1-fade)*Math.PI)*.28);
      const angle=Math.atan2(s.dy,s.dx)+material.tilt;
      const opening=fade**.72*(.74+.26*s.impact)*(s.inside?1:.48);
      const extension=radius*(1.46+.54*s.impact);
      const n=material.ribs;
      ctx.save();ctx.translate(s.x,s.y);ctx.rotate(angle);
      const unit=2*radius/n, wave=s.phase*.75+age*.003;
      // Each lamella takes a coherent, adjacent crop from the actual image.
      // Its middle keeps moving outward briefly, then folds flat into the paper.
      for(let i=0;i<n;i++){
        const t=(i+.5)/n*2-1, waist=Math.sqrt(Math.max(0,1-t*t));
        const y=t*radius+Math.sin(t*2.3+wave)*radius*.13;
        const bend=Math.sin(t*2.5+wave*.43)*radius*.37;
        const shear=opening*(Math.cos(t*2.8)*radius*.27+bend);
        const left=-extension*waist*(1.05+.12*Math.sin(i*.71))+shear;
        const right=extension*waist*.72+shear;
        const span=right-left, bandH=unit*(.8+.18*Math.sin(i*.63))*(.54+.46*opening);
        if(span<2) continue;
        const xsrc=clamp(s.u*a.width-span*.26+shear*.92,0,a.width-2);
        const ysrc=clamp(s.v*a.height+t*radius*.47+bend*.15,0,a.height-2);
        const sw=Math.max(1,Math.min(span*.68,a.width-xsrc)),sh=Math.max(1,Math.min(bandH*.65,a.height-ysrc));
        ctx.save();
        ctx.translate(left,y);ctx.transform(1,.025*t+.06*Math.sin(wave+t),.28*t,1,0,0);
        ctx.globalAlpha=opening*.88;ctx.fillStyle='#060910';ctx.fillRect(3,bandH*.24,span,bandH);
        ctx.drawImage(a,xsrc,ysrc,sw,sh,0,0,span,bandH);
        ctx.globalAlpha=opening*(.26+.30*Math.max(0,-t));ctx.fillStyle=material.ink;
        ctx.fillRect(0,0,span*(.3+.65*waist),bandH);
        ctx.globalAlpha=opening*(i%3===0?.91:.65);ctx.fillStyle=i%3===0?'#f1f6ff':'#829ff4';
        ctx.fillRect(0,0,span*(.46+.43*waist),i%4===0?1.45:.63);
        ctx.restore();
      }
      ctx.restore();
    }

    function spray(now) {
      for(const p of flakes){
        const age=(now-p.born)/p.life;
        const turn=Math.sin(age*Math.PI);
        const forward=p.reach*(1-Math.exp(-age*3.35));
        const cross=p.side*p.lift*(turn*(.50+.45*Math.sin(p.curve+age*3.85))+.30*age);
        const x=p.x+p.dx*forward-p.dy*cross,y=p.y+p.dy*forward+p.dx*cross-turn*p.lift*.46;
        const size=p.size*(.55+.83*turn);
        ctx.globalAlpha=(1-age**1.65)*.94;ctx.fillStyle=p.shade;
        if(p.kind>.70){
          ctx.save();ctx.translate(x,y);ctx.rotate(p.angle+p.side*turn*.79);
          const sw=Math.max(1,Math.min(size*6,p.a.width-p.col)),sh=Math.max(1,Math.min(size*2,p.a.height-p.row));
          ctx.drawImage(p.a,p.col,p.row,sw,sh,0,0,size*4.5,size*1.15);
          ctx.fillRect(0,0,size*(p.kind>.90?5.6:3.25),Math.max(.63,size*.15));
          ctx.restore();
        }else ctx.fillRect(x,y,size*(.74+p.kind),size);
      }
    }

    function tick(now) {
      frame=0;
      if(!alive || document.hidden || reduced.matches || !fine.matches){clear();return;}
      if(pending){emit(pending,pending.pulse,now);pending=null;}
      if(currentSlug && stage.dataset.slug!==currentSlug){clear();return;}
      ctx.clearRect(0,0,w,h);
      traces=traces.filter(s=>now-s.born<630);
      flakes=flakes.filter(f=>now-f.born<f.life);
      if(head){
        const f=clamp((now-head.born)/610,0,1);
        Object.assign(sample,{x:head.x/w,y:head.y/h,dx:head.dx,dy:head.dy,
          strength:head.impact*(1-f)**1.32,phase:f});
      }
      ribbon(now);pullPhotograph(now);spray(now);
      ctx.globalAlpha=1;
      if(flakes.length||traces.length||sample.strength>.001)frame=requestAnimationFrame(tick);
    }
    function point(event) {
      if(event.pointerType==='touch'||reduced.matches||!fine.matches)return;
      if(stage.dataset.dragging==='true'||!settings[stage.dataset.slug]||
         event.target.closest('.folio-copy, nav, button, .folio-controls')) { leave(); return; }
      const pulse=event.type==='pointerdown'||pending?.pulse===true;
      pending={x:event.clientX-ox,y:event.clientY-oy,time:performance.now(),pulse};
      if(!frame)frame=requestAnimationFrame(tick);
    }
    function leave(){old=null;pending=null;previousStamp=null;energy=0;}
    stage.addEventListener('pointermove',point,{passive:true});
    stage.addEventListener('pointerdown',point,{passive:true});
    stage.addEventListener('pointerleave',leave);
    document.addEventListener('visibilitychange',clear);
    window.addEventListener('scroll',clear,{passive:true});
    reduced.addEventListener('change',clear); fine.addEventListener('change',clear);
    return ()=>{
      alive=false;clear();if(published===sample)published=null;observer.disconnect();canvas.remove();
      stage.removeEventListener('pointermove',point);stage.removeEventListener('pointerdown',point);
      stage.removeEventListener('pointerleave',leave);document.removeEventListener('visibilitychange',clear);
      window.removeEventListener('scroll',clear);reduced.removeEventListener('change',clear);fine.removeEventListener('change',clear);
    };
  }
  window.FolioEmulsion={mount,sample:()=>published};
})();
