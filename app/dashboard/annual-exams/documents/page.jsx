"use client";
import React, { useState, useEffect } from 'react';
import { 
  MdSearch, 
  MdClose,
  MdDeleteOutline,
  MdFolderZip,
  MdUploadFile,
  MdFileDownload,
  MdInsertDriveFile,
  MdSecurity,
  MdPublic,
  MdCheckCircleOutline // <-- YOU MUST ADD THIS
} from 'react-icons/md';

export default function DocumentVault() {
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState('External'); // 'External' or 'Internal'
  
  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  
  const [formData, setFormData] = useState({
      title: '',
      description: '',
      category: 'External' // Default to sharing with schools
  });
  const [selectedFile, setSelectedFile] = useState(null);

  useEffect(() => {
    fetchDocuments();
  }, []);

  const fetchDocuments = async () => {
    setLoading(true);
    try {
      const res = await fetch(`https://cfac.in/api/exam-ops/documents`);
      if (res.ok) setDocuments(await res.json());
    } catch (err) {
      console.error("Failed to load documents", err);
    } finally {
      setLoading(false);
    }
  };

  const openUploadModal = () => {
      setFormData({
          title: '',
          description: '',
          category: activeTab
      });
      setSelectedFile(null);
      setIsModalOpen(true);
  };

  const handleFileUpload = async (e) => {
      e.preventDefault();
      if (!selectedFile) return alert("Please select a file to upload.");
      
      setSaving(true);
      const currentUser = JSON.parse(localStorage.getItem('cfac_user') || '{}');

      const payload = new FormData();
      payload.append('title', formData.title);
      payload.append('description', formData.description);
      payload.append('category', formData.category);
      payload.append('admin_name', currentUser.name || currentUser.full_name || 'Admin');
      payload.append('vault_file', selectedFile);

      try {
          const res = await fetch('https://cfac.in/api/exam-ops/documents', {
              method: 'POST',
              body: payload
          });

          if (res.ok) {
              fetchDocuments();
              setIsModalOpen(false);
              setActiveTab(formData.category); // Switch to the tab where the file was just uploaded
          } else {
              alert("Failed to upload document.");
          }
      } catch (err) {
          alert("Network error during upload.");
      } finally {
          setSaving(false);
      }
  };

  const handleDelete = async (id) => {
      if (!confirm("Are you sure you want to permanently delete this document?")) return;
      try {
          const res = await fetch(`https://cfac.in/api/exam-ops/documents/${id}`, { method: 'DELETE' });
          if (res.ok) fetchDocuments();
      } catch (err) {
          alert("Network error.");
      }
  };

  // Filter Logic: Tab -> Search Query
  const displayedDocs = documents.filter(d => {
      if (d.category !== activeTab) return false;
      const matchesSearch = d.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
                            d.description.toLowerCase().includes(searchQuery.toLowerCase());
      return matchesSearch;
  });

  return (
    <div className="flex flex-col h-full font-sans animate-fade-in bg-white">
      
      {/* EDGE-TO-EDGE HEADER */}
      <div className="px-8 py-6 border-b border-slate-200 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-white shrink-0">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">Document Vault</h1>
          <p className="text-sm font-medium text-slate-500 mt-1">Securely manage internal records and external files for distribution.</p>
        </div>

        <button 
            onClick={openUploadModal}
            className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 rounded-lg font-bold text-sm transition-colors shadow-sm"
        >
            <MdUploadFile className="text-lg" /> Upload Document
        </button>
      </div>

      {/* TAB NAVIGATION BAR */}
      <div className="flex border-b border-slate-200 px-8 bg-white shrink-0 pt-2">
          <button 
              onClick={() => setActiveTab('External')}
              className={`py-3 px-6 text-sm font-bold border-b-2 transition-colors flex items-center gap-2 ${
                  activeTab === 'External' ? 'border-blue-600 text-blue-700 bg-blue-50/50' : 'border-transparent text-slate-500 hover:text-slate-800 hover:bg-slate-50'
              }`}
          >
              <MdPublic className="text-lg" /> External (Schools)
              <span className="bg-slate-200 text-slate-600 px-2 py-0.5 rounded-full text-[10px] ml-1">{documents.filter(d => d.category === 'External').length}</span>
          </button>
          <button 
              onClick={() => setActiveTab('Internal')}
              className={`py-3 px-6 text-sm font-bold border-b-2 transition-colors flex items-center gap-2 ${
                  activeTab === 'Internal' ? 'border-amber-500 text-amber-700 bg-amber-50/50' : 'border-transparent text-slate-500 hover:text-slate-800 hover:bg-slate-50'
              }`}
          >
              <MdSecurity className="text-lg" /> Internal (Office Only)
              <span className="bg-slate-200 text-slate-600 px-2 py-0.5 rounded-full text-[10px] ml-1">{documents.filter(d => d.category === 'Internal').length}</span>
          </button>
      </div>

      {/* EDGE-TO-EDGE TOOLBAR */}
      <div className="px-8 py-3 bg-slate-50 border-b border-slate-200 flex flex-col md:flex-row items-center justify-between gap-6 shrink-0 h-[70px]">
          <div className="relative w-full md:max-w-md">
              <MdSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-xl" />
              <input 
                  type="text" 
                  placeholder="Search titles or descriptions..." 
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 bg-white border border-slate-200 rounded-lg text-sm font-semibold text-slate-700 outline-none focus:border-blue-500 shadow-sm transition-all"
              />
          </div>
      </div>

      {/* FULL-BLEED DATA TABLE */}
      <div className="flex-1 overflow-y-auto bg-white relative">
          <table className="w-full text-left border-collapse table-fixed">
              <thead className="sticky top-0 z-10 bg-slate-100 shadow-sm border-b border-slate-200">
                  <tr>
                      <th className="px-8 py-4 text-[11px] font-bold text-slate-500 uppercase tracking-widest w-[45%]">Document Details</th>
                      <th className="px-4 py-4 text-[11px] font-bold text-slate-500 uppercase tracking-widest w-[15%]">File Type</th>
                      <th className="px-4 py-4 text-[11px] font-bold text-slate-500 uppercase tracking-widest w-[20%]">Uploaded By</th>
                      <th className="px-8 py-4 text-[11px] font-bold text-slate-500 uppercase tracking-widest text-right w-[20%]">Action</th>
                  </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                  {loading ? (
                      <tr><td colSpan="4" className="p-12 text-center text-slate-400 font-bold animate-pulse">Loading vault records...</td></tr>
                  ) : displayedDocs.length === 0 ? (
                      <tr><td colSpan="4" className="p-12 text-center text-slate-500 font-medium">No documents found in this vault section.</td></tr>
                  ) : (
                      displayedDocs.map((doc) => {
                          const fileExt = doc.file_name.split('.').pop().toUpperCase();
                          return (
                              <tr key={doc.id} className="hover:bg-slate-50/70 transition-colors group">
                                  <td className="px-8 py-4">
                                      <div className="flex items-start gap-4">
                                          <div className={`w-10 h-10 rounded-lg mt-0.5 flex items-center justify-center shrink-0 border shadow-sm bg-white text-slate-400 border-slate-200`}>
                                              <MdInsertDriveFile className="text-xl" />
                                          </div>
                                          <div className="min-w-0 pr-4">
                                              <p className="font-bold text-slate-900 text-sm truncate" title={doc.title}>{doc.title}</p>
                                              <p className="text-xs text-slate-500 mt-1 leading-relaxed line-clamp-2" title={doc.description}>{doc.description}</p>
                                          </div>
                                      </div>
                                  </td>
                                  <td className="px-4 py-4">
                                      <span className="inline-flex items-center px-2 py-1 rounded bg-slate-100 text-slate-600 text-[10px] font-black uppercase tracking-widest border border-slate-200">
                                          {fileExt}
                                      </span>
                                      <p className="text-[10px] font-medium text-slate-400 mt-1.5 truncate" title={doc.file_name}>{doc.file_name}</p>
                                  </td>
                                  <td className="px-4 py-4">
                                      <p className="text-xs font-semibold text-slate-700 truncate">{doc.uploaded_by}</p>
                                      <p className="text-[10px] font-medium text-slate-400 mt-0.5">{new Date(doc.created_at).toLocaleDateString('en-IN')}</p>
                                  </td>
                                  <td className="px-8 py-4 text-right">
                                      <div className="flex items-center justify-end gap-2">
                                          <a 
                                              href={`https://cfac.in${doc.file_path}`} 
                                              download
                                              target="_blank"
                                              rel="noreferrer"
                                              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-blue-600 hover:text-white hover:border-blue-600 hover:bg-blue-600 transition-all shadow-sm text-xs font-bold"
                                              title="Download File"
                                          >
                                              <MdFileDownload className="text-base" /> Download
                                          </a>
                                          <button 
                                              onClick={() => handleDelete(doc.id)}
                                              className="p-1.5 rounded-lg bg-white border border-slate-200 text-slate-400 hover:text-red-600 hover:border-red-300 hover:bg-red-50 transition-all shadow-sm"
                                              title="Delete Document"
                                          >
                                              <MdDeleteOutline className="text-lg" />
                                          </button>
                                      </div>
                                  </td>
                              </tr>
                          )
                      })
                  )}
              </tbody>
          </table>
      </div>

      {/* UPLOAD MODAL (SLIDE OVER) */}
      {isModalOpen && (
          <div className="fixed inset-0 z-[200] flex justify-end">
              <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" onClick={() => setIsModalOpen(false)}></div>
              
              <div className="w-full max-w-md bg-white h-full shadow-2xl relative z-10 flex flex-col animate-fade-in border-l border-slate-200">
                  <div className="p-6 border-b border-slate-100 bg-slate-50 flex justify-between items-center shrink-0">
                      <div>
                          <h3 className="text-lg font-black text-slate-900">Upload Document</h3>
                          <p className="text-xs font-semibold text-slate-500 mt-1">Add files to the operational vault</p>
                      </div>
                      <button onClick={() => setIsModalOpen(false)} className="w-8 h-8 flex items-center justify-center rounded-lg bg-white border border-slate-200 text-slate-500 hover:text-red-500 transition-colors shadow-sm">
                          <MdClose className="text-lg" />
                      </button>
                  </div>

                  <div className="p-6 flex-1 overflow-y-auto">
                      <form id="upload-form" onSubmit={handleFileUpload} className="space-y-6">
                          
                          {/* Visibility Selection */}
                          <div className="bg-slate-50 p-1.5 rounded-xl border border-slate-200 flex">
                              <button 
                                  type="button"
                                  onClick={() => setFormData({...formData, category: 'External'})}
                                  className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-2 ${formData.category === 'External' ? 'bg-white shadow-sm text-blue-700 border border-slate-200/50' : 'text-slate-500 hover:text-slate-700'}`}
                              >
                                  <MdPublic className="text-base" /> External
                              </button>
                              <button 
                                  type="button"
                                  onClick={() => setFormData({...formData, category: 'Internal'})}
                                  className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-2 ${formData.category === 'Internal' ? 'bg-white shadow-sm text-amber-700 border border-slate-200/50' : 'text-slate-500 hover:text-slate-700'}`}
                              >
                                  <MdSecurity className="text-base" /> Internal
                              </button>
                          </div>

                          <div>
                              <label className="text-[11px] font-bold text-slate-500 uppercase tracking-widest block mb-2">Document Title <span className="text-red-500">*</span></label>
                              <input 
                                  type="text" 
                                  required
                                  placeholder="e.g. 2026 Annual Question Paper Set A"
                                  value={formData.title}
                                  onChange={e => setFormData({...formData, title: e.target.value})}
                                  className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl text-sm font-bold text-slate-800 outline-none focus:border-blue-500 shadow-sm transition-colors"
                              />
                          </div>

                          <div>
                              <label className="text-[11px] font-bold text-slate-500 uppercase tracking-widest block mb-2">Narration / Description <span className="text-red-500">*</span></label>
                              <textarea 
                                  rows="3"
                                  required
                                  value={formData.description}
                                  onChange={e => setFormData({...formData, description: e.target.value})}
                                  placeholder="Provide details about what this document contains..."
                                  className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl text-sm font-medium text-slate-800 outline-none focus:border-blue-500 shadow-sm transition-colors resize-none"
                              ></textarea>
                          </div>
                          
                          <div className={`p-5 rounded-xl border border-dashed flex flex-col items-center justify-center text-center transition-colors ${selectedFile ? 'bg-emerald-50 border-emerald-300' : 'bg-slate-50 border-slate-300 hover:bg-blue-50 hover:border-blue-300'}`}>
                              <input 
                                  type="file" 
                                  required
                                  id="vault_file"
                                  onChange={e => setSelectedFile(e.target.files[0])}
                                  className="hidden"
                              />
                              <label htmlFor="vault_file" className="cursor-pointer flex flex-col items-center w-full">
                                  <div className={`w-12 h-12 rounded-full flex items-center justify-center mb-3 ${selectedFile ? 'bg-emerald-100 text-emerald-600' : 'bg-white border border-slate-200 text-slate-400 shadow-sm'}`}>
                                      {selectedFile ? <MdCheckCircleOutline className="text-2xl" /> : <MdUploadFile className="text-2xl" />}
                                  </div>
                                  <span className={`text-sm font-bold ${selectedFile ? 'text-emerald-700' : 'text-blue-600'}`}>
                                      {selectedFile ? 'File Selected' : 'Click to Browse Files'}
                                  </span>
                                  <span className="text-[10px] font-bold text-slate-400 mt-1">Supports PDF, CSV, JPG, PNG, DOCX</span>
                              </label>
                              
                              {selectedFile && (
                                  <p className="mt-4 px-3 py-1 bg-white border border-emerald-100 rounded text-xs font-mono font-bold text-emerald-800 truncate max-w-[250px]">
                                      {selectedFile.name}
                                  </p>
                              )}
                          </div>
                      </form>
                  </div>

                  <div className="p-6 border-t border-slate-100 bg-white grid grid-cols-2 gap-3 shrink-0">
                      <button 
                          onClick={() => setIsModalOpen(false)}
                          className="py-3 rounded-xl font-bold text-sm text-slate-600 bg-slate-100 hover:bg-slate-200 transition-colors shadow-sm"
                      >
                          Cancel
                      </button>
                      <button 
                          type="submit"
                          form="upload-form"
                          disabled={saving}
                          className="py-3 rounded-xl font-bold text-sm text-white bg-blue-600 hover:bg-blue-700 shadow-md transition-all disabled:opacity-50 flex justify-center items-center gap-2 border border-transparent"
                      >
                          {saving ? 'Uploading...' : 'Save to Vault'}
                      </button>
                  </div>
              </div>
          </div>
      )}

    </div>
  );
}