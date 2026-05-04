import React, { useState } from 'react';
import { Settings, Box, Zap, RotateCcw, Info, FlaskConical } from 'lucide-react';
import { MATERIALS, getMaterial } from '../../physics/engine';
import { ChemicalFormulaInput } from './ChemicalFormulaInput';
import type { SimulationState, ElementFraction } from '../../physics/types';

interface ControlPanelProps {
  state: SimulationState;
  onChange: (newState: Partial<SimulationState>) => void;
}

const DEFAULT_STATE: Partial<SimulationState> = {
  radiationType: 'gamma',
  energy: 662,
  intensity: 10000,
  materialId: 'lead',
  thickness: 1.0,
  densityOverride: undefined,
  customComposition: undefined,
  formulaString: undefined,
  formulaError: undefined,
};

export const ControlPanel: React.FC<ControlPanelProps> = ({ state, onChange }) => {
  // 'preset' = use dropdown, 'custom' = use formula input
  const [materialMode, setMaterialMode] = useState<'preset' | 'custom'>(
    state.materialId === 'custom' ? 'custom' : 'preset'
  );

  const handleReset = () => {
    setMaterialMode('preset');
    onChange(DEFAULT_STATE);
  };

  const handleFormulaChange = (
    formula: string,
    composition: ElementFraction[],
    error?: string
  ) => {
    onChange({
      materialId: 'custom',
      formulaString: formula,
      customComposition: composition.length > 0 ? composition : undefined,
      formulaError: error,
    });
  };

  const handleModeSwitch = (mode: 'preset' | 'custom') => {
    setMaterialMode(mode);
    if (mode === 'preset') {
      onChange({
        materialId: 'lead',
        customComposition: undefined,
        formulaString: undefined,
        formulaError: undefined,
      });
    } else {
      onChange({ materialId: 'custom' });
    }
  };

  return (
    <div className="space-y-4 h-full p-3">
      {/* Header */}
      <div className="flex items-center justify-between mb-1">
        <h2 className="text-xl font-bold tracking-wide flex items-center gap-2 text-white">
          <Settings className="text-[var(--primary)]" size={20} />
          CONTROLS
        </h2>
        <button
          onClick={handleReset}
          className="text-[var(--text-muted)] hover:text-white text-xs flex items-center gap-1 transition-colors px-2 py-1 rounded border border-transparent hover:border-[var(--glass-border)]"
          title="Reset to default values"
        >
          <RotateCcw size={12} /> RESET
        </button>
      </div>

      {/* ── Radiation Module ── */}
      <div className="glass-panel p-4 relative overflow-hidden group">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 opacity-5 group-hover:opacity-10 transition-opacity pointer-events-none">
          <Zap size={100} />
        </div>
        <div className="flex items-center gap-2 text-[var(--secondary)] font-bold mb-4 uppercase text-xs tracking-wider">
          <Zap size={14} /> Radiation Source
        </div>

        <div className="space-y-4 relative z-10">
          {/* Type Selector Removed: Research strictly focuses on Photon (Gamma/X-Ray) Radiation */}

          <ControlGroup
            label="Energy"
            value={state.energy}
            unit="keV"
            min={10} max={2000} step={10}
            onChange={(v: number) => onChange({ energy: v })}
            description="Photon/Particle energy. Higher energy = deeper penetration for gamma."
          />

          <ControlGroup
            label="Intensity (I₀)"
            value={state.intensity}
            unit="pps"
            min={100} max={100000} step={100}
            onChange={(v: number) => onChange({ intensity: v })}
            description="Initial number of particles per second from the source."
          />
        </div>
      </div>

      {/* ── Shielding Material Module ── */}
      <div className="glass-panel p-4 relative overflow-hidden group">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 opacity-5 group-hover:opacity-10 transition-opacity pointer-events-none">
          <Box size={100} />
        </div>
        <div className="flex items-center gap-2 text-[var(--primary)] font-bold mb-4 uppercase text-xs tracking-wider">
          <Box size={14} /> Shielding Material
        </div>

        <div className="space-y-4 relative z-10">
          {/* Mode toggle */}
          <div className="grid grid-cols-2 gap-1 p-0.5 bg-black/30 rounded-lg border border-white/5">
            <button
              onClick={() => handleModeSwitch('preset')}
              className={`py-1.5 rounded-md text-xs font-semibold transition-all ${
                materialMode === 'preset'
                  ? 'bg-[var(--primary)] text-black'
                  : 'text-white/40 hover:text-white'
              }`}
            >
              Preset
            </button>
            <button
              onClick={() => handleModeSwitch('custom')}
              className={`py-1.5 rounded-md text-xs font-semibold transition-all flex items-center justify-center gap-1 ${
                materialMode === 'custom'
                  ? 'bg-[var(--success)] text-black'
                  : 'text-white/40 hover:text-white'
              }`}
            >
              <FlaskConical size={10} /> Formula
            </button>
          </div>

          {/* Preset dropdown */}
          {materialMode === 'preset' && (
            <div className="space-y-2">
              <label className="text-xs font-semibold text-[var(--text-muted)] uppercase">
                Material Selection
              </label>
              <select
                className="w-full bg-black/40 border border-white/10 text-white p-2.5 rounded-lg focus:outline-none focus:border-[var(--primary)] transition-colors text-sm"
                value={state.materialId}
                onChange={e =>
                  onChange({ materialId: e.target.value, densityOverride: undefined })
                }
              >
                {MATERIALS.filter(m => m.id !== 'custom').map(m => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))}
              </select>
              {/* Material description */}
              <p className="text-[10px] text-white/30 px-1">
                {getMaterial(state.materialId).description}
              </p>
              {getMaterial(state.materialId).formula && (
                <p className="text-[10px] font-mono text-[var(--primary)]/60 px-1">
                  {getMaterial(state.materialId).formula}
                </p>
              )}
            </div>
          )}

          {/* Custom formula input */}
          {materialMode === 'custom' && (
            <ChemicalFormulaInput
              formulaString={state.formulaString || ''}
              onFormulaChange={handleFormulaChange}
            />
          )}

          {/* Thickness */}
          <ControlGroup
            label="Thickness"
            value={state.thickness}
            unit="cm"
            min={0.1} max={20} step={0.1}
            onChange={(v: number) => onChange({ thickness: v })}
          />

          {/* Density */}
          <ControlGroup
            label="Density (ρ)"
            value={state.densityOverride ?? getMaterial(state.materialId).density}
            unit="g/cm³"
            min={0.1} max={22} step={0.1}
            onChange={(v: number) => onChange({ densityOverride: v })}
            highlight={state.densityOverride !== undefined}
            description="Material density. Modify to simulate custom alloys or compressed forms."
          />
        </div>
      </div>
    </div>
  );
};

// ─── Reusable Control Group ───────────────────────────────────────────────────
const ControlGroup = ({
  label, value, unit, min, max, step, onChange, highlight, description,
}: {
  label: string; value: number; unit: string;
  min: number; max: number; step: number;
  onChange: (v: number) => void;
  highlight?: boolean; description?: string;
}) => (
  <div className="space-y-2">
    <div className="flex justify-between items-end">
      <div className="flex items-center gap-1 group/label cursor-help relative">
        <span className={`text-xs font-semibold uppercase ${highlight ? 'text-[var(--accent)]' : 'text-[var(--text-muted)]'}`}>
          {label}
        </span>
        {description && <Info size={10} className="text-[var(--text-muted)] opacity-50 group-hover/label:opacity-100" />}
        {description && (
          <div className="absolute left-0 bottom-full mb-2 w-52 p-2 bg-black/90 border border-white/10 rounded text-xs text-gray-300 opacity-0 group-hover/label:opacity-100 pointer-events-none transition-opacity z-50">
            {description}
          </div>
        )}
      </div>
      <div className="flex items-baseline gap-1 bg-black/20 px-2 py-0.5 rounded border border-white/5 focus-within:border-[var(--primary)] transition-all">
        <input
          type="number"
          value={value}
          onChange={e => onChange(Number(e.target.value))}
          className="w-16 bg-transparent text-right font-mono text-sm text-white focus:outline-none"
        />
        <span className="text-[10px] text-[var(--text-muted)] font-mono select-none">{unit}</span>
      </div>
    </div>

    <div className="relative h-4 flex items-center">
      <input
        type="range"
        min={min} max={max} step={step}
        value={value}
        onChange={e => onChange(Number(e.target.value))}
        className="w-full absolute z-10 opacity-0 cursor-pointer h-full"
      />
      <div className="w-full h-1.5 bg-white/10 rounded-full overflow-hidden relative pointer-events-none">
        <div
          className="h-full bg-gradient-to-r from-[var(--primary)] to-[var(--secondary)] opacity-80"
          style={{ width: `${Math.min(100, ((value - min) / (max - min)) * 100)}%` }}
        />
      </div>
      <div
        className="absolute h-3 w-3 bg-white rounded-full shadow-[0_0_10px_rgba(255,255,255,0.5)] pointer-events-none"
        style={{ left: `${Math.min(100, ((value - min) / (max - min)) * 100)}%`, transform: 'translateX(-50%)' }}
      />
    </div>
  </div>
);
