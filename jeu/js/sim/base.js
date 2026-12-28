// Base commune à tous les sports : joueurs, ballon, coups spéciaux, objets, entrées des humains.
// Repère : x dans la longueur (l'équipe 0 attaque vers +x), z dans la largeur, y vers le haut.
import { G, solDe, SPORTS, BALLONS, SURFACES, LIEUX, JOUEURS, NIVEAUX, SPECIAUX } from '../sports.js';
export const DT = 1 / 60;
export const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), lerp = (a, b, k) => a + (b - a) * k, hyp = Math.hypot, sgn = Math.sign, abs = Math.abs, rnd = Math.random, PI = Math.PI;
export const pick = a => a[rnd() * a.length | 0];
const OBJ = ['turbo', 'gel', 'banane', 'bombe', 'geant', 'mini', 'aimant', 'bulle', 'gant'];
export const nouvelleEntree = () => ({ mx: 0, mz: 0, sprint: false, held: {}, press: [], rel: [] });

export class Base {
  /* o : {sport, n, lieu, surf, ballon, taille, temps|pts, speciaux, objets, murs, vitesse, entrainement, niv:[n0,n1], J:[[{char}...],[...]], H:[{team, slot, lock, nom}]} */
  constructor(o) {
    this.o = o; const S = this.S = SPORTS[o.sport]; this.sport = o.sport; this.t = 0; this.ev = []; this.sc = [0, 0]; this.gauge = [0, 0]; this.fini = false; this.gagnant = -1; this.phase = 'debut'; this.pt = 0; this.msg = '';
    const sf = solDe(o.sport, o.lieu, o.surf); this.surfId = sf; this.surf = SURFACES[sf]; const B = this.bal = BALLONS[o.ballon] || BALLONS.officiel, L = LIEUX[o.lieu] || LIEUX.stade;
    this.gr = G * L.g; this.r = o.ballon === 'officiel' ? S.br : Math.min(B.r, S.br * 2.4); this.gb = this.gr * B.g * (S.poss === 'disque' ? .4 : 1); this.kd = B.d + (S.poss === 'disque' ? .05 : .02); this.eb = clamp(this.surf.e + B.e, .05, .94);
    this.HL = (S.L ? S.L[o.taille ?? 1] : 60) / 2; this.HW = (S.W ? S.W[o.taille ?? 1] : 60) / 2; this.murs = !!(o.murs || S.murs);
    this.b = { x: 0, y: this.r, z: 0, vx: 0, vy: 0, vz: 0, h: -1, id: 0, t: 0, T: 1, last: 0, lp: -1, to: -1, shot: 0, fx: null, vif: false, ox: 0, oy: 0, oz: 0, bn: 0 };
    this.P = []; for (const t of [0, 1]) for (let k = 0; k < o.n; k++) { const j = o.J[t][k % o.J[t].length], c = JOUEURS.find(x => x.id === j.char) || JOUEURS[0]; this.P.push({ i: this.P.length, team: t, k, c, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, yaw: t ? -PI / 2 : PI / 2, gk: !!S.gk && k === 0, st: 0, act: null, cool: 0, en: 1, fx: {}, wx: 0, wz: 0, wr: false, h: -1, tried: -1, ai: { t: rnd() * .3, n: rnd() * 6, dx: 0, dz: 0 }, off: false, pr: false, slow: 0, arm: null }); }
    this.H = o.H.map((h, i) => ({ i, team: h.team, p: -1, lock: !!h.lock, slot: h.slot || 0, inp: nouvelleEntree(), ch: 0, chK: null, it: null, vr: !!h.vr }));
    this.niv = [0, 1].map(t => NIVEAUX[clamp(o.niv[t] | 0, 0, 3)]); this.items = []; this.box = []; this.boxT = 4; this.itAI = [null, null]; this.itT = [0, 0]; this.lent = [0, 0];
    for (const h of this.H) { const L = this.P.filter(p => p.team === h.team && !p.gk && p.h < 0); this.prend(h, (L[0]).i); } this.init();
    if (this.o.objets) this.boites(true);
  }
  init() { } rules() { } brain() { } bouton() { }
  e(k, o = {}) { this.ev.push({ k, ...o }); }
  dir(t) { return t ? -1 : 1; } team(t) { return this.P.filter(p => p.team === t && !p.off); } adv(p) { return this.P.filter(q => q.team !== p.team && !q.off); }
  d(a, b) { return hyp(a.x - b.x, a.z - b.z); }
  prend(h, i) { if (h.p === i) return; if (h.p >= 0) { const q = this.P[h.p]; q.h = -1; q.wr = false; } h.p = i; this.P[i].h = h.i; h.ch = 0; h.chK = null; }
  hum(p) { return p.h >= 0 ? this.H[p.h] : null; }
  jauge(t, v) { if (this.o.speciaux) { const a = this.gauge[t]; this.gauge[t] = clamp(a + v, 0, 1); if (a < 1 && this.gauge[t] >= 1) this.e('plein', { team: t }); } }
  vmax(p) { return (4.5 + p.c.v * .26) * this.surf.v * (p.fx.turbo ? 1.55 : 1) * (p.fx.geant ? .95 : 1) * (p.fx.mini ? .7 : 1) * (this.lent[p.team] > 0 ? .45 : 1) * (p.h < 0 ? this.niv[p.team].v : 1); }

  step() {
    const dt = DT; this.t += dt; this.pt += dt; for (const t of [0, 1]) this.lent[t] = Math.max(0, this.lent[t] - dt);
    for (const p of this.P) { p.st = Math.max(0, p.st - dt); p.cool = Math.max(0, p.cool - dt); p.slow = Math.max(0, p.slow - dt); for (const k in p.fx) if ((p.fx[k] -= dt) <= 0) delete p.fx[k]; if (p.act) { p.act.t += dt; if (p.act.t >= p.act.T) p.act = null; } if (p.arm && (p.arm.t -= dt) <= 0) p.arm = null; }
    this.brain(dt); for (const h of this.H) if (h.p >= 0) this.humain(h, dt); for (const p of this.P) if (!p.off) this.bouge(p, dt); this.pousse(); this.ballon(dt); if (this.o.objets) this.objets(dt); this.rules(dt);
  }
  /* ---------- déplacements ---------- */
  bouge(p, dt) {
    const a = p.act; let wx = p.wx, wz = p.wz, l = hyp(wx, wz); if (l > 1) { wx /= l; wz /= l; l = 1; } let v = this.vmax(p), acc = (p.y > .02 ? 5 : 26) * this.surf.a;
    const spr = p.wr && p.en > .02 && l > .5; if (spr) { v *= 1.3; p.en = Math.max(0, p.en - dt * .2); } else p.en = Math.min(1, p.en + dt * (l < .3 ? .3 : .13)); p.spr = spr;
    if (this.b.h === p.i) v *= p.porte || .93; if (p.st > 0 || (a && a.fige)) { wx = wz = 0; if (p.st > 0) acc = 9 * this.surf.a; } let tx = wx * v, tz = wz * v;
    if (a && a.v) { const k = a.t < (a.Tv || a.T) ? 1 : .1; tx = a.dx * a.v * k; tz = a.dz * a.v * k; acc = 90; }
    let dx = tx - p.vx, dz = tz - p.vz; const d = hyp(dx, dz), m = acc * dt; if (d > m) { dx *= m / d; dz *= m / d; } p.vx += dx; p.vz += dz; p.x += p.vx * dt; p.z += p.vz * dt;
    if (p.y > 0 || p.vy > 0) { p.vy -= this.gr * 1.25 * dt; p.y += p.vy * dt; if (p.y <= 0) { p.y = 0; p.vy = 0; } }
    if (a && a.yaw !== undefined) p.yaw = this.tourne(p.yaw, a.yaw, dt * 22); else if (p.st <= 0) { const s = hyp(p.vx, p.vz); let y = null; if (p.face !== undefined && p.face !== null) y = p.face; else if (s > .5) y = Math.atan2(p.vx, p.vz); if (y !== null) p.yaw = this.tourne(p.yaw, y, dt * 11); }
    this.borne(p);
  }
  tourne(a, b, m) { let d = b - a; d = Math.atan2(Math.sin(d), Math.cos(d)); return a + clamp(d, -m, m); }
  borne(p) { const k = this.murs ? -.35 : 2.6; p.x = clamp(p.x, -this.HL - k, this.HL + k); p.z = clamp(p.z, -this.HW - k, this.HW + k); }
  pousse() { const P = this.P; for (let i = 0; i < P.length; i++) { const a = P[i]; if (a.off) continue; for (let j = i + 1; j < P.length; j++) { const c = P[j]; if (c.off || abs(a.y - c.y) > 1.2) continue; const dx = c.x - a.x, dz = c.z - a.z, R = .36 * ((a.fx.geant ? 1.9 : 1) + (c.fx.geant ? 1.9 : 1)), d = hyp(dx, dz); if (d < R && d > 1e-4) { const k = (R - d) / d / 2, ga = a.fx.geant && !c.fx.geant, gc = c.fx.geant && !a.fx.geant; if (a.team !== c.team) { if (ga) this.tombe(c, dx / d, dz / d); if (gc) this.tombe(a, -dx / d, -dz / d); } a.x -= dx * k; a.z -= dz * k; c.x += dx * k; c.z += dz * k; } } } }
  saute(p, k = 1) { if (p.y > .01 || p.st > 0) return false; p.vy = Math.sqrt(2 * this.gr * 1.25 * (.52 + p.c.d * .06) * k * (this.gr < 7 ? .75 : 1)); p.y = .001; this.e('saut', { p: p.i }); return true; }
  agit(p, k, T, o = {}) { p.act = { k, t: 0, T, ...o }; return p.act; }
  libre(p) { return p.st <= 0 && !p.off && (!p.act || !p.act.occ); }
  tombe(p, dx = 0, dz = 0, T = 1.15) { if (p.fx.bulle || p.st > 0 || p.off) return false; p.st = T; this.agit(p, 'chute', T, { occ: 1 }); p.vx = dx * 5; p.vz = dz * 5; if (this.b.h === p.i) this.lache(p, dx * 2.5 + (rnd() - .5) * 3, 2.4, dz * 2.5 + (rnd() - .5) * 3); this.e('chute', { p: p.i, x: p.x, z: p.z }); return true; }
  gele(p, T = 1.6) { if (p.fx.bulle || p.off) return false; p.st = T; p.act = null; this.agit(p, 'gel', T, { occ: 1 }); if (this.b.h === p.i) this.lache(p, 0, 1.5, 0); this.e('gel', { p: p.i, x: p.x, z: p.z }); return true; }
  /* ---------- ballon ---------- */
  main(p) { // position du ballon tenu
    const s = Math.sin(p.yaw), c = Math.cos(p.yaw), k = p.c.t * (p.fx.geant ? 1.8 : p.fx.mini ? .6 : 1), a = p.act, v = hyp(p.vx, p.vz); let f = .3, l = -.22, y = 1.05 * k; const q = this.S.poss;
    if (p.gk || this.b.deux) { f = .32; l = 0; y = 1.12 * k; } else if (q === 'pied') { const ph = this.t * (7 + v); f = .42 + Math.max(0, Math.sin(ph)) * Math.min(.42, v * .07); l = -.08 + Math.sin(ph * .5) * .1; y = this.r; } else if (q === 'crosse') { f = .72; l = -.28 + Math.sin(this.t * 9) * .3 * Math.min(1, v / 3); y = this.r * .6; } else if (q === 'bras') { f = .12; l = -.27; y = 1.12 * k; }
    else if (q === 'main') { if (a && a.arme || p.y > .02) { f = .18; l = -.2; y = 1.95 * k; } else if (this.dribble && !p.stop) { const ph = this.t * 8.5; f = .38; l = -.34; y = lerp(this.r, .98 * k, abs(Math.cos(ph))); } } else if (q === 'disque') { f = .25; l = -.38; y = 1.1 * k; }
    if (a && a.arme && q !== 'main' && q !== 'pied' && q !== 'crosse') { f = -.15; l = -.4; y = 1.5 * k; } if (a && a.dunk) { f = .3; l = -.05; y = 2.35 * k; }
    return [p.x + s * f + c * l, p.y + y, p.z + c * f - s * l];
  }
  tient(p) { const b = this.b; b.h = p.i; b.last = p.team; b.lp = p.i; b.to = -1; b.shot = 0; b.vif = false; b.fx = null; b.ox = b.oy = b.oz = 0; b.deux = false; b.t = 0; b.vx = b.vy = b.vz = 0; p.arm && (p.arm.t = Math.max(p.arm.t, .12)); this.possede(p); for (const h of this.H) if (h.team === p.team && !h.lock && h.p !== p.i && p.h < 0 && (!p.gk || this.prendGk) && this.suit(h, p)) this.prend(h, p.i); }
  possede() { } prendGk = true;
  suit(h, p) { const L = this.H.filter(x => x.team === p.team && !x.lock); if (L.length < 2) return true; return L.reduce((m, x) => { const a = this.d(this.P[x.p], p), b = this.d(this.P[m.p], p); return a < b ? x : m; }) === h; }
  lache(p, vx, vy, vz) { const b = this.b, m = b.h >= 0 ? this.main(p) : [b.x, b.y, b.z]; b.x = m[0]; b.y = Math.max(this.r, m[1]); b.z = m[2]; b.h = -1; b.vx = vx; b.vy = vy; b.vz = vz; b.id++; b.t = 0; b.T = 9; b.to = -1; b.shot = 0; b.bn = 0; b.vif = false; b.lp = p.i; b.last = p.team; b.fx = null; b.ox = b.oy = b.oz = 0; p.cool = .35; p.tried = b.id; }
  /* vitesse initiale pour atteindre (tx,ty,tz) en T secondes, frein de l'air compris */
  vise(tx, ty, tz, T) { const b = this.b, k = this.kd, q = (1 - Math.exp(-k * T)) / k, g = this.gb; return [(tx - b.x) / q, ((ty - b.y) + g * T / k) / q - g / k, (tz - b.z) / q]; }
  envoie(p, tx, ty, tz, T, o = {}) { const m = this.b.h >= 0 ? this.main(p) : null, b = this.b; if (m) { b.x = m[0]; b.y = Math.max(this.r, m[1]); b.z = m[2]; } if (o.y !== undefined) b.y = o.y; const v = this.vise(tx, ty, tz, T); this.lache2(p, ...v); b.T = T; Object.assign(b, { tx, ty, tz }, o.b || {}); if (o.fx) this.effet(p, o.fx, T); return v; }
  lache2(p, vx, vy, vz) { const b = this.b, x = b.x, y = b.y, z = b.z; b.h = -1; this.lache(p, vx, vy, vz); b.x = x; b.y = y; b.z = z; }
  effet(p, k, T) { this.b.fx = { k, t: 0, T, team: p.team, s: rnd() < .5 ? -1 : 1 }; this.gauge[p.team] = 0; this.e('special', { p: p.i, sp: k }); if (k === 'sablier') this.lent[1 - p.team] = 2.6; }
  rase(p, tx, tz, va = 5) { // passe au sol : vitesse pour arriver à va
    const b = this.b, m = this.main(p); b.x = m[0]; b.y = this.r; b.z = m[2]; const dx = tx - b.x, dz = tz - b.z, d = hyp(dx, dz) || .01, v = Math.min(26, Math.sqrt(va * va + 2 * (this.surf.f + 1.2) * d)); this.lache2(p, dx / d * v, 0, dz / d * v); b.T = 2 * d / (v + va); b.sol = true;
  }
  ballon(dt) {
    const b = this.b; b.t += dt; if (b.h >= 0) { const p = this.P[b.h], m = this.main(p); b.vx = (m[0] - b.x) / dt; b.vy = 0; b.vz = (m[2] - b.z) / dt; b.x = m[0]; b.y = m[1]; b.z = m[2]; if (hyp(b.vx, b.vz) > 14) { b.vx = p.vx; b.vz = p.vz; } this.tenu(p, dt); return; } if (this.fige) return;
    const F = b.fx; let n = 1; if (F) { F.t += dt; const s = clamp(F.t / F.T, 0, 1), dl = hyp(b.vx, b.vz) || 1, nx = -b.vz / dl, nz = b.vx / dl; let o = 0, oy = 0; if (F.k === 'serpent') o = Math.sin(s * PI * 4) * 1.1 * Math.sin(s * PI); if (F.k === 'tornade') o = Math.sin(s * PI) * 3.6 * F.s; if (F.k === 'enclume') oy = Math.sin(s * PI) ** .7 * 4.2; if (F.k === 'eclair') { F.p = F.p || 0; if (s > .4 && F.p < .32) { F.p += dt; F.t -= dt; n = 0; } else if (F.p >= .32) n = 2; } b.ox = nx * o; b.oz = nz * o; b.oy = oy; if (F.k === 'glace') for (const q of this.P) if (q.team !== F.team && !q.off && q.st <= 0 && hyp(q.x - b.x, q.z - b.z) < 2.1 && !q.gk) this.gele(q, 1.3); if (F.k === 'comete' || F.k === 'geant') for (const q of this.P) if (q.team !== F.team && !q.off && q.st <= 0 && !q.gk && hyp(q.x - b.x - b.ox, q.z - b.z - b.oz) < (F.k === 'geant' ? 1.3 : .7) && b.y < 2.6) this.tombe(q, b.vx / dl, b.vz / dl); if (F.t > F.T + .05 || b.bn > 0) { b.fx = null; b.ox = b.oy = b.oz = 0; } if (F.k === 'eclair' && n === 2) F.t += dt; }
    for (let i = 0; i < n; i++) this.vol(dt); this.contacts(dt);
  }
  tenu() { } contacts() { } mur() { }
  vol(dt) {
    const b = this.b, k = Math.exp(-this.kd * dt); if (b.y > this.r + .005 || b.vy > 0) { b.vy -= this.gb * dt; b.vx *= k; b.vz *= k; b.vy *= k; } b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt;
    if (b.y < this.r) {
      b.y = this.r; const v = -b.vy; if (v > .9) { b.vy = v * this.eb; const q = .72 + .2 * this.surf.v * .9; b.vx *= q; b.vz *= q; if (this.bal.ov && v > 2) { const a = (rnd() - .5) * 1.5 * this.bal.ov, c = Math.cos(a), s = Math.sin(a), x = b.vx; b.vx = x * c - b.vz * s; b.vz = x * s + b.vz * c; b.vy *= .6 + rnd() * .8; } this.e('sol', { x: b.x, z: b.z, s: v }); } else b.vy = 0; b.bn++; this.rebond && this.rebond();
    }
    if (b.y <= this.r + .01 && b.vy === 0) { const s = hyp(b.vx, b.vz), f = (this.surf.f + (this.bal.ov ? 1 : 0) + s * .05) * dt; if (s > f) { b.vx -= b.vx / s * f; b.vz -= b.vz / s * f; } else b.vx = b.vz = 0; }
    this.mur();
  }
  rebondMurs(X, Z, e = .7) { const b = this.b, r = this.r; if (abs(b.x) > X - r && b.x * b.vx > 0) { b.x = sgn(b.x) * (X - r); this.e('mur', { s: abs(b.vx) }); b.vx *= -e; b.shot = 0; b.fx = null; b.ox = b.oy = b.oz = 0; } if (abs(b.z) > Z - r && b.z * b.vz > 0) { b.z = sgn(b.z) * (Z - r); this.e('mur', { s: abs(b.vz) }); b.vz *= -e; b.fx = null; b.ox = b.oy = b.oz = 0; } }
  /* trajectoire à venir : liste de points tous les 0,08 s */
  futur() { const b = this.b; if (this._f && this._f.id === b.id && this.t - this._f.t0 < .15 && !this._f.d) return this._f.L; const s = { x: b.x, y: b.y, z: b.z, vx: b.vx, vy: b.vy, vz: b.vz }, L = [{ t: 0, x: s.x, y: s.y, z: s.z }], h = .04, k = Math.exp(-this.kd * h); for (let i = 1; i < 90; i++) { if (s.y > this.r + .01 || s.vy > 0) { s.vy -= this.gb * h; s.vx *= k; s.vz *= k; } s.x += s.vx * h; s.y += s.vy * h; s.z += s.vz * h; if (s.y < this.r) { s.y = this.r; if (s.vy < -.9) { s.vy *= -this.eb; s.vx *= .88; s.vz *= .88; } else s.vy = 0; } if (s.y <= this.r + .01 && s.vy === 0) { const v = hyp(s.vx, s.vz), f = (this.surf.f + v * .05) * h; if (v > f) { s.vx -= s.vx / v * f; s.vz -= s.vz / v * f; } else s.vx = s.vz = 0; } if (this.murs) { if (abs(s.x) > this.HL - this.r) { s.x = sgn(s.x) * (this.HL - this.r); s.vx *= -.7; } if (abs(s.z) > this.HW - this.r) { s.z = sgn(s.z) * (this.HW - this.r); s.vz *= -.7; } } if (i % 2 === 0) L.push({ t: i * h, x: s.x, y: s.y, z: s.z }); } this._f = { id: b.id, t0: this.t, L }; return L; }
  rencontre(p, hMax = 1.9) { const v = this.vmax(p) * 1.12, L = this.futur(); let f = L[L.length - 1]; for (const q of L) { if (q.y > hMax) continue; const d = hyp(q.x - p.x, q.z - p.z); if (d - .5 < v * q.t) return { ...q, d, ok: 1 }; } return { ...f, d: hyp(f.x - p.x, f.z - p.z), t: 9, ok: 0 }; }
  chasse(t, hMax) { let m = null, mt = 1e9; for (const p of this.P) if (p.team === t && !p.off && !p.gk && p.st <= .3) { const r = this.rencontre(p, hMax), v = r.ok ? r.t : 9 + r.d; if (v < mt) { mt = v; m = p; m._r = r; } } return m; }
  /* ---------- humains ---------- */
  humain(h, dt) {
    const p = this.P[h.p], I = h.inp; if (!p || p.off) { I.press.length = I.rel.length = 0; return; } p.wx = I.mx; p.wz = I.mz; p.wr = I.sprint; if (h.vr && I.yaw !== undefined) p.face = I.yaw; else p.face = null;
    if (h.chK && I.held[h.chK]) h.ch = Math.min(1, h.ch + dt / (this.chT || .75));
    for (const k of I.press) { if (k === 'objet') { this.utilise(h); continue; } this.bouton(h, p, k, true); } for (const k of I.rel) this.bouton(h, p, k, false); I.press.length = I.rel.length = 0;
  }
  charge(h, k) { h.chK = k; h.ch = 0; } fincharge(h) { const c = h.ch; h.ch = 0; h.chK = null; return c; }
  vise2(h, p) { const l = hyp(h.inp.mx, h.inp.mz); return l > .25 ? [h.inp.mx / l, h.inp.mz / l, l] : [Math.sin(p.yaw), Math.cos(p.yaw), 0]; }
  change(h) { const b = this.b, L = this.P.filter(q => q.team === h.team && !q.gk && !q.off && q.h < 0 && q.st <= 0); if (!L.length || h.lock) return; L.sort((a, c) => hyp(a.x - b.x, a.z - b.z) - hyp(c.x - b.x, c.z - b.z)); const cur = this.P[h.p]; h.cyc = (h.cyT && this.t - h.cyT < 1.2) ? (h.cyc + 1) % Math.min(3, L.length) : 0; h.cyT = this.t; this.prend(h, L[h.cyc].i); this.e('change', { h: h.i }); }
  /* équipier le mieux placé dans une direction */
  cible(p, dx, dz, f = () => true, dm = 40) { let m = null, bs = -1e9; for (const q of this.P) { if (q.team !== p.team || q === p || q.off || q.st > .4 || !f(q)) continue; const x = q.x + q.vx * .3 - p.x, z = q.z + q.vz * .3 - p.z, d = hyp(x, z) || .1; if (d > dm) continue; const c = (x * dx + z * dz) / d; const s = c * 2.4 - d * .035 - (q.gk ? 1.2 : 0); if (s > bs) { bs = s; m = q; } } return m; }
  /* ---------- objets ---------- */
  boites(tout) { const n = 4; if (tout) { this.box = []; for (let i = 0; i < n; i++) this.box.push({ x: 0, z: 0, t: 1 + i, on: false }); } }
  placeBoite(q) { const W = this.zoneBoite ? this.zoneBoite() : [this.HL * .8, this.HW * .8]; q.x = (rnd() * 2 - 1) * W[0]; q.z = (rnd() * 2 - 1) * W[1]; }
  objets(dt) {
    for (const q of this.box) { if (!q.on) { if ((q.t -= dt) <= 0 && this.phase === 'jeu') { q.on = true; this.placeBoite(q); } continue; } for (const p of this.P) if (!p.off && p.st <= 0 && hyp(p.x - q.x, p.z - q.z) < 1 && p.y < 1.4) { q.on = false; q.t = 5 + rnd() * 5; this.donne(p, pick(OBJ)); this.e('ramasse', { p: p.i, x: q.x, z: q.z }); break; } }
    for (const t of [0, 1]) if (this.itAI[t] && this.phase === 'jeu' && (this.itT[t] -= dt) <= 0) { const L = this.P.filter(p => p.team === t && !p.gk && !p.off && p.st <= 0 && p.h < 0), b = this.b; if (L.length) { L.sort((a, c) => hyp(a.x - b.x, a.z - b.z) - hyp(c.x - b.x, c.z - b.z)); const k = this.itAI[t]; this.itAI[t] = null; this.lanceObjet(L[0], k); } }
    for (let i = this.items.length - 1; i >= 0; i--) { const q = this.items[i]; q.t += dt; if (q.k === 'banane') { if (q.t > 25) { this.items.splice(i, 1); continue; } for (const p of this.P) if (!p.off && p.st <= 0 && p.y < .3 && (q.t > .8 || p.i !== q.p) && hyp(p.x - q.x, p.z - q.z) < .55) { this.tombe(p, sgn(p.vx) * .8, sgn(p.vz) * .8, 1.3); this.items.splice(i, 1); break; } }
      else if (q.k === 'gel' || q.k === 'gant') { const c = this.P[q.c], dx = c.x - q.x, dz = c.z - q.z, d = hyp(dx, dz) || .01, v = q.k === 'gant' ? 15 : 13; q.x += dx / d * v * dt; q.z += dz / d * v * dt; q.y = 1.1 + Math.sin(q.t * 9) * .08; if (d < .6 || q.t > 4) { this.items.splice(i, 1); if (d < .6) { if (q.k === 'gel') this.gele(c, 2.2); else this.tombe(c, dx / d * 1.6, dz / d * 1.6, 1.5); this.e('impact', { x: q.x, z: q.z, o: q.k }); } } }
      else if (q.k === 'bombe') { q.vy -= 14 * dt; q.x += q.vx * dt; q.z += q.vz * dt; q.y = Math.max(.2, q.y + q.vy * dt); if (q.y <= .2) { q.vx *= .9; q.vz *= .9; } if (q.t > 1.25) { this.items.splice(i, 1); this.e('explose', { x: q.x, z: q.z }); for (const p of this.P) { const dx = p.x - q.x, dz = p.z - q.z, d = hyp(dx, dz); if (!p.off && d < 4 && p.i !== q.p) this.tombe(p, dx / (d || 1) * 1.5, dz / (d || 1) * 1.5, 1.5); } const b = this.b; if (b.h < 0 && hyp(b.x - q.x, b.z - q.z) < 4 && this.sport !== 'volley') { b.vy += 5; b.vx += (b.x - q.x) * 2; b.vz += (b.z - q.z) * 2; b.id++; } } } }
    for (const p of this.P) if (p.fx.aimant && !p.off && this.b.h !== p.i) this.aimant(p, dt);
  }
  aimant(p, dt) { const b = this.b; if (b.h >= 0) { const q = this.P[b.h]; if (q.team !== p.team && !q.fx.bulle && !q.gk && this.d(p, q) < 9 && this.phase === 'jeu') { this.lache(q, 0, 2, 0); this.e('vol', { p: p.i }); } return; } if (!this.aimantOk()) return; const dx = p.x - b.x, dy = p.y + 1 - b.y, dz = p.z - b.z, d = hyp(dx, dy, dz) || .1; if (d < 14) { const v = 13; b.vx = lerp(b.vx, dx / d * v, .12); b.vy = lerp(b.vy, dy / d * v, .12); b.vz = lerp(b.vz, dz / d * v, .12); b.shot = 0; } } aimantOk() { return this.phase === 'jeu'; }
  donne(p, k) { const h = this.hum(p) || this.H.find(x => x.team === p.team && !x.it); if (h) { if (!h.it) h.it = k; } else if (!this.itAI[p.team]) { this.itAI[p.team] = k; this.itT[p.team] = .8 + rnd() * 4; } }
  utilise(h) { if (!h.it || this.phase !== 'jeu') return; const p = this.P[h.p]; if (p.st > 0 || p.off) return; const k = h.it; h.it = null; this.lanceObjet(p, k); }
  lanceObjet(p, k) {
    this.e('objet', { p: p.i, o: k }); const s = Math.sin(p.yaw), c = Math.cos(p.yaw), A = this.adv(p).filter(q => !q.gk && q.st <= 0), pr = A.sort((a, b) => (this.b.h === a.i ? -9 : 0) + this.d(p, a) - ((this.b.h === b.i ? -9 : 0) + this.d(p, b)))[0];
    if (k === 'turbo') { p.fx.turbo = 5; p.en = 1; } else if (k === 'geant') p.fx.geant = 7; else if (k === 'bulle') p.fx.bulle = 7; else if (k === 'aimant') p.fx.aimant = 3.5; else if (k === 'mini') { for (const q of this.adv(p)) if (!q.fx.bulle) q.fx.mini = 6; } else if (k === 'banane') this.items.push({ k, x: p.x - s * 1.1, y: 0, z: p.z - c * 1.1, t: 0, p: p.i }); else if (k === 'bombe') this.items.push({ k, x: p.x + s * .5, y: 1.4, z: p.z + c * .5, vx: s * 9, vy: 4.5, vz: c * 9, t: 0, p: p.i }); else if (pr) this.items.push({ k, x: p.x, y: 1.2, z: p.z, c: pr.i, t: 0, p: p.i });
  }
  /* ---------- outils IA ---------- */
  va(p, x, z, spr = false, r = .25) { const dx = x - p.x, dz = z - p.z, d = hyp(dx, dz), k = d < r ? 0 : Math.min(1, d / .9); p.wx = dx / (d || 1) * k; p.wz = dz / (d || 1) * k; p.wr = spr && d > 2.5; return d; }
  regarde(p, x, z) { p.face = Math.atan2(x - p.x, z - p.z); }
  presse(p) { let m = 99, q0 = null; for (const q of this.P) if (q.team !== p.team && !q.off && q.st <= 0) { const d = this.d(p, q); if (d < m) { m = d; q0 = q; } } return [m, q0]; }
  couloir(p, x, z, m = 1.1) { // passe interceptée ? 0 libre .. 1 bouché
    const dx = x - p.x, dz = z - p.z, L = dx * dx + dz * dz || 1; let k = 0; for (const q of this.P) if (q.team !== p.team && !q.off && q.st <= 0) { const s = clamp(((q.x - p.x) * dx + (q.z - p.z) * dz) / L, 0, 1), d = hyp(q.x - p.x - dx * s, q.z - p.z - dz * s); if (s > .05) k = Math.max(k, clamp(1 - (d - .4) / (m + s * 1.2), 0, 1)); } return k; }
  /* match au temps */
  horloge(dt) { if (this.o.entrainement) return; if (this.clock > 0) { this.clock -= dt; if (this.clock <= 0) { this.clock = 0; if (this.sc[0] === this.sc[1]) { if (!this.or) { this.or = true; this.e('annonce', { a: 'Prolongation', s: 'Le premier qui marque gagne' }); } } else return true; } else if (this.clock < 10 && Math.ceil(this.clock) !== this.tic) { this.tic = Math.ceil(this.clock); this.e('tic'); } } return false; }
  termine(w) { if (this.fini) return; this.fini = true; this.gagnant = w; this.phase = 'fin'; this.pt = 0; for (const p of this.P) { p.wx = p.wz = 0; p.act = null; p.st = 0; p.face = null; } this.e('fin', { w }); }
  /* charge sans ballon : le coup spécial bouscule */
  ruade(p) { const [dx, dz] = p.h >= 0 ? this.vise2(this.H[p.h], p) : [Math.sin(p.yaw), Math.cos(p.yaw)]; this.gauge[p.team] = 0; this.agit(p, 'charge', .75, { dx, dz, v: 12, occ: 1, yaw: Math.atan2(dx, dz) }); this.e('special', { p: p.i, sp: p.c.sp, ruade: 1 }); }
  ruades() { for (const p of this.P) if (p.act && p.act.k === 'charge') for (const q of this.P) if (q.team !== p.team && !q.off && !q.gk && this.d(p, q) < 1.15) this.tombe(q, p.act.dx * 1.4, p.act.dz * 1.4, 1.4); }
  pretSp(t) { return this.o.speciaux && this.gauge[t] >= 1; }
}
