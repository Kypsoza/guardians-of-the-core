// Portraits de l'équipe, dessinés dans le même trait que les icônes.
const face = ({ skin, hair, back = '', suit, extra = '', bg }) => `<svg viewBox="0 0 72 72" aria-hidden="true"><defs><clipPath id="fc"><circle cx="36" cy="36" r="34"/></clipPath></defs><circle cx="36" cy="36" r="34" fill="${bg}"/><g clip-path="url(#fc)" stroke="#12284a" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round">${back}<path d="M8 76c1-17 12-22 28-22s27 5 28 22z" fill="${suit}"/><path d="M30 46h12v9c-3 4-9 4-12 0z" fill="${skin}"/><path d="M21 31c0-20 30-20 30 0 0 12-7 20-15 20s-15-8-15-20z" fill="${skin}"/>${hair}<path d="M29 33v3M43 33v3" stroke-width="3.6"/><path d="M30 42q6 5 12 0" fill="none"/>${extra}</g><circle cx="26" cy="40" r="2.6" fill="#ff8f7d" opacity=".55"/><circle cx="46" cy="40" r="2.6" fill="#ff8f7d" opacity=".55"/></svg>`;
const helmet = (c) => `<path d="M18 27c0-24 36-24 36 0z" fill="${c}"/><path d="M14 27h44" stroke-width="5"/><path d="M15 27h42" stroke="${c}" stroke-width="2"/><path d="M32 9v11M40 9v11" fill="none"/>`;
export const FACES = {
  camille: face({ bg: '#ffd676', skin: '#f3c19a', suit: '#ff8a3c', back: '<path d="M18 28c-4 20-3 26 2 30h32c5-4 6-10 2-30z" fill="#8a4b2a"/>', hair: `<path d="M21 34c2-6 6-9 15-9s13 3 15 9l3-9H18z" fill="#8a4b2a"/>${helmet('#fff')}`, extra: '<path d="M22 58l6 14M50 58l-6 14" stroke="#ffe066" stroke-width="4"/>' }),
  marcel: face({ bg: '#9fd8ef', skin: '#eab48a', suit: '#1c5fa8', hair: helmet('#ffb61b'), extra: '<path d="M22 38c2 17 26 17 28 0-4 3-9 1-14 1s-10 2-14-1z" fill="#d9d4c8"/><path d="M31 44q5 3 10 0" fill="none"/>' }),
  ines: face({ bg: '#cdbdf5', skin: '#b97c54', suit: '#fff', back: '<path d="M14 34c-2-34 46-34 44 0 2 14-4 20-8 22H22c-4-2-10-8-8-22z" fill="#2b2140"/>', hair: '<path d="M20 34c0-10 6-14 13-15 3 6 11 8 19 9-1-24-33-24-32 6z" fill="#2b2140"/>', extra: '<circle cx="29" cy="35" r="6" fill="none"/><circle cx="43" cy="35" r="6" fill="none"/><path d="M35 34h2M30 55l6 8 6-8" fill="none"/>' }),
};

// Responsables à recruter : mêmes traits, avec une coiffure ou un couvre-chef propre à chacun.
const cap = (c, d = c) => `<path d="M20 27c0-20 32-20 32 0z" fill="${c}"/><path d="M18 27h38" stroke="${d}" stroke-width="5"/>`; const mop = (c) => `<path d="M20 32c-1-24 33-24 32 0-4-2-5-7-8-9-7 3-16 2-21 2-1 2-2 5-3 7z" fill="${c}"/>`; const long = (c) => `<path d="M17 30c-3 20-2 28 2 32h34c4-4 5-12 2-32z" fill="${c}"/>`;
const CREW_FACES = {
  lucie: face({ bg: '#c9e6b0', skin: '#f0bd95', suit: '#7a5a3a', back: long('#c98a3a'), hair: `${mop('#c98a3a')}${helmet('#ffd676')}` }),
  paul: face({ bg: '#ffe0c2', skin: '#efb48c', suit: '#fff', hair: `${mop('#5b3a28')}<path d="M22 24c-9-3-7-15 3-14 3-8 19-8 22 0 10-1 12 11 3 14z" fill="#fff"/>`, extra: '<path d="M28 41q8-4 16 0" fill="none" stroke-width="3.4"/>' }),
  tomas: face({ bg: '#ffe9a0', skin: '#d99e70', suit: '#2678dc', hair: `${mop('#2b2140')}${cap('#ffb61b', '#e89c10')}` }),
  karim: face({ bg: '#f7c3ae', skin: '#b97c54', suit: '#5c6b8a', hair: mop('#1d1a26'), extra: '<path d="M22 38c1 18 27 18 28 0-3 5-8 3-14 3s-11 2-14-3z" fill="#1d1a26"/><path d="M31 44q5 3 10 0" fill="none" stroke="#f3c19a"/>' }),
  aicha: face({ bg: '#bfe8df', skin: '#8d5a3a', suit: '#fff', back: '<circle cx="36" cy="27" r="24" fill="#231a2e"/>', hair: '<path d="M21 30c2-9 7-12 15-12s13 3 15 12c1-19-31-19-30 0z" fill="#231a2e"/>', extra: '<circle cx="29" cy="35" r="6" fill="none"/><circle cx="43" cy="35" r="6" fill="none"/>' }),
  ravi: face({ bg: '#a9d9f5', skin: '#a9693f', suit: '#0b7d73', hair: mop('#1d1a26'), extra: '<path d="M28 41q8-5 16 0" fill="none" stroke="#1d1a26" stroke-width="3.6"/>' }),
  elena: face({ bg: '#e4d0f0', skin: '#f6cfae', suit: '#c8321f', back: long('#e6c65c'), hair: mop('#e6c65c') }),
  mei: face({ bg: '#ffd0dc', skin: '#f2c79c', suit: '#33415c', back: '<path d="M16 30c-1 14 0 20 3 24h34c3-4 4-10 3-24z" fill="#17141f"/>', hair: '<path d="M20 33c-2-26 34-26 32 0l-3-8H23z" fill="#17141f"/>', extra: '<path d="M50 34v8l-6 4" fill="none" stroke-width="3"/>' }),
  li: face({ bg: '#ffd6c8', skin: '#f2c79c', suit: '#c8321f', hair: '<path d="M20 32c-2-25 34-25 32 0-6-5-9-9-10-12-4 6-14 8-22 12z" fill="#17141f"/><path d="M27 12h18" stroke="#f2c14e" stroke-width="4"/>' }),
  kenji: face({ bg: '#e6ebf2', skin: '#efc39a', suit: '#46505f', hair: '<path d="M19 30l3-14 6 4 3-9 7 7 6-7 3 9 6-1-1 11c-8-6-24-6-33 0z" fill="#23202b"/>', extra: '<path d="M22 32h28v7H22z" fill="#7cc4e6"/>' }),
  jisoo: face({ bg: '#c8f0e2', skin: '#f6d0a8', suit: '#1f3f63', back: '<path d="M16 30c-1 16 1 22 4 26h32c3-4 5-10 4-26z" fill="#4a2f2a"/>', hair: '<path d="M20 31c-1-24 33-24 32 0-10-4-22-4-32 0z" fill="#4a2f2a"/>', extra: '<circle cx="29" cy="35" r="5.500" fill="none"/><circle cx="43" cy="35" r="5.500" fill="none"/><path d="M35 34h2" fill="none"/>' }),
  irina: face({ bg: '#d3e6f7', skin: '#f6d9bf', suit: '#3f7fae', back: long('#d9b36a'), hair: '<path d="M17 28c-2-22 40-22 38 0-4 3-34 3-38 0z" fill="#f4f1ea"/><path d="M17 28c10 4 28 4 38 0" fill="none"/>' }),
  anjali: face({ bg: '#ffe2b0', skin: '#b5794c', suit: '#d8568a', back: '<path d="M16 30c-2 16 0 24 4 28h32c4-4 6-12 4-28z" fill="#1d1a26"/>', hair: '<path d="M20 33c-1-26 33-26 32 0-3-8-9-13-16-14-7 1-13 6-16 14z" fill="#1d1a26"/>', extra: '<circle cx="36" cy="27" r="1.800" fill="#c8321f" stroke="none"/>' }),
  cole: face({ bg: '#e5dcc6', skin: '#e2a878', suit: '#3c5a9e', hair: '<path d="M12 26c8-3 40-3 48 0-2 4-46 4-48 0z" fill="#9a6b45"/><path d="M21 25c0-19 30-19 30 0z" fill="#b8855a"/>', extra: '<path d="M27 41c3-3 6-3 9-1 3-2 6-2 9 1-4 3-14 3-18 0z" fill="#7a4b2a"/>' }),
  greta: face({ bg: '#cfe8cf', skin: '#f3c9a8', suit: '#ff8a3c', back: '<path d="M14 32c-2 14 2 18 6 18M58 32c2 14-2 18-6 18" fill="none" stroke="#e6b85c" stroke-width="7"/>', hair: `${mop('#e6b85c')}${helmet('#fff')}` }),
};
export const crewFace = (k) => CREW_FACES[k] || '';
// Conseil : cinq habitants, un trait marquant chacun.
const COUNCIL_FACES = {
  odile: face({ bg: '#ffe3b8', skin: '#f3c19a', suit: '#fff', back: '<circle cx="36" cy="16" r="11" fill="#b5482f"/>', hair: '<path d="M20 31c0-24 32-24 32 0-3-7-9-10-16-10s-13 3-16 10z" fill="#b5482f"/>', extra: '<path d="M24 54v18h24V54" fill="#ffb61b"/><circle cx="21" cy="42" r="2" fill="#ffd23f"/><circle cx="51" cy="42" r="2" fill="#ffd23f"/>' }),
  yanis: face({ bg: '#bcd8ef', skin: '#c98d62', suit: '#3f6b4f', hair: `${mop('#1d1a26')}<path d="M19 26c2-14 32-14 34 0z" fill="#58677c"/><path d="M50 26h9" stroke-width="5"/>`, extra: '<path d="M27 56l9 7 9-7" fill="none"/>' }),
  solange: face({ bg: '#e2d4ee', skin: '#f6d3b3', suit: '#5b3f7a', hair: '<path d="M19 33c-4-26 38-26 34 0-2-6-5-10-9-11-6 3-12 3-17 0-4 2-6 5-8 11z" fill="#dfe4ea"/>', extra: '<path d="M24 32h9v6h-9zM39 32h9v6h-9zM33 34h6" fill="none"/><path d="M29 57c4 4 10 4 14 0" fill="none" stroke="#fff" stroke-width="3" stroke-dasharray="1 5"/>' }),
  lila: face({ bg: '#c8ecc0', skin: '#e9b083', suit: '#2aa58c', back: long('#3a2a6b'), hair: `${mop('#3a2a6b')}<path d="M46 15c4-7 12-4 9 2-2 4-6 4-9-2z" fill="#6cc24a"/>`, extra: '<path d="M31 45q5 3 10 0" fill="none"/>' }),
  amar: face({ bg: '#bfe8df', skin: '#7a4a2e', suit: '#fff', hair: '<path d="M21 30c-2-22 32-22 30 0-3-6-8-8-15-8s-12 2-15 8z" fill="#2a2230"/>', extra: '<path d="M24 40c1 15 23 15 24 0-3 4-8 3-12 3s-9 1-12-3z" fill="#2a2230"/><path d="M32 45q4 2 8 0" fill="none" stroke="#e8a98a"/><path d="M27 55c0 9 6 12 9 12s9-3 9-12" fill="none" stroke="#2678dc" stroke-width="3"/>' }),
};
export const councilFace = (k) => COUNCIL_FACES[k] || FOLK_FACES[k] || '';

// Habitants qui ont une histoire, et l'inspectrice qui contrôle le chantier.
const FOLK_FACES = {
  viviane: face({ bg: '#d6e2ec', skin: '#e9b98f', suit: '#46505f', back: long('#4a2f2a'), hair: `${mop('#4a2f2a')}${helmet('#fff')}`, extra: '<path d="M24 32h9v6h-9zM39 32h9v6h-9zM33 34h6" fill="none"/><path d="M22 58l4 14M50 58l-4 14" stroke="#9ccf3a" stroke-width="5"/>' }),
  lea: face({ bg: '#ffe6a8', skin: '#f6cfae', suit: '#e85d75', back: '<circle cx="15" cy="34" r="8" fill="#c98a3a"/><circle cx="57" cy="34" r="8" fill="#c98a3a"/>', hair: `${mop('#c98a3a')}<path d="M19 32l5 3M53 32l-5 3" stroke="#e85d75" stroke-width="4"/>`, extra: '<path d="M31 44h10v3H31z" fill="#fff" stroke-width="1.500"/>' }),
  paulette: face({ bg: '#f7d6dc', skin: '#f6d3b3', suit: '#5a8f45', back: '<circle cx="36" cy="14" r="10" fill="#f1efe9"/>', hair: mop('#f1efe9'), extra: '<circle cx="29" cy="35" r="6" fill="none"/><circle cx="43" cy="35" r="6" fill="none"/><path d="M35 34h2" fill="none"/><path d="M26 56c6 5 14 5 20 0" fill="none" stroke="#fff" stroke-width="4"/>' }),
  nadia: face({ bg: '#cfeef0', skin: '#c98d62', suit: '#4b9cf0', back: long('#231a2e'), hair: `${mop('#231a2e')}<path d="M23 17c4-7 22-7 26 0v6H23z" fill="#fff"/><path d="M36 13v8M32 17h8" stroke="#e8543f" stroke-width="3"/>` }),
  hugo: face({ bg: '#ffd3b0', skin: '#e2ab82', suit: '#5f4a3a', hair: `${mop('#8a4b2a')}<path d="M19 25c3-19 31-19 34 0z" fill="#58677c"/><path d="M26 14h20v8H26z" fill="#7cc4e6"/>` }),
  gaston: face({ bg: '#d9efbf', skin: '#efb48c', suit: '#4f7f3a', hair: '<path d="M12 25c8-4 40-4 48 0-2 4-46 4-48 0z" fill="#d9b36a"/><path d="M22 24c0-17 28-17 28 0z" fill="#e6c65c"/>', extra: '<path d="M22 38c1 20 27 20 28 0-3 5-8 3-14 3s-11 2-14-3z" fill="#f1efe9"/><path d="M31 45q5 3 10 0" fill="none"/>' }),
  sami: face({ bg: '#c9d6fb', skin: '#8d5a3a', suit: '#7b57c4', hair: '<path d="M20 31c-5-28 37-28 32 0-3-5-6-8-8-9-6 3-12 3-17 1-3 2-5 4-7 8z" fill="#1d1a26"/>', extra: '<path d="M18 36c-4-26 40-26 36 0" fill="none" stroke="#ffb61b" stroke-width="4"/><path d="M14 33h7v11h-7zM51 33h7v11h-7z" fill="#ffb61b"/>' }),
  rose: face({ bg: '#e9c7d4', skin: '#f3c19a', suit: '#7a2f4c', back: '<path d="M15 32c-2-32 44-32 42 0 3 10 0 18-4 22H19c-4-4-7-12-4-22z" fill="#d8562f"/>', hair: mop('#d8562f'), extra: '<path d="M28 57h16l-8 7z" fill="#ffd23f"/><path d="M31 42q5 5 10 0" fill="#e8543f"/>' }),
  enzo: face({ bg: '#bfe6c4', skin: '#d99e70', suit: '#ffb61b', hair: `${mop('#2b2140')}<path d="M20 27h32v5H20z" fill="#e8543f"/>`, extra: '<path d="M30 60h12M36 60v10" stroke="#12284a" stroke-width="3"/>' }),
  marin: face({ bg: '#bfe0f2', skin: '#dba47c', suit: '#24324c', hair: `<path d="M20 30c-2-20 34-20 32 0z" fill="#dfe4ea"/>${cap('#24324c')}`, extra: '<path d="M21 36c-1 24 31 24 30 0-4 5-9 4-15 4s-11 1-15-4z" fill="#dfe4ea"/><path d="M31 45h10" stroke="#c98d62"/>' }),
  olga: face({ bg: '#f3e2b3', skin: '#f6d9bf', suit: '#35b08d', hair: '<path d="M16 34C8 4 64 4 56 34c-3-7-6-11-10-13-7 3-14 3-20 0-4 2-7 6-10 13z" fill="#b7bcc6"/><path d="M21 22h30v7H21z" fill="#7cc4e6"/>', extra: '<path d="M29 43q7 5 14 0" fill="none"/>' }),
};

// Maires des villes voisines.
const MAYOR_FACES = {
  hector: face({ bg: '#ffcf8a', skin: '#f3c19a', suit: '#8a2d3b', hair: `${mop('#3a2417')}<path d="M22 15h28v-9H22z" fill="#24324c"/><path d="M15 17h42" stroke-width="6"/>`, extra: '<path d="M36 40c-5-4-13-2-15 3 6 2 12 1 15-1 3 2 9 3 15 1-2-5-10-7-15-3z" fill="#3a2417"/><path d="M24 56l24 16" stroke="#ffd23f" stroke-width="5"/>' }),
  rosalie: face({ bg: '#cfeeb8', skin: '#f6d3b3', suit: '#5a8f45', back: long('#d9d4c8'), hair: `${mop('#d9d4c8')}<path d="M14 25c8-5 36-5 44 0" stroke-width="7"/><path d="M14 25c8-5 36-5 44 0" stroke="#e6c65c" stroke-width="4"/><path d="M23 22c0-15 26-15 26 0z" fill="#e6c65c"/><circle cx="46" cy="20" r="4" fill="#e85d75"/>` }),
  baptiste: face({ bg: '#d3dbe6', skin: '#dba47c', suit: '#5f4a3a', hair: '<path d="M20 30c-2-22 34-22 32 0-3-6-8-8-16-8s-13 2-16 8z" fill="#8b8f98"/>', extra: '<path d="M21 36c-1 24 31 24 30 0-4 5-9 4-15 4s-11 1-15-4z" fill="#8b8f98"/><path d="M31 45h10" stroke="#f3c19a"/><path d="M26 29l7 2M46 29l-7 2" stroke-width="3.400"/>' }),
  isadora: face({ bg: '#f5c6e6', skin: '#c98d62', suit: '#7b57c4', back: '<path d="M13 32c-3-32 49-32 46 0 4 12 0 22-6 26H19c-6-4-10-14-6-26z" fill="#c23b74"/>', hair: '<path d="M20 33c0-22 32-22 32 0-6-3-10-7-12-11-5 7-13 9-20 11z" fill="#c23b74"/>', extra: '<circle cx="20" cy="43" r="3.400" fill="#ffd23f"/><circle cx="52" cy="43" r="3.400" fill="#ffd23f"/><path d="M24 57c8 6 16 6 24 0" fill="none" stroke="#ffd23f" stroke-width="4"/>' }),
};
export const mayorFace = (k) => MAYOR_FACES[k] || '';
// Directeurs de filière : tenue sombre et cravate, pour les distinguer des responsables.
const tie = (c) => `<path d="M30 55l6 5 6-5M36 60l-3 4 3 9 3-9z" fill="${c}"/>`;
const CHIEF_FACES = {
  recolte: face({ bg: '#d8ecae', skin: '#efb48c', suit: '#2f4a38', back: long('#c0502e'), hair: mop('#c0502e'), extra: tie('#ffd23f') }),
  usines: face({ bg: '#ffd2a8', skin: '#e2ab82', suit: '#33415c', hair: mop('#d9b26a'), extra: `${tie('#e8823a')}<path d="M28 41q8-5 16 0" fill="none" stroke="#a87b34" stroke-width="3.600"/>` }),
  reseaux: face({ bg: '#b9e4f2', skin: '#8d5a3a', suit: '#24324c', back: '<circle cx="36" cy="17" r="12" fill="#1d1a26"/>', hair: '<path d="M20 31c0-22 32-22 32 0-3-7-9-10-16-10s-13 3-16 10z" fill="#1d1a26"/>', extra: tie('#4b9cf0') }),
  ville: face({ bg: '#e3d3f7', skin: '#f3c19a', suit: '#4a3a6b', hair: mop('#6b4a2e'), extra: `${tie('#35b08d')}<circle cx="29" cy="35" r="6" fill="none"/><circle cx="43" cy="35" r="6" fill="none"/><path d="M35 34h2" fill="none"/>` }),
};
export const chiefFace = (k) => CHIEF_FACES[k] || '';
