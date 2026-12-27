// Tailles au choix : la barre de pose annonce ce que chaque taille apporte, et le bâtiment posé le donne.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../src/core/commands.js';
import * as E from '../src/core/economy.js';
import { suggest } from '../src/core/world.js';
import { placeTools } from '../src/ui/build.js';

test('Entrepôt : la place annoncée avant la pose est celle que la ville gagne', () => {
  for (const [size, gain] of [[2, 90], [3, 200], [4, 380]]) {
    const S = C.newGame({ village: true, seed: 7 }); S.credits = 1e6; for (const r in S.stock) S.stock[r] = 100; const before = E.storeCap(S); const p = suggest(S, 'entrepot', undefined, undefined, 0, size);
    const html = placeTools(S, { type: 'entrepot', ...p, size }); assert.ok(html.includes(`+${gain} `), html); const r = C.build(S, 'entrepot', p.c, p.r, null, size); assert.ok(r.ok, JSON.stringify(r)); C.pave(S, r.b); assert.equal(Math.round(E.storeCap(S) - before), gain);
  }
});
test('Parc : chaque taille annonce sa portée, un bâtiment sans choix n’affiche rien', () => {
  const S = C.newGame({ village: true, seed: 7 }); const html = placeTools(S, { type: 'parc', c: 30, r: 30, size: 3 }); for (const n of [5, 6, 7]) assert.ok(html.includes(` ${n} `)); assert.equal(placeTools(S, { type: 'pompe', c: 30, r: 30 }), '');
});
