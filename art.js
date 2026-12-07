/* The interactive poster and its opening film share the same drawing coordinates. */
(() => {
  'use strict';
  const ink='#0b0c10', paper='#eeefe9', blue='#3358ff', tau=2*Math.PI;
  const sources={dial:'dial',plant:'lunaria',phase:'phase',land:'strata',grain:'grain'};
  const images={};
  const ready=Promise.all(Object.entries(sources).map(([key,name])=>{
    const im=new Image();images[key]=im;im.src='assets/'+name+'.webp';
    return im.decode().catch(()=>{});
  }));
  const sat=x=>Math.max(0,Math.min(1,x));
  let landscapeLayer;
  function ridgeLayer(){
    if(landscapeLayer)return landscapeLayer;
    const source=images.land;if(!source?.naturalWidth)return null;
    const layer=document.createElement('canvas');layer.width=source.naturalWidth;layer.height=source.naturalHeight;
    const ctx=layer.getContext('2d');ctx.drawImage(source,0,0);
    ctx.globalCompositeOperation='destination-in';
    const left=ctx.createLinearGradient(0,0,layer.width,0);
    left.addColorStop(0,'transparent');left.addColorStop(.2,'#000');left.addColorStop(1,'#000');
    ctx.fillStyle=left;ctx.fillRect(0,0,layer.width,layer.height);
    const top=ctx.createLinearGradient(0,0,0,layer.height);
    top.addColorStop(0,'transparent');top.addColorStop(.45,'transparent');top.addColorStop(.65,'#000');top.addColorStop(.85,'#000');top.addColorStop(1,'transparent');
    ctx.fillStyle=top;ctx.fillRect(0,0,layer.width,layer.height);landscapeLayer=layer;return layer;
  }
  function ramp(n,a,b){const x=sat((n-a)/(b-a));return x*x*(3-2*x);}
  function frame(w,h,p){
    const tall=w<h*.93, k=tall?Math.min(w*1.06,h*.67):Math.min(w*.59,h*1.01);
    const d=k*(1-.23*p),cx=w*(tall?.69-.08*p:.749-.018*p),cy=h*(tall?.303+.04*p:.435+.015*p);
    return {w,h,tall,d,cx,cy,p};
  }
  function stroke(c,points,color,weight=1){
    c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.strokeStyle=color;c.lineWidth=weight;c.stroke();
  }
  function shape(c,points,color){
    c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fillStyle=color;c.fill();
  }
  function ellipse(c,x,y,rx,ry,angle,color,weight=1,start=0,end=tau){
    c.beginPath();c.ellipse(x,y,rx,ry,angle,start,end);c.strokeStyle=color;c.lineWidth=weight;c.stroke();
  }
  function imageBox(c,key,x,y,w,h,mode='contain'){
    const im=images[key];if(!im?.complete||!im.naturalWidth||w<=0||h<=0)return;
    const scale=(mode==='cover'?Math.max:Math.min)(w/im.naturalWidth,h/im.naturalHeight);
    const a=im.naturalWidth*scale,b=im.naturalHeight*scale;
    c.save();c.beginPath();c.rect(x,y,w,h);c.clip();c.drawImage(im,x+(w-a)/2,y+(h-b)/2,a,b);c.restore();
  }
  function field(c,g,mx=0,my=0){
    const {w,h,cx,cy,d,p,tall}=g;
    c.fillStyle=ink;c.fillRect(0,0,w,h);
    const fog=c.createRadialGradient(cx,cy,0,cx,cy,d*.95);fog.addColorStop(0,'#272a30');fog.addColorStop(.6,'#141619');fog.addColorStop(1,ink);
    c.fillStyle=fog;c.fillRect(0,0,w,h);
    if(images.grain?.naturalWidth){c.save();c.globalAlpha=.046;c.fillStyle=c.createPattern(images.grain,'repeat');c.fillRect(0,0,w,h);c.restore();}
    c.save();c.translate(mx*3,my*2);
    for(let i=0;i<83;i++){
      const x=((i*397+63)%1019)/1019*w,y=((i*i*29+47*i+21)%937)/937*h;
      c.fillStyle=i%5?'#63656a':'#c4c6c7';c.fillRect(x,y,i%6?.8:1.6,i%6?.8:1.6);
    }
    for(const [rad,aspect,ang,col] of [[.69,.94,-.22,'#505257'],[.79,.46,-.43,'#575b66'],[1.02,.26,-.38,'#454856'],[.61,.98,.02,'#383a40']])
      ellipse(c,cx,cy,d*rad,d*rad*aspect,ang,col,.8);
    // Engraved radial scale. Its open sector follows the physical disc's cut.
    for(let i=0;i<143;i++){
      const a=-2.74+i*.039,major=i%9===0,r=d*.568;
      const f=(r+(major?9:3));stroke(c,[[cx+Math.cos(a)*r,cy+Math.sin(a)*r],[cx+Math.cos(a)*f,cy+Math.sin(a)*f]],major?'#c2c5c6':'#64676b',major?1.15:.7);
    }
    // Cadastral drafting marks align with the plate instead of the viewport.
    for(let j=0;j<6;j++){
      const x=cx+d*(-.91+j*.366),y=cy+d*(j%2?.37:-.37);
      stroke(c,[[x-3,y],[x+3,y]],'#787c86');stroke(c,[[x,y-3],[x,y+3]],'#787c86');
    }
    c.restore();
    const x=cx+mx*9, y=cy+my*5;
    shape(c,[[x-d*.99,y+d*.56],[x-d*.64,y+d*.30],[x+d*.78,y-d*.55],[x+d*.5,y-d*.26]],'#283dd2');
    shape(c,[[x-d*.99,y+d*.56],[x-d*.59,y+d*.31],[x+d*.78,y-d*.55]],'#526dff');
    const shift=p*d*.16;
    shape(c,[[x-d*.64+shift,y+d*.39],[x+d*.91+shift,y-d*.55],[x+d*.25+shift,y-d*.02]],'#243fe9');
    ellipse(c,x,y,d*.76,d*.152,-.46,'#9baaff',.9,3.1,5.93);
    if(!tall){stroke(c,[[x-d*.92,y+d*.56],[x-d*.8,y+d*.56]],'#969bb0');}
  }
  function flatDisc(c,g,mx=0,my=0){
    const {cx,cy,d,p}=g;c.save();c.translate(cx+mx*9,cy+my*6);c.rotate(-.22+p*.19+mx*.025);
    c.scale(1,.845+my*.024);imageBox(c,'dial',-d/2,-d/2,d,d);c.restore();
  }
  function specimen(c,g,mx=0,my=0){
    const {cx,cy,d,p}=g;
    c.save();c.translate(cx+mx*25-d*p*.14,cy+my*14-d*p*.17);
    c.rotate(-.14-p*.20);c.scale(1-p*.13,1-p*.13);
    imageBox(c,'plant',-.91*d,-.59*d,1.40*d,.94*d);c.restore();
  }
  function front(c,g,mx=0,my=0){
    const {w,h,d,cx,cy,tall,p}=g;
    c.save();c.translate(mx*15,my*8);
    ellipse(c,cx,cy,d*.75,d*.12,-.46,'#c4c6de',1.05,.17,3.17);
    const theta=2.94,angle=-.46,ex=Math.cos(theta)*d*.75,ey=Math.sin(theta)*d*.12;
    const sx=cx+ex*Math.cos(angle)-ey*Math.sin(angle),sy=cy+ex*Math.sin(angle)+ey*Math.cos(angle);
    c.fillStyle=paper;c.beginPath();c.arc(sx,sy,2.8,0,tau);c.fill();c.restore();
    const y=tall?h*.59:h*.81;
    c.save();c.globalAlpha=.40+.43*p;
    const im=ridgeLayer();
    if(im){
      c.globalCompositeOperation='screen';const width=tall?w*1.12:w*.70,height=tall?h*.25:h*.29;
      c.drawImage(im,w-width+mx*10,y-height*.22+my*3,width,height);
    }c.restore();
  }
  function poster(c,g,mx=0,my=0){field(c,g,mx,my);flatDisc(c,g,mx,my);specimen(c,g,mx,my);front(c,g,mx,my);}
  function artPlate(c,key,w,h,time=0){
    c.fillStyle=ink;c.fillRect(0,0,w,h);
    if(key==='lunaria'){const g=frame(w,h,.28);g.cx=w*.53;g.cy=h*.50;g.d=Math.min(w*.87,h*1.05);poster(c,g,Math.sin(time)*.45,0);}
    if(key==='phase'){c.save();c.translate(w/2,h/2);c.rotate(-.18+.05*Math.sin(time));imageBox(c,'phase',-w*.72,-h*.73,w*1.44,h*1.46,'cover');c.restore();
      for(let k=0;k<5;k++)ellipse(c,w*.56,h*.49,h*(.17+k*.032),h*(.14+k*.031),-.6,'#c6d2ff',.9);}
    if(key==='strata'){imageBox(c,'land',0,-h*.11,w,h*1.12,'cover');
      ellipse(c,w*.47,h*.48,h*.54,h*.13,-.28,'#8194ff',2.3);ellipse(c,w*.47,h*.48,h*.60,h*.143,-.28,'#435cff',1);
      stroke(c,[[w*.1,h*.76],[w*.83,h*.18]],'#ccd4ff',.9);}
  }
  window.RefArt={ready,images,frame,field,flatDisc,specimen,front,poster,artPlate,imageBox,ellipse,ramp,sat,ink,paper,blue};
})();
