// --------------------------------------------------
// particle-field
// --------------------------------------------------
// One fixed WebGL canvas behind the whole page, in two parts:
// 1. Traveler (hero → section 2 → research graphic): ONE particle set that
//    morphs between the states as you scroll (original behavior). After
//    research it stays on the tabs graphic and scrolls away with it.
// 2. Layers (everything after research: rivers, team): independent shapes
//    anchored to their element, already formed when they enter the viewport.
//    Each one fades in particle by particle (random order) when its section
//    reaches the viewport. There is no background dust layer (Figma).
//   hero      → looping shapes (ring → world → africa → south america → europe)
//   flow      → river band (data-flow, data-dir="1|-1")
//   research  → dotted region graphic (morphs between regions on tab change)
//   team      → river bend inside the Team card
//   arc       → secondary hero arc (Research header): always a layer, shape
//               from Figma "Masked Hero asset", right-aligned and clipped to
//               its frame like an overflow-hidden image
//   dust/off  → traveler: dust/off states; layers: ignored
// Motion (after Google Antigravity): soft multi-scale noise + sine ripple,
// sizes twinkle, colors drift between three Figma blues. Cursor:
// in the hero the pointer leaves a wake, like a hand through water (the
// particles follow the stroke, then waves spread from the path and fade);
// in research the pointer drops soft ripples that travel outward.
// Rivers and Team have no cursor interaction.
// Reduced motion: static shapes, no loop. No WebGL / software GPU: no canvas.
// --------------------------------------------------
import {
  BufferAttribute,
  BufferGeometry,
  Camera,
  Color,
  Points,
  Scene,
  ShaderMaterial,
  Vector2,
  Vector3,
  Vector4,
  WebGLRenderer,
} from 'three'
import { loadJson, reducedMotion } from '../utils/motion.js'
import '../styles/particle-field.css'

const HERO_KEYS = ['ring', 'world', 'africa', 'southAmerica', 'europe']
const RES_KEYS = ['africa', 'china', 'brazil', 'uganda', 'global']
const P = {
  hold: 4,
  morph: 2.2,
  delay: 0.35,
  breath: 10,
  swirl: 0.3,
  // Antigravity-style motion: a slow sine ripple (px) on top of the noise.
  wave: 1.2,
  // Blues from the Figma hero dots, lighter than before (25 nov feedback):
  // light → mid → lavender, picked per particle by a slow noise field.
  colors: ['#bccdf9', '#9cb5f5', '#bab7f3'],
  // Cursor ripples (hero + research only), tuned to match the hero lab
  // playground: one every rippleStep px of pointer travel, max 6 alive, each
  // lives rippleLife s, front speed rippleSpeed px/s. Each particle the front
  // crosses swells outward once (peak rippleAmp px next to the cursor,
  // reached rippleRise s after the front) and eases back; the swell halves
  // every ~0.7 * rippleRadius px. About 8px near the cursor, 3px at 200px.
  rippleStep: 110,
  rippleLife: 1.8,
  rippleSpeed: 380,
  rippleAmp: 10,
  rippleRadius: 162,
  rippleRise: 0.24,
  // Cursor wake (hero only, 27 nov: "like a hand through water"). The
  // pointer path drops a point every wakeStep px (at most one per wakeGap s,
  // WAKE_N alive). Around each point the particles are carried along the
  // stroke (wakeDrag px per point, ~10px summed, within wakeRadius px, peaking wakeRise s
  // later, then settling), and a short train of ring waves (wakeAmp px,
  // wakeLen px apart, wakeSpeed px/s) spreads from it and fades over
  // wakeLife s. Slow strokes make smaller waves (strength from speed).
  wakeStep: 30,
  wakeGap: 0.07,
  wakeLife: 2.4,
  wakeRise: 0.26,
  wakeDrag: 5.5,
  wakeRadius: 85,
  wakeAmp: 4.2,
  wakeLen: 115,
  wakeSpeed: 165,
  wakeFall: 300,
  scrollDrag: 1,
  river: 16,
  riverBoost: 2.5,
  // First river after research: faster, with gusts (designer: "a rush").
  rush: 1.9,
}
// No clipping: a rect far larger than any screen.
const NO_CLIP = [-1e4, -1e4, 1e4, 1e4]
const KIND = { hero: 0, research: 1, band: 2, dust: 2, team: 2, arc: 2, off: 2 }
// Cursor ripple weight per state: only the big shapes react (Caro: no mouse
// interaction on the rivers or the Team card).
const RIPPLE = {
  hero: 0,
  research: 1,
  band: 0,
  dust: 0.6,
  team: 0,
  arc: 0,
  off: 0,
}
// Cursor wake weight per state: the hero only (27 nov).
const WAKE_N = 24
const WAKE = {
  hero: 1,
  research: 0,
  band: 0,
  dust: 0,
  team: 0,
  arc: 0,
  off: 0,
}
const MOT = {
  hero: 1,
  research: 1,
  band: 0.9,
  dust: 1,
  team: 0.7,
  arc: 0.6,
  off: 1,
}
// Dust is a background layer: lighter on mobile.
const BAND_C = [
  -91.1, -88.9, -85.1, -80.2, -74.6, -68.2, -60.1, -50.3, -38.9, -26.4, -13.6,
  -0.9, 11.0, 21.8, 32.0, 41.6, 50.5, 58.2, 64.2, 68.0, 69.6, 68.9, 65.9, 60.7,
  53.9, 46.3, 38.7, 31.8, 25.0, 17.4, 8.1, -2.5, -12.7, -21.2, -27.4, -31.4,
  -34.2,
]
const BAND_W = [
  91.9, 90.0, 88.0, 85.8, 83.2, 80.8, 78.5, 76.4, 74.4, 72.5, 70.8, 69.3, 68.2,
  67.6, 67.3, 67.1, 67.1, 67.6, 68.7, 70.6, 72.8, 74.9, 76.9, 79.3, 82.2, 85.5,
  89.1, 92.4, 94.8, 96.7, 98.5, 100.6, 102.6, 104.9, 107.4, 110.2, 112.9,
]

const NOISE = `
vec3 mod289(vec3 x){return x-floor(x*(1.0/289.0))*289.0;}
vec4 mod289(vec4 x){return x-floor(x*(1.0/289.0))*289.0;}
vec4 permute(vec4 x){return mod289(((x*34.0)+1.0)*x);}
vec4 taylorInvSqrt(vec4 r){return 1.79284291400159-0.85373472095314*r;}
float snoise(vec3 v){
  const vec2 C=vec2(1.0/6.0,1.0/3.0); const vec4 D=vec4(0.0,0.5,1.0,2.0);
  vec3 i=floor(v+dot(v,C.yyy)); vec3 x0=v-i+dot(i,C.xxx);
  vec3 g=step(x0.yzx,x0.xyz); vec3 l=1.0-g; vec3 i1=min(g.xyz,l.zxy); vec3 i2=max(g.xyz,l.zxy);
  vec3 x1=x0-i1+C.xxx; vec3 x2=x0-i2+C.yyy; vec3 x3=x0-D.yyy;
  i=mod289(i);
  vec4 p=permute(permute(permute(i.z+vec4(0.0,i1.z,i2.z,1.0))+i.y+vec4(0.0,i1.y,i2.y,1.0))+i.x+vec4(0.0,i1.x,i2.x,1.0));
  float n_=0.142857142857; vec3 ns=n_*D.wyz-D.xzx;
  vec4 j=p-49.0*floor(p*ns.z*ns.z); vec4 x_=floor(j*ns.z); vec4 y_=floor(j-7.0*x_);
  vec4 x=x_*ns.x+ns.yyyy; vec4 y=y_*ns.x+ns.yyyy; vec4 h=1.0-abs(x)-abs(y);
  vec4 b0=vec4(x.xy,y.xy); vec4 b1=vec4(x.zw,y.zw);
  vec4 s0=floor(b0)*2.0+1.0; vec4 s1=floor(b1)*2.0+1.0; vec4 sh=-step(h,vec4(0.0));
  vec4 a0=b0.xzyw+s0.xzyw*sh.xxyy; vec4 a1=b1.xzyw+s1.xzyw*sh.zzww;
  vec3 p0=vec3(a0.xy,h.x); vec3 p1=vec3(a0.zw,h.y); vec3 p2=vec3(a1.xy,h.z); vec3 p3=vec3(a1.zw,h.w);
  vec4 norm=taylorInvSqrt(vec4(dot(p0,p0),dot(p1,p1),dot(p2,p2),dot(p3,p3)));
  p0*=norm.x;p1*=norm.y;p2*=norm.z;p3*=norm.w;
  vec4 m=max(0.6-vec4(dot(x0,x0),dot(x1,x1),dot(x2,x2),dot(x3,x3)),0.0); m=m*m;
  return 42.0*dot(m*m,vec4(dot(p0,x0),dot(p1,x1),dot(p2,x2),dot(p3,x3)));
}`

// Shared by both vertex shaders: helpers, the per-kind state (hero /
// research / layer shapes, incl. the rivers) and the Antigravity-style motion.
const COMMON = `
${NOISE}
float ease(float t){ return t*t*t*(t*(t*6.0-15.0)+10.0); }
vec2 rot(vec2 v, float a){ float c=cos(a), s=sin(a); return vec2(c*v.x-s*v.y, s*v.x+c*v.y); }
vec2 curl(vec3 p){ float e=0.12;
  float a=snoise(p+vec3(0.0,e,0.0))-snoise(p-vec3(0.0,e,0.0));
  float b=snoise(p+vec3(e,0.0,0.0))-snoise(p-vec3(e,0.0,0.0));
  return vec2(a,-b)/(2.0*e); }
void unpack(vec4 v, out vec2 p, out float r, out float o){ p=v.xy; r=floor(v.z)/100.0; o=fract(v.z); }
void blendPair(vec4 A, vec4 B, float blend, out vec2 p, out float r, out float o, out float e){
  vec2 pa,pb; float ra,rb,oa,ob; unpack(A,pa,ra,oa); unpack(B,pb,rb,ob);
  float t = ease(clamp((blend - aRand.z*uDelay)/(1.0-uDelay),0.0,1.0));
  vec2 d = pb-pa;
  p = mix(pa,pb,t) + vec2(-d.y,d.x)*sin(3.14159*t)*(aRand.w-0.5)*0.35;
  r = mix(ra,rb,t); o = mix(oa,ob,t); e = mix(A.w,B.w,t);
}
vec2 bandAt(float x){
  float f = clamp((x + 740.0)/40.0 - 0.5, 0.0, 35.999);
  float i = floor(f), t = f - i;
  float c0 = 0.0, c1 = 0.0, w0 = 1.0, w1 = 1.0;
  for (int k = 0; k < 37; k++) {
    if (float(k) == i) { c0 = uBandC[k]; w0 = uBandW[k]; }
    if (float(k) == i + 1.0) { c1 = uBandC[k]; w1 = uBandW[k]; }
  }
  return vec2(mix(c0, c1, t), mix(w0, w1, t));
}
// River: particles stream along the Figma band while the band itself rolls
// like a travelling wave (the curve undulates in the flow direction, the
// width breathes). Speeds are close to each other, so the flow reads even.
// uRush > 0: faster, with more spread between lanes (designer: "a rush").
vec2 riverWave(float x, float dir){
  float t = uTime;
  return vec2(
    26.0*sin(x*0.0085 - dir*t*(1.1 + uRush*0.9))
      + 11.0*sin(x*0.019 + dir*t*0.7 + 1.3),
    1.0 + 0.14*sin(x*0.006 - dir*t*0.8 + 0.4)
  );
}
void state(float kind, vec4 seg, vec4 anc, out vec2 px, out float r, out float o, out float m){
  vec2 p; float e;
  if (kind < 0.5) {
    blendPair(aHeroA, aHeroB, uHeroBlend, p, r, o, e);
    m = mix(0.1, 1.0, smoothstep(0.25, 0.8, e));
    vec2 q = p - uHeroC; float rr = length(q)/500.0;
    float a = uSwirl*(sin(uTime*0.11 + aRand.y*6.2831)*0.05 + snoise(vec3(p*0.003, uTime*0.05))*0.04)*(0.3+rr)*m;
    p = rot(q, a) + uHeroC;
  } else if (kind < 1.5) {
    blendPair(aResA, aResB, uResBlend, p, r, o, e);
    m = 0.12;
  } else {
    unpack(seg, p, r, o); m = 1.0;
    if (abs(anc.w) > 0.5 && abs(anc.w) < 1.5) {
      float dir = sign(anc.w);
      vec2 b0 = bandAt(p.x);
      float across = (p.y - b0.x) / b0.y;
      float lane = mix(0.8 + 0.4*aRand.x, 0.55 + 1.1*aRand.x, uRush);
      float v = uRiver * lane * (1.1 - 0.25*abs(across));
      float xn = mod(p.x + dir*uRiverT*v + 740.0, 1480.0) - 740.0;
      vec2 b1 = bandAt(xn);
      vec2 w = riverWave(xn, dir);
      p = vec2(xn, b1.x + w.x + across*b1.y*w.y);
      o *= smoothstep(740.0, 700.0, abs(xn));
      m = 0.45;
    } else if (anc.w > 1.5) {
      vec2 C = vec2(350.0, 266.0);
      vec2 q = p - C; float rr = max(length(q), 40.0);
      float th = atan(q.y, q.x); if (th < 1.0) th += 6.28318;
      float v = uRiver * 0.9 * (0.8 + 0.4*aRand.x) / rr;
      float tn = 2.95 + mod(th - 2.95 + uRiverT*v, 3.45);
      rr += 14.0*sin(tn*5.0 - uTime*1.1) + 6.0*sin(tn*11.0 + uTime*0.7);
      p = C + rr*vec2(cos(tn), sin(tn));
      o *= smoothstep(2.95, 3.3, tn) * smoothstep(6.40, 6.05, tn);
      o *= smoothstep(680.0, 630.0, abs(p.x)) * smoothstep(266.0, 236.0, abs(p.y));
      m = 0.4;
    }
  }
  px = anc.xy + p*anc.z;
}
// Antigravity-style idle motion: soft multi-scale noise, a slow sine ripple
// and a twinkle in size. Returns the size factor.
float idleMotion(inout vec2 px, float amp){
  float t = uTime;
  px += curl(vec3(px*0.0018, t*0.09)) * uBreath * (0.55+0.45*aRand.y) * amp;
  px += curl(vec3(px*0.007+17.0, t*0.2)) * uBreath * 0.3 * aRand.w * amp;
  px.x += sin(px.y*0.018 + t*1.6 + aRand.x*0.6) * uWave * amp;
  px.y += cos(px.x*0.018 + t*1.2 + aRand.z*0.6) * uWave * amp;
  float n = snoise(vec3(px*0.004 + 31.0, t*0.25));
  return mix(1.0, 0.78 + 0.5*pow(n*0.5+0.5, 2.0), min(amp*4.0, 1.0));
}
// Cursor ripples: each uRip[i] is (x, y, age s); age < 0 = unused. A ripple
// front travels outward; each particle it crosses swells outward once and
// eases back (tau·e^(1-tau) curve, the response of the lab's spring to the
// passing pulse), so there is no back-and-forth ringing. Fades with distance
// from where it was dropped.
void ripples(inout vec2 px, float k){
  if (k <= 0.001) return;
  for (int i = 0; i < 6; i++) {
    vec3 rp = uRip[i];
    if (rp.z < 0.0 || rp.z > uRipLife) continue;
    vec2 dv = px - rp.xy; float d = length(dv); vec2 dir = dv/max(d, 0.001);
    float tau = (rp.z - d/uRipSpeed) / uRipRise;
    if (tau <= 0.0) continue;
    px += dir * tau*exp(1.0 - tau) * exp(-d/uRipR) * uRipA * k;
  }
}
// Cursor wake: uWake[i] = (x, y, age s, strength), age < 0 = unused;
// uWakeV[i] = unit direction of the stroke there. Two parts per point:
// the water follows the hand (a gaussian patch pushed along the stroke that
// rises and settles, tau·e^(1-tau)), and a damped ring train leaves the path
// (zero at the front and at the centre, so nothing pops). Summed over the
// path the patches read as one smooth stroke and the rings as its wake.
void wake(inout vec2 px, float k){
  if (k <= 0.001) return;
  vec2 acc = vec2(0.0);
  for (int i = 0; i < ${WAKE_N}; i++) {
    vec4 w = uWake[i];
    if (w.z < 0.0) continue;
    vec2 dv = px - w.xy; float d = length(dv); vec2 dir = dv/max(d, 0.001);
    float q = d/uWakeR; float tau = w.z/uWakeRise;
    acc += uWakeV[i] * exp(-q*q) * tau*exp(1.0 - tau) * uWakeDrag * w.w;
    float ph = (d - uWakeSpeed*w.z)/uWakeLen;
    if (ph < 0.0) {
      float life = 1.0 - smoothstep(uWakeLife*0.35, uWakeLife, w.z);
      acc += dir * sin(6.2832*ph) * exp(ph) * exp(-d/uWakeFall)
        * min(d/40.0, 1.0) * life * uWakeAmp * w.w;
    }
  }
  px += acc * k;
}
vec3 palette(vec2 px){
  float c = snoise(vec3(px*0.0016 + 7.3, uTime*0.07))*0.5 + 0.5;
  c = smoothstep(0.0, 0.85, c*c);
  return c < 0.6 ? mix(uC1, uC2, c/0.6) : mix(uC2, uC3, (c-0.6)/0.4);
}
`

const UNIFORMS = `
attribute vec4 aHeroA, aHeroB, aResA, aResB, aRand;
uniform float uTime, uDelay, uHeroBlend, uResBlend, uSwirl, uBreath, uWave;
uniform float uPR, uPoint, uVel, uRiver, uRiverT, uRush;
uniform float uRipA, uRipR, uRipLife, uRipSpeed, uRipRise; uniform vec3 uRip[6];
uniform vec4 uWake[${WAKE_N}]; uniform vec2 uWakeV[${WAKE_N}];
uniform float uWakeR, uWakeRise, uWakeDrag, uWakeAmp, uWakeLen, uWakeSpeed;
uniform float uWakeFall, uWakeLife;
uniform float uBandC[37]; uniform float uBandW[37];
uniform vec2 uHeroC, uRes;
uniform vec3 uC1, uC2, uC3;
varying float vAlpha, vSize; varying vec3 vColor;
`

// Shared tail: clip-space position, point size, color.
const OUTPUT = `
  vec2 clip = px/uRes*2.0 - 1.0; clip.y = -clip.y;
  gl_Position = vec4(clip, 0.0, 1.0);
  float size = 2.0*r*s*uPoint*grow;
  float drawn = max(size, 1.3);
  gl_PointSize = drawn*uPR;
  vSize = drawn*uPR;
  vColor = palette(px);
`

const VERTEX = `
attribute vec4 aSeg;
uniform float uKind, uMot, uOpacity, uReveal, uRipW;
uniform vec4 uAnc;
${UNIFORMS}
${COMMON}
void main(){
  vec2 px; float r, o, m;
  state(uKind, aSeg, uAnc, px, r, o, m);
  float s = uAnc.z;
  float amp = m*uMot*s;
  float grow = idleMotion(px, amp);
  px.y += clamp(uVel*0.035, -60.0, 60.0) * (0.15 + aRand.x);
  ripples(px, uRipW);
  ${OUTPUT}
  // Layers: each particle fades in/out at its own random moment while
  // uReveal runs 0 → 1, so the shape appears in random order.
  float seed = fract(aRand.y * 7.31 + aRand.w * 3.17) * 0.75;
  float reveal = smoothstep(seed, seed + 0.25, uReveal);
  vAlpha = o * uOpacity * reveal * min(1.0, (size*size)/(1.69));
}`

const TRAVEL_VERTEX = `
attribute vec4 aSegA, aSegB;
uniform float uSeg, uFromKind, uToKind;
uniform vec4 uFromAnc, uToAnc; uniform vec2 uMot, uRipW; uniform float uWakeW;
${UNIFORMS}
${COMMON}
void main(){
  vec2 fp, tp; float fr, tr, fo, to, fm, tm;
  state(uFromKind, aSegA, uFromAnc, fp, fr, fo, fm);
  state(uToKind, aSegB, uToAnc, tp, tr, to, tm);
  float xn = clamp(fp.x/uRes.x, 0.0, 1.0);
  float dl = mix(aRand.z, xn, 0.55)*0.45;
  float ts = ease(clamp((uSeg - dl)/0.55, 0.0, 1.0));
  vec2 d = tp - fp;
  vec2 px = mix(fp, tp, ts) + vec2(-d.y,d.x)*sin(3.14159*ts)*(aRand.w-0.5)*0.22;
  float r = mix(fr, tr, ts), o = mix(fo, to, ts);
  float s = mix(uFromAnc.z, uToAnc.z, ts);
  float amp = mix(fm*uMot.x, tm*uMot.y, ts) * s;
  float grow = idleMotion(px, amp);
  px.y += clamp(uVel*0.035, -60.0, 60.0) * (0.15 + aRand.x);
  ripples(px, mix(uRipW.x, uRipW.y, ts));
  wake(px, uWakeW);
  ${OUTPUT}
  vAlpha = o * min(1.0, (size*size)/(1.69));
}`

const FRAGMENT = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
varying float vAlpha, vSize; varying vec3 vColor;
uniform vec4 uClip; uniform float uClipR, uPR; uniform vec2 uRes;
void main(){
  // Clip to a rounded rect in CSS px (Team card: particles stay inside it).
  vec2 fp = vec2(gl_FragCoord.x / uPR, uRes.y - gl_FragCoord.y / uPR);
  vec2 cq = abs(fp - (uClip.xy + uClip.zw) * 0.5) - (uClip.zw - uClip.xy) * 0.5 + uClipR;
  if (length(max(cq, 0.0)) + min(max(cq.x, cq.y), 0.0) - uClipR > 0.0) discard;
  float d = length(gl_PointCoord-0.5);
  float a = clamp((0.5-d)*vSize + 0.5, 0.0, 1.0);
  if (a <= 0.0 || vAlpha < 0.004) discard;
  gl_FragColor = vec4(vColor, a*vAlpha);
}`

// ── helpers ──────────────────────────────────────────────────────────
function rng(seed) {
  return () => {
    seed |= 0
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function decode(entry, stride) {
  const bin = window.atob(entry.b)
  const u = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i)
  const a = new Int16Array(u.buffer)
  const out = []
  for (let i = 0; i < entry.n; i++) {
    const o = i * stride
    out.push({
      x: a[o] / 8,
      y: a[o + 1] / 8,
      r: a[o + 2] / 1000,
      op: a[o + 3] / 1000,
      e: stride > 4 ? a[o + 4] / 1000 : 1,
    })
  }
  return out
}

function hasUsableWebGL() {
  try {
    const c = document.createElement('canvas')
    const gl = c.getContext('webgl') || c.getContext('experimental-webgl')
    if (!gl) return false
    const info = gl.getExtension('WEBGL_debug_renderer_info')
    const name = info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : ''
    return !/swiftshader|llvmpipe|software/i.test(String(name))
  } catch {
    return false
  }
}

// Builds every particle state buffer from the Figma dot data.
function buildStates(D) {
  const R = rng(42)
  const hero = HERO_KEYS.map((k) => ({
    c: D.hero[k].c,
    dots: decode(D.hero[k], 5),
  }))
  const N = Math.max(...hero.map((h) => h.dots.length))
  const band = decode(D.band, 4)
  const team = decode(D.team, 4)
  const arc = D.arc ? decode(D.arc, 4) : []
  const res = RES_KEYS.map((k) => decode(D.research[k], 4))

  const pack = (r, op) =>
    Math.floor(Math.max(0.2, r) * 100) + Math.min(Math.max(op, 0), 0.999)
  const extend = (list, n) => {
    const out = list.slice()
    while (out.length < n) {
      const s = list[(R() * list.length) | 0]
      out.push({
        ...s,
        x: s.x + (R() - 0.5) * 6,
        y: s.y + (R() - 0.5) * 6,
        op: 0,
      })
    }
    return out
  }
  const toBuf = (items) => {
    const b = new Float32Array(N * 4)
    items.forEach((d, i) => {
      b[i * 4] = d.x
      b[i * 4 + 1] = d.y
      b[i * 4 + 2] = pack(d.r, d.op)
      b[i * 4 + 3] = d.e
    })
    return b
  }
  const ang = (d, c) => Math.atan2(d.y - c[1], d.x - c[0])
  const assignByKey = (key, items, itemKey) => {
    const pi = [...Array(N).keys()].sort((a, b) => key[a] - key[b])
    const it = items.slice().sort((a, b) => itemKey(a) - itemKey(b))
    const out = new Array(N)
    pi.forEach((p, j) => (out[p] = it[j]))
    return out
  }

  const heroItems = hero.map((h) =>
    extend(h.dots, N).sort((a, b) => ang(a, h.c) - ang(b, h.c))
  )
  const heroBufs = heroItems.map(toBuf)

  const ringX = heroItems[0].map((d) => d.x)
  const bandItems = assignByKey(ringX, extend(band, N), (d) => d.x)
  const bandBuf = toBuf(bandItems)

  const visBand = [...Array(N).keys()]
    .filter((i) => bandItems[i].op > 0)
    .sort((a, b) => bandItems[a].x - bandItems[b].x)
  const M = Math.max(...res.map((r) => r.length))
  const subset = []
  for (let j = 0; j < M; j++)
    subset.push(visBand[Math.floor(((j + 0.5) * visBand.length) / M)])
  const resHidden = [...Array(N)].map(() => ({
    x: (R() - 0.5) * 1400,
    y: (R() - 0.5) * 800,
    r: 1,
    op: 0,
    e: 1,
  }))
  const africaExt = extend(res[0], M).sort((a, b) => a.x - b.x)
  const africaAt = new Map()
  subset.forEach((p, j) => africaAt.set(p, africaExt[j]))
  const subByAng = subset
    .slice()
    .sort((a, b) => ang(africaAt.get(a), [0, 0]) - ang(africaAt.get(b), [0, 0]))
  const resBufs = res.map((dots, k) => {
    const items = resHidden.slice()
    if (k === 0) subset.forEach((p) => (items[p] = africaAt.get(p)))
    else {
      const ext = extend(dots, M).sort(
        (a, b) => ang(a, [0, 0]) - ang(b, [0, 0])
      )
      subByAng.forEach((p, j) => (items[p] = ext[j]))
    }
    return toBuf(items)
  })

  const dustItems = assignByKey(
    bandItems.map((d) => d.x),
    [...Array(N)].map(() => {
      const v = R() < 0.32
      return {
        x: (R() - 0.5) * 1500,
        y: (R() - 0.5) * 950,
        r: 0.35 + R() * R() * 1.2,
        op: v ? 0.25 + R() * 0.35 : 0,
        e: 1,
      }
    }),
    (d) => d.x
  )
  const dustBuf = toBuf(dustItems)
  const offBuf = toBuf(dustItems.map((d) => ({ ...d, op: 0 })))

  const byDustX = [...Array(N).keys()].sort(
    (a, b) => dustItems[a].x - dustItems[b].x
  )
  const teamSorted = team.slice().sort((a, b) => a.x - b.x)
  const teamItems = [...Array(N)].map(() => ({
    x: (R() - 0.5) * 1360,
    y: (R() - 0.5) * 532,
    r: 1,
    op: 0,
    e: 1,
  }))
  teamSorted.forEach((d, j) => {
    teamItems[byDustX[Math.floor(((j + 0.5) * N) / teamSorted.length)]] = d
  })
  const teamBuf = toBuf(teamItems)

  // Header shapes (arc + the Figma "hero Illustration" variants): dots in
  // their frame px (0..w, 0..h), spread over the particles by x like the team
  // bend; the rest stay hidden.
  const spread = (dots, w, h) => {
    const sorted = dots.slice().sort((a, b) => a.x - b.x)
    const items = [...Array(N)].map(() => ({
      x: R() * w,
      y: R() * h,
      r: 1,
      op: 0,
      e: 1,
    }))
    sorted.forEach((d, j) => {
      items[byDustX[Math.floor(((j + 0.5) * N) / sorted.length)]] = d
    })
    return toBuf(items)
  }
  const arcBuf = spread(arc, D.arc ? D.arc.w : 1, D.arc ? D.arc.h : 1)
  // shapes[''] is the arc; others come from D.illus (fit: hero | card).
  const shapes = { '': { w: D.arc ? D.arc.w : 1, h: D.arc ? D.arc.h : 1 } }
  const illusBufs = {}
  Object.entries(D.illus || {}).forEach(([name, e]) => {
    shapes[name] = { w: e.w, h: e.h, fit: e.fit }
    illusBufs[`arc:${name}`] = spread(decode(e, 4), e.w, e.h)
  })

  const rand = new Float32Array(N * 4)
  for (let i = 0; i < rand.length; i++) rand[i] = R()

  return {
    N,
    heroCenters: hero.map((h) => h.c),
    heroBufs,
    resBufs,
    seg: {
      band: bandBuf,
      dust: dustBuf,
      team: teamBuf,
      arc: arcBuf,
      ...illusBufs,
      off: offBuf,
    },
    shapes,
    rand,
  }
}

// DOM anchors in document order, split in two groups:
// - travel: every anchor up to and including the research graphics (hero →
//   section 2 → research, plus a river if one sits before research). They
//   share one particle set that morphs between them as you scroll; after
//   research the particles stay on the tabs graphic and scroll away with it.
// - layers: every anchor after research (rivers, team). Each is an
//   independent shape anchored to its element; dust and off anchors are
//   skipped.
// Consecutive research graphics (one per tab pane) collapse into one key that
// always points at the visible pane.
function collectKeys(mobile) {
  const travel = []
  const layers = []
  // before → research (inside the research group) → after
  let phase = 'before'
  document.querySelectorAll('[data-particles-state]').forEach((el) => {
    let type = el.dataset.particlesState
    if (type === 'flow') type = 'band'
    if (!(type in KIND)) return
    // The arc is a standalone header asset: never part of the traveler.
    if (type === 'arc') {
      layers.push({ type, els: [el], dir: 0, shape: el.dataset.shape || '' })
      return
    }
    // Research panes are consecutive: the group ends at the first non-research
    // anchor after it, which starts the layered part.
    if (type === 'research' && phase === 'before') phase = 'research'
    else if (type !== 'research' && phase === 'research') phase = 'after'
    const inTravel = phase !== 'after'
    const list = inTravel ? travel : layers
    if (inTravel && mobile && type === 'dust') type = 'off'
    if (!inTravel && (type === 'dust' || type === 'off')) return
    const last = list[list.length - 1]
    if (type === 'research' && last && last.type === 'research') {
      last.els.push(el)
      return
    }
    list.push({ type, els: [el], dir: +(el.dataset.dir || 1) })
  })
  ;[...travel, ...layers].forEach((k) => {
    const visible = () => k.els.find((e) => e.offsetParent !== null)
    k.el = () => visible() || k.els[0]
    // Research accordion fully closed: fade the region out over the section.
    k.fallback = () =>
      !visible() && k.type === 'research'
        ? k.els[0].closest('[data-component="research-tabs"]')
        : null
  })
  return { travel, layers }
}

export default async function (elements) {
  const host = elements[0]
  if (!host || !hasUsableWebGL()) return

  let D
  try {
    D = await loadJson('particles.json')
  } catch (error) {
    console.error('[particle-field] data failed to load', error)
    return
  }

  const reduced = reducedMotion()
  const isMobile = () => window.innerWidth < 768
  const S = buildStates(D)
  const N = S.N

  const canvas = document.createElement('canvas')
  canvas.className = 'particle-field_canvas'
  canvas.setAttribute('aria-hidden', 'true')
  host.appendChild(canvas)

  let renderer
  try {
    renderer = new WebGLRenderer({
      canvas,
      antialias: false,
      alpha: true,
      powerPreference: 'high-performance',
    })
  } catch {
    canvas.remove()
    return
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
  renderer.setClearColor(0x000000, 0)
  const scene = new Scene()
  const camera = new Camera()

  // Uniforms shared by every layer (same objects, updated once per frame).
  const shared = {
    uTime: { value: 0 },
    uDelay: { value: P.delay },
    uHeroBlend: { value: 1 },
    uHeroC: { value: new Vector2() },
    uResBlend: { value: 1 },
    uSwirl: { value: P.swirl },
    uBreath: { value: P.breath },
    uWave: { value: P.wave },
    uRip: { value: [...Array(6)].map(() => new Vector3(0, 0, -1)) },
    uRipA: { value: P.rippleAmp },
    uRipR: { value: P.rippleRadius },
    uRipLife: { value: P.rippleLife },
    uRipSpeed: { value: P.rippleSpeed },
    uRipRise: { value: P.rippleRise },
    uWake: { value: [...Array(WAKE_N)].map(() => new Vector4(0, 0, -1, 0)) },
    uWakeV: { value: [...Array(WAKE_N)].map(() => new Vector2()) },
    uWakeR: { value: P.wakeRadius },
    uWakeRise: { value: P.wakeRise },
    uWakeDrag: { value: P.wakeDrag },
    uWakeAmp: { value: P.wakeAmp },
    uWakeLen: { value: P.wakeLen },
    uWakeSpeed: { value: P.wakeSpeed },
    uWakeFall: { value: P.wakeFall },
    uWakeLife: { value: P.wakeLife },
    uRush: { value: 0 },
    uRes: { value: new Vector2(1, 1) },
    uPR: { value: 1 },
    uPoint: { value: 1 },
    uC1: { value: new Color(P.colors[0]) },
    uC2: { value: new Color(P.colors[1]) },
    uC3: { value: new Color(P.colors[2]) },
    uRiver: { value: P.river },
    uRiverT: { value: 0 },
    uBandC: { value: BAND_C },
    uBandW: { value: BAND_W },
  }
  const noVel = { value: 0 }
  const pageVel = { value: 0 }

  const attr = (b) => new BufferAttribute(b, 4)
  const heroAttr = S.heroBufs.map(attr)
  const resAttr = S.resBufs.map(attr)
  const segAttr = Object.fromEntries(
    Object.entries(S.seg).map(([k, b]) => [k, attr(b)])
  )
  const position = new BufferAttribute(new Float32Array(N * 3), 3)
  const randAttr = new BufferAttribute(S.rand, 4)

  const { travel, layers: layerKeys } = collectKeys(isMobile())

  // ── 1. traveler: one particle set morphing hero → section 2 → research ──
  // Same shader and timeline as the original version. Its river keeps the
  // original scroll boost, so it has its own river clock.
  const travelRiverT = { value: 0 }
  const TU = {
    ...shared,
    uRiverT: travelRiverT,
    uSeg: { value: 0 },
    uFromKind: { value: 0 },
    uToKind: { value: 0 },
    uFromAnc: { value: new Vector4(0, 0, 1, 0) },
    uToAnc: { value: new Vector4(0, 0, 1, 0) },
    uMot: { value: new Vector2(1, 1) },
    uRipW: { value: new Vector2(1, 1) },
    uWakeW: { value: 0 },
    uVel: pageVel,
    uClip: { value: new Vector4(...NO_CLIP) },
    uClipR: { value: 0 },
  }
  const travelGeo = new BufferGeometry()
  travelGeo.setAttribute('position', position)
  travelGeo.setAttribute('aRand', randAttr)
  travelGeo.setAttribute('aHeroA', heroAttr[0])
  travelGeo.setAttribute('aHeroB', heroAttr[0])
  travelGeo.setAttribute('aResA', resAttr[0])
  travelGeo.setAttribute('aResB', resAttr[0])
  travelGeo.setAttribute('aSegA', segAttr.dust)
  travelGeo.setAttribute('aSegB', segAttr.dust)
  const travelPoints = new Points(
    travelGeo,
    new ShaderMaterial({
      transparent: true,
      depthTest: false,
      depthWrite: false,
      uniforms: TU,
      vertexShader: TRAVEL_VERTEX,
      fragmentShader: FRAGMENT,
    })
  )
  travelPoints.frustumCulled = false
  travelPoints.visible = travel.length > 0
  scene.add(travelPoints)

  // ── 2. layers: independent shapes after research ──────────────────
  const makeLayer = (type, seg, rush) => {
    const geo = new BufferGeometry()
    geo.setAttribute('position', position)
    geo.setAttribute('aRand', randAttr)
    geo.setAttribute('aHeroA', heroAttr[0])
    geo.setAttribute('aHeroB', heroAttr[0])
    geo.setAttribute('aResA', resAttr[0])
    geo.setAttribute('aResB', resAttr[0])
    geo.setAttribute('aSeg', segAttr[seg] || segAttr.off)
    const uniforms = {
      ...shared,
      uKind: { value: KIND[type] },
      uMot: { value: MOT[type] },
      uAnc: { value: new Vector4(0, 0, 1, 0) },
      uOpacity: { value: 1 },
      // No cursor ripples on layers (rivers, team, arc).
      uRipW: { value: 0 },
      // The rush river runs on its own clock (gusts), see frame().
      uRush: { value: rush ? 1 : 0 },
      uRiverT: rush ? { value: 0 } : shared.uRiverT,
      // Shapes stay locked to their element (no scroll drag).
      uVel: noVel,
      // Random-order reveal, driven per frame (0 = hidden, 1 = formed).
      uReveal: { value: 0 },
      // Clip rect (left, top, right, bottom) + corner radius, CSS px.
      uClip: { value: new Vector4(...NO_CLIP) },
      uClipR: { value: 0 },
    }
    const material = new ShaderMaterial({
      transparent: true,
      depthTest: false,
      depthWrite: false,
      uniforms,
      vertexShader: VERTEX,
      fragmentShader: FRAGMENT,
    })
    const points = new Points(geo, material)
    points.frustumCulled = false
    points.visible = false
    scene.add(points)
    return { geo, uniforms, points, opacity: 0 }
  }

  // The first river after research is the "rush" one (25 nov feedback).
  const rushKey = layerKeys.find((k) => k.type === 'band')
  layerKeys.forEach((k) => {
    const seg =
      k.type === 'arc' && k.shape
        ? `arc:${k.shape}`
        : ['band', 'team', 'arc'].includes(k.type)
          ? k.type
          : 'off'
    k.layer = makeLayer(k.type, seg, k === rushKey)
  })
  const heroGeos = [
    travelGeo,
    ...layerKeys.filter((k) => k.type === 'hero').map((k) => k.layer.geo),
  ]
  const resGeos = [
    travelGeo,
    ...layerKeys.filter((k) => k.type === 'research').map((k) => k.layer.geo),
  ]

  // ── anchors ──────────────────────────────────────────────────────
  const anchor = (k) => {
    const fb = k.fallback && k.fallback()
    if (fb) {
      const f = fb.getBoundingClientRect()
      // Near-zero scale shrinks every dot below the visible size: the region fades out.
      return [f.left + f.width / 2, f.top + f.height / 2, 0.02, 0]
    }
    const r = k.el().getBoundingClientRect()
    const vw = window.innerWidth
    const vh = window.innerHeight
    switch (k.type) {
      case 'hero': {
        if (isMobile()) {
          // Mobile: the shape lives in the stage below the CTAs, never behind text.
          const stage =
            parseFloat(window.getComputedStyle(k.el()).paddingBottom) || 320
          const s = Math.min(r.width / 1000, stage / 760)
          return [
            r.left + r.width / 2,
            r.bottom - stage / 2 - r.top * 0.15,
            s,
            0,
          ]
        }
        return [
          r.left + r.width / 2,
          r.top + r.height / 2 - r.top * 0.28,
          r.width / 1440,
          0,
        ]
      }
      case 'band':
        return [vw / 2, r.top + r.height / 2, vw / 1440, k.dir]
      case 'research':
        return [r.left + r.width / 2, r.top + r.height / 2, r.width / 160, 0]
      case 'team':
        return [r.left + r.width / 2, r.top + r.height / 2, r.width / 1360, 2]
      case 'arc': {
        // Card illustration (News featured card): the frame covers the
        // anchor (like object-fit: cover), centered.
        const sh = shapeOf(k)
        if (sh.fit === 'card') {
          const s = Math.max(r.width / sh.w, r.height / sh.h)
          return [
            r.left + (r.width - sh.w * s) / 2,
            r.top + (r.height - sh.h * s) / 2,
            s,
            0,
          ]
        }
        // Figma frame: 991 x 853 at x 608 of a 1440 page, top of the page.
        // Scales with the viewport (capped), right-aligned, starts at the
        // anchor's top. Dots are stored from the frame's top-left.
        const s = arcScale()
        return [vw - (1440 - 608) * s, r.top, s, 0]
      }
      default:
        return [vw / 2, vh / 2, Math.max(vw / 1440, vh / 900), 0]
    }
  }
  const shapeOf = (k) => S.shapes[k.shape] || S.shapes['']
  const arcScale = () =>
    Math.min(1.25, window.innerWidth / 1440) * (isMobile() ? 1.6 : 1)
  const smoother = (t) => t * t * t * (t * (t * 6 - 15) + 10)

  // Traveler timeline: scroll position → index between travel anchors.
  const focusY = (k) => {
    if (k.type === 'hero') return 0
    const r = k.el().getBoundingClientRect()
    return window.scrollY + r.top + r.height / 2 - window.innerHeight / 2
  }
  const scrollIndex = () => {
    const f = travel.map(focusY)
    const y = window.scrollY
    if (y <= f[0]) return 0
    for (let i = 0; i < f.length - 1; i++) {
      if (y < f[i + 1]) {
        const raw = (y - f[i]) / Math.max(1, f[i + 1] - f[i])
        const h = 0.22
        return i + smoother(Math.min(1, Math.max(0, (raw - h) / (1 - 2 * h))))
      }
    }
    return f.length - 1
  }
  const spring = { value: 0, velocity: 0 }
  const springTo = (s, target, dt, time) => {
    const w = 5 / time
    const a = Math.exp(-w * dt)
    const o = s.value - target
    const v = (s.velocity + w * o) * dt
    s.value = target + (o + v) * a
    s.velocity = (s.velocity - w * v) * a
  }
  let boundA = -1
  let boundB = -1
  const bindSeg = (i, slot) => {
    const t = travel[i].type
    if (KIND[t] === 2) travelGeo.setAttribute(slot, segAttr[t])
  }
  // A negative pad means the element must be that far inside the viewport.
  const onScreen = (r, pad) =>
    r.bottom > -pad && r.top < window.innerHeight + pad && r.height > 0

  // ── hero loop + research morph ───────────────────────────────────
  const loop = { from: 0, to: 0, blend: 1, phase: 'hold', t: 0 }
  const heroGo = (i) => {
    loop.from = loop.to
    loop.to = i
    loop.blend = 0
    loop.phase = 'morph'
    loop.t = 0
    heroGeos.forEach((g) => {
      g.setAttribute('aHeroA', heroAttr[loop.from])
      g.setAttribute('aHeroB', heroAttr[loop.to])
    })
  }
  const resLoop = { from: 0, to: 0, blend: 1 }
  const resGo = (i) => {
    if (i === resLoop.to || !resAttr[i]) return
    resLoop.from = resLoop.to
    resLoop.to = i
    resLoop.blend = 0
    resGeos.forEach((g) => {
      g.setAttribute('aResA', resAttr[resLoop.from])
      g.setAttribute('aResB', resAttr[resLoop.to])
    })
  }
  window.addEventListener('research:change', (e) => resGo(e.detail.index))

  // ── input ────────────────────────────────────────────────────────
  // Pointer for the cursor ripples: travel accumulates the distance moved;
  // every P.rippleStep px a new ripple is dropped at the pointer.
  const mouse = { x: 0, y: 0, travel: 0, seen: false }
  // Wake: the points dropped along the pointer path (see P.wake*).
  const wake = { pts: [], x: 0, y: 0, vx: 0, vy: 0, since: 9, has: false }
  const rips = []
  window.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch') return
    if (mouse.seen)
      mouse.travel += Math.hypot(e.clientX - mouse.x, e.clientY - mouse.y)
    mouse.x = e.clientX
    mouse.y = e.clientY
    mouse.seen = true
  })
  document.documentElement.addEventListener(
    'pointerleave',
    () => (mouse.seen = false)
  )

  const resize = () => {
    renderer.setSize(window.innerWidth, window.innerHeight, false)
    shared.uRes.value.set(window.innerWidth, window.innerHeight)
    shared.uPR.value = renderer.getPixelRatio()
  }
  window.addEventListener('resize', resize)
  resize()

  // ── frame ────────────────────────────────────────────────────────
  let lastY = window.scrollY
  let vel = 0
  const river = { t: 0 }
  const rush = { t: 0 }
  const travelRiver = { t: 0, boost: 1 }
  let last = performance.now()
  let time = 0
  const frame = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000)
    last = now
    if (!reduced) time += dt
    const vh = window.innerHeight

    // 1. traveler
    let idx = 0
    if (travel.length) {
      springTo(spring, scrollIndex(), dt, reduced ? 0.01 : 0.45)
      idx = Math.max(0, Math.min(travel.length - 1, spring.value))
      const a = Math.floor(idx)
      let b = Math.min(travel.length - 1, a + 1)
      let seg = idx - a
      if (a === travel.length - 1) {
        b = a
        seg = 0
      }
      if (a !== boundA) {
        bindSeg(a, 'aSegA')
        boundA = a
      }
      if (b !== boundB) {
        bindSeg(b, 'aSegB')
        boundB = b
      }
      const ka = travel[a]
      const kb = travel[b]
      TU.uFromKind.value = KIND[ka.type]
      TU.uToKind.value = KIND[kb.type]
      TU.uFromAnc.value.set(...anchor(ka))
      TU.uToAnc.value.set(...anchor(kb))
      TU.uMot.value.set(MOT[ka.type], MOT[kb.type])
      TU.uRipW.value.set(RIPPLE[ka.type], RIPPLE[kb.type])
      TU.uWakeW.value = WAKE[ka.type] * (1 - seg) + WAKE[kb.type] * seg
      TU.uSeg.value = seg
    }

    // 2. layered shapes (rivers, team): when their section reaches the
    //    viewport every particle fades in at its own random moment (~1.4s),
    //    and they fade out the same way once the section has left.
    layerKeys.forEach((k) => {
      const r = k.el().getBoundingClientRect()
      const show = onScreen(r, -vh * 0.15)
      const L = k.layer
      const rv = L.uniforms.uReveal
      rv.value = reduced
        ? +show
        : Math.min(1, Math.max(0, rv.value + (show ? dt / 1.4 : -dt / 0.8)))
      L.points.visible = rv.value > 0.001
      if (L.points.visible) {
        L.uniforms.uAnc.value.set(...anchor(k))
        // Team: the river bend lives inside the card (overflow hidden).
        if (k.type === 'arc') {
          // Arc: clipped to its Figma frame (an overflow-hidden image).
          const [ax, ay, as] = anchor(k)
          const sh = shapeOf(k)
          if (sh.fit === 'card') {
            // Card media: clipped to the element (overflow hidden), with the
            // card's corner radius (its own, or its parent card's).
            const el = k.el()
            const m = el.getBoundingClientRect()
            L.uniforms.uClip.value.set(m.left, m.top, m.right, m.bottom)
            if (k.clipR == null) {
              const rad = (e) =>
                parseFloat(window.getComputedStyle(e).borderTopLeftRadius) || 0
              k.clipR = rad(el) || rad(el.parentElement)
            }
            L.uniforms.uClipR.value = k.clipR
          } else {
            L.uniforms.uClip.value.set(ax, ay, ax + sh.w * as, ay + sh.h * as)
          }
        }
        const card = k.type === 'team' && k.el().closest('.home-card')
        if (card) {
          const c = card.getBoundingClientRect()
          L.uniforms.uClip.value.set(
            c.left + 1,
            c.top + 1,
            c.right - 1,
            c.bottom - 1
          )
          if (k.clipR == null)
            k.clipR =
              parseFloat(window.getComputedStyle(card).borderTopLeftRadius) || 0
          L.uniforms.uClipR.value = k.clipR
        }
      }
    })

    if (loop.phase === 'morph') {
      loop.t += dt
      loop.blend = reduced ? 1 : Math.min(1, loop.t / P.morph)
      if (loop.blend >= 1) {
        loop.phase = 'hold'
        loop.t = 0
      }
    } else if (!reduced && travel.length && idx < 0.04) {
      loop.t += dt
      if (loop.t >= P.hold) heroGo((loop.to + 1) % HERO_KEYS.length)
    }
    shared.uHeroBlend.value = loop.blend
    const ca = S.heroCenters[loop.from]
    const cb = S.heroCenters[loop.to]
    const e = smoother(loop.blend)
    shared.uHeroC.value.set(
      ca[0] + (cb[0] - ca[0]) * e,
      ca[1] + (cb[1] - ca[1]) * e
    )
    if (resLoop.blend < 1)
      resLoop.blend = reduced ? 1 : Math.min(1, resLoop.blend + dt / 1.4)
    shared.uResBlend.value = resLoop.blend

    // Clamp: a nav jump is not a scroll gesture.
    const v = Math.max(
      -3000,
      Math.min(3000, (window.scrollY - lastY) / Math.max(dt, 1e-3))
    )
    lastY = window.scrollY
    vel += (v - vel) * (1 - Math.exp(-dt * 6))
    pageVel.value = reduced ? 0 : vel * P.scrollDrag
    // Layer rivers loop at a constant speed; the traveler's river keeps the
    // original scroll boost.
    if (!reduced) river.t += dt
    shared.uRiverT.value = river.t
    if (rushKey && !reduced) {
      // Gusts: every ~11s the rush river surges, then settles.
      const gust = Math.pow(Math.max(0, Math.sin(time * 0.55)), 6)
      rush.t += dt * P.rush * (1 + 1.4 * gust)
      rushKey.layer.uniforms.uRiverT.value = rush.t
    }
    const target = 1 + Math.min(Math.abs(vel) / 450, 1) * P.riverBoost
    travelRiver.boost +=
      (target - travelRiver.boost) *
      (1 - Math.exp(-dt * (target > travelRiver.boost ? 2.5 : 0.8)))
    if (!reduced) travelRiver.t += dt * travelRiver.boost
    travelRiverT.value = travelRiver.t

    // Cursor ripples: drop one per P.rippleStep px moved (max 6 alive),
    // age them, and hand (x, y, age) to the shaders; age -1 = unused slot.
    if (!reduced && mouse.travel > P.rippleStep) {
      mouse.travel = 0
      rips.push({ x: mouse.x, y: mouse.y, t: 0 })
      if (rips.length > 6) rips.shift()
    }
    rips.forEach((r) => (r.t += dt))
    while (rips.length && rips[0].t > P.rippleLife) rips.shift()
    shared.uRip.value.forEach((v, i) => {
      const r = rips[i]
      if (r) v.set(r.x, r.y, r.t)
      else v.set(0, 0, -1)
    })

    // Cursor wake: follow the pointer with a smoothed velocity, drop a point
    // every P.wakeStep px of path, age them, hand them to the shaders.
    if (!reduced) {
      wake.since += dt
      if (mouse.seen && wake.has && dt > 0) {
        const kv = 1 - Math.exp(-dt * 14)
        wake.vx += ((mouse.x - wake.x) / dt - wake.vx) * kv
        wake.vy += ((mouse.y - wake.y) / dt - wake.vy) * kv
      } else {
        wake.vx = wake.vy = 0
      }
      wake.x = mouse.x
      wake.y = mouse.y
      wake.has = mouse.seen
      const speed = Math.hypot(wake.vx, wake.vy)
      const lastPt = wake.pts[wake.pts.length - 1]
      const moved = lastPt
        ? Math.hypot(mouse.x - lastPt.x, mouse.y - lastPt.y)
        : Infinity
      if (
        mouse.seen &&
        speed > 30 &&
        moved >= P.wakeStep &&
        wake.since >= P.wakeGap
      ) {
        wake.pts.push({
          x: mouse.x,
          y: mouse.y,
          t: 0,
          dx: wake.vx / speed,
          dy: wake.vy / speed,
          s: Math.min(1, Math.max(0.35, speed / 700)),
        })
        wake.since = 0
        if (wake.pts.length > WAKE_N) wake.pts.shift()
      }
      wake.pts.forEach((w) => (w.t += dt))
      while (wake.pts.length && wake.pts[0].t > P.wakeLife) wake.pts.shift()
      for (let i = 0; i < WAKE_N; i++) {
        const w = wake.pts[i]
        if (w) {
          shared.uWake.value[i].set(w.x, w.y, w.t, w.s)
          shared.uWakeV.value[i].set(w.dx, w.dy)
        } else shared.uWake.value[i].set(0, 0, -1, 0)
      }
    }

    shared.uTime.value = time
    renderer.render(scene, camera)
  }

  const start = () => {
    last = performance.now()
    renderer.setAnimationLoop(frame)
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) renderer.setAnimationLoop(null)
    else start()
  })
  start()
  host.classList.add('is-ready')
}
