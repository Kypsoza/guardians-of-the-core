// Point d'entrée du jeu de production : boucle de simulation, rendu PixiJS, interface DOM
// (HUD, feuilles d'actions, modes de placement et de route), son, sauvegarde et tutoriel.

import { onAuthChange, signIn, signUp, signOut } from './auth.js';
import { loadGame, saveGame } from './save.js';
import { RES, BUILDINGS, BUILD_MENU, VEHICLES, BELTS, STAGES, DEPOSITS } from './game/data.js';
import { createGame, hydrate } from './game/world.js';
import * as G from './game/sim.js';
import { loadAssets, createRenderer } from './game/render.js';
import * as sfx from './game/audio.js';
import { createTutorial, tutorialDone } from './game/tutorial.js';
import { CAST, CHAPTERS, avatarHtml, partnerHtml, PARTNER_CAST } from './game/story.js';
import * as M from './game/meta.js';

const $ = (id) => document.getElementById(id);
const esc = (v) => String(v).replace(/[&<>"']/g, (ch) => `&#${ch.charCodeAt(0)};`);

let S = createGame();
const ui = { mode: null, routeFrom: null, routeRes: null, routeMode: 'vehicle', routeTier: 1, roadErase: false, selected: null, tile: null, lot: null, sheet: null };
let renderer;
let tutorial;
let connected = false;

// --- Formatage ---------------------------------------------------------------------------

function fmt(n) {
  const a = Math.abs(n);
  const d = (v, k) => v.toLocaleString('fr-FR', { maximumFractionDigits: k });
  if (a >= 1e6) return `${d(n / 1e6, 2)} M`;
  if (a >= 1e4) return `${d(n / 1e3, 1)} k`;
  return Math.floor(n).toLocaleString('fr-FR');
}
const fmt1 = (n) => n.toLocaleString('fr-FR', { maximumFractionDigits: 1 });
const ic = (res) => `<img class="ic" src="assets/v2/i_${RES[res].icon}.webp" alt="" />`;
const credits = (n) => `<span class="cost"><img src="assets/v2/i_credits.webp" alt="" />${fmt(n)}</span>`;
const spriteOf = (b) => (b.type === 'tokamak' ? STAGES[Math.min(S.stage, 3)].sprite : BUILDINGS[b.type].sprite);
const imgOf = (name) => `assets/v2/${name}.webp`;
const duration = (s) => (s >= 3600 ? `${Math.floor(s / 3600)} h ${Math.floor((s % 3600) / 60)} min` : s >= 60 ? `${Math.floor(s / 60)} min` : `${Math.floor(s)} s`);

// --- Toasts et événements de la simulation ------------------------------------------------------

function toast(text, good = false) {
  const el = document.createElement('div');
  el.className = `toast${good ? ' good' : ''}`;
  el.textContent = text;
  $('toasts').prepend(el);
  while ($('toasts').children.length > 3) $('toasts').lastChild.remove();
  setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 400); }, 3200);
}

G.bus.addEventListener('toast', (e) => toast(e.detail));
G.bus.addEventListener('sfx', (e) => sfx.play(e.detail));
G.bus.addEventListener('stage', (e) => {
  const { stage, name, unlock, reward } = e.detail;
  sfx.play('done', 0.8);
  showModal(`
    <img src="${imgOf(STAGES[Math.min(stage, 4) - 1].sprite)}" alt="" />
    <h2>${stage >= STAGES.length ? 'Premier plasma !' : `Étape terminée : ${esc(name)}`}</h2>
    <p class="big">+${fmt(reward)}</p>
    <p>${esc(unlock)}</p>
    ${stage >= STAGES.length
    ? `<p class="muted">Lance le réacteur suivant, DEMO : nouvelle carte, et tu gagnes ${G.prestigePoints(S)} point(s) de Savoir de fusion (+15 % de production et de prix chacun).</p>
       <div class="row" style="justify-content:center"><button class="primary" data-act="prestige-go">Lancer DEMO</button></div>`
    : '<div class="row" style="justify-content:center"><button class="primary" data-act="modal-close">Continuer</button></div>'}`);
  persist();
});
G.bus.addEventListener('incident', (e) => toast(`${e.detail.name} : ${e.detail.desc}`));

// --- HUD ---------------------------------------------------------------------------------

function setText(id, text) { const el = $(id); if (el.textContent !== text) el.textContent = text; }

// Barre des ressources : ce que demande l'étape en cours du tokamak (livré / besoin, stock au Siège).
let resKey = '';
function updateResbar() {
  const st = STAGES[S.stage];
  const items = st ? Object.entries(st.need).map(([k, n]) => {
    const given = Math.min(n, S.stageGiven[k] || 0);
    const stock = Math.floor(S.stock[k] || 0);
    const state = given >= n ? 'done' : stock >= 1 ? 'ok' : 'miss';
    return { k, n, given, stock, state };
  }) : [];
  const key = JSON.stringify(items);
  if (key === resKey) return;
  resKey = key;
  $('resbar').innerHTML = items.map((it) => `<button type="button" class="res ${it.state}" data-res="${it.k}" title="${esc(RES[it.k].name)}">
    <img src="assets/v2/i_${RES[it.k].icon}.webp" alt="" /><span><b>${fmt(it.given)}<small>/${fmt(it.n)}</small></b><small>${it.state === 'done' ? 'livré' : `stock ${fmt(it.stock)}`}</small></span></button>`).join('')
    + `<button type="button" class="res more" data-open-stock aria-label="Tout le stock">+</button>`;
}

function updateHud() {
  M.ensureMeta(S);
  metaBadges();
  setText('v-credits', fmt(S.credits));
  setText('v-budget', `+${fmt1(G.budget(S))}/s`);
  const pw = G.power(S);
  setText('v-power', `${fmt(pw.demand)} / ${fmt(pw.supply)} kW`);
  $('pill-power').classList.toggle('warn', pw.ratio < 1);
  const st = STAGES[S.stage];
  if (st) {
    const total = Object.values(st.need).reduce((a, b) => a + b, 0);
    const got = Object.entries(st.need).reduce((a, [k, n]) => a + Math.min(n, S.stageGiven[k] || 0), 0);
    $('q-tok-ring').style.setProperty('--p', Math.round((100 * got) / total));
  }
  updateResbar();
  const inc = S.incident;
  $('incident').hidden = !inc;
  if (inc) setText('incident', `${inc.name} : ${inc.desc} (${Math.ceil(inc.left)} s)`);
  $('modebar').hidden = !ui.mode;
  if (ui.mode === 'road') setText('mode-text', ui.roadErase ? 'Touche une route pour l’effacer' : `Touche ou glisse sur l’herbe pour poser une route (${G.ROAD_COST} crédits la case)`);
  $('mode-erase').hidden = ui.mode !== 'road';
  $('mode-erase').textContent = ui.roadErase ? 'Poser' : 'Effacer';
  updateQuests();
  updateObjective();
  updateStory();
  const ready = S.contracts.filter((k) => S.stock[k.res] >= k.qty).length;
  $('badge-contracts').hidden = !ready; setText('badge-contracts', String(ready));
  $('qb-contracts').hidden = !ready; setText('qb-contracts', String(ready));
  $('objective').hidden = !!ui.objHidden || !!ui.mode || !!ui.sheet;
  for (const [id, kind] of [['btn-siege', 'siege'], ['btn-contracts', 'contracts'], ['btn-tok', 'tokamak'], ['btn-menu', 'menu']]) $(id).classList.toggle('on', ui.sheet?.kind === kind);
  $('btn-build').classList.toggle('on', ui.mode === 'road');
  if (ui.mode === 'route') {
    const from = G.byId(S, ui.routeFrom);
    setText('mode-text', `Où envoyer : ${RES[ui.routeRes].name.toLowerCase()}${from ? ` (depuis ${BUILDINGS[from.type].name.toLowerCase()})` : ''} ? Touche une bulle « Ici ».`);
  }
  $('bottom').hidden = !!ui.mode;
}

// --- Feuilles d'actions ------------------------------------------------------------------------

function openSheet(sheet) { ui.sheet = sheet; renderSheet(true); sfx.play('click', 0.3); }
function toggleSheet(kind) { if (ui.sheet?.kind === kind) closeSheet(); else openSheet({ kind }); }
function closeSheet() { document.body.classList.remove('sheet-open'); ui.confirmReset = false; ui.sheet = null; ui.selected = null; ui.tile = null; ui.lot = null; $('sheet').hidden = true; }

let lastSheetHtml = '';
let sheetPointer = false;
function renderSheet(force = false) {
  if (!ui.sheet) { $('sheet').hidden = true; return; }
  if (sheetPointer && !force) return;
  if (!force && ui.sheet.kind === 'menu') return; // le menu ne bouge pas tout seul
  const html = sheetHtml(ui.sheet);
  if (html == null) { closeSheet(); return; }
  $('sheet').hidden = false; document.body.classList.add('sheet-open');
  if (force || html !== lastSheetHtml) { $('sheet-body').innerHTML = html; lastSheetHtml = html; }
  if (force) $('sheet-body').scrollTop = 0;
}

function sheetHtml(sh) {
  switch (sh.kind) {
    case 'lot': return lotSheet(sh.c, sh.r);
    case 'building': { const b = G.byId(S, sh.id); return b ? buildingSheet(b) : null; }
    case 'siege': return siegeSheet();
    case 'contracts': return contractsSheet();
    case 'tokamak': return tokamakSheet();
    case 'power': return powerSheet();
    case 'tile': return tileSheet(sh.c, sh.r);
    case 'menu': return menuSheet();
    case 'chain': return chainSheet(sh.res);
    case 'stars': return starsSheet();
    case 'daily': return dailySheet();
    case 'managers': return managersSheet();
    default: return null;
  }
}

function lotSheet(c, r) {
  const sug = ui.suggest;
  const cards = BUILD_MENU.filter((type) => BUILDINGS[type].kind !== 'collector' && G.buildable(S, type)).sort((a, b) => (b === sug) - (a === sug)).map((type) => {
    const d = BUILDINGS[type];
    const cost = G.buildCost(S, type);
    const locked = !G.buildable(S, type);
    return `<button class="card${type === sug ? ' suggest' : ''}" data-act="build-lot" data-type="${type}" ${locked || S.credits < cost ? 'disabled' : ''}>
      <img src="${imgOf(d.sprite)}" alt="" />
      <b>${esc(d.name)}</b>
      ${locked ? `<span class="lock">Étape ${d.stage + 1} du tokamak</span>` : credits(cost)}
      <small>${esc(d.desc)}</small></button>`;
  }).join('');
  const q = QUESTS[S.quest ?? 0];
  return `<h2>Parcelle libre</h2><p class="muted">Choisis ce que tu construis ici. D'autres bâtiments se débloquent avec les quêtes. Les mines, carrières et pompes se posent sur les gisements.</p>${cards ? `<div class="grid">${cards}</div>` : `<p class="alert">Rien à construire ici pour l'instant. Quête en cours : ${esc(q?.text || '')}</p>`}`;
}

function stockLine(obj) {
  const keys = Object.keys(obj).filter((k) => obj[k] >= 1);
  return keys.length ? keys.map((k) => `${ic(k)} ${fmt(obj[k])}`).join(' &nbsp; ') : '<span class="muted">vide</span>';
}

function transportChoices() {
  const opts = [];
  for (const v of VEHICLES) if (v.stage <= S.stage) opts.push({ mode: 'vehicle', tier: v.tier, name: v.name, cost: v.cost, unit: '' });
  for (const b of BELTS) if (b.stage <= S.stage) opts.push({ mode: 'belt', tier: b.tier, name: b.name, cost: b.tileCost, unit: '/case' });
  return opts;
}
// Bloc « Envoyer » : choix du transport (puces) puis un gros bouton par ressource.
function sendHtml(resList) {
  const opts = transportChoices();
  const cur = ui.send && opts.some((o) => o.mode === ui.send.mode && o.tier === ui.send.tier) ? ui.send : { mode: 'vehicle', tier: 1 };
  const chips = opts.length > 1 ? `<div class="chips">${opts.map((o) => `<button class="chip ${o.mode === cur.mode && o.tier === cur.tier ? 'on' : ''}" data-act="send-opt" data-mode="${o.mode}" data-tier="${o.tier}">${esc(o.name)} ${o.cost ? `${credits(o.cost)}${o.unit}` : '<small>gratuit</small>'}</button>`).join('')}</div>` : '';
  return `${chips}<div class="sends">${resList.map((res) => `<button class="primary send" data-act="route-start" data-res="${res}" data-mode="${cur.mode}" data-tier="${cur.tier}">Envoyer ${ic(res)} ${esc(RES[res].name.toLowerCase())} →</button>`).join('')}</div>`;
}

function routesHtml(b) {
  const list = S.routes.filter((rt) => rt.from === b.id);
  const rows = list.map((rt) => {
    const to = G.byId(S, rt.to);
    const tierName = (rt.mode === 'belt' ? BELTS : VEHICLES)[rt.tier - 1].name;
    const up = G.upgradeCost(S, rt);
    const more = rt.mode === 'vehicle' ? G.extraVehicleCost(rt) : null;
    return `<div class="item">${ic(rt.res)}<div><b>Envoie vers ${esc(BUILDINGS[to.type].name)}</b>
      <div class="sub">${esc(tierName)}${rt.mode === 'vehicle' ? ` × ${rt.count}` : ` (${rt.path.length} cases)`} · ${fmt1(G.routeRate(S, rt))}/s max · flèches orange sur la carte${rt.mode === 'vehicle' && !rt.path ? ' · <b style="color:#c2361c">aucune route ne relie</b>' : ''}</div></div>
      <div class="row">
        ${up != null ? `<button class="secondary small" data-act="route-up" data-id="${rt.id}" ${S.credits < up ? 'disabled' : ''}>Améliorer ${credits(up)}</button>` : ''}
        ${more != null ? `<button class="ghost small" data-act="route-add" data-id="${rt.id}" ${S.credits < more ? 'disabled' : ''}>+1 véhicule ${credits(more)}</button>` : ''}
        <button class="danger small" data-act="route-del" data-id="${rt.id}" aria-label="Supprimer la route">✕</button>
      </div></div>`;
  }).join('');
  const incoming = S.routes.filter((rt) => rt.to === b.id).map((rt) => { const f = G.byId(S, rt.from); return f ? `<div class="item in">${ic(rt.res)}<div><b>Reçoit de ${esc(BUILDINGS[f.type].name)}</b><div class="sub">${fmt1(G.routeRate(S, rt))}/s max · flèches bleues sur la carte</div></div><span></span></div>` : ''; }).join('');
  return `<h3>Livraisons</h3>${rows ? `<div class="list">${rows}</div>` : '<p class="alert">Aucune livraison : la production s’entasse sur place. Utilise « Envoyer » ci-dessous.</p>'}${incoming ? `<div class="list">${incoming}</div>` : ''}`;
}

function newRouteHtml(b) {
  const outs = G.outputsOf(S, b);
  if (!outs.length) return '';
  return `<h3>Nouvelle livraison</h3><p class="muted">Touche « Envoyer », puis la bulle « Ici » au-dessus de la destination. Les véhicules roulent sur les routes, les convoyeurs passent sur l’herbe.</p>${sendHtml(outs)}`;
}

function buildingSheet(b) {
  const d = BUILDINGS[b.type];
  if (d.kind === 'hq') return siegeSheet();
  if (d.kind === 'tokamak') return tokamakSheet();
  const lvlCost = G.levelCost(b);
  const canLevel = d.kind !== 'storage';
  let body = '';
  if (d.kind === 'collector') {
    const rate = G.collectorRate(S, b);
    body = `<div class="kv"><span>Production</span><span>${ic(b.dep)} ${fmt1(rate * 60)} / min</span>
      <span>Stock sur place</span><span>${fmt(b.outb[b.dep] || 0)} / ${G.outCap(b)}</span>
      <span>Niveau suivant</span><span>${fmt1(rate * 1.5 * 60)} / min</span></div>`;
  } else if (d.kind === 'factory') {
    const rec = d.recipe;
    const pw = G.power(S);
    const speed = G.factorySpeed(S, b, pw.ratio);
    body = `<div class="recipe">${Object.entries(rec.in).map(([k, n]) => `${n} ${ic(k)}`).join(' + ')} → ${Object.entries(rec.out).map(([k, n]) => `${n} ${ic(k)}`).join(' + ')} <span class="muted" style="margin:0">en ${fmt1(rec.time / speed)} s</span></div>
      <div class="bar"><i style="width:${Math.round(b.prog * 100)}%"></i></div>
      <div class="kv"><span>Entrées</span><span>${Object.keys(rec.in).map((k) => `${ic(k)} ${fmt(b.inb[k] || 0)}/${G.inCap(b, k)}`).join(' ')}</span>
      <span>Sorties</span><span>${stockLine(b.outb)}</span>
      <span>Énergie</span><span>${fmt1(d.power * (1 + 0.25 * (b.lvl - 1)))} kW${pw.ratio < 1 ? ' (manque d’énergie)' : ''}</span></div>
      ${S.routes.some((rt) => rt.to === b.id) ? '' : '<p class="muted">Aucune liaison n’apporte de matière ici : ouvre une mine ou le Siège et crée une liaison vers cette usine.</p>'}`;
  } else if (d.kind === 'power') {
    body = `<div class="kv"><span>Production</span><span>${fmt1(d.power * b.lvl)} kW</span></div>`;
  } else if (d.kind === 'storage') {
    body = `<div class="kv"><span>Capacité du Siège</span><span>${G.stockCap(S)} par ressource</span></div>`;
  }
  return `<div class="head"><img src="${imgOf(d.sprite)}" alt="" /><div><h2>${esc(d.name)}${canLevel ? ` · Nv ${b.lvl}` : ''}</h2><p class="muted">${esc(d.desc)}${b.dep ? ` Gisement : ${esc(RES[b.dep].name)}.` : ''}</p></div></div>
    ${b.busy ? `<div class="work"><b>${b.busy.kind === 'build' ? 'Construction' : `Amélioration vers le niveau ${b.lvl + 1}`}</b><span>${Math.ceil(b.busy.left)} s</span>
      <div class="bar"><i style="width:${Math.round(100 * (1 - b.busy.left / b.busy.total))}%"></i></div>
      <div class="row"><button class="secondary small" data-act="speed" data-id="${b.id}" ${S.credits < G.speedUpCost(b) ? 'disabled' : ''}>Accélérer ${credits(G.speedUpCost(b))}</button>
      <button class="secondary small" data-act="speed-star" data-id="${b.id}" ${S.stars < 1 ? 'disabled' : ''}>Terminer ${star(1)}</button></div></div>` : ''}
    ${(d.kind === 'collector' || d.kind === 'factory') && !G.hasAccess(S, b) ? '<p class="alert">Pas de route devant ce bâtiment : les véhicules ne peuvent pas venir. Touche « Routes » en bas et relie-le au réseau.</p>' : ''}
    ${body}
    <div class="row">
      ${b.busy ? '' : canLevel ? (b.lvl < G.MAX_LVL ? `<button class="primary small" data-act="level" data-id="${b.id}" ${S.credits < lvlCost ? 'disabled' : ''}>Améliorer ${credits(lvlCost)} <span class="dur">${duration(G.upgradeTime(b))}</span></button>` : '<span class="lock">Niveau maximum</span>') : ''}
      <button class="ghost small" data-act="demolish" data-id="${b.id}">Démolir</button>
    </div>
    ${['collector', 'factory', 'power'].includes(d.kind) ? managerSlot(b) : ''}
    ${d.kind === 'collector' || d.kind === 'factory' ? routesHtml(b) + newRouteHtml(b) : ''}`;
}

function siegeSheet() {
  const siege = S.buildings.find((x) => x.type === 'siege');
  ui.selected = siege.id;
  const cap = G.stockCap(S);
  const rows = Object.keys(RES).filter((k) => S.stock[k] >= 1 || ['fer', 'acier', 'beton'].includes(k)).map((k) => `
    <div class="item">${ic(k)}<div><b>${esc(RES[k].name)}</b><div class="sub">${fmt(S.stock[k])} / ${cap} · ${fmt1(G.sellPrice(S, k))} crédits l'unité</div></div>
      <div class="row">
        <label class="toggle"><input type="checkbox" data-act="autosell" data-res="${k}" ${S.autoSell[k] ? 'checked' : ''} />auto</label>
        <button class="secondary small" data-act="sell" data-res="${k}" ${S.stock[k] < 1 ? 'disabled' : ''}>Vendre</button>
      </div></div>`).join('');
  return `<div class="head"><img src="${imgOf('u_bureau')}" alt="" /><div><h2>Siège du projet</h2><p class="muted">Le stock central. Ce qui arrive ici se vend au marché ou part vers les usines et le tokamak. « auto » vend ce qui dépasse la capacité.</p></div></div>
    <h3>Stock et marché</h3><div class="list">${rows}</div>
    ${routesHtml(siege)}
    <h3>Nouvelle liaison depuis le stock</h3><p class="muted">Pour alimenter une usine ou le tokamak avec ce qui est stocké ici.</p>
    ${(() => { const l = Object.keys(RES).filter((k) => S.stock[k] >= 1); return l.length ? sendHtml(l) : '<p class="muted">Stock vide.</p>'; })()}`;
}

function contractsSheet() {
  const contracts = S.contracts.map((k) => `
    <div class="item">${partnerHtml(k.partner)}<div><b>${esc(PARTNER_CAST[k.partner]?.name || '')} (${esc(k.partner)})</b><div>${k.qty} × ${ic(k.res)} ${esc(RES[k.res].name.toLowerCase())}</div><div class="sub">Récompense ${fmt(k.reward)} crédits · ${duration(k.time)}</div></div>
      <button class="primary small" data-act="contract" data-id="${k.id}" ${S.stock[k.res] < k.qty ? 'disabled' : ''}>Livrer</button></div>`).join('');
  return `<h2>Contrats des membres d'ITER</h2><p class="muted">Les 7 membres d'ITER commandent des ressources. Livre depuis le stock du Siège avant la fin du temps pour gagner une prime.</p>
    ${contracts ? `<div class="list">${contracts}</div>` : '<p class="muted">Les partenaires préparent de nouvelles commandes…</p>'}`;
}

function tokamakSheet() {
  const tok = S.buildings.find((x) => x.type === 'tokamak');
  ui.selected = tok.id;
  const st = STAGES[S.stage];
  if (!st) {
    return `<div class="head"><img src="${imgOf('k_4_complet')}" alt="" /><div><h2>Premier plasma atteint</h2><p class="muted">ITER fonctionne. Lance DEMO pour recommencer sur une nouvelle carte avec ton Savoir de fusion.</p></div></div>
      <button class="primary" data-act="prestige-go">Lancer DEMO (+${G.prestigePoints(S)} Savoir)</button>`;
  }
  const needs = Object.entries(st.need).map(([k, n]) => {
    const got = Math.min(n, S.stageGiven[k] || 0);
    return `<div class="need">${ic(k)}<div><div>${esc(RES[k].name)} : ${fmt(got)} / ${n} <span class="muted">(stock ${fmt(S.stock[k])})</span></div><div class="bar"><i style="width:${(100 * got) / n}%"></i></div></div>${got < n ? `<button class="ghost small" data-act="chain" data-res="${k}">Comment ?</button>` : '<span>✓</span>'}</div>`;
  }).join('');
  const canFeed = Object.entries(st.need).some(([k, n]) => S.stock[k] >= 1 && (S.stageGiven[k] || 0) < n);
  return `<div class="head"><img src="${imgOf(st.sprite)}" alt="" /><div><h2>Tokamak · ${esc(st.name)}</h2><p class="muted">Étape ${S.stage + 1} sur ${STAGES.length}. Récompense ${fmt(st.reward * G.mult(S))} crédits. ${esc(st.unlock)}</p></div></div>
    <div class="list">${needs}</div>
    <div class="row"><label class="toggle"><input type="checkbox" data-act="autofeed" ${S.autoFeed !== false ? 'checked' : ''} />Livraison automatique depuis le stock du Siège</label>
      ${S.autoFeed === false ? `<button class="primary small" data-act="feed" ${canFeed ? '' : 'disabled'}>Livrer maintenant</button>` : ''}</div>
    <p class="muted">Touche « Comment ? » à côté d'une ressource pour voir ce qu'il faut construire.</p>`;
}

function powerSheet() {
  const pw = G.power(S);
  return `<h2>Énergie</h2><p class="muted">Le Siège fournit 10 kW. Les usines consomment de l'énergie : s'il en manque, elles ralentissent toutes. Construis des fermes solaires et améliore-les.</p>
    <div class="kv"><span>Production</span><span>${fmt1(pw.supply)} kW</span><span>Consommation</span><span>${fmt1(pw.demand)} kW</span><span>Vitesse des usines</span><span>${Math.round(pw.ratio * 100)} %</span></div>
    <p class="muted">Les fermes solaires se construisent sur une parcelle libre (bulle « + Parcelle »).</p>`;
}

function tileSheet(c, r) {
  const t = G.tileAt(S, c, r);
  if (!t) return null;
  if (!S.zones[t.zone]) {
    const cost = G.zoneCost(S);
    const names = ['', 'nord', 'est', 'sud', 'ouest'];
    const deps = [...new Set(S.tiles.filter((x) => x.zone === t.zone && x.dep && x.dep !== 'eau').map((x) => x.dep))];
    return `<div class="head"><img src="${imgOf('t_verrou')}" alt="" /><div><h2>Zone ${names[t.zone]}</h2><p class="muted">Terrain du domaine de Cadarache à acquérir.</p></div></div>
      <div class="recipe">Gisements : ${deps.map((k) => `${ic(k)} ${esc(RES[k].name)}`).join(', ') || 'aucun'}</div>
      <button class="primary small" data-act="zone" data-zone="${t.zone}" ${S.credits < cost ? 'disabled' : ''}>Acheter ${credits(cost)}</button>`;
  }
  if (t.t === 'foret') {
    return `<div class="head"><img src="${imgOf('t_foret')}" alt="" /><div><h2>Forêt de Cadarache</h2><p class="muted">Défriche pour libérer la case.</p></div></div>
      <button class="primary small" data-act="clear" data-c="${c}" data-r="${r}" ${S.credits < 50 ? 'disabled' : ''}>Défricher ${credits(50)}</button>`;
  }
  if (t.dep) {
    const type = DEPOSITS[t.dep].collector;
    const d = BUILDINGS[type];
    const cost = G.buildCost(S, type);
    const ok = G.buildable(S, type);
    return `<div class="head"><img src="${imgOf(t.t === 'eau' ? 't_eau' : DEPOSITS[t.dep].sprite)}" alt="" /><div><h2>Gisement : ${esc(RES[t.dep].name)}</h2><p class="muted">Pose ici : ${esc(d.name)}.</p></div></div>
      ${ok ? `<button class="primary small" data-act="build-here" data-type="${type}" data-c="${c}" data-r="${r}" ${S.credits < cost ? 'disabled' : ''}>Construire ${esc(d.name)} ${credits(cost)}</button>` : `<span class="lock">Se débloque avec les quêtes</span>`}`;
  }
  return null;
}

function dayNightOn() { try { return localStorage.getItem('gotc_daynight') !== '0'; } catch { return true; } }

function menuSheet() {
  const canPrestige = S.stage >= 2 || S.phase === 'won';
  return `<h2>Menu</h2>
    <div class="kv"><span>Cycle</span><span>${S.meta.cycle}</span><span>Savoir de fusion</span><span>${S.meta.points} (+${Math.round(S.meta.points * 15)} %)</span><span>Crédits gagnés ce cycle</span><span>${fmt(S.earned)}</span><span>Temps de jeu</span><span>${duration(S.time)}</span></div>
    <div class="list">
      <button class="ghost small" data-act="save">Sauvegarder maintenant</button>
      <button class="ghost small" data-act="${connected ? 'signout' : 'auth'}">${connected ? 'Se déconnecter' : 'Compte et sauvegarde cloud'}</button>
      <button class="ghost small" data-act="mute">${sfx.isMuted() ? 'Activer le son' : 'Couper tout le son'}</button>
    </div>
    <h3>Réglages</h3>
    <div class="settings">
      <label>🎵 Musique <input type="range" min="0" max="100" step="5" data-vol="music" value="${Math.round(sfx.volumes().music * 100)}" /></label>
      <label>🔊 Bruitages <input type="range" min="0" max="100" step="5" data-vol="sfx" value="${Math.round(sfx.volumes().sfx * 100)}" /></label>
      <label class="check"><input type="checkbox" data-act="daynight" ${dayNightOn() ? 'checked' : ''} /> Cycle jour et nuit</label>
    </div>
    <div class="list">
      <button class="ghost small" data-act="tuto">Revoir le tutoriel</button>
      <button class="danger small" data-act="reset">${ui.confirmReset ? 'Confirmer : effacer la partie et le Savoir de fusion' : 'Nouvelle partie : tout reprendre à zéro'}</button>
      <button class="secondary small" data-act="prestige" ${canPrestige ? '' : 'disabled'}>Recommencer sur une nouvelle carte (+${G.prestigePoints(S)} Savoir)${canPrestige ? '' : ' · après l’étape 2'}</button>
    </div>`;
}


// --- Arbre de production : ce qu'il faut pour obtenir une ressource ------------------------------

function producerOf(res) {
  if (DEPOSITS[res]) return DEPOSITS[res].collector;
  return Object.keys(BUILDINGS).find((t) => BUILDINGS[t].recipe?.out[res]);
}
function producersBuilt(type, res) {
  return S.buildings.filter((b) => b.type === type && (BUILDINGS[type].kind !== 'collector' || b.dep === res));
}
function chainNode(res, consumers, depth = 0) {
  const type = producerOf(res);
  const d = BUILDINGS[type];
  const built = producersBuilt(type, res);
  const locked = !G.buildable(S, type);
  const linked = S.routes.some((rt) => rt.res === res && built.some((b) => b.id === rt.from) && consumers.includes(G.byId(S, rt.to)?.type));
  const ok = built.length > 0 && linked;
  const consName = BUILDINGS[consumers[0]].name;
  const step = (done, text, btn) => `<div class="cstep ${done ? 'ok' : 'ko'}"><i>${done ? '✓' : '✗'}</i><span>${text}</span>${done ? '' : btn}</div>`;
  let html = `<div class="cnode ${ok ? 'ok' : ''}" style="--d:${depth}"><div class="chead">${ic(res)} <b>${esc(RES[res].name)}</b></div>`;
  if (locked) html += `<div class="cstep lockd"><i>🔒</i><span>${esc(d.name)} : se débloque avec une quête à venir</span></div>`;
  else {
    html += step(built.length > 0, `${esc(d.name)}${d.kind === 'collector' ? ` sur un gisement` : ''}`,
      `<button class="primary small" data-act="chain-build" data-type="${type}" data-res="${res}">Construire</button>`);
    html += step(linked, `Liaison vers ${esc(consName.toLowerCase())}`,
      built.length ? `<button class="secondary small" data-act="chain-link" data-type="${type}" data-res="${res}" data-to="${consumers.join(',')}">Relier</button>` : '');
    if (d.recipe) for (const inRes of Object.keys(d.recipe.in)) html += chainNode(inRes, [type], depth + 1);
  }
  return `${html}</div>`;
}
function chainSheet(res) {
  const st = STAGES[S.stage];
  const n = st?.need[res];
  return `<h2>${ic(res)} ${esc(RES[res].name)}</h2>
    <p class="muted">${n ? `Le tokamak en demande ${n} (livré ${fmt(Math.min(n, S.stageGiven[res] || 0))}, stock ${fmt(S.stock[res] || 0)}). ` : ''}Voici la chaîne pour l'obtenir : chaque ligne rouge est à faire, de bas en haut.</p>
    ${chainNode(res, ['siege', 'tokamak'])}
    <div class="row" style="margin-top:8px"><button class="ghost small" data-act="open-tok">Voir le tokamak</button></div>`;
}
function chainBuild(type, res) {
  closeSheet();
  if (BUILDINGS[type].kind === 'collector') {
    const t = nearestTile((tile, c, r) => tile.dep === res && !G.buildingAt(S, c, r));
    if (!t) { toast(`Aucun gisement libre de ${RES[res].name.toLowerCase()} : achète une nouvelle zone (panneaux jaunes).`); return; }
    focusTile(t.c, t.r); onTap(t.c, t.r); return;
  }
  const l = G.lots(S)[0];
  if (!l) { toast('Aucune parcelle libre : prolonge une route pour en créer.'); return; }
  ui.suggest = type;
  focusTile(l.c + 0.5, l.r + 0.5); onTap(l.c, l.r);
}
function chainLink(type, res, to) {
  const from = producersBuilt(type, res)[0];
  if (!from) return;
  closeSheet();
  focusTile(from.c, from.r);
  startRoute(from.id, res, 'vehicle', 1);
  toast(`Touche maintenant : ${to.split(',').map((t) => BUILDINGS[t].name).join(' ou ')} (contour bleu).`, true);
}


// --- Étoiles, boost, missions du jour, succès, connexion, managers ------------------------------------

const star = (n) => `<span class="cost stars">⭐${fmt(n)}</span>`;
function giveStars(n, why) { if (!n) return; S.stars += n; toast(`+${n} ⭐ ${why}`, true); }

function starsSheet() {
  const b = S.boostLeft > 0;
  return `<h2>⭐ Étoiles : ${fmt(S.stars)}</h2>
    <p class="muted">Tu gagnes des étoiles avec les quêtes, les missions du jour, les succès et le bonus de connexion. Elles ne s'achètent pas.</p>
    <div class="item"><span class="qe big">🚀</span><div><b>Boost de production ×2</b><div class="sub">${b ? `Actif encore ${duration(S.boostLeft)}` : `Double toute la production pendant ${duration(M.BOOST_TIME)}`}</div></div>
      <div class="row"><button class="primary small" data-act="boost" ${S.stars < M.BOOST_COST ? 'disabled' : ''}>${b ? 'Prolonger' : 'Activer'} ${star(M.BOOST_COST)}</button></div></div>
    <div class="item"><span class="qe big">🧑‍🔧</span><div><b>Recruter un manager</b><div class="sub">Un manager au hasard (commun 60 %, rare 28 %, épique 10 %, légendaire 2 %)</div></div>
      <div class="row"><button class="primary small" data-act="recruit" ${S.stars < M.PACK_COST ? 'disabled' : ''}>Recruter ${star(M.PACK_COST)}</button></div></div>
    <p class="muted">Astuce : un chantier en cours peut aussi se terminer tout de suite pour 1 ⭐.</p>`;
}

function dailySheet() {
  const D = M.dailyMissions(S);
  const rows = D.missions.map((m, i) => {
    const p = M.missionProgress(S, m); const ok = p >= m.target;
    return `<div class="item mission ${m.claimed ? 'claimed' : ''}"><span class="qe big">${m.kind === 'deliver' ? '📦' : m.key === 'upgrades' ? '⬆️' : m.key === 'built' ? '🏗️' : '🤝'}</span>
      <div><b>${esc(m.text.replace('{n}', m.target))}</b><div class="bar"><i style="width:${(100 * p) / m.target}%"></i></div><div class="sub">${fmt(p)} / ${m.target} · ${star(m.stars)} + ${credits(Math.round(m.credits))}</div></div>
      <div class="row">${m.claimed ? '<span class="ok">✓</span>' : `<button class="primary small" data-act="claim-mission" data-i="${i}" ${ok ? '' : 'disabled'}>Récupérer</button>`}</div></div>`;
  }).join('');
  const all = D.missions.every((m) => m.claimed);
  const ach = M.ACHIEVEMENTS.map((a) => {
    const v = Math.min(a.n, a.get(S)); const got = S.ach.includes(a.id);
    return `<div class="item ach ${got ? 'claimed' : ''}"><span class="qe big">${got ? '🏆' : '🎯'}</span><div><b>${esc(a.name)}</b><div class="sub">${esc(a.desc)} · ${fmt(v)} / ${fmt(a.n)}</div><div class="bar"><i style="width:${(100 * v) / a.n}%"></i></div></div>
      <div class="row">${got ? '<span class="ok">✓</span>' : `<button class="primary small" data-act="claim-ach" data-id="${a.id}" ${v >= a.n ? '' : 'disabled'}>${star(a.stars)}</button>`}</div></div>`;
  }).join('');
  return `<h2>📅 Missions du jour</h2><p class="muted">Trois nouvelles missions chaque jour. Fais-les toutes pour ouvrir le coffre.</p>
    <div class="list">${rows}</div>
    <div class="chest ${all && !D.chest ? 'ready' : ''}"><span class="qe big">${D.chest ? '📭' : '🎁'}</span><div><b>Coffre du jour</b><div class="sub">${star(M.CHEST.stars)} + ${credits(M.CHEST.credits)} + 1 manager au hasard</div></div>
      ${D.chest ? '<span class="ok">Ouvert</span>' : `<button class="primary small" data-act="chest" ${all ? '' : 'disabled'}>Ouvrir</button>`}</div>
    <h3>🏆 Succès</h3><div class="list">${ach}</div>`;
}

function managersSheet() {
  const owned = S.managers.owned;
  const cards = M.MANAGERS.map((m) => {
    const o = owned[m.id]; const r = M.RARITY[m.rarity];
    const at = Object.entries(S.managers.assign).find(([, v]) => v === m.id);
    const ab = at ? G.byId(S, Number(at[0])) : null;
    return `<div class="mcard ${o ? '' : 'unknown'}" style="--rc:${r.color}"><span class="memo">${o ? m.emoji : '❔'}</span><b>${o ? esc(m.name) : '???'}</b>
      <small>${esc(m.job)} · ${r.name}</small>${o ? `<small>Nv ${o.lvl} · ×${(r.mult * (1 + 0.1 * (o.lvl - 1))).toFixed(2).replace('.', ',')}</small><small>${ab ? `Dirige : ${esc(BUILDINGS[ab.type].name)}` : 'Libre'}</small>` : ''}</div>`;
  }).join('');
  return `<h2>🧑‍🔧 Managers</h2><p class="muted">Affecte un manager à un bâtiment depuis sa fiche : il multiplie sa production. Un doublon fait monter le manager de niveau.</p>
    <div class="row"><button class="primary small" data-act="recruit" ${S.stars < M.PACK_COST ? 'disabled' : ''}>Recruter ${star(M.PACK_COST)}</button><span class="muted" style="margin:0">Tu as ${fmt(S.stars)} ⭐</span></div>
    <div class="mgrid">${cards}</div>`;
}

function managerSlot(b) {
  const id = S.managers.assign[b.id];
  const m = id && M.managerById(id);
  if (m) {
    const r = M.RARITY[m.rarity];
    return `<h3>Manager</h3><div class="item"><span class="qe big">${m.emoji}</span><div><b>${esc(m.name)} · ${esc(m.job)}</b><div class="sub">${r.name} · production ×${M.managerMult(S, b).toFixed(2).replace('.', ',')}</div></div>
      <div class="row"><button class="ghost small" data-act="unassign" data-id="${b.id}">Retirer</button></div></div>`;
  }
  const can = M.MANAGERS.filter((x) => S.managers.owned[x.id] && x.types.includes(b.type));
  return `<h3>Manager</h3>${can.length ? `<div class="chips">${can.map((x) => `<button class="chip" data-act="assign" data-id="${b.id}" data-mgr="${x.id}">${x.emoji} ${esc(x.name)} ×${(M.RARITY[x.rarity].mult * (1 + 0.1 * (S.managers.owned[x.id].lvl - 1))).toFixed(2).replace('.', ',')}</button>`).join('')}</div>`
    : `<p class="muted">Aucun manager pour ce bâtiment. <button class="ghost small" data-act="open-mgr">Voir les managers</button></p>`}`;
}

function showRecruit(res) {
  if (!res) return;
  const r = M.RARITY[res.m.rarity];
  sfx.play('done', 0.6);
  showModal(`<div class="reveal" style="--rc:${r.color}"><span class="memo">${res.m.emoji}</span><b>${esc(res.m.name)}</b><small>${esc(res.m.job)} · ${r.name}</small></div>
    <h2>${res.dup ? 'Doublon : il progresse !' : 'Nouveau manager !'}</h2>
    <p class="muted">Peut diriger : ${res.m.types.map((t) => esc(BUILDINGS[t].name)).join(', ')}.</p>
    <div class="row" style="justify-content:center"><button class="primary" data-act="modal-close">Super !</button></div>`);
}

function loginModal() {
  const k = S.login.streak;
  const days = M.LOGIN_STARS.map((n, i) => `<div class="day ${i + 1 < k ? 'past' : i + 1 === k ? 'today' : ''}"><small>Jour ${i + 1}</small><b>⭐${n}</b></div>`).join('');
  showModal(`<h2>Bonus de connexion</h2><p class="muted">Reviens chaque jour : le bonus grandit pendant 7 jours.</p><div class="days">${days}</div>
    <div class="row" style="justify-content:center"><button class="primary" data-act="login-claim">Récupérer ⭐${M.LOGIN_STARS[k - 1]}</button></div>`);
}

function metaBadges() {
  const D = M.dailyMissions(S);
  const ready = D.missions.filter((m) => !m.claimed && M.missionProgress(S, m) >= m.target).length + (D.missions.every((m) => m.claimed) && !D.chest ? 1 : 0)
    + M.ACHIEVEMENTS.filter((a) => !S.ach.includes(a.id) && a.get(S) >= a.n).length;
  $('qb-daily').hidden = !ready; setText('qb-daily', String(ready));
  const free = S.stars >= M.PACK_COST;
  $('qb-mgr').hidden = !free; setText('qb-mgr', '!');
  setText('v-stars', fmt(S.stars));
  setText('v-boost', S.boostLeft > 0 ? `×2 · ${duration(S.boostLeft)}` : 'Étoiles');
  $('pill-stars').classList.toggle('boosting', S.boostLeft > 0);
}

// --- Histoire : dialogues des chapitres ------------------------------------------------------------

let storyLines = null;
let storyIdx = 0;
function storyKey(stage, part) { return `${stage}-${part}`; }
function updateStory() {
  if (storyLines || S.tutorial != null || !$('modal').hidden) return;
  if (!S.story) { S.story = []; for (let st = 0; st < S.stage; st += 1) S.story.push(storyKey(st, 'intro'), storyKey(st, 'outro')); }
  // Fin du chapitre précédent, puis début du chapitre en cours.
  for (let st = 0; st < Math.min(S.stage, CHAPTERS.length); st += 1) {
    if (!S.story.includes(storyKey(st, 'outro'))) { playStory(st, 'outro'); return; }
  }
  const st = S.stage;
  if (CHAPTERS[st] && !S.story.includes(storyKey(st, 'intro'))) { playStory(st, 'intro'); return; }
  if (ui.pendingTuto) { ui.pendingTuto = false; tutorial.start(); return; }
  if (M.checkLogin(S) || S.login.pending) { if (!ui.loginShown) { ui.loginShown = true; loginModal(); } }
}
function playStory(st, part) {
  S.story.push(storyKey(st, part));
  storyLines = { lines: CHAPTERS[st][part], title: CHAPTERS[st].title + (part === 'outro' ? ' · terminé' : '') };
  storyIdx = 0;
  closeSheet();
  showStoryLine();
}
function showStoryLine() {
  const [who, line] = storyLines.lines[storyIdx];
  const c = CAST[who];
  $('story-avatar').innerHTML = avatarHtml(who, 'big');
  $('story-name').textContent = c.name; $('story-role').textContent = c.role;
  $('story-title').textContent = storyLines.title;
  $('story-text').textContent = line;
  $('story-next').textContent = storyIdx === storyLines.lines.length - 1 ? 'Au travail !' : 'Suivant';
  $('story').hidden = false;
  const box = document.querySelector('.story-box'); box.style.animation = 'none'; void box.offsetWidth; box.style.animation = '';
}
function nextStory() {
  sfx.unlock(); sfx.play('click', 0.3);
  storyIdx += 1;
  if (storyIdx >= storyLines.lines.length) { storyLines = null; $('story').hidden = true; persist(); return; }
  showStoryLine();
}

// --- Objectif en cours -------------------------------------------------------------------------

function focusTile(c, r) { renderer.centerOn(c, r); }
function nearestTile(pred) {
  let best = null; let bd = Infinity;
  S.tiles.forEach((t, i) => {
    const c = i % 20; const r = Math.floor(i / 20);
    if (!S.zones[t.zone] || !pred(t, c, r)) return;
    const d = Math.abs(c - 10) + Math.abs(r - 10);
    if (d < bd) { bd = d; best = { c, r }; }
  });
  return best;
}
const has = (type) => S.buildings.find((b) => b.type === type);
const linked = (res, toType) => S.routes.some((rt) => rt.res === res && G.byId(S, rt.to)?.type === toType && G.byId(S, rt.from)?.type !== 'siege');

// Quêtes : une suite de tâches qui débloquent les bâtiments un par un, avec une récompense.
const anyLinked = (res, toTypes) => S.routes.some((rt) => rt.res === res && toTypes.includes(G.byId(S, rt.to)?.type));
const TO_HQ = ['siege', 'tokamak'];
const qBuild = (type, reward, text) => ({ text: text || `Construis : ${BUILDINGS[type].name.toLowerCase()}`, unlock: [type], reward, done: () => !!has(type),
  go: () => { const res = BUILDINGS[type].recipe ? Object.keys(BUILDINGS[type].recipe.out)[0] : null; chainBuild(type, res || ({ carriere: 'sable', pompe: 'eau', extracteur: 'lithium' })[type]); } });
const qMine = (res, reward) => ({ text: `Pose une mine sur du ${RES[res].name.toLowerCase()}`, reward, done: () => S.buildings.some((b) => b.type === 'mine' && b.dep === res), go: () => chainBuild('mine', res) });
const qFeed = (type, reward) => ({ text: `Alimente : ${BUILDINGS[type].name.toLowerCase()} (${Object.keys(BUILDINGS[type].recipe.in).map((k) => RES[k].name.toLowerCase()).join(' + ')})`, reward,
  done: () => Object.keys(BUILDINGS[type].recipe.in).every((k) => anyLinked(k, [type])),
  go: () => { const k = Object.keys(BUILDINGS[type].recipe.in).find((x) => !anyLinked(x, [type])); openSheet({ kind: 'chain', res: Object.keys(BUILDINGS[type].recipe.out)[0] }); return k; } });
const qShip = (res, reward) => ({ text: `Envoie : ${RES[res].name.toLowerCase()} au Siège ou au tokamak`, reward, done: () => anyLinked(res, TO_HQ), go: () => openSheet({ kind: 'chain', res }) });
const qStage = (n, text) => ({ text, reward: 0, done: () => S.stage >= n, go: () => { const t = has('tokamak'); focusTile(t.c + 1, t.r + 1); openSheet({ kind: 'tokamak' }); } });
const QUESTS = [
  qBuild('acierie', 150, 'Construis une aciérie sur une parcelle'),
  { ...qFeed('acierie', 100), text: 'Envoie le fer de la mine à l’aciérie' },
  qShip('acier', 100),
  qBuild('carriere', 100, 'Pose une carrière sur du sable'),
  qBuild('pompe', 100, 'Pose une pompe sur la rivière'),
  { text: 'Relie tous tes bâtiments aux routes', reward: 80,
    done: () => S.buildings.every((b) => !['collector', 'factory'].includes(BUILDINGS[b.type].kind) || G.hasAccess(S, b)),
    go: () => { const b = S.buildings.find((x) => ['collector', 'factory'].includes(BUILDINGS[x.type].kind) && !G.hasAccess(S, x)); if (b) focusTile(b.c, b.r); startRoad(); } },
  qBuild('centrale_beton', 200, 'Construis une centrale à béton'),
  qFeed('centrale_beton', 150),
  qShip('beton', 100),
  qBuild('solaire', 150, 'Construis une ferme solaire pour l’énergie'),
  qStage(1, 'Livre les fondations au tokamak (béton et acier)'),
  { text: 'Améliore une mine au niveau 3', reward: 300, done: () => S.buildings.some((b) => b.type === 'mine' && b.lvl >= 3), go: () => { const b = has('mine'); if (b) { focusTile(b.c, b.r); selectBuilding(b); } } },
  qBuild('entrepot', 300, 'Construis un entrepôt pour stocker plus'),
  qStage(2, 'Livre la base du cryostat (acier et béton)'),
  qMine('cuivre', 300),
  qBuild('fonderie', 300), qFeed('fonderie', 200),
  qMine('niobium', 400),
  qBuild('trefilerie', 400), qFeed('trefilerie', 300),
  qBuild('bobinage', 500), qFeed('bobinage', 400), qShip('bobine', 300),
  qStage(3, 'Livre les 12 bobines de champ au tokamak'),
  qMine('tungstene', 600), qBuild('usine_tungstene', 600), qFeed('usine_tungstene', 500), qShip('divertor', 400),
  qBuild('usine_deuterium', 600), qFeed('usine_deuterium', 500), qShip('deuterium', 400),
  qBuild('extracteur', 600, 'Pose un extracteur sur le lithium'), qBuild('usine_tritium', 700), qFeed('usine_tritium', 500), qShip('tritium', 400),
  qStage(4, 'Allume le premier plasma !'),
];
const BASE_UNLOCK = ['mine'];
function refreshUnlocked() {
  const set = new Set(BASE_UNLOCK);
  for (let i = 0; i <= Math.min(S.quest ?? 0, QUESTS.length - 1); i += 1) for (const t of QUESTS[i].unlock || []) set.add(t);
  // Ce qui a déjà été construit reste disponible (anciennes parties).
  for (const b of S.buildings) set.add(b.type);
  S.unlocked = [...set];
}
// Avance dans les quêtes terminées. silent : au chargement d'une partie, sans récompense.
function updateQuests(silent = false) {
  if (S.quest == null) { S.quest = 0; silent = true; }
  let moved = false;
  while (S.quest < QUESTS.length && QUESTS[S.quest].done()) {
    const q = QUESTS[S.quest];
    S.quest += 1; moved = true;
    if (!silent) celebrate(q);
  }
  if (moved || !S.unlocked) refreshUnlocked();
  if (moved && !silent) {
    const nq = QUESTS[S.quest];
    const fresh = (nq?.unlock || []).filter((t) => BUILDINGS[t]);
    if (fresh.length) toast(`Nouveau bâtiment débloqué : ${fresh.map((t) => BUILDINGS[t].name).join(', ')}.`, true);
  }
}
function celebrate(q) {
  const amount = Math.round((q.reward || 0) * G.mult(S));
  if (amount) { S.credits += amount; S.earned += amount; }
  const stars = q.stars ?? (q.reward ? 1 : 5);
  S.stars += stars;
  sfx.play('done', 0.6);
  if (tutorial?.active?.() || storyLines) { toast(`Quête terminée : ${q.text}${amount ? ` · +${fmt(amount)} crédits` : ''} · +${stars} ⭐`, true); return; }
  const el = document.createElement('div');
  el.className = 'reward';
  el.innerHTML = `<b>Quête terminée !</b><span>${esc(q.text)}</span>${amount ? `<em>+${fmt(amount)} ${'<img src="assets/v2/i_credits.webp" alt="" />'}</em>` : ''}<em>+${stars} ⭐</em>`;
  $('game').appendChild(el);
  setTimeout(() => el.remove(), 2600);
}

function currentObjective() {
  const q = QUESTS[S.quest ?? 0];
  if (!q) return { text: 'ITER fonctionne ! Lance DEMO depuis le tokamak.', prog: 1, go: () => openSheet({ kind: 'tokamak' }) };
  let text = q.text;
  if (q.reward) text += ` · +${fmt(Math.round(q.reward * G.mult(S)))}`;
  return { text, prog: (S.quest ?? 0) / QUESTS.length, go: q.go };
}

let objKey = '';
function updateObjective() {
  const o = currentObjective();
  const key = `${o.text}|${Math.round(o.prog * 100)}`;
  if (key === objKey) return;
  objKey = key;
  setText('obj-text', o.text);
  $('obj-bar').style.width = `${Math.round(o.prog * 100)}%`;
  $('objective').classList.remove('bump'); void $('objective').offsetWidth; $('objective').classList.add('bump');
}

// --- Actions -------------------------------------------------------------------------------

function startRoad() {
  ui.mode = 'road'; ui.roadErase = false; closeSheet();
}

function startRoute(fromId, res, mode, tier) {
  ui.mode = 'route'; ui.routeFrom = fromId; ui.routeRes = res; ui.routeMode = mode; ui.routeTier = tier;
  $('sheet').hidden = true; ui.sheet = null;
  const pts = S.buildings.filter((b) => b.id === fromId || G.acceptsRes(S, b, res)).map((b) => G.center(b));
  renderer.frameTiles(pts);
}

function cancelMode() {
  const from = ui.mode === 'route' ? ui.routeFrom : null;
  ui.mode = null;
  if (from) selectBuilding(G.byId(S, from));
}

let lastRoad = null;
function roadAt(c, r) {
  const k = `${c},${r}`;
  if (k === lastRoad) return;
  lastRoad = k;
  if (ui.roadErase) { G.removeRoad(S, c, r); return; }
  const err = G.roadError(S, c, r);
  if (err) { if (!G.isRoad(S, c, r)) { toast(err); sfx.play('error'); } return; }
  if (G.placeRoad(S, c, r)) sfx.play('click', 0.35);
}

function selectBuilding(b) {
  if (!b) return;
  ui.selected = b.id; ui.tile = null;
  if (ui.mode !== 'route') { const sz = G.sizeOf(b); renderer.centerOn(b.c + (sz - 1) / 2, b.r + (sz - 1) / 2, 0.27); }
  const kind = BUILDINGS[b.type].kind;
  openSheet(kind === 'hq' ? { kind: 'siege' } : kind === 'tokamak' ? { kind: 'tokamak' } : { kind: 'building', id: b.id });
}

function onTap(c, r) {
  sfx.unlock();
  if (ui.mode === 'road') { roadAt(c, r); return; }
  if (ui.mode === 'route') {
    const b = G.buildingAt(S, c, r);
    if (!b) return;
    if (b.id === ui.routeFrom) { cancelMode(); return; }
    const err = G.createRoute(S, ui.routeFrom, b.id, ui.routeRes, ui.routeMode, ui.routeTier);
    if (err) { toast(err); sfx.play('error'); return; }
    toast(`Liaison créée vers : ${BUILDINGS[b.type].name}.`, true);
    cancelMode();
    return;
  }
  const b = G.buildingAt(S, c, r);
  if (b) { selectBuilding(b); return; }
  const t = G.tileAt(S, c, r);
  if (!t) { closeSheet(); return; }
  const lot = G.lotAt(S, c, r);
  if (lot && !G.tileAt(S, c, r).dep) { ui.selected = null; ui.tile = null; ui.lot = lot; openSheet({ kind: 'lot', c: lot.c, r: lot.r }); return; }
  ui.selected = null; ui.lot = null; ui.tile = { c, r };
  const sh = { kind: 'tile', c, r };
  if (sheetHtml(sh) == null) { closeSheet(); return; }
  openSheet(sh);
}

function handleAct(el) {
  const act = el.dataset.act;
  const id = Number(el.dataset.id);
  sfx.unlock();
  switch (act) {
    case 'close': closeSheet(); break;
    case 'boost': if (M.buyBoost(S)) { sfx.play('done', 0.6); toast('Boost ×2 activé !', true); } break;
    case 'recruit': { const r = M.recruit(S); if (r) showRecruit(r); break; }
    case 'claim-mission': {
      const m = M.dailyMissions(S).missions[Number(el.dataset.i)];
      if (m && !m.claimed && M.missionProgress(S, m) >= m.target) { m.claimed = true; S.credits += Math.round(m.credits); S.earned += Math.round(m.credits); giveStars(m.stars, 'mission du jour'); sfx.play('coin', 0.6); }
      break;
    }
    case 'chest': {
      const D = M.dailyMissions(S);
      if (!D.chest && D.missions.every((m) => m.claimed)) { D.chest = true; S.credits += M.CHEST.credits; giveStars(M.CHEST.stars, 'coffre du jour'); showRecruit(M.grantRandomManager(S)); }
      break;
    }
    case 'claim-ach': {
      const a = M.ACHIEVEMENTS.find((x) => x.id === el.dataset.id);
      if (a && !S.ach.includes(a.id) && a.get(S) >= a.n) { S.ach.push(a.id); giveStars(a.stars, `succès « ${a.name} »`); sfx.play('done', 0.6); }
      break;
    }
    case 'assign': M.assignManager(S, el.dataset.mgr, id); sfx.play('confirm', 0.5); break;
    case 'unassign': M.assignManager(S, null, id); break;
    case 'open-mgr': openSheet({ kind: 'managers' }); return;
    case 'login-claim': giveStars(M.LOGIN_STARS[S.login.streak - 1], `bonus du jour ${S.login.streak}`); S.login.pending = false; $('modal').hidden = true; sfx.play('coin', 0.6); persist(); return;
    case 'speed-star': { const b = G.byId(S, id); if (b?.busy && S.stars >= 1) { S.stars -= 1; b.busy.left = 0.01; } break; }
    case 'send-opt': ui.send = { mode: el.dataset.mode, tier: Number(el.dataset.tier) }; break;
    case 'chain-build': chainBuild(el.dataset.type, el.dataset.res); return;
    case 'chain-link': chainLink(el.dataset.type, el.dataset.res, el.dataset.to); return;
    case 'chain': openSheet({ kind: 'chain', res: el.dataset.res }); return;
    case 'open-tok': openSheet({ kind: 'tokamak' }); return;
    case 'build-lot': {
      const b = G.build(S, el.dataset.type, ui.sheet.c, ui.sheet.r);
      if (b) { ui.suggest = null; toast(`Chantier lancé : ${BUILDINGS[b.type].name}.`, true); selectBuilding(b); }
      break;
    }
    case 'level': G.levelUp(S, G.byId(S, id)); break;
    case 'speed': G.speedUp(S, G.byId(S, id)); break;
    case 'demolish': {
      const b = G.byId(S, id);
      if (el.dataset.confirm !== '1') { el.dataset.confirm = '1'; el.textContent = 'Confirmer la démolition'; return; }
      G.demolish(S, b); closeSheet(); break;
    }
    case 'route-start': {
      const from = ui.sheet?.kind === 'building' ? ui.sheet.id : S.buildings.find((x) => x.type === 'siege').id;
      startRoute(from, el.dataset.res, el.dataset.mode, Number(el.dataset.tier)); break;
    }
    case 'route-up': G.upgradeRoute(S, S.routes.find((x) => x.id === id)); break;
    case 'route-add': G.addVehicle(S, S.routes.find((x) => x.id === id)); break;
    case 'route-del': G.deleteRoute(S, S.routes.find((x) => x.id === id)); break;
    case 'sell': G.sell(S, el.dataset.res, Infinity); break;
    case 'autosell': S.autoSell[el.dataset.res] = el.checked; break;
    case 'contract': G.deliverContract(S, id); break;
    case 'feed': G.feedTokamak(S); break;
    case 'autofeed': S.autoFeed = el.checked; break;
    case 'zone': G.buyZone(S, Number(el.dataset.zone)); renderer.resetGround(); break;
    case 'clear': G.clearForest(S, Number(el.dataset.c), Number(el.dataset.r)); closeSheet(); break;
    case 'build-here': {
      const b = G.build(S, el.dataset.type, Number(el.dataset.c), Number(el.dataset.r));
      if (b) { toast(`Chantier lancé : ${BUILDINGS[b.type].name}.`, true); selectBuilding(b); }
      break;
    }
    case 'save': persist(true); break;
    case 'auth': closeSheet(); $('auth-modal').showModal(); break;
    case 'signout': signOut(); closeSheet(); break;
    case 'mute': sfx.toggleMute(); break;
    case 'daynight': { const on = el.checked; try { localStorage.setItem('gotc_daynight', on ? '1' : '0'); } catch { /* ignore */ } renderer.setDayNight(on); return; }
    case 'tuto': closeSheet(); tutorial.start(); break;
    case 'prestige':
      if (el.dataset.confirm !== '1') { el.dataset.confirm = '1'; el.textContent = 'Confirmer : tout recommencer sur une nouvelle carte'; return; }
      doPrestige(); break;
    case 'prestige-go': doPrestige(); break;
    case 'reset':
      if (!ui.confirmReset) { ui.confirmReset = true; break; }
      resetAll(); return;
    case 'modal-close': $('modal').hidden = true; break;
    default: return;
  }
  renderSheet(true);
}

function doPrestige() {
  const pts = G.prestigePoints(S);
  S = G.prestige(S);
  $('modal').hidden = true;
  closeSheet(); ui.mode = null;
  renderer.resetGround(); renderer.fit();
  tutorial.setState(S);
  toast(`Nouveau cycle : +${pts} Savoir de fusion. Production et prix +${Math.round(S.meta.points * 15)} %.`, true);
  persist();
}

// Efface tout (partie, Savoir de fusion, tutoriel) et recharge le jeu.
async function resetAll() {
  S = createGame();
  S.tutorial = 0; // le tutoriel repart au chargement
  try { localStorage.removeItem('gotc_tuto_done_v3'); } catch { /* ignore */ }
  saving = false;
  await persist();
  location.reload();
}

function showModal(html) { $('modal-body').innerHTML = html; $('modal').hidden = false; }

// --- Entrées : tap, glisser, pincer, molette -------------------------------------------------------

function bindInput() {
  const stage = $('stage');
  const pts = new Map();
  let moved = 0; let pinch = 0; let downBubble = null;
  stage.addEventListener('pointerdown', (e) => {
    downBubble = e.target.closest?.('[data-bid]') || null;
    stage.setPointerCapture(e.pointerId);
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pts.size === 1) { moved = 0; if (ui.mode === 'road') { lastRoad = null; paint(e); } }
    if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch = Math.hypot(a.x - b.x, a.y - b.y); moved = 99; }
  });
  stage.addEventListener('pointermove', (e) => {
    const p = pts.get(e.pointerId);
    if (!p) return;
    if (pts.size === 1 && ui.mode === 'road') { paint(e); p.x = e.clientX; p.y = e.clientY; moved = 99; return; }
    if (pts.size === 1) {
      const dx = e.clientX - p.x; const dy = e.clientY - p.y;
      moved += Math.abs(dx) + Math.abs(dy);
      if (moved > 8) renderer.pan(dx, dy);
    }
    p.x = e.clientX; p.y = e.clientY;
    if (pts.size === 2) {
      const [a, b] = [...pts.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      if (pinch) renderer.zoomAt(d / pinch, (a.x + b.x) / 2, (a.y + b.y) / 2);
      pinch = d;
    }
  });
  function paint(e) {
    const rect = stage.getBoundingClientRect();
    const { c, r } = renderer.screenToTile(e.clientX - rect.left, e.clientY - rect.top);
    roadAt(c, r);
  }
  const up = (e) => {
    if (!pts.has(e.pointerId)) return;
    pts.delete(e.pointerId);
    const bubble = downBubble;
    if (pts.size === 0 && moved <= 8 && e.type === 'pointerup' && bubble) {
      const b = G.byId(S, Number(bubble.dataset.bid));
      if (b) { onTap(b.c, b.r); return; }
    }
    if (pts.size === 0 && moved <= 8 && e.type === 'pointerup') {
      const rect = stage.getBoundingClientRect();
      const { c, r } = renderer.screenToTile(e.clientX - rect.left, e.clientY - rect.top);
      onTap(c, r);
    }
  };
  stage.addEventListener('pointerup', up);
  stage.addEventListener('pointercancel', up);
  stage.addEventListener('wheel', (e) => {
    e.preventDefault();
    const rect = stage.getBoundingClientRect();
    renderer.zoomAt(e.deltaY < 0 ? 1.1 : 1 / 1.1, e.clientX - rect.left, e.clientY - rect.top);
  }, { passive: false });

  $('sheet').addEventListener('pointerdown', () => { sheetPointer = true; });
  window.addEventListener('pointerup', () => { setTimeout(() => { sheetPointer = false; }, 0); });
  $('sheet').addEventListener('click', (e) => { const el = e.target.closest('[data-act]'); if (el && el.type !== 'checkbox') handleAct(el); });
  $('sheet').addEventListener('change', (e) => { const el = e.target.closest('[data-act]'); if (el) handleAct(el); });
  $('sheet').addEventListener('input', (e) => { const el = e.target.closest('[data-vol]'); if (el) sfx.setVolume(el.dataset.vol, Number(el.value) / 100); });
  $('modal').addEventListener('click', (e) => { const el = e.target.closest('[data-act]'); if (el) handleAct(el); });
  $('btn-build').addEventListener('click', () => { sfx.unlock(); if (ui.mode === 'road') cancelMode(); else startRoad(); });
  $('mode-erase').addEventListener('click', () => { ui.roadErase = !ui.roadErase; lastRoad = null; });
  $('objective').addEventListener('click', () => { const o = currentObjective(); sfx.unlock(); if (o?.go) o.go(); });
  $('btn-menu').addEventListener('click', () => { sfx.unlock(); toggleSheet('menu'); });
  $('resbar').addEventListener('click', (e) => {
    sfx.unlock();
    const el = e.target.closest('button'); if (!el) return;
    if (el.hasAttribute('data-open-stock')) { toggleSheet('siege'); return; }
    openSheet({ kind: 'chain', res: el.dataset.res });
  });
  $('story-next').addEventListener('click', nextStory);
  $('q-daily').addEventListener('click', () => { sfx.unlock(); toggleSheet('daily'); });
  $('q-mgr').addEventListener('click', () => { sfx.unlock(); toggleSheet('managers'); });
  $('q-obj').addEventListener('click', () => { sfx.unlock(); ui.objHidden = !ui.objHidden; });
  $('q-contracts').addEventListener('click', () => { sfx.unlock(); toggleSheet('contracts'); });
  $('q-tok').addEventListener('click', () => { sfx.unlock(); const t = has('tokamak'); renderer.centerOn(t.c + 1, t.r + 1); toggleSheet('tokamak'); });
  $('rot-l').addEventListener('click', () => renderer.rotate(-1));
  $('rot-r').addEventListener('click', () => renderer.rotate(1));
  $('btn-construct').addEventListener('click', () => {
    sfx.unlock();
    const l = G.lots(S)[0];
    if (!l) { toast('Aucune parcelle libre : prolonge une route pour en créer de nouvelles.'); return; }
    focusTile(l.c + 0.5, l.r + 0.5); onTap(l.c, l.r);
  });
  $('btn-siege').addEventListener('click', () => { sfx.unlock(); toggleSheet('siege'); });
  $('btn-contracts').addEventListener('click', () => { sfx.unlock(); toggleSheet('contracts'); });
  $('btn-tok').addEventListener('click', () => { sfx.unlock(); const t = has('tokamak'); renderer.centerOn(t.c + 1, t.r + 1); toggleSheet('tokamak'); });
  document.querySelectorAll('[data-open]').forEach((el) => el.addEventListener('click', () => { sfx.unlock(); openSheet({ kind: el.dataset.open }); }));
  $('mode-cancel').addEventListener('click', cancelMode);
  window.addEventListener('keydown', (e) => { if (e.key === 'Escape') { if (ui.mode) cancelMode(); else closeSheet(); } });

  $('auth-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const fn = e.submitter?.value === 'signup' ? signUp : signIn;
    $('auth-error').textContent = '';
    try {
      await fn($('auth-email').value.trim(), $('auth-password').value);
      $('auth-modal').close();
      toast('Connecté : ta partie est sauvegardée dans le cloud.', true);
      persist();
    } catch (err) { $('auth-error').textContent = err.message; }
  });
  document.querySelector('[data-close-auth]').addEventListener('click', () => $('auth-modal').close());
}

// --- Sauvegarde ----------------------------------------------------------------------------------

let saving = false;
async function persist(manual = false) {
  if (saving) return;
  saving = true;
  try {
    S.savedAt = Date.now();
    await saveGame(JSON.parse(JSON.stringify(S)));
    if (manual) toast('Partie sauvegardée.', true);
  } catch (err) {
    if (manual) toast('Sauvegarde impossible pour le moment.');
    console.warn(err);
  } finally { saving = false; }
}

async function restore() {
  let saved = null;
  try { saved = await loadGame(); } catch (err) { console.warn(err); }
  const st = hydrate(saved?.game_state);
  if (!st) return false;
  S = st;
  const away = (Date.now() - (S.savedAt || Date.now())) / 1000;
  if (away > 60 && S.phase !== 'won') {
    const res = G.catchUp(S, away);
    const gains = Object.entries(res.stock).filter(([, v]) => v >= 1);
    showModal(`<img src="${imgOf('u_bureau')}" alt="" /><h2>Pendant ton absence</h2>
      <p class="muted">Le chantier a tourné ${duration(res.seconds)} à mi-régime.</p>
      <p class="big">+${fmt(res.earned)}</p>
      ${gains.length ? `<p>${gains.map(([k, v]) => `${ic(k)} +${fmt(v)}`).join(' &nbsp; ')}</p>` : ''}
      <div class="row" style="justify-content:center"><button class="primary" data-act="modal-close">Super !</button></div>`);
  }
  return true;
}

// --- Boucle ---------------------------------------------------------------------------------------

let last = performance.now();
let acc = 0;
let sheetClock = 0;
let feedClock = 0;
function frame(now) {
  const dt = Math.min(1, (now - last) / 1000);
  last = now;
  acc += dt;
  while (acc >= 0.1) { G.tick(S, 0.1); acc -= 0.1; }
  feedClock += dt;
  if (feedClock > 1) { feedClock = 0; if (S.autoFeed !== false) G.feedTokamak(S, true); }
  renderer.sync(S, ui, now);
  updateHud();
  sheetClock += dt;
  if (sheetClock > 0.4) { sheetClock = 0; renderSheet(); }
  tutorial.update();
  requestAnimationFrame(frame);
}

async function boot() {
  const assets = await loadAssets((p) => { $('load-pct').textContent = `${Math.round(p * 100)} %`; });
  const hadSave = await restore();
  renderer = await createRenderer($('stage'), assets);
  tutorial = createTutorial({ getS: () => S, G, ui, onTap, closeSheet, openSheet, renderer, sfx });
  bindInput();
  onAuthChange((session) => { connected = !!session; });
  window.addEventListener('resize', () => setTimeout(() => renderer.fit(), 50));
  document.addEventListener('visibilitychange', () => { if (document.hidden) persist(); });
  setInterval(() => persist(), 15000);
  $('loading').classList.add('done');
  setTimeout(() => $('loading').remove(), 600);
  // Nouvelle partie : Camille raconte d'abord le chapitre 1, puis le tutoriel commence.
  const freshTuto = (!hadSave && !tutorialDone()) || S.tutorial === 0;
  if (freshTuto && !(S.story || []).includes(storyKey(0, 'intro'))) { S.tutorial = null; ui.pendingTuto = true; }
  else if (freshTuto) tutorial.start();
  else if (S.tutorial != null) tutorial.start(S.tutorial);
  renderer.setDayNight(dayNightOn());
  if (new URLSearchParams(location.search).has('debug')) window.__gotc = { get S() { return S; }, G, ui, renderer, onTap, tutorial };
  requestAnimationFrame(frame);
}

boot().catch((err) => {
  console.error(err);
  $('load-pct').textContent = `erreur : ${err.message}`;
});
