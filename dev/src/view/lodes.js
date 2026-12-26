// Gisements visibles sur la carte : un tas propre à chaque matière, reconnaissable sans lire son nom.
import { Shape } from './geo.js';

/** Éclats posés en rond autour du tas. */
const bits = (g, colors, r = 1.35, n = 9) => { for (let i = 0; i < n; i += 1) { const a = i * 2.4; const d = r * (0.8 + ((i * 37) % 10) / 26); g.ball(Math.cos(a) * d, -0.02, Math.sin(a) * d, 0.13 + ((i * 7) % 4) * 0.03, colors[i % colors.length], 0.12, 5); } return g; };
/** Gros morceaux empilés en pyramide. */
const heap = (colors, bit = colors) => () => { const g = new Shape(); [[-0.55, 0, 0.35, 0.58], [0.6, 0, 0.3, 0.55], [0.05, 0, -0.6, 0.62], [0.05, 0.42, 0.1, 0.55], [0.75, 0, -0.5, 0.36], [-0.8, 0, -0.4, 0.38], [0.1, 0, 0.9, 0.34]].forEach(([x, y, z, r], i) => g.ball(x, y, z, r, colors[i % colors.length], r * 0.92, 6)); return bits(g, bit); };
/** Cristaux qui sortent d'une roche. */
const crystals = (rock, tones) => () => { const g = new Shape(); g.ball(0, -0.1, 0, 1.05, rock, 0.5, 8).ball(0.7, -0.05, 0.4, 0.5, rock, 0.36, 7); [[0, 0.1, 0, 0.27, 1.5], [0.42, 0.1, 0.2, 0.2, 1.05], [-0.42, 0.1, 0.15, 0.21, 1.1], [0.1, 0.1, -0.45, 0.19, 0.95], [-0.15, 0.1, 0.55, 0.17, 0.75], [0.8, 0, 0.55, 0.16, 0.7]].forEach(([x, y, z, r, h], i) => { const c = tones[i % tones.length]; g.cyl(x, y, z, r, r, h * 0.62, c, 6).cyl(x, y + h * 0.62, z, r, 0.01, h * 0.38, tones[(i + 1) % tones.length], 6, false); }); return bits(g, [rock, tones[0]], 1.3, 6); };
/** Pierre : des blocs taillés, empilés comme à la carrière. */
const stone = () => { const g = new Shape(); const c = [0xe6e0d0, 0xd3ccba, 0xf2eddf, 0xc4bca8]; [[-0.62, 0, -0.35], [0.28, 0, -0.4], [-0.3, 0, 0.42], [0.62, 0, 0.4], [-0.2, 0.5, -0.05], [0.5, 0.5, 0.02], [0.12, 1, 0]].forEach(([x, y, z], i) => g.box(x, y, z, 0.84, 0.48, 0.7, c[i % 4], 0.06)); return bits(g, [0xd3ccba, 0xb8b0a0], 1.4, 8); };
/** Sable : de hautes dunes claires. */
const sand = () => new Shape().cyl(0, 0, 0, 1.35, 0.08, 0.95, 0xffe08a, 16).cyl(0.95, 0, 0.55, 0.8, 0.06, 0.5, 0xf7cf68, 14).cyl(-0.85, 0, 0.6, 0.7, 0.06, 0.42, 0xffe9ab, 14);
/** Gaz : une torchère au-dessus d'une fissure. */
const gas = () => bits(new Shape().ball(0, -0.05, 0, 0.8, 0xb9a98a, 0.3, 8).cyl(0, 0.1, 0, 0.16, 0.16, 1.0, 0xe9eef4, 10).cyl(0, 1.02, 0, 0.23, 0.23, 0.12, 0x33415c, 10).cyl(0, 1.14, 0, 0.24, 0.3, 0.26, 0x3da9f5, 8, false).cyl(0, 1.4, 0, 0.3, 0.01, 0.62, 0x9be2ff, 8, false), [0xb9a98a, 0xa49372], 1.0, 7);
export const LODES = {
  pierre: stone, sable: sand, gaz: gas, fer: heap([0xb4502c, 0x8c3b20, 0xd0703f, 0x6d3322], [0xd0703f, 0x7b8494]), cuivre: heap([0xd9793a, 0x2fb39a, 0xf09a55, 0x58cdb4]), charbon: heap([0x24262d, 0x363a44, 0x181a20, 0x4b505c]), bauxite: heap([0xff8f5e, 0xe06b3c, 0xffb28c]),
  uranium: crystals(0x6b6656, [0x7dff4a, 0xc4ff8f]), lithium: crystals(0xf2efe6, [0xff7de0, 0xffc4f2]), niobium: crystals(0x5b6178, [0x8f7bff, 0xc5b9ff]), tungstene: crystals(0x33373f, [0xd6dbe6, 0x8fa3bd]),
};
