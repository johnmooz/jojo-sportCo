// Sols : relief fin de chaque surface et brins d'herbe autour de la caméra.
import { THREE, PI, std, rng } from './gfx.js';
import { REF } from './rendu.js';
const BRUIT = `
float hs(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x),f.y);}`;
/* relief H (mètres) et teinte K, selon la surface ; pr : 1 près, 0 loin */
const REL = {
  herbe: 'float a=ns(w*5.)*6.;mat2 r=mat2(cos(a),sin(a),-sin(a),cos(a));vec2 g=r*w;float f1=ns(g*vec2(150.,26.)),f2=ns(w*46.),f3=ns(w*1.7);H=(f1*.6+f2*.4)*.02*pr;K=mix(1.,.62+f1*.5+f2*.28,pr)*(.93+f3*.14);',
  synth: 'float f1=ns(w*vec2(190.,60.)),f2=ns(w*70.);H=(f1+f2)*.007*pr;K=mix(1.,.72+f1*.36+f2*.2,pr);',
  sable: 'float o=ns(w*.9)*3.;float f1=ns(w*7.+o),f2=ns(w*150.),rd=sin((w.x*.8+w.y*.45)*17.+ns(w*2.)*7.);H=f1*.03+rd*.0045+f2*.0025*pr;K=.92+rd*.035+f1*.1+(f2-.5)*.2*pr;',
  boue: 'float f1=ns(w*4.),f2=ns(w*22.),f3=ns(w*90.);H=f1*.035+f2*.012+f3*.002*pr;K=.8+f1*.3+f2*.14;',
  neige: 'float f1=ns(w*3.),f2=ns(w*17.),f3=ns(w*160.);H=f1*.03+f2*.007;K=.97+f1*.04+step(.94,f3)*.12*pr;',
  beton: 'float f1=ns(w*130.),f2=ns(w*2.3),f3=ns(w*40.);H=f1*.0022*pr;K=.93+f2*.09+(f1-.5)*.22*pr+(f3-.5)*.06;',
  parquet: 'float l=fract(w.y/.13);H=-smoothstep(.05,.0,min(l,1.-l))*.0012*pr;float f1=ns(vec2(w.x*3.,w.y*90.));K=.95+f1*.1;',
  mixte: 'float f1=ns(w*110.),f2=ns(w*3.),f3=ns(w*28.);H=(f1*.007+f3*.008)*pr+f2*.012;K=.9+f2*.1+(f1-.5)*.3*pr+(f3-.5)*.12;',
  glace: 'float f1=ns(w*1.3),f2=ns(w*vec2(3.,60.)+f1*5.);H=f1*.002;K=.96+f1*.05+smoothstep(.8,.9,f2)*.05*pr;',
};
/* force du reflet et netteté, selon le sol */
const BRIL = { parquet: [.5, 1.6], glace: [.62, 2.2], beton: [.0, 4] };
export function relief(m, sf, neon) {
  const br = neon ? [.7, 2.2] : BRIL[sf]; m.userData.reflet = br && br[0] > 0;
  m.onBeforeCompile = s => { if (m.userData.reflet) Object.assign(s.uniforms, REF); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=vec2(position.x,-position.y);'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vW;float gH;' + BRUIT).replace('#include <map_fragment>', `#include <map_fragment>\n{vec2 w=vW;float pr=smoothstep(26.,5.,length(vViewPosition)),H=0.,K=1.;${REL[sf]}gH=H;diffuseColor.rgb*=K;}`).replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n{vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),r1=cross(sy,normal),r2=cross(normal,sx);float dt=dot(sx,r1);vec3 gr=sign(dt)*(dFdx(gH)*r1+dFdy(gH)*r2);normal=normalize(abs(dt)*normal-gr*smoothstep(34.,8.,length(vViewPosition)));}`); };
  if (m.userData.reflet) { const f0 = m.onBeforeCompile; m.onBeforeCompile = s => { f0(s); s.vertexShader = s.vertexShader.replace('varying vec2 vW;', 'varying vec2 vW;varying vec4 vRf;uniform mat4 uRM;').replace('#include <project_vertex>', '#include <project_vertex>\nvRf=uRM*modelMatrix*vec4(transformed,1.);'); s.fragmentShader = s.fragmentShader.replace('varying vec2 vW;', 'varying vec2 vW;varying vec4 vRf;uniform sampler2D uRef;uniform float uRK;').replace('#include <opaque_fragment>', `if(uRK>0.){vec2 q=vRf.xy/vRf.w+(normal.xy-vNormal.xy)*${neon ? '.012' : '.04'};float F=${br[0].toFixed(2)}*(.3+.7*pow(1.-saturate(dot(normalize(vViewPosition),vNormal)),2.2));vec3 rf=(textureLod(uRef,q,${br[1].toFixed(1)}).rgb+textureLod(uRef,q+vec2(0.,.006),${(br[1] + 1).toFixed(1)}).rgb)*.5;outgoingLight=mix(outgoingLight,min(rf,vec3(1.1)),F*uRK);}\n#include <opaque_fragment>`); }; }
  m.customProgramCacheKey = () => 'sol' + sf + (neon ? 1 : 0); return m;
}
/* brins : une nappe de touffes qui suit la caméra ; chaque brin prend la couleur du terrain sous lui */
export function brins(map, FL, FW, sf, q, trou) {
  const R = 8, N = q > 1 ? 34000 : 13000, r = rng(5), g = new THREE.InstancedBufferGeometry(), P = [], I = [], B = 5, ht = sf === 'synth' ? .032 : .058; for (let b = 0; b < B; b++) { const a = b / B * PI * 2 + r(), d = .012 + r() * .03, x = Math.cos(a) * d, z = Math.sin(a) * d, l = .7 + r() * .5, c = r() * PI, w = .0042, i = P.length / 4, px = Math.cos(a) * .5, pz = Math.sin(a) * .5, wx = Math.cos(c) * w, wz = Math.sin(c) * w; for (const [k, y] of [[1, 0], [.78, .5]]) { const e = y * y * .06 * l; P.push(x + px * e - wx * k, y * l, z + pz * e - wz * k, y, x + px * e + wx * k, y * l, z + pz * e + wz * k, y); } P.push(x + px * .06 * l, l, z + pz * .06 * l, 1); I.push(i, i + 1, i + 2, i + 1, i + 3, i + 2, i + 2, i + 3, i + 4); }
  const n = P.length / 4, p = new Float32Array(n * 3), h = new Float32Array(n), no = new Float32Array(n * 3); for (let i = 0; i < n; i++) { p.set([P[i * 4], P[i * 4 + 1] * ht, P[i * 4 + 2]], i * 3); h[i] = P[i * 4 + 3]; no.set([0, 1, 0], i * 3); } g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(no, 3)); g.setAttribute('hb', new THREE.BufferAttribute(h, 1)); g.setIndex(I); const o = new Float32Array(N * 4); for (let i = 0; i < N; i++) o.set([r() * R * 2, r() * R * 2, r() * 6.283, .65 + r() * .6], i * 4); g.setAttribute('iB', new THREE.InstancedBufferAttribute(o, 4)); g.instanceCount = N;
  const U = { uM: { value: map }, uC: { value: new THREE.Vector2() }, uT: { value: 0 }, uD: { value: new THREE.Vector2(FL / 2, FW / 2) } }, m = std({ side: 2, roughness: .75 });
  m.onBeforeCompile = s => { Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float hb;attribute vec4 iB;uniform sampler2D uM;uniform vec2 uC,uD;uniform float uT;varying vec3 vK;').replace('#include <begin_vertex>', `
vec2 b=mod(iB.xy-uC,${(R * 2).toFixed(1)})-${R.toFixed(1)}+uC;float d=length(b-uC)/${R.toFixed(1)};float sc=iB.w*smoothstep(1.,.72,d);if(abs(b.x)>uD.x||abs(b.y)>uD.y)sc=0.;
float c=cos(iB.z),s=sin(iB.z);vec3 transformed=position*vec3(1.5,1.,1.5);transformed.xz=mat2(c,s,-s,c)*transformed.xz;transformed.xz*=mix(.0,1.,step(.001,sc));transformed.y*=sc;float v=sin(uT*1.7+b.x*.9+b.y*.6)*.5+sin(uT*3.1+b.x*2.3)*.25;transformed.x+=v*hb*hb*.012;transformed+=vec3(b.x,.012,b.y);
vec3 k=textureLod(uM,vec2(b.x/uD.x*.5+.5,.5-b.y/uD.y*.5),1.).rgb;float w=smoothstep(.12,.4,min(k.r,k.b));vK=k*mix(.5,1.32,hb)*mix(vec3(.86+iB.w*.24,1.02,.82),vec3(1.),w);`); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vK;').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb=vK;').replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal=normalize(vNormal);'); };
  m.customProgramCacheKey = () => 'brins'; const M = new THREE.Mesh(g, m); M.frustumCulled = false; M.receiveShadow = true; void trou;
  const dir = new THREE.Vector3(), po = new THREE.Vector3(); M.userData.suit = (cam, t, vr) => { cam.getWorldPosition(po); cam.getWorldDirection(dir); M.visible = !vr && po.y < 8.5; if (!M.visible) return; U.uT.value = t; const l = Math.hypot(dir.x, dir.z) || 1, k = dir.y < -.02 ? Math.min(po.y / -dir.y * l, 7 + po.y * .6) : 7; U.uC.value.set(po.x + dir.x / l * k, po.z + dir.z / l * k); }; return M;
}
