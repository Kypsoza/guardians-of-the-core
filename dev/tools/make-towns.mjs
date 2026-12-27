// Refait les villes toutes prêtes du mode test, à partir d'une partie jouée par le joueur automatique.
// Usage : node tools/make-towns.mjs [graine]. Compter plusieurs minutes.
import fs from 'node:fs';
import { play } from './bot.mjs';
import { STEP_COST } from '../src/core/decom.js';

const AT = { structure: 'debut', cryostat: 'pays', anneau: 'anneau', fermeture: 'plasma', tokamak: 'apres' }; const left = new Set(['reconversion', 'villes', 'nations', 'releve']);
const save = (S, name) => { const body = JSON.stringify({ ...S, hist: S.hist.slice(-40) }, (k, v) => (k === 'flow' || k === 'undo' || k === 'root' ? undefined : typeof v === 'number' ? +v.toFixed(3) : v)); fs.writeFileSync(new URL(`../assets/tests/${name}.json`, import.meta.url), body); console.log(name, (S.time / 3600).toFixed(1), 'h', body.length); };
/** La ville juste avant le démontage : le joueur automatique vient déjà de le lancer. */
const untouched = (S) => (S.decom ? { ...S, project: null, site: {}, hold: 0, ways: {}, shelf: {}, decom: undefined, iter: { ...S.iter, fund: S.iter.fund + STEP_COST } } : S);
play(Number(process.argv[2]) || 7, 'normal', { hours: 90, full: true, onStep(S, id) {
  if (AT[id]) save(S, AT[id]); const done = (l) => l.filter((k) => S.done.includes(k)).length;
  if (left.has('reconversion') && done(['derniere'])) { left.delete('reconversion'); save(untouched(S), 'reconversion'); }
  if (left.has('villes') && done(['d_terrain'])) { left.delete('villes'); save(S, 'villes'); } if (left.has('nations') && S.nat?.at.japon?.step === 3) { left.delete('nations'); save(S, 'nations'); } if (left.has('releve') && done(['solaris', 'ferrum', 'verde']) === 3) { left.delete('releve'); save(S, 'releve'); }
} });
