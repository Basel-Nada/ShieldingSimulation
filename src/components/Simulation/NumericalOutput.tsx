import React from 'react';
import {
  calculateMu, calculateIntensity, calculateHVL, calculateTVL,
  calculateMFP, calculateMAC, calculateEffectiveZ, getMaterial,
} from '../../physics/engine';
import type { SimulationState } from '../../physics/types';
import { Activity, Shield, Percent, ArrowRight, Gauge, Atom, Layers, Target } from 'lucide-react';

function fmtVal(v: number, dec: number): string {
  if (!isFinite(v)) return '∞';
  if (v > 1e10) return '∞';
  if (v < 0.0001 && v > 0) return v.toExponential(2);
  return v.toFixed(dec);
}

export const NumericalOutput: React.FC<{ state: SimulationState }> = ({ state }) => {
  const material = getMaterial(state.materialId);
  const density   = state.densityOverride ?? material.density;

  const mu = calculateMu(
    material, state.energy, state.densityOverride,
    state.customComposition
  );
  
  const transmitted = calculateIntensity(state.intensity, mu, state.thickness);
  const absorption  = Math.min(100, ((state.intensity - transmitted) / state.intensity) * 100);

  // Standard metrics (Beer-Lambert)
  const hvl = calculateHVL(mu);
  const tvl = calculateTVL(mu);
  const mfp = calculateMFP(mu);
  const mac = calculateMAC(mu, density);

  const comp = state.materialId === 'custom'
    ? (state.customComposition || [])
    : (material.composition || []);
  const zEff = calculateEffectiveZ(comp);

  const effColor =
    absorption > 99.9 ? 'text-[var(--success)]' :
    absorption > 90   ? 'text-[var(--primary)]'  :
    absorption > 50   ? 'text-yellow-400'         :
                        'text-[var(--accent)]';

  return (
    <div className="glass-panel p-4 h-full flex flex-col">
      {/* Header */}
      <div className="flex items-center gap-3 text-white/50 mb-3 px-1">
        <Gauge size={16} />
        <h2 className="text-xs font-bold tracking-[0.2em] uppercase">Telemetry Data</h2>
        <span className="ml-auto text-[10px] font-mono uppercase tracking-widest text-[#00ff9d]">
          PHOTON
        </span>
        {state.formulaString && (
          <span className="font-mono text-[10px] text-[var(--primary)]/60 truncate max-w-[100px]">
            {state.formulaString}
          </span>
        )}
      </div>

      <div className="grid grid-cols-2 xl:grid-cols-4 gap-2.5 flex-1">

        {/* ── Linear Attenuation Coefficient ── */}
        <MetricCard label="Lin. Atten. (μ)" value={fmtVal(mu,4)} unit="cm⁻¹"
          icon={<Shield size={12}/>} color="var(--text-muted)"
          bar={Math.min(1, mu / 15)} />

        {/* ── MAC (μ/ρ) ── */}
        <MetricCard label="MAC (μ/ρ)" value={fmtVal(mac,4)} unit="cm²/g"
          icon={<Atom size={12}/>} color="var(--secondary)"
          bar={Math.min(1, mac / 5)} />

        {/* ── HVL ── */}
        <MetricCard label="HVL" value={fmtVal(hvl,4)} unit="cm"
          icon={<ArrowRight size={12}/>} color="var(--text-muted)"
          bar={isFinite(hvl) ? Math.min(1, 1/(hvl+0.1)) : 0}
          tooltip="Half-Value Layer: thickness to reduce intensity by 50%" />

        {/* ── TVL ── */}
        <MetricCard label="TVL" value={fmtVal(tvl,4)} unit="cm"
          icon={<Layers size={12}/>} color="#f59e0b"
          bar={isFinite(tvl) ? Math.min(1, 1/(tvl+0.1)) : 0}
          tooltip="Tenth-Value Layer: thickness to reduce intensity by 90%" />

        {/* ── MFP ── */}
        <MetricCard label="Mean Free Path" value={fmtVal(mfp,4)} unit="cm"
          icon={<Target size={12}/>} color="var(--text-muted)"
          bar={isFinite(mfp) ? Math.min(1, 1/(mfp+0.01)) : 0}
          tooltip="Average distance between interactions (= 1/μ)" />

        {/* ── Effective Z ── */}
        <MetricCard label="Eff. Atomic No." value={zEff.toFixed(2)} unit=""
          icon={<Atom size={12}/>} color="#22d3ee"
          bar={Math.min(1, zEff / 92)}
          tooltip="Effective atomic number of the mixture (power-law blend, exp=2.94)" />

        {/* ── Output Intensity (highlighted, always shown) ── */}
        <div className={`col-span-2 bg-[var(--primary-dim)] p-3 rounded-lg border border-[var(--primary)] flex flex-col justify-between relative overflow-hidden`}>
          <div className="absolute top-0 right-0 p-2 opacity-10 pointer-events-none">
            <Activity size={36}/>
          </div>
          <span className="text-[9px] uppercase font-bold text-[var(--primary)] tracking-wider relative z-10">
            Output Intensity
          </span>
          <div className="relative z-10 mt-1">
            {absorption > 99.99 ? (
              <div>
                <span className="text-2xl font-mono font-bold text-[var(--success)]">~0</span>
                <span className="text-[9px] text-[var(--success)] ml-1">PPS</span>
                <div className="text-[9px] text-white/40 mt-0.5">Fully absorbed</div>
              </div>
            ) : (
              <div>
                <span className="text-2xl font-mono font-bold text-white">
                  {transmitted >= 1 ? Math.round(transmitted).toLocaleString() : transmitted.toExponential(2)}
                </span>
                <span className="text-[9px] text-[var(--primary)] ml-1 font-bold">PPS</span>
              </div>
            )}
          </div>
          <div className="flex items-center gap-2 mt-2 relative z-10">
            <Percent size={10} className="text-white/40"/>
            <span className={`text-sm font-mono font-bold ${effColor}`}>
              {absorption.toFixed(2)}%
            </span>
            <span className="text-[9px] text-white/30">absorbed</span>
            <div className="flex-1 h-1 bg-white/10 rounded-full overflow-hidden ml-1">
              <div className="h-full bg-gradient-to-r from-[var(--primary)] to-[var(--success)] transition-all duration-500"
                style={{ width: `${Math.min(100, absorption)}%` }}/>
            </div>
          </div>
        </div>

        {/* ── Info Row ── */}
        <div className="col-span-2 xl:col-span-4 flex gap-4 text-[10px] font-mono text-white/30 px-1 border-t border-white/5 pt-2">
          <span>I₀ = {state.intensity.toLocaleString()} PPS</span>
          <span>x = {state.thickness} cm</span>
          <span>ρ = {density} g/cm³</span>
          <span>E = {state.energy} keV</span>
        </div>
      </div>
    </div>
  );
};

// ── Metric card component ─────────────────────────────────────────────────────
const MetricCard = ({
  label, value, unit, icon, color, bar, tooltip,
}: {
  label: string; value: string; unit: string;
  icon: React.ReactNode; color: string; bar: number;
  tooltip?: string;
}) => (
  <div className="bg-black/20 p-3 rounded-lg border border-white/5 flex flex-col justify-between hover:border-white/10 transition-colors group/card relative">
    {tooltip && (
      <div className="absolute bottom-full left-0 mb-2 w-52 p-2 bg-black/95 border border-white/10 rounded text-[10px] text-gray-300 opacity-0 group-hover/card:opacity-100 pointer-events-none transition-opacity z-50 leading-relaxed">
        {tooltip}
      </div>
    )}
    <div className="flex justify-between items-start mb-1">
      <span className="text-[9px] uppercase font-bold text-[var(--text-muted)] tracking-wide leading-tight">{label}</span>
      <span style={{ color }} className="opacity-50">{icon}</span>
    </div>
    <div>
      <span className="text-lg font-mono font-bold text-white">{value}</span>
      {unit && <span className="text-[9px] text-[var(--text-muted)] ml-1">{unit}</span>}
    </div>
    <div className="h-0.5 w-full bg-white/5 mt-2 rounded overflow-hidden">
      <div className="h-full transition-all duration-500"
        style={{ width: `${Math.min(100, bar * 100)}%`, backgroundColor: color }}/>
    </div>
  </div>
);
