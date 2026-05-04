import React from 'react';
import { Atom, Activity, Layers, Info } from 'lucide-react';

interface LayoutProps {
  children: React.ReactNode;
  currentView: 'home' | 'lab' | 'compare';
  onNavigate: (view: 'home' | 'lab' | 'compare') => void;
}

export const Layout: React.FC<LayoutProps> = ({ children, currentView, onNavigate }) => {
  return (
    <div className="min-h-screen flex flex-col"> 
      {/* Navbar */}
      <nav className="border-b border-[var(--glass-border)] bg-[var(--bg-dark)]/80 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2 cursor-pointer" onClick={() => onNavigate('home')}>
            <Atom className="text-[var(--primary)]" size={32} />
            <span className="font-bold text-xl tracking-wider text-white">SHIELD<span className="text-[var(--primary)]">SIM</span></span>
          </div>

          <div className="flex items-center gap-8">
            <NavButton 
              active={currentView === 'home'} 
              onClick={() => onNavigate('home')} 
              icon={<Info size={18} />} 
              label="Theory" 
            />
            <NavButton 
              active={currentView === 'lab'} 
              onClick={() => onNavigate('lab')} 
              icon={<Activity size={18} />} 
              label="Simulation Lab" 
            />
            <NavButton 
              active={currentView === 'compare'} 
              onClick={() => onNavigate('compare')} 
              icon={<Layers size={18} />} 
              label="Comparison" 
            />
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl mx-auto w-full p-6 animate-in fade-in duration-500">
        {children}
      </main>

      {/* Footer */}
      <footer className="border-t border-[var(--glass-border)] py-8 mt-auto text-center text-[var(--text-muted)] text-sm">
        <p>© 2026 Advanced Nuclear Shielding Simulator. Physics Graduation Project.</p>
        <p className="mt-2 opacity-50">Powered by React & TypeScript Physics Engine</p>
      </footer>
    </div>
  );
};

const NavButton = ({ active, onClick, icon, label }: { active: boolean; onClick: () => void; icon: React.ReactNode; label: string }) => (
  <button 
    onClick={onClick}
    className={`flex items-center gap-2 transition-colors ${active ? 'text-[var(--primary)] font-medium' : 'text-[var(--text-muted)] hover:text-white'}`}
  >
    {icon}
    <span>{label}</span>
  </button>
);
