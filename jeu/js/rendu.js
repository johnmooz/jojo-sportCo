// Chaîne d'image « console » : occlusion ambiante, halo lumineux, flou de profondeur, étalonnage. Et reflets des sols brillants.
import { THREE, V3 } from './gfx.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
const VS = 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}';
const sh = (f, U) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: 'varying vec2 u;\n' + f, uniforms: U, depthTest: false, depthWrite: false, toneMapped: false });
const v = x => ({ value: x });
/* teinte finale : même courbe que le rendu direct (« Neutral »), pour que les couleurs des maillots restent franches */
const FIN = `uniform sampler2D tC,tA,tF,tD;uniform mat4 iP;uniform vec2 px;uniform float ao,flou,net,larg;uniform vec3 omb;
vec3 neutre(vec3 c){const float S=.8-.04,D=.15;float x=min(c.r,min(c.g,c.b)),o=x<.08?x-6.25*x*x:.04;c-=o;float p=max(c.r,max(c.g,c.b));if(p<S)return c;float d=1.-S,n=1.-d*d/(p+d-S);c*=n/p;float g=1.-1./(D*(p-n)+1.);return mix(c,vec3(n),g);}
float prof(vec2 q){float z=texture2D(tD,q).x*2.-1.;vec4 p=iP*vec4(q*2.-1.,z,1.);return -p.z/p.w;}
void main(){vec3 c=texture2D(tC,u).rgb;
if(ao>0.){float d0=prof(u),s=0.,w=0.;for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){vec2 q=u+vec2(i,j)*px*2.;float k=1./(1.+abs(prof(q)-d0)*6.);s+=texture2D(tA,q).r*k;w+=k;}float a=mix(1.,s/w,ao);c*=mix(omb,vec3(1.),a);}
if(flou>0.){float d=prof(u),k=clamp((abs(d-net)-larg)/(net*1.6+larg),0.,1.)*flou;c=mix(c,texture2D(tF,u).rgb/max(texture2D(tF,u).a,1e-5),smoothstep(0.,1.,k));}
c=neutre(c*1.02);float l=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(l),c,1.04);vec2 q=u-.5;c*=1.-dot(q,q)*.24;
c=mix(c*12.92,1.055*pow(max(c,0.),vec3(1./2.4))-.055,step(.0031308,c));float n=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453);gl_FragColor=vec4(c+(n-.5)/255.,1.);}`;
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
export class Rendu {
  constructor(R, scene, cam, w, h, haut) {
    Object.assign(this, { R, scene, cam, haut }); w = Math.max(2, w | 0); h = Math.max(2, h | 0); const H = THREE.HalfFloatType, o = { type: H, depthBuffer: false }, w2 = w >> 1, h2 = h >> 1; this.s = new THREE.WebGLRenderTarget(w, h, { type: H, samples: 4 }); this.s.depthTexture = new THREE.DepthTexture(w, h, THREE.UnsignedIntType);
    this.a = new THREE.WebGLRenderTarget(w2, h2, { depthBuffer: false }); this.f = [0, 1].map(() => new THREE.WebGLRenderTarget(w >> 2, h >> 2, o)); this.bloom = new UnrealBloomPass(new THREE.Vector2(w2, h2), .2, .5, .95); this.bloom.setSize(w2, h2); this.q = new FullScreenQuad(); this.flou = 0; this.net = 8; this.larg = 3;
    this.mA = sh(AO, { tD: v(this.s.depthTexture), P: v(cam.projectionMatrix), iP: v(cam.projectionMatrixInverse), res: v(new THREE.Vector2(w2, h2)) }); this.mB = sh(BL, { tD: v(this.s.depthTexture), iP: v(cam.projectionMatrixInverse), pre: v(0), net: v(8), larg: v(3), t: v(null), d: v(new THREE.Vector2()) }); this.mF = sh(FIN, { tC: v(this.s.texture), tA: v(this.a.texture), tF: v(this.f[1].texture), tD: v(this.s.depthTexture), iP: v(cam.projectionMatrixInverse), px: v(new THREE.Vector2(1 / w, 1 / h)), ao: v(0), flou: v(0), net: v(8), larg: v(3), omb: v(new THREE.Color(.2, .2, .34)) });
  }
  passe(m, t) { this.q.material = m; this.R.setRenderTarget(t); this.q.render(this.R); }
  render() {
    const R = this.R, t = R.toneMapping, ac = R.autoClear; R.toneMapping = THREE.NoToneMapping; R.setRenderTarget(this.s); R.clear(); R.render(this.scene, this.cam); const A = this.haut && !this.eco; if (A) this.passe(this.mA, this.a);
    if (this.flou > .01) { const [x, y] = this.f, d = this.mB.uniforms.d.value; const b = this.mB.uniforms; b.pre.value = 1; b.net.value = this.net; b.larg.value = this.larg; this.mB.uniforms.t.value = this.s.texture; d.set(1.3 / x.width, 0); this.passe(this.mB, x); b.pre.value = 0; this.mB.uniforms.t.value = x.texture; d.set(0, 1.3 / x.height); this.passe(this.mB, y); }
    if (this.bloom.strength > .01) this.bloom.render(R, null, this.s, 0, false); const U = this.mF.uniforms; U.ao.value = A ? .85 : 0; U.flou.value = this.flou; U.net.value = this.net; U.larg.value = this.larg; this.passe(this.mF, null); R.toneMapping = t; R.autoClear = ac;
  }
  dispose() { this.s.depthTexture.dispose(); for (const x of [this.s, this.a, ...this.f, this.bloom, this.mA, this.mB, this.mF, this.q]) x.dispose(); }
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
