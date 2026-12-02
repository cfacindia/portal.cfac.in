"use client";
import React, { useState, useEffect, useMemo } from 'react';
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
  MdCheckCircle,
  MdWarningAmber,
  MdLink,
  MdOpenInNew,
  MdEdit,
  MdRefresh,
  MdContentCopy,
  MdFolderShared,
  MdAdd,
  MdVisibility
} from 'react-icons/md';

export default function DocumentVault() {
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [syncingSheet, setSyncingSheet] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState('External'); // 'External' | 'Internal'
  const [typeFilter, setTypeFilter] = useState('all'); // 'all' | 'file' | 'link'

  // Modal & Drawer States
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [deleteModal, setDeleteModal] = useState({ open: false, doc: null, reason: '', error: '' });
  const [saving, setSaving] = useState(false);
  const [uploadMode, setUploadMode] = useState('file');
  const [editId, setEditId] = useState(null);
  const [toast, setToast] = useState(null);

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    category: 'External',
    linkUrl: ''
  });
  const [selectedFile, setSelectedFile] = useState(null);

  const API_BASE = (process.env.NEXT_PUBLIC_CFAC_API || process.env.NEXT_PUBLIC_API_URL || 'https://cfac.in')
    .replace(/\/+$/, '')
    .replace(/\/api$/i, '');
  const BACKUP_SHEET_URL = 'https://docs.google.com/spreadsheets/d/1NtyuFp7i1yCoBxWs8V2Y_LWbPHZ-8rDKCEEIRsXaQaQ/edit';

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3500);
  };

  useEffect(() => {
    fetchDocuments(false);
  }, []);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        if (deleteModal.open) setDeleteModal({ open: false, doc: null, reason: '', error: '' });
        else if (isModalOpen) setIsModalOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [deleteModal.open, isModalOpen]);

  const fetchDocuments = async (isBackgroundSync = false, silentToast = false) => {
    if (isBackgroundSync) setSyncing(true);
    else setLoading(true);

    try {
      const res = await fetch(`${API_BASE}/api/exam-ops/documents`, { cache: 'no-store' });
      if (res.ok) {
        setDocuments(await res.json());
        if (isBackgroundSync && !silentToast) showToast('Document vault synced.');
      } else {
        setDocuments([]);
      }
    } catch (err) {
      console.error("Failed to load documents", err);
      showToast('Connection error. Could not load documents.', 'error');
    } finally {
      setLoading(false);
      setSyncing(false);
    }
  };

  const handleSyncToSheet = async () => {
    if (syncingSheet) return;
    setSyncingSheet(true);
    try {
      const res = await fetch(`${API_BASE}/api/exam-ops/documents/sync-sheet`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || 'Failed to sync with Google Sheet.');
      }
      showToast(data.message || `Synced ${data.total || 0} document(s) to Google Sheet.`);
    } catch (err) {
      showToast(`Sheet sync failed: ${err.message}`, 'error');
    } finally {
      setSyncingSheet(false);
    }
  };

  const openUploadModal = (doc = null) => {
    if (doc && doc.id) {
      setEditId(doc.id);
      const isLink = Boolean(doc.file_path && doc.file_path.startsWith('http'));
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

    if (!editId && uploadMode === 'file' && !selectedFile) {
      showToast('Please select a file to upload.', 'error');
      return;
    }
    if (uploadMode === 'link' && !formData.linkUrl.trim()) {
      showToast('Please enter a valid URL.', 'error');
      return;
    }

    setSaving(true);
    const currentUser = JSON.parse(localStorage.getItem('cfac_user') || '{}');

    // --- PHP BRIDGE UPLOAD LOGIC ---
    let finalFilePath = formData.linkUrl;
    let originalFileName = '';

    if (uploadMode === 'file' && selectedFile) {
      const phpFormData = new FormData();
      phpFormData.append('file', selectedFile);

      try {
        const uploadRes = await fetch('https://portal.cfac.in/upload_vault.php', {
          method: 'POST',
          body: phpFormData
        });
        const uploadData = await uploadRes.json();

        if (!uploadData.success) {
          setSaving(false);
          showToast(uploadData.error || 'File upload failed.', 'error');
          return;
        }
        finalFilePath = uploadData.url;
        originalFileName = selectedFile.name;
      } catch (uploadErr) {
        setSaving(false);
        showToast('Network error connecting to upload server.', 'error');
        return;
      }
    }

    const payload = {
      title: formData.title,
      description: formData.description,
      category: formData.category,
      upload_mode: uploadMode,
      admin_name: currentUser.name || currentUser.full_name || 'Admin',
      link_url: finalFilePath,
      original_file_name: originalFileName
    };

    const url = editId
      ? `${API_BASE}/api/exam-ops/documents/${editId}/json`
      : `${API_BASE}/api/exam-ops/documents/json`;
    const method = editId ? 'PUT' : 'POST';

    try {
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (res.ok) {
        const resData = await res.json().catch(() => ({}));
        if (resData.google_synced === false) {
          showToast(
            `${editId ? 'Resource updated' : 'Resource added'}, but Sheet sync failed: ${resData.google_sync_error || 'Check server logs.'}`,
            'error'
          );
        } else if (resData.google_synced === true) {
          showToast(editId ? 'Resource updated & synced to Sheet.' : 'Resource added & synced to Sheet.');
        } else {
          showToast(editId ? 'Resource updated successfully.' : 'Resource added to vault.');
        }
        setIsModalOpen(false);
        setActiveTab(formData.category);
        fetchDocuments(true, true);
      } else {
        showToast('Failed to save document record.', 'error');
      }
    } catch (err) {
      showToast('Network error during document registry save.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const executeDelete = async () => {
    const doc = deleteModal.doc;
    if (!doc) return;
    const trimmedReason = (deleteModal.reason || '').trim();
    if (!trimmedReason) {
      setDeleteModal((prev) => ({
        ...prev,
        error: 'A deletion reason is required before deleting this resource.'
      }));
      showToast('Please enter a deletion reason.', 'error');
      return;
    }

    const currentUser = JSON.parse(localStorage.getItem('cfac_user') || '{}');
    const deletedBy = currentUser.name || currentUser.full_name || 'Admin';

    setSaving(true);
    try {
      const res = await fetch(`${API_BASE}/api/exam-ops/documents/${doc.id}`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          delete_reason: trimmedReason,
          deleted_by: deletedBy
        })
      });
      const resData = await res.json().catch(() => ({}));
      if (res.ok) {
        if (resData.google_synced === false) {
          showToast(
            `"${doc.title}" deleted, but Sheet audit log failed: ${resData.google_sync_error || 'Check server logs.'}`,
            'error'
          );
        } else {
          showToast(`"${doc.title}" deleted & audit record saved to Sheet.`);
        }
        setDeleteModal({ open: false, doc: null, reason: '', error: '' });
        fetchDocuments(true, true);
      } else {
        const msg = resData.error || 'Failed to delete resource.';
        setDeleteModal((prev) => ({ ...prev, error: msg }));
        showToast(msg, 'error');
      }
    } catch (err) {
      showToast('Network error while deleting resource.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleCopyUrl = async (url) => {
    try {
      await navigator.clipboard.writeText(url);
      showToast('Resource link copied to clipboard.');
    } catch {
      showToast('Could not copy link.', 'error');
    }
  };

  // Counts & Filtered Documents
  const externalCount = useMemo(() => documents.filter((d) => d.category === 'External').length, [documents]);
  const internalCount = useMemo(() => documents.filter((d) => d.category === 'Internal').length, [documents]);

  const displayedDocs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return documents.filter((d) => {
      if (d.category !== activeTab) return false;

      const isLink = Boolean(d.file_path && d.file_path.startsWith('http'));
      if (typeFilter === 'link' && !isLink) return false;
      if (typeFilter === 'file' && isLink) return false;

      if (!q) return true;
      return (
        d.title?.toLowerCase().includes(q) ||
        d.description?.toLowerCase().includes(q) ||
        d.file_name?.toLowerCase().includes(q) ||
        d.uploaded_by?.toLowerCase().includes(q)
      );
    });
  }, [documents, activeTab, typeFilter, searchQuery]);

  return (
    <div className="flex flex-col h-full font-sans bg-[#f8fafc] text-slate-800 absolute inset-0 overflow-hidden">
      {/* TOAST NOTIFICATION */}
      {toast && (
        <div
          className={`fixed top-5 right-5 z-[300] max-w-md px-4 py-3 rounded-xl shadow-lg border text-xs font-semibold animate-in slide-in-from-top-3 fade-in duration-200 ${
            toast.type === 'error'
              ? 'bg-red-600 text-white border-red-500'
              : 'bg-slate-900 text-white border-slate-800'
          }`}
        >
          <div className="flex items-center gap-2.5">
            {toast.type === 'error' ? (
              <MdWarningAmber className="text-base shrink-0" />
            ) : (
              <MdCheckCircle className="text-base shrink-0 text-emerald-400" />
            )}
            <span>{toast.message}</span>
            <button onClick={() => setToast(null)} className="ml-2 text-white/70 hover:text-white">
              <MdClose className="text-base" />
            </button>
          </div>
        </div>
      )}

      {/* TOP HEADER BAR */}
      <div className="px-5 py-3.5 bg-white border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 shrink-0 z-10">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-lg bg-blue-50 border border-blue-200 text-blue-600 flex items-center justify-center shrink-0">
            <MdFolderShared className="text-xl" />
          </div>
          <div className="min-w-0">
            <h1 className="text-base font-bold text-slate-900 tracking-tight leading-tight truncate">
              Document Vault
            </h1>
            <p className="text-xs text-slate-500 truncate mt-0.5">
              Manage external school resources, question papers, and internal office files or links.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <button
            type="button"
            onClick={() => fetchDocuments(true)}
            disabled={syncing}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-slate-600 hover:text-blue-600 hover:border-blue-300 hover:bg-blue-50/40 text-xs font-semibold transition-colors disabled:opacity-50"
            title="Sync Latest Documents"
          >
            <MdRefresh className={`text-sm ${syncing ? 'animate-spin text-blue-600' : ''}`} />
            <span>Sync</span>
          </button>

          <button
            type="button"
            onClick={handleSyncToSheet}
            disabled={syncingSheet}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 hover:bg-emerald-100 hover:border-emerald-300 text-xs font-semibold transition-colors disabled:opacity-50"
            title="Sync all vault documents & links to Document Vault Backup Google Sheet"
          >
            <MdRefresh className={`text-sm ${syncingSheet ? 'animate-spin' : ''}`} />
            <span>{syncingSheet ? 'Syncing Sheet...' : 'Sync to Sheet'}</span>
          </button>

          <a
            href={BACKUP_SHEET_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-slate-600 hover:text-emerald-700 hover:border-emerald-300 hover:bg-emerald-50/40 text-xs font-semibold transition-colors"
            title="Open Document Vault Backup in Google Sheets"
          >
            <MdOpenInNew className="text-sm" />
            <span>Open Sheet</span>
          </a>

          <button
            type="button"
            onClick={() => openUploadModal(null)}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold transition-colors shadow-xs"
          >
            <MdAdd className="text-base" />
            <span>Add Resource</span>
          </button>
        </div>
      </div>

      {/* UNIFIED CATEGORY, SEARCH & FILTER TOOLBAR */}
      <div className="px-5 py-2.5 bg-slate-50/80 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 shrink-0">
        {/* Vault Category Switcher */}
        <div className="flex items-center bg-white p-0.5 rounded-lg border border-slate-200 text-xs">
          <button
            type="button"
            onClick={() => setActiveTab('External')}
            className={`px-3 py-1.5 rounded-md font-semibold transition-colors inline-flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === 'External'
                ? 'bg-blue-600 text-white shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <MdPublic className="text-sm" />
            <span>External (Schools)</span>
            <span
              className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                activeTab === 'External' ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'
              }`}
            >
              {externalCount}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('Internal')}
            className={`px-3 py-1.5 rounded-md font-semibold transition-colors inline-flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === 'Internal'
                ? 'bg-amber-600 text-white shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <MdSecurity className="text-sm" />
            <span>Internal (Office Only)</span>
            <span
              className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                activeTab === 'Internal' ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'
              }`}
            >
              {internalCount}
            </span>
          </button>
        </div>

        {/* Search & Type Filter */}
        <div className="flex items-center gap-2 flex-wrap flex-1 sm:flex-initial justify-end">
          <div className="relative w-full sm:w-64">
            <MdSearch className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 text-base" />
            <input
              type="text"
              placeholder="Search title, description, file..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-8 pr-7 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-medium text-slate-700 outline-none focus:border-blue-500 transition-colors"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                <MdClose className="text-sm" />
              </button>
            )}
          </div>

          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="bg-white border border-slate-200 text-slate-700 text-xs font-semibold rounded-lg px-2.5 py-1.5 outline-none focus:border-blue-500 cursor-pointer"
          >
            <option value="all">All Types</option>
            <option value="file">Uploaded Files</option>
            <option value="link">External Links</option>
          </select>
        </div>
      </div>

      {/* SLEEK HORIZONTAL RESOURCE LIST */}
      <div className="flex-1 overflow-y-auto px-5 py-4">
        {loading ? (
          <div className="space-y-2.5">
            {[1, 2, 3, 4, 5].map((i) => (
              <div
                key={i}
                className="h-16 bg-white border border-slate-200 rounded-xl px-4 flex items-center justify-between gap-4 animate-pulse"
              >
                <div className="flex items-center gap-3 flex-1">
                  <div className="w-9 h-9 rounded-lg bg-slate-200" />
                  <div className="space-y-2 flex-1 max-w-sm">
                    <div className="h-3.5 bg-slate-200 rounded w-2/3" />
                    <div className="h-2.5 bg-slate-100 rounded w-1/2" />
                  </div>
                </div>
                <div className="hidden md:flex items-center gap-6">
                  <div className="h-5 w-16 bg-slate-100 rounded-md" />
                  <div className="h-4 w-24 bg-slate-100 rounded" />
                  <div className="h-8 w-28 bg-slate-100 rounded-lg" />
                </div>
              </div>
            ))}
          </div>
        ) : displayedDocs.length === 0 ? (
          <div className="bg-white rounded-xl border border-dashed border-slate-300 p-12 text-center max-w-lg mx-auto my-8">
            <div
              className={`w-12 h-12 rounded-xl border flex items-center justify-center text-2xl mx-auto mb-3 ${
                activeTab === 'External'
                  ? 'bg-blue-50 border-blue-100 text-blue-600'
                  : 'bg-amber-50 border-amber-100 text-amber-600'
              }`}
            >
              {activeTab === 'External' ? <MdPublic /> : <MdSecurity />}
            </div>
            <h3 className="text-sm font-bold text-slate-800">
              {searchQuery || typeFilter !== 'all'
                ? 'No Matching Resources Found'
                : `No ${activeTab} Resources Yet`}
            </h3>
            <p className="text-xs text-slate-500 mt-1 leading-relaxed">
              {searchQuery || typeFilter !== 'all'
                ? 'Try clearing your search query or type filter.'
                : `Upload a file or add an external link to populate the ${activeTab.toLowerCase()} vault.`}
            </p>
            {!searchQuery && typeFilter === 'all' && (
              <button
                type="button"
                onClick={() => openUploadModal(null)}
                className="mt-4 inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold transition-colors"
              >
                <MdUploadFile className="text-sm" /> Add First Resource
              </button>
            )}
          </div>
        ) : (
          <div className="space-y-2">
            {/* Desktop Column Header */}
            <div className="hidden lg:grid lg:grid-cols-12 gap-3 px-4 py-1.5 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
              <div className="col-span-5">Resource Details</div>
              <div className="col-span-2">Format / Source</div>
              <div className="col-span-2">Added By</div>
              <div className="col-span-3 text-right">Actions</div>
            </div>

            {displayedDocs.map((doc) => {
              const isLink = Boolean(doc.file_path && doc.file_path.startsWith('http'));
              const fileExt = isLink
                ? 'LINK'
                : doc.file_name?.includes('.')
                ? doc.file_name.split('.').pop().toUpperCase()
                : 'FILE';
              // Direct download URL via backend attachment endpoint vs open URL
              const directDownloadUrl = isLink
                ? doc.file_path
                : `${API_BASE}/api/exam-ops/documents/${doc.id}/download`;
              const isDirectExternalFile =
                isLink &&
                /\.(pdf|docx?|xlsx?|pptx?|csv|jpg|jpeg|png|gif|webp|bmp|svg)(\?.*)?$/i.test(doc.file_path || '');
              const targetUrl =
                (!isLink || isDirectExternalFile) && doc.id
                  ? `${API_BASE}/api/exam-ops/documents/${doc.id}/preview`
                  : doc.file_path || '#';

              return (
                <div
                  key={doc.id}
                  className="bg-white rounded-xl border border-slate-200 hover:border-slate-300 shadow-2xs px-4 py-3 grid grid-cols-1 lg:grid-cols-12 items-center gap-3 transition-colors hover:bg-slate-50/70"
                >
                  {/* COL 1: Icon + Title + Description */}
                  <div className="lg:col-span-5 flex items-start gap-3 min-w-0">
                    <div
                      className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 border mt-0.5 ${
                        isLink
                          ? 'bg-indigo-50 text-indigo-600 border-indigo-200'
                          : 'bg-blue-50 text-blue-600 border-blue-200'
                      }`}
                    >
                      {isLink ? <MdLink className="text-lg" /> : <MdInsertDriveFile className="text-lg" />}
                    </div>
                    <div className="min-w-0 flex-1">
                      <h3 className="text-sm font-bold text-slate-900 truncate" title={doc.title}>
                        {doc.title}
                      </h3>
                      <p className="text-xs text-slate-500 mt-0.5 line-clamp-1" title={doc.description}>
                        {doc.description || 'No description provided.'}
                      </p>
                    </div>
                  </div>

                  {/* COL 2: Format Badge + File Name */}
                  <div className="lg:col-span-2 min-w-0">
                    <span
                      className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wide border ${
                        isLink
                          ? 'bg-indigo-50 text-indigo-700 border-indigo-200'
                          : 'bg-slate-100 text-slate-700 border-slate-200'
                      }`}
                    >
                      {fileExt}
                    </span>
                    {doc.file_name && (
                      <p className="text-[11px] text-slate-400 truncate mt-1 font-mono" title={doc.file_name}>
                        {doc.file_name}
                      </p>
                    )}
                  </div>

                  {/* COL 3: Added By & Date */}
                  <div className="lg:col-span-2 min-w-0">
                    <p className="text-xs font-semibold text-slate-700 truncate">{doc.uploaded_by || 'Admin'}</p>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      {doc.created_at
                        ? new Date(doc.created_at).toLocaleDateString('en-IN', {
                            day: '2-digit',
                            month: 'short',
                            year: 'numeric'
                          })
                        : '—'}
                    </p>
                  </div>

                  {/* COL 4: Actions */}
                  <div className="lg:col-span-3 flex items-center justify-end gap-1.5">
                    {/* Primary Action: Preview in new tab (brings back browser PDF/viewer preview) */}
                    <a
                      href={targetUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors whitespace-nowrap ${
                        isLink
                          ? 'bg-white border-indigo-200 text-indigo-700 hover:bg-indigo-600 hover:text-white hover:border-indigo-600'
                          : 'bg-white border-blue-200 text-blue-700 hover:bg-blue-600 hover:text-white hover:border-blue-600'
                      }`}
                      title={isLink ? 'Open external link' : 'Preview document in new tab'}
                    >
                      {isLink ? (
                        <>
                          <MdOpenInNew className="text-sm" /> Open Link
                        </>
                      ) : (
                        <>
                          <MdVisibility className="text-sm" /> Preview
                        </>
                      )}
                    </a>

                    {/* Direct Download Button for files */}
                    {!isLink && (
                      <a
                        href={directDownloadUrl}
                        download={doc.file_name || doc.title || 'document'}
                        className="p-1.5 rounded-lg text-slate-500 hover:text-blue-600 hover:bg-blue-50 border border-slate-200 transition-colors"
                        title="Direct Download to device"
                      >
                        <MdFileDownload className="text-base" />
                      </a>
                    )}

                    <button
                      type="button"
                      onClick={() => handleCopyUrl(targetUrl)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
                      title="Copy Link"
                    >
                      <MdContentCopy className="text-base" />
                    </button>

                    <button
                      type="button"
                      onClick={() => openUploadModal(doc)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-blue-600 hover:bg-blue-50 transition-colors"
                      title="Edit Resource"
                    >
                      <MdEdit className="text-base" />
                    </button>

                    <button
                      type="button"
                      onClick={() => setDeleteModal({ open: true, doc, reason: '', error: '' })}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                      title="Delete Resource"
                    >
                      <MdDeleteOutline className="text-base" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* ========================================================================= */}
      {/* 1. ADD / EDIT RESOURCE SLIDE-OVER DRAWER */}
      {/* ========================================================================= */}
      {isModalOpen && (
        <div className="fixed inset-0 z-[200] flex justify-end">
          <div
            className="absolute inset-0 bg-slate-900/50 backdrop-blur-[2px]"
            onClick={() => setIsModalOpen(false)}
          />

          <div className="w-full max-w-md bg-white h-full shadow-2xl relative z-10 flex flex-col border-l border-slate-200 animate-in slide-in-from-right duration-200">
            <div className="px-5 py-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between shrink-0">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  {editId ? 'Edit Vault Resource' : 'Add Vault Resource'}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">Upload files or attach external links</p>
              </div>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="w-8 h-8 rounded-lg bg-white border border-slate-200 text-slate-400 hover:text-slate-700 flex items-center justify-center transition-colors"
              >
                <MdClose className="text-lg" />
              </button>
            </div>

            <div className="p-5 flex-1 overflow-y-auto">
              <form id="upload-form" onSubmit={handleFileUpload} className="space-y-4">
                {/* Category Selector */}
                <div>
                  <label className="text-[11px] font-semibold text-slate-600 block mb-1.5">Vault Section</label>
                  <div className="bg-slate-100 p-1 rounded-xl border border-slate-200 grid grid-cols-2 gap-1">
                    <button
                      type="button"
                      onClick={() => setFormData({ ...formData, category: 'External' })}
                      className={`py-2 text-xs font-semibold rounded-lg transition-all flex items-center justify-center gap-1.5 ${
                        formData.category === 'External'
                          ? 'bg-white shadow-2xs text-blue-700 border border-slate-200/70'
                          : 'text-slate-500 hover:text-slate-800'
                      }`}
                    >
                      <MdPublic className="text-sm" /> External
                    </button>
                    <button
                      type="button"
                      onClick={() => setFormData({ ...formData, category: 'Internal' })}
                      className={`py-2 text-xs font-semibold rounded-lg transition-all flex items-center justify-center gap-1.5 ${
                        formData.category === 'Internal'
                          ? 'bg-white shadow-2xs text-amber-700 border border-slate-200/70'
                          : 'text-slate-500 hover:text-slate-800'
                      }`}
                    >
                      <MdSecurity className="text-sm" /> Internal
                    </button>
                  </div>
                </div>

                {/* Upload Mode Selector */}
                <div>
                  <label className="text-[11px] font-semibold text-slate-600 block mb-1.5">Resource Type</label>
                  <div className="bg-slate-100 p-1 rounded-xl border border-slate-200 grid grid-cols-2 gap-1">
                    <button
                      type="button"
                      onClick={() => setUploadMode('file')}
                      className={`py-2 text-xs font-semibold rounded-lg transition-all flex items-center justify-center gap-1.5 ${
                        uploadMode === 'file'
                          ? 'bg-white shadow-2xs text-slate-900 border border-slate-200/70'
                          : 'text-slate-500 hover:text-slate-800'
                      }`}
                    >
                      <MdUploadFile className="text-sm" /> Upload File
                    </button>
                    <button
                      type="button"
                      onClick={() => setUploadMode('link')}
                      className={`py-2 text-xs font-semibold rounded-lg transition-all flex items-center justify-center gap-1.5 ${
                        uploadMode === 'link'
                          ? 'bg-white shadow-2xs text-slate-900 border border-slate-200/70'
                          : 'text-slate-500 hover:text-slate-800'
                      }`}
                    >
                      <MdLink className="text-sm" /> External Link
                    </button>
                  </div>
                </div>

                {/* Title */}
                <div>
                  <label className="text-[11px] font-semibold text-slate-600 block mb-1">
                    Resource Title <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. 2026 Annual Question Paper"
                    value={formData.title}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-semibold text-slate-800 outline-none focus:border-blue-500"
                  />
                </div>

                {/* Description */}
                <div>
                  <label className="text-[11px] font-semibold text-slate-600 block mb-1">
                    Narration / Description
                  </label>
                  <textarea
                    rows="3"
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    placeholder="Provide details about what this resource contains..."
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-medium text-slate-800 outline-none focus:border-blue-500 resize-none"
                  />
                </div>

                {/* File Dropzone or URL Input */}
                {uploadMode === 'file' ? (
                  <div
                    className={`p-5 rounded-xl border border-dashed flex flex-col items-center justify-center text-center transition-colors ${
                      selectedFile
                        ? 'bg-emerald-50/70 border-emerald-300'
                        : 'bg-slate-50 border-slate-300 hover:bg-blue-50/50 hover:border-blue-300'
                    }`}
                  >
                    <input
                      type="file"
                      id="vault_file"
                      onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
                      className="hidden"
                      accept=".pdf,.csv,.jpg,.jpeg,.png,.docx"
                    />
                    <label htmlFor="vault_file" className="cursor-pointer flex flex-col items-center w-full">
                      <div
                        className={`w-10 h-10 rounded-xl flex items-center justify-center mb-2.5 border ${
                          selectedFile
                            ? 'bg-emerald-100 border-emerald-200 text-emerald-600'
                            : 'bg-white border-slate-200 text-slate-400'
                        }`}
                      >
                        {selectedFile ? (
                          <MdCheckCircleOutline className="text-xl" />
                        ) : (
                          <MdUploadFile className="text-xl" />
                        )}
                      </div>
                      <span className={`text-xs font-bold ${selectedFile ? 'text-emerald-700' : 'text-blue-600'}`}>
                        {selectedFile
                          ? 'File Ready to Upload'
                          : editId
                          ? 'Click to Replace File (Optional)'
                          : 'Click to Browse Files'}
                      </span>
                      <span className="text-[11px] text-slate-400 mt-1">PDF, CSV, JPG, PNG, DOCX</span>
                    </label>

                    {selectedFile && (
                      <div className="mt-3 px-2.5 py-1 bg-white border border-emerald-200 rounded-md flex items-center gap-2 max-w-full">
                        <span className="text-[11px] font-mono font-semibold text-emerald-800 truncate max-w-[220px]">
                          {selectedFile.name}
                        </span>
                        <button
                          type="button"
                          onClick={() => setSelectedFile(null)}
                          className="text-slate-400 hover:text-red-500"
                          title="Remove selected file"
                        >
                          <MdClose className="text-sm" />
                        </button>
                      </div>
                    )}
                  </div>
                ) : (
                  <div>
                    <label className="text-[11px] font-semibold text-slate-600 block mb-1">
                      Target URL <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="url"
                      required={uploadMode === 'link'}
                      placeholder="https://drive.google.com/..."
                      value={formData.linkUrl}
                      onChange={(e) => setFormData({ ...formData, linkUrl: e.target.value })}
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-semibold text-slate-800 outline-none focus:border-blue-500"
                    />
                  </div>
                )}
              </form>
            </div>

            <div className="px-5 py-3.5 border-t border-slate-200 bg-slate-50 flex items-center justify-end gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="px-4 py-2 rounded-lg font-semibold text-xs text-slate-700 bg-white hover:bg-slate-100 border border-slate-200 transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                form="upload-form"
                disabled={saving}
                className="px-5 py-2 rounded-lg font-semibold text-xs text-white bg-blue-600 hover:bg-blue-700 transition-colors disabled:opacity-50"
              >
                {saving ? 'Saving...' : editId ? 'Update Resource' : 'Save Resource'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 2. DELETE CONFIRMATION MODAL */}
      {/* ========================================================================= */}
      {deleteModal.open && deleteModal.doc && (
        <div
          className="fixed inset-0 z-[260] bg-slate-900/50 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={() => !saving && setDeleteModal({ open: false, doc: null, reason: '', error: '' })}
        >
          <div
            className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-md overflow-hidden animate-in fade-in zoom-in-95 duration-150"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-5 space-y-3">
              <div className="w-10 h-10 rounded-xl bg-red-50 border border-red-100 text-red-600 flex items-center justify-center text-xl">
                <MdDeleteOutline />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900">Delete Resource?</h3>
                <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                  Removing <strong className="text-slate-800">{deleteModal.doc.title}</strong> hides it from the vault while keeping a permanent deletion audit record in the backup Sheet.
                </p>
              </div>
              <div>
                <label className="text-[11px] font-semibold text-slate-700 block mb-1">
                  Reason for Deletion <span className="text-red-500">*</span>
                </label>
                <textarea
                  rows="3"
                  required
                  value={deleteModal.reason || ''}
                  onChange={(e) =>
                    setDeleteModal((prev) => ({
                      ...prev,
                      reason: e.target.value,
                      error: e.target.value.trim() ? '' : prev.error
                    }))
                  }
                  placeholder="Enter reason (e.g., Replaced with 2026 final file, Duplicate entry)..."
                  className={`w-full px-3 py-2 bg-white border rounded-lg text-xs font-medium text-slate-800 outline-none resize-none transition-colors ${
                    deleteModal.error
                      ? 'border-red-400 focus:border-red-500 bg-red-50/30'
                      : 'border-slate-200 focus:border-red-500'
                  }`}
                />
                {deleteModal.error ? (
                  <p className="text-[11px] font-semibold text-red-600 mt-1">{deleteModal.error}</p>
                ) : (
                  <p className="text-[11px] text-slate-400 mt-1">
                    Deletion is blocked until a reason is entered. Your name and reason are logged in the backup Sheet.
                  </p>
                )}
              </div>
            </div>
            <div className="px-5 py-3 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteModal({ open: false, doc: null, reason: '', error: '' })}
                disabled={saving}
                className="px-3.5 py-1.5 bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 rounded-lg text-xs font-semibold transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={executeDelete}
                disabled={saving}
                className="px-4 py-1.5 bg-red-600 hover:bg-red-700 text-white rounded-lg text-xs font-semibold transition-colors disabled:opacity-50"
              >
                {saving ? 'Deleting...' : 'Delete Permanently'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}