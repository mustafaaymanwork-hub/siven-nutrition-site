"""Build SIVEN jar GLBs: lathed body + lid, cylindrical label with the real print artwork.
Units: meters. Front of the label (logo) faces +Z.
"""
import json, struct, math, os, sys
import numpy as np

SEG = 160

def lathe(profile, seg=SEG):
    """profile: list of (r, y) from bottom-center up and around. Returns pos, nrm, uv, idx."""
    P = np.array(profile, dtype=np.float64)
    n = len(P)
    # profile normals in (r, y) plane: rotate tangent by -90deg (outward)
    t = np.zeros_like(P)
    t[1:-1] = P[2:] - P[:-2]
    t[0] = P[1] - P[0]
    t[-1] = P[-1] - P[-2]
    t /= np.linalg.norm(t, axis=1, keepdims=True) + 1e-12
    pn = np.stack([t[:, 1], -t[:, 0]], axis=1)  # (dr, dy) outward for upward-going profile
    pos, nrm, uv = [], [], []
    L = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))])
    L /= L[-1]
    for i in range(seg + 1):
        a = 2 * math.pi * i / seg
        s, c = math.sin(a), math.cos(a)
        for j in range(n):
            r, y = P[j]
            pos.append((r * s, y, r * c))
            nr, ny = pn[j]
            nrm.append((nr * s, ny, nr * c))
            uv.append((i / seg, L[j]))
    idx = []
    for i in range(seg):
        for j in range(n - 1):
            a = i * n + j; b = (i + 1) * n + j
            # CCW seen from outside
            idx += [a, b, a + 1, a + 1, b, b + 1]
    nrm = np.array(nrm); nrm /= np.linalg.norm(nrm, axis=1, keepdims=True) + 1e-12
    return np.array(pos, np.float32), nrm.astype(np.float32), np.array(uv, np.float32), np.array(idx, np.uint32)

def split_hard(profile, corners):
    """Duplicate points at hard corners so normals don't smear. corners: indexes."""
    out = []
    for k, p in enumerate(profile):
        out.append(p)
        if k in corners:
            out.append(p)
    return out

def arc(cx, cy, rad, a0, a1, n=8):
    return [(cx + rad * math.cos(math.radians(a0 + (a1 - a0) * k / n)),
             cy + rad * math.sin(math.radians(a0 + (a1 - a0) * k / n))) for k in range(n + 1)]

def label_cyl(R, y0, y1, front_u, seg=SEG):
    pos, nrm, uv, idx = [], [], [], []
    for i in range(seg + 1):
        t = i / seg
        a = 2 * math.pi * t
        s, c = math.sin(a), math.cos(a)
        for y, v in ((y0, 1.0), (y1, 0.0)):
            pos.append((R * s, y, R * c)); nrm.append((s, 0, c)); uv.append((front_u + t, v))
    for i in range(seg):
        a = i * 2; b = (i + 1) * 2
        idx += [a, b, a + 1, a + 1, b, b + 1]
    return np.array(pos, np.float32), np.array(nrm, np.float32), np.array(uv, np.float32), np.array(idx, np.uint32)

def jar(spec):
    R, Hb, L0, L1 = spec['R'], spec['body_top'], spec['label_y0'], spec['label_y1']
    lid_y0, lid_h = spec['lid_y0'], spec['lid_h']
    Rl = R + spec.get('lid_over', 0.0008)
    f = 0.004  # bottom fillet
    # ---- body (black PET), outer profile
    body = [(0.0, 0.0015), (R - 0.012, 0.0015), (R - 0.010, 0.0)]
    body += arc(R - f, f, f, -90, 0, 8)[1:]
    body += [(R, L0), (R, L1), (R, Hb - 0.003)]
    body += arc(R - 0.003, Hb - 0.003, 0.003, 0, 90, 6)[1:]
    body += [(R - 0.006, Hb), (R - 0.006, lid_y0 + 0.002)]
    # ---- lid
    top = lid_y0 + lid_h
    rc = min(0.0045, lid_h * 0.3)
    lid = [(Rl - 0.004, lid_y0 + 0.0015), (Rl - 0.0006, lid_y0)]
    lid += [(Rl, lid_y0 + 0.0007), (Rl, lid_y0 + 0.0028)]
    # small groove line near the skirt bottom (seen in photos)
    lid += [(Rl - 0.0005, lid_y0 + 0.0034), (Rl, lid_y0 + 0.004)]
    lid += [(Rl, top - rc)]
    lid += arc(Rl - rc, top - rc, rc, 0, 90, 10)[1:]
    lid += [(Rl * 0.6, top + 0.0012), (Rl * 0.3, top + 0.0016), (0.0, top + 0.0017)]
    lab = label_cyl(R + 0.00035, L0, L1, spec['front_u'])
    return [('body', lathe(body)), ('lid', lathe(lid)), ('label', lab)]

def write_glb(path, spec, tex_path):
    parts = jar(spec)
    bin_ = bytearray(); views = []; accs = []
    def add_view(data, target=None):
        while len(bin_) % 4: bin_.append(0)
        off = len(bin_); bin_.extend(data)
        v = {'buffer': 0, 'byteOffset': off, 'byteLength': len(data)}
        if target: v['target'] = target
        views.append(v); return len(views) - 1
    def add_acc(arr, typ, ctype, target, minmax=False):
        vi = add_view(arr.tobytes(), target)
        a = {'bufferView': vi, 'componentType': ctype, 'count': int(arr.shape[0]), 'type': typ}
        if minmax: a['min'] = arr.min(0).tolist(); a['max'] = arr.max(0).tolist()
        accs.append(a); return len(accs) - 1
    img_view = add_view(open(tex_path, 'rb').read())
    materials = [
        {'name': 'body_black_pet', 'pbrMetallicRoughness': {'baseColorFactor': [0.018, 0.018, 0.02, 1], 'metallicFactor': 0.0, 'roughnessFactor': 0.28},
         'extensions': {'KHR_materials_clearcoat': {'clearcoatFactor': 0.6, 'clearcoatRoughnessFactor': 0.12}}},
        {'name': 'lid_gloss_black', 'pbrMetallicRoughness': {'baseColorFactor': [0.012, 0.012, 0.014, 1], 'metallicFactor': 0.0, 'roughnessFactor': 0.18},
         'extensions': {'KHR_materials_clearcoat': {'clearcoatFactor': 1.0, 'clearcoatRoughnessFactor': 0.06}}},
        {'name': 'label_print', 'pbrMetallicRoughness': {'baseColorTexture': {'index': 0}, 'metallicFactor': 0.0, 'roughnessFactor': 0.42},
         'extensions': {'KHR_materials_clearcoat': {'clearcoatFactor': 0.45, 'clearcoatRoughnessFactor': 0.18}}},
    ]
    mat_of = {'body': 0, 'lid': 1, 'label': 2}
    meshes, nodes = [], []
    for name, (p, n, uv, idx) in parts:
        a_p = add_acc(p, 'VEC3', 5126, 34962, True)
        a_n = add_acc(n, 'VEC3', 5126, 34962)
        a_t = add_acc(uv, 'VEC2', 5126, 34962)
        a_i = add_acc(idx, 'SCALAR', 5125, 34963)
        meshes.append({'name': name, 'primitives': [{'attributes': {'POSITION': a_p, 'NORMAL': a_n, 'TEXCOORD_0': a_t}, 'indices': a_i, 'material': mat_of[name]}]})
        nodes.append({'name': name, 'mesh': len(meshes) - 1})
    while len(bin_) % 4: bin_.append(0)
    gltf = {
        'asset': {'version': '2.0', 'generator': 'siven-jar-builder'},
        'extensionsUsed': ['KHR_materials_clearcoat'],
        'scene': 0, 'scenes': [{'name': spec['name'], 'nodes': [len(nodes)]}],
        'nodes': nodes + [{'name': spec['name'], 'children': list(range(len(nodes)))}],
        'meshes': meshes, 'materials': materials,
        'textures': [{'source': 0, 'sampler': 0}],
        'samplers': [{'magFilter': 9729, 'minFilter': 9987, 'wrapS': 10497, 'wrapT': 33071}],
        'images': [{'bufferView': img_view, 'mimeType': 'image/jpeg'}],
        'accessors': accs, 'bufferViews': views, 'buffers': [{'byteLength': len(bin_)}],
    }
    js = json.dumps(gltf, separators=(',', ':')).encode()
    while len(js) % 4: js += b' '
    total = 12 + 8 + len(js) + 8 + len(bin_)
    with open(path, 'wb') as fh:
        fh.write(struct.pack('<III', 0x46546C67, 2, total))
        fh.write(struct.pack('<II', len(js), 0x4E4F534A)); fh.write(js)
        fh.write(struct.pack('<II', len(bin_), 0x004E4942)); fh.write(bin_)

# ---- jar sizes, from the label print sizes (PDF page size = printed label)
TALL = dict(R=0.0455, body_top=0.126, lid_y0=0.1235, lid_h=0.019)          # Pre-Alpha / Creatine, label 29.0 x 11.0 cm
SHORT = dict(R=0.0440, body_top=0.0725, lid_y0=0.0705, lid_h=0.0125)        # Citrulline, label 28.0 x 6.5 cm
BIG = dict(R=0.0770, body_top=0.186, lid_y0=0.1825, lid_h=0.030, lid_over=0.0012)  # Carb-Max 1.5 kg (estimated, no photo)

PRODUCTS = [
    ('prealpha-binacolada', TALL, 0.0075, 0.1175, 0.465),
    ('prealpha-blood',      TALL, 0.0075, 0.1175, 0.465),
    ('creatine',            TALL, 0.0060, 0.1200, 0.555),
    ('citrulline-watermelon', SHORT, 0.0035, 0.0685, 0.525),
    ('citrulline-blue',       SHORT, 0.0035, 0.0685, 0.525),
    ('carbmax-lemonmint', BIG, 0.012, 0.172, 0.545),
    ('carbmax-apple',     BIG, 0.012, 0.172, 0.545),
    ('carbmax-mango',     BIG, 0.012, 0.172, 0.545),
]

if __name__ == '__main__':
    out = sys.argv[1]; tex = sys.argv[2]
    os.makedirs(out, exist_ok=True)
    for name, base, l0, l1, fu in PRODUCTS:
        spec = dict(base, name=name, label_y0=l0, label_y1=l1, front_u=fu)
        p = os.path.join(out, name + '.glb')
        write_glb(p, spec, os.path.join(tex, name + '.jpg'))
        print(name, os.path.getsize(p) // 1024, 'KB')
