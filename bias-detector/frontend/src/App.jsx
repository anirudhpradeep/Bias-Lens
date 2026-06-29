import React, { useState } from 'react';
import Upload from './pages/Upload';
import Configure from './pages/Configure';
import Results from './pages/Results';

function App() {
  const [currentStep, setCurrentStep] = useState(1);
  const [uploadData, setUploadData] = useState(null);
  const [analysisResults, setAnalysisResults] = useState(null);
  
  const [targetCol, setTargetCol] = useState('');
  const [sensitiveCols, setSensitiveCols] = useState([]);

  const steps = [
    { id: 1, name: 'Upload' },
    { id: 2, name: 'Configure' },
    { id: 3, name: 'Results' }
  ];

  const handleStepClick = (stepId) => {
    if (stepId === 1) setCurrentStep(1);
    if (stepId === 2 && uploadData) setCurrentStep(2);
    if (stepId === 3 && analysisResults) setCurrentStep(3);
  };
  
  const handleReset = () => {
    setUploadData(null);
    setAnalysisResults(null);
    setTargetCol('');
    setSensitiveCols([]);
    setCurrentStep(1);
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 font-sans text-slate-800">
      {/* Top Navbar */}
      <header className="w-full bg-blue-900 text-white shadow-md z-20 sticky top-0">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <svg className="w-8 h-8 text-blue-300" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"></path><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"></path></svg>
            <h1 className="text-xl font-bold tracking-tight">BiasLens <span className="hidden sm:inline font-normal text-blue-200">— Financial Dataset Auditor</span></h1>
          </div>
          
          {/* Desktop Steps */}
          <nav className="hidden md:flex space-x-8">
            {steps.map((step) => {
              let isLocked = false;
              if (step.id === 2 && !uploadData) isLocked = true;
              if (step.id === 3 && !analysisResults) isLocked = true;
              
              const isActive = currentStep === step.id;
              
              return (
                <button
                  key={step.id}
                  onClick={() => handleStepClick(step.id)}
                  disabled={isLocked}
                  className={`flex items-center space-x-2 text-sm font-medium transition-colors ${isActive ? 'text-white' : 'text-blue-300 hover:text-white'} ${isLocked ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
                >
                  <span className={`flex items-center justify-center w-6 h-6 rounded-full text-xs ${isActive ? 'bg-blue-600 text-white' : 'bg-blue-800 text-blue-200'}`}>{step.id}</span>
                  <span>{step.name}</span>
                </button>
              );
            })}
          </nav>
        </div>
        
        {/* Mobile Steps (Scrollable Horizontal) */}
        <div className="md:hidden bg-blue-800 border-t border-blue-700 px-4 py-3 flex overflow-x-auto space-x-6">
          {steps.map((step) => {
              let isLocked = false;
              if (step.id === 2 && !uploadData) isLocked = true;
              if (step.id === 3 && !analysisResults) isLocked = true;
              const isActive = currentStep === step.id;
              return (
                <button
                  key={step.id}
                  onClick={() => handleStepClick(step.id)}
                  disabled={isLocked}
                  className={`flex items-center space-x-2 text-sm font-medium whitespace-nowrap transition-colors ${isActive ? 'text-white' : 'text-blue-300'} ${isLocked ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
                >
                  <span className={`flex items-center justify-center w-5 h-5 rounded-full text-xs ${isActive ? 'bg-blue-500 text-white' : 'bg-blue-700 text-blue-300'}`}>{step.id}</span>
                  <span>{step.name}</span>
                </button>
              );
          })}
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-12 flex flex-col">
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 md:p-10 flex-1 flex flex-col transition-all duration-500 ease-in-out relative overflow-hidden">
          {currentStep === 1 && <Upload onUploadSuccess={(data) => { setUploadData(data); setCurrentStep(2); }} />}
          {currentStep === 2 && <Configure uploadData={uploadData} targetCol={targetCol} setTargetCol={setTargetCol} sensitiveCols={sensitiveCols} setSensitiveCols={setSensitiveCols} onAnalyzeSuccess={(data) => { setAnalysisResults(data); setCurrentStep(3); }} />}
          {currentStep === 3 && <Results analysisResults={analysisResults} onReset={handleReset} />}
        </div>
      </main>
    </div>
  );
}

export default App;
