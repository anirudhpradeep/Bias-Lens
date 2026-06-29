import React, { useState } from 'react';
import axios from 'axios';

export default function Configure({ uploadData, targetCol, setTargetCol, sensitiveCols, setSensitiveCols, onAnalyzeSuccess }) {
  const [analyzing, setAnalyzing] = useState(false);
  const [error, setError] = useState(null);
  
  if (!uploadData) return null;
  const { columns, filename, shape } = uploadData;

  const handleSensitiveToggle = (col) => {
    if (sensitiveCols.includes(col)) {
      setSensitiveCols(sensitiveCols.filter(c => c !== col));
    } else {
      setSensitiveCols([...sensitiveCols, col]);
    }
  };

  const handleAnalyze = async () => {
    if (!targetCol) {
      setError("Please select a target variable to predict.");
      return;
    }
    
    if (sensitiveCols.length === 0) {
      setError("Please select at least one sensitive attribute to test for bias.");
      return;
    }
    
    setAnalyzing(true);
    setError(null);
    
    try {
      const res = await axios.post('http://localhost:8000/analyze', {
        filename,
        target_col: targetCol,
        sensitive_cols: sensitiveCols
      });
      if (res.data.error) {
        setError(res.data.error);
        setAnalyzing(false);
      } else {
        // Only turn off loading state once successful and transitioning
        onAnalyzeSuccess(res.data);
        setAnalyzing(false);
      }
    } catch (err) {
      setError('Analysis failed. Ensure the backend is running on port 8000.');
      setAnalyzing(false);
    }
  };

  // Full screen loading overlay
  if (analyzing) {
    return (
      <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-white/90 backdrop-blur-sm">
        <div className="w-16 h-16 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin mb-6"></div>
        <h2 className="text-2xl font-bold text-slate-800 animate-pulse">Analyzing your dataset for bias...</h2>
        <p className="text-slate-500 mt-2">This may take a moment while we run clustering and statistical tests.</p>
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-in fade-in duration-500 w-full max-w-5xl">
      <div>
        <h2 className="text-3xl font-bold text-slate-800">Configure Analysis</h2>
        <p className="text-slate-500 mt-2">Dataset: <span className="font-semibold">{filename}</span> ({shape[0]} rows, {shape[1]} columns)</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* Target Variable Section */}
        <div className="bg-slate-50 p-8 rounded-xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow flex flex-col h-full">
          <div className="mb-6">
            <h3 className="text-xl font-bold text-slate-800 mb-2">1. Target Variable</h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              The <strong>Target Variable</strong> is the primary outcome or decision your dataset represents (e.g., "loan_approved", "hired", "risk_score"). The system will measure how this outcome differs across various groups.
            </p>
          </div>
          
          <div className="mt-auto">
            <label className="block text-sm font-semibold text-slate-700 mb-2">Select Target Column</label>
            <select 
              value={targetCol} 
              onChange={(e) => setTargetCol(e.target.value)}
              className="w-full p-3.5 rounded-lg border border-slate-300 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 outline-none transition-all bg-white font-medium text-slate-700"
            >
              <option value="">-- Choose Target Column --</option>
              {columns.map(col => <option key={col} value={col}>{col}</option>)}
            </select>
          </div>
        </div>

        {/* Sensitive Attributes Section */}
        <div className="bg-slate-50 p-8 rounded-xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow flex flex-col h-full max-h-[500px]">
          <div className="mb-6">
            <h3 className="text-xl font-bold text-slate-800 mb-2">2. Sensitive Attributes</h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              <strong>Sensitive Attributes</strong> are demographic or personal characteristics (e.g., "gender", "race", "age") that should not unfairly influence the target variable. We will test these for statistical bias.
            </p>
          </div>
          
          <div className="mt-auto flex-1 overflow-y-auto pr-2 custom-scrollbar">
            <label className="block text-sm font-semibold text-slate-700 mb-2">Select Attributes (At least one)</label>
            <div className="space-y-2">
              {columns.filter(c => c !== targetCol).map(col => (
                <label key={col} className="flex items-center p-3 rounded-lg bg-white border border-slate-200 cursor-pointer hover:border-blue-400 hover:bg-blue-50 transition-colors group">
                  <input 
                    type="checkbox" 
                    checked={sensitiveCols.includes(col)}
                    onChange={() => handleSensitiveToggle(col)}
                    className="w-5 h-5 text-blue-600 rounded border-slate-300 focus:ring-blue-500 focus:ring-offset-0"
                  />
                  <span className="ml-3 text-slate-700 font-medium group-hover:text-blue-900 transition-colors">{col}</span>
                </label>
              ))}
              {columns.length === 0 && <p className="text-slate-400 italic">No columns available</p>}
            </div>
          </div>
        </div>
      </div>

      {error && (
        <div className="bg-red-50 p-4 rounded-xl border border-red-200 flex items-start space-x-3">
          <svg className="w-5 h-5 text-red-500 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
          <p className="text-red-700 font-medium">{error}</p>
        </div>
      )}

      <div className="flex justify-end pt-6 border-t border-slate-200">
        <button 
          onClick={handleAnalyze} 
          className="px-8 py-3.5 bg-blue-600 text-white font-semibold rounded-lg shadow-md hover:bg-blue-700 transition-all transform hover:-translate-y-0.5 active:translate-y-0 flex items-center space-x-2"
        >
          <span>Run Bias Analysis</span>
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 10V3L4 14h7v7l9-11h-7z"></path></svg>
        </button>
      </div>
    </div>
  );
}
