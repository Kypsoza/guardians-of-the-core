// Prérequis du chantier, alertes et maillons faibles. Aucun texte ici : l'interface les raconte (ui/advice.js).
import { BUILDINGS, NEEDS, SERVICES, SERVICE_KEYS, JOBS, PARTS, LANDS, HOME_ZONES, SCIENTISTS, N, RES, RES_KEYS } from './data.js';
import { terrain, mine, zoneOpen, zoneContent, zoneBox, ZONES } from './world.js';
import { PROJECTS, SITE_KEYS, MISSIONS_FOR_CITIES, CITIES_FOR_END } from './chapters.js';
import { siteFree } from './decom.js';
import { openMap } from './ten.js';
import { network, linked, zoneAt, wideOf, tallOf } from './world.js';
import { capFor, safeCap, running, def, reserveOf, steady } from './economy.js';

/** Secteurs où la ville s'est étendue : carrés achetés autrefois ; sur une carte ouverte, carrés hors du départ où un bâtiment est relié. */
export function sectors(S) {
  if (S.land || !openMap(S)) return S.zones.length; const n = new Set(); const net = network(S.roads); for (const b of S.buildings) if (!b.far && b.c != null && linked(net, b.c, b.r, wideOf(b), tallOf(b))) { const z = zoneAt(b.c, b.r); if (!HOME_ZONES.includes(z)) n.add(z); } return n.size;
}
const SOON = 12; // minutes de repas restantes avant de prévenir
const count = (S, type) => S.buildings.filter((b) => b.type === type && !b.far).length;
const built = (type, n = 1) => ({ id: `b_${type}`, build: type, done: (S) => count(S, type) >= n });
const stage = (n) => ({ id: `j${n}`, open: 'chantier', done: (S) => S.stage >= n });
const made = (S, ch) => S.done.filter((k) => PROJECTS[k].ch === ch).length; const aim = (id, done, page) => ({ id: `x_${id}`, open: 'chantier', page, done });
const signed = (land) => ({ id: `p_${land}`, open: 'pays', land, done: (S) => !!S.partners[land] });
const folk = (id, lvl) => ({ id, lvl, open: 'habitants', done: (S) => S.buildings.some((b) => b.lvl >= lvl && b.type === 'residence') });
// Feuille de route du joueur automatique (tools/bot.mjs). Le jeu ne l'affiche plus : le joueur choisit lui-même son ordre.
export const GOALS = [
  { id: 'b_residence', quarter: true, done: (S) => S.lots.length >= 16 || count(S, 'residence') >= 6 }, built('ferme'), built('cuisine'), built('marche'), built('carriere'),
  built('scierie'), built('pompe'), { id: 'j1', open: 'chantier', done: (S) => S.stage >= 1 },
  { id: 'b_centrale', build: 'biomasse', done: (S) => S.buildings.some((b) => def(b).serv?.courant && !b.far) }, built('menuiserie'), { id: 'tech', open: 'habitants', done: (S) => S.buildings.some((b) => b.lvl > 1 && b.type === 'residence') },
  { id: 'j2', open: 'chantier', done: (S) => S.stage >= 2 }, built('labo'), built('cimenterie'), { id: 'recherche', open: 'recherche', done: (S) => S.techs.length >= 1 },
  { id: 'j3', open: 'chantier', done: (S) => S.stage >= 3 }, built('mine_fer'), built('tri'), built('maintenance'), built('acierie'),
  { id: 'equipe', open: 'habitants', done: (S) => S.buildings.some((b) => b.type === 'acierie') && S.flow?.jobs.t.have >= 8 },
  built('atelier'), stage(4),
  { id: 'niveau', see: 'acierie', up: true, done: (S) => S.stage >= 5 || S.buildings.some((b) => b.lvl >= 3 && b.type !== 'residence') }, { id: 'zone', zone: true, done: (S) => sectors(S) >= 1 },
  { id: 'vente', open: 'commerce', done: (S) => Object.keys(S.autosell).length > 0 || S.stage >= 5 },
  built('outillage'), built('ferme_fibres'), built('textile'), built('clinique'), stage(5), { id: 'navire', open: 'commerce', done: (S) => S.ships.length > 0 || S.stage >= 6 || Object.keys(S.partners).length > 0 },
  built('mecanique'), folk('inge', 3), signed('inde'), { id: 'cuivre', zone: 'cuivre', done: (S) => hasLand(S, 'cuivre') }, built('mine_cuivre'), { id: 'charbon', zone: 'charbon', done: (S) => hasLand(S, 'charbon') }, built('mine_charbon'), built('fonderie'), signed('russie'), stage(6),
  { id: 'sable', zone: 'sable', done: (S) => hasLand(S, 'sable') }, built('sabliere'), built('verrerie'), built('electronique'), signed('japon'), signed('coree'), stage(7),
  signed('usa'), built('ecole'), built('institut'), folk('savant', 4), stage(8), signed('chine'), signed('allemagne'), built('mine_niobium'), stage(9), built('mine_tungstene'), built('puits_gaz'), built('usine_he'), stage(10), stage(11), built('mine_lithium'), stage(12),
  aim('derniere', (S) => S.done.includes('derniere'), 'iter'), aim('demontage', (S) => siteFree(S) || SITE_KEYS.every((k) => S.sites[k]), 'iter'),
  aim('projets', (S) => made(S, 'projets') + (S.nat?.done.length || 0) >= MISSIONS_FOR_CITIES), built('assemblage'), built('fusion'), aim('villes', (S) => made(S, 'villes') >= CITIES_FOR_END), aim('releve', (S) => S.done.includes('releve')),
];
export function currentGoal(S) { while (S.goal < GOALS.length && GOALS[S.goal].done(S)) S.goal += 1; return GOALS[S.goal] || null; }

/** La ville possède-t-elle une place sur ce gisement ? */
/** Terrain qu'un bâtiment réclame : un gisement, ou une terre fertile pour les fermes. */
export const groundOf = (type) => BUILDINGS[type].terrain || (BUILDINGS[type].field === 'champ' ? 'champ' : '');
export function hasLand(S, kind) { const t = terrain(S.seed); for (let i = 0; i < t.length; i += 1) if (t[i] === kind && mine(S, i % N, Math.floor(i / N))) return true; return false; }
/** Zone à acheter pour obtenir ce gisement (ou de la place si `kind` est vide) : la mieux fournie, sinon celle qui y mène. Sans matière demandée, la plus dégagée. */
export function zoneFor(S, kind) {
  const all = Array.from({ length: ZONES }, (_, z) => ({ z, n: zoneContent(S.seed, z), box: zoneBox(z) })); const rich = (o) => (typeof kind === 'string' ? o.n[kind] || 0 : 144 - Object.values(o.n).reduce((a, x) => a + x, 0)); const far = all.filter((o) => rich(o) >= 6).map((o) => o.box);
  return all.filter((o) => zoneOpen(S, o.z)).map((o) => ({ z: o.z, v: rich(o) >= 6 ? 1000 + rich(o) : -Math.min(...far.map((f) => Math.hypot(f[0] - o.box[0], f[1] - o.box[1])), 999) })).sort((a, b) => b.v - a.v)[0]?.z ?? -1;
}
/** Bâtiment à ajouter en premier pour produire davantage d'une ressource : remonte jusqu'au vrai maillon faible. */
export function bottleneck(S, r, F = S.flow) {
  for (const b of S.buildings) { if (!running(b) || !def(b).out?.[r]) continue; const f = F.b.get(b.id); const u = f?.causes[0]; if (u?.k === 'usure') return serviceFix(S, 'entretien'); if (u?.k === 'travail' && u.v < 0.7 && !S.land && Object.keys(def(b).jobs || {}).some((j) => F.jobs[j].need > F.jobs[j].have + 0.5 && j !== 'o')) return { open: 'habitants', res: r }; const s = f?.causes.find((x) => SERVICES[x.k] && x.k !== 'courant' || x.k === 'courant' && x.v < 0.6); if (s && s.v < 0.95) return serviceFix(S, s.k); const c = f?.causes.find((x) => x.k === 'intrant'); if (c && c.v < 0.95) return bottleneck(S, c.res, F); }
  if (PARTS[r] && !S.land) return { open: 'pays', land: PARTS[r].land, res: r }; const type = makerOf(S, r); const idle = S.buildings.find((b) => b.type === type && !running(b) && !b.far);
  return idle ? { idle: idle.id, res: r } : groundOf(type) && !hasLand(S, groundOf(type)) ? { zone: groundOf(type), res: r } : { build: type, res: r };
}
/** Bâtiment qui fabrique une ressource sur ce territoire. */
export const makerOf = (S, r) => Object.keys(BUILDINGS).find((k) => (BUILDINGS[k].out?.[r] || BUILDINGS[k].waste?.[r]) && (S.land ? !BUILDINGS[k].partner && (BUILDINGS[k].land || S.land) === S.land : !BUILDINGS[k].land));
/** Remède à un service saturé : relancer une installation arrêtée, sinon en construire une. */
export function serviceFix(S, k) { const off = S.buildings.find((b) => def(b).serv?.[k] && !running(b) && !b.far); return off ? { idle: off.id } : { build: k === 'courant' ? plantFor(S) : SERVICES[k].maker }; }
/** Centrale qui convient à ce moment de la partie : celle dont la ville produit déjà le combustible, sans dépasser ce qu'elle récolte. */
export function plantFor(S) { const F = S.flow; const rich = (r, n) => F.r[r].cap > F.r[r].demand + n || S.stock[r] > 60 && F.r[r].cap > 0; if (S.stage >= 7 && rich('combustible', 0.3)) return 'nucleaire'; if (S.stage >= 6 && rich('gaz', 3)) return 'gaz'; if (S.stage >= 5 && rich('charbon', 3)) return 'centrale'; return 'biomasse'; }
/** Produits dont la place est prise et que la ville n'utilise pas assez vite : leurs usines ralentissent. */
export const fullOf = (S) => RES_KEYS.filter((r) => { if (RES[r].part || S.flow.r[r].cap <= S.flow.r[r].demand + 0.5 || S.stock[r] < 0.5) return false; const top = capFor(S, r); return top > 0 && S.stock[r] >= top - 0.5; });
/** Courant : une coupure tout de suite, un combustible qui manque, ou une ville qui vit surtout de l'achat. */
function powerAlerts(S, F, A) {
  const P = F.power; const dry = Object.keys(P.dry)[0]; const trip = S.buildings.find((b) => b.trip); if (trip) A.push({ id: 'reacteur', big: true, n: 1, at: trip.id, fix: { idle: trip.id } });
  if (dry) A.push({ id: 'fuel', res: dry, big: P.short > 0.05, n: Math.round(P.dry[dry].v * 100), fix: bottleneck(S, dry) });
  if (P.short > 0.05 && !(S.relief > 0)) A.push({ id: 'courant', big: S.sat.courant < NEEDS.low, n: Math.ceil(P.short), min: Math.ceil(S.relief / 60), fix: serviceFix(S, 'courant') });
  const old = S.buildings.find((b) => b.old); if (old) A.push({ id: 'choix_centrale', big: old.free < 600, n: S.buildings.filter((b) => b.old).length, at: old.id, min: Math.max(1, Math.ceil((old.free || 0) / 60)), fix: { idle: old.id } });
}
export function alerts(S) {
  const F = S.flow; const A = []; if (!F) return A;
  if (S.sat.repas < NEEDS.ok || (F.r.repas.made < F.r.repas.demand - 0.05 && (S.stock.repas < reserveOf(S, 'repas') * 0.4 || S.stock.repas / (F.r.repas.demand - F.r.repas.made) < SOON))) A.push({ id: 'repas', soon: S.sat.repas >= NEEDS.ok, big: S.sat.repas < NEEDS.low, n: Math.round(S.sat.repas * 100), min: Math.max(1, Math.round(S.stock.repas / Math.max(0.05, F.r.repas.demand - F.r.repas.made))), fix: bottleneck(S, 'repas') });
  const far = S.buildings.filter((b) => b.far); if (far.length) A.push({ id: 'route', big: true, n: far.length, fix: { roads: far[0].id } });
  if (!S.land && S.siteFar && S.prep !== 0 && S.slot !== 'libre') A.push({ id: 'chantier_route', big: S.prep == null || !!S.paid, fix: { site: true } });
  if (F.cov.commerce < NEEDS.ok) A.push({ id: 'commerce', n: Math.round(F.cov.commerce * 100), fix: { build: 'marche' } });
  for (const [k, type] of [['sante', 'clinique'], ['savoirs', 'ecole']]) if (F.cov[k] < NEEDS.ok) A.push({ id: k, n: Math.round(F.cov[k] * 100), fix: { build: type } });
  for (const r of ['mobilier', 'vetements', 'electronique']) if (S.sat[r] < NEEDS.ok) A.push({ id: r, n: Math.round(S.sat[r] * 100), fix: bottleneck(S, r) });
  for (const k of SERVICE_KEYS) { const v = F.serv[k]; if (k === 'courant') { powerAlerts(S, F, A); continue; } if (k !== 'entretien' && v.need > v.cap + 0.05) A.push({ id: k, big: S.sat[k] < NEEDS.low && !(S.relief > 0), n: Math.ceil(v.need - v.cap), min: Math.ceil(S.relief / 60), fix: serviceFix(S, k) }); }
  const worn = S.buildings.filter((b) => (b.hp ?? 1) < 0.75); if (worn.length && F.serv.entretien.need > F.serv.entretien.cap + 0.05) A.push({ id: 'entretien', big: worn.some((b) => b.hp < 0.5), n: worn.length, fix: serviceFix(S, 'entretien') });
  if (F.airHomes) A.push({ id: 'air', n: F.airHomes, min: Math.round(F.airLost), fix: { build: 'parc' } });
  for (const k of JOBS) if (F.jobs[k].need > F.jobs[k].have + 0.05) A.push({ id: `jobs_${k}`, big: false, n: Math.ceil(F.jobs[k].need - F.jobs[k].have), fix: k === 'o' ? { build: 'residence' } : { open: 'habitants' } });
  if (F.net < 0) A.push({ id: 'solde', big: S.credits < -F.net * 3, n: Math.round(-F.net), min: Math.floor(S.credits / -F.net), fix: { open: 'bilan' } });
  const off = S.buildings.filter((b) => b.susp); if (off.length) A.push({ id: 'veille', big: true, n: off.length, fix: { idle: off[0].id } });
  const full = fullOf(S); if (full.length) A.push({ id: 'stock', n: full.length, list: full, fix: { build: RES[full[0]].danger ? 'depot' : 'entrepot' } });
  const bare = safeCap(S) ? null : S.buildings.find((b) => running(b) && Object.keys(def(b).out || {}).some((r) => RES[r].danger)); if (bare) A.push({ id: 'coffre', big: false, n: 1, at: bare.id, fix: { build: 'depot' } });
  return A;
}
/** Manques d'une usine : la première matière qui fait défaut dans sa chaîne, avec le bâtiment qui l'attend. Les besoins des habitants sont déjà dans `alerts`. */
export function shortages(S) {
  const F = S.flow; const out = new Map(); if (!F) return [];
  for (const b of S.buildings) {
    if (!running(b) || def(b).homes) continue; const f = F.b.get(b.id); const c = f?.causes.find((x) => x.k === 'intrant' && x.v < 0.6); if (!c || f.want < 0.5 || F.r[f.res].made >= F.r[f.res].demand && S.stock[f.res] >= 4) continue;
    let r = c.res; for (let i = 0; i < 6; i += 1) { const up = S.buildings.map((x) => running(x) && def(x).out?.[r] && F.b.get(x.id)?.causes.find((y) => y.k === 'intrant' && y.v < 0.6)).find(Boolean); if (!up) break; r = up.res; }
    if (!out.has(r)) out.set(r, { id: `res_${r}`, res: r, at: b.id, type: b.type, made: F.r[r].made, want: F.r[r].demand, fix: bottleneck(S, r) });
  }
  return [...out.values()];
}

/** Bâtiments d'une chaîne, du gisement au produit : [{ type, res }]. */
export function chainOf(S, r, out = []) {
  const type = makerOf(S, r); if (!type || out.some((x) => x.type === type)) return out;
  for (const i of Object.keys(BUILDINGS[type].in || {})) chainOf(S, i, out); out.push({ type, res: r }); return out;
}
/** Où en est un maillon : 'ok', 'stop' (construit mais arrêté ou sans route), 'no' (à construire), 'land' (pays à signer), 'later'. */
export function linkState(S, type) {
  const d = BUILDINGS[type]; if (d.partner && !S.land) return { n: 0, land: d.partner, state: S.partners[d.partner] ? 'ok' : S.stage < LANDS[d.partner].from ? 'later' : 'land' };
  const all = S.buildings.filter((b) => b.type === type); if (!all.length) return { n: 0, state: S.stage < (d.from || 0) ? 'later' : 'no' }; return { n: all.length, state: all.some((b) => running(b) && !b.far) ? 'ok' : 'stop' };
}
/** Tout ce que l'étape en cours réclame : matériaux et leurs chaînes, habitants, services, condition particulière. */
export function prereqs(S, st) {
  const F = S.flow; const mats = Object.entries(st.need).map(([r, q]) => { const got = Math.min(q, S.site[r] || 0); return { r, q, got, ok: q - got <= 0.01, rate: F.r[r].use.chantier || 0, chain: chainOf(S, r).map((l) => ({ ...l, ...linkState(S, l.type) })) }; });
  const links = new Map(mats.filter((m) => !m.ok).flatMap((m) => m.chain).filter((l) => !l.land).map((l) => [l.type, l])); const jobs = {}; const serv = {};
  for (const l of links.values()) { const d = BUILDINGS[l.type]; const miss = l.n ? 0 : 1; for (const [k, n] of Object.entries(d.jobs || {})) jobs[k] = (jobs[k] || 0) + n * miss; for (const [k, n] of Object.entries(d.use || {})) serv[k] = (serv[k] || 0) + n * miss; }
  const row = (k, need, have) => ({ k, need: Math.ceil(need - 0.05), have: Math.floor(have + 0.05), ok: need <= have + 0.05 });
  const list = { mats, jobs: JOBS.filter((k) => k in jobs).map((k) => row(k, F.jobs[k].need + jobs[k], F.jobs[k].have)), serv: SERVICE_KEYS.filter((k) => k in serv).map((k) => row(k, steady(F, k).need + serv[k], steady(F, k).cap)), cond: [] };
  if (st.service) list.cond.push({ k: st.service, ok: S.buildings.some((b) => def(b).serv?.[st.service] && running(b)) }); if (st.cond === 's') list.cond.push({ k: 's', ok: F.hab[3] >= SCIENTISTS, need: SCIENTISTS, have: Math.floor(F.hab[3]) });
  const all = mats.reduce((n, m) => n + m.got / m.q, 0) / Math.max(1, mats.length); return { ...list, part: all };
}
