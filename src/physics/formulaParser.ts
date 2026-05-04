/**
 * Chemical Formula Parser
 * Supports formulas like:
 *   "SiO2", "Pb", "BaO"  (single compounds)
 *   "20SiO2+10Na2O+70B2O3" (mol% oxide mixtures)
 *   "SiO2:70,B2O3:20,Na2O:10" (colon-separated)
 */


import type { ElementFraction } from './types';

/** Atomic weight table fallback for elements not in NIST MAC table */
const ATOMIC_WEIGHTS: Record<string, number> = {
  H: 1.008, He: 4.003, Li: 6.941, Be: 9.012, B: 10.81, C: 12.011,
  N: 14.007, O: 15.999, F: 18.998, Ne: 20.180, Na: 22.990, Mg: 24.305,
  Al: 26.982, Si: 28.086, P: 30.974, S: 32.06, Cl: 35.45, K: 39.098,
  Ca: 40.078, Sc: 44.956, Ti: 47.867, V: 50.942, Cr: 51.996, Mn: 54.938,
  Fe: 55.845, Co: 58.933, Ni: 58.693, Cu: 63.546, Zn: 65.38, Ga: 69.723,
  Ge: 72.630, As: 74.922, Se: 78.971, Br: 79.904, Kr: 83.798, Rb: 85.468,
  Sr: 87.62, Y: 88.906, Zr: 91.224, Nb: 92.906, Mo: 95.95, Ru: 101.07,
  Rh: 102.91, Pd: 106.42, Ag: 107.87, Cd: 112.41, In: 114.82, Sn: 118.71,
  Sb: 121.76, Te: 127.60, I: 126.90, Xe: 131.29, Cs: 132.91, Ba: 137.33,
  La: 138.91, Ce: 140.12, Pr: 140.91, Nd: 144.24, Sm: 150.36, Eu: 151.96,
  Gd: 157.25, Tb: 158.93, Dy: 162.50, Ho: 164.93, Er: 167.26, Tm: 168.93,
  Yb: 173.04, Lu: 174.97, Hf: 178.49, Ta: 180.95, W: 183.84, Re: 186.21,
  Os: 190.23, Ir: 192.22, Pt: 195.08, Au: 196.97, Hg: 200.59, Tl: 204.38,
  Pb: 207.2, Bi: 208.98, Th: 232.04, U: 238.03,
};

const ATOMIC_NUMBERS: Record<string, number> = {
  H:1, He:2, Li:3, Be:4, B:5, C:6, N:7, O:8, F:9, Ne:10,
  Na:11, Mg:12, Al:13, Si:14, P:15, S:16, Cl:17, Ar:18, K:19, Ca:20,
  Sc:21, Ti:22, V:23, Cr:24, Mn:25, Fe:26, Co:27, Ni:28, Cu:29, Zn:30,
  Ga:31, Ge:32, As:33, Se:34, Br:35, Kr:36, Rb:37, Sr:38, Y:39, Zr:40,
  Nb:41, Mo:42, Tc:43, Ru:44, Rh:45, Pd:46, Ag:47, Cd:48, In:49, Sn:50,
  Sb:51, Te:52, I:53, Xe:54, Cs:55, Ba:56, La:57, Ce:58, Pr:59, Nd:60,
  Sm:62, Eu:63, Gd:64, Tb:65, Dy:66, Ho:67, Er:68, Tm:69, Yb:70, Lu:71,
  Hf:72, Ta:73, W:74, Re:75, Os:76, Ir:77, Pt:78, Au:79, Hg:80, Tl:81,
  Pb:82, Bi:83, Th:90, U:92,
};

/** Parse a single molecule like "SiO2", "Na2O", "B2O3" into {symbol, count} pairs */
function parseMolecule(formula: string): Record<string, number> {
  const elements: Record<string, number> = {};
  // Match element symbols (uppercase followed by optional lowercase) then optional digits
  const regex = /([A-Z][a-z]?)(\d*)/g;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(formula)) !== null) {
    if (!match[1]) continue;
    const sym = match[1];
    const count = match[2] ? parseInt(match[2]) : 1;
    elements[sym] = (elements[sym] || 0) + count;
  }
  return elements;
}

export interface ParseResult {
  composition: ElementFraction[];
  effectiveZ: number;
  molarMass: number;
  error?: string;
}

/**
 * Main parser entry point.
 * Accepts: "SiO2", "20CaO+80SiO2", "Pb", "BaO:30+B2O3:70"
 */
export function parseFormula(input: string): ParseResult {
  try {
    const cleaned = input.trim().replace(/\s+/g, '');
    if (!cleaned) throw new Error('Empty formula');

    // Split on + to get compound parts
    const parts = cleaned.split('+');

    // Each part may be: "20SiO2" or "SiO2:70" or just "SiO2"
    const compounds: { mol: number; elements: Record<string, number> }[] = [];
    let totalMolCoeff = 0;

    for (const part of parts) {
      let molCoeff = 1;
      let formulaPart = part;

      // Format: "20SiO2" — leading number
      const leadMatch = part.match(/^(\d+\.?\d*)([A-Z].*)$/);
      // Format: "SiO2:70" or "SiO2=70"
      const trailMatch = part.match(/^([A-Za-z0-9]+)[:\=](\d+\.?\d*)$/);

      if (leadMatch) {
        molCoeff = parseFloat(leadMatch[1]);
        formulaPart = leadMatch[2];
      } else if (trailMatch) {
        formulaPart = trailMatch[1];
        molCoeff = parseFloat(trailMatch[2]);
      }

      const elements = parseMolecule(formulaPart);
      if (Object.keys(elements).length === 0) throw new Error(`Cannot parse: ${formulaPart}`);

      // Validate elements exist
      for (const sym of Object.keys(elements)) {
        if (!ATOMIC_WEIGHTS[sym]) throw new Error(`Unknown element: ${sym}`);
      }

      compounds.push({ mol: molCoeff, elements });
      totalMolCoeff += molCoeff;
    }

    // Compute molar mass of each compound and atom count per total moles
    // Then compute weight fractions
    const atomWeightTotal: Record<string, number> = {};
    let totalMolarMass = 0;

    for (const { mol, elements } of compounds) {
      // Molar mass of this compound
      let compMM = 0;
      for (const [sym, count] of Object.entries(elements)) {
        compMM += (ATOMIC_WEIGHTS[sym] || 1) * count;
      }
      const weightContrib = mol * compMM;
      totalMolarMass += weightContrib;

      for (const [sym, count] of Object.entries(elements)) {
        const w = mol * count * (ATOMIC_WEIGHTS[sym] || 1);
        atomWeightTotal[sym] = (atomWeightTotal[sym] || 0) + w;
      }
    }

    if (totalMolarMass === 0) throw new Error('Zero molar mass — check formula');

    // Build ElementFraction array (weight fractions)
    const composition: ElementFraction[] = Object.entries(atomWeightTotal)
      .map(([symbol, wt]) => ({
        symbol,
        weightFraction: wt / totalMolarMass,
        atomicNumber: ATOMIC_NUMBERS[symbol] || 0,
        atomicWeight: ATOMIC_WEIGHTS[symbol] || 1,
      }))
      .filter(e => e.weightFraction > 1e-6)
      .sort((a, b) => b.weightFraction - a.weightFraction);

    // Effective Z (simple power-law blend, exponent 2.94 for photoelectric)
    const sumZpow = composition.reduce(
      (s, e) => s + e.weightFraction * Math.pow(e.atomicNumber, 2.94), 0
    );
    const effectiveZ = Math.pow(sumZpow, 1 / 2.94);

    return { composition, effectiveZ, molarMass: totalMolarMass / totalMolCoeff };
  } catch (err) {
    return {
      composition: [],
      effectiveZ: 0,
      molarMass: 0,
      error: (err as Error).message,
    };
  }
}
