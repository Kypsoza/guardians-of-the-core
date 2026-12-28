// Le bon verbe pour le bon geste : doigt ou souris.
/** Le jeu dit « Touche » à qui joue au doigt et « Clique » à qui joue à la souris. */
export const byMouse = () => !matchMedia('(pointer: coarse)').matches;
export const hands = (s) => (byMouse() ? s.replace(/(^|[.:,;] |\n|puis )([Tt])ouche (?!aucune)/g, (m, a, b) => `${a}${b === 'T' ? 'C' : 'c'}lique sur `).replace(/\bTap\b/g, 'Click').replace(/\btap\b/g, 'click').replace(/Glisse ton doigt/g, 'Glisse la souris, bouton appuyé,').replace(/(?:Slide|Drag) your finger/g, 'Drag the mouse').replace(/\bTouch (?=[“A-Z])/g, 'Click ').replace(/ton doigt/g, 'la souris').replace(/your finger/g, 'the mouse') : s);
