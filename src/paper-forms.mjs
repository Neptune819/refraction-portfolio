import {
  BufferGeometry, Color, DoubleSide, Float32BufferAttribute, Group, Mesh,
  MeshStandardMaterial, Vector3
} from 'three';

const TAU=Math.PI*2;
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
const lerp=(a,b,t)=>a+(b-a)*t;
const smooth=t=>{t=clamp(t);return t*t*(3-2*t);};

// Studio strips give the foil a rolling reflection without an image environment.
// Front and reverse are inks on the same two-sided sheet.
function stock(front,reverse,{roughness=.64,metalness=.12,gloss=.14,vertexColors=false}={}) {
  const mat=new MeshStandardMaterial({color:front,roughness,metalness,side:DoubleSide,vertexColors});
  const back=new Color(reverse);
  mat.onBeforeCompile=shader=>{
    shader.uniforms.reverseInk={value:back};
    shader.vertexShader='varying vec3 paperPoint;\n'+shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n paperPoint=position;');
    shader.fragmentShader='varying vec3 paperPoint;\n'+shader.fragmentShader;
    shader.uniforms.stripGloss={value:gloss};
    shader.fragmentShader='uniform vec3 reverseInk;uniform float stripGloss;\n'+shader.fragmentShader;
    shader.fragmentShader=shader.fragmentShader
      .replace('#include <color_fragment>',`#include <color_fragment>
        if(!gl_FrontFacing)diffuseColor.rgb=reverseInk;
        float fibre=.5+.5*sin(dot(paperPoint,vec3(51.,143.,69.))+.8*sin(paperPoint.y*53.));
        float tooth=fract(sin(dot(floor(paperPoint*370.),vec3(17.31,91.77,37.61)))*4379.);
        diffuseColor.rgb*=.938+.041*fibre+.029*tooth;
      `)
      .replace('#include <opaque_fragment>',`
        vec3 ray=reflect(-normalize(vViewPosition),normal);
        float strip=exp(-abs(ray.x+ray.y*.24+.31)*7.0)*(.32+.68*smoothstep(-.72,.55,ray.y));
        float rim=pow(1.0-clamp(dot(normalize(vViewPosition),normal),0.,1.),3.);
        outgoingLight+=stripGloss*(strip+.20*rim)*vec3(.76,.86,1.);
        #include <opaque_fragment>
      `);
  };
  return mat;
}

// Each pleat owns its two border vertices. The surface interpolates smoothly
// along the length of a fold and keeps a crisp ridge where two faces meet.
function foldedSurface(bands,steps,sample,colorForBand,canMorph=false) {
  const points=[],colors=[],index=[],targets=[],normalTargets=[];
  for(const pose of canMorph?[0,1]:[0]){
    const vertices=[];
    for(let i=0;i<bands;i++){
      const shade=new Color(colorForBand(i));
      const base=i*2*(steps+1);
      for(let j=0;j<=steps;j++){
        for(let edge=0;edge<=1;edge++){
          vertices.push(...sample(j/steps,i+edge,pose));
          if(!pose)colors.push(shade.r,shade.g,shade.b);
        }
        if(!pose&&j<steps){
          const a=base+2*j;index.push(a,a+2,a+3,a,a+3,a+1);
        }
      }
    }
    const geometry=new BufferGeometry();
    geometry.setAttribute('position',new Float32BufferAttribute(vertices,3));
    geometry.setIndex(index);geometry.computeVertexNormals();
    if(!pose){
      points.push(geometry);
      geometry.setAttribute('color',new Float32BufferAttribute(colors,3));
    }else{
      targets.push(geometry.attributes.position);normalTargets.push(geometry.attributes.normal);
    }
  }
  const geometry=points[0];
  if(targets.length){geometry.morphAttributes.position=targets;geometry.morphAttributes.normal=normalTargets;}
  return geometry;
}
function makeMesh(geometry,material) {
  const mesh=new Mesh(geometry,material);mesh.castShadow=true;mesh.receiveShadow=true;return mesh;
}

// Laminate the outer cut with a narrow side wall. The perimeter shares the
// skin's morph coordinates so the edge remains attached as the sheet opens.
function cutEdge(surface,bands,steps,thickness,tint){
  const perimeter=[];
  const at=(i,j,edge=0)=>2*((steps+1)*i+j)+edge;
  for(let i=0;i<bands;i++)perimeter.push(at(i,steps));
  for(let j=steps;j>0;j--)perimeter.push(at(bands-1,j,1));
  for(let i=bands-1;i>=0;i--)perimeter.push(at(i,0,1));
  for(let j=0;j<steps;j++)perimeter.push(at(0,j));
  function edgeGeometry(attribute) {
    const points=[],index=[];
    for(let j=0;j<perimeter.length;j++){
      const i=perimeter[j],x=attribute.getX(i),y=attribute.getY(i),z=attribute.getZ(i);
      points.push(x,y,z,x,y-.25*thickness,z-thickness);
      const a=2*j,b=(a+2)%(perimeter.length*2);
      index.push(a,a+1,b+1,a,b+1,b);
    }
    const g=new BufferGeometry();g.setIndex(index);g.setAttribute('position',new Float32BufferAttribute(points,3));
    g.computeVertexNormals();return g;
  }
  const g=edgeGeometry(surface.attributes.position),morph=edgeGeometry(surface.morphAttributes.position[0]);
  g.morphAttributes.position=[morph.attributes.position];g.morphAttributes.normal=[morph.attributes.normal];
  return makeMesh(g,stock(tint,tint,{roughness:.42,metalness:.11,gloss:.09}));
}

export function lunaria() {
  const object=new Group(),folds=58;
  const ivory=stock(0xffffff,0x2741ac,{roughness:.45,metalness:.19,gloss:.22,vertexColors:true});
  const geo=foldedSurface(folds,30,(u,edge,pose)=>{
    const t=edge/folds;
    const a=-1.36+t*(4.69+.86*pose);
    const swell=3.03+.75*Math.sin(1.24*a+.65)-.38*Math.cos(2.03*a-.43);
    const root=.25+.32*t+.22*Math.sin(t*Math.PI);
    const r=lerp(root,swell,u);
    const ridge=edge%2===0?1:-1;
    const hinge=(.11+.23*Math.sin(.2+t*2.3))*(1-u);
    const curl=(1.09+.54*pose)*Math.sin(Math.PI*u)*(1-.35*Math.cos(a));
    const z=hinge+curl+r*(.22+.36*Math.sin(a*1.34-.63))+
      ridge*(.06+.28*Math.pow(u,.88)) + pose*.44*u*Math.sin(a*2.4-.2);
    return [r*Math.cos(a)*1.04+.23*Math.sin(2.8*t)-.13,
      r*Math.sin(a)*.90+.19*(1-u)+.10*Math.cos(a*2),z-.72];
  },i=>{
    if(i>=6&&i<14)return i%2?0x34468d:0x536bd5;
    if(i>=14&&i<16)return 0x20264c;
    return i%2===0?0xf2eddf:0xd9d7cf;
  },true);
  const fan=makeMesh(geo,ivory);
  const trim=cutEdge(geo,folds,30,.027,0xa1a8ba);fan.add(trim);
  fan.rotation.set(-.18,-.47,-.41);
  object.add(fan);
  return {object,animate({x,y,time,drive}) {
    fan.morphTargetInfluences[0]=clamp(.42+.42*x+.16*y+.11*Math.sin(time*.61)+.12*drive);
    trim.morphTargetInfluences[0]=fan.morphTargetInfluences[0];
    fan.rotation.z=-.39-.10*x+.06*Math.sin(time*.42);
    fan.rotation.y=-.47+.36*x+.13*Math.sin(time*.46);
  }};
}

function ribbonFrame(t) {
  const a=t*TAU;
  const center=new Vector3(2.46*Math.cos(a)+.37*Math.cos(2*a-.28),
    1.69*Math.sin(a)+.45*Math.sin(2*a+.55),
    .72*Math.sin(2*a-.37)-.48*Math.cos(a));
  const tangent=new Vector3(-2.46*Math.sin(a)-.74*Math.sin(2*a-.28),
    1.69*Math.cos(a)+.90*Math.cos(2*a+.55),
    1.44*Math.cos(2*a-.37)+.48*Math.sin(a)).normalize();
  const radial=new Vector3(Math.cos(a),Math.sin(a),0);
  radial.addScaledVector(tangent,-radial.dot(tangent)).normalize();
  const binormal=new Vector3().crossVectors(tangent,radial).normalize();
  return {center,radial,binormal,a};
}
export function phase(){
  const object=new Group(),parts=[];
  // The continuous dark twist is rolled into parallel foil flutes. A shorter
  // pearl sheet follows one edge and comes free of the main band at the seam.
  for(const pearl of [false,true]){
    const folds=pearl?12:25;
    const surface=foldedSurface(folds,116,(s,edge,pose)=>{
      const t=pearl?.65+s*.60:.007+s*.983;
      const {center,radial,binormal,a}=ribbonFrame(t);
      const v=edge/folds;
      const across=pearl?lerp(.43,1.16,v):lerp(-1,1,v);
      const twist=1.17+.5*a+.35*Math.sin(a+.67)+pose*.53*Math.sin(a-.6);
      const width=1.01+.19*Math.sin(2*a-.48);
      const flute=(edge%2?1:-1)*(pearl?.052:.076);
      const crown=.10*(1-across*across)+flute;
      const separate=pearl?.14+.53*Math.pow(s,2)+.15*pose:0;
      const nx=width*across*Math.cos(twist)-(crown+separate)*Math.sin(twist);
      const nz=width*across*Math.sin(twist)+(crown+separate)*Math.cos(twist);
      center.addScaledVector(radial,nx).addScaledVector(binormal,nz);
      if(pearl)center.y+=.20*Math.sin(s*Math.PI);
      return center.toArray();
    },i=>pearl?(i%2?0xd5dde1:0xe9e9dc):
      (i>19?(i%2?0x4f70e3:0x7086d7):(i%2?0x193478:0x284cc6)),true);
    const mat=stock(0xffffff,pearl?0x7894ae:0x263f9c,{roughness:pearl?.29:.37,metalness:pearl?.37:.25,gloss:pearl?.35:.27,vertexColors:true});
    const segment=makeMesh(surface,mat);segment.add(cutEdge(surface,folds,116,.025,pearl?0xc8d3d6:0x8099e2));object.add(segment);parts.push(segment);
  }
  object.rotation.set(-.07,.16,-.23);
  return {object,animate({x,y,time}) {
    const p=clamp(.48+.37*x-.14*y+.12*Math.sin(time*.53));
    parts[0].morphTargetInfluences[0]=p;
    parts[1].morphTargetInfluences[0]=p;
    for(const mesh of parts)mesh.children[0].morphTargetInfluences[0]=p;
    parts[1].position.y=.08+.09*Math.sin(time*.84)+y*.14;
    parts[1].rotation.z=x*.064;
  }};
}

function islandLeaf(layer,total) {
  const n=112,points=[],index=[],groups=[];
  const h=layer/(total-1),thickness=.047;
  const outer=[],inner=[];
  for(let j=0;j<n;j++){
    const a=TAU*j/n;
    const radius=2.30+.28*Math.cos(3*a-.44+h*.95)+.18*Math.sin(2*a+.5-h)+.08*Math.cos(6*a+h);
    const scale=.95+.10*Math.sin(h*Math.PI)-.19*Math.pow(h,2.8);
    outer.push([scale*radius*Math.cos(a)*1.29+.04*Math.sin(2*a+h),scale*radius*Math.sin(a)*.91]);
    const shore=.48+.75*Math.pow(h,.8)+.115*Math.cos(a*3+.77*h)+.068*Math.sin(4*a-1.16*h);
    inner.push([.16+.22*h+shore*Math.cos(a)*1.17,-.1+shore*Math.sin(a)*.82]);
  }
  function layerSurface(ring1,y1,ring2,y2,flip,material) {
    const start=index.length,offset=points.length/3;
    for(let j=0;j<n;j++){const p=ring1[j],q=ring2[j];points.push(p[0],y1,p[1],q[0],y2,q[1]);}
    for(let j=0;j<n;j++){
      const a=offset+2*j,b=offset+2*((j+1)%n);
      if(flip)index.push(a,b+1,b,a,a+1,b+1);
      else index.push(a,b,b+1,a,b+1,a+1);
    }
    groups.push([start,index.length-start,material]);
  }
  layerSurface(outer,thickness,inner,thickness,true,0);
  layerSurface(outer,0,inner,0,false,1);
  layerSurface(outer,0,outer,thickness,true,1);
  layerSurface(inner,0,inner,thickness,false,1);
  const g=new BufferGeometry();g.setAttribute('position',new Float32BufferAttribute(points,3));g.setIndex(index);
  groups.forEach(([start,length,material])=>g.addGroup(start,length,material));
  g.computeVertexNormals();return g;
}
export function strata(){
  const object=new Group(),sheets=new Group(),leaves=[],total=30;
  const paper=stock(0xeee4c7,0xdacdb2,{metalness:.02,gloss:.05});
  const edge=stock(0xc5ab83,0xaa906d,{metalness:.03,gloss:.045});
  const blue=stock(0x3153d2,0x172b75,{metalness:.13,gloss:.16});
  const charcoal=stock(0x3a3438,0x3b3638,{metalness:.07,gloss:.11});
  for(let i=0;i<total;i++){
    const colored=i>=13&&i<=15,t=i/(total-1);
    const leaf=makeMesh(islandLeaf(i,total),colored?[blue,blue]:i===3?[charcoal,edge]:[paper,edge]);
    leaf.userData.fraction=t;
    sheets.add(leaf);leaves.push(leaf);
  }
  sheets.rotation.set(.62,-.42,-.17);object.add(sheets);
  return {object,animate({x,y,time,drive}){
    for(const leaf of leaves){
      const h=leaf.userData.fraction;
      const lift=smooth((h-.50)/.50);
      leaf.position.set(-.47+h*.89+.30*Math.sin(h*4.1)+lift*x*.62,
        (h-.5)*2.46+lift*(.13*Math.sin(time*.69)+.23*y),
        .23*Math.sin(h*4.8)+lift*drive*.27);
      leaf.rotation.y=(h-.5)*.41+.14*Math.sin(h*TAU+.2)+lift*x*.34;
      leaf.rotation.z=.013*Math.sin(h*5.2)+lift*(.055*y+.034*Math.cos(time*.61));
    }
  }};
}
