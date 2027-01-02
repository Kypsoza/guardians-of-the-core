// Point d'entrée : relie l'état, la simulation, la scène et l'interface.
import { applyClearing } from './core/world.js';
import { CLEAR, clearable, clearForest, rectCells } from './core/clear.js';
import * as Watch from './core/watch.js';
import { goodsText } from './ui/watch.js';
import * as Start from './core/start.js';
import * as Rg from './ui/evolve.js';
import { passage, goBack, goForth, recordOf, record as markRegion, BACKUP, AFTER } from './core/passage.js';
import { oldLand } from './core/region.js';
import { ORES } from './core/shoe.js';
import { createWatch, landed } from './core/maj.js';
import { majBox, majNews } from './ui/maj.js';
import { helpPanel, helpMark } from './ui/help.js';
import { boosts } from './core/boost.js';
import { NOVEL, readNovel } from './core/novel.js';
import { due, shown, keepRecap } from './core/news.js';
import { novelModal, whereBox } from './ui/novel.js';
import * as Fr from './ui/fret.js';
import * as Pa from './core/pacts.js';
import * as H from './core/horizon.js';
import { awayPin, pinParse } from './ui/horizon.js';
import * as Gd from './core/grand.js';
import { planModule } from './core/moon.js';
import { renew } from './core/renew.js';
import { grandPanel, grandGoal, awayGrands, retroModal, workName, lotName, opensText, draftOf } from './ui/grand.js';
import './view/grands.js';
import { createPlaces } from './view/places.js';
import { createJourney } from './view/places/film.js';
import { placeOpen, PLACES } from './core/places.js';
import * as Lx from './ui/places.js';
import { pics, picture } from './ui/pics.js';
import { createSites } from './view/sites.js';
import { openLine, closeLine, pick as pickPath, reconvert, convert } from './core/fret.js';
import { seen } from './core/marks.js';
import { listenKeys } from './ui/keys.js';
import { VERSION, JOBS, BUILDINGS, RES, TECHS, SERVICES, SERVICE_KEYS, STAGES, PREP, LANDS, OFF, N } from './core/data.js';
import { PAGES, landing, catOf } from './core/nav.js';
import * as C from './core/commands.js';
import * as E from './core/economy.js';
import { sizeOf, suggest, walled, terrain, wild, network, linked, areaOf, fitTurn, farms, roleOf } from './core/world.js';
import { t, setLang, getLang, num, short, signed } from './core/i18n.js';
import { alerts, fullOf, zoneFor, hasLand, groundOf, prereqs } from './core/goals.js';
import { checkMissions, missions, takeMission } from './core/missions.js';
import * as Store from './core/save.js';
import { TRIALS } from './core/trials.js';
import { PROJECTS } from './core/chapters.js';
import { SHOT_KEYS, machineOn, shotBlock, shotOpen, needOf } from './core/shots.js';
import { prepDone, prepState, PREP_KEYS, staffLeft } from './core/crews.js';
import { siteFree, HIGH_MAX, SOIL } from './core/decom.js';
import { shotEnd, museum, blockText } from './ui/iter.js';
import * as Town from './core/town.js';
import { taxText, lotsPanel, waitIcon, kindSeg, kindNeeds, needText } from './ui/city.js';
import { SANDBOX, townOf, cheat, callNow } from './core/tests.js';
import * as A from './ui/after.js';
import * as Life from './ui/life.js';
import { createDevice } from './ui/device.js';
import * as Around from './ui/around.js';
import * as My from './core/mayors.js';
import { threeBoons, seedFor, MAP_KEYS } from './core/maps.js';
import { LINES } from './core/transit.js';
import { openGame } from './ui/games/arcade.js';
import { joyOf, moodOn } from './core/mood.js';
import { ASKS, holding as urgent } from './core/choices.js';
import { pleaNow } from './core/politics.js';
import * as Pol from './ui/politics.js';
import * as Bld from './ui/build.js';
import { runOf } from './core/exports.js';
import * as Laws from './core/laws.js';
import { GAMES, record, levelOf as hardOf } from './core/games.js';
import { bookPanel, bookText } from './ui/notebook.js';
import { loadModels, createScene } from './view/scene.js';
import { makeThumbs } from './view/thumbs.js';
import { ic } from './ui/icons.js';
import * as P from './ui/panels.js';
import { createFinale, createMoment } from './ui/finale.js';
import * as Na from './core/nations.js';
import * as Su from './core/startups.js';
import * as Nat from './ui/nations.js';
import { createGuide, introPage } from './ui/guide.js';
import { createTour, middle } from './ui/tour.js';
import { skyChip, skyOn } from './ui/power.js';
import { pending, choices } from './core/levels.js';
import * as Gap from './ui/gaps.js';
import { folkNow, folkState, wayState, hoodAt } from './core/gaps.js';
import { nameOf } from './core/civil.js';
import { signals, hint, homeLack, needIcon } from './ui/advice.js';
import { layerBar } from './ui/layers.js';
import * as Land from './ui/land.js';
import { siteSpots, siteFreeToMove, sitePaidMove, planCells, sitePrice } from './core/site.js';
import { openMap } from './core/ten.js';
import { siteOf, levels, footprint } from './core/world.js';
import { sectors } from './core/goals.js';
import { KINDS, ROADS, planRoad, segmentAt, roadKind, avenueBus } from './core/roads.js';
import { createBell, rewards } from './ui/bell.js';
import { createPc } from './ui/pc/index.js';
import { music } from './ui/music.js';
import * as Update from './update.js';
import { createCloud } from './cloud.js';

const $ = (id) => document.getElementById(id);
const DEFAULTS = { drop: '', mus: 70, sfx: 70, vib: true, quality: 'auto', still: false, saver: false, calm: false, awake: false, decor: true, scenes: true, night: 'normale' };
const prefs = { ...DEFAULTS, lang: (navigator.language || 'fr').toLowerCase().startsWith('fr') ? 'fr' : 'en', ...(Store.prefs.get('prefs') || {}) };
if ('sound' in prefs) { if (!prefs.sound) prefs.sfx = 0; if (!prefs.music) prefs.mus = 0; delete prefs.sound; delete prefs.music; } // anciens interrupteurs
const root = document.documentElement; const alone = () => matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches || navigator.standalone === true;
const ui = { panel: null, cat: 'rues', prod: '', page: '', site: 'etape', wtab: 'carte', q: '', show: 'tous', set: 'reglages', can: { vib: !!navigator.vibrate && matchMedia('(pointer: coarse)').matches, full: !!root.requestFullscreen && document.fullscreenEnabled && !alone(), awake: 'wakeLock' in navigator, install: false, update: !/claude/.test(location.hostname), google: /^(kypsoza\.github\.io|localhost)$/.test(location.hostname) }, places: [], full: false, update: { state: 'idle', found: '' }, hint: '', sure: '', prefs, saveText: '', quality: null, place: null, road: null, need: '', drop: prefs.drop, sign: '', zone: 'cadarache', spot: '', spots: { fav: [], last: '', seen: [], at: {}, city: null } };
let S = null; let R = null; // S : territoire affiché ; R : partie de Cadarache, celle qui avance et s'enregistre
let view = null; let zones = null; let thumb = () => ''; let device = Store.deviceId(); let meta = {}; let frozen = false; let behind = false; let dirty = false; let modalOpen = false; let guide = null; let tour = null; let started = false;
setLang(prefs.lang); const whole = (s) => s.slot === 'campagne' || s.slot === 'test'; // partie complète : objectifs, pays et scène de fin

// --- Sons et messages ---------------------------------------------------------------------------------------
const audio = {};
const BUZZ = { build: 18, ok: 12, done: [25, 50, 40], error: [30, 40, 30] };
function play(name, v = 0.4) { if (prefs.vib && ui.can.vib && BUZZ[name]) navigator.vibrate(BUZZ[name]); if (!prefs.sfx) return; try { const a = (audio[name] ||= new Audio(`assets/sfx/${name}.mp3`)).cloneNode(); a.volume = Math.min(1, (v * prefs.sfx) / 70); a.play().catch(() => {}); } catch { /* son indisponible */ } }
/** Les nouvelles de la ville vont dans la cloche. Seule la réponse à un geste du joueur s'affiche en barre, le temps de la lire. */
const bell = createBell(); let telling = false;
function inform(text, cls = '', action = null) { bell.add(text, cls, action, performance.now() / 1000); drawBell(); }
function drawBell() {
  const el = $('bell'); const b = R && bell.state(R); el.hidden = !b?.on || modalOpen || !!ui.place || !!ui.road || !!ui.panel || !$('drop').hidden || !!guide?.on || document.body.classList.contains('touring'); if (el.hidden) return;
  put('bell', `${ic('cloche')}${b.n ? `<i>${b.n > 9 ? '9+' : b.n}</i>` : ''}`); el.classList.toggle('bad', b.bad); el.setAttribute('aria-label', `${t('be_t')} : ${num(b.n)}`);
  if (b.n > (+el.dataset.n || 0)) { el.classList.remove('ring'); void el.offsetWidth; el.classList.add('ring'); } el.dataset.n = b.n;
  if (!R.flags.cloche && !telling) { R.flags.cloche = 1; toast(t('be_first')); }
}
/** Mène à une récompense : la page des missions, sur la bonne ligne. */
function seePrize(k, a) {
  closeModal(); if (S.land) visit(''); act('open', 'defis'); const row = document.querySelector(`#pbody [data-a=${a}][data-v=${k}]`)?.closest('.order'); if (!row) return;
  row.scrollIntoView({ block: 'center' }); row.classList.add('here');
}
function toast(text, cls = '', action = null) {
  if (telling) { if (telling !== 'vu') inform(text, cls, action); return; }
  const el = document.createElement('div'); el.className = `toast ${cls}`; const p = document.createElement('p'); p.textContent = text; el.append(p);
  if (action) { const b = document.createElement('button'); b.className = 'btn soft small'; b.textContent = action[0]; b.onclick = () => { el.remove(); action[1](); }; el.append(b); }
  const box = $('toasts'); for (const old of [...box.children]) if (old.firstChild.textContent === text) old.remove(); while (box.children.length > 1) box.firstChild.remove(); box.append(el); setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 300); }, action ? 5000 : 2600);
}
/** Ouvre la recherche demandée : le bon onglet, la découverte choisie et visible. La flèche ramène au panneau d'avant. */
function seeTech(id, toggle) {
  const here = ui.panel?.k === 'research'; ui.tech = here && toggle && ui.tech === id ? '' : id; ui.tree = TECHS[id].branch; if (here) draw(true); else openPanel({ k: 'research', from: ui.panel });
  if (ui.tech) document.querySelector(`.rn[data-v=${id}]`)?.scrollIntoView({ block: 'nearest', behavior: here ? 'smooth' : 'instant' });
}
const fail = (r) => {
  play('error', 0.3); if (r.error === 'recherche' && TECHS[r.tech]) return toast(P.failText(r), 'bad', [t('show'), () => act('tech', r.tech)]); if (r.error !== 'matiere') return toast(r.error === 'place' ? P.whyText(r.why) : P.failText(r), 'bad');
  const f = S.flow.r[r.res]; const gain = f.made - f.used; if (r.aside) return toast(P.failText(r), 'bad', [t('aside'), () => act('aside', r.aside)]); ui.need = r.res; ui.needAt = performance.now() + 7000; hud(); toast(P.failText(r) + (gain > 0.05 ? ` (${t('e_wait', { n: Math.max(1, Math.ceil(r.lack / gain)) })})` : ''), 'bad', [t('show'), () => act('res', r.res)]);
};

// --- Sauvegarde ---------------------------------------------------------------------------------------------
async function save() {
  if (!R || frozen || holding || behind || crossing) return false; dirty = false; const env = Store.pack(R, device, meta.seen); let saved2 = false; const r = await Store.write(keyOf(), env, meta.sum || null);
  if (r.newer) { frozen = true; toast(t('newer_t'), 'bad'); } else if (r.conflict) { frozen = true; toast(t('tab_conflict'), 'bad'); } else if (r.error) ui.saveText = t('savefail'); else { meta = { seen: env.seen, sum: r.fallback ? meta.sum : env.sum }; lastSum = env.sum; saved2 = true; /* rangée de côté faute de place : la base garde sa dernière révision, l'écriture suivante doit la reconnaître */ if (R.mode === 'expert' && R.slot === 'campagne' && R.credits > 400 && R.flow.net > 0 && !R.broke) Store.write(`${keyOf()}:sain`, env); ui.saveText = t('saved', { t: new Date(env.savedAt).toLocaleTimeString(getLang() === 'fr' ? 'fr-FR' : 'en-GB', { hour: '2-digit', minute: '2-digit' }) }); }
  return saved2;
}
let lastSum = null; let chainSave = Promise.resolve(); const queueSave = () => (chainSave = chainSave.then(save, save));
function use(state, m = {}) {
  renew(state); applyClearing(state); S = R = state; meta = m; frozen = false; later = null; if (S.slot === 'campagne' && S.stage >= 3) Store.prefs.set('vet', true); Store.prefs.set('slot', /^essai-/.test(S.slot) ? 'campagne' : S.slot); S.flow = E.compute(S); C.refreshOrders(S); C.relink(S); if (S.slot !== 'campagne' || S.time > 60) S.flags.tuto = 99; if (S.flags.tuto === 99) Start.adopt(S); music.era(S.stage); S.flow = E.compute(S); Object.assign(ui, { panel: null, place: null, road: null, sure: '', hint: '', importing: false }); notes.length = 0; bell.clear(); if (R.flags.fumee) { delete R.flags.fumee; inform(t('be_smoke')); } if (crossNote) { crossNote = false; inform(t('rg_fail'), 'bad', [t('rg_fail_go'), () => act('sets', 'sauvegarde')]); } if (R.region?.fresh && R.region.tell) { delete R.region.tell; dirty = true; inform(t('rg_fresh'), 'good'); } ui.region = null; ui.rgv = null; readRegion(); force = urgent(R); view.setState(S); for (const L of Object.values(S.lands || {})) L.flow = E.compute(L); if (S.buildings.length) view.look(1, 7, innerWidth < innerHeight ? 62 : 56); else view.lookSite(innerWidth < innerHeight ? 78 : 60); readZones(); ui.zone = 'cadarache'; ui.spot = ''; if (ui.spots.city && S.buildings.length) { const [x, z, d, a] = ui.spots.city; view.look(x, z, d); view.cam.tyaw = a; Object.assign(view.cam, { x, z, d, yaw: a }); } closePanel(); placeBar(); hud(true);
}
/** Trois parties au choix. La première garde le nom d'origine, pour les sauvegardes d'avant. */
const placeKey = (n) => (n === 1 ? 'campagne' : `campagne-${n}`); const KEYS = [1, 2, 3].map(placeKey); let place = Store.prefs.get('place') || 1; let nextPlace = 0; const keyOf = () => (R.slot === 'campagne' ? placeKey(place) : R.slot);
const goPlace = (n) => { place = n; nextPlace = 0; Store.prefs.set('place', n); };
async function readPlaces() { const all = await Promise.all(KEYS.map((k) => Store.read(k).catch(() => null))); ui.places = all.map((e, i) => ({ n: i + 1, on: R?.slot === 'campagne' && place === i + 1, sum: R?.slot === 'campagne' && place === i + 1 ? { stage: R.stage, pop: R.flow.pop, time: R.time } : e?.summary || null })); draw(); }

// --- Copie en ligne (Google Drive) ---------------------------------------------------------------------------
const cloud = createCloud({ onChange: () => { if (ui.panel?.k === 'settings') draw(true); }, beforePull: () => { holding = true; } }); ui.google = cloud.state; let holding = false; let cloudAt = 0; let warned = false;
/** Synchronise, au plus `ms` millisecondes si le joueur attend, puis charge la partie affichée si l'autre appareil a avancé. */
async function sync(keys, ms = 0) {
  if (!ui.can.google || !cloud.state.on) return []; const stop = new AbortController(); const timer = ms ? setTimeout(() => stop.abort(), ms) : 0; cloudAt = performance.now();
  const out = await cloud.sync(keys, stop.signal); clearTimeout(timer); if (!out.some((x) => x.did === 'pull')) holding = false; if (cloud.state.paused && !warned && R) { warned = true; cloud.prepare(); inform(t('google_toast'), '', [t('google_back'), () => act('g-in')]); } return out;
}
async function settleCloud(out) {
  try {  if (R?.slot === 'campagne' && out.some((x) => x.did === 'pull' && x.key === keyOf())) { const r = await openSlot(keyOf()); if (r?.newer) tooNew(); else if (r) { use(r.st, { seen: r.env.seen, sum: r.env.sum }); toast(t('google_new'), 'good'); if (modalOpen) closeModal(); if (R.flags.tuto !== 99) intro(0); } }
  } finally { holding = false; }
  const ask = out.find((x) => x.did === 'ask'); if (!ask) return; ui.ask = ask; const card = (side, e) => `<button type="button" class="card row" data-a="g-keep" data-v="${side}"><span class="ct"><b>${t(side === 'local' ? 'two_here' : 'two_there')}</b><small>${P.sumText(e.summary)}</small><small>${new Date(e.savedAt).toLocaleString(getLang() === 'fr' ? 'fr-FR' : 'en-GB', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })}</small></span>${ic('chevron')}</button>`;
  modal(`<h2>${t('two_t')}</h2><p>${t('two_d', { x: t('place_n', { n: KEYS.indexOf(ask.key) + 1 }) })}</p><div class="modes">${card('local', ask.local)}${card('remote', ask.remote)}</div>`);
}
/** Le jeu se tait pendant la recherche : sinon une sauvegarde locale passerait devant la partie de l'autre appareil. */
async function pullFirst(ms) { if (!ui.can.google || !cloud.state.on) return []; holding = true; const job = sync(KEYS, ms); let gone = false; const late = new Promise((ok) => { setTimeout(() => { gone = true; ok([]); }, ms + 500); }); job.then((out) => { if (gone) settleCloud(out); }, () => {}); try { return await Promise.race([job, late]); } finally { holding = false; } }
const syncNow = () => queueSave().then(() => sync(KEYS)).then(settleCloud).then(readPlaces);

/** Le passage d'une ville à la nouvelle région : sur des copies, dans un seul onglet à la fois, le jeu à l'arrêt. En cas d'échec, la partie d'avant s'ouvre telle quelle. */
const vault = { read: Store.read, write: Store.write, put: Store.put, drop: Store.drop, open: Store.open, pack: Store.pack, prefs: Store.prefs }; const screen2 = Rg.createCrossing($('crossing')); let crossing = false; let crossNote = false;
const oneTab = (fn) => (navigator.locks ? navigator.locks.request(`gotc-region-${Store.DB}`, fn) : fn());
async function cross(slot, r, force = false) {
  if (r.st.flags.old8 || crossing) return r; renew(r.st); if (!oldLand(r.st)) return r; const last = recordOf(vault, r.env.gameId); if (!force && (last.off || last.n >= 2)) return r;
  crossing = true; screen2.open();
  try {
    return await oneTab(async () => {
      const env = (await Store.read(slot)) || r.env; if (Store.newer(env)) return { newer: true, env }; const st = env.sum === r.env.sum ? r.st : Store.open(env); renew(st); if (!oldLand(st)) return { st, env }; // un autre onglet vient de finir le même travail
      const x = await passage({ slot, env, store: vault, device, tell: screen2.tell, rest: screen2.rest, force }); if (x.did) { screen2.end(true); return { st: x.st, env: x.env }; } if (x.error) console.error(x.step, x.error);
      const now = (await Store.read(slot)) || env; crossNote = !['rien', 'refus', 'essais'].includes(x.why); return { st: Store.open(now), env: now }; // relue : le travail interrompu a pu toucher la partie ouverte en mémoire, jamais celle qui est rangée
    });
  } finally { crossing = false; screen2.end(false); prevT = performance.now(); }
}
/** Ce que les copies de cette partie permettent, pour les paramètres. */
async function readRegion() {
  if (!R || !KEYS.includes(keyOf())) { ui.region = null; return; } const [a, b] = await Promise.all([Store.read(BACKUP(keyOf())), Store.read(AFTER(keyOf()))]).catch(() => [null, null]); const mine = (e) => (e && e.gameId === R.id ? e.savedAt : ''); ui.region = { old: oldLand(R), back: mine(a), next: mine(b), why: recordOf(vault, R.id).why || '' }; draw();
}
/** Retour à la carte d'avant, ou reprise de la nouvelle : la partie d'aujourd'hui est rangée et relue avant tout changement. */
async function turnBack(way) {
  if (crossing || frozen) return; await queueSave(); crossing = true; const slot = keyOf(); try { const now = await Store.read(slot); const x = await (way === 'back' ? goBack : goForth)({ slot, now, store: vault }); if (x.error) { toast(t(x.error === 'place' ? 'rg_e_place' : x.error === 'conflit' ? 'tab_conflict' : 'rg_e_other'), 'bad'); return; } use(x.st, { seen: x.env.seen, sum: x.env.sum }); play('done', 0.5); toast(t(way === 'back' ? 'rg_done_back' : 'rg_done_forth'), 'good'); } finally { crossing = false; }
}
async function tryRegion() { if (crossing || frozen) return; await queueSave(); const slot = keyOf(); markRegion(vault, R.id, null); const env = await Store.read(slot); if (!env) return; const r = await cross(slot, { st: Store.open(env), env }, true); if (r?.newer) tooNew(); else use(r.st, { seen: r.env.seen, sum: r.env.sum }); }
/** Après une partie collée, reprise ou copiée : elle passe elle aussi à la nouvelle région, une fois rangée à sa place. */
async function settleIn() { await queueSave(); if (!oldLand(R) || !KEYS.includes(keyOf())) return; const env = await Store.read(keyOf()); if (!env || env.gameId !== R.id) return; const r = await cross(keyOf(), { st: Store.open(env), env }); if (r?.st) use(r.st, { seen: r.env.seen, sum: r.env.sum }); }
/** La visite : six arrêts au plus, dans la barre des calques. Elle s'arrête à tout moment et ne change rien. */
function visitRegion(i) { const l = Rg.visitSteps(S); const s = l[i]; if (!s) { ui.rgv = null; ui.layer = ''; hud(); return; } closeModal(); if (ui.panel) closePanel(); if (S.land) visit(''); ui.rgv = i; ui.layer = s.layer || 'region'; hud(); view.setLayer(s.layer); view.lookCell(s.c, s.r, s.d); }
async function openSlot(slot) { const r = await readSlot(slot); return r?.st && KEYS.includes(slot) && !r.prev ? cross(slot, r) : r; }
async function readSlot(slot) {
  const env = await Store.read(slot); if (!env) return null; if (Store.newer(env)) return { newer: true, env }; // jamais la copie d'avant à la place : elle ferait perdre la partie récente
  try { const st = Store.open(env); ui.hasPrev = !!(await Store.read(`${slot}:avant`)); ui.hasOrigin = !!(await Store.read(`${slot}:origine`)); ui.hasFret = !!(await Store.read(`${slot}:fret`)); return { st, env }; } catch { const prev = await Store.read(`${slot}:avant`); try { return { st: Store.open(prev), env: prev, prev: true }; } catch { return null; } }
}

// --- Fiches -------------------------------------------------------------------------------------------------
const wide = () => innerWidth > innerHeight || innerWidth >= 900;
// Retour : chaque fiche se souvient de l'écran d'où elle vient, avec sa page, son rayon, son filtre et son défilement.
const KEEP = ['helptab', 'piece', 'deal2', 'page', 'cat', 'prod', 'byname', 'site', 'wtab', 'world', 'mapf', 'q', 'show', 'kind', 'horizon', 'deal', 'good', 'mayor', 'set', 'tree', 'tech', 'shot', 'bview'];
let origin = null; let inside = false; const here = () => ({ ...ui.panel, src: ui.panel, ctx: { scroll: $('pbody').scrollTop, ...Object.fromEntries(KEEP.map((k) => [k, ui[k]])) } });
const spot3 = (p, c) => [p.k, p.id ?? p.r ?? '', p.k === 'manage' ? c.page : p.k === 'site' ? c.site : p.k === 'world' ? c.wtab : p.k === 'build' ? `${c.cat}${c.prod}` : ''].join('|');
/** D'où l'on vient. Rouvrir un écran déjà dans la suite des retours la raccourcit au lieu de tourner en rond. */
function came(p) {
  let f = 'from' in p ? p.from : inside ? origin : null; if (f && f === ui.panel) f = origin?.src === f ? origin : here(); const me = spot3(p, ui); for (let x = f, n = 0; x; x = x.from, n += 1) { if (!x.ctx || n > 8) { x.from = null; break; } if (spot3(x, x.ctx) === me) return x.from; } return f || null;
}
function openPanel(p) { if (!p.ctx) p.from = came(p); ui.panel = p; P.tip.on = ''; ui.sign = ''; document.body.classList.toggle('atlas', p.k === 'world' && ui.wtab === 'carte'); ui.sure = ''; ui.importing = false; ui.fore = null; ui.upg = null; if (!p.ctx) ui.bview = 'main'; if (p.k !== 'building') view.select(0); prepare(); $('panel').hidden = false; document.body.classList.add('open'); draw(true); $('pbody').scrollTop = p.ctx?.scroll || 0; inset(); if (ui.hint) $('pbody').querySelector('.hint')?.scrollIntoView({ block: 'nearest' }); }
function closePanel() { if (ui.panel) view?.release(); ui.panel = null; ui.hint = ''; $('panel').hidden = true; document.body.classList.remove('open', 'atlas', 'tall'); view?.select(0); inset(); tabs(); }
function inset() { requestAnimationFrame(() => { if (!view) return; if (pc?.on) { (zones?.id ? zones : view).inset(0, 0); return; } /* PC : les fenêtres flottent, la vue ne bouge pas */ if (zones?.id) { const b = $('panel').getBoundingClientRect(); const h = $('lieubar').offsetHeight; if ($('panel').hidden) zones.inset(0, wide() ? 0 : h * 0.7); else if (wide()) zones.inset(b.width, 0); else zones.inset(0, b.height); return; } if ($('panel').hidden) { if (ui.siting) { const k = $('placebar').getBoundingClientRect(); return innerHeight < 480 && wide() ? view.inset(-k.width - 60, 0) : view.inset(0, k.height); } if (ui.place) { const k = $('placebar').getBoundingClientRect(); const top = wide() ? 0 : Math.max(0, $('hud').getBoundingClientRect().bottom); return k.right < innerWidth * 0.6 ? view.inset(-k.right, 0) : view.inset(0, Math.max(0, innerHeight - k.top - top)); } if (!ui.road) return view.inset(0, 0); return wide() ? view.inset(innerHeight < 480 ? -innerWidth * 0.36 : 0, 70) : view.inset(0, 60); } const b = $('panel').getBoundingClientRect(); if (wide()) view.inset(b.width, 0); else view.inset(0, b.height + 60); }); }
function prepare() { // prévisions, calculées à l'ouverture seulement
  const p = ui.panel; if (!p) return;
  if (p.k === 'build') { ui.cat = catOf(ui.cat); if (ui.cat === 'pays' && !S.land) ui.cat = 'production'; ui.fore = {}; for (const k of P.buildTypes(S, ui)) if (C.available(S, k) && !BUILDINGS[k].item && !BUILDINGS[k].expo) ui.fore[k] = C.forecastBuild(S, k).net; }
  if (p.k === 'type' && C.available(S, p.id) && !BUILDINGS[p.id].item && !BUILDINGS[p.id].expo && !BUILDINGS[p.id].fixed && !BUILDINGS[p.id].auto) ui.fore = { [p.id]: C.forecastBuild(S, p.id).net };
  ui.goal = p.k === 'manage' && ui.page === 'nouveautes' ? goalOf() : null; ui.boost = p.k === 'res' && !RES[p.r]?.part ? { r: p.r, list: boosts(p.from?.k === 'world' ? R : S, p.r) } : null;
  if (p.k === 'building') { const b = C.find(S, p.id); if (!b) return; ui.alt = C.altOpen(S, b.type) ? C.forecastAlt(S, b.id) : null; ui.upg = E.def(b).fixed || E.def(b).poll < 0 || b.type === 'residence' || C.levelOf(b) >= 10 ? null : C.forecastUpgrade(S, b.id); ui.specs = {}; const at = pending(b)[0]; if (at) for (const k of choices(b.type, at)) ui.specs[k] = C.forecastSpec(S, b.id, at, k); }
}
function panelNow() { const p = ui.panel; if (p.k === 'build') return P.buildPanel(S, ui, thumb); if (p.k === 'settings') return P.settingsPanel(R, ui); if (p.k === 'region') return Rg.regionPanel(S); if (p.k === 'book') return bookPanel(answers, ui); if (p.k === 'world') return P.worldPages(R, ui, S.land || '', whole(R) ? Lx.TABS(R) : null); if (p.k === 'type') return P.typePanel(S, p.id, ui, thumb); if (p.k === 'find') return P.findPanel(S, ui); if (p.k === 'aide') return helpPanel(S, ui, p.id); if (p.k === 'lieux') return Lx.placesPanel(R, ui); if (p.k === 'manage') return P.managePanel(S, ui); if (p.k === 'research') return P.researchPanel(S, ui); if (p.k === 'site') return P.sitePanel(S, ui); if (p.k === 'grand') return grandPanel(R, p.id, ui); if (p.k === 'lots') return lotsPanel(S, p.at, ui); if (p.k === 'shops') return P.shopsPanel(S, p.at); if (p.k === 'zone') return P.zonePanel(S, p.z); if (p.k === 'line') return Fr.linePanel(R, p.id, ui); if (p.k === 'cargo') return Fr.cargoPanel(R, p.id); if (p.k === 'cargos') return Fr.cargosPanel(R, p.id); if (p.k === 'plan') return Land.planPanel(S, p.id, ui); if (p.k === 'res') return P.resourcePanel(p.from?.k === 'world' ? R : S, p.r, ui); return P.buildingPanel(S, p.id, ui); }
const last = {}; /** Réécrit un bloc. Les parties dépliées le restent, et le bouton choisi au clavier garde sa place. */
const put = (id, html) => {
  if (last[id] === html) return; last[id] = html; const el = $(id); const was = new Map([...el.querySelectorAll('details[data-f]')].map((d) => [d.dataset.f, d.open])); const at = document.activeElement; const key = at && el.contains(at) && at.dataset?.a ? [at.dataset.a, at.dataset.v, at.dataset.w] : null; el.innerHTML = html;
  for (const d of was.size ? el.querySelectorAll('details[data-f]') : []) if (was.has(d.dataset.f)) d.open = was.get(d.dataset.f); if (key) [...el.querySelectorAll('[data-a]')].find((x) => x.dataset.a === key[0] && x.dataset.v === key[1] && x.dataset.w === key[2])?.focus({ preventScroll: true });
};
let pressing = false; let pressAt = 0; addEventListener('pointerdown', () => { pressing = true; pressAt = performance.now(); }, true); for (const e of ['pointerup', 'pointercancel']) addEventListener(e, () => setTimeout(() => { pressing = false; }, 60), true);
function draw(force = false) {
  if (!ui.panel || (pressing && !force && performance.now() - pressAt < 8000) || (ui.importing && !force) || (!force && document.activeElement?.closest('#pbody') && /TEXTAREA|INPUT/.test(document.activeElement.tagName) && document.activeElement.type !== 'range')) return; const v = pc.dress(panelNow(), ui.panel); if (!v) return closePanel(); document.body.classList.toggle('tall', !!v.tall);
  const head = `${v.icon ? ic(v.icon) : ''}<span>${v.title}</span>`; const crumb = v.crumb && !ui.panel.from ? `<button type="button" class="crumb" data-a="${v.crumb[0]}"><small>${ic('back')}${v.crumb[1]}</small><h2>${head}</h2></button>` : `<h2>${head}${v.crumb ? `<small>${v.crumb[1]}</small>` : v.sub ? `<small>${v.sub}</small>` : ''}</h2>`;
  put('phead', `${ui.panel.from ? `<button type="button" class="round" data-a="back" aria-label="${t('back')}">${ic('back')}</button>` : ''}${crumb}${helpMark(ui, S) ? `<button type="button" class="round ask" data-a="helpon" data-v="${helpMark(ui, S)}" aria-label="${t('hp_q')}">?</button>` : ''}${wide() ? '' : `<button type="button" class="round grow" data-a="grow" aria-expanded="${!!ui.tall}" aria-label="${t(ui.tall ? 'nv_small' : 'nv_grow')}">${ic(ui.tall ? 'reduire' : 'agrandir')}</button>`}<button type="button" class="round" data-a="close" aria-label="${t('close')}">${ic('close')}</button>`);
  // Les rubriques sont toutes visibles, en grille : rien ne se cache derrière un défilement.
  put('ptabs', v.tabs ? v.tabs.map(([a, k, n, icon, dot]) => `<button type="button" class="${dot ? 'dot' : ''}" data-a="${a}" data-v="${k}" ${a === 'find' ? '' : `aria-pressed="${v.tab === k}"`}>${icon ? ic(icon) : ''}<span>${n}</span></button>`).join('') : ''); $('ptabs').hidden = !v.tabs; $('ptabs').className = v.tabs ? `n${v.cols || (v.tabs.length > 4 ? 3 : v.tabs.length)}${v.cols ? ' small' : ''}` : ''; put('pbody', v.body); tabs(); think();
}
/** Les prévisions se calculent une par une, après l'affichage : la fiche s'ouvre tout de suite et se complète. */
let thinking = 0;
function think() { if (thinking || !Watch.waiting()) return; thinking = setTimeout(() => { thinking = 0; Watch.work(); if (Watch.waiting()) think(); else if (ui.panel) draw(); }, 40); }
/** Résultats de la recherche, sans toucher au champ : le clavier du téléphone reste ouvert. */
function found() { const el = $('found'); if (el) el.innerHTML = P.foundList(S, ui.q, !!ui.panel?.help); }
document.addEventListener('input', (e) => { if (e.target.id !== 'findq') return; ui.q = e.target.value; found(); });
document.addEventListener('keydown', (e) => { if (e.target.id !== 'findq') return; if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); if (ui.q) act('findq', ''); else if (ui.panel?.from) act('back'); else closePanel(); } else if (e.key === 'Enter') { e.preventDefault(); e.target.blur(); $('found')?.querySelector('button')?.focus(); } });
function tabs() { const k = ui.panel?.k; const cur = k === 'build' || k === 'type' ? 'build' : k === 'research' ? 'research' : k === 'site' ? 'site' : k === 'manage' || k === 'res' ? 'manage' : ['world', 'lieux', 'line', 'cargo', 'cargos'].includes(k) ? 'world' : ''; for (const b of $('tabs').children) b.setAttribute('aria-pressed', String(b.dataset.v === cur)); }

// --- Bandeau ------------------------------------------------------------------------------------------------
function hud(force = false) {
  if (!S) return; waiting = S.buildings.reduce((n, b) => n + (pending(b).length ? 1 : 0), 0); const A = alerts(S); const n = S.flow.net; const hold = !S.land && !!S.lots.length; const at = hold && Town.lotWaiting(S); const cut = hold && !at && !Town.nextLot(S) && Town.farLot(S); ui.wait = at ? { ...at, icon: waitIcon(at.why) } : cut ? { ...cut, icon: 'route' } : null;
  put('stats', `<button type="button" data-a="open" data-v="bilan" aria-label="${t('credits')}">${ic('credits')}<b>${short(S.credits)}</b></button><button type="button" data-a="open" data-v="bilan" aria-label="${t('net')}"><b class="${n < -0.5 ? 'neg' : 'pos'}${Math.abs(n) >= 1000 ? ' long' : ''}">${Math.abs(n) >= 1e4 ? `${signed(n / 1e3)} k` : signed(n)}</b><small>${t('permin')}</small></button><button type="button" data-a="open" data-v="habitants" id="folk" aria-label="${t('pop')}">${moodOn(S) ? Life.smile(joyOf(S)) : ic('pop')}<b>${num(S.flow.pop)}</b></button><button type="button" id="clock" data-a="drop" data-v="time" aria-label="${t('clock')}">${ic(R.speed ? R.speed > 1 ? 'fast' : 'play' : 'pause')}<small>${R.speed ? `×${R.speed}` : ''}</small></button><button type="button" id="gear" data-a="settings" aria-label="${t('settings')}">${ic('gear')}</button>`);
  const W = $('tabs').children[4]; W.hidden = !whole(R); $('tabs').classList.toggle('four', W.hidden); W.classList.toggle('dot', Na.nationsOpen(R) ? !R.nat?.now && (R.nat?.done.length || 0) < Na.NATIONS_FOR_END : false);
  put('layers', ic('calques')); $('layers').setAttribute('aria-label', t('ly_t')); $('layers').hidden = (R.flags.tuto ?? 99) < 99 || !tour?.sees('ressources'); $('layers').setAttribute('aria-pressed', String(!!ui.layer)); showLayer();
  const F = S.flow; const need = performance.now() < ui.needAt ? ui.need : ''; const cost = ui.place && !ui.place.id ? C.priceOf(ui.place.type, ui.place.size).mats || {} : {};
  const lack = (r) => r === need || S.stock[r] < (cost[r] || 0) || (S.stock[r] < 1 && F.r[r].demand > F.r[r].made + 0.05);
  const known = P.knownRes(S, need);
  const load = SERVICE_KEYS.map((k) => { const v = F.serv[k]; const x = v.need / Math.max(1, v.cap); return { k, v, x, cls: x > 1.001 ? 'neg' : x > 0.85 ? 'mid' : '' }; });
  const drop = ui.place || ui.road || (ui.panel && !wide()) ? '' : ui.drop;
  const bubble = (id, inner, label, low) => { const el = $(id); put(id, inner); el.classList.toggle('low', low); el.setAttribute('aria-expanded', String(drop === id)); el.setAttribute('aria-label', label); };
  bubble('res', ic('stock'), t('b_res'), known.some(lack)); $('clock')?.setAttribute('aria-expanded', String(drop === 'time'));
  bubble('serv', `<span class="gauges">${load.map((o) => `<i class="${o.cls} g-${o.k}"><u style="height:${Math.min(100, o.x * 100).toFixed(0)}%"></u></i>`).join('')}</span>`, `${t('services')} : ${load.map((o) => `${t(`v_${o.k}`)} ${num(o.v.need)} / ${num(o.v.cap)}`).join(', ')}`, load.some((o) => o.cls === 'neg'));
  $('sky').hidden = !skyOn(S); if (!$('sky').hidden) { put('sky', skyChip(S)); $('sky').setAttribute('aria-label', t('pg_courant')); }
  $('drop').hidden = !drop; if (drop) { $('drop').className = `d-${drop}`; put('drop', drop === 'res' ? P.resTable(S, known, lack) : drop === 'serv' ? P.servTable(load) : P.clockMenu(R)); }
  const G = goalOf(); $('goal').hidden = !G || !!ui.siting || !!ui.place || !!ui.road; if (G) put('goal', `${ic(G.icon)}<span>${G.text}${G.sub ? `<small>${G.sub}</small>` : ''}${G.part != null ? `<i class="gbar"><u style="width:${Math.min(100, G.part * 100).toFixed(0)}%"></u></i>` : ''}</span>`); drawSigns(); guide?.draw(); drawPlace();
  linkNews(); if (checkMissions(R).length) { dirty = true; play('ok', 0.35); } drawBell();
  const dot = Object.keys(TECHS).some((k) => C.techState(R, k) === 'prete'); $('tabs').children[2].classList.toggle('dot', dot); $('tabs').children[1].classList.toggle('dot', C.challenges(R).some((c) => c.ready) || missions(R).some((m) => m.ready)); $('tabs').children[3].classList.toggle('dot', R.stage >= LANDS.inde.from && Object.keys(LANDS).some((k) => C.landState(R, k) === 'pret' && R.credits >= LANDS[k].fee));
  if (force) { for (const b of $('tabs').children) b.innerHTML = `${ic(b.dataset.v === 'world' ? 'monde' : b.dataset.v)}<span>${t(b.dataset.v === 'world' ? 'world_t' : b.dataset.v)}</span><kbd>${b.dataset.v === 'world' ? 'M' : [...$('tabs').children].indexOf(b) + 1}</kbd>`; for (const b of $('camera').querySelectorAll('[data-a=turn]')) b.setAttribute('aria-label', t(b.dataset.v === '1' ? 'turnR' : 'turnL')); }
  pc.draw();
}

/** Calque de la carte : sa barre se range quand un menu, une pose ou un tracé prend la place, la couleur reste sur le sol. */
function showLayer() { const on = !!ui.layer && !ui.panel && !ui.place && !ui.road; $('layerbar').hidden = !on; document.body.classList.toggle('layering', on); document.body.classList.toggle('visiting', on && ui.rgv != null); if (on) { put('layerbar', ui.rgv != null ? Rg.visitBar(S, ui.rgv) : ui.layer === 'region' ? Rg.regionBar() : layerBar(S, ui.layer)); document.body.style.setProperty('--lb', `${$('layerbar').offsetHeight}px`); } view.setLayer(ui.rgv != null ? Rg.visitSteps(S)[ui.rgv]?.layer || '' : ui.layer || ''); }
/** Le chantier vient d'être relié ou coupé : on le dit une fois, au moment où cela arrive. */
let linkId = ''; let linkWas = null;
function linkNews() { const now = !!R.siteFar; if (linkId !== R.id || (R.prep === 0 && !R.sitePlacement)) { linkId = R.id; linkWas = now; return; } if (now === linkWas) return; linkWas = now; if (ui.siting) return; if (now) inform(t('it_cut'), 'bad', [t('road_go'), () => act('siteroad')]); else { toast(t('it_on'), 'good'); play('done', 0.4); } }
/** But affiché en permanence : l'étape du chantier et son avancée. Toucher ouvre ses prérequis, rien d'autre. */
function goalOf() {
  if (S.land) return Nat.nationGoal(S) || { icon: S.land, text: t('land_goal', { x: P.landName(S) }) }; if (S.slot === 'libre') return null; if (!whole(S)) return { icon: 'target', text: t(`t_${S.slot.slice(6)}_d`) };
  if (S.prep != null && !S.paid) { const w = PREP[S.prep]; const can = C.canPrep(S); return { icon: 'site', text: t(`pp_${w.id}`), part: Math.min(1, w.pop ? S.flow.pop / w.pop : S.credits / w.cost), sub: can.ok ? t(S.prep ? 'pp_ready' : 'pp_sale') : can.error === 'habitants' ? t('pp_pop', { a: num(S.flow.pop), b: num(w.pop) }) : P.failText(can) }; }
  const st = E.stageOf(S); const see = S.done.includes('releve') ? '' : siteFree(S) || !C.chapterLock(S, 'projets') ? '' : S.decom ? 'demontage' : 'essais';
  if (see === 'demontage' && S.decom.high >= HIGH_MAX && !S.decom.road) return { icon: 'dechets', text: t('goal_waste'), part: 1 }; if (!st && see === 'demontage' && !prepDone(S)) { const n = PREP_KEYS.filter((k) => prepState(S, k) === 'fini').length; return { icon: 'site', text: t('goal_prep', { n }), part: n / 3 }; } if (!st && see === 'demontage') return { icon: 'site', text: t('goal_decom') };
  if (!st && see) { const n = SHOT_KEYS.filter((k) => S.iter.done[k]).length; const next = SHOT_KEYS.find((k) => shotOpen(S, k) && !S.iter.done[k]); const need = needOf(S, SHOT_KEYS.includes(ui.shot) && shotOpen(S, ui.shot) ? ui.shot : next || 'allumage'); const f = Math.min(1, S.iter.charge / need); return { icon: 'atome', text: t('goal_shot', { n, m: SHOT_KEYS.length }), part: f, sub: f >= 1 ? t('goal_ready') : t('goal_fill', { n: num(Math.floor(f * 100)) }) }; }
  const big = !st && grandGoal(S); if (big?.sub === t('gd_pret')) return { ...big, go: 'grands' }; if (big && !R.nat?.now && !R.nat?.pick && !Object.values(R.nationalContracts || {}).some((x) => x.step < 5)) return { ...big, go: 'grands' }; if (!st && S.done.includes('releve') && !big && Gd.WORK_KEYS.some((k) => !Gd.isDone(S, k)) && !Nat.homeGoal(S)) return { icon: 'grands', text: t('gd_t'), sub: t('gd_free'), go: 'grands' };
  if (!st) return Nat.homeGoal(S) || (big ? { ...big, go: 'grands' } : S.done.includes('releve') ? { icon: 'check', text: t('goal_done') } : { icon: 'site', text: t('goal_pick') });
  const p = prereqs(S, st); const n = num(Math.floor(p.part * 100)); const left = p.mats.filter((m) => !m.ok); const at = left.length && S.prep == null && !st.ch ? Watch.known(S) : 0; const slow = Number.isFinite(at) ? at : 0; think();
  return { icon: st.ch ? A.projectIcon(st.id) : 'site', text: st.ch ? t(`x_${st.id}`) : S.prep != null ? t(`pp_${st.id}`) : t('goal_step', { n: S.stage + 1, x: t(`s_${st.id}`) }), part: st.ch === 'demontage' ? (S.hold || 0) / st.hold : p.part, sub: S.siteFar ? t('u_far') : st.ch === 'demontage' && !left.length ? t('stage_pct', { n: num(Math.floor(((S.hold || 0) / st.hold) * 100)) }) : !S.feedSite ? t('goal_off') : wayState(S) === 'choix' && p.part < 0.02 ? t('wy_goal') : !left.length ? t('goal_wait') : slow ? t('goal_eta', { n, x: P.fmtTime(Math.max(60, slow)) }) : t('goal_part', { n }) };
}
/** Alertes : une petite icône ronde par problème, sur le côté. Toucher explique la cause, sans ouvrir de menu. Trois secondes d'attente évitent de clignoter. */
const heard = new Map(); let signList = [];
function drawSigns() {
  const now = performance.now(); const live = [...signals(S)]; const stuck = S.land && Nat.waitText(S); if (stuck) live.unshift({ id: `w${stuck.icon}`, icon: stuck.icon, big: true, go: 'natpage', title: stuck.title }); const e = S.land ? null : P.eventText(S); if (e) live.push({ id: `ev${S.event.id}`, icon: e.icon, info: true, title: e.title, why: e.text }); if (!S.land && S.ask) live.unshift({ id: `q${S.ask.id}`, face: ASKS[S.ask.id].who, big: true, go: 'askopen' }); if (!S.land && S.mayors?.crisis) live.unshift({ id: 'crise', face: My.MAYORS[S.mayors.crisis.k].who, big: true, go: 'crisisopen', title: t('cs_t') }); const plea = !S.land && pleaNow(S); if (plea) live.unshift({ id: `v${plea.who}`, face: plea.who, big: true, go: 'pleaopen', title: t('vw_yes') }); if (!S.land && S.cat) live.unshift({ id: 'chat', icon: 'chat', info: true, title: t('cat_sign'), why: t('cat_hint', { x: `${Math.max(1, Math.ceil((S.cat.end - S.time) / 60))} min` }) }); if (!S.land && S.mayors?.race && !S.mayors.race.end) live.unshift({ id: 'race', face: 'hector', big: true, go: 'raceopen' }); if (!S.land && S.play) live.unshift({ id: `j${S.play.id}`, icon: 'jeu', info: true, go: 'offer' }); const who = !S.land && folkNow(S); if (who && (!S.folk[who].seen || folkState(S, who) === 'pret')) live.push({ id: `f${who}`, face: who, big: true, go: 'folkopen', title: t(who) }); if (!S.land && staffLeft(S) > 0) live.unshift({ id: 'equipes', icon: 'pop', big: true, go: 'seeiter', title: t('tm_t') }); if (!S.land && S.decom?.soil?.st === 'sale') live.unshift({ id: 'sol', face: 'viviane', big: true, go: 'seeiter', title: t('so_t') });
  for (const a of live) { const h = heard.get(a.id); if (!h) heard.set(a.id, { at: now, end: now, a }); else Object.assign(h, { end: now, a }); } for (const [k, h] of heard) if (now - h.end > 2500) heard.delete(k);
  signList = [...heard.values()].filter((h) => h.a.go || now - h.at > 3000).map((h) => h.a); for (const a of signList) { const h = heard.get(a.id); if (!h.said) { h.said = true; if (!a.info && !a.go && S.time > 5) play('error', a.big ? 0.3 : 0.12); } }
  const rank = (a) => (a.go ? -1 : a.big ? 0 : a.info ? 2 : 1); signList.sort((a, b) => rank(a) - rank(b)); const room = ui.panel && !wide() ? 3 : innerHeight < 480 ? 3 : 6; const hide = !!ui.place || !!ui.road || modalOpen || (!$('drop').hidden && innerHeight < 480);
  const on = signList.find((a) => a.id === ui.sign); if (!on) ui.sign = ''; $('side').hidden = hide || !signList.length || ui.panel?.k === 'world' || (guide?.on && !!ui.panel && !wide()); $('side').classList.toggle('flat', !!ui.panel && !wide()); if ($('side').hidden) return;
  put('signs', signList.slice(0, room).map((a) => `<button type="button" class="${mood(a)}${now - heard.get(a.id).at < 9000 ? ' fresh' : ''}" data-a="${a.go || 'sign'}" data-v="${a.id}" aria-expanded="${a.id === ui.sign}" aria-label="${woe(a) ? `${t(LEVEL[mood(a)])} : ` : ''}${a.title || t(a.go === 'offer' ? 'jeux' : a.go === 'raceopen' ? 'rc_t' : 'as_open')}">${a.face ? Life.whoFace(a.face) : ic(a.icon)}${woe(a) ? '<i>!</i>' : ''}</button>`).join('') + (signList.length > room ? `<button type="button" class="more" data-a="open" data-v="alertes" aria-label="${t('pg_alertes')} : +${signList.length - room}">+${signList.length - room}</button>` : ''));
  $('ask').hidden = !on; if (!on) return; const tip = on.fix ? hint(S, on.fix) : ''; const asked = P.tip.on === `a${on.id}`;
  const m = mood(on); $('ask').className = asked ? `${m} told` : m; put('ask', `<header>${ic(woe(on) ? 'souci' : on.icon)}<span><small>${t(LEVEL[m])}</small><b>${on.title}</b></span><button type="button" data-a="sign" data-v="${on.id}" aria-label="${t('close')}">${ic('close')}</button></header><p>${woe(on) ? `<small>${t('pb_why')}</small>` : ''}${on.why}</p>${asked ? `<p class="tipt"><small>${t('pb_todo')}</small>${tip}</p>` : ''}<div>${tip && !asked ? `<button type="button" class="btn main small" data-a="tip" data-v="a${on.id}">${t('pb_do')}</button>` : ''}${on.at ? `<button type="button" class="btn soft small" data-a="see" data-v="${on.at}">${t('see')}</button>` : ''}</div>`); point();
}
/** Ton d'une alerte : problème urgent (rouge), problème ou menace (orange), habitant qui parle (bleu), simple nouvelle (vert). Seuls les vrais problèmes portent un « ! ». */
const LEVEL = { bad: 'pb_big', warn: 'pb_one', soon: 'pb_soon', who: 'as_open', info: 'pb_info' };
const mood = (a) => (a.info ? 'info' : a.go && a.go !== 'natpage' ? 'who' : a.big ? 'bad' : a.soon ? 'soon' : 'warn'); const woe = (a) => ['bad', 'warn', 'soon'].includes(mood(a));
/** Place la bulle en face de son icône, avec une pointe qui les relie. */
function point() {
  const btn = $('signs').querySelector('[aria-expanded=true]'); const box = $('ask'); if (!btn) return; const flat = $('side').classList.contains('flat'); const mid = flat ? btn.offsetLeft + btn.offsetWidth / 2 - box.offsetLeft : btn.offsetTop + btn.offsetHeight / 2 - $('signs').offsetTop;
  const down = flat ? 0 : Math.max(0, mid - box.offsetHeight + 26); box.style.marginTop = `${down}px`; box.style.setProperty('--pt', `${mid - down}px`);
}

// --- Pose d'un bâtiment --------------------------------------------------------------------------------------
/** Coin haut gauche d'un bâtiment de ce type posé au milieu de la vue : la proposition part de là, pas d'un point fixe de la ville. */
function nearView(type) { const [c, r] = view.centerCell(); const half = Math.floor(sizeOf(type) / 2); return [Math.max(0, Math.min(N - 1, c - half)), Math.max(0, Math.min(N - 1, r - half))]; }
function startPlace(type, id = 0, plan = null) {
  if (plan) { closePanel(); ui.place = { type, id: 0, size: 0, plan: plan.id || 'new', c: plan.c, r: plan.r, ...(plan.turn != null ? { turn: plan.turn, hand: true } : {}), ...(plan.size ? { size: plan.size } : {}) }; aim(); view.look((plan.c + ui.place.w / 2 - N / 2) * 2, (plan.r + ui.place.h / 2 - N / 2) * 2, Math.min(view.cam.td, 60)); placeBar(); hud(); inset(); return undefined; }
  const sick = type === 'parc' && S.buildings.filter((b) => E.def(b).homes).sort((a, b) => E.airAt(E.airOf(S), b) - E.airAt(E.airOf(S), a))[0]; const [c0, r0] = id ? [C.find(S, id).c, C.find(S, id).r] : sick ? [sick.c, sick.r] : tour.near(type) || nearView(type); const kind = groundOf(type); if (!id && kind && !hasLand(S, kind)) return act('zones', kind); const at = id ? { c: c0, r: r0 } : suggest(S, type, c0, r0); const shut = at ? null : walled(S, type); if (shut?.ids.length) return toast(t('way_shut', { x: t(C.find(S, shut.ids[0])?.type || type) }), 'bad', [t('show'), () => act('select', shut.ids[0])]); if (!at) return toast(t('zone_grow'), 'bad', [t('zones'), () => act('zones', kind || '')]);
  closePanel(); ui.place = { type, id, size: 0, ...at }; if (id) { const [w, h] = areaOf(S, type, id); ui.place.turn = h > w ? 1 : 0; ui.place.hand = true; } aim(); const { w, h } = ui.place; if (!pc.on || tour.on) view.look((at.c + w / 2 - N / 2) * 2, (at.r + h / 2 - N / 2) * 2, Math.min(view.cam.td, 46 + (Math.max(w, h) / 2 - 1) * 14)); placeBar(); hud(); inset();
}
/** Met à jour le bâtiment que l'on tient : tant que le joueur ne l'a pas tourné lui-même, il se met dans le sens qui convient au terrain. */
/** Amène la mine que l'on tient sur une place montrée par un « + ». Rien n'est acheté : il reste à confirmer. */
function toSpot(s) { const p = ui.place; if (!p || !s) return; Object.assign(p, { c: s.c, r: s.r, keep: [s.c, s.r, s.turn] }); aim(); view.look((s.c + s.w / 2 - N / 2) * 2, (s.r + s.h / 2 - N / 2) * 2, Math.min(view.cam.td, 62)); placeBar(); play('click', 0.3); }
/** Les autres places de cette mine, dans l'ordre où elles entourent la carte. */
const otherSpots = (p) => view.plus.filter((x) => x.spot && !(x.spot.c === p.c && x.spot.r === p.r));
function aim() { const p = ui.place; if (!p.hand) p.turn = p.keep && p.keep[0] === p.c && p.keep[1] === p.r ? p.keep[2] : fitTurn(S, p.type, p.c, p.r, null, p.size, p.id); [p.w, p.h] = Bld.boxFor(S, p); view.setGhost(p); }
/** Effet de l'emplacement choisi sur l'air des résidences. */
function airHint(p) {
  const d = BUILDINGS[p.type]; if (d.homes) { const a = E.airAt(E.airOf(S, p), p); return a > 0.05 ? t('air_here', { n: num(a * E.AIR_LOSS * 100) }) : ''; } if (!d.poll) return '';
  const homes = S.buildings.filter((b) => E.def(b).homes); const before = homes.map((b) => E.airAt(E.airOf(S, p.id ? { ...p, type: 'mairie' } : null), b)); const map = E.airOf(S, p); const n = homes.filter((b, i) => Math.abs(E.airAt(map, b) - before[i]) > 0.04).length; const hit = n ? t(d.poll > 0 ? 'air_worse' : 'air_better', { n }) : d.poll > 0 ? t('air_ok') : ''; return d.poll > 0 ? `${P.smokeText(p.type, d.poll)}. ${hit}` : hit;
}
function placeBar() {
  const p = ui.place; $('placebar').hidden = !p && !ui.road && !ui.siting; document.body.classList.toggle('placing', !!p || !!ui.road || !!ui.siting); document.body.classList.toggle('siting', !!ui.siting); if (ui.siting) { document.body.classList.remove('roading'); return put('placebar', Land.siteBar(S, ui.siting)); } document.body.classList.toggle('roading', !!ui.road); if (ui.road) return roadBar(); if (!p) return; const why = view.ghost?.why; const far = !why && !linked(network(S.roads), p.c, p.r, p.w, p.h); const price = C.priceOf(p.type, p.size); const pay = p.id ? { ok: true } : C.canPay(S, price.cost, price.mats);
  put('placebar', `<div class="pinfo"><b>${t(p.type)}</b><p class="${why || pay.error ? 'neg' : ''}">${why ? P.whyText(why) : pay.error ? Land.lacks(S, price).join('. ') : [P.soilText(S, p), p.id ? '' : P.needHint(S, p.type).replace(/\.$/, ''), Land.haulHint(S, p), p.id ? '' : A.nearHint(S, p), airHint(p), far ? t('place_far') : t('place_hint')].filter(Boolean).join('. ')}</p></div>${Bld.placeTools(S, p)}${otherSpots(p).length ? `<button type="button" class="btn soft wide planbtn" data-a="nextspot">${ic('plus')}<span>${t(otherSpots(p).length > 1 ? 'lo_next' : 'lo_next1', { n: num(otherSpots(p).length) })}</span></button>` : ''}${why && !p.id ? `<button type="button" class="btn soft wide planbtn" data-a="goodspot">${ic('pin')}<span>${t('place_best')}</span></button>` : ''}${!why && canPlan() && !p.id ? `<button type="button" class="btn soft wide planbtn" data-a="planplace">${ic('map')}<span>${t(p.plan ? 'pn_put' : 'pn_todo')}</span></button>` : ''}<button type="button" class="btn soft" data-a="noplace">${ic('close')}<span>${t('cancel')}</span></button><button type="button" class="btn main" data-a="place" ${p.plan ? 'hidden' : ''} ${why || pay.error ? 'aria-disabled="true"' : ''}>${ic('check')}<span>${p.id ? t('confirm_move') : price.cost ? `${t('build')} · ${num(price.cost)}` : t('build')}</span></button>`);
}
// --- Tracé des routes : gratuit, à la main, avec retour arrière --------------------------------------------------
/** Une route ou un quartier s'aménage en deux temps : se déplacer librement, puis choisir de tracer. */
function setPen(mode) { ui.road.mode = mode; clearPick(); ui.road.erase = mode === 'erase'; ui.road.box = null; const what = ui.road.line || (ui.road.lots ? 'lots' : ui.road.field ? 'field' : true); view.setPen(mode === 'move' ? false : what, what, ui.road.field); placeBar(); }
/** Les plans et le choix du chantier attendent la fin du didacticiel. */
const canPlan = () => !S.land && !tour.fresh && whole(R);
/** Choisir la place d'ITER : la région entière, trois idées, et le gabarit que l'on déplace. `first` : au tout début de la partie. */
function startSite(first = false) {
  if (!siteFreeToMove(S) && !sitePaidMove(S)) return; closePanel(); ui.place = null; ui.road = null; view.setGhost(null); view.setPen(false); const s = siteOf(S); const spots = siteSpots(S); ui.siting = { c: s.c, r: s.r, first, spots }; aimSite(s.c, s.r, false); view.overview(); hud(); inset();
}
function aimSite(c, r, go = true) { const p = ui.siting; if (!p) return; Object.assign(p, { c, r, sure: false, check: Land.siteCheck(S, c, r) }); view.setSite({ c, r, ok: !p.check.why, linked: p.check.linked, path: p.check.path, spots: p.spots }); placeBar(); if (go) view.look((c + 3 - N / 2) * 2, (r + 3 - N / 2) * 2, Math.min(view.cam.td, 96)); }
function endSite() { const first = ui.siting?.first; ui.siting = null; view.setSite(null); placeBar(); hud(); inset(); if (first) { view.lookSite(innerWidth < innerHeight ? 78 : 60); intro(0); } }
function startPlan(type) { const [c, r] = view.centerCell(); startPlace(type, 0, { c: Math.max(0, Math.min(N - 4, c)), r: Math.max(0, Math.min(N - 4, r)) }); }
/** Un tracé prévu suit le même geste que le vrai, sans rien coûter. */
function drawPlan(cells, first, last) {
  const L = ui.road; const k = L.lots ? 'lots' : L.line || 'road'; if (first) L.trail = []; L.trail.push(...cells); if (!last) { view.setSite(null); return null; }
  let list = L.trail; if (L.lots && list.length) { const [a, b, c, d] = boxOf([list[0], list.at(-1)]); list = Town.cellsOf([a, b, c, d]); } const r = L.erase ? C.erasePlan(S, list) : C.planCellsOf(S, k, list, L.lots ? String(L.kind) : L.line ? '' : L.way || 'rue'); L.trail = []; if (r.error) return fail(r); dirty = true; view.sync(); play('click', 0.3); placeBar(); return null;
}
function startRoad(id = 0) { ui.place = null; view.setGhost(null); closePanel(); ui.road = { way: 'rue' }; setPen(pc.on && !tour.on ? 'draw' : 'move'); const b = C.find(S, id) || (tour.on && (S.buildings.find((x) => x.far) || tour.lost)); const w = tour.way(b); if (w) view.lookAt(w, w.d); else if (b) view.lookAt(b, Math.min(view.cam.td, 44)); placeBar(); hud(); inset(); }
/** Champs d'une ferme : le joueur peint les cases autour d'elle, comme une route. */
function startFields(id) { const b = C.find(S, id); if (!b) return; ui.place = null; view.setGhost(null); closePanel(); ui.road = { field: id }; if (S.undo?.farm) S.undo = null; view.lookAt(b, Math.min(view.cam.td, 44)); setPen('draw'); hud(); inset(); }
function drawField(cells, first, last) {
  const b = C.find(S, ui.road.field); if (!b) return endRoad(); if (first) { ui.road.bad = null; ui.road.did = false; }
  if (cells.length) { const r = C.editPlots(S, b.id, cells, !ui.road.erase, !first && !!S.undo?.plots); if (r.n) { dirty = true; ui.road.did = true; view.sync(); play('click', 0.2); } if (r.error || r.why) ui.road.bad ||= r.error ? r : { error: 'place', why: r.why }; }
  if (last && ui.road.bad && (!ui.road.did || ui.road.bad.why === 'champ_plein')) fail(ui.road.bad); placeBar(); hud(); return null;
}
/** Tracé d'une ligne de train ou de tram : même geste, mais payant. On regarde d'abord un arrêt qui attend sa voie. */
function startLine(k) { ui.place = null; view.setGhost(null); closePanel(); ui.road = { line: k }; const on = new Set((S.lines || []).flatMap((l) => l.stops)); const b = S.buildings.find((x) => x.type === LINES[k].stop && !on.has(x.id)) || S.buildings.find((x) => x.type === LINES[k].stop); if (b) view.lookAt(b, Math.max(46, Math.min(view.cam.td, 62))); setPen('move'); hud(); inset(); }
function drawLine(cells, first, last) {
  const k = ui.road.line; if (first) { ui.road.bad = null; ui.road.did = false; } const was = (S.lines || []).filter((l) => l.k === k).length;
  if (cells.length) { const r = C.editLine(S, k, cells, !ui.road.erase, !first); if (r.n) { dirty = true; ui.road.did = true; view.sync(); play('click', 0.25); } if (r.error || r.why) ui.road.bad ||= r.error ? r : { error: 'place', why: r.why }; }
  if ((S.lines || []).filter((l) => l.k === k).length > was) { play('done', 0.5); toast(t('line_on', { x: t(`tp_${k}`) }), 'good'); }
  if (last && ui.road.bad && (!ui.road.did || ui.road.bad.error === 'credits')) fail(ui.road.bad); placeBar(); hud();
}
/** Dessin d'un quartier : même geste que les routes, avec un pinceau de deux cases. */
function startLots(kind = 0) { ui.place = null; view.setGhost(null); closePanel(); const want = kind || ui.lotKind || 1; ui.road = { lots: true, kind: Town.kindOpen(S, want) ? want : 1 }; setPen(pc.on && !tour.on ? 'draw' : 'move'); const b = tour.spot && middle(tour.spot); if (b) view.lookAt(b, 74 * (innerWidth < innerHeight ? Math.max(1, 844 / innerHeight) : 1)); else view.look(view.cam.tx, view.cam.tz, Math.max(46, Math.min(view.cam.td, 60))); placeBar(); hud(); inset(); }
/** Du coin touché au doigt : toute la zone, avec au moins la place d'une maison. */
const boxOf = ([[a, b], [c, r]]) => [Math.min(a, c), Math.min(b, r), Math.max(a, c, Math.min(a, c) + 1), Math.max(b, r, Math.min(b, r) + 1)];
/** Zone des boutiques : même geste qu'un quartier, sans choix de métier. */
function startShops() { startLots(1); ui.road.shops = true; ui.road.kind = 5; placeBar(); }
function drawShops(cells, first, last) {
  if (ui.road.erase) { const r = C.editShops(S, cells, false); if (r.n) { dirty = true; view.drawLots(); play('click', 0.2); } placeBar(); return hud(); }
  if (first) ui.road.box = [cells[0], cells[0]]; if (!ui.road.box) return undefined; if (cells.length) ui.road.box[1] = cells.at(-1); if (!last) return view.drawLots(boxOf(ui.road.box), 5);
  const [a, b, c, d] = boxOf(ui.road.box); const list = []; for (let y = b; y <= d; y += 1) for (let x = a; x <= c; x += 1) list.push([x, y]); ui.road.box = null; const r = C.editShops(S, list); view.drawLots();
  if (r.error) fail(r); else { dirty = true; play('build', 0.35); toast(r.n ? t('bq_new', { n: num(r.n) }) : t('bq_none'), r.n ? 'good' : '', r.n ? [t('road_undo'), () => act('undo')] : null); setPen('move'); } placeBar(); return hud();
}
function drawLots(cells, first, last) {
  if (ui.road.shops) return drawShops(cells, first, last);
  if (!ui.road.erase) {
    if (first) ui.road.box = [cells[0], cells[0]]; if (!ui.road.box) return; if (cells.length) ui.road.box[1] = cells.at(-1); if (!last) return view.drawLots(boxOf(ui.road.box), ui.road.kind);
    const r = Town.drawDistrict(S, boxOf(ui.road.box), ui.road.kind); ui.road.box = null; view.drawLots(); if (r.error) fail(r); else if (r.cells || r.homes || r.free) {
      dirty = true; view.sync(); play('build', 0.35); const x = t(`jobs_${JOBS[ui.road.kind - 1]}`); const text = r.homes ? t('kd_homes', { x: x.toLowerCase() }) : !r.n && r.free ? t('kd_free', { x: x.toLowerCase() }) : r.n ? `${t(r.n > 1 ? 'quarter_ok' : 'quarter_ok1', { n: num(r.n) })}${Town.kindOpen(S, 2) ? ` · ${x}` : ''}${r.far ? `. ${t('quarter_some')}` : ''}` : t(r.far ? 'quarter_far' : 'p_petit');
      toast(text, r.n || r.homes || r.free ? 'good' : 'bad', [t('road_undo'), () => act('undo')]); setPen('move'); } placeBar(); hud(); return;
  }
  if (first || !S.undo?.lots) S.undo = { lots: S.lots }; const r = Town.editLots(S, cells, false);
  if (r.n) { dirty = true; ui.road.did = true; view.drawLots(); play('click', 0.2); } else if (r.error && first) fail(r); placeBar(); hud();
}
/** Ce que l'on trouve sur la case touchée, et les bâtiments qui s'en servent. */
function tellLand(kind) {
  const list = Object.keys(BUILDINGS).filter((k) => groundOf(k) === kind).map((k) => (C.available(S, k) ? t(k) : t('g_later', { x: t(k), n: BUILDINGS[k].from }))); toast(t('g_for', { x: t(`g_${kind}`), y: list.join(', ') })); play('click', 0.3);
}
/** Bâtit un plan : le vrai geste, avec son prix et ses règles. Le plan s'efface là où la ville l'a rattrapé. */
function buildPlan(id) {
  const p = S.plans.find((x) => x.id === id); if (!p) return; if (p.k === 'b') { const r = C.build(S, p.type, p.c, p.r, p.turn ?? null, p.size || 0); if (r.error) return fail(r); closePanel(); settle(); view.sync(); play('build', 0.35); dirty = true; hud(); if (r.b.far) startRoad(r.b.id); return undefined; }
  const cells = planCells(S, p); let r; if (p.k === 'road') r = C.setRoadKind(S, cells, p.kind || 'rue'); else if (p.k === 'lots') { const was = { lots: S.lots, kinds: S.kinds }; r = Town.editLots(S, cells); if (!r.error && +p.kind > 1 && Town.kindOpen(S, +p.kind)) { S.kinds = { ...S.kinds }; for (const [c, q] of cells) if (S.lots.includes(q * N + c)) S.kinds[q * N + c] = +p.kind; } S.undo = was; C.dropPlan(S, id); } else r = C.editLine(S, p.k, cells); if (r.error) return fail(r);
  if (!r.n && !r.fresh && p.k !== 'lots') return fail({ error: 'place', why: r.why || 'route' }); C.relink(S); closePanel(); dirty = true; view.sync(); play('build', 0.35); hud(); return undefined;
}
/** Protéger des parcelles de forêt : on les touche, ou on glisse le doigt dessus. */
/** Défricher : on glisse un rectangle sur la forêt, le prix s'affiche, un bouton confirme. */
function startClear() { ui.place = null; view.setGhost(null); closePanel(); ui.road = { clear: true, cells: [] }; setPen('draw'); hud(); inset(); }
function showClear() { const list = ui.road.cells.length ? clearable(S, ui.road.cells) : []; view.setRoadPick(list.length ? { all: list, cells: list, fresh: [], kind: 'rue' } : null); return list; }
function drawClear(cells, first) { if (first) ui.road.from = cells[0]; if (!ui.road.from || !cells.length) return; ui.road.cells = rectCells(ui.road.from, cells.at(-1)); showClear(); placeBar(); }
function takeClear() {
  const r = clearForest(S, ui.road?.cells || []); if (r.error) return fail(r);
  dirty = true; ui.road.cells = []; ui.road.from = null; view.setRoadPick(null); view.sync(true); play('build', 0.35); toast(t(r.n > 1 ? 'cl_done' : 'cl_done1', { n: num(r.n) }), 'good', [t('road_undo'), () => act('undo')]); placeBar(); hud();
}
function startProtect(id) { const b = C.find(S, id); if (!b) return; closePanel(); ui.road = { keep: true }; view.lookAt(b, Math.min(view.cam.td, 44)); setPen('draw'); hud(); inset(); }
function endRoad() { const farm = ui.road?.field && C.find(S, ui.road.field); view.release(); ui.road = null; view.setPen(false); placeBar(); hud(); inset(); if (farm) { settle(); if (farm.far) startRoad(farm.id); } }
function roadBar() {
  if (ui.road.clear) {
    const mode = ui.road.mode; const n = showClear().length; const seg = (e, icon, k) => `<button type="button" data-a="pen" data-v="${e}" aria-pressed="${mode === e}">${ic(icon)}<span>${t(k)}</span></button>`; const cost = n * CLEAR.price; const poor = cost > S.credits;
    return put('placebar', `<div class="pinfo"><b>${t('cl_t')}${n ? ` · ${num(cost)}` : ''}</b><p class="${poor ? 'neg' : ''}">${n ? `${t(n > 1 ? 'cl_n' : 'cl_n1', { n: num(n) })}${poor ? ` ${t('rs_poor', { n: num(Math.ceil(cost - S.credits)) })}` : ''}` : t('cl_how', { n: CLEAR.price })}</p></div><div class="seg pens">${seg('move', 'move', 'pen_move')}${seg('draw', 'tree', 'cl_pick')}</div><button type="button" class="btn soft" data-a="endroad">${ic('check')}<span>${t('road_end')}</span></button><button type="button" class="btn main" data-a="clearok" ${!n || poor ? 'aria-disabled="true"' : ''}>${ic('tree')}<span>${t('cl_go')}</span></button>`);
  }
  if (ui.road.keep) { const mode = ui.road.mode; const seg = (e, icon, k) => `<button type="button" data-a="pen" data-v="${e}" aria-pressed="${mode === e}">${ic(icon)}<span>${t(k)}</span></button>`; return put('placebar', `<div class="pinfo"><b>${t('gv_keep')}</b><p>${t('gv_keep_d', { n: num(S.forestState?.keep?.length || 0) })}</p></div><div class="seg pens">${seg('move', 'move', 'pen_move')}${seg('draw', 'tree', 'gv_keep1')}${seg('erase', 'erase', 'gv_free1')}</div><button type="button" class="btn main wide" data-a="endroad">${ic('check')}<span>${t('road_end')}</span></button>`); }
  const farm = ui.road.field && C.find(S, ui.road.field); const lots = ui.road.lots; const line = ui.road.line; const far = lots || line || farm ? [] : S.buildings.filter((b) => b.far); const mode = ui.road.mode; const seg = (e, icon) => `<button type="button" data-a="pen" data-v="${e}" aria-pressed="${mode === e}">${ic(icon)}<span>${t(`pen_${e}`)}</span></button>`;
  const way = !far.length && !lots && !line && !farm && !tour.fresh ? ui.road.way : ''; const pick = way && ui.road.pick; const say = pick && pickText(pick);
  if (pick) return put('placebar', `<div class="pinfo"><b>${t(`rk_${way}`)}${say.none || pick.blocked ? '' : ` · ${pick.cost ? num(pick.cost) : t('rs_free')}`}</b><p class="${say.bad ? 'neg' : ''}">${say.text}</p>${pick.slopes || pick.spans.length ? Land.profile(pick.path || pick.all, (k) => levels(S.seed)[k], pick.works) : ''}</div><button type="button" class="btn soft" data-a="roadno">${ic('close')}<span>${t('cancel')}</span></button><button type="button" class="btn main" data-a="roadok" ${say.bad || say.none ? 'aria-disabled="true"' : ''}>${ic('check')}<span>${t('rs_ok')}</span></button>`);
  const ways = way && mode !== 'erase' ? `<div class="seg pens ways">${KINDS.map((k) => `<button type="button" data-a="roadkind" data-v="${k}" aria-pressed="${way === k}"><i class="way ${k}"></i><span>${t(`rk_${k}`)}</span></button>`).join('')}</div>` : '';
  put('placebar', `<div class="pinfo"><b>${t(farm ? 'fields_t' : line ? `line_${line}` : ui.road.shops ? 'bq_t' : lots ? 'quarter_t' : 'road_t')}</b><p>${ui.road.shops ? t('bq_draw') : lots && !ui.road.erase && ui.road.kind > 1 ? needText(S, ui.road.kind) : farm ? (mode === 'move' ? t('pen_move_r') : Bld.fieldText(S, farm)) : line ? `${mode === 'move' ? t('pen_move_r') : t(`line_h_${line}`)} ${t('tp_price', { n: LINES[line].price })}${LINES[line].deep ? `, ${t('tp_deep', { n: LINES[line].price * LINES[line].deep })}` : ''}.` : mode === 'move' && !(way && way !== 'rue') ? t(lots ? 'pen_move_l' : 'pen_move_r') : lots ? t(ui.road.erase ? 'quarter_erase' : 'quarter_hint') : far.length ? t('road_need', { x: [...new Set(far.map((b) => t(b.type)))].slice(0, 2).join(', ') }) : way && mode !== 'erase' ? `${t(`rk_${way}_d`, { n: ROADS.price.avenue })}${way === 'avenue' && busText() ? ` ${busText()}.` : ''}` : t('road_hint')}</p>${lots && !ui.road.shops && !ui.road.erase && ui.road.kind > 1 ? kindNeeds(S, ui.road.kind) : ''}</div>${lots && !ui.road.shops && !ui.road.erase && Town.kindOpen(S, 2) ? kindSeg(S, ui.road.kind, 'lotkind') : ''}${ways}<div class="seg pens">${seg('move', 'move')}${seg('draw', farm ? 'ble' : ui.road.shops ? 'boutique' : lots ? 'home' : line ? LINES[line].stop : 'route')}${seg('erase', 'erase')}</div>${canPlan() && !farm && !ui.road.shops ? `<button type="button" class="btn soft wide planbtn" data-a="roadplan" aria-pressed="${!!ui.road.plan}">${ic('map')}<span>${t(ui.road.plan ? 'pn_on' : 'pn_off')}</span></button>` : ''}<button type="button" class="btn soft" data-a="undo" ${S.undo ? '' : 'aria-disabled="true"'}>${ic('undo')}<span>${t('road_undo')}</span></button><button type="button" class="btn main" data-a="endroad">${ic('check')}<span>${t(farm ? 'fields_ok' : 'road_end')}</span></button>`);
}
/** Une avenue ou une rue piétonne se choisit d'abord : le tronçon touché, ou les cases glissées. Un seul bouton confirme. Le retour en rue suit le même geste. */
function clearPick() { if (!ui.road) return; ui.road.pick = null; ui.road.picking = false; view.setRoadPick(null); }
function pickRoad(cells, first, last) {
  if (first) { ui.road.cells = []; ui.road.note = ''; } ui.road.cells.push(...cells); let list = ui.road.cells;
  if (last && first) { const [c, r] = cells[0]; const g = segmentAt(S, r * N + c); if (g.loop) { clearPick(); placeBar(); return toast(t('rs_loop'), ''); } if (g.cross) ui.road.note = t('rs_cross'); if (g.cells.length) list = ui.road.cells = g.cells.map((k) => [k % N, Math.floor(k / N)]); }
  const p = planRoad(S, list, ui.road.way); p.path = [...new Set(list.map(([c, r]) => r * N + c))].filter((k) => p.all.includes(k)); ui.road.pick = p; view.setRoadPick(p); if (last) { ui.road.picking = false; if (!p.all.length) { clearPick(); toast(p.why ? P.whyText(p.why) : t('rs_nothing'), 'bad'); } else play('click', 0.25); } placeBar(); return null;
}
function takeRoad() {
  const p = ui.road?.pick; if (!p) return; const r = C.setRoadKind(S, ui.road.cells, ui.road.way); if (r.error) { if (r.why === 'pieton_acces') { play('error', 0.3); return toast(cutText(r), 'bad'); } return fail(r); }
  if (!r.n && !r.fresh) return; dirty = true; clearPick(); view.sync(); play('build', 0.35); const n = Math.max(r.n, r.fresh); toast(t(n > 1 ? 'rs_done' : 'rs_done1', { n: num(n) }), 'good', [t('road_undo'), () => act('undo')]); placeBar(); hud();
}
const cutText = (b) => (b.why === 'pieton_acces' ? t('p_pieton_acces', { x: t(C.find(S, b.ids[0]).type) }) : P.whyText(b.why));
/** Ce que le tracé choisi changera : cases, coût, entrées gardées. */
function pickText(p) {
  const x = t(`rk_${p.kind}`).toLowerCase(); const n = Math.max(p.cells.length, p.fresh.length); if (p.blocked) return { bad: true, text: cutText(p.blocked) }; if (!n) return { none: true, text: t('rs_none', { x }) };
  return { bad: p.poor, text: [`${t(n > 1 ? 'rs_n' : 'rs_n1', { n: num(n), x })}${p.fresh.length && p.fresh.length < n ? ` (${t('rs_fresh', { n: num(p.fresh.length) })})` : ''}${Land.worksText(p) ? `, ${Land.worksText(p)}` : ''}${p.same ? `, ${t('rs_same', { n: num(p.same) })}` : ''}`, p.poor ? t('rs_poor', { n: num(Math.ceil(p.cost - S.credits)) }).replace(/\.$/, '') : '', p.served ? t(p.served > 1 ? 'rs_served' : 'rs_served1', { n: num(p.served) }) : '', ui.road.note].filter(Boolean).join('. ').replace(/([^.])$/, '$1.') };
}
const busText = () => { const b = avenueBus(S, E.liveIn); return b.on ? t('rb_on', { n: num(b.crowd) }) : !b.cells ? '' : b.cells < ROADS.min ? t('rb_cells', { n: ROADS.min, m: b.cells }) : t('rb_crowd', { n: ROADS.crowd, m: num(b.crowd) }); };
function drawRoad(cells, first, last) {
  if (!ui.road) return; if (ui.road.clear) return drawClear(cells, first); if (ui.road.keep) { const r = C.protect(S, cells, !ui.road.erase); if (r.n) { dirty = true; S.flow = E.compute(S); view.sync(true); play('click', 0.2); } return placeBar(); } if (ui.road.plan) return drawPlan(cells, first, last); if (ui.road.field) return drawField(cells, first, last); if (ui.road.lots) return drawLots(cells, first, last); if (ui.road.line) return drawLine(cells, first, last);
  if (first && !ui.road.erase) { const [c, r] = cells[0]; const k = r * N + c; ui.road.picking = ui.road.way !== 'rue' || (S.roads.includes(k) && roadKind(S, k) !== 'rue'); if (!ui.road.picking) clearPick(); } if (ui.road.picking && !ui.road.erase) return pickRoad(cells, first, last); if (first) ui.road.bad = null; const wet = !ui.road.erase && !tour.fresh && !S.land && ui.road.way === 'rue' ? cells.findIndex(([c, r]) => c >= 0 && r >= 0 && c < N && r < N && wild(terrain(S.seed)[r * N + c]) && !S.roads.includes(r * N + c)) : -1; if (wet >= 0) { ui.road.picking = true; ui.road.cells = []; ui.road.note = ''; const from = ui.road.tail ? [ui.road.tail] : []; if (wet) { const r = C.editRoads(S, cells.slice(0, wet), true, !first && !!S.undo?.roads); if (r.n) { dirty = true; view.sync(); } } return pickRoad([...from, ...cells.slice(Math.max(0, wet - 1))], false, last); } if (cells.length && !ui.road.erase) ui.road.tail = cells.at(-1); const far = S.buildings.filter((b) => b.far); if (cells.length) { const keep = !first && S.undo?.roads; const r = C.editRoads(S, cells, !ui.road.erase, !!keep); if (r.n) { dirty = true; ui.road.did = true; view.sync(); play('click', 0.25); } else if (r.error) ui.road.bad = r; }
  const cut = S.buildings.filter((b) => b.far && !far.includes(b)); if (cut.length) toast(t('road_cut', { x: t(cut[0].type) }), 'bad', [t('road_undo'), () => act('undo')]);
  const now = far.filter((b) => !b.far); if (now.length) { settle(); play('ok'); toast(t('road_ok', { x: t(now[0].type) }), 'good'); for (const b of now) view.pop(b.id); } if (last) { if (ui.road.bad && !ui.road.did) fail(ui.road.bad); ui.road.did = false; } placeBar(); hud();
}
function endPlace() { view.release(); ui.place = null; view.setGhost(null); placeBar(); hud(); inset(); }

// --- Évènements de la simulation --------------------------------------------------------------------------------
const SIGNED = ['demande', 'jeu', 'defi', 'habitant', 'crise', 'promesse', 'equipes_libres', 'sol_sale']; // déjà signalés par une bulle à gauche
function tell(ev) { telling = true; try { spread(ev); } finally { telling = false; } drawBell(); }
function spread(ev) {
  for (const e of ev) {
    telling = SIGNED.includes(e.type) ? 'vu' : true; dirty = true; if (e.land && e.land !== S.land && ['promotion', 'retour'].includes(e.type)) continue; // un autre territoire : on ne signale que ce qui demande d'agir
    const go = (fn) => () => { if ((e.land || null) !== (S.land || null)) visit(e.land || ''); fn(); }; const from = e.land ? `${P.landName(R.lands[e.land])} : ` : ''; if (tellNation(e, from) || tellFret(e) || tellGrand(e)) continue;
    if (e.type === 'jalon') { if (S.land) visit(''); if (R.stage === 3 && R.slot === 'campagne') Store.prefs.set('vet', true); music.era(S.stage); play('done', 0.6); if (!ui.road && !ui.place) view.lookSite(44); for (let i = 0; i < 3; i += 1) setTimeout(() => view.float(null, ic('credits')), i * 250); toast(t('m_jalon', { x: t(`s_${e.id}`), n: num(e.credits) }), 'good'); if (e.id !== 'tokamak') later = { icon: 'site', small: t('mo_stage', { n: S.stage }), title: t(`s_${e.id}`), text: t(`sf_${e.id}`), next: t('mo_next', { x: t(`s_${STAGES[S.stage].id}`) }) }; }
    else if (e.type === 'travaux') { if (S.land) visit(''); view.sync(); play('done', 0.5); if (!ui.road && !ui.place) view.lookSite(44); toast(t('m_travaux', { x: t(`pp_${e.id}`) }), 'good'); if (R.prep == null) later = { icon: 'site', small: t('pp_open_s'), title: t('pp_open'), text: t('pp_open_d'), next: t('mo_next', { x: t(`s_${STAGES[0].id}`) }) }; }
    else if (e.type === 'projet') { if (S.land) visit(''); play('done', 0.6); if (!ui.road && !ui.place) view.lookSite(44); toast(t('m_projet', { x: t(`x_${e.id}`), n: num(e.credits) }), 'good'); later = { icon: A.projectIcon(e.id), small: t(`ch_${PROJECTS[e.id].ch}`), title: t(`x_${e.id}`), text: `${t(`xd_${e.id}`)}${opened(e.id)}`, next: `${t('pj_perk')} : ${A.perkText(E.perkOf(R, e.id))}`, end: e.id === 'releve' }; }
    else if (tellLife(e) || tellTown(e)) continue;
    else if (e.type === 'habitant') { play('ok', 0.4); toast(t('m_folk', { x: t(e.id).split(',')[0] }), '', [t('show'), () => act('folkopen')]); }
    else if (e.type === 'sol_mesure') { play('ok', 0.4); toast(t('m_sol_mesure'), '', [t('show'), () => act('seeiter')]); } else if (e.type === 'sol_sale') { play('error', 0.35); toast(t('m_sol_sale'), 'bad', [t('show'), () => act('seeiter')]); } else if (e.type === 'sol_ok') { play('done', 0.4); toast(e.done ? t('m_sol_fini') : t('m_sol_ok', { n: SOIL.pr }), 'good'); }
    else if (e.type === 'decoupe_prete') { play('ok', 0.4); toast(t('m_decoupe_prete'), 'good', [t('show'), () => act('seeiter')]); } else if (e.type === 'equipes_libres') { play('ok', 0.4); toast(t('m_equipes_libres'), '', [t('show'), () => act('seeiter')]); } else if (e.type === 'equipes_bientot') { play('error', 0.35); toast(t('m_equipes_bientot', { n: e.n }), 'bad', [t('show'), () => act('seeiter')]); } else if (e.type === 'equipes_parties') toast(t('m_equipes_parties', { n: e.n }), 'bad');
    else if (e.type === 'convoi_ok') toast(t('m_convoi_ok'), 'good'); else if (e.type === 'terrain_libre') { play('ok', 0.4); toast(t('m_terrain'), 'good', [t('show'), () => act('seeiter')]); toast(t('nw_grands'), '', [t('show'), () => act('grands')]); }
    else if (e.type === 'decouverte') { play('done', 0.5); toast(t('m_decouverte', { x: t(e.id) }), 'good', seen(e.id) ? [t('mk_go'), () => act('shows', e.id)] : [t('show'), () => act('tech', e.id)]); } else if (e.type === 'essai_rate') { play('error', 0.35); toast(t('m_essai_rate', { x: t(e.id) }), 'bad', [t('show'), () => act('tech', e.id)]); }
    else if (e.type === 'demande' && ASKS[e.id].big) { play('ok', 0.4); force = true; } else if (e.type === 'demande') { play('ok', 0.4); toast(t('as_wait', { x: t(ASKS[e.id].who).split(',')[0] }), '', [t('show'), () => act('askopen')]); } else if (e.type === 'rappel') force = true; else if (e.type === 'prudent') { force = false; toast(t('m_prudent')); } else if (e.type === 'jeu') { play('ok', 0.4); toast(t('gm_offer', { x: t(GAMES[e.id].who).split(',')[0] }), 'good', [t('show'), () => act('offer')]); }
    else if (e.type === 'greve') { play('error', 0.4); toast(t('m_greve'), 'bad', [t('show'), () => act('open', 'habitants')]); } else if (e.type === 'reprise') toast(t('m_reprise'), 'good');
    else if (e.type === 'defi') { play('ok', 0.4); toast(t('m_defi'), '', [t('show'), () => act('raceopen')]); } else if (e.type === 'defi_fin') { play(e.won ? 'done' : 'error', 0.5); toast(t(e.won ? 'm_defi_win' : 'm_defi_lose', { n: num(e.credits) }), e.won ? 'good' : 'bad'); }
    else if (e.type === 'rupture') { play('error', 0.35); toast(t('m_rupture', { x: t(My.MAYORS[e.k].who) }), 'bad', [t('show'), () => act('mayorsee', e.k)]); } else if (['convoite', 'rafle', 'garde'].includes(e.type)) { play(e.type === 'garde' ? 'ok' : 'click', 0.4); toast(t(`m_${e.type}`, { x: t(`cl_${e.k}`) }), e.type === 'garde' ? 'good' : '', e.type === 'convoite' ? [t('show'), () => act('open', 'contrats')] : null); }
    else if (e.type === 'directeur') toast(t(e.n === 1 ? 'm_directeur1' : 'm_directeur', { x: t(`ch_${e.k}`).split(',')[0], y: t(e.building), n: e.n }), 'good', [t('show'), () => act('open', 'equipe')]);
    else if (e.type === 'livraison') { play('coin'); toast(t('m_livraison', { x: t(`cl_${e.k}`), n: e.leg + 1, c: num(e.credits) }), 'good'); } else if (e.type === 'contrat') { play('done', 0.6); if (e.item) toast(t('ct_item', { x: t(e.item) }), 'good', [t('show'), () => act('things', 'objets')]); if (e.expo) toast(t('ct_expo'), 'good', [t('show'), () => act('things', 'expos')]); toast(e.gift ? t('m_contrat_gift', { x: t(`cl_${e.k}`), g: t(`gf_${e.k}`) }) : t('m_contrat', { x: t(`cl_${e.k}`), n: e.trust }), 'good'); } else if (e.type === 'retard' || e.type === 'presse') { play('error', 0.35); toast(t(`m_${e.type}`, { x: t(`cl_${e.k}`) }), e.type === 'retard' ? 'bad' : ''); }
    else if (e.type === 'convois_fin') toast(t('m_convois_fin'), 'good'); else if (e.type === 'delai_fin') toast(t('m_delai_fin'), ''); else if (e.type === 'commande') { play('coin'); toast(t('m_commande', { n: num(e.credits) }), 'good'); C.refreshOrders(S); } else if (e.type === 'promotion') { if (S.buildings.some((b) => b.to)) continue; play('ok'); toast(from + t(`m_promotion_${e.to}`), 'good'); } else if (e.type === 'fuite') { play('error', 0.35); toast(from + t(`m_fuite_${e.why}`, { x: t(`jobs_${e.job}`).toLowerCase() }), 'bad', [t('show'), go(() => act('open', e.why === 'impots' ? 'bilan' : 'habitants'))]); } else if (e.type === 'depart') { play('error', 0.35); toast(from + t('m_depart', { x: t(`n_${e.res}`).toLowerCase() }), 'bad', [t('show'), go(() => act('open', 'habitants'))]); } else if (e.type === 'recul') { play('error', 0.25); toast(from + t('m_recul'), 'bad', [t('show'), go(() => act('open', 'habitants'))]); } else if (e.type === 'provisoire') toast(t('m_provisoire'), alerts(S).some((a) => SERVICES[a.id]) ? 'bad' : '', [t('show'), () => act('open', 'services')]); else if (e.type === 'retour') toast(t('m_retour'), 'good'); else if (e.type === 'maison' || e.type === 'etage') { if (!e.land || e.land === S.land) view.pop(e.id); } else if (e.type === 'marchand') { play('ok', 0.4); toast(t('m_marchand'), 'good', [t('show'), go(() => act('open', 'commerce'))]); } else if (e.type === 'alerte_faillite') { play('error', 0.4); toast(t('m_faillite1', { n: e.min }), 'bad', [t('show'), go(() => act('open', 'bilan'))]); } else if (e.type === 'faillite') bankrupt(); else if (e.type === 'veille') toast(from + t('m_veille', { x: t(e.building) }), 'bad', [t('show'), go(() => select(e.id))]); else if (e.type === 'noir') { play('error', 0.4); toast(from + t('m_noir'), 'bad', [t('show'), go(() => act('open', 'courant'))]); } else if (e.type === 'fin_libre') toast(from + t('m_libre'), 'bad', [t('show'), go(() => select(e.id))]); else if (e.type === 'arret_reacteur') { play('error', 0.4); toast(from + t('m_arret'), 'bad', [t('show'), go(() => select(e.id))]); } else if (e.type === 'annonce') play('click', 0.4); else if (e.type === 'fin') { play(e.win ? 'coin' : 'click', 0.4); toast(e.win ? t('ev_win', { n: num(e.credits), m: e.pr }) : e.need ? t('ev_lost') : t('ev_end', { x: t(`ev_${e.id}`) }), e.win ? 'good' : ''); } else if (e.type === 'redressement') { play('coin'); toast(t('m_redressement', { n: num(e.credits) }), 'good'); } else if (e.type === 'recherche') toast(t('m_recherche', { x: t(e.id) }), '', [t('x_open'), () => act('tab', 'research')]);
  }
}
/** Marché, politique, voisins et travaux de la 0.7. Renvoie vrai si le message est traité. */
const notes = []; // fenêtres qui attendent que le joueur ait fini son geste
/** Contempler : la ville seule, sans repères ni menus. Tout revient d'un geste. */
function quiet(on) { closePanel(); closeModal(); if (on) { if (ui.road) endRoad(); if (ui.place) endPlace(); ui.layer = ''; } document.body.classList.toggle('quiet', on); $('quiet').hidden = !on; put('quiet', on ? `${ic('close')}<span>${t('qv_end')}</span>` : ''); play('click', 0.3); hud(); inset(); }
/** Copie de la partie juste avant de changer de système d'échange. */
async function keepBefore() { try { await Store.write(`${keyOf()}:fret`, Store.pack(R, device, meta.seen)); ui.hasFret = true; } catch { /* sans copie possible, la sauvegarde ordinaire reste */ } }
/** Nouvelles du fret : la cloche les garde. */
function tellFret(e) {
  const see = [t('show'), () => act('pays', e.at)]; if (e.type === 'fret_depart') toast(t('m_f1', { l: t(`la_${e.at}`) }), 'good', see); else if (e.type === 'fret_premier') { play('done', 0.5); toast(t('m_f2', { e: t(`en_${e.at}`) }), 'good', see); } else if (e.type === 'fret_retour') { play('done', 0.5); toast(t('m_f3', { x: goodsText(e.goods) }), 'good', see); } else if (e.type === 'fret_quai') toast(t('m_fret_quai', { x: t(e.at === 'cadarache' ? 'cadarache' : e.at) }), '', [t('show'), () => act('line', e.line)]); else if (e.type === 'fret_fini') { play('done', 0.5); toast(t('m_fret_fini', { x: t(e.at) }), 'good', see); } else return false; return true;
}
/** Nouvelles des quartiers et des boutiques. */
function tellTown(e) {
  if (e.type === 'confort') toast(t('m_confort', { y: nameOf(S, hoodAt(S, e.at % N, Math.floor(e.at / N)) || { at: e.at }), x: t(`w_${e.id}`) }), 'good', [t('show'), () => act('hood', e.at)]);
  else if (e.type === 'boutique') { view.sync(); toast(t(`m_boutique_${e.k}`, { x: t(`r_${e.sells}`).toLowerCase() }), 'good', [t('show'), () => act('see', e.id)]); }
  else if (e.type === 'immeuble') { play('done', 0.5); view.sync(); toast(t(`m_immeuble${e.to}`), 'good', [t('show'), () => act('see', e.id)]); } else return false; return true;
}
function tellLife(e) {
  const k = e.type; const show = (fn) => [t('show'), fn]; const market = show(() => act('open', 'commerce')); const council = show(() => act('open', 'conseil')); const at = show(() => { if (S.land) visit(''); select(e.id); });
  if (k === 'gisement') toast(t('m_gisement', { x: t(e.building) }), '', at); 
  else if (k === 'vague_annonce') { play('ok', 0.4); toast(t(`m_vague_${e.k}`), '', market); } else if (k === 'vague') toast(t(`wv_on_${e.k}`), e.k === 'essor' ? 'good' : 'bad', market); else if (k === 'vague_fin') toast(t('wv_end'));
  else if (k === 'promesse') { play('ok', 0.4); toast(t('vw_ask', { x: t(e.who).split(',')[0], y: t(`lw_${e.k}`) }), '', show(() => act('pleaopen'))); } else if (k === 'promesse_tenue' || k === 'promesse_rompue') { play(k === 'promesse_tenue' ? 'done' : 'error', 0.4); toast(t(`m_${k}`, { x: t(e.who).split(',')[0] }), k === 'promesse_tenue' ? 'good' : 'bad', council); }
  else if (k === 'election_bientot') { play('ok', 0.4); toast(t('el_soon'), '', council); } else if (k === 'election') notes.push({ html: () => Pol.electionModal(e), good: e.ok }); else if (k === 'journal') toast(t('m_journal'), '', show(() => act('paper')));
  else if (k === 'crise') { play('error', 0.35); toast(t('m_crise', { x: t(`tw_${e.k}`) }), '', show(() => act('crisisopen'))); } else if (k === 'crise_fin') toast(t('cs_end', { x: t(`tw_${e.k}`) }));
  else if (k === 'suite') notes.push({ html: () => Pol.suiteModal(R, e, Life.whoFace(ASKS[e.id].who)), good: e.won }); else if (k === 'chat_rentre') toast(t('cat_back'), 'good');
  else if (k === 'monument_etape') { play('done', 0.4); view.sync(); toast(`${t(e.building)} : ${t('ex_part', { n: e.n }).toLowerCase()}`, 'good', at); } else if (k === 'monument_fini') { play('done', 0.7); view.sync(); view.party?.(); toast(`${t(e.building)} : ${t('ex_done', { y: String(BUILDINGS[e.building].year) })}`, 'good', at); } else return false;
  return true;
}
/** Messages des centrales des pays, des start-up et des centres de données. Renvoie vrai si le message est traité. */
function tellNation(e, from) {
  const k = e.type; const page = () => { if ((S.land || '') !== (e.land || '')) visit(e.land || ''); act('natpage'); }; const see = [t('na_see'), page]; const starts = [t('na_see'), () => { if (S.land) visit(''); ui.site = 'starts'; openPanel({ k: 'site' }); }];
  if (k === 'nation') { play('done', 0.6); if (S.land === e.land && !ui.road && !ui.place) view.lookSite(46); toast(t(e.good ? 'm_nation_good' : 'm_nation', { x: Nat.nameOf(e.land), y: t(`ns_${e.id}`), n: num(e.credits) }), 'good', see); view.sync(); }
  else if (k === 'centrale') { const land = e.land || e.at; play('done', 0.8); toast(t('m_centrale', { n: num(e.credits) }), 'good'); later = { icon: Nat.flagOf(land), small: t('nf_small', { n: R.nat.done.length }), title: Nat.nameOf(land), text: t(`nf_${land}`), next: t('nf_next', { x: Nat.nameOf(land) }), land: e.land || '', must: true, pic: e.land ? '' : picture('pays', land, 5, 1, '') }; }
  else if (k === 'repetition') { play(e.ok ? 'done' : 'ok', 0.4); toast(t(e.ok ? 'm_repetition' : 'm_repetition0'), e.ok ? 'good' : '', [t('na_see'), () => act('tab', 'site')]); }
  else if (k === 'pacte') { play('done', 0.4); toast(t('m_pacte', { x: Nat.nameOf(e.at), y: t(`ns_${e.id}`) }), 'good', [t('na_see'), () => act('natsee', e.at)]); } else if (k === 'pacte_alea') { play('ok', 0.3); toast(t(`al_${e.at}`), '', [t('na_see'), () => act('natsee', e.at)]); }
  else if (k === 'palier') { play('coin', 0.5); toast(t('m_palier', { n: e.q * 25, c: num(e.credits) }), 'good'); for (let i = 0; i < 2; i += 1) if (!S.land) setTimeout(() => view.float(null, ic('credits')), i * 250); }
  else if (k === 'nat_seisme') { play('error', 0.6); if (S.land === e.land && !prefs.calm) { const v = $('stage'); v.classList.remove('quake'); void v.offsetWidth; v.classList.add('quake'); } toast(from + t('m_nat_seisme'), 'bad'); }
  else if (k === 'nat_abime') { if (e.n) { play('error', 0.35); toast(from + t('m_nat_abime', { n: e.n }), 'bad', see); } else toast(from + t('m_nat_tient'), 'good'); }
  else if (k === 'nat_convoi') { play('coin', 0.5); toast(from + t('m_nat_convoi', { q: num(e.q), x: t(`r_${e.r}`).toLowerCase() }), 'good'); }
  else if (k.startsWith('nat_')) { const bad = ['nat_retard', 'nat_seisme_avant', 'nat_lot', 'nat_froid_avant', 'nat_froid', 'nat_rembourse'].includes(k); play(bad ? 'error' : 'ok', 0.35); toast(from + t(`m_${k}`, { n: num(e.n ?? e.credits ?? 0) }), bad ? 'bad' : ['nat_unanime', 'nat_redoux'].includes(k) ? 'good' : '', k === 'nat_unanime' || k === 'nat_redoux' ? null : see); }
  else if (k === 'proto_ok') { play(e.mine ? 'done' : 'click', 0.5); toast(t(e.mine ? 'm_proto_ok' : 'm_proto_ok0', { x: t(`su_${e.k}`), n: num(e.credits) }), e.mine ? 'good' : '', starts); } else if (k === 'proto_non') { play('ok', 0.3); toast(t('m_proto_non', { x: t(`su_${e.k}`), n: num(e.pr) }), '', starts); }
  else if (k === 'centre_coupe') { play('error', 0.4); toast(t('m_centre_coupe'), 'bad', [t('na_see'), () => { if (S.land) visit(''); act('open', 'courant'); }]); } else if (k === 'centre_fin') { play('coin'); toast(t('m_centre_fin', { n: num(e.credits) }), e.good ? 'good' : ''); } else return false;
  return true;
}
/** Grands programmes et base lunaire. */
const FIRSTS = ['e_mars', 'e_station', 'e_observatoire', 'n_orbite'];
function tellGrand(e) {
  const k = e.type; const see = (id) => [t('na_see'), () => act('grand', id)]; if (k === 'grand_etude') { play('done', 0.4); toast(t('m_grand_etude', { x: t(`gp_${e.p}`) }), 'good', [t('na_see'), () => act('grands')]); }
  else if (k === 'grand_lot') { play('done', 0.4); toast(t('m_grand_lot', { x: workName(e.id), y: lotName(e.lot) }), 'good', see(e.id)); } else if (k === 'grand_pret') { play('done', 0.6); toast(t('m_grand_pret', { x: workName(e.id) }), 'good', see(e.id)); } else if (k === 'grand_report') { play('error', 0.35); toast(t('m_grand_report', { x: workName(e.id) }), 'bad', see(e.id)); }
  else if (k === 'grand_fini') { play('done', 0.8); view.sync(); toast(t('m_grand_fini', { x: workName(e.id), n: num(e.credits) }), 'good', see(e.id)); const w = Gd.WORKS[e.id]; const n = Gd.lotsOf(R, e.id).length; const x = Gd.workOf(R, e.id); later = { icon: w.p, small: t(`gp_${w.p}`), title: workName(e.id), text: t(Gd.WORKS[e.id].launch || e.id === 'e_relais' ? `mgf_${e.id}` : `mgd_${e.id}`), next: opensText(e.id) || t('gd_line'), pic: picture('grand', `${e.id}:${x?.site || R.programs.moon?.sites[0] || ''}:${x?.pair ? x.pair.join('+') : e.id === 'o_archipel' ? (R.programs.decks || Gd.DECKS).join(',') : e.id === 'v_mer' ? R.programs.water : ''}:${n}`, n, 1, '') }; if (FIRSTS.includes(e.id) && !R.flags.retro) { R.flags.retro = true; notes.push({ html: () => retroModal(R), good: true }); } }
  else if (k === 'lune_module') { play('done', 0.4); toast(t('m_lune_module', { x: t(`mo_${e.k}`).toLowerCase() }), 'good', see('lune')); } else if (k === 'lune_report') { play('ok', 0.3); toast(t('m_lune_report', { x: t(`r_${e.r}`).toLowerCase() }), 'bad', see('lune')); } else if (k === 'lune_autonome') { play('done', 0.8); toast(t('m_lune_autonome'), 'good', see('lune')); } else return false; return true;
}
/** Le premier décollage, vu ou passé selon les réglages. La suite du jeu n'en dépend jamais. */
/** Le film du premier lancement : il se joue dans les vrais lieux, puis laisse le joueur en orbite, caméra en main. */
async function liftOff(then) {
  if (!prefs.scenes && then) return then(); closeModal(); closePanel(); if (S.land) visit(''); modalOpen = true; ui.spot = ''; document.body.classList.add('film'); const end = (ok) => { show = null; modalOpen = false; document.body.classList.remove('film'); if (ok) { ui.zone = 'orbite'; rememberZone('orbite'); } then?.(); if (then) later = null; if (ok) { zones.scene?.sync(R); ui.spot = 'satellite'; } hud(true); draw(); inset(); };
  let c = null; let o = null; try { await zones.cover('centre', true, prefs.calm ? 160 : 360); c = await zones.make('centre'); o = await zones.make('orbite'); } catch (e) { console.error(e); zones.trash(c); await zones.cover('centre', false, 200); toast(t('lx_fail'), 'bad'); end(false); return; }
  const film = () => { const f = createJourney({ zones, box: $('film'), texts: [1, 2, 3, 4, 5, 6, 7].map((n) => t(`lj_${n}`)), skip: `<button type="button" class="btn soft" data-a="filmskip">${ic('skip')}${t('la_skip')}</button>`, calm: prefs.calm, cues: { beep: () => play('click', 0.5), light: () => play('done', 0.8), party: () => play('coin', 0.5) }, done: () => end(true) }, c, o); show = { tick() {}, skip: () => f.skip() }; return f; }; await zones.open('centre', { ready: c, show: film });
}

// --- Lieux ------------------------------------------------------------------------------------------------
const zoneKey = () => `${R.slot}:${R.id || ''}`; const allZones = () => Store.prefs.get('lieux') || {};
/** Favoris, dernière visite et caméras : rangés sur l'appareil, partie par partie, jamais dans la sauvegarde. */
function readZones() { ui.spots = { fav: [], last: '', seen: [], at: {}, city: null, ...(allZones()[zoneKey()] || {}) }; }
function keepZones() { if (!R || !/^(campagne|test)/.test(R.slot)) return; const c = view.cam; if (!S.land) ui.spots.city = [c.tx, c.tz, c.td, c.tyaw].map((v) => Math.round(v * 100) / 100); const all = { ...allZones(), [zoneKey()]: { ...ui.spots, t: Date.now() } }; const l = Object.entries(all).sort((a, b) => (b[1].t || 0) - (a[1].t || 0)).slice(0, 6); Store.prefs.set('lieux', Object.fromEntries(l)); }
function rememberZone(id) { ui.spots.last = id; keepZones(); }
function goPlace3(id, spot = '') {
  if (id === 'monde') { ui.world = null; openPanel({ k: 'world' }); return; } if (id === 'cadarache') { closePanel(); if (zones.id) zones.close(); else if (S.land) visit(''); return; } if (!placeOpen(R, id) || modalOpen) return; if (zones.id === id && !zones.busy) { closePanel(); if (spot) pickSpot(spot); return; }
  if (ui.place) endPlace(); if (ui.road) endRoad(); if (ui.siting) return; closePanel(); if (S.land) visit(''); ui.layer = ''; if (!zones.id) keepZones(); ui.spot = spot; ui.zone = id; rememberZone(id); play('click', 0.4); zones.open(id, { spot, saved: spot ? null : ui.spots.at[id] }).then((ok) => { if (ok) { hud(true); inset(); feast(id); } });
}
function pickSpot(id, go = true) { const s = zones.spot(id); if (!s) return; ui.spot = id; if (go) zones.go(id); play('click', 0.3); drawPlace(); inset(); }
function drawPlace() { const el = $('lieubar'); const on = !!zones?.id && !zones.film; el.hidden = !on || (!!ui.panel && !wide()); if (!on) return; const s = ui.spot && zones.spot(ui.spot); if (ui.spot && !s) ui.spot = ''; put('lieubar', Lx.placeBar(R, zones, ui, s)); }
const HOMING = new Set(['look', 'lookAt', 'lookZone', 'lookSite', 'overview', 'setState', 'setGhost', 'setPen', 'film']); const eye = () => (zones?.id ? zones : view);
/** Une commande qui montre la ville y ramène d'abord le joueur. Une simple nouvelle, elle, ne l'arrache jamais à sa visite. */
function cityFirst(v) { const own = {}; for (const k of HOMING) if (typeof v[k] === 'function') { const f = v[k].bind(v); own[k] = (...a) => { if (zones?.id && k !== 'setState' && telling) return undefined; if (zones?.id && !((k === 'setGhost' || k === 'setPen') && !a[0])) zones.close({ quick: true }); return f(...a); }; } return Object.assign(v, own); }
/** Première centrale raccordée, puis trois, puis l'anneau : une fête à chaque palier, une seule fois, sans rien changer à la partie. */
function feast(id) {
  if (id !== 'fusion' || !prefs.scenes || !zones.scene?.party) return; const n = Gd.plantsOf(R).length; const k = Gd.isDone(R, 'n_anneau') ? 3 : n >= 3 ? 2 : n ? 1 : 0; if (k <= (ui.spots.feast || 0)) return; ui.spots.feast = k; keepZones(); zones.scene.party(); toast(t(`fu_fete${k}`), 'good'); play('done', 0.8);
}
function createZones() {
  return createPlaces({ gl: view.gl, host: $('stage'), state: () => R, low: () => prefs.quality === 'fluide' || view.quality.low, calm: () => prefs.calm, selected: () => ui.spot, tag: (s) => Lx.tagIcon(s), name: (s) => Lx.spotName(s),
    onTap(s) { if (!s) { if (ui.spot) { ui.spot = ''; drawPlace(); inset(); } return; } if (ui.panel && !wide()) closePanel(); pickSpot(s.id); }, onChange() { if (zones?.id && !zones.film) { if (!zones.busy && !ui.spots.seen.includes(zones.id)) { ui.spots.seen = [...ui.spots.seen, zones.id]; keepZones(); } drawPlace(); } },
    remember(id, pose) { ui.spots.at[id] = pose; keepZones(); }, onEnd() { ui.zone = 'cadarache'; ui.spot = ''; $('lieubar').hidden = true; hud(true); inset(); }, onFail(id, e) { console.error(e); ui.zone = zones.id || 'cadarache'; toast(t('lx_fail'), 'bad'); hud(true); } });
}
/** Une fois la centrale allumée : le cadeau du pays, puis, à la troisième, la fin du jeu. */
function checkWorld() {
  if (!whole(R) || later || modalOpen || guide.on || ui.place || ui.road) return; if (R.nat?.pick) { closePanel(); modal(Nat.giftModal(R)); return; }
  if ((R.nat?.done.length || 0) >= Na.NATIONS_FOR_END && !R.flags.monde && !ui.panel) worldEnd();
}
function worldEnd() {
  closePanel(); if (S.land) visit(''); modalOpen = true; R.flags.monde = true; dirty = true; music.era(3);
  show = Nat.createWorldEnd({ box: $('film'), R, calm: prefs.calm, cues: { line: () => play('done', 0.6), fact: () => play('click', 0.4), end: () => play('coin', 0.5) }, done(facts) { show = null; hud(true); play('done', 0.6); modal(Nat.worldRecap(facts)); } });
}
/** Change de territoire affiché : un pays partenaire, ou Cadarache si `id` est vide. La partie continue partout. */
/** Pause des autres territoires, si le joueur l'a choisie dans les réglages. */
function focus() { R.focus = prefs.still && whole(R) ? S.land || '' : null; }
function visit(id) { closePanel(); if (ui.place) endPlace(); if (ui.road) endRoad(); S = id ? R.lands[id] : R; S.flow = E.compute(S); Object.assign(ui, { cat: id ? 'pays' : 'produits', prod: '', need: '', sign: '' }); view.setState(S); if (id) view.look(0, 3, innerWidth < innerHeight ? 66 : 58); else view.lookSite(56); hud(true); play('click', 0.3); }
/** Fin de la campagne : le premier plasma. */
let show = null; let showIn = 0;
function finale() {
  closePanel(); if (ui.place) endPlace(); if (ui.road) endRoad(); if (S.land) visit(''); modalOpen = true; R.flags.film = true; dirty = true; music.era(3);
  show = createFinale({ view, box: $('film'), calm: prefs.calm, cues: { beep: () => play('click', 0.5), light: () => play('done', 0.8), party: () => play('coin', 0.5) },
    facts: { time: R.time, pop: R.flow.pop, start: R.flags.vide ? 0 : 40, buildings: R.buildings.filter((b) => !E.def(b).fixed).length, zones: sectors(R), open: openMap(R), made: Object.values(R.made).reduce((a, b) => a + b, 0), lands: Object.keys(R.partners).length },
    done(lines) { show = null; view.lookSite(56); hud(true); play('done', 0.6); modal(`<h2>${t('won_t')}</h2><p>${t('won_d')}</p><ul class="recap">${lines.join('')}</ul><button type="button" class="btn main wide" data-a="${machineOn(R) ? 'iternews' : 'closemodal'}">${t('fin_go')}</button><button type="button" class="btn soft wide" data-a="film">${t('fin_again')}</button>`); } });
}
/** Petite scène d'une étape : attend que le joueur ait fini son geste. Coupée dans les réglages, elle disparaît sans bruit. */
let later = null; let force = false; // une décision oubliée finit par s'ouvrir toute seule
function checkMoment() {
  if (!modalOpen && !ui.place && !ui.road && !ui.panel && tellRegion()) return; const free = !modalOpen && !guide.on && !ui.place && !ui.road; if (R.flags.neuf && free && !ui.panel) { news(); return; } if (force && !later && R.ask && free && (!ui.panel || urgent(R))) { force = false; ask(true); return; }
  if (free && !ui.panel && !later && !(R.ask && urgent(R)) && !S.land && R.flags.tuto === 99 && !PENDING.some((k) => R.flags[k]) && due(R) && S === R && S.slot === 'campagne' && !tour.busy) { novelties(); return; }
  if (notes.length && !later && free && !ui.panel) { const n = notes.shift(); if (S.land) visit(''); play(n.good ? 'done' : 'ok', 0.5); modal(n.html()); return; }
  if (!later || modalOpen || guide.on || reading()) return; if (zones?.id && !later.end && !later.must) return; const m = later; later = null; if (!prefs.scenes && !m.end && !m.must) return; closePanel(); if ((S.land || '') !== (m.land || '')) visit(m.land || ''); modalOpen = true;
  show = createMoment({ ...m, view, box: $('film'), calm: prefs.calm, done() { show = null; modalOpen = false; view.lookSite(50); hud(true); if (m.end) modal(`<h2>${t('epi_t')}</h2><p>${t('epi_d')}</p><button type="button" class="btn main wide" data-a="closemodal">${t('epi_go')}</button><button type="button" class="btn soft wide" data-a="libre">${t('libre')}</button>`); } });
}
/** Le joueur lit une fiche ou trace : une scène attend qu'il ait fini. Le chantier peut rester ouvert. */
const reading = () => !!ui.place || !!ui.road || !!ui.siting || (!!ui.panel && ui.panel.k !== 'site');
/** Lance la scène une seule fois, quelques secondes après la dernière livraison (ou au retour du joueur). */
function checkFinale() { if (!whole(R) || R.stage < STAGES.length || R.flags.film || S.land || modalOpen || guide.on || reading()) { showIn = 0; return; } showIn += 1; if (showIn > 5) finale(); }
function checkTrial() { if (S.land || !S.slot.startsWith('essai-') || S.flags.won) return; if (TRIALS[S.slot.slice(6)].won(S)) { S.flags.won = true; play('done', 0.6); modal(`<h2>${t('won', { n: num(S.time / 60) })}</h2><div class="acts">${`<button type="button" class="btn main" data-a="campaign">${t('back_campaign')}</button>`}<button type="button" class="btn soft" data-a="closemodal">${t('ok')}</button></div>`); } }
function skip() {
  focus(); const r = E.advance(R); const n = num(Math.max(1, r.seconds / 60)); play('click');
  if (r.events.length) { toast(t('k_event', { n })); tell(r.events); } else toast(t(S.flow.net > 0 ? 'k_nothing' : 'k_broke'), '', [t('x_open'), () => act('open', S.flow.net > 0 ? 'commerce' : 'bilan')]);
  dirty = true; view.sync(); hud(); draw(); checkTrial();
}
/** Présentation : trois écrans, puis la partie commence. */
function intro(n = 0) { if (!n) return modal(introPage()); S.flags.tuto = 99; if (n === 'guide') Start.start(S); else { Start.start(S); Start.quit(S); } dirty = true; closeModal(); offer(); hud(); }
/** Boutons du guide. Aucun ne touche à la ville : il se range, se reprend et se relit. */
function steps(v) {
  play('click', 0.3); dirty = true; if (v === 'resume' || v === 'review') { closePanel(); if (S.land) visit(''); if (v === 'resume') Start.resume(S); else Start.review(S); hud(); return; }
  if (v === 'big' && ui.panel?.k !== 'build') closePanel(); const r = tour.go(v); hud(); if (ui.road || ui.place) placeBar(); if (r === 'left') toast(t('gud_left'), '', [t('gud_back'), () => steps('resume')]); if (r === 'way:quartier') act('quarter'); else if (r === 'way:production') act('open', 'batiments'); else if (r === 'way:iter') act('open', 'etape');
}
function modal(html) { modalOpen = true; $('modal').hidden = false; $('mbox').innerHTML = html; ($('mbox').querySelector('.hint') || $('mbox').querySelector('.btn.main'))?.focus({ preventScroll: true }); }
/** Fenêtre d'une décision. Ouverte par le joueur, elle peut attendre ; ouverte par le jeu, elle demande une réponse. */
function ask(must) { if (!R.ask) return; must ||= urgent(R); if (S.land) visit(''); modal(Life.askModal(R) + (must ? '' : `<button type="button" class="btn soft wide" data-a="closemodal">${t('gm_later')}</button>`)); }
function game(k) {
  modalOpen = true; $('modal').hidden = true; music.volume(prefs.mus * 0.5); const out = () => { music.volume(prefs.mus); modalOpen = false; };
  openGame(k, { box: $('arcade'), more: { hard: hardOf(R, k) }, sound: (n) => play(n, 0.35), quit: () => { out(); hud(); draw(true); }, done(stars, score) { out(); const best = record(R, k, stars, score); dirty = true; play(stars ? 'done' : 'error', 0.5); modal(Life.gameEnd(R, k, stars, score, best)); } });
}
/** Un jeu lancé pour lui-même, sans récompense au choix. */
function play2(k, more, done) { modalOpen = true; $('modal').hidden = true; music.volume(prefs.mus * 0.5); const out = () => { music.volume(prefs.mus); modalOpen = false; }; openGame(k, { box: $('arcade'), more, sound: (n) => play(n, 0.35), quit: () => { out(); hud(); draw(true); }, done(stars) { out(); done(stars); } }); }
/** Gestes à confirmer d'un deuxième toucher : tout autre geste annule la demande. */
const CONFIRM = ['demolish', 'newgame', 'restore', 'dismantle', 'bookclear', 'sellship', 'law', 'switch', 'leave', 'dropdeal', 'g-out', 'origin', 'distances', 'prep', 'lclose', 'pickpath', 'convert', 'official', 'regionback', 'regionforth'];
/** Ce que la fin d'un projet permet de bâtir, à annoncer une fois. */
const opened = (id) => { const k = Object.keys(BUILDINGS).find((x) => BUILDINGS[x].after === id && id.startsWith('d_')); return k ? ` ${t('pl_new', { x: t(k) })}` : ''; };
/** Tir de plasma piloté par le joueur : plus l'expérience est osée, plus le plasma se débat. */
function fly(id, style) { play2('plasma', { hard: { prudent: 0.8, normal: 1, ose: 1.35 }[style] * (['chaud', 'dix', 'poire'].includes(id) ? 1.2 : 1), jolts: { allumage: 2, glacons: 6, dix: 5, laser: 2, tempete: 7, marathon: 4, poire: 5 }[id] || 3 }, (stars) => shot(id, style, stars)); }
function shot(id, style, stars) { const r = C.shoot(R, id, style, stars); if (r.error) return fail(r); dirty = true; view.sync(); hud(); draw(true); play(r.won ? 'done' : 'error', 0.6); if (r.won && !ui.place && !ui.road) view.party?.(); modal(shotEnd(R, id, r, stars)); return null; }
function leave(stars) { const r = C.convoy(R, stars); if (after(r, 'coin')) toast(t('m_convoi', { n: num(r.cr) }), 'good'); }
function closeModal() { modalOpen = false; $('modal').hidden = true; }
/** Ce qui freine un bâtiment, montré à côté de son icône. */
let waiting = 0; // bâtiments qui attendent un choix : au-delà de quatre, la liste des bâtiments suffit
/** Produits en trop, calculés une fois par seconde de jeu : les étiquettes les demandent pour chaque bâtiment, à chaque image. */
let fullFor = null; let fullSet = new Set(); const fullNow = () => { if (fullFor !== S.flow) { fullFor = S.flow; fullSet = new Set(fullOf(S)); } return fullSet; };
/** `no(sorte)` : sur PC, le joueur peut masquer des sortes de problèmes ; l'icône montre alors le suivant. */
function trouble(b) {
  const no = (k) => pc.hides(k);
  if (b.dry && !no('stop')) return { cls: 'bad', html: ic('alert') }; if (farms(b) && !b.plots.length && !no('need')) return { cls: 'bad', html: ic('ble') };
  if (b.raw && !no('stop')) return b.work ? { cls: 'calm', html: ic('entretien') } : { cls: 'warn', html: ic('site') }; if (b.hurt && !no('stop')) return { cls: 'bad', html: ic('entretien') };
  if (b.to && !b.far && !no('need')) return homeLack(S, b) ? { cls: 'warn', html: ic(needIcon(homeLack(S, b))) } : { cls: 'calm', html: ic(JOBS[b.to - 1]) };
  if (b.far && !no('road')) return { cls: 'bad', html: ic('route') }; if (b.trip && !no('stop')) return { cls: 'bad', html: ic('entretien') }; if (b.old && !no('serv')) return { cls: 'warn', html: ic('courant') };
  if (b.susp && !no('stop')) return { cls: 'bad', html: ic('zzz') }; if (b.paused && !no('info')) return { cls: 'calm', html: ic('pause') };
  const need = homeLack(S, b); if (need && !no('need')) return { cls: 'warn', html: ic(needIcon(need)) };
  const f = S.flow?.b.get(b.id); if (f?.causes.some((x) => x.k === 'coffre') && !no('input')) return { cls: 'warn', html: ic('coffre') };
  const c = f?.causes[0]; if ((!c || c.k === 'demande' || c.k === 'place') && waiting <= 4 && !no('info') && pending(b).length) return { cls: 'calm', html: ic('etoile') };
  if (!c || c.k === 'demande' || c.k === 'surplus') return null;
  if (c.k === 'reprise') return no('serv') ? null : { cls: 'warn', html: ic('courant') }; if (c.k === 'fuel') return no('input') ? null : { cls: 'warn', html: ic(c.res) };
  if (c.k === 'place') return fullNow().has(f.res) && !no('info') ? { cls: 'calm', html: ic('stock') } : null;
  if (SERVICES[c.k] && c.v < 0.95) return no('serv') ? null : { cls: 'warn', html: ic(c.k) };
  if (c.k === 'travail' && c.v < 0.95) return no('staff') ? null : { cls: 'warn', html: ic(Object.keys(f.jobs)[0]) };
  if (c.k === 'intrant' && c.v < 0.6 && f.want > 0.5) return no('input') ? null : { cls: 'warn', html: ic(c.res) };
  return null;
}
function settle() { const ev = E.settle(S); if (ev.length) tell([{ ...ev[0], land: S.land }]); }
function select(id) { const b = C.find(S, id); if (!b) return; const from = ui.panel && ui.panel.k !== 'building' ? ui.panel : null; openPanel({ k: 'building', id, from }); view.select(id); view.lookAt(b, BUILDINGS[b.type].poll ? 58 : undefined); play('click', 0.3); hud(); }

const after = (r, sound = 'ok') => { if (r.error) return fail(r); play(sound); dirty = true; settle(); view.sync(); prepare(); hud(); draw(true); return true; };
/** `el` : l'élément touché. Une action partie du contenu d'une fiche pourra y revenir. */
function act(a, v, w, el) { if (!el) return run(a, v, w, el); const was = [origin, inside]; origin = ui.panel ? here() : null; inside = !!el.closest?.('#pbody'); try { return run(a, v, w, el); } finally { [origin, inside] = was; pc.draw(); } }
function run(a, v, w, el) {
  if (behind || crossing || updating) return; // le temps d'absence se calcule encore
  if (a.startsWith('pc-') && a !== 'pc-visit' && a !== 'pc-tool') return pc.act(a.slice(3), v, w, el);
  if (!['tip', 'sign', 'guide-ok', 'guidego'].includes(a)) P.tip.on = ''; if (!CONFIRM.includes(a)) ui.sure = ''; if (ui.road && !['pen', 'roadplan', 'lotkind', 'roadkind', 'roadok', 'roadno', 'clearland', 'clearok', 'undo', 'endroad', 'roads', 'quarter', 'shopzone', 'drop', 'speed', 'turn', 'guide-ok', 'guidego', 'sign', 'tip', 'see'].includes(a)) endRoad();
  switch (a) {
    case 'tab': if (v === 'world') return act('world'); if (v === 'build' && zones.id) zones.close({ quick: true }); if (v === 'manage' && ui.panel?.k !== 'manage') ui.page = ''; ui.hint = ''; if (ui.panel?.k === v || (v === 'manage' && ui.panel?.k === 'manage')) { closePanel(); break; } if (v === 'site') ui.site = R.stage >= STAGES.length && !R.done.includes('releve') && (!R.project || PROJECTS[R.project].ch === 'demontage') && C.chapterLock(R, 'projets') ? 'iter' : 'etape'; openPanel({ k: v }); if (v === 'site') view.lookSite(44); play('click', 0.3); break;
    case 'open': { if (v === 'chantier') return act('tab', 'site'); if (v === 'pays') return act('pays'); if (v === 'recherche') return act('tab', 'research'); v = landing(S, v); const at = PAGES[v]?.in[0]; ui.importing = false;
      if (at === 'site') { if (S.land) visit(''); ui.site = v; } else if (at === 'world') { if (v === 'lieux') { openPanel({ k: 'lieux' }); break; } ui.wtab = v; ui.world = null; } else ui.page = v; openPanel({ k: at || 'manage' }); break; }
    case 'home': ui.page = ''; if (ui.panel?.k === 'manage') { draw(true); $('pbody').scrollTop = 0; } else openPanel({ k: 'manage' }); play('click', 0.3); break;
    case 'grow': ui.tall = !ui.tall; document.body.classList.toggle('grown', ui.tall); play('click', 0.3); draw(true); inset(); break;
    case 'shelf': ui.cat = v; ui.prod = ''; openPanel({ k: 'build' }); play('click', 0.3); break; case 'byname': ui.byname = v === '1'; prepare(); draw(true); $('pbody').scrollTop = 0; play('click', 0.3); break; case 'fuels': ui.cat = 'production'; ui.prod = 'combustible'; ui.byname = false; openPanel({ k: 'build' }); play('click', 0.3); break;
    case 'type': openPanel({ k: 'type', id: v }); play('click', 0.3); break; case 'mine': if (S.land) visit(''); ui.page = 'batiments'; ui.show = 'tous'; ui.kind = v; openPanel({ k: 'manage' }); $('pbody').querySelector('.blist .open')?.scrollIntoView({ block: 'nearest' }); play('click', 0.3); break;
    case 'stopped': ui.page = 'batiments'; ui.show = 'stop'; ui.kind = ''; openPanel({ k: 'manage' }); play('click', 0.3); break; case 'show': ui.show = v; ui.kind = ''; draw(true); $('pbody').scrollTop = 0; play('click', 0.3); break;
    case 'novelgo': { const n = NOVEL.find((x) => x.id === v); closeModal(); if (!n) break; readNovel(R, [v]); dirty = true; if (n.go) act(...n.go); break; }
    case 'novelread': readNovel(R, v ? v.split(',') : null); dirty = true; if (modalOpen) closeModal(); play('click', 0.3); draw(true); break; case 'novelall': closeModal(); act('open', 'nouveautes'); break; case 'recap': if (R.recap) modal(renewed(R.recap)); break;
    case 'find': if (ui.panel?.k === 'find') { $('findq')?.focus(); break; } ui.q = v || ''; openPanel({ k: 'find', from: ui.panel }); $('findq')?.focus({ preventScroll: true }); play('click', 0.3); break; case 'findq': { ui.q = v || ''; const q = $('findq'); if (q) { q.value = ui.q; q.focus({ preventScroll: true }); } found(); play('click', 0.3); break; }
    case 'settings': if (ui.panel?.k === 'settings' && !v) { closePanel(); break; } ui.set = v || 'reglages'; readPlaces(); if (ui.can.google) cloud.prepare(); openPanel({ k: 'settings' }); play('click', 0.3); if (ui.set === 'reglages') checkUpdate(); break; case 'set': ui.set = v; ui.importing = false; draw(true); $('pbody').scrollTop = 0; break;
    case 'close': closePanel(); break; case 'back': { const f = ui.panel?.from; if (!f) break; if (f.ctx) Object.assign(ui, Object.fromEntries(KEEP.map((k) => [k, f.ctx[k]]))); openPanel(f.ctx ? f : { ...f, ctx: { scroll: 0 } }); if (f.k === 'building') view.select(f.id); if (f.k === 'find') $('findq')?.focus({ preventScroll: true }); break; }
    case 'prod': ui.prod = v; prepare(); draw(true); $('pbody').scrollTop = 0; play('click', 0.3); break; case 'tip': P.tip.on = v; play('click', 0.3); draw(true); hud(); break;
    case 'sign': ui.sign = ui.sign === v ? '' : v; P.tip.on = ''; play('click', 0.3); hud(); break; case 'shows': { const b = view.shows(v); const m = seen(v); if (!b) { const l = m?.[2] || []; toast(v === 'loi:nuit_noire' ? t('mk_night') : S.buildings.some((x) => l.includes(x.type)) ? t('mk_full') : t('mk_none', { x: l.slice(0, 3).map((k) => t(k)).join(', ') })); break; } if (!wide()) closePanel(); view.lookAt(b, Math.min(view.cam.td, 30)); view.pop(b.id); play('click', 0.3); hud(); break; } case 'see': { const b = C.find(S, +v); if (!b) break; if (!wide()) closePanel(); view.lookAt(b, Math.min(view.cam.td, 46)); view.pop(b.id); play('click', 0.3); hud(); break; }
    case 'mission': { const r = takeMission(R, v); if (after(r, 'coin')) toast(t('m_claim', { n: num(r.credits), m: r.pr }), 'good'); break; }
    case 'cat': ui.cat = v; ui.prod = ''; ui.hint = ''; prepare(); draw(true); $('pbody').scrollTop = 0; break; case 'group': ui.page = P.pageIn(S, v, ui.last); ui.importing = false; play('click', 0.3); draw(true); $('pbody').scrollTop = 0; break; case 'dealopen': ui.deal = ui.deal === v ? '' : v; play('click', 0.3); draw(true); $('pbody').querySelector('.deal.open')?.scrollIntoView({ block: 'nearest' }); break;
    case 'page': ui.page = v; ui.importing = false; draw(true); $('pbody').scrollTop = 0; break;
    case 'piece': ui.piece = ui.piece === v ? '' : v; draw(true); play('click', 0.3); break; case 'dealsee': ui.deal2 = ui.deal2 === v ? '' : v; draw(true); play('click', 0.3); break;
    case 'alllands': ui.allLands = !ui.allLands; draw(true); $('pbody').scrollTop = 0; play('click', 0.3); break;
    case 'cargos': openPanel({ k: 'cargos', id: v }); play('click', 0.3); break;
    case 'spage': ui.site = v; ui.hint = ''; draw(true); $('pbody').scrollTop = 0; break; case 'pays': if (S.land) visit(''); if (R.stage >= STAGES.length) { ui.wtab = 'carte'; ui.world = v || null; openPanel({ k: 'world' }); play('click', 0.3); break; } ui.site = 'pays'; ui.hint = v || ''; openPanel({ k: 'site' }); play('click', 0.3); break;
    case 'regionvisit': case 'regionstep': play('click', 0.3); visitRegion(+v || 0); break; case 'regionstop': visitRegion(-1); play('click', 0.3); break; case 'regionrecap': if (R.region?.sum) modal(Rg.bilanModal(R)); break; case 'regionlist': closeModal(); if (S.land) visit(''); ui.rgv = null; openPanel({ k: 'region' }); play('click', 0.3); break; case 'regionlayer': closePanel(); ui.rgv = null; ui.layer = 'region'; hud(); view.overview(); play('click', 0.3); break;
    case 'regiongo': { const b = C.find(S, +v); if (!b) break; closePanel(); ui.rgv = null; ui.layer = 'region'; hud(); view.lookAt(b, 40); play('click', 0.3); break; }
    case 'regionback': case 'regionforth': if (ui.sure !== a) { ui.sure = a; draw(true); break; } ui.sure = ''; turnBack(a === 'regionback' ? 'back' : 'forth'); break; case 'regiontry': tryRegion(); break; case 'sets': ui.set = v || 'reglages'; openPanel({ k: 'settings' }); break;
    case 'layers': if (zones.id) break; if (ui.rgv != null) ui.rgv = null; if (ui.layer === 'region') { ui.layer = ''; hud(); break; } if (ui.layer && !ui.panel) ui.layer = ''; else { closePanel(); ui.layer ||= 'mines'; } play('click', 0.3); hud(); break; case 'layer': ui.layer = v; play('click', 0.3); hud(); break;
    case 'world': if (['world', 'lieux'].includes(ui.panel?.k) && !inside) { closePanel(); break; } if (!whole(R)) { toast(t('nv_town')); break; } { const [land, good] = String(v || '').split(':'); ui.wtab = 'carte'; ui.world = land || null; ui.hint = ''; ui.mapf = good || ''; openPanel({ k: 'world' }); play('click', 0.3); break; } case 'wpick': ui.world = v === 'cadarache' ? '' : v; draw(true); play('click', 0.3); break; case 'mapf': ui.mapf = ui.mapf === v ? '' : v || ''; draw(true); play('click', 0.3); break;
    case 'siteplace': startSite(); break; case 'sitemove': { const p = ui.siting; if (p) aimSite(Math.max(1, Math.min(N - 8, p.c + +v)), Math.max(1, Math.min(N - 8, p.r + +w))); break; } case 'ghostmove': { const p = ui.place; if (p) { p.c = Math.max(0, Math.min(N - p.w, p.c + +v)); p.r = Math.max(0, Math.min(N - p.h, p.r + +w)); aim(); placeBar(); } break; } case 'sitespot': { const o = ui.siting?.spots.find((x) => x.id === v); if (o) { aimSite(o.c, o.r); play('click', 0.3); } break; } case 'sitelater': endSite(); break;
    case 'siteok': { const p = ui.siting; if (!p) break; const paid = sitePaidMove(S); if (paid && !p.sure && !p.check.why && C.canPay(S, sitePrice(S).cost, sitePrice(S).mats).ok && !(siteOf(S).c === p.c && siteOf(S).r === p.r)) { p.sure = true; placeBar(); play('click', 0.3); break; } const r = paid ? C.relocateSite(S, p.c, p.r) : C.moveSite(S, p.c, p.r); if (r.error) { fail(r); break; } C.relink(S); dirty = true; S.flow = E.compute(S); view.sync(true); play('done', 0.5); toast(t(S.siteFar ? 'si_done_far' : paid ? 'si_moved' : 'si_done'), S.siteFar ? '' : 'good', S.siteFar && S.prep ? [t('road_go'), () => act('siteroad')] : null); endSite(); break; } case 'siteroad': { if (S.land) visit(''); startRoad(); const s = siteOf(S); view.look((s.c + s.size / 2 - N / 2) * 2, (s.r + s.size / 2 - N / 2) * 2, Math.min(view.cam.td, 70)); play('click', 0.3); break; }
    case 'planplace': { const p = ui.place; if (!p) break; if (p.plan && p.plan !== 'new') C.dropPlan(S, p.plan); const r = C.planBuilding(S, p.type, p.c, p.r, p.turn ?? null, p.size); if (r.error) { fail(r); break; } endPlace(); dirty = true; view.sync(); play('click', 0.4); toast(t('pn_done'), 'good', [t('road_undo'), () => { C.dropPlan(S, r.p.id); view.sync(); }]); break; }
    case 'plan': startPlan(v); break; case 'planopen': openPanel({ k: 'plan', id: +v }); play('click', 0.3); break; case 'plandrop': C.dropPlan(S, +v); closePanel(); dirty = true; view.sync(); play('click', 0.3); break; case 'planmove': { const p = S.plans.find((x) => x.id === +v); if (p) startPlace(p.type, 0, p); break; } case 'roadplan': if (ui.road) { ui.road.plan = !ui.road.plan; clearPick(); setPen('draw'); play('click', 0.3); } break;
    case 'planbuild': buildPlan(+v); break; case 'cut': after(C.setCut(S, +v, !!w), 'click'); view.sync(true); break; case 'protect': startProtect(+v); break; case 'distances': if (v && ui.sure !== 'distances') { ui.sure = 'distances'; toast(t('origin_go2'), ''); break; } ui.sure = ''; after(C.setDistances(S, !!v), 'done'); break;
    case 'prep': { if (S.prep === 1 && openMap(S) && ui.sure !== 'prep') { ui.sure = 'prep'; draw(true); toast(t('si_lock'), ''); break; } ui.sure = ''; const r = C.startPrep(S); if (after(r, 'done')) { toast(t(r.id === 'achat' ? 'pp_bought' : 'pp_started'), 'good'); view.lookSite(44); offer(); } break; }
    case 'visit': visit(v || ''); break; case 'signland': { const r = C.sign(R, v); if (after(r, 'done')) { if (R.partners[v].fret) { ui.hint = v; draw(true); $('pbody').querySelector('.land.hint')?.scrollIntoView({ block: 'nearest' }); } else toast(t('m_signed', { x: t(v) }), 'good'); } break; }
    case 'line': { const from = ui.panel && !['line', 'cargo'].includes(ui.panel.k) ? ui.panel : ui.panel?.from; openPanel({ k: 'line', id: v, from }); play('click', 0.3); break; } case 'linenew': { const from = ui.panel; ui.draft = Fr.draftFor(R, v); openPanel({ k: 'line', id: 'new', from }); play('click', 0.3); break; } case 'cargo': { const from = ui.panel && ui.panel.k !== 'cargo' ? ui.panel : ui.panel?.from; openPanel({ k: 'cargo', id: +v, from }); play('click', 0.3); break; }
    case 'lmode': case 'lnum': case 'lauto': case 'lqty': case 'lmin': case 'lprio': case 'lon': after(Fr.lineAct(R, a, v, w, ui), 'click'); break;
    case 'lgo': { const d = ui.draft; if (!d) break; const r = openLine(R, d); if (r.error) { fail(r); break; } const from = ui.panel.from; ui.draft = null; if (from) openPanel(from); else closePanel(); after(r, 'done'); toast(t('m_fret_ouvert', { x: t(d.to) }), 'good', [t('show'), () => act('line', r.l.id)]); break; }
    case 'lclose': { if (ui.sure !== `line${v}`) { ui.sure = `line${v}`; draw(true); break; } ui.sure = ''; const from = ui.panel.from; after(closeLine(R, +v), 'click'); if (from) openPanel(from); else closePanel(); break; }
    case 'pickpath': { if (ui.sure !== `pk${v}${w.split(':')[1]}`) { ui.sure = `pk${v}${w.split(':')[1]}`; draw(true); break; } ui.sure = ''; const [at, k] = w.split(':'); after(pickPath(R, v, +at, k), 'done'); break; } case 'after': after(reconvert(R, v, !!w), 'done'); break; case 'page0': draw(true); break;
    case 'convert': { if (ui.sure !== `conv${v}`) { ui.sure = `conv${v}`; draw(true); break; } ui.sure = ''; if (S.land) visit(''); keepBefore().then(() => { const r = convert(R, v); if (after(r, 'done')) toast(t('cf_ok', { x: t(v) }), 'good'); }); break; } case 'raise': after(C.raiseDirector(R, v)); break; case 'rest': after(C.restPartner(R, v, !R.partners[v].off), 'click'); break;
    case 'take': { const r = C.takeLand(R, v); if (r.error) { fail(r); break; } dirty = true; visit(v); if (!S.buildings.some((b) => E.def(b).land)) toast(t('take_ok', { x: t(v) }), 'good'); break; } case 'leave': if (S.land === v && ui.sure !== 'leave') { ui.sure = 'leave'; draw(true); break; } ui.sure = ''; if (S.land === v) visit(''); after(C.leaveLand(R, v)); toast(t('leave_ok'), 'good'); break;
    case 'film': closeModal(); finale(); break; case 'filmskip': show?.skip(); play('click', 0.3); break;
    case 'bell': if (!R) break; { const page = pc.bellPage(bell.page(R, performance.now() / 1000)); bell.read(); modal(page); play('click', 0.3); hud(); break; } case 'bellgo': { const go = bell.action(+v); closeModal(); go?.(); hud(); break; } case 'bellprize': seePrize(v, w); play('click', 0.3); break; case 'bellclear': bell.clear(); closeModal(); play('click', 0.3); hud(); break;
    case 'zones': { closePanel(); const z = zoneFor(S, v || true); if (z < 0) { toast(t('zones_all')); break; } if (v) { view.lookZone(z, 80); toast(t('zone_need', { x: t(`z_${v}`) }), '', [t('x_open'), () => act('zone', z)]); } else { view.overview(); toast(t('zones_hint')); } play('click', 0.3); break; } case 'zone': openPanel({ k: 'zone', z: +v }); view.lookZone(+v, 62); play('click', 0.3); break;
    case 'buyzone': { const r = C.buyZone(S, +v); if (r.error) { fail(r); break; } closePanel(); dirty = true; view.sync(); view.lookZone(+v, 60); play('done', 0.4); toast(t('zone_ok'), 'good'); hud(); break; }
    case 'program': after(C.advanceProgram(R, v), 'done'); break; case 'claim': { const r = C.claim(R, v); if (after(r, 'coin')) toast(t('m_claim', { n: num(r.credits), m: r.pr }), 'good'); break; }
    case 'aside': { const b = C.find(S, +v); if (!b) break; for (const [r, q] of Object.entries(C.upgradeMats(b))) if (S.stock[r] < q) C.setAside(S, r, q); after({ ok: true }, 'click'); toast(t('aside_ok'), 'good'); break; } case 'unaside': after(C.setAside(S, v, 0), 'click'); break;
    case 'build': closeModal(); if (v === 'residence') { startLots(); break; } startPlace(v); break; case 'move': startPlace(C.find(S, +v).type, +v); break; case 'noplace': endPlace(); break;
    case 'nextspot': { const p = ui.place; const l = p ? view.plus.filter((x) => x.spot).map((x) => x.spot) : []; if (!l.length) break; const at = (s) => Math.atan2(s.r - N / 2, s.c - N / 2); l.sort((a, b) => at(a) - at(b)); toSpot(l.find((s) => at(s) > at(p) + 1e-6) || l[0]); break; }
    case 'goodspot': { const p = ui.place; const at = p && suggest(S, p.type, p.c, p.r, 0, p.size); if (!at) { toast(t('place_none'), 'bad'); break; } Object.assign(p, at); aim(); view.look((p.c + p.w / 2 - N / 2) * 2, (p.r + p.h / 2 - N / 2) * 2, view.cam.td); placeBar(); play('click', 0.3); break; }
    case 'place': { const p = ui.place; if (!p) break; const r = p.id ? C.move(S, p.id, p.c, p.r, p.turn) : C.build(S, p.type, p.c, p.r, p.turn, p.size); if (r.error) return fail(r); endPlace(); settle(); view.sync(); play('build', 0.35); dirty = true; hud(); if (!p.id && pc.shift()) { startPlace(p.type); break; } const b = p.id ? C.find(S, p.id) : r.b; if (!p.id && !S.land && !S.flags.mine1 && ORES.includes(BUILDINGS[b.type].terrain)) { S.flags.mine1 = true; toast(t('lo_first'), 'good'); } if (farms(b) && !b.plots.length) { startFields(b.id); break; } if (b.dry) { select(b.id); break; } if (b.far) { startRoad(b.id); break; } if (!p.id ) toast(t(p.type), 'good', [t('undo'), () => act('undo')]); break; }
    case 'sizeplace': { const p = ui.place; if (!p) break; const n = +v; const d = Math.round(((p.size || p.w) - n) / 2); p.size = n; p.c = Math.max(0, p.c + d); p.r = Math.max(0, p.r + d); aim(); placeBar(); hud(); play('click', 0.3); break; }
    case 'turnplace': { const p = ui.place; if (!p) break; const d = Math.trunc((p.w - p.h) / 2); p.turn = p.turn ? 0 : 1; p.hand = true; p.c = Math.max(0, p.c + d); p.r = Math.max(0, p.r - d); aim(); placeBar(); play('click', 0.3); break; }
    case 'fields': startFields(+v); break; case 'drillagain': { const r = C.drillAgain(S, +v); if (after(r, r.dry ? 'error' : 'done')) { if (r.dry) toast(t('drill_dry'), 'bad'); else view.pop(+v); } break; } case 'feedexpo': after(C.feedExpo(S, +v), 'build'); break;
    case 'expos': case 'things': if (S.land) visit(''); ui.cat = 'culture'; ui.prod = ''; openPanel({ k: 'build' }); play('click', 0.3); break; case 'fixprice': if (after(C.fixPrice(S, v), 'coin')) toast(t('mk_fixed', { x: P.fmtTime(3600) }), 'good'); break;
    case 'course': ui.course = !ui.course; play('click', 0.3); draw(true); break; case 'setcourse': ui.course = false; after(C.setCourse(R, v), 'done'); break; case 'paper': if (R.paper) { modal(Pol.paperModal(R)); play('click', 0.4); } break;
    case 'pleaopen': if (pleaNow(R)) { if (S.land) visit(''); modal(Pol.pleaModal(R)); play('click', 0.3); } break; case 'plea': { const r = C.answerPlea(R, v === '1'); closeModal(); after(r, 'ok'); break; }
    case 'crisisopen': if (R.mayors?.crisis) { if (S.land) visit(''); modal(Pol.crisisModal(R)); play('click', 0.3); } break; case 'rescue': { const r = C.rescue(R); if (r.error) { fail(r); break; } closeModal(); after(r, 'done'); toast(`${t(My.MAYORS[r.k].who)} : ${t('cs_thanks')}`, 'good'); break; }
    case 'req': ui.req = ui.req === v ? '' : v; ui.said = null; play('click', 0.3); draw(true); $('pbody').querySelector('.req.open')?.scrollIntoView({ block: 'nearest' }); break;
    case 'dask': { const [what, arg] = w.split(':'); const r = C.askMayor(R, v, what, arg); if (r.error) break; ui.req = ''; ui.said = { k: v, n: r.n, text: t(r.yes ? 'dp_yes' : 'dp_no').replace(/[«»“”]/g, '').trim() }; after(r, r.yes ? 'done' : 'error'); if (r.aid) toast(t('dp_got', { x: t(`r_${r.aid.r}`), n: num(r.aid.q) }), 'good'); $('pbody').querySelector('.mayor.open')?.scrollIntoView({ block: 'start' }); break; }
    case 'wall': after(C.pickWall(R, v), 'done'); break;
    case 'quarter': startLots(+v || 0); break; case 'shopzone': startShops(); play('click', 0.3); break;
    case 'qheight': after(C.setHeight(S, w, v), 'click'); break; case 'risemats': after(C.riseMats(S, !S.rise?.mats), 'click'); break; case 'qrename': ui.naming = +v; draw(true); $('qname')?.focus(); break; case 'qname': { const r = C.renameQuarter(S, +v, $('qname')?.value || ''); ui.naming = null; after(r, 'ok'); draw(true); break; }
    case 'wish': { const off = w[0] === '-'; const r = C.follow(S, v, off ? w.slice(1) : w, !off); if (r.error) fail(r); else after(r, off ? 'click' : 'ok'); draw(true); break; } case 'allwishes': ui.wishes = true; draw(true); play('click', 0.3); break; case 'makeof': ui.cat = 'production'; ui.byname = false; ui.prod = v; openPanel({ k: 'build' }); prepare(); draw(true); play('click', 0.3); break;
    case 'civic': { const r = C.inaugurate(R, v); if (r.error) { fail(r); break; } if (v === 'rehab') My.shift(R, 'valclair', 8); after(r, 'done'); view.party?.(); toast(t('m_civic', { x: t(`cv_n_${v}`), n: num(r.cr) }), 'good'); break; } case 'depanne': { const r = C.depanne(R, v); if (r.error) { fail(r); break; } after(r, 'coin'); toast(t('m_depanne', { n: num(r.q), x: t(`r_${v}`).toLowerCase() }), 'good'); break; }
    case 'quiet': quiet(document.body.classList.contains('quiet') ? false : true); break; case 'lotkind': if (!Town.kindOpen(S, +v)) { fail({ error: 'type_ferme', kind: +v }); break; } ui.road.kind = ui.lotKind = +v; setPen('draw'); play('click', 0.3); break; case 'setkind': { const r = Town.setQuarter(S, +w, +v); if (r.error) { if (r.error !== 'type') fail(r); break; } dirty = true; view.sync(); view.drawLots(); play('done', 0.4); hud(); draw(true); toast(t(r.homes ? 'kd_homes' : 'kd_free', { x: t(`jobs_${JOBS[+v - 1]}`).toLowerCase() }), 'good', [t('road_undo'), () => { act('undo'); draw(true); }]); break; } case 'roads': if (zones.id) zones.close({ quick: true }); startRoad(+v || 0); break; case 'roadkind': if (ui.road) { ui.road.way = v; setPen('draw'); play('click', 0.3); hud(); } break; case 'clearland': if (zones.id) zones.close({ quick: true }); startClear(); break; case 'clearok': takeClear(); break; case 'roadok': takeRoad(); break; case 'roadno': clearPick(); placeBar(); play('click', 0.2); break; case 'endroad': endRoad(); break; case 'pen': setPen(v); play('click', 0.3); hud(); break; case 'undo': { const u = C.undo(S); if (u.error && u.error !== 'rien') fail(u); if (!u.error) { if (ui.road) clearPick(); view.sync(); view.drawLots(); play('click'); dirty = true; if (ui.road) placeBar(); hud(); } break; }
    case 'pc-visit': pc.act('visit', v); break; case 'pc-tool': pc.act('tool', v); break;
    case 'guide-ok': guide.ok(); play('click', 0.3); hud(); break; case 'guidego': steps(v); break; case 'helpon': openPanel({ k: 'aide', id: v, ...(ui.panel && ui.panel.k !== 'aide' ? { from: here() } : {}) }); play('click', 0.3); break; case 'helpall': openPanel({ k: 'aide' }); play('click', 0.3); break; case 'helptab': ui.helptab = v; draw(true); play('click', 0.3); break; case 'findhelp': ui.q = ''; openPanel({ k: 'find', help: true, from: ui.panel }); $('findq')?.focus({ preventScroll: true }); play('click', 0.3); break; case 'intro': play('click', 0.3); intro(v); break;
    case 'drop': if (ui.panel && !wide()) { closePanel(); ui.drop = v; } else ui.drop = ui.drop === v ? '' : v; prefs.drop = ui.drop === 'time' ? '' : ui.drop; Store.prefs.set('prefs', prefs); play('click', 0.3); hud(); break;
    case 'select': select(+v); break; case 'res': openPanel({ k: 'res', r: v, from: ui.panel && ui.panel.k !== 'res' ? ui.panel : ui.panel?.from }); break;
    case 'upgrade': { const r = C.upgrade(S, +v); if (r.error === 'matiere') r.aside = +v; after(r); } view.select(+v); break; case 'pause': after(C.setPaused(S, +v, E.running(C.find(S, +v))), 'click'); break; case 'hold': after(C.setHold(S, +v, !C.find(S, +v).hold), 'click'); break; case 'enlarge': { const r = C.enlarge(S, +v); if (r.error) return fail(r); view.sync(); view.pop(+v); after(r, 'build'); break; }
    case 'demolish': { const b = C.find(S, +v); if (!b) break; if ((!pc.on || C.levelOf(b) >= 3) && ui.sure !== `d${v}`) { ui.sure = `d${v}`; draw(true); break; } if (C.demolish(S, +v).error) break; ui.sure = ''; closePanel(); view.sync(); play('build', 0.3); dirty = true; hud(); if (pc.on) toast(t('pc_razed', { x: t(b.type) }), '', [t('undo'), () => act('undo')]); break; }
    case 'sell': { const r = C.sell(S, v, 10); if (after(r, 'coin')) toast(t('m_sold', { n: num(r.gain) }), 'good'); break; } case 'buy': { const r = C.buy(S, v, 10); if (after(r, 'click')) toast(t('m_bought', { n: num(r.cost) })); break; }
    case 'reserve': after(C.setReserve(S, v, S.reserve[v] + Number(w)), 'click'); break; case 'autosell': after(C.setAutosell(S, v, !S.autosell[v]), 'click'); break; case 'priority': after(C.setPriority(S, v), 'click'); break; case 'order': after(C.acceptOrder(S, +v, !S.orders.find((o) => o.id === +v)?.on), 'click'); break;
    case 'redress': after(C.startRedress(S)); break; case 'advance': after(C.takeAdvance(S), 'coin'); break; case 'learn': { const s = C.techState(R, v); if (s === 'prete') { if (after(C.research(R, v), 'done')) $('pbody').scrollTop = 0; } else if (s === 'points') toast(`${num(Math.floor(S.pr))} / ${TECHS[v].pr}`, 'bad'); break; } case 'feed': S.feedSite = !S.feedSite; S.flow = E.compute(S); after({ ok: true }, 'click'); break;
    case 'speed': R.speed = Number(v); if (ui.drop === 'time') ui.drop = prefs.drop; play('click', 0.3); hud(); draw(true); break; case 'skip': skip(); break; case 'turn': eye().turn(Number(v)); break;
    case 'places': if (ui.panel?.k === 'lieux') closePanel(); else openPanel({ k: 'lieux' }); play('click', 0.3); break; case 'wtab': { const from = ui.panel?.from || null; if (v === 'lieux') openPanel({ k: 'lieux', from }); else { ui.wtab = v; ui.world = null; openPanel({ k: 'world', from }); } play('click', 0.3); break; } case 'goplace': goPlace3(v, w || ''); break; case 'favplace': ui.spots.fav = ui.spots.fav.includes(v) ? ui.spots.fav.filter((k) => k !== v) : [...ui.spots.fav, v]; keepZones(); draw(true); play('click', 0.3); break;
    case 'viewall': ui.spot = ''; zones.home(); drawPlace(); inset(); play('click', 0.3); break; case 'gospot': pickSpot(v); break; case 'followspot': if (zones.following === v) zones.unfollow(); else zones.go(v, true); drawPlace(); play('click', 0.3); break; case 'atsite': ui.site = v; openPanel({ k: 'site' }); play('click', 0.3); break; case 'before': if (zones.scene?.compare || zones.scene?.views?.[+v]) { if (zones.scene.views) zones.scene.view = +v; else zones.scene.before = v === '1'; zones.scene.sync(R); if (ui.spot && !zones.spot(ui.spot)) ui.spot = ''; drawPlace(); play('click', 0.3); } break; case 'nospot': ui.spot = ''; zones.unfollow(); drawPlace(); inset(); break; case 'moonsite': ui.grand = { id: R.programs?.moon ? 'e_implant2' : 'e_relais', site: v }; openPanel({ k: 'grand', id: ui.grand.id }); play('click', 0.3); break;
    case 'grands': if (S.land) visit(''); ui.site = 'grands'; openPanel({ k: 'site' }); $('pbody').scrollTop = 0; play('click', 0.3); break;
    case 'grand': { const p = ui.panel; if (p?.from?.k === 'grand' && p.from.id === v) openPanel(p.from); else openPanel({ k: 'grand', id: v, from: p && ['site', 'grand', 'world'].includes(p.k) ? p : null }); $('pbody').scrollTop = 0; play('click', 0.3); break; }
    case 'grandpick': { const [k, x] = w.split(':'); ui.grand = { ...(ui.grand?.id === v ? ui.grand : { id: v }), [k]: k === 'pair' ? x.split(',') : x }; play('click', 0.3); draw(true); break; }
    case 'grandstart': if (after(Gd.startWork(R, v, draftOf(R, v, ui)), 'done')) { toast(t('m_grand_go', { x: workName(v) }), 'good'); $('pbody').scrollTop = 0; } break;
    case 'grandorder': after(Gd.setOrder(R, v, w), 'ok'); break; case 'grandstudy': after(Gd.startStudy(R, v), 'done'); break; case 'grandscrap': after(Gd.keepScrap(R, !Gd.scrapOn(R)), 'ok'); break; case 'grandwatt': after(Gd.promise(R, v, w), 'ok'); break; case 'granduse': after(Gd.pickUse(R, v, w), 'ok'); break; case 'grandmod': after(planModule(R, v, w !== 'off'), 'ok'); break;
    case 'granddeck': { const l = R.programs?.decks || Gd.DECKS; after(Gd.pickDecks(R, +v, Gd.DECK_KEYS[(Gd.DECK_KEYS.indexOf(l[+v]) + 1) % 4]), 'ok'); break; }
    case 'grandlaunch': { const r = Gd.launch(R, v); if (r.error) { fail(r); break; } dirty = true; prepare(); if (v === 'e_fusee') liftOff(() => tell(r.ev)); else { closePanel(); tell(r.ev); hud(); } break; } case 'grandfilm': liftOff(); break;
    case 'horizon': ui.horizon = v; draw(true); $('pbody').scrollTop = 0; break; case 'pin': if (after(H.pin(S, pinParse(v)), 'ok') && v) toast(t('hz_pinned'), 'good'); break;
    case 'favour': after(H.favour(S, v), 'ok'); break; case 'chipguard': after(H.guardChips(S, !!v), 'ok'); break; case 'rehearse': after(H.rehearse(S), 'ok'); break;
    case 'pactgo': { const r = Pa.startPact(R, v); if (r.error) { fail(r); break; } if (S.land) visit(''); dirty = true; delete R.flags.pays; play('done', 0.6); toast(t('m_pact_go', { x: Nat.nameOf(v) }), 'good'); draw(true); break; }
    case 'pactpick': if (after(Pa.decide(R, v, w), 'done')) toast(t('m_pact_ok'), 'good'); break;
    case 'pactgive': { const r = Pa.contribute(R, v); if (after(r, 'ok') && r.all) toast(t('m_pact_vote'), 'good'); break; }
    case 'natgo': { const r = Na.startNation(R, v); if (r.error) { fail(r); break; } dirty = true; delete R.flags.pays; visit(v); play('done', 0.6); toast(t('m_nat_go'), 'good'); act('natpage'); break; }
    case 'natpage': if (S.land && Na.natOf(S)) { openPanel({ k: 'site' }); break; } ui.site = 'etape'; openPanel({ k: 'site' }); break;
    case 'natsee': ui.world = v; openPanel({ k: 'world' }); play('click', 0.3); break; case 'seenat': closeModal(); ui.world = null; openPanel({ k: 'world' }); break;
    case 'natnight': after(Na.nightShift(S), 'click'); break; case 'natwarm': after(Na.warmUp(S)); break; case 'natgate': after(Na.setGate(S, v), 'click'); break; case 'natinv': after(Na.takeInvestor(S, v), 'coin'); break;
    case 'natfirm': after(Na.reinforce(S), 'build'); break; case 'natheal': after(Na.healAll(S), 'build'); break; case 'natvote': { const r = Na.convince(S, v); if (after(r) && r.all) toast(t('m_vote'), 'good'); break; }
    case 'natsend': { const r = Na.sendGoods(R, v); if (after(r, 'click')) toast(t('m_nat_part', { q: num(r.q), x: t(`r_${v}`).toLowerCase() }), 'good'); break; }
    case 'natgift': { const r = Na.pickGift(R, v); if (r.error) break; modalOpen = false; closeModal(); after(r, 'done'); toast(t('m_natgift', { x: v === 'who' ? t(Na.NATIONS[r.land].who).split(',')[0] : t(`gi_${v}`) }), 'good'); break; }
    case 'homestyle': after(Na.setStyle(R, v), 'click'); break; case 'worldfilm': worldEnd(); break;
    case 'suput': after(Su.invest(R, v), 'coin'); break; case 'subuy': after(Su.buyOut(R, v), 'done'); break; case 'suearly': after(Su.early(R, v), 'done'); break; case 'susell': { const r = Su.sellTo(R, v); if (after(r, 'coin')) toast(t('m_sold', { n: num(r.credits) }), 'good'); break; }
    case 'dcgo': after(Su.takeCentre(R, v), 'ok'); break; case 'dcdrop': after(Su.dropCentre(R), 'click'); break;
    case 'goal': if (!S.land && goalOf()?.go === 'grands') { if (ui.panel?.k === 'site' && ui.site === 'grands') { closePanel(); hud(); } else act('grands'); break; } if (S.land && Na.natOf(S)) { if (ui.panel?.k === 'site') closePanel(); else openPanel({ k: 'site' }); hud(); break; } if (S.land) return visit(''); if (!whole(S)) return act('open', 'bilan'); if (ui.panel?.k === 'site' && ['etape', 'iter'].includes(ui.site)) { closePanel(); hud(); break; } act('tab', 'site'); hud(); break;
    case 'tour': closeModal(); steps('review'); break;
    case 'mode': after(C.setMode(R, v), 'click'); break; case 'lang': prefs.lang = v; setLang(v); Store.prefs.set('prefs', prefs); hud(true); draw(true); break;
    case 'pref': prefs[v] = !prefs[v]; savePrefs(); play('click'); break; case 'quality': prefs.quality = v; savePrefs(); play('click'); break; case 'resetprefs': Object.assign(prefs, DEFAULTS); savePrefs(); toast(t('resetprefs_ok'), 'good'); break;
    case 'full': (document.fullscreenElement ? document.exitFullscreen() : root.requestFullscreen({ navigationUI: 'hide' })).catch(() => {}); break; case 'install': installer?.prompt(); installer = null; ui.can.install = false; draw(true); break; case 'update': case 'majgo': update(); break; case 'majlater': foldMaj(); play('click', 0.3); break; case 'majopen': if (offer2) { offer2 = { ...offer2, small: false, shown: true }; drawMaj(); play('click', 0.3); } break; case 'majnews': if (offer2) modal(majNews(offer2.m)); break;
    case 'savenow': dirty = true; queueSave().then(() => { draw(true); if (!frozen) toast(ui.saveText, 'good'); }); play('click'); break;
    case 'export': exportGame(); break; case 'import': ui.importing = true; draw(true); $('paste')?.focus(); break; case 'import-go': importGame($('paste')?.value || ''); break; case 'origin': if (ui.sure !== `origin${v || ''}`) { ui.sure = `origin${v || ''}`; draw(true); break; } ui.sure = ''; restore(v || 'origine'); break; case 'restore': if (ui.sure !== 'restore') { ui.sure = 'restore'; draw(true); break; } ui.sure = ''; restore(); break;
    case 'official': if (ui.sure !== 'official') { ui.sure = 'official'; draw(true); break; } ui.sure = ''; takeOfficial(); break;
    case 'alt': after(C.setAlt(S, +v, w === '1')); break; case 'hire': { const r = C.hire(R, v); if (after(r, 'done')) toast(t('crew_new', { x: t(v).split(',')[0] }), 'good'); break; } case 'train': after(C.train(R, v), 'done'); break; case 'assign': after(C.assign(R, v, +w)); break;
    case 'project': { const r = C.startProject(R, v, w); if (after(r, 'done')) $('pbody').scrollTop = 0; break; }
    case 'iternews': modal(iterNews()); play('click', 0.3); break; case 'seeiter': closeModal(); ui.site = 'iter'; openPanel({ k: 'site' }); view.lookSite(44); play('click', 0.3); break;
    case 'fillmode': after(C.fillMode(R, v), 'click'); break; case 'shot': ui.shot = ui.shot === v ? '' : v; play('click', 0.3); draw(true); $('pbody').querySelector('.shot.on')?.scrollIntoView({ block: 'nearest' }); break; case 'style': ui.style = v; play('click', 0.3); draw(true); break;
    case 'mend': after(C.mend(R), 'done'); break; case 'fly': case 'crewshot': { const b = shotBlock(R, v); if (b) { toast(blockText(b), 'bad'); play('error', 0.3); break; } if (a === 'fly') fly(v, w); else shot(v, w, null); break; }
    case 'dismantle': if (ui.sure !== `dm${w}`) { ui.sure = `dm${w}`; draw(true); break; } ui.sure = ''; if (after(C.startProject(R, v, w), 'done')) { $('pbody').scrollTop = 0; view.lookSite(40); } break;
    case 'convoy': play2('convoi', {}, (stars) => leave(stars)); break; case 'convoyauto': leave(null); break; case 'autoconvoy': after(C.autoConvoy(R), 'click'); break;
    case 'openpark': if (after(C.openPark(R), 'done')) { toast(t('m_parc'), 'good'); view.lookSite(34); } break; case 'museum': modal(museum(R, v ? +v : Math.floor(R.time / 60))); play('click', 0.3); break;
    case 'book': ui.book ||= 'debut'; openPanel({ k: 'book', from: ui.panel?.k === 'settings' ? ui.panel : null }); play('click', 0.3); break; case 'bpage': ui.book = v; ui.sure = ''; draw(true); $('pbody').scrollTop = 0; break;
    case 'answer': if (answers[v] === +w) delete answers[v]; else answers[v] = +w; Store.prefs.set('carnet', answers); play('click', 0.3); draw(true); break;
    case 'device': probe.start(); play('click', 0.3); break; case 'devstop': probe.stop(); closePanel(); break; case 'devlive': ui.live = !ui.live; Store.prefs.set('suivi', ui.live); probe.follow(ui.live); play('click', 0.3); draw(true); break;
    case 'devsend': probe.send().then((r) => { if (r === 'annule') return; if (r !== 'rate') closeModal(); toast(t(`dv_r_${r}`), r === 'rate' ? 'bad' : 'good'); }); break;
    case 'bookcopy': { const s = `${bookText(answers, `${t('book')} · ${VERSION}`)}\n\n${innerWidth}×${innerHeight}, ${num(ui.quality.fps)} i/s`; navigator.clipboard.writeText(s).then(() => toast(t('book_ok'), 'good'), () => toast(t('book_no'), 'bad')); break; }
    case 'good': ui.good = ui.good === v ? '' : v; play('click', 0.3); draw(true); if (ui.good) document.querySelector('#pbody li.open')?.scrollIntoView({ block: 'nearest' }); break;
    case 'trade': C.setAutosell(S, v, w === 'sell'); after(C.setAutobuy(S, v, w === 'buy' ? 20 : 0), 'click'); break; case 'autobuy': after(C.setAutobuy(S, v, Math.max(5, (S.autobuy[v] || 0) + Number(w))), 'click'); break;
    case 'deal': { const r = C.deal(R, +v); if (after(r, 'coin')) toast(t(r.later ? 'm_deal2' : 'm_deal'), 'good'); break; }
    case 'buyship': after(C.buyShip(R), 'done'); break; case 'load': after(C.loadShip(R, +v, w), 'click'); break; case 'sellship': if (ui.sure !== `n${v}`) { ui.sure = `n${v}`; draw(true); break; } ui.sure = ''; after(C.sellShip(R, +v), 'coin'); break;
    case 'koback': Store.read(`${keyOf()}:sain`).then((env) => { closeModal(); if (!env) return hello(); const st = Store.open(env); st.broke = 0; use(st, { seen: meta.seen, sum: meta.sum }); dirty = true; return null; }); break;
    case 'spec': { const [at, k] = w.split(':'); if (after(C.setSpec(S, +v, +at, k), 'done')) view.pop(+v); break; } case 'allgoods': ui.allgoods = true; draw(true); break; case 'signdeal': after(C.startDeal(S, v), 'done'); break; case 'dropdeal': if (!runOf(S, v)) break; if (ui.sure !== `deal${v}`) { ui.sure = `deal${v}`; draw(true); break; } ui.sure = ''; after(C.dropDeal(S, v), 'click'); break; case 'seemayors': closeModal(); act('open', 'voisins'); break; case 'seetree': closeModal(); act('tab', 'research'); break; case 'seemarket': closeModal(); ui.page = 'commerce'; openPanel({ k: 'manage' }); break; case 'kind': ui.kind = ui.kind === v ? '' : v; play('click', 0.3); draw(true); break; case 'upall': { const r = C.upgradeAll(S, v); if (after(r, 'done')) toast(t('lv_all_ok', { n: num(r.n) }), 'good'); break; }
    case 'grid': after(C.setGrid(S, v, !S.grid[v]), 'click'); break; case 'growline': after(C.growLine(S)); break; case 'first': after(C.serveFirst(S, v), 'click'); break; case 'fuel': if (after(C.chooseFuel(S, +v, w), 'done')) toast(t('old_ok'), 'good'); break; case 'repair': after(C.repair(S, +v), 'done'); break;
    case 'energy': ui.cat = 'reseaux'; ui.prod = ''; openPanel({ k: 'build' }); play('click', 0.3); break; case 'night': prefs.night = v; savePrefs(); play('click'); break;
    case 'tree': ui.tree = v; ui.tech = ''; play('click', 0.3); draw(true); $('pbody').scrollTop = 0; break; case 'tech': seeTech(v, !!el); play('click', 0.3); break;
    case 'dropstudy': after(C.dropStudy(R), 'click'); break; case 'switch': if (ui.sure !== `sw${v}`) { ui.sure = `sw${v}`; draw(true); break; } ui.sure = ''; after(C.switchTech(R, v), 'done'); break;
    case 'feast': if (after(C.feast(S), 'done')) { toast(t('m_fest'), 'good'); view.party?.(); } break; case 'voter': ui.voter = ui.voter === v ? '' : v; play('click', 0.3); draw(true); break; case 'unlaw': after(C.unpass(R, v), 'click'); break;
    case 'law': { const need = !Laws.wins(R, v); if (need && ui.sure !== `law${v}`) { ui.sure = `law${v}`; draw(true); break; } ui.sure = ''; if (after(C.pass(R, v, need), 'done')) toast(t(need ? 'm_loi_force' : 'm_loi', { x: t(`lw_${v}`) }), need ? '' : 'good'); break; }
    case 'way': after(C.pickWay(S, v), 'done'); break; case 'hood': openPanel({ k: 'lots', at: +v, from: ui.panel }); play('click', 0.3); break;
    case 'sethood': if (after(C.setHood(S, v, w || ''), 'done') && w) toast(t('m_hood'), 'good'); break; case 'soil': after(C.soil(R, v), 'ok'); break;
    case 'cutprep': after(C.prepare(R, v), 'done'); break; case 'drill': play2('decoupe', {}, (stars) => { const r = C.practise(R, stars); toast(t(stars && r.ok ? 'm_drill' : 'm_drill_no'), stars ? 'good' : ''); draw(true); }); break; case 'retrain': { const r = C.retrain(R, v); if (after(r, 'done') && r.end) toast(t('m_equipes_fin'), 'good'); break; }
    case 'folkopen': { if (S.land) visit(''); const k = folkNow(R); if (!k) break; R.folk[k].seen = true; dirty = true; modal(Gap.folkModal(R, k)); play('click', 0.3); break; }
    case 'giftfolk': case 'helpfolk': { const r = C.helpFolk(R, v, a === 'giftfolk'); if (r.error) { fail(r); break; } dirty = true; hud(); draw(true); play('done', 0.6); modal(Gap.folkThanks(R, r, v)); break; }
    case 'askopen': ask(false); play('click', 0.3); break; case 'decide': { const r = C.reply(R, +v); if (r.error) { fail(r); break; } force = false; dirty = true; settle(); view.sync(); if (R.cat) setTimeout(() => toast(t('cat_hint', { x: '4 min' })), 900); if (r.won == null) { closeModal(); play('ok'); toast(t(`a${v}_${r.id}`), 'good'); } else { play(r.won ? 'done' : 'error', 0.5); modal(Life.askResult(R, r)); } hud(); draw(true); break; }
    case 'offer': if (R.play) { if (S.land) visit(''); modal(Life.gameOffer(R)); play('click', 0.3); } break; case 'game': closeModal(); game(v); break;
    case 'prize': { const [k, n] = w.split(':'); const r = C.prize(R, k, +n, v); closeModal(); if (after(r, 'coin')) toast(r.cr ? t('m_sold', { n: num(r.cr) }) : r.pr ? t('m_prize_pr', { n: num(r.pr) }) : t('m_prize_site', { n: r.min }), 'good'); break; }
    case 'track': startLine(v); play('click', 0.3); break; case 'mayor': ui.mayor = ui.mayor === v ? '' : v; ui.said = null; play('click', 0.3); draw(true); $('pbody').querySelector('.mayor.open')?.scrollIntoView({ block: 'nearest' }); break; case 'mayorsee': ui.mayor = v; ui.said = null; act('open', 'voisins'); break;
    case 'talk': { const r = C.talk(R, v, w); if (r.error) break; ui.said = { k: v, n: r.n, text: Around.answerOf(v, w, r.again) }; after(r, r.n > 0 ? 'ok' : 'error'); break; }
    case 'givegift': { const r = C.giveGift(S, v); if (after(r, 'coin')) toast(t('m_gift', { x: t(My.MAYORS[v].who) }), 'good'); break; } case 'pact': if (after(C.signPact(R, v), 'done')) toast(t('m_pact', { x: t(My.MAYORS[v].who) }), 'good'); break;
    case 'raceopen': if (R.mayors?.race && !R.mayors.race.end) { if (S.land) visit(''); modal(Around.raceModal(R)); play('click', 0.3); } else act('mayorsee', 'aurore'); break; case 'race': closeModal(); C.takeRace(R, v === '1'); dirty = true; play('click', 0.3); hud(); draw(true); break;
    case 'chief': if (after(C.hireChief(R, v), 'done')) toast(t('m_chief', { x: t(`ch_${v}`).split(',')[0] }), 'good'); break; case 'budget': after(C.setBudget(R, v, +w), 'click'); break;
    case 'map': ui.fresh.map = v; ui.fresh.seed = ui.fresh.seeds[v]; ui.fresh.boons = threeBoons(); modal(Around.boonModal(ui.fresh.boons)); play('click', 0.3); break; case 'boon': begin({ ...ui.fresh, boon: v }); break;
    case 'bview': ui.bview = v; play('click', 0.3); draw(true); $('pbody').scrollTop = 0; break;
    case 'bookclear': if (ui.sure !== 'book') { ui.sure = 'book'; draw(true); break; } ui.sure = ''; for (const k of Object.keys(answers)) delete answers[k]; Store.prefs.set('carnet', answers); draw(true); break;
    case 'town': change(async () => { try { use(await townOf(v)); ui.hasTest = true; dirty = true; play('done', 0.4); toast(`${t('test_load')} : ${t(`tw_${v}`)}`, 'good'); } catch { toast(t('test_bad'), 'bad'); } }); break; case 'testresume': change(async () => { const r = await openSlot('test'); if (r?.st) use(r.st, { seen: r.env.seen, sum: r.env.sum }); }); break;
    case 'cheat': { const r = cheat(R, v); if (r.error) { toast(t('test_stage_no'), 'bad'); break; } after({ ok: true }, 'coin'); if (v === 'season') toast(t(`sn_${r.season}`)); if (v === 'mats') toast(t('test_full'), 'good'); if (v === 'stage') closePanel(); break; }
    case 'callnow': { const r = callNow(R, v); if (r.error) break; if (S.land) visit(''); dirty = true; closePanel(); play('coin', 0.3); hud(); toast(t('test_called', { x: t(`tc_${v}`) }), 'good'); break; }
    case 'libre': closeModal(); change(async () => { const r = await openSlot('libre'); if (r?.newer) return void tooNew(); use(r ? r.st : SANDBOX(), r ? { seen: r.env.seen, sum: r.env.sum } : {}); }); break;
    case 'trial': change(() => use(TRIALS[v].make())); break; case 'campaign': closeModal(); change(campaign); break;
    case 'kohello': hello(); break; case 'newgame': if (ui.sure !== 'new') { ui.sure = 'new'; draw(true); break; } hello(); break; case 'begin': { const mode = el?.dataset.m || 'normal'; if (!Store.prefs.get('vet')) { begin({ mode }); break; } ui.fresh = { mode, seeds: drawSeeds() }; play('click', 0.3); modal(Around.mapModal(ui.fresh.seeds)); break; } case 'mapdraw': ui.fresh.seeds = drawSeeds(); play('click', 0.3); modal(Around.mapModal(ui.fresh.seeds)); break; case 'gift': closeModal(); hud(); break; case 'seepower': closeModal(); act('open', 'courant'); break; case 'seenews': closeModal(); act('open', 'services'); break; case 'closemodal': nextPlace = 0; closeModal(); break;
    case 'myplace': { const n = +v; if (R.slot === 'campagne' && n === place) break; play('click', 0.3); change(async () => { const r = await openSlot(placeKey(n)); if (r?.newer) { goPlace(n); tooNew(); } else if (r) { goPlace(n); closeModal(); use(r.st, { seen: r.env.seen, sum: r.env.sum }); if (R.flags.tuto !== 99) intro(0); } else { nextPlace = n; hello(); } }); break; }
    case 'g-in': cloud.connect().then((ok) => { if (ok) { warned = false; play('done', 0.4); const before = R; syncNow().then(() => { if (modalOpen && R === before && R.time < 60) toast(t('google_none')); }); } else if (cloud.state.err && ui.panel?.k !== 'settings') toast(t(`gx_${cloud.state.err}`), 'bad'); }); break; case 'g-sync': syncNow(); break; case 'g-out': if (ui.sure !== 'gout') { ui.sure = 'gout'; draw(true); break; } ui.sure = ''; cloud.disconnect(); toast(t('google_bye'), 'good'); break;
    case 'g-keep': { const ask = ui.ask; ui.ask = null; closeModal(); if (ask) cloud.resolve(ask, v).then(async (ok) => { if (ok && v === 'remote') await settleCloud([{ ...ask, did: 'pull' }]); else if (ok) meta.seen = { ...ask.remote.seen, ...meta.seen }; readPlaces(); }); break; } default:
  }
}
document.addEventListener('click', (e) => { const el = e.target.closest('[data-a]'); if (!el) return; if (el.getAttribute('aria-disabled') === 'true') { if (el.dataset.a === 'upgrade') fail(C.canUpgrade(S, C.find(S, +el.dataset.v))); else if (el.dataset.a !== 'place') toast(el.dataset.why || t('off_gen'), 'bad'); return; } if (modalOpen && el.closest('#mbox .where, #mbox .where + .acts')) closeModal(); act(el.dataset.a, el.dataset.v, el.dataset.w, el); });
$('ptabs').addEventListener('scroll', () => { const e = $('ptabs'); e.classList.toggle('more', e.scrollLeft + e.clientWidth < e.scrollWidth - 8); }, { passive: true });
/** Échap et clic droit : ferme ce qui est au-dessus. Une fenêtre qui attend une réponse reste ouverte. */
function back() { if (offer2 && !offer2.small && !$('maj').hidden && !modalOpen) return foldMaj(); if (modalOpen) { if (!$('modal').hidden && $('mbox').querySelector('[data-a=closemodal]')) act('closemodal'); } else if (ui.siting) endSite(); else if (ui.place) endPlace(); else if (ui.road?.pick) act('roadno'); else if (ui.road) endRoad(); else if (ui.panel?.from) act('back'); else if (ui.panel) closePanel(); else if (zones?.id) { if (ui.spot) act('nospot'); else goPlace3('cadarache'); } else if (ui.layer) { ui.layer = ''; hud(); } }
/** L'interface du PC (souris et clavier). Sur téléphone et tablette, elle ne fait rien. */
const pc = createPc({ S: () => S, R: () => R, ui, act, back, view: () => eye(), thumb: (k) => thumb(k), goal: () => goalOf(), modal, closeModal, modalOpen: () => modalOpen, bell, cloud, prefs: Store.prefs,
  signs: () => signList, rewards: (x) => rewards(x), redraw: () => draw(true), lang: () => prefs.lang, ready0: () => !!S && $('loading') == null, toast: (x, c) => toast(x, c), done: (r, text) => { if (r.error === 'vide') return toast(t('pc_cp_none'), 'bad'); if (after(r, 'build')) toast(text || t('pc_cp_done'), 'good', [t('road_undo'), () => act('undo')]); }, techs: () => TECHS, ready: (x) => C.challenges(x).some((c) => c.ready) || missions(x).some((m) => m.ready) });
listenKeys({ S: () => S, ui, act, view: eye, modal: () => modalOpen, playing: () => !$('arcade').hidden || !$('film').hidden, speed: () => R.speed, back, escape: pc.escape, backOne: () => pc.backOne?.(), custom: pc.key });

// --- Paramètres ----------------------------------------------------------------------------------------------------
let installer = null; addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); installer = e; ui.can.install = true; draw(); });
let lock = null; async function stayAwake() { try { if (prefs.awake && !document.hidden) lock ||= await navigator.wakeLock.request('screen'); else { await lock?.release(); lock = null; } } catch { lock = null; } if (lock) lock.onrelease = () => { lock = null; }; }
function applyPrefs() { document.body.classList.toggle('calm', prefs.calm); view?.setQuality(prefs.quality); if (ui.can.awake) stayAwake(); }
function savePrefs() { if (R) { focus(); S.flow = E.compute(S); } Store.prefs.set('prefs', prefs); applyPrefs(); if (started) music.volume(prefs.mus); draw(true); }
document.addEventListener('input', (e) => { const k = e.target.dataset?.p; if (!k) return; prefs[k] = Number(e.target.value); e.target.style.setProperty('--v', `${prefs[k]}%`); e.target.closest('label').querySelector('output').textContent = prefs[k] ? `${prefs[k]} %` : t('off'); if (k === 'mus') music.volume(prefs.mus); });
document.addEventListener('input', (e) => { const n = e.target.dataset?.crew; if (n) { e.target.style.setProperty('--v', `${e.target.value * 10}%`); e.target.closest('label').querySelector('output').textContent = t('eq_n', { n: e.target.value }); } });
document.addEventListener('change', (e) => { const n = e.target.dataset?.crew; if (!n) return; e.target.blur(); after(C.setTeam(S, +n, Number(e.target.value)), 'click'); });
document.addEventListener('input', (e) => { const k = e.target.dataset?.tax; if (!k) return; const v = Number(e.target.value); e.target.style.setProperty('--v', `${(v / 20) * 100}%`); const box = e.target.closest('label'); box.querySelector('output').textContent = `${v} %`; const T = E.compute(E.fork(S, { tax: { ...S.tax, [k]: v } })); box.querySelector('small').innerHTML = taxText(S, k, v, k === 'e' ? T.money.firms : T.taxes[JOBS.indexOf(k)]); });
document.addEventListener('change', (e) => { const k = e.target.dataset?.tax; if (!k) return; e.target.blur(); after(Town.setTax(S, k, Number(e.target.value)), 'click'); });
const answers = Store.prefs.get('carnet') || {};
document.addEventListener('input', (e) => { const n = e.target.dataset?.note; if (n) { answers[n] = e.target.value; Store.prefs.set('carnet', answers); } if (e.target.dataset?.name != null) { R.name = e.target.value.trim().slice(0, 24); dirty = true; } });
document.addEventListener('change', (e) => { if (!e.target.dataset?.p) return; Store.prefs.set('prefs', prefs); if (e.target.dataset.p === 'sfx') play('coin'); });
document.addEventListener('fullscreenchange', () => { ui.full = !!document.fullscreenElement; draw(true); });
/** Mises à jour : une surveillance discrète, une annonce qui attend un moment calme, et une relance seulement quand la partie est à l'abri. */
const later2 = () => Store.prefs.get('majplus') || ''; let offer2 = null; let updating = false; // offer2 : ce que la carte montre
const watch = createWatch({ mine: VERSION, load: Update.latest, sure: Update.complete, visible: () => !document.hidden, online: () => navigator.onLine !== false, onFind: (m) => { offer2 = { m, step: 'dit', small: later2() === m.version }; drawMaj(); } });
/** Un moment sûr : le joueur ne pose, ne trace, ne lit et ne joue à rien. */
const quietNow = () => !!S && !modalOpen && !ui.place && !ui.road && !ui.siting && !ui.panel && !ui.layer && !guide?.on && !tour?.busy && !show && !later && !crossing && !behind && !holding && $('loading') == null && $('arcade').hidden && !zones?.id;
function drawMaj() { const x = offer2; const busy = x && (x.step === 'garde' || x.step === 'pose'); const on = !!x && (busy || x.shown || x.small || quietNow()); if (on && !x.small) x.shown = true; const hide = !on || (!busy && (!!ui.place || !!ui.road || !!ui.siting || modalOpen || !!ui.panel || !!ui.layer)); $('maj').hidden = hide; if (!hide) put('maj', majBox(x)); }
function foldMaj() { if (!offer2 || updating) return; Store.prefs.set('majplus', offer2.m.version); offer2 = { ...offer2, step: 'dit', small: true, shown: false }; drawMaj(); }
async function checkUpdate(quiet = false) {
  if (!ui.can.update) { ui.update = { state: 'preview', found: '' }; return draw(); } if (updating) return; if (!quiet) { ui.update = { state: 'look', found: '' }; draw(); }
  const r = await watch.check(!quiet); if (!r || updating) return; ui.update = { state: r.state, found: r.found?.version || '' }; if (r.state === 'new' && !offer2) { offer2 = { m: r.found, step: 'dit', small: true }; } drawMaj(); draw();
}
/** Enregistre la partie, la relit, et en garde une copie d'avant la mise à jour. Vrai seulement si tout a été vérifié. */
async function secured() {
  if (!R || frozen) return true; const done = await queueSave(); if (frozen || !done) return false; const slot = keyOf(); const env = await Store.read(slot); if (!env || env.sum !== lastSum) return false; try { Store.open(env); } catch { return false; }
  const key = `${slot}:maj`; const r = await Store.put(key, env); return !r.error && (await Store.read(key))?.sum === env.sum;
}
async function update() {
  if (updating || crossing) return; updating = true; const m = offer2?.m || { version: ui.update.found || VERSION, news: [] }; const to = m.version; const say = (step) => { offer2 = { m, step, small: false, shown: true }; ui.update = { state: { garde: 'run', pose: 'run', coupe: 'offline', attente: 'soon', echec: 'fail' }[step], found: to }; drawMaj(); draw(true); }; if (modalOpen && !frozen) closeModal();
  const stop = (step) => { updating = false; prevT = performance.now(); say(step); }; say('garde'); while (holding || behind) await new Promise((ok) => { setTimeout(ok, 150); }); // une copie en ligne ou un calcul d'absence se termine d'abord
  if (!(await secured().catch(() => false))) return stop('echec'); say('pose'); let r; try { r = await Update.fetchAll(to); } catch { return stop('coupe'); } if (r !== 'pret') return stop('attente');
  Store.prefs.set('majdit', { from: VERSION, to, at: Date.now() }); Update.relaunch(); // la suite se vérifie au démarrage, voir afterUpdate
}
/** Au retour : la version attendue tourne-t-elle vraiment ? Dit une seule fois, et sans jamais relancer tout seul. */
function afterUpdate() {
  const u = new URL(location.href); if (u.searchParams.has('maj')) { u.searchParams.delete('maj'); history.replaceState(null, '', u); } const x = Store.prefs.get('majdit'); if (!x) return; Store.prefs.set('majdit', null); const r = landed(x, VERSION); if (r === 'fait') { Store.prefs.set('majplus', ''); toast(t('mj_done', { x: VERSION }), 'good'); inform(t('up_done', { x: VERSION }), 'good'); } else if (r) inform(t('mj_still', { a: VERSION, b: x.to }), 'bad');
}

// --- Parties ------------------------------------------------------------------------------------------------------
async function change(fn) { if (S && !frozen) await queueSave(); await fn(); }
/** Commence une partie neuve. La carte et l'avantage ne sont proposés qu'aux joueurs qui ont déjà avancé. */
/** Une graine complète par carte : l'image montrée au choix et la partie lancée ont le même terrain. */
const drawSeeds = () => Object.fromEntries(MAP_KEYS.map((k) => [k, C.openSeed(seedFor(k))]));
function begin(o) { closeModal(); if (nextPlace) goPlace(nextPlace); use(C.newGame({ mode: o.mode, map: o.map, boon: o.boon, open: true, ...(o.seed ? { seed: o.seed } : {}) })); queueSave(); startSite(true); }
/** Une partie écrite par un jeu plus récent reste intacte : le jeu s'arrête d'écrire et le dit. */
function tooNew() { if (!R) use(C.newGame({ seed: 7 })); S.speed = 0; frozen = true; modal(`<h2>${t('newer_t')}</h2><p>${t('newer_d')}</p><div class="acts">${ui.can.update ? P.btn('update', t('up_go'), { cls: 'main', icon: 'refresh' }) : ''}${KEYS.map((_, i) => i + 1).filter((n) => n !== place).map((n) => P.btn('myplace', t('place_n', { n }), { v: n, cls: 'soft' })).join('')}</div>`); return null; }
async function campaign() {
  const r = await openSlot(placeKey(place)); if (r?.newer) return tooNew();
  if (r?.st.flags.old8 && r.st.time > 60 && !(await Store.write('ancienne-v7', r.env)).error) { use(C.newGame({ mode: r.st.mode })); frozen = true; hello('v8'); return r; }
  if (r) { use(r.st, { seen: r.env.seen, sum: r.env.sum }); if (R.flags.tuto !== 99) intro(0); } else hello(); return r;
}
/** Faillite, en mode Exigeant seulement : on reprend la dernière sauvegarde solide ou une partie neuve. */
async function bankrupt() { const ok = await Store.read(`${keyOf()}:sain`); play('error', 0.5); modal(`<h2>${t('ko_t')}</h2><p>${t('ko_d')}</p><div class="acts">${ok ? P.btn('koback', t('ko_back'), { cls: 'main', icon: 'undo' }) : ''}${P.btn('kohello', t('ko_new'), { cls: 'soft' })}</div>`); }
function hello(why = '') { const ask = !why && ui.can.google && !cloud.state.on; if (ask) cloud.prepare(); modal(`<h2>${t(why ? 'v8_t' : 'hello')}</h2><p>${t(why ? 'v8_d' : 'hello_d')}</p><div class="modes">${['detente', 'normal', 'expert'].map((m) => `<button type="button" class="card row ${m === 'normal' ? 'hint' : ''}" data-a="begin" data-m="${m}"><span class="ct"><b>${t(m)}</b><small>${t(`mode_d_${m}`)}</small></span>${ic('chevron')}</button>`).join('')}</div>${ask ? `<button type="button" class="btn soft wide" data-a="g-in">${t('google_have')}</button>` : ''}${!why && S && S.slot === 'campagne' && S.time > 0 ? `<button type="button" class="btn soft wide" data-a="closemodal">${t('cancel')}</button>` : ''}`); }
/** Les joueurs de l'ancienne version reçoivent un cadeau quand ils achètent le terrain d'ITER, jamais au départ. On regarde seulement si leur sauvegarde existe, sans l'ouvrir. */
function offer() {
  let old = false; try { old = localStorage.getItem('gotc_local_save_v1') !== null; } catch { /* stockage indisponible */ } if (!old || S.slot !== 'campagne' || S.flags.gift || S.prep < 1) return; S.flags.gift = true; S.credits += 2000; S.pr += 30; S.flow = E.compute(S); dirty = true; play('done', 0.6);
  modal(`<h2>${t('gift')}</h2><p>${t('gift_d')}</p><div class="gains"><span>${ic('credits')}+${num(2000)}</span><span>${ic('pr')}+30</span></div><button type="button" class="btn main wide" data-a="gift">${ic('gift')}<span>${t('gift_ok')}</span></button>`);
}
const iterNews = () => `<h2>${t('n8_t')}</h2><p>${t('n8_d')}</p><div class="gains">${[['batterie', 'n8_a'], ['atome', 'n8_b'], ['jeu', 'n8_c'], ['tree', 'n8_e']].map(([i, k]) => `<span>${ic(i)}${t(k)}</span>`).join('')}</div><div class="acts"><button type="button" class="btn main" data-a="seeiter">${t('n8_go')}</button><button type="button" class="btn soft" data-a="closemodal">${t('ok')}</button></div>`;
const N17 = [['route', 'n17_a'], ['map', 'n17_c']];
/** Première ouverture d'une ancienne partie : on présente les services et le délai accordé. */
/** Ce qui a changé quand une partie d'avant est passée à la 0.9 : remboursements, lignes ouvertes et délai. */
function renewed(x) {
  const names = (l) => l.map((k) => t(k)).join(', '); const l = [['map', t('n18_map')], ...(x.zcash ? [['credits', t(x.zones > 1 ? 'n18_zones' : 'n18_zone1', { n: num(x.zones), c: num(x.zcash) })]] : []), ...(x.lands.length ? [['convoi', t('n18_lands', { x: names(x.lands) })]] : []), ...(x.gone ? [['credits', t('n18_towns', { n: num(x.gone), c: num(x.lcash) })]] : []), ...(x.pact ? [['monde', t('n18_pact', { x: Nat.nameOf(x.pact) })]] : []), ...(x.wood ? [['bois', t('n18_wood')]] : []), ['horloge', t('n18_time', { n: num(x.min) })]];
  return `<h2>${t('n18')}</h2><p>${t('n18_d')}</p><div class="gains lines">${l.map(([i, k]) => `<span>${ic(i)}${k}</span>`).join('')}</div><button type="button" class="btn main wide" data-a="closemodal">${t('ok')}</button>`;
}
/** Ce qui a changé depuis la dernière visite de cette ville. Jamais pendant un geste, ni par-dessus un autre message. */
const PENDING = ['neuf', 'dix', 'carte', 'types', 'sept', 'villes', 'pays', 'news', 'tirs'];
function novelties() { if (S.slot !== 'campagne' || S.land || tour.busy || !due(S)) return; shown(S); dirty = true; modal(novelModal(S)); }
/** Annonces d'avant la 0.9 sans information propre à la ville : le résumé et le journal les remplacent, au lieu d'une fenêtre à chaque ouverture. */
const OLD_NEWS = ['dix', 'types', 'sept', 'villes', 'pays', 'tirs'];
/** Le bilan de la nouvelle région, une seule fois, avant toute autre annonce. */
function tellRegion() { if (S !== R || !S.region?.tell || S.region.fresh) return false; delete S.region.tell; readNovel(S, ['carte.region']); dirty = true; play('done', 0.6); modal(Rg.bilanModal(S)); return true; }
function news() { if (tellRegion()) return; if (S.slot === 'campagne' && due(S)) for (const k of OLD_NEWS) delete S.flags[k]; if (S.flags.neuf) { const x = S.flags.neuf; keepRecap(S, x); readNovel(S, ['partie.region']); delete S.flags.neuf; dirty = true; return modal(renewed(x)); } if (S.flags.dix && !['carte', 'types', 'sept', 'villes', 'pays', 'news', 'tirs'].some((k) => S.flags[k])) { delete S.flags.dix; dirty = true; return modal(`<h2>${t('n17')}</h2><p>${t('n17_d')}</p><div class="gains">${N17.map(([i, k]) => `<span>${ic(i)}${t(k)}</span>`).join('')}</div><button type="button" class="btn main wide" data-a="closemodal">${t('ok')}</button>`); } if (S.flags.carte) { const x = S.flags.carte; delete S.flags.carte; dirty = true; const l = [['map', t('n16_a')], ...(x.n ? [['credits', t('n16_b', { n: num(x.n), c: num(x.credits) })]] : []), ...(x.lost.length ? [['entrepot', t('n16_c', { x: x.lost.map((r) => t(`r_${r}`).toLowerCase()).join(', '), m: num(S.lend.left / 60) })]] : []), ...(x.zones ? [['pierre', t(x.zones > 1 ? 'n16_e' : 'n16_e1', { n: num(x.zones) })]] : [['home', t('n16_d')]])]; return modal(`<h2>${t('n16')}</h2><div class="gains">${l.map(([i, k]) => `<span>${ic(i)}${k}</span>`).join('')}</div><button type="button" class="btn main wide" data-a="closemodal">${t('ok')}</button>`); } if (S.flags.types) { delete S.flags.types; dirty = true; return modal(`<h2>${t('n15')}</h2><div class="gains">${[['build', 'n15_a'], ['check', 'n15_b'], ['home', 'n15_c']].map(([i, k]) => `<span>${ic(i)}${t(k)}</span>`).join('')}</div><button type="button" class="btn main wide" data-a="closemodal">${t('ok')}</button>`); } if (S.flags.sept && !['villes', 'pays', 'news', 'tirs'].some((k) => S.flags[k])) { delete S.flags.sept; dirty = true; return modal(`<h2>${t('n14')}</h2><div class="gains">${[['map', 'n14_a'], ['credits', 'n14_b'], ['maires', 'n14_c'], ['tree', 'n14_d']].map(([i, k]) => `<span>${ic(i)}${t(k)}</span>`).join('')}</div><button type="button" class="btn main wide" data-a="closemodal">${t('ok')}</button>`); } if (S.flags.villes) { delete S.flags.villes; if (!S.flags.news && !S.flags.tirs && !S.flags.pays) { dirty = true; return modal(Gap.gapNews()); } } if (S.flags.pays) { delete S.flags.pays; if (!S.flags.news && !S.flags.tirs) { dirty = true; return modal(Nat.worldNews()); } } if (!S.flags.news) { if (!S.flags.tirs) return novelties(); delete S.flags.tirs; dirty = true; return modal(iterNews()); } if (S.flags.news === 'voisins') { delete S.flags.news; dirty = true; return modal(`<h2>${t('n7_t')}</h2><p>${t('n7_d')}</p><div class="gains">${[['gare', 'n7_a'], ['port', 'n7_b'], ['maires', 'n7_c'], ['pop', 'n7_e'], ['map', 'n7_f']].map(([i, k]) => `<span>${ic(i)}${t(k)}</span>`).join('')}</div><div class="acts"><button type="button" class="btn main" data-a="seemayors">${t('n7_go')}</button><button type="button" class="btn soft" data-a="closemodal">${t('ok')}</button></div>`); } if (S.flags.news === 'conseil') { if (S.stage >= 3) S.flags.news = 'voisins'; else delete S.flags.news; dirty = true; return modal(`<h2>${t('n6_t')}</h2><p>${t('n6_d')}</p><div class="gains">${[['research', 'n6_a'], ['fete', 'n6_b'], ['pop', 'n6_c'], ['alert', 'n6_e'], ['jeu', 'n6_f']].map(([i, k]) => `<span>${ic(i)}${t(k)}</span>`).join('')}</div><div class="acts"><button type="button" class="btn main" data-a="seetree">${t('n6_go')}</button><button type="button" class="btn soft" data-a="closemodal">${t('ok')}</button></div>`); } if (S.flags.news === 'marche') { S.flags.news = 'conseil'; dirty = true; return modal(`<h2>${t('n5_t')}</h2><p>${t('n5_d')}</p><div class="gains">${[['credits', 'n5_a'], ['monde', 'n5_b'], ['lithium', 'n5_c'], ['ble', 'n5_e']].map(([i, k]) => `<span>${ic(i)}${t(k)}</span>`).join('')}</div><div class="acts"><button type="button" class="btn main" data-a="seemarket">${t('n5_go')}</button><button type="button" class="btn soft" data-a="closemodal">${t('ok')}</button></div>`); } if (S.flags.news === 'courant') { const n = S.flags.refund || 0; S.flags.news = 'marche'; delete S.flags.refund; dirty = true; return modal(`<h2>${t('n4_t')}</h2><p>${t('n4_d')}</p>${n ? `<div class="gains"><span>${ic('credits')}+${num(n)}</span></div><p>${t('n4_refund')}</p>` : ''}<div class="gains">${[['courant', 'n4_plants'], ['lune', 'n4_night'], ['etoile', 'n4_spec']].map(([i, k]) => `<span>${ic(i)}${t(k)}</span>`).join('')}</div>${S.buildings.some((b) => b.old) ? `<p>${t('n4_old')}</p>` : ''}<div class="acts"><button type="button" class="btn main" data-a="seepower">${t('n4_go')}</button><button type="button" class="btn soft" data-a="closemodal">${t('ok')}</button></div>`); } const old = S.flags.news === 'services'; const full = S.flags.news === 'complet' || !old; delete S.flags.news; dirty = true;
  if (full) return modal(`<h2>${t('news3')}</h2><p>${t('news3_d')}</p><div class="gains">${[['map', 'n3_zones'], ['up', 'n3_lvl'], ['inde', 'n3_pays'], ['site', 'n3_steps']].map(([i, k]) => `<span>${ic(i)}${t(k)}</span>`).join('')}</div><div class="acts"><button type="button" class="btn main" data-a="closemodal">${t('ok')}</button><button type="button" class="btn soft" data-a="tour"><span>${t('tour')}</span></button></div>`);
  modal(`<h2>${t('news')}</h2><p>${t('news_d', { n: Math.ceil(S.relief / 60) })}</p><div class="gains">${SERVICE_KEYS.map((k) => `<span>${ic(k)}${t(`v_${k}`)}</span>`).join('')}</div><button type="button" class="btn main wide" data-a="seenews">${t('x_open')}</button>`); }
async function exportGame() { const text = JSON.stringify(Store.pack(R, device, meta.seen)); let ok = false; try { await navigator.clipboard.writeText(text); ok = true; } catch { /* presse-papiers refusé */ } try { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' })); a.download = `guardians-${new Date().toISOString().slice(0, 10)}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); } catch { /* téléchargement refusé */ } if (ok) toast(t('copied'), 'good'); }
async function importGame(text) { try { const env = JSON.parse(text); const st = Store.open(env); await queueSave(); use(st, { seen: env.seen }); await settleIn(); toast(t('import_ok'), 'good'); } catch (e) { toast(t(e.message === 'version' ? 'newer_import' : 'import_bad'), 'bad'); } }
/** Sur DEV : une copie de la partie officielle remplace la partie d'essai, qui reste dans la copie précédente. */
async function takeOfficial() { const env = await Store.official(keyOf()); if (!env) { toast(t('of_none'), 'bad'); draw(true); return; } let st; try { st = Store.open(env); } catch { toast(t('import_bad'), 'bad'); return; } await queueSave(); await Store.write(keyOf(), env); use(st, { seen: env.seen, sum: env.sum }); await settleIn(); toast(t('of_ok'), 'good'); }
async function restore(kind = 'avant') { const prev = await Store.read(`${keyOf()}:${kind}`); if (!prev) return; try { use(Store.open(prev), { seen: meta.seen, sum: meta.sum }); toast(t('import_ok'), 'good'); dirty = true; await settleIn(); } catch { toast(t('import_bad'), 'bad'); } }

// --- Boucle ---------------------------------------------------------------------------------------------------------
let probe = null; let prevT = 0; let acc = 0; let uiClock = 0; let saveClock = 0; let hiddenAt = 0;
const HOLD = 10; let held = 0; // secondes
function loop(now) {
  requestAnimationFrame(loop); if (document.hidden || !S) return; probe.frame(now); if (prefs.saver && now - prevT < 31) return; const dt = Math.min(0.1, (now - prevT) / 1000 || 0); prevT = now; if (!$('arcade').hidden) return; // un mini-jeu couvre tout : la ville n'est plus dessinée
  held = holding ? held + dt : 0; if (held > HOLD) holding = false; // la copie en ligne ne retient jamais la ville plus longtemps
  const live = R.speed > 0 && !modalOpen && !holding && !behind && !crossing && !updating;
  if (live) { acc += dt * R.speed; let n = 0; while (acc >= 1 && n < 12) { acc -= 1; n += 1; focus(); const at = performance.now(); const ev = E.step(R, 1); probe.step(performance.now() - at); if (ev.length) tell(ev); } if (n) view.sync(); }
  uiClock += dt; if (uiClock >= 0.5) { uiClock = 0; hud(); draw(); drawMaj(); if (ui.place || ui.road) placeBar(); if (live) checkTrial(); checkMoment(); checkFinale(); checkWorld(); } saveClock += dt; if (saveClock > (dirty ? 3 : 15)) { saveClock = 0; queueSave(); }
  if (cloud.state.on && !cloud.state.paused && !cloud.state.busy && !modalOpen && now - cloudAt > 120000) { cloudAt = now; queueSave().then(() => sync([keyOf()].filter((k) => KEYS.includes(k)))).then(settleCloud); }
  if (show) show.tick(dt); if (zones.id) { zones.frame(dt, now, live); view.measure(dt); } else if (!show?.alone) view.frame(dt, now, live || !!show); guide.frame(); tour.frame(now);
}
function onHide() { if (ui.can.awake) stayAwake(); if (document.hidden) { hiddenAt = Date.now(); if (R && view) keepZones(); queueSave().then(() => { if (cloud.state.on && !cloud.state.paused) sync([keyOf()].filter((k) => KEYS.includes(k))).then(settleCloud); }); } else if (hiddenAt) { prevT = performance.now(); const s = (Date.now() - hiddenAt) / 1000; hiddenAt = 0; if (s > 60) pullFirst(4000).then(async (out) => { const mine = out.some((x) => x.did === 'pull' && x.key === keyOf()); if (!mine && R?.speed > 0 && !modalOpen && !frozen) await report(s); await settleCloud(out); }); } }
document.addEventListener('visibilitychange', onHide); addEventListener('pagehide', () => { if (R && view) keepZones(); queueSave(); });
/** Une longue absence dans une grande ville demande plusieurs secondes : calcul par tranches, avec une barre qui avance, rien ne se fige. */
async function since(T, seconds) {
  const run = E.catching(T, seconds); const start = performance.now(); let own = false; const boot = $('loadbar'); behind = true;
  try {
    for (let from = start; ;) {
      const x = run.next(); if (x.done) return x.value; const now = performance.now(); if (now - from < 40) continue;
      if (boot) { $('loadt').textContent = t('away_run'); boot.style.width = `${Math.round(x.value * 100)}%`; } else if (own) $('awaybar').style.width = `${Math.round(x.value * 100)}%`; else if (now - start > 200) { own = true; modal(`<h2>${t('away')}</h2><p>${t('away_run')}</p><i class="bar" role="progressbar" aria-label="${t('away_run')}"><i id="awaybar" style="width:${Math.round(x.value * 100)}%"></i></i>`); }
      await new Promise((ok) => { setTimeout(ok); }); from = performance.now();
    }
  } finally { behind = false; if (own) closeModal(); prevT = performance.now(); }
}
async function report(seconds) {
  while (behind) await new Promise((ok) => { setTimeout(ok, 200); });
  if (R.slot !== 'campagne' || R.speed === 0 || seconds < 60) return; const was = Fr.awaySnap(R); const r = await since(R, seconds); view.sync(); hud(); dirty = true; if (seconds < 300) return;
  const goods = Object.entries(r.stock).filter(([, q]) => q > 0); modal(`<h2>${t('away')}</h2><p>${t('away_t', { n: P.fmtTime(r.seconds) })} ${r.essentialOnly ? t('away_ess') : ''}</p><div class="gains"><span>${ic('credits')}+${num(r.credits)}</span>${r.pr >= 1 ? `<span>${ic('pr')}+${num(r.pr)}</span>` : ''}${goods.map(([k, q]) => `<span>${ic(k)}+${num(q)}</span>`).join('')}</div>${Fr.awayFret(R, was)}${awayPin(R)}${awayGrands(R)}<h3>${t('wh_t')}</h3>${whereBox(R, S === R ? goalOf() : null)}<button type="button" class="btn main wide" data-a="closemodal">${t('ok')}</button>`);
}

const hooks = {
  onRoad: drawRoad, mouse: () => pc.on, onDrop() { if (ui.place) act('place'); },
  onTap(hit) { if (pc.tap(hit)) return; if (ui.road) return toast(t('pen_first'), ''); if (hit.cat) { const r = C.findCat(R); if (r.ok) { dirty = true; play('done', 0.6); view.sync(); hud(); toast(t('cat_found', { n: num(r.cr) }), 'good'); } return; } if (hit.cargo) { if (R.manifests.some((x) => x.id === hit.cargo)) act('cargo', String(hit.cargo)); return; } if (hit.shop) { openPanel({ k: 'shops', at: hit.at }); play('click', 0.3); return; } if (hit.lot) { openPanel({ k: 'lots', at: hit.at }); play('click', 0.3); return; } if (hit.plan) return act('planopen', hit.plan); if (hit.id) select(hit.id); else if (hit.site) { if (ui.panel?.k !== 'site') act('tab', 'site'); } else if (hit.zone >= 0 && R.stage >= 1 && ui.panel?.k !== 'building') act('zone', hit.zone); /* fiche ouverte : ce toucher la ferme seulement */ else { closePanel(); if (hit.land) tellLand(hit.land); } },
  /** Sur un quartier où rien ne se construit : ce que les habitants attendent. */
  heldTag: () => (ui.place ? { cls: view.ghost?.why ? 'held no' : 'held', html: `${ic(view.ghost?.why ? 'close' : 'check')}<b>${t(ui.place.type)}</b>` } : null),
  lotTag: () => (ui.wait ? { ...ui.wait, html: `${ic(JOBS[(ui.wait.kind || Town.lotKind(S, ui.wait.r * N + ui.wait.c)) - 1])}<b>${t(ui.wait.icon === 'route' ? 'lot_road' : 'lot_wait')}</b>${ic(ui.wait.icon)}` } : null),
  /** Prix affiché au milieu de chaque zone que l'on peut acheter. */
  /** Terrain d'ITER : son nom avant l'ouverture du chantier, un cadenas pendant une pose ou un tracé. */
  iterTag(busy) { if (!busy && R.siteFar && (R.prep !== 0 || R.sitePlacement)) return { cls: 'iter far', html: `${ic('route')}<b>${t('it_off')}</b>` }; return busy ? { cls: 'iter no', html: `${ic('lock')}<b>${t('it_no')}</b>` } : R.prep != null ? { cls: 'iter', html: `${ic('site')}<b>${t('it_land')}</b>` } : null; },
  /** Nom de chaque gisement de la ville, avec l'icône de sa matière. Dans une zone à vendre, l'icône seule. */
  lodeTag(kind, own) { const r = kind === 'foret' ? 'bois' : kind; return { cls: `lode l_${kind}${own ? '' : ' out'}`, html: `${ic(r)}${own ? `<b>${t(`r_${r}`)}</b>` : ''}` }; },
  /** Pendant la pose d'une mine : un « + » là où elle tient, ou la raison là où elle ne tient plus. */
  plusTag: (p, far) => (p.spot ? { cls: 'plus', html: '<b>+</b>' } : { cls: `noplus${far ? ' small' : ''}`, html: `${ic(p.why === 'acces' ? 'route' : 'cadenas')}${far ? '' : `<b>${t(p.why === 'acces' ? 'lo_shut' : 'lo_full')}</b>`}` }),
  onPlus: (s) => toSpot(s),
  zoneTag(z) { if (R.stage < 2 && !S.land) return null; const n = C.nextZonePrice(S); return { cls: `zone ${S.credits >= n ? 'can' : ''}`, html: `${ic(P.ROLE[roleOf(S.seed, z)])}<span>${t(`ro_${roleOf(S.seed, z)}`)}<b>${n ? short(n) : t('zone_gift')}</b></span>` }; },
  onSite(c, r) { if (ui.siting) aimSite(Math.max(1, Math.min(N - 8, c)), Math.max(1, Math.min(N - 8, r)), false); },
  planTag: (p) => ({ cls: 'plan', html: `${ic(Land.planIcon(p))}<b>${t('pn_tag')}</b>` }),
  onGhost(c, r) { if (!ui.place) return; ui.place.c = c; ui.place.r = r; aim(); placeBar(); }, fpsCap: () => (prefs.saver ? 30 : 60),
  night: () => ({ normale: 1, claire: 0.5, jour: 0 }[prefs.night] ?? 1), calm: () => prefs.calm, decor: () => prefs.decor,
  tagOf(b) {
    const id = P.iconOf(b); const a = trouble(b); return { cls: a ? a.cls : 'id', html: ic(id) + (a ? `<i>${a.html}</i>` : '') };
  },
  onPulse() { const list = S.buildings.filter((b) => S.flow.b.get(b.id)?.rate > 0.5 && BUILDINGS[b.type].out); if (!list.length) return; const b = list[Math.floor(Math.random() * list.length)]; const r = Object.keys(BUILDINGS[b.type].out)[0]; view.float(b, `${ic(r)}<b>+${num(Math.max(1, S.flow.b.get(b.id).rate / 10))}</b>`); },
};
async function boot() {
  $('loadt').textContent = t('loading');
  try {
    const models = await loadModels((p) => { $('loadbar').style.width = `${Math.round(p * 100)}%`; }); view = cityFirst(createScene($('stage'), models, hooks)); zones = createZones(); ui.quality = view.quality; applyPrefs(); ui.probe = probe = createDevice({ view, get: () => ({ S, ui }), open: () => openPanel({ k: 'build' }), close: closePanel, modal }); ui.live = !!Store.prefs.get('suivi'); probe.follow(ui.live); const get = () => ({ S, ui, modal: modalOpen || (!!offer2 && !offer2.small && !$('maj').hidden) }); tour = createTour({ get, view, say: (x) => toast(x, 'good') }); guide = createGuide({ get, box: $('guide'), tour }); thumb = ui.thumb = makeThumbs(models); pics.get = createSites(); const slot = Store.prefs.get('slot') || 'campagne'; ui.hasTest = !!(await Store.read('test').catch(() => null));
    if (ui.can.google && cloud.state.on) $('loadt').textContent = t('google_find'); const found = await pullFirst(6000); const r = await openSlot(slot === 'campagne' ? placeKey(place) : slot).catch(() => null);
    if (r?.newer) tooNew(); else if (r?.st.flags.old8 && slot === 'campagne') await campaign(); // partie d'avant la version 8 : rangée à part
    else if (r) { use(r.st, { seen: r.env.seen, sum: r.env.sum }); ui.saveText = t('saved', { t: '' }); await report((Date.now() - new Date(r.env.savedAt)) / 1000); if (!modalOpen && R.flags.tuto !== 99) intro(0); if (!modalOpen) offer(); if (!modalOpen) news(); } else { use(C.newGame({ seed: 7 })); S.speed = 1; frozen = true; hello(); }
    $('loading').classList.add('out'); setTimeout(() => $('loading').remove(), 500); prevT = performance.now(); requestAnimationFrame(loop); addEventListener('resize', inset); if (!modalOpen) settleCloud(found.filter((x) => x.did === 'ask')); if (cloud.state.paused && !warned) { warned = true; cloud.prepare(); inform(t('google_toast'), '', [t('google_back'), () => act('g-in')]); }
    if (location.search.includes('debug')) window.game = { report, checkMoment, zones, goPlace3, liftOff, get S() { return S; }, get R() { return R; }, visit, view, act, E, C, ui, hooks, use, loop, tell };
    if ('serviceWorker' in navigator && location.protocol === 'https:' && !/claude/.test(location.hostname)) navigator.serviceWorker.register('sw.js').catch(() => {});
    afterUpdate(); setTimeout(() => checkUpdate(true), 4000); setInterval(() => { if (watch.due()) checkUpdate(true); }, 30000); addEventListener('online', () => checkUpdate(true)); addEventListener('focus', () => checkUpdate(true)); document.addEventListener('visibilitychange', () => { if (!document.hidden) checkUpdate(true); });
  } catch (e) { console.error(e); $('loadt').textContent = t('err_load'); }
}
addEventListener('pointerup', () => { started = true; music.volume(prefs.mus); }, { once: true });
boot();
