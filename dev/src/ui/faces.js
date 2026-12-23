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
};
export const crewFace = (k) => CREW_FACES[k] || '';
