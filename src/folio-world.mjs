import {
  Box3, DirectionalLight, Group, HemisphereLight, Mesh, PerspectiveCamera,
  PlaneGeometry, Scene, ShaderMaterial, Vector3, WebGLRenderer, NeutralToneMapping,
  PCFSoftShadowMap, SRGBColorSpace
} from 'three';
import {lunaria,phase,strata} from './paper-forms.mjs';

const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));

const slugs=['lunaria','phase','strata'];

function contactPool(){
  const material=new ShaderMaterial({
    transparent:true,depthWrite:false,
    vertexShader:'varying vec2 st;void main(){st=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec2 st;void main(){float d=dot(st,st);float a=(exp(-4.*d)-.02)*.18;gl_FragColor=vec4(.12,.15,.22,max(0.,a));}`
  });
  const shadow=new Mesh(new PlaneGeometry(7.9,5.5),material);
  shadow.rotation.x=-Math.PI/2;shadow.position.set(.33,-3.07,.08);
  return shadow;
}

function createWorld(canvas,renderer){
  const scene=new Scene(),camera=new PerspectiveCamera(32,1,.05,65);
  const sky=new HemisphereLight(0xf6f8ff,0x8d8279,1.46);
  const key=new DirectionalLight(0xfff6df,3.0);
  key.position.set(-5,9,4);key.castShadow=true;
  key.shadow.mapSize.set(1024,1024);
  Object.assign(key.shadow.camera,{left:-8,right:8,top:7,bottom:-7,near:.1,far:30});
  key.shadow.normalBias=.025;key.shadow.bias=-.00025;
  const fill=new DirectionalLight(0xd8e8ff,1.18);fill.position.set(6,1.5,3.5);
  const rim=new DirectionalLight(0xf9f8ff,2.4);rim.position.set(2.4,5.4,-6.5);
  scene.add(sky,key,key.target,fill,rim);
  const works=[lunaria(),phase(),strata()].map((art,i)=>{
    const root=new Group(),pivot=new Group();
    root.add(pivot);pivot.add(art.object);
    art.animate({x:0,y:0,time:0,drive:0});
    const bounds=new Box3().setFromObject(art.object);
    const midpoint=bounds.getCenter(new Vector3()),span=bounds.getSize(new Vector3());
    art.object.position.sub(midpoint);
    const pool=contactPool();
    root.add(pool);
    scene.add(root);
    return {...art,slug:slugs[i],root,pivot,span,pool};
  });

  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
  const tmp=new Vector3(),lookAt=new Vector3(),corners=[];
  let w=0,h=0,active=0,ready=false;
  function update({progress=0,x=0,y=0,velocity=0,time=0}={}){
    const width=canvas.clientWidth,height=canvas.clientHeight;
    if(!width||!height)return;
    const aspect=width/height,phone=aspect<.90;
    if(width!==w||height!==h){
      w=width;h=height;
      renderer.setPixelRatio(Math.min(devicePixelRatio||1,phone?1.6:1.4,1960/width));
      renderer.setSize(w,h,false);
      camera.aspect=aspect;camera.updateProjectionMatrix();
    }
    const track=clamp(progress)*2,still=reduced.matches;
    const px=still?0:clamp(x,-1,1),py=still?0:clamp(y,-1,1);
    const t=still?0:time,speed=still?0:clamp(velocity,-1,1);
    active=Math.round(track);
    const distance=15,viewH=distance*2*Math.tan(16*Math.PI/180),viewW=aspect*viewH;
    const arc=Math.sin(track*Math.PI);
    camera.position.set(px*.48,.70+py*.27,distance+Math.abs(arc)*.44);
    lookAt.set(-px*.025,0,-.24-Math.abs(arc)*.58);camera.lookAt(lookAt);
    const homeX=viewW*(phone?.045:.15);
    const homeY=viewH*(phone?.095:.05);
    const shadowX=homeX-.18;
    key.position.set(shadowX-5.5,8.6,4.3);key.target.position.set(shadowX,0,0);
    const floorY=homeY-(phone?.252:.425)*viewH;
    for(let i=0;i<works.length;i++){
      const art=works[i],offset=i-track,magnitude=Math.abs(offset);
      if(magnitude>.98){art.root.visible=false;continue;}
      art.root.visible=true;
      const framing=(phone?[1.36,1.08,1.09]:[1.20,1.01,.97])[i];
      const targetScale=framing*Math.min(viewW*(phone?.94:.655)/art.span.x, viewH*(phone?.61:.80)/art.span.y);
      const sweep=offset<0?(phone?.86:.73):(.44+.49*magnitude*magnitude);
      const worldX=homeX+Math.sign(offset)*Math.pow(magnitude,offset<0?1.32:1.15)*viewW*sweep;
      // The outgoing sheet passes in front of the eye; its successor approaches
      // from behind on a different axis. Reversing the wheel retraces the path.
      const z=offset<0?Math.min(8.4,-offset*9.7+.65*Math.sin(magnitude*Math.PI)):-offset*6.0;
      const lift=[.068,.14,.052][i]*Math.sin(t*.61+i);
      art.root.position.set(worldX+px*viewW*(phone?.022:.013), homeY+lift+.37*Math.sin(offset*Math.PI),z);
      art.root.scale.setScalar(targetScale);
      art.pivot.rotation.set(-.05+py*.17+.043*Math.sin(t*.46+i),
        -.11+.34*px+.115*Math.sin(t*.36+i*.78)+offset*.82,
        .009*Math.sin(t*.33+i)+px*.037-offset*.19);
      art.pivot.position.z=.18*Math.sin(t*.48+i)+speed*.32;
      art.animate({x:px,y:py,time:t,drive:speed});
      art.pool.position.y=(floorY-art.root.position.y)/targetScale+.014;
    }
    renderer.render(scene,camera);
    if(!ready){
      ready=true;canvas.style.opacity='1';canvas.dataset.ready='true';
      canvas.dispatchEvent(new CustomEvent('ref:world-ready',{bubbles:true}));
    }
  }
  function activeQuad(){
    if(!ready)return null;
    const work=works[active],b=new Box3().setFromObject(work.pivot,true);
    const c=b.getCenter(new Vector3()),s=b.getSize(new Vector3());
    corners.length=0;
    for(const [dx,dy] of [[-1,1],[1,1],[1,-1],[-1,-1]]){
      tmp.set(c.x+dx*s.x*.47,c.y+dy*s.y*.46,c.z).project(camera);
      corners.push([(tmp.x*.5+.5)*100,(.5-tmp.y*.5)*100]);
    }
    return corners;
  }
  return {update,activeQuad,dispose(){
    const geometry=new Set(),materials=new Set();
    scene.traverse(node=>{
      if(node.geometry)geometry.add(node.geometry);
      if(node.material)for(const m of [].concat(node.material))materials.add(m);
    });
    geometry.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());key.shadow.dispose();
  }};
}

function mount(canvas){
  let renderer,world,lost=false,disposed=false;
  try{
    renderer=new WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'high-performance'});
    renderer.outputColorSpace=SRGBColorSpace;renderer.toneMapping=NeutralToneMapping;renderer.toneMappingExposure=.99;
    renderer.setClearColor(0x000000,0);renderer.shadowMap.enabled=true;renderer.shadowMap.type=PCFSoftShadowMap;
    world=createWorld(canvas,renderer);
  }catch(error){
    renderer?.dispose();
    canvas.dataset.failed='true';return null;
  }
  canvas.style.opacity='0';delete canvas.dataset.failed;
  const lose=event=>{event.preventDefault();lost=true;canvas.dataset.failed='true';delete canvas.dataset.ready;};
  canvas.addEventListener('webglcontextlost',lose);
  return {update(state){if(!lost&&!disposed)world.update(state);},
    activeQuad(){return lost||disposed?null:world.activeQuad();},
    dispose(){
      if(disposed)return;disposed=true;
      canvas.removeEventListener('webglcontextlost',lose);world.dispose();renderer.dispose();renderer.forceContextLoss();
      canvas.style.opacity='0';delete canvas.dataset.ready;
    }};
}
window.FolioWorld={mount};
