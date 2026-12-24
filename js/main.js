// Point d'entrée (v4, façon Production Chain Tycoon). Les ressources sont la monnaie : la barre du
// haut montre le stock et le bilan par seconde. Trois quêtes en haut à droite, trois onglets en bas
// (Construire, Quêtes, Chantier). On touche un bâtiment pour l'améliorer, le rétrograder ou le vendre.

import { onAuthChange, signIn, signUp, signOut, signInWithGoogle, preloadGoogleSignIn, authReady } from './auth.js';
import { loadGame, saveGame } from './save.js';
import { RES, BUILDINGS, ERAS, SITES, WORLD_ORDER, CATS, ZONES, TERRAIN, BONUSES, POLL_FREE } from './game/data.js';
import { createGame, hydrate, TOWNS, ZONE_CENTER } from './game/world.js';
import * as G from './game/sim.js';
import * as Q from './game/quests.js';
import { loadAssets, createRenderer } from './game/render.js';
import * as sfx from './game/audio.js';
import { createTutorial } from './game/tutorial.js';
import { CAST, avatarHtml, ERA_STORY, STAGE_LINES, SITE_LINES, FACTS } from './game/story.js';

const $ = (id) => document.getElementById(id);
const esc = (v) => String(v).replace(/[&<>"']/g, (ch) => `&#${ch.charCodeAt(0)};`);

export const VERSION = '4.1';
let S = createGame();
const ui = { tab: null, place: null, erase: false, selected: null, tile: null, panel: null, cat: 'gather', hint: null, netSel: null, alertsOpen: false, terrainTool: null, marketOpen: false, resExpanded: false };
// Jeu installé (PWA) : déjà en plein écran, pas besoin du bouton.
const IS_PWA = (() => { try { return matchMedia('(display-mode: standalone)').matches || matchMedia('(display-mode: fullscreen)').matches || navigator.standalone === true; } catch { return false; } })();
let renderer;
let tutorial;
let connected = false;

// --- Formatage --------------------------------------------------------------------------------

function fmt(n) {
  const a = Math.abs(n);
  const d = (v, k) => v.toLocaleString('fr-FR', { maximumFractionDigits: k });
  if (a >= 1e12) return `${d(n / 1e12, 2)} T`;
  if (a >= 1e9) return `${d(n / 1e9, 2)} G`;
  if (a >= 1e6) return `${d(n / 1e6, 2)} M`;
  if (a >= 1e4) return `${d(n / 1e3, 1)} k`;
  return Math.floor(n).toLocaleString('fr-FR');
}
const fmtR = (n) => (Math.abs(n) < 10 ? n.toLocaleString('fr-FR', { maximumFractionDigits: Math.abs(n) < 1 ? 2 : 1 }) : fmt(n));
const ic = (res) => `<img class="ic" src="${RES[res].img}" alt="" />`;
const costHtml = (cost, check = true) => {
  const e = Object.entries(cost);
  if (!e.length) return '<span class="cost">Gratuit</span>';
  return e.map(([r, n]) => `<span class="cost${check && (S.stock[r] || 0) < n ? ' miss' : ''}">${ic(r)}${fmt(n)}</span>`).join(' ');
};
const perS = (obj, sign = '+') => Object.entries(obj).map(([r, n]) => `<span class="cost">${ic(r)}${sign}${fmtR(n)}/s</span>`).join(' ');
const duration = (s) => (s >= 3600 ? `${Math.floor(s / 3600)} h ${String(Math.floor((s % 3600) / 60)).padStart(2, '0')}` : s >= 60 ? `${Math.floor(s / 60)} min` : `${Math.floor(s)} s`);
const pref = (k, def) => { try { const v = localStorage.getItem(k); return v == null ? def : v; } catch { return def; } };
const setPref = (k, v) => { try { localStorage.setItem(k, v); } catch { /* ignore */ } };
const applyDark = () => { document.documentElement.classList.toggle('dark', pref('gotc_dark', '0') === '1'); };
const vibe = (ms = 12) => { if (pref('gotc_vibe', '1') === '1') navigator.vibrate?.(ms); };

const BICON = {
  entrepot: '🏬', route: '🛣️', scierie: '🪓', carriere: '⛏️', menuiserie: '🪚', moulin: '💧', ferme: '🌾', boulangerie: '🥖',
  sabliere: '🏖️', cimenterie: '🧱', mine_fer: '⛏️', mine_charbon: '⛏️', acierie: '🔥', centrale_charbon: '🏭', atelier: '🔧', barrage: '🌊',
  mine_cuivre: '⛏️', mine_uranium: '☢️', silo: '☣️', trefilerie: '🧵', usine_combustible: '⚛️', centrale_fission: '⚛️', verrerie: '🫙', electronique: '💾',
  mine_niobium: '⛏️', usine_supra: '🧲', bobinage: '🌀', usine_deuterium: '💧', mine_lithium: '⛏️', usine_tritium: '🧪', centrale_fusion: '☀️', chantier: '🏗️',
  port: '🚢', dome: '🫧', extracteur: '🌑', raffinerie_helium: '🧊',
  reforestation: '🌳', filtre_air: '🌬️', filtre_avance: '♻️',
  extracteur_glace: '🧊', usine_methane: '🔥',
  comptoir: '🏦', labo: '🔬',
};
const bname = (b) => BUILDINGS[b.type].name;

// --- Toasts et événements ------------------------------------------------------------------------

function toast(text, good = false) {
  const el = document.createElement('div');
  el.className = `toast${good ? ' good' : ''}`;
  el.textContent = text;
  $('toasts').prepend(el);
  while ($('toasts').children.length > 2) $('toasts').lastChild.remove();
  setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 400); }, 2600);
}
G.bus.addEventListener('toast', (e) => toast(e.detail.text, e.detail.good));
G.bus.addEventListener('sfx', (e) => sfx.play(e.detail));
G.bus.addEventListener('builddone', (e) => { sfx.play('confirm', 0.4); const b = e.detail.b; if (ui.selected === b.id) lastPanel = ''; });
G.bus.addEventListener('zone', (e) => { toast(`Nouvelle zone : ${ZONES[e.detail.z].name} !`, true); renderer?.resetGround(); vibe(30); });
G.bus.addEventListener('bonus', (e) => { const d = BONUSES.find((x) => x.id === e.detail.id); toast(`${d.icon} ${d.name} ! ${d.desc}`, true); tip('bonus'); });
G.bus.addEventListener('stage', (e) => onStage(e.detail));
G.bus.addEventListener('diplo', (e) => { if (e.detail.kind === 'tension') { toast(`⚠️ Tension diplomatique : ${esc(SITES[S.site].name)} réduit son aide, production ralentie 70 s.`); sfx.play('error'); } lastDiplo = ''; });
G.bus.addEventListener('challenge', (e) => { if (e.detail.kind === 'success') toast(`⏱️ Défi réussi ! +gemmes ${ic('gemme')}`, true); else toast('⏱️ Défi manqué, retente plus tard.'); });
G.bus.addEventListener('research', (e) => { const name = e.detail.road ? G.ROAD_TIERS[S.research.roadTier].name : e.detail.cap ? G.CAP_NAMES[e.detail.cap] : BUILDINGS[e.detail.type].name; toast(`🔬 Recherche terminée : ${esc(name)} !`, true); });
G.bus.addEventListener('breakdown', (e) => { toast(`🔧 ${esc(bname(e.detail.b))} est tombé en panne.`); tip('repair'); });
G.bus.addEventListener('weather', (e) => { const w = G.WEATHER_TYPES[e.detail.type]; toast(`${w.icon} ${e.detail.kind === 'warn' ? `${w.name} annoncée` : `${w.name} en cours`}`); });

function onStage({ stage, name, newEra, finished, fresh, offer }) {
  sfx.play('done', 0.8); vibe(60);
  const line = S.site === 'cadarache' ? STAGE_LINES[stage - 1] : null;
  const fact = FACTS[(stage - 1) % FACTS.length];
  const unl = fresh.filter((t) => t !== 'chantier' && !G.researched(S, t));
  const next = finished ? 'world' : newEra ? 'era-intro' : 'modal-close';
  const offerHtml = offer ? `<div class="offer">
    <b>🤝 ${esc(SITES[S.site].name)} te propose un transfert de technologie</b>
    <p>Contre ${costHtml({ [offer.costRes]: offer.cost }, false)}, tu reçois tout de suite ${costHtml({ [offer.res]: offer.amount }, false)}.</p>
    <div class="row"><button class="primary small" data-act="tech-accept" data-next="${next}">Accepter</button>
    <button class="ghost small" data-act="tech-decline" data-next="${next}">Refuser</button></div></div>` : '';
  showModal(`<div class="celebrate">🎉</div><h2>${esc(name)} : terminé !</h2>
    ${line ? `<div class="say">${avatarHtml(line[0])}<p><b>${CAST[line[0]].name}</b> ${esc(line[1])}</p></div>` : ''}
    ${unl.length ? `<p class="muted"><b>Conviennent à cette ère (à rechercher au labo) :</b></p><div class="unl">${unl.map((t) => `<span class="chip">${BICON[t] || '🏠'} ${esc(BUILDINGS[t].name)}</span>`).join('')}</div>` : ''}
    ${newEra ? `<p><b>Nouvelle ère : ${ERAS[G.era(S)].icon} ${esc(ERAS[G.era(S)].name)}</b>. Une nouvelle zone est à vendre.</p>` : ''}
    ${offerHtml}
    <div class="fact"><b>Le savais-tu ?</b> ${esc(fact)}</div>
    <div class="row center"><button class="primary" data-act="${next}">${finished ? 'Et maintenant ?' : 'Continuer'}</button></div>`, '', !newEra && !finished);
  if (newEra) { renderer.resetGround(); sfx.setMusicEra(Math.min(G.era(S), 4)); }
  if (unl.length) S.seen.unlockNext = true;
  persist();
}

// --- Astuces la première fois (une bulle de l'ingénieure) --------------------------------------------

const TIPS = {
  harvest: 'Astuce : touche une forêt ou une colline pour récolter à la main. Pratique au début !',
  conn: 'Ce bâtiment n’est pas relié : il doit toucher un entrepôt, ou une route qui mène à un entrepôt. Les routes sont gratuites.',
  power: 'Il lui faut du courant : le courant passe par les routes. Relie-le par la route (ou colle-le) à un moulin ou une centrale.',
  deficit: 'Il manque une ressource : ce bâtiment ralentit. Construis ou améliore ceux qui la produisent. Touche la ressource en haut pour voir qui la fait.',
  upgrade: 'Une flèche verte : tu peux améliorer ce bâtiment. Chaque niveau double sa production… et ce qu’il consomme.',
  chantier: 'Tu as tout ce qu’il faut pour l’étape du chantier ! Ouvre l’onglet Chantier pour la payer.',
  zone: 'Une nouvelle zone est à vendre : touche le 🛒 sur la carte.',
  bonus: 'Un bonus est apparu sur la carte : touche-le vite, il ne reste pas longtemps.',
  unlock: 'De nouveaux bâtiments conviennent à cette ère. Va les rechercher au laboratoire pour pouvoir les construire.',
  power2: 'Il n’y a pas assez de courant pour tout le monde : tout ce qui est branché ralentit. Améliore ta centrale ou construis-en une autre.',
  obstacle: 'Les rochers, buissons et souches bloquent la place. Touche-les pour les nettoyer contre quelques ressources.',
  labo: 'Construis un laboratoire de recherche : chaque nouveau bâtiment doit d’abord y être découvert (payé d’un coup, puis une attente avant d’être prêt). Commence par la Menuiserie, il te faut des planches.',
  repair: 'Un bâtiment tombe parfois en panne : répare-le avec la ressource indiquée dans sa fiche (jamais celle qu’il produit ou consomme lui-même).',
};
function tip(id) {
  if (S.seen[id] || S.tutorial != null || !$('tip').hidden) return;
  if (!$('modal').hidden || !$('story').hidden) return;
  S.seen[id] = true;
  $('tip-avatar').innerHTML = avatarHtml('camille');
  $('tip-text').textContent = TIPS[id];
  $('tip').hidden = false;
  sfx.play('event', 0.3);
}
function checkTips() {
  if (S.tutorial != null) return;
  if (!S.seen.harvest && S.time > 3) { tip('harvest'); return; }
  if (!S.seen.labo && !G.hasLabo(S) && S.buildings.some((b) => b.type === 'scierie' || b.type === 'carriere')) { tip('labo'); return; }
  const f = G.flow(S);
  for (const x of f.st.values()) {
    if (x.b.busy) continue;
    if (!x.conn) { tip('conn'); return; }
    if (!x.cov) { tip('power'); return; }
    if (x.miss && x.eIn < 0.9) { tip('deficit'); return; }
  }
  if (f.pr < 0.9 && f.demand > 0) { tip('power2'); return; }
  if (S.seen.unlockNext && !S.seen.unlock) { tip('unlock'); return; }
  if (G.stageReady(S)) { tip('chantier'); return; }
  if ([0, 1, 2, 3, 5, 6, 7, 8].some((z) => G.zoneBuyable(S, z))) { tip('zone'); return; }
  if (S.buildings.some((b) => !b.busy && !BUILDINGS[b.type].fixed && BUILDINGS[b.type].prod && G.canAfford(S, G.upgradeCost(S, b)))) { tip('upgrade'); return; }
  if (S.time > 300) tip('obstacle');
}

// --- Barre des ressources ------------------------------------------------------------------------------

function setText(id, text) { const el = $(id); if (el.textContent !== text) el.textContent = text; }
let lastRes = '';
let lastResDrop = '';
function renderResbar() {
  const f = G.flow(S);
  const sel = ui.panel?.kind === 'res' ? ui.panel.res : null;
  const chip = (key, cls, icon, top, bottom) => `<button class="rchip ${cls}${sel === key ? ' sel' : ''}" type="button" data-act="res" data-res="${key}" role="listitem">${icon}<span><b>${top}</b><small>${bottom}</small></span></button>`;
  // Ordre : d'abord ce qui est en négatif (rouge), puis ce que demande l'étape du chantier (🎯), puis le reste.
  const neg = []; const goal = []; const rest = [];
  const need = G.curStage(S)?.need || {};
  if (f.supply > 0 || f.demand > 0) (f.pr < 0.99 ? neg : rest).push(chip('power', f.pr < 0.99 ? 'neg' : '', '<span class="re">⚡</span>', `${fmtR(f.demand)}/${fmtR(f.supply)}`, 'kW'));
  if (S.pollution > 0.05) rest.push(chip('poll', S.pollution > POLL_FREE ? 'warn' : '', '<span class="re">💨</span>', fmtR(S.pollution), f.malus > 0.005 ? `−${Math.round(f.malus * 100)} %` : 'pollution'));
  for (const k of G.knownRes(S)) {
    const net = (f.prod[k] || 0) - (f.use[k] || 0); const stock = S.stock[k] || 0;
    const starving = [...f.st.values()].some((x) => x.miss === k && x.eIn < 0.95);
    const full = stock >= f.cap(k) - 1e-6;
    const isNeg = starving || net < -1e-6; const isGoal = need[k] != null;
    const cls = (isNeg ? 'neg' : full ? 'warn' : !f.prod[k] && !f.use[k] ? 'none' : '') + (isGoal ? ' goal' : '');
    const bottom = isGoal && stock < need[k] ? `${fmt(stock)}/${fmt(need[k])}` : full ? `${fmt(stock)} plein` : fmt(stock);
    const c = chip(k, cls, ic(k), bottom, !f.prod[k] && !f.use[k] ? '—' : `${net >= 0 ? '+' : ''}${fmtR(net)}/s`);
    (isNeg ? neg : isGoal ? goal : rest).push(c);
  }
  const toggle = rest.length
    ? `<button class="rchip toggle" type="button" data-act="res-toggle" role="listitem"><span class="re">${ui.resExpanded ? '▲' : '▼'}</span><span><b>${ui.resExpanded ? 'Réduire' : `+${rest.length}`}</b><small>${ui.resExpanded ? '' : 'autres'}</small></span></button>`
    : '';
  const parts = [...neg, ...goal, toggle];
  const html = parts.join('');
  if (html !== lastRes) { $('resbar').innerHTML = html; lastRes = html; }
  const dropHtml = ui.resExpanded && rest.length ? rest.join('') : '';
  if (dropHtml !== lastResDrop) {
    $('resdrop').innerHTML = dropHtml;
    $('resdrop').hidden = !dropHtml;
    lastResDrop = dropHtml;
  }
}

// La bulle de quêtes en haut à droite a été retirée (redondante avec l'onglet Quêtes du bas).
function claimQuest(id) {
  const q = Q.questList(S).find((x) => x.id === id);
  if (!q || !Q.claim(S, q)) { sfx.play('error'); return; }
  sfx.play('coin'); vibe(20);
  toast(`Quête réussie : ${q.text}`, true);
  if (q.freeGift) toast(`Cadeau : 1 ${BUILDINGS[q.freeGift].name.toLowerCase()} gratuit(e) dans Construire !`, true);
}
// --- Diplomatie (pays) : le conseil international demande un choix, affiché au centre.
// Les états passifs (tension en cours, incident en cours) vont dans la bulle d'alertes à la place
// d'un bandeau au centre de l'écran.
let lastDiplo = '';
function renderDiplo() {
  const el = $('diplobox');
  if (S.site === 'cadarache' || !S.diplo.choice) { if (!el.hidden) { el.hidden = true; lastDiplo = ''; } return; }
  const html = `<div class="dh"><b>🏛️ Conseil international</b><small>Choisis une priorité :</small></div>
      ${S.diplo.choice.options.map((o) => `<button class="dopt" type="button" data-act="diplo-pick" data-id="${o.id}"><b>${o.icon} ${esc(o.label)}</b><small>${esc(o.detail)}</small></button>`).join('')}`;
  if (html !== lastDiplo) { el.innerHTML = html; el.className = 'choice'; el.hidden = false; lastDiplo = html; }
}

// --- Risque des matières dangereuses : toast à l'apparition/résolution, le reste va dans la bulle d'alertes.
G.bus.addEventListener('hazmat', (e) => {
  if (e.detail.kind === 'incident') { toast('☣️ Incident : une matière dangereuse fuit sans silo pour la contenir. Production ralentie et pollution en hausse, reconstruis un silo blindé.'); sfx.play('error'); }
  else toast('✅ Silo reconstruit : l’incident est contenu, la production reprend normalement.', true);
});

// --- Bulle d'alertes (haut à gauche) : regroupe tous les messages rouges/oranges, cliquables -------------
function computeAlerts() {
  const f = G.flow(S); const list = [];
  if (f.pr < 0.95 && f.demand > 0) list.push({ k: 'power', icon: '⚡', text: `Courant insuffisant (${Math.round(f.pr * 100)} %)`, act: 'res', res: 'power', bad: true });
  if (f.malus > 0.005) list.push({ k: 'poll', icon: '💨', text: `Pollution : production réduite de ${Math.round(f.malus * 100)} %`, act: 'res', res: 'poll', bad: true });
  for (const k of G.knownRes(S)) {
    const net = (f.prod[k] || 0) - (f.use[k] || 0);
    const starving = [...f.st.values()].some((x) => x.miss === k && x.eIn < 0.95);
    if (starving || net < -1e-6) list.push({ k: `neg-${k}`, icon: ic(k), text: `${esc(RES[k].name)} en déficit`, act: 'res', res: k, bad: true });
  }
  for (const x of f.st.values()) {
    if (x.full && x.eIn < 0.95) list.push({ k: `full-${x.b.id}`, icon: '📦', text: `${esc(bname(x.b))} : stockage plein de ${esc(RES[x.full].name.toLowerCase())}`, act: 'goto', id: x.b.id, bad: true });
  }
  if (S.site !== 'cadarache' && S.diplo.active?.kind === 'tension') list.push({ k: 'diplo', icon: '🏛️', text: `Tension diplomatique : production ×0,7 (${Math.ceil(S.diplo.active.left)} s)`, act: 'res', res: 'power', bad: true });
  if (S.hazmat?.incident) list.push({ k: 'hazmat', icon: '☣️', text: 'Fuite de matière dangereuse : production ×0,6, reconstruis un silo blindé.', act: 'place', type: 'silo', bad: true });
  for (const b of S.buildings) if (b.broken) list.push({ k: `broken-${b.id}`, icon: '🔧', text: `${esc(bname(b))} en panne : ${fmt(b.broken.cost)} ${esc(RES[b.broken.res].name.toLowerCase())} pour réparer`, act: 'goto', id: b.id, bad: true });
  if (S.weather?.upcoming) { const w = G.WEATHER_TYPES[S.weather.upcoming.kind]; list.push({ k: 'weather-warn', icon: w.icon, text: `${w.name} dans ${Math.ceil(S.weather.upcoming.left)} s`, act: 'res', res: 'power' }); }
  if (S.weather?.active) { const w = G.WEATHER_TYPES[S.weather.active.kind]; list.push({ k: 'weather-active', icon: w.icon, text: `${w.name} en cours (${Math.ceil(S.weather.active.left)} s)`, act: 'res', res: 'power' }); }
  return list;
}
let lastAlerts = '';
function renderAlerts() {
  const list = computeAlerts();
  const bubble = $('alertbubble');
  // La grappe d'action (ergonomie pouce) se cache quand une fiche de bâtiment est ouverte, pour ne
  // pas se superposer à son contenu : la fiche occupe alors la même zone basse de l'écran.
  if (ui.panel) { bubble.hidden = true; $('alertlist').hidden = true; ui.alertsOpen = false; return; }
  if (!list.length) { bubble.hidden = true; if (!$('alertlist').hidden) { $('alertlist').hidden = true; ui.alertsOpen = false; } lastAlerts = ''; return; }
  bubble.hidden = false;
  setText('alertcount', String(list.length));
  const html = `<div class="ph"><b>⚠️ Alertes</b></div>${list.map((a) => `<button class="arow" type="button" data-act="${a.act}" ${a.res ? `data-res="${a.res}"` : ''} ${a.id ? `data-id="${a.id}"` : ''} ${a.type ? `data-type="${a.type}"` : ''}>${a.icon} <span>${a.text}</span></button>`).join('')}`;
  if (html !== lastAlerts) { $('alertlist').innerHTML = html; lastAlerts = html; }
  $('alertlist').hidden = !ui.alertsOpen;
}
function computeMarketAlerts() {
  const list = []; const m = S.market; const cpt = S.buildings.find((x) => x.type === 'comptoir');
  if (!cpt) return list;
  if (m.offer) list.push({ k: 'offer', icon: '📜', text: `Contrat proposé : ${esc(RES[m.offer.res].name)} à ${m.offer.price} ${ic('argent')}/u pendant ${Math.ceil(m.offer.left)} s`, act: 'goto', id: cpt.id });
  if (m.contract) list.push({ k: 'contract', icon: '📑', text: `Contrat en cours : ${esc(RES[m.contract.res].name)} à ${m.contract.price} ${ic('argent')}/u, encore ${Math.ceil(m.contract.left)} s`, act: 'goto', id: cpt.id });
  return list;
}
let lastMarket = '';
function renderMarketBubble() {
  const cpt = S.buildings.find((x) => x.type === 'comptoir');
  const bubble = $('marketbubble');
  if (ui.panel) { bubble.hidden = true; $('marketlist').hidden = true; ui.marketOpen = false; return; }
  if (!cpt) { bubble.hidden = true; if (!$('marketlist').hidden) { $('marketlist').hidden = true; ui.marketOpen = false; } lastMarket = ''; return; }
  bubble.hidden = false;
  const list = computeMarketAlerts();
  setText('marketcount', list.length ? String(list.length) : '');
  const html = list.length
    ? `<div class="ph"><b>🏦 Comptoir</b></div>${list.map((a) => `<button class="arow" type="button" data-act="${a.act}" ${a.id ? `data-id="${a.id}"` : ''}>${a.icon} <span>${a.text}</span></button>`).join('')}`
    : `<div class="ph"><b>🏦 Comptoir</b></div><button class="arow" type="button" data-act="goto" data-id="${cpt.id}">🏦 <span>Ouvrir le comptoir</span></button>`;
  if (html !== lastMarket) { $('marketlist').innerHTML = html; lastMarket = html; }
  $('marketlist').hidden = !ui.marketOpen;
}
function questHint(id) {
  const q = Q.questList(S).find((x) => x.id === id);
  if (!q) return;
  const t = Q.questTarget(S, q);
  if (q.stage != null) { openTab('chantier'); return; }
  if (q.res && !q.deliver) { openPanel({ kind: 'res', res: q.res }); return; }
  if (q.deliver) { openPanel({ kind: 'res', res: Object.keys(q.deliver)[0] }); return; }
  if (q.zone != null) { const [c, r] = ZONE_CENTER(q.zone); renderer.centerOn(c, r); openPanel({ kind: 'zone', z: q.zone }); return; }
  if (t?.place && G.unlocked(S, t.place)) { startPlace(t.place); return; }
  if (t) { renderer.centerOn(t.c, t.r); ui.hint = { ...t, until: performance.now() + 4000 }; }
}

// --- Fiches (en bas) -----------------------------------------------------------------------------------

function openPanel(p) {
  ui.panel = p; ui.selected = p.kind === 'building' ? p.id : null; ui.tile = p.tile || null; ui.panelTab = 'info';
  if (p.kind !== 'chantier' && p.kind !== 'build' && p.kind !== 'quests') ui.tab = null;
  lastPanel = ''; renderPanel();
}
function closePanel() { ui.panel = null; ui.selected = null; ui.tile = null; ui.confirm = null; $('panel').hidden = true; if (ui.tab) { ui.tab = null; } }
let lastPanel = '';
let panelPointer = false;
function renderPanel() {
  if (!ui.panel) { $('panel').hidden = true; return; }
  if (panelPointer) return;
  const html = panelHtml(ui.panel);
  if (html == null) { closePanel(); return; }
  $('panel').hidden = false;
  $('panel').className = ['build', 'quests', 'chantier', 'shop'].includes(ui.panel.kind) ? 'tall' : '';
  if (html !== lastPanel) { const sc = $('panel-body').scrollTop; $('panel-body').innerHTML = html; $('panel-body').scrollTop = sc; lastPanel = html; }
}
function panelHtml(p) {
  switch (p.kind) {
    case 'building': { const b = G.byId(S, p.id); return b ? (b.type === 'chantier' ? chantierPanel() : b.type === 'comptoir' ? marketPanel(b) : b.type === 'labo' ? laboPanel(b) : buildingPanel(b)) : null; }
    case 'res': return p.res === 'power' ? powerPanel() : p.res === 'poll' ? pollPanel() : resPanel(p.res);
    case 'zone': return zonePanel(p.z);
    case 'tile': return tilePanel(p.tile);
    case 'build': return buildPanel();
    case 'quests': return questsPanel();
    case 'chantier': return chantierPanel();
    case 'chain': return chainPanel(p.res);
    case 'shop': return shopPanel();
    default: return null;
  }
}
function statusLine(b) {
  const d = BUILDINGS[b.type]; const x = G.status(S, b);
  if (b.busy) return `<div class="state work">${b.busy.kind ? '⬆ Amélioration' : '🔨 Construction'} : ${Math.ceil(b.busy.left)} s</div>`;
  if (d.kind === 'warehouse') return `<div class="state ok">🏬 Tout ce qui le touche, ou qui y est relié par la route, va dans ton stock.</div><div class="state ok">📦 Capacité : ${fmt(G.STORAGE_BASE * G.STORAGE_GROWTH ** (b.lvl - 1))} par ressource non dangereuse (${fmt(G.flow(S).cap('bois'))} au total avec tes autres entrepôts).</div>`;
  if (b.type === 'silo') return `<div class="state ok">☣️ Confinement obligatoire pour les matières dangereuses (uranium, combustible, deutérium, tritium, et sur la Lune/Mars le régolithe, l’hélium-3, la glace, le méthane).</div><div class="state ok">📦 Capacité : ${fmt(G.STORAGE_BASE * G.STORAGE_GROWTH ** (b.lvl - 1))} par matière dangereuse (${fmt(G.flow(S).cap('uranium'))} au total avec tes autres silos).</div>`;
  if (b.broken) return `<div class="state bad">🔧 En panne, ne produit plus rien.</div>
    <div class="uprow"><div class="grow"><small>Réparer avec ${ic(b.broken.res)} ${fmt(b.broken.cost)} ${esc(RES[b.broken.res].name.toLowerCase())}</small></div>
    <button class="primary small" data-act="repair" data-id="${b.id}" ${G.canAfford(S, { [b.broken.res]: b.broken.cost }) ? '' : 'disabled'}>🔧 Réparer</button></div>`;
  if (!x) return '';
  if (!x.conn) return '<div class="state bad">🛣️ Pas relié : il doit toucher un entrepôt, ou une route qui mène à un entrepôt.</div>';
  if (!x.cov) return '<div class="state bad">🔌 Pas de courant : relie-le par la route à un moulin ou une centrale (le courant passe par les routes).</div>';
  if (x.full && x.eIn < 0.95) return `<div class="state bad">📦 Stockage plein de ${esc(RES[x.full].name.toLowerCase())} : il tourne à ${Math.round(x.e * 100)} %. <button class="link" data-act="res" data-res="${x.full}">Voir</button></div>`;
  if (x.miss && x.eIn < 0.95) return `<div class="state bad">${ic(x.miss)} Il manque ${esc(RES[x.miss].name.toLowerCase())} : il tourne à ${Math.round(x.e * 100)} %. <button class="link" data-act="res" data-res="${x.miss}">Voir</button></div>`;
  if (d.kw && x.pr < 0.95) return `<div class="state warn">⚡ Courant insuffisant : ${Math.round(x.pr * 100)} %. <button class="link" data-act="res" data-res="power">Voir</button></div>`;
  return '<div class="state ok">✅ En marche</div>';
}
function capHint(type) {
  const cat = G.capCategory(type);
  if (!cat) return ' Construis-en un autre ailleurs pour produire plus.';
  const next = G.capNextTier(S, cat);
  if (!next) return ' Construis-en un autre ailleurs pour produire plus (plafond déjà relevé au maximum).';
  const labo = G.find(S, 'labo');
  return ` Une recherche au labo (${esc(G.CAP_NAMES[cat])}) relève ce plafond.${labo ? ` <button class="link" data-act="goto" data-id="${labo.id}">Voir le labo</button>` : ' Construis un labo pour la débloquer.'}`;
}
function buildingPanel(b) {
  const d = BUILDINGS[b.type]; const rt = G.rates(S, b);
  const up = G.upgradeCost(S, b);
  const rows = [];
  if (Object.keys(rt.prod).length) rows.push(`<div class="rate"><span>Produit</span>${perS(rt.prod)}</div>`);
  if (Object.keys(rt.use).length) rows.push(`<div class="rate"><span>Consomme</span>${perS(rt.use, '−')}</div>`);
  if (rt.kw) rows.push(`<div class="rate"><span>Courant</span><span class="cost">⚡ ${fmtR(rt.kw)} kW</span></div>`);
  if (rt.power) rows.push(`<div class="rate"><span>Électricité</span><span class="cost">⚡ +${fmtR(rt.power)} kW</span><small>par la route</small></div>`);
  const nextP = Object.fromEntries(Object.entries(rt.prod).map(([r, n]) => [r, n * 2]));
  const NO_GROW_TYPES = ['dome', 'port'];
  const grow = d.kind !== 'pylon' && !NO_GROW_TYPES.includes(b.type);
  const cap = G.levelCap(S, b.type); const atCap = b.lvl >= cap;
  const bon = d.prod && G.bonusUnlocked(S);
  const tab = ui.panelTab === 'manage' ? 'manage' : 'info';
  const infoTab = `${statusLine(b)}
    <div class="rates">${rows.join('')}</div>
    ${grow ? (atCap
      ? `<div class="uprow"><div class="grow"><small>Niveau maximum ici (${cap}).${capHint(b.type)}</small></div></div>`
      : `<div class="uprow"><div class="grow"><small>Niveau ${b.lvl + 1}${Number.isFinite(cap) ? ` / ${cap}` : ''} : production ×2${Object.keys(rt.use).length || rt.kw ? ' et consommation ×2' : ''}${Object.keys(nextP).length ? ` → ${perS(nextP)}` : ''}</small><div>${costHtml(up)}</div></div>
      <button class="primary small" data-act="upgrade" data-id="${b.id}" ${G.canAfford(S, up) && !b.busy ? '' : 'disabled'}>⬆ Améliorer</button></div>`) : ''}`;
  const manageTab = `${bon ? `<div class="uprow"><div class="grow"><small>Bonus +5 % sans consommer plus (niveau ${S.bonusUp[b.type] || 0}, pour toutes les ${esc(d.name.toLowerCase())}s)</small><div>${costHtml(G.bonusCost(S, b.type))}</div></div>
      <button class="secondary small" data-act="bonus-up" data-type="${b.type}" ${G.canAfford(S, G.bonusCost(S, b.type)) ? '' : 'disabled'}>✨ +5 %</button></div>` : ''}
    ${buildingTail(b)}`;
  return `<div class="ph"><b>${BICON[b.type] || ''} ${esc(d.name)} <span class="lv">Nv ${b.lvl}${Number.isFinite(cap) ? ` / ${cap}` : ''}</span></b><small>${esc(d.desc)}</small></div>
    <div class="seg cats">
      <button type="button" class="${tab === 'info' ? 'on' : ''}" data-act="panel-tab" data-tab="info">Infos</button>
      <button type="button" class="${tab === 'manage' ? 'on' : ''}" data-act="panel-tab" data-tab="manage">Gérer</button>
    </div>
    ${tab === 'info' ? infoTab : manageTab}`;
}
function buildingTail(b) {
  const d = BUILDINGS[b.type]; const down = G.downgradeRefund(S, b); const refund = G.sellRefund(b);
  return `<div class="row between sellrow">
      ${b.lvl > 1 ? `<button class="ghost small" data-act="downgrade" data-id="${b.id}" ${b.busy ? 'disabled' : ''}>⬇ Rétrograder <span class="refund">${costHtml(down, false)}</span></button>` : '<span></span>'}
      ${!d.fixed && !b.busy ? `<button class="ghost small" data-act="move" data-id="${b.id}">↔ Déplacer</button>` : ''}
      <button class="danger small" data-act="sell" data-id="${b.id}">${ui.confirm === `sell${b.id}` ? 'Vraiment vendre ?' : '🗑 Vendre'} <span class="refund">${costHtml(refund, false)}</span></button>
    </div>
    <p class="muted tiny">Vendre ou rétrograder rembourse 100 % de ce que tu as payé.</p>`;
}
const MARKET_QTY_STEPS = [10, 100, 1000, 10000, 100000, 1000000];
function marketPanel(b) {
  const d = BUILDINGS[b.type]; const m = S.market;
  ui.marketQty ??= {};
  const rows = G.knownRes(S).filter((r) => r !== 'argent' && r !== 'gemme').map((r) => {
    const price = G.marketPrice(S, r); const stock = Math.floor(S.stock[r] || 0);
    const sel = ui.marketQty[r] || 100;
    const sellQty = sel === 'max' ? stock : Math.min(sel, stock);
    const buyQty = sel === 'max' ? Math.floor((S.stock.argent || 0) / (price * 1.15)) : sel;
    const buyCost = Math.round(buyQty * price * 1.15);
    const chip = (q) => `<button class="chip small${sel === q ? ' on' : ''}" type="button" data-act="market-qty" data-res="${r}" data-qty="${q}">${q === 'max' ? 'Max' : fmt(q)}</button>`;
    return `<div class="mrow">
      <span class="mres">${ic(r)} <b>${esc(RES[r].name)}</b><small>${price} ${ic('argent')}/u · stock ${fmt(stock)}</small></span>
      <div class="mchips">${MARKET_QTY_STEPS.map(chip).join('')}${chip('max')}</div>
      <div class="mbtns">
        <button class="ghost small" data-act="market-sell" data-res="${r}" data-qty="${sel}" ${sellQty >= 1 ? '' : 'disabled'}>Vendre ${fmt(sellQty)}</button>
        <button class="secondary small" data-act="market-buy" data-res="${r}" data-qty="${sel}" ${buyQty >= 1 && G.canAfford(S, { argent: buyCost }) ? '' : 'disabled'}>Acheter ${fmt(buyQty)} (${fmt(buyCost)})</button>
      </div></div>`;
  }).join('');
  const offerHtml = m.offer ? `<div class="state warn">📜 Contrat proposé : ${ic(m.offer.res)} ${esc(RES[m.offer.res].name)} à <b>${m.offer.price}</b> ${ic('argent')}/u pendant ${Math.ceil(m.offer.left)} s.
    <div class="row"><button class="primary small" data-act="market-accept">Accepter</button><button class="ghost small" data-act="market-decline">Refuser</button></div></div>` : '';
  const contractHtml = m.contract ? `<div class="state ok">📑 Contrat en cours : ${ic(m.contract.res)} ${esc(RES[m.contract.res].name)} à <b>${m.contract.price}</b> ${ic('argent')}/u, encore ${Math.ceil(m.contract.left)} s.
    <div class="row"><button class="primary small" data-act="market-deliver" data-qty="100" ${(S.stock[m.contract.res] || 0) >= 1 ? '' : 'disabled'}>Livrer 100</button><button class="primary small" data-act="market-deliver" data-qty="all" ${(S.stock[m.contract.res] || 0) >= 1 ? '' : 'disabled'}>Livrer tout</button></div></div>` : '';
  return `<div class="ph"><b>🏦 ${esc(d.name)} <span class="lv">Nv ${b.lvl}</span></b><small>${esc(d.desc)}</small></div>
    <div class="state ok">${ic('argent')} Tu as <b>${fmt(S.stock.argent || 0)}</b> argent.</div>
    ${offerHtml}${contractHtml}
    <p class="muted tiny">Vendre fait un peu baisser le prix, acheter le fait monter ; les deux reviennent seuls vers le prix de base avec le temps.</p>
    <div class="mlist">${rows || '<p class="muted">Débloque une ressource pour pouvoir la vendre.</p>'}</div>
    ${buildingTail(b)}`;
}
function laboPanel(b) {
  const d = BUILDINGS[b.type]; const active = S.research.active; const queue = S.research.queue || [];
  const techName = (t) => {
    if (t === '__road__') return G.ROAD_TIERS[(S.research.roadTier || 0) + 1]?.name || 'Route';
    if (t.startsWith('__cap_')) return G.CAP_NAMES[t.slice(6, -2)] || 'Plafond';
    return BUILDINGS[t]?.name || t;
  };
  const actionBtn = (t, ready, cost) => {
    if (!ready) return '<small class="muted">🔒</small>';
    if (queue.includes(t)) return '<small class="muted">Dans la file</small>';
    if (active) return `<button class="secondary small" data-act="research-queue" data-type="${t}">➕ File d’attente</button>`;
    if (t.startsWith('__cap_')) return `<button class="primary small" data-act="research-cap" data-cat="${t.slice(6, -2)}" ${G.canAfford(S, cost) ? '' : 'disabled'}>🔬 Rechercher</button>`;
    const startAct = t === '__road__' ? 'research-road' : 'research-start';
    return `<button class="primary small" data-act="${startAct}" data-type="${t}" ${G.canAfford(S, cost) ? '' : 'disabled'}>🔬 Rechercher</button>`;
  };
  const list = G.techList().filter((t) => !G.researched(S, t));
  const laboLvl = G.laboLevel(S);
  const rows = list.map((t) => {
    const td = BUILDINGS[t]; const ready = G.techReady(S, t); const cost = G.researchCost(t); const time = G.researchTime(t);
    const missing = G.techPrereqs(t).filter((p) => !G.researched(S, p));
    const needLabLvl = G.researchLabLevel(t); const labLocked = laboLvl < needLabLvl;
    const reqLine = missing.length ? `Requiert : ${missing.map((p) => esc(BUILDINGS[p].name)).join(', ')}`
      : labLocked ? `Labo niveau ${needLabLvl} requis (actuel : ${laboLvl})` : '';
    return `<div class="item two"><span class="vi">${BICON[t] || '🔬'}</span><span><b>${esc(td.name)}</b>
      <small>${duration(time)} · ${costHtml(cost)}</small>
      ${reqLine ? `<small class="muted">${reqLine}</small>` : ''}</span>
      <div class="row">${actionBtn(t, ready, cost)}</div></div>`;
  }).join('');
  const tier = S.research.roadTier || 0;
  const nextRoad = G.ROAD_TIERS[tier + 1];
  const roadReady = !!nextRoad && !queue.includes('__road__');
  const roadHtml = nextRoad ? `<div class="item two"><span class="vi">🛣️</span><span><b>${esc(nextRoad.name)}</b>
      <small>${duration(nextRoad.time)} · ${costHtml(nextRoad.cost)}</small>
      <small class="muted">${esc(nextRoad.desc)}</small></span>
      <div class="row">${actionBtn('__road__', roadReady, nextRoad.cost)}</div></div>` : '';
  const capHtml = ['mine', 'harvest', 'factory'].map((cat) => {
    const next = G.capNextTier(S, cat);
    if (!next) return '';
    const sentinel = `__cap_${cat}__`;
    const ready = G.capResearchReady(S, cat);
    const labLocked = laboLvl < next.labLvl;
    return `<div class="item two"><span class="vi">📈</span><span><b>${esc(G.CAP_NAMES[cat])} +${next.add} niveaux</b>
      <small>${duration(next.time)} · ${costHtml(next.cost)}</small>
      ${labLocked ? `<small class="muted">Labo niveau ${next.labLvl} requis (actuel : ${laboLvl})</small>` : ''}</span>
      <div class="row">${actionBtn(sentinel, ready, next.cost)}</div></div>`;
  }).join('');
  const queueHtml = queue.length ? `<h3>File d’attente</h3><div class="list">${queue.map((t, i) => `<div class="item two"><span class="vi">${t === '__road__' ? '🛣️' : BICON[t] || '🔬'}</span><span><b>${esc(techName(t))}</b></span>
      <div class="row"><button class="ghost small" data-act="research-dequeue" data-i="${i}">✕ Retirer</button></div></div>`).join('')}</div>` : '';
  const up = G.upgradeCost(S, b); const cap = G.levelCap(S, b.type); const atCap = b.lvl >= cap;
  const upHtml = atCap ? '' : `<div class="uprow"><div class="grow"><small>Niveau ${b.lvl + 1}${Number.isFinite(cap) ? ` / ${cap}` : ''} : débloque les recherches qui exigent un labo plus avancé.</small><div>${costHtml(up)}</div></div>
      <button class="primary small" data-act="upgrade" data-id="${b.id}" ${G.canAfford(S, up) && !b.busy ? '' : 'disabled'}>⬆ Améliorer</button></div>`;
  const activeName = active ? (active.road ? G.ROAD_TIERS[(S.research.roadTier || 0) + 1].name : active.cap ? G.CAP_NAMES[active.cap] : BUILDINGS[active.type].name) : '';
  return `<div class="ph"><b>${BICON[b.type] || ''} ${esc(d.name)} <span class="lv">Nv ${b.lvl}</span></b><small>${esc(d.desc)}</small></div>
    ${active ? `<div class="state work">🔬 Recherche en cours : ${esc(activeName)} — ${Math.ceil(active.left)} s
      <button class="link" data-act="research-cancel">Annuler</button></div>` : ''}
    ${upHtml}
    ${queueHtml}
    <h3>Réseau routier</h3>
    <div class="list">${roadHtml || '<p class="muted">Réseau routier au maximum.</p>'}</div>
    <h3>Plafonds de niveau</h3>
    <div class="list">${capHtml || '<p class="muted">Tous les plafonds sont au maximum.</p>'}</div>
    <h3>Bâtiments à découvrir</h3>
    <div class="list">${rows || '<p class="muted">Tout est déjà découvert !</p>'}</div>
    ${buildingTail(b)}`;
}
const goRow = (b, right) => `<button class="gorow" data-act="goto" data-id="${b.id}"><span>${BICON[b.type] || ''} ${esc(bname(b))} · Nv ${b.lvl}</span><small>${right}</small></button>`;
function challengeHtml(res) {
  const c = S.challenge?.active;
  if (c && c.res === res) return `<div class="state work">⏱️ Défi en cours : ${fmt(Math.max(0, c.target - ((S.stats.made[res] || 0) - c.start)))} ${esc(RES[res].name.toLowerCase())} à produire encore, ${Math.ceil(c.left)} s restantes.</div>`;
  if (c) return '';
  if (S.challenge?.cooldown > 0) return `<p class="muted tiny">Défi chronométré : encore ${Math.ceil(S.challenge.cooldown)} s avant d’en relancer un.</p>`;
  const rate = G.flow(S).prod[res] || 0;
  if (rate <= 0) return '';
  return `<div class="row"><button class="secondary small" data-act="challenge-start" data-res="${res}">⏱️ Défi chronométré : produis plus en 90 s, gagne des gemmes</button></div>`;
}
function resPanel(res) {
  const fl = G.resFlow(S, res); const net = fl.prod - fl.use;
  const makers = G.makersOf(res);
  return `<div class="ph"><b>${ic(res)} ${esc(RES[res].name)}</b><small>Stock : <b>${fmt(S.stock[res] || 0)}</b> · bilan <b class="${net < 0 ? 'bad' : 'good'}">${net >= 0 ? '+' : ''}${fmtR(net)}/s</b></small></div>
    <h3>Produit par (+${fmtR(fl.prod)}/s)</h3>${fl.makers.map((m) => goRow(m.b, `+${fmtR(m.rate)}/s`)).join('') || '<p class="muted">Personne pour l’instant.</p>'}
    <h3>Consommé par (−${fmtR(fl.use)}/s)</h3>${fl.users.map((m) => goRow(m.b, `−${fmtR(m.rate)}/s`)).join('') || '<p class="muted">Personne.</p>'}
    <div class="row">${makers.map((t) => `<button class="secondary small" data-act="place" data-type="${t}" ${G.unlocked(S, t) ? '' : 'disabled'}>${BICON[t] || ''} Construire : ${esc(BUILDINGS[t].name)}</button>`).join('')}</div>
    <button class="ghost small wide" data-act="chain" data-res="${res}">🔗 Voir la chaîne complète</button>
    ${challengeHtml(res)}`;
}
function chainPanel(res) {
  const seen = new Set();
  const node = (r, depth) => {
    if (depth > 6) return '';
    const t = G.makersOf(r)[0];
    const fl = G.resFlow(S, r); const ok = fl.prod > 0;
    const head = `<div class="cn ${ok ? 'ok' : 'no'}" style="--d:${depth}"><span>${ok ? '✓' : '✗'} ${ic(r)} <b>${esc(RES[r].name)}</b> ${t ? `<small>← ${esc(BUILDINGS[t].name)}</small>` : ''}</span>
      ${t && !ok ? `<button class="tiny-b" data-act="place" data-type="${t}" ${G.unlocked(S, t) ? '' : 'disabled'}>${G.unlocked(S, t) ? 'Construire' : '🔒'}</button>` : `<small>+${fmtR(fl.prod)}/s</small>`}</div>`;
    if (!t || seen.has(r)) return head;
    seen.add(r);
    return head + Object.keys(BUILDINGS[t].use || {}).map((x) => node(x, depth + 1)).join('');
  };
  return `<div class="ph"><b>🔗 Chaîne : ${esc(RES[res].name)}</b><small>Tout ce qu’il faut, de la récolte au produit fini.</small></div><div class="chain">${node(res, 0)}</div>
    <button class="ghost small" data-act="res" data-res="${res}">← Retour</button>`;
}
function powerPanel() {
  const f = G.flow(S);
  const plants = S.buildings.filter((b) => BUILDINGS[b.type].kind === 'power');
  const users = [...f.st.values()].filter((x) => x.d.kw && x.e > 0);
  return `<div class="ph"><b>⚡ Électricité</b><small>Produite : <b>${fmtR(f.supply)} kW</b> · demandée : <b>${fmtR(f.demand)} kW</b>${f.pr < 1 ? ` · <b class="bad">tout tourne à ${Math.round(f.pr * 100)} %</b>` : ''}</small></div>
    <p class="muted">Le courant passe par les routes : une centrale qui touche une route alimente tous les bâtiments reliés à cette route. Les routes alimentées s’allument en jaune en mode construire.</p>
    <h3>Centrales</h3>${plants.map((b) => goRow(b, `+${fmtR(G.rates(S, b).power * (G.status(S, b)?.eIn ?? 0))} kW`)).join('') || '<p class="muted">Aucune.</p>'}
    <h3>Consommateurs</h3>${users.map((x) => goRow(x.b, `${fmtR(G.rates(S, x.b).kw)} kW`)).join('') || '<p class="muted">Aucun.</p>'}
    <div class="row"><button class="secondary small" data-act="place" data-type="route">🛣️ Tracer des routes</button></div>`;
}
function pollPanel() {
  const f = G.flow(S);
  return `<div class="ph"><b>💨 Pollution</b><small>${fmtR(S.pollution)} · ${f.malus > 0.005 ? `<b class="bad">toute la production −${Math.round(f.malus * 100)} %</b>` : 'pas encore gênante'}</small></div>
    <p class="muted">Au-delà de ${POLL_FREE}, la fumée ralentit un peu tout le monde (−25 % au maximum). Préfère le barrage, la fission puis la fusion au charbon.</p>`;
}
function zonePanel(z) {
  const zz = ZONES[z];
  if (G.zoneOwned(S, z)) return `<div class="ph"><b>🗺️ ${esc(zz.name)}</b><small>Cette zone est à toi.</small></div>`;
  const buy = G.zoneBuyable(S, z);
  return `<div class="ph"><b>${buy ? '🛒' : '🔒'} ${esc(zz.name)}</b><small>${buy ? 'À vendre' : `S’ouvre à l’ère ${ERAS[zz.era].icon} ${esc(ERAS[zz.era].name)}`}</small></div>
    ${zoneContent(z)}
    ${buy ? `<div class="uprow"><div class="grow">${costHtml(G.zoneCost(S, z))}</div><button class="primary small" data-act="buy-zone" data-z="${z}" ${G.canAfford(S, G.zoneCost(S, z)) ? '' : 'disabled'}>Acheter</button></div>` : ''}`;
}
function zoneContent(z) {
  const cnt = {};
  for (const t of S.tiles) if (t.z === z && t.t !== 'herbe' && t.t !== 'eau') cnt[t.t] = (cnt[t.t] || 0) + 1;
  return `<div class="unl">${Object.keys(cnt).map((t) => `<span class="chip">${TERRAIN[t].ore ? ic(TERRAIN[t].ore) : t === 'foret' ? '🌲' : t === 'colline' ? '⛰️' : t === 'sable' ? '🏖️' : '🏘️'} ${esc(TERRAIN[t].name)}</span>`).join('')}</div>`;
}
function tilePanel([c, r]) {
  const t = G.tileAt(S, c, r);
  if (t.obs) {
    const name = { rocher: '🪨 Rocher', buisson: '🌳 Buisson', souche: '🪵 Souche' }[t.obs];
    const cost = G.clearCost(S, c, r);
    const gift = G.clearGift(S, c, r);
    return `<div class="ph"><b>${name}</b><small>Il bloque la case : on ne peut rien construire dessus.</small></div>
      <div class="rate"><span>Coût</span>${costHtml(cost)}</div><div class="rate"><span>Rapporte</span>${Object.entries(gift).map(([k, n]) => `${ic(k)}<b>+${fmt(n)}</b> ${esc(RES[k].name.toLowerCase())}`).join(' ')}</div><div class="rate"><span>Ensuite</span><b>✅ la case est libre pour construire</b></div>
      <div class="uprow"><div class="grow"></div><button class="primary small" data-act="clear" data-c="${c}" data-r="${r}" ${G.canAfford(S, cost) ? '' : 'disabled'}>🧹 Nettoyer</button></div>`;
  }
  return null;
}

// --- Construire -------------------------------------------------------------------------------------

function buildPanel() {
  const types = Object.keys(BUILDINGS).filter((t) => BUILDINGS[t].cat === ui.cat && !BUILDINGS[t].fixed);
  const card = (t) => {
    const d = BUILDINGS[t]; const ok = G.unlocked(S, t);
    if (!ok) {
      if (!G.researched(S, t)) {
        const miss = G.techPrereqs(t).filter((p) => !G.researched(S, p));
        const needLabLvl = G.researchLabLevel(t); const labLocked = G.laboLevel(S) < needLabLvl;
        const txt = miss.length ? `Recherche d’abord : ${miss.map((p) => esc(BUILDINGS[p].name)).join(', ')}`
          : labLocked ? `Labo niveau ${needLabLvl} requis` : 'À rechercher au laboratoire';
        return `<div class="bcard locked"><b>🔒 ${esc(d.name)}</b><small>${txt}</small></div>`;
      }
      return `<div class="bcard locked"><b>🔒 ${esc(d.name)}</b><small>Pas accessible ici pour l’instant.</small></div>`;
    }
    const cost = G.buildCost(S, t);
    const where = d.on ? `sur ${({ foret: 'une forêt', colline: 'une colline', sable: 'un banc de sable', herbe: 'la prairie' })[d.on] || `un gisement de ${RES[d.on].name.toLowerCase()}`}` : 'sur la prairie';
    return `<button class="bcard${S.free[t] ? ' free' : ''}" type="button" data-act="place" data-type="${t}">
      <b>${BICON[t] || ''} ${esc(d.name)}${G.count(S, t) ? ` <small class="n">×${G.count(S, t)}</small>` : ''}</b>
      ${d.prod ? `<small>${perS(d.prod)}</small>` : ''}${d.use ? `<small>${perS(d.use, '−')}</small>` : ''}
      ${d.kw ? `<small>⚡ ${d.kw} kW</small>` : ''}${d.power ? `<small>⚡ +${d.power} kW par la route</small>` : ''}
      <small class="where">${esc(where)}${d.river ? ' · touche la Durance' : ''}</small>
      <span class="price">${S.free[t] ? '<span class="cost">🎁 Offert</span>' : costHtml(cost)}</span></button>`;
  };
  const terrainTools = ui.cat === 'gather' ? `<div class="cards">
      <button class="bcard" type="button" data-act="terrain-clear"><b>🪓 Raser une forêt/colline</b><small class="where">Coût : ${costHtml(G.CLEAR_COST[0])} selon l’ère</small></button>
      <button class="bcard" type="button" data-act="terrain-plant"><b>🌳 Planter un arbre</b><small class="where">Coût : ${costHtml(G.PLANT_COST)}</small></button>
    </div>` : '';
  return `<div class="ph"><b>🔨 Construire</b><small>Chaque nouvel exemplaire coûte un peu plus cher.</small></div>
    <div class="seg cats">${CATS.map((c) => `<button type="button" class="${ui.cat === c.id ? 'on' : ''}" data-act="cat" data-cat="${c.id}">${esc(c.name)}</button>`).join('')}</div>
    ${terrainTools}
    <div class="cards">${types.map(card).join('')}</div>`;
}
function shopPanel() {
  const card = (item) => {
    const cost = { gemme: item.gems }; const ok = G.canAfford(S, cost);
    return `<button class="bcard" type="button" data-act="buy-shop" data-id="${item.id}" ${ok ? '' : 'disabled'}>
      <b>${item.icon} ${esc(item.name)}</b>
      <small>${esc(item.desc)}</small>
      <small class="where">Coût : ${ic('gemme')}${fmt(item.gems)}</small></button>`;
  };
  const exch = (res) => {
    const rate = G.GEM_RATE[res]; const ok = G.canExchangeGems(S, res);
    const cd = G.gemCooldownLeft(S, res);
    const why = cd > 0 ? `Réessaie dans ${Math.ceil(cd)} s` : (S.stock[res] || 0) < rate ? `Il manque ${fmt(rate - (S.stock[res] || 0))}` : null;
    return `<button class="bcard" type="button" data-act="exchange-gems" data-res="${res}" ${ok ? '' : 'disabled'}>
      <b>${ic(res)} ${esc(RES[res].name)}</b>
      <small class="where">${fmt(rate)} ${esc(RES[res].name.toLowerCase())} → ${ic('gemme')}${G.GEM_BATCH}</small>
      <small class="where">Tu as : ${fmt(S.stock[res] || 0)}${why ? ` · ${esc(why)}` : ''}</small></button>`;
  };
  const exchangeable = G.knownRes(S).filter((r) => G.GEM_RATE[r]);
  const windowLeft = Math.max(0, G.GEM_HOURLY_CAP - (S.gemWindow?.amount || 0));
  return `<div class="ph"><b>🛍️ Boutique</b><small>Des avantages payés en gemmes. Jamais d’argent réel.</small></div>
    <div class="state ok">${ic('gemme')} Tu as <b>${fmt(S.stock.gemme || 0)}</b> gemmes.</div>
    <div class="cards">${G.SHOP_ITEMS.map(card).join('')}</div>
    <h3>Changer des ressources en gemmes</h3>
    <p class="muted tiny">Taux fixe, ne monte jamais : plus la ressource est avancée, moins il en faut pour le même lot de gemmes. Une ressource ne se réchange que toutes les 10 min, et au plus ${fmt(G.GEM_HOURLY_CAP)} gemmes par heure (encore ${fmt(windowLeft)} possibles cette heure-ci).</p>
    <div class="cards">${exchangeable.map(exch).join('') || '<p class="muted">Pas encore de ressource à changer.</p>'}</div>`;
}
function startPlace(type) {
  if (!G.unlocked(S, type)) { sfx.play('error'); return; }
  const v = G.validTiles(S, type);
  if (!v.length) {
    const d = BUILDINGS[type];
    toast(d.on && d.on !== 'herbe' ? `Aucune case libre de ce terrain : achète une zone qui en a.` : 'Plus de place libre : nettoie des obstacles ou achète une zone.');
    sfx.play('error'); return;
  }
  ui.place = type; ui.erase = false; closePanel(); ui.tab = null;
  ui.ghost = null;
  if (type !== 'route') {
    // Emplacement proposé : le plus proche du centre de l'écran.
    const H = $('stage').clientHeight; const W = $('stage').clientWidth;
    const mid = renderer.screenToTile(W / 2, H * 0.45);
    v.sort((a, b) => Math.hypot(a[0] - mid.c, a[1] - mid.r) - Math.hypot(b[0] - mid.c, b[1] - mid.r));
    ui.ghost = [v[0][0], v[0][1]];
    const s = G.sizeOfType(type);
    renderer.glideTo(v[0][0] + (s - 1) / 2, v[0][1] + (s - 1) / 2, 0.45);
  }
  sfx.play('click', 0.3);
}
function stopPlace() { ui.place = null; ui.erase = false; ui.ghost = null; ui.moving = null; }
function startMove(b) {
  if (!b || BUILDINGS[b.type].fixed || b.busy) return;
  closePanel(); ui.tab = null; ui.place = b.type; ui.erase = false; ui.moving = b.id; ui.ghost = [b.c, b.r];
  sfx.play('click', 0.3);
}
function confirmPlace() {
  if (!ui.place || !ui.ghost) return;
  const type = ui.place;
  if (ui.moving) { const mb = G.byId(S, ui.moving); if (mb && G.moveBuilding(S, mb, ui.ghost[0], ui.ghost[1])) { vibe(20); stopPlace(); } return; }
  const b = G.build(S, type, ui.ghost[0], ui.ghost[1]);
  if (b) { vibe(20); stopPlace(); }
}
function renderPlacebar() {
  if (ui.terrainTool) {
    $('placebar').hidden = false;
    const html = ui.terrainTool === 'clear'
      ? `<span><b>🪓 Raser une forêt/colline</b><small>Touche une forêt ou une colline. Coût selon l’ère.</small></span><button class="primary small" data-act="terrain-done">Terminé</button>`
      : `<span><b>🌳 Planter un arbre</b><small>Touche une case d’herbe libre. ${costHtml(G.PLANT_COST)}</small></span><button class="primary small" data-act="terrain-done">Terminé</button>`;
    if ($('placebar')._h !== html) { $('placebar').innerHTML = html; $('placebar')._h = html; }
    return;
  }
  const show = !!ui.place;
  $('placebar').hidden = !show;
  if (!show) return;
  const d = BUILDINGS[ui.place];
  const html = ui.place === 'route'
    ? `<span><b>🛣️ Routes</b><small>${ui.erase ? 'Touche une route pour l’enlever' : 'Glisse le doigt pour tracer. Gratuit ! Pont sur la Durance : ${costHtml(G.bridgeCost())}'}</small></span><button class="ghost small" data-act="erase">${ui.erase ? '✏️ Tracer' : '🧽 Gomme'}</button><button class="primary small" data-act="place-done">Terminé</button>`
    : (() => {
      const err = ui.ghost ? G.placeError(S, ui.place, ui.ghost[0], ui.ghost[1], ui.moving) : 'choisis un emplacement';
      const cost = ui.moving ? {} : G.buildCost(S, ui.place); const rich = G.canAfford(S, cost);
      const why = err ? `<em class="bad">❌ ${esc(err)}</em>` : !rich ? `<em class="bad">Il manque : ${G.missing(S, cost).map((r) => esc(RES[r].name.toLowerCase())).join(', ')}</em>` : 'Glisse-le ou touche la carte pour le déplacer';
      return `<span><b>${BICON[ui.place] || ''} ${ui.moving ? 'Déplacer : ' : ''}${esc(d.name)}</b><small>${ui.moving ? 'Gratuit, il garde son niveau' : S.free[ui.place] ? '🎁 offert' : costHtml(cost)}</small><small>${why}</small></span>
        <button class="ghost small round" data-act="place-done" aria-label="Annuler">✖</button>
        <button class="primary small round ok" data-act="place-ok" aria-label="Construire" ${err || !rich ? 'disabled' : ''}>✔</button>`;
    })();
  if ($('placebar')._h !== html) { $('placebar').innerHTML = html; $('placebar')._h = html; }
}

// --- Quêtes et chantier (onglets) ---------------------------------------------------------------------

function dailyPanel() {
  const d = G.dailyCheck(S);
  const rows = Object.keys(G.DAILY_TARGETS).map((k) => {
    const target = G.DAILY_TARGETS[k]; const have = d[k] || 0; const done = have >= target; const claimed = d.claimed.includes(k);
    return `<div class="item two${claimed ? ' got' : ''}"><span class="vi">${k === 'sell' ? '🏦' : k === 'build' ? '🏗️' : '⬆'}</span><span><b>${esc(G.DAILY_LABEL[k])}</b>
      <i class="bar"><i style="width:${Math.round(Math.min(1, have / target) * 100)}%"></i></i>
      <small>${fmt(Math.min(have, target))} / ${fmt(target)} · Récompense : ${Object.entries(G.DAILY_REWARD[k]).map(([r, n]) => `${ic(r)}${fmt(n)}`).join(' ')}</small></span>
      <div class="row">${claimed ? '<small class="muted">✅</small>' : done ? `<button class="primary small" data-act="daily-claim" data-kind="${k}">Récupérer</button>` : ''}</div></div>`;
  }).join('');
  return `<h3>Quêtes du jour</h3><div class="list">${rows}</div>`;
}
function questsPanel() {
  const all = Q.questList(S); const done = S.quests.claimed.length;
  return `<div class="ph"><b>📜 Quêtes</b><small>${done} réussies sur ${all.length}</small></div>
    ${dailyPanel()}
    <div class="list">${Q.activeQuests(S).map((q) => {
    const ready = Q.questReady(S, q);
    return `<div class="item two${ready ? ' got' : ''}"><span class="vi">${q.icon}</span><span><b>${esc(q.text)}</b>
      ${q.deliver ? `<small>À livrer : ${costHtml(q.deliver)}</small>` : `<i class="bar"><i style="width:${Math.round(q.progress(S) * 100)}%"></i></i>`}
      <small>Récompense : ${Object.entries(q.reward || {}).map(([r, n]) => `${ic(r)}${fmt(n)}`).join(' ')} ${q.extraText ? esc(q.extraText) : ''}</small></span>
      <div class="row">${ready ? `<button class="primary small" data-act="quest-claim" data-q="${q.id}">${q.deliver ? 'Livrer' : 'Récupérer'}</button>` : `<button class="ghost small" data-act="quest-hint" data-q="${q.id}">Où ?</button>`}</div></div>`;
  }).join('')}</div>
    <h3>Villages</h3><p class="muted">${TOWNS.map((t) => esc(t.name)).join(', ')} : ils passent des commandes. Livre-les pour recevoir des ressources, et parfois une zone.</p>`;
}
function chantierPanel() {
  const st = G.curStage(S);
  const all = G.stages(S);
  const eraDots = S.site === 'cadarache' ? `<div class="eras">${ERAS.map((e, i) => `${i ? '<i></i>' : ''}<span class="${i < G.era(S) ? 'done' : i === G.era(S) ? 'cur' : ''}" title="${esc(e.name)}">${e.icon}</span>`).join('')}</div>` : '';
  if (!st) return `<div class="ph"><b>🏁 Chantier terminé !</b><small>${esc(SITES[S.site].name)}</small></div>${eraDots}<div class="row center"><button class="primary" data-act="world">🌍 Et maintenant ?</button></div>`;
  const next = Object.keys(BUILDINGS).filter((t) => { const u = BUILDINGS[t].unlock; const lv = G.unlockLevel(S); return u != null && u > lv && u <= lv + (S.site === 'cadarache' ? 1 : 2) && !G.researched(S, t); });
  const needs = Object.entries(st.need).map(([r, n]) => {
    const have = S.stock[r] || 0; const p = Math.min(1, have / n); const fl = G.resFlow(S, r); const net = fl.prod - fl.use;
    const eta = have < n && net > 0 ? ` · ${duration((n - have) / net)}` : '';
    return `<button class="need" data-act="res" data-res="${r}">${ic(r)}<span><b>${esc(RES[r].name)}</b><small>${fmt(have)} / ${fmt(n)}${eta}</small></span><i class="bar"><i style="width:${Math.round(p * 100)}%"></i></i></button>`;
  }).join('');
  const zones = ZONES.map((z, i) => (G.zoneBuyable(S, i) ? `<button class="gorow" data-act="zone" data-z="${i}"><span>🛒 ${esc(z.name)}</span><small>${costHtml(z.cost)}</small></button>` : '')).join('');
  return `<div class="ph"><b>🏗️ ${esc(st.name)}</b><small>Étape ${S.stage + 1} sur ${all.length}${S.site === 'cadarache' ? ` · ${ERAS[st.era].icon} ${esc(ERAS[st.era].name)}` : ` · ${SITES[S.site].flag} ${esc(SITES[S.site].name)}`}</small></div>
    ${eraDots}
    <div class="needs">${needs}</div>
    ${S.stageBusy ? `<div class="state work">🏗️ Construction : ${Math.ceil(S.stageBusy.left)} s</div>` : `<button class="primary wide" data-act="pay-stage" ${G.stageReady(S) ? '' : 'disabled'}>${G.stageReady(S) ? '✅ Payer l’étape' : 'Il manque encore des ressources'}</button>`}
    ${next.length ? `<p class="muted">À rechercher au labo pour cette ère : ${next.map((t) => `${BICON[t] || ''} ${esc(BUILDINGS[t].name)}`).join(', ')}</p>` : ''}
    ${zones ? `<h3>Zones à vendre</h3>${zones}` : ''}`;
}
function openTab(tab) {
  if (ui.tab === tab) { closePanel(); return; }
  stopPlace();
  ui.tab = tab; ui.selected = null;
  ui.panel = { kind: tab }; lastPanel = ''; renderPanel();
  if (tab === 'chantier') { const ch = G.find(S, 'chantier'); renderer.centerOn(ch.c + 1.5, ch.r + 1.5, 0.3); }
}

// --- Modales, histoire, réglages ------------------------------------------------------------------------

function showModal(html, cls = '', closable = true) { $('modal-body').innerHTML = html; $('modal-body').className = cls; $('modal-x').hidden = !closable; $('modal').hidden = false; }
function closeModal() { $('modal').hidden = true; }
function runNext(next) { if (next === 'world') worldModal(); else if (next === 'era-intro') { closeModal(); eraIntro(); } else closeModal(); }
function settingsModal() {
  const v = sfx.volumes();
  showModal(`<h2>⚙ Réglages</h2>
    <div class="settings">
      <label>🎵 Musique <input type="range" min="0" max="100" value="${Math.round(v.music * 100)}" data-vol="music" /></label>
      <label>🔊 Bruitages <input type="range" min="0" max="100" value="${Math.round(v.sfx * 100)}" data-vol="sfx" /></label>
      <label class="check"><input type="checkbox" data-act="vibe" ${pref('gotc_vibe', '1') === '1' ? 'checked' : ''} /> 📳 Vibrations légères</label>
      <label class="check"><input type="checkbox" data-act="dark" ${pref('gotc_dark', '0') === '1' ? 'checked' : ''} /> 🌙 Mode sombre</label>
    </div>
    <div class="row center">
      ${IS_PWA ? '' : '<button class="secondary small" data-act="fullscreen">⛶ Plein écran</button>'}
      ${connected ? '<button class="ghost small" data-act="signout">Se déconnecter</button>' : '<button class="ghost small" data-act="signin">☁️ Sauvegarde cloud</button>'}
      <button class="ghost small" data-act="save">Sauvegarder</button>
      ${connected ? `<button class="ghost small" data-act="restore-cloud">${ui.confirmRestore ? 'Vraiment écraser la partie en cours ?' : '⬇️ Restaurer depuis le cloud'}</button>` : ''}
      <button class="ghost small" data-act="tuto-replay">👷 Revoir le tutoriel</button>
      <button class="ghost small" data-act="update">🔄 Mettre à jour le jeu</button>
    </div>
    <p class="muted">Astuce : ajoute le jeu à l’écran d’accueil pour l’avoir comme une appli.</p>
    <div class="row center"><button class="danger small" data-act="reset">${ui.confirmReset ? 'Vraiment tout effacer ?' : 'Recommencer à zéro'}</button><button class="primary" data-act="modal-close">Fermer</button></div>
    <p class="muted tiny">Version ${VERSION} · Modèles 3D : Kenney et KayKit (CC0). Musique générée en direct.</p>`);
}
function returnModal(res) {
  const gains = Object.entries(res.gains).sort((a, b) => RES[b[0]].tier - RES[a[0]].tier);
  showModal(`<div class="celebrate">🌙</div><h2>Bon retour !</h2>
    <p class="muted">Pendant ${duration(res.seconds)}, tes usines ont continué sans toi${res.seconds >= 8 * 3600 - 1 ? ' (8 h au maximum)' : ''}.</p>
    ${gains.length ? `<div class="unl">${gains.map(([k, n]) => `<span class="chip">${ic(k)} +${fmt(n)}</span>`).join('')}</div>` : '<p>Rien de neuf : rien ne tournait.</p>'}
    <div class="row center"><button class="primary" data-act="modal-close">Super !</button></div>`);
}
function worldModal() {
  const done = new Set([...(S.meta.done || []), ...(G.curStage(S) ? [] : [S.site])]);
  const worldDone = WORLD_ORDER.every((k) => done.has(k));
  if (worldDone && !G.worldNetworkDone(S)) { networkModal(); return; }
  if (worldDone && G.worldNetworkDone(S) && !G.moonDone(S)) { moonModal(); return; }
  if (worldDone && G.moonDone(S) && !G.marsDone(S)) { marsModal(); return; }
  const pin = (k) => { const s = SITES[k]; const ok = done.has(k); return `<button class="pin ${ok ? 'ok' : ''}" style="left:${s.x}%;top:${s.y}%" data-act="${ok ? '' : 'site'}" data-site="${k}">${s.flag}</button>`; };
  const stars = (k) => { const n = ok3(k); return n ? `<small class="rep">${'⭐'.repeat(n)}${'☆'.repeat(3 - n)}</small>` : ''; };
  const ok3 = (k) => Math.min(3, (S.meta.rep || {})[k] || (done.has(k) ? 3 : 0));
  const card = (k) => { const s = SITES[k]; const ok = done.has(k); return `<button class="site ${ok ? 'ok' : ''}" data-act="${ok ? '' : 'site'}" data-site="${k}" ${ok ? 'disabled' : ''}><span>${s.flag}</span><span><b>${esc(s.name)}${ok ? ' ✓' : ''}</b><small>${esc(s.constraint)}</small>${stars(k)}</span></button>`; };
  const moonMsg = G.marsDone(S) ? 'Le réseau mondial, la base lunaire et la base martienne sont tous achevés. Bravo, l’aventure continue !'
    : G.moonDone(S) ? 'Le réseau mondial est en place et la base lunaire est achevée. La suite (Mars) arrive bientôt.'
    : 'Le réseau mondial est en place, le satellite est lancé. La suite (la Lune) arrive bientôt.';
  showModal(`<h2>${worldDone ? '🌐 Le réseau mondial !' : '🌍 Des centrales dans le monde'}</h2>
    <p class="muted">${worldDone ? moonMsg : 'Choisis un pays membre d’ITER : nouvelle carte, avec sa contrainte. Chaque centrale finie donne +15 % de production pour toujours.'}</p>
    ${worldDone ? '' : `<div class="worldmap">${WORLD_ORDER.map(pin).join('')}</div><div class="sites">${WORLD_ORDER.map(card).join('')}</div>`}
    <div class="row center"><button class="ghost" data-act="modal-close">Plus tard</button></div>`, 'wide');
}
// --- La Lune (phase 4) : préparation puis départ, payés avec les crédits du réseau mondial -----------
function moonModal() {
  const st = G.networkState(S);
  const ready = G.canLaunchMoon(S);
  showModal(`<h2>🌕 Direction la Lune</h2>
    <p class="muted">Dôme pressurisé, régolithe et hélium-3 lunaire : une base à part, gravité réduite, à préparer avec les crédits du réseau mondial.</p>
    <div class="row center netcredits">🔌 <b>${fmt(st.credits)}</b> / ${fmt(G.MOON_PREP_COST)} crédits de réseau</div>
    <div class="row center"><button class="primary wide" data-act="moon-launch" ${ready ? '' : 'disabled'}>🚀 Préparer et décoller (${fmt(G.MOON_PREP_COST)})</button></div>
    <div class="row center"><button class="ghost" data-act="modal-close">Plus tard</button></div>`, 'wide');
}
// --- Mars (phase 5) : même principe, une fois la base lunaire achevée -------------------------------
function marsModal() {
  const st = G.networkState(S);
  const ready = G.canLaunchMars(S);
  showModal(`<h2>🔴 Direction Mars</h2>
    <p class="muted">Dôme pressurisé, glace d’eau et méthane (réaction de Sabatier) pour le vol retour : à préparer avec les crédits du réseau mondial.</p>
    <div class="row center netcredits">🔌 <b>${fmt(st.credits)}</b> / ${fmt(G.MARS_PREP_COST)} crédits de réseau</div>
    <div class="row center"><button class="primary wide" data-act="mars-launch" ${ready ? '' : 'disabled'}>🚀 Préparer et décoller (${fmt(G.MARS_PREP_COST)})</button></div>
    <div class="row center"><button class="ghost" data-act="modal-close">Plus tard</button></div>`, 'wide');
}
// --- Réseau mondial (phase 3) : relier les 8 sites sur la carte, puis lancer le satellite -----------
function networkModal() {
  const nodes = ['cadarache', ...WORLD_ORDER];
  const st = G.networkState(S);
  const connected = G.networkConnected(S);
  const pin = (k) => { const s = SITES[k]; const sel = ui.netSel === k; return `<button class="pin net ${sel ? 'sel' : ''}" style="left:${s.x}%;top:${s.y}%" data-act="net-pin" data-site="${k}">${s.flag}</button>`; };
  const lines = [];
  for (const k of st.linked) { const [a, b] = k.split('|'); const sa = SITES[a]; const sb = SITES[b]; lines.push(`<line x1="${sa.x}" y1="${sa.y}" x2="${sb.x}" y2="${sb.y}" />`); }
  if (ui.netSel) { const sa = SITES[ui.netSel]; lines.push(`<circle class="selc" cx="${sa.x}" cy="${sa.y}" r="3" />`); }
  showModal(`<h2>🌐 Réseau mondial</h2>
    <p class="muted">Relie les 8 sites entre eux avec les crédits de réseau, générés en continu par les centrales finies. Une fois tout connecté, lance le satellite de communication.</p>
    <div class="row center netcredits">🔌 <b>${fmt(st.credits)}</b> crédits de réseau</div>
    <div class="worldmap net"><svg viewBox="0 0 100 100" preserveAspectRatio="none">${lines.join('')}</svg>${nodes.map(pin).join('')}</div>
    ${ui.netSel ? `<p class="muted center">Touche un autre site pour tracer une ligne depuis ${esc(SITES[ui.netSel].name)}.</p>` : '<p class="muted center">Touche un premier site pour commencer une liaison.</p>'}
    ${connected ? `<div class="row center"><button class="primary wide" data-act="net-satellite" ${st.credits >= G.SATELLITE_COST ? '' : 'disabled'}>🛰️ Lancer le satellite (${fmt(G.SATELLITE_COST)})</button></div>` : ''}
    <div class="row center"><button class="ghost" data-act="modal-close">Plus tard</button></div>`, 'wide');
}
let storyLines = null; let storyIdx = 0; let storyThen = null;
function playStory(title, lines, then) { storyLines = lines; storyIdx = 0; storyThen = then; $('story-title').textContent = title || ''; showStoryLine(); }
function showStoryLine() {
  const [who, text] = storyLines[storyIdx]; const c = CAST[who];
  $('story-avatar').innerHTML = avatarHtml(who);
  $('story-name').textContent = c.name; $('story-role').textContent = c.role;
  $('story-text').textContent = text;
  $('story-next').textContent = storyIdx === storyLines.length - 1 ? 'OK' : 'Suivant';
  $('story').hidden = false;
}
function nextStory() {
  sfx.unlock(); sfx.play('click', 0.3);
  storyIdx += 1;
  if (storyIdx < storyLines.length) { showStoryLine(); return; }
  $('story').hidden = true; storyLines = null;
  const t = storyThen; storyThen = null; t?.();
}
function eraIntro(then) {
  const key = S.site === 'cadarache' ? `era${G.era(S)}` : `site-${S.site}`;
  if ((S.story || []).includes(key)) { then?.(); return; }
  S.story = [...(S.story || []), key];
  if (S.site === 'cadarache') { const e = ERA_STORY[G.era(S)]; playStory(e.title, e.lines, then); }
  else { const l = SITE_LINES[S.site]; playStory(`${SITES[S.site].flag} ${SITES[S.site].name}`, [l, ['camille', SITES[S.site].constraint]], then); }
}

// --- Actions -------------------------------------------------------------------------------------------

function selectBuilding(b) {
  if (b.type === 'chantier') { openTab('chantier'); return; }
  openPanel({ kind: 'building', id: b.id });
  focusBuilding(b);
}
/** Garde le bâtiment choisi au milieu de la carte encore visible (au-dessus de la fiche). */
function focusBuilding(b) {
  const ctr = G.center(b); const H = $('stage').clientHeight || window.innerHeight;
  const top = $('panel').hidden ? H : $('panel').getBoundingClientRect().top - $('stage').getBoundingClientRect().top;
  const fy = Math.max(0.18, Math.min(0.5, (top / 2 + 20) / H));
  renderer.glideTo(ctr.c, ctr.r, fy);
}
function onTap(c, r, bid) {
  vibe(6);
  if (ui.terrainTool) {
    const ok = ui.terrainTool === 'clear' ? G.clearTerrain(S, c, r) : G.plantForest(S, c, r);
    if (ok) { vibe(15); renderer.popAt(c, r, ui.terrainTool === 'clear' ? '🪓' : '🌳'); }
    return;
  }
  if (ui.place) {
    if (ui.place === 'route') { if (ui.erase) G.removeRoad(S, c, r); else G.build(S, 'route', c, r); return; }
    const type = ui.place;
    const [ac, ar] = G.anchorFor(S, type, c, r, ui.moving);
    // Pendant le tutoriel, toucher la forêt construit tout de suite ; sinon on déplace l'aperçu.
    if (tutorial.active()) { ui.ghost = [ac, ar]; confirmPlace(); return; }
    ui.ghost = [ac, ar]; sfx.play('click', 0.25);
    return;
  }
  const b = bid ? G.byId(S, bid) : G.buildingAt(S, c, r);
  if (b) { selectBuilding(b); return; }
  const t = G.tileAt(S, c, r);
  if (!t) { closePanel(); return; }
  if (!G.zoneOwned(S, t.z)) { openPanel({ kind: 'zone', z: t.z }); return; }
  if (t.obs) { openPanel({ kind: 'tile', tile: [c, r] }); return; }
  const h = G.harvest(S, c, r);
  if (h) { renderer.popAt(c, r, `+${h.n}<img src="${RES[h.res].img}" alt="" />`); closePanel(); return; }
  closePanel();
}

function handleAct(el) {
  const act = el.dataset.act; const id = Number(el.dataset.id);
  sfx.unlock();
  if (act !== 'sell') ui.confirm = null;
  switch (act) {
    case 'close': closePanel(); break;
    case 'modal-close': closeModal(); break;
    case 'cat': ui.cat = el.dataset.cat; break;
    case 'panel-tab': ui.panelTab = el.dataset.tab; renderPanel(); break;
    case 'place': startPlace(el.dataset.type); break;
    case 'place-done': stopPlace(); break;
    case 'place-ok': confirmPlace(); break;
    case 'move': startMove(G.byId(S, id)); break;
    case 'erase': ui.erase = !ui.erase; break;
    case 'upgrade': { const b = G.byId(S, id); if (b && G.upgrade(S, b)) vibe(10); break; }
    case 'downgrade': { const b = G.byId(S, id); if (b) G.downgrade(S, b); break; }
    case 'sell': { const b = G.byId(S, id); if (!b) break; if (ui.confirm !== `sell${id}`) { ui.confirm = `sell${id}`; break; } ui.confirm = null; G.sell(S, b); closePanel(); break; }
    case 'bonus-up': G.buyBonus(S, el.dataset.type); break;
    case 'res': if (ui.panel?.kind === 'res' && ui.panel.res === el.dataset.res && el.closest('#resbar')) closePanel(); else { stopPlace(); openPanel({ kind: 'res', res: el.dataset.res }); } break;
    case 'res-toggle': ui.resExpanded = !ui.resExpanded; lastRes = ''; renderResbar(); break;
    case 'chain': openPanel({ kind: 'chain', res: el.dataset.res }); break;
    case 'goto': { const b = G.byId(S, id); if (b) selectBuilding(b); break; }
    case 'zone': { const z = Number(el.dataset.z); renderer.centerOn(...ZONE_CENTER(z)); openPanel({ kind: 'zone', z }); break; }
    case 'buy-zone': if (G.buyZone(S, Number(el.dataset.z))) closePanel(); break;
    case 'buy-shop': if (G.buyShopItem(S, el.dataset.id)) { vibe(20); toast('Acheté !', true); renderPanel(); } break;
    case 'exchange-gems': if (G.exchangeForGems(S, el.dataset.res)) { vibe(20); toast(`+${G.GEM_BATCH} gemmes`, true); renderPanel(); } break;
    case 'terrain-clear': ui.terrainTool = 'clear'; closePanel(); ui.tab = null; sfx.play('click', 0.3); break;
    case 'terrain-plant': ui.terrainTool = 'plant'; closePanel(); ui.tab = null; sfx.play('click', 0.3); break;
    case 'terrain-done': ui.terrainTool = null; break;
    case 'market-qty': { ui.marketQty ??= {}; ui.marketQty[el.dataset.res] = el.dataset.qty === 'max' ? 'max' : Number(el.dataset.qty); renderPanel(); break; }
    case 'market-sell': { const r = el.dataset.res; const qty = el.dataset.qty === 'max' ? Math.floor(S.stock[r] || 0) : Number(el.dataset.qty); const rev = G.sellAtMarket(S, r, qty); if (rev) { vibe(10); toast(`+${fmt(rev)} argent`, true); renderPanel(); } break; }
    case 'market-buy': { const r = el.dataset.res; const qty = el.dataset.qty === 'max' ? Math.floor((S.stock.argent || 0) / (G.marketPrice(S, r) * 1.15)) : Number(el.dataset.qty); if (qty >= 1 && G.buyAtMarket(S, r, qty)) { vibe(10); toast(`+${fmt(qty)} ${RES[r].name.toLowerCase()}`, true); renderPanel(); } break; }
    case 'market-accept': if (G.acceptMarketOffer(S)) { vibe(20); renderPanel(); } break;
    case 'market-decline': G.declineMarketOffer(S); renderPanel(); break;
    case 'market-deliver': { const qty = el.dataset.qty === 'all' ? Math.floor(S.stock[S.market.contract?.res] || 0) : Number(el.dataset.qty); const rev = G.sellToContract(S, qty); if (rev) { vibe(10); toast(`+${fmt(rev)} argent`, true); renderPanel(); } break; }
    case 'clear': { const c = Number(el.dataset.c); const r = Number(el.dataset.r); const gift = G.clearObstacle(S, c, r); if (gift) { closePanel(); renderer.popAt(c, r, Object.entries(gift).map(([k, n]) => `${ic(k)}<b>+${fmt(n)}</b>`).join(' ')); } break; }
    case 'pay-stage': if (G.payStage(S)) { vibe(30); toast('Étape payée : le chantier démarre !', true); } break;
    case 'quest-claim': claimQuest(el.dataset.q); break;
    case 'repair': { const b = G.byId(S, id); if (b && G.repairBuilding(S, b.id)) { vibe(20); toast('Réparé !', true); } break; }
    case 'daily-claim': { if (G.claimDaily(S, el.dataset.kind)) { vibe(20); toast('Récompense récupérée !', true); } break; }
    case 'research-start': { if (G.startResearch(S, el.dataset.type)) { vibe(20); toast('Recherche lancée !', true); } break; }
    case 'research-road': { if (G.startRoadResearch(S)) { vibe(20); toast('Recherche lancée !', true); } break; }
    case 'research-cap': { if (G.startCapResearch(S, el.dataset.cat)) { vibe(20); toast('Recherche lancée !', true); } break; }
    case 'research-cancel': { if (G.cancelResearch(S)) { vibe(10); toast('Recherche annulée, ressources remboursées.'); } break; }
    case 'research-queue': { if (G.queueResearch(S, el.dataset.type)) { vibe(10); toast('Ajouté à la file d’attente.', true); } break; }
    case 'research-dequeue': { G.dequeueResearch(S, Number(el.dataset.i)); break; }
    case 'challenge-start': { if (G.startChallenge(S, el.dataset.res)) { vibe(20); toast('Défi lancé !', true); } break; }
    case 'quest-hint': questHint(el.dataset.q); break;
    case 'bonus': { const r = G.claimBonus(S); if (r) { vibe(30); toast(r.gift ? `${r.def.icon} ${Object.entries(r.gift).map(([k, n]) => `+${fmt(n)} ${RES[k].name.toLowerCase()}`).join(', ')}` : `${r.def.icon} Production ×2 pendant 3 min !`, true); } break; }
    case 'era-intro': closeModal(); eraIntro(); break;
    case 'world': worldModal(); break;
    case 'moon-launch': { if (G.launchMoon(S)) { S = G.startSite(S, 'lune'); renderer.resetGround(); closeModal(); closePanel(); renderer.fit(); centerStart(); sfx.setMusicEra(4); eraIntro(); persist(); } break; }
    case 'mars-launch': { if (G.launchMars(S)) { S = G.startSite(S, 'mars'); renderer.resetGround(); closeModal(); closePanel(); renderer.fit(); centerStart(); sfx.setMusicEra(4); eraIntro(); persist(); } break; }
    case 'diplo-pick': { if (G.pickDiplo(S, el.dataset.id)) { vibe(20); lastDiplo = ''; } break; }
    case 'net-pin': {
      const k = el.dataset.site;
      if (!ui.netSel) { ui.netSel = k; networkModal(); }
      else if (ui.netSel === k) { ui.netSel = null; networkModal(); }
      else { if (G.buildLink(S, ui.netSel, k)) vibe(30); ui.netSel = null; networkModal(); persist(); }
      break;
    }
    case 'net-satellite': { if (G.launchSatellite(S)) { vibe(40); closeModal(); toast('🛰️ Satellite de communication lancé : le réseau mondial est en service !', true); } persist(); break; }
    case 'tech-accept': { G.acceptTechOffer(S); runNext(el.dataset.next); persist(); break; }
    case 'tech-decline': { G.declineTechOffer(S); runNext(el.dataset.next); persist(); break; }
    case 'site': { const k = el.dataset.site; if (!SITES[k]) break; S = G.startSite(S, k); renderer.resetGround(); closeModal(); closePanel(); renderer.fit(); centerStart(); sfx.setMusicEra(4); eraIntro(); persist(); break; }
    case 'fullscreen': toggleFullscreen(); break;
    case 'tuto-start': closeModal(); stopPlace(); closePanel(); tutorial.start(0); break;
    case 'tuto-skip': closeModal(); tutorial.finish(); break;
    case 'update': forceUpdate(); break;
    case 'tuto-replay': closeModal(); stopPlace(); closePanel(); tutorial.start(0); break;
    case 'vibe': setPref('gotc_vibe', el.checked ? '1' : '0'); break;
    case 'dark': setPref('gotc_dark', el.checked ? '1' : '0'); applyDark(); break;
    case 'save': persist(true); break;
    case 'signin': closeModal(); $('auth-modal').showModal(); preloadGoogleSignIn(); break;
    case 'signout': signOut(); connected = false; closeModal(); break;
    case 'reset': if (!ui.confirmReset) { ui.confirmReset = true; settingsModal(); } else resetAll(); break;
    case 'restore-cloud':
      if (!ui.confirmRestore) { ui.confirmRestore = true; settingsModal(); }
      else { ui.confirmRestore = false; closeModal(); restoreFromCloud(); }
      break;
    default: break;
  }
  lastPanel = '';
  renderPanel();
}

async function forceUpdate() {
  toast('Mise à jour en cours…');
  await persist();
  const files = ['index.html', 'css/game.css', 'js/main.js', 'js/auth.js', 'js/save.js', 'js/config.js',
    ...['audio', 'data', 'quests', 'render', 'sim', 'story', 'tutorial', 'world'].map((f) => `js/game/${f}.js`)];
  try {
    const regs = await navigator.serviceWorker?.getRegistrations?.() || [];
    await Promise.all(regs.map((r) => r.unregister()));
    if (window.caches) await Promise.all((await caches.keys()).map((k) => caches.delete(k)));
    await Promise.all(files.map((f) => fetch(f, { cache: 'reload' }).catch(() => {})));
  } catch (err) { console.warn(err); }
  location.reload();
}
async function resetAll() {
  try { for (const k of Object.keys(localStorage)) if (k.startsWith('gotc') && !k.startsWith('gotc_vol') && k !== 'gotc_vibe') localStorage.removeItem(k); } catch { /* ignore */ }
  S = createGame(); S.freshStart = true;
  await persist();
  location.reload();
}
function toggleFullscreen() {
  const d = document;
  if (d.fullscreenElement) d.exitFullscreen?.(); else d.documentElement.requestFullscreen?.({ navigationUI: 'hide' }).catch(() => toast('Plein écran indisponible ici : ajoute le jeu à l’écran d’accueil.'));
}

// --- Entrées : tap, glisser, pincer, molette ; tracé des routes au doigt ------------------------------------

function bindInput() {
  const stage = $('stage');
  const pts = new Map();
  let moved = 0; let pinch = 0; let downEl = null; let painting = false; let lastPaint = ''; let dragGhost = false;
  const tileOf = (e) => { const rect = stage.getBoundingClientRect(); return renderer.screenToTile(e.clientX - rect.left, e.clientY - rect.top); };
  const paint = (e) => { const t = tileOf(e); const k = `${t.c},${t.r}`; if (k === lastPaint) return; lastPaint = k; if (ui.erase) G.removeRoad(S, t.c, t.r); else if (!G.placeError(S, 'route', t.c, t.r)) G.build(S, 'route', t.c, t.r); };
  stage.addEventListener('pointerdown', (e) => {
    downEl = e.target.closest?.('[data-bid],[data-zone],[data-bonus]') || null;
    stage.setPointerCapture(e.pointerId);
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pts.size === 1) {
      moved = 0; painting = ui.place === 'route' && !downEl; lastPaint = ''; if (painting) { sfx.unlock(); paint(e); }
      dragGhost = false;
      if (ui.place && ui.place !== 'route' && ui.ghost) {
        const t = tileOf(e); const s = G.sizeOfType(ui.place);
        dragGhost = t.c >= ui.ghost[0] - 1 && t.c < ui.ghost[0] + s + 1 && t.r >= ui.ghost[1] - 1 && t.r < ui.ghost[1] + s + 1;
      }
    }
    if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch = Math.hypot(a.x - b.x, a.y - b.y); moved = 99; painting = false; }
  });
  stage.addEventListener('pointermove', (e) => {
    const p = pts.get(e.pointerId);
    if (!p) return;
    if (pts.size === 1) {
      const dx = e.clientX - p.x; const dy = e.clientY - p.y;
      moved += Math.abs(dx) + Math.abs(dy);
      if (painting) paint(e);
      else if (dragGhost) { if (moved > 4) { const rect = stage.getBoundingClientRect(); const g = renderer.screenToGround(e.clientX - rect.left, e.clientY - rect.top); const s = G.sizeOfType(ui.place); const nc = Math.round(g.c - (s - 1) / 2); const nr = Math.round(g.r - (s - 1) / 2); if (!ui.ghost || nc !== ui.ghost[0] || nr !== ui.ghost[1]) { ui.ghost = [nc, nr]; vibe(4); } } }
      else if (moved > 8) renderer.pan(dx, dy);
    }
    p.x = e.clientX; p.y = e.clientY;
    if (pts.size === 2) {
      const [a, b] = [...pts.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      if (pinch) renderer.zoomAt(d / pinch, (a.x + b.x) / 2, (a.y + b.y) / 2);
      pinch = d;
    }
  });
  const up = (e) => {
    if (!pts.has(e.pointerId)) return;
    pts.delete(e.pointerId);
    if (painting) { painting = false; return; }
    if (dragGhost && moved > 4) { dragGhost = false; return; }
    if (pts.size || moved > 8 || e.type !== 'pointerup') return;
    sfx.unlock();
    if (downEl?.dataset.bonus) { handleAct({ dataset: { act: 'bonus' } }); return; }
    if (!ui.place && downEl?.dataset.zone) { openPanel({ kind: 'zone', z: Number(downEl.dataset.zone) }); return; }
    if (!ui.place && downEl?.dataset.bid) { const b = G.byId(S, Number(downEl.dataset.bid)); if (b) { selectBuilding(b); return; } }
    const t = tileOf(e);
    onTap(t.c, t.r, ui.place ? null : t.bid);
  };
  stage.addEventListener('pointerup', up);
  stage.addEventListener('pointercancel', up);
  stage.addEventListener('wheel', (e) => {
    e.preventDefault();
    const rect = stage.getBoundingClientRect();
    renderer.zoomAt(e.deltaY < 0 ? 1.1 : 1 / 1.1, e.clientX - rect.left, e.clientY - rect.top);
  }, { passive: false });

  const delegate = (id) => $(id).addEventListener('click', (e) => { const el = e.target.closest('[data-act]'); if (el && el.type !== 'checkbox' && el.dataset.act) { e.stopPropagation(); handleAct(el); } });
  for (const id of ['panel', 'placebar', 'resbar', 'diplobox']) delegate(id);
  $('alertlist').addEventListener('click', (e) => { const el = e.target.closest('[data-act]'); if (el) { e.stopPropagation(); handleAct(el); ui.alertsOpen = false; $('alertlist').hidden = true; } });
  $('alertbubble').addEventListener('click', (e) => { e.stopPropagation(); ui.alertsOpen = !ui.alertsOpen; renderAlerts(); });
  $('marketlist').addEventListener('click', (e) => { const el = e.target.closest('[data-act]'); if (el) { e.stopPropagation(); handleAct(el); ui.marketOpen = false; $('marketlist').hidden = true; } });
  $('marketbubble').addEventListener('click', (e) => { e.stopPropagation(); ui.marketOpen = !ui.marketOpen; renderMarketBubble(); });
  let panelPointerStart = null;
  $('panel').addEventListener('pointerdown', (e) => { panelPointer = true; panelPointerStart = { x: e.clientX, y: e.clientY }; });
  $('panel').addEventListener('pointermove', (e) => {
    if (!panelPointer || !panelPointerStart) return;
    // Un vrai scroll (déplacement du doigt) ne doit pas figer l'affichage (chronos, etc.) : on ne
    // protège du re-rendu que le doigt posé sans bouger, le temps de viser un bouton à toucher.
    if (Math.abs(e.clientX - panelPointerStart.x) > 6 || Math.abs(e.clientY - panelPointerStart.y) > 6) panelPointer = false;
  });
  window.addEventListener('pointerup', () => { setTimeout(() => { panelPointer = false; }, 0); });
  $('modal').addEventListener('click', (e) => { const el = e.target.closest('[data-act]'); if (el && el.type !== 'checkbox' && el.dataset.act) handleAct(el); });
  $('modal').addEventListener('change', (e) => { const el = e.target.closest('[data-act]'); if (el) handleAct(el); });
  $('modal').addEventListener('input', (e) => { const el = e.target.closest('[data-vol]'); if (el) sfx.setVolume(el.dataset.vol, Number(el.value) / 100); });
  document.querySelectorAll('#tabs .tab').forEach((b) => b.addEventListener('click', () => { sfx.unlock(); vibe(6); sfx.play('click', 0.3); openTab(b.dataset.tab); }));
  $('btn-settings').addEventListener('click', () => { sfx.unlock(); ui.confirmReset = false; ui.confirmRestore = false; settingsModal(); });
  $('btn-full').addEventListener('click', toggleFullscreen);
  if (IS_PWA) $('btn-full').hidden = true;
  $('story-next').addEventListener('click', nextStory);
  $('tip-ok').addEventListener('click', () => { sfx.unlock(); $('tip').hidden = true; });
  window.addEventListener('keydown', (e) => { if (e.key === 'Escape') { if (!$('modal').hidden) closeModal(); else if (ui.place) stopPlace(); else closePanel(); } });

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
  $('auth-google').addEventListener('click', async (e) => {
    sfx.unlock();
    $('auth-error').textContent = '';
    const btn = e.currentTarget;
    btn.disabled = true;
    btn.textContent = 'Connexion en cours…';
    try {
      await signInWithGoogle();
    } catch (err) {
      console.error('Connexion Google impossible :', err);
      $('auth-error').textContent = `Connexion Google impossible : ${err?.message || err || 'erreur inconnue'}. Regarde la console (F12) pour les détails, ou vérifie qu'aucun bloqueur de pub/traqueur n'empêche la page de rediriger.`;
      btn.disabled = false;
      btn.textContent = '🔑 Continuer avec Google';
    }
  });
}

// --- Sauvegarde -------------------------------------------------------------------------------------

let saving = false;
async function persist(manual = false) {
  if (saving) return;
  saving = true;
  try {
    S.savedAt = Date.now();
    await saveGame(JSON.parse(JSON.stringify(S, (k, v) => (k.startsWith('_') ? undefined : v))));
    if (manual) toast('Partie sauvegardée.', true);
  } catch (err) {
    if (manual) toast('Sauvegarde impossible pour le moment.');
    console.warn(err);
  } finally { saving = false; }
}
async function restore() {
  let saved = null;
  try { saved = await loadGame(); } catch (err) { console.warn(err); }
  const s = hydrate(saved?.game_state);
  if (!s) return false;
  G.capLevels(s);
  S = s;
  const away = (Date.now() - (S.savedAt || Date.now())) / 1000;
  if (away > 60) ui.pendingReturn = G.catchUp(S, away);
  return true;
}

/**
 * Récupère et recharge explicitement la sauvegarde cloud du compte connecté, en remplacement de la
 * partie en cours (bouton "Restaurer" des réglages). Contrairement à restore() (appelée une seule
 * fois au démarrage), celle-ci peut être rappelée à tout moment une fois le jeu déjà lancé.
 */
async function restoreFromCloud() {
  let saved = null;
  try { saved = await loadGame(); } catch (err) { console.warn(err); toast('Sauvegarde cloud introuvable pour le moment.'); return; }
  if (!saved?.game_state) { toast('Aucune sauvegarde cloud trouvée pour ce compte.'); return; }
  const s = hydrate(saved.game_state);
  if (!s) { toast('Sauvegarde cloud illisible.'); return; }
  G.capLevels(s);
  S = s;
  stopPlace(); closePanel(); closeModal();
  ui.tab = 'build'; ui.panel = null; ui.panelTab = 'info'; ui.resExpanded = false;
  const away = (Date.now() - (S.savedAt || Date.now())) / 1000;
  if (away > 60) ui.pendingReturn = G.catchUp(S, away);
  centerStart();
  toast('Partie restaurée depuis le cloud.', true);
}

// --- Boucle -----------------------------------------------------------------------------------------

let last = performance.now();
let acc = 0; let uiClock = 0; let tipClock = 0;
function frame(now) {
  const dt = Math.min(1, (now - last) / 1000);
  last = now;
  acc += dt;
  while (acc >= 0.1) { G.tick(S, 0.1); acc -= 0.1; }
  renderer.sync(S, ui, now);
  uiClock += dt;
  if (uiClock > 0.3) { uiClock = 0; renderResbar(); renderPanel(); renderPlacebar(); updateTabs(); renderDiplo(); renderAlerts(); renderMarketBubble(); }
  tipClock += dt;
  if (tipClock > 2) { tipClock = 0; checkTips(); }
  tutorial.update();
  requestAnimationFrame(frame);
}
function labIdle() {
  if (!G.hasLabo(S) || S.research?.active || S.research?.queue?.length) return false;
  return G.techList().some((t) => G.techReady(S, t) && G.canAfford(S, G.researchCost(t)));
}
function updateTabs() {
  document.querySelectorAll('#tabs .tab').forEach((b) => b.classList.toggle('on', b.dataset.tab === ui.tab));
  const broken = S.buildings.filter((b) => b.broken).length;
  $('badge-build').hidden = !broken; setText('badge-build', String(broken));
  const ready = Q.activeQuests(S).filter((q) => Q.questReady(S, q)).length;
  $('badge-quests').hidden = !ready; setText('badge-quests', String(ready));
  $('badge-chantier').hidden = !(G.stageReady(S) || labIdle());
  $('tabs').hidden = !!ui.place;
}
function askTutorial() {
  showModal(`<div class="celebrate">👷‍♀️</div><h2>Tutoriel</h2><p class="muted">Camille te montre comment poser ta première scierie.</p>
    <div class="row center"><button class="ghost" data-act="tuto-skip">Passer</button><button class="primary" data-act="tuto-start">C’est parti</button></div>`, '', false);
}
function centerStart() { const w = G.find(S, 'entrepot') || G.find(S, 'chantier'); renderer.centerOn(w.c + 1, w.r + 0.5, 0.5); }

async function boot() {
  applyDark();
  onAuthChange((session) => { connected = !!session; });
  const [assets] = await Promise.all([
    loadAssets((p) => { $('load-pct').textContent = `${Math.round(p * 100)} %`; }),
    // Attend la reprise éventuelle de la session Google (retour de redirection OAuth, ou cookie
    // déjà présent) avant de charger la sauvegarde : sinon restore() peut encore voir "non connecté"
    // juste après un retour Google et repartir sur la sauvegarde locale au lieu du cloud.
    authReady(),
  ]);
  const hadSave = await restore();
  renderer = await createRenderer($('stage'), assets);
  tutorial = createTutorial({ getS: () => S, G, ui, onTap, openTab, closePanel, startPlace, renderer, sfx });
  bindInput();
  window.addEventListener('resize', () => setTimeout(() => renderer.fit(), 50));
  document.addEventListener('visibilitychange', () => { if (document.hidden) persist(); });
  window.addEventListener('pagehide', () => { persist(); });
  setInterval(() => persist(), 15000);
  sfx.setMusicEra(Math.min(4, G.era(S)));
  centerStart();
  $('loading').classList.add('done');
  setTimeout(() => $('loading').remove(), 600);
  if (!hadSave || S.freshStart) { S.freshStart = false; S.tutorial = null; eraIntro(() => askTutorial()); }
  else if (ui.pendingReturn) returnModal(ui.pendingReturn);
  else if (S.tutorial != null) tutorial.start(S.tutorial);
  if ('serviceWorker' in navigator && location.protocol === 'https:' && !location.hostname.endsWith('claudeusercontent.com')) navigator.serviceWorker.register('sw.js').catch(() => {});
  if (new URLSearchParams(location.search).has('debug')) window.__gotc = { get S() { return S; }, set S(v) { S = v; }, G, Q, ui, renderer, onTap, tutorial, handleAct, openTab, openPanel, closePanel, worldModal, moonModal, marsModal, returnModal, startPlace };
  requestAnimationFrame(frame);
}

boot().catch((err) => {
  console.error(err);
  $('load-pct').textContent = `erreur : ${err.message}`;
});
