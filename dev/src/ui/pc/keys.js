// Raccourcis de l'interface PC : deux profils, réaffectables. Aucune construction n'est liée aux chiffres.
// Échap, Entrée, Suppr, les flèches, Ctrl Z, Espace et le pavé numérique − + restent fixes.
export const ACTIONS = ['catalog', 'road', 'home', 'store', 'move', 'demolish', 'copy', 'upgrade', 'clear', 'plan', 'turnb', 'turnb2', 'prod', 'pause', 'turnl', 'turnr', 'zoomin', 'zoomout', 'slow', 'fast', 'layers', 'stocks', 'manage', 'world', 'site', 'journal', 'find'];
const COMMON = { catalog: 'b', road: 's', home: 'h', store: 'w', move: 'm', demolish: 'd', copy: 'c', upgrade: 'u', clear: 'o', plan: 'v', turnb: ',', prod: 'f', pause: 'p', turnl: 'z', turnr: 'x', zoomin: '+', zoomout: '-', slow: '', fast: '', layers: 'l', stocks: 'k', manage: 'g', world: 'n', site: 'i', journal: 'j', find: '/' };
export const PROFILES = {
  azerty: { ...COMMON, turnb2: ';' },
  qwerty: { ...COMMON, turnb2: '.' },
};
/** La clé d'une touche telle qu'on la range. */
export const keyOf = (e) => (e.key.length === 1 ? e.key.toLowerCase() : e.key === 'Add' ? '+' : e.key);
/** Affectations en vigueur : le profil, puis ce que le joueur a changé. Un réglage d'avant B1 (sans `v`) qui heurterait une nouvelle touche est laissé de côté : aucun conflit silencieux. */
export function bindings(saved, lang = 'fr') {
  const map = { ...PROFILES[saved?.profile] || PROFILES[lang === 'fr' ? 'azerty' : 'qwerty'] };
  const mine = Object.entries(saved?.map || {}).filter(([a]) => ACTIONS.includes(a));
  if (saved?.v === 2) return { ...map, ...Object.fromEntries(mine) };
  for (const [a, k] of mine) if (!ACTIONS.some((x) => x !== a && map[x] === k)) map[a] = k;
  return map;
}
/** Actions qui se disputent une même touche. */
export function conflicts(map) {
  const by = {}; for (const a of ACTIONS) if (map[a]) (by[map[a]] ||= []).push(a);
  return new Set(Object.values(by).filter((l) => l.length > 1).flat());
}
/** Une touche peut-elle être affectée ? Les touches du système et du navigateur restent libres. */
export const bindable = (e) => !e.ctrlKey && !e.metaKey && !e.altKey && (e.key.length === 1) && e.key !== ' ';
