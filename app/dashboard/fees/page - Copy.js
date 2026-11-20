"use client";
import React, { useState, useEffect, useMemo } from 'react';

export default function FeeManagementDashboard() {
  const [feeStructures, setFeeStructures] = useState([]);
  const [schools, setSchools] = useState([]);
  const [loading, setLoading] = useState(true);
  
  const [showForm, setShowForm] = useState(false);
  const [formLoading, setFormLoading] = useState(false);
  const [viewSchoolFilter, setViewSchoolFilter] = useState('');

  const [formConfig, setFormConfig] = useState({
      school_code: '',
      target_courses: [] 
  });

  const [feeSetup, setFeeSetup] = useState({});
  const [customFees, setCustomFees] = useState([]); 

  const defaultFeeCategories = [
      "School Admission Fees",
      "CFAC Course Admission Fees",
      "Examination Fee",
      "School Development Fee",
      "Monthly Fee - January", "Monthly Fee - February", "Monthly Fee - March",
      "Monthly Fee - April", "Monthly Fee - May", "Monthly Fee - June",
      "Monthly Fee - July", "Monthly Fee - August", "Monthly Fee - September",
      "Monthly Fee - October", "Monthly Fee - November", "Monthly Fee - December"
  ];

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
        const [feesRes, schoolsRes] = await Promise.all([
            fetch('http://localhost:5000/api/fee-structures?t=' + new Date().getTime(), { headers: { 'Cache-Control': 'no-cache' } }),
            fetch('http://localhost:5000/api/schools')
        ]);
        
        if (feesRes.ok) {
            const rawFees = await feesRes.json();
            
            // =========================================================================
            // THE AUTO-HEALER: Silently cleans Database Duplicates (Turns 22 back to 11)
            // =========================================================================
            const cleanedFeesMap = {};
            rawFees.forEach(fee => {
                const uniqueKey = `${fee.school_code}_${fee.stream_name}_${fee.course_name}_${fee.fee_category}`;
                cleanedFeesMap[uniqueKey] = fee; // Overwrites duplicates with the single newest entry
            });
            setFeeStructures(Object.values(cleanedFeesMap));
        }

        if (schoolsRes.ok) setSchools(await schoolsRes.json());
    } catch (error) {
      console.error("API Error:", error);
    } finally {
      setLoading(false);
    }
  };

  const selectedSchool = schools.find(s => s.code === formConfig.school_code);
  
  let availableCourses = [];
  if (selectedSchool && selectedSchool.courses_offered) {
      let raw = selectedSchool.courses_offered;
      while (typeof raw === 'string') {
          try { raw = JSON.parse(raw); } catch(e) { break; }
      }
      if (Array.isArray(raw) && raw.length > 0 && raw.every(item => typeof item === 'string' && item.length === 1)) {
          try {
              let rebuiltString = raw.join(''); 
              raw = JSON.parse(rebuiltString);
          } catch(e) {}
      }
      if (Array.isArray(raw)) {
          availableCourses = raw.filter(c => typeof c === 'string' && c.length > 2);
      }
  }

  const toggleCourse = (courseStr) => {
      setFormConfig(prev => {
          const isSelected = prev.target_courses.includes(courseStr);
          if (isSelected) return { ...prev, target_courses: prev.target_courses.filter(c => c !== courseStr) };
          else return { ...prev, target_courses: [...prev.target_courses, courseStr] };
      });
  };

  const selectAllCourses = () => {
      if (formConfig.target_courses.length === availableCourses.length) setFormConfig(prev => ({...prev, target_courses: []}));
      else setFormConfig(prev => ({...prev, target_courses: availableCourses}));
  };

  const toggleDefaultFee = (category) => {
      setFeeSetup(prev => {
          const newSetup = { ...prev };
          if (newSetup[category]) delete newSetup[category];
          else newSetup[category] = { amount: '', due_date: '', description: '' };
          return newSetup;
      });
  };

  const updateDefaultFee = (category, field, value) => {
      setFeeSetup(prev => ({ ...prev, [category]: { ...prev[category], [field]: value } }));
  };

  const addCustomFee = () => setCustomFees([...customFees, { id: Date.now(), category: '', amount: '', due_date: '', description: '' }]);
  const updateCustomFee = (id, field, value) => setCustomFees(customFees.map(f => f.id === id ? { ...f, [field]: value } : f));
  const removeCustomFee = (id) => setCustomFees(customFees.filter(f => f.id !== id));

  const groupedFeeMasters = useMemo(() => {
      const courseFeesMap = {};
      feeStructures.forEach(fee => {
          const key = `${fee.school_code}|||${fee.stream_name}|||${fee.course_name}|||${fee.school_name || fee.school_code}`;
          if (!courseFeesMap[key]) courseFeesMap[key] = [];
          courseFeesMap[key].push(fee);
      });

      const smartGroups = {};
      Object.keys(courseFeesMap).forEach(key => {
          const fees = courseFeesMap[key];
          const [school_code, stream_name, course_name, school_name] = key.split('|||');

          const signature = fees
              .map(f => `${f.fee_category}:${parseFloat(f.amount).toFixed(2)}:${f.due_date || 'N/A'}`)
              .sort()
              .join('###');

          const masterKey = `${school_code}___${signature}`;

          if (!smartGroups[masterKey]) {
              smartGroups[masterKey] = {
                  idKey: masterKey,
                  school_code,
                  school_name,
                  courses: [], 
                  total_items: fees.length,
                  total_amount: fees.reduce((sum, f) => sum + parseFloat(f.amount), 0),
                  raw_fees: fees 
              };
          }
          smartGroups[masterKey].courses.push({ stream_name, course_name });
      });

      return Object.values(smartGroups);
  }, [feeStructures]);

  const handleEditMaster = (group) => {
      const target_courses = group.courses.map(c => `${c.stream_name} - ${c.course_name}`);
      
      setFormConfig({
          school_code: group.school_code,
          target_courses: target_courses
      });

      const setup = {};
      const custom = [];
      
      group.raw_fees.forEach(fee => {
          if (defaultFeeCategories.includes(fee.fee_category)) {
              setup[fee.fee_category] = { amount: fee.amount, due_date: fee.due_date ? new Date(fee.due_date).toISOString().split('T')[0] : '', description: fee.description || '' };
          } else {
              custom.push({ id: Math.random(), category: fee.fee_category, amount: fee.amount, due_date: fee.due_date ? new Date(fee.due_date).toISOString().split('T')[0] : '', description: fee.description || '' });
          }
      });
      
      setFeeSetup(setup);
      setCustomFees(custom);
      setShowForm(true);
      window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDeleteMaster = async (group) => {
      if(window.confirm(`Delete the Fee Master configuration for these ${group.courses.length} course(s) in ${group.school_name}?`)) {
          try {
              const target_courses = group.courses.map(c => `${c.stream_name} - ${c.course_name}`);
              const res = await fetch(`http://localhost:5000/api/fee-structures/bulk-delete`, { 
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ school_code: group.school_code, target_courses })
              });
              if (res.ok) fetchData();
          } catch(err) { alert("Error deleting record."); }
      }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    const finalFeesArray = Object.keys(feeSetup).map(category => ({
        fee_category: category, amount: feeSetup[category].amount, due_date: feeSetup[category].due_date, description: feeSetup[category].description
    }));

    customFees.forEach(f => {
        if (f.category.trim() && f.amount) {
            finalFeesArray.push({ fee_category: f.category.trim(), amount: f.amount, due_date: f.due_date, description: f.description });
        }
    });

    if(finalFeesArray.length === 0) { alert("Please enable and configure at least one fee."); return; }
    if(finalFeesArray.some(f => !f.amount || f.amount <= 0)) { alert("Please enter a valid amount for all enabled fees."); return; }

    setFormLoading(true);

    const payload = {
        school_code: formConfig.school_code,
        target_courses: formConfig.target_courses,
        fees: finalFeesArray
    };

    try {
      const response = await fetch('http://localhost:5000/api/fee-structures/bulk', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (response.ok) {
        alert(`Successfully applied fee rules to ${formConfig.target_courses.length} course(s)!`);
        setShowForm(false);
        setFeeSetup({});
        setCustomFees([]);
        setFormConfig({ school_code: '', target_courses: [] });
        fetchData(); 
      } else {
        alert('Failed to save fee structure.');
      }
    } catch (err) { alert('Server Connection Error.'); } 
    finally { setFormLoading(false); }
  };

  const displayGroups = viewSchoolFilter ? groupedFeeMasters.filter(g => g.school_code === viewSchoolFilter) : groupedFeeMasters;

  return (
    <div className="space-y-6 animate-fade-in font-sans">
      
      {/* HEADER */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center bg-white p-6 rounded-2xl shadow-sm border border-gray-100 gap-4">
        <div>
          <h2 className="text-2xl font-extrabold text-gray-900 flex items-center gap-3">
              <span className="bg-green-100 text-green-600 p-2 rounded-xl text-xl">💳</span> Master Fee Builder
          </h2>
          <p className="text-gray-500 text-sm mt-1">Configure stacked payment schedules for multiple courses at once.</p>
        </div>
        <button 
          onClick={() => { setShowForm(!showForm); setFeeSetup({}); setCustomFees([]); setFormConfig({school_code: '', target_courses: []}); }}
          className={`${showForm ? 'bg-red-50 text-red-600 hover:bg-red-100' : 'bg-blue-600 text-white hover:bg-blue-700 shadow-md'} px-6 py-3 rounded-xl font-bold transition-all`}
        >
          {showForm ? 'Cancel Editor' : '+ Build New Fee Master'}
        </button>
      </div>

      {/* BULK EDITOR FORM */}
      {showForm && (
        <div className="bg-white p-6 md:p-8 rounded-2xl shadow-xl border border-blue-200 animate-fade-in relative overflow-hidden">
          <div className="absolute top-0 left-0 w-full h-2 bg-blue-600"></div>
          <h3 className="text-xl font-extrabold text-gray-900 mb-6">Fee Setup Wizard</h3>
          
          <form onSubmit={handleSubmit} className="space-y-8">
            
            <div className="bg-blue-50/50 p-6 rounded-xl border border-blue-100 space-y-4">
                 <div>
                     <label className="text-sm font-bold text-blue-900 uppercase block mb-2">1. Select Target School <span className="text-red-500">*</span></label>
                     <select required value={formConfig.school_code} onChange={(e) => setFormConfig({school_code: e.target.value, target_courses: []})} className="w-full md:w-1/2 p-3 border border-blue-200 rounded-lg bg-white font-bold text-gray-800 shadow-sm focus:ring-2 focus:ring-blue-500">
                        <option value="">-- Select School --</option>
                        {schools.map(school => (<option key={school.code} value={school.code}>{school.name}</option>))}
                     </select>
                 </div>
                 
                 {formConfig.school_code && availableCourses.length > 0 && (
                     <div className="animate-fade-in bg-white p-4 rounded-xl border border-blue-200 shadow-sm">
                         <div className="flex justify-between items-center mb-3 border-b pb-2">
                             <label className="text-sm font-bold text-blue-900 uppercase">2. Select Applicable Courses <span className="text-red-500">*</span></label>
                             <button type="button" onClick={selectAllCourses} className="text-xs font-bold text-blue-600 hover:text-blue-800 bg-blue-50 px-3 py-1 rounded-md">
                                 {formConfig.target_courses.length === availableCourses.length ? 'Deselect All' : 'Select All'}
                             </button>
                         </div>
                         <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                             {availableCourses.map(courseStr => {
                                 const isChecked = formConfig.target_courses.includes(courseStr);
                                 return (
                                     <label key={courseStr} className={`flex items-center gap-3 p-3 rounded-lg border cursor-pointer transition-all ${isChecked ? 'bg-blue-600 text-white border-blue-700 shadow-md' : 'bg-gray-50 text-gray-700 hover:bg-blue-50 border-gray-200'}`}>
                                         <input type="checkbox" className="hidden" checked={isChecked} onChange={() => toggleCourse(courseStr)} />
                                         <span className="font-bold text-sm">{courseStr}</span>
                                     </label>
                                 );
                             })}
                         </div>
                     </div>
                 )}
                 {formConfig.school_code && availableCourses.length === 0 && (
                     <div className="text-red-500 font-bold p-4 bg-red-50 rounded-xl">No courses have been assigned to this school yet. Please go to Manage Schools to assign courses first.</div>
                 )}
            </div>

            {formConfig.target_courses.length > 0 && (
                <div className="space-y-6 animate-fade-in">
                    <div className="bg-gray-50 p-6 rounded-2xl border border-gray-200">
                        <h4 className="font-extrabold text-gray-800 mb-4 flex items-center gap-2"><span className="text-xl">📋</span> Standard Fee Categories</h4>
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                            {defaultFeeCategories.map(category => {
                                const isEnabled = !!feeSetup[category];
                                return (
                                    <div key={category} className={`p-4 rounded-xl border transition-all ${isEnabled ? 'bg-white border-green-400 shadow-md' : 'bg-white border-gray-200 hover:border-gray-300'}`}>
                                        <label className="flex items-center gap-3 cursor-pointer mb-3">
                                            <input type="checkbox" checked={isEnabled} onChange={() => toggleDefaultFee(category)} className="w-5 h-5 text-green-600 rounded cursor-pointer" />
                                            <span className={`font-bold ${isEnabled ? 'text-green-700' : 'text-gray-600'}`}>{category}</span>
                                        </label>
                                        {isEnabled && (
                                            <div className="grid grid-cols-2 gap-4 animate-fade-in pl-8">
                                                <div><label className="text-[10px] font-bold text-gray-500 uppercase">Amount (₹)</label><input required type="number" min="0" step="0.01" value={feeSetup[category].amount} onChange={(e) => updateDefaultFee(category, 'amount', e.target.value)} className="w-full p-2 border border-green-300 rounded font-bold text-green-800 mt-1 bg-green-50" placeholder="0.00" /></div>
                                                <div><label className="text-[10px] font-bold text-gray-500 uppercase">Due Date</label><input type="date" required value={feeSetup[category].due_date} onChange={(e) => updateDefaultFee(category, 'due_date', e.target.value)} className="w-full p-2 border border-green-300 rounded text-sm font-bold text-gray-800 mt-1" /></div>
                                            </div>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    </div>

                    <div className="bg-orange-50/30 p-6 rounded-2xl border border-orange-200">
                        <div className="flex justify-between items-center mb-4">
                            <h4 className="font-extrabold text-orange-900 flex items-center gap-2"><span className="text-xl">✨</span> Custom / Other Fees</h4>
                            <button type="button" onClick={addCustomFee} className="bg-orange-500 hover:bg-orange-600 text-white font-bold px-4 py-2 rounded-lg text-sm transition-colors shadow-sm">
                                + Add Custom Fee Type
                            </button>
                        </div>
                        
                        <div className="space-y-3">
                            {customFees.map((fee) => (
                                <div key={fee.id} className="bg-white p-4 rounded-xl border border-orange-300 shadow-sm flex flex-col md:flex-row gap-4 animate-fade-in relative pr-12">
                                    <button type="button" onClick={() => removeCustomFee(fee.id)} className="absolute right-4 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-red-500 font-extrabold text-xl">&times;</button>
                                    <div className="flex-1"><label className="text-[10px] font-bold text-orange-600 uppercase">Fee Name</label><input required type="text" placeholder="e.g. Sports Fee" value={fee.category} onChange={(e) => updateCustomFee(fee.id, 'category', e.target.value)} className="w-full p-2 border border-gray-300 rounded font-bold text-gray-800 mt-1" /></div>
                                    <div className="w-full md:w-32"><label className="text-[10px] font-bold text-orange-600 uppercase">Amount (₹)</label><input required type="number" min="0" step="0.01" value={fee.amount} onChange={(e) => updateCustomFee(fee.id, 'amount', e.target.value)} className="w-full p-2 border border-gray-300 rounded font-bold text-green-700 mt-1" /></div>
                                    <div className="w-full md:w-40"><label className="text-[10px] font-bold text-orange-600 uppercase">Due Date</label><input type="date" required value={fee.due_date} onChange={(e) => updateCustomFee(fee.id, 'due_date', e.target.value)} className="w-full p-2 border border-gray-300 rounded text-sm font-bold text-gray-800 mt-1" /></div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            )}

            <button type="submit" disabled={formLoading || formConfig.target_courses.length === 0} className="w-full bg-blue-700 hover:bg-blue-800 text-white font-extrabold py-5 rounded-xl shadow-lg transition-transform transform hover:-translate-y-1 text-lg disabled:opacity-50 disabled:cursor-not-allowed">
                {formLoading ? 'Processing Bulk Save...' : `💾 Apply Configuration to ${formConfig.target_courses.length} Course(s)`}
            </button>
          </form>
        </div>
      )}

      {/* SMART STACKED DATA TABLE */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        
        <div className="p-6 border-b border-gray-100 bg-gray-50 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div className="flex items-center gap-3">
                <span className="text-xl">📊</span>
                <h3 className="font-extrabold text-gray-800">Established Fee Masters</h3>
            </div>
            
            <select value={viewSchoolFilter} onChange={(e) => setViewSchoolFilter(e.target.value)} className="p-2 border border-gray-300 rounded-lg text-sm font-bold text-gray-700 shadow-sm bg-white">
                <option value="">Filter by School (All)</option>
                {schools.map(s => <option key={s.code} value={s.code}>{s.name}</option>)}
            </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-white border-b-2 border-gray-200 text-gray-500 text-[10px] uppercase tracking-widest">
                <th className="p-5 font-bold">School Institution</th>
                <th className="p-5 font-bold">Stacked Courses</th>
                <th className="p-5 font-bold text-center">Fees Configured</th>
                <th className="p-5 font-bold text-right">Total Value</th>
                <th className="p-5 font-bold text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {loading ? (
                <tr><td colSpan="5" className="p-8 text-center text-gray-400 font-bold">Loading configurations...</td></tr>
              ) : displayGroups.length === 0 ? (
                <tr><td colSpan="5" className="p-12 text-center text-gray-400 font-medium">No master fee setups found.</td></tr>
              ) : (
                displayGroups.map((group) => (
                  <tr key={group.idKey} className="hover:bg-blue-50/30 transition-colors">
                    <td className="p-5 align-top">
                      <div className="font-extrabold text-gray-900">{group.school_name}</div>
                      <div className="text-xs font-mono text-blue-600 mt-1">Code: {group.school_code}</div>
                    </td>
                    <td className="p-5">
                      <div className="flex flex-wrap gap-2 max-w-sm">
                          {group.courses.map((c, idx) => (
                              <span key={idx} className="bg-purple-50 text-purple-800 px-3 py-1.5 rounded-lg text-xs font-bold border border-purple-200 flex flex-col shadow-sm">
                                  <span className="text-[9px] text-purple-500 uppercase tracking-widest leading-none mb-0.5">{c.stream_name}</span>
                                  <span>{c.course_name}</span>
                              </span>
                          ))}
                      </div>
                    </td>
                    <td className="p-5 text-center align-top">
                      <span className="bg-blue-100 text-blue-800 font-bold px-3 py-1 rounded-full text-xs shadow-sm">
                          {group.total_items} Types
                      </span>
                    </td>
                    <td className="p-5 text-right align-top">
                      <div className="font-extrabold text-lg text-green-700">₹{group.total_amount.toLocaleString('en-IN')}</div>
                    </td>
                    <td className="p-5 text-center align-top">
                        <div className="flex items-center justify-center gap-2">
                            <button onClick={() => handleEditMaster(group)} title="Edit Configuration" className="flex items-center justify-center w-10 h-10 bg-orange-50 text-orange-600 rounded-lg hover:bg-orange-100 hover:scale-105 transition-all">
                                ✏️
                            </button>
                            <button onClick={() => handleDeleteMaster(group)} title="Delete Configuration" className="flex items-center justify-center w-10 h-10 bg-red-50 text-red-600 rounded-lg hover:bg-red-100 hover:scale-105 transition-all">
                                🗑️
                            </button>
                        </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}