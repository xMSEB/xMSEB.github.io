/**
 * bundler_api.js
 * Thin wrapper around the Emscripten WASM module.
 * Handles memory allocation/deallocation and JSON parsing.
 */

import { loadWasmModule } from './wasm_loader.js';
import { XMSEB_FIXED, XMSEB_BELL_DERIVE, DEFAULT_BELL_SCALE } from './params.js';

let M = null;

/**
 * Load and initialise the WASM module.
 * Must be called once before runBundler().
 */
export async function initBundler() {
  if (M) return;
  // bundler.js / bundler.wasm live in viewers/web/wasm/ (versioned via build-info.json).
  const { factory, locateFile } = await loadWasmModule('xMSEB GPU', 'bundler.js', () => {
    if (!window.BundlerModule) throw new Error('BundlerModule not found after script load');
    return window.BundlerModule;
  });
  M = await factory({ locateFile });
}

/**
 * Short description of the back end that ran the last runBundler() call, e.g.
 * "GPU: apple-m4-pro" or "GPU module ran on CPU fallback" (no adapter was used).
 */
export function getGpuBackendLabel() {
  if (!M) return '';
  const info = M.UTF8ToString(M._bundler_get_info());
  const m = /^\[gpu\] adapter: ([^|]*)/.exec(info);
  if (!m) return 'GPU module ran on CPU fallback';
  const [vendor, arch, device] = m[1].split(' / ').map(s => s.trim());
  return `GPU: ${device || arch || vendor || 'unknown adapter'}`;
}

/**
 * Run the bundling algorithm.
 *
 * @param {Array<{x,y,z}>} nodeList
 * @param {Array<{from,to,weight}>} edgeList
 * @param {{c_thr: number, directed: boolean, bell_scale?: number}} params bell_scale = kernel width as a fraction of the median edge length (default 0.125); the width itself is derived by the bundler
 * @returns parsed JSON: { edges: [{points:[[x,y,z],...], weight, startCluster, endCluster}], bell, bell_scale, bell_lmed }
 *          bell = effective kernel width used (bell_scale * median edge length), bell_scale = the factor used, bell_lmed = that median length
 */
export async function runBundler(nodeList, edgeList, params) {
  if (!M) throw new Error('Bundler not initialised — call initBundler() first');

  const numNodes = nodeList.length;
  const numEdges = edgeList.length;

  // Build flat typed arrays expected by the C API
  const nodeCoords    = new Float32Array(numNodes * 3);
  const edgeEndpoints = new Int32Array(numEdges * 2);
  const edgeWeights   = new Float32Array(numEdges);

  for (let i = 0; i < numNodes; i++) {
    nodeCoords[i * 3]     = nodeList[i].x;
    nodeCoords[i * 3 + 1] = nodeList[i].y;
    nodeCoords[i * 3 + 2] = nodeList[i].z;
  }

  for (let i = 0; i < numEdges; i++) {
    edgeEndpoints[i * 2]     = edgeList[i].from;
    edgeEndpoints[i * 2 + 1] = edgeList[i].to;
    edgeWeights[i]           = edgeList[i].weight ?? 1.0;
  }

  // Allocate WASM heap memory
  const nBuf = M._malloc(nodeCoords.byteLength);
  const eBuf = M._malloc(edgeEndpoints.byteLength);
  const wBuf = M._malloc(edgeWeights.byteLength);

  // Copy into WASM heap (HEAPU8.buffer is the underlying ArrayBuffer)
  new Float32Array(M.HEAPU8.buffer, nBuf, nodeCoords.length).set(nodeCoords);
  new Int32Array  (M.HEAPU8.buffer, eBuf, edgeEndpoints.length).set(edgeEndpoints);
  new Float32Array(M.HEAPU8.buffer, wBuf, edgeWeights.length).set(edgeWeights);

  // Always set bell_scale so a previous run's value never leaks into this one.
  M.ccall('bundler_set_option', null, ['string', 'number'], ['bell_scale', params.bell_scale ?? DEFAULT_BELL_SCALE]);

  // bundler_run uses emscripten_sleep internally (ASYNCIFY) — must use ccall with
  // {async: true} so Emscripten wraps the ASYNCIFY unwind/rewind into a Promise.
  // Calling M._bundler_run() synchronously would return a sentinel and flood the
  // event loop with dangling continuations, hanging the page.
  const ptr = await M.ccall(
    'bundler_run',
    'number',
    ['number','number','number','number','number',
     'number','number','number','number','number','number'],
    [nBuf, numNodes, eBuf, wBuf, numEdges,
     params.c_thr, XMSEB_FIXED.numcycles, XMSEB_FIXED.start_i,
     XMSEB_BELL_DERIVE, XMSEB_FIXED.smooth, params.directed ? 1 : 0],
    { async: true },
  );

  const json = M.UTF8ToString(ptr);

  // Free WASM allocations
  M._bundler_free();
  M._free(nBuf);
  M._free(eBuf);
  M._free(wBuf);

  return JSON.parse(json);
}

/**
 * Return the .fib binary from the most recent runBundler() call as a Uint8Array.
 * Frees the internal buffer — call once per run.
 */
export function getLastFibGPU() {
  if (!M) throw new Error('GPU bundler not initialised — call initBundler() first');
  const sizePtr = M._malloc(4);
  const fibPtr  = M._bundler_get_fib(sizePtr);
  const size    = new Int32Array(M.HEAPU8.buffer, sizePtr, 1)[0];
  const data    = new Uint8Array(M.HEAPU8.buffer, fibPtr, size).slice();
  M._free(sizePtr);
  M._bundler_free_fib();
  return data;
}
