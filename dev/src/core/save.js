// Sauvegarde locale transactionnelle (IndexedDB) et format commun avec la future copie Google Drive.
// Enveloppe : identifiant de partie, révisions par appareil, date, résumé lisible, somme de contrôle, état complet.
import { newMarket } from './market.js';
import { levelPrice, levelMats, MAX_LEVEL, RING, STAGES, RES, RES_KEYS, SERVICE_KEYS, RELIEF, OFF, N, SITE, BUILDINGS, TAX, newTax, JOBS } from './data.js';
import { attachAll } from './economy.js';
import { lotsOf } from './commands.js';
import { levelCost } from './levels.js';
import { newGrid, GROUPS } from './power.js';
import { clearRing, zoneOld } from './world.js';
import { remap } from './remap.js';
import { openIter } from './shots.js';
import { ten, SCHEMA } from './ten.js';
import { settle } from './region.js';
import { keptOf, unmade, REFUND } from './family.js';
import { applyClearing } from './world.js';
import { PROJECTS } from './chapters.js';

import { HOME, MAIN, ON_DEV, adoptPrefs, readAll } from './base.js';

export const FORMAT = 'gotc-v5'; export const VERSION = 5;
export const DB = HOME.db; const LS = HOME.ls; if (ON_DEV) try { adoptPrefs(localStorage); } catch { /* stockage indisponible */ }

export function checksum(text) { let a = 0xdeadbeef; let b = 0x41c6ce57; for (let i = 0; i < text.length; i += 1) { const c = text.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); } a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909); b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909); return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36); }
export function pack(S, device, seen = {}, now = Date.now()) {
  const { flow, undo, ...state } = S; const body = JSON.stringify(state, (k, v) => (k === 'flow' || k === 'undo' ? undefined : v));
  return { format: FORMAT, version: VERSION, schema: S.schema || 0, terrain: S.terrainVersion || 1, trade: S.tradeVersion || 1, gameId: S.id, slot: S.slot, device, seen: { ...seen, [device]: (seen[device] || 0) + 1 }, savedAt: new Date(now).toISOString(), summary: { mode: S.mode, stage: S.stage, pop: S.flow?.pop ?? 0, credits: Math.round(S.credits), time: Math.round(S.time) }, sum: checksum(body), state: body };
}
/** Vérifie puis rouvre une enveloppe. Lève une erreur explicite plutôt que de charger une partie abîmée. */
export function open(env) {
  if (!env || env.format !== FORMAT) throw new Error('format'); if (env.version > VERSION || (env.schema || 0) > SCHEMA) throw new Error('version'); if (typeof env.state !== 'string' || checksum(env.state) !== env.sum) throw new Error('integrite');
  return migrate(JSON.parse(env.state));
}
/** Enveloppe écrite par un jeu plus récent : rien ne doit l'écraser. */
export const newer = (env) => !!env && env.format === FORMAT && (env.version > VERSION || (env.schema || 0) > SCHEMA);
export function migrate(S) { if ((S.schema || 0) > SCHEMA) throw new Error('version'); // ajoute ici chaque évolution de format, sans jamais effacer une partie
  settle(S); applyClearing(S); // région sur mesure : son sol d'abord (moins la forêt défrichée), tout le reste le lit
  for (const r of RES_KEYS) { S.stock[r] ??= 0; S.reserve[r] ??= RES[r].reserve; } S.stage = Math.min(S.stage, STAGES.length); S.flags ??= {}; S.hist ??= [];
  // V2 : arrivée des services. Une ville déjà bâtie reçoit un réseau provisoire, le temps de construire les siens.
  // 0.7.5 : le didacticiel a de nouvelles étapes. Une visite commencée reprend à la même leçon.
  if (S.flags.tour != null && !S.flags.tour2) { S.flags.tour2 = 1; S.flags.tour = [0, 6, 7, 8, 9, 14, 15, 16, 12, 13, 17, 18][S.flags.tour] ?? S.flags.tour; }
  if (S.sat.eau == null) { for (const k of SERVICE_KEYS) S.sat[k] = 1; S.relief = S.time > 60 ? RELIEF : 0; S.goal = 0; if (S.relief) S.flags.news = 'services'; }
  // V3 : entretien et pollution. Les machines repartent neuves ; la liste des objectifs a changé, on la relit depuis le début.
  S.sat.entretien ??= 1; if (S.gv !== 2) { S.gv = 2; S.goal = 0; if (S.flags.tuto >= 11) S.flags.tuto = 99; else if (S.flags.tuto) S.flags.tuto = 0; if (S.time > 60 && S.flags.tuto !== 0) S.flags.news ??= 'visite'; }
  // V4 : la carte passe de 24 à 48 cases (la ville se retrouve au centre), et les niveaux de 2 à 10.
  if (!S.zones) {
    const old = 24; const cell = (k) => (Math.floor(k / old) + OFF) * N + (k % old) + OFF; S.wide = N; for (const b of S.buildings) { b.c += OFF; b.r += OFF; if (b.lvl > 1 && !BUILDINGS[b.type].homes) b.lvl = 3; }
    S.roads = S.roads.map(cell); for (let c = OFF + old; c < N; c += 1) S.roads.push((SITE.r - 1) * N + c); S.zones = []; S.partners = {}; S.lands = {}; S.prog = {}; S.chal = {}; S.held = 0; S.event = null; if (S.time > 60) S.flags.news ??= 'complet';
  }
  for (const n of ['mobilier', 'vetements', 'electronique', 'sante', 'savoirs']) S.sat[n] ??= 1;
  // V7 : suite du jeu, responsables, recettes et monuments
  S.done ??= []; S.sites ??= {}; S.ways ??= {}; S.crew ??= {}; S.project ??= null; S.hold ??= 0;
  // V8 : quartiers et impôts
  if (!S.tax) S.flags.old8 = true; S.tax ??= newTax(); if (S.tax.h != null) { for (const T of [S, ...Object.values(S.lands || {})]) if (T.buildings.some((b) => b.type === 'entrepot')) { T.flags ??= {}; T.flags.comptoir = true; } S.tax = newTax(Math.min(S.tax.h, TAX.flee), S.tax.e); } // 0.6.4 : un taux par métier, sans faire fuir personne, et le comptoir reste ouvert
  for (const T of [S, ...Object.values(S.lands || {})]) { T.lots ??= lotsOf(T); T.autobuy ??= {}; for (const b of T.buildings) if (b.type === 'residence') b.act = b.lvl; } S.ships ??= []; S.merchant ??= null;
  // 0.6.3 : place par matière, comptoir ouvert par l'entrepôt, verrou maison par maison
  if (S.time > 0 && !S.each) for (const T of [S, ...Object.values(S.lands || {})]) { for (const b of T.buildings) { if (b.type === 'residence') { const room = Math.round([10, 15, 20, 25][b.lvl - 1] * (1 + 0.15 * ((b.ext || 1) - 1))); b.size = Math.min(4, Math.max(1, Math.floor(room / 10))); if (room > b.size * 10) b.room = room; delete b.ext; } else if (BUILDINGS[b.type].terrain || BUILDINGS[b.type].field) b.ground = 1; } delete T.stay; if (!T.buildings.some((b) => b.type === 'entrepot')) (T.flags ??= {}).comptoir = true; } S.each = true;
  S.mis ??= {}; // V9 : missions facultatives
  for (const L of Object.values(S.lands || {})) for (const r of RES_KEYS) { L.stock[r] ??= 0; L.reserve[r] ??= RES[r].reserve; }
  // 0.6.6 : une couronne de zones autour de la carte, le courant refait, les niveaux moins chers (la différence est rendue)
  for (const T of [S, ...Object.values(S.lands || {})]) {
    if (T.wide !== N) {
      const old = N - 2 * RING; const cell = (k) => (Math.floor(k / old) + RING) * N + (k % old) + RING; for (const b of T.buildings) { b.c += RING; b.r += RING; }
      T.roads = T.roads.map(cell); for (let c = RING + old; c < N; c += 1) T.roads.push((SITE.r - 1) * N + c); T.lots = T.lots.map(cell); T.zones = (T.zones || []).map(zoneOld); T.wide = N;
    }
    if (T.grid) continue; T.grid = { ...newGrid(), lvl: 2 }; T.order = [...GROUPS]; T.charge = 0; let back = 0;
    for (const b of T.buildings) { const d = BUILDINGS[b.type]; if (!d.homes && b.lvl > 1) for (let l = 2; l <= Math.min(b.lvl, MAX_LEVEL); l += 1) { const now = levelCost(b.type, l); const sum = (c, m) => c + Object.entries(m).reduce((n, [r, q]) => n + q * RES[r].price, 0); back += Math.max(0, sum(levelPrice(d.cost, l), levelMats(l)) - sum(now.cost, now.mats)); } if (b.type === 'centrale') { b.old = true; b.free = 2400; } }
    back = Math.round(back / 10) * 10; S.credits += back; if (S.time > 60) { S.flags.refund = (S.flags.refund || 0) + back; S.flags.news = 'courant'; }
  }
  // 0.6.7 : le marché, les grands contrats, et des matières nouvelles au chantier à partir de l'étape suivante
  if (!S.market) { S.market = newMarket(); if (S.time > 60) { S.skip = S.stage; S.flags.news ??= 'marche'; } }
  if (!S.life) { S.life = 1; if (S.time > 60) S.flags.news ??= 'conseil'; } // bonheur, conseil, arbres de recherche
  // 0.6.9 : transports, maires voisins, directeurs. Rien ne change dans la ville, les pages apparaissent quand elles servent.
  if (!S.rails) { S.rails = []; S.trams = []; if (S.time > 60 && S.stage >= 3) S.flags.news ??= 'voisins'; }
  // 0.6.11 : les essais d'ITER deviennent des tirs. Un ancien essai en cours s'arrête, et ce qui lui avait été livré est remboursé.
  for (const id of ['continuite', 'matiere', 'coordination', 'derniere']) { const site = S.project === id ? S.site : S.shelf?.[id]?.site; if (!site) continue; for (const [r, q] of Object.entries(site)) S.credits += Math.round(q * RES[r].price); if (S.project === id) { S.project = null; S.site = {}; S.hold = 0; } else delete S.shelf[id]; }
  if (!S.iter && S.stage >= STAGES.length) { openIter(S); if (S.time > 60 && !S.done.includes('releve')) S.flags.tirs = true; }
  // 0.6.12 : une centrale par pays remplace les huit projets. Les projets finis gardent leur avantage ; un projet commencé est remboursé.
  for (const id of Object.keys(PROJECTS).filter((k) => PROJECTS[k].ch === 'projets')) { const on = S.project === id; const site = on ? S.site : S.shelf?.[id]?.site; if (!site) continue; for (const [r, q] of Object.entries(site)) S.credits += Math.round(q * RES[r].price); if (on) { S.project = null; S.site = {}; S.hold = 0; } else delete S.shelf[id]; }
  if (!S.nat && S.stage >= STAGES.length) { S.nat = { now: null, at: {}, done: [], gifts: {}, convoy: null, trips: 0 }; if (S.time > 60 && (S.done.includes('d_terrain') || Object.keys(S.sites).length)) S.flags.pays = true; }
  if (!S.gaps) { S.gaps = 1; if (S.time > 60 && S.stage >= 1) S.flags.villes = true; } // 0.6.13 : nouveautés présentées une fois
  // 0.7 : bâtiments à leur vraie taille, gisements, saisons du marché, diplomatie. Ce qui est déjà bâti garde sa taille, et le gaz déjà acheté se passe de cuve.
  if (!S.seven) { S.seven = 1; for (const T of [S, ...Object.values(S.lands || {})]) if (T.stage >= 6 || T.autobuy?.gaz > 0 || T.stock.gaz > 0) (T.flags ??= {}).gaz_libre = true; if (S.time > 60 && S.stage >= 1) S.flags.sept = true; }
  // 0.7.6 : le chantier prend la place de sa route. Le joueur trace la sienne autour.
  if (!S.yard) { S.yard = 1; clearRing(S); }
  // 0.8 : un type par quartier. Les maisons gardent le leur et n'évoluent plus toutes seules, le verrou n'a plus de raison d'être.
  if (!S.types) { S.types = 1; for (const T of [S, ...Object.values(S.lands || {})]) for (const b of T.buildings) delete b.lock; if (S.time > 60) S.flags.types = true; }
  attachAll(S);
  // 0.8.1 : la carte a de vraies régions. Les récoltes mal placées sont remboursées, des convois tiennent la ville le temps de rebâtir.
  if (!S.smoke) { S.smoke = 1; if (S.time > 60) S.flags.fumee = 1; } // pollution propre à chaque bâtiment (0.8.4)
  if (!S.regions) { S.regions = 1; const sum = { n: 0, credits: 0, lost: [] }; for (const T of [S, ...Object.values(S.lands || {})]) { const x = remap(T); sum.n += x.n; sum.credits += x.credits; if (T === S) Object.assign(sum, { lost: x.lost, zones: x.zones }); } if (S.time > 60) { S.credits += sum.credits; S.flags.carte = sum; } attachAll(S); }
  // 1.0 : voies, implantation, fret, programmes. Une ancienne partie garde sa carte, son chantier et ses échanges tels quels.
  const past = !S.schema; ten(S); if (past && S.time > 60) S.flags.dix = 1;
  // 0.16.0 : les spécialités deviennent des technologies de métier. Chaque bâtiment garde ce qu'il avait ; les choix jamais faits sont rendus en points.
  if (!S.fam) { S.fam = 1; let n = 0; for (const T of [S, ...Object.values(S.lands || {})]) for (const b of T.buildings) { const k = keptOf(b); if (k.length) b.kept = k; n += unmade(b); } S.pr = (S.pr || 0) + n * REFUND; if (S.time > 60) S.flags.metiers = { points: n * REFUND }; }
  return S;
}
/** Compare deux révisions : 'same', 'left', 'right' (la plus récente contient l'autre) ou 'conflict' (les deux ont évolué). */
export function compare(a, b) {
  if (a.gameId !== b.gameId) return 'conflict'; let l = false; let r = false;
  for (const k of new Set([...Object.keys(a.seen), ...Object.keys(b.seen)])) { const x = a.seen[k] || 0; const y = b.seen[k] || 0; if (x > y) l = true; if (y > x) r = true; }
  return l && r ? 'conflict' : l ? 'left' : r ? 'right' : 'same';
}

const ls = { get(k) { try { return JSON.parse(localStorage.getItem(LS + k)); } catch { return null; } }, set(k, v) { try { localStorage.setItem(LS + k, JSON.stringify(v)); return true; } catch { return false; } } };
export const prefs = ls;
export function deviceId() { let d = ls.get('device'); if (!d) { d = Math.random().toString(36).slice(2, 10); ls.set('device', d); } return d; }

/** Première ouverture de DEV : une copie des parties officielles, qui restent intactes. */
async function adopt(d) {
  if (!ON_DEV) return d; const empty = await new Promise((ok, no) => { const q = d.transaction('saves').objectStore('saves').count(); q.onsuccess = () => ok(!q.result); q.onerror = () => no(q.error); }); if (!empty) return d;
  const all = await readAll(MAIN.db); if (!all.length) return d; return new Promise((ok, no) => { const tx = d.transaction('saves', 'readwrite'); for (const [k, v] of all) tx.objectStore('saves').put(v, k); tx.oncomplete = () => ok(d); tx.onerror = () => no(tx.error); tx.onabort = () => no(tx.error); });
}
/** La partie officielle de cette place, lue seulement. */
export async function official(slot) { if (!ON_DEV) return null; const x = (await readAll(MAIN.db)).find(([k]) => k === slot); return x ? x[1] : null; }
function database() { return new Promise((ok, no) => { const q = indexedDB.open(DB, 1); q.onupgradeneeded = () => q.result.createObjectStore('saves'); q.onsuccess = () => adopt(q.result).then(ok, () => ok(q.result)); q.onerror = () => no(q.error); q.onblocked = () => no(new Error('blocked')); }); }
let dbp = null; const db = () => (dbp ||= database().catch((e) => { dbp = null; throw e; }));

export async function read(slot) {
  try { const d = await db(); return await new Promise((ok, no) => { const q = d.transaction('saves').objectStore('saves').get(slot); q.onsuccess = () => ok(q.result || null); q.onerror = () => no(q.error); }); } catch { return ls.get(`save_${slot}`); }
}
/** Écrit la révision et garde la précédente, dans une seule transaction. `expect` : dernière révision connue de cet onglet. */
export async function write(slot, env, expect = null) {
  try {
    const d = await db();
    return await new Promise((ok, no) => {
      const tx = d.transaction('saves', 'readwrite'); const st = tx.objectStore('saves'); let res = { ok: true }; const q = st.get(slot);
      q.onsuccess = () => { const old = q.result; if (newer(old)) { res = { newer: true }; return; } if (old && expect && old.sum !== expect) { res = { conflict: true }; return; } if (old && old.gameId === env.gameId) { st.put(old, `${slot}:avant`); } else if (old) st.put(old, `${slot}:autre`); if (old && old.gameId === env.gameId && (old.schema || 0) < (env.schema || 0)) st.put(old, `${slot}:origine`); st.put(env, slot); };
      tx.oncomplete = () => ok(res); tx.onerror = () => no(tx.error); tx.onabort = () => no(tx.error);
    });
  } catch { return ls.set(`save_${slot}`, env) ? { ok: true, fallback: true } : { error: true }; }
}
/** Range une copie sous un autre nom, telle quelle, et dit si l'écriture est allée au bout. Sert aux copies de secours, jamais à la partie elle-même. */
export async function put(key, env) {
  try { const d = await db(); return await new Promise((ok, no) => { const tx = d.transaction('saves', 'readwrite'); tx.objectStore('saves').put(env, key); tx.oncomplete = () => ok({ ok: true }); tx.onerror = () => no(tx.error); tx.onabort = () => no(tx.error); }); } catch { return ls.set(`save_${key}`, env) ? { ok: true, fallback: true } : { error: true }; }
}
export async function drop(key) { try { const d = await db(); await new Promise((ok, no) => { const tx = d.transaction('saves', 'readwrite'); tx.objectStore('saves').delete(key); tx.oncomplete = () => ok(); tx.onerror = () => no(tx.error); tx.onabort = () => no(tx.error); }); } catch { /* rien à effacer */ } try { localStorage.removeItem(`${LS}save_${key}`); } catch { /* stockage indisponible */ } }
