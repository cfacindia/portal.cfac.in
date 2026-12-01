"use client";
import React, { useState, useEffect } from 'react';

export default function SchoolFeatures() {
  const [schools, setSchools] = useState([]);
  const [activeSchool, setActiveSchool] = useState(null);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [copied, setCopied] = useState(false);
  const [schoolSessions, setSchoolSessions] = useState([]);
  const [loadingSessions, setLoadingSessions] = useState(false);
  const [unlockModal, setUnlockModal] = useState({ isOpen: false, session: null, reason: '', isSubmitting: false });

  // Advanced Deep-Nested Feature Configuration Schema
  const defaultFeatures = { 
      student_registry: { enabled: true, download_report: true, edit_profile: true, mark_fees_cash: true, suspend_students: true, student_timeline: true, update_photo: true, mark_examee: false },
      syllabus: { enabled: true },
      fee_master: { enabled: true },
      fee_approvals: { enabled: true, show_reports: true },
      student_portal_fees: { enabled: true, allow_online_payments: false },
      hall_of_fame: { enabled: true },
      notice_board: { enabled: true },
      download_hub: { enabled: true },
      news_events: { enabled: true },
      results: { enabled: true, download_rank_report: true },
      id_cards: { enabled: true },
      admit_cards: { enabled: true },
      certificates: { enabled: true },
      payment_gateway: { enabled: true },
      academic_syllabus: { enabled: false },
      session_transition: { enabled: false },
      financial_statement: { enabled: false }, // ADDED: Disabled by default for all schools
      whatsapp_crm: { enabled: false }, // WhatsApp API & Fee Reminders: Disabled by default for all schools
      national_art_olympiad: { 
        enabled: false, 
        school_portal: false, 
        student_portal: false 
    }
};

  const [formData, setFormData] = useState({});

  useEffect(() => {
    fetchSchools();
  }, []);

  const fetchSchools = async () => {
    setLoading(true);
    try {
      const res = await fetch('https://cfac.in/api/schools');
      const data = await res.json();
      setSchools(data);
    } catch (err) {
      setMessage("Failed to load schools.");
    } finally {
      setLoading(false);
    }
  };

  const handleSelectSchool = (school) => {
    let parsedFeatures = JSON.parse(JSON.stringify(defaultFeatures)); // Deep copy defaults
    try { 
        if (school.features_config) {
            const dbFeatures = typeof school.features_config === 'string' ? JSON.parse(school.features_config) : school.features_config;
            Object.keys(dbFeatures).forEach(key => {
                if (parsedFeatures[key]) {
                    parsedFeatures[key] = { ...parsedFeatures[key], ...dbFeatures[key] };
                }
            });
        }
    } catch(e){}

    setFormData({
        ...school,
        password: school.password || '', 
        features_config: parsedFeatures
    });
    setActiveSchool(school);
    setMessage('');
  };

  const handleInputChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleMainToggle = (moduleKey) => {
      // Safely grab the current module, or create a blank one if it's brand new to the database
      const currentModule = formData.features_config?.[moduleKey] || {};
      const newEnabled = !currentModule.enabled;
      
      const updatedConfig = { 
          ...formData.features_config, 
          [moduleKey]: { 
              ...currentModule, 
              enabled: newEnabled 
          } 
      };

      if (moduleKey === 'whatsapp_crm') {
          updatedConfig.whatsapp_status = newEnabled ? 'active' : 'inactive';
          if (newEnabled && !updatedConfig.whatsapp_config) {
              updatedConfig.whatsapp_config = {
                  nova_tenant_id: `cfac_${formData.code}`,
                  activated_on: new Date().toISOString()
              };
          }
      }
      
      setFormData({
          ...formData,
          features_config: updatedConfig
      });
  };

  const handleSubToggle = (moduleKey, subKey) => {
      setFormData({
          ...formData,
          features_config: { 
              ...formData.features_config, 
              [moduleKey]: { ...formData.features_config[moduleKey], [subKey]: !formData.features_config[moduleKey][subKey] } 
          }
      });
  };

  const saveSchoolUpdates = async () => {
      setLoading(true);
      try {
          // Create a copy of formData to manipulate before sending
          const payload = { ...formData };
          
          // If the password is empty, remove it so the database doesn't overwrite it
          if (!payload.password || payload.password.trim() === '') {
              delete payload.password;
          }

          const res = await fetch(`https://cfac.in/api/schools/${formData.id}`, {
              method: 'PUT',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(payload) // Send the modified payload instead of formData
          });
          
          if (res.ok) {
              setMessage("Settings saved successfully!");
              fetchSchools();
              setTimeout(() => setMessage(''), 3000);
          } else {
              const errData = await res.json().catch(() => ({}));
              setMessage(`Error: ${errData.error || 'Failed to save details.'}`);
          }
      } catch (err) {
          setMessage("Network Error.");
      } finally {
          setLoading(false);
      }
  };

  const copyLoginCredentials = () => {
      const loginUrl = `${window.location.origin}/school-portal/login`;
      const textToCopy = `Welcome to CFAC!\n\nAccess your School Admin Portal here:\n🔗 ${loginUrl}\n\nUsername (School Code): ${formData.code}\nPassword: ${formData.password || 'Not Set'}\n\nPlease keep these credentials secure.`;
      
      const textArea = document.createElement("textarea");
      textArea.value = textToCopy;
      document.body.appendChild(textArea);
      textArea.select();
      try {
          document.execCommand('copy');
          setCopied(true);
          setTimeout(() => setCopied(false), 3000);
      } catch (err) {}
      document.body.removeChild(textArea);
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6 animate-fade-in pb-12 font-sans">
      
      <div className="bg-gradient-to-r from-slate-900 to-slate-800 p-8 rounded-3xl shadow-lg text-white flex justify-between items-center relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-white opacity-5 rounded-full transform translate-x-1/3 -translate-y-1/3"></div>
        <div className="relative z-10">
            <h2 className="text-3xl font-black tracking-tight">School Features & Access</h2>
            <p className="text-slate-300 mt-2 font-medium text-sm md:text-base">Manage login credentials and fine-tune specific module access for your branches.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-4 bg-white rounded-3xl shadow-sm border border-slate-200 overflow-hidden flex flex-col h-[75vh]">
              <div className="p-5 border-b border-slate-100 bg-slate-50">
                  <h3 className="font-black text-slate-800">CFAC Directory</h3>
              </div>
              <div className="overflow-y-auto flex-1 p-3 space-y-2">
                  {schools.map(school => (
                      <button 
                          key={school.id} onClick={() => handleSelectSchool(school)}
                          className={`w-full text-left p-4 rounded-2xl transition-all border-2 ${activeSchool?.id === school.id ? 'bg-blue-50 border-blue-500 shadow-sm' : 'bg-white border-transparent hover:border-slate-200 hover:bg-slate-50'}`}
                      >
                          <p className="font-black text-slate-900 text-sm truncate">{school.name}</p>
                          <p className={`text-xs font-bold mt-1 uppercase tracking-widest ${activeSchool?.id === school.id ? 'text-blue-600' : 'text-slate-400'}`}>{school.code}</p>
                      </button>
                  ))}
              </div>
          </div>

          <div className="lg:col-span-8">
              {!activeSchool ? (
                  <div className="bg-slate-50 rounded-3xl border border-slate-200 border-dashed h-full flex flex-col items-center justify-center p-12 text-center text-slate-400">
                      <span className="text-6xl mb-4 opacity-50">🏫</span>
                      <h3 className="text-xl font-bold">Select a School</h3>
                      <p className="mt-2 text-sm">Click a school from the directory to manage its profile and features.</p>
                  </div>
              ) : (
                  <div className="space-y-6">
                      {message && <div className={`p-4 rounded-xl border font-bold text-center shadow-sm ${message.includes('Error') ? 'bg-red-50 text-red-700 border-red-200' : 'bg-green-50 text-green-700 border-green-200'}`}>{message}</div>}

                      <div className="bg-white rounded-3xl shadow-sm border border-blue-100 overflow-hidden relative">
                          <div className="absolute top-0 left-0 w-1.5 h-full bg-blue-500"></div>
                          <div className="p-6 md:p-8 flex flex-col md:flex-row justify-between gap-6 items-center">
                              <div className="w-full">
                                  <h4 className="text-xs font-black text-blue-500 uppercase tracking-widest mb-4">Portal Access Credentials</h4>
                                  <div className="flex flex-wrap gap-4 items-center">
                                      <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 flex-1">
                                          <p className="text-[10px] text-slate-400 font-bold uppercase mb-1">Username (Code)</p>
                                          <p className="font-mono font-black text-slate-800 text-lg">{formData.code}</p>
                                      </div>
                                      <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 flex-1">
                                          <p className="text-[10px] text-slate-400 font-bold uppercase mb-1">Portal Password</p>
                                          <input 
                                                type="text" 
                                                name="password" 
                                                value={formData.password || ''} 
                                                onChange={handleInputChange} 
                                                className="font-mono font-black text-blue-600 text-lg bg-transparent outline-none w-full placeholder:text-xl placeholder:tracking-widest placeholder:text-slate-400" 
                                                placeholder="••••••••" 
                                            />
                                      </div>
                                  </div>
                              </div>
                              <button onClick={copyLoginCredentials} className={`shrink-0 h-14 px-6 rounded-xl font-black text-sm transition-all shadow-md flex items-center gap-2 ${copied ? 'bg-green-500 text-white' : 'bg-blue-600 hover:bg-blue-700 text-white'}`}>
                                  {copied ? '✅ Credentials Copied' : '🔗 Copy Credentials'}
                              </button>
                          </div>
                      </div>

                      <div className="bg-white rounded-3xl shadow-sm border border-slate-200 overflow-hidden">
                          <div className="p-6 border-b border-slate-100 bg-slate-50 flex justify-between items-center">
                              <h4 className="text-sm font-black text-slate-800">Advanced Module Permissions</h4>
                          </div>
                          
                          <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
                              
                              <div className={`border-2 rounded-2xl p-5 transition-all ${formData.features_config?.student_registry?.enabled ? 'border-emerald-500 bg-white' : 'border-slate-200 bg-slate-50 opacity-60'}`}>
                                  <div className="flex justify-between items-center mb-4">
                                      <div className="flex items-center gap-3">
                                          <span className="text-2xl">🎓</span>
                                          <p className="font-black text-slate-900">Student Registry</p>
                                      </div>
                                      <input type="checkbox" checked={formData.features_config?.student_registry?.enabled} onChange={() => handleMainToggle('student_registry')} className="w-5 h-5 accent-emerald-500 cursor-pointer" />
                                  </div>
                                  <div className="space-y-3 pl-11 border-l-2 border-slate-100 ml-4">
                                      <label className="flex items-center gap-3 cursor-pointer group">
                                          <input type="checkbox" disabled={!formData.features_config?.student_registry?.enabled} checked={formData.features_config?.student_registry?.download_report} onChange={() => handleSubToggle('student_registry', 'download_report')} className="w-4 h-4 accent-blue-500 disabled:opacity-50" />
                                          <span className="text-xs font-bold text-slate-600 group-hover:text-blue-600">Download Excel/PDF Reports</span>
                                      </label>
                                      <label className="flex items-center gap-3 cursor-pointer group">
                                          <input type="checkbox" disabled={!formData.features_config?.student_registry?.enabled} checked={formData.features_config?.student_registry?.edit_profile} onChange={() => handleSubToggle('student_registry', 'edit_profile')} className="w-4 h-4 accent-blue-500 disabled:opacity-50" />
                                          <span className="text-xs font-bold text-slate-600 group-hover:text-blue-600">Edit Student Profiles</span>
                                      </label>
                                      <label className="flex items-center gap-3 cursor-pointer group">
                                          <input type="checkbox" disabled={!formData.features_config?.student_registry?.enabled} checked={formData.features_config?.student_registry?.mark_fees_cash} onChange={() => handleSubToggle('student_registry', 'mark_fees_cash')} className="w-4 h-4 accent-blue-500 disabled:opacity-50" />
                                          <span className="text-xs font-bold text-slate-600 group-hover:text-blue-600">Mark Fees as Cash Paid</span>
                                      </label>
                                      <label className="flex items-center gap-3 cursor-pointer group">
                                          <input type="checkbox" disabled={!formData.features_config?.student_registry?.enabled} checked={formData.features_config?.student_registry?.suspend_students !== false} onChange={() => handleSubToggle('student_registry', 'suspend_students')} className="w-4 h-4 accent-blue-500 disabled:opacity-50" />
                                          <span className="text-xs font-bold text-slate-600 group-hover:text-blue-600">Suspend/Reactivate Students</span>
                                      </label>
                                      <label className="flex items-center gap-3 cursor-pointer group">
                                          <input type="checkbox" disabled={!formData.features_config?.student_registry?.enabled} checked={formData.features_config?.student_registry?.student_timeline !== false} onChange={() => handleSubToggle('student_registry', 'student_timeline')} className="w-4 h-4 accent-blue-500 disabled:opacity-50" />
                                          <span className="text-xs font-bold text-slate-600 group-hover:text-blue-600">Enable Student Timeline (Logbook)</span>
                                      </label>
                                      <label className="flex items-center gap-3 cursor-pointer group">
                                          <input 
                                            type="checkbox" 
                                            disabled={!formData.features_config?.student_registry?.enabled} 
                                            checked={formData.features_config?.student_registry?.update_photo !== false} 
                                            onChange={() => handleSubToggle('student_registry', 'update_photo')} 
                                            className="w-4 h-4 accent-blue-500 disabled:opacity-50" 
                                          />
                                          <span className="text-xs font-bold text-slate-600 group-hover:text-blue-600">Enable Profile Photo Updates</span>
                                      </label>
                                      <label className="flex items-center gap-3 cursor-pointer group">
                                          <input 
                                            type="checkbox" 
                                            disabled={!formData.features_config?.student_registry?.enabled} 
                                            checked={formData.features_config?.student_registry?.mark_examee !== false} 
                                            onChange={() => handleSubToggle('student_registry', 'mark_examee')} 
                                            className="w-4 h-4 accent-blue-500 disabled:opacity-50" 
                                          />
                                          <span className="text-xs font-bold text-slate-600 group-hover:text-blue-600">Enable Mark as Examee</span>
                                      </label>
                                  </div>
                              </div>
                              
                              <div className={`border-2 rounded-2xl p-5 transition-all ${formData.features_config?.national_art_olympiad?.enabled ? 'border-emerald-500 bg-white' : 'border-slate-200 bg-slate-50 opacity-60'}`}>
                                <div className="flex justify-between items-center mb-4">
                                    <div className="flex items-center gap-3">
                                        <span className="text-2xl">🏆</span>
                                        <p className="font-black text-slate-900">National Art Olympiad</p>
                                    </div>
                                    <input 
                                        type="checkbox" 
                                        checked={formData.features_config?.national_art_olympiad?.enabled || false} 
                                        onChange={() => handleMainToggle('national_art_olympiad')} 
                                        className="w-5 h-5 accent-emerald-500 cursor-pointer" 
                                    />
                                </div>
                                <div className="space-y-3 pl-11 border-l-2 border-slate-100 ml-4">
                                    <label className="flex items-center gap-3 cursor-pointer group">
                                        <input 
                                            type="checkbox" 
                                            disabled={!formData.features_config?.national_art_olympiad?.enabled} 
                                            checked={formData.features_config?.national_art_olympiad?.school_portal || false} 
                                            onChange={() => handleSubToggle('national_art_olympiad', 'school_portal')} 
                                            className="w-4 h-4 accent-blue-500 disabled:opacity-50" 
                                        />
                                        <span className="text-xs font-bold text-slate-600 group-hover:text-blue-600">
                                            Show in School Admin Portal
                                        </span>
                                    </label>
                                    
                                    <label className="flex items-center gap-3 cursor-pointer group">
                                        <input 
                                            type="checkbox" 
                                            disabled={!formData.features_config?.national_art_olympiad?.enabled} 
                                            checked={formData.features_config?.national_art_olympiad?.student_portal || false} 
                                            onChange={() => handleSubToggle('national_art_olympiad', 'student_portal')} 
                                            className="w-4 h-4 accent-blue-500 disabled:opacity-50" 
                                        />
                                        <span className="text-xs font-bold text-slate-600 group-hover:text-blue-600">
                                            Show in Student App
                                        </span>
                                    </label>
                                </div>
                            </div>

                              <div className={`border-2 rounded-2xl p-5 transition-all ${formData.features_config?.results?.enabled ? 'border-emerald-500 bg-white' : 'border-slate-200 bg-slate-50 opacity-60'}`}>
                                  <div className="flex justify-between items-center mb-4">
                                      <div className="flex items-center gap-3">
                                          <span className="text-2xl">📊</span>
                                          <p className="font-black text-slate-900">Examination Results</p>
                                      </div>
                                      <input type="checkbox" checked={formData.features_config?.results?.enabled} onChange={() => handleMainToggle('results')} className="w-5 h-5 accent-emerald-500 cursor-pointer" />
                                  </div>
                                  <div className="space-y-3 pl-11 border-l-2 border-slate-100 ml-4">
                                      <label className="flex items-center gap-3 cursor-pointer group">
                                          <input type="checkbox" disabled={!formData.features_config?.results?.enabled} checked={formData.features_config?.results?.download_rank_report} onChange={() => handleSubToggle('results', 'download_rank_report')} className="w-4 h-4 accent-blue-500 disabled:opacity-50" />
                                          <span className="text-xs font-bold text-slate-600 group-hover:text-blue-600">Download Rank/Marks Report</span>
                                      </label>
                                  </div>
                              </div>

                              <div className={`border-2 rounded-2xl p-5 transition-all ${formData.features_config?.fee_approvals?.enabled ? 'border-emerald-500 bg-white' : 'border-slate-200 bg-slate-50 opacity-60'}`}>
                                  <div className="flex justify-between items-center mb-4">
                                      <div className="flex items-center gap-3">
                                          <span className="text-2xl">✅</span>
                                          <p className="font-black text-slate-900">Fee Approvals</p>
                                      </div>
                                      <input type="checkbox" checked={formData.features_config?.fee_approvals?.enabled} onChange={() => handleMainToggle('fee_approvals')} className="w-5 h-5 accent-emerald-500 cursor-pointer" />
                                  </div>
                                  <div className="space-y-3 pl-11 border-l-2 border-slate-100 ml-4">
                                      <label className="flex items-center gap-3 cursor-pointer group">
                                          <input type="checkbox" disabled={!formData.features_config?.fee_approvals?.enabled} checked={formData.features_config?.fee_approvals?.show_reports !== false} onChange={() => handleSubToggle('fee_approvals', 'show_reports')} className="w-4 h-4 accent-blue-500 disabled:opacity-50" />
                                          <span className="text-xs font-bold text-slate-600 group-hover:text-blue-600">Show Financial Analytics & Reports</span>
                                      </label>
                                  </div>
                              </div>

                              <div className={`border-2 rounded-2xl p-5 transition-all ${formData.features_config?.student_portal_fees?.enabled ? 'border-emerald-500 bg-white' : 'border-slate-200 bg-slate-50 opacity-60'}`}>
                                  <div className="flex justify-between items-center mb-4">
                                      <div className="flex items-center gap-3">
                                          <span className="text-2xl">💳</span>
                                          <p className="font-black text-slate-900">Student Portal: Fees</p>
                                      </div>
                                      <input type="checkbox" checked={formData.features_config?.student_portal_fees?.enabled} onChange={() => handleMainToggle('student_portal_fees')} className="w-5 h-5 accent-emerald-500 cursor-pointer" />
                                  </div>
                                  <div className="space-y-3 pl-11 border-l-2 border-slate-100 ml-4">
                                      <label className="flex items-center gap-3 cursor-pointer group">
                                          <input type="checkbox" disabled={!formData.features_config?.student_portal_fees?.enabled} checked={formData.features_config?.student_portal_fees?.allow_online_payments || false} onChange={() => handleSubToggle('student_portal_fees', 'allow_online_payments')} className="w-4 h-4 accent-blue-500 disabled:opacity-50" />
                                          <span className="text-xs font-bold text-slate-600 group-hover:text-blue-600">Enable Online Payment Collection (UPI/Bank)</span>
                                      </label>
                                  </div>
                              </div>

                              {[
                                  { key: 'session_transition', label: 'Next Academic Session Setup', desc: 'Allows school to activate & configure next year academic session', icon: '🚀' },
                                  { key: 'whatsapp_crm', label: 'WhatsApp API & Fee Reminders', desc: 'Direct WhatsApp notices, fee reminders, and CRM', icon: '💬' },
                                  { key: 'financial_statement', label: 'CFAC Ledger Statement', desc: 'Official Head Office Accounts', icon: '📜' }, // ADDED WITH CLEAR DESCRIPTION
                                  { key: 'payment_gateway', label: 'Fee Gateway Setup', icon: '⚙️' },
                                  { key: 'enroll_students', label: 'Enroll Students', icon: '📝' },
                                  { key: 'hall_of_fame', label: 'Hall of Fame', icon: '🖼️' },
                                  { key: 'syllabus', label: 'Lesson Plan', icon: '📚' },
                                  { key: 'academic_syllabus', label: 'Syllabus', icon: '📖' },
                                  { key: 'fee_master', label: 'Fee Master Builder', icon: '💰' },
                                  { key: 'notice_board', label: 'Notice Board', icon: '📌' },
                                  { key: 'download_hub', label: 'Download Hub', icon: '📥' },
                                  { key: 'news_events', label: 'News & Events', icon: '🗓️' },
                                  { key: 'id_cards', label: 'ID Card Generator', icon: '🪪' },
                                  { key: 'admit_cards', label: 'Admit Card Generator', icon: '🎫' },
                                  { key: 'certificates', label: 'Certificate Generator', icon: '🎓' },

                              ].map(mod => (
                                  // MODIFIED: Allows for the 'desc' attribute to render properly alongside the simple toggles
                                  <div key={mod.key} className={`border-[1.5px] rounded-2xl p-4 flex justify-between items-center transition-all ${formData.features_config?.[mod.key]?.enabled ? 'border-emerald-200 bg-emerald-50/30 shadow-sm' : 'border-slate-200 bg-slate-50 opacity-60'}`}>
                                      <div className="flex items-center gap-3">
                                          <span className="text-xl">{mod.icon}</span>
                                          <div>
                                              <p className={`font-bold text-sm ${formData.features_config?.[mod.key]?.enabled ? 'text-slate-900' : 'text-slate-500'}`}>{mod.label}</p>
                                              {mod.desc && <p className="text-[10px] font-bold text-slate-400 mt-0.5">{mod.desc}</p>}
                                          </div>
                                      </div>
                                      <input type="checkbox" checked={formData.features_config?.[mod.key]?.enabled || false} onChange={() => handleMainToggle(mod.key)} className="w-5 h-5 accent-emerald-500 cursor-pointer" />
                                  </div>
                              ))}

                          </div>
                          <div className="p-6 border-t border-slate-100 bg-slate-50 flex justify-end">
                              <button onClick={saveSchoolUpdates} disabled={loading} className="bg-slate-900 hover:bg-black text-white font-black px-10 py-3 rounded-xl shadow-lg transition-transform hover:-translate-y-0.5 disabled:opacity-50">
                                  {loading ? 'Saving...' : '💾 Save Security Settings'}
                              </button>
                          </div>
                      </div>

                  </div>
              )}
          </div>
      </div>
    </div>
  );
}