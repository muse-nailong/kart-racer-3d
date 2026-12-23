"use strict";
// gameplay.js — items, AI driving + item timing, solar charging, drift tiers, slipstream, collisions
// ---------- gameplay ----------
function spawnParticles(x,y,z,n,col,spread,up,life,size){
  for(let i=0;i<n;i++) particles.push({x,y,z,
    vx:(rnd()*2-1)*spread,vy:rnd()*up,vz:(rnd()*2-1)*spread,
    life:life*(0.6+rnd()*0.7),max:life,col,size:size*(0.6+rnd()*0.8)});
}
function throwBomb(x,z,angle,owner,range){
  // Flight time is fixed by the arc (vy/gravity), so pick the throw
  // speed that lands the bomb `range` metres ahead of the throw point.
  const T=0.8, v=clamp(range,12,62)/T;
  bombs.push({x:x+Math.sin(angle)*2.2,z:z+Math.cos(angle)*2.2,y:1.5,
    vx:Math.sin(angle)*v,vz:Math.cos(angle)*v,vy:7.6,owner,age:0,active:true});
}
function explodeBomb(bm){
  bm.active=false;
  spawnParticles(bm.x,1.2,bm.z,42,hex("#ff6a00"),7,7,.9,.34);
  spawnParticles(bm.x,1.6,bm.z,26,hex("#ffd166"),5,8,1.1,.28);
  spawnParticles(bm.x,.7,bm.z,18,hex("#495057"),4,4,1.3,.4);
  beep(90,.55,"sawtooth",.22); beep(55,.7,"square",.18);
  const R=6.8;
  if(bm.owner!=="You"&&Math.hypot(player.x-bm.x,player.z-bm.z)<R){
    if(player.shield>0||player.star>0){ setMsg("🫧 Aegis blocked the bomb!"); }
    else if(player.spin<=0){ player.spin=1.55; player.speed*=.22; shake=.8;
      setMsg("💥 Bombed by "+bm.owner+"!"); } }
  for(const ai of ais){
    if(ai.name===bm.owner)continue;
    if(Math.hypot(ai.x-bm.x,ai.z-bm.z)<R&&ai.shield<=0&&ai.star<=0&&ai.spin<=0){
      ai.spin=1.55;
      if(Math.abs(ai.dist-player.prog)<95)setMsg("💥 "+ai.name+" got bombed!");
    } }
  if(Math.hypot(player.x-bm.x,player.z-bm.z)<46)shake=Math.max(shake,.4);
}
function useItem(){
  if(mode!=="race"||!player.item||player.spin>0) return;
  const it=player.item; player.item=null;
  if(it==="boost"){ player.boost=2.4; beep(880,.3,"sawtooth",.12); setMsg("☀ SOLAR SURGE!"); }
  if(it==="shield"){ player.shield=9; beep(660,.3,"triangle",.18); setMsg("🫧 Aegis Bubble up!"); }
  if(it==="star"){ player.star=6.5; player.boost=Math.max(player.boost,6.5);
    beep(1047,.4,"triangle",.2); setMsg("🌞 SOLAR FLARE!"); }
  if(it==="banana"){ bananas.push({x:player.x-Math.sin(player.a)*2.6,
    z:player.z-Math.cos(player.a)*2.6,active:true});
    beep(392,.2,"square",.12); setMsg("🛢 Oil Slick dropped!"); }
  if(it==="bomb"){ throwBomb(player.x,player.z,player.a,"You",36+player.speed*.55);
    beep(520,.25,"square",.14); setMsg("🧨 Ember Bomb away!"); }
  if(it==="magnet"){ // pull toward the kart ahead + brief surge
    let best=null,bd=1e9; for(const ai of ais){const g=ai.dist-player.prog;
      if(g>3&&g<bd){bd=g;best=ai;}}
    player.boost=Math.max(player.boost,best?2.0:1.2);
    if(best){player.x+=(best.x-player.x)*.08;player.z+=(best.z-player.z)*.08;}
    spawnParticles(player.x,1.3,player.z,22,hex("#ef476f"),4,4,.7,.24);
    beep(620,.3,"triangle",.16); setMsg("🧲 Magnet Hook — pulled forward!"); }
  if(it==="grapple"){ player.boost=Math.max(player.boost,2.6); player.solar=clamp(player.solar+35,0,100);
    spawnParticles(player.x,1.5,player.z,24,hex("#4cc9f0"),4,5,.7,.24);
    beep(920,.3,"triangle",.16); setMsg("🪝 Grapple Line — slingshot!"); }
  if(it==="aurora"){ player.boost=Math.max(player.boost,3.6); player.shield=Math.max(player.shield,5);
    player.solar=100; spawnParticles(player.x,1.8,player.z,36,hex("#80ed99"),5,6,1,.28);
    beep(1320,.45,"triangle",.2); setMsg("🪽 Aurora Wings — comeback flight!"); }
  updateHUD();
}
function useAIItem(ai){
  if(mode!=="race"||!ai.item||ai.spin>0||ai.finished) return;
  const it=ai.item; ai.item=null; ai.itemT=0;
  const near=Math.abs(ai.dist-player.prog)<90;
  if(it==="boost"){ ai.boost=Math.max(ai.boost,2.4);
    spawnParticles(ai.x,1,ai.z,16,hex("#ff9f1c"),3,3,.6,.24);
    if(near){ setMsg("☀ "+ai.name+" used Solar Surge!"); beep(740,.22,"sawtooth",.07); } }
  if(it==="shield"){ ai.shield=9;
    spawnParticles(ai.x,1.4,ai.z,16,hex("#4cc9f0"),3,3,.7,.22);
    if(near){ setMsg("🫧 "+ai.name+" raised an Aegis Bubble!"); beep(587,.22,"triangle",.08); } }
  if(it==="star"){ ai.star=6.5; ai.boost=Math.max(ai.boost,6.5);
    spawnParticles(ai.x,1.6,ai.z,24,hex("#ffd166"),4,4,.8,.26);
    if(near){ setMsg("🌞 "+ai.name+" has Solar Flare!"); beep(988,.3,"triangle",.09); } }
  if(it==="banana"){
    bananas.push({x:ai.x-Math.sin(ai.a)*2.6,z:ai.z-Math.cos(ai.a)*2.6,active:true});
    if(near){ setMsg("🛢 "+ai.name+" dropped an Oil Slick!"); beep(392,.2,"square",.07); } }
  if(it==="magnet"||it==="grapple"||it==="aurora"){
    ai.boost=Math.max(ai.boost,it==="aurora"?3.6:it==="grapple"?2.6:2.0);
    if(it==="aurora")ai.shield=Math.max(ai.shield,5);
    if(it==="grapple")ai.solar=clamp((ai.solar||0)+35,0,100);
    spawnParticles(ai.x,1.5,ai.z,24,hex(it==="aurora"?"#80ed99":"#4cc9f0"),4,5,.8,.26);
    if(near)setMsg(ITEMS[it].icon+" "+ai.name+" used "+ITEMS[it].name+"!"); }
  if(it==="bomb"){
    // Aim at the nearest kart ahead, leading the target by skill.
    let tx=null,tz=null,best=1e9;
    const cands=[{x:player.x,z:player.z,dist:player.prog,sp:player.speed},
      ...ais.filter(o=>o!==ai).map(o=>({x:o.x,z:o.z,dist:o.dist,sp:o.speed}))];
    for(const c of cands){ const gap=c.dist-ai.dist;
      if(gap>4&&gap<best){best=gap;tx=c.x+Math.sin(ai.a)*c.sp*.45*ai.itemSkill;
        tz=c.z+Math.cos(ai.a)*c.sp*.45*ai.itemSkill;} }
    const aim=(tx==null)?ai.a:Math.atan2(tx-ai.x,tz-ai.z);
    const range=(tx==null)?38:Math.hypot(tx-ai.x,tz-ai.z);
    throwBomb(ai.x,ai.z,aim,ai.name,range);
    if(near){ setMsg("🧨 "+ai.name+" threw an Ember Bomb!"); beep(520,.25,"square",.08); } }
}
function resetToTrack(){
  if(mode!=="race") return;
  const q=pointAt(player.prog,0);
  player.x=q.x; player.z=q.z; player.a=q.angle; player.speed=Math.min(player.speed,10);
  player.spin=0; setMsg("Back on track!");
}
function finishRace(){
  mode="finished"; player.finished=true; player.finishTime=raceTime;
  const table=standings();
  table.forEach((r,i)=>{ cupPoints[r.name]=(cupPoints[r.name]||0)+(CUP_POINTS[i]||1); });
  const pos=playerPos(), suf=["st","nd","rd"][pos-1]||"th";
  const cupTable=Object.entries(cupPoints).sort((a,b)=>b[1]-a[1]);
  const cupPos=cupTable.findIndex(e=>e[0]==="You")+1;
  $("finishTitle").textContent = cupRound>=3?(cupPos===1?"🏆 SUNSET CUP CHAMPION!":"🏆 CUP COMPLETE")
    :(pos===1?"🏆 YOU WIN ROUND "+cupRound+"!":"🏁 ROUND "+cupRound+" FINISH");
  $("finishSub").textContent = "You finished "+pos+suf+" of 12 · Cup standing "+cupPos+" of 12 ("+cupPoints.You+" pts)";
  $("finishStats").textContent=LAYOUTS[layoutIdx].name+" · Race "+fmt(raceTime)+" · Best lap "+fmt(player.best)+
    " · Points 15-12-10-8-6-5-4-3-2-1-1-1";
  $("againBtn").textContent=cupRound>=3?"🏆 NEW SUNSET CUP":"🏆 NEXT CUP ROUND "+(cupRound+1)+"/3 — "+LAYOUTS[(layoutIdx+1)%3].name;
  $("results").innerHTML=table.map((r,i)=>
    "<div class='"+(r.me?"me":"")+"'><span>"+(i+1)+". "+r.name+" +"+(CUP_POINTS[i]||1)+"</span><span>"+
    "Cup "+cupPoints[r.name]+" pts</span></div>").join("");
  $("finishScreen").classList.remove("hidden");
  jingle();
  for(let i=0;i<5;i++) spawnParticles(player.x+(rnd()*2-1)*6,6+rnd()*4,player.z+(rnd()*2-1)*6,
    26,hex(["#ffd166","#ef476f","#06d6a0","#4cc9f0","#c77dff"][i]),5,3,2.2,.3);
}
function startRace(nextRound){
  if(nextRound===true){ if(cupRound>=3){ cupRound=1; layoutIdx=0;
      RACERS.forEach(r=>cupPoints[r.name]=0); }
    else { cupRound++; layoutIdx=(layoutIdx+1)%3; } }
  initAudio(); resetRace(); updateHUD(); setMsg("");
  $("startScreen").classList.add("hidden");
  $("finishScreen").classList.add("hidden");
  $("pauseScreen").classList.add("hidden");
  mode="countdown"; countT=3.999;
  $("countdown").classList.remove("hidden");
}

function stepPlayer(dt){
  const up=keys.KeyW||keys.ArrowUp, down=keys.KeyS||keys.ArrowDown;
  let steer=0;
  if(keys.KeyA||keys.ArrowLeft) steer+=1;
  if(keys.KeyD||keys.ArrowRight) steer-=1;
  if(mouseActive>0 && steer===0) steer=clamp(-mouseSteer*1.6,-1,1);
  player.steerVis=lerp(player.steerVis,steer,.25);
  player.boost=Math.max(0,player.boost-dt);
  player.shield=Math.max(0,player.shield-dt);
  player.star=Math.max(0,player.star-dt);
  // off-track check via nearest sample
  let bestI=player.lastCum,bestD=1e18;
  for(let k=-46;k<=46;k++){ const i=(player.lastCum+k+NS)%NS, s=samples[i];
    const dx=player.x-s.x,dz=player.z-s.z,d=dx*dx+dz*dz;
    if(d<bestD){bestD=d;bestI=i;} }
  const near=samples[bestI];
  const lateral=(player.x-near.x)*near.nx+(player.z-near.z)*near.nz;
  player.off=Math.abs(lateral)>HALF+.6;
  player.inLight=chargeSolar(player,player.prog,lateral,dt,true);
  // continuous progress (unwrap nearest-sample distance)
  let delta=near.cum-(((player.prog%trackLen)+trackLen)%trackLen);
  if(delta>trackLen/2)delta-=trackLen; if(delta<-trackLen/2)delta+=trackLen;
  if(Math.abs(delta)<26) player.prog+=delta;
  player.lastCum=bestI;
  const newLap=clamp(Math.floor(player.prog/trackLen)+1,1,LAPS+1);
  if(newLap>player.lap && player.prog>0){
    const lapTime=raceTime-player.lapStart; player.lapStart=raceTime;
    if(player.lap>=1 && lapTime>20) player.best=player.best==null?lapTime:Math.min(player.best,lapTime);
    player.lap=newLap;
    if(player.prog>=LAPS*trackLen){ finishRace(); return; }
    setMsg(player.lap===LAPS?"🔔 FINAL LAP!":"Lap "+player.lap+" — "+fmt(lapTime));
    beep(784,.22,"triangle",.18);
  }
  // driving model
  const maxSpeed=(player.off?OFFROAD_TOP:TOP_SPEED)+(player.boost>0?BOOST_BONUS:0);
  if(player.spin>0){ player.spin-=dt; player.a+=dt*11; player.speed*=Math.pow(.12,dt); }
  else {
    if(up) player.speed+= (player.boost>0?BOOST_ACCEL:ACCEL)*dt;
    else if(down) player.speed-= (player.speed>1?BRAKE:13)*dt;
    else player.speed-=player.speed*.55*dt;
    player.speed=clamp(player.speed,-11,maxSpeed);
    if(!up && player.speed>maxSpeed) player.speed=Math.max(maxSpeed,player.speed-26*dt);
    // Minimum grip while rolling: at crawl speed against a barrier
    // the kart must still be able to steer away, not only reverse.
    const grip=clamp(Math.abs(player.speed)/9,Math.abs(player.speed)>.4?.42:0,1);
    const drifting=(keys.ShiftLeft||keys.ShiftRight)&&Math.abs(steer)>0&&player.speed>16;
    if(drifting){ player.drifting=true; player.drift+=dt;
      player.a+=steer*dt*2.15*grip*Math.sign(player.speed||1);
      spawnParticles(player.x,0.35,player.z,2,hex("#ffd166"),2.4,2.2,.5,.17);
    } else {
      if(player.drifting&&player.drift>.45){ const driftTier=player.drift>1.6?3:player.drift>.95?2:1;
        player.boost=Math.max(player.boost,.7+driftTier*.45);
        setMsg("💨 Drift tier "+driftTier+" boost!"); beep(820+driftTier*160,.22,"sawtooth",.1); }
      player.drifting=false; player.drift=0;
      player.a+=steer*dt*1.62*grip*Math.sign(player.speed||1);
    }
  }
  // Move in substeps (max ~0.45 m each) and resolve the barrier after
  // every substep against a FRESH nearest sample. The old code moved
  // once per frame, then pushed out using the pre-move lateral offset:
  // at boost speed the kart tunnelled into the barrier blocks, the
  // stale normal pushed it along/into the wall on corners, and with
  // speed cut every frame it sat wedged inside the barrier, able only
  // to reverse out. Barrier inner face is at HALF+1.725 and the kart
  // is ~1.05 m half-wide, so the centre limit is HALF+0.62.
  const LIMIT=HALF+.62;
  const steps=Math.max(1,Math.ceil(Math.abs(player.speed)*dt/.45));
  for(let st=0;st<steps;st++){
    player.x+=Math.sin(player.a)*player.speed*dt/steps;
    player.z+=Math.cos(player.a)*player.speed*dt/steps;
    let bi=player.lastCum,bd=1e18;
    for(let k=-30;k<=30;k++){ const i=(player.lastCum+k+NS)%NS, s=samples[i];
      const dx=player.x-s.x,dz=player.z-s.z,d=dx*dx+dz*dz;
      if(d<bd){bd=d;bi=i;} }
    const s=samples[bi];
    const lat=(player.x-s.x)*s.nx+(player.z-s.z)*s.nz;
    if(Math.abs(lat)>LIMIT){
      const side=Math.sign(lat);
      // Push fully out along the current normal — never leave the
      // kart centre past the limit, so it cannot clip into a block.
      player.x-=s.nx*(lat-side*LIMIT);
      player.z-=s.nz*(lat-side*LIMIT);
      // Slide along the wall: reflect the heading's outward component
      // across the track tangent (with a little bounce) instead of
      // keeping the nose buried in the barrier.
      const hx=Math.sin(player.a)*Math.sign(player.speed||1),
            hz=Math.cos(player.a)*Math.sign(player.speed||1);
      const out=hx*s.nx*side+hz*s.nz*side;
      if(out>0){
        const rx=hx-2*out*s.nx*side, rz=hz-2*out*s.nz*side;
        // Blend the reflection in so a scrape deflects, a head-on
        // hit turns the kart back along the track.
        const blend=clamp(out*1.6,.35,1);
        let na=Math.atan2(lerp(hx,rx,blend),lerp(hz,rz,blend));
        if(player.speed<0)na+=Math.PI;
        player.a=na;
        if(Math.abs(player.speed)>14&&st===0){ shake=.35; beep(140,.18,"square",.14);
          spawnParticles(player.x,.7,player.z,10,hex("#ffd166"),3,3,.5,.18); }
        player.speed*=1-.45*out;   // scrub speed by impact angle only
      }
    }
    player.lastCum=bi;
  }
  player.x=clamp(player.x,-168,168); player.z=clamp(player.z,-168,168);
  // slipstreamBoost: tuck in behind a rival to build a tow.
  for(const ai of ais){ const gap=ai.dist-player.prog;
    if(gap>4&&gap<18&&Math.hypot(ai.x-player.x,ai.z-player.z)<19){
      player.speed=Math.min(player.speed+7*dt,TOP_SPEED+6);
      if(rnd()<dt*2)spawnParticles(player.x,1,player.z,3,hex("#a9d6ff"),2,2,.4,.16); break; } }
  player.wheel+=player.speed*dt/.42;
  if(player.boost>0) spawnParticles(
    player.x-Math.sin(player.a)*1.9,.55,player.z-Math.cos(player.a)*1.9,
    3,hex(rnd()>.5?"#ff9e00":"#4cc9f0"),1.1,1.4,.42,.3);
  if(player.off&&Math.abs(player.speed)>8)
    spawnParticles(player.x,.3,player.z,2,hex("#8a9a5b"),2.6,2.6,.6,.22);
  // item boxes
  for(const box of itemBoxes){
    if(!box.active) continue;
    if(Math.hypot(player.x-box.x,player.z-box.z)<2.6){
      box.active=false; box.respawn=6;
      if(!player.item){ player.item=drawItem(playerPos());
        setMsg(ITEMS[player.item].icon+" "+ITEMS[player.item].name+" — Space / click!");
        beep(1175,.2,"triangle",.18); }
      spawnParticles(box.x,1.4,box.z,16,shade(hex("#ffd166"),1.4),3.4,3.4,.7,.2);
    }
  }
  // bananas
  for(const bn of bananas){
    if(!bn.active) continue;
    if(Math.hypot(player.x-bn.x,player.z-bn.z)<1.5){
      bn.active=false;
      if(player.shield>0||player.star>0){ setMsg("🫧 Oil blocked!"); beep(520,.2,"triangle",.16); }
      else { player.spin=1.25; player.speed*=.25; shake=.5;
        setMsg("🛢 Oil Slick spin!"); beep(300,.4,"sawtooth",.16); }
    }
  }
}
function stepAI(dt){
  for(const ai of ais){
    ai.boost=Math.max(0,ai.boost-dt);
    ai.shield=Math.max(0,ai.shield-dt);
    ai.star=Math.max(0,ai.star-dt);
    // Track shape ahead: signed curvature drives corner speed AND line.
    const ahead=pointAt(ai.dist+26,0), here=pointAt(ai.dist,0);
    let signedCurve=ahead.angle-here.angle;
    if(signedCurve>Math.PI)signedCurve-=2*Math.PI;
    if(signedCurve<-Math.PI)signedCurve+=2*Math.PI;
    const curve=Math.abs(signedCurve), curvature=curve/26;
    // Item timing by skill: sharp AI holds boost for straights, drops
    // bananas only with the player close behind, shields vs hazards;
    // scruffy AI just fires after a random delay.
    if(ai.item&&ai.spin<=0&&!ai.finished){
      ai.itemT-=dt;
      const gapToPlayer=ai.dist-player.prog;
      const bananaAhead=bananas.some(bn=>bn.active&&Math.hypot(ai.x-bn.x,ai.z-bn.z)<16);
      const smart=ai.itemSkill;
      const goodMoment=
        (ai.item==="shield"&&bananaAhead)||
        (ai.item==="banana"&&gapToPlayer>0&&gapToPlayer<18+42*smart)||
        (ai.item==="boost"&&curve<.16&&Math.abs(gapToPlayer)<70)||
        (ai.item==="star"&&Math.abs(gapToPlayer)<30+30*smart)||
        (ai.item==="bomb"&&gapToPlayer>-46&&gapToPlayer<-9)||
        ((ai.item==="magnet"||ai.item==="grapple"||ai.item==="aurora")&&gapToPlayer<-12);
      const impatient=ai.itemT<=-(1-smart)*3.5;   // weak AI wastes items
      if((ai.itemT<=0&&goodMoment)||impatient) useAIItem(ai);
    }
    // Same top speed / boost / accel / brake as the player. Corner
    // target v=turnRate/curvature with per-AI technique; the player
    // (1.62, or 2.15 drifting) sits mid-pack, so clean lines win.
    let target=TOP_SPEED+(ai.boost>0?BOOST_BONUS:0);
    if(curvature>1e-4) target=Math.min(target,ai.turnRate/curvature);
    if(raceTime<ai.react) target=0;               // launch reaction
    if(ai.spin>0){ ai.spin-=dt; target=4; }
    ai.speed+=clamp(target-ai.speed,-BRAKE*dt,(ai.boost>0?BOOST_ACCEL:ACCEL)*dt);
    ai.speed=clamp(ai.speed,0,TOP_SPEED+BOOST_BONUS);
    // Real geometry, same as the player's free movement: on the inside
    // line the kart covers less ground per metre of centreline, so a
    // good apex line genuinely gains time at identical kart speed.
    ai.dist+=ai.speed*dt/clamp(1+ai.lane*(signedCurve/26),.93,1.07);
    // Racing line: swing to the apex (inside) for corners, personal
    // offset on straights; dodge bananas; pull out to overtake.
    let wantLane=clamp(-signedCurve*13,-4.4,4.4)*(0.55+ai.skill*.45)+ai.lanePref*(curve<.12?1:.3);
    for(const bn of bananas){ if(!bn.active)continue;
      const dx=bn.x-ai.x,dz=bn.z-ai.z;
      const fwd=dx*Math.sin(ai.a)+dz*Math.cos(ai.a);
      const lat=dx*Math.cos(ai.a)-dz*Math.sin(ai.a);
      if(fwd>2&&fwd<22&&Math.abs(lat)<3.2)
        wantLane=clamp(wantLane+(lat>=0?-4.6:4.6)*(0.5+ai.skill*.5),-6.4,6.4);
    }
    const rivals=[{dist:player.prog,lane:null,x:player.x,z:player.z},
                  ...ais.filter(o=>o!==ai).map(o=>({dist:o.dist,lane:o.lane,x:o.x,z:o.z}))];
    for(const rv of rivals){
      const gapAhead=rv.dist-ai.dist;
      if(gapAhead>1&&gapAhead<15){
        const rvLane=rv.lane==null?ai.lane+((rv.x-ai.x)*Math.cos(ai.a)-(rv.z-ai.z)*Math.sin(ai.a)):rv.lane;
        if(Math.abs(rvLane-ai.lane)<3.4)
          wantLane=clamp(rvLane+(rvLane>0?-4.8:4.8),-6.4,6.4);   // overtake side
      }
    }
    // Sharp AI chase the light band too; scruffy AI mostly ignore it.
    wantLane=lerp(wantLane,solarLane(ai.dist),.18+ai.skill*.5);
    ai.lane=lerp(ai.lane,clamp(wantLane,-6.4,6.4),dt*(0.7+ai.skill*1.1));
    chargeSolar(ai,ai.dist,ai.lane,dt,false);
    const q=pointAt(ai.dist,ai.lane);
    ai.x=q.x; ai.z=q.z; ai.a=q.angle+(ai.spin>0?Math.sin(raceTime*16+ai.phase)*2.4:0);
    ai.wheel+=ai.speed*dt/.42;
    if(!ai.finished&&ai.dist>=LAPS*trackLen){ ai.finished=true; ai.finishTime=raceTime; }
    // AI picks up items like the player, then uses them on its own timer
    for(const box of itemBoxes) if(box.active&&!ai.item&&Math.hypot(ai.x-box.x,ai.z-box.z)<2.4){
      box.active=false; box.respawn=6;
      ai.item=drawItem(standings().findIndex(r=>r.name===ai.name)+1);
      ai.itemT=(1.6-ai.itemSkill)+rnd()*(3.2-ai.itemSkill*1.8); }
    // No free bananas: AI items only ever come from item boxes.
    for(const bn of bananas) if(bn.active&&Math.hypot(ai.x-bn.x,ai.z-bn.z)<1.4){
      bn.active=false;
      if(ai.shield>0||ai.star>0){
        spawnParticles(ai.x,1.2,ai.z,12,hex("#4cc9f0"),3,3,.5,.2);
        if(Math.abs(ai.dist-player.prog)<90)setMsg("🫧 "+ai.name+" blocked the oil!");
      } else ai.spin=1.3; }
    // bump with player
    const dx=player.x-ai.x,dz=player.z-ai.z,d=Math.hypot(dx,dz);
    if(d<2.25&&d>0.001){
      if(ai.star>0&&player.spin<=0&&player.shield<=0&&player.star<=0){
        player.spin=1.4; player.speed*=.3; shake=.5;
        setMsg("🌞 "+ai.name+" Solar-Flared you!"); beep(330,.35,"square",.15);
        spawnParticles(player.x,1.2,player.z,18,hex("#ffd166"),4,4,.7,.22); }
      else if(player.star>0&&ai.spin<=0&&ai.shield<=0&&ai.star<=0){ ai.spin=1.6; setMsg("🌞 Solar-Flared "+ai.name+"!");
        beep(440,.25,"square",.15); spawnParticles(ai.x,1.2,ai.z,18,hex("#ffd166"),4,4,.7,.22); }
      else if(player.shield<=0){ player.x+=dx/d*(2.25-d)*.6; player.z+=dz/d*(2.25-d)*.6;
        player.speed*=.86; shake=Math.max(shake,.22); beep(180,.15,"square",.12); }
      ai.dist-=dt*3;
    }
  }
}
function stepWorld(dt){
  for(const bm of bombs){ if(!bm.active)continue;
    bm.age+=dt; bm.vy-=19*dt;
    bm.x+=bm.vx*dt; bm.z+=bm.vz*dt; bm.y+=bm.vy*dt;
    if(bm.age>.22){
      const hitKart=(bm.owner!=="You"&&Math.hypot(player.x-bm.x,player.z-bm.z)<2.3&&bm.y<2.6)||
        ais.some(ai=>ai.name!==bm.owner&&Math.hypot(ai.x-bm.x,ai.z-bm.z)<2.3&&bm.y<2.6);
      if(hitKart||bm.y<=.45)explodeBomb(bm);
    } }
  bombs=bombs.filter(bm=>bm.active);
  for(const box of itemBoxes) if(!box.active){ box.respawn-=dt; if(box.respawn<=0)box.active=true; }
  for(const p of particles){ p.life-=dt; p.x+=p.vx*dt; p.y+=p.vy*dt; p.z+=p.vz*dt; p.vy-=7*dt;
    if(p.y<.12){p.y=.12;p.vy*=-.35;} }
  particles=particles.filter(p=>p.life>0);
  if(msgT>0){ msgT-=dt; if(msgT<=0)$("raceMsg").textContent=""; }
  shake=Math.max(0,shake-dt*1.6);
}
