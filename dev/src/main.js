// Point d'entrée : relie l'état, la simulation, la scène et l'interface.
import { VERSION, BUILDINGS, TECHS, RES_KEYS, SERVICES, SERVICE_KEYS } from './core/data.js';
import * as C from './core/commands.js';
import * as E from './core/economy.js';
import { suggest, network, linked } from './core/world.js';
import { t, setLang, getLang, num, short, signed } from './core/i18n.js';
import { alerts, currentGoal } from './core/goals.js';
import * as Store from './core/save.js';
import { TRIALS } from './core/trials.js';
import { loadModels, createScene } from './view/scene.js';
import { makeThumbs } from './view/thumbs.js';
import { ic } from './ui/icons.js';
import * as P from './ui/panels.js';
import { createGuide } from './ui/guide.js';
import { music } from './ui/music.js';
import * as Update from './update.js';

const $ = (id) => document.getElementById(id);
const DEFAULTS = { drop: '', hand: true, mus: 70, sfx: 70, vib: true, quality: 'auto', saver: false, calm: false, awake: false };
const prefs = { ...DEFAULTS, lang: (navigator.language || 'fr').toLowerCase().startsWith('fr') ? 'fr' : 'en', ...(Store.prefs.get('prefs') || {}) };
if ('sound' in prefs) { if (!prefs.sound) prefs.sfx = 0; if (!prefs.music) prefs.mus = 0; delete prefs.sound; delete prefs.music; } // anciens interrupteurs
const root = document.documentElement; const alone = () => matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches || navigator.standalone === true;
const ui = { panel: null, cat: 'ville', page: 'bilan', set: 'reglages', can: { vib: !!navigator.vibrate && matchMedia('(pointer: coarse)').matches, full: !!root.requestFullscreen && document.fullscreenEnabled && !alone(), awake: 'wakeLock' in navigator, install: false, update: !/claude/.test(location.hostname) }, full: false, update: { state: 'idle', found: '' }, hint: '', sure: '', prefs, saveText: '', quality: null, place: null, road: null, need: '', drop: prefs.drop, ping: null };
let S = null; let view = null; let thumb = () => ''; let device = Store.deviceId(); let meta = {}; let frozen = false; let dirty = false; let modalOpen = false; let guide = null; let started = false;
setLang(prefs.lang);

// --- Sons et messages ---------------------------------------------------------------------------------------
const audio = {};
const BUZZ = { build: 18, ok: 12, done: [25, 50, 40], error: [30, 40, 30] };
function play(name, v = 0.4) { if (prefs.vib && ui.can.vib && BUZZ[name]) navigator.vibrate(BUZZ[name]); if (!prefs.sfx) return; try { const a = (audio[name] ||= new Audio(`assets/sfx/${name}.mp3`)).cloneNode(); a.volume = Math.min(1, (v * prefs.sfx) / 70); a.play().catch(() => {}); } catch { /* son indisponible */ } }
function toast(text, cls = '', action = null) {
  const el = document.createElement('div'); el.className = `toast ${cls}`; const p = document.createElement('p'); p.textContent = text; el.append(p);
  if (action) { const b = document.createElement('button'); b.className = 'btn soft small'; b.textContent = action[0]; b.onclick = () => { el.remove(); action[1](); }; el.append(b); }
  const box = $('toasts'); while (box.children.length > 2) box.firstChild.remove(); box.append(el); setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 300); }, action ? 7000 : 3800);
}
const fail = (r) => {
  play('error', 0.3); if (r.error !== 'matiere') return toast(r.error === 'place' ? P.whyText(r.why) : P.failText(r), 'bad');
  const f = S.flow.r[r.res]; const gain = f.made - f.used; ui.need = r.res; ui.needAt = performance.now() + 7000; hud(); toast(P.failText(r) + (gain > 0.05 ? ` (${signed(gain, 1)}${t('permin')}, ${t('e_wait', { n: Math.max(1, Math.ceil(r.lack / gain)) })})` : ''), 'bad', [t('show'), () => act('res', r.res)]);
};

// --- Sauvegarde ---------------------------------------------------------------------------------------------
async function save() {
  if (!S || frozen) return; dirty = false; const env = Store.pack(S, device, meta.seen); const r = await Store.write(S.slot, env, meta.sum || null);
  if (r.conflict) { frozen = true; toast(t('tab_conflict'), 'bad'); } else if (r.error) ui.saveText = t('savefail'); else { meta = { seen: env.seen, sum: env.sum }; ui.saveText = t('saved', { t: new Date(env.savedAt).toLocaleTimeString(getLang() === 'fr' ? 'fr-FR' : 'en-GB', { hour: '2-digit', minute: '2-digit' }) }); }
}
let chainSave = Promise.resolve(); const queueSave = () => (chainSave = chainSave.then(save, save));
function use(state, m = {}) {
  S = state; meta = m; frozen = false; S.flow = E.compute(S); C.refreshOrders(S); C.relink(S); if (S.slot === 'campagne') S.flags.tuto ??= S.time > 60 ? 99 : 0; music.era(S.stage); S.flow = E.compute(S); Object.assign(ui, { panel: null, place: null, road: null, sure: '', hint: '', importing: false }); view.setState(S); view.look(1, 7, innerWidth < innerHeight ? 62 : 56); closePanel(); placeBar(); hud(true);
}
async function openSlot(slot) {
  const env = await Store.read(slot); if (!env) return null;
  try { const st = Store.open(env); ui.hasPrev = !!(await Store.read(`${slot}:avant`)); return { st, env }; } catch { const prev = await Store.read(`${slot}:avant`); try { return { st: Store.open(prev), env: prev }; } catch { return null; } }
}

// --- Fiches -------------------------------------------------------------------------------------------------
const wide = () => innerWidth > innerHeight || innerWidth >= 900;
function openPanel(p) { ui.panel = p; ui.sure = ''; ui.importing = false; ui.fore = null; ui.upg = null; ui.promo = null; if (p.k !== 'building') view.select(0); prepare(); $('panel').hidden = false; document.body.classList.add('open'); draw(true); $('pbody').scrollTop = 0; inset(); if (ui.hint) $('pbody').querySelector('.hint')?.scrollIntoView({ block: 'nearest' }); }
function closePanel() { ui.panel = null; ui.hint = ''; $('panel').hidden = true; document.body.classList.remove('open'); view?.select(0); inset(); tabs(); }
function inset() { requestAnimationFrame(() => { if (!view) return; if ($('panel').hidden) { if (!ui.place && !ui.road) return view.inset(0, 0); return wide() ? view.inset(innerHeight < 480 ? -innerWidth * 0.36 : 0, 70) : view.inset(0, 60); } const b = $('panel').getBoundingClientRect(); if (wide()) view.inset(b.width, 0); else view.inset(0, b.height + 60); }); }
function prepare() { // prévisions, calculées à l'ouverture seulement
  const p = ui.panel; if (!p) return;
  if (p.k === 'build') { ui.fore = {}; for (const k of Object.keys(BUILDINGS)) if (BUILDINGS[k].cat === ui.cat && !BUILDINGS[k].fixed) ui.fore[k] = C.forecastBuild(S, k).net; }
  if (p.k === 'building') { const b = C.find(S, p.id); if (!b) return; ui.upg = !E.def(b).homes && b.lvl < 2 ? C.forecastUpgrade(S, b.id) : null; ui.promo = b.type === 'residence' && b.lvl < 2 ? C.forecastPromote(S, b.id) : null; }
}
function panelNow() { const p = ui.panel; if (p.k === 'build') return P.buildPanel(S, ui, thumb); if (p.k === 'settings') return P.settingsPanel(S, ui); if (p.k === 'manage') return P.managePanel(S, ui); if (p.k === 'research') return P.researchPanel(S); if (p.k === 'site') return P.sitePanel(S); if (p.k === 'res') return P.resourcePanel(S, p.r); return P.buildingPanel(S, p.id, ui); }
const last = {}; const put = (id, html) => { if (last[id] !== html) { last[id] = html; $(id).innerHTML = html; } };
let pressing = false; addEventListener('pointerdown', () => { pressing = true; }, true); for (const e of ['pointerup', 'pointercancel']) addEventListener(e, () => setTimeout(() => { pressing = false; }, 60), true);
function draw(force = false) {
  if (!ui.panel || (pressing && !force) || (ui.importing && !force)) return; const v = panelNow(); if (!v) return closePanel();
  put('phead', `${ui.panel.from ? `<button type="button" class="round" data-a="back" aria-label="${t('back')}">${ic('back')}</button>` : ''}<h2>${v.icon ? ic(v.icon) : ''}<span>${v.title}</span>${v.sub ? `<small>${v.sub}</small>` : ''}</h2><button type="button" class="round" data-a="close" aria-label="${t('close')}">${ic('close')}</button>`);
  put('ptabs', v.tabs ? v.tabs.map(([a, k, n]) => `<button type="button" data-a="${a}" data-v="${k}" aria-pressed="${v.tab === k}">${n}</button>`).join('') : ''); $('ptabs').hidden = !v.tabs; put('pbody', v.body); tabs();
}
function tabs() { const k = ui.panel?.k; const cur = k === 'build' ? 'build' : k === 'research' ? 'research' : k === 'site' ? 'site' : k === 'manage' || k === 'res' ? 'manage' : ''; for (const b of $('tabs').children) b.setAttribute('aria-pressed', String(b.dataset.v === cur)); }

// --- Bandeau ------------------------------------------------------------------------------------------------
function hud(force = false) {
  if (!S) return; const A = alerts(S); const n = S.flow.net;
  put('stats', `<button type="button" data-a="open" data-v="bilan" aria-label="${t('credits')}">${ic('credits')}<b>${short(S.credits)}</b></button><button type="button" data-a="open" data-v="bilan" aria-label="${t('net')}"><b class="${n < -0.5 ? 'neg' : 'pos'}">${signed(n)}</b><small>${t('permin')}</small></button><button type="button" data-a="open" data-v="habitants" aria-label="${t('pop')}">${ic('pop')}<b>${num(S.flow.pop)}</b></button><button type="button" id="clock" data-a="drop" data-v="time" aria-label="${t('clock')}">${ic(S.speed ? S.speed > 1 ? 'fast' : 'play' : 'pause')}<small>${S.speed ? `×${S.speed}` : ''}</small></button><button type="button" id="gear" data-a="settings" aria-label="${t('settings')}">${ic('gear')}</button>`);
  const F = S.flow; const need = performance.now() < ui.needAt ? ui.need : ''; const cost = ui.place && !ui.place.id ? BUILDINGS[ui.place.type].mats || {} : {};
  const lack = (r) => r === need || S.stock[r] < (cost[r] || 0) || (S.stock[r] < 1 && F.r[r].demand > F.r[r].made + 0.05);
  const known = RES_KEYS.filter((r) => S.stock[r] >= 1 || F.r[r].made > 0 || F.r[r].demand > 0.05 || r === need);
  const load = SERVICE_KEYS.map((k) => { const v = F.serv[k]; const x = v.need / Math.max(1, v.cap); return { k, v, x, cls: x > 1.001 ? 'neg' : x > 0.85 ? 'mid' : '' }; });
  const drop = ui.place || ui.road || (ui.panel && (!wide() || guide?.on)) ? '' : ui.drop;
  const bubble = (id, inner, label, low) => { const el = $(id); put(id, inner); el.classList.toggle('low', low); el.setAttribute('aria-expanded', String(drop === id)); el.setAttribute('aria-label', label); };
  bubble('res', ic('stock'), t('b_res'), known.some(lack)); $('clock')?.setAttribute('aria-expanded', String(drop === 'time'));
  bubble('serv', `<span class="gauges">${load.map((o) => `<i class="${o.cls} g-${o.k}"><u style="height:${Math.min(100, o.x * 100).toFixed(0)}%"></u></i>`).join('')}</span>`, `${t('services')} : ${load.map((o) => `${t(`v_${o.k}`)} ${num(o.v.need)} / ${num(o.v.cap)}`).join(', ')}`, load.some((o) => o.cls === 'neg'));
  $('drop').hidden = !drop; if (drop) { $('drop').className = `d-${drop}`; put('drop', drop === 'res' ? P.resTable(S, known, lack) : drop === 'serv' ? P.servTable(load) : P.clockMenu(S)); }
  guide?.draw(); const g = S.slot === 'campagne' ? currentGoal(S) : null; const text = S.slot !== 'campagne' ? t(`t_${S.slot.slice(6)}_d`) : g ? t(`g_${g.id}`) : ''; $('goal').hidden = !text || !!ui.place || !!ui.road || !!guide?.on;
  const hint = g && guide && !guide.trail?.id ? guide.hint() : ''; put('goal', text ? `${ic('target')}<span>${text}${hint ? `<small>${hint}</small>` : ''}</span>` : ''); drawPing(A);
  const dot = Object.keys(TECHS).some((k) => C.techState(S, k) === 'prete'); $('tabs').children[2].classList.toggle('dot', dot);
  if (force) { for (const b of $('tabs').children) b.innerHTML = `${ic(b.dataset.v)}<span>${t(b.dataset.v)}</span>`; for (const b of $('camera').children) b.setAttribute('aria-label', t(b.dataset.v === '1' ? 'turnR' : 'turnL')); }
}

/** Bulle d'alerte : une seule à la fois, la plus grave. On attend 3 s pour ne pas clignoter, et un toucher mène au remède. */
const heard = new Map();
function drawPing(A) {
  const now = performance.now(); const list = [...A].sort((a, b) => !!b.big - !!a.big); const ready = Object.keys(TECHS).find((k) => C.techState(S, k) === 'prete'); if (ready) list.push({ id: 'recherche', info: true, x: ready, fix: { open: 'recherche' } });
  for (const k of heard.keys()) if (!list.some((a) => a.id === k)) heard.delete(k); for (const a of list) if (!heard.has(a.id)) heard.set(a.id, { at: now });
  const show = list.filter((a) => now - heard.get(a.id).at > 3000 && !(heard.get(a.id).mute > now)); const a = (guide?.trail?.id && show.find((x) => x.id === guide.trail.id)) || show[0]; ui.ping = a || null; $('ping').hidden = !a || !!ui.place || !!ui.road || !!guide?.on || modalOpen; if ($('ping').hidden) return;
  const h = heard.get(a.id); if (!h.said) { h.said = true; if (!a.info && S.time > 5) play('error', a.big ? 0.3 : 0.15); }
  const step = guide?.trail?.id === a.id ? guide.hint() : ''; $('ping').className = a.big ? 'big' : a.info ? 'info' : '';
  put('ping', `<button type="button" data-a="ping">${ic(a.info ? 'research' : P.ALERT_ICON[a.id] || 'alert')}<span>${a.info ? t('m_recherche', { x: t(a.x) }) : P.alertText(a)}${step ? `<small>${step}</small>` : ''}</span>${show.length > 1 ? `<em>+${show.length - 1}</em>` : ''}</button><button type="button" class="mute" data-a="mute" aria-label="${t('mute')}">${ic('close')}</button>`);
}

// --- Pose d'un bâtiment --------------------------------------------------------------------------------------
function startPlace(type, id = 0) {
  const sick = type === 'parc' && S.buildings.filter((b) => E.def(b).homes).sort((a, b) => E.airAt(E.airOf(S), b) - E.airAt(E.airOf(S), a))[0]; const [c0, r0] = id ? [C.find(S, id).c, C.find(S, id).r] : sick ? [sick.c, sick.r] : [11, 17]; const at = id ? { c: c0, r: r0 } : suggest(S, type, c0, r0); if (!at) return toast(t('no_spot'), 'bad');
  closePanel(); ui.place = { type, id, ...at }; view.look((at.c + 1 - 12) * 2, (at.r + 1 - 12) * 2, Math.min(view.cam.td, 46)); view.setGhost(ui.place); placeBar(); hud(); inset();
}
/** Effet de l'emplacement choisi sur l'air des résidences. */
function airHint(p) {
  const d = BUILDINGS[p.type]; if (d.homes) { const a = E.airAt(E.airOf(S, p), p); return a > 0.05 ? t('air_here', { n: num(a * E.AIR_LOSS * 100) }) : ''; } if (!d.poll) return '';
  const homes = S.buildings.filter((b) => E.def(b).homes); const before = homes.map((b) => E.airAt(E.airOf(S, p.id ? { ...p, type: 'mairie' } : null), b)); const map = E.airOf(S, p); const n = homes.filter((b, i) => Math.abs(E.airAt(map, b) - before[i]) > 0.04).length; return n ? t(d.poll > 0 ? 'air_worse' : 'air_better', { n }) : d.poll > 0 ? t('air_ok') : '';
}
function placeBar() {
  const p = ui.place; $('placebar').hidden = !p && !ui.road; document.body.classList.toggle('placing', !!p || !!ui.road); document.body.classList.toggle('roading', !!ui.road); if (ui.road) return roadBar(); if (!p) return; const d = BUILDINGS[p.type]; const why = view.ghost?.why; const far = !why && !linked(network(S.roads), p.c, p.r); const pay = p.id ? { ok: true } : C.canPay(S, d.cost, d.mats);
  put('placebar', `<div class="pinfo"><b>${t(p.type)}</b><p class="${why || pay.error ? 'neg' : ''}">${why ? P.whyText(why) : pay.error ? P.failText(pay) : [airHint(p), far ? t('place_far') : t('place_hint')].filter(Boolean).join('. ')}</p></div><button type="button" class="btn soft" data-a="noplace">${ic('close')}<span>${t('cancel')}</span></button><button type="button" class="btn main" data-a="place" ${why || pay.error ? 'aria-disabled="true"' : ''}>${ic('check')}<span>${p.id ? t('confirm_move') : `${t('build')} · ${num(d.cost)}`}</span></button>`);
}
// --- Tracé des routes : gratuit, à la main, avec retour arrière --------------------------------------------------
function startRoad(id = 0) { ui.place = null; view.setGhost(null); closePanel(); ui.road = { erase: false }; view.setPen(true); const b = C.find(S, id); if (b) view.lookAt(b, Math.min(view.cam.td, 44)); placeBar(); hud(); inset(); }
function endRoad() { ui.road = null; view.setPen(false); placeBar(); hud(); inset(); }
function roadBar() {
  const far = S.buildings.filter((b) => b.far); const seg = (e, k) => `<button type="button" data-a="pen" data-v="${e}" aria-pressed="${ui.road.erase === !!e}">${ic(e ? 'erase' : 'route')}<span>${t(k)}</span></button>`;
  put('placebar', `<div class="pinfo"><b>${t('road_t')}</b><p>${far.length ? t('road_need', { x: [...new Set(far.map((b) => t(b.type)))].slice(0, 2).join(', ') }) : t('road_hint')}</p></div><div class="seg pens">${seg(0, 'road_draw')}${seg(1, 'road_erase')}</div><button type="button" class="btn soft" data-a="undo" ${S.undo ? '' : 'aria-disabled="true"'}>${ic('undo')}<span>${t('road_undo')}</span></button><button type="button" class="btn main" data-a="endroad">${ic('check')}<span>${t('road_end')}</span></button>`);
}
function drawRoad(cells, first, last) {
  if (!ui.road) return; if (first) ui.road.bad = null; const far = S.buildings.filter((b) => b.far); if (cells.length) { const keep = !first && S.undo?.roads; const r = C.editRoads(S, cells, !ui.road.erase, !!keep); if (r.n) { dirty = true; ui.road.did = true; view.sync(); play('click', 0.25); } else if (r.error) ui.road.bad = r; }
  const cut = S.buildings.filter((b) => b.far && !far.includes(b)); if (cut.length) toast(t('road_cut', { x: t(cut[0].type) }), 'bad', [t('road_undo'), () => act('undo')]);
  const now = far.filter((b) => !b.far); if (now.length) { settle(); play('ok'); toast(t('road_ok', { x: t(now[0].type) }), 'good'); for (const b of now) view.pop(b.id); } if (last) { if (ui.road.bad && !ui.road.did) fail(ui.road.bad); ui.road.did = false; } placeBar(); hud();
}
function endPlace() { ui.place = null; view.setGhost(null); placeBar(); hud(); inset(); }

// --- Évènements de la simulation --------------------------------------------------------------------------------
function tell(ev) {
  for (const e of ev) {
    dirty = true;
    if (e.type === 'jalon') { music.era(S.stage); play('done', 0.6); view.lookSite(44); for (let i = 0; i < 3; i += 1) setTimeout(() => view.float(null, ic('credits')), i * 250); toast(t('m_jalon', { x: t(`s_${e.id}`), n: num(e.credits) }), 'good'); }
    else if (e.type === 'commande') { play('coin'); toast(t('m_commande', { n: num(e.credits) }), 'good'); C.refreshOrders(S); } else if (e.type === 'promotion') { play('ok'); toast(t('m_promotion'), 'good'); } else if (e.type === 'recul') { play('error', 0.25); toast(t('m_recul'), 'bad', [t('show'), () => act('open', 'bilan')]); } else if (e.type === 'provisoire') toast(t('m_provisoire'), alerts(S).some((a) => SERVICES[a.id]) ? 'bad' : '', [t('show'), () => act('open', 'services')]); else if (e.type === 'retour') toast(t('m_retour'), 'good'); else if (e.type === 'veille') toast(t('m_veille', { x: t(e.building) }), 'bad', [t('show'), () => select(e.id)]); else if (e.type === 'redressement') { play('coin'); toast(t('m_redressement', { n: num(e.credits) }), 'good'); } else if (e.type === 'recherche') toast(t('m_recherche', { x: t(e.id) }), '', [t('x_open'), () => act('tab', 'research')]);
  }
}
function checkTrial() { if (S.slot === 'campagne' || S.flags.won) return; if (TRIALS[S.slot.slice(6)].won(S)) { S.flags.won = true; play('done', 0.6); modal(`<h2>${t('won', { n: num(S.time / 60) })}</h2><div class="acts">${`<button type="button" class="btn main" data-a="campaign">${t('back_campaign')}</button>`}<button type="button" class="btn soft" data-a="closemodal">${t('ok')}</button></div>`); } }
function skip() {
  const g = S.slot === 'campagne' ? currentGoal(S) : null; const d = g?.build && BUILDINGS[g.build]; const ready = d ? (s) => !C.canPay(s, d.cost, d.mats).error : undefined;
  if (d && ready(S)) return toast(t('k_now', { x: t(`g_${g.id}`) }), '', [t('show'), () => act('goal')]);
  const r = E.advance(S, ready); const n = num(Math.max(1, r.seconds / 60)); play('click');
  if (r.events.length) { toast(t('k_event', { n })); tell(r.events); } else if (r.reached) toast(t('k_ready', { n, x: t(g.build) }), 'good', [t('show'), () => act('goal')]); else toast(t(S.flow.net > 0 ? 'k_nothing' : 'k_broke'), '', [t('x_open'), () => act('open', S.flow.net > 0 ? 'commandes' : 'bilan')]);
  dirty = true; view.sync(); hud(); draw(); checkTrial();
}
function modal(html) { modalOpen = true; $('modal').hidden = false; $('mbox').innerHTML = html; ($('mbox').querySelector('.hint') || $('mbox').querySelector('button'))?.focus({ preventScroll: true }); }
function closeModal() { modalOpen = false; $('modal').hidden = true; }
/** Ce qui freine un bâtiment, montré à côté de son icône. */
function trouble(b) { if (b.far) return { cls: 'bad', html: ic('route') }; if (b.susp) return { cls: 'bad', html: ic('zzz') }; if (b.paused) return { cls: 'calm', html: ic('pause') }; const f = S.flow?.b.get(b.id); const c = f?.causes[0]; if (!c || c.k === 'demande') return null; if (SERVICES[c.k] && c.v < 0.95) return { cls: 'warn', html: ic(c.k) }; if (c.k === 'travail' && c.v < 0.95) return { cls: 'warn', html: ic(Object.keys(f.jobs)[0]) }; if (c.k === 'intrant' && c.v < 0.6 && f.want > 0.5) return { cls: 'warn', html: ic(c.res) }; return null; }
function settle() { const ev = E.settle(S); if (ev.length) tell([ev[0]]); }
function select(id) { const b = C.find(S, id); if (!b) return; const from = ui.panel && ui.panel.k !== 'building' ? ui.panel : null; if (b.type === 'carriere') S.flags.carriere = true; openPanel({ k: 'building', id, from }); view.select(id); view.lookAt(b); play('click', 0.3); hud(); }

const after = (r, sound = 'ok') => { if (r.error) return fail(r); play(sound); dirty = true; settle(); view.sync(); prepare(); hud(); draw(true); return true; };
function act(a, v, w, el) {
  if (a !== 'demolish' && a !== 'newgame' && a !== 'restore') ui.sure = ''; if (ui.road && !['pen', 'undo', 'endroad', 'roads', 'drop', 'speed', 'turn', 'guide-next', 'guide-skip'].includes(a)) endRoad();
  switch (a) {
    case 'tab': ui.hint = ''; if (ui.panel?.k === v || (v === 'manage' && ui.panel?.k === 'manage')) { closePanel(); break; } openPanel({ k: v }); if (v === 'site') view.lookSite(44); play('click', 0.3); break;
    case 'open': if (v === 'chantier') return act('tab', 'site'); if (v === 'recherche') return act('tab', 'research'); ui.page = v; openPanel({ k: 'manage' }); break;
    case 'settings': if (ui.panel?.k === 'settings' && !v) { closePanel(); break; } ui.set = v || 'reglages'; openPanel({ k: 'settings' }); play('click', 0.3); if (ui.set === 'reglages') checkUpdate(); break; case 'set': ui.set = v; ui.importing = false; draw(true); $('pbody').scrollTop = 0; break;
    case 'close': closePanel(); break; case 'back': { const f = ui.panel.from; openPanel(f); break; }
    case 'cat': ui.cat = v; ui.hint = ''; prepare(); draw(true); $('pbody').scrollTop = 0; break; case 'page': ui.page = v; ui.importing = false; draw(true); $('pbody').scrollTop = 0; break;
    case 'build': startPlace(v); break; case 'move': startPlace(C.find(S, +v).type, +v); break; case 'noplace': endPlace(); break;
    case 'place': { const p = ui.place; if (!p) break; const r = p.id ? C.move(S, p.id, p.c, p.r) : C.build(S, p.type, p.c, p.r); if (r.error) return fail(r); endPlace(); settle(); view.sync(); play('build', 0.35); dirty = true; hud(); const b = p.id ? C.find(S, p.id) : r.b; if (b.far) { startRoad(b.id); break; } if (!p.id && !guide.on) toast(t(p.type), 'good', [t('undo'), () => act('undo')]); break; }
    case 'roads': startRoad(+v || 0); break; case 'endroad': endRoad(); break; case 'pen': ui.road.erase = v === '1'; placeBar(); break; case 'undo': { const u = C.undo(S); if (!u.error) { view.sync(); play('click'); dirty = true; if (ui.road) placeBar(); hud(); } break; }
    case 'guide-next': guide.next(); play('click', 0.3); hud(); break; case 'guide-skip': guide.skip(); hud(); break; case 'guide-ok': guide.ok(); hud(); break; case 'replay': guide.restart(); closePanel(); hud(); break;
    case 'drop': if (ui.panel && !wide()) { closePanel(); ui.drop = v; } else ui.drop = ui.drop === v ? '' : v; prefs.drop = ui.drop === 'time' ? '' : ui.drop; Store.prefs.set('prefs', prefs); play('click', 0.3); hud(); break;
    case 'select': select(+v); break; case 'res': openPanel({ k: 'res', r: v, from: ui.panel && ui.panel.k !== 'res' ? ui.panel : ui.panel?.from }); break;
    case 'upgrade': after(C.upgrade(S, +v)); view.select(+v); break; case 'pause': after(C.setPaused(S, +v, E.running(C.find(S, +v))), 'click'); break; case 'lock': after(C.setLock(S, +v, !C.find(S, +v).lock), 'click'); break;
    case 'promote': { const b = C.find(S, +v); const was = b.lock; b.lock = false; const r = C.promote(S, +v); if (r.error) b.lock = was; after(r); break; }
    case 'demolish': if (ui.sure !== `d${v}`) { ui.sure = `d${v}`; draw(true); break; } C.demolish(S, +v); ui.sure = ''; closePanel(); view.sync(); play('build', 0.3); dirty = true; hud(); break;
    case 'sell': { const r = C.sell(S, v, 10); if (after(r, 'coin')) toast(t('m_sold', { n: num(r.gain) }), 'good'); break; } case 'buy': { const r = C.buy(S, v, 10); if (after(r, 'click')) toast(t('m_bought', { n: num(r.cost) })); break; }
    case 'reserve': after(C.setReserve(S, v, S.reserve[v] + Number(w)), 'click'); break; case 'autosell': after(C.setAutosell(S, v, !S.autosell[v]), 'click'); break; case 'priority': after(C.setPriority(S, v), 'click'); break; case 'order': after(C.acceptOrder(S, +v, !S.orders.find((o) => o.id === +v)?.on), 'click'); break;
    case 'redress': after(C.startRedress(S)); break; case 'advance': after(C.takeAdvance(S), 'coin'); break; case 'learn': { const s = C.techState(S, v); if (s === 'prete') after(C.research(S, v), 'done'); else if (s === 'points') toast(`${num(Math.floor(S.pr))} / ${TECHS[v].pr}`, 'bad'); break; } case 'feed': S.feedSite = !S.feedSite; S.flow = E.compute(S); after({ ok: true }, 'click'); break;
    case 'speed': S.speed = Number(v); if (ui.drop === 'time' && !guide.on) ui.drop = prefs.drop; play('click', 0.3); hud(); break; case 'skip': skip(); break; case 'turn': view.turn(Number(v)); break;
    case 'goal': if (S.slot !== 'campagne' || !currentGoal(S)) return act('open', 'bilan'); if (ui.panel) closePanel(); guide.follow(null); play('click', 0.3); hud(); break;
    case 'ping': if (!ui.ping) break; if (ui.panel) closePanel(); guide.follow(ui.ping); play('click', 0.3); hud(); break; case 'mute': if (ui.ping) heard.get(ui.ping.id).mute = performance.now() + 180000; guide.stop(); play('click', 0.3); hud(); break; case 'tour': closeModal(); guide.restart(); hud(); break;
    case 'mode': after(C.setMode(S, v), 'click'); break; case 'lang': prefs.lang = v; setLang(v); Store.prefs.set('prefs', prefs); hud(true); draw(true); break;
    case 'pref': prefs[v] = !prefs[v]; savePrefs(); play('click'); break; case 'quality': prefs.quality = v; savePrefs(); play('click'); break; case 'resetprefs': Object.assign(prefs, DEFAULTS); savePrefs(); toast(t('resetprefs_ok'), 'good'); break;
    case 'full': (document.fullscreenElement ? document.exitFullscreen() : root.requestFullscreen({ navigationUI: 'hide' })).catch(() => {}); break; case 'install': installer?.prompt(); installer = null; ui.can.install = false; draw(true); break; case 'update': update(); break;
    case 'savenow': dirty = true; queueSave().then(() => { draw(true); if (!frozen) toast(ui.saveText, 'good'); }); play('click'); break;
    case 'export': exportGame(); break; case 'import': ui.importing = true; draw(true); $('paste')?.focus(); break; case 'import-go': importGame($('paste')?.value || ''); break; case 'restore': if (ui.sure !== 'restore') { ui.sure = 'restore'; draw(true); break; } ui.sure = ''; restore(); break;
    case 'trial': change(() => use(TRIALS[v].make())); break; case 'campaign': closeModal(); change(campaign); break;
    case 'newgame': if (ui.sure !== 'new') { ui.sure = 'new'; draw(true); break; } hello(); break; case 'begin': closeModal(); use(C.newGame({ mode: el?.dataset.m || 'normal' })); offer(); queueSave(); break; case 'gift': closeModal(); hud(); break; case 'seenews': closeModal(); act('open', 'services'); break; case 'closemodal': closeModal(); break; default:
  }
}
document.addEventListener('click', (e) => { const el = e.target.closest('[data-a]'); if (!el) return; if (el.getAttribute('aria-disabled') === 'true') { if (el.dataset.a === 'upgrade') fail(C.canUpgrade(S, C.find(S, +el.dataset.v))); else if (el.dataset.a === 'promote') { const b = C.find(S, +el.dataset.v); toast(t(`w_${E.promotionBlock(S, { ...b, lock: false }, S.flow, true) || 'pret'}`), 'bad'); } return; } act(el.dataset.a, el.dataset.v, el.dataset.w, el); });
document.addEventListener('keydown', (e) => { if (/TEXTAREA|INPUT/.test(e.target.tagName)) return; if (e.key === 'Escape') { if (ui.place) endPlace(); else if (ui.road) endRoad(); else if (ui.panel) closePanel(); } else if (e.key === 'Enter' && e.target.matches('tr[data-a]')) act(e.target.dataset.a, e.target.dataset.v); else if (e.code === 'Space' && e.target === document.body && S) { e.preventDefault(); act('speed', S.speed ? 0 : 1); } else if (e.key === 'q' || e.key === 'a') view?.turn(-1); else if (e.key === 'e') view?.turn(1); });

// --- Paramètres ----------------------------------------------------------------------------------------------------
let installer = null; addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); installer = e; ui.can.install = true; draw(); });
let lock = null; async function stayAwake() { try { if (prefs.awake && !document.hidden) lock ||= await navigator.wakeLock.request('screen'); else { await lock?.release(); lock = null; } } catch { lock = null; } if (lock) lock.onrelease = () => { lock = null; }; }
function applyPrefs() { document.body.classList.toggle('calm', prefs.calm); view?.setQuality(prefs.quality); if (ui.can.awake) stayAwake(); }
function savePrefs() { Store.prefs.set('prefs', prefs); applyPrefs(); if (started) music.volume(prefs.mus); draw(true); }
document.addEventListener('input', (e) => { const k = e.target.dataset?.p; if (!k) return; prefs[k] = Number(e.target.value); e.target.style.setProperty('--v', `${prefs[k]}%`); e.target.closest('label').querySelector('output').textContent = prefs[k] ? `${prefs[k]} %` : t('off'); if (k === 'mus') music.volume(prefs.mus); });
document.addEventListener('change', (e) => { if (!e.target.dataset?.p) return; Store.prefs.set('prefs', prefs); if (e.target.dataset.p === 'sfx') play('coin'); });
document.addEventListener('fullscreenchange', () => { ui.full = !!document.fullscreenElement; draw(true); });
/** Regarde si une version plus récente est en ligne. `quiet` : au démarrage, on ne dit rien si tout est à jour. */
async function checkUpdate(quiet = false) {
  if (!ui.can.update) { ui.update = { state: 'preview', found: '' }; return draw(); } if (ui.update.state === 'run') return; if (!quiet) ui.update = { state: 'look', found: '' };
  try { const v = await Update.latest(); ui.update = { state: Update.isNew(v) ? 'new' : 'same', found: v }; } catch { ui.update = { state: 'offline', found: '' }; }
  if (quiet && ui.update.state === 'new') toast(t('up_new', { x: ui.update.found }), 'good', [t('up_go'), () => update()]); draw();
}
async function update() {
  if (ui.update.state === 'run') return; ui.update = { state: 'run', found: '' }; draw(true); dirty = true; await queueSave();
  try { await Update.refresh(); } catch { ui.update = { state: 'offline', found: '' }; toast(t('up_offline'), 'bad'); draw(true); }
}

// --- Parties ------------------------------------------------------------------------------------------------------
async function change(fn) { if (S && !frozen) await queueSave(); await fn(); }
async function campaign() { const r = await openSlot('campagne'); if (r) use(r.st, { seen: r.env.seen, sum: r.env.sum }); else hello(); return r; }
function hello() { modal(`<h2>${t('hello')}</h2><p>${t('hello_d')}</p><div class="modes">${['detente', 'normal', 'expert'].map((m) => `<button type="button" class="card row ${m === 'normal' ? 'hint' : ''}" data-a="begin" data-m="${m}"><span class="ct"><b>${t(m)}</b><small>${t(`mode_d_${m}`)}</small></span>${ic('chevron')}</button>`).join('')}</div>${S && S.slot === 'campagne' && S.time > 0 ? `<button type="button" class="btn soft wide" data-a="closemodal">${t('cancel')}</button>` : ''}`); }
/** Les joueurs de l'ancienne version reçoivent un cadeau. On regarde seulement si leur sauvegarde existe, sans l'ouvrir. */
function offer() {
  let old = false; try { old = localStorage.getItem('gotc_local_save_v1') !== null; } catch { /* stockage indisponible */ } if (!old || S.slot !== 'campagne' || S.flags.gift) return; S.flags.gift = true; const g = { pierre: 40, bois: 30, repas: 30 }; S.credits += 2000; S.pr += 30; const room = Math.max(0, E.storeCap(S) - E.stockTotal(S)); const k = Math.min(1, room / 100); for (const r of Object.keys(g)) S.stock[r] += Math.floor(g[r] * k); S.flow = E.compute(S); dirty = true; play('done', 0.6);
  modal(`<h2>${t('gift')}</h2><p>${t('gift_d')}</p><div class="gains"><span>${ic('credits')}+${num(2000)}</span><span>${ic('pr')}+30</span>${Object.keys(g).map((r) => `<span>${ic(r)}+${Math.floor(g[r] * k)}</span>`).join('')}</div><button type="button" class="btn main wide" data-a="gift">${ic('gift')}<span>${t('gift_ok')}</span></button>`);
}
/** Première ouverture d'une ancienne partie : on présente les services et le délai accordé. */
function news() { if (!S.flags.news) return; const old = S.flags.news === 'services'; delete S.flags.news; dirty = true;
  if (!old) return modal(`<h2>${t('news2')}</h2><p>${t('news2_d')}</p><div class="gains"><span>${ic('entretien')}${t('maintenance')}</span><span>${ic('air')}${t('parc')}</span></div><div class="acts"><button type="button" class="btn main" data-a="tour">${ic('hand')}<span>${t('tour')}</span></button><button type="button" class="btn soft" data-a="closemodal">${t('later_b')}</button></div>`);
  modal(`<h2>${t('news')}</h2><p>${t('news_d', { n: Math.ceil(S.relief / 60) })}</p><div class="gains">${SERVICE_KEYS.map((k) => `<span>${ic(k)}${t(`v_${k}`)}</span>`).join('')}</div><button type="button" class="btn main wide" data-a="seenews">${t('x_open')}</button>`); }
async function exportGame() { const text = JSON.stringify(Store.pack(S, device, meta.seen)); let ok = false; try { await navigator.clipboard.writeText(text); ok = true; } catch { /* presse-papiers refusé */ } try { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' })); a.download = `guardians-${new Date().toISOString().slice(0, 10)}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); } catch { /* téléchargement refusé */ } if (ok) toast(t('copied'), 'good'); }
async function importGame(text) { try { const env = JSON.parse(text); const st = Store.open(env); await queueSave(); use(st, { seen: env.seen }); await queueSave(); toast(t('import_ok'), 'good'); } catch { toast(t('import_bad'), 'bad'); } }
async function restore() { const prev = await Store.read(`${S.slot}:avant`); if (!prev) return; try { use(Store.open(prev), { seen: meta.seen, sum: meta.sum }); toast(t('import_ok'), 'good'); dirty = true; } catch { toast(t('import_bad'), 'bad'); } }

// --- Boucle ---------------------------------------------------------------------------------------------------------
let prevT = 0; let acc = 0; let uiClock = 0; let saveClock = 0; let hiddenAt = 0;
function loop(now) {
  requestAnimationFrame(loop); if (document.hidden || !S) return; if (prefs.saver && now - prevT < 31) return; const dt = Math.min(0.1, (now - prevT) / 1000 || 0); prevT = now; const live = S.speed > 0 && !modalOpen;
  if (live) { acc += dt * S.speed; let n = 0; while (acc >= 1 && n < 6) { acc -= 1; n += 1; const ev = E.step(S, 1); if (ev.length) tell(ev); } if (n) view.sync(); }
  uiClock += dt; if (uiClock >= 0.5) { uiClock = 0; hud(); draw(); if (ui.place || ui.road) placeBar(); if (live) checkTrial(); } saveClock += dt; if (saveClock > (dirty ? 3 : 15)) { saveClock = 0; queueSave(); }
  view.frame(dt, now, live); guide.frame(now);
}
function onHide() { if (ui.can.awake) stayAwake(); if (document.hidden) { hiddenAt = Date.now(); queueSave(); } else if (hiddenAt) { prevT = performance.now(); const s = (Date.now() - hiddenAt) / 1000; hiddenAt = 0; if (s > 60 && S?.speed > 0 && !modalOpen && !frozen) report(s); } }
document.addEventListener('visibilitychange', onHide); addEventListener('pagehide', () => queueSave());
function report(seconds) {
  if (S.slot !== 'campagne' || S.speed === 0 || seconds < 60) return; const r = E.catchUp(S, seconds); view.sync(); hud(); dirty = true; if (seconds < 300) return;
  const goods = Object.entries(r.stock).filter(([, q]) => q > 0); modal(`<h2>${t('away')}</h2><p>${t('away_t', { n: P.fmtTime(r.seconds) })} ${r.essentialOnly ? t('away_ess') : ''}</p><div class="gains"><span>${ic('credits')}+${num(r.credits)}</span>${r.pr >= 1 ? `<span>${ic('pr')}+${num(r.pr)}</span>` : ''}${goods.map(([k, q]) => `<span>${ic(k)}+${num(q)}</span>`).join('')}</div><button type="button" class="btn main wide" data-a="closemodal">${t('ok')}</button>`);
}

const hooks = {
  onRoad: drawRoad,
  onTap(hit) { if (hit.id) select(hit.id); else if (hit.site) { if (ui.panel?.k !== 'site') act('tab', 'site'); } else closePanel(); },
  onGhost(c, r) { if (!ui.place) return; ui.place.c = c; ui.place.r = r; view.setGhost(ui.place); placeBar(); }, fpsCap: () => (prefs.saver ? 30 : 60),
  calm: () => prefs.calm,
  tagOf(b) {
    const id = P.iconOf(b); const a = trouble(b); return { cls: a ? a.cls : 'id', html: ic(id) + (a ? `<i>${a.html}</i>` : '') };
  },
  onPulse() { const list = S.buildings.filter((b) => S.flow.b.get(b.id)?.rate > 0.5 && BUILDINGS[b.type].out); if (!list.length) return; const b = list[Math.floor(Math.random() * list.length)]; const r = Object.keys(BUILDINGS[b.type].out)[0]; view.float(b, `${ic(r)}<b>+${num(Math.max(0.1, S.flow.b.get(b.id).rate / 10), 1)}</b>`); },
};
async function boot() {
  $('loadt').textContent = t('loading');
  try {
    const models = await loadModels((p) => { $('loadbar').style.width = `${Math.round(p * 100)}%`; }); view = createScene($('stage'), models, hooks); ui.quality = view.quality; applyPrefs(); guide = createGuide({ prefs, get: () => ({ S, ui, modal: modalOpen }), view, box: $('guide') }); thumb = makeThumbs(models); const slot = Store.prefs.get('slot') || 'campagne';
    const r = await openSlot(slot).catch(() => null);
    if (r) { use(r.st, { seen: r.env.seen, sum: r.env.sum }); ui.saveText = t('saved', { t: '' }); report((Date.now() - new Date(r.env.savedAt)) / 1000); if (!modalOpen) offer(); if (!modalOpen) news(); } else { use(C.newGame({ seed: 7 })); S.speed = 1; frozen = true; hello(); }
    $('loading').classList.add('out'); setTimeout(() => $('loading').remove(), 500); prevT = performance.now(); requestAnimationFrame(loop); addEventListener('resize', inset);
    if (location.search.includes('debug')) window.game = { get S() { return S; }, view, act, E, C, ui, hooks, use, loop };
    if ('serviceWorker' in navigator && location.protocol === 'https:' && !/claude/.test(location.hostname)) navigator.serviceWorker.register('sw.js').catch(() => {});
    if (location.search.includes('maj')) { history.replaceState(null, '', location.pathname); toast(t('up_done', { x: VERSION }), 'good'); } else setTimeout(() => checkUpdate(true), 4000);
  } catch (e) { console.error(e); $('loadt').textContent = t('err_load'); }
}
addEventListener('pointerup', () => { started = true; music.volume(prefs.mus); }, { once: true });
boot();
