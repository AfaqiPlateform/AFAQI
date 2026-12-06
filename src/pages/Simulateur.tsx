import {readHistory,saveHistory} from '../lib/history';
import {useAuth} from '../contexts/AuthContext';
import { useState } from 'react';
import { Calculator, TrendingUp } from 'lucide-react';
import SimulatorCard from '../components/SimulatorCard';
import ResultsDisplay from '../components/ResultsDisplay';
import ScenarioHistory from '../components/ScenarioHistory';
import SchoolRecommendations from '../components/SchoolRecommendations';
import FloatingToast from '../components/FloatingToast';

interface BacNotes {
  regional: number | null;
  controleContinue: number | null;
  national: number | null;
  moyenne: number | null;
}

interface Scenario {
  id: string;
  date: Date;
  inputs: BacNotes;
  result: number;
  type: 'reverse';
}

const Simulateur = () => { const {user}=useAuth(); const id=user?.id || "guest"; return <CalculatorPage key={id} storageKey={"afaqi.scenarios.v1."+id}/> };
function CalculatorPage({storageKey}:{storageKey:string}) {
  const [notes, setNotes] = useState<BacNotes>({
    regional: null,
    controleContinue: null,
    national: null,
    moyenne: null
  });
  
  const [scenarios, setScenarios] = useState<Scenario[]>(()=>{try{return readHistory(storageKey)}catch{return []}});
  function persist(change:(rows:Scenario[])=>Scenario[]){try{setScenarios(saveHistory(storageKey,change))}catch{setToast({message:"Historique indisponible sur cet appareil",type:"error",show:true,position:{x:25,y:80}})}}
  const [activeTab, setActiveTab] = useState<'simulator' | 'history'>('simulator');
  const [toast, setToast] = useState<{
    message: string;
    type: 'success' | 'error' | 'warning' | 'info';
    show: boolean;
    position: { x: number; y: number };
  }>({
    message: '',
    type: 'success',
    show: false,
    position: { x: 0, y: 0 }
  });

  // Calcul inverse pour obtenir la note nécessaire
  const calculateRequired = (target: number, regional?: number, controle?: number): { 
    national?: number, 
    regional?: number, 
    controle?: number 
  } => {
    if (regional !== undefined && controle !== undefined) {
      const required = (target - (regional * 0.25 + controle * 0.25)) / 0.5;
      return { national: Math.round(required * 100) / 100 };
    }
    return {};
  };

  // Plus besoin de calcul automatique car nous sommes en mode reverse uniquement

  const handleSaveScenario = () => {
    if (notes.moyenne !== null) {
      const scenario: Scenario = {
        id: Date.now().toString(),
        date: new Date(),
        inputs: { ...notes },
        result: notes.moyenne,
        type: 'reverse'
      };
      persist(prev => [scenario, ...prev].slice(0, 10)); // Garder les 10 derniers
      
      // This will be handled by the button click handler
    } else {
      // Show error notification if no moyenne is set
      setToast({
        message: 'Veuillez d\'abord entrer une moyenne souhaitée',
        type: 'error',
        show: true,
        position: { x: 0, y: 0 }
      });
    }
  };

  const closeToast = () => {
    setToast(prev => ({ ...prev, show: false }));
  };

  const handleSaveButtonClick = (buttonRect: DOMRect) => {
    // Position the toast near the button
    const toastX = buttonRect.left + buttonRect.width / 2 - 100; // Center horizontally relative to button
    const toastY = buttonRect.top - 60; // Position above the button
    
    setToast({
      message: 'Scénario sauvegardé avec succès !',
      type: 'success',
      show: true,
      position: { x: toastX, y: toastY }
    });
  };

  const handleDeleteScenario = (id: string) => {
    persist(prev => prev.filter(scenario => scenario.id !== id));
  };

  const resetCalculator = () => {
    setNotes({
      regional: null,
      controleContinue: null,
      national: null,
      moyenne: null
    });
  };

  return (
    <div className="flex-1 overflow-y-auto">
      {/* Toast Notification */}
      <FloatingToast
        message={toast.message}
        type={toast.type}
        show={toast.show}
        onClose={closeToast}
        position={toast.position}
      />
      
      <div className="p-4 lg:p-6">
        <div className="max-w-7xl mx-auto">
          {/* Navigation Tabs */}
          <div className="flex items-center gap-3 mb-6">
            <div className="bg-white rounded-lg p-1 shadow-sm border border-gray-200 inline-flex">
              <button
                onClick={() => setActiveTab('simulator')}
                className={`px-4 py-2 rounded-md text-sm font-medium transition-all ${
                  activeTab === 'simulator'
                    ? 'bg-[#004235] text-white shadow-sm'
                    : 'text-gray-600 hover:text-[#004235]'
                }`}
              >
                <Calculator className="w-4 h-4 inline mr-2" />
                Simulateur
              </button>
              <button
                onClick={() => setActiveTab('history')}
                className={`px-4 py-2 rounded-md text-sm font-medium transition-all ${
                  activeTab === 'history'
                    ? 'bg-[#004235] text-white shadow-sm'
                    : 'text-gray-600 hover:text-[#004235]'
                }`}
              >
                <TrendingUp className="w-4 h-4 inline mr-2" />
                Historique
              </button>
            </div>
          </div>

        {activeTab === 'simulator' ? (
          <>
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
              {/* Column 1: Input Values */}
              <div className="w-full">
                <SimulatorCard
                  notes={notes}
                  onNotesChange={setNotes}
                  onReset={resetCalculator}
                  onSave={handleSaveScenario}
                  onSaveButtonClick={handleSaveButtonClick}
                />
              </div>

              {/* Column 2: Results */}
              <div className="w-full">
                <ResultsDisplay
                  notes={notes}
                />
              </div>

              {/* Column 3: School Recommendations */}
              <div className="w-full">
                <SchoolRecommendations
                  notes={notes}
                />
              </div>
            </div>

            {/* Comment ça marche */}
            <div className="mt-6 p-4 bg-white rounded-xl border border-gray-200">
              <h3 className="text-sm font-semibold text-gray-700 mb-3">
                Comment ça marche ?
              </h3>
              <div className="bg-gray-50 rounded-lg px-4 py-3">
                <p className="text-gray-600 text-sm">
                  Moyenne = Régional × 25% + Contrôle × 25% + National × 50%
                </p>
              </div>
            </div>
          </>
        ) : (
          <ScenarioHistory scenarios={scenarios} onLoadScenario={s=>{setNotes(s);setActiveTab("simulator")}} onDeleteScenario={handleDeleteScenario} />
        )}
        </div>
      </div>
    </div>
  );
};

export default Simulateur;