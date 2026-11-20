"use client";
import React, { useState, useEffect } from 'react';

export default function GradingMaster() {
  const [rules, setRules] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [formData, setFormData] = useState({
      rule_type: 'Grade',
      name: '',
      min_percent: '',
      max_percent: ''
  });

  useEffect(() => { fetchRules(); }, []);

  const fetchRules = async () => {
      setLoading(true);
      try {
          const res = await fetch('http://localhost:5000/api/grading-rules');
          if (res.ok) setRules(await res.json());
      } catch (err) { console.error(err); } finally { setLoading(false); }
  };

  const handleAddRule = async (e) => {
      e.preventDefault();
      setSaving(true);

      try {
          const res = await fetch('http://localhost:5000/api/grading-rules', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(formData)
          });
          if (res.ok) {
              fetchRules();
              setFormData({ ...formData, name: '', min_percent: '', max_percent: '' });
          } else { alert("Failed to add rule."); }
      } catch (err) { alert("Network error."); } finally { setSaving(false); }
  };

  const deleteRule = async (id) => {
      if(!confirm("Remove this grading rule? The system will no longer assign this grade automatically.")) return;
      try {
          await fetch(`http://localhost:5000/api/grading-rules/${id}`, { method: 'DELETE' });
          fetchRules();
      } catch (err) { console.error(err); }
  };

  const gradeRules = rules.filter(r => r.rule_type === 'Grade');
  const divisionRules = rules.filter(r => r.rule_type === 'Division');

  return (
    <div className="max-w-6xl mx-auto space-y-6 animate-fade-in pb-12 font-sans">
      
      {/* Header */}
      <div className="bg-white p-6 md:p-8 rounded-3xl shadow-sm border border-slate-100 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-amber-50 rounded-full blur-3xl -translate-y-1/2 translate-x-1/3 opacity-60"></div>
        <div className="relative z-10">
          <h2 className="text-3xl font-black text-slate-900 tracking-tight">Grading Rules Engine</h2>
          <p className="text-slate-500 mt-2 font-medium">Define CFAC's national criteria for Subject Grades and Final Divisions.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          
          {/* Form Column */}
          <div className="lg:col-span-1 bg-white p-6 md:p-8 rounded-3xl shadow-sm border border-slate-200 h-max sticky top-24">
              <h3 className="text-sm font-bold text-slate-400 uppercase tracking-widest mb-6 flex items-center gap-2">
                  <span className="w-6 h-6 rounded-full bg-amber-100 text-amber-700 flex items-center justify-center text-xs">⚙️</span>
                  Add New Rule
              </h3>
              
              <form onSubmit={handleAddRule} className="space-y-5">
                  <div>
                      <label className="text-xs font-bold text-slate-500 uppercase tracking-widest">Rule Category</label>
                      <select value={formData.rule_type} onChange={e => setFormData({...formData, rule_type: e.target.value})} className="w-full mt-2 p-3.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-amber-500 outline-none font-bold text-indigo-900">
                          <option value="Grade">Subject Grade (e.g., A+, B)</option>
                          <option value="Division">Overall Division (e.g., Distinction)</option>
                      </select>
                  </div>

                  <div>
                      <label className="text-xs font-bold text-slate-500 uppercase tracking-widest">Bracket Name</label>
                      <input required type="text" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} className="w-full mt-2 p-3.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-amber-500 outline-none font-black" placeholder={formData.rule_type === 'Grade' ? 'e.g. A+' : 'e.g. 1st Division'} />
                  </div>
                  
                  <div className="grid grid-cols-2 gap-4">
                      <div>
                          <label className="text-xs font-bold text-slate-500 uppercase tracking-widest">Min %</label>
                          <input required type="number" step="0.01" max="100" value={formData.min_percent} onChange={e => setFormData({...formData, min_percent: e.target.value})} className="w-full mt-2 p-3.5 bg-blue-50/50 border border-blue-100 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none font-black text-blue-700" placeholder="90.00" />
                      </div>
                      <div>
                          <label className="text-xs font-bold text-slate-500 uppercase tracking-widest">Max %</label>
                          <input required type="number" step="0.01" max="100" value={formData.max_percent} onChange={e => setFormData({...formData, max_percent: e.target.value})} className="w-full mt-2 p-3.5 bg-emerald-50/50 border border-emerald-100 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none font-black text-emerald-700" placeholder="100.00" />
                      </div>
                  </div>

                  <button type="submit" disabled={saving} className="w-full bg-slate-900 hover:bg-black text-white font-black py-4 rounded-xl shadow-md transition-transform hover:-translate-y-0.5 disabled:opacity-50 mt-4">
                      {saving ? 'Saving Engine...' : '+ Inject Rule to Engine'}
                  </button>
              </form>
          </div>

          {/* Tables Column */}
          <div className="lg:col-span-2 space-y-6">
              
              {/* Grades Table */}
              <div className="bg-white rounded-3xl shadow-sm border border-slate-200 overflow-hidden flex flex-col">
                  <div className="p-5 border-b border-slate-100 bg-slate-50 flex justify-between items-center">
                      <h3 className="text-sm font-black text-slate-800 uppercase tracking-widest">Subject Grades</h3>
                      <span className="bg-blue-100 text-blue-800 text-[10px] font-black px-2 py-1 rounded uppercase">Used per paper</span>
                  </div>
                  <div className="p-4">
                      {loading ? <p className="text-center text-sm text-slate-400 py-4 font-bold animate-pulse">Loading logic...</p> : (
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                              {gradeRules.map(rule => (
                                  <div key={rule.id} className="flex items-center justify-between p-3 rounded-xl border border-slate-100 bg-white shadow-sm">
                                      <div className="flex items-center gap-3">
                                          <div className="w-10 h-10 rounded-lg bg-blue-50 text-blue-700 flex items-center justify-center font-black text-lg">
                                              {rule.name}
                                          </div>
                                          <div>
                                              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Bracket</p>
                                              <p className="text-sm font-black text-slate-700">{rule.min_percent}% - {rule.max_percent}%</p>
                                          </div>
                                      </div>
                                      <button onClick={() => deleteRule(rule.id)} className="text-slate-300 hover:text-red-500 font-bold p-2 transition-colors">✕</button>
                                  </div>
                              ))}
                          </div>
                      )}
                  </div>
              </div>

              {/* Divisions Table */}
              <div className="bg-white rounded-3xl shadow-sm border border-slate-200 overflow-hidden flex flex-col">
                  <div className="p-5 border-b border-slate-100 bg-slate-50 flex justify-between items-center">
                      <h3 className="text-sm font-black text-slate-800 uppercase tracking-widest">Overall Divisions</h3>
                      <span className="bg-emerald-100 text-emerald-800 text-[10px] font-black px-2 py-1 rounded uppercase">Used for final result</span>
                  </div>
                  <div className="p-4">
                      {loading ? <p className="text-center text-sm text-slate-400 py-4 font-bold animate-pulse">Loading logic...</p> : (
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                              {divisionRules.map(rule => (
                                  <div key={rule.id} className="flex items-center justify-between p-3 rounded-xl border border-slate-100 bg-white shadow-sm">
                                      <div className="flex items-center gap-3">
                                          <div className="px-3 h-10 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center font-black text-sm uppercase">
                                              {rule.name}
                                          </div>
                                          <div>
                                              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Bracket</p>
                                              <p className="text-sm font-black text-slate-700">{rule.min_percent}% - {rule.max_percent}%</p>
                                          </div>
                                      </div>
                                      <button onClick={() => deleteRule(rule.id)} className="text-slate-300 hover:text-red-500 font-bold p-2 transition-colors">✕</button>
                                  </div>
                              ))}
                          </div>
                      )}
                  </div>
              </div>

          </div>
      </div>
    </div>
  );
}