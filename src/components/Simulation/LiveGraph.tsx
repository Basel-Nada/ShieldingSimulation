import React, { useMemo } from 'react';
import { XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine, Area, AreaChart } from 'recharts';
import { calculateMu, calculateIntensity, calculateHVL, getMaterial } from '../../physics/engine';
import type { SimulationState } from '../../physics/types';

export const LiveGraph: React.FC<{ state: SimulationState }> = ({ state }) => {
  const { mu, data, hvl } = useMemo(() => {
    const material = getMaterial(state.materialId);

    const mu = calculateMu(
      material, state.energy, state.densityOverride,
      state.customComposition
    );
    const hvl = calculateHVL(mu);

    const maxX = Math.min(20, Math.max(state.thickness * 3, hvl * 6, 2));
    const step = maxX / 60;
    const pts = [];
    for (let x = 0; x <= maxX; x += step) {
      pts.push({
        x: Number(x.toFixed(3)),
        intensity: calculateIntensity(state.intensity, mu, x),
      });
    }

    return { mu, data: pts, hvl };
  }, [state]);

  const currentI = calculateIntensity(
    state.intensity, mu, state.thickness
  );

  return (
    <div className="glass-panel p-5 h-full flex flex-col">
      <div className="flex items-center justify-between gap-3 text-white mb-3">
        <div className="flex items-center gap-2">
          <span>📈</span>
          <h3 className="font-bold tracking-wide text-sm">ATTENUATION CURVE</h3>
        </div>
        <div className="flex gap-3 text-[10px] font-mono text-white/40">
          <span>μ = <span className="text-[var(--primary)]">{mu.toFixed(4)}</span> cm⁻¹</span>
          {isFinite(hvl) && <span>HVL = <span className="text-yellow-400">{hvl.toFixed(3)}</span> cm</span>}
        </div>
      </div>

      <div className="flex-1 min-h-[180px]">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 5, right: 10, left: 0, bottom: 20 }}>
            <defs>
              <linearGradient id="colorI" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%"  stopColor="#00f2ff" stopOpacity={0.35} />
                <stop offset="95%" stopColor="#00f2ff" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
            <XAxis
              dataKey="x"
              type="number"
              domain={['dataMin', 'dataMax']}
              label={{ value: 'Thickness (cm)', position: 'insideBottom', offset: -14, fill: '#555', fontSize: 10 }}
              tick={{ fill: '#555', fontSize: 9 }}
              tickFormatter={(v) => v.toFixed(1)}
            />
            <YAxis
              tick={{ fill: '#555', fontSize: 9 }}
              label={{ value: 'I (pps)', angle: -90, position: 'insideLeft', fill: '#555', fontSize: 10 }}
              width={55}
            />
            <Tooltip
              contentStyle={{ backgroundColor: '#10101a', border: '1px solid #333', borderRadius: '8px', fontSize: 11 }}
              itemStyle={{ color: '#00f2ff', fontFamily: 'monospace' }}
              labelFormatter={v => `x = ${Number(v).toFixed(2)} cm`}
              formatter={(v: number) => [Math.round(v).toLocaleString(), 'Intensity']}
            />
            <Area
              type="monotone"
              dataKey="intensity"
              stroke="#00f2ff"
              fillOpacity={1}
              fill="url(#colorI)"
              strokeWidth={2}
              dot={false}
            />
            {/* Current thickness marker */}
            <ReferenceLine
              x={state.thickness.toFixed(2)}
              stroke="#ff0055"
              strokeDasharray="4 4"
              label={{ value: `x=${state.thickness}cm`, fill: '#ff0055', fontSize: 9, position: 'top' }}
            />
            <ReferenceLine
              y={Math.round(currentI)}
              stroke="#ff005560"
              strokeDasharray="4 4"
            />
            {/* HVL marker */}
            {isFinite(hvl) && hvl < 20 && (
              <ReferenceLine
                x={hvl.toFixed(2)}
                stroke="#facc1580"
                strokeDasharray="3 6"
                label={{ value: 'HVL', fill: '#facc15', fontSize: 9, position: 'top' }}
              />
            )}
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};
