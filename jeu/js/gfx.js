// Outils graphiques communs : textures dessinées, bruit, regroupement de géométries.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
export { THREE };
export const V3 = THREE.Vector3, PI = Math.PI;
export function rng(s) { return () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
export function canvas(w, h, f) { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); return c; }
export function tex(c, o = {}) { const t = new THREE.CanvasTexture(c); if (o.srgb !== false) t.colorSpace = THREE.SRGBColorSpace; if (o.rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...o.rep); } t.anisotropy = 8; return t; }
export function vnoise(seed = 1) { const r = rng(seed), P = new Float32Array(65536).map(() => r()); const g = (x, y) => P[((x & 255) << 8 | (y & 255))]; return (x, y) => { const X = Math.floor(x), Y = Math.floor(y); let u = x - X, v = y - Y; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); return (g(X, Y) * (1 - u) + g(X + 1, Y) * u) * (1 - v) + (g(X, Y + 1) * (1 - u) + g(X + 1, Y + 1) * u) * v; }; }
export function fbm(n, x, y, o = 4) { let a = .5, s = 0; for (let i = 0; i < o; i++) { s += a * n(x, y); x *= 2.03; y *= 2.03; a *= .5; } return s; }
/* grain : pose un bruit clair/foncé sur un canvas */
export function grain(q, w, h, k, seed = 3) { const d = q.getImageData(0, 0, w, h), r = rng(seed); for (let i = 0; i < d.data.length; i += 4) { const n = (r() - .5) * k; d.data[i] += n; d.data[i + 1] += n; d.data[i + 2] += n; } q.putImageData(d, 0, 0); }
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _c = new THREE.Color(), _p = new V3(), _s = new V3(), Y = new V3(0, 1, 0);
const PRIM = { box: () => new THREE.BoxGeometry(1, 1, 1), sph: () => new THREE.SphereGeometry(1, 14, 10), ico: () => { const g = new THREE.SphereGeometry(1, 12, 9), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), k = 1 + Math.sin(x * 5 + y * 3) * Math.sin(z * 5 + y * 4) * .09; P.setXYZ(i, x * k, y * k, z * k); } g.computeVertexNormals(); return g; }, cyl: () => new THREE.CylinderGeometry(1, 1, 1, 18), cone: () => new THREE.ConeGeometry(1, 1, 18) };
const cache = {};
/* accumule des formes colorées par matériau, puis les fusionne */
export class Batch {
  constructor() { this.m = new Map(); }
  add(mat, g, o = {}) {
    let geo = g.clone(); if (geo.index) geo = geo.toNonIndexed(); const s = o.s === undefined ? [1, 1, 1] : typeof o.s === 'number' ? [o.s, o.s, o.s] : o.s; _e.set(...(o.r || [0, 0, 0])); _q.setFromEuler(_e); if (o.q) _q.copy(o.q); _m.compose(_p.set(...(o.p || [0, 0, 0])), _q, _s.set(...s)); geo.applyMatrix4(_m);
    for (const k of Object.keys(geo.attributes)) if (!['position', 'normal', 'uv'].includes(k)) geo.deleteAttribute(k); const n = geo.attributes.position.count, a = new Float32Array(n * 3); _c.set(o.c || '#ffffff'); const c2 = o.c2 ? new THREE.Color(o.c2) : null, P = geo.attributes.position; let lo = 1e9, hi = -1e9; if (c2) for (let i = 0; i < n; i++) { const y = P.getY(i); lo = Math.min(lo, y); hi = Math.max(hi, y); }
    for (let i = 0; i < n; i++) { let R = _c.r, G = _c.g, B = _c.b; if (c2) { const k = (P.getY(i) - lo) / (hi - lo || 1); R += (c2.r - R) * k; G += (c2.g - G) * k; B += (c2.b - B) * k; } a[i * 3] = R; a[i * 3 + 1] = G; a[i * 3 + 2] = B; }
    geo.setAttribute('color', new THREE.BufferAttribute(a, 3)); if (!this.m.has(mat)) this.m.set(mat, []); this.m.get(mat).push(geo); return this;
  }
  prim(k, mat, o) { return this.add(mat, cache[k] || (cache[k] = PRIM[k]()), o); }
  box(mat, x, y, z, w, h, d, c, r, c2) { return this.prim('box', mat, { p: [x, y, z], s: [w, h, d], c, r, c2 }); }
  cyl(mat, x, y, z, R, h, c, r) { return this.prim('cyl', mat, { p: [x, y, z], s: [R, h, R], c, r }); }
  sph(mat, x, y, z, R, c) { return this.prim('sph', mat, { p: [x, y, z], s: R, c }); }
  rod(mat, a, b, R, c) { const A = new V3(...a), B = new V3(...b), d = B.clone().sub(A), l = d.length(); return this.prim('cyl', mat, { p: A.add(B).multiplyScalar(.5).toArray(), s: [R, l, R], c, q: new THREE.Quaternion().setFromUnitVectors(Y, d.normalize()) }); }
  build(o = {}) { const G = new THREE.Group(); for (const [mat, l] of this.m) { const g = mergeGeometries(l); l.forEach(x => x.dispose()); const m = new THREE.Mesh(g, mat); m.castShadow = o.cast !== false && !mat.transparent; m.receiveShadow = o.recv !== false; G.add(m); } this.m.clear(); return G; }
}
export const std = o => new THREE.MeshStandardMaterial({ roughness: .7, ...o });
export const MAT = {
  mat: std({ vertexColors: true, roughness: .85 }), satin: std({ vertexColors: true, roughness: .45 }), metal: std({ vertexColors: true, roughness: .3, metalness: .85 }), gloss: std({ vertexColors: true, roughness: .16, metalness: .05 }),
  flat: std({ vertexColors: true, roughness: .95 }), lum: new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }),
};
export function inst(geo, mat, list, o = {}) { const m = new THREE.InstancedMesh(geo, mat, list.length); list.forEach((t, i) => { _e.set(...(t.r || [0, 0, 0])); m.setMatrixAt(i, _m.compose(_p.set(...t.p), _q.setFromEuler(_e), typeof t.s === 'number' ? _s.set(t.s, t.s, t.s) : _s.set(...(t.s || [1, 1, 1])))); if (t.c) m.setColorAt(i, _c.set(t.c)); }); m.castShadow = !!o.cast; m.receiveShadow = !!o.recv; m.frustumCulled = false; return m; }
export function dispose(G) { G.traverse(o => { if (o.geometry) o.geometry.dispose(); const l = o.material ? Array.isArray(o.material) ? o.material : [o.material] : []; for (const m of l) if (!Object.values(MAT).includes(m)) { for (const k in m) if (m[k] && m[k].isTexture) m[k].dispose(); m.dispose(); } }); G.parent && G.parent.remove(G); }
