// Grands contrats : un client, trois livraisons de plus en plus dures, une image du projet qui avance.
// Une livraison en retard coûte une partie du prix et de la confiance, jamais le contrat. Le temps ne court pas pendant une absence.
import { RES, BUILDINGS } from './data.js';
import { linesOf } from './transit.js';

/** `min` : minutes par livraison. `gift` : technologie que ce client est seul à donner, à la deuxième confiance. */
export const CLIENTS = {
  tempete: { from: 2, min: 10, pay: 2.1, legs: [{ repas: 40, bois: 30 }, { repas: 60, pierre: 80 }, { repas: 60, bois: 50, beton: 40 }], gift: { equipe: 0.05 } },
  hopital: { from: 4, min: 15, pay: 1.8, legs: [{ vetements: 30, mobilier: 20 }, { vetements: 50, repas: 80 }, { vetements: 60, outils: 25, repas: 60 }], gift: { foyers: 0.06 } },
  tgv: { from: 5, min: 18, pay: 1.7, legs: [{ acier: 60, beton: 60 }, { acier: 90, poutre: 20 }, { acier: 80, electronique: 40, cuivre: 80 }], gift: { ventes: 0.1 } },
  spatial: { from: 7, min: 20, pay: 1.9, legs: [{ aluminium: 80, outils: 40 }, { aluminium: 120, electronique: 60 }, { pieces: 60, plastique: 80, helium: 40 }], gift: { savoir: 0.12 } },
  // Ces clients demandent un moyen d'expédier : le contrat se signe avant, le temps ne court qu'une fois l'ouvrage prêt.
  paquebot: { from: 3, via: 'port', min: 18, pay: 2, legs: [{ mobilier: 40, bois: 60 }, { acier: 40, mobilier: 50 }, { poutre: 15, vetements: 40, repas: 80 }], gift: { charges: 0.05 } },
  large: { from: 5, via: 'port', min: 20, pay: 1.9, legs: [{ acier: 80, beton: 80 }, { poutre: 30, cuivre: 60 }, { electronique: 40, pieces: 20 }], gift: { courant: 0.08 } },
  secours: { from: 6, via: 'aeroport', min: 14, pay: 2.1, legs: [{ repas: 80, vetements: 50 }, { vetements: 60, outils: 40 }, { repas: 100, electronique: 40 }], gift: { joie: 6 } },
  bolide: { from: 6, via: 'aeroport', min: 20, pay: 2, legs: [{ aluminium: 60, plastique: 50 }, { lithium: 40, electronique: 50 }, { pieces: 50, alliage: 60 }], gift: { usines: 0.05 } },
  expo: { from: 7, via: 'gare', min: 20, pay: 1.9, legs: [{ beton: 120, acier: 60 }, { mobilier: 80, silicium: 60 }, { electronique: 60, vetements: 80, repas: 100 }], gift: { foyers: 0.05 } },
};
/** L'ouvrage demandé par ce client est-il ouvert ? Une gare compte quand un train y passe. */
export const wayOpen = (S, k) => { const v = CLIENTS[k].via; if (!v) return true; if (v === 'gare') return linesOf(S).some((l) => l.k === 'train' && l.on); return S.buildings.some((b) => b.type === v && !b.far && !b.paused && !b.susp); };
export const CLIENT_KEYS = Object.keys(CLIENTS);
export const TRUST = 5; export const GIFT_AT = 2; export const LATE = 0.3; // part du prix perdue en retard
const REST = 600; // secondes avant qu'un client revienne avec une nouvelle demande
export const newDeals = () => ({ run: null, trust: {}, done: {}, rest: {}, gifts: [] });
const box = (S) => (S.deals ??= newDeals());
export const trustOf = (S, k) => S.deals?.trust[k] || 0;
/** Une grande ville reçoit de plus grandes commandes. La taille est fixée à la signature. */
export const orderSize = (S) => Math.max(1, Math.min(8, Math.round((S.flow?.pop || 0) / 125) / 2));
const sizeNow = (S, k) => (S.deals?.run?.k === k && S.deals.run.size) || orderSize(S);
/** Ce que demande une livraison : un client qui a confiance commande plus, et paie mieux. */
export const legOf = (S, k, i, trust = trustOf(S, k)) => Object.fromEntries(Object.entries(CLIENTS[k].legs[i]).map(([r, q]) => [r, Math.round((q * sizeNow(S, k) * (1 + 0.3 * trust)) / 5) * 5]));
export const payOfLeg = (S, k, i, trust = trustOf(S, k)) => Math.round((Object.entries(legOf(S, k, i, trust)).reduce((n, [r, q]) => n + q * RES[r].price, 0) * CLIENTS[k].pay * (1 + 0.08 * trust)) / 10) * 10;
/** 'plus_tard', 'pause' (le client prépare sa prochaine demande), 'cours', 'occupe' (un autre contrat est en route) ou 'pret'. */
export function clientState(S, k) { const D = S.deals; if (S.stage < CLIENTS[k].from) return 'plus_tard'; if (D?.run?.k === k) return 'cours'; if ((D?.rest[k] || 0) > S.time) return 'pause'; return D?.run ? 'occupe' : 'pret'; }
export function startDeal(S, k) { const D = box(S); if (S.land || !CLIENTS[k] || clientState(S, k) !== 'pret') return { error: 'type' }; D.run = { k, leg: 0, got: {}, left: CLIENTS[k].min * 60, trust: trustOf(S, k), size: orderSize(S), late: false }; return { ok: true }; }
/** Renoncer coûte un point de confiance. Ce qui est déjà payé reste payé. */
export function dropDeal(S) { const D = box(S); if (!D.run) return { error: 'type' }; const { k } = D.run; D.trust[k] = Math.max(0, trustOf(S, k) - 1); D.rest[k] = S.time + REST; D.run = null; return { ok: true }; }
export const legNow = (S) => { const R = S.deals?.run; return R ? legOf(S, R.k, R.leg, R.trust) : null; };
export const leftOf = (S, r) => { const n = legNow(S)?.[r]; return n ? Math.max(0, n - (S.deals.run.got[r] || 0)) : 0; };
/** Reçoit ce que la ville a livré pendant ce pas, puis règle la livraison quand elle est complète. */
export function deliver(S, F, dt, m, away, ev) {
  const D = S.deals; const R = D?.run; if (!R) return; const need = legNow(S); for (const r of Object.keys(need)) { const q = (F.r[r].use.contrat || 0) * m; if (q) R.got[r] = Math.min(need[r], (R.got[r] || 0) + q); }
  if (Object.keys(need).every((r) => need[r] - (R.got[r] || 0) < 1e-6)) {
    const pay = Math.round(payOfLeg(S, R.k, R.leg, R.trust) * (R.late ? 1 - LATE : 1)); S.credits += pay; ev.push({ type: 'livraison', k: R.k, leg: R.leg, credits: pay });
    if (R.leg + 1 < CLIENTS[R.k].legs.length) { R.leg += 1; R.got = {}; R.left = CLIENTS[R.k].min * 60; R.late = false; return; }
    D.done[R.k] = (D.done[R.k] || 0) + 1; D.rest[R.k] = S.time + REST; if (!R.bad) D.trust[R.k] = Math.min(TRUST, trustOf(S, R.k) + 1); D.run = null; const gift = trustOf(S, R.k) >= GIFT_AT && !D.gifts.includes(R.k); if (gift) D.gifts.push(R.k); ev.push({ type: 'contrat', k: R.k, gift, trust: trustOf(S, R.k) }); return;
  }
  if (away || R.late || !wayOpen(S, R.k)) return; const was = R.left; R.left = Math.max(0, R.left - dt); if (was > 120 && R.left <= 120) ev.push({ type: 'presse', k: R.k }); if (!R.left) { R.late = true; R.bad = true; D.trust[R.k] = Math.max(0, trustOf(S, R.k) - 1); ev.push({ type: 'retard', k: R.k }); }
}
/** La ville peut-elle fabriquer tout ce que ce client demandera ? Renvoie les produits qui manquent. */
export const missing = (S, k) => [...new Set(CLIENTS[k].legs.flatMap((l) => Object.keys(l)))].filter((r) => !S.buildings.some((b) => BUILDINGS[b.type].out?.[r]));
