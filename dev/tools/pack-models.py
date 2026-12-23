"""Regroupe les modèles CC0 utiles (Kenney, KayKit) dans un seul fichier léger.

Chaque sommet reçoit directement sa couleur : plus aucune texture à charger, un seul matériau pour toute la
scène, donc très peu d'appels de dessin sur téléphone. Usage : python3 tools/pack-models.py (depuis dev/).
"""
import base64, json, os, struct
import numpy as np
from PIL import Image

ROOT = os.path.join(os.path.dirname(__file__), '..', '..', 'assets', 'kenney')
KITS = {'ind': 'city-kit-industrial', 'com': 'city-kit-commercial', 'sub': 'city-kit-suburban', 'car': 'car-kit', 'fac': 'factory-kit',
        'fan': 'fantasy-town-kit', 'road': 'city-kit-roads', 'res': 'kaykit-resource-bits', 'nat': 'kaykit-forest-nature-pack'}
SRC = {'body': ['4f5260', '474a58', '515566'], 'trim': ['868ba1', '6d738a', '73768b', '6a7087'], 'roof': ['61cb8b', '3da679', '3da77a']}
PAL = {'bleu': {'body': 0x2678dc, 'trim': 0x1d5fb4}, 'orange': {'body': 0xe8823a, 'trim': 0xc9622a}, 'ocre': {'body': 0xe2a85a, 'trim': 0xd8663a},
       'jaune': {'body': 0xffb61b, 'trim': 0xe39a10}, 'tuile': {'body': 0xd8663a, 'trim': 0xb9502c}, 'sarcelle': {'body': 0x22a7a6, 'trim': 0x178584}}
USED = ['ind/building-e@bleu', 'ind/building-m@orange', 'ind/building-c@bleu', 'ind/building-h@tuile', 
        'ind/building-i@tuile', 'ind/chimney-medium', 'ind/detail-tank-large',
        'ind/shipping-container-a', 'ind/shipping-container-b', 'ind/shipping-container-c', 'ind/water-tower', 'ind/building-n@orange', 'ind/building-k@sarcelle', 'ind/chimney-large',
        'com/detail-parasol-a', 'com/detail-parasol-b', 'car/truck', 'car/truck-flat', 'car/delivery', 'car/van', 'car/tractor', 'car/tractor-shovel', 'car/garbage-truck',
        'fac/hopper-high-round', 'fac/hopper-high-square', 'fac/conveyor-long-sides', 'fac/crane', 'fac/robot-arm-a', 'fac/box-large', 
        'fan/stall-red', 'fan/stall-green', 'fan/cart-high', 'fan/fountain-round', 
        'res/Wood_Log_Stack', 'res/Wood_Planks_Stack_Large', 'res/Stone_Bricks_Stack_Large', 'res/Stone_Chunks_Large', 'res/Iron_Bars_Stack_Large', 'res/Iron_Nuggets',
        'res/Parts_Pile_Large', 'res/Textiles_Stack_Large', 'res/Pallet_Wood_Covered_A',
        'nat/Tree_1_A_Color1', 'nat/Tree_2_A_Color1', 'nat/Tree_3_A_Color1', 'nat/Tree_4_A_Color1', 'nat/Bush_1_A_Color1', 'nat/Bush_3_A_Color1', 'nat/Rock_1_J_Color1', 'nat/Rock_3_A_Color1',
        'nat/Rock_3_K_Color1', 'nat/Rock_1_A_Color1']
CT = {5120: ('i1', 127), 5121: ('u1', 255), 5122: ('i2', 32767), 5123: ('u2', 65535), 5125: ('u4', 1), 5126: ('f4', 1)}
NC = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}
imgs = {}


def load(kit, name):
    d = os.path.join(ROOT, KITS[kit]); p = os.path.join(d, name + '.glb')
    if os.path.exists(p):
        b = open(p, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]
        return json.loads(b[20:20 + n]), [b[28 + n:]], d
    g = json.load(open(os.path.join(d, name + '.gltf')))
    return g, [base64.b64decode(x['uri'].split(',')[1]) if x['uri'].startswith('data:') else open(os.path.join(d, x['uri']), 'rb').read() for x in g['buffers']], d


def accessor(g, bufs, i):
    a = g['accessors'][i]; v = g['bufferViews'][a['bufferView']]; t, mx = CT[a['componentType']]; n = NC[a['type']]
    off = v.get('byteOffset', 0) + a.get('byteOffset', 0); size = np.dtype(t).itemsize * n; st = v.get('byteStride', size)
    raw = np.frombuffer(bufs[v.get('buffer', 0)], np.uint8)
    out = np.stack([raw[off + k * st:off + k * st + size] for k in range(a['count'])]).tobytes()
    arr = np.frombuffer(out, '<' + t).reshape(-1, n)
    return arr / mx if a.get('normalized') else arr


def matrix(n):
    if 'matrix' in n: return np.array(n['matrix']).reshape(4, 4).T
    m = np.eye(4); s = np.array(n.get('scale', [1, 1, 1])); x, y, z, w = n.get('rotation', [0, 0, 0, 1])
    m[:3, :3] = np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)], [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)],
                          [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]]) * s
    m[:3, 3] = n.get('translation', [0, 0, 0]); return m


def repaint(col, pal):
    out = col.astype(float).copy()
    for slot, target in PAL[pal].items():
        rgb = np.array([(target >> 16) & 255, (target >> 8) & 255, target & 255], float)
        for h in SRC[slot]:
            ref = np.array([int(h[k:k + 2], 16) for k in (0, 2, 4)], float); hit = np.abs(col - ref).sum(1) < 40
            f = np.clip(col[hit].mean(1, keepdims=True) / ref.mean(), .7, 1.25); out[hit] = np.clip(rgb * f, 0, 255)
    return out


def pack(entry):
    full, _, pal = entry.partition('@'); kit, name = full.split('/'); g, bufs, d = load(kit, name); P, NN, C = [], [], []

    def walk(i, m):
        n = g['nodes'][i]; m = m @ matrix(n)
        if 'mesh' in n:
            for pr in g['meshes'][n['mesh']]['primitives']:
                at = pr['attributes']; pos = accessor(g, bufs, at['POSITION']).astype(float); nor = accessor(g, bufs, at['NORMAL']).astype(float)
                idx = accessor(g, bufs, pr['indices']).ravel().astype(int); mt = g['materials'][pr['material']]; tex = mt['pbrMetallicRoughness'].get('baseColorTexture')
                if tex is None:  # couleur unie
                    f = np.array(mt['pbrMetallicRoughness'].get('baseColorFactor', [1, 1, 1, 1])[:3]); px = np.tile(np.clip(f, 0, 1) ** (1 / 2.2) * 255, (len(pos), 1))
                    pp = (np.c_[pos, np.ones(len(pos))] @ m.T)[:, :3]; q = nor @ np.linalg.inv(m[:3, :3]); q /= np.maximum(1e-9, np.linalg.norm(q, axis=1, keepdims=True))
                    P.append(pp[idx]); NN.append(q[idx]); C.append(px[idx]); continue
                uv = accessor(g, bufs, at['TEXCOORD_0']).astype(float); uri = g['images'][g['textures'][tex['index']]['source']]['uri']
                tr = tex.get('extensions', {}).get('KHR_texture_transform', {}); uv = uv * np.array(tr.get('scale', [1, 1])) + np.array(tr.get('offset', [0, 0]))
                p = os.path.join(d, uri); im = imgs.setdefault(p, None)
                if im is None: im = imgs[p] = np.asarray(Image.open(p).convert('RGB'))
                h, w = im.shape[:2]; px = im[np.clip((uv[:, 1] % 1 * h).astype(int), 0, h - 1), np.clip((uv[:, 0] % 1 * w).astype(int), 0, w - 1)].astype(float)
                pp = (np.c_[pos, np.ones(len(pos))] @ m.T)[:, :3]; q = nor @ np.linalg.inv(m[:3, :3]); q /= np.maximum(1e-9, np.linalg.norm(q, axis=1, keepdims=True))
                P.append(pp[idx]); NN.append(q[idx]); C.append(px[idx])
        for c in n.get('children', []): walk(c, m)
    for r in g['scenes'][g.get('scene', 0)]['nodes']: walk(r, np.eye(4))
    P, NN, C = np.concatenate(P), np.concatenate(NN), np.concatenate(C)
    if pal: C = repaint(C, pal)
    lo, hi = P.min(0), P.max(0); P = P - [(lo[0] + hi[0]) / 2, lo[1], (lo[2] + hi[2]) / 2]; size = hi - lo; k = float(np.abs(P).max())
    row = np.c_[np.round(P / k * 32767).astype(int), np.round(NN * 127).astype(int), np.round(C).astype(int)]
    uniq, inv = np.unique(row, axis=0, return_inverse=True); inv = inv.ravel()
    b64 = lambda a: base64.b64encode(a.tobytes()).decode()
    return {'s': [round(float(x), 4) for x in size], 'k': round(k, 6), 'p': b64(uniq[:, :3].astype('<i2')), 'n': b64(uniq[:, 3:6].astype('i1')), 'c': b64(uniq[:, 6:9].astype('u1')), 'i': b64(inv.astype('<u2'))}, len(inv) // 3


out = {}; tris = 0
for e in USED:
    out[e], t = pack(e); tris += t
path = os.path.join(os.path.dirname(__file__), '..', 'assets', 'models.json')
json.dump(out, open(path, 'w'), separators=(',', ':'))
print(len(out), 'modèles,', tris, 'triangles,', os.path.getsize(path) // 1024, 'Ko')
