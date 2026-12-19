// Quêtes (façon Production Chain Tycoon) : 3 visibles à la fois, en haut à droite. Les premières
// apprennent les bases, puis chaque étape du chantier amène les quêtes de ses nouveaux bâtiments,
// une commande d'un village et l'étape suivante. Récompenses en ressources, parfois une zone ou
// un bâtiment offert.

import { BUILDINGS, RES, ZONES } from './data.js';
import { TOWNS } from './world.js';
import * as G from './sim.js';

const nb = (S, t) => G.count(S, t);
const lvl = (S, t) => Math.max(0, ...S.buildings.filter((b) => b.type === t).map((b) => b.lvl));
const made = (S, r) => S.stats.made[r] || 0;
const part = (cost, k) => Object.fromEntries(Object.entries(cost).map(([r, n]) => [r, Math.max(5, Math.ceil(n * k))]));
const round = (n) => { const p = 10 ** Math.max(0, Math.floor(Math.log10(n)) - 1); return Math.ceil(n / p) * p; };
const town = (i) => TOWNS[i % TOWNS.length];

const build = (id, t, n, reward, extra = {}) => ({ id, icon: '🔨', type: t, text: n > 1 ? `Construis ${n} × ${BUILDINGS[t].name.toLowerCase()}` : `Construis : ${BUILDINGS[t].name}`, progress: (S) => Math.min(1, nb(S, t) / n), reward, ...extra });
const level = (id, t, n, reward) => ({ id, icon: '⬆️', type: t, text: `Améliore : ${BUILDINGS[t].name} au niveau ${n}`, progress: (S) => Math.min(1, lvl(S, t) / n), reward });
const make = (id, r, n, reward) => ({ id, icon: '🏭', res: r, text: `Produis ${n} ${RES[r].name.toLowerCase()}`, progress: (S) => Math.min(1, made(S, r) / n), reward });
const deliver = (id, ti, r, n, reward, extra = {}) => ({ id, icon: '🏘️', res: r, deliver: { [r]: n }, town: town(ti).name, text: `${town(ti).name} demande ${n} ${RES[r].name.toLowerCase()}`, progress: (S) => Math.min(1, (S.stock[r] || 0) / n), reward, ...extra });
const stage = (id, k, name, reward, extra = {}) => ({ id, icon: '🏗️', stage: k, text: `Chantier : ${name}`, progress: (S) => (S.stage > k ? 1 : S.stage === k && S.stageBusy ? 0.9 : 0), reward, ...extra });
const zone = (id, z, reward) => ({ id, icon: '🛒', zone: z, text: `Achète la zone : ${ZONES[z].name}`, progress: (S) => (G.zoneOwned(S, z) ? 1 : 0), reward });

function list(S) {
  const st = G.stages(S);
  const Q = [];
  if (S.site === 'cadarache') {
    Q.push(
      build('scierie', 'scierie', 1, { bois: 15 }),
      build('carriere', 'carriere', 1, { bois: 10, pierre: 10 }),
      { id: 'harvest', icon: '👆', text: 'Touche 5 fois une forêt ou une colline', progress: (s) => Math.min(1, s.stats.harvest / 5), reward: { bois: 10, pierre: 5 } },
      build('scierie2', 'scierie', 2, { pierre: 15 }),
      build('moulin', 'moulin', 1, { bois: 25 }),
      build('menuiserie', 'menuiserie', 1, { bois: 20, pierre: 10 }),
      make('planches', 'planches', 30, { planches: 15 }),
      level('scierie-l2', 'scierie', 2, { bois: 40 }),
      build('pylone', 'pylone', 1, { pierre: 20 }),
      deliver('sp-planches', 0, 'planches', 40, { pierre: 20 }, { zoneGift: 1, extraText: 'Cadeau : la zone de Saint-Paul' }),
    );
  }
  const offset = S.site === 'cadarache' ? 0 : 9;
  for (let k = 0; k < st.length; k += 1) {
    const need = st[k].need;
    const u = offset + k * (S.site === 'cadarache' ? 1 : 2);
    // Bâtiments débloqués à ce niveau (le niveau 0 est déjà couvert par les premières quêtes).
    const fresh = Object.keys(BUILDINGS).filter((t) => BUILDINGS[t].unlock != null && BUILDINGS[t].unlock > (k ? offset + (k - 1) * (S.site === 'cadarache' ? 1 : 2) : -1) && BUILDINGS[t].unlock <= u && !['route', 'entrepot'].includes(t));
    if (S.site !== 'cadarache' || k > 0) for (const t of fresh) if (!Q.some((q) => q.id === t)) Q.push(build(t, t, 1, part(BUILDINGS[t].cost, 0.3)));
    // Zones que l'ère de cette étape ouvre (à la première étape de l'ère)
    if (S.site === 'cadarache' && (k === 0 || st[k - 1].era !== st[k].era)) ZONES.forEach((z, i) => { if (z.era === st[k].era && i !== 4 && i !== 1) Q.push(zone(`zone${i}`, i, part(z.cost, 0.15))); });
    // Commande d'un village : une ressource du niveau, contre un coup de pouce pour le chantier.
    const prodRes = fresh.map((t) => G.mainOut(t)).filter((r) => r && !(r in need));
    const r = prodRes[prodRes.length - 1] || Object.keys(need)[0];
    if (k > 0 || S.site !== 'cadarache') Q.push(deliver(`town${k}`, k + 1, r, round(Math.max(30, (need[Object.keys(need)[0]] || 100) * 0.15)), part(need, 0.12)));
    const gift = fresh.find((t) => BUILDINGS[t].kind === 'gather') || fresh[0];
    Q.push(stage(`stage${k}`, k, st[k].name, gift ? {} : part(need, 0.1), gift ? { freeGift: gift, extraText: `Cadeau : 1 ${BUILDINGS[gift].name.toLowerCase()} offert(e)` } : {}));
  }
  return Q;
}

let cache = null; let cacheKey = '';
export function questList(S) {
  const key = `${S.site}|${S.meta.points}`;
  if (key !== cacheKey) { cache = list(S); cacheKey = key; }
  return cache;
}
/** Les 3 quêtes visibles : les premières non récupérées. */
export function activeQuests(S) {
  const out = [];
  for (const q of questList(S)) { if (S.quests.claimed.includes(q.id)) continue; out.push(q); if (out.length >= 3) break; }
  return out;
}
export const questReady = (S, q) => (q.deliver ? G.canAfford(S, q.deliver) : q.progress(S) >= 1);
export function claim(S, q) {
  if (!questReady(S, q) || S.quests.claimed.includes(q.id)) return false;
  if (q.deliver) for (const [r, n] of Object.entries(q.deliver)) S.stock[r] = Math.max(0, S.stock[r] - n);
  for (const [r, n] of Object.entries(q.reward || {})) { S.stock[r] = (S.stock[r] || 0) + n; if (!S.known.includes(r)) S.known.push(r); }
  if (q.zoneGift != null) G.giveZone(S, q.zoneGift);
  if (q.freeGift) S.free[q.freeGift] = (S.free[q.freeGift] || 0) + 1;
  S.quests.claimed.push(q.id);
  return true;
}
/** Où montrer la quête sur la carte (case à toucher). */
export function questTarget(S, q) {
  if (q.type) { const b = S.buildings.find((x) => x.type === q.type); if (b && q.icon === '⬆️') return { c: b.c, r: b.r, size: G.sizeOf(b) }; const v = G.validTiles(S, q.type); if (v.length) return { c: v[0][0], r: v[0][1], size: G.sizeOfType(q.type), place: q.type }; }
  if (q.stage != null || q.deliver) { const b = G.find(S, 'chantier'); return { c: b.c, r: b.r, size: G.sizeOf(b) }; }
  return null;
}
