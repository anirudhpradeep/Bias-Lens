import React, { useState } from 'react';
import axios from 'axios';
import { useDropzone } from 'react-dropzone';

export default function Upload({ onUploadSuccess }) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState(null);
  const [fileDetails, setFileDetails] = useState(null);
  const [apiData, setApiData] = useState(null);

  const onDrop = async (acceptedFiles) => {
    const file = acceptedFiles[0];
    if (!file) return;

    setFileDetails({
      name: file.name,
      size: (file.size / 1024).toFixed(2) + ' KB'
    });

    setUploading(true);
    setError(null);

    const formData = new FormData();
    formData.append('file', file);

    try {
      const res = await axios.post('http://localhost:8000/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      if (res.data.error) {
        setError(res.data.error);
        setUploading(false);
      } else {
        setApiData(res.data);
        setUploading(false);
      }
    } catch (err) {
      setError('Upload failed. Ensure the backend is running on port 8000.');
      setUploading(false);
    }
  };

  const { getRootProps, getInputProps, isDragActive } = useDropzone({ 
    onDrop, 
    accept: { 'text/csv': ['.csv'] }, 
    maxFiles: 1 
  });

  return (
    <div className="flex flex-col items-center justify-start h-full pt-4 animate-in fade-in duration-500 w-full">
      <div className="w-full max-w-5xl">
        <h2 className="text-3xl font-bold text-slate-800 mb-2">Upload Dataset</h2>
        <p className="text-slate-500 mb-8">Upload your CSV data to begin the bias detection audit.</p>
        
        {!apiData ? (
          <div 
            {...getRootProps()} 
            className={`w-full p-16 border-2 border-dashed rounded-xl text-center cursor-pointer transition-all duration-300 ${isDragActive ? 'border-blue-500 bg-blue-50 scale-[1.02]' : 'border-slate-300 hover:border-blue-400 hover:bg-slate-50'}`}
          >
            <input {...getInputProps()} />
            {uploading ? (
              <div className="flex flex-col items-center justify-center space-y-4">
                <div className="w-12 h-12 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin"></div>
                <p className="text-lg text-blue-600 font-medium animate-pulse">Processing file...</p>
                {fileDetails && <p className="text-sm text-slate-500">{fileDetails.name} ({fileDetails.size})</p>}
              </div>
            ) : isDragActive ? (
              <p className="text-lg text-blue-500 font-medium">Drop the CSV file here...</p>
            ) : (
              <div className="space-y-4">
                <div className="w-16 h-16 mx-auto bg-blue-100 rounded-full flex items-center justify-center shadow-sm">
                  <svg className="w-8 h-8 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"></path></svg>
                </div>
                <p className="text-lg text-slate-600 font-medium">Drag & drop a CSV file here, or click to select</p>
                <p className="text-sm text-slate-400">Only .csv files are supported</p>
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-8 animate-in slide-in-from-bottom-4 duration-500">
            {/* Success Banner */}
            <div className="bg-green-50 border border-green-200 rounded-xl p-5 flex items-center justify-between shadow-sm">
              <div className="flex items-center space-x-4">
                <div className="w-10 h-10 bg-green-100 rounded-full flex items-center justify-center">
                  <svg className="w-6 h-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"></path></svg>
                </div>
                <div>
                  <h3 className="text-lg font-bold text-green-800">Upload Successful</h3>
                  <p className="text-green-600 text-sm">{fileDetails?.name} • {apiData.shape[0]} rows, {apiData.shape[1]} columns</p>
                </div>
              </div>
              <button 
                onClick={() => setApiData(null)}
                className="text-sm font-medium text-slate-500 hover:text-slate-700 transition-colors px-3 py-1 border border-slate-200 rounded hover:bg-slate-100 bg-white"
              >
                Upload Different File
              </button>
            </div>

            {/* Data Preview */}
            <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-100 bg-slate-50">
                <h3 className="font-semibold text-slate-800">Data Preview (First 5 Rows)</h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left text-slate-600">
                  <thead className="text-xs text-slate-500 uppercase bg-slate-50/50">
                    <tr>
                      {apiData.columns.map(col => (
                        <th key={col} className="px-6 py-3 font-semibold whitespace-nowrap">{col}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {apiData.head.map((row, idx) => (
                      <tr key={idx} className="border-b border-slate-50 hover:bg-slate-50/50 transition-colors">
                        {apiData.columns.map(col => (
                          <td key={col} className="px-6 py-3 truncate max-w-xs">{row[col] !== null ? String(row[col]) : <span className="text-slate-400 italic">null</span>}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Column Types */}
            <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-100 bg-slate-50">
                <h3 className="font-semibold text-slate-800">Column Data Types</h3>
              </div>
              <div className="p-6">
                <div className="flex flex-wrap gap-3">
                  {Object.entries(apiData.dtypes).map(([col, type]) => (
                    <div key={col} className="px-3 py-1.5 bg-slate-100 text-slate-700 rounded-lg text-sm border border-slate-200 shadow-sm flex items-center space-x-2">
                      <span className="font-medium">{col}</span>
                      <span className="text-xs px-2 py-0.5 bg-blue-100 text-blue-800 rounded font-mono">{type}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex justify-end pt-4">
              <button 
                onClick={() => onUploadSuccess(apiData)}
                className="px-8 py-3 bg-blue-600 text-white font-semibold rounded-lg shadow-md hover:bg-blue-700 transition-all transform hover:-translate-y-0.5 active:translate-y-0 flex items-center space-x-2"
              >
                <span>Continue to Configure</span>
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M14 5l7 7m0 0l-7 7m7-7H3"></path></svg>
              </button>
            </div>
          </div>
        )}
        
        {error && <p className="mt-8 text-red-500 font-medium bg-red-50 p-4 rounded-xl border border-red-100 text-center">{error}</p>}
      </div>
    </div>
  );
}
