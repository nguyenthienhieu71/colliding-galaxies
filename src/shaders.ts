// The same step as drift() in physics.ts, done for every star at once and written straight back to the card.
export const STEPS = 12;
export const MOVE_V = `#version 300 es
precision highp float;
layout(location=0) in vec4 aPos; layout(location=1) in vec4 aVel;
uniform vec3 uA[${STEPS + 1}], uB[${STEPS + 1}]; uniform vec2 uHaloA, uHaloB; uniform int uN; uniform float uDt;
out vec4 vPos; out vec4 vVel;
const float G=.0449850, S2=.1225;
vec3 pull(vec3 d, vec2 h){ float r=sqrt(dot(d,d)+S2); return d*(G*h.x/(r*r*(r+h.y))); }
void main(){
  vec3 p=aPos.xyz, v=aVel.xyz;
  vec3 f=pull(uA[0]-p,uHaloA)+pull(uB[0]-p,uHaloB);
  for(int i=1;i<=uN;i++){ v+=f*uDt*.5; p+=v*uDt; f=pull(uA[i]-p,uHaloA)+pull(uB[i]-p,uHaloB); v+=f*uDt*.5; }
  vPos=vec4(p,aPos.w); vVel=vec4(v,aVel.w);
}`;
export const NONE_F = `#version 300 es
precision mediump float; out vec4 o; void main(){ o=vec4(0.); }`;

export const STAR_V = `#version 300 es
precision highp float;
layout(location=0) in vec4 aPos; layout(location=1) in vec4 aVel;
uniform mat4 uCam; uniform float uSize, uLight, uInside, uTint, uNear; uniform vec3 uA,uB; uniform vec2 uHaloA,uHaloB; out vec3 vCol; out float vSoft;
vec3 ramp(float t){                                         // young and blue to old and golden
  vec3 a=vec3(.24,.47,1.), b=vec3(.66,.79,1.), c=vec3(1.,.74,.42), d=vec3(1.,.55,.25);
  return t<.45 ? mix(a,b,max(t,0.)/.45) : t<.95 ? mix(b,c,(t-.45)/.5) : mix(c,d,min(1.,(t-.95)/.5)); }
void main(){
  gl_Position=uCam*vec4(aPos.xyz,1.);
  float w=max(gl_Position.w,.02), warm=aPos.w;
  vec3 da=uA-aPos.xyz, db=uB-aPos.xyz; float ra=dot(da,da), rb=dot(db,db);
  // where the other galaxy pulls as hard as your own, gas is squeezed and new stars light up
  float own=aVel.w<.5 ? uHaloA.x/(ra+9.) : uHaloB.x/(rb+9.), other=aVel.w<.5 ? uHaloB.x/(rb+9.) : uHaloA.x/(ra+9.);
  float burst=smoothstep(.3,1.3,other/own)*step(warm,.75)*smoothstep(90.,20.,min(ra,rb));
  vec3 c; float k=1.;
  if(warm<0.){ c=vec3(1.,.26,.44); k=3.6+7.*burst; } else { c=ramp(warm-.32*burst); k=mix(1.15,.85,step(1.,warm))+1.1*burst; }
  if(uTint>.5) c=mix(aVel.w<.5 ? vec3(1.,.55,.24) : vec3(.34,.66,1.), vec3(1.), .12);
  float px=uSize/w;
  if(uInside>.5){ k*=min(uNear/(w*w+.01),1.6); px=clamp(uSize*.16/w,1.2,6.); }
  else { k*=clamp(px*px,.25,4.); px=clamp(px,1.,5.); }
  gl_PointSize=px*(warm<0. ? 2.4 : 1.); vSoft=px; vCol=c*k*uLight;
}`;
export const STAR_F = `#version 300 es
precision highp float; in vec3 vCol; in float vSoft; out vec4 o;
void main(){ vec2 p=gl_PointCoord*2.-1.; float r=dot(p,p); if(r>1.) discard; o=vec4(vCol*(vSoft<1.6 ? 1. : (1.-r)*(1.-r)*2.),1.); }`;

export const QUAD_V = `#version 300 es
out vec2 uv; void main(){ vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2); uv=p; gl_Position=vec4(p*2.-1.,0.,1.); }`;
export const BLUR_F = `#version 300 es
precision highp float; in vec2 uv; uniform sampler2D uT; uniform vec2 uD; out vec4 o;
void main(){ vec3 c=texture(uT,uv).rgb*.227; vec2 a=uD*1.385,b=uD*3.231;
  c+=(texture(uT,uv+a).rgb+texture(uT,uv-a).rgb)*.316; c+=(texture(uT,uv+b).rgb+texture(uT,uv-b).rgb)*.0702; o=vec4(min(c,vec3(400.)),1.); }`;
export const SHOW_F = `#version 300 es
precision highp float; in vec2 uv; uniform sampler2D uT,uB1,uB2; uniform mat3 uRay; uniform vec2 uTan; uniform float uGain; uniform vec2 uShift; uniform mat3 uLand; uniform float uOn; out vec4 o;
float h(vec3 p){ p=fract(p*vec3(.1031,.1030,.0973)); p+=dot(p,p.yxz+33.33); return fract((p.x+p.y)*p.z); }
// the universe behind: a few near stars, and galaxies too far away to care
vec3 far(vec3 d){ vec3 s=vec3(0.); 
  for(int k=0;k<2;k++){ float n=k==0?70.:26.; vec3 q=d*n, i=floor(q); float r=h(i+float(k)*17.); if(r>(k==0?.988:.982)){ vec3 c=i+.5+(vec3(h(i+3.),h(i+5.),h(i+9.))-.5)*.5; vec3 e=q-c; e-=d*dot(e,d);
    if(k==0) s+=mix(vec3(1.,.82,.62),vec3(.68,.82,1.),h(i+2.))*exp(-dot(e,e)*260.)*(.25+h(i+4.)*.9);
    else { vec3 u=normalize(vec3(h(i+1.),h(i+7.),h(i+8.))-.5); float l=dot(e,u); vec3 t=e-u*l; s+=mix(vec3(1.,.74,.5),vec3(.6,.72,1.),h(i+6.))*exp(-(l*l*60.+dot(t,t)*520.))*.16; } } }
  return s; }
float n1(float x,float s){ float i=floor(x), f=fract(x); f=f*f*(3.-2.*f); return mix(h(vec3(i,s,1.)),h(vec3(i+1.,s,1.)),f); }
float ridge(float a,float f,float s){ float r=0., k=.55; for(int i=0;i<6;i++){ r+=k*n1((a+4.)*f,s+float(i)); f*=2.13; k*=.48; } return r; }
void main(){
  vec3 c=texture(uT,uv).rgb+texture(uB1,uv).rgb*.42+texture(uB2,uv).rgb*.3; c*=uGain;
  vec3 d=normalize(uRay*vec3((uv*2.-1.-uShift)*uTan,1.)); c+=far(d)+vec3(.0035,.0035,.008);
  if(uOn>.5){                                             // the ground you stand on: two ridges against the sky
    vec3 g=d*uLand; float high=asin(clamp(g.y,-1.,1.)), az=atan(g.x,g.z), px=uTan.y*.0022;
    float back=ridge(az,5.,3.)*.10-.015, front=ridge(az,3.,11.)*.13-.085;
    c+=vec3(.020,.028,.055)*exp(-max(high-back,0.)*9.);
    c=mix(c,vec3(.010,.013,.026)+vec3(.012,.012,.016)*smoothstep(-.12,.1,high),smoothstep(px,-px,high-back)); c=mix(c,vec3(.0025,.003,.006),smoothstep(px,-px,high-front)); }
  float l=dot(c,vec3(.3,.55,.15)); vec3 t=c*(log(1.+l*3.2)/log(4.2)/max(l,1e-5)); t=mix(t,vec3(dot(t,vec3(.33))),smoothstep(.9,2.4,l)*.55);
  t=1.-exp(-t*1.25); o=vec4(pow(t,vec3(.94))+(h(vec3(gl_FragCoord.xy,3.))-.5)/255.,1.);
}`;
