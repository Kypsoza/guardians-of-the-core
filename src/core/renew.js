// Passage d'une partie déjà commencée aux règles de la 0.9 (demande de Bastien, 28/12) : carte entière, relief, fret réel, contrats de centrales.
// Rien de bâti à Cadarache ne disparaît. Ce qui ne sert plus est remboursé en entier, et un délai laisse le temps de rééquilibrer.
import { BUILDINGS, LANDS, PARTS, RES, RES_KEYS, zonePrice } from './data.js';
import { GEN, baseOf } from './relief.js';
import { keepFlat } from './world.js';
import { settle } from './region.js';
import { compute } from './economy.js';
import { relink } from './commands.js';
import { lockSite } from './site.js';
import { groveOf, GROVE } from './forest.js';
import { convert, eats, forecast, landLeft, stockOf, SITE } from './fret.js';
import { resumePact } from './pacts.js';
import { NATIONS } from './atlas.js';
import { priceBack } from './remap.js';
import { TERRAIN, TRADE, SCHEMA, openMap } from './ten.js';

/** Délai de rééquilibrage, en secondes de jeu présent : convois de fret offerts, aucune perte de distance, matières complétées. */
export const GRACE = 2700; const FIRST = 10; // minutes de matières déjà posées chez chaque partenaire
const sum = (o) => Object.values(o).reduce((a, b) => a + b, 0);
/** Cette partie suit-elle encore les règles d'avant ? */
export const dated = (S) => !S.land && !/^essai-/.test(S.slot || '') && (!openMap(S) || (S.tradeVersion || 1) < TRADE || Object.values(S.partners || {}).some((P) => !P.fret));

/** Bois qu'une cabane peut tirer sans fin de ses parcelles, par minute. */
const lasting = (S, b) => (groveOf(S, b).length * GROVE.wood * 60) / (GROVE.cut + GROVE.young);
/** Rend le résumé de ce qui a changé, ou null si la partie est déjà à jour. */
export function renew(S) {
  if (!dated(S)) { ground(S); return null; } const played = S.time > 60; relink(S); S.flow = compute(S); const was = S.flow; const cash = S.credits; const out = { zones: 0, zcash: 0, lands: [], lcash: 0, gone: 0, pact: '', wood: false, min: GRACE / 60 }; const rate = {};
  const sawn = S.buildings.filter((b) => b.trees != null).map((b) => [b, was.b.get(b.id)?.rate || 0]);
  if (!openMap(S)) {
    // La région s'ouvre en entier. Les zones déjà prises gardent leur sol au détail près, le relief apparaît autour.
    const paid = Math.max(0, S.zones.length - (S.zgift || 0)); for (let i = 0; i < paid; i += 1) out.zcash += zonePrice(i); out.zones = S.zones.length; S.flat = [...S.zones]; S.seed = baseOf(S.seed) + 2 * GEN; S.zones = []; delete S.zfree; delete S.zgift; if (S.flags) delete S.flags.distances; S.terrainVersion = TERRAIN; if (!(S.prep != null && S.prep < 1)) lockSite(S); ground(S);
  }
  // Une centrale commencée dans la ville d'un pays devient un contrat, à la même phase et avec les mêmes pièces posées.
  const now = S.nat?.now; const N = now && S.nat.at[now]; const L0 = now && S.lands[now]; const open = N && L0 ? { step: N.step, site: { ...L0.site }, hold: L0.hold || 0, opt: N.inv || '' } : null;
  if (S.nat) { const C = S.nat.convoy; if (C) S.stock[C.r] += C.q; S.nat.convoy = null; if (open) { S.nat.now = null; delete S.nat.at[now]; } }
  S.tradeVersion = TRADE;
  for (const [land, P] of Object.entries(S.partners || {})) {
    if (P.fret) continue; const L = S.lands[land]; const off = P.off; let more = 0; if (L) { for (const b of L.buildings) if (!BUILDINGS[b.type].fixed && !BUILDINGS[b.type].homes) { more += priceBack(b); out.gone += 1; } const res = NATIONS[land].res; if (L.stock[res] > 0) { stockOf(S, land)[res] = (stockOf(S, land)[res] || 0) + L.stock[res]; L.stock[res] = 0; } }
    const had = Object.fromEntries(LANDS[land].lines.map((r) => [r, P.mode === 'self' ? P.avg?.[r] || 0 : was.b.get(`p_${r}`)?.rate || 0])); const r = convert(S, land); if (r.error) continue; S.credits += more - r.p.back; out.lcash += more; out.lands.push(land); if (off) P.off = true;
    const K = stockOf(S, land); if (landLeft(S, land) <= 1e-9) for (const i of RES_KEYS) if (K[i] > 0 && !RES[i].nation && !PARTS[i]) { S.stock[i] += K[i]; delete K[i]; } // ce pays a tout livré : ses matières reviennent en ville
    for (const [i, q] of Object.entries(eats(S, land))) K[i] = Math.max(K[i] || 0, Math.min(SITE.room, q * FIRST)); const f = forecast(S, land); for (const x of f.lines) { const d = had[x.r] - x.cap * Math.min(1, f.haul); if (d > 0.01) rate[x.r] = (rate[x.r] || 0) + d; }
  }
  if (open && S.partners[now]?.fret) { resumePact(S, now, open); out.pact = now; }
  // La forêt vit maintenant parcelle par parcelle : ce qu'une cabane ne pourra plus couper sans fin est livré pendant le délai.
  const lost = sawn.reduce((n, [b, q]) => n + Math.max(0, q - lasting(S, b)), 0); if (lost > 0.05) { rate.bois = (rate.bois || 0) + lost; out.wood = true; }
  S.undo = null; S.schema = SCHEMA; S.credits = Math.max(0, S.credits); if (S.flags) delete S.flags.dix;
  if (played) { S.credits += out.zcash; S.grace = GRACE; if (sum(rate) > 0) S.lend = { left: Math.max(GRACE, S.lend?.left || 0), rate: { ...S.lend?.rate, ...rate }, far: S.lend?.far || [] }; out.cash = Math.round(S.credits - cash); S.flags.neuf = out; } else S.credits = cash;
  relink(S); S.flow = compute(S); return out;
}
/** À rappeler à chaque ouverture : le sol d'une ancienne ville dépend des zones qu'elle avait. */
export const ground = (S) => { settle(S); if (S.flat) keepFlat(S.seed, S.flat); };
