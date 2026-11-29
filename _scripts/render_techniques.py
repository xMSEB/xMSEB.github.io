#!/usr/bin/env python3
"""Render every benchmark dataset x technique (default parameters) as a 2D (x/y) image
-> techniques/<slug>__<tech>.jpg  (tech = input, xmseb, mseb, fdeb, vbeb).

Usage:
  python3 _scripts/render_techniques.py --run RUN --inputs INPUTS_DIR --out REPO_ROOT [slug ...]

Requires numpy and matplotlib (e.g. `uv venv v && uv pip install --python v/bin/python numpy matplotlib`).
RUN is a benchmark run dir; per technique and dataset dir it reads
<tech>/<dir>/t8/run_1/ (*.vtk ASCII for xmseb, out.fib for mseb, out.vtk binary for fdeb/vbeb).
Techniques without a result are skipped and any stale image for them is removed.
3D datasets are viewed along z; US maps are flipped in y, OpenFlights is rotated north-up.
"""
import argparse, glob, os
import numpy as np
import matplotlib; matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib.collections import LineCollection

def flipy(a): a = a.copy(); a[:, 1] *= -1; return a
def north_up(a): return np.stack([a[:, 0], a[:, 2], -a[:, 1]], 1)

# slug, code-repo dir, transform on 3D points (same as build_viewer_data.py)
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
TECHS = ["xmseb", "mseb", "fdeb", "vbeb"]
COL = {"xmseb": "#1565c0", "mseb": "#2e7d32"}; GREY = "#616161"

def result_file(run, tech, d):
    pat = "*.vtk" if tech == "xmseb" else "out.fib" if tech == "mseb" else "out.vtk"
    fs = glob.glob(os.path.join(run, tech, d, "t8", "run_1", pat))
    return fs[0] if fs else None

def read_vtk(path):
    """ASCII or binary (big-endian) legacy VTK POLYDATA/.fib -> list of (m,3) polylines."""
    data = open(path, "rb").read()
    pos = 0
    def line():
        nonlocal pos
        nl = data.index(b"\n", pos); s = data[pos:nl].decode("ascii", "replace").strip(); pos = nl + 1; return s
    line(); line(); binary = line().upper() == "BINARY"
    while True:
        s = line()
        if s.startswith("POINTS"): n = int(s.split()[1]); break
    if binary:
        pts = np.frombuffer(data, ">f4", 3 * n, pos).reshape(n, 3).astype(float); pos += 12 * n
        while True:
            s = line()
            if s.startswith("LINES"): _, nl, ni = s.split(); nl, ni = int(nl), int(ni); break
        conn = np.frombuffer(data, ">i4", ni, pos)
    else:
        tok = data[pos:].split()
        pts = np.array(tok[:3 * n], dtype=float).reshape(n, 3)
        i = 3 * n
        while tok[i] != b"LINES": i += 1
        nl, ni = int(tok[i + 1]), int(tok[i + 2])
        conn = np.array(tok[i + 3:i + 3 + ni], dtype=np.int64)
    lines, i = [], 0
    while i < len(conn):
        m = int(conn[i]); lines.append(pts[conn[i + 1:i + 1 + m]]); i += 1 + m
    assert len(lines) == nl, path
    return lines

def read_inputs(inputs, d, tf):
    nf = glob.glob(os.path.join(inputs, d, "*nodes*.txt")); ef = glob.glob(os.path.join(inputs, d, "*edges*.txt"))
    assert len(nf) == 1 and len(ef) == 1, (d, nf, ef)
    rows = []
    for l in open(nf[0]):
        v = l.split()
        if len(v) < 2: continue
        x = [float(t) for t in v[:3]]
        rows.append(x + [0.0] * (3 - len(x)))
    P = np.array(rows)
    if tf: P = tf(P)
    E = [tuple(map(int, l.split()[:2])) for l in open(ef[0]) if len(l.split()) >= 2]
    return P, E

def draw(segs, lim, path, n, color=GREY):
    w = 10.0; h = w * (lim[1][1] - lim[0][1]) / (lim[1][0] - lim[0][0])
    fig = plt.figure(figsize=(w, h), dpi=120, facecolor="white"); ax = fig.add_axes([0, 0, 1, 1])
    alpha = float(min(0.85, 0.45 * np.sqrt(10000 / max(n, 1))))
    lw = float(np.clip(0.45 * np.sqrt(2000 / max(n, 1)), 0.45, 1.0))
    ax.add_collection(LineCollection(segs, colors=color, linewidths=lw, alpha=alpha))
    pad = 0.03 * (lim[1] - lim[0])
    ax.set_xlim(lim[0][0] - pad[0], lim[1][0] + pad[0]); ax.set_ylim(lim[0][1] - pad[1], lim[1][1] + pad[1])
    ax.set_aspect("equal"); ax.axis("off")
    tmp = os.path.join(os.path.dirname(path), "." + os.path.basename(path) + ".tmp.jpg")
    fig.savefig(tmp, pil_kwargs={"quality": 82}); plt.close(fig)
    os.replace(tmp, path)

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--run", required=True); ap.add_argument("--inputs", required=True); ap.add_argument("--out", required=True)
    ap.add_argument("only", nargs="*")
    a = ap.parse_args()
    out = os.path.join(a.out, "techniques"); os.makedirs(out, exist_ok=True)
    for slug, d, tf in DATASETS:
        if a.only and slug not in a.only: continue
        P, E = read_inputs(a.inputs, d, tf)
        P = P[:, :2].copy()
        used = sorted({x for e in E for x in e}); lim = (P[used].min(0), P[used].max(0))
        draw([P[[i, j]] for i, j in E if i != j], lim, f"{out}/{slug}__input.jpg", len(E))
        for t in TECHS:
            img = f"{out}/{slug}__{t}.jpg"; f = result_file(a.run, t, d)
            if not f:
                if os.path.exists(img): os.remove(img)
                print(slug, t, "MISSING"); continue
            lines = read_vtk(f)
            if tf: lines = [tf(l) for l in lines]
            draw([l[:, :2] for l in lines], lim, img, len(lines), COL.get(t, GREY))
            print(slug, t, len(lines), flush=True)

if __name__ == "__main__":
    main()
