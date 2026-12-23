"use strict";
/* ================================================================
   Sunset Kart Grand Prix — an original 3D kart racer.
   Pure WebGL1, every mesh generated in code below: circuit, karts,
   trees, buildings, grandstand, mountains, clouds. No assets,
   no libraries, no network. Open this file in desktop Chrome.
   ================================================================ */

// ---------- tiny deterministic RNG (stable scenery) ----------
let seed = 20261222;
function rnd() { seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
function hex(c) { const n = parseInt(c.slice(1), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]; }
function shade(c, f) { return [c[0] * f, c[1] * f, c[2] * f]; }

// ---------- 4x4 matrices (row-major, transposed for WebGL) ----------
const I4 = [1,0,0,0, 0,1,0,0, 0,0,1,0, 0,0,0,1];
function mul(a, b) { const o = new Array(16);
  for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++)
    o[r*4+c] = a[r*4]*b[c] + a[r*4+1]*b[4+c] + a[r*4+2]*b[8+c] + a[r*4+3]*b[12+c];
  return o; }
const T = (x,y,z) => [1,0,0,x, 0,1,0,y, 0,0,1,z, 0,0,0,1];
const S = (x,y,z) => [x,0,0,0, 0,y,0,0, 0,0,z,0, 0,0,0,1];
function Ry(a){ const c=Math.cos(a),s=Math.sin(a); return [c,0,s,0, 0,1,0,0, -s,0,c,0, 0,0,0,1]; }
function Rx(a){ const c=Math.cos(a),s=Math.sin(a); return [1,0,0,0, 0,c,-s,0, 0,s,c,0, 0,0,0,1]; }
function Rz(a){ const c=Math.cos(a),s=Math.sin(a); return [c,-s,0,0, s,c,0,0, 0,0,1,0, 0,0,0,1]; }
function persp(fov, asp, near, far) { const f = 1 / Math.tan(fov / 2);
  return [f/asp,0,0,0, 0,f,0,0, 0,0,(far+near)/(near-far),2*far*near/(near-far), 0,0,-1,0]; }
function lookAt(e, c, up) {
  let zx=e[0]-c[0], zy=e[1]-c[1], zz=e[2]-c[2];
  let l=Math.hypot(zx,zy,zz); zx/=l; zy/=l; zz/=l;
  let xx=up[1]*zz-up[2]*zy, xy=up[2]*zx-up[0]*zz, xz=up[0]*zy-up[1]*zx;
  l=Math.hypot(xx,xy,xz)||1; xx/=l; xy/=l; xz/=l;
  const yx=zy*xz-zz*xy, yy=zz*xx-zx*xz, yz=zx*xy-zy*xx;
  return [xx,xy,xz,-(xx*e[0]+xy*e[1]+xz*e[2]),
          yx,yy,yz,-(yx*e[0]+yy*e[1]+yz*e[2]),
          zx,zy,zz,-(zx*e[0]+zy*e[1]+zz*e[2]), 0,0,0,1]; }
function transpose(m){ const o=new Array(16);
  for(let r=0;r<4;r++)for(let c=0;c<4;c++)o[c*4+r]=m[r*4+c]; return o; }

// ---------- geometry builder (position + normal + colour) ----------
class Builder {
  constructor(){ this.v = []; }
  vert(m, p, n, c) {
    const x=m[0]*p[0]+m[1]*p[1]+m[2]*p[2]+m[3];
    const y=m[4]*p[0]+m[5]*p[1]+m[6]*p[2]+m[7];
    const z=m[8]*p[0]+m[9]*p[1]+m[10]*p[2]+m[11];
    let nx=m[0]*n[0]+m[1]*n[1]+m[2]*n[2];
    let ny=m[4]*n[0]+m[5]*n[1]+m[6]*n[2];
    let nz=m[8]*n[0]+m[9]*n[1]+m[10]*n[2];
    const l=Math.hypot(nx,ny,nz)||1;
    this.v.push(x,y,z, nx/l,ny/l,nz/l, c[0],c[1],c[2]);
  }
  tri(m,a,b,c,n,col){ this.vert(m,a,n,col); this.vert(m,b,n,col); this.vert(m,c,n,col); }
  quad(m,a,b,c,d,n,col){ this.tri(m,a,b,c,n,col); this.tri(m,a,c,d,n,col); }
  // axis-aligned box centred at origin of m, size w,h,d
  box(m,w,h,d,col){
    const x=w/2,y=h/2,z=d/2;
    this.quad(m,[-x,y,-z],[x,y,-z],[x,y,z],[-x,y,z],[0,1,0],col);                 // top
    this.quad(m,[-x,-y,z],[x,-y,z],[x,-y,-z],[-x,-y,-z],[0,-1,0],shade(col,.7)); // bottom
    this.quad(m,[-x,-y,z],[x,-y,z],[x,y,z],[-x,y,z],[0,0,1],col);                // front
    this.quad(m,[x,-y,-z],[-x,-y,-z],[-x,y,-z],[x,y,-z],[0,0,-1],shade(col,.85));// back
    this.quad(m,[x,-y,z],[x,-y,-z],[x,y,-z],[x,y,z],[1,0,0],shade(col,.92));     // right
    this.quad(m,[-x,-y,-z],[-x,-y,z],[-x,y,z],[-x,y,-z],[-1,0,0],shade(col,.8)); // left
  }
  cyl(m,r,h,col,seg){ seg=seg||10;
    for(let i=0;i<seg;i++){ const a=i/seg*Math.PI*2, b=(i+1)/seg*Math.PI*2;
      const ca=Math.cos(a),sa=Math.sin(a),cb=Math.cos(b),sb=Math.sin(b);
      const n=[(ca+cb)/2,0,(sa+sb)/2];
      this.quad(m,[ca*r,-h/2,sa*r],[cb*r,-h/2,sb*r],[cb*r,h/2,sb*r],[ca*r,h/2,sa*r],n,col);
      this.tri(m,[0,h/2,0],[ca*r,h/2,sa*r],[cb*r,h/2,sb*r],[0,1,0],shade(col,1.05));
      this.tri(m,[0,-h/2,0],[cb*r,-h/2,sb*r],[ca*r,-h/2,sa*r],[0,-1,0],shade(col,.7));
    } }
  cone(m,r,h,col,seg){ seg=seg||10;
    for(let i=0;i<seg;i++){ const a=i/seg*Math.PI*2, b=(i+1)/seg*Math.PI*2;
      const ca=Math.cos(a),sa=Math.sin(a),cb=Math.cos(b),sb=Math.sin(b);
      this.tri(m,[ca*r,-h/2,sa*r],[cb*r,-h/2,sb*r],[0,h/2,0],[(ca+cb)/2,.45,(sa+sb)/2],col);
      this.tri(m,[0,-h/2,0],[cb*r,-h/2,sb*r],[ca*r,-h/2,sa*r],[0,-1,0],shade(col,.7));
    } }
  sphere(m,r,col,seg,rings){ seg=seg||12; rings=rings||8;
    for(let j=0;j<rings;j++){ const p0=j/rings*Math.PI, p1=(j+1)/rings*Math.PI;
      for(let i=0;i<seg;i++){ const a=i/seg*Math.PI*2, b=(i+1)/seg*Math.PI*2;
        const P=(p,t)=>[r*Math.sin(p)*Math.cos(t), r*Math.cos(p), r*Math.sin(p)*Math.sin(t)];
        const pA=P(p0,a),pB=P(p0,b),pC=P(p1,b),pD=P(p1,a);
        const n=[(pA[0]+pC[0])/2,(pA[1]+pC[1])/2,(pA[2]+pC[2])/2];
        this.quad(m,pA,pB,pC,pD,n,col);
      } } }
  // flat quad in world space (track ribbon, ground)
  flat(a,b,c,d,col){ this.quad(I4,a,b,c,d,[0,1,0],col); }
}
const at = (x,y,z,ry) => mul(T(x,y,z), Ry(ry||0));

// ---------- track spline ----------
const CTRL = [[0,-92],[56,-86],[96,-56],[108,-4],[82,36],[98,78],[56,108],[0,92],
              [-46,112],[-92,82],[-76,32],[-108,-10],[-88,-60],[-46,-96]];
const NS = 720, HALF = 9;               // samples, half track width (m)
const samples = [];
for (let i = 0; i < NS; i++) {
  const u = i / NS * CTRL.length, k = Math.floor(u), t = u - k;
  const p0=CTRL[(k-1+CTRL.length)%CTRL.length], p1=CTRL[k%CTRL.length],
        p2=CTRL[(k+1)%CTRL.length], p3=CTRL[(k+2)%CTRL.length];
  const cr=(a,b,c,d)=>0.5*((2*b)+(-a+c)*t+(2*a-5*b+4*c-d)*t*t+(-a+3*b-3*c+d)*t*t*t);
  samples.push({ x: cr(p0[0],p1[0],p2[0],p3[0]), z: cr(p0[1],p1[1],p2[1],p3[1]) });
}
let trackLen = 0;
for (let i = 0; i < NS; i++) {
  const a = samples[i], b = samples[(i+1)%NS], prev = samples[(i-1+NS)%NS];
  let tx = b.x - prev.x, tz = b.z - prev.z; const l = Math.hypot(tx,tz)||1;
  a.tx = tx/l; a.tz = tz/l; a.nx = -a.tz; a.nz = a.tx;      // left normal
  a.cum = trackLen; trackLen += Math.hypot(b.x-a.x, b.z-a.z);
}
function pointAt(dist, lane) {
  let d = ((dist % trackLen) + trackLen) % trackLen;
  let lo = 0, hi = NS - 1;
  while (lo < hi) { const mid = (lo+hi+1)>>1; if (samples[mid].cum <= d) lo = mid; else hi = mid-1; }
  const a = samples[lo], b = samples[(lo+1)%NS];
  const segLen = Math.hypot(b.x-a.x, b.z-a.z) || 1;
  const t = clamp((d - a.cum) / segLen, 0, 1);
  const x = lerp(a.x,b.x,t), z = lerp(a.z,b.z,t);
  const tx = lerp(a.tx,b.tx,t), tz = lerp(a.tz,b.tz,t);
  const tl = Math.hypot(tx,tz)||1;
  return { x: x + (-tz/tl)*(lane||0), z: z + (tx/tl)*(lane||0),
           tx: tx/tl, tz: tz/tl, angle: Math.atan2(tx, tz), idx: lo };
}
function distToTrack(x, z) {
  let best = 1e9;
  for (let i = 0; i < NS; i += 4) {
    const dx = x - samples[i].x, dz = z - samples[i].z, d = dx*dx + dz*dz;
    if (d < best) best = d;
  }
  return Math.sqrt(best);
}
