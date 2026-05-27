"use client";
import React, { useState, useEffect, useMemo } from 'react';

export default function SchoolFeeBuilder() {
  const [school, setSchool] = useState(null);
  const [feeStructures, setFeeStructures] = useState([]);
  const [authorizedCourses, setAuthorizedCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  
  const [showForm, setShowForm] = useState(false);
  const [formLoading, setFormLoading] = useState(false);
  
  const [editingSignature, setEditingSignature] = useState(null);

  const [formConfig, setFormConfig] = useState({ target_courses: [] });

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
    const stored = localStorage.getItem('cfac_school_admin');
    if (!stored) {
        window.location.href = '/school-portal/login';
        return;
    }
    const parsedSchool = JSON.parse(stored);
    setSchool(parsedSchool);
    fetchData(parsedSchool);
  }, []);

  const fetchData = async (currentSchool) => {
    try {
        const schoolRes = await fetch(`https://cfac.in/api/schools/code/${currentSchool.code}`);
        if (schoolRes.ok) {
            const liveSchool = await schoolRes.json();
            if (liveSchool && liveSchool.courses_offered) {
                let raw = liveSchool.courses_offered;
                while (typeof raw === 'string') { try { raw = JSON.parse(raw); } catch(e) { break; } }
                if (Array.isArray(raw) && raw.length > 0 && raw.every(item => typeof item === 'string' && item.length === 1)) {
                    try { raw = JSON.parse(raw.join('')); } catch(e) {}
                }
                if (Array.isArray(raw)) {
                    setAuthorizedCourses(raw.filter(c => typeof c === 'string' && c.length > 2));
                }
            }
        }

        const res = await fetch(`https://cfac.in/api/fee-structures?t=${new Date().getTime()}`, {
            headers: { 'Cache-Control': 'no-cache', 'Pragma': 'no-cache' }
        });
        
        if (res.ok) {
            const allFees = await res.json();
            const myFees = allFees.filter(f => f.school_code === currentSchool.code);

            // =========================================================================
            // THE AUTO-HEALER: Silently cleans Database Duplicates (Turns 22 back to 11)
            // =========================================================================
            const cleanedFeesMap = {};
            myFees.forEach(fee => {
                const uniqueKey = `${fee.stream_name}_${fee.course_name}_${fee.fee_category}`;
                cleanedFeesMap[uniqueKey] = fee; // Overwrites older duplicates
            });
            const deduplicatedFees = Object.values(cleanedFeesMap);

            setFeeStructures(deduplicatedFees);
        }
    } catch (error) {
      console.error("API Error:", error);
    } finally {
      setLoading(false);
    }
  };

  // =========================================================================
  // THE SMART STACKING ALGORITHM
  // =========================================================================
  const groupedFeeMasters = useMemo(() => {
      const courseFeesMap = {};
      feeStructures.forEach(fee => {
          // PERFECT SYNC: Group by EXACT string (e.g. "Art & Craft - FAD I")
          const key = `${fee.stream_name} - ${fee.course_name}`;
          if (!courseFeesMap[key]) courseFeesMap[key] = [];
          courseFeesMap[key].push(fee);
      });

      const smartGroups = {};
      Object.keys(courseFeesMap).forEach(courseStr => {
          const fees = courseFeesMap[courseStr];
          const signature = fees
              .map(f => `${f.fee_category}:${parseFloat(f.amount).toFixed(2)}:${f.due_date || 'N/A'}`)
              .sort()
              .join('###');

          if (!smartGroups[signature]) {
              smartGroups[signature] = {
                  signature,
                  courses: [], 
                  total_items: fees.length,
                  total_amount: fees.reduce((sum, f) => sum + parseFloat(f.amount), 0),
                  raw_fees: fees 
              };
          }
          smartGroups[signature].courses.push(courseStr);
      });

      return Object.values(smartGroups);
  }, [feeStructures]);

  // =========================================================================
  // DUPLICATION PREVENTION LOGIC
  // =========================================================================
  const allAssignedCourses = useMemo(() => {
      // Keeps full string format "Art & Craft - FAD I"
      return [...new Set(feeStructures.map(f => `${f.stream_name} - ${f.course_name}`))];
  }, [feeStructures]);

  const coursesInEdit = useMemo(() => {
      if (!editingSignature) return [];
      const group = groupedFeeMasters.find(g => g.signature === editingSignature);
      return group ? group.courses : [];
  }, [editingSignature, groupedFeeMasters]);

  const availableToSelect = useMemo(() => {
      return authorizedCourses.filter(c => !allAssignedCourses.includes(c) || coursesInEdit.includes(c));
  }, [authorizedCourses, allAssignedCourses, coursesInEdit]);


  const resetForm = () => {
      setShowForm(false);
      setFeeSetup({});
      setCustomFees([]);
      setFormConfig({ target_courses: [] });
      setEditingSignature(null);
  };

  const toggleCourse = (courseStr) => {
      setFormConfig(prev => {
          const isSelected = prev.target_courses.includes(courseStr);
          if (isSelected) return { ...prev, target_courses: prev.target_courses.filter(c => c !== courseStr) };
          else return { ...prev, target_courses: [...prev.target_courses, courseStr] };
      });
  };

  const selectAllCourses = () => {
      if (formConfig.target_courses.length === availableToSelect.length) {
          setFormConfig({ target_courses: [] });
      } else {
          setFormConfig({ target_courses: availableToSelect });
      }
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

  const handleEditMaster = (group) => {
      setEditingSignature(group.signature);
      setFormConfig({ target_courses: group.courses });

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
      if(window.confirm(`Are you sure you want to delete this fee structure for ${group.courses.length} course(s)? Students will no longer see fees for these courses.`)) {
          try {
              const res = await fetch(`https://cfac.in/api/fee-structures/bulk-delete`, { 
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ school_code: school.code, target_courses: group.courses })
              });
              if (res.ok) fetchData(school);
          } catch(err) { alert("Error deleting record."); }
      }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const finalFeesArray = Object.keys(feeSetup).map(category => ({
        fee_category: category, 
        amount: feeSetup[category].amount, 
        due_date: feeSetup[category].due_date, 
        description: feeSetup[category].description || ''
    }));

    customFees.forEach(f => {
        if (f.category.trim() && f.amount) {
            finalFeesArray.push({ 
                fee_category: f.category.trim(), 
                amount: f.amount, 
                due_date: f.due_date, 
                description: f.description || ''
            });
        }
    });

    if(finalFeesArray.length === 0) { alert("Please enable and configure at least one fee."); return; }
    if(finalFeesArray.some(f => !f.amount || f.amount <= 0)) { alert("Please enter a valid amount for all enabled fees."); return; }

    setFormLoading(true);

    const payload = {
        school_code: school.code,
        target_courses: formConfig.target_courses,
        fees: finalFeesArray
    };

    try {
      // The API naturally handles the deletion and insertion for us automatically.
      const response = await fetch('https://cfac.in/api/fee-structures/bulk', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (response.ok) {
        resetForm();
        fetchData(school); 
      } else {
        alert('Failed to save fee structure. Ensure the backend accepts bulk inserts.');
      }
    } catch (err) { alert('Server Connection Error.'); } 
    finally { setFormLoading(false); }
  };

  if (loading) return <div className="py-20 text-center text-emerald-600 font-bold animate-pulse text-lg">Loading Fee Configurations...</div>;

  return (
    <div className="max-w-7xl mx-auto space-y-6 animate-fade-in font-sans pb-12">
      
      {/* HEADER */}
      <div className="bg-white p-6 md:p-8 rounded-3xl shadow-sm border border-slate-200 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 relative overflow-hidden">
        <div className="absolute top-0 left-0 w-2 h-full bg-emerald-500"></div>
        <div>
          <h2 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
              <span className="text-3xl">💳</span> Fee Master Builder
          </h2>
          <p className="text-slate-500 font-medium mt-1">Configure stacked payment schedules strictly mapped to your courses.</p>
        </div>
        <button 
          onClick={showForm ? resetForm : () => { resetForm(); setShowForm(true); }}
          className={`${showForm ? 'bg-red-50 text-red-600 hover:bg-red-100' : 'bg-emerald-600 text-white hover:bg-emerald-700 shadow-md'} px-6 py-3.5 rounded-xl font-bold transition-all`}
        >
          {showForm ? 'Cancel Editor' : '➕ Build New Fee Master'}
        </button>
      </div>

      {/* BULK EDITOR FORM */}
      {showForm && (
        <div className="bg-emerald-50/50 p-6 md:p-8 rounded-3xl shadow-inner border border-emerald-200 animate-fade-in relative">
          <div className="flex justify-between items-center mb-6 border-b border-emerald-100 pb-4">
              <h3 className="text-xl font-black text-slate-800">
                  {editingSignature ? 'Edit Existing Master' : 'New Fee Configuration'}
              </h3>
              <p className="text-sm font-bold text-emerald-700 bg-white px-4 py-1.5 rounded-lg shadow-sm border border-emerald-100">🏫 {school?.name}</p>
          </div>
          
          <form onSubmit={handleSubmit} className="space-y-8">
            
            {/* Target Selection with Duplication Lock */}
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
                 {authorizedCourses.length > 0 ? (
                     <div className="animate-fade-in">
                         <div className="flex justify-between items-center mb-4">
                             <label className="text-xs font-black text-slate-500 uppercase tracking-widest">Assign Courses to this Master <span className="text-red-500">*</span></label>
                             {availableToSelect.length > 0 && (
                                 <button type="button" onClick={selectAllCourses} className="text-[10px] font-black uppercase tracking-widest text-emerald-600 hover:text-emerald-800 bg-emerald-50 px-3 py-1.5 rounded-md border border-emerald-100">
                                     {formConfig.target_courses.length === availableToSelect.length ? 'Deselect Available' : 'Select All Available'}
                                 </button>
                             )}
                         </div>
                         
                         <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
                             {authorizedCourses.map(courseStr => {
                                 const isAssignedGlobally = allAssignedCourses.includes(courseStr);
                                 const isBeingEdited = editingSignature && coursesInEdit.includes(courseStr);
                                 
                                 // The course is locked if it's already assigned to a DIFFERENT master plan
                                 const isLocked = isAssignedGlobally && !isBeingEdited;
                                 const isChecked = formConfig.target_courses.includes(courseStr);

                                 if (isLocked) {
                                     return (
                                         <div key={courseStr} title="Already assigned to another Fee Master" className="flex items-center gap-3 p-3 rounded-xl border-2 border-slate-100 bg-slate-50 text-slate-400 cursor-not-allowed opacity-75">
                                             <span className="text-lg">🔒</span>
                                             <span className="font-bold text-xs line-through">{courseStr.replace('Art & Craft - ', '')}</span>
                                         </div>
                                     );
                                 }

                                 return (
                                     <label key={courseStr} className={`flex items-center gap-3 p-3 rounded-xl border-2 cursor-pointer transition-all ${isChecked ? 'bg-emerald-50 border-emerald-500 text-emerald-900 shadow-sm' : 'bg-white text-slate-600 hover:bg-slate-50 border-slate-200'}`}>
                                         <input type="checkbox" className="hidden" checked={isChecked} onChange={() => toggleCourse(courseStr)} />
                                         <span className="font-bold text-xs">{courseStr.replace('Art & Craft - ', '')}</span>
                                     </label>
                                 );
                             })}
                         </div>
                     </div>
                 ) : (
                     <div className="text-amber-600 font-bold p-6 bg-amber-50 rounded-xl border border-amber-200 text-center">
                        ⚠️ No courses are currently authorized for your school. Please contact CFAC HQ.
                     </div>
                 )}
                 {authorizedCourses.length > 0 && availableToSelect.length === 0 && !editingSignature && (
                     <div className="text-emerald-600 font-bold p-4 bg-emerald-50 rounded-xl border border-emerald-200 text-sm mt-4 text-center">
                         All your authorized courses have already been assigned to Fee Masters! You must edit or delete existing ones to make changes.
                     </div>
                 )}
            </div>

            {/* The Fee Configuration */}
            {formConfig.target_courses.length > 0 && (
                <div className="space-y-6 animate-fade-in">
                    
                    {/* STANDARD FEES */}
                    <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
                        <h4 className="font-black text-slate-800 mb-5 flex items-center gap-2"><span className="text-xl">📋</span> Standard Fee Categories</h4>
                        <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-4">
                            {defaultFeeCategories.map(category => {
                                const isEnabled = !!feeSetup[category];
                                return (
                                    <div key={category} className={`p-4 rounded-2xl border-2 transition-all ${isEnabled ? 'bg-emerald-50/30 border-emerald-400 shadow-sm' : 'bg-slate-50 border-transparent hover:border-slate-200'}`}>
                                        <label className="flex items-center gap-3 cursor-pointer mb-3">
                                            <input type="checkbox" checked={isEnabled} onChange={() => toggleDefaultFee(category)} className="w-5 h-5 accent-emerald-600 rounded cursor-pointer" />
                                            <span className={`font-bold text-sm ${isEnabled ? 'text-emerald-800' : 'text-slate-500'}`}>{category}</span>
                                        </label>
                                        {isEnabled && (
                                            <div className="grid grid-cols-2 gap-3 animate-fade-in pt-2 border-t border-emerald-100/50">
                                                <div><label className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Amount (₹)</label><input required type="number" min="0" step="0.01" value={feeSetup[category].amount} onChange={(e) => updateDefaultFee(category, 'amount', e.target.value)} className="w-full p-2 border border-emerald-200 rounded-lg font-black text-emerald-700 mt-1 bg-white outline-none focus:ring-2 focus:ring-emerald-500" placeholder="0.00" /></div>
                                                <div><label className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Due Date</label><input type="date" required value={feeSetup[category].due_date} onChange={(e) => updateDefaultFee(category, 'due_date', e.target.value)} className="w-full p-2 border border-emerald-200 rounded-lg text-xs font-bold text-slate-700 mt-1 bg-white outline-none focus:ring-2 focus:ring-emerald-500" /></div>
                                            </div>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    </div>

                    {/* CUSTOM FEES */}
                    <div className="bg-amber-50/50 p-6 rounded-2xl border border-amber-200 shadow-sm">
                        <div className="flex justify-between items-center mb-5">
                            <h4 className="font-black text-amber-900 flex items-center gap-2"><span className="text-xl">✨</span> Custom / Other Fees</h4>
                            <button type="button" onClick={addCustomFee} className="bg-amber-500 hover:bg-amber-600 text-white font-bold px-4 py-2 rounded-xl text-xs transition-colors shadow-sm uppercase tracking-widest">
                                + Add Custom Fee
                            </button>
                        </div>
                        
                        <div className="space-y-3">
                            {customFees.map((fee) => (
                                <div key={fee.id} className="bg-white p-4 rounded-xl border border-amber-200 shadow-sm flex flex-col lg:flex-row gap-4 animate-fade-in relative lg:pr-12 items-start lg:items-center">
                                    <button type="button" onClick={() => removeCustomFee(fee.id)} className="absolute right-4 top-4 lg:top-1/2 lg:transform lg:-translate-y-1/2 text-slate-300 hover:text-red-500 font-black text-xl">✕</button>
                                    
                                    <div className="flex-1 w-full"><label className="text-[9px] font-black text-amber-600 uppercase tracking-widest">Fee Name</label><input required type="text" placeholder="e.g. Sports Fee" value={fee.category} onChange={(e) => updateCustomFee(fee.id, 'category', e.target.value)} className="w-full p-3 border border-slate-200 rounded-lg font-bold text-slate-800 mt-1 outline-none focus:ring-2 focus:ring-amber-500" /></div>
                                    
                                    <div className="w-full lg:w-40"><label className="text-[9px] font-black text-amber-600 uppercase tracking-widest">Amount (₹)</label><input required type="number" min="0" step="0.01" value={fee.amount} onChange={(e) => updateCustomFee(fee.id, 'amount', e.target.value)} className="w-full p-3 border border-slate-200 rounded-lg font-black text-emerald-700 mt-1 outline-none focus:ring-2 focus:ring-amber-500" /></div>
                                    
                                    <div className="w-full lg:w-48"><label className="text-[9px] font-black text-amber-600 uppercase tracking-widest">Due Date</label><input type="date" required value={fee.due_date} onChange={(e) => updateCustomFee(fee.id, 'due_date', e.target.value)} className="w-full p-3 border border-slate-200 rounded-lg text-sm font-bold text-slate-700 mt-1 outline-none focus:ring-2 focus:ring-amber-500" /></div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            )}

            <button type="submit" disabled={formLoading || formConfig.target_courses.length === 0} className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-black py-5 rounded-2xl shadow-lg transition-transform transform hover:-translate-y-0.5 text-lg disabled:opacity-50 disabled:cursor-not-allowed">
                {formLoading ? 'Saving Structure...' : `💾 Save Master & Apply to ${formConfig.target_courses.length} Course(s)`}
            </button>
          </form>
        </div>
      )}

      {/* EXISTING MASTERS LIST */}
      <div className="bg-white rounded-3xl shadow-sm border border-slate-200 overflow-hidden">
        
        <div className="p-6 border-b border-slate-100 bg-slate-50">
            <h3 className="font-black text-slate-800 text-lg flex items-center gap-2">
                <span className="text-2xl">📊</span> Active Fee Configurations
            </h3>
        </div>

        <div className="p-6">
            {groupedFeeMasters.length === 0 ? (
                <div className="text-center p-12 bg-slate-50 rounded-2xl border-2 border-dashed border-slate-200">
                    <span className="text-5xl opacity-50 block mb-4">📭</span>
                    <h3 className="text-lg font-black text-slate-700">No Fee Masters Built</h3>
                    <p className="text-slate-500 mt-1 text-sm font-medium">Click "Build New Fee Master" above to configure your course fees.</p>
                </div>
            ) : (
                <div className="grid grid-cols-1 gap-6">
                    {groupedFeeMasters.map((group, index) => {
                        return (
                            <div key={index} className="border border-slate-200 rounded-2xl p-6 hover:shadow-md transition-shadow bg-white flex flex-col lg:flex-row gap-6">
                                
                                <div className="flex-1">
                                    <div className="flex items-center gap-3 mb-4">
                                        <span className="bg-emerald-100 text-emerald-800 font-black text-[10px] uppercase tracking-widest px-3 py-1.5 rounded-lg border border-emerald-200">
                                            ✅ Active Plan
                                        </span>
                                        <span className="bg-slate-100 text-slate-600 font-black text-[10px] uppercase tracking-widest px-3 py-1.5 rounded-lg">
                                            {group.total_items} Fee Rules
                                        </span>
                                    </div>
                                    
                                    <h4 className="text-xs font-black text-slate-400 uppercase tracking-widest mb-3">Courses Linked to this Setup:</h4>
                                    <div className="flex flex-wrap gap-2">
                                        {group.courses.map((c, idx) => (
                                            <span key={idx} className="bg-blue-50 text-blue-800 px-3 py-1.5 rounded-lg text-xs font-bold border border-blue-100 shadow-sm">
                                                🎯 {c.replace('Art & Craft - ', '')}
                                            </span>
                                        ))}
                                    </div>
                                </div>

                                <div className="lg:w-64 flex flex-col justify-between border-t lg:border-t-0 lg:border-l border-slate-100 pt-6 lg:pt-0 lg:pl-6">
                                    <div>
                                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Total Package Value</p>
                                        <div className="font-black text-3xl text-slate-900 tracking-tight">₹{group.total_amount.toLocaleString('en-IN')}</div>
                                    </div>
                                    
                                    <div className="flex items-center gap-2 mt-6">
                                        <button onClick={() => handleEditMaster(group)} className="flex-1 bg-amber-50 hover:bg-amber-500 text-amber-600 hover:text-white font-bold py-2.5 rounded-xl transition-colors text-sm shadow-sm">
                                            ✏️ Edit
                                        </button>
                                        <button onClick={() => handleDeleteMaster(group)} className="flex-1 bg-red-50 hover:bg-red-500 text-red-500 hover:text-white font-bold py-2.5 rounded-xl transition-colors text-sm shadow-sm">
                                            🗑️ Delete
                                        </button>
                                    </div>
                                </div>

                            </div>
                        );
                    })}
                </div>
            )}
        </div>
      </div>
    </div>
  );
}