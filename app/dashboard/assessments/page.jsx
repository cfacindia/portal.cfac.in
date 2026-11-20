"use client";
import React, { useState, useEffect } from 'react';
import { 
  MdSearch, MdAdd, MdClose, MdEdit, MdDeleteOutline, 
  MdOutlineAccessTime, MdPublic, MdVisibilityOff,
  MdDateRange, MdSettings, MdOutlineSchool, MdLayers, 
  MdAssignment, MdSave, MdOutlineDraw, MdAddCircleOutline
} from 'react-icons/md';

export default function AdminAssessmentsManager() {
  const [assessments, setAssessments] = useState([]);
  const [schools, setSchools] = useState([]);
  const [groupedCourses, setGroupedCourses] = useState({});
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  
  // Builder/Editor State
  const [isBuilderOpen, setIsBuilderOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  
  const [formData, setFormData] = useState({
      id: null,
      title: '',
      category: '1st Internal',
      description: '',
      is_enabled: true,
      valid_from: '',
      valid_until: '',
      target_schools: ['ALL'],
      hidden_schools: [],
      syllabus_blocks: []
  });

  useEffect(() => {
      fetchMasterData();
  }, []);

  const fetchMasterData = async () => {
      setLoading(true);
      try {
          const [assRes, schRes, streamRes] = await Promise.all([
              fetch('http://localhost:5000/api/assessments'),
              fetch('http://localhost:5000/api/schools'),
              fetch('http://localhost:5000/api/streams')
          ]);

          if (assRes.ok) setAssessments(await assRes.json());
          if (schRes.ok) setSchools(await schRes.json());
          
          if (streamRes.ok) {
              const streamData = await streamRes.json();
              const grouped = {};
              streamData.forEach(s => {
                  const streamName = s.category && s.category.trim() !== '' ? s.category : 'General';
                  const courseName = s.name;
                  if (!grouped[streamName]) grouped[streamName] = [];
                  if (!grouped[streamName].includes(courseName)) grouped[streamName].push(courseName);
              });
              setGroupedCourses(grouped);
          }
      } catch (err) {
          console.error("Failed to load master data", err);
      } finally {
          setLoading(false);
      }
  };

  const getStatus = (item) => {
      if (!item.is_enabled) return { label: "Disabled", color: "bg-slate-100 text-slate-600 border-slate-200" };
      
      const now = new Date();
      const from = item.valid_from ? new Date(item.valid_from) : null;
      const until = item.valid_until ? new Date(item.valid_until) : null;

      if (until && now > until) return { label: "Completed (Past)", color: "bg-slate-100 text-slate-600 border-slate-200" };
      if (from && now < from) return { label: "Upcoming", color: "bg-amber-100 text-amber-800 border-amber-200" };
      return { label: "Active (Live)", color: "bg-emerald-100 text-emerald-800 border-emerald-200" };
  };

  const formatForInput = (dateString) => {
      if (!dateString) return '';
      const d = new Date(dateString);
      d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
      return d.toISOString().slice(0, 16);
  };

  // =========================================================================
  // BUILDER LOGIC
  // =========================================================================
  const openNewBuilder = () => {
      setFormData({
          id: null, title: '', category: '1st Internal', description: '', is_enabled: true,
          valid_from: '', valid_until: '', target_schools: ['ALL'], hidden_schools: [], syllabus_blocks: []
      });
      setIsBuilderOpen(true);
  };

  const openEditBuilder = (item) => {
      let tSchools = ['ALL']; 
      let hSchools = [];
      let blocks = [];
      
      // FIX: MySQL JSON columns return as Objects, not strings. Safe parsing handles both.
      try { tSchools = typeof item.target_schools === 'string' ? JSON.parse(item.target_schools) : (item.target_schools || ['ALL']); } catch(e){}
      try { hSchools = typeof item.hidden_schools === 'string' ? JSON.parse(item.hidden_schools) : (item.hidden_schools || []); } catch(e){}
      try { blocks = typeof item.syllabus_data === 'string' ? JSON.parse(item.syllabus_data) : (item.syllabus_data || []); } catch(e){}

      // Migration: Convert legacy flat blocks to the new multi-assignment structure
      const processedBlocks = blocks.map(b => {
          if (!b.assignments) {
              return {
                  id: b.id, stream: b.stream, course: b.course, global_time: '', global_marks: '',
                  assignments: [{
                      id: Date.now() + Math.random(),
                      discipline: b.discipline || 'Drawing',
                      isCustomDiscipline: !['Drawing', 'Design', 'Coloring', 'Painting', 'Theory'].includes(b.discipline || 'Drawing'),
                      topics: b.topics || [],
                      task: b.task || '',
                      time: b.time || '',
                      marks: b.marks || ''
                  }]
              };
          }
          // Restore custom discipline toggle states for existing assignments
          const restoredAssignments = b.assignments.map(a => ({
              ...a,
              isCustomDiscipline: !['Drawing', 'Design', 'Coloring', 'Painting', 'Theory'].includes(a.discipline || 'Drawing')
          }));
          return { ...b, assignments: restoredAssignments };
      });

      setFormData({ 
          ...item,
          valid_from: formatForInput(item.valid_from),
          valid_until: formatForInput(item.valid_until),
          target_schools: tSchools,
          hidden_schools: hSchools,
          syllabus_blocks: processedBlocks
      });
      setIsBuilderOpen(true);
  };

  // FIX: Accurate Target School Toggling
  const toggleTargetSchool = (code) => {
      let current = [...formData.target_schools];
      
      if (code === 'ALL') {
          if (current.includes('ALL')) setFormData({ ...formData, target_schools: [] });
          else setFormData({ ...formData, target_schools: ['ALL'] });
          return;
      }
      
      current = current.filter(c => c !== 'ALL');
      if (current.includes(code)) current = current.filter(c => c !== code);
      else current.push(code);

      setFormData({ ...formData, target_schools: current });
  };

  // FIX: Accurate Hidden School Toggling
  const toggleHiddenSchool = (code) => {
      let current = [...formData.hidden_schools];
      if (current.includes(code)) current = current.filter(c => c !== code);
      else current.push(code);
      setFormData({ ...formData, hidden_schools: current });
  };

  // =========================================================================
  // MULTI-TASK SYLLABUS ENGINE
  // =========================================================================
  const addSyllabusBlock = () => {
      const availableStreams = Object.keys(groupedCourses);
      const defaultStream = availableStreams.length > 0 ? availableStreams[0] : '';
      const defaultCourse = defaultStream && groupedCourses[defaultStream].length > 0 ? groupedCourses[defaultStream][0] : '';

      setFormData(prev => ({
          ...prev,
          syllabus_blocks: [
              ...prev.syllabus_blocks,
              { 
                  id: Date.now(), stream: defaultStream, course: defaultCourse, global_time: '', global_marks: '',
                  assignments: [
                      { id: Date.now() + 1, discipline: 'Drawing', isCustomDiscipline: false, topics: [], task: '', time: '', marks: '' }
                  ]
              }
          ]
      }));
  };

  const updateSyllabusBlock = (id, field, value) => {
      setFormData(prev => ({
          ...prev,
          syllabus_blocks: prev.syllabus_blocks.map(b => {
              if (b.id === id) {
                  if (field === 'stream') {
                      const newCourses = groupedCourses[value] || [];
                      return { ...b, stream: value, course: newCourses.length > 0 ? newCourses[0] : '' };
                  }
                  return { ...b, [field]: value };
              }
              return b;
          })
      }));
  };

  const removeSyllabusBlock = (id) => {
      setFormData(prev => ({ ...prev, syllabus_blocks: prev.syllabus_blocks.filter(b => b.id !== id) }));
  };

  const addAssignment = (blockId) => {
      setFormData(prev => ({
          ...prev,
          syllabus_blocks: prev.syllabus_blocks.map(b => {
              if (b.id === blockId) {
                  return {
                      ...b,
                      assignments: [...b.assignments, { id: Date.now(), discipline: 'Drawing', isCustomDiscipline: false, topics: [], task: '', time: '', marks: '' }]
                  };
              }
              return b;
          })
      }));
  };

  const updateAssignment = (blockId, assignmentId, field, value) => {
      setFormData(prev => ({
          ...prev,
          syllabus_blocks: prev.syllabus_blocks.map(b => {
              if (b.id === blockId) {
                  return {
                      ...b,
                      assignments: b.assignments.map(a => a.id === assignmentId ? { ...a, [field]: value } : a)
                  };
              }
              return b;
          })
      }));
  };

  const removeAssignment = (blockId, assignmentId) => {
      setFormData(prev => ({
          ...prev,
          syllabus_blocks: prev.syllabus_blocks.map(b => {
              if (b.id === blockId) {
                  return { ...b, assignments: b.assignments.filter(a => a.id !== assignmentId) };
              }
              return b;
          })
      }));
  };

  const handleTopicKeyDown = (e, blockId, assignmentId) => {
      if (e.key === 'Enter' && e.target.value.trim() !== '') {
          e.preventDefault();
          const newTopic = e.target.value.trim();
          setFormData(prev => ({
              ...prev,
              syllabus_blocks: prev.syllabus_blocks.map(b => {
                  if (b.id === blockId) {
                      return {
                          ...b,
                          assignments: b.assignments.map(a => 
                              a.id === assignmentId ? { ...a, topics: [...a.topics, newTopic] } : a
                          )
                      };
                  }
                  return b;
              })
          }));
          e.target.value = '';
      }
  };

  const removeTopic = (blockId, assignmentId, topicIndex) => {
      setFormData(prev => ({
          ...prev,
          syllabus_blocks: prev.syllabus_blocks.map(b => {
              if (b.id === blockId) {
                  return {
                      ...b,
                      assignments: b.assignments.map(a => 
                          a.id === assignmentId ? { ...a, topics: a.topics.filter((_, i) => i !== topicIndex) } : a
                      )
                  };
              }
              return b;
          })
      }));
  };

  // =========================================================================
  // API SAVING
  // =========================================================================
  const handleSave = async () => {
      setIsSaving(true);
      const currentUser = JSON.parse(localStorage.getItem('cfac_user') || '{}');
      const adminName = currentUser.name || currentUser.full_name || 'Admin';

      // Strip UI-only state before saving to database
      const cleanSyllabusBlocks = formData.syllabus_blocks.map(block => ({
          ...block,
          assignments: block.assignments.map(a => {
              const { isCustomDiscipline, ...cleanA } = a;
              return cleanA;
          })
      }));

      const payload = {
          title: formData.title,
          category: formData.category,
          description: formData.description,
          is_enabled: formData.is_enabled,
          valid_from: formData.valid_from ? new Date(formData.valid_from).toISOString() : null,
          valid_until: formData.valid_until ? new Date(formData.valid_until).toISOString() : null,
          target_schools: JSON.stringify(formData.target_schools),
          hidden_schools: JSON.stringify(formData.hidden_schools),
          syllabus_data: JSON.stringify(cleanSyllabusBlocks),
          admin_name: adminName
      };

      const url = formData.id ? `http://localhost:5000/api/assessments/${formData.id}` : 'http://localhost:5000/api/assessments';
      const method = formData.id ? 'PUT' : 'POST';

      try {
          const res = await fetch(url, {
              method: method,
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(payload)
          });

          if (res.ok) {
              fetchMasterData();
              setIsBuilderOpen(false);
          } else {
              const errData = await res.json();
              alert(`Failed: ${errData.error}`);
          }
      } catch (err) {
          alert("Network error.");
      } finally {
          setIsSaving(false);
      }
  };

  const toggleStatusQuick = async (item) => {
      const newStatus = !item.is_enabled;
      try {
          setAssessments(prev => prev.map(a => a.id === item.id ? { ...a, is_enabled: newStatus } : a));
          await fetch(`http://localhost:5000/api/assessments/${item.id}`, {
              method: 'PUT',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ ...item, is_enabled: newStatus })
          });
      } catch(e) {}
  };

  const deleteAssessment = async (id) => {
      if(!confirm("Permanently delete this Assessment structure?")) return;
      try {
          const res = await fetch(`http://localhost:5000/api/assessments/${id}`, { method: 'DELETE' });
          if (res.ok) fetchMasterData();
      } catch (e) {
          alert("Network error.");
      }
  };

  const filteredAssessments = assessments.filter(a => a.title.toLowerCase().includes(searchQuery.toLowerCase()));

  return (
    <div className="w-full min-h-screen bg-slate-50">
      
      {/* =====================================================================
          DASHBOARD VIEW
      ===================================================================== */}
      {!isBuilderOpen && (
        <div className="max-w-[1600px] mx-auto px-4 sm:px-8 py-6">
          
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
            <div>
              <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">Assessment Matrix</h1>
              <p className="text-slate-500 text-sm mt-1 font-medium">Create, schedule, and distribute syllabuses to partner institutions.</p>
            </div>
            <div className="flex items-center gap-3 w-full md:w-auto">
              <div className="relative flex-1 md:w-72">
                <MdSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input 
                  type="text" placeholder="Search assessments..." 
                  value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 outline-none shadow-sm"
                />
              </div>
              <button 
                onClick={openNewBuilder} 
                className="bg-slate-900 hover:bg-blue-600 text-white px-5 py-2.5 rounded-xl flex items-center gap-2 text-sm font-bold transition-colors whitespace-nowrap shadow-md"
              >
                <MdAdd size={20} /> Build New
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
            {loading ? (
                <div className="col-span-full py-12 text-center text-slate-400 font-bold flex flex-col items-center">
                    <div className="w-8 h-8 border-4 border-slate-200 border-t-blue-600 rounded-full animate-spin mb-3"></div>
                    Loading Assessments...
                </div>
            ) : filteredAssessments.length === 0 ? (
                <div className="col-span-full py-12 text-center text-slate-400 font-bold">No assessments deployed yet.</div>
            ) : (
                filteredAssessments.map(item => {
                    const status = getStatus(item);
                    let targets = []; try { targets = typeof item.target_schools === 'string' ? JSON.parse(item.target_schools) : item.target_schools; } catch(e){}
                    
                    return (
                      <div key={item.id} className="bg-white rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow p-5 flex flex-col justify-between">
                        <div>
                          <div className="flex justify-between items-start mb-3">
                            <span className={`inline-flex items-center px-2.5 py-1 rounded-md text-[10px] font-bold uppercase tracking-wider border ${status.color}`}>
                              {status.label}
                            </span>
                            
                            <button 
                                onClick={() => toggleStatusQuick(item)}
                                className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors ${item.is_enabled ? 'bg-emerald-500' : 'bg-slate-300'}`}
                                title={item.is_enabled ? "Disable Assessment" : "Enable Assessment"}
                            >
                                <span className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${item.is_enabled ? 'translate-x-4' : 'translate-x-1'}`} />
                            </button>
                          </div>

                          <h2 className="text-lg font-black text-slate-900 leading-tight mb-1">{item.title}</h2>
                          <p className="text-xs font-semibold text-blue-600 mb-3">{item.category}</p>
                          
                          <div className="space-y-2 bg-slate-50 p-3 rounded-xl border border-slate-100 mb-4">
                            <div className="flex items-center gap-2 text-xs font-medium text-slate-600">
                              <MdDateRange className="text-slate-400" size={16} />
                              <span>{item.valid_from ? new Date(item.valid_from).toLocaleDateString('en-IN') : 'No Start'}</span>
                              <span className="text-slate-300">→</span>
                              <span>{item.valid_until ? new Date(item.valid_until).toLocaleDateString('en-IN') : 'No End'}</span>
                            </div>
                            <div className="flex items-center gap-2 text-xs font-medium text-slate-600">
                              <MdPublic className={targets.includes('ALL') ? 'text-emerald-500' : 'text-amber-500'} size={16} />
                              <span>{targets.includes('ALL') ? 'Global Broadcast (All Schools)' : `Targeted: ${targets?.length || 0} School(s)`}</span>
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center justify-end gap-2 pt-4 border-t border-slate-100">
                          <button onClick={() => openEditBuilder(item)} className="px-4 py-2 bg-white border border-slate-200 text-slate-700 rounded-xl text-xs font-bold hover:bg-slate-50 transition-colors flex items-center gap-1.5">
                            <MdEdit size={16} /> Edit Structure
                          </button>
                          <button onClick={() => deleteAssessment(item.id)} className="p-2 border border-transparent text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-colors">
                            <MdDeleteOutline size={20} />
                          </button>
                        </div>
                      </div>
                    );
                })
            )}
          </div>
        </div>
      )}

      {/* =====================================================================
          FULL SCREEN BUILDER OVERLAY
      ===================================================================== */}
      {isBuilderOpen && (
        <div className="fixed inset-0 z-[100] bg-slate-50 flex flex-col overflow-hidden">
          
          {/* Builder Header */}
          <div className="bg-white border-b border-slate-200 px-6 py-4 flex justify-between items-center shrink-0 shadow-sm z-10">
              <div>
                  <h2 className="text-xl font-black text-slate-900 flex items-center gap-2">
                    <MdSettings className="text-blue-600" /> 
                    {formData.id ? 'Edit Assessment Configuration' : 'Build New Assessment'}
                  </h2>
              </div>
              <div className="flex items-center gap-3">
                  <button onClick={() => setIsBuilderOpen(false)} className="px-4 py-2 text-sm font-bold text-slate-500 hover:bg-slate-100 rounded-xl transition-colors">Cancel</button>
                  <button onClick={handleSave} disabled={isSaving} className="px-6 py-2 bg-slate-900 hover:bg-blue-600 text-white text-sm font-bold rounded-xl shadow-md transition-colors flex items-center gap-2">
                      {isSaving ? 'Saving...' : <><MdSave size={18} /> Save & Deploy</>}
                  </button>
              </div>
          </div>

          {/* Builder Body */}
          <div className="flex-1 overflow-y-auto p-6 flex justify-center custom-scrollbar">
              <div className="w-full max-w-[1600px] grid grid-cols-1 xl:grid-cols-12 gap-8 items-start pb-20">
                  
                  {/* LEFT COLUMN: Metadata & Targeting */}
                  <div className="xl:col-span-4 space-y-6">
                      
                      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
                          <h3 className="text-sm font-bold text-slate-800 border-b border-slate-100 pb-3 mb-4 flex items-center gap-2">
                              <MdOutlineAccessTime className="text-slate-400" /> Basic & Scheduling
                          </h3>
                          
                          <div className="space-y-4">
                              <div>
                                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">Assessment Title</label>
                                  <input type="text" value={formData.title} onChange={e => setFormData({...formData, title: e.target.value})} className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold text-slate-800 focus:bg-white focus:ring-2 focus:ring-blue-500 outline-none transition-all" placeholder="e.g. 1st Internal 2026" />
                              </div>
                              <div>
                                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">Category</label>
                                  <select value={formData.category} onChange={e => setFormData({...formData, category: e.target.value})} className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold text-slate-800 focus:bg-white focus:ring-2 focus:ring-blue-500 outline-none">
                                      <option value="1st Internal">1st Internal</option>
                                      <option value="2nd Internal">2nd Internal</option>
                                      <option value="Final Exam">Final Exam</option>
                                      <option value="Syllabus">General Syllabus</option>
                                  </select>
                              </div>
                              <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">Start Date</label>
                                    <input type="datetime-local" value={formData.valid_from} onChange={e => setFormData({...formData, valid_from: e.target.value})} className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:bg-white outline-none" />
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">End Date</label>
                                    <input type="datetime-local" value={formData.valid_until} onChange={e => setFormData({...formData, valid_until: e.target.value})} className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:bg-white outline-none" />
                                </div>
                              </div>
                              <div>
                                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">Description (Optional)</label>
                                  <textarea rows="2" value={formData.description} onChange={e => setFormData({...formData, description: e.target.value})} className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium text-slate-700 focus:bg-white focus:ring-2 focus:ring-blue-500 outline-none resize-none"></textarea>
                              </div>
                          </div>
                      </div>

                      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
                          <h3 className="text-sm font-bold text-slate-800 border-b border-slate-100 pb-3 mb-4 flex items-center gap-2">
                              <MdOutlineSchool className="text-slate-400" /> Audience Targeting
                          </h3>
                          
                          <div className="mb-4">
                              <label className="block text-xs font-bold text-emerald-600 uppercase tracking-wider mb-2">Show To (Target)</label>
                              <div className="space-y-1.5 max-h-40 overflow-y-auto custom-scrollbar pr-2">
                                  <label className="flex items-center gap-3 p-1.5 rounded-lg hover:bg-slate-50 cursor-pointer">
                                      <input type="checkbox" checked={formData.target_schools.includes('ALL')} onChange={() => toggleTargetSchool('ALL')} className="w-4 h-4 rounded text-blue-600" />
                                      <span className="text-sm font-bold text-slate-700">Global Broadcast (All Schools)</span>
                                  </label>
                                  {schools.map(s => (
                                      <label key={`t-${s.code}`} className={`flex items-center gap-3 p-1.5 rounded-lg hover:bg-slate-50 cursor-pointer`}>
                                          <input type="checkbox" checked={formData.target_schools.includes(s.code)} onChange={() => toggleTargetSchool(s.code)} className="w-4 h-4 rounded text-blue-600" />
                                          <span className="text-sm font-semibold text-slate-700 truncate">{s.name} <span className="text-[10px] text-slate-400">({s.code})</span></span>
                                      </label>
                                  ))}
                              </div>
                          </div>

                          <div>
                              <label className="block text-xs font-bold text-rose-600 uppercase tracking-wider mb-2">Hide From (Exclude)</label>
                              <div className="space-y-1.5 max-h-40 overflow-y-auto custom-scrollbar pr-2">
                                  {schools.map(s => (
                                      <label key={`h-${s.code}`} className="flex items-center gap-3 p-1.5 rounded-lg hover:bg-slate-50 cursor-pointer">
                                          <input type="checkbox" checked={formData.hidden_schools.includes(s.code)} onChange={() => toggleHiddenSchool(s.code)} className="w-4 h-4 rounded text-rose-600" />
                                          <span className="text-sm font-semibold text-slate-700 truncate">{s.name} <span className="text-[10px] text-slate-400">({s.code})</span></span>
                                      </label>
                                  ))}
                              </div>
                          </div>
                      </div>

                  </div>

                  {/* RIGHT COLUMN: The Dynamic Syllabus Builder */}
                  <div className="xl:col-span-8 space-y-4">
                      
                      <div className="flex items-center justify-between bg-slate-900 text-white p-5 rounded-2xl shadow-md">
                          <div>
                              <h3 className="text-lg font-black tracking-tight">Structured Syllabus Blocks</h3>
                              <p className="text-xs text-slate-400 font-medium mt-0.5">Build the exact curriculum structure that schools will see.</p>
                          </div>
                          <button onClick={addSyllabusBlock} className="bg-white text-slate-900 hover:bg-blue-50 hover:text-blue-700 px-4 py-2 rounded-xl text-sm font-bold transition-colors flex items-center gap-2 shadow-sm">
                              <MdAdd size={18}/> Add Course Block
                          </button>
                      </div>

                      {formData.syllabus_blocks.length === 0 ? (
                          <div className="bg-white border-2 border-dashed border-slate-300 rounded-2xl p-12 text-center">
                              <MdLayers size={40} className="mx-auto text-slate-300 mb-3" />
                              <h4 className="text-base font-bold text-slate-700">No syllabus blocks added</h4>
                              <p className="text-sm text-slate-500 mt-1 mb-4">Click the button above to start constructing the curriculum.</p>
                          </div>
                      ) : (
                          formData.syllabus_blocks.map((block, index) => {
                              const blockStreams = Object.keys(groupedCourses);
                              const blockCourses = groupedCourses[block.stream] || [];

                              return (
                                <div key={block.id} className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden transition-all focus-within:border-blue-400 focus-within:shadow-md">
                                    
                                    {/* Block Header (Course Level) */}
                                    <div className="bg-slate-50 border-b border-slate-100 px-5 py-3 flex justify-between items-center">
                                        <div className="flex items-center gap-3">
                                            <div className="w-6 h-6 rounded-full bg-slate-200 text-slate-600 flex items-center justify-center text-xs font-black">{index + 1}</div>
                                            <div className="font-bold text-sm text-slate-800 flex items-center gap-2">
                                                <select value={block.stream} onChange={e => updateSyllabusBlock(block.id, 'stream', e.target.value)} className="bg-transparent text-blue-700 font-bold outline-none cursor-pointer">
                                                    {blockStreams.length === 0 && <option value="">No Streams</option>}
                                                    {blockStreams.map(s => <option key={s} value={s}>{s}</option>)}
                                                </select>
                                                <span className="text-slate-300">/</span>
                                                <select value={block.course} onChange={e => updateSyllabusBlock(block.id, 'course', e.target.value)} className="bg-transparent text-slate-900 font-bold outline-none cursor-pointer">
                                                    {blockCourses.length === 0 && <option value="">Select Stream First</option>}
                                                    {blockCourses.map(c => <option key={c} value={c}>{c}</option>)}
                                                </select>
                                            </div>
                                        </div>
                                        <button onClick={() => removeSyllabusBlock(block.id)} className="text-slate-400 hover:text-rose-600 p-1 transition-colors bg-white rounded-md border border-slate-200 hover:border-rose-200" title="Delete Course Block"><MdClose size={18}/></button>
                                    </div>

                                    {/* Global Time & Marks for the Course */}
                                    <div className="px-5 pt-4 pb-2 flex gap-4">
                                        <div className="flex-1">
                                            <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">Global Course Time (Optional)</label>
                                            <input type="text" value={block.global_time} onChange={e => updateSyllabusBlock(block.id, 'global_time', e.target.value)} placeholder="e.g. 90 mins" className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-bold text-amber-700 focus:bg-white focus:ring-2 focus:ring-blue-500 outline-none" />
                                        </div>
                                        <div className="flex-1">
                                            <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">Global Course Marks (Optional)</label>
                                            <input type="number" value={block.global_marks} onChange={e => updateSyllabusBlock(block.id, 'global_marks', e.target.value)} placeholder="e.g. 100" className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-bold text-emerald-700 focus:bg-white focus:ring-2 focus:ring-blue-500 outline-none" />
                                        </div>
                                    </div>

                                    {/* Assignments List within this Course */}
                                    <div className="p-5 space-y-4">
                                        {block.assignments.map((assignment, aIndex) => (
                                            <div key={assignment.id} className="border border-slate-200 rounded-xl bg-slate-50/50 p-4 relative">
                                                
                                                <button onClick={() => removeAssignment(block.id, assignment.id)} className="absolute top-3 right-3 text-slate-300 hover:text-rose-500 bg-white border border-slate-200 rounded-md p-0.5" title="Remove Assignment">
                                                    <MdClose size={14} />
                                                </button>
                                                
                                                <h4 className="text-xs font-bold text-slate-800 mb-3 flex items-center gap-1.5">
                                                    <MdAssignment className="text-blue-600"/> Task / Sub-Module {aIndex + 1}
                                                </h4>

                                                {/* Assignment Config */}
                                                <div className="grid grid-cols-1 md:grid-cols-4 gap-3 mb-3">
                                                    {/* CUSTOM DISCIPLINE ENGINE */}
                                                    <div className="md:col-span-2">
                                                        <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Discipline</label>
                                                        {assignment.isCustomDiscipline ? (
                                                            <div className="flex items-center gap-2">
                                                                <input 
                                                                    type="text" 
                                                                    value={assignment.discipline} 
                                                                    onChange={e => updateAssignment(block.id, assignment.id, 'discipline', e.target.value)} 
                                                                    placeholder="Type custom discipline..." 
                                                                    className="w-full p-2 bg-white border border-slate-200 rounded-lg text-xs font-bold text-slate-900 focus:ring-2 focus:ring-blue-500 outline-none"
                                                                    autoFocus
                                                                />
                                                                <button 
                                                                    onClick={() => {
                                                                        updateAssignment(block.id, assignment.id, 'isCustomDiscipline', false);
                                                                        updateAssignment(block.id, assignment.id, 'discipline', 'Drawing');
                                                                    }}
                                                                    className="p-2 bg-white border border-slate-200 hover:bg-rose-50 text-slate-500 hover:text-rose-600 rounded-lg transition-colors"
                                                                    title="Back to default list"
                                                                >
                                                                    <MdClose size={14} />
                                                                </button>
                                                            </div>
                                                        ) : (
                                                            <select 
                                                                value={assignment.discipline} 
                                                                onChange={e => {
                                                                    if (e.target.value === 'Custom') {
                                                                        updateAssignment(block.id, assignment.id, 'isCustomDiscipline', true);
                                                                        updateAssignment(block.id, assignment.id, 'discipline', '');
                                                                    } else {
                                                                        updateAssignment(block.id, assignment.id, 'discipline', e.target.value);
                                                                    }
                                                                }} 
                                                                className="w-full p-2 bg-white border border-slate-200 rounded-lg text-xs font-bold text-slate-900 focus:ring-2 focus:ring-blue-500 outline-none"
                                                            >
                                                                <option value="Drawing">Drawing</option>
                                                                <option value="Design">Design</option>
                                                                <option value="Coloring">Coloring</option>
                                                                <option value="Painting">Painting</option>
                                                                <option value="Theory">Theory</option>
                                                                <option value="Custom">Other (Custom)...</option>
                                                            </select>
                                                        )}
                                                    </div>

                                                    <div className="md:col-span-1">
                                                        <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Time (Override)</label>
                                                        <input type="text" value={assignment.time} onChange={e => updateAssignment(block.id, assignment.id, 'time', e.target.value)} placeholder="Inherit" className="w-full p-2 bg-white border border-slate-200 rounded-lg text-xs font-bold text-slate-900 outline-none" />
                                                    </div>
                                                    <div className="md:col-span-1">
                                                        <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Marks (Override)</label>
                                                        <input type="number" value={assignment.marks} onChange={e => updateAssignment(block.id, assignment.id, 'marks', e.target.value)} placeholder="Inherit" className="w-full p-2 bg-white border border-slate-200 rounded-lg text-xs font-bold text-slate-900 outline-none" />
                                                    </div>
                                                </div>

                                                {/* Assignment Topics */}
                                                <div className="mb-3">
                                                    <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1"><MdOutlineDraw className="inline mr-1"/> Topics to Cover (Press Enter)</label>
                                                    <div className="w-full p-1.5 min-h-[38px] bg-white border border-slate-200 rounded-lg flex flex-wrap gap-1.5 focus-within:ring-2 focus-within:ring-blue-500 transition-all">
                                                        {assignment.topics.map((topic, tIdx) => (
                                                            <span key={tIdx} className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-blue-50 text-blue-700 text-[10px] font-bold border border-blue-100">
                                                                {topic}
                                                                <button onClick={() => removeTopic(block.id, assignment.id, tIdx)} className="hover:text-rose-600 rounded-full"><MdClose size={10}/></button>
                                                            </span>
                                                        ))}
                                                        <input type="text" onKeyDown={(e) => handleTopicKeyDown(e, block.id, assignment.id)} placeholder="Type topic & hit Enter..." className="flex-1 min-w-[150px] text-xs font-medium text-slate-800 outline-none bg-transparent" />
                                                    </div>
                                                </div>

                                                {/* Assignment Practical Task */}
                                                <div>
                                                    <label className="block text-[10px] font-bold text-emerald-600 uppercase tracking-wider mb-1">Practical Exam Task</label>
                                                    <textarea 
                                                      rows="2" 
                                                      value={assignment.task} 
                                                      onChange={e => updateAssignment(block.id, assignment.id, 'task', e.target.value)} 
                                                      placeholder="e.g. Execute best foundational shape live." 
                                                      className="w-full p-2 bg-white border border-emerald-200/80 rounded-lg text-xs font-semibold text-emerald-950 focus:ring-2 focus:ring-emerald-500 outline-none resize-none"
                                                    />
                                                </div>
                                            </div>
                                        ))}

                                        <button onClick={() => addAssignment(block.id)} className="w-full py-2 bg-slate-100 hover:bg-blue-50 text-blue-600 text-xs font-bold rounded-lg border border-dashed border-slate-300 hover:border-blue-300 transition-colors flex items-center justify-center gap-1.5">
                                            <MdAddCircleOutline size={16} /> Add Another Task to {block.course}
                                        </button>
                                    </div>
                                </div>
                              );
                          })
                      )}

                  </div>

              </div>
          </div>
        </div>
      )}
      
      <style dangerouslySetInnerHTML={{__html: `
        .custom-scrollbar::-webkit-scrollbar { width: 6px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background-color: #cbd5e1; border-radius: 10px; }
      `}} />
    </div>
  );
}