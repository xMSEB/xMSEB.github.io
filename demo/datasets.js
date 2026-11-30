/**
 * datasets.js
 * Registry of built-in datasets served alongside the demo.
 * Paths are relative to the viewers/web/ directory (data/ is filled from inputs/ by `make demo`).
 */

export const DATASETS = [
  // Same datasets and names as the paper's dataset table, sorted by edge count.
  {
    id:     'neurons_1',
    label:  'brain_bundle_1',
    nodes:  'data/neurons_1/nodes.txt',
    edges:  'data/neurons_1/edges.txt',
    nNodes: 17,
    nEdges: 240,
  },
  {
    id:     'les_miserables',
    label:  'Les Misérables',
    nodes:  'data/les_miserables/nodes.txt',
    edges:  'data/les_miserables/edges.txt',
    nNodes: 77,
    nEdges: 254,
  },
  {
    id:     'neurons_8',
    label:  'brain_bundle_8',
    nodes:  'data/neurons_8/nodes.txt',
    edges:  'data/neurons_8/edges.txt',
    nNodes: 39,
    nEdges: 1128,
  },
  {
    id:     'neurons_2',
    label:  'brain_bundle_2',
    nodes:  'data/neurons_2/nodes.txt',
    edges:  'data/neurons_2/edges.txt',
    nNodes: 47,
    nEdges: 1790,
  },
  {
    id:     'us_airlines',
    label:  'US Airlines',
    nodes:  'data/us_airlines/us_airlines_nodes.txt',
    edges:  'data/us_airlines/us_airlines_edges.txt',
    nNodes: 235,
    nEdges: 2101,
  },
  {
    id:     'celegans_dataset',
    label:  'C. elegans',
    nodes:  'data/celegans_dataset/nodes.txt',
    edges:  'data/celegans_dataset/edges.txt',
    nNodes: 306,
    nEdges: 2148,
  },
  {
    id:     'flywire_neuropils',
    label:  'FlyWire',
    nodes:  'data/flywire_neuropils/flywire_neuropils_nodes.txt',
    edges:  'data/flywire_neuropils/flywire_neuropils_edges.txt',
    nNodes: 78,
    nEdges: 2495,
  },
  {
    id:     'jazz',
    label:  'Jazz Musicians',
    nodes:  'data/jazz/jazz_nodes.txt',
    edges:  'data/jazz/jazz_edges.txt',
    nNodes: 198,
    nEdges: 2742,
  },
  {
    id:     'human_lausanne_scale125',
    label:  'Lausanne 234',
    nodes:  'data/human_lausanne_scale125/human_lausanne_scale125_nodes.txt',
    edges:  'data/human_lausanne_scale125/human_lausanne_scale125_edges.txt',
    nNodes: 234,
    nEdges: 3538,
  },
  {
    id:     'IEEE_SciVis_Contest_2023',
    label:  'brain_bundle_9',
    nodes:  'data/IEEE_SciVis_Contest_2023/nodes_sampled.txt',
    edges:  'data/IEEE_SciVis_Contest_2023/edges_sampled.txt',
    nNodes: 5000,
    nEdges: 7222,
  },
  {
    id:     'EuroSiS_generale_dataset',
    label:  'EuroSiS Web Mapping',
    nodes:  'data/EuroSiS_generale_dataset/euroSiS_nodes.txt',
    edges:  'data/EuroSiS_generale_dataset/euroSiS_edges.txt',
    nNodes: 1285,
    nEdges: 7586,
  },
  {
    id:     'us_migration',
    label:  'US Migration',
    nodes:  'data/us_migration/us_migration_nodes.txt',
    edges:  'data/us_migration/us_migration_edges.txt',
    nNodes: 6517,
    nEdges: 9780,
  },
  {
    id:     'human_lausanne_scale500',
    label:  'Lausanne 1015',
    nodes:  'data/human_lausanne_scale500/human_lausanne_scale500_nodes.txt',
    edges:  'data/human_lausanne_scale500/human_lausanne_scale500_edges.txt',
    nNodes: 1015,
    nEdges: 12729,
  },
  {
    id:     'openflights',
    label:  'OpenFlights',
    nodes:  'data/openflights/openflights_nodes.txt',
    edges:  'data/openflights/openflights_edges.txt',
    nNodes: 3214,
    nEdges: 18858,
  },
  {
    id:     'email_eu_core',
    label:  'Email EU core',
    nodes:  'data/email_eu_core/email_eu_core_nodes.txt',
    edges:  'data/email_eu_core/email_eu_core_edges.txt',
    nNodes: 1005,
    nEdges: 25571,
  },
  // sentinel: always last
  { id: 'custom', label: 'Custom…', nodes: null, edges: null, nNodes: null, nEdges: null },
];

/**
 * Returns { label, cls } compute-effort tier based on edge count.
 * Fast     ≤ 500   edges
 * Moderate ≤ 3000  edges
 * Slow     > 3000  edges
 */
export function complexity(nEdges) {
  if (nEdges == null) return null;
  if (nEdges <= 500)  return { label: 'Fast',     cls: 'badge-small'  };
  if (nEdges <= 3000) return { label: 'Moderate', cls: 'badge-medium' };
  return                     { label: 'Slow',     cls: 'badge-large'  };
}
