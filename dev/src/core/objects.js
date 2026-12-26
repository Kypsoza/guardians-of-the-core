// Objets à poser en ville (0.7) : souvenirs des clients, trophées des mini-jeux, et monuments des expositions universelles.
// Aucun import ici : data.js lit cette liste pour créer les fiches.
/** Souvenir offert par chaque client à la fin de son premier contrat. */
export const GIFTS = ['tempete', 'hopital', 'tgv', 'spatial', 'paquebot', 'large', 'secours', 'bolide', 'telescope', 'polaire', 'village', 'jeux', 'chateau', 'nature', 'sousmarin', 'flottante', 'musique'];
/** Un trophée par mini-jeu dont le record est battu. */
export const CUPS = ['degustation', 'soudure', 'reseau', 'trieur', 'pompiers', 'train', 'laser', 'convoi', 'froid', 'puzzle', 'bobinage', 'fusee', 'isotopes', 'decoupe', 'levage', 'avions', 'fouilles', 'tuyaux', 'penalty', 'artifice', 'conteneurs', 'memoire', 'telescope', 'facteur', 'photo'];
const small = (item, extra) => ({ size: 1, cat: 'objets', item, unique: true, fun: 6, perk: { joie: 0.3 }, cost: 0, jobs: {}, upkeep: [0, 0], ...extra });
export const OBJECTS = { ...Object.fromEntries(GIFTS.map((k) => [`o_${k}`, small(`o_${k}`)])), ...Object.fromEntries(CUPS.map((k) => [`c_${k}`, small(`c_${k}`, { cup: k })])) };
export const OBJECT_KEYS = Object.keys(OBJECTS);

/** Les plus beaux monuments des expositions universelles. Chaque contrat réussi avec l'exposition ouvre un chantier de plus.
 *  `parts` : trois livraisons, puis `time` secondes de travaux après chacune. L'avantage arrive une fois le monument fini. */
const expo = (year, size, parts, perk, fun) => ({ size, cat: 'expos', expo: true, year, unique: true, from: 7, parts, time: 150, fun, perk, cost: 4000, jobs: {}, upkeep: [0, 0] });
export const EXPOS = {
  e_cristal: expo(1851, 5, [{ beton: 80, acier: 60 }, { acier: 120, poutre: 30 }, { verre: 200 }], { foyers: 0.04 }, 180),
  e_eiffel: expo(1889, 4, [{ beton: 120, pierre: 100 }, { acier: 250, poutre: 60 }, { acier: 250, outils: 60 }], { ventes: 0.06, joie: 3 }, 260),
  e_palais: expo(1900, 5, [{ pierre: 250 }, { acier: 140, beton: 120 }, { verre: 160, mobilier: 40 }], { savoir: 0.06 }, 200),
  e_arts: expo(1915, 4, [{ pierre: 200, beton: 80 }, { pierre: 200, bois: 100 }, { beton: 160, mobilier: 40 }], { joie: 5 }, 180),
  e_atomium: expo(1958, 4, [{ beton: 140, acier: 100 }, { acier: 180, aluminium: 100 }, { aluminium: 180, electronique: 50 }], { usines: 0.04 }, 240),
  e_aiguille: expo(1962, 3, [{ beton: 200, acier: 80 }, { acier: 180, poutre: 40 }, { verre: 100, electronique: 40 }], { foyers: 0.05 }, 220),
  e_biosphere: expo(1967, 4, [{ beton: 100, bois: 80 }, { acier: 220, outils: 60 }, { plastique: 160, verre: 120 }], { air: 0.1, eau: 0.05 }, 200),
  e_soleil: expo(1970, 3, [{ beton: 180, acier: 80 }, { beton: 240, alliage: 50 }, { mobilier: 60, electronique: 50 }], { joie: 4, soleil: 0.08 }, 220),
};
export const EXPO_KEYS = Object.keys(EXPOS);
