// Point d'entrée (v3) : boucle, rendu 3D, interface façon tycoon mobile en portrait.
// Barre du haut (crédits, revenu, étoiles), quête en bandeau, bouton Construire sur la carte,
// fiche compacte en bas, 5 onglets (Carte, Transport, Améliorer, Missions, Boutique).

import { onAuthChange, signIn, signUp, signOut } from './auth.js';
import { loadGame, saveGame } from './save.js';
import { RES, BUILDINGS, ERAS, FLEET, TECHS, SITES, WORLD_ORDER, SPACE_ORDER, MILESTONES } from './game/data.js';
import { createGame, hydrate } from './game/world.js';
import * as G from './game/sim.js';
import { loadAssets, createRenderer } from './game/render.js';
import * as sfx from './game/audio.js';
import { createTutorial, tutorialDone } from './game/tutorial.js';
import { CAST, avatarHtml, partnerHtml, PARTNER_CAST, ERA_STORY, STAGE_LINES, SITE_LINES, FACTS, QUIZ } from './game/story.js';
import * as M from './game/meta.js';

const $ = (id) => document.getElementById(id);
const esc = (v) => String(v).replace(/[&<>"']/g, (ch) => `&#${ch.charCodeAt(0)};`);

export const VERSION = '3.3.1';
let S = createGame();
const ui = { tab: 'map', mode: null, selected: null, slot: null, panel: null, mult: 1 };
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
const fmtR = (n) => (n < 10 ? n.toLocaleString('fr-FR', { maximumFractionDigits: 1 }) : fmt(n));
const ic = (res) => `<img class="ic" src="${RES[res].img}" alt="" />`;
const cr = (n) => `<span class="cost"><img src="assets/v2/i_credits.webp" alt="" />${fmt(n)}</span>`;
const st = (n) => `<span class="cost stars">⭐${fmt(n)}</span>`;
const duration = (s) => (s >= 3600 ? `${Math.floor(s / 3600)} h ${String(Math.floor((s % 3600) / 60)).padStart(2, '0')}` : s >= 60 ? `${Math.floor(s / 60)} min` : `${Math.floor(s)} s`);
const recipeText = (d) => `${Object.entries(d.recipe.in).map(([k, n]) => `${n} ${ic(k)}`).join(' + ')} → ${Object.entries(d.recipe.out).map(([k, n]) => `${n} ${ic(k)}`).join('')}`;
const pref = (k, def) => { try { const v = localStorage.getItem(k); return v == null ? def : v; } catch { return def; } };
const setPref = (k, v) => { try { localStorage.setItem(k, v); } catch { /* ignore */ } };
const vibe = (ms = 12) => { if (pref('gotc_vibe', '1') === '1') navigator.vibrate?.(ms); };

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
G.bus.addEventListener('milestone', () => vibe(30));
G.bus.addEventListener('tier', (e) => toast(`${BUILDINGS[e.detail.type].name} change d’apparence !`, true));
G.bus.addEventListener('incident', (e) => toast(`${e.detail.icon} ${e.detail.name} : ${e.detail.desc}`));
G.bus.addEventListener('stage', (e) => onStage(e.detail));

function onStage({ stage, name, reward, era, newEra, finished }) {
  sfx.play('done', 0.8); vibe(60);
  M.ensureMeta(S);
  S.facts = [...new Set([...(S.facts || []), Math.min(FACTS.length - 1, stage - 1)])];
  const line = S.site === 'cadarache' ? STAGE_LINES[stage - 1] : null;
  const fact = FACTS[(stage - 1) % FACTS.length];
  showModal(`<div class="celebrate">🎉</div><h2>${esc(name)} : terminé !</h2>
    <p class="big">+${fmt(reward * (1 + 0.15 * S.meta.points))}</p>
    ${line ? `<div class="say">${avatarHtml(line[0])}<p><b>${CAST[line[0]].name}</b> ${esc(line[1])}</p></div>` : ''}
    <div class="fact"><b>Le savais-tu ?</b> ${esc(fact)}</div>
    <div class="row center"><button class="primary" data-act="${finished ? 'world' : newEra ? 'era-intro' : 'modal-close'}">${finished ? 'Et maintenant ?' : 'Continuer'}</button></div>`, '', !newEra && !finished);
  if (newEra) { renderer.resetGround(); sfx.setMusicEra(Math.min(era, 4)); }
  persist();
}

// --- HUD ----------------------------------------------------------------------------------------

function setText(id, text) { const el = $(id); if (el.textContent !== text) el.textContent = text; }
let incomeRate = 0; let incomeClock = 0;
function trackIncome(dt) {
  incomeClock += dt;
  if (incomeClock >= 1) { const r = (S.income || 0) / incomeClock; incomeRate = incomeRate ? incomeRate * 0.7 + r * 0.3 : r; S.income = 0; incomeClock = 0; }
}

function updateHud() {
  M.ensureMeta(S);
  setText('v-credits', fmt(S.credits));
  setText('v-income', `+${fmtR(incomeRate)}/s`);
  setText('v-stars', fmt(S.stars));
  $('pill-stars').classList.toggle('boost', S.boostLeft > 0);
  // Quête en bandeau
  const q = currentQuest();
  $('questbar').hidden = !q || !!ui.mode || ui.tab !== 'map';
  if (q) {
    setText('quest-text', q.text);
    setText('quest-reward', `Quête · ${q.rewardText}`);
    $('quest-bar').style.width = `${Math.round((q.progress?.() ?? 0) * 100)}%`;
    setText('quest-icon', q.icon || '🎯');
  }
  // Grand chantier
  const stg = G.curStage(S);
  $('chantier-pill').hidden = !stg || !!ui.mode || ui.tab !== 'map';
  if (stg) {
    setText('ch-era', S.site === 'cadarache' ? `${ERAS[stg.era].icon} ${ERAS[stg.era].name}` : `${SITES[S.site].flag} ${SITES[S.site].name}`);
    setText('ch-text', stg.name);
    $('ch-ring').style.setProperty('--p', Math.round(G.stageProgress(S) * 100));
  }
  const inc = S.incident;
  $('incident').hidden = !inc || ui.tab !== 'map';
  if (inc) setText('incident', `${inc.icon} ${inc.name} · ${Math.ceil(inc.left)} s`);
  $('buildbar').hidden = ui.mode !== 'build';
  $('btn-build').hidden = !!ui.mode || ui.tab !== 'map' || !!ui.panel;
  const badge = missionBadge();
  $('badge-missions').hidden = !badge; setText('badge-missions', String(badge));
  document.querySelectorAll('#tabs .tab').forEach((b) => b.classList.toggle('on', b.dataset.tab === ui.tab));
  document.body.classList.toggle('panel-open', !!ui.panel);
}
// Barre des ressources : énergie, ouvriers, puis chaque ressource connue (stock du Siège et bilan par minute).
let lastRes = '';
function renderResbar() {
  const show = ui.tab === 'map' && !ui.mode;
  $('resbar').hidden = !show;
  if (!show) return;
  const pw = S._pw || G.power(S);
  const wt = G.workersTotal(S); const wu = G.workersUsed(S);
  const cap = G.stockCap(S);
  const sel = ui.panel?.kind === 'res' ? ui.panel.res : null;
  const chip = (key, cls, icon, top, bottom) => `<button class="rchip ${cls}${sel === key ? ' sel' : ''}" type="button" data-act="res" data-res="${key}" role="listitem">${icon}<span><b>${top}</b><small>${bottom}</small></span></button>`;
  const html = [
    chip('power', pw.ratio < 1 ? 'neg' : '', '<span class="re">⚡</span>', `${fmt(pw.demand)}/${fmt(pw.supply)}`, 'kW'),
    chip('workers', wu >= wt ? 'warn' : '', '<span class="re">👷</span>', `${wu}/${wt}`, wt > wu ? `${wt - wu} libre${wt - wu > 1 ? 's' : ''}` : 'aucun libre'),
    ...G.knownRes(S).map((k) => {
      const f = G.resFlow(S, k, pw); const net = (f.prod - f.use) * 60; const stock = S.stock[k] || 0;
      const cls = net < -0.05 ? 'neg' : f.full.length ? 'warn' : !f.prod && !f.use ? 'none' : '';
      return chip(k, cls, ic(k), `${fmt(stock)}<i>/${fmt(cap)}</i>`, !f.prod && !f.use ? 'aucune prod.' : `${net >= 0 ? '+' : ''}${fmtR(net)}/min`);
    }),
  ].join('');
  if (html !== lastRes) { $('resbar').innerHTML = html; lastRes = html; }
}
function missionBadge() {
  M.ensureMeta(S);
  const d = M.dailyMissions(S);
  let n = d.missions.filter((m) => !m.claimed && M.missionProgress(S, m) >= m.target).length;
  n += S.contracts.filter((k) => S.stock[k.res] >= k.qty).length;
  if (S.login.pending) n += 1;
  if (quizToday() && !quizDone()) n += 1;
  return n;
}

// --- Quêtes : un but, jamais le chemin. L'indice vient sur demande (?) ou après 2 min sans progrès. ---

const has = (type) => G.find(S, type);
const lvlOf = (type) => Math.max(0, ...S.buildings.filter((b) => b.type === type).map((b) => b.lvl));
const freeSlotFor = (type) => S.slots.find((s) => !s.b && G.zoneOpen(S, s.zone) && G.slotOk(S, type, s) && G.unlocked(S, type));
const at = (b, size) => (b ? { tile: [b.c, b.r], size: size || G.sizeOf(b) } : null);
const slotHint = (type) => { const s = freeSlotFor(type); return s ? at(s, 2) : null; };
const made = (res) => S.buildings.some((b) => G.outRes(b) === res && b.made > 0) || (S.stock[res] || 0) > 0 || (S.stats?.delivered?.[res] || 0) > 0;
const perMin = (res) => G.resFlow(S, res).prod * 60;
const qHave = (type, text, reward, help) => ({ text, icon: '🔨', reward, help, done: () => !!has(type), target: () => at(has(type)) || slotHint(type) });
const qMake = (res, text, reward, help, where) => ({ text, icon: '🏭', reward, help, done: () => made(res), target: () => at(has(where)) || slotHint(where) });
const qLine = (n, text, reward, help, where) => ({ text, icon: '🚚', reward, help, done: () => S.lines.length >= n, progress: () => S.lines.length / n, target: () => at(has(where)) });
const qRate = (res, n, text, reward, help) => ({ text, icon: '📈', reward, help, done: () => perMin(res) >= n, progress: () => Math.min(1, perMin(res) / n), target: () => { const m = G.producers(S, res).sort((a, b) => a.lvl - b.lvl)[0]; return at(m); } });
const qPower = (kw, text, reward, help) => ({ text, icon: '⚡', reward, help, done: () => G.power(S).supply >= kw, progress: () => Math.min(1, G.power(S).supply / kw), target: () => null });
const qWorkers = (n, text, reward, help) => ({ text, icon: '👷', reward, help, done: () => G.workersTotal(S) >= n, progress: () => Math.min(1, G.workersTotal(S) / n), target: () => at(has('cite')) || slotHint('cite') });
const qFleet = (id, n, reward) => ({ text: `Achète ${n > 1 ? `${n} ` : 'un '}${FLEET.find((f) => f.id === id).name.toLowerCase()}${n > 1 ? 's' : ''}`, icon: '🚚', reward, help: 'Les véhicules s’achètent dans l’onglet Transport. Mets-les ensuite sur tes lignes.', done: () => S.fleet[id].n >= n, progress: () => S.fleet[id].n / n, tab: 'transport' });
const qStage = (k, reward = 0) => ({ text: `Termine : ${G.stages(S)[k]?.name}`, icon: '🏗️', reward, done: () => S.stage > k, progress: () => (S.stage === k ? G.stageProgress(S) : 0), target: () => at(has('chantier')),
  get help() { const st = G.stages(S)[k]; return st ? `Le chantier attend ${Object.keys(st.need).map((r) => RES[r].name.toLowerCase()).join(' et ')}. Crée des lignes qui lui livrent ces produits, depuis les usines ou le stock du Siège.` : ''; } });
const qTech = (id, text, reward, help) => ({ text, icon: '🔬', reward, help, done: () => G.hasTech(S, id), tab: 'upgrade' });
const QUESTS = [
  [qHave('moulin', 'Produis de l’électricité', 20, 'Un moulin se construit au bord de la Durance, sur un ponton. Touche 🔨 puis un +.'),
    qHave('carriere', 'Récolte du sable', 30, 'Le sable vient du gisement jaune. Il faut de l’énergie ⚡ et des ouvriers 👷 pour le faire tourner.'),
    qLine(1, 'Mets ta production à l’abri', 30, 'Le stock d’une carrière est petit : quand il est plein, elle s’arrête. Touche-la puis « Envoyer vers… » pour créer une ligne vers le Siège.', 'carriere'),
    qHave('mine_fer', 'Récolte du minerai de fer', 50, 'Le fer vient du gisement rouge. Combien d’ouvriers te reste-t-il ? Regarde 👷 en haut.'),
    qMake('beton', 'Fabrique du béton', 80, 'La cimenterie transforme 2 sables en 1 béton. Construis-la sur un emplacement gris, puis fais-lui livrer du sable.', 'cimenterie'),
    qStage(0, 100),
    qWorkers(8, 'Loge 8 ouvriers', 150, 'Chaque bâtiment de production emploie jusqu’à 3 ouvriers. Une cité ouvrière en loge de nouveaux, et chaque niveau en ajoute un.'),
    qRate('beton', 30, 'Produis 30 bétons par minute', 300, 'Regarde la barre du haut : un chiffre rouge montre ce qui manque. Améliore, ajoute des ouvriers, ou plus de chariots sur les lignes.'),
    qStage(1)],
  [qHave('mine_charbon', 'Extrais du charbon', 400, 'Une nouvelle zone vient d’ouvrir à l’est. Le charbon est sur le gisement noir.'),
    qMake('acier', 'Coule de l’acier', 800, 'L’aciérie veut 2 fers et 1 charbon : il lui faut deux lignes d’approvisionnement.', 'acierie'),
    qPower(40, 'Atteins 40 kW', 800, 'La centrale à charbon donne beaucoup d’énergie si on lui livre du charbon. Le barrage, lui, n’a besoin de rien.'),
    qFleet('camionnette', 1, 600),
    qStage(2, 2000),
    qRate('acier', 40, 'Produis 40 aciers par minute', 2000, 'Le fer ou le charbon manque-t-il ? Touche l’acier dans la barre du haut pour voir qui produit et qui consomme.'),
    qStage(3)],
  [qHave('mine_cuivre', 'Extrais du cuivre', 8000, 'La zone sud-ouest vient d’ouvrir.'),
    qMake('fil', 'Tréfile du fil supraconducteur', 15000, 'La tréfilerie veut 2 cuivres et 1 acier.', 'trefilerie'),
    qHave('centrale_fission', 'Passe à l’énergie atomique', 25000, 'La centrale nucléaire brûle de l’uranium : une mine d’uranium et une ligne sont nécessaires.'),
    qFleet('camion', 1, 20000),
    qStage(4, 30000),
    qRate('fil', 20, 'Produis 20 fils par minute', 50000, 'Le fil demande du cuivre et de l’acier : vérifie que les deux lignes suivent.'),
    qStage(5)],
  [qHave('labo', 'Ouvre un laboratoire', 60000, 'Le laboratoire produit des points de recherche, à dépenser dans l’onglet Améliorer.'),
    qTech('regulation', 'Découvre le Régulateur de trafic', 80000, 'Dans Améliorer, section Recherche. Ensuite, les véhicules libres livreront tout seuls selon tes priorités.'),
    qMake('bobine', 'Bobine un aimant géant', 100000, 'L’atelier de bobinage veut 4 fils et 2 aciers.', 'bobinage'),
    qStage(6, 200000),
    qStage(7)],
  [qHave('usine_deuterium', 'Produis du deutérium', 500000, 'L’usine de deutérium se pose au bord de la Durance et consomme beaucoup d’énergie.'),
    qFleet('semi', 1, 500000), qStage(8, 1e6), qStage(9, 2e6), qStage(10, 4e6), qStage(11)],
  [qStage(12, 2e7), qStage(13, 5e7), qStage(14)],
];
function questList() {
  if (S.site !== 'cadarache') return G.stages(S).map((_, k) => qStage(k, 1e6 * (k + 1)));
  return QUESTS.flat();
}
function currentQuest() {
  const list = questList();
  const q = list[S.quest];
  if (!q) return null;
  q.rewardText = q.reward ? `+${fmt(q.reward)} crédits${(S.quest % 3) === 2 ? ' et 1 ⭐' : ''}` : 'étape du chantier';
  return q;
}
function updateQuests() {
  const list = questList();
  let guard = 0;
  while (list[S.quest]?.done() && guard < 50) {
    const q = list[S.quest]; guard += 1;
    if (q.reward) { S.credits += q.reward; if (S.quest % 3 === 2) S.stars += 1; toast(`Quête réussie : +${fmt(q.reward)} crédits !`, true); sfx.play('coin'); }
    S.quest += 1;
    hideHint();
    $('questbar').classList.remove('bump'); void $('questbar').offsetWidth; $('questbar').classList.add('bump');
  }
  // Sans progrès depuis 2 minutes : l'indice s'affiche une fois tout seul.
  const q = currentQuest();
  const sig = `${S.quest}:${Math.round((q?.progress?.() ?? 0) * 100)}:${S.buildings.length}:${S.lines.length}`;
  if (sig !== ui.qSig) { ui.qSig = sig; ui.qT = 0; }
  ui.qT = (ui.qT || 0) + 0.35;
  $('quest-help').classList.toggle('pulse', ui.qT > 60);
  ui.hinted ??= new Set();
  if (q && ui.qT > 120 && !ui.hinted.has(S.quest) && ui.tab === 'map' && !ui.panel && $('modal').hidden && S.tutorial == null) { ui.hinted.add(S.quest); showHint(); }
}
function showHint() {
  const q = currentQuest();
  if (!q) return;
  ui.hinted ??= new Set(); ui.hinted.add(S.quest);
  if (q.tab) { $('hintbox').innerHTML = `<b>💡 Indice</b> ${esc(q.help || '')}<button class="ghost small" data-act="hint-tab" data-tab="${q.tab}">Ouvrir</button>`; }
  else {
    if (ui.tab !== 'map') openTab('map');
    const t = q.target?.();
    if (t) { renderer.centerOn(t.tile[0] + (t.size - 1) / 2, t.tile[1] + (t.size - 1) / 2, 0.62); ui.hint = { c: t.tile[0], r: t.tile[1], size: t.size, until: performance.now() + 12000 }; }
    $('hintbox').innerHTML = `<b>💡 Indice</b> ${esc(q.help || '')}`;
  }
  $('hintbox').hidden = false;
  clearTimeout(ui.hintTimer); ui.hintTimer = setTimeout(hideHint, 14000);
  sfx.play('click', 0.4);
}
function hideHint() { $('hintbox').hidden = true; ui.hint = null; }

// --- Fiche compacte (en bas) --------------------------------------------------------------------------

function openPanel(p) {
  if (ui.panel && p.kind === 'route' && ui.panel.kind !== 'route') ui.prevPanel = ui.panel;
  ui.panel = p; ui.selected = p.kind === 'building' ? p.id : null; ui.slot = p.kind === 'slot' ? p.id : null;
  lastPanel = ''; renderPanel(); sfx.play('click', 0.3);
}
function closePanel() { ui.panel = null; ui.selected = null; ui.slot = null; $('panel').hidden = true; }
let lastPanel = '';
let panelPointer = false;
function renderPanel() {
  const p = ui.panel;
  if (!p) { $('panel').hidden = true; return; }
  const html = panelHtml(p);
  if (html == null) { closePanel(); return; }
  $('panel').hidden = false;
  if (html !== lastPanel && !panelPointer) { $('panel-body').innerHTML = html; lastPanel = html; }
}
function panelHtml(p) {
  if (p.kind === 'building') { const b = G.byId(S, p.id); return b ? buildingPanel(b) : null; }
  if (p.kind === 'slot') return slotPanel(S.slots.find((s) => s.id === p.id), p.hint);
  if (p.kind === 'chantier') return chantierPanel();
  if (p.kind === 'siege') return siegePanel();
  if (p.kind === 'res') return resPanel(p.res);
  if (p.kind === 'route') return routePanel(p);
  return null;
}

function multButtons() {
  return `<div class="seg">${[[1, '×1'], [10, '×10'], ['max', 'Max']].map(([v, t]) => `<button type="button" class="${ui.mult === v ? 'on' : ''}" data-act="mult" data-v="${v}">${t}</button>`).join('')}</div>`;
}
function upgradeN(b) {
  if (ui.mult === 'max') return Math.max(1, G.maxAffordable(S, b));
  return ui.mult;
}
const bname = (b) => (b ? BUILDINGS[b.type].name : '?');
const VEH_ICON = { chariot: '🛺', camionnette: '🚐', camion: '🚚', semi: '🚛' };
function lineRow(L, showView = false) {
  const src = G.byId(S, L.src); const dst = G.byId(S, L.dst);
  const vs = G.lineVehicles(S, L.id); const stt = G.lineStatus(S, L);
  return `<div class="lrow ${stt.key}"><span class="lt">${ic(L.res)}<span><b>${esc(bname(src))} → ${esc(bname(dst))}</b><small>${vs.map((v) => VEH_ICON[v.model]).join('') || '—'} · ${esc(stt.text)}</small></span></span>
    <span class="row nowrap"><button class="ghost tiny-b" data-act="line-sub" data-id="${L.id}" ${vs.length ? '' : 'disabled'} aria-label="Retirer un véhicule">−</button><button class="ghost tiny-b" data-act="line-add" data-id="${L.id}" aria-label="Ajouter un véhicule">+${G.freeVehicles(S).length ? '' : `<small class="vc">${fmt(G.vehicleCost(S, G.bestModel(S).id))}</small>`}</button>${showView ? `<button class="ghost tiny-b" data-act="goto" data-id="${L.src}" aria-label="Voir">👁</button>` : ''}<button class="ghost tiny-b" data-act="line-del" data-id="${L.id}" aria-label="Supprimer la ligne">🗑</button></span></div>`;
}
/** Section Transport d'une fiche : lignes qui partent, qui arrivent, et boutons pour en créer. */
function linesHtml(b) {
  const d = BUILDINGS[b.type];
  const out = G.linesFrom(S, b); const inn = G.linesTo(S, b);
  const ins = Object.keys(d.recipe?.in || d.fuel || (d.kind === 'project' ? G.curStage(S)?.need || {} : {}));
  const canSend = !!G.outRes(b) || d.kind === 'hq';
  if (!canSend && !ins.length && !inn.length) return '';
  return `<div class="lines"><b class="lh">🚚 Transport</b>
    ${[...out, ...inn].map((L) => lineRow(L)).join('')}
    <div class="row">${canSend ? `<button class="secondary small" data-act="route" data-from="${b.id}">Envoyer vers…</button>` : ''}
    ${ins.map((k) => `<button class="ghost small" data-act="route" data-to="${b.id}" data-res="${k}">Faire livrer ${ic(k)}</button>`).join('')}</div></div>`;
}
function staffHtml(b) {
  if (!G.needsStaff(b)) return '';
  const free = G.workersFree(S);
  return `<div class="staffrow"><span>👷 Ouvriers <b>${b.staff || 0} / ${G.staffMax(b)}</b><small>${free > 0 ? `${free} libre${free > 1 ? 's' : ''}` : 'aucun libre'}</small></span>
    <span class="row nowrap"><button class="ghost tiny-b" data-act="staff" data-id="${b.id}" data-d="-1" ${(b.staff || 0) ? '' : 'disabled'}>−</button><button class="ghost tiny-b" data-act="staff" data-id="${b.id}" data-d="1" ${(b.staff || 0) < G.staffMax(b) && free > 0 ? '' : 'disabled'}>+</button></span></div>`;
}
function buildingPanel(b) {
  const d = BUILDINGS[b.type];
  if (d.kind === 'hq') return siegePanel();
  if (d.kind === 'depot') { setTimeout(() => { closePanel(); openTab('transport'); }); return ''; }
  if (d.kind === 'project') return chantierPanel();
  if (G.isBuilding(b)) {
    return `<div class="ph"><b>${esc(d.name)}</b><small>Construction en cours</small></div>
      <div class="work"><span>🔨 ${Math.ceil(b.busy.left)} s</span><i class="bar"><i style="width:${Math.round((1 - b.busy.left / b.busy.total) * 100)}%"></i></i></div>
      <button class="secondary wide" data-act="speedup" data-id="${b.id}">Terminer tout de suite ${st(G.speedUpCost(b))}</button>`;
  }
  const pw = G.power(S);
  let what = '';
  if (d.kind === 'collector') what = `${ic(d.res)} <b>${fmtR(G.outputPerSec(S, b, pw) * 60)} ${esc(RES[d.res].name.toLowerCase())}/min</b>`;
  else if (d.kind === 'factory') what = `${recipeText(d)} · <b>${fmtR(G.outputPerSec(S, b, pw) * 60)}/min</b>`;
  else if (d.kind === 'power') what = `⚡ <b>${fmt(d.power * b.lvl * G.milestoneMult(b.lvl))} kW</b>${d.fuel ? ` · brûle ${ic(Object.keys(d.fuel)[0])}` : ''}`;
  else if (d.kind === 'lab') what = `🔬 <b>${fmtR(G.rateOf(S, b, pw) * 0.1 * 60)} points/min</b>`;
  else if (d.kind === 'housing') what = `👷 <b>${G.citeWorkers(b)} ouvriers logés</b> · +1 par niveau`;
  if (d.use) what += ` · consomme ${fmtR(G.useOf(S, b))} kW`;
  const nm = G.nextMilestone(b.lvl); const pm = G.prevMilestone(b.lvl);
  const n = upgradeN(b); const cost = G.upgradeCost(S, b, n);
  const mid = S.managers.assign[b.id]; const mg = mid && M.managerById(mid);
  const alerts = [];
  if (b.quake > 0) alerts.push('🫨 Vérification après le séisme');
  if (G.needsStaff(b) && !b.staff) alerts.push('👷 Aucun ouvrier : ce bâtiment ne produit rien');
  if (d.use && pw.ratio < 1) alerts.push(`⚡ Pas assez d’énergie (${Math.round(pw.ratio * 100)} %) : tout ralentit`);
  if (d.kind === 'power' && d.fuel && Object.keys(d.fuel).some((k) => (b.inb[k] || 0) <= 0)) alerts.push(`${ic(Object.keys(d.fuel)[0])} Plus de combustible : fais-lui livrer`);
  const res = G.outRes(b);
  if (res && (b.outb[res] || 0) >= G.outCap(S, b)) alerts.push(G.linesFrom(S, b).length ? '📦 Stock plein : ajoute des véhicules sur la ligne' : '📦 Stock plein : crée une ligne pour l’emporter');
  if (d.kind === 'factory' && b.starved && b.staff) alerts.push(`Manque ${Object.keys(d.recipe.in).filter((r) => (b.inb[r] || 0) < d.recipe.in[r]).map(ic).join(' ')}`);
  const stockLine = res ? `<small class="muted">En attente ici : ${fmt(b.outb[res] || 0)} / ${fmt(G.outCap(S, b))}${d.recipe ? ` · entrée ${Object.keys(d.recipe.in).map((k) => `${ic(k)} ${fmt(b.inb[k] || 0)}`).join(' ')}` : ''}</small>` : '';
  return `<div class="ph"><b>${esc(d.name)} · Nv ${b.lvl}</b><small>${what}</small>${stockLine}</div>
    ${alerts.map((a) => `<div class="alert">${a}</div>`).join('')}
    ${staffHtml(b)}
    ${linesHtml(b)}
    ${nm ? `<div class="mile"><span>Prochain palier : Nv ${nm} · production ×2</span><i class="bar"><i style="width:${Math.round(((b.lvl - pm) / (nm - pm)) * 100)}%"></i></i></div>` : ''}
    <div class="uprow">${multButtons()}<button class="primary grow" data-act="level" data-id="${b.id}" ${S.credits < cost ? 'disabled' : ''}>Améliorer +${n} ${cr(cost)}</button></div>
    ${d.kind === 'housing' ? '' : `<div class="mgrrow">${mg ? `<span class="mgr-chip" style="--c:${M.RARITY[mg.rarity].color}">${mg.emoji} ${esc(mg.name)} · ${M.RARITY[mg.rarity].name} · ×${fmtR(M.managerMult(S, b))}</span>` : '<span class="muted">Aucun manager</span>'}
      <button class="ghost small" data-act="mgr-pick" data-id="${b.id}">${mg ? 'Changer' : 'Affecter'}</button></div>`}`;
}
function slotPanel(slot, hint) {
  if (!slot) return null;
  if (slot.b) { const b = G.byId(S, slot.b); return b ? buildingPanel(b) : null; }
  const types = G.typesFor(S, slot);
  const later = G.futureTypesFor(S, slot).filter((t) => !(G.mods(S).noCoal && t === 'centrale_charbon'));
  const kindName = slot.kind === 'any' ? 'Emplacement libre' : slot.kind === 'river' ? 'Bord de la Durance' : `Gisement : ${RES[slot.kind].name.toLowerCase()}`;
  return `<div class="ph"><b>${kindName}</b><small>Choisis ce que tu veux construire</small></div>
    <div class="cards">${types.map((t) => { const d = BUILDINGS[t]; const c = G.buildCost(S, t); return `<button class="bcard${t === hint ? ' hint' : ''}" data-act="build" data-type="${t}" data-slot="${slot.id}" ${S.credits < c ? 'disabled' : ''}>
      <b>${esc(d.name)}</b><small>${d.recipe ? recipeText(d) : d.res ? `${ic(d.res)} ${esc(RES[d.res].name)}` : d.power ? `⚡ ${d.power} kW` : d.kind === 'housing' ? '👷 +4 ouvriers' : '🔬 Recherche'}</small><small class="req">${d.use ? `⚡${d.use} kW ` : ''}${['collector', 'factory', 'lab'].includes(d.kind) ? '👷3' : ''}</small>${cr(c)}</button>`; }).join('')}
    ${later.map((t) => `<div class="bcard locked"><b>${esc(BUILDINGS[t].name)}</b><small>🔒 Ère ${esc(ERAS[BUILDINGS[t].era].name)}</small></div>`).join('')}</div>
    ${!types.length && !later.length ? '<p class="muted">Rien à construire ici pour l’instant.</p>' : ''}`;
}
function chantierPanel() {
  const stg = G.curStage(S);
  const all = G.stages(S);
  if (!stg) return `<div class="ph"><b>Chantier terminé !</b></div><button class="primary wide" data-act="world">Voir le monde</button>`;
  const ch = has('chantier');
  const eraRow = S.site === 'cadarache' ? `<div class="eras">${ERAS.map((e, i) => `<span class="${i < S.era ? 'done' : i === S.era ? 'cur' : ''}" title="${esc(e.name)}">${e.icon}</span>`).join('<i></i>')}</div>` : '';
  return `<div class="ph"><b>${esc(stg.name)}</b><small>Étape ${S.stage + 1} sur ${all.length} · récompense ${cr(stg.reward)}</small></div>
    ${eraRow}
    <div class="needs">${Object.entries(stg.need).map(([k, n]) => { const g = Math.min(n, S.given[k] || 0); const lines = S.lines.filter((l) => l.dst === ch.id && l.res === k).length; return `<div class="need">${ic(k)}<span><b>${fmt(g)} / ${fmt(n)}</b> ${esc(RES[k].name.toLowerCase())}<small>${lines ? `${lines} ligne${lines > 1 ? 's' : ''}` : '<span class="bad">aucune ligne</span>'}</small></span><button class="ghost tiny-b" data-act="route" data-to="${ch.id}" data-res="${k}" aria-label="Faire livrer">🚚+</button><i class="bar"><i style="width:${Math.round((g / n) * 100)}%"></i></i></div>`; }).join('')}</div>
    ${G.linesTo(S, ch).map((L) => lineRow(L)).join('')}
    <p class="muted">Ce qui dépasse le besoin du chantier part au Siège.</p>`;
}
function siegePanel() {
  const cap = G.stockCap(S);
  const sg = has('siege');
  const items = Object.keys(RES).filter((k) => S.stock[k] >= 1);
  return `<div class="ph"><b>Siège · Nv ${S.siegeLvl}</b><small>L’entrepôt central : ${fmt(cap)} de chaque ressource. Au-delà, il vend tout seul.</small></div>
    <div class="stock">${items.length ? items.map((k) => `<button class="chip ${S.stock[k] >= cap ? 'full' : ''}" data-act="sell" data-res="${k}">${ic(k)} ${fmt(S.stock[k])}<small>vendre</small></button>`).join('') : '<span class="muted">Stock vide : crée des lignes vers le Siège.</span>'}</div>
    ${linesHtml(sg)}
    <button class="primary wide" data-act="siege-up" ${S.credits < G.siegeCost(S) ? 'disabled' : ''}>Agrandir le stock ×1,5 ${cr(G.siegeCost(S))}</button>`;
}
/** Choisir l'autre bout d'une ligne. */
function routePanel(p) {
  const nFree = G.freeVehicles(S).length;
  const vehNote = nFree ? `<small>${nFree} véhicule${nFree > 1 ? 's' : ''} libre${nFree > 1 ? 's' : ''} au dépôt</small>` : '<small class="bad">Aucun véhicule libre : la ligne sera créée vide. Achètes-en dans Transport.</small>';
  const back = '<button class="ghost small" data-act="back">← Retour</button>';
  if (p.from) {
    const src = G.byId(S, p.from);
    const res = p.res || G.outRes(src);
    if (!res) {
      const items = G.knownRes(S).filter((k) => S.stock[k] >= 1);
      return `<div class="ph"><b>Envoyer du stock</b><small>Quelle ressource ?</small></div>
        <div class="stock">${items.map((k) => `<button class="chip" data-act="route" data-from="${src.id}" data-res="${k}">${ic(k)} ${fmt(S.stock[k])}</button>`).join('') || '<span class="muted">Le stock est vide.</span>'}</div>${back}`;
    }
    const list = G.lineTargets(S, src, res);
    return `<div class="ph"><b>${ic(res)} ${esc(bname(src))} → ?</b>${vehNote}</div>
      <div class="dests">${list.map((b) => { const d = BUILDINGS[b.type]; const k = S.lines.find((l) => l.src === src.id && l.dst === b.id && l.res === res);
    const why = d.kind === 'hq' ? 'stocke, puis vend le surplus' : d.kind === 'project' ? (G.curStage(S)?.need[res] ? `en demande ${fmt(Math.max(0, G.curStage(S).need[res] - (S.given[res] || 0)))}` : 'en demandera plus tard') : d.recipe ? recipeText(d) : 'combustible';
    return `<button class="dest" data-act="line-make" data-src="${src.id}" data-dst="${b.id}" data-res="${res}"><b>${esc(d.name)}${b.lvl > 1 && !d.fixed ? ` · Nv ${b.lvl}` : ''}</b><small>${why}${k ? ' · ligne existante (+1 véhicule)' : ''}</small></button>`; }).join('') || '<p class="muted">Personne ne peut recevoir ça pour l’instant.</p>'}</div>${back}`;
  }
  const dst = G.byId(S, p.to);
  const list = G.lineSources(S, dst, p.res);
  return `<div class="ph"><b>? → ${esc(bname(dst))} ${ic(p.res)}</b>${vehNote}</div>
    <div class="dests">${list.map((b) => { const d = BUILDINGS[b.type]; const avail = d.kind === 'hq' ? `${fmt(S.stock[p.res] || 0)} en stock` : `${fmtR(G.outputPerSec(S, b) * 60)}/min`;
    return `<button class="dest" data-act="line-make" data-src="${b.id}" data-dst="${dst.id}" data-res="${p.res}"><b>${esc(d.name)}${!d.fixed ? ` · Nv ${b.lvl}` : ''}</b><small>${avail}</small></button>`; }).join('')}</div>
    ${G.producers(S, p.res).length ? '' : `<p class="muted">Personne ne produit ${esc(RES[p.res].name.toLowerCase())}. ${esc(makersText(p.res))}</p>`}${back}`;
}
const makersText = (res) => { const t = Object.keys(BUILDINGS).filter((k) => BUILDINGS[k].res === res || (BUILDINGS[k].recipe && res in BUILDINGS[k].recipe.out)); return t.length ? `Il se fabrique dans : ${t.map((k) => BUILDINGS[k].name).join(', ')}.` : ''; };
/** Fiche d'une ressource (toucher la barre du haut) : stock, qui produit, qui consomme. */
function resPanel(res) {
  const pw = G.power(S);
  if (res === 'power') {
    const plants = S.buildings.filter((b) => BUILDINGS[b.type].kind === 'power' && !G.isBuilding(b));
    const users = S.buildings.filter((b) => BUILDINGS[b.type].use && !G.isBuilding(b) && G.staffFactor(b) > 0);
    return `<div class="ph"><b>⚡ Énergie · ${fmt(pw.demand)} / ${fmt(pw.supply)} kW</b><small>${pw.ratio < 1 ? `<span class="bad">Il manque ${fmt(pw.demand - pw.supply)} kW : toutes les usines tournent à ${Math.round(pw.ratio * 100)} %</span>` : `Marge : ${fmt(pw.supply - pw.demand)} kW`}</small></div>
      <b class="lh">Produisent</b>${plants.map((b) => goRow(b, `${fmt(BUILDINGS[b.type].power * b.lvl * G.milestoneMult(b.lvl))} kW`)).join('') || '<p class="muted">Aucune centrale.</p>'}
      <b class="lh">Consomment</b>${users.map((b) => goRow(b, `${fmtR(G.useOf(S, b))} kW`)).join('') || '<p class="muted">Rien pour l’instant.</p>'}`;
  }
  if (res === 'workers') {
    const staffed = S.buildings.filter((b) => G.needsStaff(b) && !G.isBuilding(b));
    const cites = S.buildings.filter((b) => b.type === 'cite');
    return `<div class="ph"><b>👷 Ouvriers · ${G.workersUsed(S)} / ${G.workersTotal(S)}</b><small>Un bâtiment produit selon ses ouvriers (3 au maximum). Le Siège en loge ${S.site === 'cadarache' ? 4 : 30}${cites.length ? `, les cités ${cites.reduce((a, b) => a + G.citeWorkers(b), 0)}` : ''}.</small></div>
      ${staffed.map((b) => `<div class="grow-row"><button class="link" data-act="goto" data-id="${b.id}">${esc(bname(b))} · Nv ${b.lvl}</button>${staffHtml(b).replace('class="staffrow"', 'class="staffrow mini"')}</div>`).join('') || '<p class="muted">Aucun bâtiment de production.</p>'}
      ${cites.length ? '' : '<p class="muted">Construis une cité ouvrière sur un emplacement gris pour loger plus d’ouvriers.</p>'}`;
  }
  const f = G.resFlow(S, res, pw);
  const net = (f.prod - f.use) * 60;
  const ch = has('chantier'); const need = G.curStage(S)?.need[res];
  const lines = S.lines.filter((l) => l.res === res);
  const tips = [];
  if (!f.makers.length) tips.push(`Personne ne produit ${RES[res].name.toLowerCase()}. ${makersText(res)}`);
  for (const b of f.full) tips.push(`📦 ${bname(b)} est pleine : ${G.linesFrom(S, b).length ? 'ajoute des véhicules sur sa ligne' : 'crée une ligne pour l’emporter'}.`);
  if (net < 0) tips.push('Tu consommes plus que tu ne produis : améliore les producteurs, ajoute des ouvriers ou construis-en un autre.');
  return `<div class="ph"><b>${ic(res)} ${esc(RES[res].name)}</b><small>Siège : <b>${fmt(S.stock[res] || 0)} / ${fmt(G.stockCap(S))}</b> · dans les bâtiments : ${fmt(f.held)} · bilan <b class="${net < 0 ? 'bad' : 'good'}">${net >= 0 ? '+' : ''}${fmtR(net)}/min</b></small></div>
    ${tips.map((t) => `<div class="alert">${esc(t)}</div>`).join('')}
    ${need ? `<div class="need-line">🏗️ Le chantier en demande ${fmt(Math.max(0, need - (S.given[res] || 0)))} <button class="ghost tiny-b" data-act="route" data-to="${ch.id}" data-res="${res}">🚚+</button></div>` : ''}
    <b class="lh">Produisent · +${fmtR(f.prod * 60)}/min</b>${f.makers.map(({ b, r }) => goRow(b, `+${fmtR(r * 60)}/min · 👷${b.staff || 0}`)).join('') || '<p class="muted">—</p>'}
    <b class="lh">Consomment · −${fmtR(f.use * 60)}/min</b>${f.users.map(({ b, r }) => goRow(b, `−${fmtR(r * 60)}/min`)).join('') || '<p class="muted">—</p>'}
    ${lines.length ? `<b class="lh">Lignes</b>${lines.map((L) => lineRow(L)).join('')}` : ''}
    ${(S.stock[res] || 0) >= 1 ? `<div class="row"><button class="secondary small" data-act="route" data-from="${has('siege').id}" data-res="${res}">Envoyer du stock vers…</button><button class="ghost small" data-act="sell" data-res="${res}">Vendre le stock</button></div>` : ''}`;
}
const goRow = (b, right) => `<button class="gorow" data-act="goto" data-id="${b.id}"><span>${esc(bname(b))}${BUILDINGS[b.type].fixed ? '' : ` · Nv ${b.lvl}`}</span><small>${right}</small></button>`;

// --- Pages des onglets -------------------------------------------------------------------------------

function openTab(tab) {
  if (tab === ui.tab && tab !== 'map') tab = 'map';
  ui.tab = tab; closePanel(); ui.mode = null;
  $('page').hidden = tab === 'map';
  lastPage = ''; renderPage();
  sfx.play('click', 0.3);
}
let lastPage = '';
let pagePointer = false;
function renderPage() {
  if (ui.tab === 'map') return;
  const html = { transport: transportPage, upgrade: upgradePage, missions: missionsPage, shop: shopPage }[ui.tab]();
  if (html !== lastPage && !pagePointer) { $('page-body').innerHTML = html; lastPage = html; }
}

function transportPage() {
  const free = G.freeVehicles(S).length;
  const types = G.consumerTypes(S);
  const auto = G.hasTech(S, 'regulation');
  const nameOf = (t) => (t === 'chantier' ? 'Grand chantier' : BUILDINGS[t].name);
  const recv = (t) => {
    if (t === 'chantier') return Object.keys(G.curStage(S)?.need || {}).map(ic).join('');
    const d = BUILDINGS[t]; return Object.keys(d.fuel || d.recipe.in).map(ic).join('');
  };
  return `<h2>🚚 Transport</h2>
    <div class="card depot"><div><b>Dépôt central · Nv ${S.depotLvl}</b><small>${G.fleetCount(S)} véhicules · ${free} libre${free > 1 ? 's' : ''} · vitesse +${(S.depotLvl - 1) * 10} %</small></div>
      <button class="primary small" data-act="depot-up" ${S.credits < G.depotCost(S) ? 'disabled' : ''}>+10 % ${cr(G.depotCost(S))}</button></div>
    <h3>Lignes · ${S.lines.length}</h3>
    ${S.lines.length ? `<div class="lines">${S.lines.map((L) => lineRow(L, true)).join('')}</div>` : '<p class="muted">Aucune ligne. Touche un bâtiment sur la carte, puis « Envoyer vers… » pour créer ta première ligne.</p>'}
    <h3>Flotte</h3>
    <div class="list">${FLEET.map((f) => {
    const F = S.fleet[f.id]; const open = G.fleetUnlocked(S, f);
    if (!open) return `<div class="item locked"><span class="vi">🔒</span><span><b>${f.name}</b><small>${f.cap} par voyage · ère ${esc(ERAS[f.era].name)}</small></span></div>`;
    const nf = S.vehicles.filter((v) => v.model === f.id && !v.line).length;
    return `<div class="item two"><span class="vi">${VEH_ICON[f.id]}</span>
      <span><b>${f.name} ×${F.n}</b><small>Nv ${F.lvl} · ${G.capOf(S, f.id)} par voyage · ${fmtR(G.speedOf(S, f.id))} cases/s · ${nf} libre${nf > 1 ? 's' : ''}</small></span>
      <span class="row"><button class="secondary small" data-act="buy-veh" data-id="${f.id}" ${S.credits < G.vehicleCost(S, f.id) ? 'disabled' : ''}>+1 ${cr(G.vehicleCost(S, f.id))}</button>
      ${F.n ? `<button class="ghost small" data-act="up-veh" data-id="${f.id}" ${S.credits < G.fleetLvlCost(S, f.id) ? 'disabled' : ''}>Nv ${F.lvl + 1} ${cr(G.fleetLvlCost(S, f.id))}</button>` : ''}</span></div>`;
  }).join('')}</div>
    ${auto ? `<h3>🚦 Livraisons automatiques</h3>
    <p class="muted">Les véhicules libres (hors lignes) servent d’abord le haut de la liste. Le reste part au Siège.</p>
    <div class="list prio">${types.map((t, i) => `<div class="item"><span class="num">${i + 1}</span><span><b>${esc(nameOf(t))}</b><small>reçoit ${recv(t)}</small></span>
      <span class="row"><button class="ghost small" data-act="prio" data-type="${t}" data-dir="-1" ${i === 0 ? 'disabled' : ''}>▲</button><button class="ghost small" data-act="prio" data-type="${t}" data-dir="1" ${i === types.length - 1 ? 'disabled' : ''}>▼</button></span></div>`).join('')}
      <div class="item last"><span class="num">💰</span><span><b>Siège</b><small>stocke et vend le reste</small></span></div></div>`
    : '<div class="card locked-card"><b>🚦 Livraisons automatiques</b><small>Plus tard, le laboratoire pourra découvrir le Régulateur de trafic : les véhicules libres livreront alors tout seuls.</small></div>'}`;
}

function upgradePage() {
  const pw = G.power(S);
  const list = S.buildings.filter((b) => !BUILDINGS[b.type].fixed && !G.isBuilding(b)).sort((a, b) => G.upgradeCost(S, a, 1) - G.upgradeCost(S, b, 1));
  const labo = has('labo');
  return `<h2>⬆️ Améliorer</h2>
    <div class="gauges">
      <div class="gauge"><span>⚡ Énergie</span><b class="${pw.ratio < 1 ? 'bad' : ''}">${fmt(pw.demand)} / ${fmt(pw.supply)} kW</b></div>
      ${S.era >= 1 ? `<div class="gauge"><span>🏭 Pollution</span><i class="bar pol"><i style="width:${Math.round(S.pollution)}%"></i></i><small>${S.pollution > 50 ? `production −${Math.round((1 - G.pollutionFactor(S)) * 100)} %` : 'tout va bien'}</small></div>` : ''}
    </div>
    <div class="row between"><h3>Bâtiments</h3>${multButtons()}</div>
    <div class="list">${list.map((b) => { const n = upgradeN(b); const c = G.upgradeCost(S, b, n); const res = G.outRes(b); return `<div class="item"><span class="lv">Nv ${b.lvl}</span>
      <span><b>${esc(BUILDINGS[b.type].name)}</b><small>${res ? `${ic(res)} ${fmtR(G.outputPerSec(S, b, pw))}/s` : BUILDINGS[b.type].power ? `⚡ ${fmt(BUILDINGS[b.type].power * b.lvl * G.milestoneMult(b.lvl))} kW` : '🔬'} · palier ${G.nextMilestone(b.lvl) ?? '—'}</small></span>
      <button class="primary small" data-act="level" data-id="${b.id}" ${S.credits < c ? 'disabled' : ''}>+${n} ${cr(c)}</button></div>`; }).join('') || '<p class="muted">Construis ton premier bâtiment avec le bouton Construire.</p>'}</div>
    ${labo ? `<h3>🔬 Recherche · ${fmt(S.research.pts)} points</h3><div class="list">${TECHS.map((t) => { const done = G.hasTech(S, t.id); return `<div class="item"><span class="vi">${t.icon}</span><span><b>${esc(t.name)}</b><small>${esc(t.desc)}</small></span>
      ${done ? '<span class="ok">✓</span>' : `<button class="secondary small" data-act="tech" data-id="${t.id}" ${S.research.pts < t.cost ? 'disabled' : ''}>🔬 ${fmt(t.cost)}</button>`}</div>`; }).join('')}</div>` : ''}
    <h3>Siège</h3>${siegePanel()}`;
}

const today = () => new Date().toISOString().slice(0, 10);
const quizToday = () => QUIZ[Math.floor(Date.now() / 864e5) % QUIZ.length];
const quizDone = () => S.quiz === today();
function missionsPage() {
  const q = currentQuest();
  const d = M.dailyMissions(S);
  const all = d.missions.every((m) => m.claimed);
  const qz = quizToday();
  const weekend = [0, 6].includes(new Date().getDay());
  return `<h2>📋 Missions</h2>
    ${weekend ? '<div class="weekend">🎉 Week-end ITER : contrats payés ×2 !</div>' : ''}
    ${S.login.pending ? `<div class="card login"><b>Bonus de connexion · jour ${S.login.streak}</b><button class="primary small" data-act="login-claim">Prendre ${st(M.LOGIN_STARS[(S.login.streak - 1) % 7])}</button></div>` : ''}
    ${q ? `<div class="card"><small>Quête en cours</small><b>${esc(q.text)}</b><button class="secondary small" data-act="hint">💡 Indice</button></div>` : ''}
    <h3>Missions du jour</h3>
    <div class="list">${d.missions.map((m, i) => { const p = M.missionProgress(S, m); const ok = p >= m.target; return `<div class="item"><span class="vi">${ok ? '✅' : '📌'}</span>
      <span><b>${esc(m.text.replace('{n}', fmt(m.target)))}</b><i class="bar"><i style="width:${Math.round((p / m.target) * 100)}%"></i></i></span>
      ${m.claimed ? '<span class="ok">✓</span>' : `<button class="primary small" data-act="mission" data-i="${i}" ${ok ? '' : 'disabled'}>${st(m.stars)}</button>`}</div>`; }).join('')}
      <div class="item chest"><span class="vi">🎁</span><span><b>Coffre du jour</b><small>Termine les 3 missions</small></span>${d.chest ? '<span class="ok">✓</span>' : `<button class="primary small" data-act="chest" ${all ? '' : 'disabled'}>${st(M.CHEST.stars)}</button>`}</div></div>
    <h3>Quiz du jour</h3>
    <div class="card quiz"><b>${esc(qz.q)}</b>${quizDone() ? '<small>Reviens demain pour une nouvelle question.</small>' : `<div class="row">${qz.a.map((a, i) => `<button class="ghost small" data-act="quiz" data-i="${i}">${esc(a)}</button>`).join('')}</div>`}</div>
    ${S.era >= 1 || S.site !== 'cadarache' ? `<h3>Contrats des partenaires</h3>
    <div class="list">${S.contracts.map((k) => `<div class="item"><span class="vi">${partnerHtml(k.partner)}</span><span><b>${esc(PARTNER_CAST[k.partner]?.name || k.partner)}</b><small>veut ${fmt(k.qty)} ${ic(k.res)} · ${duration(k.time)}</small></span>
      <button class="primary small" data-act="contract" data-id="${k.id}" ${S.stock[k.res] >= k.qty ? '' : 'disabled'}>${cr(k.reward)}${k.stars ? ' ⭐' : ''}</button></div>`).join('') || '<p class="muted">De nouveaux contrats arrivent bientôt.</p>'}</div>` : ''}
    <h3>Le savais-tu ? · ${(S.facts || []).length} / ${FACTS.length}</h3>
    <div class="facts">${(S.facts || []).map((i) => `<div class="fact">${esc(FACTS[i])}</div>`).join('') || '<p class="muted">Termine des étapes du chantier pour débloquer des fiches.</p>'}</div>
    <h3>Succès</h3>
    <div class="list">${M.ACHIEVEMENTS.map((a) => { const v = Math.min(a.n, a.get(S)); const got = S.ach.includes(a.id); return `<div class="item ${got ? 'got' : ''}"><span class="vi">${got ? '🏆' : '🎖️'}</span><span><b>${esc(a.name)}</b><small>${esc(a.desc)} · ${fmt(v)}/${fmt(a.n)}</small></span>${got ? '<span class="ok">✓</span>' : st(a.stars)}</div>`; }).join('')}</div>`;
}

function shopPage() {
  const owned = Object.entries(S.managers.owned);
  return `<h2>⭐ Boutique</h2><p class="muted">Les étoiles se gagnent en jouant : quêtes, missions, succès, contrats. Jamais d’achat réel.</p>
    <div class="list">
      <div class="item"><span class="vi">⚡</span><span><b>Boost ×2 · 10 min</b><small>${S.boostLeft > 0 ? `actif encore ${duration(S.boostLeft)}` : 'Toute la production double'}</small></span><button class="primary small" data-act="boost" ${S.stars < M.BOOST_COST ? 'disabled' : ''}>${st(M.BOOST_COST)}</button></div>
      <div class="item"><span class="vi">⏩</span><span><b>Bond dans le temps · 1 h</b><small>Gagne tout de suite 1 h de production</small></span><button class="primary small" data-act="warp" ${S.stars < 20 ? 'disabled' : ''}>${st(20)}</button></div>
      <div class="item"><span class="vi">🃏</span><span><b>Recruter un manager</b><small>Commun 60 %, rare 28 %, épique 10 %, légendaire 2 %</small></span><button class="primary small" data-act="recruit" ${S.stars < M.PACK_COST ? 'disabled' : ''}>${st(M.PACK_COST)}</button></div>
    </div>
    <h3>Mes managers · ${owned.length} / ${M.MANAGERS.length}</h3>
    <div class="mgrs">${M.MANAGERS.map((m) => { const o = S.managers.owned[m.id]; const where = Object.entries(S.managers.assign).find(([, v]) => v === m.id); const b = where && G.byId(S, Number(where[0]));
    return `<div class="mcard ${o ? '' : 'off'}" style="--c:${M.RARITY[m.rarity].color}"><span class="me">${o ? m.emoji : '❔'}</span><b>${o ? esc(m.name) : '???'}</b><small>${M.RARITY[m.rarity].name}${o ? ` · Nv ${o.lvl}` : ''}</small><small>${o ? esc(m.job) : ''}</small>${b ? `<small class="at">📍 ${esc(BUILDINGS[b.type].name)}</small>` : ''}</div>`; }).join('')}</div>`;
}

// --- Fenêtres --------------------------------------------------------------------------------------

function showModal(html, cls = '', closable = true) { $('modal-body').innerHTML = html; $('modal-body').className = cls; $('modal-x').hidden = !closable; $('modal').hidden = false; }
function closeModal() { $('modal').hidden = true; }

function managerPicker(bId) {
  const b = G.byId(S, bId);
  const list = M.MANAGERS.filter((m) => S.managers.owned[m.id] && m.types.includes(b.type));
  showModal(`<h2>Manager pour ${esc(BUILDINGS[b.type].name)}</h2>
    <div class="mgrs">${list.map((m) => `<button class="mcard" style="--c:${M.RARITY[m.rarity].color}" data-act="mgr-set" data-id="${bId}" data-m="${m.id}"><span class="me">${m.emoji}</span><b>${esc(m.name)}</b><small>${M.RARITY[m.rarity].name} · ×${M.RARITY[m.rarity].mult}</small></button>`).join('') || '<p class="muted">Aucun manager compatible. Recrute-en dans la Boutique.</p>'}</div>
    <div class="row center">${S.managers.assign[bId] ? `<button class="ghost" data-act="mgr-set" data-id="${bId}" data-m="">Retirer</button>` : ''}<button class="primary" data-act="modal-close">Fermer</button></div>`);
}

function settingsModal() {
  const v = sfx.volumes();
  showModal(`<h2>⚙ Réglages</h2>
    <div class="settings">
      <label>🎵 Musique <input type="range" min="0" max="100" value="${Math.round(v.music * 100)}" data-vol="music" /></label>
      <label>🔊 Bruitages <input type="range" min="0" max="100" value="${Math.round(v.sfx * 100)}" data-vol="sfx" /></label>
      <label class="check"><input type="checkbox" data-act="vibe" ${pref('gotc_vibe', '1') === '1' ? 'checked' : ''} /> 📳 Vibrations légères</label>
    </div>
    <div class="row center">
      <button class="secondary small" data-act="fullscreen">⛶ Plein écran</button>
      ${connected ? '<button class="ghost small" data-act="signout">Se déconnecter</button>' : '<button class="ghost small" data-act="signin">☁️ Sauvegarde cloud</button>'}
      <button class="ghost small" data-act="save">Sauvegarder</button>
      <button class="ghost small" data-act="tuto-replay">👷 Revoir le tutoriel</button>
      <button class="ghost small" data-act="update">🔄 Mettre à jour le jeu</button>
    </div>
    <p class="muted">Astuce : ajoute le jeu à l’écran d’accueil pour l’avoir comme une appli.</p>
    <div class="row center"><button class="danger small" data-act="reset">${ui.confirmReset ? 'Vraiment tout effacer ?' : 'Recommencer à zéro'}</button><button class="primary" data-act="modal-close">Fermer</button></div>
    <p class="muted tiny">Version ${VERSION} · Modèles 3D : Kenney et KayKit (CC0). Musique générée en direct.</p>`);
}

// Écran de retour : ce qui a été produit pendant l'absence, à doubler pour 5 étoiles.
function returnModal(res) {
  const gains = Object.entries(res.stock).filter(([, v]) => v >= 1);
  ui.offline = res;
  showModal(`<div class="celebrate">🌙</div><h2>Bon retour !</h2>
    <p class="muted">Pendant ${duration(res.seconds)}, le chantier a continué sans toi.</p>
    <p class="big">+${fmt(res.earned)}</p>
    ${gains.length ? `<p>${gains.map(([k, n]) => `${ic(k)} +${fmt(n)}`).join(' &nbsp; ')}</p>` : ''}
    <div class="row center"><button class="secondary" data-act="offline-double" ${S.stars < 5 ? 'disabled' : ''}>Doubler ${st(5)}</button><button class="primary" data-act="modal-close">Récupérer</button></div>`);
}

function worldModal() {
  const done = new Set([...(S.meta.done || []), ...(G.curStage(S) ? [] : [S.site])]);
  const worldDone = WORLD_ORDER.every((k) => done.has(k));
  const pin = (k) => { const s = SITES[k]; const ok = done.has(k); return `<button class="pin ${ok ? 'ok' : ''}" style="left:${s.x}%;top:${s.y}%" data-act="${ok ? '' : 'site'}" data-site="${k}">${s.flag}</button>`; };
  const card = (k) => { const s = SITES[k]; const ok = done.has(k); return `<button class="site ${ok ? 'ok' : ''}" data-act="${ok ? '' : 'site'}" data-site="${k}" ${ok ? 'disabled' : ''}><span>${s.flag}</span><span><b>${esc(s.name)}${ok ? ' ✓' : ''}</b><small>${esc(s.constraint)}</small></span></button>`; };
  showModal(`<h2>${worldDone ? '🌐 Réseau mondial puis l’espace' : '🌍 Des centrales dans le monde'}</h2>
    <p class="muted">${worldDone ? 'Les 7 centrales sont reliées en un super-réseau mondial ! Prochaine frontière : l’hélium-3 de la Lune, puis Mars.' : 'Choisis un pays membre d’ITER. Chaque site a sa contrainte. Tu gardes tes étoiles et tes managers, et chaque centrale finie donne +15 % de production pour toujours.'}</p>
    ${worldDone ? '' : `<div class="worldmap">${WORLD_ORDER.map(pin).join('')}</div>`}
    <div class="sites">${(worldDone ? SPACE_ORDER : WORLD_ORDER).map(card).join('')}</div>
    <div class="row center"><button class="ghost" data-act="modal-close">Plus tard</button></div>`, 'wide');
}

// Mini-jeu aux grandes étapes : allumer le plasma au bon moment.
function miniGame() {
  let tries = 3; let hits = 0; let pos = 0; let dir = 1; let raf = 0;
  const zone = [0.4 + Math.random() * 0.2, 0];
  zone[1] = zone[0] + 0.16;
  showModal(`<h2>⚡ Allumage !</h2><p class="muted">Touche « Allumer » quand l’aiguille est dans la zone verte. 3 essais, 1 ⭐ par réussite.</p>
    <div class="gauge-game"><i class="zone" style="left:${zone[0] * 100}%;width:${(zone[1] - zone[0]) * 100}%"></i><i class="needle" id="mg-needle"></i></div>
    <p id="mg-info">Essais : 3 · Réussites : 0</p>
    <div class="row center"><button class="primary" id="mg-go" type="button">Allumer !</button></div>`);
  const needle = $('mg-needle');
  const loop = () => { pos += dir * 0.012; if (pos > 1 || pos < 0) dir *= -1; pos = Math.max(0, Math.min(1, pos)); needle.style.left = `${pos * 100}%`; raf = requestAnimationFrame(loop); };
  raf = requestAnimationFrame(loop);
  $('mg-go').addEventListener('click', () => {
    tries -= 1; const ok = pos >= zone[0] && pos <= zone[1];
    if (ok) { hits += 1; sfx.play('done'); vibe(40); } else sfx.play('error');
    $('mg-info').textContent = `Essais : ${tries} · Réussites : ${hits}`;
    if (tries <= 0) {
      cancelAnimationFrame(raf);
      S.stars += hits;
      showModal(`<div class="celebrate">${hits ? '✨' : '💨'}</div><h2>${hits ? `+${hits} ⭐` : 'Raté, de peu !'}</h2><p class="muted">${hits === 3 ? 'Allumage parfait !' : 'Le plasma est capricieux.'}</p><div class="row center"><button class="primary" data-act="modal-close">Continuer</button></div>`);
    }
  });
}

// --- Histoire -----------------------------------------------------------------------------------------

let storyLines = null; let storyIdx = 0; let storyThen = null;
function playStory(title, lines, then) {
  storyLines = lines; storyIdx = 0; storyThen = then; $('story-title').textContent = title || '';
  showStoryLine();
}
function showStoryLine() {
  const [who, text] = storyLines[storyIdx];
  const c = CAST[who];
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
  const key = S.site === 'cadarache' ? `era${S.era}` : `site-${S.site}`;
  if ((S.story || []).includes(key)) { then?.(); return; }
  S.story = [...(S.story || []), key];
  if (S.site === 'cadarache') { const e = ERA_STORY[S.era]; playStory(e.title, e.lines, then); }
  else { const l = SITE_LINES[S.site]; playStory(`${SITES[S.site].flag} ${SITES[S.site].name}`, [l, ['camille', SITES[S.site].constraint]], then); }
}

// --- Actions -------------------------------------------------------------------------------------------

function selectBuilding(b) {
  if (BUILDINGS[b.type].kind === 'depot') { openTab('transport'); return; }
  if (BUILDINGS[b.type].kind === 'project') { openPanel({ kind: 'chantier' }); return; }
  openPanel({ kind: 'building', id: b.id });
}
function onTap(c, r, bid) {
  vibe(6);
  const b = bid ? G.byId(S, bid) : G.buildingAt(S, c, r);
  if (b) { selectBuilding(b); return; }
  const slot = G.slotAt(S, c, r);
  if (slot && G.zoneOpen(S, slot.zone)) { openPanel({ kind: 'slot', id: slot.id }); return; }
  if (slot) { toast(`Zone fermée : elle s’ouvre à l’ère « ${ERAS[slot.zone].name} ».`); return; }
  closePanel();
}

function handleAct(el) {
  const act = el.dataset.act; const id = Number(el.dataset.id);
  sfx.unlock();
  switch (act) {
    case 'close': closePanel(); break;
    case 'modal-close': closeModal(); break;
    case 'close-page': openTab('map'); break;
    case 'mult': ui.mult = el.dataset.v === 'max' ? 'max' : Number(el.dataset.v); lastPanel = ''; lastPage = ''; break;
    case 'level': { const b = G.byId(S, id); if (b && G.levelUp(S, b, upgradeN(b))) vibe(8); break; }
    case 'speedup': { const b = G.byId(S, id); const c = G.speedUpCost(b); if (b?.busy && S.stars >= c) { S.stars -= c; b.busy.left = 0.01; } else sfx.play('error'); break; }
    case 'build': { const b = G.build(S, el.dataset.type, Number(el.dataset.slot)); if (b) { closePanel(); vibe(20); } break; }
    case 'mgr-pick': managerPicker(id); break;
    case 'mgr-set': M.assignManager(S, el.dataset.m || null, id); closeModal(); sfx.play('confirm'); break;
    case 'sell': G.sell(S, el.dataset.res, Infinity); break;
    case 'siege-up': G.upgradeSiege(S); break;
    case 'depot-up': G.upgradeDepot(S); break;
    case 'buy-veh': if (G.buyVehicle(S, el.dataset.id)) vibe(10); break;
    case 'up-veh': G.upgradeFleet(S, el.dataset.id); break;
    case 'prio': G.movePrio(S, el.dataset.type, Number(el.dataset.dir)); sfx.play('click', 0.3); break;
    case 'tech': G.buyTech(S, el.dataset.id); break;
    case 'hint': showHint(); break;
    case 'hint-tab': hideHint(); openTab(el.dataset.tab); break;
    case 'res': if (ui.panel?.kind === 'res' && ui.panel.res === el.dataset.res) closePanel(); else { if (ui.tab !== 'map') openTab('map'); ui.mode = null; openPanel({ kind: 'res', res: el.dataset.res }); } break;
    case 'goto': { const b = G.byId(S, id); if (b) { if (ui.tab !== 'map') openTab('map'); renderer.centerOn(G.center(b).c, G.center(b).r); selectBuilding(b); } break; }
    case 'staff': { const b = G.byId(S, id); if (b) G.setStaff(S, b, Number(el.dataset.d)); break; }
    case 'route': openPanel({ kind: 'route', from: Number(el.dataset.from) || null, to: Number(el.dataset.to) || null, res: el.dataset.res || null }); break;
    case 'back': { const p = ui.prevPanel; ui.prevPanel = null; if (p) openPanel(p); else closePanel(); break; }
    case 'line-make': { const L = G.createLine(S, Number(el.dataset.src), Number(el.dataset.dst), el.dataset.res); if (L) { toast(`Ligne : ${bname(G.byId(S, L.src))} → ${bname(G.byId(S, L.dst))}`, true); vibe(15); const p = ui.prevPanel; ui.prevPanel = null; if (p) openPanel(p); else selectBuilding(G.byId(S, L.src)); } break; }
    case 'line-add': G.addToLine(S, id); break;
    case 'line-sub': G.removeFromLine(S, id); break;
    case 'line-del': G.removeLine(S, id); break;
    case 'mission': { const d = M.dailyMissions(S); const m = d.missions[Number(el.dataset.i)]; if (m && !m.claimed && M.missionProgress(S, m) >= m.target) { m.claimed = true; S.stars += m.stars; S.credits += m.credits; sfx.play('coin'); toast(`+${m.stars} ⭐`, true); } break; }
    case 'chest': { const d = M.dailyMissions(S); if (!d.chest && d.missions.every((m) => m.claimed)) { d.chest = true; S.stars += M.CHEST.stars; S.credits += M.CHEST.credits; sfx.play('done'); toast(`Coffre : +${M.CHEST.stars} ⭐`, true); } break; }
    case 'login-claim': { const n = M.LOGIN_STARS[(S.login.streak - 1) % 7]; S.stars += n; S.login.pending = false; sfx.play('coin'); toast(`+${n} ⭐`, true); break; }
    case 'quiz': { const qz = quizToday(); S.quiz = today(); if (Number(el.dataset.i) === qz.ok) { S.stars += 2; toast('Bonne réponse : +2 ⭐', true); sfx.play('done'); } else { toast(`Raté ! C’était : ${qz.a[qz.ok]}.`); sfx.play('error'); } break; }
    case 'contract': G.deliverContract(S, id); break;
    case 'boost': if (M.buyBoost(S)) { sfx.play('done'); toast('Boost ×2 activé pour 10 min !', true); } break;
    case 'warp': if (S.stars >= 20) { S.stars -= 20; const r = G.catchUp(S, 3600); toast(`⏩ +${fmt(r.earned)} crédits`, true); sfx.play('done'); } break;
    case 'recruit': { const r = M.recruit(S); if (r) { sfx.play('done'); vibe(30); showModal(`<div class="mcard big" style="--c:${M.RARITY[r.m.rarity].color}"><span class="me">${r.m.emoji}</span><b>${esc(r.m.name)}</b><small>${M.RARITY[r.m.rarity].name} · ${esc(r.m.job)}</small><small>×${M.RARITY[r.m.rarity].mult} sur ${r.m.types.length > 4 ? 'tous les bâtiments' : r.m.types.map((t) => BUILDINGS[t].name).join(', ')}</small></div>
      <p>${r.dup ? 'Déjà dans l’équipe : son niveau progresse.' : 'Nouveau manager ! Affecte-le depuis la fiche d’un bâtiment.'}</p><div class="row center"><button class="primary" data-act="modal-close">Super !</button></div>`); } break; }
    case 'offline-double': if (S.stars >= 5 && ui.offline) { S.stars -= 5; S.credits += ui.offline.earned; S.earned += ui.offline.earned; ui.offline = null; closeModal(); toast('Gains doublés !', true); sfx.play('coin'); } break;
    case 'era-intro': closeModal(); eraIntro(() => miniGame()); break;
    case 'world': worldModal(); break;
    case 'site': { const k = el.dataset.site; if (!SITES[k]) break; S = G.startSite(S, k); renderer.resetGround(); closeModal(); closePanel(); ui.tab = 'map'; $('page').hidden = true; renderer.fit(); centerStart(); sfx.setMusicEra(4); eraIntro(); persist(); break; }
    case 'fullscreen': toggleFullscreen(); break;
    case 'tuto-start': closeModal(); ui.mode = null; openTab('map'); tutorial.start(0); break;
    case 'tuto-skip': closeModal(); tutorial.finish(); break;
    case 'update': forceUpdate(); break;
    case 'tuto-replay': closeModal(); ui.mode = null; openTab('map'); tutorial.start(0); break;
    case 'vibe': setPref('gotc_vibe', el.checked ? '1' : '0'); break;
    case 'save': persist(true); break;
    case 'signin': closeModal(); $('auth-modal').showModal(); break;
    case 'signout': signOut(); connected = false; closeModal(); break;
    case 'reset': if (!ui.confirmReset) { ui.confirmReset = true; settingsModal(); } else resetAll(); break;
    default: break;
  }
  lastPanel = ''; lastPage = '';
  renderPanel(); renderPage();
}

// Force la dernière version : vide le cache du navigateur pour les fichiers du jeu, puis recharge.
async function forceUpdate() {
  toast('Mise à jour en cours…');
  await persist();
  const files = ['index.html', 'css/game.css', 'js/main.js', 'js/auth.js', 'js/save.js', 'js/config.js',
    ...['audio', 'data', 'meta', 'render', 'sim', 'story', 'tutorial', 'world'].map((f) => `js/game/${f}.js`)];
  try {
    const regs = await navigator.serviceWorker?.getRegistrations?.() || [];
    await Promise.all(regs.map((r) => r.unregister()));
    if (window.caches) await Promise.all((await caches.keys()).map((k) => caches.delete(k)));
    await Promise.all(files.map((f) => fetch(f, { cache: 'reload' }).catch(() => {})));
  } catch (err) { console.warn(err); }
  location.reload();
}

async function resetAll() {
  try { for (const k of Object.keys(localStorage)) if (k.startsWith('gotc')) localStorage.removeItem(k); } catch { /* ignore */ }
  S = createGame();
  S.tutorial = 0; S.freshStart = true;
  await persist();
  location.reload();
}

function toggleFullscreen() {
  const d = document;
  if (d.fullscreenElement) d.exitFullscreen?.(); else d.documentElement.requestFullscreen?.({ navigationUI: 'hide' }).catch(() => toast('Plein écran indisponible ici : ajoute le jeu à l’écran d’accueil.'));
}

// --- Entrées : tap, glisser, pincer, molette ----------------------------------------------------------

function bindInput() {
  const stage = $('stage');
  const pts = new Map();
  let moved = 0; let pinch = 0; let downEl = null;
  stage.addEventListener('pointerdown', (e) => {
    downEl = e.target.closest?.('[data-bid],[data-slot]') || null;
    stage.setPointerCapture(e.pointerId);
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pts.size === 1) moved = 0;
    if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch = Math.hypot(a.x - b.x, a.y - b.y); moved = 99; }
  });
  stage.addEventListener('pointermove', (e) => {
    const p = pts.get(e.pointerId);
    if (!p) return;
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
  const up = (e) => {
    if (!pts.has(e.pointerId)) return;
    pts.delete(e.pointerId);
    if (pts.size || moved > 8 || e.type !== 'pointerup') return;
    sfx.unlock();
    if (downEl?.dataset.slot) { openPanel({ kind: 'slot', id: Number(downEl.dataset.slot) }); return; }
    if (downEl?.dataset.bid) { const b = G.byId(S, Number(downEl.dataset.bid)); if (b) { selectBuilding(b); return; } }
    const rect = stage.getBoundingClientRect();
    const t = renderer.screenToTile(e.clientX - rect.left, e.clientY - rect.top);
    onTap(t.c, t.r, t.bid);
  };
  stage.addEventListener('pointerup', up);
  stage.addEventListener('pointercancel', up);
  stage.addEventListener('wheel', (e) => {
    e.preventDefault();
    const rect = stage.getBoundingClientRect();
    renderer.zoomAt(e.deltaY < 0 ? 1.1 : 1 / 1.1, e.clientX - rect.left, e.clientY - rect.top);
  }, { passive: false });

  for (const id of ['panel', 'page']) {
    $(id).addEventListener('pointerdown', () => { if (id === 'panel') panelPointer = true; else pagePointer = true; });
    $(id).addEventListener('click', (e) => { const el = e.target.closest('[data-act]'); if (el && el.type !== 'checkbox' && el.dataset.act) handleAct(el); });
  }
  window.addEventListener('pointerup', () => { setTimeout(() => { panelPointer = false; pagePointer = false; }, 0); });
  $('modal').addEventListener('click', (e) => { const el = e.target.closest('[data-act]'); if (el && el.type !== 'checkbox' && el.dataset.act) handleAct(el); });
  $('modal').addEventListener('change', (e) => { const el = e.target.closest('[data-act]'); if (el) handleAct(el); });
  $('modal').addEventListener('input', (e) => { const el = e.target.closest('[data-vol]'); if (el) sfx.setVolume(el.dataset.vol, Number(el.value) / 100); });
  document.querySelectorAll('#tabs .tab').forEach((b) => b.addEventListener('click', () => { sfx.unlock(); vibe(6); openTab(b.dataset.tab); }));
  document.querySelectorAll('#hud [data-tab]').forEach((b) => b.addEventListener('click', () => { sfx.unlock(); openTab(b.dataset.tab); }));
  $('btn-build').addEventListener('click', () => { sfx.unlock(); vibe(8); ui.mode = 'build'; closePanel(); sfx.play('click', 0.3); });
  $('build-done').addEventListener('click', () => { ui.mode = null; closePanel(); });
  $('questbar').addEventListener('click', () => { sfx.unlock(); if (!$('hintbox').hidden) hideHint(); else showHint(); });
  $('resbar').addEventListener('click', (e) => { const el = e.target.closest('[data-act]'); if (el) { sfx.unlock(); handleAct(el); } });
  $('hintbox').addEventListener('click', (e) => { const el = e.target.closest('[data-act]'); if (el) handleAct(el); else hideHint(); });
  $('chantier-pill').addEventListener('click', () => { sfx.unlock(); const ch = has('chantier'); renderer.centerOn(ch.c + 1.5, ch.r + 1.5); openPanel({ kind: 'chantier' }); });
  $('btn-settings').addEventListener('click', () => { sfx.unlock(); ui.confirmReset = false; settingsModal(); });
  $('btn-full').addEventListener('click', toggleFullscreen);
  $('story-next').addEventListener('click', nextStory);
  window.addEventListener('keydown', (e) => { if (e.key === 'Escape') { if (!$('modal').hidden) closeModal(); else if (ui.mode) { ui.mode = null; closePanel(); } else if (ui.panel) closePanel(); else openTab('map'); } });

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

// --- Sauvegarde -------------------------------------------------------------------------------------

let saving = false;
async function persist(manual = false) {
  if (saving) return;
  saving = true;
  try {
    S.savedAt = Date.now();
    await saveGame(JSON.parse(JSON.stringify(S, (k, v) => (k === '_door' || k === '_pw' ? undefined : v))));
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
  S = s;
  const away = (Date.now() - (S.savedAt || Date.now())) / 1000;
  if (away > 60 && G.curStage(S)) ui.pendingReturn = G.catchUp(S, away);
  return true;
}

// --- Boucle -----------------------------------------------------------------------------------------

let last = performance.now();
let acc = 0; let uiClock = 0; let metaClock = 0;
function frame(now) {
  const dt = Math.min(1, (now - last) / 1000);
  last = now;
  acc += dt;
  while (acc >= 0.1) { G.tick(S, 0.1); acc -= 0.1; }
  trackIncome(dt);
  renderer.sync(S, ui, now);
  updateHud();
  uiClock += dt;
  if (uiClock > 0.35) { uiClock = 0; renderPanel(); renderPage(); updateQuests(); renderResbar(); }
  metaClock += dt;
  if (metaClock > 5) { metaClock = 0; checkMeta(); }
  tutorial.update();
  requestAnimationFrame(frame);
}
function checkMeta() {
  M.ensureMeta(S);
  S.weekend = [0, 6].includes(new Date().getDay());
  for (const a of M.ACHIEVEMENTS) if (!S.ach.includes(a.id) && a.get(S) >= a.n) { S.ach.push(a.id); S.stars += a.stars; toast(`🏆 Succès : ${a.name} (+${a.stars} ⭐)`, true); sfx.play('done'); }
  if (M.checkLogin(S)) toast('Bonus de connexion disponible dans Missions !', true);
}
// Au début d'une partie : proposer le tutoriel ou le passer.
function askTutorial() {
  showModal(`<div class="celebrate">👷</div><h2>Tutoriel</h2><p class="muted">Marcel et Camille te montrent les bases en 2 minutes.</p>
    <div class="row center"><button class="ghost" data-act="tuto-skip">Passer</button><button class="primary" data-act="tuto-start">C’est parti</button></div>`, '', false);
}
function centerStart() {
  const sg = has('siege');
  if (S.site === 'cadarache' && S.era === 0) renderer.centerOn(sg.c + 1, sg.r + 2);
  else { const ch = has('chantier'); renderer.centerOn(ch.c + 1.5, ch.r + 1.5); }
}

async function boot() {
  const assets = await loadAssets((p) => { $('load-pct').textContent = `${Math.round(p * 100)} %`; });
  const hadSave = await restore();
  renderer = await createRenderer($('stage'), assets);
  tutorial = createTutorial({ getS: () => S, G, ui, onTap, openPanel, closePanel, openTab, renderer, sfx });
  bindInput();
  onAuthChange((session) => { connected = !!session; });
  window.addEventListener('resize', () => setTimeout(() => renderer.fit(), 50));
  document.addEventListener('visibilitychange', () => { if (document.hidden) persist(); });
  setInterval(() => persist(), 15000);
  sfx.setMusicEra(Math.min(4, S.era));
  centerStart();
  $('loading').classList.add('done');
  setTimeout(() => $('loading').remove(), 600);
  M.ensureMeta(S); checkMeta();
  // Nouvelle partie : l'histoire de l'ère 1, puis le tutoriel.
  if (!hadSave || S.freshStart) { S.freshStart = false; S.tutorial = null; eraIntro(() => askTutorial()); }
  else if (ui.pendingReturn) returnModal(ui.pendingReturn);
  else if (S.tutorial != null) tutorial.start(S.tutorial);
  if ('serviceWorker' in navigator && location.protocol === 'https:' && !location.hostname.endsWith('claudeusercontent.com')) navigator.serviceWorker.register('sw.js').catch(() => {});
  if (new URLSearchParams(location.search).has('debug')) window.__gotc = { get S() { return S; }, set S(v) { S = v; }, G, ui, renderer, onTap, tutorial, handleAct, openTab, openPanel, closePanel, miniGame, worldModal, returnModal };
  requestAnimationFrame(frame);
}

boot().catch((err) => {
  console.error(err);
  $('load-pct').textContent = `erreur : ${err.message}`;
});
