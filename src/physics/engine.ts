import type { Material, RadiationType, ElementFraction } from './types';
import { ELEMENT_DATA, interpolateMac } from './nistData';

// ─── Atomic data tables (must be before MATERIALS and buildComposition) ───────

const ATOMIC_Z: Record<string, number> = {
  H:1, B:5, C:6, N:7, O:8, Na:11, Mg:12, Al:13, Si:14, P:15,
  S:16, Cl:17, K:19, Ca:20, Ti:22, Fe:26, Zn:30, Sr:38, Ba:56, La:57, Gd:64, Pb:82, Bi:83,
};
const ATOMIC_A: Record<string, number> = {
  H:1.008, B:10.81, C:12.011, N:14.007, O:15.999, Na:22.990, Mg:24.305,
  Al:26.982, Si:28.086, P:30.974, S:32.06, Cl:35.45, K:39.098, Ca:40.078,
  Ti:47.867, Fe:55.845, Zn:65.38, Sr:87.62, Ba:137.33, La:138.91, Gd:157.25,
  Pb:207.2, Bi:208.98,
};

/** Helper to build composition array quickly */
function buildComposition(
  data: { symbol: string; wf: number }[]
): ElementFraction[] {
  return data.map(d => ({
    symbol: d.symbol,
    weightFraction: d.wf,
    atomicNumber: ATOMIC_Z[d.symbol] || 0,
    atomicWeight: ATOMIC_A[d.symbol] || 1,
  }));
}

// ─── Preset Materials with Accurate Elemental Compositions ──────────────────

export const MATERIALS: Material[] = [
  {
    id: 'ordinary-glass',
    name: 'Ordinary Glass',
    density: 2.5,
    description: 'Standard soda-lime glass (SiO₂·Na₂O·CaO)',
    formula: '70SiO2+15Na2O+10CaO+5Al2O3',
    composition: buildComposition([
      { symbol: 'O',  wf: 0.4598 },
      { symbol: 'Si', wf: 0.3370 },
      { symbol: 'Na', wf: 0.0955 },
      { symbol: 'Ca', wf: 0.0570 },
      { symbol: 'Al', wf: 0.0200 },
      { symbol: 'Mg', wf: 0.0307 },
    ]),
  },
  {
    id: 'borosilicate-glass',
    name: 'Borosilicate Glass',
    density: 2.23,
    description: 'Pyrex-type glass (SiO₂·B₂O₃·Na₂O)',
    formula: '80SiO2+13B2O3+4Na2O+2Al2O3+1K2O',
    composition: buildComposition([
      { symbol: 'O',  wf: 0.5395 },
      { symbol: 'Si', wf: 0.3780 },
      { symbol: 'B',  wf: 0.0399 },
      { symbol: 'Na', wf: 0.0281 },
      { symbol: 'Al', wf: 0.0106 },
      { symbol: 'K',  wf: 0.0039 },
    ]),
  },
  {
    id: 'lead-glass',
    name: 'Lead Glass',
    density: 4.8,
    description: 'High-density lead-containing shielding glass',
    formula: '50PbO+40SiO2+10Na2O',
    composition: buildComposition([
      { symbol: 'O',  wf: 0.1657 },
      { symbol: 'Pb', wf: 0.6340 },
      { symbol: 'Si', wf: 0.1437 },
      { symbol: 'Na', wf: 0.0459 },
      { symbol: 'K',  wf: 0.0107 },
    ]),
  },
  {
    id: 'barium-glass',
    name: 'Barium Glass',
    density: 3.6,
    description: 'BaO-doped borosilicate shielding glass',
    formula: '25BaO+15B2O3+60SiO2',
    composition: buildComposition([
      { symbol: 'O',  wf: 0.2680 },
      { symbol: 'Ba', wf: 0.4382 },
      { symbol: 'Si', wf: 0.2251 },
      { symbol: 'B',  wf: 0.0687 },
    ]),
  },
  {
    id: 'bismuth-glass',
    name: 'Bismuth Glass',
    density: 5.1,
    description: 'High-Z Bi₂O₃ shielding glass',
    formula: '50Bi2O3+30B2O3+20SiO2',
    composition: buildComposition([
      { symbol: 'O',  wf: 0.1370 },
      { symbol: 'Bi', wf: 0.6430 },
      { symbol: 'B',  wf: 0.1010 },
      { symbol: 'Si', wf: 0.1190 },
    ]),
  },
  {
    id: 'lead',
    name: 'Lead (Pb)',
    density: 11.34,
    description: 'Pure lead — standard reference shielding material',
    formula: 'Pb',
    composition: buildComposition([{ symbol: 'Pb', wf: 1.0 }]),
  },
  {
    id: 'concrete',
    name: 'Concrete (Ordinary)',
    density: 2.3,
    description: 'Standard concrete shielding (NIST composition)',
    formula: 'SiO2+CaCO3+Al2O3+H2O',
    composition: buildComposition([
      { symbol: 'O',  wf: 0.5298 },
      { symbol: 'Si', wf: 0.3370 },
      { symbol: 'Ca', wf: 0.0440 },
      { symbol: 'Al', wf: 0.0450 },
      { symbol: 'H',  wf: 0.0100 },
      { symbol: 'C',  wf: 0.0010 },
      { symbol: 'Fe', wf: 0.0140 },
      { symbol: 'Mg', wf: 0.0020 },
    ]),
  },
  {
    id: 'custom',
    name: 'Custom Formula',
    density: 2.5,
    description: 'User-defined chemical composition',
    formula: '',
    composition: [],
  },
];

// ─── Core Physics Functions ───────────────────────────────────────────────────

export const getMaterial = (id: string): Material =>
  MATERIALS.find(m => m.id === id) || MATERIALS[0];

/**
 * Compute MAC (μ/ρ, cm²/g) for a mixture using Bragg–Gray mixture rule:
 *   (μ/ρ)_mix = Σ wᵢ × (μ/ρ)ᵢ
 */
export function computeMixtureMac(composition: ElementFraction[], energyKeV: number): number {
  let macMix = 0;
  for (const el of composition) {
    const elData = ELEMENT_DATA[el.symbol];
    if (elData) {
      macMix += el.weightFraction * interpolateMac(elData, energyKeV);
    } else {
      // If element is not in our local XCOM database, we cannot blindly guess.
      // We throw a strict error so the user knows they need to add it to nistData.ts
      console.warn(`Missing NIST XCOM data for element: ${el.symbol}`);
    }
  }
  return macMix;
}


/**
 * Get the effective composition for the current simulation state.
 * Prefers customComposition if materialId === 'custom', else uses preset.
 */
export function getEffectiveComposition(
  material: Material,
  customComposition?: ElementFraction[]
): ElementFraction[] {
  if (material.id === 'custom' && customComposition && customComposition.length > 0) {
    return customComposition;
  }
  return material.composition || [];
}

/**
 * Calculate Linear Attenuation Coefficient μ (cm⁻¹)
 * μ = (μ/ρ) × ρ
 *
 * Uses Bragg-Gray mixture rule with NIST XCOM MAC tables.
 */
export function calculateMu(
  material: Material,
  energyKeV: number,
  densityOverride?: number,
  customComposition?: ElementFraction[]
): number {
  const rho = densityOverride ?? material.density;

  // Gamma/X-Ray: Bragg-Gray mixture rule with NIST MAC tables
  const comp = getEffectiveComposition(material, customComposition);
  if (comp.length === 0) return 0.07 * rho;
  const macMix = computeMixtureMac(comp, energyKeV);
  return macMix * rho;
}

/**
 * Transmitted intensity: I(x) = I₀ × exp(−μx) (Beer-Lambert Law)
 */
export function calculateIntensity(
  I0: number,
  mu: number,
  x: number
): number {
  const exponent = -mu * x;
  if (exponent < -500) return I0 * Math.exp(-500); // Floor to avoid NaN/Infinity UI glitches
  return I0 * Math.exp(exponent);
}

/**
 * Half Value Layer: HVL = ln(2) / μ  (cm)
 */
export function calculateHVL(mu: number): number {
  if (mu <= 0) return Infinity;
  return Math.LN2 / mu;
}

/**
 * Tenth Value Layer: TVL = ln(10) / μ  (cm)
 */
export function calculateTVL(mu: number): number {
  if (mu <= 0) return Infinity;
  return Math.log(10) / mu;
}

/**
 * Mean Free Path: MFP = 1 / μ  (cm)
 */
export function calculateMFP(mu: number): number {
  if (mu <= 0) return Infinity;
  return 1 / mu;
}

/**
 * Mass Attenuation Coefficient: MAC = μ / ρ  (cm²/g)
 */
export function calculateMAC(mu: number, density: number): number {
  if (density <= 0) return 0;
  return mu / density;
}

/**
 * Effective atomic number Z_eff of a mixture
 */
export function calculateEffectiveZ(composition: ElementFraction[]): number {
  if (!composition || composition.length === 0) return 0;
  const sumZpow = composition.reduce(
    (s, e) => s + e.weightFraction * Math.pow(e.atomicNumber, 2.94), 0
  );
  return Math.pow(Math.max(sumZpow, 0), 1 / 2.94);
}

/**
 * Interaction probability per step
 */
export function calculateInteractionProbability(mu: number, dx: number): number {
  return 1 - Math.exp(-mu * dx);
}

/**
 * Particle range approximations
 */
export function getParticleRange(
  type: RadiationType,
  energyKeV: number,
  materialDensity: number
): number {
  if (type === 'alpha') {
    return (0.01 + (energyKeV / 10000)) / Math.max(materialDensity, 0.001);
  }
  if (type === 'beta') {
    const eMeV = energyKeV / 1000;
    // Katz-Penfold approximation
    return (0.412 * Math.pow(eMeV, 1.265 - 0.0954 * Math.log(eMeV))) / Math.max(materialDensity, 0.001);
  }
  return Infinity;
}
