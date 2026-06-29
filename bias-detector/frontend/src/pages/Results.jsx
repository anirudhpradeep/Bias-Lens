import React from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine } from 'recharts';

export default function Results({ analysisResults, onReset }) {
  if (!analysisResults) return null;

  const { cbss_score, verdict, statistical_results, cluster_disparity_score, clustering_results, eda_results } = analysisResults;
  const silhouette = clustering_results?.silhouette_score;

  // Compute the 4 scores
  const rawImbalance = eda_results?.class_imbalance_ratio || 1;
  const classImbalanceScore = Math.abs(rawImbalance - 1) / (rawImbalance + 1);
  
  const chiScores = Object.values(statistical_results?.chi_square_scores || {});
  const chiSquareScore = chiScores.length > 0 ? Math.max(...chiScores) : 0;
  
  const parityScores = Object.values(statistical_results?.statistical_parity_scores || {});
  const statisticalParityScore = parityScores.length > 0 ? Math.max(...parityScores) : 0;

  const verdictColors = {
    'LOW': { bg: 'bg-green-50', border: 'border-green-200', text: 'text-green-800', bar: 'bg-green-500' },
    'MEDIUM': { bg: 'bg-amber-50', border: 'border-amber-200', text: 'text-amber-800', bar: 'bg-amber-500' },
    'HIGH': { bg: 'bg-red-50', border: 'border-red-200', text: 'text-red-800', bar: 'bg-red-500' }
  };
  
  const theme = verdictColors[verdict] || verdictColors['LOW'];

  const metricCards = [
    { title: "Class Imbalance", score: classImbalanceScore },
    { title: "Statistical Parity", score: statisticalParityScore },
    { title: "Chi-Square", score: chiSquareScore },
    { title: "Cluster Disparity", score: cluster_disparity_score }
  ];

  // Prepare Data for Chart 1: Target Distribution
  const targetDist = eda_results?.target_distribution || {};
  const chart1Data = Object.keys(targetDist).map(key => ({
    name: key,
    count: targetDist[key]
  }));

  // Prepare Data for Chart 2: Approval Rate per Sensitive Group
  const rawParityRates = statistical_results?.raw_parity_rates || {};
  const chart2Data = [];
  Object.keys(rawParityRates).forEach(attr => {
    const groups = rawParityRates[attr];
    Object.keys(groups).forEach(groupName => {
      chart2Data.push({
        name: `${groupName}`,
        attribute: attr,
        rate: groups[groupName]
      });
    });
  });

  // Prepare Data for Chart 3: Cluster Rates
  const clusterRates = clustering_results?.cluster_rates || {};
  const globalRate = clustering_results?.global_approval_rate || 0;
  const chart3Data = Object.keys(clusterRates).map(key => ({
    name: key,
    rate: clusterRates[key]
  }));

  // Prepare Data for Table: Per-Feature Bias Results
  const chiScoresMap = statistical_results?.chi_square_scores || {};
  const parityScoresMap = statistical_results?.statistical_parity_scores || {};
  
  const allFeatures = Array.from(new Set([...Object.keys(chiScoresMap), ...Object.keys(parityScoresMap)]));
  
  const tableData = allFeatures.map(feat => {
    // Backend chi_square_scores stores (1.0 - p_value)
    const pValue = chiScoresMap[feat] !== undefined ? (1.0 - chiScoresMap[feat]) : null;
    const parityDiff = parityScoresMap[feat] !== undefined ? parityScoresMap[feat] : null;
    
    // Bias is detected if p_value < 0.05 OR stat_parity_diff > 0.1
    const isBiased = (pValue !== null && pValue < 0.05) || (parityDiff !== null && parityDiff > 0.1);
    
    return {
      feature: feat,
      chiPValue: pValue,
      statParityDiff: parityDiff,
      isBiased: isBiased
    };
  });

  return (
    <div className="space-y-10 animate-in slide-in-from-bottom-4 fade-in duration-500 w-full max-w-5xl">
      
      {/* Top Section: Main Verdict Card */}
      <div className={`p-10 rounded-2xl border shadow-sm flex flex-col items-center justify-center text-center transition-all ${theme.bg} ${theme.border}`}>
        <h2 className="text-sm font-bold uppercase tracking-widest opacity-70 mb-2 text-slate-800">Composite Bias Verdict</h2>
        <div className={`text-6xl font-extrabold tracking-tight mb-5 ${theme.text}`}>
          {verdict}
        </div>
        <div className="flex items-center space-x-3 bg-white px-6 py-3 rounded-full shadow-sm border border-slate-200">
          <span className="text-slate-500 font-medium">CBSS Score:</span>
          <span className="text-2xl font-bold text-slate-800">{(cbss_score || 0).toFixed(4)}</span>
        </div>
        <p className="mt-6 max-w-2xl text-slate-600 font-medium">
          {verdict === 'LOW' && "The dataset shows a low level of bias across the evaluated metrics. No immediate corrective action is strictly necessary."}
          {verdict === 'MEDIUM' && "The dataset exhibits moderate signs of bias. It is recommended to investigate the specific features flagged below."}
          {verdict === 'HIGH' && "The dataset demonstrates a high level of bias. Significant disparity is present. Data remediation is highly recommended."}
        </p>
      </div>

      {/* 4 Smaller Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {metricCards.map((metric, idx) => {
          // Severity bar calculation
          const percentage = Math.min(Math.max((metric.score || 0) * 100, 0), 100);
          let barColor = "bg-green-500";
          if (metric.score > 0.3) barColor = "bg-amber-500";
          if (metric.score > 0.6) barColor = "bg-red-500";

          return (
            <div key={idx} className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow flex flex-col justify-between h-full">
              <h3 className="text-xs font-bold text-slate-400 mb-4 uppercase tracking-wider">{metric.title}</h3>
              <div>
                <div className="text-3xl font-light text-slate-800 mb-4">{(metric.score || 0).toFixed(4)}</div>
                <div className="w-full bg-slate-100 rounded-full h-1.5 overflow-hidden">
                  <div className={`h-1.5 rounded-full ${barColor} transition-all duration-1000 ease-out`} style={{ width: `${percentage}%` }}></div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <hr className="border-slate-200" />

      {/* Bottom Section: Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Chart 1: Target Distribution */}
        <div className="bg-slate-50 p-6 rounded-xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow flex flex-col">
          <h3 className="text-xl font-semibold text-slate-800 mb-6">Target Distribution</h3>
          <div className="h-64 flex-1">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chart1Data} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: '#64748b', fontSize: 12}} />
                <YAxis axisLine={false} tickLine={false} tick={{fill: '#64748b', fontSize: 12}} />
                <Tooltip cursor={{ fill: '#F1F5F9' }} contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} />
                <Bar dataKey="count" name="Count" fill="#3B82F6" radius={[6, 6, 0, 0]} animationDuration={1500} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <p className="mt-4 text-sm text-slate-500 italic">
            Shows the total count of approved vs rejected records in your dataset.
          </p>
        </div>

        {/* Chart 2: Approval Rate per Sensitive Group */}
        <div className="bg-slate-50 p-6 rounded-xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow flex flex-col">
          <h3 className="text-xl font-semibold text-slate-800 mb-6">Rates by Sensitive Group</h3>
          {chart2Data.length > 0 ? (
            <div className="h-64 flex-1">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chart2Data} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                  <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: '#64748b', fontSize: 10}} />
                  <YAxis axisLine={false} tickLine={false} tick={{fill: '#64748b', fontSize: 12}} domain={[0, 1]} />
                  <Tooltip cursor={{ fill: '#F1F5F9' }} contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} formatter={(value) => Number(value).toFixed(4)} />
                  <Bar dataKey="rate" name="Approval Rate" fill="#10B981" radius={[6, 6, 0, 0]} animationDuration={1500} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <p className="text-slate-500 flex items-center justify-center h-48 bg-white rounded-lg border border-dashed border-slate-300">No categorical features analyzed.</p>
          )}
          <p className="mt-4 text-sm text-slate-500 italic">
            Compares the exact approval rate for each individual sub-group.
          </p>
        </div>

        {/* Chart 3: Cluster Rates */}
        <div className="bg-slate-50 p-6 rounded-xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow flex flex-col">
          <h3 className="text-xl font-semibold text-slate-800 mb-6">Rates by Sub-Cluster</h3>
          {chart3Data.length > 0 ? (
            <div className="h-64 flex-1">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chart3Data} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                  <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: '#64748b', fontSize: 10}} />
                  <YAxis axisLine={false} tickLine={false} tick={{fill: '#64748b', fontSize: 12}} domain={[0, 1]} />
                  <Tooltip cursor={{ fill: '#F1F5F9' }} contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} formatter={(value) => Number(value).toFixed(4)} />
                  <ReferenceLine y={globalRate} stroke="#EF4444" strokeDasharray="3 3" strokeWidth={2} />
                  <Bar dataKey="rate" name="Cluster Rate" fill="#8B5CF6" radius={[6, 6, 0, 0]} animationDuration={1500} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
             <p className="text-slate-500 flex items-center justify-center h-48 bg-white rounded-lg border border-dashed border-slate-300">No clusters found.</p>
          )}
          <p className="mt-4 text-sm text-slate-500 italic">
            Visualizes approval rates across hidden groups discovered by HDBSCAN, relative to the red global rate line.
          </p>
        </div>

      </div>

      <hr className="border-slate-200 mt-8 mb-8" />

      {/* Table Section: Per-Feature Bias Results */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 bg-slate-50 flex items-center justify-between">
          <h3 className="font-semibold text-slate-800 text-lg">Per-Feature Bias Results</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left text-slate-600">
            <thead className="text-xs text-slate-500 uppercase bg-slate-50/50">
              <tr>
                <th className="px-6 py-4 font-semibold">Feature</th>
                <th className="px-6 py-4 font-semibold">Chi-Square P-Value</th>
                <th className="px-6 py-4 font-semibold">Statistical Parity Diff</th>
                <th className="px-6 py-4 font-semibold">Bias Detected</th>
              </tr>
            </thead>
            <tbody>
              {tableData.length > 0 ? (
                tableData.map((row, idx) => (
                  <tr key={idx} className={`border-b border-slate-50 transition-colors ${row.isBiased ? 'bg-red-50 hover:bg-red-100/50' : 'hover:bg-slate-50/50'}`}>
                    <td className="px-6 py-4 font-medium text-slate-800">{row.feature}</td>
                    <td className="px-6 py-4">{row.chiPValue !== null ? row.chiPValue.toFixed(4) : <span className="text-slate-400 italic">N/A</span>}</td>
                    <td className="px-6 py-4">{row.statParityDiff !== null ? row.statParityDiff.toFixed(4) : <span className="text-slate-400 italic">N/A</span>}</td>
                    <td className="px-6 py-4">
                      {row.isBiased ? (
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800 border border-red-200 shadow-sm">Yes</span>
                      ) : (
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800 border border-green-200 shadow-sm">No</span>
                      )}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="4" className="px-6 py-8 text-center text-slate-500 italic">No features evaluated.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex flex-col sm:flex-row justify-end space-y-4 sm:space-y-0 sm:space-x-4 pt-4 pb-10">
        <button 
          onClick={onReset}
          className="px-8 py-4 bg-white text-slate-700 font-semibold rounded-lg shadow-sm border border-slate-200 hover:bg-slate-50 transition-all flex items-center justify-center space-x-3"
        >
          <svg className="w-5 h-5 text-slate-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"></path></svg>
          <span>Start New Analysis</span>
        </button>

        <a 
          href="http://localhost:8000/report" 
          target="_blank"
          rel="noreferrer"
          className="px-8 py-4 bg-blue-600 text-white font-semibold rounded-lg shadow-md hover:bg-blue-700 transition-all transform hover:-translate-y-0.5 active:translate-y-0 flex items-center justify-center space-x-3"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"></path></svg>
          <span>Download PDF Report</span>
        </a>
      </div>

    </div>
  );
}
