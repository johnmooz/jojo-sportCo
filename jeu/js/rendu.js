// Chaîne d'image « console » : occlusion ambiante, lumière volumétrique, bloom, flou de profondeur, étalonnage. Et reflets des sols brillants.
import { THREE, V3 } from './gfx.js';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
const VS = 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}';
const sh = (f, U) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: 'varying vec2 u;\n' + f, uniforms: U, depthTest: false, depthWrite: false, toneMapped: false });
const v = x => ({ value: x });
/* teinte finale : même courbe que le rendu direct (« Neutral »), pour que les couleurs des maillots restent franches */
const FIN = `uniform sampler2D tC,tA,tF,tD;uniform mat4 iP;uniform vec2 px;uniform sampler2D tB,tV;uniform float ao,flou,net,larg,blo,vol,con,sat,pique;uniform vec3 omb,volC,eO,eH;
vec3 neutre(vec3 c){const float S=.8-.04,D=.15;float x=min(c.r,min(c.g,c.b)),o=x<.08?x-6.25*x*x:.04;c-=o;float p=max(c.r,max(c.g,c.b));if(p<S)return c;float d=1.-S,n=1.-d*d/(p+d-S);c*=n/p;float g=1.-1./(D*(p-n)+1.);return mix(c,vec3(n),g);}
float prof(vec2 q){float z=texture2D(tD,q).x*2.-1.;vec4 p=iP*vec4(q*2.-1.,z,1.);return -p.z/p.w;}
void main(){vec3 c=texture2D(tC,u).rgb;
if(pique>0.){vec3 m=(texture2D(tC,u+vec2(px.x,0.)).rgb+texture2D(tC,u-vec2(px.x,0.)).rgb+texture2D(tC,u+vec2(0.,px.y)).rgb+texture2D(tC,u-vec2(0.,px.y)).rgb)*.25;c=max(c+clamp(c-m,-.12,.12)*pique,0.);}
if(ao>0.){float d0=prof(u),s=0.,w=0.;for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){vec2 q=u+vec2(i,j)*px*2.;float k=1./(1.+abs(prof(q)-d0)*6.);s+=texture2D(tA,q).r*k;w+=k;}float a=mix(1.,s/w,ao);c*=mix(omb,vec3(1.),a);}
if(flou>0.){float d=prof(u),k=clamp((abs(d-net)-larg)/(net*1.6+larg),0.,1.)*flou;c=mix(c,texture2D(tF,u).rgb/max(texture2D(tF,u).a,1e-5),smoothstep(0.,1.,k));}
if(vol>0.){float v=texture2D(tV,u).r;c=c*(1.-v*.25)+volC*v*vol;}
if(blo>0.)c+=texture2D(tB,u).rgb*blo;
c=neutre(c*1.02);vec2 q=u-.5;c*=1.-dot(q,q)*.24;
c=mix(c*12.92,1.055*pow(max(c,0.),vec3(1./2.4))-.055,step(.0031308,c));
/* étalonnage : contraste en S, teinte des ombres et des hautes lumières, saturation */
c=mix(c,c*c*(3.-2.*c),con);float l=dot(c,vec3(.2126,.7152,.0722));c+=eO*(1.-l)*(1.-l)*smoothstep(0.,.08,l+.03);c*=mix(vec3(1.),eH,l*l);c=clamp(mix(vec3(l),c,sat),0.,1.);float n=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453);gl_FragColor=vec4(c+(n-.5)/255.,1.);}`;
const AO = `uniform sampler2D tD;uniform mat4 P,iP;uniform vec2 res;
vec3 pos(vec2 q){float z=texture2D(tD,q).x*2.-1.;vec4 p=iP*vec4(q*2.-1.,z,1.);return p.xyz/p.w;}
void main(){vec3 p=pos(u);if(-p.z>70.){gl_FragColor=vec4(1.);return;}vec2 e=1./res;vec3 a=pos(u+vec2(e.x,0.))-p,b=p-pos(u-vec2(e.x,0.)),c=pos(u+vec2(0.,e.y))-p,d=p-pos(u-vec2(0.,e.y));vec3 n=normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(d.z)?c:d));
float R=.55,an=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.2831,o=0.;float rs=clamp(R*P[1][1]*.5/-p.z,.004,.16);
for(int i=0;i<12;i++){float r=sqrt((float(i)+.5)/12.),t=an+float(i)*2.39996;vec2 q=u+vec2(cos(t)*res.y/res.x,sin(t))*r*rs;vec3 w=pos(q)-p;float l=length(w);o+=max(0.,dot(n,w)/(l+1e-4)-.12)*smoothstep(R*1.6,R*.3,l);}
gl_FragColor=vec4(clamp(1.-o/12.*2.1,0.,1.));}`;
/* flou : le premier passage ne garde que les pixels flous, pour que les joueurs nets ne bavent pas sur le fond */
const BL = `uniform sampler2D t,tD;uniform vec2 d;uniform mat4 iP;uniform float pre,net,larg;
vec4 S(vec2 q){vec4 c=texture2D(t,q);if(pre<.5)return c;float z=texture2D(tD,q).x*2.-1.;vec4 p=iP*vec4(q*2.-1.,z,1.);float k=clamp((abs(-p.z/p.w-net)-larg)/(net*1.6+larg),0.,1.);k=k*k+.0005;return vec4(min(c.rgb,vec3(4.))*k,k);}
void main(){vec4 c=S(u)*.2;for(int i=1;i<5;i++){float w=i==1?.16:i==2?.12:i==3?.08:.04;c+=(S(u+d*float(i))+S(u-d*float(i)))*w;}gl_FragColor=c;}`;
/* bloom : on ne garde que ce qui brille plus que le blanc, puis on réduit et on remonte en douceur, étage par étage */
const DES = `uniform sampler2D t;uniform vec2 d;uniform float pre;vec3 S(vec2 o){vec3 c=texture2D(t,u+o*d).rgb;if(pre>.5){c=min(c,vec3(12.));float m=max(c.r,max(c.g,c.b)),k=clamp(m-.95,0.,.5);k=k*k;c*=max(k,m-1.2)/max(m,1e-4);}return c;}float P(vec3 c){return pre>.5?1./(1.+max(c.r,max(c.g,c.b))):1.;}
void main(){vec3 a=S(vec2(-1.,-1.)),b=S(vec2(1.,-1.)),c=S(vec2(-1.,1.)),e=S(vec2(1.,1.)),f=S(vec2(0.));float A=P(a),B=P(b),C=P(c),E=P(e),F=P(f)*2.;gl_FragColor=vec4((a*A+b*B+c*C+e*E+f*F)/(A+B+C+E+F),1.);}`;
const MON = 'uniform sampler2D t;uniform vec2 d;uniform float k;void main(){vec3 c=texture2D(t,u).rgb*4.;c+=(texture2D(t,u+vec2(d.x,0.)).rgb+texture2D(t,u-vec2(d.x,0.)).rgb+texture2D(t,u+vec2(0.,d.y)).rgb+texture2D(t,u-vec2(0.,d.y)).rgb)*2.+texture2D(t,u+d).rgb+texture2D(t,u-d).rgb+texture2D(t,u+vec2(d.x,-d.y)).rgb+texture2D(t,u+vec2(-d.x,d.y)).rgb;gl_FragColor=vec4(c/16.*k,1.);}';
class Bloom {
  constructor(w, h, n) { this.n = []; for (let i = 0; i < n && w > 8 && h > 8; i++) { this.n.push(new THREE.WebGLRenderTarget(w | 0, h | 0, { type: THREE.HalfFloatType, depthBuffer: false })); w /= 2; h /= 2; } this.d = sh(DES, { t: v(null), d: v(new THREE.Vector2()), pre: v(1) }); this.m = sh(MON, { t: v(null), d: v(new THREE.Vector2()), k: v(1) }); this.m.blending = THREE.AdditiveBlending; this.m.transparent = true; this.texture = this.n[0].texture; this.strength = .2; }
  render(c, src) { const n = this.n, D = this.d.uniforms, M = this.m.uniforms, a = c.R.autoClear; D.pre.value = 1; D.t.value = src.texture; for (const t of n) { const s = D.t.value.image; D.d.value.set(1 / s.width, 1 / s.height); c.passe(this.d, t); D.pre.value = 0; D.t.value = t.texture; } c.R.autoClear = false; for (let i = n.length - 1; i > 0; i--) { M.t.value = n[i].texture; M.d.value.set(1 / n[i].width, 1 / n[i].height); M.k.value = .85; c.passe(this.m, n[i - 1]); } c.R.autoClear = a; }
  dispose() { this.n.forEach(t => t.dispose()); this.d.dispose(); this.m.dispose(); }
}
/* lumière volumétrique : on avance dans l'air, pas à pas, et on demande à l'ombre portée du soleil si l'air est éclairé */
const VOL = `#include <packing>
uniform sampler2D tD,tS;uniform mat4 iP,cW,SM;uniform vec3 sol;uniform float dens,haut,loin,t,tr;
float trou(vec3 w){vec2 q=w.xz-sol.xz*(w.y/max(sol.y,.2));float a=sin(q.x*.42+t*.06+sin(q.y*.23)*1.3)+sin(q.x*.19-q.y*.31-t*.045)+.6*sin(q.y*.55+q.x*.8);return mix(1.,smoothstep(.1,1.35,a)*2.1,tr);}
float eclaire(vec3 w){vec4 s=SM*vec4(w,1.);s.xyz/=s.w;if(s.x<.01||s.x>.99||s.y<.01||s.y>.99||s.z>1.)return .8;return step(s.z-.0015,unpackRGBAToDepth(texture2D(tS,s.xy)));}
void main(){float z=texture2D(tD,u).x*2.-1.;vec4 p=iP*vec4(u*2.-1.,z,1.);vec3 v=p.xyz/p.w;float L=length(v),M=min(L,loin);vec3 o=cW[3].xyz,d=normalize((cW*vec4(v,0.)).xyz);float mu=dot(d,sol),g=.55,ph=.3+.7*(1.-g*g)/pow(1.+g*g-2.*g*mu,1.5)*.42;
float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))),s=M/22.,a=0.;for(int i=0;i<22;i++){vec3 w=o+d*(float(i)+j)*s;float h=exp(-max(w.y,0.)/haut)*(.8+.35*sin(w.x*.35+t*.3)*sin(w.z*.3-t*.2+w.y*.5));a+=eclaire(w)*h*trou(w);}gl_FragColor=vec4(1.-exp(-a*s*dens*ph),0.,0.,1.);}`;
const VF = 'uniform sampler2D t;uniform vec2 d;void main(){float s=0.;for(int i=-1;i<=2;i++)for(int j=-1;j<=2;j++)s+=texture2D(t,u+(vec2(i,j)-.5)*d).r;gl_FragColor=vec4(s/16.,0.,0.,1.);}';
const NEU = { o: [0, 0, 0], h: [1, 1, 1], c: .12, s: 1.04 };
export class Rendu {
  /* niveau : 1 léger (bloom, étalonnage), 2 avec flou et lumière volumétrique, 3 avec occlusion ambiante */
  constructor(R, scene, cam, w, h, niveau) {
    Object.assign(this, { R, scene, cam, niveau }); w = Math.max(2, w | 0); h = Math.max(2, h | 0); const H = THREE.HalfFloatType, o = { type: H, depthBuffer: false }, w2 = w >> 1, h2 = h >> 1, w4 = w >> 2, h4 = h >> 2, N = niveau; this.s = new THREE.WebGLRenderTarget(w, h, { type: H, samples: 4 }); this.q = new FullScreenQuad(); this.flou = 0; this.net = 8; this.larg = 3; this.et = NEU; this.vol = null; this.T = [this.s]; const rt = (a, b, c) => { const t = new THREE.WebGLRenderTarget(Math.max(2, a), Math.max(2, b), c); this.T.push(t); return t; };
    this.bloom = new Bloom(N > 1 ? w2 : w4, N > 1 ? h2 : h4, N > 1 ? 6 : 4); const iP = v(cam.projectionMatrixInverse); let D = null; if (N > 1) { D = this.s.depthTexture = new THREE.DepthTexture(w, h, THREE.UnsignedIntType); this.a = rt(w2, h2, { depthBuffer: false }); this.f = [rt(w4, h4, o), rt(w4, h4, o)]; this.v = [rt(w4, h4, o), rt(w4, h4, o)]; this.mA = sh(AO, { tD: v(D), P: v(cam.projectionMatrix), iP, res: v(new THREE.Vector2(w2, h2)) }); this.mB = sh(BL, { tD: v(D), iP, pre: v(0), net: v(8), larg: v(3), t: v(null), d: v(new THREE.Vector2()) }); this.mV = sh(VOL, { tD: v(D), tS: v(null), iP, cW: v(cam.matrixWorld), SM: v(new THREE.Matrix4()), sol: v(new V3()), dens: v(.01), haut: v(8), loin: v(80), t: v(0), tr: v(0) }); this.mW = sh(VF, { t: v(this.v[0].texture), d: v(new THREE.Vector2(1 / w4, 1 / h4)) }); }
    this.mF = sh(FIN, { tC: v(this.s.texture), tA: v(N > 1 ? this.a.texture : null), tF: v(N > 1 ? this.f[1].texture : null), tV: v(N > 1 ? this.v[1].texture : null), tB: v(this.bloom.texture), tD: v(D), iP, px: v(new THREE.Vector2(1 / w, 1 / h)), ao: v(0), flou: v(0), net: v(8), larg: v(3), blo: v(0), vol: v(0), volC: v(new THREE.Color()), con: v(.1), sat: v(1), pique: v(N > 1 ? .55 : .35), eO: v(new V3()), eH: v(new V3(1, 1, 1)), omb: v(new THREE.Color(.2, .2, .34)) });
  }
  /* ambiance d'un lieu : force du bloom, étalonnage, lumière volumétrique */
  lieu(V) { this.bloom.strength = V.bloom; this.et = { ...NEU, ...(V.etal || {}) }; this.vol = V.vol || null; this.sun = V.sun; }
  passe(m, t) { this.q.material = m; this.R.setRenderTarget(t); this.q.render(this.R); }
  render(temps = 0) {
    const R = this.R, t = R.toneMapping, ac = R.autoClear, N = this.niveau, E = !this.eco; R.toneMapping = THREE.NoToneMapping; R.setRenderTarget(this.s); R.clear(); R.render(this.scene, this.cam); const A = N > 2 && E, U = this.mF.uniforms; if (A) this.passe(this.mA, this.a);
    if (N > 1 && this.flou > .01) { const [x, y] = this.f, d = this.mB.uniforms.d.value; const b = this.mB.uniforms; b.pre.value = 1; b.net.value = this.net; b.larg.value = this.larg; this.mB.uniforms.t.value = this.s.texture; d.set(1.3 / x.width, 0); this.passe(this.mB, x); b.pre.value = 0; this.mB.uniforms.t.value = x.texture; d.set(0, 1.3 / x.height); this.passe(this.mB, y); }
    const sm = this.sun && this.sun.shadow.map; U.vol.value = 0; if (N > 1 && E && this.vol && sm) { const M = this.mV.uniforms, o = this.vol; M.tS.value = sm.texture; M.SM.value.copy(this.sun.shadow.matrix); M.sol.value.copy(this.sun.position).sub(this.sun.target.position).normalize(); M.dens.value = o.d; M.haut.value = o.y; M.tr.value = o.tr || 0; M.loin.value = o.l || 80; M.t.value = temps; this.passe(this.mV, this.v[0]); this.passe(this.mW, this.v[1]); U.vol.value = o.k ?? 1; U.volC.value.set(o.c); }
    U.blo.value = this.bloom.strength > .01 ? this.bloom.strength : 0; if (U.blo.value) this.bloom.render(this, this.s); U.ao.value = A ? .85 : 0; U.flou.value = N > 1 ? this.flou : 0; U.net.value = this.net; U.larg.value = this.larg; const e = this.et; U.con.value = e.c; U.sat.value = e.s; U.eO.value.set(...e.o); U.eH.value.set(...e.h); this.passe(this.mF, null); R.toneMapping = t; R.autoClear = ac;
  }
  dispose() { if (this.s.depthTexture) this.s.depthTexture.dispose(); for (const x of [...this.T, this.bloom, this.mA, this.mB, this.mV, this.mW, this.mF, this.q]) if (x) x.dispose(); }
}
/* reflet plan : la scène vue en miroir sous le sol, lue par la matière du sol (voir sols.js) */
export const REF = { uRef: v(null), uRM: v(new THREE.Matrix4()), uRK: v(0) };
export class Miroir {
  constructor(w, h) { this.t = new THREE.WebGLRenderTarget(Math.max(2, w | 0), Math.max(2, h | 0), { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }); this.c = new THREE.PerspectiveCamera(); REF.uRef.value = this.t.texture; }
  render(R, scene, cam, cache) {
    const c = this.c, y0 = .012; cam.updateMatrixWorld(); const p = new V3().setFromMatrixPosition(cam.matrixWorld), d = new V3(0, 0, -1).transformDirection(cam.matrixWorld), up = new V3(0, 1, 0).transformDirection(cam.matrixWorld); if (p.y < y0 + .05) return; p.y = 2 * y0 - p.y; d.y *= -1; up.y *= -1; c.position.copy(p); c.up.copy(up); c.lookAt(p.clone().add(d)); c.near = cam.near; c.far = cam.far; c.updateMatrixWorld(); c.projectionMatrix.copy(cam.projectionMatrix);
    REF.uRM.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse); // plan de coupe au ras du sol
    const pl = new THREE.Plane().setFromNormalAndCoplanarPoint(new V3(0, 1, 0), new V3(0, y0 + .01, 0)).applyMatrix4(c.matrixWorldInverse), k = new THREE.Vector4(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant), M = c.projectionMatrix.elements, q = new THREE.Vector4((Math.sign(k.x) + M[8]) / M[0], (Math.sign(k.y) + M[9]) / M[5], -1, (1 + M[10]) / M[14]); k.multiplyScalar(2 / k.dot(q)); M[2] = k.x; M[6] = k.y; M[10] = k.z + 1; M[14] = k.w; c.projectionMatrixInverse.copy(c.projectionMatrix).invert();
    const vus = cache.filter(o => o && o.visible); vus.forEach(o => o.visible = false); const a = R.shadowMap.autoUpdate, t = R.toneMapping, k0 = REF.uRK.value; R.shadowMap.autoUpdate = false; R.toneMapping = THREE.NoToneMapping; REF.uRK.value = 0; R.setRenderTarget(this.t); R.clear(); R.render(scene, c); R.setRenderTarget(null); REF.uRK.value = k0; R.shadowMap.autoUpdate = a; R.toneMapping = t; vus.forEach(o => o.visible = true);
  }
  dispose() { this.t.dispose(); REF.uRK.value = 0; }
}
