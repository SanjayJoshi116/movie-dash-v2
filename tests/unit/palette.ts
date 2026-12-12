// Colour-difference helpers for the chart palette checks (`chart-palette-validated`): OKLab ΔE ×100,
// OKLCH chroma and colour-vision-deficiency simulation (Machado, Oliveira & Fernandes 2009, severity
// 1.0, applied in linear RGB). The thresholds the tests use are calibrated to exactly this model, so
// don't swap the simulation for another one. Not a test file itself (no `.test.ts`); WCAG contrast
// lives in `contrast.ts`.

export type Cvd = 'protan' | 'deutan' | 'tritan';
const CVD_KINDS: readonly Cvd[] = ['protan', 'deutan', 'tritan'];

type Rgb = [number, number, number];
type Matrix = [Rgb, Rgb, Rgb];

const MACHADO: Record<Cvd, Matrix> = {
  protan: [[0.152286, 1.052583, -0.204868], [0.114503, 0.786281, 0.099216], [-0.003882, -0.048116, 1.051998]],
  deutan: [[0.367322, 0.860646, -0.227968], [0.280085, 0.672501, 0.047413], [-0.01182, 0.04294, 0.968881]],
  tritan: [[1.255528, -0.076749, -0.178779], [-0.078411, 0.930809, 0.147602], [0.004733, 0.691367, 0.3039]],
};

/** `#RRGGBB` → linear-light RGB in 0…1. */
function linearRgb(hex: string): Rgb {
  const match = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex.trim());
  if (!match) throw new TypeError(`expected #RRGGBB, got ${hex}`);
  const toLinear = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  return [match[1], match[2], match[3]].map((h) => toLinear(parseInt(h, 16) / 255)) as Rgb;
}

function oklab([r, g, b]: Rgb): Rgb {
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
}

function simulate(rgb: Rgb, kind: Cvd): Rgb {
  const clamp = (c: number) => Math.max(0, Math.min(1, c));
  return MACHADO[kind].map((row) => clamp(row[0] * rgb[0] + row[1] * rgb[1] + row[2] * rgb[2])) as Rgb;
}

/** Euclidean distance in OKLab ×100; with `kind`, as seen with that colour-vision deficiency. */
export function deltaE(a: string, b: string, kind?: Cvd): number {
  const see = (hex: string) => oklab(kind ? simulate(linearRgb(hex), kind) : linearRgb(hex));
  const [p, q] = [see(a), see(b)];
  return 100 * Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
}

/** OKLCH chroma: below 0.1 a colour reads as grey. */
export function chroma(hex: string): number {
  const [, a, b] = oklab(linearRgb(hex));
  return Math.hypot(a, b);
}

/** The smallest ΔE over the three simulated deficiencies, and which one it was. */
export function worstCvd(a: string, b: string): { kind: Cvd; deltaE: number } {
  return CVD_KINDS.map((kind) => ({ kind, deltaE: deltaE(a, b, kind) })).reduce((x, y) => (y.deltaE < x.deltaE ? y : x));
}
