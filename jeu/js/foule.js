// Public : spectateurs assis, animés par la carte graphique (applaudissements, ola, sauts), aux couleurs des équipes.
import { THREE, V3, PI, std, canvas, tex } from './gfx.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { meche } from './sculpt.js';
/* parties : 0 haut, 1 peau, 2 cheveux ou casquette, 3 pantalon, 4 chaussures, 5 écharpe, 6 cheveux longs, 7 visière, 8 œil, 9 bouche */
const cache = {};
function corps(n) {
  if (cache[n]) return cache[n]; const L = [], hi = n > 8, lo = n < 8, add = (g, part, bras = 0, p = [0, 0, 0], s = [1, 1, 1], r = [0, 0, 0]) => { if (g.index) g = g.toNonIndexed(); g.applyMatrix4(new THREE.Matrix4().compose(new V3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), new V3(...s))); const k = g.attributes.position.count; for (const a of Object.keys(g.attributes)) if (!['position', 'normal'].includes(a)) g.deleteAttribute(a); g.setAttribute('part', new THREE.BufferAttribute(new Float32Array(k * 2).map((_, i) => i & 1 ? bras : part), 2)); L.push(g); };
  const lat = (p, k = n) => { const g = new THREE.LatheGeometry(p.map(q => new THREE.Vector2(q[0], q[1])), k); return g; }, m = lo ? 3 : Math.max(4, n >> 1) + (hi ? 2 : 0), sg = hi ? 5 : lo ? 1 : 2, sm = (g, ...x) => lo || add(g, ...x);
  add(lat(lo ? [[.15, .0], [.155, .22], [.178, .42], [.05, .62]] : [[.001, -.02], [.15, .0], [.165, .1], [.152, .24], [.178, .4], [.165, .5], [.095, .565], [.05, .585]]), 0, 0, [0, 0, 0], [1.1, 1, .74]); sm(lat([[.052, .56], [.046, .68]], m), 1);
  const he = new THREE.SphereGeometry(.112, n, hi ? 12 : lo ? 4 : 6), P = he.attributes.position; for (let i = 0; i < P.count; i++) { const y = P.getY(i); if (y < 0) { P.setX(i, P.getX(i) * (1 + y * 2.2)); P.setY(i, y * 1.16); } } he.computeVertexNormals(); add(he, 1, 0, [0, .755, .006]);
  add(new THREE.SphereGeometry(.121, n, hi ? 8 : 4, 0, PI * 2, 0, PI * .54), 2, 0, [0, .772, -.008], [1.02, 1.04, 1.04], [-.38, 0, 0]); add(lat([[.1, .1], [.128, .03], [.13, -.08], [.1, -.14]], m + 2), 6, 0, [0, .72, -.035], [1, 1, .74]); add(new THREE.SphereGeometry(.1, m + 1, 3, 0, PI * 2, 0, PI / 2), 7, 0, [0, .795, .09], [.92, .16, 1.1], [.12, 0, 0]);
  if (!lo) add(new THREE.TorusGeometry(.078, .03, hi ? 7 : 4, n), 5, 0, [0, .585, .004], [1.08, 1, .9], [PI / 2, 0, 0]); add(new THREE.BoxGeometry(.065, .24, .022), 5, 0, [.055, .46, .137], [1, 1, 1], [-.08, 0, .06]);
  for (const s of [-1, 1]) {
    add(meche([[s * .165, .5, 0], [s * .215, .36, .02], [s * .222, .25, .06]], [.066, .056, .046], sg, m), 0, s); add(meche([[s * .222, .26, .055], [s * .2, .21, .16], [s * .165, .19, .26]], [.04, .035, .027], sg, m), 1, s); sm(new THREE.SphereGeometry(.038, m, 4), 1, s, [s * .16, .185, .29], [.9, .7, 1.35]);
    add(meche([[s * .085, .06, .02], [s * .105, .085, .24], [s * .11, .06, .42]], [.088, .078, .062], sg, m), 3); add(meche([[s * .11, .08, .4], [s * .112, -.1, .43], [s * .112, -.34, .41]], [.064, .054, .044], sg, m), 3); sm(new THREE.SphereGeometry(.052, m, 4), 4, 0, [s * .112, -.37, .455], [.85, .72, 1.75]);
    if (hi) { add(new THREE.SphereGeometry(.0135, 6, 5), 8, 0, [s * .04, .765, .105]); add(new THREE.SphereGeometry(.024, 6, 5), 1, 0, [s * .112, .748, .0], [.45, 1, .8]); }
  }
  if (hi) { add(new THREE.SphereGeometry(.017, 6, 5), 1, 0, [0, .742, .118], [.8, 1, .9]); add(new THREE.SphereGeometry(.026, 8, 4), 9, 0, [0, .702, .096], [1, .32, .5]); } return cache[n] = mergeGeometries(L);
}
let matP = null; const U = { t: { value: 0 }, joie: { value: 0 } };
function matiere() {
  if (matP) return matP; const m = matP = std({ roughness: .82 }); m.onBeforeCompile = s => { s.uniforms.uT = U.t; s.uniforms.uJ = U.joie;
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
attribute vec2 part;attribute vec3 iH,iP,iC;attribute vec4 iV;uniform float uT,uJ;varying vec3 vK;
float gLev;mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}`)
      .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
float sd=iV.x*6.283,ola=pow(max(0.,sin(uT*.55-(instanceMatrix[3].x-instanceMatrix[3].z)*.085)),26.);float act=smoothstep(.0,.25,uJ);float clap=step(.55,fract(iV.x*7.3))*step(.45,sin(uT*.31+sd));
gLev=max(act*(.75+.25*sin(uT*7.+sd))*step(.12,fract(iV.x*3.7)),ola);float an=-gLev*2.35-clap*(1.-gLev)*(.55+.12*sin(uT*13.+sd));
if(part.y!=0.){objectNormal.yz=rot(-an)*objectNormal.yz;}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
int pt=int(part.x+.5);if(part.y!=0.){vec3 c=vec3(part.y*.165,.5,0.);transformed-=c;transformed.yz=rot(-an)*transformed.yz;transformed.x+=-part.y*clap*(1.-gLev)*(.06+.06*sin(uT*13.+sd))*smoothstep(.1,.4,length(transformed));transformed+=c;}
if((pt==5&&iV.z<.5)||(pt==6&&iV.y!=1.)||(pt==7&&iV.y!=2.))transformed=vec3(0.,.4,0.);
if(pt==3||pt==4)transformed.y*=1.+gLev*.0;else{float w=sin(uT*(1.1+iV.x)+sd)*.03;transformed.x+=transformed.y*w;transformed.z+=transformed.y*(.06*sin(uT*.7+sd*2.)-gLev*.05);}
transformed*=iV.w;transformed.y+=abs(sin(uT*7.5+sd))*.24*act*step(.2,fract(iV.x*5.1))+ola*.2;
vec3 pa=fract(iV.x*9.7)<.5?vec3(.045,.075,.17):fract(iV.x*9.7)<.75?vec3(.05,.05,.055):vec3(.3,.24,.16);
vK=pt==0?iH:pt==1?iP:(pt==2||pt==6)?(iV.y==2.&&pt==2?iH*.8:iC):pt==3?pa:pt==4?vec3(.75):pt==5?(fract(position.x*22.+position.y*13.)<.5?iH*.75:vec3(.85)):pt==7?iH*.65:pt==8?vec3(.015):vec3(.22,.03,.03);
vK*=mix(.55,1.,smoothstep(-.35,.45,position.y))*mix(.72,1.,smoothstep(-.12,.1,position.z+position.y*.1));`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vK;').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb*=vK;');
  }; m.customProgramCacheKey = () => 'foule'; return m;
}
const PE = ['#e2ac84', '#c98e63', '#93593a', '#5d3a26', '#d9a077'], CH = ['#1c1512', '#3d2718', '#7a5026', '#cfae62', '#14110f', '#9a9a9a', '#a4502a'], HA = ['#b8c0c8', '#2b3a55', '#f0eee6', '#5f7f63', '#8a4a40', '#33363f', '#c9a25a', '#4a6f94', '#7a6a8a', '#d5d8dc'];
export function foule(G, seats, r, q = 2) {
  if (!seats.length) return null; const N = seats.length, m = matiere(), L = seats.map(s => ({ s, sup: r() < .62, v: r(), k: .94 + r() * .16, col: HA[r() * HA.length | 0], pe: PE[r() * PE.length | 0], ch: CH[r() * CH.length | 0], co: r(), pres: hyp(s) })); L.sort((a, b) => a.pres - b.pres); const nh = q > 1 ? Math.min(N, 54) : q ? Math.min(N, 20) : 0, nm = q > 1 ? nh + 420 : nh, lots = [[L.slice(0, nh), 14], [L.slice(nh, nm), 8], [L.slice(nm), q ? 6 : 5]].filter(x => x[0].length), M = [], c = new THREE.Color(), o = new THREE.Object3D();
  for (const [l, n] of lots) { const g = new THREE.InstancedBufferGeometry(), b = corps(n); for (const k of ['position', 'normal', 'part']) g.setAttribute(k, b.attributes[k].clone()); const at = {}; for (const [k, d] of [['iH', 3], ['iP', 3], ['iC', 3], ['iV', 4]]) g.setAttribute(k, at[k] = new THREE.InstancedBufferAttribute(new Float32Array(l.length * d), d)); const i = new THREE.InstancedMesh(g, m, l.length); l.forEach((p, j) => { o.position.set(p.s[0], p.s[1], p.s[2]); o.rotation.set(0, p.s[3] + (p.v - .5) * .35, 0); o.updateMatrix(); i.setMatrixAt(j, o.matrix); at.iP.setXYZ(j, ...c.set(p.pe).toArray()); at.iC.setXYZ(j, ...c.set(p.ch).toArray()); at.iV.setXYZW(j, p.v, p.co < .34 ? 1 : p.co < .55 ? 2 : 0, p.sup && p.v < .6 ? 1 : 0, p.k); }); i.computeBoundingSphere(); i.boundingSphere.radius += 2; G.add(i); M.push([l, at]); }
  /* grands drapeaux au milieu des supporters */
  const D = []; if (q) for (let k = Math.min(9, N / 45 | 0); k > 0; k--) { const p = L[(r() * N * .8) | 0], g = new THREE.PlaneGeometry(1.5, 1, 12, 5); g.translate(.75, 1.55, 0); const f = new THREE.Group(), e = { ph: r() * 6, m: std({ side: 2, roughness: .8 }) }; e.m.onBeforeCompile = s => { s.uniforms.uT = U.t; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT;').replace('#include <begin_vertex>', `#include <begin_vertex>\ntransformed.z+=sin(position.x*4.5-uT*7.+${e.ph.toFixed(2)})*.13*position.x;transformed.y+=sin(position.x*3.-uT*5.)*.05*position.x;`); }; e.m.customProgramCacheKey = () => 'drap' + e.ph.toFixed(2); f.add(new THREE.Mesh(g, e.m)); const h = new THREE.Mesh(new THREE.CylinderGeometry(.014, .014, 1.75, 6), std({ color: '#d9dde2', roughness: .4 })); h.position.y = 1.2; f.add(h); f.position.set(p.s[0], p.s[1] + .1, p.s[2]); f.userData.ry = p.s[3]; e.g = f; e.x = p.s[0]; G.add(f); D.push(e); }
  const F = { joie: 0, tick(t, dt) { F.joie = Math.max(0, F.joie - dt * .4); U.t.value = t; U.joie.value = F.joie; for (const d of D) d.g.rotation.set(0, d.g.userData.ry, Math.sin(t * (F.joie > 0 ? 3.4 : 1.6) + d.ph) * (F.joie > 0 ? .5 : .26)); },
    /* e : les deux équipes ; à gauche les supporters de la première, à droite ceux de la seconde */
    equipes(e) { for (const [l, at] of M) { l.forEach((p, j) => { const x = p.s[0] + (p.v - .5) * 6, q = e[x < 0 ? 0 : 1]; c.set(p.sup ? (p.co < .72 ? q.a : q.b) : p.col); if (!p.sup || c.r + c.g + c.b > 2.4) c.multiplyScalar(.85); at.iH.setXYZ(j, c.r, c.g, c.b); }); at.iH.needsUpdate = true; } for (const d of D) { const q = e[d.x < 0 ? 0 : 1]; if (d.m.map) d.m.map.dispose(); d.m.map = tex(canvas(192, 128, (k, w, h) => { k.fillStyle = q.a; k.fillRect(0, 0, w, h); k.fillStyle = q.b; if (d.ph < 2) k.fillRect(0, h / 3, w, h / 3); else if (d.ph < 4) { k.beginPath(); k.arc(w / 2, h / 2, h * .3, 0, 7); k.fill(); } else { k.fillRect(0, 0, w / 2, h / 2); k.fillRect(w / 2, h / 2, w / 2, h / 2); } })); d.m.needsUpdate = true; } } };
  F.equipes([{ a: '#e4412e', b: '#ffd23f' }, { a: '#1769c4', b: '#e9f4ff' }]); return F;
}
const hyp = s => Math.hypot(s[0] * .55, s[2]) + s[1] * 2; void PI;
export const poids = n => corps(n).attributes.position.count / 3;
