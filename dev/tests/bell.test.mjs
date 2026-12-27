// Cloche : les nouvelles sont gardées, les récompenses viennent de la partie et mènent au bon bouton.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as C from '../src/core/commands.js';
import * as E from '../src/core/economy.js';
import { checkMissions, takeMission } from '../src/core/missions.js';
import { migrate } from '../src/core/save.js';
import { createBell, rewards } from '../src/ui/bell.js';
import { PAGES } from '../src/ui/panels.js';

const town = () => { const S = migrate(JSON.parse(readFileSync(new URL('../assets/tests/pays.json', import.meta.url)))); S.flow = E.compute(S); checkMissions(S); return S; };
test('Cloche : elle compte, se lit, regroupe et reste courte', () => {
  const R = C.newGame({ seed: 7 }); R.flow = E.compute(R); const b = createBell(); assert.equal(b.state(R).on, false); let went = 0; b.add('Un marchand', 'good', ['Montrer', () => { went += 1; }], 0); b.add('Grève', 'bad', null, 5); b.add('Grève', 'bad', null, 9);
  const s = b.state(R); assert.ok(s.on && s.bad); assert.equal(s.n, 2); const html = b.page(R, 130); assert.ok(html.includes('Grève (2)') && html.includes('data-a="bellgo" data-v="1"')); b.action(1)(); assert.equal(went, 1); b.read(); assert.equal(b.state(R).n, 0); assert.ok(b.state(R).on, 'les nouvelles lues restent consultables');
  for (let i = 0; i < 80; i += 1) b.add(`n${i}`); assert.equal(b.state(R).n, 30); b.clear(); assert.equal(b.state(R).on, false);
});
test('Récompenses : chaque bouton de la cloche a son pareil dans la page des missions', () => {
  const S = town(); const l = rewards(S); assert.ok(l.length > 3); const page = PAGES.defis(S); for (const g of l) assert.ok(page.includes(`data-a="${g.a}" data-v="${g.k}"`), g.k); const m = l.find((g) => g.a === 'mission'); assert.ok(takeMission(S, m.k).ok); assert.equal(rewards(S).length, l.length - 1);
});
