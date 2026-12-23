"use strict";
// engine.js — WebGL setup, shaders, buffers, resize
// ---------- WebGL setup ----------
const canvas=document.getElementById("gl"),
  gl=canvas.getContext("webgl",{alpha:true,antialias:true,depth:true,stencil:false,
                                powerPreference:"high-performance"});
if(!gl) document.body.innerHTML="<h1 style='padding:40px'>WebGL is not available in this browser.</h1>";
const VS=`attribute vec3 aPos; attribute vec3 aNorm; attribute vec3 aCol;
uniform mat4 uMVP; uniform vec3 uCam; varying vec3 vN; varying vec3 vC; varying float vD;
void main(){ gl_Position=uMVP*vec4(aPos,1.0); vN=aNorm; vC=aCol; vD=length(uCam-aPos); }`;
const FS=`precision mediump float; varying vec3 vN; varying vec3 vC; varying float vD;
void main(){ vec3 n=normalize(vN); vec3 sun=normalize(vec3(-0.55,0.62,-0.42));
float dif=max(dot(n,sun),0.0);
vec3 col=vC*(0.52+0.72*dif)+vC*vec3(0.16,0.05,0.02)*max(n.y,0.0);
float fog=smoothstep(110.0,300.0,vD);
col=mix(col,vec3(0.99,0.62,0.52),fog*0.72);
gl_FragColor=vec4(col,1.0); }`;
function shader(type,src){ const s=gl.createShader(type); gl.shaderSource(s,src);
  gl.compileShader(s); return s; }
const prog=gl.createProgram();
gl.attachShader(prog,shader(gl.VERTEX_SHADER,VS));
gl.attachShader(prog,shader(gl.FRAGMENT_SHADER,FS));
gl.linkProgram(prog); gl.useProgram(prog);
const aPos=gl.getAttribLocation(prog,"aPos"), aNorm=gl.getAttribLocation(prog,"aNorm"),
      aCol=gl.getAttribLocation(prog,"aCol"), uMVP=gl.getUniformLocation(prog,"uMVP"),
      uCam=gl.getUniformLocation(prog,"uCam");
function makeBuffer(builder,dynamic){
  const buf=gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER,buf);
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(builder.v),
                dynamic?gl.DYNAMIC_DRAW:gl.STATIC_DRAW);
  return {buf,count:builder.v.length/9};
}
const staticMesh=makeBuffer(buildScenery(),false);
const dynBuf=gl.createBuffer();
function drawMesh(mesh,mvp,cam){
  gl.bindBuffer(gl.ARRAY_BUFFER,mesh.buf);
  gl.enableVertexAttribArray(aPos); gl.enableVertexAttribArray(aNorm); gl.enableVertexAttribArray(aCol);
  gl.vertexAttribPointer(aPos,3,gl.FLOAT,false,36,0);
  gl.vertexAttribPointer(aNorm,3,gl.FLOAT,false,36,12);
  gl.vertexAttribPointer(aCol,3,gl.FLOAT,false,36,24);
  gl.uniformMatrix4fv(uMVP,false,transpose(mvp));
  gl.uniform3fv(uCam,cam);
  gl.drawArrays(gl.TRIANGLES,0,mesh.count);
}
function resize(){ const dpr=Math.min(window.devicePixelRatio||1,1.6);
  canvas.width=innerWidth*dpr; canvas.height=innerHeight*dpr;
  gl.viewport(0,0,canvas.width,canvas.height); }
addEventListener("resize",resize); resize();
