// Rythmes de l'économie (0.7) : gisements qui faiblissent, saisons du marché, nouvelles, crises annoncées, prix fixés à l'avance.
// Rien ne recule pendant une absence, et rien ne ferme jamais une mine : un gisement garde toujours au moins la moitié de sa force.
import { turn, took } from './calm.js';
import { BUILDINGS, RES } from './data.js';
import { seasonOf, SEASON_LENGTH } from './chapters.js';

const root = (S) => S.root || S;
// --- Gisements : ils baissent doucement jusqu'à la moitié, et une recherche les ranime
export const DIG = { low: 0.5, span: 240, better: 0.85, slower: 480 }; // minutes de travail à plein régime avant le minimum
export const digs = (type) => { const k = BUILDINGS[type]?.terrain; return !!k && k !== 'foret'; };
const revived = (S) => root(S).techs?.includes('filon');
export function digOf(S, b) { if (!b.dug || !digs(b.type)) return 1; const r = revived(S); return 1 - (1 - (r ? DIG.better : DIG.low)) * Math.min(1, b.dug / (r ? DIG.slower : DIG.span)); }
function digging(S, F, m, ev) { for (const b of S.buildings) if (digs(b.type)) { const x = F.b.get(b.id)?.x || 0; if (!x) continue; b.dug = (b.dug || 0) + x * m; if (!root(S).flags.filon && digOf(S, b) < 0.8) { root(S).flags.filon = true; ev.push({ type: 'gisement', id: b.id, building: b.type }); } } }

// --- Saisons du marché : chaque saison a ses produits recherchés
export const SEASON_PRICE = [
  { bois: 0.1, pierre: 0.12, beton: 0.12, verre: 0.12, fibres: -0.1, vetements: -0.08 }, { repas: 0.22, plastique: 0.08, verre: 0.06, liege: 0.1, ble: -0.12, gaz: -0.18, charbon: -0.18 },
  { ble: -0.2, mobilier: 0.14, liege: 0.12, outils: 0.08, medicaments: 0.08, repas: -0.06 }, { gaz: 0.28, charbon: 0.28, vetements: 0.22, medicaments: 0.15, ble: 0.15, hydrogene: 0.15, bois: 0.08, pierre: -0.12, beton: -0.1 },
];
export const seasonPrice = (r, at) => { const t = at / SEASON_LENGTH; const i = Math.floor(t) % 4; const f = t % 1; const a = SEASON_PRICE[i][r] || 0; return f < 0.85 ? a : a + ((SEASON_PRICE[(i + 1) % 4][r] || 0) - a) * ((f - 0.85) / 0.15); };
/** Produits portés par la saison en cours, du plus recherché au moins recherché. */
export const inSeason = (S) => Object.entries(SEASON_PRICE[seasonOf(S)]).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]).map(([r]) => r);

// --- Petites nouvelles : chacune explique un changement de prix. `k` : effet sur le prix, pendant `min` minutes
export const NEWS = {
  fonderie_arret: { r: ['acier', 'alliage'], k: 0.35, min: 8 }, tempete_mer: { r: ['gaz', 'charbon'], k: 0.3, min: 8 }, belle_recolte: { r: ['ble', 'repas'], k: -0.25, min: 9 }, grand_chantier: { r: ['beton', 'pierre', 'poutre'], k: 0.3, min: 10 },
  mode_verte: { r: ['vetements', 'liege', 'bois'], k: 0.28, min: 9 }, puces: { r: ['electronique', 'silicium'], k: 0.4, min: 8 }, nouveau_filon: { r: ['cuivre', 'fer'], k: -0.25, min: 9 }, demenagements: { r: ['mobilier', 'verre'], k: 0.3, min: 9 },
  rhume: { r: ['medicaments', 'repas'], k: 0.32, min: 8 }, voitures: { r: ['aluminium', 'lithium', 'plastique'], k: 0.3, min: 10 }, stocks_pleins: { r: ['outils', 'pieces'], k: -0.22, min: 8 }, aimants: { r: ['terres', 'conducteur', 'niobium'], k: 0.35, min: 9 },
};
export const NEWS_KEYS = Object.keys(NEWS); const NEWS_EVERY = [420, 720];
const known = (S, r) => (S.made?.[r] || 0) > 0 || (S.stock?.[r] || 0) > 1 || S.autobuy?.[r] > 0;
export const newsNow = (S) => { const w = root(S).wire; return w && w.end > root(S).time ? w : null; };
const newsOf = (S, r) => { const w = newsNow(S); return w && NEWS[w.id].r.includes(r) ? NEWS[w.id].k * Math.min(1, (w.end - root(S).time) / 60) : 0; };

// --- Crises et périodes de croissance, annoncées cinq minutes avant
export const WAVES = { crise: { price: -0.2, perk: { foyers: -0.06 }, min: 10 }, essor: { price: 0.2, perk: { foyers: 0.08, ventes: 0.05 }, min: 10 } };
export const WAVE = { from: 3, notice: 300, every: [2700, 4500] };
export const waveNow = (S) => { const w = root(S).wave; return w && root(S).time >= w.at && root(S).time < w.at + WAVES[w.k].min * 60 ? w : null; };
const waveOf = (S) => { const w = waveNow(S); return w ? WAVES[w.k].price : 0; };
/** Tout ce que les saisons, les nouvelles et les crises font au prix d'un produit : 1 quand il ne se passe rien. */
export const cycleOf = (S, r) => (1 + seasonPrice(r, root(S).time)) * (1 + newsOf(S, r)) * (1 + waveOf(S));
export const cyclePerks = (S) => { const w = waveNow(S); return w ? [WAVES[w.k].perk] : []; };

// --- Accord à prix fixe : le prix d'un produit ne bouge plus pendant une heure de jeu
export const FIX = { time: 3600, max: 2, from: 2, rest: 900 };
export const fixOf = (S, r) => { const f = root(S).fixed?.[r]; return f && f.end > root(S).time ? f : null; };
export const fixCount = (S) => Object.values(root(S).fixed || {}).filter((f) => f.end > root(S).time).length;
export const canFix = (S, r) => !S.land && S.stage >= FIX.from && RES[r].sale > 0 && !fixOf(S, r) && fixCount(S) < FIX.max && !((S.fixed?.[r]?.end || -1e9) + FIX.rest > S.time);
export function fixPrice(S, r, level) { if (!canFix(S, r)) return { error: 'type' }; S.fixed = { ...S.fixed, [r]: { v: Math.round(level * 100) / 100, end: S.time + FIX.time } }; return { ok: true, v: S.fixed[r].v }; }

const later = (S, [a, b], rand) => S.time + a + rand() * (b - a);
/** Fait avancer les rythmes. Appelé seulement quand le joueur est là. */
export function cycles(S, F, dt, m, rand, ev) {
  digging(S, F, m, ev); for (const L of Object.values(S.lands || {})) if (L.flow && S.partners[L.land]?.mode === 'self') digging(L, L.flow, m, ev);
  if (S.stage < 2 || S.prep != null) return;
  S.nextNews ??= later(S, NEWS_EVERY, rand); if (S.time >= S.nextNews && turn(S, 'nouvelle')) { S.nextNews = later(S, NEWS_EVERY, rand); const l = NEWS_KEYS.filter((k) => S.wire?.id !== k && NEWS[k].r.some((r) => known(S, r))); const id = l[Math.floor(rand() * l.length)]; if (id && !waveNow(S)) { took(S, 'nouvelle'); S.wire = { id, at: S.time, end: S.time + NEWS[id].min * 60 }; ev.push({ type: 'nouvelle', id, up: NEWS[id].k > 0, r: NEWS[id].r.find((r) => known(S, r)) }); } }
  if (S.stage < WAVE.from) return; S.nextWave ??= later(S, WAVE.every, rand);
  if (S.wave) { if (!S.wave.on && S.time >= S.wave.at) { S.wave.on = true; ev.push({ type: 'vague', k: S.wave.k }); } if (S.time >= S.wave.at + WAVES[S.wave.k].min * 60) { ev.push({ type: 'vague_fin', k: S.wave.k }); S.wave = null; S.nextWave = later(S, WAVE.every, rand); } }
  else if (S.time >= S.nextWave && turn(S, 'vague')) { took(S, 'vague'); S.waves = (S.waves || 0) + 1; S.wave = { k: S.waves % 2 ? 'essor' : 'crise', at: S.time + WAVE.notice }; ev.push({ type: 'vague_annonce', k: S.wave.k }); }
}
/** Pendant une absence, les échéances reculent d'autant. */
export function cyclesWait(S, dt) { if (S.wire) S.wire.end += dt; if (S.wave) S.wave.at += dt; if (S.nextWave) S.nextWave += dt; if (S.nextNews) S.nextNews += dt; for (const f of Object.values(S.fixed || {})) if (f.end > S.time - dt) f.end += dt; }
