/* A decelerating contact print, edited on a 50 fps exposure sheet. */
(() => {
  'use strict';
  const playedKey = 'refraction.intro.slowrelease.v1';
  const ink = '#0b0d13', paper = '#e5e6dc', blue = '#3855ff', pale = '#a9b8ff';
  const filenames = ['folio-lunaria', 'folio-phase', 'folio-strata', 'film-separations', 'lunaria', 'phase', 'strata', 'grain',
    'process-lunaria', 'process-phase', 'process-strata', 'dial'];
  const exporterAssets = window.__refFilmAssets;
  const portraitFrame=()=>window.innerWidth/window.innerHeight<.98;
  function createMovie(portrait){
    const movie=document.createElement('video');
    movie.setAttribute('aria-hidden','true');movie.muted=true;movie.defaultMuted=true;movie.playsInline=true;
    movie.disablePictureInPicture=true;movie.preload='auto';movie.tabIndex=-1;
    movie.style.cssText='position:absolute;inset:0;width:100%;height:100%;object-fit:cover;pointer-events:none';
    movie.src='assets/intro-'+(portrait?'portrait':'wide')+'.mp4?v=slowrelease-1';
    return movie;
  }
  let primedMovie, decoded, completedImages=0, reportImages;
  const images = filenames.map(() => new Image());
  function decodeImages() {
    if (!decoded) decoded=Promise.all(images.map((image, i) => {
      const name=filenames[i];
      image.src=exporterAssets?.[name] || 'assets/'+name+'.webp';
      return image.decode().catch(()=>null).then(()=>{
        completedImages++;
        reportImages?.('artwork',completedImages/images.length);
      });
    }));
    return decoded;
  }
  function canAutoPlay() {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches ||
        !['','#home','#/'].includes(location.hash) || seen) return false;
    try { return sessionStorage.getItem(playedKey)!=='1'; } catch { return true; }
  }
  function dismissAuto() {
    seen=true;
    try { sessionStorage.setItem(playedKey,'1'); } catch {}
  }
  async function prepare(report) {
    const portrait=portraitFrame(), video=createMovie(portrait);
    primedMovie={portrait,video};
    reportImages=report;
    report('artwork',completedImages/images.length);
    const film=new Promise(resolve=>{
      let timer;
      function buffered(){
        if(video.buffered.length && Number.isFinite(video.duration) && video.duration>0)
          report('film',Math.min(.99,video.buffered.end(video.buffered.length-1)/video.duration));
      }
      function finish(){
        clearTimeout(timer);
        video.removeEventListener('progress',buffered);
        video.removeEventListener('loadeddata',finish);
        video.removeEventListener('error',finish);
        // Canvas can play the same cut if the native decoder is unavailable.
        if(video.readyState<2 && primedMovie?.video===video) primedMovie.fallback=true;
        report('film',1);
        resolve();
      }
      video.addEventListener('progress',buffered);
      video.addEventListener('loadeddata',finish,{once:true});
      video.addEventListener('error',finish,{once:true});
      timer=setTimeout(finish,8000);
      if(video.readyState>=2 || !video.canPlayType('video/mp4'))finish();
    });
    try { await Promise.all([decodeImages(),film]); } finally {reportImages=undefined;}
  }
  const clamp = n => Math.max(0, Math.min(1, n));
  const mix = (a, b, t) => a + (b - a) * t;
  const ease = t => 1 - Math.pow(1 - clamp(t), 3);
  function smooth(a,b,t){ const unit=clamp((t-a)/(b-a));return unit*unit*(3-2*unit); }
  const cutFrames = [0, 6, 13, 21, 31, 44, 62, 90, 126, 180];
  const duration = cutFrames.at(-1) / 50;
  const revealStart = 2.96;
  const revealEnd = 3.54;
  const cuts = cutFrames.map(frame => frame/50);
  const sliceColor = '#526fff';
  const loaded = image => image && image.complete && image.naturalWidth;
  function rect(c,x,y,w,h,color){c.fillStyle=color;c.fillRect(x,y,w,h);}
  function line(c,x,y,xx,yy,color,width=1){
    c.beginPath();c.moveTo(x,y);c.lineTo(xx,yy);c.strokeStyle=color;c.lineWidth=width;c.stroke();
  }
  function polygon(c, points) {
    c.beginPath();c.moveTo(points[0],points[1]);
    for(let i=2;i<points.length;i+=2)c.lineTo(points[i],points[i+1]);
    c.closePath();
  }
  function trim(c,x,y,w,h,color,size=14){
    for(const i of [0,1])for(const j of [0,1]){
      const xx=x+i*w, yy=y+j*h;
      line(c,xx,yy,xx+(i?-1:1)*size,yy,color,1.3);
      line(c,xx,yy,xx,yy+(j?-1:1)*size,color,1.3);
    }
  }
  function cross(c,x,y,r,color){
    line(c,x-r,y,x+r,y,color,1);line(c,x,y-r,x,y+r,color,1);
    rect(c,x-1.4,y-1.4,2.8,2.8,color);
  }
  function letter(c,word,x,y,height,width,color,outline=false) {
    c.save();c.translate(x,y);c.font='700 '+height+'px Display,"Arial Narrow",Arial,sans-serif';
    const measured=c.measureText(word).width||1;
    c.scale(width/measured,1);c.textBaseline='alphabetic';
    if(outline){c.strokeStyle=color;c.lineWidth=1.1;c.strokeText(word,0,0);}
    else{c.fillStyle=color;c.fillText(word,0,0);}
    c.restore();
  }
  function micro(c,text,x,y,color,size=11){
    c.font='500 '+size+'px "Courier New", monospace';c.fillStyle=color;c.fillText(text,x,y);
  }
  // Cropping always uses a bounded source rectangle, including the film's two separation rows.
  function photo(c,k,x,y,w,h,{version='original',zoom=1,fx=.5,fy=.5}={}){
    if(w<=0||h<=0)return;
    const atlas=(version==='etch'||version==='blue')&&loaded(images[3]);
    const asset=version==='process'?8+k:version==='sketch'?4+k:version==='metal'?11:k;
    let image=atlas?images[3]:images[asset];
    if(!loaded(image))image=images[k];
    if(!loaded(image))image=images[4+k];
    if(!loaded(image)){rect(c,x,y,w,h,['#222c59','#152039','#484b50'][k]);return;}
    const tileW=atlas?image.naturalWidth/3:image.naturalWidth;
    const tileH=atlas?image.naturalHeight/2:image.naturalHeight;
    const ox=atlas?tileW*k:0,oy=atlas&&version==='etch'?tileH:0;
    const scale=Math.max(w/tileW,h/tileH)*Math.max(1,zoom);
    const sw=w/scale,sh=h/scale;
    const sx=ox+(tileW-sw)*clamp(fx),sy=oy+(tileH-sh)*clamp(fy);
    c.drawImage(image,sx,sy,sw,sh,x,y,w,h);
  }
  function grain(c,w,amount=.08){
    if(!loaded(images[7]))return;
    c.save();c.globalAlpha*=amount;
    c.fillStyle=c.createPattern(images[7],'repeat');c.fillRect(0,0,w,800);c.restore();
  }
  function printRule(c,x,y,w,light=paper){ 
    line(c,x,y,x+w,y,light);
    const step=8;
    for(let i=0;i<=w/step;i++)line(c,x+i*step,y,x+i*step,y+(i%10===0?10:i%5===0?6:2.5),light,.85);
  }
  function screenDot(c,x,y,r,color){
    c.strokeStyle=color;c.lineWidth=1.1;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.stroke();
    cross(c,x,y,r*1.55,color);
  }
  function swatches(c,x,y,w,h){
    const colors=[ink,'#30333b','#646872','#9396a0','#c1c3c4',paper,blue];
    for(let i=0;i<colors.length;i++)rect(c,x+i*w/7,y,w/7+.25,h,colors[i]);
  }

  // A glass tracing plate: the seed silhouette resolves into a two-sided network of engraved veins.
  function podTracing(c,x,y,size,progress) {
    c.save();c.translate(x,y);c.rotate(-.46);c.scale(size,size);
    const rise=ease(progress),length=1.0;
    c.beginPath();c.moveTo(0,0);
    c.bezierCurveTo(-.65,-.01,-.60,-.88,0,-length);
    c.bezierCurveTo(.59,-.96,.5,-.18,0,0);c.closePath();
    c.fillStyle='rgba(32,55,187,'+(.9*(1-rise))+')';c.fill();
    c.lineWidth=.008;c.strokeStyle='#dce6ff';c.stroke();
    c.beginPath();c.moveTo(0,.13);c.quadraticCurveTo(.09,-.41,0,-length);c.stroke();
    c.setLineDash([]);c.lineWidth=.005;
    for(let i=1;i<=19*rise;i++){
      const f=i/20,y=-f*.92,reach=Math.sin(f*Math.PI)**.72*.411;
      for(const side of [-1,1]){
        c.beginPath();c.moveTo(.038*Math.sin(f*Math.PI),y+.1);
        c.quadraticCurveTo(side*reach*.80,y-.025,side*reach,y-.13);c.stroke();
      }
    }c.restore();
  }

  // A pasted macro emulsion and a moving strip pass across an oversized impression of the title.
  function specimen(c,w,u){
    const narrow=w<700,p=ease(u),drift=(u-.5)*36;
    photo(c,0,0,0,w,800,{version:'blue',zoom:1.62+.26*p,fx:.24+.25*u,fy:.4});
    rect(c,0,0,w,800,'rgba(7,11,29,.28)');
    letter(c,'LUNARIA',(-.055-(1-p)*.12)*w,674+drift,660,1.15*w,'#cdd4f4');
    c.save();c.translate(w*((narrow?.58:.584)+.19*(1-p))+drift,347+46*p);
    c.rotate(-.29+.20*p);const pw=w*(narrow?.76:.468),ph=565;
    rect(c,-pw/2+15,-ph/2+18,pw,ph,'#090a12');
    rect(c,-pw/2,-ph/2,pw,ph,paper);
    photo(c,0,-pw/2+10,-ph/2+12,pw-20,ph-53,{zoom:1.04+.22*u,fx:.5+.12*p,fy:.47});
    podTracing(c,pw*.32,ph*.31,ph*.34,smooth(.12,.66,u));
    micro(c,'LUNARIA   /   A',-pw/2+16,ph/2-14,ink,13);
    swatches(c,pw*.13,ph/2-25,pw*.32,9);
    trim(c,-pw/2-8,-ph/2-8,pw+16,ph+16,paper,16);c.restore();
    const inset=narrow?w*.29:w*.208;
    c.save();c.translate(w*.10-26*p,561-120*p);c.rotate(.055);
    rect(c,-4,-4,inset+8,144,paper);
    photo(c,0,0,0,inset,144,{version:'etch',zoom:2.05,fx:.23+u*.29});
    screenDot(c,inset*.79,108,11,blue);c.restore();
    line(c,0,150,w,150,pale,1);printRule(c,w*.04,723,w*.40,paper);
    micro(c,'BOTANICAL   /   SILVER PRINT',w*.04,760,paper,11);
    cross(c,w*.94,156,12,paper);
  }



  function signature(c,w,u){
    const p=smooth(0,.51,u),rise=10*(1-p);
    photo(c,0,0,0,w,800,{version:'blue',zoom:2.05-.24*p,fx:.34+.12*p});
    rect(c,0,0,w,800,'#1d36c97a');
    letter(c,'Rén',-w*.074,735+rise,770,w*1.13,paper);
    const dy=394-30*p;
    c.save();polygon(c,[0,dy+83,w,dy-94,w,dy+55,0,dy+230]);c.clip();
    photo(c,1,0,dy-160,w,465,{zoom:1.2+.37*p,fx:.6});
    c.restore();line(c,0,dy+83,w,dy-94,paper,2);
    for(let j=0;j<5;j++)line(c,0,dy+230+j*4,w,dy+55+j*4,j===0?blue:pale,j===0?3:1);
    printRule(c,w*.035,741,w*.34,paper);
    micro(c,'VISUAL WORKS   /   RÉN',w*.035,772,paper,12);
    trim(c,21,25,w-42,706,paper,14);
  }
  // Every exposure has its own silhouette. The same emulsion, physical specimen,
  // and studio image recur at different scales, so cuts can match a contour.
  function clipped(c, points, draw) {
    c.save();polygon(c,points);c.clip();draw();c.restore();
  }
  function darken(c,w,opacity){rect(c,0,0,w,800,'rgba(8,13,32,'+opacity+')');}
  function proof(c,k,x,y,w,h,version,u,zoom=1.3,center=.5){
    photo(c,k,x,y,w,h,{version,zoom,fx:clamp(center+.2*(u-.5)),fy:.55-.15*u});
  }
  function negatives(c,w,u){
    proof(c,0,0,0,w,800,'etch',u,2.9);
    const cols=w<720?3:5,rowHeight=225,col=w/(cols-.4);
    c.save();c.translate(-col*(.23+.12*u),27+u*27);c.rotate(-.037);
    for(let row=0;row<4;row++)for(let i=-1;i<=cols;i++){
      const choice=(i+row+6)%4,x=i*col+(row%2)*col*.3,y=row*rowHeight;
      rect(c,x-3,y-3,col,rowHeight,ink);
      proof(c,0,x+5,y+9,col-14,rowHeight-27,['process','original','blue','etch'][choice],u,1.05+.32*(i+2),.11+.18*i);
      if(choice===1)line(c,x,y+rowHeight-12,x+col-9,y+rowHeight-12,blue,5);
    }
    c.restore();letter(c,'L',-.038*w,397,411,w*.185,paper,true);
  }
  function concertina(c,w,u){
    proof(c,0,0,0,w,800,'blue',u,1.9);darken(c,w,.50);
    const width=w*.271,top=123,height=480,shift=(1-u)*w*.075;
    for(let i=-1;i<5;i++){
      c.save();c.translate(i*width+shift,top+(i%2===0?0:90));
      c.transform(1,i%2===0?90/width:-90/width,0,1,0,0);
      proof(c,i<2?0:1,0,0,width,height,i%2===0?'original':'process',u,1.29+i*.06,.36+i*.12);
      rect(c,0,0,width,height,i%2===0?'#18284e34':'#0a0b1b17');trim(c,0,0,width,height,paper,10);c.restore();
    }
    line(c,0,722,w,631,blue,4);letter(c,'FOLD',w*.52,751,110,w*.44,paper);
  }
  function blades(c,w,u){
    proof(c,1,0,0,w,800,'process',u,1.17);
    const dx=w*.13,dy=175,lean=w*.22;
    for(let i=0;i<6;i++){
      const x=(i-.5)*w*.21+w*.065*u,y=i*19;
      clipped(c,[x+lean,0,x+lean+dx,0,x+dx,800,x,800],()=>{
        proof(c,1,x,0,dx+lean,800,['blue','etch','original'][i%3],u,1.6+i*.15);
      });
      line(c,x+lean,y,x,800-y,i%2?pale:blue,i%2?1:4);
    }
    letter(c,'SHIFT',-.04*w,dy,209,.55*w,paper,true);
  }
  function rayTable(c,w,u){
    proof(c,1,0,0,w,800,'process',u,1.25);darken(c,w,.30);
    const x=w*.45,y=420+44*u,r=w*.22;
    clipped(c,[x-r,y+153,x,y-243,x+r,y+153],()=>proof(c,1,x-r,y-243,r*2,396,'original',u,1.8));
    for(let i=0;i<36;i++){
      const spread=(i-18)/18,yy=y+spread*(37+6*u);
      c.beginPath();c.moveTo(0,y+104+spread*43);c.lineTo(x-r*.49,yy);
      c.lineTo(x+r*.68,yy-37);c.lineTo(w,yy-114+spread*146);
      c.strokeStyle=i%6===0?paper:i%2===0?'#95a5fb':'#5269f4';c.lineWidth=i%6===0?1.5:.78;c.stroke();
    }
    letter(c,'φ',w*.76,779,233,w*.16,paper);
  }
  function plotting(c,w,u){
    proof(c,2,0,0,w,800,'process',u,1.05);darken(c,w,.19);
    const x=w*(.46+.13*u);
    proof(c,2,x,73,w*.28,244,'sketch',u,1.33);
    trim(c,x-7,66,w*.28+14,258,paper,17);
    for(let i=0;i<5;i++)line(c,w*.03,680+i*5,x+w*.14,322+i*5,i===0?blue:pale,i===0?3:1);
    letter(c,'S',-.04*w,768,410,.29*w,paper,true);
    micro(c,'STRATA    /    RELIEF',w*.055,731,paper);
  }
  function cartogram(c,w,u){
    proof(c,2,0,0,w,800,'original',u,1.3);darken(c,w,.29);
    const x=w*(.59-.07*u),y=311+u*37;
    clipped(c,[0,72,x,y,x*.53,672,0,800],()=>proof(c,2,0,0,w*.7,800,'etch',u,1.6));
    clipped(c,[x,y,w*.74,0,w,0,w,595],()=>proof(c,2,x,0,w-x,612,'process',u,1.4));
    clipped(c,[x,y,w,595,w,800,w*.58,800],()=>proof(c,2,w*.55,y,w*.51,540,'blue',u,1.38));
    for(const [xx,yy] of [[0,72],[w*.74,0],[w,595],[w*.58,800],[x*.53,672]])line(c,x,y,xx,yy,paper,1.5);
    screenDot(c,x,y,26,blue);letter(c,'S/R',w*.60,736,196,.40*w,paper,true);
  }
  function binding(c,w,u){
    proof(c,2,0,0,w,800,'process',u,1.6);darken(c,w,.54);
    const cell=w*.264;
    for(let i=0;i<3;i++){
      c.save();c.translate(w*(.09+i*.26),291-i*36);c.transform(1,-.26,.19,1,0,0);
      for(let z=4;z>0;z--)rect(c,z*2.8,z*4,cell,319,z%2?'#bcc4ce':'#142340');
      proof(c,i,0,0,cell,319,'original',u,1.23);
      rect(c,0,0,cell,15,i===1?blue:paper);c.restore();
    }
    letter(c,'R',w*.71,777,251,w*.34,paper,true);
  }
  // Locally printed optical structures. Geometry stays tied to elapsed shot time
  // so that film exports and the interactive opening share exactly the same marks.
  function lineInstrument(c, w, u, kind) {
    const TAU = Math.PI * 2;
    const silver = '#e2e8ee', blue = '#5876ff', ink = '#10152c';
    const fine = new Path2D(), light = new Path2D(), active = new Path2D(), stamp = new Path2D();
    function segment(path, x0, y0, x1, y1) {
      path.moveTo(x0, y0);
      path.lineTo(x1, y1);
    }
    function pin(path, x, y, size) {
      segment(path, x-size, y, x-1, y);
      segment(path, x+1, y, x+size, y);
      segment(path, x, y-size, x, y-1);
      segment(path, x, y+1, x, y+size);
    }
    function ring(path, x, y, r) {
      path.moveTo(x+r,y);
      path.arc(x, y, r, 0, TAU);
    }
    function stroke(path, color, width, opacity) {
      c.globalAlpha = baseAlpha * opacity;
      c.strokeStyle = color;
      c.lineWidth = width;
      c.stroke(path);
    }
    const t = Math.max(0, Math.min(1, u));
    c.save();
    const baseAlpha = c.globalAlpha;
    c.lineCap = 'butt';
    c.lineJoin = 'round';

    if (kind === 'fan') {
      // A projected goniometer: each blade is suspended between eccentric rims.
      const r = Math.min(615, w*.78);
      c.translate(w*.85, 359);
      c.rotate(-.19+t*.12);
      const left = 1.92, right = 5.46, focal = 2.1+t*3.1;
      function bearing(radius, angle, eccentricity) {
        return [Math.cos(angle)*radius, Math.sin(angle)*radius*.65 + Math.cos(angle)*eccentricity];
      }
      for(let i=0;i<=164;i++) {
        const a = left+(right-left)*i/164;
        const offset = 10*Math.sin(i*.081+t*4);
        const inner = bearing(r*(.38+.045*Math.cos(3*a-t)),a+.23*Math.sin(a+t*.6),12);
        const tip = bearing(r+offset,a,23);
        const shine = Math.abs(a-focal) < .038;
        const path = shine ? active : i%7===0 ? light : fine;
        segment(path,inner[0],inner[1],tip[0],tip[1]);
        const rim = bearing(r+18,a,23), outer = bearing(r+(i%8?23:35),a,23);
        segment(i%8?fine:light,rim[0],rim[1],outer[0],outer[1]);
      }
      for(const scale of [.39,.984,1.031]) {
        const path = scale>.99?active:light;
        for(let i=0;i<=90;i++){
          const a=left+(right-left)*i/90, p=bearing(r*scale,a,23*scale);
          if(i===0)path.moveTo(...p); else path.lineTo(...p);
        }
      }
      pin(stamp,0,0,19);
      for(let k=0;k<8;k++) {
        const a=left+(right-left)*k/7, pt=bearing(r+39,a,23);
        ring(light,pt[0],pt[1],k%3===0?4.3:1.7);
      }
    } else if (kind === 'echo') {
      // A shearing slit traverses a bank of isobars. Both halves preserve their endpoints.
      const scan=.21+t*.57;
      c.translate(w*.035,438);
      c.rotate(-.11);
      const fieldW=w*.89;
      for(let j=0;j<96;j++) {
        const y0=(j-48)*3.55, path=j%16===0?active:j%7===0?light:fine;
        for(let col=0;col<=66;col++) {
          const x=col/66, d=x-scan;
          const crest=Math.exp(-Math.pow((x-.58)/.27,2));
          const deform=crest*(55*Math.sin(6*x+j*.048+2*t)-22*Math.cos(17*x-j*.021));
          const split= (d>0?1:-1)*Math.exp(-Math.abs(d)*22)*(23+15*Math.sin(j*.069+t*3));
          const px=x*fieldW+y0*.29, py=y0+deform+split;
          if(!col || (x-1/66<scan && x>=scan))path.moveTo(px,py);
          else path.lineTo(px,py);
        }
      }
      for(let j=-32;j<33;j++) {
        const yy=j*7.6, xx=scan*fieldW+yy*.29;
        segment(j%8?fine:light,xx-6,yy,xx+(j%8?3:17),yy);
      }
      segment(stamp,scan*fieldW-90,-256,scan*fieldW+75,249);
      ring(active,scan*fieldW+69,249,8);
    } else if (kind === 'mesh') {
      // Project an oblique swatch of folded silver gauze. The two weave axes are
      // sampled from the same vertex lattice so the filaments stay interlocked.
      const cols=77, rows=44;
      const fieldW=Math.min(1035,w*1.01);
      c.translate(w*.63,392);
      c.rotate(-.25+t*.085);
      const xs = new Float32Array(cols*rows), ys = new Float32Array(cols*rows);
      for(let j=0;j<rows;j++) {
        const v=j/(rows-1)-.5, rowPath=j%12===0?light:fine;
        for(let i=0;i<cols;i++){
          const s=i/(cols-1)-.5;
          const fold=90*Math.sin(6.4*s+2.8*v+t)*Math.cos(v*3.05)
                    +40*Math.sin(8*v-4*s+t*.52);
          const x=fieldW*(s+.19*v+.024*Math.sin(v*7+t))+ fold*.28;
          const y=v*300 + fold + 42*s*s;
          const id=j*cols+i;xs[id]=x;ys[id]=y;
          if(i===0)rowPath.moveTo(x,y);else rowPath.lineTo(x,y);
          if(j>0){
            const shine = Math.abs(s+.29*Math.sin(7*v+t*2.9)) < .028;
            const colPath=shine ? active : i%6===0 ? light : fine;
            segment(colPath,xs[id-cols],ys[id-cols],x,y);
          }
        }
      }
      for(let i=0;i<cols;i+=8) {
        const id=(rows-1)*cols+i, xx=xs[id], yy=ys[id];
        segment(light,xx,yy,xx+4,yy+10+(i%5)*3);
      }
    } else if (kind === 'transport') {
      // Four interleaved families of transport grooves ride matching sprockets.
      const span=w*1.15;
      c.translate(-w*.068,520);
      c.rotate(-.12);
      const push=t*.12;
      function shift(x,y) {
        const bend=48*Math.sin((x-.26)*TAU+.72*y)-27*Math.cos(9*x-t*.9);
        return 160*y+bend-65*Math.exp(-((x-.66-push)**2)/.015)*Math.cos(y*2.9+t);
      }
      for(let family=0;family<4;family++){
        for(let i=0;i<25;i++){
          const y=(family-1.5)*.27+i/170;
          const path=i===1?active:i%8===0?light:fine;
          for(let k=0;k<=55;k++){
            const x=k/55, yy=shift(x,y);
            if(k===0)path.moveTo(0,yy);else path.lineTo(x*span,yy);
          }
        }
      }
      for(let i=0;i<165;i++){
        const x=(i/165+push)%1, xx=x*span;
        const y=shift(x,.63)+7;
        segment(i%11?fine:light,xx,y,xx,y+(i%11?5:16));
        if(i%7===0){
          const top=shift(x,-.52);
          stamp.rect(xx-2,top-14,4,7);
        }
      }
      for(const pos of [.17,.54,.86]){
        const xx=span*(pos+push*.32), yy=shift(pos+push*.32,-.48)-29;
        ring(active,xx,yy,10);
        pin(light,xx,yy,18);
      }
    } else {
      c.restore();
      return;
    }
    stroke(fine,silver,.82,.54);
    stroke(light,ink,3,.67);
    stroke(light,silver,1.3,.96);
    stroke(active,ink,3.8,.71);
    stroke(active,blue,1.9,1);
    stroke(stamp,silver,2.6,.94);
    c.restore();
  }
  // A piece of splice tape crosses the same diagonal at the join.
  function splice(c,w,t){
    for(let i=1;i<cuts.length-1;i++){
      const local=(t-cuts[i]+.024)/.084;
      if(local<0||local>1)continue;
      const x=mix(-w*.48,w*1.49,local),lean=w*.19;
      polygon(c,[x+lean,0,x+lean+29,0,x-lean+29,800,x-lean,800]);
      c.fillStyle='#151b35cc';c.fill();
      line(c,x+lean,0,x-lean,800,sliceColor,7);
      line(c,x+lean+10,0,x-lean+10,800,paper,1.5);
    }
  }
  function reveal(c,w,t){
    if(t<=revealStart)return;
    // Lift one transparent sheet on the same slant as the band across the signature.
    const p=smooth(revealStart,revealEnd,t);
    const rise=mix(1005,-50,p);
    const tilt=177;
    c.save();
    polygon(c,[0,rise,w,rise-tilt,w,1100,0,1100]);
    c.clip();
    c.clearRect(0,0,w,800);
    c.restore();
    const glint=.64*Math.sin(Math.PI*p);
    if(glint>0)line(c,0,rise,w,rise-tilt,'rgba(218,224,253,'+glint+')',1.7);
  }

  // Successive proof sheets open into the prism. The prism edge becomes a mountain
  // crease, the model settles into the portfolio binding, then the artist signs it.
  const shots=[
    [specimen,  'fan',       .63, .17, -74],
    [negatives, 'transport', .62,   0, 146],
    [concertina,'echo',      .59, .24,-129],
    [blades,    'mesh',      .65, .09,  78],
    [rayTable,  'fan',       .58, .15, -99],
    [cartogram, 'echo',      .53,-.11,-157],
    [plotting,  'mesh',      .47,-.11, 144],
    [binding,   'mesh',      .39, .12,-138],
    [signature, 'transport', .25,   0, 187]
  ];
  function paint(canvas,t,w,h,dpr=1){
    if(!w||!h)return;
    const W=Math.max(1,Math.round(w*dpr)),H=Math.max(1,Math.round(h*dpr));
    if(canvas.width!==W||canvas.height!==H){canvas.width=W;canvas.height=H;}
    const c=canvas.getContext('2d'),ww=w/h*800;
    c.setTransform(W/ww,0,0,H/800,0,0);c.clearRect(0,0,ww,800);
    if(t>=revealEnd)return;
    const time=Math.max(0,t);
    let i=0;while(i+1<shots.length&&time>=cuts[i+1])i++;
    const u=clamp((time-cuts[i])/(cuts[i+1]-cuts[i]));
    rect(c,0,0,ww,800,ink);
    const [draw,plate,opacity,dx,dy]=shots[i];
    // The longer closing shots cover progressively less camera travel.
    const movement=i===8?.18+.32*ease(u):i===7?.16+.57*ease(u):u;
    draw(c,ww,movement);
    c.save();c.globalAlpha=opacity;c.translate(dx*ww,dy);lineInstrument(c,ww,movement,plate);c.restore();
    grain(c,ww,.074);
    if(i<6)splice(c,ww,time);
    reveal(c,ww,time);
  }
  let current=null,seen=false;
  function play({force=false}={}){
    if(current)return current.done;
    const pref=matchMedia('(prefers-reduced-motion: reduce)');
    if(pref.matches||(!force&&location.hash&&!['#home','#/'].includes(location.hash)))return Promise.resolve(false);
    try{seen||=sessionStorage.getItem(playedKey)==='1';}catch{}
    if(seen&&!force)return Promise.resolve(false);
    seen=true;try{sessionStorage.setItem(playedKey,'1');}catch{}
    const host=document.createElement('div');host.id='ref-intro';host.setAttribute('role','dialog');
    host.setAttribute('aria-modal','true');host.setAttribute('aria-label','作品集开屏短片');
    host.style.cssText='position:fixed;inset:0;z-index:2147483600;isolation:isolate;touch-action:none';
    const canvas=document.createElement('canvas');canvas.setAttribute('aria-hidden','true');canvas.style.cssText='position:absolute;inset:0;width:100%;height:100%;object-fit:cover';
    // The compositor can present finished photographic frames while the gallery compiles its first shaders.
    // Use the appropriate framing, then draw the exact same transparent final exposure over the live gallery.
    const tall=portraitFrame();
    const mediaWidth=tall?540:1280,mediaHeight=tall?960:800;
    const prepared=primedMovie?.portrait===tall?primedMovie:null;
    const movie=prepared?.video || createMovie(tall);
    primedMovie=undefined;
    const skip=document.createElement('button');skip.id='ref-intro-skip';skip.type='button';skip.textContent='跳过片头  ↗';
    skip.style.cssText='position:absolute;right:max(16px,4vw);bottom:max(16px,3.5vh,env(safe-area-inset-bottom));border:1px solid #969aaa;background:#0b0c10ec;color:#f0f0ed;font:12px Body,system-ui,sans-serif;min-height:42px;padding:0 16px;letter-spacing:.035em;cursor:pointer';
    const music=document.createElement('button');
    music.id='ref-intro-music';
    music.type='button';
    music.style.cssText=skip.style.cssText+';right:auto;left:max(16px,4vw);';
    function syncMusic(){
      music.hidden=!window.FolioSound;
      const enabled=Boolean(window.FolioSound?.enabled);
      music.textContent=enabled?'关闭配乐':'开启配乐';
      music.setAttribute('aria-pressed',String(enabled));
    }
    music.addEventListener('click',()=>window.FolioSound?.toggle());
    window.addEventListener('ref:sound-change',syncMusic);
    syncMusic();
    const previous=document.activeElement,html=document.documentElement,priorOverflow=html.style.overflow;
    let resolve,raf=0;
    const done=new Promise(r=>{resolve=r;});current={done,stop,clock};
    html.style.overflow='hidden';host.append(canvas,movie,music,skip);document.body.append(host);
    skip.focus({preventScroll:true});skip.addEventListener('click',stop);document.addEventListener('keydown',key,true);
    window.addEventListener('hashchange',stop);pref.addEventListener('change',reduction);
    let nativeFilm=true,liveStart=performance.now(),uncovered=false,previousMediaTime=0,frameAdvancedAt=liveStart;
    function clock(now=performance.now()){
      return Math.min(duration,Math.max(0,nativeFilm?movie.currentTime:(now-liveStart)/1000));
    }
    function finishPaint(t){
      const w=nativeFilm?mediaWidth:host.clientWidth,h=nativeFilm?mediaHeight:host.clientHeight;
      if(w&&h)paint(canvas,t,w,h,nativeFilm?1:Math.min(devicePixelRatio||1,1.5,Math.sqrt(2000000/(w*h))));
    }
    function useLiveCanvas(){
      if(!nativeFilm||!host.isConnected)return;
      nativeFilm=false;liveStart=performance.now()-1000*(movie.currentTime||0);
      movie.pause();movie.remove();finishPaint(Math.max(0,(performance.now()-liveStart)/1000));
    }
    function reduction(){if(pref.matches)stop();}
    function key(e){
      if(e.key==='Escape'){e.preventDefault();stop();}
      if(e.key==='Tab'){
        e.preventDefault();
        const next=(!music.hidden && document.activeElement===skip)?music:skip;
        next.focus({preventScroll:true});
      }
    }
    function stop(){
      if(!host.isConnected)return;
      cancelAnimationFrame(raf);movie.removeEventListener('error',useLiveCanvas);
      movie.pause();movie.removeAttribute('src');movie.load();document.removeEventListener('keydown',key,true);
      window.removeEventListener('ref:sound-change',syncMusic);
      window.removeEventListener('hashchange',stop);pref.removeEventListener('change',reduction);
      html.style.overflow=priorOverflow;const restore=host.contains(document.activeElement);host.remove();
      if(restore&&previous?.isConnected)previous.focus({preventScroll:true});
      current=null;resolve(true);window.dispatchEvent(new Event('ref:intro-end'));
    }
    finishPaint(0);
    decodeImages().then(()=>{if(host.isConnected&&nativeFilm&&movie.readyState<2)finishPaint(0);});
    window.dispatchEvent(new Event('ref:intro-start'));
    movie.addEventListener('error',useLiveCanvas,{once:true});
    movie.addEventListener('ended',()=>{if(nativeFilm)stop();},{once:true});
    if(!prepared?.fallback && movie.canPlayType('video/mp4'))movie.play().catch(useLiveCanvas);
    else useLiveCanvas();
    function tick(now){
      // An unsupported or stalled stream resumes from its precise exposure in the live canvas.
      if(nativeFilm){
        if(movie.currentTime>previousMediaTime){
          previousMediaTime=movie.currentTime;frameAdvancedAt=now;
        }else if(now-frameAdvancedAt>(previousMediaTime>0?1400:5000))useLiveCanvas();
      }
      const t=clock(now);
      if(t>=duration){stop();return;}
      if(!nativeFilm||t>=revealStart){
        finishPaint(t);
        if(nativeFilm&&!uncovered){movie.style.visibility='hidden';uncovered=true;}
      }
      raf=requestAnimationFrame(tick);
    }
    raf=requestAnimationFrame(tick);
    return done;
  }
  window.RefIntro=Object.freeze({duration,cutFrames:Object.freeze(cutFrames),get time(){return current?.clock() || 0;},paint,play,prepare,canAutoPlay,dismissAuto,get ready(){return decodeImages();},stop:()=>current?.stop()});
})();

