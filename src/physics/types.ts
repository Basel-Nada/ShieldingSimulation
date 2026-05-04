export type RadiationType = 'alpha' | 'beta' | 'gamma';

export interface ElementFraction {
  symbol: string;      // e.g. 'Pb', 'O', 'Si'
  weightFraction: number; // 0 to 1
  atomicNumber: number;   // Z
  atomicWeight: number;   // g/mol
}

export interface Material {
  id: string;
  name: string;
  density: number;       // g/cm^3
  description: string;
  formula?: string;      // Chemical formula string e.g. "SiO2"
  composition?: ElementFraction[]; // Pre-parsed element fractions
}

export interface SimulationState {
  radiationType: RadiationType;
  energy: number;          // in keV
  intensity: number;       // counts per second or relative units
  materialId: string;
  thickness: number;       // cm
  densityOverride?: number; // User modified density g/cm^3
  // Custom formula fields
  customComposition?: ElementFraction[]; // Parsed elements from formula
  formulaString?: string;               // Raw formula string the user typed
  formulaError?: string;                // Parse error message if any
}
