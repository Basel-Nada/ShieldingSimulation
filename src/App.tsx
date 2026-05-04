import { useState } from 'react';
import { Layout } from './components/Layout';
import { Home } from './pages/Home';
import { SimulationLab } from './pages/SimulationLab';
import { Comparison } from './pages/Comparison';

function App() {
  const [currentView, setCurrentView] = useState<'home' | 'lab' | 'compare'>('home');

  return (
    <Layout currentView={currentView} onNavigate={setCurrentView}>
      {currentView === 'home' && <Home onStart={() => setCurrentView('lab')} />}
      {currentView === 'lab' && <SimulationLab />}
      {currentView === 'compare' && <Comparison />}
    </Layout>
  );
}

export default App;
