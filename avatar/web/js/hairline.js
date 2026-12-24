// Shared definition of the scalp region (ICT head coordinates, cm; +y up, +z front, +x = subject left).
// Hairline height (y) as a piecewise-linear function of azimuth around the vertical head axis.
// Front/temple values follow the approved reference (fringe ~2.5-3 cm above the brows, curls on the temples,
// no shaved fade); sides/back are an inferred design consistent with it (not observed in the reference).
export const HEAD_AXIS_Z = -0.5;
export const HAIRLINE = [[0.00, 8.1], [0.45, 7.5], [0.75, 5.7], [0.98, 4.0], [1.12, 2.8], [1.30, 3.7], [1.62, 4.0], [1.85, 1.2], [2.05, -2.6], [2.35, -4.2], [2.75, -4.8], [3.1416, -5.0]]; // v2: temples covered as in the reference

export function hairlineY(a) {
  a = Math.abs(a);
  for (let i = 1; i < HAIRLINE.length; i++) if (a <= HAIRLINE[i][0]) {
    const [a0, y0] = HAIRLINE[i - 1], [a1, y1] = HAIRLINE[i]; const t = (a - a0) / (a1 - a0); return y0 + (y1 - y0) * t;
  }
  return HAIRLINE[HAIRLINE.length - 1][1];
}
export const azimuth = (x, z) => Math.atan2(x, z - HEAD_AXIS_Z);

export function scalpWeight(x, y, z) {
  const yl = hairlineY(azimuth(x, z));
  const t = Math.min(1, Math.max(0, (y - yl + 0.5) / 1.0));
  return t * t * (3 - 2 * t);
}
