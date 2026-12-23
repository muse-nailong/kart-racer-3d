"use strict";
// race.js — 12 racers, 8 items, 3 layouts, Sunset Cup, Chase-the-Light solar charge, HUD/minimap
// ---------- racers ----------
const RACERS=[
  {name:"You",   body:"#e63946", accent:"#ffd166"},
  {name:"Ruby",  body:"#7209b7", accent:"#f72585"},
  {name:"Bolt",  body:"#4361ee", accent:"#4cc9f0"},
  {name:"Peach", body:"#ff8fab", accent:"#fff0f3"},
  {name:"Comet", body:"#06d6a0", accent:"#073b4c"},
  {name:"Mint",  body:"#80ed99", accent:"#22577a"},
  {name:"Violet",body:"#9d4edd", accent:"#ffd166"},
  {name:"Sunny", body:"#ffb703", accent:"#fb8500"},
  {name:"Ember", body:"#f15bb5", accent:"#fee440"},
  {name:"Lagoon",body:"#00bbf9", accent:"#fee440"},
  {name:"Clover",body:"#38b000", accent:"#ffffff"},
  {name:"Plum",  body:"#5a189a", accent:"#ff8500"},
];
// One prebuilt body template per racer (local space, no wheels).
function makeKartTemplate(r) {
  const b=new Builder();
  addKart(b,0,0,0,hex(r.body),hex(r.accent),0,0,0,{noWheels:true});
  return new Float32Array(b.v);
}
const kartTemplates=RACERS.map(makeKartTemplate);
const ITEMS={
  boost:{icon:"☀️",name:"SOLAR SURGE"}, shield:{icon:"🫧",name:"AEGIS BUBBLE"},
  star:{icon:"🌞",name:"SOLAR FLARE"}, banana:{icon:"🛢️",name:"OIL SLICK"},
  bomb:{icon:"🧨",name:"EMBER BOMB"}, magnet:{icon:"🧲",name:"MAGNET HOOK"},
  grapple:{icon:"🪝",name:"GRAPPLE LINE"}, aurora:{icon:"🪽",name:"AURORA WINGS"},
};
const ITEM_POOL=["boost","shield","star","banana","bomb","magnet","grapple","aurora"];
// Comeback weighting: racers near the back draw stronger recovery items.
function drawItem(pos){ const back=clamp((pos-4)/8,0,1);
  const pool=back>.55?["aurora","grapple","magnet","boost","star","bomb"]
           :back>.25?ITEM_POOL:["boost","shield","banana","bomb","magnet","grapple"];
  return pool[(rnd()*pool.length)|0]; }
// ---- 3 layouts, 1 cup: same circuit, different light / hazards / crates ----
const LAYOUTS=[
 {name:"SUNSET LOOP", sky:"linear-gradient(180deg,#2b1055 0%,#7597de 30%,#ff9a8b 55%,#ff6a5e 68%,#ffd194 82%,#ff9e64 100%)",band:2.6,charge:18,weave:55,crates:6,oil:0},
 {name:"DUSK CHICANE",sky:"linear-gradient(180deg,#1b0533 0%,#5a189a 34%,#c9184a 62%,#ff8500 84%,#ffd166 100%)",band:2.2,charge:21,weave:42,crates:8,oil:7},
 {name:"NIGHTFALL SPRINT",sky:"linear-gradient(180deg,#03071e 0%,#14213d 38%,#5a189a 66%,#ff6a5e 88%,#ffb703 100%)",band:1.8,charge:26,weave:36,crates:10,oil:4},
];
let layoutIdx=0, cupRound=1;
const cupPoints={}; RACERS.forEach(r=>cupPoints[r.name]=0);
const CUP_POINTS=[15,12,10,8,6,5,4,3,2,1,1,1];
// ---- CHASE THE LIGHT: the golden band weaves across the circuit ----
function solarLane(dist){ return Math.sin(dist/LAYOUTS[layoutIdx].weave+layoutIdx*1.7)*4.3; }
function inLightBand(dist,lane){ return Math.abs(lane-solarLane(dist))<LAYOUTS[layoutIdx].band; }
function chargeSolar(r,dist,lane,dt,isPlayer){
  const lit=inLightBand(dist,lane);
  r.solar=clamp((r.solar||0)+(lit?LAYOUTS[layoutIdx].charge:-6)*dt,0,100);
  if(r.solar>=100){ r.solar=0; r.boost=Math.max(r.boost,2.8);
    spawnParticles(r.x,1.4,r.z,26,hex("#ffd166"),4,5,.8,.26);
    if(isPlayer){ setMsg("☀ SOLAR BOOST!"); beep(1180,.35,"triangle",.2); }
    else if(Math.abs(dist-player.prog)<80) setMsg("☀ "+r.name+" fired a Solar Boost!"); }
  return lit;
}
const LAPS=3;
// One shared performance model for the player AND every AI kart:
// identical top speed, boost top speed, acceleration and braking.
// (No rubber-banding, no per-AI base-speed handicap.)
const TOP_SPEED=34, BOOST_BONUS=13, OFFROAD_TOP=17;
const ACCEL=21, BOOST_ACCEL=30, BRAKE=34;
let mode="menu", raceTime=0, countT=0, msgT=0, camAngle=0, shake=0;
let player, ais, itemBoxes, bananas, particles, bombs;
const keys={}; let mouseSteer=0, mouseActive=0;

function gridSlot(i){ // two columns, staggered rows behind the line
  return { dist:-7-Math.floor(i/2)*6.5, lane:(i%2?3.4:-3.4) };
}
function resetRace(){
  const slot=gridSlot(11); // player starts 12th — overtake your way up!
  const p=pointAt(slot.dist,slot.lane);
  player={ x:p.x,z:p.z,a:p.angle,speed:0,prog:slot.dist,lastCum:pointAt(slot.dist,0).idx,
    lap:1,lapStart:0,best:null,item:null,boost:0,shield:0,star:0,spin:0,
    drift:0,drifting:false,steerVis:0,wheel:0,finished:false,finishTime:0,solar:0,inLight:false,
    body:hex(RACERS[0].body),accent:hex(RACERS[0].accent),off:false };
  ais=RACERS.slice(1).map((r,i)=>{
    const s=gridSlot(i), q=pointAt(s.dist,s.lane);
    // Identical machinery for all; challenge comes from driving, not
    // speed: front-grid rivals corner cleaner, pick better lines and
    // time items better; back-grid rivals are scruffier. No rubber-band.
    const skill=1-i/10;                       // 1 = sharpest (front) .. 0
    return { name:r.name,body:hex(r.body),accent:hex(r.accent),dist:s.dist,lane:s.lane,
      x:q.x,z:q.z,a:q.angle,speed:0,base:TOP_SPEED,phase:rnd()*9,skill,
      turnRate:1.30+skill*.50,               // cornering technique (player: 1.62, drift 2.15)
      lanePref:(rnd()*2-1)*(2.6-skill*1.6),  // personal line offset
      react:.05+(1-skill)*.38+rnd()*.12,     // launch reaction at GO
      itemSkill:.45+skill*.55,               // item timing quality
      spin:0,boost:0,shield:0,star:0,item:null,itemT:0,solar:0,wheel:0,finished:false,finishTime:0 };
  });
  itemBoxes=[];
  const lay=LAYOUTS[layoutIdx];
  for (let g=0;g<lay.crates;g++) for (const lane of [-5,0,5]) {
    const d=trackLen*(g/lay.crates)+34, q=pointAt(d,lane);
    itemBoxes.push({x:q.x,z:q.z,active:true,respawn:0,phase:rnd()*9});
  }
  bananas=[]; particles=[]; bombs=[]; raceTime=0; shake=0;
  for(let i=0;i<lay.oil;i++){ const q=pointAt(trackLen*(i+.5)/Math.max(1,lay.oil),(i%2?3.6:-3.6));
    bananas.push({x:q.x,z:q.z,active:true}); }
  document.getElementById("sky").style.background=lay.sky;
  camAngle=player.a;
}
resetRace();

// ---------- audio (tiny WebAudio beeps + engine hum) ----------
let audio=null, engineOsc=null, engineGain=null, muted=false;
function initAudio(){
  if (audio) { if (audio.state==="suspended") audio.resume(); return; }
  try {
    audio=new (window.AudioContext||window.webkitAudioContext)();
    engineOsc=audio.createOscillator(); engineOsc.type="sawtooth";
    engineGain=audio.createGain(); engineGain.gain.value=0;
    const filt=audio.createBiquadFilter(); filt.type="lowpass"; filt.frequency.value=520;
    engineOsc.connect(filt); filt.connect(engineGain); engineGain.connect(audio.destination);
    engineOsc.start();
  } catch(e){ audio=null; }
}
function beep(freq,dur,type,vol){
  if(!audio||muted) return;
  const o=audio.createOscillator(), g=audio.createGain();
  o.type=type||"sine"; o.frequency.value=freq;
  g.gain.setValueAtTime(vol||.16,audio.currentTime);
  g.gain.exponentialRampToValueAtTime(.001,audio.currentTime+(dur||.15));
  o.connect(g); g.connect(audio.destination); o.start(); o.stop(audio.currentTime+(dur||.15));
}
const jingle=()=>{ [523,659,784,1047].forEach((f,i)=>setTimeout(()=>beep(f,.28,"triangle",.2),i*150)); };

// ---------- HUD ----------
const $=id=>document.getElementById(id);
function fmt(t){ if(t==null) return "--:--.-";
  const m=Math.floor(t/60), s=t-m*60;
  return m+":"+(s<10?"0":"")+s.toFixed(1); }
function setMsg(t){ $("raceMsg").textContent=t; msgT=2.6; }
function standings(){
  const all=[{name:"You",prog:player.prog,finished:player.finished,time:player.finishTime,me:true}];
  for (const ai of ais) all.push({name:ai.name,prog:ai.dist,finished:ai.finished,time:ai.finishTime});
  all.sort((a,b)=> (a.finished&&b.finished)?a.time-b.time
                  : a.finished?-1 : b.finished?1 : b.prog-a.prog);
  return all;
}
function playerPos(){ return standings().findIndex(r=>r.me)+1; }
const hudCache={}; let hudTick=0;
function setHud(id,val,html){ if(hudCache[id]!==val){ hudCache[id]=val;
  if(html)$(id).innerHTML=val; else $(id).textContent=val; } }
function updateHUD(){
  setHud("lapNow",String(Math.min(LAPS,player.lap)));
  setHud("timeNow",fmt(raceTime));
  setHud("bestLap",fmt(player.best));
  const pos=playerPos(), suf=["st","nd","rd"][pos-1]||"th";
  setHud("posBig",pos+"<sup>"+suf+"</sup>",true);
  const it=player.item?ITEMS[player.item]:null;
  setHud("itemIcon",it?it.icon:"?");
  setHud("itemName",it?it.name:"NO ITEM");
  const kmh=Math.round(Math.abs(player.speed)*3.6);
  setHud("speedBig",kmh+"<small> km/h</small>",true);
  $("speedBar").style.width=clamp(Math.abs(player.speed)/46*100,0,100)+"%";
  $("solarBar").style.width=(player.solar||0)+"%";
  setHud("solarLabel",(player.inLight?"☀ IN THE LIGHT +":"🌑 IN SHADOW −")+LAYOUTS[layoutIdx].charge+
    "%/s · SOLAR CHARGE "+Math.round(player.solar||0)+"% · "+LAYOUTS[layoutIdx].name+" · CUP "+cupRound+"/3");
  if((hudTick++%3)===0)drawMinimap();   // minimap at ~20fps is plenty
}
const mm=$("minimap").getContext("2d");
let mmBounds=null;
function drawMinimap(){
  if(!mmBounds){ let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;
    for(const s of samples){x0=Math.min(x0,s.x);x1=Math.max(x1,s.x);z0=Math.min(z0,s.z);z1=Math.max(z1,s.z);}
    mmBounds={x0,x1,z0,z1}; }
  const W=176,H=176,pad=14,sc=Math.min((W-2*pad)/(mmBounds.x1-mmBounds.x0),(H-2*pad)/(mmBounds.z1-mmBounds.z0));
  const X=x=>W/2+(x-(mmBounds.x0+mmBounds.x1)/2)*sc, Y=z=>H/2+(z-(mmBounds.z0+mmBounds.z1)/2)*sc;
  mm.clearRect(0,0,W,H);
  mm.beginPath();
  samples.forEach((s,i)=> i?mm.lineTo(X(s.x),Y(s.z)):mm.moveTo(X(s.x),Y(s.z)));
  mm.closePath(); mm.lineJoin="round";
  mm.strokeStyle="rgba(255,255,255,.9)"; mm.lineWidth=9; mm.stroke();
  mm.strokeStyle="#3c3f4a"; mm.lineWidth=6; mm.stroke();
  const st=pointAt(0,0); mm.fillStyle="#ffd166";
  mm.fillRect(X(st.x)-4,Y(st.z)-4,8,8);
  ais.forEach((ai,i)=>{ mm.beginPath(); mm.arc(X(ai.x),Y(ai.z),4,0,7);
    mm.fillStyle=RACERS[i+1].body; mm.fill(); mm.strokeStyle="#fff"; mm.lineWidth=1.4; mm.stroke(); });
  mm.beginPath(); mm.arc(X(player.x),Y(player.z),5.5,0,7);
  mm.fillStyle=RACERS[0].body; mm.fill(); mm.strokeStyle="#fff"; mm.lineWidth=2.4; mm.stroke();
}
