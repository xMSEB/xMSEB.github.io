/**
 * wasm_loader.js
 * Shared loader for the Emscripten modules in wasm/. `make demo` writes wasm/build-info.json
 * (content hash of every module file + build time); the hashes are appended as ?v=<hash> to the
 * .js and .wasm URLs so a browser can never pair a cached old module with a new one. If
 * build-info.json is missing (older copy), modules load without the query.
 */

let buildInfoPromise = null;

/** Fetch wasm/build-info.json once (never cached). Resolves to null if unavailable. */
function getBuildInfo() {
  if (!buildInfoPromise) {
    buildInfoPromise = fetch('wasm/build-info.json', { cache: 'no-store' })
      .then(r => (r.ok ? r.json() : null))
      .catch(() => null);
  }
  return buildInfoPromise;
}

/**
 * Load wasm/<jsFile> by script injection and return its factory.
 *
 * @param {string}   name   label for the console log
 * @param {string}   jsFile e.g. 'bundler.js'; the .wasm is jsFile with the extension swapped
 * @param {function} pick   called synchronously in the script's onload; returns the factory
 *                          (and may restore any global the script overwrote)
 * @returns {{factory, locateFile}} pass `locateFile` to the factory
 */
export async function loadWasmModule(name, jsFile, pick) {
  const info    = await getBuildInfo();
  const wasmFile = jsFile.replace(/\.js$/, '.wasm');
  const jsHash   = info?.files?.[jsFile];
  const wasmHash = info?.files?.[wasmFile];
  const q = (h) => (h ? `?v=${h}` : '');

  const factory = await new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = `wasm/${jsFile}${q(jsHash)}`;
    // Keep onload synchronous so errors from pick() reject instead of being swallowed.
    script.onload = () => {
      try { resolve(pick()); } catch (e) { reject(e); }
    };
    script.onerror = () => reject(new Error(`Failed to load wasm/${jsFile}`));
    document.head.appendChild(script);
  });

  console.info(`[wasm] ${name}: ${jsFile} ${jsHash ?? 'unversioned'}, ${wasmFile} ${wasmHash ?? 'unversioned'}, built ${info?.built ?? 'unknown'}`);

  const locateFile = (path) => `wasm/${path}${path === wasmFile ? q(wasmHash) : ''}`;
  return { factory, locateFile };
}
