// Données du jeu : sports, ballons, terrains, lieux, joueurs, équipes, coups spéciaux, objets.
export const G = 9.81;

/* eng : moteur de règles. L, W : longueur et largeur du terrain en mètres (petit, normal, grand).
   n : joueurs par équipe possibles. poss : comment on tient le ballon. br : rayon du ballon officiel. */
export const SPORTS = {
  foot:       { nom: 'Football',    eng: 'terr', poss: 'pied',   n: [3, 5, 7], dn: 5, L: [36, 46, 58], W: [24, 30, 38], but: { w: 5.4, h: 2.3 }, gk: 1, br: .15, tir: 23, pas: 14, port: 19, surf: 'herbe', temps: [2, 3, 5], desc: 'Passes, feintes et frappes lointaines.' },
  rugby:      { nom: 'Rugby',       eng: 'terr', poss: 'bras',   n: [5, 7], dn: 5, L: [48, 58, 70], W: [28, 34, 40], enbut: 6, br: .17, tir: 21, pas: 13, port: 0, surf: 'herbe', temps: [2, 3, 5], desc: 'Passe en arrière, cours tout droit.' },
  hand:       { nom: 'Handball',    eng: 'terr', poss: 'main',   n: [4, 5, 7], dn: 5, L: [30, 36, 40], W: [16, 19, 21], but: { w: 3.2, h: 2.1 }, gk: 1, zone: 5.6, br: .11, tir: 24, pas: 15, port: 11, surf: 'parquet', temps: [2, 3, 5], desc: 'Saute au-dessus de la zone et arme ton bras.' },
  basket:     { nom: 'Basket',      eng: 'terr', poss: 'main',   n: [2, 3, 5], dn: 3, L: [22, 26, 28], W: [13, 14.5, 15], panier: 1, br: .15, tir: 9, pas: 13, port: 9, surf: 'parquet', temps: [2, 3, 5], desc: 'Dunks, contres et paniers à trois points.' },
  baseball:   { nom: 'Baseball',    eng: 'base', n: [9], dn: 9, base: 19, lance: 13, mur: 56, br: .07, duel: [.56, .8], surf: 'herbe', pts: [1, 3, 5], dpts: 3, unite: 'manches', desc: 'Un lancer, une batte, quatre bases.' },
  softball:   { nom: 'Softball',    eng: 'base', n: [9], dn: 9, base: 15.5, lance: 11, mur: 45, br: .1, duel: [.62, .86], surf: 'herbe', pts: [1, 3, 5], dpts: 3, unite: 'manches', desc: 'Lancer par en dessous, grosse balle, terrain court.' },
  volley:     { nom: 'Volley',      eng: 'volley', n: [2, 3, 4, 6], dn: 3, L: [16, 18, 18], W: [8, 9, 9], filet: 2.4, br: .16, surf: 'parquet', pts: [7, 11, 15, 25], dpts: 11, unite: 'points', desc: 'Réception, passe, smash.' },
  prisonnier: { nom: 'Ballon prisonnier', eng: 'prison', n: [3, 4, 6], dn: 4, L: [16, 18, 20], W: [9, 10, 11], br: .16, surf: 'parquet', pts: [1, 2, 3], dpts: 2, unite: 'manches gagnantes', desc: 'Touche-les tous, ou finis derrière leurs lignes.' },
  hockey:     { nom: 'Hockey sur glace', eng: 'terr', poss: 'crosse', n: [3, 4, 5], dn: 4, L: [34, 42, 50], W: [18, 21, 25], but: { w: 2.7, h: 1.4 }, gk: 1, murs: 1, br: .09, tir: 27, pas: 17, port: 15, surf: 'glace', temps: [2, 3, 5], desc: 'Ça glisse, ça cogne, ça file.' },
  ultimate:   { nom: 'Ultimate',    eng: 'terr', poss: 'disque', n: [3, 5, 7], dn: 5, L: [40, 50, 60], W: [22, 26, 32], zoneBut: 7, br: .15, tir: 17, pas: 14, port: 0, surf: 'herbe', temps: [2, 3, 5], desc: 'Un frisbee, pas de course avec, que des passes.' },
};

/* k taille, v vitesse, g pesanteur, e rebond, d freinage de l'air, ov rebonds farfelus */
export const BALLONS = {
  officiel:  { nom: 'Officiel',     k: 1,    v: 1,    g: 1,   e: 0,    d: 0,   desc: 'Le ballon normal du sport choisi.' },
  rond:      { nom: 'Rond',         k: 1,    v: 1,    g: 1,   e: 0,    d: 0,   r: .15, desc: 'Un ballon de football, dans tous les sports.' },
  ovale:     { nom: 'Rugby',        k: 1,    v: 1,    g: 1,   e: 0,    d: 0,   ov: 1, r: .17, desc: 'Ovale : personne ne sait où il va rebondir.' },
  basket:    { nom: 'Basket',       k: 1.08, v: .96,  g: 1,   e: .1,   d: 0,   r: .16, desc: 'Il rebondit haut et bien droit.' },
  plage:     { nom: 'Plage',        k: 1.7,  v: .8,   g: .5,  e: .06,  d: .3,  r: .25, desc: 'Énorme et tout léger, il flotte.' },
  medecine:  { nom: 'Lourd',        k: 1.1,  v: .8,   g: 1.3, e: -.38, d: 0,   r: .17, desc: 'Cinq kilos de cuir. Il s’écrase au sol.' },
  super:     { nom: 'Super-rebond', k: .85,  v: 1.12, g: 1,   e: .26,  d: 0,   r: .13, desc: 'En caoutchouc nerveux, il ne s’arrête jamais.' },
  pasteque:  { nom: 'Pastèque',     k: 1.3,  v: .9,   g: 1.1, e: -.2,  d: 0,   ov: .5, r: .19, desc: 'Fraîche, lourde, un peu bancale.' },
  disco:     { nom: 'Disco',        k: 1.1,  v: 1.05, g: 1,   e: .08,  d: 0,   r: .16, desc: 'Une boule à facettes qui éclaire le terrain.' },
};

/* e rebond, f freinage au roulement, a accroche, v vitesse de course */
export const SURFACES = {
  auto:    { nom: 'Du lieu', desc: 'Sable à la plage, neige à la montagne, bitume au quartier.' },
  herbe:   { nom: 'Herbe',      e: .6,  f: 2.4, a: 1,   v: 1,    desc: 'Le grand classique, roulement régulier.' },
  synth:   { nom: 'Synthétique', e: .68, f: 1.7, a: 1,   v: 1.02, desc: 'Rapide et bien plat.' },
  parquet: { nom: 'Parquet',    e: .76, f: 1.3, a: 1.1, v: 1.02, desc: 'Rebond franc, appuis solides.' },
  beton:   { nom: 'Bitume',     e: .78, f: 1.1, a: 1.05, v: 1.02, desc: 'Le terrain du quartier, ça rebondit fort.' },
  sable:   { nom: 'Sable',      e: .24, f: 7,   a: .8,  v: .86,  desc: 'Le ballon s’arrête, les jambes brûlent.' },
  boue:    { nom: 'Boue',       e: .3,  f: 5,   a: .5,  v: .9,   desc: 'On glisse, on s’éclabousse.' },
  neige:   { nom: 'Neige',      e: .32, f: 3.4, a: .55, v: .92,  desc: 'Moelleux et fuyant.' },
  glace:   { nom: 'Glace',      e: .5,  f: .5,  a: .3,  v: 1.12, desc: 'Vite parti, difficile à arrêter.' },
};

/* sol par défaut selon le lieu et le sport */
export function solDe(sport, lieu, surf) { if (surf && surf !== 'auto' && SURFACES[surf]) return surf; const s = SPORTS[sport].surf; if (s === 'glace' || SPORTS[sport].eng === 'base') return s; const h = s === 'herbe'; return { plage: 'sable', montagne: 'neige', quartier: 'beton', gymnase: h && sport !== 'foot' ? 'synth' : 'parquet', temple: h ? s : 'beton', neon: 'beton', lune: h ? 'synth' : 'beton' }[lieu] || s; }

export const LIEUX = {
  stade:    { nom: 'Grand stade',     g: 1,   desc: 'Tribunes pleines, projecteurs et écran géant.' },
  gymnase:  { nom: 'Gymnase',         g: 1,   desc: 'Bois, poutres et odeur de baskets.' },
  plage:    { nom: 'Plage',           g: 1,   desc: 'Palmiers, parasols et mer au soleil couchant.' },
  quartier: { nom: 'City du quartier', g: 1,  desc: 'Immeubles peints, grillage et voisins au balcon.' },
  montagne: { nom: 'Montagne',        g: 1,   desc: 'Chalets, sapins et sommets enneigés.' },
  temple:   { nom: 'Temple perdu',    g: 1,   desc: 'Une cité de pierre au milieu de la jungle.' },
  neon:     { nom: 'Toit néon',       g: 1,   desc: 'Au sommet d’une ville qui ne dort pas.' },
  lune:     { nom: 'Base lunaire',    g: .5,  desc: 'Pesanteur réduite : tout vole plus haut.' },
};

export const EQUIPES = [
  { id: 'fusees',  nom: 'Fusées',    a: '#e4412e', b: '#ffd23f', m: 'bande' },
  { id: 'requins', nom: 'Requins',   a: '#1769c4', b: '#e9f4ff', m: 'uni' },
  { id: 'lynx',    nom: 'Lynx',      a: '#f2a900', b: '#1d1f26', m: 'rayures' },
  { id: 'dragons', nom: 'Dragons',   a: '#1f8f4d', b: '#f6f3e8', m: 'cerceaux' },
  { id: 'corbeaux', nom: 'Corbeaux', a: '#23252e', b: '#c9ced8', m: 'bande' },
  { id: 'flamants', nom: 'Flamants', a: '#ee6a9f', b: '#fff2f6', m: 'cerceaux' },
  { id: 'ours',    nom: 'Ours',      a: '#f3efe4', b: '#8a2f2a', m: 'bande' },
  { id: 'orages',  nom: 'Orages',    a: '#6a37b8', b: '#7df0e2', m: 'rayures' },
];

export const SPECIAUX = {
  comete:  { nom: 'Comète',      col: '#ff6a1f', desc: 'Un tir enflammé qui renverse ce qu’il touche.' },
  serpent: { nom: 'Serpentin',   col: '#7ed957', desc: 'Le ballon ondule, impossible à lire.' },
  fantome: { nom: 'Fantôme',     col: '#c9b8ff', desc: 'Le ballon disparaît au milieu du vol.' },
  glace:   { nom: 'Grand froid', col: '#7fe3ff', desc: 'Il gèle les adversaires sur son passage.' },
  tornade: { nom: 'Tornade',     col: '#5fd1c5', desc: 'Une immense courbe qui contourne tout le monde.' },
  enclume: { nom: 'Enclume',     col: '#aab4c0', desc: 'Il monte au ciel puis tombe d’un coup.' },
  mirage:  { nom: 'Mirage',      col: '#ff7ac8', desc: 'Trois ballons, un seul est le vrai.' },
  eclair:  { nom: 'Éclair',      col: '#ffe14d', desc: 'Il s’arrête en l’air, puis foudroie.' },
  geant:   { nom: 'Géant',       col: '#ff9f6b', desc: 'Un ballon énorme qui bouscule tout.' },
  sablier: { nom: 'Sablier',     col: '#e8c47a', desc: 'Le temps ralentit pour les adversaires.' },
};

// v vitesse, p puissance, c technique, d défense et détente
export const JOUEURS = [
  { id: 'jojo',     nom: 'Jojo',     v: 3, p: 4, c: 3, d: 3, sp: 'comete',  desc: 'Le capitaine. Il tire d’abord, il discute après.', peau: '#e8b48c', chev: '#4a2f1d', coupe: 'court', t: 1.0, l: 1.0, bandeau: true },
  { id: 'lina',     nom: 'Lina',     v: 5, p: 2, c: 3, d: 3, sp: 'serpent', desc: 'Partout à la fois, jamais essoufflée.', peau: '#c98d63', chev: '#1d1512', coupe: 'queue', t: .95, l: .92, f: true, bandeau: true },
  { id: 'maxime',   nom: 'Maxime',   v: 2, p: 5, c: 2, d: 4, sp: 'geant',   desc: 'Un mur avec une barbe.', peau: '#f0c4a2', chev: '#c98a35', coupe: 'brosse', t: 1.11, l: 1.22, barbe: true },
  { id: 'aiko',     nom: 'Aïko',     v: 4, p: 2, c: 5, d: 2, sp: 'fantome', desc: 'Met le ballon où elle veut, au centimètre.', peau: '#f3d0ae', chev: '#15131a', coupe: 'carre', t: .92, l: .9, f: true },
  { id: 'samba',    nom: 'Samba',    v: 4, p: 3, c: 2, d: 5, sp: 'eclair',  desc: 'Saute au-dessus des problèmes.', peau: '#6b432b', chev: '#0f0b0a', coupe: 'afro', t: 1.06, l: .96 },
  { id: 'freya',    nom: 'Freya',    v: 3, p: 4, c: 3, d: 4, sp: 'glace',   desc: 'Calme polaire, frappe lourde.', peau: '#f6d5c0', chev: '#ecd9a0', coupe: 'tresse', t: 1.03, l: 1.0, f: true },
  { id: 'rafik',    nom: 'Rafik',    v: 3, p: 3, c: 5, d: 2, sp: 'tornade', desc: 'Met de l’effet dans tout, même le café.', peau: '#b9794e', chev: '#201510', coupe: 'boucles', t: 1.0, l: 1.02, barbe: true },
  { id: 'paulette', nom: 'Paulette', v: 1, p: 3, c: 5, d: 4, sp: 'enclume', desc: 'Soixante ans de club. Elle lit le jeu.', peau: '#f1cdb4', chev: '#dfe3ea', coupe: 'chignon', t: .88, l: 1.04, f: true, lunettes: true },
  { id: 'neo',      nom: 'Néo',      v: 4, p: 3, c: 4, d: 2, sp: 'mirage',  desc: 'Cheveux bleus, idées tordues.', peau: '#dba57c', chev: '#2f6bff', coupe: 'pics', t: .98, l: .94 },
  { id: 'inca',     nom: 'Inès',     v: 3, p: 3, c: 3, d: 4, sp: 'sablier', desc: 'Prend toujours son temps, pas le tien.', peau: '#a96c43', chev: '#5c1f2e', coupe: 'longs', t: .99, l: .95, f: true },
  { id: 'tane',     nom: 'Tané',     v: 3, p: 5, c: 1, d: 5, sp: 'comete',  desc: 'Pilier. Quand il court, le sol le sait.', peau: '#9c6840', chev: '#17110e', coupe: 'chignonh', t: 1.08, l: 1.26 },
  { id: 'zoe',      nom: 'Zoé',      v: 5, p: 3, c: 4, d: 1, sp: 'eclair',  desc: 'Dribble dans les escaliers.', peau: '#8a5a3a', chev: '#e0562f', coupe: 'couettes', t: .93, l: .9, f: true },
];

export const OBJETS = {
  turbo:    { nom: 'Piment turbo',  col: '#ff5a2e', desc: 'Cinq secondes de course folle.' },
  gel:      { nom: 'Boule de neige', col: '#8fe6ff', desc: 'File vers un adversaire et le fige.' },
  banane:   { nom: 'Peau de banane', col: '#ffd92e', desc: 'Posée derrière toi. Gare à la glissade.' },
  bombe:    { nom: 'Bombe confettis', col: '#ff5fae', desc: 'Explose et couche tout le monde autour.' },
  geant:    { nom: 'Potion géante', col: '#62d66b', desc: 'Tu deviens immense et tu bouscules tout.' },
  mini:     { nom: 'Rayon mini',    col: '#b07cff', desc: 'Les adversaires rapetissent.' },
  aimant:   { nom: 'Aimant',        col: '#e8343f', desc: 'Attire le ballon jusqu’à toi.' },
  bulle:    { nom: 'Bulle',         col: '#6fd0ff', desc: 'Rien ne peut te toucher.' },
  gant:     { nom: 'Gant à ressort', col: '#ff3f3f', desc: 'Un coup de poing téléguidé.' },
};

// v vitesse, rea temps de réaction, pre précision, agr envie, def défense, gk gardien, sp usage des coups spéciaux
export const NIVEAUX = [
  { nom: 'Débutant', v: .8,  rea: .5,  pre: .4,  agr: .3, def: .3,  gk: .42, sp: .2 },
  { nom: 'Amateur',  v: .9,  rea: .32, pre: .6,  agr: .5, def: .5,  gk: .6,  sp: .45 },
  { nom: 'Pro',      v: 1,   rea: .18, pre: .8,  agr: .75, def: .72, gk: .74, sp: .75 },
  { nom: 'Légende',  v: 1.08, rea: .08, pre: .94, agr: .95, def: .9, gk: .85, sp: 1 },
];
export const TAILLES = ['Petit', 'Normal', 'Grand'];
