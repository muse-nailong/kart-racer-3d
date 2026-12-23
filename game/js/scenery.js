"use strict";
// scenery.js — circuit, grandstand, trees, towers, lake, balloons (all code-built)
// ---------- static scenery ----------
function buildScenery() {
  const b = new Builder();
  const grassA=hex("#3e9b4f"), grassB=hex("#359145"), sand=hex("#e8c07a");
  // chequered meadow
  const R=175, cell=25;
  for (let gx=-R; gx<R; gx+=cell) for (let gz=-R; gz<R; gz+=cell) {
    const c = (((gx+gz)/cell)|0)%2===0 ? grassA : grassB;
    b.flat([gx,-.3,gz],[gx+cell,-.3,gz],[gx+cell,-.3,gz+cell],[gx,-.3,gz+cell],c);
  }
  // infield lake + beach ring
  b.cyl(at(-8,.02,6), 26, .12, sand, 28);
  b.cyl(at(-8,.1,6), 22, .12, shade(hex("#2ec4e6"),1.15), 28);
  b.cyl(at(38,.02,-38), 13, .12, sand, 22);
  b.cyl(at(38,.1,-38), 10, .12, shade(hex("#2ec4e6"),1.15), 22);

  // Road surface: ONE tessellated plane at y=0. Kerbs, edge lines,
  // tyre marks and centre dashes are side-by-side strips of the same
  // ribbon, never overlays stacked on the asphalt — stacked decals a
  // few cm apart z-fight / shimmer at distance on 16/24-bit depth
  // buffers, which is the flickering-road bug. Nothing overlaps, so
  // there is nothing to fight.
  const asphalt=hex("#3c3f4a"), asphalt2=hex("#40434f"), red=hex("#e63946"), white=hex("#f8f9fa");
  const mark=hex("#2e3038"), edgeCol=hex("#e9ecef"), dashCol=hex("#ffe9a8"), seamCol=hex("#33363f");
  // lateral strip boundaries (left +HALF .. right -HALF) and their paint
  const strips=[
    [HALF+1.1, HALF,      "kerb"],
    [HALF,     HALF-.67,  "asphalt"],
    [HALF-.67, HALF-.23,  "edge"],
    [HALF-.23, 3.95,      "asphalt"],
    [3.95,     2.85,      "mark"],
    [2.85,     .3,        "asphalt"],
    [.3,       -.3,       "dash"],
    [-.3,      -2.85,     "asphalt"],
    [-2.85,    -3.95,     "mark"],
    [-3.95,    -(HALF-.23),"asphalt"],
    [-(HALF-.23),-(HALF-.67),"edge"],
    [-(HALF-.67),-HALF,   "asphalt"],
    [-HALF,    -(HALF+1.1),"kerb"],
  ];
  for (let i=0;i<NS;i++) {
    const a=samples[i], n=samples[(i+1)%NS];
    const P=(s,w)=>[s.x+s.nx*w,0,s.z+s.nz*w];
    const kerb = (i>>2)%2 ? red : white;
    const base = i%18===0 ? seamCol : ((i>>3)%2?asphalt:asphalt2); // seams are a darker segment, not an overlay
    const dashOn = (i>>3)%2===0;
    for (const [w0,w1,kind] of strips) {
      const col = kind==="kerb"?kerb : kind==="edge"?edgeCol : kind==="mark"?mark
                : kind==="dash"?(dashOn?dashCol:base) : base;
      b.flat(P(a,w0),P(a,w1),P(n,w1),P(n,w0),col);
    }
  }
  // chequered start line: the one true overlay, raised a full 9 cm
  // (only ever seen up close, where depth precision is plentiful)
  for (let r=0;r<2;r++) for (let c=0;c<12;c++) {
    const p0=pointAt(r*1.4-0.7, -HALF + c*(2*HALF/12)), p1=pointAt(r*1.4+0.7, -HALF+(c+1)*(2*HALF/12));
    const q0=pointAt(r*1.4+0.7, -HALF + c*(2*HALF/12)), q1=pointAt(r*1.4-0.7, -HALF+(c+1)*(2*HALF/12));
    b.flat([p0.x,.09,p0.z],[q0.x,.09,q0.z],[p1.x,.09,p1.z],[q1.x,.09,q1.z],
           (r+c)%2?hex("#16161c"):white);
  }
  // red/white barriers + tyre stacks on corners
  for (let i=0;i<NS;i+=6) {
    const s=samples[i], ang=Math.atan2(s.tx,s.tz), col=((i/6)|0)%2?red:white;
    for (const side of [1,-1]) {
      const x=s.x+s.nx*side*(HALF+2.1), z=s.z+s.nz*side*(HALF+2.1);
      b.box(at(x,.48,z,ang), .75, .95, 5.6, col);
      b.box(at(x,1.02,z,ang), .85, .16, 5.6, shade(col,.75));
    }
    if (i%72===0) for (const side of [1,-1]) {
      const x=s.x+s.nx*side*(HALF+4.4), z=s.z+s.nz*side*(HALF+4.4);
      for (let k=0;k<3;k++) b.cyl(at(x,.35+k*.62,z), .95, .6, k%2?red:hex("#22242c"), 12);
    }
  }
  // start gantry with banner + flags
  const gp=pointAt(0,0), gang=gp.angle;
  for (const side of [1,-1]) {
    const p=pointAt(0, side*(HALF+3));
    b.box(at(p.x,4.4,p.z,gang), 1.1, 8.8, 1.1, hex("#5a189a"));
    b.sphere(at(p.x,9.3,p.z), .8, shade(hex("#ffd166"),1.5), 10, 7);
  }
  const beamM = mul(T(gp.x,8.6,gp.z), Ry(gang));
  b.box(beamM, 2*HALF+7, 2.0, .7, hex("#ff6a5e"));
  b.box(mul(beamM,T(0,0,.45)), 2*HALF+7, .55, .1, hex("#ffd166"));
  for (let i=0;i<9;i++) {
    const fx=-HALF-2+i*(2*HALF+4)/8, fc=[red,hex("#ffd166"),hex("#06d6a0"),hex("#4cc9f0")][i%4];
    b.box(mul(beamM,T(fx,1.7,0)), .14, 1.5, .14, white);
    b.box(mul(beamM,T(fx+.55,2.15,0)), 1.1, .65, .08, fc);
  }
  // grandstand (south of the start straight) with crowd dots + roof
  const gs = at(2,0,-118,0);
  for (let tier=0;tier<5;tier++) {
    b.box(mul(gs,T(0,.8+tier*1.15,-tier*2.1)), 58, 1.6, 2.4,
          [hex("#4361ee"),hex("#3a0ca3"),hex("#7209b7"),hex("#b5179e"),hex("#f72585")][tier]);
    for (let i=0;i<34;i++) {
      const cx=-27+i*1.62+(tier%2)*.7;
      b.sphere(mul(gs,T(cx,1.95+tier*1.15,-tier*2.1)), .34,
        [hex("#ffd166"),hex("#ef476f"),hex("#06d6a0"),hex("#f8f9fa"),hex("#4cc9f0")][(i+tier*2)%5],7,5);
    }
  }
  for (const px of [-28,-14,0,14,28]) b.box(mul(gs,T(px,5.2,-10.5)), .7, 10.4, .7, hex("#495057"));
  b.box(mul(gs,T(0,10.9,-5.6)), 62, .55, 15, hex("#ff6a5e"));
  b.box(mul(gs,T(0,11.35,-5.6)), 62, .4, 3.2, hex("#ffd166"));
  b.box(mul(gs,T(-33,3.4,0)), 5, 6.8, 12, hex("#7209b7"));   // commentary towers
  b.box(mul(gs,T(33,3.4,0)), 5, 6.8, 12, hex("#7209b7"));
  b.box(mul(gs,T(-33,7.2,0)), 5.6, .9, 12.6, hex("#ffd166"));
  b.box(mul(gs,T(33,7.2,0)), 5.6, .9, 12.6, hex("#ffd166"));

  // city towers + houses (kept clear of the circuit)
  const towerCols=["#8ecae6","#ffb703","#fb8500","#c77dff","#90e0a8","#ff8fab","#a2d2ff"];
  let placed=0, guard=0;
  while (placed<26 && guard++<600) {
    const x=(rnd()*2-1)*155, z=(rnd()*2-1)*155;
    if (distToTrack(x,z)<24 || Math.hypot(x+8,z-6)<34) continue;
    const w=7+rnd()*7, h=9+rnd()*26, col=hex(towerCols[placed%towerCols.length]);
    const ry=rnd()*Math.PI, m=at(x,h/2,z,ry);
    const trim=shade(col,.62), darkGlass=hex("#274156");
    b.box(mul(m,T(0,-h/2+.7,0)),w+2.2,1.4,w+2.2,shade(col,.8));       // podium
    b.box(m,w,h,w,col);                                                // shaft
    b.box(mul(m,T(0,h/2-1.6,0)),w*.72,3.2,w*.72,shade(col,1.08));      // setback crown
    b.box(mul(m,T(0,h/2+.55,0)),w*.8,.7,w*.8,trim);                    // parapet slab
    b.box(mul(m,T(w*.18,h/2+1.35,-w*.14)),w*.34,1.1,w*.3,hex("#8d99ae")); // roof plant
    b.cyl(mul(m,T(-w*.22,h/2+1.5,w*.18)),.85,1.9,hex("#9c6644"),10);   // water tank
    b.cone(mul(m,T(-w*.22,h/2+2.75,w*.18)),1.05,.7,trim,10);
    b.cyl(mul(m,T(0,h/2+3.4,0)),.07,5.2,hex("#343a40"),6);             // antenna
    b.sphere(mul(m,T(0,h/2+6.05,0)),.3,shade(hex("#ff2e4d"),1.8),8,6); // beacon
    for (let fy=3.4; fy<h-1.2; fy+=2.6)                                // floor cornices
      b.box(mul(m,T(0,fy-h/2-1.05,0)),w+.34,.22,w+.34,trim);
    for (const cx of [1,-1]) for (const cz of [1,-1])                  // corner pilasters
      b.box(mul(m,T(cx*(w/2+.09),0,cz*(w/2+.09))),.42,h,.42,trim);
    const win=shade(hex("#fff3b0"),1.6);
    for (let face=0;face<4;face++) {                                   // windows, all sides
      const fm=mul(m,Ry(face*Math.PI/2));
      for (let fy=2.2; fy<h-1; fy+=2.6) for (let fx=-w/2+1.4; fx<w/2-1; fx+=2.2) {
        if (rnd()<=.22) continue;
        const lit=rnd()>.38, wy=fy-h/2;
        b.box(mul(fm,T(fx,wy,w/2+.1)),1.3,1.65,.14,trim);              // frame
        b.box(mul(fm,T(fx,wy,w/2+.19)),1.12,1.48,.1,lit?win:darkGlass);
        b.box(mul(fm,T(fx,wy,w/2+.25)),.09,1.48,.05,trim);             // mullions
        b.box(mul(fm,T(fx,wy,w/2+.25)),1.12,.09,.05,trim);
        if (face===0&&fy>5&&rnd()>.72) {                               // balcony + rail
          b.box(mul(fm,T(fx,wy-.95,w/2+.62)),1.7,.16,1.15,trim);
          b.box(mul(fm,T(fx,wy-.45,w/2+1.14)),1.7,.75,.08,hex("#495057"));
        }
      }
      if (face===0) {                                                  // entrance + canopy
        b.box(mul(fm,T(0,-h/2+1.75,w/2+.12)),2.4,3.5,.16,darkGlass);
        b.box(mul(fm,T(0,-h/2+3.75,w/2+.85)),3.6,.28,1.8,hex("#ef476f"));
        for (const px of [1,-1])
          b.cyl(mul(fm,T(px*1.6,-h/2+1.8,w/2+1.55)),.11,3.6,hex("#e9ecef"),7);
        b.box(mul(fm,T(w/2-.7,0,w/2+.16)),.85,h*.62,.12,shade(hex("#ffd166"),1.35)); // sign strip
      }
    }
    placed++;
  }
  for (let i=0;i<14;i++) {  // cottages
    let x=0,z=0,tries=0;
    do { x=(rnd()*2-1)*140; z=(rnd()*2-1)*140; } while ((distToTrack(x,z)<19||Math.hypot(x+8,z-6)<32) && ++tries<80);
    if (tries>=80) continue;
    const m=at(x,0,z,rnd()*Math.PI), col=hex(towerCols[i%towerCols.length]);
    b.box(mul(m,T(0,.35,0)),6.7,.7,5.7,hex("#adb5bd"));                 // stone plinth
    b.box(mul(m,T(0,1.95,0)),6,3.2,5,hex("#fff1d6"));                   // walls
    for (const cx of [1,-1]) for (const cz of [1,-1])                   // corner boards
      b.box(mul(m,T(cx*3.02,1.95,cz*2.52)),.3,3.2,.3,shade(col,.85));
    b.cone(mul(mul(m,T(0,5.15,0)),S(1,1,.85)),4.9,3.3,col,4);           // pyramid roof
    b.box(mul(m,T(0,3.62,0)),6.9,.3,5.9,shade(col,.7));                 // eaves
    b.sphere(mul(m,T(0,6.95,0)),.34,shade(hex("#ffd166"),1.5),8,6);     // finial
    b.box(mul(m,T(1.9,5.5,-1.2)),.85,2.2,.85,hex("#b5654d"));           // chimney
    b.box(mul(m,T(1.9,6.7,-1.2)),1.1,.3,1.1,hex("#8d4a38"));
    b.sphere(mul(m,T(2.15,7.35,-1.2)),.42,hex("#f8f9fa"),8,6);          // smoke puffs
    b.sphere(mul(m,T(2.55,7.95,-1.35)),.58,hex("#ffe5ec"),8,6);
    b.box(mul(m,T(0,1.45,2.58)),1.25,2.3,.16,hex("#7f4f24"));           // door
    b.sphere(mul(m,T(.42,1.45,2.72)),.11,shade(hex("#ffd166"),1.6),7,5);
    b.box(mul(m,T(0,2.85,3.15)),3.4,.22,1.5,shade(col,.8));             // porch roof
    for (const px of [1,-1]) b.cyl(mul(m,T(px*1.5,1.45,3.75)),.12,2.9,hex("#fff1d6"),7);
    b.box(mul(m,T(0,.18,4.6)),1.7,.12,2.6,hex("#e8c07a"));              // garden path
    for (const wx of [-1.9,1.9]) {                                      // windows + shutters
      b.box(mul(m,T(wx,2.25,2.56)),1.35,1.25,.14,shade(col,.75));
      b.box(mul(m,T(wx,2.25,2.66)),1.15,1.05,.1,shade(hex("#fff3b0"),1.55));
      b.box(mul(m,T(wx,2.25,2.72)),.08,1.05,.05,shade(col,.75));
      for (const sx of [1,-1])
        b.box(mul(m,T(wx+sx*.95,2.25,2.58)),.5,1.25,.1,col);
      b.box(mul(m,T(wx,1.5,2.78)),1.5,.34,.5,hex("#7f4f24"));           // flower box
      for (let k=0;k<4;k++) b.sphere(mul(m,T(wx-.55+k*.37,1.78,2.85)),.17,
        hex(["#ff8fab","#ffd166","#ef476f","#ffffff"][k]),6,5);
    }
    for (let k=0;k<7;k++) {                                             // picket fence
      if (k===3) continue;                                              // gate gap
      b.box(mul(m,T(-3.6+k*1.2,.75,5.6)),.18,1.5,.1,hex("#f8f9fa"));
    }
    b.box(mul(m,T(0,1.05,5.6)),7.6,.16,.08,hex("#e9ecef"));
  }
  // pine + blossom trees
  let trees=0; guard=0;
  while (trees<150 && guard++<1400) {
    const x=(rnd()*2-1)*162, z=(rnd()*2-1)*162;
    if (distToTrack(x,z)<15.5 || Math.hypot(x+8,z-6)<29 || (Math.abs(x)<36&&z<-104)) continue;
    const s=.8+rnd()*.9, m=at(x,0,z,rnd()*Math.PI);
    const bark=hex("#7f4f24"), barkDark=hex("#5f3a1a");
    b.cone(mul(m,T(0,.4*s,0)),.62*s,.8*s,barkDark,9);                   // root flare
    b.cyl(mul(m,T(0,1.25*s,0)),.36*s,2.5*s,bark,9);                    // trunk
    b.cyl(mul(m,T(0,2.35*s,0)),.27*s,1.1*s,barkDark,8);                // upper trunk
    for (let k=0;k<4;k++) {                                             // branches
      const ba=k/4*Math.PI*2+rnd()*.8;
      b.cyl(mul(mul(m,T(Math.cos(ba)*.75*s,2.75*s,Math.sin(ba)*.75*s)),
                mul(Ry(-ba),Rz(1.02))),.13*s,1.9*s,bark,6);
    }
    b.cyl(mul(m,T(0,.16*s,0)),1.25*s,.14*s,hex("#2f7d3c"),12);          // mulch ring
    if (trees%5===4) {  // sunset blossom tree: layered canopy + petals
      const pinks=["#ff8fab","#ffb3c6","#ff6a9e","#ffc2d4"];
      b.sphere(mul(m,T(0,4.05*s,0)),1.95*s,hex(pinks[0]),12,9);
      b.sphere(mul(m,T(1.25*s,3.25*s,.55*s)),1.3*s,hex(pinks[1]),11,8);
      b.sphere(mul(m,T(-1.25*s,3.35*s,-.45*s)),1.2*s,hex(pinks[2]),11,8);
      b.sphere(mul(m,T(.45*s,4.95*s,-.5*s)),1.15*s,hex(pinks[3]),10,7);
      b.sphere(mul(m,T(-.7*s,4.6*s,.75*s)),1.0*s,hex(pinks[1]),10,7);
      for (let k=0;k<9;k++) {                                           // blossom clusters
        const a=rnd()*Math.PI*2, r=(1.2+rnd()*.9)*s;
        b.sphere(mul(m,T(Math.cos(a)*r,(3.1+rnd()*2)*s,Math.sin(a)*r)),
          .3*s,hex(pinks[k%4]),7,5);
      }
      for (let k=0;k<7;k++) {                                           // fallen petals
        const a=rnd()*Math.PI*2, r=(.8+rnd()*1.7)*s;
        b.box(mul(m,T(Math.cos(a)*r,.24*s,Math.sin(a)*r)),.42*s,.06,.42*s,hex(pinks[k%4]));
      }
    } else if (trees%5===3) {  // round leafy tree
      const greens=["#2a9d5c","#40916c","#52b788","#1b7a43"];
      b.sphere(mul(m,T(0,4.2*s,0)),2.05*s,hex(greens[0]),12,9);
      b.sphere(mul(m,T(1.35*s,3.4*s,.5*s)),1.35*s,hex(greens[1]),11,8);
      b.sphere(mul(m,T(-1.35*s,3.5*s,-.5*s)),1.25*s,hex(greens[2]),11,8);
      b.sphere(mul(m,T(.3*s,5.25*s,.35*s)),1.25*s,hex(greens[2]),10,7);
      b.sphere(mul(m,T(-.55*s,4.75*s,.85*s)),1.0*s,hex(greens[3]),10,7);
      for (let k=0;k<8;k++) {                                           // sunlit leaf puffs
        const a=rnd()*Math.PI*2, r=(1.35+rnd()*.85)*s;
        b.sphere(mul(m,T(Math.cos(a)*r,(3.3+rnd()*2.1)*s,Math.sin(a)*r)),
          .42*s,hex(greens[k%4]),7,5);
      }
      for (let k=0;k<5;k++) {                                           // fruit dots
        const a=rnd()*Math.PI*2;
        b.sphere(mul(m,T(Math.cos(a)*1.95*s,(3.4+rnd()*1.6)*s,Math.sin(a)*1.95*s)),
          .17*s,shade(hex("#ff9e00"),1.3),6,5);
      }
    } else {  // pine: five drooping tiers + sunset-lit tip
      const g=hex(["#1b7a43","#2a9d5c","#157347","#40916c"][trees%4]);
      const tiers=[[2.05,2.65],[1.78,3.75],[1.48,4.85],[1.14,5.9],[.76,6.9]];
      tiers.forEach(([r,y],ti)=>{
        b.cone(mul(m,T(0,y*s,0)),r*s,2.15*s,shade(g,.92+ti*.1),11);
        b.cyl(mul(m,T(0,(y-.92)*s,0)),r*.94*s,.16*s,shade(g,.72),11);   // shadow skirt
      });
      b.cone(mul(m,T(0,7.75*s,0)),.42*s,1.15*s,shade(g,1.45),9);
      for (let k=0;k<6;k++) {                                           // pine cones
        const a=rnd()*Math.PI*2, r=(1.1+rnd()*.7)*s;
        b.cone(mul(m,T(Math.cos(a)*r,(2.5+rnd()*2.6)*s,Math.sin(a)*r)),
          .17*s,.42*s,hex("#9c6644"),6);
      }
    }
    trees++;
  }
  // lamp posts, balloons, billboards
  for (let i=0;i<NS;i+=60) {
    const s=samples[i], side=(i/60)%2?1:-1;
    const x=s.x+s.nx*side*(HALF+4.6), z=s.z+s.nz*side*(HALF+4.6);
    b.cyl(at(x,2.6,z),.16,5.2,hex("#343a40"),7);
    b.sphere(at(x,5.5,z),.5,shade(hex("#ffe9a8"),1.9),10,7);
  }
  const balloonCols=["#ef476f","#ffd166","#06d6a0","#4cc9f0","#c77dff"];
  for (let i=0;i<7;i++) {
    const p=pointAt(trackLen*(i/7+.04), (i%2?1:-1)*(HALF+17));
    const m=at(p.x,17+ (i%3)*3,p.z);
    b.sphere(mul(m,S(1,1.18,1)),3.1,hex(balloonCols[i%5]),14,10);
    b.box(mul(m,T(0,-4.4,0)),1.3,1.1,1.3,hex("#9c6644"));
    b.cyl(mul(m,T(0,-3.2,0)),.07,1.6,hex("#343a40"),5);
  }
  for (let i=0;i<6;i++) {
    const p=pointAt(trackLen*(i/6+.09), (i%2?1:-1)*(HALF+8.5));
    const m=at(p.x,0,p.z,p.angle+(i%2?Math.PI:0));
    b.box(mul(m,T(-2.4,1.8,0)),.4,3.6,.4,hex("#495057"));
    b.box(mul(m,T(2.4,1.8,0)),.4,3.6,.4,hex("#495057"));
    b.box(mul(m,T(0,4.6,0)),7.4,3.1,.35,hex(balloonCols[i%5]));
    b.box(mul(m,T(0,4.6,.24)),6.2,2,.1,hex("#ffffff"));
    b.sphere(mul(m,T(-1.9,4.6,.36)),.72,hex("#ffd166"),10,7);
    b.box(mul(m,T(1.1,5,.36)),2.9,.55,.1,hex("#3a0ca3"));
    b.box(mul(m,T(1.1,4.15,.36)),2.9,.55,.1,hex("#ef476f"));
  }
  // purple mountains, low sun, pink clouds
  for (let i=0;i<16;i++) {
    const a=i/16*Math.PI*2+rnd()*.25, r=225+rnd()*45, h=34+rnd()*38;
    b.cone(at(Math.cos(a)*r,h/2-2,Math.sin(a)*r),34+rnd()*22,h,
           hex(i%2?"#5a3d8a":"#6d4c9f"),7);
    b.cone(at(Math.cos(a)*r,h-2-h*.14,Math.sin(a)*r),10,h*.28,hex("#ffe5ec"),7);
  }
  b.sphere(at(-215,44,-165),21,shade(hex("#ffb703"),2.1),20,14);
  b.sphere(at(-215,44,-165),27,[1.5,.75,.35],20,14);
  for (let i=0;i<15;i++) {
    const x=(rnd()*2-1)*210, z=(rnd()*2-1)*210, y=42+rnd()*26, m=at(x,y,z,rnd()*Math.PI);
    const c=hex(i%2?"#ffd6e0":"#fff0f3");
    b.sphere(mul(m,S(1.9,.5,1)),5.5,c,12,8);
    b.sphere(mul(mul(m,T(6,.8,1)),S(1.5,.45,1)),4.2,c,11,7);
    b.sphere(mul(mul(m,T(-6,.5,-1)),S(1.4,.45,1)),3.8,c,11,7);
  }
  // ---- fine detail pass: track furniture & landscape dressing ----
  for (let i=0;i<NS;i+=36) {                       // traffic cones at apexes
    const s=samples[i], side=(i/36)%2?1:-1;
    const x=s.x+s.nx*side*(HALF+1.18), z=s.z+s.nz*side*(HALF+1.18);
    b.box(at(x,.06,z),.85,.12,.85,hex("#e85d04"));
    b.cone(at(x,.55,z),.42,1.0,hex("#f48c06"),10);
    b.cyl(at(x,.55,z),.3,.22,white,10);
  }
  for (let i=0;i<8;i++) {                          // braking-distance boards
    const p=pointAt(trackLen*(i/8+.06),(i%2?1:-1)*(HALF+5.2));
    const m=at(p.x,0,p.z,p.angle+(i%2?Math.PI:0));
    b.box(mul(m,T(0,1.1,0)),.22,2.2,.22,hex("#495057"));
    b.box(mul(m,T(0,2.7,0)),2.3,1.5,.18,hex("#212529"));
    for(let k=0;k<3-i%3;k++) b.box(mul(m,T(-.6+k*.6,2.7,.14)),.34,1.0,.08,white);
  }
  { // start-light gantry lamps
    const gp2=pointAt(0,0), bm=mul(T(gp2.x,7.2,gp2.z),Ry(gp2.angle));
    b.box(bm,4.6,1.0,.5,hex("#212529"));
    for(let k=0;k<5;k++) b.sphere(mul(bm,T(-1.6+k*.8,0,.32)),.3,
      shade(hex(k<3?"#ff2e4d":"#2ee66b"),1.7),9,7);
  }
  let bushes=0; guard=0;                           // bushes, rocks, flowers
  while (bushes<130 && guard++<1600) {
    const x=(rnd()*2-1)*165, z=(rnd()*2-1)*165;
    if (distToTrack(x,z)<13.5 || Math.hypot(x+8,z-6)<27) continue;
    const s=.7+rnd()*1.1, m=at(x,0,z,rnd()*Math.PI);
    if (bushes%4===3) {                            // grey rock cluster
      b.sphere(mul(mul(m,T(0,.45*s,0)),S(1,.62,.85)),1.05*s,hex("#8d99ae"),8,6);
      b.sphere(mul(mul(m,T(.8*s,.3*s,.4*s)),S(1,.6,.8)),.65*s,hex("#a8b3c2"),8,6);
    } else {                                       // flowering bush
      b.sphere(mul(m,T(0,.75*s,0)),1.05*s,hex("#2a9d5c"),9,7);
      b.sphere(mul(m,T(.7*s,.55*s,.3*s)),.7*s,hex("#40916c"),8,6);
      for(let k=0;k<5;k++) b.sphere(mul(m,T((rnd()*2-1)*s,(0.9+rnd()*.7)*s,(rnd()*2-1)*s)),
        .16,hex(["#ff8fab","#ffd166","#ffffff","#c77dff"][k%4]),6,5);
    }
    bushes++;
  }
  // lake dock, rowing boats, sparkle strips
  const dock=at(-8,0,26,.4);
  b.box(mul(dock,T(0,.5,0)),3.2,.35,11,hex("#9c6644"));
  for(const dz of [-4.5,-1.5,1.5,4.5]) for(const dx of [-1.35,1.35])
    b.cyl(mul(dock,T(dx,0,dz)),.18,1.4,hex("#7f4f24"),7);
  for(let i=0;i<3;i++){
    const bm=at(-16+i*8,.32,2+i*5,i*.9);
    b.box(bm,1.9,.6,4.4,hex(balloonCols[i%5]));
    b.box(mul(bm,T(0,.42,0)),1.5,.25,3.8,hex("#fff1d6"));
    b.cyl(mul(bm,T(0,1.7,0)),.09,3.2,hex("#7f4f24"),6);
    b.box(mul(bm,T(.75,1.9,0)),1.4,2.0,.07,white);
  }
  for(let i=0;i<26;i++){
    const a=rnd()*Math.PI*2, r=rnd()*17;
    b.box(at(-8+Math.cos(a)*r,.2,6+Math.sin(a)*r,rnd()*Math.PI),
          1.6+rnd()*2.2,.05,.32,shade(hex("#caf0f8"),1.5));
  }
  // grandstand banners + aisle stairs
  for(let i=0;i<5;i++)
    b.box(mul(gs,T(-24+i*12,2.1,2.2)),9,1.7,.16,hex(balloonCols[i%5]));
  for(const ax of [-19,0,19]) for(let tier=0;tier<5;tier++)
    b.box(mul(gs,T(ax,.85+tier*1.15,-tier*2.1)),2.2,1.7,2.5,hex("#e9ecef"));
  return b;
}
