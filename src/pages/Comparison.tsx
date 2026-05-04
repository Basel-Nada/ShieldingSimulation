import React, { useState, useMemo } from 'react';
import {
  MATERIALS, calculateMu, calculateIntensity, calculateHVL,
  calculateTVL, calculateMFP, calculateEffectiveZ, getMaterial,
} from '../physics/engine';
import { parseFormula } from '../physics/formulaParser';
import type { ElementFraction } from '../physics/types';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, Legend, ReferenceLine,
} from 'recharts';
import { RefreshCcw, Zap, Target, Gauge, FlaskConical, X } from 'lucide-react';

interface SlotState {
  mode: 'preset' | 'custom';
  materialId: string;
  formulaString: string;
  composition: ElementFraction[];
  density: number;
}

const defaultSlot = (matId: string): SlotState => {
  const mat = getMaterial(matId);
  return { mode: 'preset', materialId: matId, formulaString: '', composition: [], density: mat.density };
};

export const Comparison: React.FC = () => {
  const [energy, setEnergy] = useState<number>(662);
  const [intensity, setIntensity] = useState<number>(10000);
  const [slotA, setSlotA] = useState<SlotState>(defaultSlot('ordinary-glass'));
  const [slotB, setSlotB] = useState<SlotState>(defaultSlot('lead'));

  const resolveSlot = (slot: SlotState) => {
    const mat = getMaterial(slot.materialId);
    const comp = slot.mode === 'custom' && slot.composition.length > 0
      ? slot.composition
      : mat.composition || [];
    return { mat, comp, density: slot.density };
  };

  const data = useMemo(() => {
    const { mat: mA, comp: cA, density: dA } = resolveSlot(slotA);
    const { mat: mB, comp: cB, density: dB } = resolveSlot(slotB);
    const muA = calculateMu(mA, energy, dA, cA);
    const muB = calculateMu(mB, energy, dB, cB);

    const maxX = Math.min(30, Math.max(calculateHVL(muA), calculateHVL(muB)) * 8 || 15);
    const step = maxX / 80;
    const arr = [];
    for (let x = 0; x <= maxX; x += step) {
      arr.push({
        x: Number(x.toFixed(3)),
        valA: calculateIntensity(intensity, muA, x),
        valB: calculateIntensity(intensity, muB, x),
      });
    }
    return arr;
  }, [energy, intensity, slotA, slotB]);

  const { mat: mA, comp: cA, density: dA } = resolveSlot(slotA);
  const { mat: mB, comp: cB, density: dB } = resolveSlot(slotB);
  const muA = calculateMu(mA, energy, dA, cA);
  const muB = calculateMu(mB, energy, dB, cB);
  const hvlA = calculateHVL(muA);
  const hvlB = calculateHVL(muB);
  const tvlA = calculateTVL(muA);
  const tvlB = calculateTVL(muB);
  const mfpA = calculateMFP(muA);
  const mfpB = calculateMFP(muB);
  const zA = calculateEffectiveZ(cA);
  const zB = calculateEffectiveZ(cB);
  const macA = muA / dA;
  const macB = muB / dB;

  const nameA = slotA.mode === 'custom' && slotA.formulaString ? slotA.formulaString : mA.name;
  const nameB = slotB.mode === 'custom' && slotB.formulaString ? slotB.formulaString : mB.name;

  return (
    <div className="flex flex-col h-[calc(100vh-6rem)] gap-4 overflow-y-auto">

      {/* Top Config Bar */}
      <div className="glass-panel p-4 flex flex-wrap gap-4 items-center shrink-0">
        <div className="flex items-center gap-3">
          <ParamInput icon={<Zap size={14} className="text-[var(--secondary)]" />}
            label="Energy" value={energy} unit="keV"
            onChange={setEnergy} />
          <ParamInput icon={<Target size={14} className="text-[var(--primary)]" />}
            label="Intensity I₀" value={intensity} unit="pps"
            onChange={setIntensity} />
        </div>

        <div className="h-8 w-px bg-white/10 hidden md:block" />

        <div className="flex flex-1 items-start justify-center gap-4 flex-wrap">
          <MaterialSlot
            label="Material A" color="#00f2ff"
            slot={slotA} onChange={setSlotA}
          />
          <div className="p-2 bg-white/5 rounded-full mt-6">
            <span className="text-xs text-white/40 font-bold">VS</span>
          </div>
          <MaterialSlot
            label="Material B" color="#ff0055"
            slot={slotB} onChange={setSlotB}
          />
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-3 gap-4 min-h-0">

        {/* Chart */}
        <div className="glass-panel p-5 lg:col-span-2 flex flex-col min-h-[400px]">
          <div className="flex items-center gap-2 mb-4">
            <RefreshCcw size={16} className="text-white/40" />
            <h3 className="font-bold tracking-wide text-white text-sm">ATTENUATION COMPARISON</h3>
            <span className="ml-auto text-[10px] font-mono text-white/30">{energy} keV · {intensity} pps</span>
          </div>
          <div className="flex-1">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data} margin={{ top: 5, right: 10, left: 0, bottom: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                <XAxis dataKey="x" type="number" domain={['dataMin', 'dataMax']}
                  label={{ value: 'Thickness (cm)', position: 'insideBottom', offset: -14, fill: '#555', fontSize: 10 }}
                  tick={{ fill: '#555', fontSize: 9 }} tickFormatter={(v) => v.toFixed(1)} />
                <YAxis tick={{ fill: '#555', fontSize: 9 }} width={55}
                  label={{ value: 'Intensity', angle: -90, position: 'insideLeft', fill: '#555', fontSize: 10 }} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#0f0f13', borderRadius: '8px', border: '1px solid #333', fontSize: 11 }}
                  itemStyle={{ fontFamily: 'monospace' }}
                  labelFormatter={v => `x = ${Number(v).toFixed(2)} cm`}
                  formatter={(v: number) => [Math.round(v).toLocaleString(), 'Intensity']}
                />
                <Legend wrapperStyle={{ paddingTop: '16px', fontSize: 11 }} />
                <Line type="monotone" dataKey="valA" stroke="#00f2ff" name={nameA}
                  strokeWidth={2.5} dot={false} activeDot={{ r: 5 }} />
                <Line type="monotone" dataKey="valB" stroke="#ff0055" name={nameB}
                  strokeWidth={2.5} dot={false} activeDot={{ r: 5 }} />
                {isFinite(hvlA) && hvlA < 25 && (
                  <ReferenceLine x={hvlA.toFixed(2)} stroke="#00f2ff40" strokeDasharray="3 6"
                    label={{ value: 'HVL-A', fill: '#00f2ff80', fontSize: 8, position: 'top' }} />
                )}
                {isFinite(hvlB) && hvlB < 25 && (
                  <ReferenceLine x={hvlB.toFixed(2)} stroke="#ff005540" strokeDasharray="3 6"
                    label={{ value: 'HVL-B', fill: '#ff005580', fontSize: 8, position: 'top' }} />
                )}
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Analysis Panel */}
        <div className="glass-panel p-5 flex flex-col gap-4">
          <div className="flex items-center gap-2 mb-1">
            <Gauge size={16} className="text-white/40" />
            <h3 className="text-sm font-bold tracking-widest uppercase text-white/40">Analysis</h3>
          </div>

          <div className="space-y-4">
            <CompRow label="μ (Linear Atten.)" vA={muA.toFixed(4)} vB={muB.toFixed(4)} unit="cm⁻¹" />
            <CompRow label="μ/ρ (MAC)" vA={macA.toFixed(4)} vB={macB.toFixed(4)} unit="cm²/g" />
            <CompRow label="HVL" vA={fmt(hvlA, 3)} vB={fmt(hvlB, 3)} unit="cm" />
            <CompRow label="TVL" vA={fmt(tvlA, 3)} vB={fmt(tvlB, 3)} unit="cm" />
            <CompRow label="MFP" vA={fmt(mfpA, 4)} vB={fmt(mfpB, 4)} unit="cm" />
            {(zA > 0 || zB > 0) && (
              <CompRow label="Zeff" vA={zA > 0 ? zA.toFixed(2) : '—'} vB={zB > 0 ? zB.toFixed(2) : '—'} unit="" />
            )}

            <div className="w-full h-px bg-white/10" />

            {/* Verdict */}
            <div className="p-3 bg-black/30 rounded-lg border border-white/10 text-sm">
              <p className="text-[10px] font-bold text-white/40 uppercase mb-2">Verdict</p>
              {isFinite(hvlA) && isFinite(hvlB) ? (
                <p className="text-white/70 leading-relaxed text-xs">
                  <span className={`font-bold ${hvlA < hvlB ? 'text-[#00f2ff]' : 'text-[#ff0055]'}`}>
                    {hvlA < hvlB ? nameA : nameB}
                  </span>{' '}
                  is more efficient. Its HVL is{' '}
                  <span className="font-mono text-white">{Math.abs(hvlA - hvlB).toFixed(3)} cm</span>{' '}
                  shorter — requires less material to halve radiation intensity.
                </p>
              ) : (
                <p className="text-white/40 text-xs">Add valid materials to compare.</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

// ─── Sub-components ───────────────────────────────────────────────────────────

function fmt(v: number, dec: number): string {
  return isFinite(v) ? v.toFixed(dec) : '∞';
}

const ParamInput = ({ icon, label, value, unit, onChange }: any) => (
  <div className="flex items-center gap-2 px-3 py-2 bg-black/30 rounded border border-white/10">
    {icon}
    <div className="flex flex-col">
      <label className="text-[9px] text-white/40 font-bold uppercase">{label}</label>
      <input
        type="number"
        className="bg-transparent text-sm font-mono font-bold text-white w-20 focus:outline-none"
        value={value}
        onChange={e => onChange(Number(e.target.value))}
      />
    </div>
    <span className="text-xs text-white/30">{unit}</span>
  </div>
);

const MaterialSlot = ({
  label, color, slot, onChange,
}: {
  label: string; color: string;
  slot: SlotState; onChange: (s: SlotState) => void;
}) => {
  const [showFormula, setShowFormula] = useState(slot.mode === 'custom');

  const handlePreset = (matId: string) => {
    const mat = getMaterial(matId);
    onChange({ ...slot, mode: 'preset', materialId: matId, density: mat.density, composition: [] });
  };

  const handleFormula = (input: string) => {
    if (!input.trim()) {
      onChange({ ...slot, mode: 'custom', formulaString: '', composition: [] });
      return;
    }
    const res = parseFormula(input);
    if (!res.error) {
      onChange({ ...slot, mode: 'custom', materialId: 'custom', formulaString: input, composition: res.composition });
    } else {
      onChange({ ...slot, mode: 'custom', formulaString: input, composition: [] });
    }
  };

  return (
    <div className="flex flex-col gap-2 min-w-[180px]">
      <label className="text-[10px] font-bold uppercase tracking-wider" style={{ color }}>
        {label}
      </label>

      <div className="flex gap-1">
        <button
          onClick={() => { setShowFormula(false); onChange({ ...slot, mode: 'preset' }); }}
          className={`text-[9px] px-2 py-1 rounded border transition-all ${
            !showFormula ? 'border-white/30 text-white bg-white/10' : 'border-white/10 text-white/40 hover:text-white'}`}
        >Preset</button>
        <button
          onClick={() => { setShowFormula(true); onChange({ ...slot, mode: 'custom', materialId: 'custom' }); }}
          className={`text-[9px] px-2 py-1 rounded border transition-all flex items-center gap-1 ${
            showFormula ? 'border-white/30 text-white bg-white/10' : 'border-white/10 text-white/40 hover:text-white'}`}
        ><FlaskConical size={8} />Formula</button>
      </div>

      {!showFormula ? (
        <select
          value={slot.materialId}
          onChange={e => handlePreset(e.target.value)}
          className="bg-black/40 border border-white/10 text-white py-2 px-3 rounded text-xs hover:border-white/30 outline-none w-full"
          style={{ borderColor: `${color}40` }}
        >
          {MATERIALS.filter(m => m.id !== 'custom').map(m => (
            <option key={m.id} value={m.id}>{m.name}</option>
          ))}
        </select>
      ) : (
        <div className="relative">
          <input
            type="text"
            placeholder="e.g. 50PbO+50SiO2"
            className="w-full bg-black/40 border border-white/10 text-white py-2 px-3 rounded text-xs font-mono focus:outline-none focus:border-white/30"
            style={{ borderColor: `${color}40` }}
            value={slot.formulaString}
            onChange={e => handleFormula(e.target.value)}
          />
          {slot.formulaString && (
            <button
              onClick={() => handleFormula('')}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-white/30 hover:text-white"
            >
              <X size={10} />
            </button>
          )}
        </div>
      )}

      {/* Density override for custom */}
      {showFormula && (
        <div className="flex items-center gap-2">
          <label className="text-[9px] text-white/30 uppercase">ρ</label>
          <input
            type="number"
            min={0.1} max={22} step={0.1}
            className="w-16 bg-black/30 border border-white/10 text-white text-xs font-mono px-2 py-1 rounded focus:outline-none"
            value={slot.density}
            onChange={e => onChange({ ...slot, density: Number(e.target.value) })}
          />
          <span className="text-[9px] text-white/25">g/cm³</span>
        </div>
      )}
    </div>
  );
};

const CompRow = ({ label, vA, vB, unit }: { label: string; vA: string; vB: string; unit: string }) => (
  <div>
    <span className="text-[9px] text-white/40 block mb-1 uppercase tracking-wider">{label}</span>
    <div className="flex justify-between items-center gap-2">
      <div className="flex-1 text-center py-1.5 rounded bg-white/5 border border-[#00f2ff20]">
        <div className="text-base font-mono font-bold text-[#00f2ff]">{vA}</div>
        {unit && <div className="text-[8px] text-white/25">{unit}</div>}
      </div>
      <span className="text-white/20 font-mono text-[10px]">vs</span>
      <div className="flex-1 text-center py-1.5 rounded bg-white/5 border border-[#ff005520]">
        <div className="text-base font-mono font-bold text-[#ff0055]">{vB}</div>
        {unit && <div className="text-[8px] text-white/25">{unit}</div>}
      </div>
    </div>
  </div>
);
