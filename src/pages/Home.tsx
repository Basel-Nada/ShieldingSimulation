import React from 'react';
import { MathFormula } from '../components/MathFormula';
import { Activity, ChevronRight, Zap, Target, Layers, ArrowRight } from 'lucide-react';

export const Home: React.FC<{ onStart: () => void }> = ({ onStart }) => {
  return (
    <div className="pb-20 overflow-hidden">
      {/* Hero Section */}
      <section className="relative min-h-[80vh] flex flex-col items-center justify-center text-center px-4">
        {/* Background Glows */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-[var(--primary)] rounded-full blur-[150px] opacity-[0.08] pointer-events-none" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[400px] h-[400px] bg-[var(--secondary)] rounded-full blur-[120px] opacity-[0.05] pointer-events-none" />

        <div className="relative z-10 max-w-4xl space-y-8 animate-in">
             <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-[var(--glass-border)] bg-[var(--glass-bg)] backdrop-blur text-xs font-mono text-[var(--primary)] mb-4">
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[var(--primary)] opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-[var(--primary)]"></span>
                </span>
                PHYSICS GRADUATION PROJECT 2026
            </div>

            <h1 className="text-6xl md:text-8xl font-black tracking-tighter leading-[0.9]">
                SHIELD<span className="text-transparent bg-clip-text bg-gradient-to-r from-[var(--primary)] to-[var(--secondary)]">SIM</span>
            </h1>
            
            <p className="text-xl md:text-2xl text-[var(--text-muted)] max-w-2xl mx-auto font-light leading-relaxed">
                Advanced computational modeling of <span className="text-white font-medium">ionizing radiation</span> interaction with matter.
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-4">
                <button 
                    onClick={onStart} 
                    className="group bg-white text-black px-8 py-4 rounded-lg font-bold text-lg flex items-center gap-2 hover:bg-[var(--primary)] transition-all shadow-[0_0_30px_-10px_rgba(255,255,255,0.3)]"
                >
                    <Target size={20} />
                    Launch Simulation
                    <ArrowRight size={20} className="group-hover:translate-x-1 transition-transform" />
                </button>
                 <button className="px-8 py-4 rounded-lg font-bold text-lg flex items-center gap-2 border border-white/10 hover:bg-white/5 transition-colors text-white">
                    <Activity size={20} />
                    View Theory
                </button>
            </div>
        </div>
      </section>

      {/* Features Grid */}
      <section className="max-w-7xl mx-auto px-6 py-20 relative z-10">
        <h2 className="text-sm font-bold text-[var(--text-muted)] tracking-widest uppercase mb-8 text-center">Core Capabilities</h2>
        
        <div className="grid md:grid-cols-3 gap-6">
            <FeatureCard 
                icon={<Zap size={32} className="text-[var(--primary)]" />}
                title="Multi-Particle Physics"
                desc="Simulates Alpha, Beta, and Gamma radiation behavior including specific energy loss and scattering models."
            />
            <FeatureCard 
                icon={<Layers size={32} className="text-[var(--secondary)]" />}
                title="Material Database"
                desc="Accurate density and attenuation coefficients for Lead, Concrete, and various industrial Glass types."
            />
             <FeatureCard 
                icon={<Activity size={32} className="text-[var(--success)]" />}
                title="Real-Time Telemetry"
                desc="Live calculation of Transmitted Intensity, HVL, and Absorption Efficiency based on interactive parameters."
            />
        </div>
      </section>

      {/* Theory / Math Section */}
      <section className="max-w-5xl mx-auto px-6 py-20">
         <div className="glass-panel p-10 md:p-16 relative overflow-hidden border-[var(--glass-highlight)]">
            {/* Decoration */}
            <div className="absolute -top-20 -right-20 w-64 h-64 bg-[var(--primary)] blur-[100px] opacity-10" />
            
            <div className="grid md:grid-cols-2 gap-12 items-center relative z-10">
                <div className="space-y-6">
                    <h2 className="text-3xl font-bold text-white">Governing Physics</h2>
                    <p className="text-[var(--text-muted)] leading-relaxed">
                        The simulation engine is powered by the **Beer-Lambert Law** for linear attenuation. 
                        It calculates the survival probability of each photon/particle as it traverses the shielding medium.
                    </p>
                    <ul className="space-y-3 text-sm text-[var(--text-muted)]">
                        <li className="flex items-center gap-3">
                            <ChevronRight size={16} className="text-[var(--primary)]" />
                            <span>Energy-dependent Mass Attenuation Coefficients</span>
                        </li>
                        <li className="flex items-center gap-3">
                            <ChevronRight size={16} className="text-[var(--primary)]" />
                            <span>Stochastic interaction modeling (Monte Carlo lite)</span>
                        </li>
                    </ul>
                </div>

                <div className="bg-black/30 p-8 rounded-xl border border-white/5 backdrop-blur-sm flex flex-col items-center justify-center space-y-6">
                    <div className="scale-125 origin-center">
                        <MathFormula formula="I(x) = I_0 e^{-\mu x}" block />
                    </div>
                    <div className="w-full h-px bg-white/10" />
                    <div className="scale-110 origin-center text-[var(--text-muted)]">
                        <MathFormula formula="\mu = \left(\frac{\mu}{\rho}\right)_{E} \cdot \rho_{mat}" block />
                    </div>
                </div>
            </div>
         </div>
      </section>
    </div>
  );
};

const FeatureCard = ({ icon, title, desc }: any) => (
    <div className="group p-8 rounded-2xl bg-[var(--bg-panel)] border border-[var(--glass-border)] hover:border-[var(--primary-dim)] transition-all hover:-translate-y-1 hover:shadow-2xl hover:shadow-[var(--primary-dim)]">
        <div className="mb-6 bg-black/50 w-16 h-16 rounded-xl flex items-center justify-center border border-white/5 group-hover:border-[var(--primary)] transition-colors">
            {icon}
        </div>
        <h3 className="text-xl font-bold text-white mb-3 group-hover:text-[var(--primary)] transition-colors">{title}</h3>
        <p className="text-[var(--text-muted)] leading-relaxed text-sm">
            {desc}
        </p>
    </div>
);
