// Images d'un chantier lointain à son vrai stade. La vue les dessine ; l'interface les demande ici et marche sans elles.
export const pics = { get: null };
/** `kind` : 'pays' ou 'grand'. `id` : le pays ou le programme. `step`, `part` : phase et part faite. */
export const picture = (kind, id, step, part, alt) => { const src = pics.get?.(kind, id, step, part); return src ? `<img class="sitepic" src="${src}" alt="${alt}" width="320" height="180">` : ''; };
