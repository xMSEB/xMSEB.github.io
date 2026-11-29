---
layout: default
---

<style>
.pm-wrap{width:100%}
.pm-inner{overflow-x:auto}
.pm-grid{display:grid;grid-template-columns:96px repeat(3,minmax(170px,1fr));gap:8px;min-width:620px;align-items:start}
.pm-corner{font-size:0.75em;color:#777;align-self:end}
.pm-col{text-align:center;line-height:1.3}
.pm-row{align-self:center;line-height:1.3}
.pm-col b,.pm-row b{display:block}
.pm-col small,.pm-row small{display:block;font-size:0.75em;color:#777}
.pm-cell{display:block;background:#fff;border:1px solid #ddd;border-radius:4px;overflow:hidden}
.pm-cell img{display:block;width:100%;height:auto}
.pm-cap{font-size:0.8em;color:#777;margin:10px 0 20px}
.pm-grid3{display:grid;grid-template-columns:repeat(3,minmax(170px,1fr));gap:8px;min-width:540px}
.pm-fig{margin:0}
.pm-fig .pm-fcap{margin:6px 0 0;line-height:1.3;font-size:0.9em}
.pm-fig .pm-fcap b{display:block}
.pm-fig .pm-fcap small{display:block;font-size:0.8em;color:#777}
.authors{margin:0 0 4px}
.affil{margin:0 0 12px;font-size:0.85em;color:#777}
.cmp{margin:16px 0 4px}
.tt-tabs{display:flex;flex-wrap:wrap;gap:4px 6px;margin:10px 0 12px}
.tt-tab{font:inherit;font-size:0.85em;line-height:1.2;padding:4px 11px;border:1px solid #ddd;border-radius:14px;background:#fff;color:#555;cursor:pointer}
.tt-tab:hover{border-color:#1565c0;color:#1565c0}
.tt-tab[aria-selected="true"]{background:#1565c0;border-color:#1565c0;color:#fff}
.tt-tab:focus-visible{outline:2px solid #1565c0;outline-offset:2px}
.tt-note{font-size:0.85em;color:#777;margin:0 0 8px}
</style>
{% include lightbox.html %}

# xMSEB: Extended Mean-Shift Edge Bundling

<p class="authors">Sebastian Hubenschmid, Daniel-Bálint Topor, Daniel Zielasko, and Hans-Jörg Schulz</p>
<p class="affil">Aarhus University, Denmark · Technical University of Denmark</p>

**[Code on GitHub](https://github.com/xMSEB/xMSEB)** · **[Web demo](/demo/)** · Paper: under review

<figure class="pm-fig">
<a class="pm-cell" href="figures/teaser.jpg"><img src="figures/teaser.jpg" alt="US migration network bundled with xMSEB in directed mode; edges are colored blue to red from origin to destination"></a>
<figcaption class="pm-fcap"><small>Directed bundling of the US migration dataset using xMSEB. The gradient (blue to red) indicates the direction of edges.</small></figcaption>
</figure>

Edge bundling reduces visual clutter in node-link diagrams. [Mean-Shift Edge Bundling (MSEB)](https://doi.org/10.1109/TVCG.2013.114) applies to 2D and 3D layouts alike, making it suitable for desktop as well as immersive network visualization. Extended Mean-Shift Edge Bundling (xMSEB) builds on MSEB: it handles fractional edge weights natively, separates edges of opposite direction into distinct bundles, and reduces artifacts through a visibility-aware matching of subdivision points. It requires only two parameters, the bundling strength and width.

This page complements the paper with interactive 3D views, additional figures, and instructions for using the code.

<figure class="pm-fig">
<a class="pm-cell" href="figures/bundling_progress.gif"><img src="figures/bundling_progress.gif" alt="Animation: US airlines network going from straight edges to bundles over xMSEB's bundling cycles and iterations" loading="lazy"></a>
<figcaption class="pm-fcap"><small>xMSEB bundling the US airlines dataset at default parameters, one frame per iteration. Between cycles, edges are subdivided into more points.</small></figcaption>
</figure>

---

## Interactive 3D examples

The figures in the paper are flattened into 2D. Pick a network, click the preview to load the 3D viewer, then drag to rotate and scroll to zoom. The buttons at the bottom switch between the bundling techniques and the unbundled graph.

{% include viewer-tabs.html %}

The [web demo](/demo/) runs xMSEB in the browser on the example datasets or on your own [input files](#input-files), with both parameters adjustable.

---

## Smart index matching

MSEB pairs each subdivision point with the point of the same index on the other edge. This can cause edges to overshoot their terminal node and bend backwards to reach it ("whiplash"). xMSEB instead pairs each point with the nearest *visible* point on the other edge, i.e., a point whose projection falls within the bounds of the current edge.

<div class="cmp">
{% include comparison.html before="figures/whiplash_mseb.jpg" after="figures/whiplash_xmseb.jpg" label_before="MSEB" label_after="xMSEB" aspect="2942/1290" %}
</div>
<p class="pm-cap">US airlines. MSEB (left) can suffer from edges bending backwards to reach their destination; xMSEB (right) produces smoother lines without whiplash.</p>

## Directed bundling

xMSEB adapts [divided edge bundling](https://doi.org/10.1109/TVCG.2011.190) to 3D: edges running in opposite directions are bundled separately and pushed apart into separate lanes.

<div class="cmp">
{% include comparison.html before="figures/airlines_undirected.jpg" after="figures/airlines_directed.jpg" label_before="Undirected" label_after="Directed" aspect="2589/1163" %}
</div>
<p class="pm-cap">US airlines, undirected (left) and directed (right) bundling. Separating bundles highlights anti-parallel lanes, such as opposing flight directions. The gradient (blue to red) shows the direction from start to end node.</p>

## Bundling strength and width

The bundling strength decides which edges are bundled together, replacing MSEB's compatibility threshold (strength = 1 − c<sub>thr</sub>). The bundling width decides whether nearby edges form several narrow bundles or merge into fewer, wider ones. It is given in sample spacings, the distance between subdivision points on an edge of median length (1/12 of the median edge length), so it does not depend on the coordinate scale of the data.

<div class="pm-wrap"><div class="pm-inner"><div class="pm-grid">
<div class="pm-corner">strength ↓ · width →</div>
<div class="pm-col"><b>Narrow</b><small><code>-width 0.25</code></small></div>
<div class="pm-col"><b>Medium</b><small><code>-width 0.75</code></small></div>
<div class="pm-col"><b>Wide</b><small><code>-width 1.5</code></small></div>
<div class="pm-row"><b>Weak</b><small><code>-strength 0.2</code></small></div>
<a class="pm-cell" href="matrix/us_airlines__strength0.2__width0.25.jpg"><img src="matrix/us_airlines__strength0.2__width0.25.jpg" alt="US airlines, weak bundling (strength 0.2), narrow width (0.25 spacings)" loading="lazy"></a>
<a class="pm-cell" href="matrix/us_airlines__strength0.2__width0.75.jpg"><img src="matrix/us_airlines__strength0.2__width0.75.jpg" alt="US airlines, weak bundling (strength 0.2), medium width (0.75 spacings)" loading="lazy"></a>
<a class="pm-cell" href="matrix/us_airlines__strength0.2__width1.5.jpg"><img src="matrix/us_airlines__strength0.2__width1.5.jpg" alt="US airlines, weak bundling (strength 0.2), wide (1.5 spacings, the default)" loading="lazy"></a>
<div class="pm-row"><b>Medium</b><small><code>-strength 0.5</code></small></div>
<a class="pm-cell" href="matrix/us_airlines__strength0.5__width0.25.jpg"><img src="matrix/us_airlines__strength0.5__width0.25.jpg" alt="US airlines, medium bundling (strength 0.5), narrow width (0.25 spacings)" loading="lazy"></a>
<a class="pm-cell" href="matrix/us_airlines__strength0.5__width0.75.jpg"><img src="matrix/us_airlines__strength0.5__width0.75.jpg" alt="US airlines, medium bundling (strength 0.5), medium width (0.75 spacings)" loading="lazy"></a>
<a class="pm-cell" href="matrix/us_airlines__strength0.5__width1.5.jpg"><img src="matrix/us_airlines__strength0.5__width1.5.jpg" alt="US airlines, medium bundling (strength 0.5), wide (1.5 spacings, the default)" loading="lazy"></a>
<div class="pm-row"><b>Strong</b><small><code>-strength 0.8</code></small></div>
<a class="pm-cell" href="matrix/us_airlines__strength0.8__width0.25.jpg"><img src="matrix/us_airlines__strength0.8__width0.25.jpg" alt="US airlines, strong bundling (strength 0.8), narrow width (0.25 spacings)" loading="lazy"></a>
<a class="pm-cell" href="matrix/us_airlines__strength0.8__width0.75.jpg"><img src="matrix/us_airlines__strength0.8__width0.75.jpg" alt="US airlines, strong bundling (strength 0.8), medium width (0.75 spacings)" loading="lazy"></a>
<a class="pm-cell" href="matrix/us_airlines__strength0.8__width1.5.jpg"><img src="matrix/us_airlines__strength0.8__width1.5.jpg" alt="US airlines, strong bundling (strength 0.8), wide (1.5 spacings, the default)" loading="lazy"></a>
</div><p class="pm-cap">Parameter grid on the US airlines dataset, bundled as undirected; other settings at their defaults. Click an image to enlarge.</p></div></div>

A small synthetic example of the bundling strength:

<div class="pm-wrap cmp"><div class="pm-inner"><div class="pm-grid3">
<figure class="pm-fig"><a class="pm-cell" href="original_dataset.png"><img src="original_dataset.png" alt="Synthetic example: original, unbundled edges" loading="lazy"></a><figcaption class="pm-fcap"><b>Original</b></figcaption></figure>
<figure class="pm-fig"><a class="pm-cell" href="bundled_dataset.png"><img src="bundled_dataset.png" alt="Synthetic example: bundled output" loading="lazy"></a><figcaption class="pm-fcap"><b>Bundled</b></figcaption></figure>
<figure class="pm-fig"><a class="pm-cell" href="too_bundled_dataset.png"><img src="too_bundled_dataset.png" alt="Synthetic example at very high strength: every edge is bundled together" loading="lazy"></a><figcaption class="pm-fcap"><b>Very high strength</b><small>every edge bundles together</small></figcaption></figure>
</div></div></div>

---

## Visual comparisons

All benchmark datasets from the paper, bundled with each technique at its default parameters:

{% include technique-tabs.html %}

EuroSiS, MSEB and xMSEB at default parameters:

<div class="cmp">
{% include comparison.html before="comparisons/eurosis_mseb.jpg" after="comparisons/eurosis_xmseb.jpg" label_before="MSEB" label_after="xMSEB" aspect="1440/1083" %}
</div>
<p class="pm-cap"><a href="https://gephi.wordpress.com/2008/09/29/euro-sis-map/">EuroSiS web mapping</a>, MSEB (left) and xMSEB (right).</p>

The datasets are in the [code repository](https://github.com/xMSEB/xMSEB/tree/main/inputs), and the metric implementations are under [`tools/metrics`](https://github.com/xMSEB/xMSEB/tree/main/tools/metrics).

---

## Using the code

### Installation

xMSEB is written in C++ with Qt 6. On Linux and macOS, one script sets up the dependencies (it asks before installing anything) and builds the bundler:

```bash
git clone https://github.com/xMSEB/xMSEB.git
cd xMSEB
./xmseb.sh setup
./xmseb.sh build
```

The bundler is then in `.build/<platform>/xmseb/bundler`. `./xmseb.sh build --only xmseb,fibviewer` also builds the viewer, and `--all` builds every target. On Windows, use `.\xmseb.cmd` instead (untested). With an existing Qt installation, you can also build `xmseb/reference/bundler.pro` with Qt Creator or `qmake && make`. [BENCHMARKING.md](https://github.com/xMSEB/xMSEB/blob/main/docs/BENCHMARKING.md) covers the GPU (WebGPU, CUDA) and WebAssembly builds and the other bundling techniques.

### Usage

```bash
bundler -nodes nodes.txt -cons edges.txt -fileName my_graph [-strength 0.2] [-width 1.5] [-directed 1]
```

This writes the bundled edges as a VTK polyline file (`.vtk`, named after `-fileName` and the parameters), which can be opened with `fibviewer` or any VTK-capable tool such as ParaView.

### Input files

**Nodes**: one node per line, with its x, y, and z coordinates. For 2D data, set z to 0.

```
x0 y0 z0
x1 y1 z1
x2 y2 z2
...
```

**Edges**: one edge per line, with the (0-based) line numbers of its two nodes in the nodes file and an optional weight:

```
0 3
2 3 2.5
4 1 0.3
...
```

- Edges without a weight get weight 1. Weights can be fractional. Edges with weight 0 are skipped.
- For directed bundling, edges run from the first node to the second. A negative weight reverses the direction (its absolute value is used as the weight).

### Parameters

| Parameter | What it does | Default |
| --------- | ------------ | ------- |
| `-strength` | Bundling strength, from 0 to 1: higher values bundle more edges together. | `0.2` |
| `-width` | Bundling width, in sample spacings of an edge of median length (1/12 of the median edge length). We recommend 1 to 6. | `1.5` |
| `-directed` | `1` to bundle opposite directions separately. | `0` |
| `-fib` | Read a `.fib` file instead of `-nodes`/`-cons`. | — |

### Viewing results

```bash
fibviewer my_graph.vtk
fibviewer my_graph.vtk -writeobj   # export to .obj, e.g., for Blender
```

`fibviewer` is a small 3D viewer that can color edges by direction, smooth them with splines for display, and save and restore camera positions.

---

## Background

xMSEB builds on the original [MSEB implementation](https://github.com/NeuroanatomyAndConnectivity/brainbundler) ("brainbundler") by Böttger et al. If you use xMSEB, please also cite the original MSEB paper:

> J. Böttger, A. Schäfer, G. Lohmann, A. Villringer, and D. S. Margulies, ‘Three-Dimensional Mean-Shift Edge Bundling for the Visualization of Functional Connectivity in the Brain’, *IEEE Transactions on Visualization and Computer Graphics*, vol. 20, no. 3, pp. 471–480, Mar. 2014, doi: [10.1109/TVCG.2013.114](https://doi,org/10.1109/TVCG.2013.114).

The reference for xMSEB will be added once the paper is published.

xMSEB started as Daniel-Bálint Topor's Master's thesis at Aarhus University, which describes an earlier version of the method: [Master's thesis (PDF)](MSc_thesis_TDB.pdf).

We thank Vidur Singh for his preliminary work on the topic, and Ágoston Róth for his help with porting the 2D directed edge bundling solution to 3D.
