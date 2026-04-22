import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import _ from 'lodash';
import { 
  BarChart3, 
  Settings2, 
  Database, 
  Upload, 
  Sparkles, 
  AlertCircle, 
  CheckCircle2, 
  Search,
  Download,
  Trash2
} from 'lucide-react';
import Papa from 'papaparse';
import { DataRow, DatasetIssue } from './types/dataset';
import { detectIssues, fixIssue, generatePracticeDataset } from './lib/dataUtils';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
  PieChart, Pie, Cell, LineChart, Line, ScatterChart, Scatter
} from 'recharts';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export default function App() {
  const [activeTab, setActiveTab] = useState<'data' | 'fix' | 'visualize'>('data');
  const [data, setData] = useState<DataRow[]>([]);
  const [columns, setColumns] = useState<string[]>([]);
  const [issues, setIssues] = useState<DatasetIssue[]>([]);
  const [loading, setLoading] = useState(false);

  const stats = useMemo(() => {
    if (!data.length) return null;
    return {
      rows: data.length,
      cols: columns.length,
      issueCount: issues.length,
      completeness: Math.round((1 - (issues.filter(i => i.type === 'missing').reduce((acc, curr) => acc + curr.rowIndices.length, 0) / (data.length * columns.length))) * 100)
    };
  }, [data, columns, issues]);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setLoading(true);
    try {
      Papa.parse(file, {
        header: true,
        skipEmptyLines: true,
        complete: (results) => {
          try {
            const rows = results.data as DataRow[];
            const cols = results.meta.fields || [];
            setData(rows);
            setColumns(cols);
            setIssues(detectIssues(rows, cols));
          } catch (err) {
            console.error("Error processing CSV:", err);
            alert("Failed to process CSV data.");
          } finally {
            setLoading(false);
          }
        },
        error: (err) => {
          console.error("Papa Parse Error:", err);
          setLoading(false);
          alert("Error reading CSV file.");
        }
      });
    } catch (err) {
      console.error("Upload failed:", err);
      setLoading(false);
    }
  };

  const handleGenerateData = (e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setLoading(true);
    setTimeout(() => {
      try {
        const { data: newData, columns: newCols } = generatePracticeDataset();
        setData(newData);
        setColumns(newCols);
        setIssues(detectIssues(newData, newCols));
      } catch (err) {
        console.error("Generation failed:", err);
        alert("Failed to generate dataset.");
      } finally {
        setLoading(false);
      }
    }, 800);
  };

  const handleFixIssue = (issue: DatasetIssue) => {
    const newData = fixIssue(data, issue);
    setData(newData);
    setIssues(detectIssues(newData, columns));
  };

  const handleFixAll = () => {
    let newData = [...data];
    issues.forEach(issue => {
      newData = fixIssue(newData, issue);
    });
    setData(newData);
    setIssues(detectIssues(newData, columns));
  };

  const clearData = () => {
    setData([]);
    setColumns([]);
    setIssues([]);
  };

  const downloadFixedData = () => {
    if (!data.length) return;
    const csv = Papa.unparse(data);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', 'insightdash_cleaned_dataset.csv');
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="min-h-screen font-sans selection:bg-blue-100 pb-20">
      {/* Header */}
      <header className="sticky top-0 z-50 glass border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-blue-600 p-2 rounded-lg">
              <Sparkles className="text-white w-5 h-5" />
            </div>
            <h1 className="text-xl font-bold tracking-tight bg-gradient-to-r from-gray-900 to-gray-600 bg-clip-text text-transparent italic font-serif">
              InsightDash
            </h1>
          </div>
          
          <nav className="flex gap-1 p-1 bg-gray-100 rounded-full">
            {[
              { id: 'data', icon: Database, label: 'Manage Data' },
              { id: 'fix', icon: Settings2, label: 'Analyze & Fix' },
              { id: 'visualize', icon: BarChart3, label: 'Visualize' }
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={cn(
                  "flex items-center gap-2 px-4 py-1.5 rounded-full text-sm font-medium transition-all duration-200",
                  activeTab === tab.id 
                    ? "bg-white text-blue-600 shadow-sm" 
                    : "text-gray-500 hover:text-gray-900"
                )}
              >
                <tab.icon className="w-4 h-4" />
                {tab.label}
              </button>
            ))}
          </nav>

          <div className="flex items-center gap-4">
            {stats && (
              <div className="hidden md:flex items-center gap-6 text-xs font-mono text-gray-500 uppercase tracking-widest">
                <div className="flex flex-col">
                  <span>Rows</span>
                  <span className="text-gray-900 font-bold">{stats.rows}</span>
                </div>
                <div className="flex flex-col">
                  <span>Issues</span>
                  <span className={cn("font-bold", stats.issueCount > 0 ? "text-red-500" : "text-green-500")}>
                    {stats.issueCount}
                  </span>
                </div>
              </div>
            )}
            {data.length > 0 && (
              <button 
                onClick={clearData}
                className="p-2 text-gray-400 hover:text-red-500 transition-colors"
                title="Clear Data"
              >
                <Trash2 className="w-5 h-5" />
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 pt-10">
        <AnimatePresence mode="wait">
          {activeTab === 'data' && (
            <motion.div
              key="data"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="space-y-8"
            >
              <div className="flex flex-col md:flex-row gap-6">
                {/* Upload Card */}
                <div className={cn(
                  "flex-1 p-10 rounded-3xl border-2 border-dashed transition-all duration-300 flex flex-col items-center justify-center gap-4 text-center cursor-pointer group",
                  data.length > 0 ? "border-gray-200 bg-gray-50/50" : "border-gray-200 hover:border-blue-400 hover:bg-blue-50/30"
                )}>
                  <div className="w-16 h-16 bg-blue-100 rounded-2xl flex items-center justify-center text-blue-600 mb-2 group-hover:scale-110 transition-transform">
                    <Upload className="w-8 h-8" />
                  </div>
                  <h3 className="text-xl font-semibold">Upload Dataset</h3>
                  <p className="text-gray-500 max-w-xs">Drop your CSV file here or click to browse. Max size 5MB.</p>
                  <input
                    type="file"
                    accept=".csv"
                    onChange={handleFileUpload}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                  />
                </div>

                {/* Generate Card */}
                <div 
                  onClick={() => handleGenerateData()}
                  className="flex-1 p-10 rounded-3xl border border-gray-200 bg-white hover:shadow-xl hover:-translate-y-1 transition-all duration-300 flex flex-col items-center justify-center gap-4 text-center cursor-pointer group"
                >
                  <div className="w-16 h-16 bg-purple-100 rounded-2xl flex items-center justify-center text-purple-600 mb-2 group-hover:rotate-12 transition-transform">
                    <Sparkles className="w-8 h-8" />
                  </div>
                  <h3 className="text-xl font-semibold">Generate Practice Data</h3>
                  <p className="text-gray-500 max-w-xs">Don't have a dataset? Generate a realistic samples with common issues to practice with.</p>
                  <button 
                    type="button"
                    onClick={(e) => handleGenerateData(e)}
                    className="mt-2 text-purple-600 font-semibold flex items-center gap-2 group-hover:gap-3 transition-all"
                  >
                    Generate magic <Sparkles className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Data Preview */}
              {data.length > 0 && (
                <div className="bg-white rounded-3xl border border-gray-200 shadow-sm overflow-hidden">
                  <div className="p-6 border-b border-gray-100 flex items-center justify-between">
                    <div>
                      <h3 className="text-lg font-bold">Raw Data Preview</h3>
                      <p className="text-sm text-gray-500">Showing first 10 rows of {data.length}</p>
                    </div>
                    <div className="flex gap-2 text-xs font-mono text-gray-500">
                      <div className="px-3 py-1 bg-gray-100 rounded-full">{stats?.rows} Rows</div>
                      <div className="px-3 py-1 bg-gray-100 rounded-full">{stats?.cols} Columns</div>
                    </div>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left">
                      <thead className="bg-gray-50">
                        <tr>
                          {columns.map(col => (
                            <th key={col} className="px-6 py-4 text-xs font-mono font-medium text-gray-400 uppercase tracking-widest italic font-serif">
                              {col}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {data.slice(0, 10).map((row, idx) => (
                          <tr key={idx} className="hover:bg-gray-50 transition-colors">
                            {columns.map(col => (
                              <td key={col} className="px-6 py-4 text-sm font-mono text-gray-600 whitespace-nowrap">
                                {String(row[col] ?? '—')}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </motion.div>
          )}

          {activeTab === 'fix' && (
            <motion.div
              key="fix"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-6"
            >
              {!data.length ? (
                <div className="p-20 text-center space-y-4">
                  <Database className="w-12 h-12 text-gray-200 mx-auto" />
                  <p className="text-gray-500">Import some data first to see the analysis.</p>
                </div>
              ) : (
                <>
                  <div className="flex items-center justify-between">
                    <div>
                      <h2 className="text-2xl font-bold italic font-serif">Data Quality Audit</h2>
                      <p className="text-gray-500">We scanned {data.length} records across {columns.length} features.</p>
                    </div>
                    {issues.length > 0 && (
                      <button 
                        onClick={handleFixAll}
                        className="bg-blue-600 text-white px-6 py-2.5 rounded-2xl font-semibold shadow-lg shadow-blue-200 hover:bg-blue-700 active:scale-95 transition-all flex items-center gap-2"
                      >
                        <CheckCircle2 className="w-5 h-5" />
                        Fix All Issues
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    {/* Score Card */}
                    <div className="bg-white p-6 rounded-3xl border border-gray-200 shadow-sm col-span-1">
                      <h4 className="text-xs font-mono text-gray-400 uppercase tracking-widest mb-4">Health Score</h4>
                      <div className="text-5xl font-light tracking-tighter text-blue-600 mb-2">
                        {stats?.completeness}%
                      </div>
                      <div className="w-full h-2 bg-gray-100 rounded-full overflow-hidden">
                        <motion.div 
                          initial={{ width: 0 }}
                          animate={{ width: `${stats?.completeness}%` }}
                          className="h-full bg-blue-600"
                        />
                      </div>
                      <p className="text-sm text-gray-500 mt-4 leading-relaxed">
                        Your dataset is {stats?.completeness && stats.completeness > 80 ? 'looking great' : 'in need of some cleanup'}. 
                        Recommended to address high severity issues before visualization.
                      </p>
                    </div>

                    {/* Issues List */}
                    <div className="md:col-span-2 space-y-4">
                      {issues.length === 0 ? (
                        <div className="bg-green-50 p-8 rounded-3xl border border-green-100 flex flex-col items-center justify-center text-center gap-3">
                          <div className="w-12 h-12 bg-green-100 text-green-600 rounded-full flex items-center justify-center">
                            <CheckCircle2 className="w-6 h-6" />
                          </div>
                          <h4 className="font-bold text-green-900">Your data is pristine!</h4>
                          <p className="text-green-700 text-sm">No issues detected. You're ready for analysis.</p>
                        </div>
                      ) : (
                        issues.map((issue) => (
                          <div key={issue.id} className="bg-white p-6 rounded-3xl border border-gray-200 flex items-center justify-between group hover:shadow-md transition-all">
                            <div className="flex gap-4">
                              <div className={cn(
                                "w-12 h-12 rounded-2xl flex items-center justify-center",
                                issue.severity === 'high' ? "bg-red-50 text-red-500" :
                                issue.severity === 'medium' ? "bg-orange-50 text-orange-500" : "bg-blue-50 text-blue-500"
                              )}>
                                <AlertCircle className="w-6 h-6" />
                              </div>
                              <div>
                                <h4 className="font-bold flex items-center gap-2">
                                  {issue.column === 'all' ? 'Duplicate Rows' : `Column: ${issue.column}`}
                                  <span className={cn(
                                    "text-[10px] px-2 py-0.5 rounded-full uppercase tracking-tighter",
                                    issue.severity === 'high' ? "bg-red-100 text-red-700" :
                                    issue.severity === 'medium' ? "bg-orange-100 text-orange-700" : "bg-blue-100 text-blue-700"
                                  )}>
                                    {issue.severity}
                                  </span>
                                </h4>
                                <p className="text-sm text-gray-500 mt-1">{issue.description}</p>
                                <div className="mt-3 p-3 bg-gray-50 rounded-xl border border-gray-100">
                                  <p className="text-[11px] font-medium text-blue-600 uppercase tracking-wider mb-1 flex items-center gap-1">
                                    <CheckCircle2 className="w-3 h-3" />
                                    How it will be fixed
                                  </p>
                                  <p className="text-xs text-gray-600 leading-relaxed">
                                    {issue.type === 'missing' && "Identifies empty cells and fills them with the most common value (mode) in the column. This preserves the overall distribution of the data."}
                                    {issue.type === 'outlier' && "Extreme values beyond 3 standard deviations will be capped to the threshold limit. This reduces the skew without deleting the record."}
                                    {issue.type === 'duplicate' && "Identifies rows where every single cell is identical to another row. The extra copies will be removed from the dataset."}
                                    {issue.type === 'type_mismatch' && "Attempts to convert values to match the majority data type in the column (e.g., converting '123' string to a Number)."}
                                  </p>
                                </div>
                              </div>
                            </div>
                            <button 
                              onClick={() => handleFixIssue(issue)}
                              className="px-4 py-2 text-sm font-semibold text-blue-600 hover:bg-blue-50 rounded-xl transition-colors"
                            >
                              Fix Now
                            </button>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </>
              )}
            </motion.div>
          )}

          {activeTab === 'visualize' && (
            <motion.div
              key="visualize"
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 1.02 }}
              className="space-y-10"
            >
              {!data.length ? (
                <div className="p-20 text-center space-y-4">
                  <BarChart3 className="w-12 h-12 text-gray-200 mx-auto" />
                  <p className="text-gray-500">Import data to see visualizations.</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  {/* Dynamic Bar Chart: Categories vs Numeric */}
                  {(() => {
                    const catCols = columns.filter(c => {
                      const uniqueCount = _.uniq(data.map(r => r[c])).length;
                      return uniqueCount > 1 && uniqueCount < 15;
                    });
                    const numCols = columns.filter(c => {
                      const values = data.map(r => Number(r[c])).filter(v => !isNaN(v));
                      return values.length > data.length * 0.8; // mostly numeric
                    });
                    
                    if (catCols.length && numCols.length) {
                      const cat = catCols[0];
                      const num = numCols.find(n => n !== 'id') || numCols[0];
                      const plotData = _.chain(data)
                        .groupBy(cat)
                        .map((v, k) => ({ name: k, value: Math.round(_.meanBy(v, i => Number(i[num]) || 0)) }))
                        .filter(v => v.name !== 'undefined' && v.name !== 'null')
                        .value();
                      
                      return (
                        <div className="bg-white p-8 rounded-3xl border border-gray-100 shadow-sm space-y-6">
                          <div>
                            <h4 className="text-lg font-bold">Average {num} by {cat}</h4>
                            <p className="text-sm text-gray-500">Categorical breakdown of numeric values</p>
                          </div>
                          <div className="chart-container">
                            <ResponsiveContainer>
                              <BarChart data={plotData}>
                                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                                <XAxis dataKey="name" fontSize={11} stroke="#94a3b8" />
                                <YAxis fontSize={11} stroke="#94a3b8" />
                                <Tooltip contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }} />
                                <Bar dataKey="value" fill="#3b82f6" radius={[6, 6, 0, 0]} />
                              </BarChart>
                            </ResponsiveContainer>
                          </div>
                        </div>
                      );
                    }
                    return null;
                  })()}

                  {/* Scatter Plot for Correlations */}
                  {(() => {
                    const numCols = columns.filter(c => !['id'].includes(c) && data.some(r => typeof r[c] === 'number' || !isNaN(Number(r[c]))));
                    if (numCols.length >= 2) {
                      const col1 = numCols[0];
                      const col2 = numCols[1];
                      return (
                        <div className="bg-white p-8 rounded-3xl border border-gray-100 shadow-sm space-y-6">
                          <div>
                            <h4 className="text-lg font-bold">{col1} vs {col2}</h4>
                            <p className="text-sm text-gray-500">Correlation analysis</p>
                          </div>
                          <div className="chart-container">
                            <ResponsiveContainer>
                              <ScatterChart>
                                <CartesianGrid strokeDasharray="3 3" />
                                <XAxis dataKey={col1} type="number" name={col1} fontSize={10} />
                                <YAxis dataKey={col2} type="number" name={col2} fontSize={10} />
                                <Tooltip cursor={{ strokeDasharray: '3 3' }} />
                                <Scatter name="Data Points" data={data.map(r => ({ ...r, [col1]: Number(r[col1]), [col2]: Number(r[col2]) }))} fill="#8b5cf6" />
                              </ScatterChart>
                            </ResponsiveContainer>
                          </div>
                        </div>
                      );
                    }
                    return null;
                  })()}

                  {/* Frequency Distribution */}
                  {(() => {
                    const catCols = columns.filter(c => _.uniq(data.map(r => r[c])).length < 20);
                    if (catCols.length) {
                      const col = catCols[catCols.length > 1 ? 1 : 0];
                      const plotData = _.chain(data).countBy(col).map((v, k) => ({ name: k, value: v })).value();
                      const COLORS = ['#3b82f6', '#8b5cf6', '#ef4444', '#f59e0b', '#10b981'];
                      
                      return (
                        <div className="bg-white p-8 rounded-3xl border border-gray-100 shadow-sm space-y-6 col-span-1 md:col-span-2">
                          <div className="flex justify-between items-start">
                            <div>
                              <h4 className="text-lg font-bold">{col} Distribution</h4>
                              <p className="text-sm text-gray-500">Frequency distribution across categories</p>
                            </div>
                          </div>
                          <div className="chart-container h-[400px]">
                            <ResponsiveContainer>
                              <PieChart>
                                <Pie
                                  data={plotData}
                                  cx="50%"
                                  cy="50%"
                                  labelLine={false}
                                  label={({ name, percent }) => `${name} (${(percent * 100).toFixed(0)}%)`}
                                  outerRadius={150}
                                  fill="#8884d8"
                                  dataKey="value"
                                >
                                  {plotData.map((entry, index) => (
                                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                  ))}
                                </Pie>
                                <Tooltip />
                              </PieChart>
                            </ResponsiveContainer>
                          </div>
                        </div>
                      );
                    }
                    return null;
                  })()}
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Floating Action Button for insights */}
      {data.length > 0 && (
        <motion.div 
          initial={{ opacity: 0, scale: 0.5 }}
          animate={{ opacity: 1, scale: 1 }}
          className="fixed bottom-8 right-8 z-50 flex flex-col items-end gap-3"
        >
          <button 
            onClick={downloadFixedData}
            className="bg-black text-white px-6 py-4 rounded-full shadow-2xl flex items-center gap-3 hover:scale-105 transition-transform group"
          >
            <Sparkles className="w-5 h-5 text-yellow-400 group-hover:rotate-12 transition-transform" />
            <div className="text-left">
              <span className="block font-semibold text-sm leading-none">Download Healthy Report</span>
              <span className="text-[10px] text-gray-400 uppercase tracking-widest mt-1">Export cleaned .csv</span>
            </div>
            <Download className="w-4 h-4 opacity-50" />
          </button>
        </motion.div>
      )}

      {/* Developer Solution Info */}
      <footer className="max-w-7xl mx-auto px-6 py-12 border-t border-gray-100 mt-20">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
          <div>
            <h4 className="text-xs font-mono text-gray-400 uppercase tracking-widest mb-4">Development Environment</h4>
            <p className="text-sm text-gray-600 leading-relaxed mb-6">
              This application is built as a complete **Vite + React + TypeScript** solution. 
              The architecture follows a modular pattern with distinct types, utilities, and components.
            </p>
            <div className="flex flex-wrap gap-2">
              <span className="px-3 py-1 bg-gray-100 rounded-full text-[10px] font-mono text-gray-500 uppercase tracking-wider">React 19</span>
              <span className="px-3 py-1 bg-gray-100 rounded-full text-[10px] font-mono text-gray-500 uppercase tracking-wider">Vite 6</span>
              <span className="px-3 py-1 bg-gray-100 rounded-full text-[10px] font-mono text-gray-500 uppercase tracking-wider">Tailwind 4</span>
              <span className="px-3 py-1 bg-gray-100 rounded-full text-[10px] font-mono text-gray-500 uppercase tracking-wider">recharts</span>
            </div>
          </div>
          <div>
            <h4 className="text-xs font-mono text-gray-400 uppercase tracking-widest mb-4">Project Structure (Solution)</h4>
            <div className="space-y-2">
              {[
                { name: 'src/App.tsx', type: 'Main UI & Controller' },
                { name: 'src/lib/dataUtils.ts', type: 'Data processing Engine' },
                { name: 'src/types/dataset.ts', type: 'Type Definitions' },
                { name: 'src/index.css', type: 'Global Styled Core' },
                { name: 'package.json', type: 'Dependency Manifest' }
              ].map(file => (
                <div key={file.name} className="flex items-center justify-between p-3 bg-white rounded-xl border border-gray-50 hover:border-blue-100 transition-colors">
                  <span className="text-xs font-mono text-gray-900">{file.name}</span>
                  <span className="text-[10px] text-gray-400 uppercase tracking-tighter">{file.type}</span>
                </div>
              ))}
            </div>
            <p className="text-[10px] text-gray-400 mt-4 italic">
              * Note: To download the full source code as a ZIP, use the Cloud Studio **Settings &gt; Export** menu.
            </p>
          </div>
        </div>
      </footer>

      {/* Loading Overlay */}
      {loading && (
        <div className="fixed inset-0 bg-white/80 backdrop-blur-sm z-[100] flex flex-col items-center justify-center gap-4">
          <div className="relative">
            <motion.div 
              animate={{ rotate: 360 }}
              transition={{ repeat: Infinity, duration: 1, ease: 'linear' }}
              className="w-12 h-12 border-4 border-blue-100 border-t-blue-600 rounded-full"
            />
            <Sparkles className="absolute inset-0 m-auto w-4 h-4 text-blue-600 animate-pulse" />
          </div>
          <p className="text-sm font-mono text-gray-500 uppercase tracking-widest animate-pulse">Processing Data...</p>
        </div>
      )}
    </div>
  );
}
