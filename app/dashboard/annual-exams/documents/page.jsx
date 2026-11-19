"use client";
import React, { useState, useEffect } from 'react';
import { 
  MdSearch, 
  MdClose,
  MdDeleteOutline,
  MdUploadFile,
  MdFileDownload,
  MdInsertDriveFile,
  MdSecurity,
  MdPublic,
  MdCheckCircleOutline,
  MdLink,
  MdOpenInNew,
  MdEdit 
} from 'react-icons/md';

export default function DocumentVault() {
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState('External'); 
  
  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploadMode, setUploadMode] = useState('file'); 
  const [editId, setEditId] = useState(null); 
  
  const [formData, setFormData] = useState({
      title: '',
      description: '',
      category: 'External',
      linkUrl: '' 
  });
  const [selectedFile, setSelectedFile] = useState(null);

  const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'https://cfac.in';

  useEffect(() => {
    fetchDocuments();
  }, []);

  const fetchDocuments = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/api/exam-ops/documents`);
      if (res.ok) setDocuments(await res.json());
    } catch (err) {
      console.error("Failed to load documents", err);
    } finally {
      setLoading(false);
    }
  };

  const openUploadModal = (doc = null) => {
      if (doc && doc.id) {
          setEditId(doc.id);
          const isLink = doc.file_path && doc.file_path.startsWith('http');
          setUploadMode(isLink ? 'link' : 'file');
          setFormData({
              title: doc.title || '',
              description: doc.description || '',
              category: doc.category || activeTab,
              linkUrl: isLink ? doc.file_path : ''
          });
      } else {
          setEditId(null);
          setUploadMode('file');
          setFormData({
              title: '',
              description: '',
              category: activeTab,
              linkUrl: ''
          });
      }
      setSelectedFile(null);
      setIsModalOpen(true);
  };

  const handleFileUpload = async (e) => {
      e.preventDefault();
      
      if (!editId && uploadMode === 'file' && !selectedFile) return alert("Please select a file to upload.");
      if (uploadMode === 'link' && !formData.linkUrl) return alert("Please enter a valid URL.");
      
      setSaving(true);
      const currentUser = JSON.parse(localStorage.getItem('cfac_user') || '{}');

      // --- PHP BRIDGE UPLOAD LOGIC ---
      let finalFilePath = formData.linkUrl;
      let originalFileName = '';

      if (uploadMode === 'file' && selectedFile) {
          const phpFormData = new FormData();
          phpFormData.append('file', selectedFile);

          try {
              // Points to a dedicated vault uploader so files don't mix with student photos
              const uploadRes = await fetch('https://portal.cfac.in/upload_vault.php', {
                  method: 'POST',
                  body: phpFormData
              });
              const uploadData = await uploadRes.json();

              if (!uploadData.success) {
                  setSaving(false);
                  return alert(uploadData.error || 'PHP Upload failed.');
              }
              finalFilePath = uploadData.url; 
              originalFileName = selectedFile.name; 
          } catch (uploadErr) {
              setSaving(false);
              return alert('Network error connecting to PHP bridge.');
          }
      }
      
      // Construct the JSON payload for the Node.js backend
      const payload = {
          title: formData.title,
          description: formData.description,
          category: formData.category,
          upload_mode: uploadMode,
          admin_name: currentUser.name || currentUser.full_name || 'Admin',
          link_url: finalFilePath, 
          original_file_name: originalFileName 
      };

      const url = editId ? `${API_BASE}/api/exam-ops/documents/${editId}/json` : `${API_BASE}/api/exam-ops/documents/json`;
      const method = editId ? 'PUT' : 'POST';

      try {
          const res = await fetch(url, { 
              method, 
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(payload) 
          });

          if (res.ok) {
              fetchDocuments();
              setIsModalOpen(false);
              setActiveTab(formData.category); 
          } else {
              alert("Failed to save document record.");
          }
      } catch (err) {
          alert("Network error during document registry save.");
      } finally {
          setSaving(false);
      }
  };

  const handleDelete = async (id) => {
      if (!confirm("Are you sure you want to permanently delete this document/link?")) return;
      try {
          const res = await fetch(`${API_BASE}/api/exam-ops/documents/${id}`, { method: 'DELETE' });
          if (res.ok) fetchDocuments();
      } catch (err) {
          alert("Network error.");
      }
  };

  const displayedDocs = documents.filter(d => {
      if (d.category !== activeTab) return false;
      return d.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
             (d.description && d.description.toLowerCase().includes(searchQuery.toLowerCase()));
  });

  return (
    <div className="flex flex-col h-full font-sans animate-fade-in bg-white">
      
      <div className="px-8 py-6 border-b border-slate-200 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-white shrink-0">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">Document Vault</h1>
          <p className="text-sm font-medium text-slate-500 mt-1">Securely manage internal records and external files or links.</p>
        </div>

        <button 
            onClick={() => openUploadModal(null)}
            className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 rounded-lg font-bold text-sm transition-colors shadow-sm"
        >
            <MdUploadFile className="text-lg" /> Upload / Add Link
        </button>
      </div>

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

      <div className="flex-1 overflow-y-auto bg-white relative">
          <table className="w-full text-left border-collapse table-fixed">
              <thead className="sticky top-0 z-10 bg-slate-100 shadow-sm border-b border-slate-200">
                  <tr>
                      <th className="px-8 py-4 text-[11px] font-bold text-slate-500 uppercase tracking-widest w-[45%]">Resource Details</th>
                      <th className="px-4 py-4 text-[11px] font-bold text-slate-500 uppercase tracking-widest w-[15%]">Type</th>
                      <th className="px-4 py-4 text-[11px] font-bold text-slate-500 uppercase tracking-widest w-[20%]">Added By</th>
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
                          const isLink = doc.file_path && doc.file_path.startsWith('http');
                          const fileExt = isLink ? 'LINK' : doc.file_name.split('.').pop().toUpperCase();
                          const targetUrl = isLink ? doc.file_path : `${API_BASE}${doc.file_path}`;

                          return (
                              <tr key={doc.id} className="hover:bg-slate-50/70 transition-colors group">
                                  <td className="px-8 py-4">
                                      <div className="flex items-start gap-4">
                                          <div className={`w-10 h-10 rounded-lg mt-0.5 flex items-center justify-center shrink-0 border shadow-sm ${isLink ? 'bg-indigo-50 text-indigo-500 border-indigo-200' : 'bg-white text-slate-400 border-slate-200'}`}>
                                              {isLink ? <MdLink className="text-xl" /> : <MdInsertDriveFile className="text-xl" />}
                                          </div>
                                          <div className="min-w-0 pr-4">
                                              <p className="font-bold text-slate-900 text-sm truncate" title={doc.title}>{doc.title}</p>
                                              <p className="text-xs text-slate-500 mt-1 leading-relaxed line-clamp-2" title={doc.description}>{doc.description || 'No description provided.'}</p>
                                          </div>
                                      </div>
                                  </td>
                                  <td className="px-4 py-4">
                                      <span className={`inline-flex items-center px-2 py-1 rounded text-[10px] font-black uppercase tracking-widest border ${isLink ? 'bg-indigo-100 text-indigo-700 border-indigo-200' : 'bg-slate-100 text-slate-600 border-slate-200'}`}>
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
                                              href={targetUrl} 
                                              download={!isLink}
                                              target="_blank"
                                              rel="noreferrer"
                                              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border transition-all shadow-sm text-xs font-bold ${isLink ? 'bg-white border-indigo-200 text-indigo-600 hover:text-white hover:border-indigo-600 hover:bg-indigo-600' : 'bg-white border-slate-200 text-blue-600 hover:text-white hover:border-blue-600 hover:bg-blue-600'}`}
                                          >
                                              {isLink ? <><MdOpenInNew className="text-base" /> Open</> : <><MdFileDownload className="text-base" /> Download</>}
                                          </a>
                                          
                                          <button 
                                              onClick={() => openUploadModal(doc)}
                                              className="p-1.5 rounded-lg bg-white border border-slate-200 text-slate-500 hover:text-indigo-600 hover:border-indigo-300 hover:bg-indigo-50 transition-all shadow-sm"
                                              title="Edit Record"
                                          >
                                              <MdEdit className="text-lg" />
                                          </button>

                                          <button 
                                              onClick={() => handleDelete(doc.id)}
                                              className="p-1.5 rounded-lg bg-white border border-slate-200 text-slate-400 hover:text-red-600 hover:border-red-300 hover:bg-red-50 transition-all shadow-sm"
                                              title="Delete Record"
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

      {isModalOpen && (
          <div className="fixed inset-0 z-[200] flex justify-end">
              <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" onClick={() => setIsModalOpen(false)}></div>
              
              <div className="w-full max-w-md bg-white h-full shadow-2xl relative z-10 flex flex-col animate-fade-in border-l border-slate-200">
                  <div className="p-6 border-b border-slate-100 bg-slate-50 flex justify-between items-center shrink-0">
                      <div>
                          <h3 className="text-lg font-black text-slate-900">{editId ? 'Edit Resource' : 'Add Resource'}</h3>
                          <p className="text-xs font-semibold text-slate-500 mt-1">Upload files or share external links</p>
                      </div>
                      <button onClick={() => setIsModalOpen(false)} className="w-8 h-8 flex items-center justify-center rounded-lg bg-white border border-slate-200 text-slate-500 hover:text-red-500 transition-colors shadow-sm">
                          <MdClose className="text-lg" />
                      </button>
                  </div>

                  <div className="p-6 flex-1 overflow-y-auto">
                      <form id="upload-form" onSubmit={handleFileUpload} className="space-y-6">
                          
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

                          <div className="bg-slate-100 p-1.5 rounded-xl flex">
                              <button 
                                  type="button"
                                  onClick={() => setUploadMode('file')}
                                  className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all ${uploadMode === 'file' ? 'bg-white shadow-sm text-slate-800' : 'text-slate-500 hover:text-slate-700'}`}
                              >
                                  Upload File
                              </button>
                              <button 
                                  type="button"
                                  onClick={() => setUploadMode('link')}
                                  className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all ${uploadMode === 'link' ? 'bg-white shadow-sm text-slate-800' : 'text-slate-500 hover:text-slate-700'}`}
                              >
                                  Add External Link
                              </button>
                          </div>

                          <div>
                              <label className="text-[11px] font-bold text-slate-500 uppercase tracking-widest block mb-2">Resource Title <span className="text-red-500">*</span></label>
                              <input 
                                  type="text" 
                                  required
                                  placeholder="e.g. 2026 Annual Question Paper"
                                  value={formData.title}
                                  onChange={e => setFormData({...formData, title: e.target.value})}
                                  className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl text-sm font-bold text-slate-800 outline-none focus:border-blue-500 shadow-sm transition-colors"
                              />
                          </div>

                          <div>
                              <label className="text-[11px] font-bold text-slate-500 uppercase tracking-widest block mb-2">Narration / Description</label>
                              <textarea 
                                  rows="3"
                                  value={formData.description}
                                  onChange={e => setFormData({...formData, description: e.target.value})}
                                  placeholder="Provide details about what this resource contains..."
                                  className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl text-sm font-medium text-slate-800 outline-none focus:border-blue-500 shadow-sm transition-colors resize-none"
                              ></textarea>
                          </div>
                          
                          {uploadMode === 'file' ? (
                              <div className={`p-5 rounded-xl border border-dashed flex flex-col items-center justify-center text-center transition-colors ${selectedFile ? 'bg-emerald-50 border-emerald-300' : 'bg-slate-50 border-slate-300 hover:bg-blue-50 hover:border-blue-300'}`}>
                                  <input 
                                      type="file" 
                                      id="vault_file"
                                      onChange={e => setSelectedFile(e.target.files[0])}
                                      className="hidden"
                                      accept=".pdf,.csv,.jpg,.jpeg,.png,.docx"
                                  />
                                  <label htmlFor="vault_file" className="cursor-pointer flex flex-col items-center w-full">
                                      <div className={`w-12 h-12 rounded-full flex items-center justify-center mb-3 ${selectedFile ? 'bg-emerald-100 text-emerald-600' : 'bg-white border border-slate-200 text-slate-400 shadow-sm'}`}>
                                          {selectedFile ? <MdCheckCircleOutline className="text-2xl" /> : <MdUploadFile className="text-2xl" />}
                                      </div>
                                      <span className={`text-sm font-bold ${selectedFile ? 'text-emerald-700' : 'text-blue-600'}`}>
                                          {selectedFile ? 'File Selected' : (editId ? 'Click to Browse (Optional)' : 'Click to Browse Files')}
                                      </span>
                                      <span className="text-[10px] font-bold text-slate-400 mt-1">Supports PDF, CSV, JPG, PNG, DOCX</span>
                                  </label>
                                  
                                  {selectedFile && (
                                      <p className="mt-4 px-3 py-1 bg-white border border-emerald-100 rounded text-xs font-mono font-bold text-emerald-800 truncate max-w-[250px]">
                                          {selectedFile.name}
                                      </p>
                                  )}
                              </div>
                          ) : (
                              <div>
                                  <label className="text-[11px] font-bold text-slate-500 uppercase tracking-widest block mb-2">Target URL <span className="text-red-500">*</span></label>
                                  <input 
                                      type="url" 
                                      required={uploadMode === 'link'}
                                      placeholder="https://drive.google.com/..."
                                      value={formData.linkUrl}
                                      onChange={e => setFormData({...formData, linkUrl: e.target.value})}
                                      className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl text-sm font-bold text-slate-800 outline-none focus:border-blue-500 shadow-sm transition-colors"
                                  />
                              </div>
                          )}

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
                          {saving ? 'Saving...' : (editId ? 'Update Resource' : 'Save Resource')}
                      </button>
                  </div>
              </div>
          </div>
      )}

    </div>
  );
}