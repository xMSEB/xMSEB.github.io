/**
 * params.js
 * Single source of the fixed (non-user-facing) xMSEB constants and the
 * UI-to-xMSEB parameter mapping. MSEB's parameters are set directly in the UI.
 */

// xMSEB's built-in constants (xmseb/reference/connections.cpp params()).
// start_i is a fixed iteration budget (cycle k runs at most start_i - k
// iterations: 10, 9, ..., 4), equal to MSEB's own default; convergence only
// ends a cycle earlier. Running to full convergence would knot the bundles.
export const XMSEB_FIXED = { numcycles: 7, start_i: 10, smooth: 3 };

// Kernel width: passing bell = 0 (any bell <= 0) makes xMSEB derive it from the
// data as bell = bell_scale * median input edge length (independent of c_thr).
export const XMSEB_BELL_DERIVE = 0;

// The user sets bell_scale as a number of sample spacings. In the last cycle
// every edge is resampled to 12 segments, so a typical edge's sample spacing is
// Lmed / 12 and bell_scale = spacings / 12 means "the kernel spans `spacings`
// sample spacings". Recommended 1..6 (bell_scale 1/12..1/2), default 1.5 (1/8).
// Below ~1 spacing the attraction degenerates: each point is pulled mostly to
// its nearest compatible sample, and only compatible samples within about
// 13 sigma attract at all, so with decreasing width fewer and fewer edges move;
// around 0.1 spacings almost nothing moves. Above ~6 (at low c_thr) all
// compatible neighbours weigh equally and bundles collapse.
// The slider is logarithmic over [min, max] (position 0..SLIDER_STEPS).
export const SAMPLES_PER_EDGE = 12;
export const WIDTH_SPACINGS = { min: 0.1, max: 6, default: 1.5, recommendedMin: 1, recommendedMax: 6 };
export const SLIDER_STEPS = 1000;  // keep in sync with index.html (#width max)
export const DEFAULT_BELL_SCALE = WIDTH_SPACINGS.default / SAMPLES_PER_EDGE;  // 0.125

/** Bundling strength (0..1) -> compatibility threshold c_thr = 1 - strength. UI default 0.2 (c_thr 0.8), set in index.html. */
export function strengthToCthr(s) {
  return Math.round((1 - s) * 100) / 100;
}

/** Bundle width in sample spacings -> bell_scale (kernel width as a fraction of the median edge length). */
export function spacingsToBellScale(spacings) {
  return spacings / SAMPLES_PER_EDGE;
}

/** Round to 2 significant digits (0.1234 -> 0.12, 3.84 -> 3.8). */
export function roundSpacings(s) {
  return Number(s.toPrecision(2));
}

/**
 * Logarithmic slider position (0..SLIDER_STEPS) -> bundle width in sample spacings,
 * rounded to 2 significant digits. The exact default 1.5 is returned for the
 * default position.
 */
export function spacingsFromSliderPos(p) {
  const { min, max } = WIDTH_SPACINGS;
  return roundSpacings(min * Math.pow(max / min, p / SLIDER_STEPS));
}

/** Bundle width in sample spacings (clamped to [min, max]) -> integer slider position 0..SLIDER_STEPS. */
export function sliderPosFromSpacings(s) {
  const { min, max } = WIDTH_SPACINGS;
  const c = Math.min(Math.max(s, min), max);
  return Math.round(SLIDER_STEPS * Math.log(c / min) / Math.log(max / min));
}
