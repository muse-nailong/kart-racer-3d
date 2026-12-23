"use strict";
// karts.js — detailed kart model, wheels, shield/flare sparkles
// ---------- kart model (built fresh each frame, 8 karts) ----------
function addKart(b, x, z, angle, body, accent, t, steerVis, wheelSpin, opts) {
  opts = opts || {};
  const bounce = Math.abs(Math.sin(t*22 + x)) * .035 * (opts.speedFrac||0);
  const m = mul(T(x, bounce, z), mul(Ry(angle), Rz(opts.lean||0)));
  const dark=hex("#22242c"), tyre=hex("#1b1d24"), white=hex("#f8f9fa");
  b.box(mul(m,T(0,.34,0)),1.72,.3,2.9,shade(body,.72));                    // chassis
  b.box(mul(m,T(0,.56,.18)),1.5,.42,2.35,body);                            // body tub
  b.box(mul(mul(m,T(0,.5,1.42)),Rx(-.16)),1.25,.34,1.05,body);             // nose
  b.box(mul(m,T(0,.72,1.78)),.9,.16,.5,accent);                            // nose stripe
  for (const s of [1,-1]) {
    b.box(mul(m,T(s*.88,.52,-.25)),.42,.5,1.5,accent);                     // side pods
    b.box(mul(m,T(s*.62,1.02,-1.42)),.14,.62,.14,dark);                    // wing struts
    b.cyl(mul(mul(m,T(s*.34,.42,-1.62)),Rx(Math.PI/2)),.13,.5,hex("#adb5bd"),8); // exhausts
    b.sphere(mul(m,T(s*.48,.62,1.9)),.17,shade(hex("#fff3b0"),1.9),8,6);   // headlights
  }
  b.box(mul(mul(m,T(0,1.38,-1.5)),Rx(.18)),1.95,.13,.62,accent);           // rear wing
  b.box(mul(m,T(0,.95,-1.52)),.95,.72,.12,white);                          // number plate
  b.box(mul(m,T(0,.95,-1.59)),.55,.42,.05,body);
  b.box(mul(mul(m,T(0,.92,-.62)),Rx(-.22)),1.0,1.05,.3,dark);              // seat back
  b.box(mul(m,T(0,.62,-.28)),1.0,.24,.85,dark);                            // seat base
  // driver
  b.sphere(mul(mul(m,T(0,1.22,-.42)),S(1,1.25,.82)),.44,accent,10,7);     // torso / suit
  b.sphere(mul(m,T(0,1.86,-.38)),.4,hex("#f2c29b"),10,7);                 // head
  b.sphere(mul(m,T(0,1.98,-.46)),.44,body,10,7);                           // helmet
  b.box(mul(m,T(0,1.88,-.02)),.58,.2,.22,hex("#212529"));                  // visor
  b.box(mul(m,T(0,2.36,-.46)),.16,.2,.72,accent);                          // helmet fin
  for (const s of [1,-1]) {
    b.box(mul(mul(m,T(s*.5,1.28,.02)),Rz(s*.7)),.2,.78,.2,accent);         // arms
    b.sphere(mul(m,T(s*.26,1.12,.34)),.15,white,8,6);                      // gloves
  }
  b.cyl(mul(mul(m,T(0,1.08,.42)),Rx(1.1)),.34,.09,dark,14);                // steering wheel
  // ---- fine detail pass: aero, trim, driver kit ----
  const chrome=hex("#ced4da"), carbon=hex("#343a40");
  b.box(mul(mul(m,T(0,.3,2.02)),Rx(.1)),2.05,.12,.55,carbon);              // front wing
  b.box(mul(m,T(0,.42,2.24)),2.05,.3,.08,accent);                         // wing lip
  for (const s of [1,-1]) {
    b.box(mul(m,T(s*1.0,.42,2.0)),.09,.42,.6,body);                       // wing endplates
    b.box(mul(mul(m,T(s*.8,.78,.95)),Rz(s*-.18)),.5,.14,1.15,body);       // front fenders
    b.box(mul(mul(m,T(s*.84,.86,-1.0)),Rz(s*-.14)),.54,.15,1.25,body);    // rear fenders
    b.box(mul(m,T(s*.93,.38,-.25)),.1,.22,1.7,carbon);                    // side skirts
    b.box(mul(m,T(s*.9,.62,.62)),.34,.3,.5,dark);                         // air intakes
    b.box(mul(m,T(s*.9,.62,.9)),.36,.34,.07,chrome);                      // intake rims
    b.box(mul(mul(m,T(s*.68,1.32,-.78)),Rx(.5)),.11,1.05,.11,carbon);     // roll-bar legs
    b.box(mul(m,T(s*.66,1.16,.18)),.34,.09,.2,dark);                      // mirrors
    b.box(mul(m,T(s*.66,1.16,.3)),.3,.07,.04,chrome);
    b.box(mul(m,T(s*.3,.5,-1.78)),.34,.18,.1,shade(hex("#ff2e4d"),1.5));  // tail lights
    b.cyl(mul(mul(m,T(s*.34,.42,-1.9)),Rx(Math.PI/2)),.09,.16,dark,9);    // exhaust tips
    b.box(mul(m,T(s*.24,.68,.62)),.24,.5,.7,accent);                      // driver legs
    b.box(mul(m,T(s*.24,.5,1.02)),.26,.18,.42,white);                     // shoes
    b.box(mul(mul(m,T(s*.2,1.3,-.18)),Rz(s*.35)),.13,.62,.06,hex("#212529")); // harness
  }
  b.box(mul(m,T(0,1.78,-1.02)),1.42,.11,.11,carbon);                      // roll-bar top
  b.box(mul(m,T(0,.24,-1.72)),1.7,.3,.5,carbon);                          // rear diffuser
  for (let i=-2;i<=2;i++) b.box(mul(m,T(i*.34,.26,-1.86)),.07,.34,.34,chrome); // diffuser fins
  b.box(mul(mul(m,T(0,.82,.62)),Rx(-.16)),.34,.07,1.5,white);             // centre stripe
  b.box(mul(mul(m,T(0,.84,.62)),Rx(-.16)),.15,.08,1.5,accent);
  b.box(mul(m,T(0,1.02,-.86)),.72,.5,.16,dark);                           // headrest
  b.box(mul(m,T(0,2.4,-.46)),.3,.1,.6,white);                             // helmet stripe cap
  b.box(mul(m,T(0,1.9,.08)),.62,.09,.1,shade(hex("#a9d6ff"),1.6));        // visor glint
  b.cyl(mul(mul(m,T(.58,1.5,-1.35)),Rz(-.22)),.028,1.05,carbon,5);        // antenna
  b.sphere(mul(m,T(.7,2.02,-1.35)),.09,shade(accent,1.7),7,5);            // antenna ball
  for (const s of [1,-1]) {                                               // side number roundels
    b.cyl(mul(mul(m,T(s*1.11,.56,-.25)),Rz(Math.PI/2)),.3,.06,white,14);
    b.cyl(mul(mul(m,T(s*1.14,.56,-.25)),Rz(Math.PI/2)),.17,.06,body,12);
  }
  // wheels (front pair steers, all spin)
  const wheel=(wx,wz,r,steer)=>{
    const wm=mul(m,mul(T(wx,r,wz),mul(Ry(steer||0),mul(Rz(Math.PI/2),Ry(wheelSpin)))));
    b.cyl(wm,r,.42,tyre,12);
    b.cyl(wm,r*.52,.46,accent,8);
    b.box(wm,r*1.5,.16,.48,white);
  };
  if (!opts.noWheels) {
    wheel(-.92,1.02,.4,steerVis); wheel(.92,1.02,.4,steerVis);
    wheel(-.95,-1.02,.48,0);      wheel(.95,-1.02,.48,0);
  }
  if (opts.shield) for (let i=0;i<10;i++) {                                 // shield sparkles
    const a=t*4+i/10*Math.PI*2;
    b.sphere(at(x+Math.cos(a)*1.75,1.05+Math.sin(t*6+i)*.35,z+Math.sin(a)*1.75),
             .17,shade(hex("#4cc9f0"),1.8),7,5);
  }
  if (opts.star) for (let i=0;i<8;i++) {                                    // star sparkles
    const a=-t*6+i/8*Math.PI*2;
    b.sphere(at(x+Math.cos(a)*1.55,.8+((i*37)%10)/7,z+Math.sin(a)*1.55),
             .2,shade(hex(["#ffd166","#ef476f","#06d6a0","#c77dff"][i%4]),1.8),7,5);
  }
}

// Wheels are built per-frame (they spin and steer); kart bodies use
// prebuilt templates stamped into a preallocated buffer (see buildDynamic).
function addWheels(b, x, z, angle, accent, steerVis, wheelSpin, bounce) {
  const tyre=hex("#1b1d24"), white=hex("#f8f9fa");
  const ca=Math.cos(angle), sa=Math.sin(angle);
  const wheel=(lx,lz,r,steer)=>{
    const wx=x+lx*ca+lz*sa, wz=z-lx*sa+lz*ca;
    const wm=mul(T(wx,r+bounce,wz),mul(Ry(angle+steer),mul(Rz(Math.PI/2),Ry(wheelSpin))));
    b.cyl(wm,r,.42,tyre,16);                                  // tyre
    b.cyl(wm,r*.78,.44,hex("#2b2e38"),14);                    // sidewall ring
    b.cyl(wm,r*.55,.47,hex("#adb5bd"),12);                    // brake disc / rim
    b.cyl(wm,r*.3,.5,accent,10);                              // hub
    for(let k=0;k<3;k++)                                      // spokes
      b.box(mul(wm,Ry(k*Math.PI/3)),r*1.35,.15,.49,white);
    for(let k=0;k<8;k++){ const ta=k/8*Math.PI*2;             // tread blocks
      b.box(mul(wm,mul(T(Math.cos(ta)*r*.99,0,Math.sin(ta)*r*.99),Ry(-ta))),
            .16,.44,.2,hex("#101218")); }
  };
  wheel(-.92,1.02,.4,steerVis); wheel(.92,1.02,.4,steerVis);
  wheel(-.95,-1.02,.48,0);      wheel(.95,-1.02,.48,0);
}
function addSparkles(b, x, z, t, kind) {
  if (kind==="shield") for (let i=0;i<10;i++) {
    const a=t*4+i/10*Math.PI*2;
    b.sphere(at(x+Math.cos(a)*1.75,1.05+Math.sin(t*6+i)*.35,z+Math.sin(a)*1.75),
             .17,shade(hex("#4cc9f0"),1.8),7,5);
  }
  if (kind==="star") for (let i=0;i<8;i++) {
    const a=-t*6+i/8*Math.PI*2;
    b.sphere(at(x+Math.cos(a)*1.55,.8+((i*37)%10)/7,z+Math.sin(a)*1.55),
             .2,shade(hex(["#ffd166","#ef476f","#06d6a0","#c77dff"][i%4]),1.8),7,5);
  }
}
