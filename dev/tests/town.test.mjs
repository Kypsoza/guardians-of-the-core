import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../src/core/commands.js';
import * as E from '../src/core/economy.js';
import { TAX, QUALITY, RES, SHIP, MONEY, OFF, N } from '../src/core/data.js';
import { suggest, zoneOpen, footprint, key, network, field, richAt, placeError, roadError } from '../src/core/world.js';
import { editLots, setTax, forecastTax, conditions, growthBlock, lotsFree, drawDistrict, nextLot, access, farLot, cellsOf, kindOpen, lotKind, lotWaiting, quarterAt, setQuarter, roomFor } from '../src/core/town.js';
import { migrate } from '../src/core/save.js';

const run = (S, n) => { const ev = []; for (let i = 0; i < n; i += 1) ev.push(...E.step(S, 1)); return ev; };
const homes = (S) => S.buildings.filter((b) => b.type === 'residence').length;
const town = (list = ['ferme', 'cuisine', 'cuisine', 'marche', 'pompe'], mode = 'normal') => {
  const S = C.newGame({ village: true, seed: 7, mode }); S.relief = 1e9; S.credits = 1e5;
  for (const t of list) { for (const r of ['pierre', 'bois', 'beton', 'mobilier', 'repas']) S.stock[r] = Math.max(20, S.stock[r]); const p = suggest(S, t); const x = C.build(S, t, p.c, p.r); assert.ok(x.ok, `${t} ${JSON.stringify(x)}`); C.pave(S, x.b); } return S;
};
const add = (S, type) => { for (const r of ['pierre', 'bois', 'beton']) S.stock[r] = Math.max(20, S.stock[r]); let p = suggest(S, type); for (let z = 0; !p && z < 36; z += 1) if (zoneOpen(S, z)) { S.zones.push(z); p = suggest(S, type); } const x = C.build(S, type, p.c, p.r); assert.ok(x.ok, `${type} ${JSON.stringify(x)}`); C.pave(S, x.b); return x.b; };
/** Dessine `n` parcelles le long des routes, pour un type d'habitants. */
const draw = (S, n, kind = 1) => { for (let i = 0; i < n; i += 1) { const p = suggest(S, 'residence'); const b = { ...p, id: -1 - i, type: 'residence' }; S.buildings.push(b); C.pave(S, b); } const l = S.buildings.filter((b) => b.id < 0); S.buildings = S.buildings.filter((b) => b.id > 0); for (const b of l) { const f = footprint(b.c, b.r); assert.ok(drawDistrict(S, [f[0][0], f[0][1], f.at(-1)[0], f.at(-1)[1]], kind).ok); } };

test('Quartier : les maisons viennent seules, sur les parcelles dessinées, gratuitement', () => {
  const S = town(); const n = homes(S); run(S, 120); assert.equal(homes(S), n, 'rien sans quartier'); draw(S, 3); assert.ok(lotsFree(S)); const c = S.credits; const ev = run(S, 240);
  assert.ok(homes(S) > n); assert.ok(ev.some((e) => e.type === 'maison')); assert.ok(S.credits > c); const lots = new Set(S.lots);
  for (const e of ev.filter((x) => x.type === 'maison')) { const b = C.find(S, e.id); assert.ok(footprint(b.c, b.r).every(([x, y]) => lots.has(key(x, y)))); }
});
test('Quartier : effacer retire les cases, une route est refusée', () => {
  const S = town(); draw(S, 1); const l = S.lots.map((k) => [k % N, Math.floor(k / N)]); assert.ok(editLots(S, l, false).n >= 4); assert.equal(S.lots.length, 0);
  const k = S.roads[0]; editLots(S, [[k % N, Math.floor(k / N)]]); assert.equal(S.lots.length, 0);
});
test('Croissance : sans repas en plus, la ville attend et dit pourquoi', () => { const S = town(['marche', 'pompe']); draw(S, 3); run(S, 60); assert.equal(growthBlock(S).why, 'repas'); });
const RICH = ['ferme', 'cuisine', 'cuisine', 'marche', 'pompe', 'scierie', 'menuiserie', 'labo'];
const lived = (S) => S.buildings.filter((b) => b.type === 'residence');
test('Quartier : aucune maison ne change de type toute seule', () => { const S = town(RICH); const ev = run(S, 400); assert.ok(!ev.some((e) => e.type === 'promotion')); assert.ok(lived(S).every((b) => b.lvl === 1)); });
test('Quartier : le type se choisit au dessin, et les familles arrivent directement avec ce type', () => {
  const S = town(RICH); assert.equal(drawDistrict(S, [0, 0, 1, 1], 3).error, 'type_ferme'); assert.ok(kindOpen(S, 2) && !kindOpen(S, 3)); const old = new Set(lived(S).map((b) => b.id)); S.lots = []; draw(S, 3, 2); assert.ok(S.lots.every((k) => lotKind(S, k) === 2));
  run(S, 400); const fresh = lived(S).filter((b) => !old.has(b.id)); assert.ok(fresh.length, 'des techniciens viennent'); assert.ok(fresh.every((b) => b.lvl === 2 && b.act === 2)); assert.ok(lived(S).filter((b) => old.has(b.id)).every((b) => b.lvl === 1));
});
test('Quartier : sans les besoins du type choisi, personne ne vient et le jeu dit pourquoi', () => { const S = town(['ferme', 'cuisine', 'cuisine', 'marche', 'pompe']); S.stock.mobilier = 0; S.lots = []; draw(S, 3, 2); const n = lived(S).length; run(S, 120); assert.equal(lived(S).length, n); assert.equal(lotWaiting(S).kind, 2); assert.ok(lotWaiting(S).why); });
test('Quartier : changer le type vaut pour tout le quartier et s’annule', () => {
  const S = town(RICH); const b = lived(S)[0]; const at = key(b.c, b.r); const q = quarterAt(S, at); assert.ok(q.homes.length); assert.ok(setQuarter(S, at, 2).ok); assert.ok(q.homes.every((x) => x.to === 2)); C.undo(S); assert.ok(lived(S).every((x) => !x.to));
  setQuarter(S, at, 2); run(S, 300); assert.ok(lived(S).some((x) => x.lvl === 2)); setQuarter(S, at, 1); run(S, 5); assert.ok(quarterAt(S, at).homes.every((x) => x.lvl === 1 && !x.to), 'le retour est immédiat'); C.undo(S); assert.ok(lived(S).some((x) => x.to === 2), 'annuler rend le type d’avant');
});
test('Impôts : la prévision est exacte, un taux élevé freine puis arrête les arrivées', () => {
  const S = town(); const f = forecastTax(S, 'h', 14); setTax(S, 'h', 14); assert.ok(Math.abs(S.flow.net - f) < 1e-9); setTax(S, 'h', TAX.stop); assert.equal(growthBlock(S).why, 'impots'); setTax(S, 'h', 99); assert.equal(S.tax.o, TAX.max); assert.equal(S.tax.s, TAX.max);
});
test('Impôt trop haut : le métier trop taxé s’en va, plus ou moins vite selon la difficulté, et revient', () => {
  const left = {}; for (const mode of ['detente', 'normal', 'expert']) { const S = town(['ferme', 'cuisine', 'cuisine', 'marche', 'pompe'], mode); for (let i = 0; i < 8; i += 1) add(S, 'residence'); run(S, 60); const p = S.flow.pop; assert.ok(p > 60); setTax(S, 't', 20); run(S, 300); assert.ok(S.flow.pop > p - 4, 'un autre métier n’est pas touché'); setTax(S, 'o', 20); const ev = run(S, 900); assert.ok(ev.some((e) => e.type === 'fuite' && e.why === 'impots')); left[mode] = S.flow.pop / p; assert.ok(S.flow.pop >= 40); setTax(S, 'o', 10); run(S, 900); assert.ok(S.flow.pop >= p * 0.95, `${mode} ${p} ${S.flow.pop}`); }
  assert.ok(left.detente > left.normal && left.normal > left.expert && left.detente < 0.9, JSON.stringify(left));
});
test('Chômage : sans travail trop longtemps, des habitants partent, puis reviennent quand il y a des postes', () => {
  const S = town(['ferme', 'ferme', 'cuisine', 'cuisine', 'cuisine', 'marche', 'marche', 'pompe', 'pompe']); for (let i = 0; i < 16; i += 1) add(S, 'residence'); const list = S.buildings.filter((b) => ['scierie', 'carriere', 'menuiserie'].includes(b.type)); for (const b of list) b.paused = true; S.flow = E.compute(S); assert.ok(S.flow.idle > 0); const p = S.flow.pop; run(S, 240); assert.equal(S.flow.pop, p, 'on prévient avant'); const ev = run(S, 600); assert.ok(ev.some((e) => e.type === 'fuite' && e.why === 'emploi'), `${S.flow.idle} ${p}`); assert.ok(S.flow.pop < p && S.flow.pop >= 40); const q = S.flow.pop; run(S, 600); assert.ok(Math.abs(S.flow.pop - q) <= 3, 'le départ s’arrête'); for (const b of list) b.paused = false; for (let i = 0; i < 8; i += 1) add(S, 'cimenterie'); run(S, 900); assert.ok(S.flow.pop >= p * 0.95, `${p} ${S.flow.pop}`);
});
test('Impôts : un bien qui manque ne rapporte plus, et un produit de pointe rapporte plus qu’une matière brute', () => {
  const S = town(); const a = E.payOf(S, 1); S.sat.mobilier = 0; assert.ok(E.payOf(S, 1) < a); assert.ok(Math.abs(E.payOf(S, 1) - a + 0.4) < 1e-9); assert.ok(QUALITY[RES.electronique.rank] > QUALITY[RES.ble.rank]);
});
test('Marchand : il passe, repart, et un manque de stock devient une livraison', () => {
  const S = town(['comptoir', 'ferme', 'cuisine', 'cuisine', 'scierie', 'menuiserie']); S.stage = 1; S.stock.mobilier = 0; const ev = run(S, 400); assert.ok(ev.some((e) => e.type === 'marchand')); const i = S.merchant.offers.findIndex((o) => o.k === 'sell'); assert.ok(i >= 0);
  const o = S.merchant.offers[i]; S.stock[o.res] = 0; const n = S.orders.length; const r = C.deal(S, i); assert.ok(r.ok && r.later); assert.equal(S.orders.length, n + 1); assert.ok(C.deal(S, i).error, 'une seule fois'); assert.ok(run(S, 400).some((e) => e.type === 'marchand_part'));
});
test('Comptoir : l’achat automatique remplit jusqu’au seuil, et se paie', () => { const S = town(['ferme', 'cuisine', 'cuisine', 'marche', 'pompe', 'comptoir']); S.stage = 1; S.stock.fer = 0; C.setAutobuy(S, 'fer', 20); const s0 = S.flow.money.buys; run(S, 400); assert.ok(S.stock.fer > 18 && S.stock.fer <= 21, String(S.stock.fer)); assert.ok(s0 > 0); });
test('Navire : il coûte à quai, rapporte chargé, et se revend moins cher', () => {
  const S = town(['comptoir', 'scierie', 'scierie', 'menuiserie', 'menuiserie']); assert.ok(C.buyShip(S).error); S.stage = SHIP.from; const net = S.flow.net; const price = C.shipPrice(S); assert.ok(C.buyShip(S).ok); assert.ok(S.flow.net < net); const idle = S.flow.money.ships; C.loadShip(S, 0, 'mobilier'); run(S, 60); assert.ok(S.flow.money.ships > idle); assert.ok(C.sellShip(S, 0).back < price); assert.equal(S.ships.length, 0);
});
test('Faillite : seulement en mode Exigeant, après deux avertissements', () => {
  for (const mode of ['normal', 'expert']) { const S = town([], mode); S.stage = 3; S.flags.comptoir = true; S.ships = [{ res: '' }, { res: '' }, { res: '' }, { res: '' }, { res: '' }, { res: '' }]; S.credits = 0; S.flow = E.compute(S); const ev = run(S, MONEY.broke + 10); assert.equal(ev.filter((e) => e.type === 'alerte_faillite').length, mode === 'expert' ? 2 : 0); assert.equal(ev.some((e) => e.type === 'faillite'), mode === 'expert'); }
});
test('Partie d’avant la version 8 : marquée, sans rien perdre', () => { const S = town(); const n = S.buildings.length; const o = JSON.parse(JSON.stringify({ ...S, flow: undefined, undo: undefined })); delete o.lots; delete o.tax; delete o.ships; const M = migrate(o); assert.ok(M.flags.old8); assert.equal(M.buildings.length, n); assert.equal(M.tax.o, TAX.base); });

/** Bord nord de la route du pont : une bande de `h` cases de haut, sur de l'herbe. */
const strip = (S, w, h) => { const net = network(S.roads); for (let r = OFF + 1; r < OFF + 24; r += 1) for (let c = OFF + 1; c < OFF + 24; c += 1) { const box = [c, r, c + w - 1, r + h - 1]; if (Array.from({ length: w }, (_, i) => net.has(key(c + i, r + h))).every(Boolean) && cellsOf(box).every(([x, y]) => !roadError(S, x, y))) return box; } return null; };
test('Quartier : aucune route ne se trace seule, seules les parcelles au bord d’une route se bâtissent, et un geste annule tout', () => {
  for (let seed = 1; seed <= 6; seed += 1) {
    const S = C.newGame({ seed }); const roads = S.roads; const box = strip(S, 8, 6); assert.ok(box, `graine ${seed}`); const p = drawDistrict(S, box); assert.ok(p.ok); assert.equal(S.roads, roads, 'routes intactes'); assert.equal(p.n, 4); assert.ok(p.far > 0); assert.equal(S.lots.length, 48);
    let n = 0; for (let l = nextLot(S); l; l = nextLot(S)) { S.buildings.push({ id: S.nextId++, type: 'residence', ...l, lvl: 1, act: 1 }); n += 1; } assert.equal(n, 4, 'une seule rangée touche la route'); assert.ok(farLot(S)); S.flow = E.compute(S); assert.ok(growthBlock(S).far);
    S.buildings = []; assert.ok(C.undo(S).ok); assert.equal(S.lots.length, 0);
  }
});
test('Quartier sans route : le joueur trace la rue, démolit ou déplace une maison qui bloque, et la parcelle reste libre', () => {
  const S = C.newGame({ seed: 7 }); const box = strip(S, 8, 6); drawDistrict(S, box); for (let i = 0; i < 60; i += 1) E.step(S); assert.equal(S.flow.pop, 40); const wall = S.buildings.filter((b) => b.type === 'residence'); assert.equal(wall.length, 4);
  const col = wall.sort((a, b) => a.c - b.c)[0]; const { c, r } = col; const lane = [0, 1, 2, 3].map((i) => [c, r + 1 - i]); assert.equal(C.editRoads(S, [lane[0]]).why, 'occupe'); assert.ok(C.demolish(S, col.id).ok); for (let i = 0; i < 60; i += 1) E.step(S); assert.ok(!S.buildings.some((b) => b.c === c && b.r === r), 'personne ne revient sur la parcelle démolie');
  assert.ok(C.editRoads(S, lane).ok); assert.ok(access(S).n > 0, 'le fond du quartier est relié');
  const b = S.buildings.find((x) => x.type === 'residence'); const from = [b.c, b.r]; const to = suggest(S, 'residence', b.c, b.r, b.id); assert.ok(C.move(S, b.id, to.c, to.r).ok); assert.ok(footprint(to.c, to.r).every(([x, y]) => S.lots.includes(key(x, y)))); const now = new Set(footprint(to.c, to.r).map(([x, y]) => key(x, y))); assert.ok(footprint(...from).every(([x, y]) => now.has(key(x, y)) || !S.lots.includes(key(x, y))));
});
test('Quartier en attente : la liste des conditions dit la même chose que la ville', () => {
  const S = town(['marche', 'pompe']); draw(S, 3); run(S, 60); const c = Object.fromEntries(conditions(S).map((x) => [x.k, x.ok])); assert.equal(c.repas, false); assert.equal(c.place, true); assert.equal(growthBlock(S).why, 'repas');
  const T = town(); draw(T, 3); run(T, 5); assert.ok(growthBlock(T).ok); assert.ok(conditions(T).every((x) => x.ok));
});
test('Maison : la taille change la capacité, le type ne la change pas', () => {
  const S = town(['ferme', 'ferme', 'cuisine', 'cuisine', 'cuisine', 'marche', 'marche', 'pompe', 'entrepot']); const b = S.buildings.find((x) => x.type === 'residence'); assert.equal(E.homesOf(b), 10); assert.equal(E.homesOf({ ...b, lvl: 3, act: 3 }), 10);
  S.stock.mobilier = 4; S.stock.beton = 5; assert.ok(C.enlarge(S, b.id).ok); assert.equal(E.homesOf(b), 20); assert.equal(S.stock.mobilier, 0); assert.equal(C.enlarge(S, b.id).error, 'matiere');
  for (const x of S.buildings) if (x.type === 'residence') C.setHold(S, x.id, true); S.lots = []; S.feedSite = false; for (let i = 0; i < 90; i += 1) { S.stock.mobilier = 60; S.stock.beton = 60; run(S, 1); } assert.equal(E.homesOf(b), 20); C.setHold(S, b.id, false); for (let i = 0; i < 90; i += 1) { S.stock.mobilier = 60; S.stock.beton = 60; run(S, 1); } assert.ok(b.size > 2, `taille ${b.size} ${JSON.stringify(S.grow)}`);
});
test('Sol : une ferme refuse une terre stérile, une terre riche donne plus, et une vieille partie ne perd rien', () => {
  const S = C.newGame({ seed: 7 }); S.credits = 1e4; const f = field(7, 'champ'); let poor = null; let best = null; for (let r = OFF; r < OFF + 23; r += 1) for (let c = OFF; c < OFF + 19; c += 1) { const w = placeError(S, 'ferme', c, r); if (w === 'sol:champ') poor = [c, r]; else if (!w) { const v = richAt(7, 'ferme', c, r); if (!best || v > best.v) best = { v, c, r }; } }
  assert.ok(poor && best.v > 1.15); assert.ok(f.some((v) => v === 0) && Math.max(...f) <= 1.3); const b = C.build(S, 'ferme', best.c, best.r).b; assert.ok(E.capOf(S, b) < 4, 'sans champs, presque rien'); C.pave(S, b); assert.ok(b.plots.length >= 9 && b.plots.length <= 16 && E.capOf(S, b) > 11, `${b.plots.length} champs`);
  const o = JSON.parse(JSON.stringify({ ...town(['pompe', 'ferme']), flow: undefined, undo: undefined })); delete o.each; delete o.types; o.time = 100; o.stay = { o: true }; const h = o.buildings.find((x) => x.type === 'residence'); h.lvl = 2; h.act = 2; h.ext = 4; const M = migrate(o); assert.ok(M.flags.comptoir); assert.equal(E.homesOf(M.buildings.find((x) => x.id === h.id)), 22); assert.ok(M.flags.types && M.buildings.every((x) => !x.lock)); assert.equal(M.buildings.find((x) => x.id === h.id).lvl, 2); for (const x of M.buildings) if (/pompe|ferme/.test(x.type)) assert.ok(E.richOf(M, x) >= 1);
});
test('Maisons : elles grandissent seules pour le type qui manque, même si un autre quartier a de la place', () => {
  const S = town(['ferme', 'ferme', 'cuisine', 'cuisine', 'cuisine', 'marche', 'marche', 'pompe', 'entrepot']); draw(S, 3); S.feedSite = false; const fill = () => { for (const r of ['mobilier', 'beton', 'acier', 'vetements', 'repas']) S.stock[r] = 60; };
  const b = S.buildings.find((x) => x.type === 'residence'); Object.assign(b, { lvl: 2, act: 2 }); fill(); for (const x of S.buildings) if (x.id !== b.id && x.type === 'atelier') delete x.paused; S.flow = E.compute(S);
  const want = (n) => { S.flow = E.compute(S); S.flow.jobs.t = { need: S.flow.jobs.t.have + n, have: S.flow.jobs.t.have }; };
  want(5); const r = roomFor(S, 2); assert.ok(r.g || !['place'].includes(r.why), JSON.stringify(r)); if (r.ok) { const g = growthBlock(S); assert.equal(g.g?.b.id, b.id, 'la maison des techniciens passe avant les parcelles des ouvriers'); }
  b.size = 4; want(5); assert.equal(roomFor(S, 2).full, 'max'); b.size = 3; b.hold = true; assert.equal(roomFor(S, 2).full, 'tenu'); delete b.hold; S.stock.mobilier = 0; const m = roomFor(S, 2); assert.equal(m.full, 'matiere'); assert.equal(m.res, 'mobilier');
});

test('Trois quartiers, trois types : chaque maison naît du type dessiné, et changer un quartier ne touche pas celui d’en face', () => {
  const S = town(RICH); for (const b of S.buildings) if (b.type === 'residence') { b.lvl = 3; b.act = 3; } S.lots = []; S.kinds = {}; run(S, 1); const boxes = [];
  const free = () => { for (let r = 1; r < N - 2; r += 1) for (let c = 1; c < N - 2; c += 1) { const l = cellsOf([c, r, c + 1, r + 1]).map(([x, y]) => key(x, y)); if (access(S, l).n && !l.some((k) => S.lots.includes(k)) && boxes.every((b) => Math.abs(b[0] - c) + Math.abs(b[1] - r) > 2)) return [c, r, c + 1, r + 1]; } return null; };
  for (const k of [1, 2, 3]) { const b = free(); assert.ok(b); assert.ok(drawDistrict(S, b, k).ok); boxes.push(b); } const had = new Set(S.buildings.map((b) => b.id));
  boxes.forEach((b, i) => assert.equal(quarterAt(S, key(b[0], b[1])).kind, i + 1)); for (let i = 0; i < 40; i += 1) { for (const r of Object.keys(S.stock)) S.stock[r] = 90; run(S, 30); for (const h of S.buildings) if (h.type === 'residence' && !had.has(h.id)) { const at = boxes.findIndex((b) => b[0] === h.c && b[1] === h.r); if (at >= 0) assert.deepEqual([h.lvl, h.act, h.to], [at + 1, at + 1, undefined]); } }
  const T = { ...S, buildings: [], lots: [key(10, 10), key(11, 10), key(13, 10), key(14, 10)], kinds: {}, roads: [] }; assert.equal(quarterAt(T, key(10, 10)).cells.size, 2, 'une rue sépare');
});
