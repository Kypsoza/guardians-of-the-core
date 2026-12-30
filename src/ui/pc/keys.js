// Raccourcis de l'interface PC : deux profils, réaffectables. Aucune construction n'est liée aux chiffres.
// Échap, Entrée, les flèches et Ctrl Z restent fixes : ce sont les touches du système.
export const ACTIONS = ['up', 'left', 'down', 'right', 'turnl', 'turnr', 'zoomin', 'zoomout', 'turnb', 'pause', 'slow', 'fast', 'road', 'demolish', 'move', 'copy', 'upgrade', 'layers', 'find', 'favs', 'world', 'manage', 'research', 'stats', 'buildings', 'site', 'journal'];
const COMMON = { zoomin: '+', zoomout: '-', turnb: 't', pause: ' ', slow: '1', fast: '2', road: 'r', demolish: 'x', move: 'v', copy: 'b', upgrade: 'u', layers: 'l', find: 'f', favs: 'n', world: 'm', manage: 'g', research: 'k', stats: 'i', buildings: 'o', site: 'h', journal: 'j' };
export const PROFILES = {
  azerty: { up: 'z', left: 'q', down: 's', right: 'd', turnl: 'a', turnr: 'e', ...COMMON },
  qwerty: { up: 'w', left: 'a', down: 's', right: 'd', turnl: 'q', turnr: 'e', ...COMMON },
};
/** La clé d'une touche telle qu'on la range. */
export const keyOf = (e) => (e.key.length === 1 ? e.key.toLowerCase() : e.key === 'Add' ? '+' : e.key);
/** Affectations en vigueur : le profil, puis ce que le joueur a changé. */
export const bindings = (saved, lang = 'fr') => ({ ...PROFILES[saved?.profile] || PROFILES[lang === 'fr' ? 'azerty' : 'qwerty'], ...Object.fromEntries(Object.entries(saved?.map || {}).filter(([a]) => ACTIONS.includes(a))) });
/** Actions qui se disputent une même touche. */
export function conflicts(map) {
  const by = {}; for (const a of ACTIONS) if (map[a]) (by[map[a]] ||= []).push(a);
  return new Set(Object.values(by).filter((l) => l.length > 1).flat());
}
/** Une touche peut-elle être affectée ? Les touches du système et du navigateur restent libres. */
export const bindable = (e) => !e.ctrlKey && !e.metaKey && !e.altKey && (e.key.length === 1);
