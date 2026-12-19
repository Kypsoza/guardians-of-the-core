// Méta-jeu façon idle tycoon : étoiles (monnaie spéciale gagnée en jouant, jamais achetée),
// boost x2, missions du jour avec coffre, bonus de connexion, succès et managers à collectionner.
// Ce module ne dépend que des données : sim.js et main.js l'utilisent.

import { BUILDINGS, RES } from './data.js';

// --- Managers ----------------------------------------------------------------------------------
export const RARITY = {
  commun: { name: 'Commun', mult: 1.25, color: '#9aa7b8', weight: 60 },
  rare: { name: 'Rare', mult: 1.5, color: '#3fa6e0', weight: 28 },
  epique: { name: 'Épique', mult: 2, color: '#9b5de5', weight: 10 },
  legendaire: { name: 'Légendaire', mult: 3, color: '#ffb21f', weight: 2 },
};
// types : bâtiments qu'il peut diriger. Effet : production ×mult (×(1 + 0,1 par niveau en plus)).
export const MANAGERS = [
  { id: 'gerard', name: 'Gérard', job: 'Foreur', emoji: '⛏️', rarity: 'commun', types: ['mine_fer', 'mine_charbon'] },
  { id: 'nadia', name: 'Nadia', job: 'Carrière', emoji: '🪨', rarity: 'commun', types: ['carriere'] },
  { id: 'loic', name: 'Loïc', job: 'Meunier', emoji: '💧', rarity: 'commun', types: ['moulin', 'barrage'] },
  { id: 'aiko', name: 'Aiko', job: 'Bétonnière', emoji: '🏗️', rarity: 'commun', types: ['cimenterie'] },
  { id: 'paulo', name: 'Paulo', job: 'Fondeur', emoji: '🔥', rarity: 'rare', types: ['acierie'] },
  { id: 'sun', name: 'Sun-hee', job: 'Électricienne', emoji: '⚡', rarity: 'rare', types: ['centrale_charbon', 'centrale_fission', 'barrage'] },
  { id: 'ravi', name: 'Ravi', job: 'Tréfileur', emoji: '🧵', rarity: 'rare', types: ['trefilerie'] },
  { id: 'olga', name: 'Olga', job: 'Prospectrice', emoji: '🔎', rarity: 'rare', types: ['mine_fer', 'mine_charbon', 'mine_cuivre', 'mine_uranium', 'carriere'] },
  { id: 'kenji', name: 'Kenji', job: 'Bobineur', emoji: '🧲', rarity: 'epique', types: ['bobinage'] },
  { id: 'helene', name: 'Hélène', job: 'Métallurgiste', emoji: '⚙️', rarity: 'epique', types: ['acierie', 'trefilerie', 'cimenterie'] },
  { id: 'mateo', name: 'Mateo', job: 'Chercheur', emoji: '🧪', rarity: 'epique', types: ['labo', 'usine_deuterium'] },
  { id: 'ada', name: 'Ada', job: 'Directrice d’usine', emoji: '👑', rarity: 'legendaire', types: Object.keys(BUILDINGS).filter((t) => !BUILDINGS[t].fixed) },
];
export const managerById = (id) => MANAGERS.find((m) => m.id === id);
export const PACK_COST = 10; // étoiles

export function ensureMeta(S) {
  S.stars ??= 0;
  S.boostLeft ??= 0;
  S.stats ??= { built: 0, upgrades: 0, contracts: 0, delivered: {} };
  S.stats.delivered ??= {};
  S.managers ??= { owned: {}, assign: {} };
  S.ach ??= [];
  S.login ??= { last: null, streak: 0, pending: false };
  return S;
}

export function managerMult(S, b) {
  const id = S.managers?.assign?.[b.id];
  if (!id) return 1;
  const m = managerById(id); const own = S.managers.owned[id];
  if (!m || !own) return 1;
  return RARITY[m.rarity].mult * (1 + 0.1 * ((own.lvl || 1) - 1));
}

export function recruit(S, rnd = Math.random) {
  if (S.stars < PACK_COST) return null;
  S.stars -= PACK_COST;
  return grantRandomManager(S, rnd);
}
export function grantRandomManager(S, rnd = Math.random) {
  const total = Object.values(RARITY).reduce((a, r) => a + r.weight, 0);
  let x = rnd() * total; let rar = 'commun';
  for (const [k, r] of Object.entries(RARITY)) { if ((x -= r.weight) <= 0) { rar = k; break; } }
  const pool = MANAGERS.filter((m) => m.rarity === rar);
  const m = pool[Math.floor(rnd() * pool.length)];
  const own = S.managers.owned[m.id];
  if (own) { own.count += 1; if (own.count >= (own.lvl + 1)) { own.lvl += 1; own.count = 0; } }
  else S.managers.owned[m.id] = { lvl: 1, count: 0 };
  return { m, dup: !!own };
}
export function assignManager(S, mgrId, bId) {
  for (const [k, v] of Object.entries(S.managers.assign)) if (v === mgrId) delete S.managers.assign[k];
  if (mgrId) S.managers.assign[bId] = mgrId; else delete S.managers.assign[bId];
}

// --- Boost -------------------------------------------------------------------------------------
export const BOOST_COST = 5; export const BOOST_TIME = 600;
export const boostMult = (S) => (S.boostLeft > 0 ? 2 : 1);
export function buyBoost(S) {
  if (S.stars < BOOST_COST) return false;
  S.stars -= BOOST_COST; S.boostLeft = (S.boostLeft || 0) + BOOST_TIME; return true;
}

// --- Missions du jour --------------------------------------------------------------------------
const today = () => new Date().toISOString().slice(0, 10);
function seeded(seed) { let a = 0; for (const ch of seed) a = (a * 31 + ch.charCodeAt(0)) >>> 0; return () => ((a = (a * 1103515245 + 12345) >>> 0) / 4294967296); }
export function dailyMissions(S) {
  const day = today();
  if (S.daily?.day === day) return S.daily;
  const rnd = seeded(day + (S.meta?.cycle || 1));
  // Seulement des ressources que le joueur produit déjà (sinon la mission est impossible).
  const made = new Set((S.buildings || []).map((b) => BUILDINGS[b.type]).map((d) => d.res || (d.recipe && Object.keys(d.recipe.out)[0])).filter(Boolean));
  const resPool = Object.keys(RES).filter((r) => made.has(r));
  if (!resPool.length) resPool.push('sable');
  const r1 = resPool[Math.floor(rnd() * resPool.length)];
  const base = (k) => (k === 'built' || k === 'upgrades' || k === 'contracts' ? S.stats[k] : S.stats.delivered[k] || 0);
  const mk = (kind, key, target, text, stars, credits) => ({ kind, key, target, text, stars, credits, base: base(key), claimed: false });
  const scale = (1 + (S.stage || 0) * 0.8) * (1 + (S.era || 0) * 3);
  S.daily = {
    day, chest: false,
    missions: [
      mk('deliver', r1, Math.round((25 + rnd() * 25) * scale), `Livre ${'{n}'} ${RES[r1].name.toLowerCase()} (Siège ou chantier)`, 2, 150 * scale),
      mk('count', 'upgrades', 3 + Math.floor(rnd() * 3), `Fais ${'{n}'} améliorations`, 2, 120 * scale),
      rnd() < 0.5 && S.era >= 1 ? mk('count', 'contracts', 1 + Math.floor(rnd() * 2), `Remplis ${'{n}'} contrat(s) des partenaires`, 3, 200 * scale)
        : mk('count', 'built', 2 + Math.floor(rnd() * 2), `Construis ${'{n}'} bâtiments`, 3, 200 * scale),
    ],
  };
  return S.daily;
}
export function missionProgress(S, m) {
  const cur = m.kind === 'deliver' ? (S.stats.delivered[m.key] || 0) : S.stats[m.key];
  return Math.min(m.target, Math.max(0, cur - m.base));
}
export const CHEST = { stars: 10, credits: 500 };

// --- Bonus de connexion --------------------------------------------------------------------------
export const LOGIN_STARS = [2, 3, 4, 5, 6, 8, 15];
export function checkLogin(S) {
  const day = today();
  if (S.login.last === day) return false;
  const y = new Date(Date.now() - 864e5).toISOString().slice(0, 10);
  S.login.streak = S.login.last === y ? (S.login.streak % 7) + 1 : 1;
  S.login.last = day; S.login.pending = true;
  return true;
}

// --- Succès ------------------------------------------------------------------------------------
const delivered = (r) => (S) => S.stats.delivered[r] || 0;
export const ACHIEVEMENTS = [
  { id: 'b5', name: 'Premiers coups de pioche', desc: 'Construire 5 bâtiments', get: (S) => S.stats.built, n: 5, stars: 3 },
  { id: 'b15', name: 'Ville industrielle', desc: 'Construire 15 bâtiments', get: (S) => S.stats.built, n: 15, stars: 6 },
  { id: 'b30', name: 'Bâtisseur de Cadarache', desc: 'Construire 30 bâtiments', get: (S) => S.stats.built, n: 30, stars: 12 },
  { id: 'u10', name: 'Toujours mieux', desc: 'Faire 10 améliorations', get: (S) => S.stats.upgrades, n: 10, stars: 3 },
  { id: 'u50', name: 'Perfectionniste', desc: 'Faire 50 améliorations', get: (S) => S.stats.upgrades, n: 50, stars: 10 },
  { id: 'a100', name: 'Homme d’acier', desc: 'Livrer 100 aciers', get: delivered('acier'), n: 100, stars: 4 },
  { id: 'a1000', name: 'Forge géante', desc: 'Livrer 1 000 aciers', get: delivered('acier'), n: 1000, stars: 12 },
  { id: 'c100', name: 'Bétonneur', desc: 'Livrer 100 bétons', get: delivered('beton'), n: 100, stars: 4 },
  { id: 'k5', name: 'Diplomate', desc: 'Remplir 5 contrats', get: (S) => S.stats.contracts, n: 5, stars: 5 },
  { id: 'k25', name: 'Ami des 7 membres', desc: 'Remplir 25 contrats', get: (S) => S.stats.contracts, n: 25, stars: 12 },
  { id: 's1', name: 'Lumière !', desc: 'Électrifier le village', get: (S) => S.era, n: 1, stars: 5 },
  { id: 's2', name: 'Révolution industrielle', desc: 'Atteindre l’ère de l’atome', get: (S) => S.era, n: 2, stars: 8 },
  { id: 's3', name: 'Chercheur', desc: 'Atteindre l’ère de la recherche', get: (S) => S.era, n: 3, stars: 12 },
  { id: 's4', name: 'Bienvenue à ITER', desc: 'Lancer le chantier d’ITER', get: (S) => S.era, n: 4, stars: 20 },
  { id: 's5', name: 'Premier plasma', desc: 'Allumer ITER', get: (S) => S.era, n: 5, stars: 30 },
  { id: 'm3', name: 'Recruteur', desc: 'Posséder 3 managers', get: (S) => Object.keys(S.managers.owned).length, n: 3, stars: 5 },
  { id: 'm8', name: 'Grande équipe', desc: 'Posséder 8 managers', get: (S) => Object.keys(S.managers.owned).length, n: 8, stars: 12 },
];
