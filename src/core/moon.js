// La base lunaire (GDD R3, §8) : quatre implantations, des vols réguliers de 100 unités, des modules qui remplacent du fret, une autonomie comptée en débit.
// Rien ne se perd pendant une absence : le stock de secours ne baisse que si le joueur est là, et personne n'est jamais en danger.
const EPS = 1e-9; const no = (error, data) => ({ error, ...data }); const sum = (o) => Object.values(o || {}).reduce((a, b) => a + b, 0);
export const MOON = { every: 480, trip: 120, cap: 100, wait: 240, secours: 3, free: 30, runs: 3, ore: 1.5 };
/** Demande de base d'un vol, en unités de jeu. L'eau vient du réseau de la ville. */
export const LIFE = { vivres: 30, eau: 25, pieces: 15, soins: 10 };
/** Implantations : `eau`, demande en plus ou en moins ; `slots`, places pour des modules ; le reste, leur caractère. */
export const SITES4 = { plateau: { eau: 10, slots: 6, given: 'energie' }, glace: { eau: -15, slots: 6, first: 'energie' }, plaine: { eau: 5, slots: 6, build: 0.75, ore: 1.5 }, cratere: { eau: 0, slots: 4, lab: 0.5 } }; export const SITE_KEYS4 = Object.keys(SITES4);
/** Modules : unités à livrer, matière prise en ville, et part du fret que chacun remplace pour toujours. */
export const MODULES = { observatoire: { u: 60, r: 'electronique', lab: true }, recyclage: { u: 40, r: 'pieces', cut: { eau: 60 } }, serre: { u: 40, r: 'verre', cut: { vivres: 20 } }, atelier: { u: 40, r: 'outils', cut: { pieces: 10 } }, energie: { u: 40, r: 'silicium' }, habitat: { u: 60, r: 'aluminium' } }; export const MODULE_KEYS = Object.keys(MODULES);
export const newMoon = (site) => ({ sites: [site], on: false, next: 0, has: SITES4[site].given ? { [SITES4[site].given]: true } : {}, sent: {}, plan: [], load: {}, trips: [], flights: 0, row: 0, secours: MOON.secours, ore: 0, rate: 0 });
export function landMoon(S, site) { const M = S.programs.moon; if (!M || M.sites.includes(site)) return; M.sites = [...M.sites, site]; if (SITES4[site].given) M.has = { ...M.has, [SITES4[site].given]: true }; }
const traits = (M) => M.sites.map((k) => SITES4[k]); export const slotsOf = (M) => SITES4[M.sites[0]].slots + (M.sites.length > 1 ? 2 : 0);
/** Unités qu'un module demande ici : un bon terrain ou une avance technique en économise. */
export function unitsOf(S, k) { const M = S.programs.moon; const d = MODULES[k]; let f = 1; for (const s of traits(M)) { if (s.build) f = Math.min(f, s.build); if (s.lab && d.lab) f = Math.min(f, s.lab); } if (k === 'recyclage' && S.programs.works?.o_abysses?.st === 'fini') f *= 0.5; return Math.round(d.u * f); }
/** Fret obligatoire du prochain vol, modules déduits. */
export function lifeOf(M) { const o = { ...LIFE }; const w = Math.min(...traits(M).map((s) => s.eau)); o.eau = Math.max(5, o.eau + w); for (const k of MODULE_KEYS) if (M.has[k]) for (const [g, q] of Object.entries(MODULES[k].cut || {})) o[g] = Math.max(g === 'eau' ? 5 : 0, o[g] - q); return o; }
export const imports = (M) => sum(lifeOf(M)); export const launchers = (S) => (S.programs.works?.e_lanceur2?.st === 'fini' ? 2 : 1);
/** Matière de la ville pour chaque besoin. */
export const GOODS = { vivres: 'repas', pieces: 'pieces', soins: 'soins' }; const care = (S) => (S.stock.soins >= 1 || (S.flow?.r?.soins?.made || 0) > 0.01 ? 'soins' : 'vetements');
const flying = (M, k) => M.trips.reduce((n, t) => n + (t.mods[k] || 0), 0);
/** Ordre réel des travaux : le bassin glacé réclame d'abord de quoi stocker l'énergie. */
export function planOf(S) { const M = S.programs.moon; const l = M.plan.filter((k) => !M.has[k] && MODULES[k]); const f = M.sites.length === 1 && SITES4[M.sites[0]].first; return f && !M.has[f] ? [f, ...l.filter((k) => k !== f)] : l; }
/** Cargaison du prochain vol : { life, free, mods: { module: unités }, goods: { matière: unités } }. */
export function cargo(S, M = S.programs.moon) {
  const life = lifeOf(M); let free = MOON.cap * launchers(S) - sum(life); const room = free; const mods = {}; for (const k of planOf(S)) { const q = Math.min(free, unitsOf(S, k) - (M.sent[k] || 0) - flying(M, k)); if (q > EPS) { mods[k] = q; free -= q; } if (free <= EPS) break; }
  const goods = {}; for (const [g, q] of Object.entries(life)) if (g !== 'eau' && q > 0) { const r = g === 'soins' ? care(S) : GOODS[g]; goods[r] = (goods[r] || 0) + q; } const need = { ...goods }; for (const [k, q] of Object.entries(mods)) goods[MODULES[k].r] = (goods[MODULES[k].r] || 0) + q; return { life, free: room, spare: free, mods, goods, vital: need };
}
export function moonAsks(S, m) { const M = S.programs?.moon; if (!M?.on) return []; const c = cargo(S); const until = Math.max(m, Math.max(0, M.next - S.time - 30) / 60); return Object.entries(c.goods).map(([r, q]) => ({ r, rate: Math.max(0, q - (M.load[r] || 0)) / until })).filter((x) => x.rate > 1e-7); }
/** Ce qui retarde le vol : la première matière vitale absente. */
export const lateFor = (S) => { const M = S.programs.moon; const c = cargo(S); return Object.entries(c.vital).filter(([r, q]) => (M.load[r] || 0) < q - 1e-6).map(([r]) => r)[0] || ''; };
export function moonTick(S, dt, got, ev, away) {
  const M = S.programs?.moon; if (!M?.on) return; const m = dt / 60; for (const [r, q] of Object.entries(got || {})) M.load[r] = (M.load[r] || 0) + q * m;
  for (const t of M.trips.filter((x) => S.time >= x.end)) for (const [k, q] of Object.entries(t.mods)) { M.sent[k] = (M.sent[k] || 0) + q; if (!M.has[k] && M.sent[k] >= unitsOf(S, k) - 1e-6) { M.has = { ...M.has, [k]: true }; M.plan = M.plan.filter((x) => x !== k); ev.push({ type: 'lune_module', k }); } } M.trips = M.trips.filter((x) => S.time < x.end);
  M.rate = M.has.atelier ? MOON.ore * Math.max(1, ...traits(M).map((s) => s.ore || 1)) * (M.has.energie ? 1.25 : 1) : 0; M.ore += M.rate * m; const calm = M.short ? 0.5 : 1; S.pr += ((M.has.observatoire ? 6 : 0) + (M.has.habitat ? 2 : 0) + 1) * calm * m;
  if (S.time < M.next) return; const late = lateFor(S); if (late && (away || S.time < M.next + MOON.wait)) { if (!M.late && !away) { M.late = true; ev.push({ type: 'lune_report', r: late }); } if (away) M.next = Math.max(M.next, S.time); return; } // le vol attend sa cargaison : rien n'est perdu
  const c = cargo(S); let miss = 0; for (const [r, q] of Object.entries(c.vital)) { const x = Math.min(q, M.load[r] || 0); M.load[r] = (M.load[r] || 0) - x; miss += q - x; } const mods = {}; for (const [k, q] of Object.entries(c.mods)) { const r = MODULES[k].r; const x = Math.min(q, M.load[r] || 0); if (x > EPS) { M.load[r] -= x; mods[k] = x; } } for (const r in M.load) if (M.load[r] < 1e-7) delete M.load[r];
  M.flights += 1; M.trips = [...M.trips, { id: M.flights, mods, at: S.time, end: S.time + MOON.trip, life: c.life }]; M.next = Math.max(M.next + MOON.every, S.time + MOON.every / 2); delete M.late; M.short = miss > 0.5; if (M.short && !away) M.secours = Math.max(0, M.secours - miss / Math.max(1, sum(c.life))); else if (!M.short) M.secours = Math.min(MOON.secours, M.secours + 0.5);
  M.row = !M.short && sum(c.life) <= MOON.free ? M.row + 1 : 0; if (!M.free && M.row >= MOON.runs) { M.free = S.time; S.milestones = { ...S.milestones, g_e_autonome: S.time }; S.pr += 500; ev.push({ type: 'lune_autonome' }); }
}
export const moonPerks = (S) => { const M = S.programs?.moon; if (!M?.on) return []; const l = []; if (M.has.observatoire) l.push({ savoir: 0.1 }); if (M.free) l.push({ foyers: 0.04, savoir: 0.05 }); return l; };
/** Le joueur range les prochains travaux. Un module posé reste posé. */
export function planModule(S, k, on = true) { const M = S.programs?.moon; if (!M || !MODULES[k] || M.has[k]) return no('type'); if (!on) { M.plan = M.plan.filter((x) => x !== k); return { ok: true }; } if (M.plan.includes(k)) { M.plan = [k, ...M.plan.filter((x) => x !== k)]; return { ok: true, first: true }; } if (Object.keys(M.has).length + M.plan.length >= slotsOf(M)) return no('grand_place', { n: slotsOf(M) }); M.plan = [...M.plan, k]; return { ok: true }; }
/** Dans combien de vols chaque module arrive, et la demande d'eau d'ensuite : l'effet de l'ordre se voit avant de choisir. */
export function flightsFor(S, plan = null) {
  const M = S.programs.moon; const T = { ...S, programs: { ...S.programs, moon: { ...M, has: { ...M.has }, sent: { ...M.sent }, trips: [], plan: plan || M.plan } } }; const X = T.programs.moon; for (const t of M.trips) for (const [k, q] of Object.entries(t.mods)) X.sent[k] = (X.sent[k] || 0) + q; const out = {}; const done = () => { for (const k of MODULE_KEYS) if (!X.has[k] && (X.sent[k] || 0) >= unitsOf(T, k) - 1e-6) X.has[k] = true; }; done();
  for (let n = 1; n <= 30; n += 1) { const c = cargo(T); if (!Object.keys(c.mods).length) break; for (const [k, q] of Object.entries(c.mods)) X.sent[k] = (X.sent[k] || 0) + q; const was = { ...X.has }; done(); for (const k of MODULE_KEYS) if (X.has[k] && !was[k]) out[k] = n; } return { at: out, after: cargo(T).free };
}
