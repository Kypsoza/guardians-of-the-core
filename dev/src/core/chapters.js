// Suite du jeu complet : ce qui s'ouvre après le tokamak (GDD, pages 24 à 27), et ce qui enrichit la production.
// Un projet réutilise le mécanisme des étapes : des matières livrées toutes seules, puis une condition à tenir pendant `hold` secondes.
// `perk` : avantage durable. Les conditions sont lues par `meets()` dans economy.js ; un manque suspend l'essai sans rien effacer.

import { EXPERTS } from './atlas.js';

export const CHAPTERS = ['essais', 'demontage', 'projets', 'villes', 'releve'];
const serv = (s, v) => ({ k: 'serv', s, v }); const net = (v) => ({ k: 'net', v }); const job = (v) => ({ k: 'job', v }); const cov = (n) => ({ k: 'cov', n, v: 0.95 }); const margin = (v) => ({ k: 'margin', s: 'courant', v });
export const PROJECTS = {
  // Campagne d'essais
  continuite: { ch: 'essais', need: { outils: 200, pieces: 100 }, cond: [serv('entretien', 1.1), serv('eau', 1.1)], hold: 600, credits: 15000, pr: 150, perk: { entretien: 0.2 } },
  matiere: { ch: 'essais', need: { acier: 500, silicium: 200 }, cond: [net(300), serv('dechets', 1.1)], hold: 600, credits: 15000, pr: 150, perk: { charges: 0.08 } },
  coordination: { ch: 'essais', need: { electronique: 300 }, cond: [job(18), cov('savoirs')], hold: 600, credits: 15000, pr: 200, perk: { savoir: 0.25 } },
  derniere: { ch: 'essais', after: ['continuite', 'matiere', 'coordination'], need: { conducteur: 400, pieces: 200 }, cond: [serv('entretien', 1.05), net(300), job(20)], hold: 900, credits: 40000, pr: 400, perk: { usines: 0.1 } },
  // Démontage : six étapes dans l'ordre inverse de la construction. `ways` : ce que devient le savoir-faire du chantier.
  d_vider: { ch: 'demontage', cond: [{ k: 'dech' }], hold: 1200, credits: 0, pr: 100, ways: { a: { need: { electronique: 40, pieces: 15 }, perk: { equipe: 0.04 } }, b: { need: { vetements: 50, outils: 40 }, perk: { savoir: 0.15 } } } },
  d_coeur: { ch: 'demontage', after: ['d_vider'], cond: [{ k: 'dech' }], hold: 1200, credits: 0, pr: 160, ways: { a: { need: { electronique: 60, outils: 50 }, perk: { usines: 0.06 } }, b: { need: { beton: 120, acier: 80 }, perk: { eau: 0.15 } } } },
  d_aimants: { ch: 'demontage', after: ['d_coeur'], cond: [{ k: 'dech' }], hold: 1200, credits: 0, pr: 160, ways: { a: { need: { outils: 80, acier: 60 }, perk: { extraction: 0.08 } }, b: { need: { poutre: 40, beton: 80 }, perk: { savoir: 0.15 } } } },
  d_froid: { ch: 'demontage', after: ['d_aimants'], cond: [{ k: 'dech' }], hold: 1200, credits: 0, pr: 120, ways: { a: { need: { outils: 70, poutre: 20 }, perk: { ventes: 0.12 } }, b: { need: { outils: 50, pieces: 20 }, perk: { entretien: 0.15 } } } },
  d_batiments: { ch: 'demontage', after: ['d_froid'], cond: [{ k: 'dech' }], hold: 1200, credits: 0, pr: 120, ways: { a: { need: { outils: 90, acier: 60 }, perk: { charges: 0.05 } }, b: { need: { mobilier: 60, electronique: 30 }, perk: { ventes: 0.12 } } } },
  d_terrain: { ch: 'demontage', after: ['d_batiments'], cond: [{ k: 'dech' }, { k: 'sol' }], hold: 1200, credits: 40000, pr: 300, ways: { a: { need: { pierre: 120, bois: 40 }, perk: { foyers: 0.08 } }, b: { need: { bois: 150, pierre: 80 }, perk: { joie: 5 } } } },
  // Projets nationaux : deux façons de faire, au choix
  seconde_vie: { ch: 'projets', land: 'france', cond: [cov('savoirs')], hold: 600, credits: 20000, pr: 200, ways: { a: { need: { beton: 600, mobilier: 300, electronique: 200 }, perk: { savoir: 0.15 } }, b: { need: { acier: 800, outils: 400, pieces: 200 }, perk: { entretien: 0.2 } } } },
  maree: { ch: 'projets', land: 'japon', cond: [serv('courant', 1.1)], hold: 600, credits: 20000, pr: 200, ways: { a: { need: { electronique: 500, outils: 300 }, perk: { equipe: 0.05 } }, b: { need: { pieces: 250, alliage: 400 }, perk: { usines: 0.06 } } } },
  mousson: { ch: 'projets', land: 'inde', cond: [serv('eau', 1.2)], hold: 600, credits: 20000, pr: 200, ways: { a: { need: { beton: 900, acier: 500 }, perk: { eau: 0.2 } }, b: { need: { acier: 400, electronique: 300 }, perk: { courant: 0.1 } } } },
  helice: { ch: 'projets', land: 'allemagne', cond: [serv('entretien', 1.1)], hold: 600, credits: 20000, pr: 200, ways: { a: { need: { outils: 600, pieces: 200 }, perk: { charges: 0.05 } }, b: { need: { poutre: 250, electronique: 250 }, perk: { usines: 0.06 } } } },
  caravane: { ch: 'projets', land: 'usa', cond: [net(400)], hold: 600, credits: 20000, pr: 200, ways: { a: { need: { acier: 1200, poutre: 200 }, perk: { usines: 0.06 } }, b: { need: { mobilier: 500, beton: 900 }, perk: { foyers: 0.06 } } } },
  miroir: { ch: 'projets', land: 'coree', cond: [cov('savoirs'), serv('courant', 1.05)], hold: 600, credits: 20000, pr: 200, ways: { a: { need: { electronique: 600 }, perk: { savoir: 0.15 } }, b: { need: { pieces: 300, outils: 300 }, perk: { extraction: 0.08 } } } },
  delta: { ch: 'projets', land: 'chine', cond: [serv('dechets', 1.1)], hold: 600, credits: 20000, pr: 200, ways: { a: { need: { acier: 1000, silicium: 500 }, perk: { extraction: 0.08 } }, b: { need: { cuivre: 900, outils: 400 }, perk: { ventes: 0.15 } } } },
  boree: { ch: 'projets', land: 'russie', cond: [serv('courant', 1.15)], hold: 600, credits: 20000, pr: 200, ways: { a: { need: { vetements: 600, acier: 600 }, perk: { foyers: 0.06 } }, b: { need: { alliage: 600, electronique: 250 }, perk: { courant: 0.12 } } } },
  // Villes de l'énergie
  solaris: { ch: 'villes', need: { module: 30, beton: 1200, mobilier: 500 }, cond: [margin(100)], hold: 600, credits: 40000, pr: 300, perk: { foyers: 0.08 } },
  ferrum: { ch: 'villes', need: { module: 35, acier: 2000, pieces: 300 }, cond: [margin(150)], hold: 600, credits: 40000, pr: 300, perk: { usines: 0.08 } },
  verde: { ch: 'villes', need: { module: 30, outils: 600, vetements: 500 }, cond: [serv('eau', 1.2), margin(60)], hold: 600, credits: 40000, pr: 300, perk: { eau: 0.15 } },
  nova: { ch: 'villes', need: { module: 40, electronique: 900 }, cond: [job(26), margin(60)], hold: 600, credits: 40000, pr: 400, perk: { savoir: 0.2 } },
  // Dernière réalisation : les vieilles centrales laissent la place
  releve: { ch: 'releve', need: { module: 80, conducteur: 600, electronique: 900 }, cond: [{ k: 'clean' }, serv('courant', 1.1)], hold: 900, credits: 150000, pr: 1000, perk: { courant: 0.2, foyers: 0.1 } },
};
// Réglage d'ensemble du rythme après le tokamak : quantités doublées, primes réduites de moitié.
const twice = (need) => { for (const r of Object.keys(need)) need[r] *= 2; };
for (const [id, p] of Object.entries(PROJECTS)) { p.id = id; p.credits /= 2; if (p.need) twice(p.need); for (const w of Object.values(p.ways || {})) twice(w.need); }
export const PROJECT_KEYS = Object.keys(PROJECTS); export const DECOM_KEYS = PROJECT_KEYS.filter((k) => PROJECTS[k].ch === 'demontage');
export const MISSIONS_FOR_CITIES = 3; export const CITIES_FOR_END = 3;

// Reconversion du chantier (jusqu'à la 0.6.10) : le démontage l'a remplacée. Les parties qui avaient choisi gardent leurs avantages.
export const SITES = {
  hall: { campus: { savoir: 0.2 }, civil: { usines: 0.1 }, logistique: { ventes: 0.2 } },
  ateliers: { entretenir: { entretien: 0.25 }, produire: { extraction: 0.12 } },
  laboratoire: { partage: { savoir: 0.2 }, universite: { equipe: 0.06 } },
  terrain: { promenade: { foyers: 0.1 }, essais: { usines: 0.08 }, solaire: { courant: 0.15 } },
};
export const SITE_KEYS = Object.keys(SITES);

// Monuments : un par pays, à Cadarache, une seule fois.
const mon = (land, from, cost, mats, perk) => ({ cat: 'monuments', monument: land, unique: true, from, cost, mats, perk, jobs: {}, upkeep: [0, 0] });
export const MONUMENTS = {
  m_france: mon('france', 4, 3000, { pierre: 150, beton: 80 }, { savoir: 0.1 }),
  m_inde: mon('inde', 6, 8000, { pierre: 200, beton: 150 }, { foyers: 0.05 }),
  m_russie: mon('russie', 6, 9000, { bois: 200, acier: 80 }, { courant: 0.1 }),
  m_coree: mon('coree', 7, 12000, { bois: 200, mobilier: 80 }, { usines: 0.05 }),
  m_japon: mon('japon', 7, 12000, { bois: 200, outils: 60 }, { equipe: 0.05 }),
  m_usa: mon('usa', 8, 18000, { acier: 150, poutre: 50 }, { ventes: 0.15 }),
  m_chine: mon('chine', 9, 20000, { pierre: 200, beton: 200 }, { extraction: 0.08 }),
  m_allemagne: mon('allemagne', 9, 20000, { pierre: 200, pieces: 40 }, { entretien: 0.15 }),
};

// Recettes au choix : même usine, autre façon de produire. `tech` : recherche qui l'ouvre.
export const ALTS = {
  cuisine: { tech: 'env1', in: { ble: 4 }, use: { eau: 5, dechets: 1 } },
  cimenterie: { tech: 'env2', in: { pierre: 5 }, poll: 0.4, use: { entretien: 4, eau: 4, courant: 11, dechets: 1 } },
  menuiserie: { tech: 'aut1', in: { bois: 7 }, out: { mobilier: 6 }, use: { entretien: 6, courant: 7, dechets: 4 } },
  acierie: { tech: 'env1', in: { fer: 9 }, poll: 0.4, use: { entretien: 4, eau: 4, courant: 24, dechets: 3 } }, // le coton : du tissu fin pour les belles tenues
  textile: { tech: 'aut1', in: { fibres: 4 }, jobs: { o: 9 } },
  mecanique: { tech: 'aut2', in: { acier: 5, outils: 3 }, jobs: { i: 5 }, use: { entretien: 7, courant: 16, dechets: 3 } },
  verrerie: { tech: 'env2', in: { sable: 9 }, poll: 0.2, use: { entretien: 4, courant: 26, eau: 4, dechets: 2 } },
  fonderie: { tech: 'ind2', in: { fer: 4, cuivre: 3 }, poll: 0.5, use: { entretien: 5, courant: 22, eau: 4, dechets: 4 } },
  electronique: { tech: 'sci2', in: { cuivre: 3, silicium: 3 }, jobs: { i: 14 } },
  gaz: { tech: 'env2', fuel: { hydrogene: 5 }, poll: 0 },
  usine_comb: { tech: 'env3', in: { uranium: 2, usee: 0.4 } },
  atelier: { tech: 'ind1', in: { acier: 2, bois: 5 } },
  outillage: { tech: 'aut2', in: { alliage: 3 }, out: { outils: 6 } },
  usine_alu: { tech: 'env2', in: { bauxite: 3 }, out: { aluminium: 3 }, poll: 0.3, use: { entretien: 6, courant: 14, eau: 4 } },
  plasturgie: { tech: 'env1', in: { ble: 6 }, out: { plastique: 3 }, poll: 0.1 },
  usine_he: { tech: 'env3', in: { gaz: 1 }, out: { helium: 1 }, use: { entretien: 5, courant: 10 } },
  impression: { tech: 'ind3', in: { aluminium: 2, plastique: 1 } },
  biogaz: { tech: 'env2', in: {}, out: { gaz: 3 }, serv: { dechets: 12 }, poll: 0.3 },
  electrolyseur: { tech: 'en3', in: { uranium: 1 }, use: { entretien: 4, courant: 25, eau: 8 } },
  serre: { tech: 'aut1', out: { fibres: 10 } },
  usine_d: { tech: 'en3', in: { hydrogene: 2 }, use: { entretien: 5, courant: 14, eau: 6, dechets: 1 } },
  usine_t: { tech: 'ind3', in: { deuterium: 1, lithium: 3 } },
  recyclerie: { tech: 'aut2', out: { cuivre: 7 } },
  cimenterie_v: { tech: 'env3', in: { pierre: 5 }, use: { entretien: 4, eau: 3, courant: 15, dechets: 1 } },
  biotech: { tech: 'env3', in: { fibres: 4, verre: 1 } },
  vitrerie: { tech: 'env2', in: { sable: 5 }, poll: 0.2, use: { entretien: 3, courant: 17, dechets: 1 } },
  assemblage: { tech: 'aut3', jobs: { i: 5 }, use: { entretien: 9, courant: 34, eau: 4, dechets: 3 } },
};

// Bonus de placement : fournisseur ou client de la même chaîne à deux cases ou moins, deux au plus.
export const NEAR = { reach: 2, max: 2, gain: 0.08 };

// Responsables : recrutés une fois, confiés au bâtiment de ton choix, et déplacés librement. `cat` : ce qu'ils savent diriger.
const boss = (cat, from, cost) => ({ cat, from, cost });
export const CREW = {
  lucie: boss(['extraction'], 1, 500), paul: boss(['vivres'], 2, 900), tomas: boss(['services'], 3, 1600), karim: boss(['industrie'], 4, 3000),
  aicha: boss(['savoir'], 5, 5000), ravi: boss(['services', 'vivres'], 6, 9000), elena: boss(['industrie'], 7, 15000), mei: boss(['industrie', 'extraction', 'savoir'], 9, 30000),
  ...Object.fromEntries(Object.entries(EXPERTS).map(([k, cat]) => [k, { cat, from: 99, cost: 0, expert: true }])), // gagnés dans un pays (nations.js)
};
export const CREW_KEYS = Object.keys(CREW); export const CREW_MAX = 5;
export const crewGain = (l) => 0.25 + 0.1 * (l - 1); export const crewPrice = (l) => 30 * 2 ** l; // en points de recherche

// Saisons : décor et choix des évènements. Une saison dure une demi-heure de jeu.
export const SEASONS = ['printemps', 'ete', 'automne', 'hiver']; export const SEASON_LENGTH = 1800;
export const seasonOf = (S) => Math.floor(((S.root || S).time || 0) / SEASON_LENGTH) % 4;
