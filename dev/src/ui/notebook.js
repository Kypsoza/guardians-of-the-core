// Carnet de test : ce qu'il faut essayer, puis des questions à choix. Les réponses restent sur l'appareil jusqu'à la copie.
// Textes : [français, anglais]. `town` : ville toute prête conseillée. Une question = [identifiant, texte, choix].
import { t, getLang } from '../core/i18n.js';
import { ic } from './icons.js';

const L = (x) => x[getLang() === 'en' ? 1 : 0];
const PACE = [['Trop lent', 'Too slow'], ['Bien', 'Good'], ['Trop rapide', 'Too fast']];
const EASE = [['Très clair', 'Very clear'], ['À peu près', 'More or less'], ['Je suis perdu', 'I am lost']];
const LIKE = [['J’adore', 'Love it'], ['Bien', 'Good'], ['Bof', 'Meh'], ['À retirer', 'Remove it']];
const HARD = [['Trop facile', 'Too easy'], ['Bien', 'Good'], ['Trop dur', 'Too hard']];
export const BOOK = [
  { id: 'debut', name: ['Le début', 'The start'], do: [['Commence une nouvelle partie, lis les trois écrans, puis joue sans aide.', 'Start a new game, read the three screens, then play on your own.'], ['Touche une icône ronde sur le côté et lis la cause. Essaie le « ? ».', 'Tap a round icon on the side and read the cause. Try the “?”.'], ['Trace une route, puis place une ferme et une cuisine côte à côte.', 'Draw a road, then place a farm and a kitchen side by side.'], ['Termine les trois premières étapes du chantier.', 'Finish the first three steps of the site.']], q: [
    ['alerte', ['Quand il manque quelque chose, comprends-tu pourquoi ?', 'When something is missing, do you understand why?'], EASE],
    ['prerequis', ['Dans Chantier, vois-tu ce qu’il faut pour avancer ?', 'In Site, can you see what you need to move on?'], EASE],
    ['produit', ['Construire rangé par produit', 'Building by product'], LIKE],
    ['mission', ['Les missions facultatives', 'The optional missions'], LIKE],
    ['tuto', ['La présentation et les leçons sont…', 'The introduction and lessons are…'], [['Bien dosé', 'Just right'], ['Trop long', 'Too long'], ['Trop court', 'Too short'], ['Pas clair', 'Unclear']]],
    ['but', ['Trouves-tu seul quoi faire ensuite ?', 'Can you work out what to do next on your own?'], EASE],
    ['route', ['Tracer les routes au doigt', 'Drawing roads with a finger'], [['Facile', 'Easy'], ['Ça demande un essai', 'Takes a try'], ['Pénible', 'Annoying']]],
    ['rythme1', ['Le rythme de la première heure', 'The pace of the first hour'], PACE],
    ['ecran', ['L’écran pendant que tu joues', 'The screen while you play'], [['Bien rempli', 'Well balanced'], ['Trop chargé', 'Too busy'], ['Il manque des infos', 'Missing information']]] ] },
  { id: 'prod', town: 'debut', name: ['Production', 'Production'], do: [['Pose une usine à côté de son fournisseur et regarde le bonus « Bons voisins ».', 'Place a factory next to its supplier and check the “Good neighbours” bonus.'], ['Change la recette d’une cuisine ou d’une cimenterie.', 'Switch the recipe of a kitchen or a cement works.'], ['Recrute un responsable dans Gestion, Usines, Équipe, puis nomme-le sur un bâtiment.', 'Recruit a manager in Manage, Industry, Team, then appoint them to a building.']], q: [
    ['manque', ['Quand une production manque, trouves-tu pourquoi ?', 'When something is missing, can you find out why?'], EASE],
    ['voisin', ['Le bonus de voisinage', 'The neighbour bonus'], [['Me fait réfléchir', 'Makes me think'], ['Je ne l’ai pas remarqué', 'I did not notice it'], ['Inutile', 'Useless'], ['Trop fort', 'Too strong']]],
    ['recette', ['Les recettes au choix', 'The recipe choices'], [['Vrai choix intéressant', 'A real, interesting choice'], ['Toujours la même est meilleure', 'One is always better'], ['Je n’ai pas compris', 'I did not understand']]],
    ['equipe', ['Les responsables à recruter', 'The managers you recruit'], LIKE],
    ['fiche', ['La fiche d’une usine', 'A factory’s sheet'], [['Je comprends tout de suite', 'I get it at once'], ['À peu près', 'More or less'], ['Encore trop d’infos', 'Still too much']]],
    ['chaines', ['Le nombre de matières à gérer', 'The number of materials to manage'], [['Trop peu', 'Too few'], ['Bien', 'Good'], ['Trop', 'Too many']]],
    ['services', ['Eau, courant, déchets, entretien', 'Water, power, waste, maintenance'], HARD] ] },
  { id: 'ville', town: 'pays', name: ['Habitants', 'Residents'], do: [['Dans Construire, dessine un quartier le long d’une route et regarde les maisons arriver.', 'In Build, draw a district along a road and watch homes appear.'], ['Touche une maison pour voir ses besoins et ce qui manque pour évoluer.', 'Tap a home to see its needs and what it lacks to evolve.'], ['Bloque l’évolution des ouvriers, puis autorise-la de nouveau.', 'Block the evolution of workers, then allow it again.']], q: [
    ['quartier', ['Dessiner un quartier', 'Drawing a district'], [['Facile', 'Easy'], ['Ça demande un essai', 'Takes a try'], ['Pénible', 'Annoying']]],
    ['pousse', ['Les maisons arrivent…', 'Homes appear…'], [['Trop vite', 'Too fast'], ['Bien', 'Good'], ['Trop lentement', 'Too slowly']]],
    ['besoins', ['Les besoins des habitants', 'The needs of residents'], EASE],
    ['evolue', ['Les habitants qui évoluent tout seuls', 'Residents evolving on their own'], LIKE] ] },
  { id: 'argent', town: 'anneau', name: ['Argent', 'Money'], do: [['Dans Gestion, Ville, Argent, bouge les deux impôts et regarde ce que tu gagnes.', 'In Manage, Town, Money, move both taxes and see what you earn.'], ['Mets une marchandise en vente au comptoir et une autre à l’achat.', 'Put one good on sale at the counter and another to buy.'], ['Achète un navire et charge-le.', 'Buy a ship and load it.']], q: [
    ['dou', ['Sais-tu d’où vient ton argent ?', 'Do you know where your money comes from?'], EASE],
    ['impots', ['Les deux impôts', 'The two taxes'], [['Vrai choix', 'A real choice'], ['Je n’y touche jamais', 'I never touch them'], ['Je n’ai pas compris', 'I did not understand']]],
    ['comptoir', ['Le comptoir et les marchands', 'The counter and merchants'], LIKE],
    ['navires', ['Les navires', 'The ships'], LIKE],
    ['caisse', ['Ton argent est…', 'Your money is…'], [['Toujours trop juste', 'Always too tight'], ['Bien équilibré', 'Well balanced'], ['Vite inutile', 'Soon useless']]] ] },
  { id: 'pays', town: 'pays', name: ['Pays', 'Countries'], do: [['Ouvre la carte du monde avec le globe et signe avec un pays.', 'Open the world map with the globe and sign with a country.'], ['Joue toi-même un pays pendant quelques minutes, puis reviens.', 'Run a country yourself for a few minutes, then come back.'], ['Construis le monument d’un pays partenaire.', 'Build a partner country’s landmark.']], q: [
    ['monde', ['La carte du monde pour changer de pays', 'The world map to switch country'], EASE],
    ['self', ['Diriger un pays soi-même', 'Running a country yourself'], [['Je le ferais pour tous', 'I would do it for all'], ['Pour un ou deux', 'For one or two'], ['Je laisse les directeurs', 'I leave it to directors']]],
    ['diff', ['Les pays sont-ils assez différents ?', 'Are the countries different enough?'], [['Oui', 'Yes'], ['Un peu', 'A little'], ['Non', 'No']]],
    ['monument', ['Les monuments', 'The landmarks'], LIKE],
    ['zones', ['Le prix des zones à acheter', 'The price of areas'], [['Trop cher', 'Too expensive'], ['Bien', 'Good'], ['Trop bon marché', 'Too cheap']]] ] },
  { id: 'tokamak', town: 'plasma', name: ['Tokamak', 'Tokamak'], do: [['Charge « Juste avant le premier plasma » et finis la dernière étape.', 'Load “Just before first plasma” and finish the last step.'], ['Regarde la scène de fin en entier.', 'Watch the whole final scene.']], q: [
    ['voir', ['Voir le tokamak grandir étape par étape', 'Watching the tokamak grow step by step'], LIKE],
    ['scenes', ['Les petites scènes à chaque étape', 'The short scenes at each step'], [['Bien', 'Good'], ['Trop longues', 'Too long'], ['Trop courtes', 'Too short'], ['À retirer', 'Remove them']]],
    ['fin', ['La scène du premier plasma', 'The first plasma scene'], [['Émouvante', 'Moving'], ['Correcte', 'Fine'], ['Décevante', 'Disappointing']]],
    ['quantites', ['Les quantités demandées par les dernières étapes', 'The amounts asked by the last steps'], [['Trop grandes', 'Too large'], ['Bien', 'Good'], ['Trop petites', 'Too small']]],
    ['duree', ['20 heures ou plus pour arriver au plasma', '20 hours or more to reach the plasma'], [['Bien', 'Good'], ['Plus court', 'Shorter'], ['Plus long', 'Longer']]] ] },
  { id: 'apres', town: 'apres', name: ['Après', 'After'], do: [['Charge « Les essais d’ITER » et tire une première expérience dans Chantier, ITER.', 'Load “The ITER tests” and fire a first experiment in Site, ITER.'], ['Charge « Le démontage », lance la première étape et envoie un convoi.', 'Load “The dismantling”, start the first step and send a convoy.'], ['Charge « Les villes de l’énergie » puis « La relève ».', 'Load “The energy cities”, then “The handover”.']], q: [
    ['suite', ['Après le plasma, as-tu envie de continuer ?', 'After the plasma, do you want to go on?'], [['Oui, beaucoup', 'Yes, a lot'], ['Un peu', 'A little'], ['Non, c’est fini pour moi', 'No, I am done']]],
    ['conditions', ['Réussir les tirs de plasma', 'Succeeding at plasma shots'], HARD],
    ['choix', ['Le démontage et ses choix', 'The dismantling and its choices'], [['Choix difficiles, c’est bien', 'Hard choices, good'], ['Choix évidents', 'Obvious choices'], ['Je n’ai pas vu la différence', 'I saw no difference']]],
    ['missions', ['Les projets des pays', 'The country projects'], LIKE],
    ['villes', ['Les villes de l’énergie devraient être…', 'The energy cities should be…'], [['Comme maintenant', 'As they are'], ['De vraies villes à jouer', 'Real towns to play'], ['Plus courtes', 'Shorter']]],
    ['epilogue', ['La vraie fin du jeu', 'The real end of the game'], [['Satisfaisante', 'Satisfying'], ['Il manque quelque chose', 'Something is missing'], ['Pas atteinte', 'Not reached']]] ] },
  { id: 'neuf7', town: 'villes', name: ['Nouveautés', 'New'], do: [['Pose une ferme de blé et peins ses champs au doigt.', 'Place a wheat farm and paint its fields with your finger.'], ['Dans Paramètres, Test, fais venir une promesse, une élection, une crise et une vague du marché.', 'In Settings, Test, call a promise, an election, a crisis and a market wave.'], ['Fais venir le chat perdu et trois mini-jeux.', 'Call the lost cat and three mini-games.'], ['Ouvre une exposition, puis un souvenir, dans Construire.', 'Open an exhibition, then a souvenir, in Build.']], q: [
    ['champs', ['Peindre les champs de la ferme', 'Painting the farm’s fields'], [['Facile', 'Easy'], ['Ça demande un essai', 'Takes a try'], ['Pénible', 'Annoying']]],
    ['tailles', ['Les nouvelles tailles des bâtiments', 'The new building sizes'], LIKE],
    ['prix', ['Les prix qui bougent (nouvelles, saisons, vagues)', 'Moving prices (news, seasons, waves)'], [['Je m’en sers', 'I use them'], ['Je les regarde', 'I just watch them'], ['Je n’y comprends rien', 'I do not get it']]],
    ['politique', ['Le cap, les promesses et les élections', 'The course, promises and elections'], LIKE],
    ['voisins', ['Aider ou solliciter les maires voisins', 'Helping or asking the neighbouring mayors'], LIKE],
    ['jeux', ['Les dix nouveaux mini-jeux', 'The ten new mini-games'], LIKE],
    ['expos', ['Les expositions et les souvenirs', 'The exhibitions and souvenirs'], LIKE] ] },
  { id: 'main', name: ['En main', 'In hand'], do: [['Joue dix minutes sur ton appareil habituel, puis tourne-le si c’est un téléphone ou une tablette.', 'Play ten minutes on your usual device, then rotate it if it is a phone or tablet.']], q: [
    ['appareil', ['Tu joues sur…', 'You play on…'], [['Téléphone', 'Phone'], ['Tablette', 'Tablet'], ['Ordinateur', 'Computer']]],
    ['boutons', ['Toucher les boutons', 'Tapping the buttons'], [['Facile', 'Easy'], ['Je rate parfois', 'I sometimes miss'], ['Trop petits', 'Too small']]],
    ['gestion', ['Les quatre groupes de Gestion', 'The four Manage groups'], EASE],
    ['appels', ['Le jeu t’interpelle…', 'The game calls on you…'], [['Trop souvent', 'Too often'], ['Bien', 'Good'], ['Pas assez', 'Not enough']]] ] },
  { id: 'image', name: ['Image et son', 'Look and sound'], do: [['Regarde passer une saison, une barge et un convoi.', 'Watch a season, a barge and a convoy go by.'], ['Joue 15 minutes et touche le dos du téléphone.', 'Play 15 minutes and feel the back of the phone.'], ['Dézoome sur toute la ville, puis tourne la vue.', 'Zoom out on the whole town, then turn the view.']], q: [
    ['fluide', ['Le jeu est-il fluide ?', 'Does the game run smoothly?'], [['Toujours', 'Always'], ['Il saccade parfois', 'It stutters sometimes'], ['Il saccade souvent', 'It stutters often']]],
    ['chauffe', ['Le téléphone chauffe-t-il ?', 'Does the phone get hot?'], [['Non', 'No'], ['Un peu', 'A little'], ['Beaucoup', 'A lot']]],
    ['saisons', ['Les saisons et la météo', 'Seasons and weather'], LIKE],
    ['convois', ['Les barges et les convois', 'The barges and convoys'], LIKE],
    ['texte', ['La taille des textes', 'The text size'], [['Trop petite', 'Too small'], ['Bien', 'Good'], ['Trop grande', 'Too large']]],
    ['musique', ['La musique', 'The music'], LIKE],
    ['nuit', ['Aimerais-tu un cycle jour et nuit ?', 'Would you like a day and night cycle?'], [['Oui', 'Yes'], ['En option', 'As an option'], ['Non', 'No']]] ] },
  { id: 'bilan', name: ['Bilan', 'Summary'], do: [['Réponds à la fin, quand tu as vu un peu de tout.', 'Answer at the end, once you have seen a bit of everything.']], q: [
    ['fun', ['T’amuses-tu ?', 'Are you having fun?'], [['Beaucoup', 'A lot'], ['Oui', 'Yes'], ['Par moments', 'At times'], ['Non', 'No']]],
    ['attente', ['As-tu l’impression d’attendre ?', 'Does it feel like waiting?'], [['Jamais', 'Never'], ['Parfois', 'Sometimes'], ['Trop souvent', 'Too often']]],
    ['reflexion', ['Dois-tu réfléchir ?', 'Do you need to think?'], [['Pas assez', 'Not enough'], ['Juste bien', 'Just right'], ['Trop', 'Too much']]],
    ['absence', ['Le bilan quand tu reviens après une pause', 'The summary when you come back'], [['Utile', 'Useful'], ['Trop généreux', 'Too generous'], ['Pas assez', 'Not enough'], ['Pas vu', 'Not seen']]],
    ['revenir', ['As-tu envie de rouvrir le jeu le lendemain ?', 'Do you want to open the game again the next day?'], [['Oui', 'Yes'], ['Peut-être', 'Maybe'], ['Non', 'No']]],
    ['priorite', ['Que faut-il améliorer en premier ?', 'What should be improved first?'], [['Le début', 'The start'], ['La production', 'Production'], ['Les pays', 'The countries'], ['La fin du jeu', 'The end game'], ['Les graphismes', 'The graphics'], ['L’interface', 'The interface']]] ] },
];
export const total = BOOK.reduce((n, g) => n + g.q.length, 0);
const count = (A) => BOOK.reduce((n, g) => n + g.q.filter(([k]) => A[`${g.id}.${k}`] != null).length, 0);
const esc = (s) => String(s || '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
/** Réponses en texte simple, prêtes à coller dans la discussion. */
export function bookText(A, head) {
  const out = [head]; for (const g of BOOK) { const rows = g.q.filter(([k]) => A[`${g.id}.${k}`] != null).map(([k, q, o]) => `- ${L(q)} ${L(o[A[`${g.id}.${k}`]] || ['?', '?'])}`); const note = (A[`${g.id}.note`] || '').trim(); if (rows.length || note) out.push('', L(g.name), ...rows, ...(note ? [`- ${t('book_more')} : ${note}`] : [])); } return out.join('\n');
}
export function bookPanel(A, ui) {
  const g = BOOK.find((x) => x.id === ui.book); const tabs = [...BOOK.map((x) => { const all = x.q.every(([k]) => A[`${x.id}.${k}`] != null); return ['bpage', x.id, `${all ? '✓ ' : ''}${L(x.name)}`]; }), ['bpage', 'envoi', t('book_send')]];
  const head = { title: t('book'), icon: 'check', sub: t('book_n', { a: count(A), b: total }), tabs, tab: g ? g.id : 'envoi' };
  if (!g) return { ...head, body: `<p>${t('book_send_d')}</p><div class="acts"><button type="button" class="btn main wide" data-a="bookcopy">${ic('stock')}<span>${t('book_copy')}</span></button></div><textarea class="pre" rows="12" readonly aria-label="${t('book_ask')}">${esc(bookText(A, t('book')))}</textarea><div class="acts"><button type="button" class="btn danger" data-a="bookclear"><span>${t(ui.sure === 'book' ? 'book_clear2' : 'book_clear')}</span></button></div>` };
  const i = BOOK.indexOf(g); const next = BOOK[i + 1]?.id || 'envoi';
  return { ...head, body: `<h3>${t('book_do')}</h3><ul class="todo">${g.do.map((x) => `<li>${ic('target')}<span>${L(x)}</span></li>`).join('')}</ul>${g.town ? `<div class="acts"><button type="button" class="btn soft" data-a="town" data-v="${g.town}">${ic('play')}<span>${t('book_town')}</span></button></div>` : ''}<h3>${t('book_ask')}</h3>${g.q.map(([k, q, o]) => { const id = `${g.id}.${k}`; return `<fieldset class="quiz"><legend>${L(q)}</legend>${o.map((x, n) => `<button type="button" data-a="answer" data-v="${id}" data-w="${n}" aria-pressed="${A[id] === n}">${L(x)}</button>`).join('')}</fieldset>`; }).join('')}<label class="quiz"><b>${t('book_more')}</b><textarea rows="3" data-note="${g.id}.note">${esc(A[`${g.id}.note`])}</textarea></label><div class="acts"><button type="button" class="btn main wide" data-a="bpage" data-v="${next}"><span>${t('in_next')}</span>${ic('chevron')}</button></div>` };
}
