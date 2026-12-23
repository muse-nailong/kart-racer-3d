"use strict";
// render.js — dynamic meshes incl. golden light band, main loop, camera
// ---------- dynamic meshes ----------
// Kart bodies are stamped from templates into a preallocated buffer:
// one yaw (+roll) transform per vertex, zero per-frame allocation.
const dynData=new Float32Array(3000000);
function stampKart(tpl,x,z,angle,bounce,lean,o){
  const ca=Math.cos(angle),sa=Math.sin(angle);
  const cl=Math.cos(lean),sl=Math.sin(lean);
  for(let i=0;i<tpl.length;i+=9){
    const lx=tpl[i]*cl-tpl[i+1]*sl, ly=tpl[i]*sl+tpl[i+1]*cl, lz=tpl[i+2];
    dynData[o++]=x+lx*ca+lz*sa; dynData[o++]=ly+bounce; dynData[o++]=z-lx*sa+lz*ca;
    const nx=tpl[i+3]*cl-tpl[i+4]*sl, ny=tpl[i+3]*sl+tpl[i+4]*cl, nz=tpl[i+5];
    dynData[o++]=nx*ca+nz*sa; dynData[o++]=ny; dynData[o++]=-nx*sa+nz*ca;
    dynData[o++]=tpl[i+6]; dynData[o++]=tpl[i+7]; dynData[o++]=tpl[i+8];
  }
  return o;
}
function buildDynamic(t){
  let o=0;
  const pBounce=Math.abs(Math.sin(t*22+player.x))*.035*clamp(Math.abs(player.speed)/34,0,1);
  o=stampKart(kartTemplates[0],player.x,player.z,player.a,pBounce,
              player.drifting?-player.steerVis*.14:0,o);
  ais.forEach((ai,i)=>{
    const bounce=Math.abs(Math.sin((t+ai.phase)*22+ai.x))*.035*clamp(ai.speed/34,0,1);
    o=stampKart(kartTemplates[i+1],ai.x,ai.z,ai.a,bounce,0,o);
  });
  const b=new Builder();
  addWheels(b,player.x,player.z,player.a,player.accent,-player.steerVis*.42,player.wheel,pBounce);
  for(const ai of ais) addWheels(b,ai.x,ai.z,ai.a,ai.accent,0,ai.wheel,0);
  if(player.shield>0)addSparkles(b,player.x,player.z,t,"shield");
  if(player.star>0)addSparkles(b,player.x,player.z,t,"star");
  for(const ai of ais){
    if(ai.shield>0)addSparkles(b,ai.x,ai.z,t,"shield");
    if(ai.star>0)addSparkles(b,ai.x,ai.z,t,"star");
  }
  // (golden light band is drawn separately as a flat decal ribbon —
  // see buildBand; slab boxes overlapped each other and the road
  // paint and flickered where their top faces crossed)
  // Item crates: golden box, orange frame, glowing "?" on all 4 sides.
  const QMARK=[".###.","#...#","....#","...#.","..#..",".....","..#.."];
  for(const box of itemBoxes){ if(!box.active)continue;
    const y=1.35+Math.sin(t*3+box.phase)*.28;
    const m=mul(T(box.x,y,box.z),mul(Ry(t*2.2+box.phase),Rx(.12)));
    b.box(m,1.3,1.3,1.3,shade(hex("#ffb703"),1.3));                    // crate body
    const frame=shade(hex("#fb8500"),1.25), S2=.65;
    for(const sx of [1,-1]) for(const sy of [1,-1]) {                  // 12 frame edges
      b.box(mul(m,T(sx*S2,sy*S2,0)),.16,.16,1.42,frame);
      b.box(mul(m,T(sx*S2,0,sy*S2)),.16,1.42,.16,frame);
      b.box(mul(m,T(0,sx*S2,sy*S2)),1.42,.16,.16,frame);
    }
    const qCol=shade(hex("#ffffff"),1.9), qShadow=hex("#9a3412");
    for(let face=0;face<4;face++){
      const fm=mul(m,Ry(face*Math.PI/2));
      for(let r=0;r<7;r++) for(let c=0;c<5;c++){
        if(QMARK[r][c]!=="#")continue;
        const px=(c-2)*.17, py=(3-r)*.17;
        b.box(mul(fm,T(px+.035,py-.035,.66)),.155,.155,.07,qShadow);   // drop shadow
        b.box(mul(fm,T(px,py,.7)),.155,.155,.07,qCol);                 // "?" pixels
      }
    }
    b.sphere(at(box.x,y+1.05,box.z),.16,shade(hex("#fff3b0"),1.9),7,5); // sparkle cap
  }
  for(const bm of bombs){ if(!bm.active)continue;
    b.sphere(at(bm.x,bm.y,bm.z),.62,hex("#212529"),12,9);              // bomb body
    b.sphere(at(bm.x-.2,bm.y+.24,bm.z+.42),.2,shade(hex("#a9d6ff"),1.4),8,6); // glint
    b.cyl(at(bm.x,bm.y+.62,bm.z),.2,.3,hex("#6c757d"),9);              // cap
    b.cyl(mul(at(bm.x,bm.y+.88,bm.z),Rz(.5)),.05,.5,hex("#9c6644"),5); // fuse
    const flick=.16+Math.abs(Math.sin(t*26+bm.x))*.16;
    b.sphere(at(bm.x+.24,bm.y+1.12,bm.z),flick,shade(hex("#ffd60a"),2),7,5); // spark
    b.box(at(bm.x,.06,bm.z),1.5,.05,1.5,hex("#2e3038"));               // ground shadow
  }
  for(const bn of bananas){ if(!bn.active)continue; // oil slick puddle
    b.cyl(at(bn.x,.09,bn.z),1.25,.08,hex("#14141c"),14);
    b.cyl(at(bn.x+.35,.13,bn.z-.25),.62,.06,shade(hex("#4361ee"),1.25),12);
    b.cyl(at(bn.x-.42,.14,bn.z+.3),.42,.06,shade(hex("#9d4edd"),1.3),10);
  }
  for(const p of particles) b.box(at(p.x,p.y,p.z,p.life*7),p.size,p.size,p.size,p.col);
  dynData.set(b.v,o); o+=b.v.length;
  return o/9; // vertex count
}

// CHASE THE LIGHT band: flat golden ribbon following the spline,
// adjacent non-overlapping quads at y=.03, drawn with polygon offset
// so it wins depth against the road paint without z-fighting.
function buildBand(t){
  const b=new Builder(), half=LAYOUTS[layoutIdx].band, step=2.2;
  for(let d=0;d<trackLen;d+=step){
    const c0=solarLane(d), c1=solarLane(d+step);
    const aL=pointAt(d,c0+half), aR=pointAt(d,c0-half);
    const nL=pointAt(d+step,c1+half), nR=pointAt(d+step,c1-half);
    const pulse=1.3+Math.sin(t*5+d*.08)*.3;
    b.flat([aL.x,.03,aL.z],[aR.x,.03,aR.z],[nR.x,.03,nR.z],[nL.x,.03,nL.z],
           shade(hex("#ffb703"),pulse));
  }
  return b.v;
}

// ---------- main loop ----------
let last=performance.now(), elapsed=0;
function frame(now){
  requestAnimationFrame(frame);
  let dt=Math.min((now-last)/1000,.05); last=now; elapsed+=dt;
  mouseActive=Math.max(0,mouseActive-dt);
  if(mode==="countdown"){
    const before=Math.ceil(countT); countT-=dt; const after=Math.ceil(countT);
    if(after!==before&&after>=1)beep(440,.18,"square",.18);
    $("countdown").textContent=countT>0.35?String(Math.max(1,Math.ceil(countT-.35))):"GO!";
    if(countT<=0){ mode="race"; raceTime=0; player.lapStart=0;
      $("countdown").textContent="GO!"; beep(880,.5,"square",.22);
      setTimeout(()=>$("countdown").classList.add("hidden"),750); }
  } else if(mode==="race"){
    raceTime+=dt; stepPlayer(dt); if(mode==="race")stepAI(dt); stepWorld(dt); updateHUD();
  } else if(mode==="finished"||mode==="menu"){
    stepWorld(dt);
    if(mode==="finished"){ // victory cruise
      player.speed=lerp(player.speed,13,dt);
      const q=pointAt(player.prog+=player.speed*dt,Math.sin(elapsed)*2);
      player.x=q.x;player.z=q.z;player.a=q.angle;player.wheel+=player.speed*dt/.42;
      for(const ai of ais){ ai.dist+=Math.min(ai.speed,20)*dt;
        const w=pointAt(ai.dist,ai.lane); ai.x=w.x;ai.z=w.z;ai.a=w.angle; }
      updateHUD();
    }
  }
  if(engineGain) {
    const on=(mode==="race"||mode==="countdown")&&!muted;
    engineGain.gain.value=lerp(engineGain.gain.value,on?.035:0,.1);
    if(engineOsc)engineOsc.frequency.value=55+Math.abs(player.speed)*4.4+(player.boost>0?36:0);
  }
  // camera
  let cam,look;
  if(mode==="menu"){
    const a=elapsed*.14, c=pointAt(0,0);
    cam=[c.x+Math.cos(a)*34,13+Math.sin(elapsed*.4)*3,c.z+Math.sin(a)*34];
    look=[c.x,1.5,c.z];
  } else {
    let da=player.a-camAngle;
    while(da>Math.PI)da-=2*Math.PI; while(da<-Math.PI)da+=2*Math.PI;
    camAngle+=da*Math.min(1,dt*4.2);
    const back=13.5+Math.abs(player.speed)*.07, up=6.4;
    cam=[player.x-Math.sin(camAngle)*back+(rnd()*2-1)*shake,
         up+(rnd()*2-1)*shake*.6,
         player.z-Math.cos(camAngle)*back+(rnd()*2-1)*shake];
    look=[player.x+Math.sin(camAngle)*11,1.6,player.z+Math.cos(camAngle)*11];
  }
  // Tight near/far (camera is always >10 m from the kart, scenery
  // ends ~300 m out): a wide frustum starves depth precision and
  // makes distant road paint flicker.
  const mvp=mul(persp(1.12,canvas.width/canvas.height,1.2,460),lookAt(cam,look,[0,1,0]));
  gl.clearColor(0,0,0,0); gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL);
  drawMesh(staticMesh,mvp,cam);
  const band=buildBand(elapsed);
  gl.bindBuffer(gl.ARRAY_BUFFER,dynBuf);
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(band),gl.DYNAMIC_DRAW);
  gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(-3,-3);
  drawMesh({buf:dynBuf,count:band.length/9},mvp,cam);
  gl.disable(gl.POLYGON_OFFSET_FILL);
  const dynCount=buildDynamic(elapsed);
  gl.bindBuffer(gl.ARRAY_BUFFER,dynBuf);
  gl.bufferData(gl.ARRAY_BUFFER,dynData.subarray(0,dynCount*9),gl.DYNAMIC_DRAW);
  drawMesh({buf:dynBuf,count:dynCount},mvp,cam);
}
requestAnimationFrame(frame);
