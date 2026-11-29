#!/usr/bin/env python3
"""Build compact 3D viewer data (graphs/<slug>/{base,xmseb,mseb,fdeb,vbeb}.json) from benchmark outputs.

Usage:
  python3 _scripts/build_viewer_data.py --run RUN --inputs INPUTS_DIR --out REPO_ROOT

RUN is a benchmark run dir containing xmseb/<dir>/t8/run_1/*.vtk (ASCII VTK)
mseb/<dir>/t8/run_1/out.fib, fdeb/ and vbeb/<dir>/t8/run_1/out.vtk (all three binary big-endian
VTK POLYDATA; techniques without a result are skipped). Node files are
INPUTS_DIR/<dir>/*nodes*.txt. See viewer.html for the output format.
"""
import argparse, glob, json, os, struct

def flipy(p): return (p[0], -p[1], p[2])
def north_up(p): return (p[0], p[2], -p[1])

# slug, code-repo dir, transform
DATASETS = [
    ("us_airlines", "us_airlines", flipy),
    ("us_migration", "us_migration", flipy),
    ("eurosis", "EuroSiS_generale_dataset", None),
    ("jazz", "jazz", None),
    ("email_eu_core", "email_eu_core", None),
    ("les_miserables", "les_miserables", None),
    ("celegans", "celegans_dataset", None),
    ("neurons_1", "neurons_1", None),
    ("neurons_2", "neurons_2", None),
    ("neurons_8", "neurons_8", None),
    ("scivis2023", "IEEE_SciVis_Contest_2023", None),
    ("flywire", "flywire_neuropils", None),
    ("lausanne_234", "human_lausanne_scale125", None),
    ("lausanne_1015", "human_lausanne_scale500", None),
    ("openflights", "openflights", north_up),
]

def read_nodes(path):
    out = []
    for line in open(path):
        v = line.split()
        if len(v) < 2: continue
        x = [float(t) for t in v[:3]]
        while len(x) < 3: x.append(0.0)
        out.append(tuple(x))
    return out

def parse_vtk_ascii(path):
    tok = open(path).read().split()
    i = tok.index("POINTS"); n = int(tok[i + 1]); i += 3
    pts = [tuple(float(t) for t in tok[i + 3 * k:i + 3 * k + 3]) for k in range(n)]
    i += 3 * n
    while tok[i] != "LINES": i += 1
    nl, ni = int(tok[i + 1]), int(tok[i + 2]); i += 3
    lines = []
    for _ in range(nl):
        m = int(tok[i]); lines.append([int(t) for t in tok[i + 1:i + 1 + m]]); i += 1 + m
    return pts, lines

def parse_fib(path):
    data = open(path, "rb").read(); pos = 0
    def line():
        nonlocal pos
        nl = data.index(b"\n", pos); s = data[pos:nl].decode("ascii"); pos = nl + 1; return s
    line(); line(); line(); line()
    n = int(line().split()[1])
    f = struct.unpack(f">{3 * n}f", data[pos:pos + 12 * n]); pos += 12 * n
    if data[pos:pos + 1] == b"\n": pos += 1
    _, nl, ni = line().split(); nl, ni = int(nl), int(ni)
    conn = struct.unpack(f">{ni}i", data[pos:pos + 4 * ni])
    pts = [tuple(f[3 * k:3 * k + 3]) for k in range(n)]
    lines = []; i = 0
    while i < len(conn):
        m = conn[i]; lines.append(list(conn[i + 1:i + 1 + m])); i += 1 + m
    assert len(lines) == nl
    return pts, lines

def polylines(pts, lines):
    return [[pts[j] for j in l] for l in lines]

def encode(edges, q):
    ns = [len(e) for e in edges]
    d = []
    for e in edges:
        prev = None
        for p in e:
            c = q(p)
            d.extend(c if prev is None else [c[k] - prev[k] for k in range(3)])
            prev = c
    out = {"d": d}
    if len(set(ns)) == 1: out["k"] = ns[0]
    else: out["n"] = ns
    return out

def view_box(edges, q):
    """Camera framing box, same as viewer.html: 1st-99th percentile per axis of the decoded
    (+-50) segment endpoints, subsampled like the viewer. Returns {"c": centre, "h": half extent}."""
    pts = []  # segment endpoints: every segment contributes both of its points
    for e in edges:
        qs = [q(p) for p in e]
        for a, b in zip(qs, qs[1:]): pts += [a, b]
    step = max(1, len(pts) // 50000)
    sel = pts[::step]
    c, h = [], []
    for k in range(3):
        v = sorted(t[k] / 655.35 - 50 for t in sel)
        lo, hi = v[int(len(v) * 0.01)], v[min(len(v) - 1, int(len(v) * 0.99))]
        c.append(round((lo + hi) / 2, 3)); h.append(round(max((hi - lo) / 2, 1), 3))
    return {"c": c, "h": h}

def read_edges(path, n_nodes):
    """Edges as flat [i,j,...], skipping weight-0 edges like the bundler (self-loops are kept: the bundler bundles them too)."""
    out = []
    for line in open(path):
        v = line.split()
        if len(v) < 2: continue
        i, j = int(v[0]), int(v[1])
        if len(v) > 2 and float(v[2]) == 0: continue
        assert 0 <= i < n_nodes and 0 <= j < n_nodes, path
        out += [i, j]
    return out

def bbox(pts):
    return [(min(p[k] for p in pts), max(p[k] for p in pts)) for k in range(3)]

TECHS = ["xmseb", "mseb", "fdeb", "vbeb"]

def result_file(run, tech, d):
    pat = "*.vtk" if tech == "xmseb" else "out.fib" if tech == "mseb" else "out.vtk"
    fs = glob.glob(os.path.join(run, tech, d, "t8", "run_1", pat))
    return fs[0] if fs else None

def write_json(path, obj):
    with open(path + ".tmp", "w") as fh: json.dump(obj, fh, separators=(",", ":"))
    os.replace(path + ".tmp", path)  # atomic, so a running `jekyll serve` never copies a half-written file
    return os.path.getsize(path)

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--run", required=True); ap.add_argument("--inputs", required=True)
    ap.add_argument("--out", required=True)
    a = ap.parse_args()
    total = 0
    for slug, d, tf in DATASETS:
        nf = sorted(glob.glob(os.path.join(a.inputs, d, "*nodes*.txt")))[0]
        nodes = read_nodes(nf)
        res = {}  # tech -> polylines
        for t in TECHS:
            f = result_file(a.run, t, d)
            if not f: print(f"  {slug}: no {t} result"); continue
            es = polylines(*(parse_vtk_ascii(f) if t == "xmseb" else parse_fib(f)))
            res[t] = [[tf(p) for p in e] for e in es] if tf else es
        if tf: nodes = [tf(p) for p in nodes]
        # One normalization per dataset, shared by all files: the box of the nodes and every
        # technique's points (so nothing overflows the 16-bit quantization).
        allp = nodes + [p for es in res.values() for e in es for p in e]
        bb = bbox(allp)
        nb = bbox(nodes); ext = max(h - l for l, h in nb) or 1
        for name, es in res.items():
            eb = bbox([p for e in es for p in e])
            dev = max(max(nb[k][0] - eb[k][0], eb[k][1] - nb[k][1], 0) for k in range(3)) / ext
            if dev > 0.25: print(f"  WARNING {slug} {name}: bundle bbox exceeds node bbox by {dev:.0%}")
        orig = read_edges(sorted(glob.glob(os.path.join(a.inputs, d, "*edges*.txt")))[0], len(nodes))
        for name, es in res.items():
            if len(orig) // 2 != len(es):
                print(f"  WARNING {slug}: {len(orig)//2} input edges vs {len(es)} {name} edges")
        ctr = [(l + h) / 2 for l, h in bb]
        sc = 100 / (max(h - l for l, h in bb) or 1)
        def q(p):
            return [min(65535, max(0, round(((p[k] - ctr[k]) * sc + 50) * 655.35))) for k in range(3)]
        gdir = os.path.join(a.out, "graphs", slug)
        os.makedirs(gdir, exist_ok=True)
        sizes = {"base": write_json(os.path.join(gdir, "base.json"),
                 {"v": 2, "nodes": [c for p in nodes for c in q(p)], "original": {"e": orig}, "view": view_box(res["xmseb"], q)})}
        for t, es in res.items():
            sizes[t] = write_json(os.path.join(gdir, t + ".json"), encode(es, q))
        tot = sum(sizes.values()); total += tot
        print(f"{slug}: {len(nodes)} nodes, " + ", ".join(f"{k} {v/1024:.0f} KB" for k, v in sizes.items()) + f" (sum {tot/1024:.0f} KB)")
    print(f"total {total/1024:.0f} KB")

if __name__ == "__main__":
    main()
