import React, { useState, useCallback } from 'react';
import { FlaskConical, ChevronDown, ChevronUp, X, CheckCircle, AlertCircle } from 'lucide-react';
import { parseFormula } from '../../physics/formulaParser';
import type { ElementFraction } from '../../physics/types';

interface ChemicalFormulaInputProps {
  formulaString: string;
  onFormulaChange: (formula: string, composition: ElementFraction[], error?: string) => void;
}

const PRESETS = [
  { label: 'Ordinary Glass', formula: '70SiO2+15Na2O+10CaO+5Al2O3' },
  { label: 'Borosilicate', formula: '80SiO2+13B2O3+4Na2O+2Al2O3+1K2O' },
  { label: 'Lead Glass', formula: '50PbO+40SiO2+10Na2O' },
  { label: 'Barium Glass', formula: '25BaO+15B2O3+60SiO2' },
  { label: 'Bismuth Glass', formula: '50Bi2O3+30B2O3+20SiO2' },
  { label: 'Pure Lead', formula: 'Pb' },
  { label: 'Pure SiO₂', formula: 'SiO2' },
  { label: 'BaSrLa Glass', formula: '20BaO+10SrO+5La2O3+65B2O3' },
];

// Color palette for elements
const ELEMENT_COLORS: Record<string, string> = {
  O: '#60a5fa', Si: '#a78bfa', Pb: '#6b7280', Ba: '#34d399', Bi: '#f472b6',
  B: '#fb923c', Na: '#facc15', Ca: '#f87171', Al: '#818cf8', Sr: '#22d3ee',
  La: '#86efac', Gd: '#fca5a5', Zn: '#c4b5fd', Fe: '#fbbf24', Ti: '#93c5fd',
  K: '#a3e635', Mg: '#67e8f9', H: '#e2e8f0', C: '#94a3b8', P: '#fd8b7e',
};

export const ChemicalFormulaInput: React.FC<ChemicalFormulaInputProps> = ({
  formulaString,
  onFormulaChange,
}) => {
  const [showPresets, setShowPresets] = useState(false);
  const [inputValue, setInputValue] = useState(formulaString || '');

  const handleInputChange = useCallback(
    (value: string) => {
      setInputValue(value);
      if (!value.trim()) {
        onFormulaChange('', [], undefined);
        return;
      }
      const result = parseFormula(value);
      if (result.error) {
        onFormulaChange(value, [], result.error);
      } else {
        onFormulaChange(value, result.composition, undefined);
      }
    },
    [onFormulaChange]
  );

  const handlePreset = (formula: string) => {
    setInputValue(formula);
    handleInputChange(formula);
    setShowPresets(false);
  };

  const parseResult = inputValue.trim() ? parseFormula(inputValue) : null;
  const hasError = !!parseResult?.error;
  const hasComposition = parseResult && !parseResult.error && parseResult.composition.length > 0;

  return (
    <div className="space-y-3">
      {/* Header */}
      <div className="flex items-center gap-2 text-[var(--success)] font-bold text-xs tracking-wider uppercase">
        <FlaskConical size={14} />
        Chemical Formula
      </div>

      {/* Input field */}
      <div className="relative">
        <div
          className={`flex items-center gap-2 rounded-lg border transition-all px-3 py-2 bg-black/40
            ${hasError
              ? 'border-[var(--accent)] ring-1 ring-[var(--accent)]/30'
              : hasComposition
                ? 'border-[var(--success)] ring-1 ring-[var(--success)]/20'
                : 'border-white/10 focus-within:border-[var(--primary)]'
            }`}
        >
          <input
            id="chemical-formula-input"
            type="text"
            className="flex-1 bg-transparent text-sm font-mono text-white focus:outline-none placeholder:text-white/25"
            placeholder="e.g. 50PbO+40SiO2+10Na2O"
            value={inputValue}
            onChange={e => handleInputChange(e.target.value)}
            spellCheck={false}
          />
          {inputValue && (
            <button
              onClick={() => handleInputChange('')}
              className="text-white/30 hover:text-white transition-colors"
            >
              <X size={12} />
            </button>
          )}
          {hasComposition && <CheckCircle size={14} className="text-[var(--success)] shrink-0" />}
          {hasError && <AlertCircle size={14} className="text-[var(--accent)] shrink-0" />}
        </div>

        {/* Error message */}
        {hasError && (
          <p className="text-[10px] text-[var(--accent)] mt-1 px-1">
            ⚠ {parseResult?.error}
          </p>
        )}

        {/* Format hint */}
        {!inputValue && (
          <p className="text-[10px] text-white/25 mt-1 px-1">
            Format: <span className="font-mono">molCoeff·Formula+…</span> e.g. <span className="font-mono">20CaO+80SiO2</span>
          </p>
        )}
      </div>

      {/* Presets */}
      <div>
        <button
          onClick={() => setShowPresets(v => !v)}
          className="flex items-center gap-1 text-[10px] text-[var(--text-muted)] hover:text-white transition-colors uppercase tracking-wider"
        >
          {showPresets ? <ChevronUp size={10} /> : <ChevronDown size={10} />}
          Quick Presets
        </button>

        {showPresets && (
          <div className="grid grid-cols-2 gap-1.5 mt-2">
            {PRESETS.map(p => (
              <button
                key={p.formula}
                onClick={() => handlePreset(p.formula)}
                className="text-left px-2 py-1.5 rounded bg-white/5 border border-white/10 hover:border-[var(--primary)]/50 hover:bg-[var(--primary-dim)] text-[10px] text-white/70 hover:text-white transition-all"
              >
                {p.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Parsed element breakdown */}
      {hasComposition && parseResult && (
        <div className="space-y-2">
          <p className="text-[10px] text-white/40 uppercase tracking-wider">
            Composition (weight %)
          </p>
          <div className="space-y-1.5">
            {parseResult.composition.map(el => {
              const pct = (el.weightFraction * 100).toFixed(2);
              const color = ELEMENT_COLORS[el.symbol] || '#94a3b8';
              return (
                <div key={el.symbol} className="flex items-center gap-2">
                  <span
                    className="text-[10px] font-bold font-mono w-6 text-center rounded px-0.5"
                    style={{ color, backgroundColor: `${color}20` }}
                  >
                    {el.symbol}
                  </span>
                  <div className="flex-1 h-1.5 bg-white/5 rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{
                        width: `${el.weightFraction * 100}%`,
                        backgroundColor: color,
                        boxShadow: `0 0 6px ${color}80`,
                      }}
                    />
                  </div>
                  <span className="text-[10px] font-mono text-white/50 w-12 text-right">
                    {pct}%
                  </span>
                  <span className="text-[9px] text-white/25 w-7">Z={el.atomicNumber}</span>
                </div>
              );
            })}
          </div>
          <div className="flex justify-between text-[10px] text-white/35 pt-1 border-t border-white/5">
            <span>Zeff = <span className="font-mono text-white/60">{parseResult.effectiveZ.toFixed(2)}</span></span>
            <span>M = <span className="font-mono text-white/60">{parseResult.molarMass.toFixed(2)}</span> g/mol</span>
          </div>
        </div>
      )}
    </div>
  );
};
