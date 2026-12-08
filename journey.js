(() => {
  'use strict';
  const stops = [0, .27, .54, .79, 1];
  const depths = [0, -22, -44, -66, -88];
  const viewingDistance = 14;
  const eyeHeight = .60;
  const offsets = [.28, -.27, .28, -.23, .23];

  // One projection for DOM and GPU. A stage occupies a permanent Z plane;
  // advancing through it increases its apparent size, then takes it behind the eye.
  function perspective(progress, aspect) {
    const p = Math.max(0, Math.min(1, progress)), phone = aspect < .84;
    let part = 0;
    while (part < stops.length - 2 && p >= stops[part + 1]) part++;
    const u = (p - stops[part]) / (stops[part + 1] - stops[part]);
    const eyeZ = viewingDistance + depths[part] + (depths[part+1] - depths[part])*u;
    const fov = phone ? 52 : 44;
    const viewHeight = 2 * viewingDistance * Math.tan(fov * Math.PI / 360);
    const stations = depths.map((z, i) => {
      const distance = eyeZ - z, side = Math.sign(offsets[i]);
      const scale = distance > .1 ? viewingDistance / distance : 0;
      const dockX = offsets[i] * (phone ? .77 : 1);
      const dockY = phone ? -.14 : -.055;
      return {distance, scale, side, x:.5 + dockX * scale, y:.5 + dockY * scale,
        worldX:dockX * viewHeight * aspect, worldY:eyeHeight - dockY * viewHeight};
    });
    return {eyeZ, fov, viewHeight, stations, active:u < (part===2?.88:.35) ? part : part + 1};
  }
  // Permanent 4:3 prints along the same camera rail as the water and gantries.
  const workDepths=[0,-7.5,-15,-22.5,-30,-37.5,-45,-52.5];
  function workPlacements(aspect){
    const narrow=aspect<.84;
    const view=2*viewingDistance*Math.tan((narrow?52:44)*Math.PI/360);
    const width=Math.min(view*(narrow?.71:.68),view*aspect*(narrow?.63:.36));
    return workDepths.map((z,i)=>{
      const side=i%2===0?1:-1;
      return {x:side*view*aspect*(narrow?.175:.235),y:eyeHeight+view*(i%3===0?.055:.018),
        z,width,height:width*.75,yaw:-side*(narrow?.16:.25)};
    });
  }
  function flatWorkQuads(progress,aspect,lookX,lookY){
    const frame=perspective(progress,aspect), focal=1/(2*Math.tan(frame.fov*Math.PI/360));
    return workPlacements(aspect).map(({x,y,z,width,height,yaw})=>{
      const edges=[[-width/2,height/2],[width/2,height/2],[width/2,-height/2-width*.12],[-width/2,-height/2-width*.12]];
      if(frame.eyeZ-z<1+Math.abs(Math.sin(yaw))*width/2)return null;
      return edges.map(([dx,dy])=>{
        const depth=frame.eyeZ-z+Math.sin(yaw)*dx;
        return [50+100*focal*(x+dx*Math.cos(yaw)-lookX*.48)/(depth*aspect),
          50-100*focal*(y+dy-eyeHeight+lookY*.22)/depth];
      });
    });
  }
  function progressAtDepth(z){
    let i=0;while(i<depths.length-2 && z<depths[i+1])i++;
    return stops[i]+(stops[i+1]-stops[i])*(depths[i]-z)/(depths[i]-depths[i+1]);
  }
  const workStops=workDepths.map(progressAtDepth);
  window.FolioJourney = {workPlacements,flatWorkQuads,workStops,stops, depths, viewingDistance, eyeHeight, offsets, perspective};
})();
