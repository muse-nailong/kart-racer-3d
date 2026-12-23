"use strict";
// main.js — input, layout-card picker, kart colours, deterministic screenshot poses
// ---------- input ----------
addEventListener("keydown",e=>{
  if(["ArrowUp","ArrowDown","ArrowLeft","ArrowRight","Space"].includes(e.code))e.preventDefault();
  keys[e.code]=true;
  if(e.code==="Space")useItem();
  if(e.code==="KeyR")resetToTrack();
  if(e.code==="KeyM"){ muted=!muted; setMsg(muted?"🔇 Muted":"🔊 Sound on"); }
  if(e.code==="KeyP"||e.code==="Escape"){
    if(mode==="race"){ mode="paused"; $("pauseScreen").classList.remove("hidden"); }
    else if(mode==="paused"){ mode="race"; $("pauseScreen").classList.add("hidden"); }
  }
  if(e.code==="Enter"&&(mode==="menu"||mode==="finished"))startRace();
});
addEventListener("keyup",e=>{ keys[e.code]=false; });
addEventListener("mousemove",e=>{
  mouseSteer=(e.clientX/innerWidth-.5)*2; mouseActive=2.2;
});
canvas.addEventListener("mousedown",()=>{ initAudio(); useItem(); });
$("startBtn").addEventListener("click",()=>startRace(false));
$("againBtn").addEventListener("click",()=>startRace(true));
$("resumeBtn").addEventListener("click",()=>{
  if(mode==="paused"){ mode="race"; $("pauseScreen").classList.add("hidden"); } });
document.querySelectorAll(".layoutCard").forEach(card=>{
  card.addEventListener("click",()=>{ layoutIdx=+card.dataset.layout; cupRound=layoutIdx+1;
    document.querySelectorAll(".layoutCard").forEach(c=>c.classList.toggle("sel",c===card));
    $("startBtn").textContent="🏆 START SUNSET CUP — "+LAYOUTS[layoutIdx].name;
    resetRace(); updateHUD(); initAudio(); beep(760,.14,"triangle",.14); });
});
// kart colour picker
const swWrap=$("swatches");
["#e63946","#4361ee","#06d6a0","#ffb703","#9d4edd","#ff8fab","#212529"].forEach((c,i)=>{
  const s=document.createElement("span");
  s.className="sw"+(i===0?" sel":""); s.style.background=c; s.title="Kart colour";
  s.addEventListener("click",()=>{
    RACERS[0].body=c; player.body=hex(c); kartTemplates[0]=makeKartTemplate(RACERS[0]);
    swWrap.querySelectorAll(".sw").forEach(el=>el.classList.remove("sel"));
    s.classList.add("sel"); initAudio(); beep(700,.12,"triangle",.14); drawMinimap();
  });
  swWrap.appendChild(s);
});
// Deterministic screenshot poses (?shot=race|items|finish), the same
// trick the kit starter uses: set up a real race state, then render.
// Normal play (no query) is untouched.
(function shotPose(){
  const shot=new URLSearchParams(location.search).get("shot");
  if(shot==="menu"){ player.solar=64; player.inLight=true; updateHUD(); return; }
  if(!shot||shot==="start")return;
  const place=(dist,lane)=>{ const q=pointAt(dist,lane);
    player.x=q.x;player.z=q.z;player.a=q.angle;player.prog=dist;
    player.lastCum=pointAt(dist,0).idx;camAngle=q.angle; };
  const pack=(base)=>ais.forEach((ai,i)=>{ ai.dist=base+i*7-(i%2)*3;
    ai.lane=(i%2?3.2:-3.2); const q=pointAt(ai.dist,ai.lane);
    ai.x=q.x;ai.z=q.z;ai.a=q.angle;ai.speed=27; });
  $("startScreen").classList.add("hidden");
  mode="race"; raceTime=64.2; player.lap=2; player.speed=29;
  if(shot==="race"){ place(trackLen*.32,1.5); pack(trackLen*.32+9);
    player.item="bomb"; player.solar=72; player.inLight=true; setMsg("☀ IN THE LIGHT — SOLAR CHARGE 72%"); }
  else if(shot==="items"){ place(trackLen/6+18,0); pack(trackLen/6+30);
    player.item="aurora"; player.shield=9; player.solar=88; player.inLight=true;
    const bq=pointAt(trackLen/6+34,0);
    bananas.push({x:bq.x,z:bq.z,active:true});
    throwBomb(player.x,player.z,player.a,"You",30);
    if(bombs[0]){ bombs[0].age=.3; bombs[0].y=3.4; }
    setMsg("🌞 SOLAR FLARE!"); }
  else if(shot==="finish"){ place(LAPS*trackLen-16,0); pack(LAPS*trackLen-42);
    player.lap=LAPS; player.best=61.4; raceTime=188.6;
    finishRace(); }
  updateHUD();
})();
updateHUD();
