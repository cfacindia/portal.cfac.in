"use client";
import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Rnd } from 'react-rnd';
import { 
    Award, LayoutTemplate, Printer, Save, Plus, Trash2, 
    FileText, Image as ImageIcon, CheckCircle2, AlertCircle, Users, Loader2, X, Search 
} from 'lucide-react';

const API_BASE = 'https://cfac.in';

const getImageUrl = (url) => {
    if (!url) return '';
    if (url.startsWith('http')) return url;
    if (url.startsWith('/uploads')) return `${API_BASE}/api${url}`; 
    return url; 
};

export default function CertificateGenerator() {
  const [activeTab, setActiveTab] = useState('builder'); 
  const [mounted, setMounted] = useState(false);
  const [notification, setNotification] = useState(null);
  const [isFetchingRoster, setIsFetchingRoster] = useState(false);
  const [zoom, setZoom] = useState(0.5); 

  // =========================================================================
  // 1. TEMPLATE BUILDER STATE
  // =========================================================================
  const [blueprintMeta, setBlueprintMeta] = useState({ title: '', description: '' });
  const [bgImage, setBgImage] = useState('/Diploma Certificate.jpg');
  const [orientation, setOrientation] = useState('landscape');
  
  const canvasConfig = {
      landscape: { width: 1122, height: 793, css: 'w-[297mm] h-[210mm]' },
      portrait: { width: 793, height: 1122, css: 'w-[210mm] h-[297mm]' }
  };
  const activeCanvas = canvasConfig[orientation];

  const availableFields = [
      { id: 'student_name', label: 'Student Name', type: 'text' },
      { id: 'student_photo', label: 'Student Photo', type: 'image' },
      { id: 'school_name', label: 'School Name', type: 'text' },
      { id: 'course_name', label: 'Course / Stream', type: 'text' },
      { id: 'father_name', label: 'Father Name', type: 'text' },
      { id: 'registration_no', label: 'Reg No', type: 'text' },
      { id: 'division', label: 'Division / Grade', type: 'text' },
      { id: 'session', label: 'Academic Session', type: 'text' },
      { id: 'issue_date', label: 'Date of Issue', type: 'text' },
      { id: 'qr_code', label: 'QR Code', type: 'image' }
  ];

  const [selectedNewField, setSelectedNewField] = useState('student_name');
  const [elements, setElements] = useState([]);
  const [savedBlueprints, setSavedBlueprints] = useState([]);
  const [selectedBlueprintId, setSelectedBlueprintId] = useState('');
  const [editingBlueprintId, setEditingBlueprintId] = useState(null);

  const showNotification = (type, message) => {
    setNotification({ type, message });
    setTimeout(() => setNotification(null), 4000);
  };

  const fetchBlueprints = async () => {
      try {
          const res = await fetch(`${API_BASE}/api/blueprints`);
          const data = await res.json();
          setSavedBlueprints(data || []);
      } catch (err) { console.error("Failed to fetch blueprints:", err); }
  };

  const handleImageUpload = async (e) => {
      const file = e.target.files[0];
      if (!file) return;

      setBgImage(URL.createObjectURL(file));

      const formData = new FormData();
      formData.append('school_file', file);

      try {
          const res = await fetch(`${API_BASE}/api/upload/school`, { method: 'POST', body: formData });
          const data = await res.json();
          if (data.photo_url) {
              setBgImage(`${API_BASE}/api${data.photo_url}`); 
              showNotification('success', 'Template uploaded securely to the server.');
          }
      } catch (err) {
          showNotification('error', 'Failed to upload background to server.');
      }
  };

  const addNewElement = () => {
      const fieldData = availableFields.find(f => f.id === selectedNewField);
      if (!fieldData) return;
      
      const newEl = {
          id: `${selectedNewField}_${Date.now()}`, label: selectedNewField, displayName: fieldData.label, type: fieldData.type,
          x: 250, y: 350, width: 300, fontSize: 24, color: '#0f172a', align: 'center', bold: true
      };
      setElements([...elements, newEl]);
  };

  const removeElement = (id) => setElements(elements.filter(el => el.id !== id));
  const updateElement = (id, newProps) => setElements(elements.map(el => el.id === id ? { ...el, ...newProps } : el));

  const resetBuilder = () => {
      setEditingBlueprintId(null);
      setBlueprintMeta({ title: '', description: '' });
      setElements([]);
      setBgImage('/Diploma Certificate.jpg');
      setOrientation('landscape');
  };

  const loadBlueprintForEdit = (bp) => {
      setEditingBlueprintId(bp.id);
      setBlueprintMeta({ title: bp.title, description: bp.description || '' });
      setOrientation(bp.orientation || 'landscape');
      setBgImage(bp.background_url);
      
      const canvasToUse = canvasConfig[bp.orientation || 'landscape'];
      const restoredElements = (bp.schema_data || []).map(el => ({
          ...el,
          x: (el.x_pct / 100) * canvasToUse.width,
          y: (el.y_pct / 100) * canvasToUse.height,
          width: (el.w_pct / 100) * canvasToUse.width,
      }));
      setElements(restoredElements);
      showNotification('success', `Loaded "${bp.title}" for editing.`);
  };

  const deleteBlueprint = async (id) => {
      if (!window.confirm("Are you sure you want to permanently delete this blueprint?")) return;
      try {
          const res = await fetch(`${API_BASE}/api/blueprints/${id}`, { method: 'DELETE' });
          if (res.ok) {
              showNotification('success', "Blueprint deleted successfully.");
              if (editingBlueprintId === id) resetBuilder();
              if (selectedBlueprintId === id.toString()) setSelectedBlueprintId('');
              fetchBlueprints();
          }
      } catch (err) { showNotification('error', "Failed to delete blueprint."); }
  };

  const saveTemplateConfig = async () => {
      if(!blueprintMeta.title) return showNotification('error', "Please provide a blueprint title before saving.");
      
      const percentageSchema = elements.map(el => ({
          ...el,
          x_pct: (el.x / activeCanvas.width) * 100, y_pct: (el.y / activeCanvas.height) * 100, w_pct: (el.width / activeCanvas.width) * 100,
      }));

      const payload = {
          title: blueprintMeta.title, description: blueprintMeta.description, orientation: orientation,
          background_url: bgImage, schema_data: percentageSchema, admin_name: 'Super Admin' 
      };

      try {
          const method = editingBlueprintId ? 'PUT' : 'POST';
          const url = editingBlueprintId ? `${API_BASE}/api/blueprints/${editingBlueprintId}` : `${API_BASE}/api/blueprints`;

          const res = await fetch(url, {
              method: method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload)
          });
          const result = await res.json();
          
          if (result.success) {
              showNotification('success', editingBlueprintId ? "Blueprint updated successfully." : "Blueprint saved to database successfully.");
              fetchBlueprints(); 
              resetBuilder();
          } else showNotification('error', result.error || "Failed to save blueprint.");
      } catch (err) { showNotification('error', "Network error while saving blueprint."); }
  };

  // =========================================================================
  // 2. ISSUE CERTIFICATES STATE (PRINT ENGINE)
  // =========================================================================
  const [schools, setSchools] = useState([]);
  const [dbStreams, setDbStreams] = useState([]);
  const [selectedSchool, setSelectedSchool] = useState('');
  const [selectedStream, setSelectedStream] = useState('');
  const [selectedCourse, setSelectedCourse] = useState('');
  const [session, setSession] = useState('2025-26'); 
  const [students, setStudents] = useState([]);
  const [previewStudent, setPreviewStudent] = useState(null); 
  const [previewSchema, setPreviewSchema] = useState([]);
  
  const [showPrintModal, setShowPrintModal] = useState(false);
  const [printTarget, setPrintTarget] = useState([]); 
  const [studentsToPrint, setStudentsToPrint] = useState([]); 
  const [printSettings, setPrintSettings] = useState({
      issueDate: new Date().toISOString().split('T')[0],
      divisionOverride: ''
  });

  useEffect(() => { 
      setMounted(true); 
      fetch(`${API_BASE}/api/schools`).then(r=>r.json()).then(setSchools).catch(()=>{});
      fetch(`${API_BASE}/api/streams`).then(r=>r.json()).then(setDbStreams).catch(()=>{});
      fetchBlueprints();
  }, []);

  useEffect(() => {
      const activeBlueprint = savedBlueprints.find(b => b.id.toString() === selectedBlueprintId);
      if (activeBlueprint && activeBlueprint.schema_data) {
          setPreviewSchema(JSON.parse(JSON.stringify(activeBlueprint.schema_data))); 
      } else {
          setPreviewSchema([]);
      }
  }, [selectedBlueprintId, previewStudent, savedBlueprints]);

  const updatePreviewElement = (id, newProps) => {
      setPreviewSchema(prev => prev.map(el => el.id === id ? { ...el, ...newProps } : el));
  };

  const uniqueStreams = [...new Set(dbStreams.map(s => s.category).filter(Boolean))];
  const availableCourses = dbStreams.filter(s => s.category === selectedStream).map(s => s.name);

  const loadRoster = async () => {
      if (!selectedSchool) return showNotification('error', 'Please select an institution first.');
      setIsFetchingRoster(true);
      setPreviewStudent(null);
      try {
          const res = await fetch(`${API_BASE}/api/students`);
          const data = await res.json();
          
          const schoolStudents = data.filter(s => {
              const matchSchool = s.school_code === selectedSchool;
              const matchActive = s.enrollment_status === 'Active';
              const matchStream = selectedStream ? s.stream === selectedStream : true;
              const matchCourse = selectedCourse ? s.class_grade === selectedCourse : true;
              return matchSchool && matchActive && matchStream && matchCourse;
          });

          setStudents(schoolStudents);
          
          if (schoolStudents.length === 0) showNotification('error', 'No active students found matching these filters.');
          else showNotification('success', `Fetched ${schoolStudents.length} students successfully.`);
      } catch (err) { showNotification('error', 'Failed to fetch student roster from database.'); } 
      finally { setIsFetchingRoster(false); }
  };

  const executePrint = () => {
      setShowPrintModal(false);
      setStudentsToPrint(printTarget);
      setTimeout(() => { window.print(); setTimeout(() => setStudentsToPrint([]), 500); }, 1500); 
  };

  const activeBlueprint = savedBlueprints.find(b => b.id.toString() === selectedBlueprintId);
  const printBgImage = activeBlueprint?.background_url || bgImage;
  const printSchema = activeBlueprint?.schema_data || [];
  const printOrientation = activeBlueprint?.orientation || 'landscape';
  const activePrintCanvas = canvasConfig[printOrientation];

  const getMappedContent = (el, student) => {
      const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${encodeURIComponent(`https://cfac.in/verify?reg=${student?.registration_no}`)}&margin=1`;
      switch(el.label) {
          case 'student_name': return student?.name || '[Student Name]';
          case 'school_name': return student?.school_name || student?.school_code || '[School Name]';
          case 'course_name': return student?.class_grade ? `${student.class_grade} (${student.stream || selectedStream})` : '[Course]';
          case 'father_name': return student?.father_name || '[Father Name]';
          case 'registration_no': return student?.registration_no || '[Reg No]';
          case 'division': return printSettings.divisionOverride || '[Division]';
          case 'session': return session;
          case 'issue_date': return new Date(printSettings.issueDate).toLocaleDateString('en-IN');
          case 'qr_code': return <img src={qrUrl} className="w-full h-full object-contain mix-blend-multiply" alt="QR" crossOrigin="anonymous" />;
          case 'student_photo': 
              return student?.photo_url ? (
                  <img src={getImageUrl(student.photo_url)} className="w-full h-full object-cover rounded-full shadow-sm" crossOrigin="anonymous" alt="Student" />
              ) : (
                  <div className="w-full h-full rounded-full bg-slate-100 flex items-center justify-center text-slate-400 text-xs font-bold text-center border-2 border-slate-300">Photo<br/>Placeholder</div>
              );
          default: return '';
      }
  };

  // =========================================================================
  // 3. DYNAMIC PRINT RENDERER
  // =========================================================================
  const dynamicCertificates = (
      <div id="print-portal" className="print-only bg-white w-full flex-col items-center z-[99999]">
          {studentsToPrint.map((student) => {
              const printStyle = { WebkitPrintColorAdjust: 'exact', printColorAdjust: 'exact' };
              const studentSchemaToPrint = (previewStudent && previewStudent.id === student.id) ? previewSchema : printSchema;

              return (
                  <div key={student.id} className={`${activePrintCanvas.css} relative page-break bg-white overflow-hidden`} style={printStyle}>
                      <img src={getImageUrl(printBgImage)} className="absolute inset-0 w-full h-full object-cover z-0" alt="background" crossOrigin="anonymous" />
                      {studentSchemaToPrint.map((el) => (
                          <div key={el.id} className="absolute z-10 leading-tight" style={{ 
                              left: `${el.x_pct}%`, top: `${el.y_pct}%`, width: `${el.w_pct}%`, 
                              aspectRatio: el.type === 'image' ? '1 / 1' : 'auto', 
                              whiteSpace: el.type === 'text' ? 'nowrap' : 'normal', 
                              fontSize: `${el.fontSize}px`, color: el.color, textAlign: el.align, fontWeight: el.bold ? 'bold' : 'normal', ...printStyle 
                          }}>
                              {getMappedContent(el, student)}
                          </div>
                      ))}
                  </div>
              );
          })}
      </div>
  );

  return (
    <div className="w-full h-full bg-slate-50 flex flex-col p-4 font-sans">
      <style dangerouslySetInnerHTML={{__html: `
        @media print {
            @page { size: ${printOrientation === 'landscape' ? 'A4 landscape' : 'A4 portrait'}; margin: 0 !important; }
            body { margin: 0 !important; padding: 0 !important; background: #ffffff !important; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
            body > * { display: none !important; }
            body > #print-portal { display: flex !important; flex-direction: column; width: 100%; align-items: center; background: white; }
            .page-break { page-break-after: always; }
        }
        .canvas-scroll::-webkit-scrollbar { width: 8px; height: 8px; }
        .canvas-scroll::-webkit-scrollbar-track { background: #f8fafc; border-radius: 8px; }
        .canvas-scroll::-webkit-scrollbar-thumb { background: #cbd5e1; border-radius: 8px; }
        .canvas-scroll::-webkit-scrollbar-thumb:hover { background: #94a3b8; }
      `}} />

      {/* TOP HEADER */}
      <div className="bg-white border border-slate-200 rounded-xl px-5 py-4 mb-4 shadow-sm flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4 shrink-0 print-hide">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-indigo-50 border border-indigo-100 rounded-lg text-indigo-600 shadow-sm shrink-0"><Award className="w-5 h-5" /></div>
          <div><h1 className="text-xl font-bold text-slate-900 leading-none tracking-tight">Certificate Engine</h1><p className="text-xs text-slate-500 mt-1">Design blueprints and issue credentials to candidates.</p></div>
        </div>

        <div className="flex bg-slate-100 p-1 rounded-lg text-sm font-semibold text-slate-600 w-full sm:w-auto justify-center shadow-sm">
          <button onClick={() => setActiveTab('builder')} className={`px-4 py-1.5 flex items-center gap-2 rounded-md transition ${activeTab === 'builder' ? 'bg-white shadow-sm text-indigo-600 font-bold' : 'hover:text-slate-900'}`}><LayoutTemplate className="w-4 h-4" /> Builder</button>
          <button onClick={() => setActiveTab('issue')} className={`px-4 py-1.5 flex items-center gap-2 rounded-md transition ${activeTab === 'issue' ? 'bg-white shadow-sm text-indigo-600 font-bold' : 'hover:text-slate-900'}`}><Printer className="w-4 h-4" /> Issue Certificates</button>
        </div>
      </div>

      {notification && (
        <div className={`mb-4 p-4 rounded-xl border flex items-start gap-3 shadow-sm transition-all print-hide ${notification.type === "success" ? "bg-emerald-50 border-emerald-200 text-emerald-900" : "bg-rose-50 border-rose-200 text-rose-900"}`}>
          {notification.type === "success" ? <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" /> : <AlertCircle className="h-5 w-5 text-rose-600 shrink-0 mt-0.5" />}
          <div className="flex-1"><h4 className="text-sm font-bold">{notification.type === 'success' ? 'Success' : 'Error'}</h4><p className="text-sm mt-0.5 opacity-90">{notification.message}</p></div>
          <button onClick={() => setNotification(null)} className="text-xs font-semibold underline opacity-70 hover:opacity-100 mt-0.5">Dismiss</button>
        </div>
      )}

      {/* MAIN LAYOUT GRID */}
      <div className="flex flex-col xl:flex-row gap-4 flex-1 h-[calc(100vh-180px)] print-hide">
          
          {/* LEFT SIDEBAR: CONTROLS */}
          <div className="w-full xl:w-[350px] flex flex-col gap-4 shrink-0 h-full overflow-y-auto pr-1 pb-4">
              
              {activeTab === 'builder' ? (
                  <>
                      {/* MANAGE SAVED BLUEPRINTS */}
                      <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
                          <div className="flex justify-between items-center mb-3">
                              <h3 className="text-xs font-black text-slate-500 uppercase tracking-wider">Manage Blueprints</h3>
                              {editingBlueprintId && (
                                  <button onClick={resetBuilder} className="text-[10px] bg-slate-100 hover:bg-slate-200 text-slate-600 px-2 py-1 rounded font-bold transition-colors">Clear / New</button>
                              )}
                          </div>
                          <div className="space-y-2 max-h-40 overflow-y-auto pr-1 canvas-scroll">
                              {savedBlueprints.length === 0 ? (
                                  <p className="text-xs text-slate-400 font-medium">No saved blueprints yet.</p>
                              ) : (
                                  savedBlueprints.map(bp => (
                                      <div key={bp.id} className={`p-2.5 rounded-lg border flex justify-between items-center transition-colors ${editingBlueprintId === bp.id ? 'bg-indigo-50 border-indigo-200' : 'bg-slate-50 border-slate-200 hover:border-slate-300'}`}>
                                          <span className="text-xs font-bold text-slate-700 truncate pr-2" title={bp.title}>{bp.title}</span>
                                          <div className="flex gap-1.5 shrink-0">
                                              <button onClick={() => loadBlueprintForEdit(bp)} title="Edit Blueprint" className="p-1.5 bg-white hover:bg-indigo-100 text-indigo-600 rounded border border-slate-200 shadow-sm transition-colors"><LayoutTemplate size={12}/></button>
                                              <button onClick={() => deleteBlueprint(bp.id)} title="Delete Blueprint" className="p-1.5 bg-white hover:bg-rose-100 text-rose-600 rounded border border-slate-200 shadow-sm transition-colors"><Trash2 size={12}/></button>
                                          </div>
                                      </div>
                                  ))
                              )}
                          </div>
                      </div>

                      {/* Builder Tools */}
                      <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
                          <h3 className="text-xs font-black text-slate-500 uppercase tracking-wider mb-3">Blueprint Details</h3>
                          <div className="space-y-3">
                              <input type="text" placeholder="Title (e.g. Kala Visharad 2026)" value={blueprintMeta.title} onChange={e => setBlueprintMeta({...blueprintMeta, title: e.target.value})} className="w-full p-2.5 bg-white border border-slate-300 rounded-lg text-sm font-semibold outline-none shadow-inner"/>
                              <textarea placeholder="Description..." value={blueprintMeta.description} onChange={e => setBlueprintMeta({...blueprintMeta, description: e.target.value})} className="w-full p-2.5 bg-white border border-slate-300 rounded-lg text-sm font-semibold outline-none h-20 resize-none shadow-inner"></textarea>
                          </div>
                      </div>
                      
                      <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
                          <h3 className="text-xs font-black text-slate-500 uppercase tracking-wider mb-3">Canvas Settings</h3>
                          <div className="space-y-3">
                              <div className="flex bg-slate-100 p-1 rounded-lg">
                                  <button onClick={() => setOrientation('portrait')} className={`flex-1 py-1.5 text-xs font-bold rounded-md transition-all ${orientation === 'portrait' ? 'bg-white shadow-sm text-indigo-600' : 'text-slate-500'}`}>Portrait</button>
                                  <button onClick={() => setOrientation('landscape')} className={`flex-1 py-1.5 text-xs font-bold rounded-md transition-all ${orientation === 'landscape' ? 'bg-white shadow-sm text-indigo-600' : 'text-slate-500'}`}>Landscape</button>
                              </div>
                              <label className="flex items-center justify-center gap-2 w-full p-3 border border-dashed border-slate-300 bg-slate-50 rounded-lg text-slate-600 font-bold cursor-pointer hover:bg-slate-100 text-sm">
                                  <ImageIcon className="w-4 h-4 text-slate-400" /> Upload Background
                                  <input type="file" className="hidden" onChange={handleImageUpload} accept="image/*" />
                              </label>
                          </div>
                      </div>
                      
                      <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex-1">
                          <h3 className="text-xs font-black text-slate-500 uppercase tracking-wider mb-3">Inject Fields</h3>
                          <div className="flex flex-col gap-2">
                              <select value={selectedNewField} onChange={(e) => setSelectedNewField(e.target.value)} className="w-full p-2.5 bg-white border border-slate-300 rounded-lg text-sm font-bold text-indigo-700 outline-none shadow-inner">
                                  {availableFields.map(f => <option key={f.id} value={f.id}>{f.label}</option>)}
                              </select>
                              <button onClick={addNewElement} className="inline-flex items-center justify-center gap-1.5 bg-slate-100 hover:bg-slate-200 py-2.5 rounded-lg font-bold text-xs shadow-sm"><Plus className="w-3.5 h-3.5"/> Add Element</button>
                          </div>
                          
                          <button onClick={saveTemplateConfig} className="w-full inline-flex items-center justify-center gap-1.5 bg-indigo-600 hover:bg-indigo-700 text-white py-2.5 rounded-lg font-bold shadow-sm mt-6 text-xs">
                              <Save className="w-3.5 h-3.5"/> {editingBlueprintId ? 'Update Blueprint' : 'Save New Blueprint'}
                          </button>
                      </div>
                  </>
              ) : (
                  <>
                      {/* Issue Filter Toolbar */}
                      <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-4 shrink-0">
                          <div>
                              <h3 className="text-[10px] font-black text-slate-500 uppercase tracking-wider mb-1.5">1. Select Blueprint</h3>
                              <select value={selectedBlueprintId} onChange={e => { setSelectedBlueprintId(e.target.value); setPreviewStudent(null); }} className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg text-sm font-bold text-indigo-700 outline-none">
                                  <option value="">-- Choose Template --</option>
                                  {savedBlueprints.map(b => <option key={b.id} value={b.id}>{b.title}</option>)}
                              </select>
                          </div>
                          
                          <div className="pt-2 border-t border-slate-100">
                              <h3 className="text-[10px] font-black text-slate-500 uppercase tracking-wider mb-1.5">2. Target Roster</h3>
                              <select value={selectedSchool} onChange={e => setSelectedSchool(e.target.value)} className="w-full mb-2 p-2 bg-slate-50 border border-slate-200 rounded-lg text-sm font-bold outline-none">
                                  <option value="">Select Institution</option>
                                  {schools.map(s => <option key={s.id} value={s.code}>{s.name} ({s.code})</option>)}
                              </select>
                              
                              <div className="grid grid-cols-2 gap-2 mb-3">
                                  <select value={selectedStream} onChange={e => { setSelectedStream(e.target.value); setSelectedCourse(''); }} className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-bold outline-none">
                                      <option value="">All Streams</option>
                                      {uniqueStreams.map(str => <option key={str} value={str}>{str}</option>)}
                                  </select>
                                  <select value={selectedCourse} onChange={e => setSelectedCourse(e.target.value)} disabled={!selectedStream} className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-bold outline-none disabled:opacity-50">
                                      <option value="">All Courses</option>
                                      {availableCourses.map(crs => <option key={crs} value={crs}>{crs}</option>)}
                                  </select>
                              </div>

                              <button onClick={loadRoster} disabled={isFetchingRoster || !selectedSchool} className="w-full inline-flex items-center justify-center gap-1.5 bg-slate-900 text-white hover:bg-slate-800 disabled:opacity-50 py-2.5 rounded-lg font-bold transition-all text-xs shadow-sm">
                                  {isFetchingRoster ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Search className="w-3.5 h-3.5"/>}
                                  {isFetchingRoster ? "Fetching..." : "Fetch Students"}
                              </button>
                          </div>
                      </div>

                      {/* Scrollable Student Roster List */}
                      {students.length > 0 && (
                          <div className="bg-white border border-slate-200 rounded-xl shadow-sm flex flex-col flex-1 overflow-hidden">
                              <div className="p-3 border-b border-slate-100 bg-slate-50 flex justify-between items-center shrink-0">
                                  <span className="text-xs font-black text-slate-600 uppercase tracking-widest">{students.length} Records</span>
                                  <button onClick={() => { setPrintTarget(students); setShowPrintModal(true); }} disabled={!selectedBlueprintId} className="bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-[10px] font-bold px-3 py-1.5 rounded flex items-center gap-1 shadow-sm">
                                      <Printer className="w-3 h-3"/> Print All
                                  </button>
                              </div>
                              <div className="overflow-y-auto p-2 space-y-1.5 flex-1">
                                  {students.map(student => (
                                      <div 
                                          key={student.id} 
                                          onClick={() => setPreviewStudent(student)}
                                          className={`p-2.5 border rounded-lg flex justify-between items-center cursor-pointer transition-colors ${previewStudent?.id === student.id ? 'border-indigo-500 bg-indigo-50' : 'border-slate-100 hover:border-slate-300 bg-white'}`}
                                      >
                                          <div className="truncate pr-2">
                                              <p className="text-xs font-bold text-slate-800 truncate">{student.name}</p>
                                              <p className="text-[9px] font-mono text-slate-500 mt-0.5">{student.registration_no}</p>
                                          </div>
                                          <button 
                                              onClick={(e) => { e.stopPropagation(); setPrintTarget([student]); setShowPrintModal(true); }} 
                                              disabled={!selectedBlueprintId}
                                              className="p-1.5 bg-white border border-slate-200 rounded hover:bg-emerald-50 hover:border-emerald-200 hover:text-emerald-600 text-slate-400 disabled:opacity-50 transition-colors shrink-0"
                                          >
                                              <Printer className="w-3.5 h-3.5" />
                                          </button>
                                      </div>
                                  ))}
                              </div>
                          </div>
                      )}
                  </>
              )}
          </div>

          {/* RIGHT CANVAS WORKSPACE */}
          <div className="flex-1 bg-slate-100 border border-slate-200 rounded-xl shadow-inner relative overflow-hidden flex flex-col group h-full">
              
              {/* Zoom Toolbar */}
              <div className="absolute top-4 left-1/2 -translate-x-1/2 z-50 bg-white/90 backdrop-blur border border-slate-200 rounded-lg p-1 flex gap-1 shadow-sm">
                  <button onClick={() => setZoom(z => Math.max(0.2, z - 0.1))} className="px-3 py-1 bg-slate-100 hover:bg-slate-200 rounded font-bold text-sm text-slate-600">-</button>
                  <span className="px-3 py-1 font-bold text-sm text-slate-600 min-w-[3rem] text-center">{Math.round(zoom * 100)}%</span>
                  <button onClick={() => setZoom(z => Math.min(1.5, z + 0.1))} className="px-3 py-1 bg-slate-100 hover:bg-slate-200 rounded font-bold text-sm text-slate-600">+</button>
              </div>

              <div className="w-full h-full overflow-auto pt-16 pb-8 canvas-scroll bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] flex items-start justify-center">
                  
                  {activeTab === 'builder' ? (
                      // BUILDER CANVAS
                      <div className="relative shadow-2xl ring-1 ring-slate-200 bg-white shrink-0 origin-top" style={{ width: activeCanvas.width, height: activeCanvas.height, transform: `scale(${zoom})` }}>
                          <img src={getImageUrl(bgImage)} className="absolute inset-0 w-full h-full object-cover z-0 opacity-80 pointer-events-none" alt="Certificate Background" crossOrigin="anonymous" />
                          {elements.map((el) => (
                              <Rnd
                                  key={el.id} bounds="parent"
                                  position={{ x: el.x, y: el.y }} size={{ width: el.width, height: el.type === 'image' ? el.width : 'auto' }} scale={zoom}
                                  onDragStop={(e, d) => updateElement(el.id, { x: d.x, y: d.y })}
                                  onResizeStop={(e, dir, ref, delta, position) => { updateElement(el.id, { width: parseInt(ref.style.width, 10), x: position.x, y: position.y }); }}
                                  className="z-10 group/rnd"
                              >
                                  <div className={`w-full h-full relative border-2 border-dashed border-transparent hover:border-indigo-500 bg-indigo-500/5 flex flex-col items-center justify-center leading-tight transition-colors cursor-move ${el.type === 'image' && el.label === 'student_photo' ? 'rounded-full' : ''}`} style={{ 
                                      aspectRatio: el.type === 'image' ? '1 / 1' : 'auto', 
                                      whiteSpace: el.type === 'text' ? 'nowrap' : 'normal',
                                      fontSize: `${el.fontSize}px`, 
                                      color: el.color, 
                                      textAlign: el.align, 
                                      fontWeight: el.bold ? 'bold' : 'normal' 
                                  }}>
                                      <span className="opacity-90 tracking-wide drop-shadow-sm font-bold">[{el.displayName}]</span>
                                      <div className="absolute -top-12 left-1/2 -translate-x-1/2 bg-slate-900 text-white rounded-lg p-1.5 hidden group-hover/rnd:flex items-center gap-1.5 z-50 shadow-xl border border-slate-700 cursor-default">
                                          <input type="color" value={el.color} onChange={e => updateElement(el.id, { color: e.target.value })} className="w-6 h-6 rounded cursor-pointer border-none bg-transparent" />
                                          <div className="w-px h-4 bg-slate-700 mx-1"></div>
                                          <button onClick={() => updateElement(el.id, { fontSize: el.fontSize - 2 })} className="w-7 h-7 flex items-center justify-center bg-slate-800 hover:bg-slate-700 rounded font-bold text-xs">A-</button>
                                          <button onClick={() => updateElement(el.id, { fontSize: el.fontSize + 2 })} className="w-7 h-7 flex items-center justify-center bg-slate-800 hover:bg-slate-700 rounded font-bold text-xs">A+</button>
                                          <div className="w-px h-4 bg-slate-700 mx-1"></div>
                                          <button onClick={() => removeElement(el.id)} className="w-7 h-7 flex items-center justify-center bg-rose-500/20 text-rose-400 hover:bg-rose-500 hover:text-white rounded transition-colors"><Trash2 size={14}/></button>
                                      </div>
                                  </div>
                              </Rnd>
                          ))}
                      </div>
                  ) : previewStudent && selectedBlueprintId ? (
                      // EDITABLE LIVE PREVIEW CANVAS
                      <div className="relative shadow-2xl ring-1 ring-slate-200 bg-white shrink-0 origin-top" style={{ width: activePrintCanvas.width, height: activePrintCanvas.height, transform: `scale(${zoom})` }}>
                          <img src={getImageUrl(printBgImage)} className="absolute inset-0 w-full h-full object-cover z-0 opacity-90 pointer-events-none" alt="Preview Background" crossOrigin="anonymous" />
                          
                          {previewSchema.map((el) => {
                              const pixelX = (el.x_pct / 100) * activePrintCanvas.width;
                              const pixelY = (el.y_pct / 100) * activePrintCanvas.height;
                              const pixelWidth = (el.w_pct / 100) * activePrintCanvas.width;

                              return (
                                  <Rnd
                                      key={`preview_${el.id}`} bounds="parent"
                                      position={{ x: pixelX, y: pixelY }}
                                      size={{ width: pixelWidth, height: el.type === 'image' ? pixelWidth : 'auto' }}
                                      scale={zoom}
                                      onDragStop={(e, d) => {
                                          updatePreviewElement(el.id, { 
                                              x_pct: (d.x / activePrintCanvas.width) * 100, 
                                              y_pct: (d.y / activePrintCanvas.height) * 100 
                                          });
                                      }}
                                      onResizeStop={(e, dir, ref, delta, position) => {
                                          updatePreviewElement(el.id, { 
                                              w_pct: (parseInt(ref.style.width, 10) / activePrintCanvas.width) * 100,
                                              x_pct: (position.x / activePrintCanvas.width) * 100,
                                              y_pct: (position.y / activePrintCanvas.height) * 100 
                                          });
                                      }}
                                      className="z-10 group/rnd hover:ring-2 hover:ring-indigo-500/50 hover:bg-indigo-500/5 transition-colors"
                                  >
                                      <div className={`w-full h-full relative flex flex-col items-center justify-center leading-tight cursor-move ${el.type === 'image' && el.label === 'student_photo' ? 'rounded-full' : ''}`} 
                                          style={{ 
                                              aspectRatio: el.type === 'image' ? '1 / 1' : 'auto', 
                                              whiteSpace: el.type === 'text' ? 'nowrap' : 'normal',
                                              fontSize: `${el.fontSize}px`, color: el.color, textAlign: el.align, fontWeight: el.bold ? 'bold' : 'normal' 
                                          }}>
                                          
                                          {getMappedContent(el, previewStudent)}
                                          
                                          <div className="absolute -top-12 left-1/2 -translate-x-1/2 bg-slate-900 text-white rounded-lg p-1.5 hidden group-hover/rnd:flex items-center gap-1.5 z-50 shadow-xl border border-slate-700 cursor-default">
                                              <button onClick={() => updatePreviewElement(el.id, { fontSize: el.fontSize - 2 })} className="w-7 h-7 flex items-center justify-center bg-slate-800 hover:bg-slate-700 rounded font-bold text-xs">A-</button>
                                              <button onClick={() => updatePreviewElement(el.id, { fontSize: el.fontSize + 2 })} className="w-7 h-7 flex items-center justify-center bg-slate-800 hover:bg-slate-700 rounded font-bold text-xs">A+</button>
                                          </div>
                                      </div>
                                  </Rnd>
                              );
                          })}
                      </div>
                  ) : (
                      // PLACEHOLDER
                      <div className="m-auto text-center text-slate-400 max-w-md bg-white p-8 rounded-xl border border-slate-200 shadow-sm mt-10">
                          <FileText size={48} className="mx-auto mb-4 text-slate-300" />
                          <h2 className="text-lg font-bold text-slate-700 mb-2">Print Engine Ready</h2>
                          <p className="text-sm text-slate-500 font-medium">Select a blueprint and fetch students from the sidebar. Click on a student to see their live editable certificate preview.</p>
                      </div>
                  )}
              </div>
          </div>
      </div>

      {/* PRINT SETTINGS MODAL */}
      {showPrintModal && (
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[9999] flex items-center justify-center p-4 print-hide">
              <div className="bg-white rounded-xl max-w-md w-full shadow-2xl border border-slate-200 animate-in fade-in zoom-in-95 duration-150 flex flex-col overflow-hidden">
                  <div className="p-6 border-b border-slate-100 bg-indigo-50 flex justify-between items-center shrink-0">
                      <div><h3 className="font-bold text-lg text-indigo-900">Final Verification</h3><p className="text-indigo-700 text-xs mt-1 font-medium">Review issuance parameters before routing to printer.</p></div>
                      <button onClick={() => setShowPrintModal(false)} className="text-indigo-500 hover:text-indigo-700 p-1.5 hover:bg-indigo-100 rounded-md transition cursor-pointer"><X className="w-4 h-4" /></button>
                  </div>
                  <div className="p-6 space-y-5 bg-white">
                      <div>
                          <label className="block text-xs font-bold text-slate-700 mb-1.5">Date on Certificate</label>
                          <input type="date" value={printSettings.issueDate} onChange={e => setPrintSettings({...printSettings, issueDate: e.target.value})} className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-lg text-sm font-semibold outline-none focus:ring-2 focus:ring-indigo-500"/>
                      </div>
                      <div>
                          <label className="block text-xs font-bold text-slate-700 mb-1.5">Pre-fill Division (Optional)</label>
                          <input type="text" value={printSettings.divisionOverride} onChange={e => setPrintSettings({...printSettings, divisionOverride: e.target.value})} className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-lg text-sm font-semibold outline-none focus:ring-2 focus:ring-indigo-500"/>
                      </div>
                  </div>
                  <div className="p-5 border-t border-slate-100 bg-slate-50 flex justify-end gap-3 shrink-0">
                      <button onClick={() => setShowPrintModal(false)} className="px-5 py-2 bg-white border border-slate-300 text-slate-700 font-bold rounded-lg text-sm transition shadow-sm hover:bg-slate-50">Cancel</button>
                      <button onClick={executePrint} className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800 text-white font-bold rounded-lg text-sm shadow-md transition flex items-center gap-2">
                          <Printer className="w-4 h-4"/> Execute Print ({printTarget.length} Records)
                      </button>
                  </div>
              </div>
          </div>
      )}

      {mounted && studentsToPrint.length > 0 && typeof document !== 'undefined' && createPortal(dynamicCertificates, document.body)}
    </div>
  );
}