// Mesures sur l'appareil : fluidité, ralentissements, erreurs. Rien ne part sans que le joueur appuie sur le bouton,
// ou active l'envoi pendant la partie. La version hébergée sur le compte Claude range les résultats dans sa base privée ;
// ailleurs, le joueur partage lui-même un fichier.
import { t, num } from '../core/i18n.js';
import { VERSION } from '../core/data.js';
import { near1, sumUp, verdictOf } from '../core/measure.js';
import { ic } from './icons.js';

const PARTS = [['large', 8], ['proche', 8], ['trajet', 12], ['page', 6]]; // passages du test, en secondes
export const TOTAL = PARTS.reduce((n, p) => n + p[1], 0);
const KEEP = 180; const ROUND = 10000; const LIVE = 60000; // une ligne toutes les 10 s, 30 minutes gardées ; envoi toutes les minutes
const errors = []; const note = (m) => { if (errors.length < 20) errors.push({ t: Math.round(performance.now() / 1000), m: String(m).slice(0, 300) }); };
addEventListener('error', (e) => note(e.message ? `${e.message} ${(e.filename || '').split('/').pop()}:${e.lineno || ''}` : `fichier ${e.target?.src || e.target?.href || ''}`)); addEventListener('unhandledrejection', (e) => note(e.reason?.message || e.reason));

async function phone() {
  const n = navigator; let model = ''; let system = ''; try { const h = await n.userAgentData?.getHighEntropyValues?.(['model', 'platformVersion']); if (h) { model = h.model; system = `${h.platform} ${h.platformVersion}`; } } catch { /* pas donné par ce navigateur */ }
  let gpu = ''; try { const c = document.createElement('canvas').getContext('webgl'); const x = c.getExtension('WEBGL_debug_renderer_info'); gpu = c.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : c.RENDERER); c.getExtension('WEBGL_lose_context')?.loseContext(); } catch { /* non lisible */ }
  return { modele: model, systeme: system, navigateur: n.userAgent, gpu, ecran: `${innerWidth}×${innerHeight}`, densite: devicePixelRatio, coeurs: n.hardwareConcurrency || 0, memoire: n.deviceMemory || 0, installe: matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches };
}
/** Base privée de la page, quand le jeu est hébergé sur le compte Claude. */
let base; const store = () => (base ||= window.claude?.use ? Promise.race([window.claude.use('db'), new Promise((r) => { setTimeout(r, 15000, null); })]).catch(() => null) : Promise.resolve(null));

export function createDevice({ view, get, open, close, modal }) {
  const id = `${new Date().toISOString().slice(0, 19).replace(/[^0-9]/g, '')}-${Math.random().toString(36).slice(2, 6)}`; let last = 0; let run = null; let bin = []; let steps = []; const lines = []; let binAt = 0; let liveAt = 0; let live = false; let result = null; let hosted = false; let box = null; let info = null;
  const town = () => { const { S } = get(); return { heures: near1(S.time / 3600), etape: S.stage, batiments: S.buildings.length, habitants: Math.round(S.flow?.pop || 0), routes: S.roads.length, zones: S.zones.length, vitesse: S.speed }; };
  const scene = () => ({ dessins: view.quality.calls, triangles: view.quality.tris, nettete: view.quality.steps[view.quality.i], allegee: view.quality.low });
  const pack = async (more) => JSON.parse(JSON.stringify({ version: VERSION, date: new Date().toISOString(), appareil: (info ||= await phone()), ville: town(), scene: scene(), tas: performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1e6) : null, calcul: sumUp(steps), erreurs: errors, ...more }));
  const put = async (path, data) => { const db = await store(); if (!db) return false; await db.doc(path).set(data); return true; };
  const push = () => { pack({ suivi: lines }).then((d) => put(`parties/${id}`, d)).catch(() => {}); };
  function go(part) {
    const { S } = get(); if (part === 'large') { close(); view.overview(); } if (part === 'proche') { const b = S.buildings[Math.floor(S.buildings.length / 2)]; if (b) view.lookAt(b, 34); }
    if (part === 'page') open(); if (part !== 'page' && part !== 'large') close(); run.hop = 0;
  }
  async function finish() {
    const parts = Object.fromEntries(run.parts.map((p) => [p.k, sumUp(p.l)])); const all = sumUp(run.parts.flatMap((p) => p.l)); run = null; box?.remove(); box = null; close(); result = await pack({ mesures: { tout: all, ...parts }, avis: verdictOf(all) }); show();
  }
  function show() {
    const a = result.mesures.tout; modal(`<h2>${t('dv_done')}</h2><p class="dv ${result.avis}"><b>${t(`dv_${result.avis}`)}</b></p><div class="gains"><span>${ic('play')}${t('dv_fps', { n: num(a.ips) })}</span><span>${ic('fast')}${t('dv_slow', { n: num(a.lentes) })}</span>${errors.length ? `<span>${ic('close')}${t('dv_err', { n: num(errors.length) })}</span>` : ''}</div><label class="dvn">${t('dv_note')}<textarea id="dvnote" rows="3" maxlength="600"></textarea></label><details class="dvd"><summary>${t('dv_what')}</summary><p>${t('dv_list')}</p></details><div class="acts"><button type="button" class="btn main" data-a="devsend">${t(hosted ? 'dv_send' : 'dv_share')}</button><button type="button" class="btn soft" data-a="closemodal">${t('dv_no')}</button></div>`);
  }
  store().then((db) => { hosted = !!db; });
  return {
    get hosted() { return hosted; }, get running() { return !!run; },
    follow(on) { live = on; liveAt = 0; },
    start() { if (run) return; const parts = PARTS.map(([k, s]) => ({ k, s, l: [] })); run = { parts, i: 0, t: 0, hop: 0 }; box = document.createElement('div'); box.id = 'probe'; document.body.append(box); go(parts[0].k); },
    stop() { if (!run) return; run = null; box?.remove(); box = null; },
    /** Durée du calcul d'une seconde de jeu. */
    step(ms) { steps.push(ms); if (steps.length > 600) steps = steps.slice(-300); },
    frame(now) {
      const d = now - last; last = now; if (d <= 0 || d > 2000) { bin = []; binAt = now; return; } bin.push(d); // retour d'une autre application : pas une image lente
      if (now - binAt > ROUND) { const b = sumUp(bin); const c = get(); lines.push({ t: Math.round(now / 1000), ips: b.ips, p95: b.p95, pire: b.pire, vue: near1(view.cam.d, 0), page: c.ui.panel?.k || '', ...scene() }); if (lines.length > KEEP) lines.shift(); bin = []; binAt = now; if (live && now - liveAt > LIVE) { liveAt = now; push(); } }
      if (!run) return; const p = run.parts[run.i]; run.t += d / 1000; if (run.t > 0.6) p.l.push(d); // le premier instant d'un passage prépare l'image
      if (p.k === 'trajet' && run.t > run.hop * 2.4) { const { S } = get(); const b = S.buildings[(run.hop * 37) % S.buildings.length]; run.hop += 1; if (b) view.lookAt(b, 40 + (run.hop % 3) * 14); }
      const left = run.parts.slice(run.i).reduce((n, x) => n + x.s, 0) - run.t; const s = Math.max(0, Math.ceil(left)); if (box && box.dataset.s !== String(s)) { box.dataset.s = s; box.innerHTML = `<span>${t('dv_run', { n: s })}</span><button type="button" class="btn soft" data-a="devstop">${t('dv_stop')}</button>`; }
      if (run.t >= p.s) { run.i += 1; run.t = 0; if (run.i >= run.parts.length) finish(); else go(run.parts[run.i].k); }
    },
    /** Renvoie 'envoye', 'partage', 'copie' ou 'rate'. */
    async send() {
      if (!result) return 'rate'; const text = document.getElementById('dvnote')?.value.trim() || ''; const data = { ...result, remarque: text, suivi: lines.slice(-30) };
      try { if (await put(`mesures/${id}-${Date.now() % 1e6}`, data)) return 'envoye'; } catch { /* base indisponible : on partage un fichier */ }
      const raw = JSON.stringify(data, null, 1); const file = new File([raw], `guardians-mesure-${id}.txt`, { type: 'text/plain' });
      if (navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file], title: 'Guardians of the Core' }); return 'partage'; } catch (e) { if (e.name === 'AbortError') return 'annule'; } }
      try { await navigator.clipboard.writeText(raw); return 'copie'; } catch { return 'rate'; }
    },
  };
}
