import React, { useState } from 'react';
import { ControlPanel } from '../components/Simulation/ControlPanel';
import { ParticleCanvas } from '../components/Simulation/ParticleCanvas';
import { NumericalOutput } from '../components/Simulation/NumericalOutput';
import { LiveGraph } from '../components/Simulation/LiveGraph';
import type { SimulationState } from '../physics/types';

const DEFAULT_STATE: SimulationState = {
  radiationType: 'gamma',
  energy: 662,         // Cs-137
  intensity: 10000,
  materialId: 'lead',
  thickness: 1.0,
  densityOverride: undefined,
  customComposition: undefined,
  formulaString: undefined,
  formulaError: undefined,
};

export const SimulationLab: React.FC = () => {
  const [state, setState] = useState<SimulationState>(DEFAULT_STATE);

  const handleStateChange = (updates: Partial<SimulationState>) => {
    setState(prev => ({ ...prev, ...updates }));
  };

  return (
    <div className="flex flex-col lg:flex-row h-[calc(100vh-5rem)] overflow-hidden gap-0">
      {/* Sidebar Controls */}
      <div className="w-full lg:w-[22rem] flex-shrink-0 bg-black/20 overflow-y-auto border-r border-[var(--glass-border)] z-10">
        <ControlPanel state={state} onChange={handleStateChange} />
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0 bg-black/10 overflow-hidden">
        {/* Simulation Canvas */}
        <div className="flex-[3] relative min-h-[280px] p-3">
          <div className="absolute inset-3">
            <ParticleCanvas state={state} />
          </div>
        </div>

        {/* Dashboard Stats & Graphs */}
        <div className="flex-[2] min-h-[240px] border-t border-[var(--glass-border)] bg-black/20 p-3 grid grid-cols-1 lg:grid-cols-2 gap-3 overflow-y-auto">
          <div className="min-h-[200px]">
            <NumericalOutput state={state} />
          </div>
          <div className="min-h-[200px]">
            <LiveGraph state={state} />
          </div>
        </div>
      </div>
    </div>
  );
};
