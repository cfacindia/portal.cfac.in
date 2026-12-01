"use client";
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { Rnd } from 'react-rnd';
import {
  MdClose,
  MdPrint,
  MdSave,
  MdImage,
  MdZoomIn,
  MdZoomOut,
  MdRestartAlt,
  MdPerson,
  MdApartment,
  MdEdit,
  MdFormatBold,
  MdFormatItalic,
  MdFormatAlignLeft,
  MdFormatAlignCenter,
  MdFormatAlignRight,
  MdDeleteOutline,
  MdPalette,
  MdOutlineBadge,
  MdChevronLeft,
  MdChevronRight,
  MdLayers,
  MdCheck,
  MdGridOn,
  MdCenterFocusStrong,
  MdFitScreen,
  MdTitle
} from 'react-icons/md';

const API_BASE = 'https://cfac.in';

// Helper to resolve image URLs safely
const resolveImageUrl = (url) => {
  if (!url) return '';
  if (url.startsWith('http') || url.startsWith('blob:')) return url;
  if (url.startsWith('/uploads')) return `${API_BASE}/api${url}`;
  return url;
};

// Available dynamic fields for Examiner Certificate
const EXAMINER_FIELDS = [
  { id: 'examiner_name', label: 'Examiner Name', type: 'text', defaultSize: 34, defaultBold: true },
  { id: 'centre_name', label: 'Centre / Venue', type: 'text', defaultSize: 22, defaultBold: true },
  { id: 'exam_date', label: 'Exam / Issue Date', type: 'text', defaultSize: 18, defaultBold: false },
  { id: 'examiner_photo', label: 'Examiner Photo', type: 'image', defaultSize: 130, defaultBold: false },
  { id: 'designation', label: 'Designation', type: 'text', defaultSize: 18, defaultBold: true },
  { id: 'session_name', label: 'Academic Session', type: 'text', defaultSize: 16, defaultBold: false },
  { id: 'qr_code', label: 'Verify QR Code', type: 'image', defaultSize: 90, defaultBold: false },
  { id: 'citation_text', label: 'Citation Text', type: 'text', defaultSize: 16, defaultBold: false }
];

// Standard A4 dimensions at 96 DPI
const CANVAS_CONFIG = {
  landscape: { width: 1122, height: 793, css: 'w-[297mm] h-[210mm]', label: 'A4 Landscape' },
  portrait: { width: 793, height: 1122, css: 'w-[210mm] h-[297mm]', label: 'A4 Portrait' }
};

// Default Blueprint Schema if none is saved yet
const DEFAULT_BLUEPRINT = {
  title: 'Examiner Certificate of Honour',
  orientation: 'landscape',
  background_url: '/certificate_template.jpg',
  schema_data: [
    {
      id: 'field_name',
      label: 'examiner_name',
      displayName: 'Examiner Name',
      type: 'text',
      x_pct: 22,
      y_pct: 46,
      w_pct: 56,
      fontSize: 34,
      color: '#1e293b',
      align: 'center',
      bold: true
    },
    {
      id: 'field_centre',
      label: 'centre_name',
      displayName: 'Centre Name',
      type: 'text',
      x_pct: 22,
      y_pct: 55,
      w_pct: 56,
      fontSize: 20,
      color: '#334155',
      align: 'center',
      bold: true
    },
    {
      id: 'field_date',
      label: 'exam_date',
      displayName: 'Date',
      type: 'text',
      x_pct: 20,
      y_pct: 76,
      w_pct: 25,
      fontSize: 16,
      color: '#475569',
      align: 'left',
      bold: false
    },
    {
      id: 'field_session',
      label: 'session_name',
      displayName: 'Session',
      type: 'text',
      x_pct: 55,
      y_pct: 76,
      w_pct: 25,
      fontSize: 16,
      color: '#475569',
      align: 'right',
      bold: false
    },
    {
      id: 'field_qr',
      label: 'qr_code',
      displayName: 'QR Code',
      type: 'image',
      x_pct: 88,
      y_pct: 72,
      w_pct: 8,
      fontSize: 14,
      color: '#000000',
      align: 'center',
      bold: false
    }
  ]
};

export default function ExaminerCertificateStudio({
  isOpen,
  onClose,
  examiner,
  allExaminers = [],
  session = '2026',
  onToast = () => {}
}) {
  const [mounted, setMounted] = useState(false);
  const [activeMode, setActiveMode] = useState('live'); // 'live' | 'blueprint'
  const [activeExaminer, setActiveExaminer] = useState(null);
  const [examinerDuties, setExaminerDuties] = useState([]);
  const [loadingDuties, setLoadingDuties] = useState(false);
  const [orientation, setOrientation] = useState('landscape');
  const [bgImage, setBgImage] = useState('/certificate_template.jpg');
  const [zoom, setZoom] = useState(0.65);
  const [elements, setElements] = useState([]);
  const [selectedElementId, setSelectedElementId] = useState(null);
  const [showGuides, setShowGuides] = useState(false);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const [isSavingBlueprint, setIsSavingBlueprint] = useState(false);
  const [isUploadingBg, setIsUploadingBg] = useState(false);

  // Editable fields for the active certificate
  const [certificateData, setCertificateData] = useState({
    examiner_name: '',
    centre_name: '',
    exam_date: '',
    designation: 'External Practical Examiner',
    session_name: `Annual Examination ${session}`,
    citation_text:
      'In recognition of outstanding dedication and evaluative excellence as Examiner for CFAC Examinations.',
    selectedDutyId: 'all'
  });

  // Printing State
  const [printQueue, setPrintQueue] = useState([]);
  const stageRef = useRef(null);

  const activeCanvas = CANVAS_CONFIG[orientation] || CANVAS_CONFIG.landscape;
  const selectedElement = elements.find((el) => el.id === selectedElementId) || null;

  useEffect(() => {
    setMounted(true);
  }, []);

  // Auto-fit canvas zoom to available stage viewport
  const fitCanvasToStage = useCallback(
    (targetOrientation = orientation) => {
      if (!stageRef.current) return;
      const cfg = CANVAS_CONFIG[targetOrientation] || CANVAS_CONFIG.landscape;
      const availW = Math.max(320, stageRef.current.clientWidth - 64);
      const availH = Math.max(260, stageRef.current.clientHeight - 56);
      const fitScale = Math.min(availW / cfg.width, availH / cfg.height, 1);
      const clamped = Math.max(0.35, Math.min(1, Math.floor(fitScale * 100) / 100));
      setZoom(clamped);
    },
    [orientation]
  );

  // When modal opens or selected examiner changes
  useEffect(() => {
    if (isOpen) {
      const target = examiner || (allExaminers.length > 0 ? allExaminers[0] : null);
      setActiveExaminer(target);
      setSelectedElementId(null);
      setConfirmResetOpen(false);
      loadBlueprint();
      const timer = setTimeout(() => fitCanvasToStage(), 80);
      return () => clearTimeout(timer);
    }
  }, [isOpen, examiner]);

  // Refit when orientation changes
  useEffect(() => {
    if (isOpen) {
      const timer = setTimeout(() => fitCanvasToStage(orientation), 40);
      return () => clearTimeout(timer);
    }
  }, [orientation, isOpen, fitCanvasToStage]);

  // Load duties whenever activeExaminer changes
  useEffect(() => {
    if (activeExaminer && activeExaminer.id) {
      loadExaminerDuties(activeExaminer.id);
    }
  }, [activeExaminer, session]);

  // Keyboard shortcuts: ESC (deselect or close) + Arrow key nudging in Layout Designer
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e) => {
      const tag = e.target?.tagName?.toLowerCase();
      const isTyping = tag === 'input' || tag === 'textarea' || tag === 'select';

      if (e.key === 'Escape') {
        if (confirmResetOpen) {
          setConfirmResetOpen(false);
        } else if (selectedElementId) {
          setSelectedElementId(null);
        } else {
          onClose();
        }
        return;
      }

      if (isTyping || activeMode !== 'blueprint' || !selectedElementId) return;

      const stepPx = e.shiftKey ? 5 : 1;
      const stepXPct = (stepPx / activeCanvas.width) * 100;
      const stepYPct = (stepPx / activeCanvas.height) * 100;

      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) {
        e.preventDefault();
        setElements((prev) =>
          prev.map((el) => {
            if (el.id !== selectedElementId) return el;
            let nextX = el.x_pct;
            let nextY = el.y_pct;
            if (e.key === 'ArrowLeft') nextX = Math.max(0, el.x_pct - stepXPct);
            if (e.key === 'ArrowRight') nextX = Math.min(100 - el.w_pct, el.x_pct + stepXPct);
            if (e.key === 'ArrowUp') nextY = Math.max(0, el.y_pct - stepYPct);
            if (e.key === 'ArrowDown') nextY = Math.min(96, el.y_pct + stepYPct);
            return { ...el, x_pct: nextX, y_pct: nextY };
          })
        );
        setHasUnsavedChanges(true);
      } else if (e.key === 'Delete' || e.key === 'Backspace') {
        e.preventDefault();
        handleRemoveElement(selectedElementId);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, activeMode, selectedElementId, activeCanvas, confirmResetOpen, onClose]);

  // Fetch saved blueprint from database
  const loadBlueprint = async () => {
    setHasUnsavedChanges(false);
    try {
      const res = await fetch(`${API_BASE}/api/exam-ops/certificate-blueprint`);
      if (res.ok) {
        const data = await res.json();
        if (data.found && data.blueprint) {
          const bp = data.blueprint;
          setOrientation(bp.orientation || 'landscape');
          if (bp.background_url) setBgImage(bp.background_url);
          if (Array.isArray(bp.schema_data) && bp.schema_data.length > 0) {
            setElements(bp.schema_data);
            return;
          }
        }
      }
    } catch (err) {
      console.warn('Could not fetch remote blueprint, using defaults:', err);
    }

    try {
      const cached = localStorage.getItem('cfac_examiner_cert_blueprint');
      if (cached) {
        const parsed = JSON.parse(cached);
        if (parsed.orientation) setOrientation(parsed.orientation);
        if (parsed.background_url) setBgImage(parsed.background_url);
        if (Array.isArray(parsed.schema_data) && parsed.schema_data.length > 0) {
          setElements(parsed.schema_data);
          return;
        }
      }
    } catch (e) {}

    setElements(DEFAULT_BLUEPRINT.schema_data);
    setOrientation(DEFAULT_BLUEPRINT.orientation);
    setBgImage(DEFAULT_BLUEPRINT.background_url);
  };

  // Fetch duties assigned to examiner to auto-fill Centre and Date
  const loadExaminerDuties = async (examinerId) => {
    setLoadingDuties(true);
    try {
      const res = await fetch(`${API_BASE}/api/exam-ops/examiners/${examinerId}?session=${session}`);
      if (res.ok) {
        const data = await res.json();
        const duties = data.duties || [];
        setExaminerDuties(duties);

        const centreNames = [
          ...new Set(duties.map((d) => d.center_name || d.venue_name || d.school_name).filter(Boolean))
        ];
        const examDates = [...new Set(duties.map((d) => d.exam_date).filter(Boolean))];

        let formattedDate = '';
        if (examDates.length > 0) {
          try {
            const dt = new Date(examDates[0]);
            formattedDate = dt.toLocaleDateString('en-IN', {
              day: 'numeric',
              month: 'long',
              year: 'numeric'
            });
          } catch (e) {
            formattedDate = examDates[0];
          }
        } else {
          formattedDate = new Date().toLocaleDateString('en-IN', {
            day: 'numeric',
            month: 'long',
            year: 'numeric'
          });
        }

        const designationFromQual = activeExaminer?.specialization_stream
          ? `External Examiner (${activeExaminer.specialization_stream})`
          : 'External Practical Examiner';

        setCertificateData((prev) => ({
          ...prev,
          examiner_name: activeExaminer?.full_name || '',
          centre_name: centreNames.join(' & ') || 'CFAC Regional Examination Centre',
          exam_date: formattedDate,
          designation: designationFromQual,
          session_name: `Annual Examination ${session}`,
          selectedDutyId: duties.length > 0 ? duties[0].id : 'all'
        }));
      }
    } catch (e) {
      console.error('Failed to load duties for certificate:', e);
    } finally {
      setLoadingDuties(false);
    }
  };

  // Cycle Previous / Next Examiner
  const currentExaminerIndex = allExaminers.findIndex((ex) => ex.id === activeExaminer?.id);
  const handleCycleExaminer = (direction) => {
    if (allExaminers.length <= 1) return;
    const nextIdx =
      currentExaminerIndex === -1
        ? 0
        : (currentExaminerIndex + direction + allExaminers.length) % allExaminers.length;
    setActiveExaminer(allExaminers[nextIdx]);
  };

  // Handle duty dropdown selection
  const handleDutySelect = (dutyId) => {
    if (dutyId === 'all') {
      const centreNames = [
        ...new Set(examinerDuties.map((d) => d.center_name || d.venue_name || d.school_name).filter(Boolean))
      ];
      setCertificateData((prev) => ({
        ...prev,
        selectedDutyId: 'all',
        centre_name: centreNames.join(' & ') || 'CFAC Regional Examination Centre'
      }));
    } else {
      const duty = examinerDuties.find((d) => d.id === parseInt(dutyId, 10));
      if (duty) {
        let formattedDate = duty.exam_date;
        try {
          formattedDate = new Date(duty.exam_date).toLocaleDateString('en-IN', {
            day: 'numeric',
            month: 'long',
            year: 'numeric'
          });
        } catch (e) {}

        setCertificateData((prev) => ({
          ...prev,
          selectedDutyId: duty.id,
          centre_name: duty.center_name || duty.venue_name || duty.school_name || '',
          exam_date: formattedDate
        }));
      }
    }
  };

  // Template background image upload via PHP Bridge
  const handleBackgroundUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploadingBg(true);
    const formData = new FormData();
    formData.append('file', file);

    try {
      const res = await fetch('https://portal.cfac.in/upload.php', {
        method: 'POST',
        body: formData
      });
      const data = await res.json();
      if (data.success && data.url) {
        setBgImage(data.url);
        setHasUnsavedChanges(true);
        onToast('Certificate artwork uploaded successfully.');
      } else {
        throw new Error(data.error || 'Upload failed');
      }
    } catch (err) {
      setBgImage(URL.createObjectURL(file));
      setHasUnsavedChanges(true);
      onToast('Loaded local preview image. Save Blueprint to persist.', 'info');
    } finally {
      setIsUploadingBg(false);
    }
  };

  // Add a new dynamic field element to canvas
  const handleAddField = (fieldDef) => {
    const newId = `field_${fieldDef.id}_${Date.now()}`;
    const newEl = {
      id: newId,
      label: fieldDef.id,
      displayName: fieldDef.label,
      type: fieldDef.type,
      x_pct: fieldDef.type === 'image' ? 44 : 25,
      y_pct: 36 + ((elements.length * 6) % 36),
      w_pct: fieldDef.type === 'image' ? 12 : 50,
      fontSize: fieldDef.defaultSize || 20,
      color: '#1e293b',
      align: 'center',
      bold: fieldDef.defaultBold || false,
      italic: false,
      uppercase: false
    };
    setElements((prev) => [...prev, newEl]);
    setSelectedElementId(newId);
    setHasUnsavedChanges(true);
  };

  // Remove element from canvas
  const handleRemoveElement = (id) => {
    setElements((prev) => prev.filter((el) => el.id !== id));
    if (selectedElementId === id) setSelectedElementId(null);
    setHasUnsavedChanges(true);
  };

  // Update element properties
  const handleUpdateElement = (id, newProps) => {
    setElements((prev) => prev.map((el) => (el.id === id ? { ...el, ...newProps } : el)));
    setHasUnsavedChanges(true);
  };

  // Center selected element horizontally on the canvas
  const handleCenterHorizontally = (el) => {
    if (!el) return;
    handleUpdateElement(el.id, { x_pct: Math.max(0, (100 - el.w_pct) / 2) });
  };

  // Save master blueprint
  const handleSaveBlueprint = async () => {
    setIsSavingBlueprint(true);
    try {
      const payload = {
        title: 'Examiner Certificate of Honour',
        description: 'EXAMINER_CERTIFICATE',
        orientation,
        background_url: bgImage,
        schema_data: elements
      };

      try {
        localStorage.setItem('cfac_examiner_cert_blueprint', JSON.stringify(payload));
      } catch (e) {}

      const res = await fetch(`${API_BASE}/api/exam-ops/certificate-blueprint`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (res.ok) {
        setHasUnsavedChanges(false);
        onToast('Certificate blueprint saved as master template.');
      } else {
        throw new Error('Server rejected save request');
      }
    } catch (err) {
      console.error(err);
      onToast('Failed to save blueprint to database.', 'error');
    } finally {
      setIsSavingBlueprint(false);
    }
  };

  // Compute live mapped content for any element
  const getMappedValue = (el, customExaminer = null, customData = null) => {
    const ex = customExaminer || activeExaminer;
    const data = customData || certificateData;

    switch (el.label) {
      case 'examiner_name':
        return data.examiner_name || ex?.full_name || '[Examiner Name]';
      case 'centre_name':
        return data.centre_name || '[Examination Centre]';
      case 'exam_date':
        return data.exam_date || '[Date of Examination]';
      case 'designation':
        return data.designation || 'External Practical Examiner';
      case 'session_name':
        return data.session_name || `Annual Examination ${session}`;
      case 'citation_text':
        return data.citation_text || '';
      case 'examiner_photo': {
        const photoUrl = resolveImageUrl(ex?.photo_url);
        return photoUrl ? (
          <img
            src={photoUrl}
            alt="Examiner"
            className="w-full h-full object-cover rounded-full shadow-md border-2 border-amber-400/80"
            crossOrigin="anonymous"
          />
        ) : (
          <div className="w-full h-full rounded-full bg-slate-100 border-2 border-dashed border-slate-300 flex flex-col items-center justify-center text-slate-400">
            <MdPerson className="text-3xl text-slate-400" />
            <span className="text-[10px] font-bold mt-0.5">Photo</span>
          </div>
        );
      }
      case 'qr_code': {
        const verifyUrl = `https://cfac.in/verify?examiner=${ex?.id || ''}`;
        const qrApi = `https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${encodeURIComponent(
          verifyUrl
        )}&margin=1`;
        return (
          <img
            src={qrApi}
            alt="QR Code"
            className="w-full h-full object-contain mix-blend-multiply"
            crossOrigin="anonymous"
          />
        );
      }
      default:
        return el.customText || `[${el.displayName || el.label}]`;
    }
  };

  // Trigger Print for Single Examiner
  const handlePrintSingle = () => {
    setSelectedElementId(null);
    setPrintQueue([
      {
        examiner: activeExaminer,
        data: { ...certificateData }
      }
    ]);
    setTimeout(() => {
      window.print();
      setTimeout(() => setPrintQueue([]), 500);
    }, 400);
  };

  // Trigger Batch Print for All Examiners
  const handlePrintAll = () => {
    if (!allExaminers.length) return;
    setSelectedElementId(null);
    const queue = allExaminers.map((ex) => ({
      examiner: ex,
      data: {
        examiner_name: ex.full_name,
        centre_name: 'Assigned Examination Centres',
        exam_date: certificateData.exam_date,
        designation: ex.specialization_stream
          ? `Examiner (${ex.specialization_stream})`
          : 'External Practical Examiner',
        session_name: `Annual Examination ${session}`,
        citation_text: certificateData.citation_text
      }
    }));
    setPrintQueue(queue);
    setTimeout(() => {
      window.print();
      setTimeout(() => setPrintQueue([]), 500);
    }, 500);
  };

  if (!isOpen) return null;

  // PRINT PORTAL RENDERING
  const printPortalMarkup = printQueue.length > 0 && (
    <div id="examiner-cert-portal" className="print-only fixed inset-0 z-[999999] bg-white">
      {printQueue.map((item, idx) => (
        <div
          key={item.examiner?.id || idx}
          className={`${activeCanvas.css} relative page-break bg-white overflow-hidden`}
          style={{ WebkitPrintColorAdjust: 'exact', printColorAdjust: 'exact' }}
        >
          <img
            src={resolveImageUrl(bgImage)}
            className="absolute inset-0 w-full h-full object-cover z-0"
            alt="Certificate Template"
            crossOrigin="anonymous"
          />

          {elements.map((el) => (
            <div
              key={el.id}
              className="absolute z-10 leading-tight"
              style={{
                left: `${el.x_pct}%`,
                top: `${el.y_pct}%`,
                width: `${el.w_pct}%`,
                aspectRatio: el.type === 'image' ? '1 / 1' : 'auto',
                whiteSpace: 'normal',
                fontSize: `${el.fontSize}px`,
                color: el.color || '#1e293b',
                textAlign: el.align || 'center',
                fontWeight: el.bold ? 'bold' : 'normal',
                fontStyle: el.italic ? 'italic' : 'normal',
                textTransform: el.uppercase ? 'uppercase' : 'none',
                fontFamily: 'inherit',
                WebkitPrintColorAdjust: 'exact',
                printColorAdjust: 'exact'
              }}
            >
              {getMappedValue(el, item.examiner, item.data)}
            </div>
          ))}
        </div>
      ))}
    </div>
  );

  return (
    <div className="fixed inset-0 z-[150] bg-slate-100 flex flex-col font-sans text-slate-800 animate-in fade-in duration-150">
      {/* PRINT & SCROLLBAR CSS */}
      <style
        dangerouslySetInnerHTML={{
          __html: `
        @media print {
          @page { size: ${orientation === 'landscape' ? 'A4 landscape' : 'A4 portrait'}; margin: 0 !important; }
          body { margin: 0 !important; padding: 0 !important; background: #ffffff !important; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
          body > *:not(#examiner-cert-portal) { display: none !important; }
          #examiner-cert-portal { display: flex !important; flex-direction: column; width: 100%; align-items: center; background: white; }
          .page-break { page-break-after: always; }
        }
        .studio-scroll::-webkit-scrollbar { width: 6px; height: 6px; }
        .studio-scroll::-webkit-scrollbar-track { background: transparent; }
        .studio-scroll::-webkit-scrollbar-thumb { background: #cbd5e1; border-radius: 999px; }
        .studio-scroll::-webkit-scrollbar-thumb:hover { background: #94a3b8; }
      `
        }}
      />

      {/* =================================================================== */}
      {/* TOP STUDIO HEADER (CLEAN, UNCLUTTERED, NO TRUNCATION)               */}
      {/* =================================================================== */}
      <header className="h-14 px-4 md:px-5 bg-white border-b border-slate-200 flex items-center justify-between gap-3 shrink-0 z-30">
        {/* Left: Brand Title */}
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-lg bg-gradient-to-tr from-amber-500 to-amber-600 text-white flex items-center justify-center shadow-xs shrink-0">
            <MdOutlineBadge className="text-xl" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-bold text-slate-900 tracking-tight leading-none whitespace-nowrap">
                Certificate Studio
              </h2>
              <span className="hidden sm:inline-flex items-center px-2 py-0.5 rounded-md bg-amber-50 text-amber-700 border border-amber-200 text-[10px] font-bold uppercase tracking-wider whitespace-nowrap">
                Examiner Honours
              </span>
            </div>
            <p className="text-[11px] text-slate-500 mt-0.5 leading-none hidden sm:block">
              Session {session} • {activeCanvas.label}
            </p>
          </div>
        </div>

        {/* Center: Mode Switcher */}
        <div className="flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200/80 text-xs font-semibold shrink-0">
          <button
            type="button"
            onClick={() => {
              setActiveMode('live');
              setSelectedElementId(null);
            }}
            className={`px-3 py-1.5 rounded-lg flex items-center gap-1.5 transition-all whitespace-nowrap ${
              activeMode === 'live'
                ? 'bg-white text-blue-700 shadow-2xs font-bold border border-slate-200/60'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <MdEdit className="text-sm" />
            <span>Live Preview</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveMode('blueprint')}
            className={`px-3 py-1.5 rounded-lg flex items-center gap-1.5 transition-all whitespace-nowrap ${
              activeMode === 'blueprint'
                ? 'bg-white text-amber-700 shadow-2xs font-bold border border-slate-200/60'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <MdPalette className="text-sm" />
            <span>Layout Designer</span>
          </button>
        </div>

        {/* Right: Primary Actions */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleSaveBlueprint}
            disabled={isSavingBlueprint}
            className={`relative inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold transition-all disabled:opacity-50 whitespace-nowrap ${
              hasUnsavedChanges
                ? 'bg-blue-50 border-blue-300 text-blue-700 hover:bg-blue-100'
                : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50 hover:border-slate-300'
            }`}
            title="Save current layout as master template"
          >
            {hasUnsavedChanges && (
              <span className="w-2 h-2 rounded-full bg-blue-600 animate-pulse shrink-0" />
            )}
            <MdSave className="text-sm" />
            <span className="hidden md:inline">
              {isSavingBlueprint ? 'Saving...' : 'Save Blueprint'}
            </span>
          </button>

          <button
            type="button"
            onClick={handlePrintSingle}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold transition-colors shadow-xs whitespace-nowrap"
          >
            <MdPrint className="text-base" />
            <span>Print</span>
          </button>

          <div className="h-5 w-px bg-slate-200 mx-0.5" />

          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-lg bg-slate-50 hover:bg-slate-200/70 border border-slate-200 text-slate-500 hover:text-slate-800 flex items-center justify-center transition-colors"
            title="Close Studio (Esc)"
          >
            <MdClose className="text-lg" />
          </button>
        </div>
      </header>

      {/* =================================================================== */}
      {/* STUDIO BODY: LEFT INSPECTOR + RIGHT CANVAS WORKSPACE                */}
      {/* =================================================================== */}
      <div className="flex-1 flex overflow-hidden min-h-0">
        {/* LEFT CONTROL SIDEBAR */}
        <aside className="w-[320px] xl:w-[344px] bg-white border-r border-slate-200 flex flex-col shrink-0 h-full overflow-hidden z-20">
          {activeMode === 'live' ? (
            /* --------------------------------------------------------------- */
            /* MODE 1: LIVE PREVIEW & RECIPIENT DETAILS PANEL                  */
            /* --------------------------------------------------------------- */
            <>
              <div className="flex-1 overflow-y-auto p-4 space-y-4 studio-scroll">
                {/* Examiner Selector + Prev/Next Navigator */}
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                      Selected Examiner
                    </span>
                    {allExaminers.length > 1 && (
                      <div className="flex items-center gap-1">
                        <span className="text-[10px] font-mono font-semibold text-slate-400 mr-1">
                          {currentExaminerIndex >= 0 ? currentExaminerIndex + 1 : 1}/{allExaminers.length}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleCycleExaminer(-1)}
                          className="w-6 h-6 rounded-md bg-white border border-slate-200 text-slate-600 hover:text-blue-600 hover:border-blue-300 flex items-center justify-center transition-colors"
                          title="Previous Examiner"
                        >
                          <MdChevronLeft className="text-base" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleCycleExaminer(1)}
                          className="w-6 h-6 rounded-md bg-white border border-slate-200 text-slate-600 hover:text-blue-600 hover:border-blue-300 flex items-center justify-center transition-colors"
                          title="Next Examiner"
                        >
                          <MdChevronRight className="text-base" />
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Examiner Dropdown */}
                  <select
                    value={activeExaminer?.id || ''}
                    onChange={(e) => {
                      const found = allExaminers.find((x) => x.id === parseInt(e.target.value, 10));
                      if (found) setActiveExaminer(found);
                    }}
                    className="w-full px-2.5 py-2 bg-white border border-slate-200 rounded-lg text-xs font-bold text-slate-800 outline-none focus:border-blue-500 cursor-pointer"
                  >
                    {allExaminers.map((ex) => (
                      <option key={ex.id} value={ex.id}>
                        {ex.full_name} {ex.duty_count ? `(${ex.duty_count} ${ex.duty_count === 1 ? 'Duty' : 'Duties'})` : ''}
                      </option>
                    ))}
                  </select>

                  {/* Mini Examiner Summary */}
                  <div className="flex items-center gap-2.5 pt-1">
                    <div className="w-9 h-9 rounded-full bg-white border border-slate-200 flex items-center justify-center overflow-hidden shrink-0">
                      {activeExaminer?.photo_url ? (
                        <img
                          src={resolveImageUrl(activeExaminer.photo_url)}
                          alt="Avatar"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <MdPerson className="text-xl text-slate-400" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold text-slate-800 truncate">
                        {activeExaminer?.full_name || 'No Examiner Selected'}
                      </p>
                      <p className="text-[11px] text-slate-500 truncate">
                        {activeExaminer?.phone || activeExaminer?.email || 'CFAC Examiner'}
                      </p>
                    </div>
                    <span className="px-2 py-0.5 rounded-md bg-amber-50 text-amber-700 border border-amber-200 text-[10px] font-bold shrink-0">
                      {loadingDuties ? '...' : `${examinerDuties.length} ${examinerDuties.length === 1 ? 'Duty' : 'Duties'}`}
                    </span>
                  </div>
                </div>

                {/* Duty Auto-Fill Selector */}
                {examinerDuties.length > 0 && (
                  <div className="bg-blue-50/60 border border-blue-200/80 rounded-xl p-3 space-y-1.5">
                    <label className="text-[10px] font-bold text-blue-800 uppercase tracking-wider flex items-center gap-1.5">
                      <MdApartment className="text-sm text-blue-600" />
                      <span>Auto-Fill from Allocated Duty</span>
                    </label>
                    <select
                      value={certificateData.selectedDutyId}
                      onChange={(e) => handleDutySelect(e.target.value)}
                      className="w-full text-xs font-semibold text-slate-800 bg-white border border-blue-200 rounded-lg px-2.5 py-2 outline-none focus:border-blue-500 cursor-pointer"
                    >
                      <option value="all">Combine All Assigned Centres</option>
                      {examinerDuties.map((d, i) => (
                        <option key={d.id} value={d.id}>
                          {d.center_name || d.venue_name || `Duty #${i + 1}`} ({d.exam_date || 'Date TBD'})
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {/* Editable Text Parameters */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between pt-1">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                      Certificate Fields
                    </span>
                    <span className="text-[10px] font-semibold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200">
                      Live Sync
                    </span>
                  </div>

                  <div>
                    <label className="text-[11px] font-semibold text-slate-600 block mb-1">
                      Examiner Name
                    </label>
                    <input
                      type="text"
                      value={certificateData.examiner_name}
                      onChange={(e) =>
                        setCertificateData({ ...certificateData, examiner_name: e.target.value })
                      }
                      placeholder="e.g. Dr. Rajesh Sharma"
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-bold text-slate-900 outline-none focus:bg-white focus:border-blue-500 transition-colors"
                    />
                  </div>

                  <div>
                    <label className="text-[11px] font-semibold text-slate-600 block mb-1">
                      Centre / Venue Name
                    </label>
                    <textarea
                      rows={2}
                      value={certificateData.centre_name}
                      onChange={(e) =>
                        setCertificateData({ ...certificateData, centre_name: e.target.value })
                      }
                      placeholder="e.g. Chitra Ujjal Art School Exam Centre"
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold text-slate-900 outline-none focus:bg-white focus:border-blue-500 resize-none transition-colors"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="text-[11px] font-semibold text-slate-600 block mb-1">
                        Issue / Exam Date
                      </label>
                      <input
                        type="text"
                        value={certificateData.exam_date}
                        onChange={(e) =>
                          setCertificateData({ ...certificateData, exam_date: e.target.value })
                        }
                        placeholder="20 December 2026"
                        className="w-full px-2.5 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold text-slate-900 outline-none focus:bg-white focus:border-blue-500 transition-colors"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-semibold text-slate-600 block mb-1">
                        Academic Session
                      </label>
                      <input
                        type="text"
                        value={certificateData.session_name}
                        onChange={(e) =>
                          setCertificateData({ ...certificateData, session_name: e.target.value })
                        }
                        placeholder="Annual Examination 2026"
                        className="w-full px-2.5 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold text-slate-900 outline-none focus:bg-white focus:border-blue-500 transition-colors"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="text-[11px] font-semibold text-slate-600 block mb-1">
                      Designation / Subject
                    </label>
                    <input
                      type="text"
                      value={certificateData.designation}
                      onChange={(e) =>
                        setCertificateData({ ...certificateData, designation: e.target.value })
                      }
                      placeholder="e.g. External Practical Examiner"
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold text-slate-900 outline-none focus:bg-white focus:border-blue-500 transition-colors"
                    />
                  </div>

                  <div>
                    <label className="text-[11px] font-semibold text-slate-600 block mb-1">
                      Citation Text
                    </label>
                    <textarea
                      rows={3}
                      value={certificateData.citation_text}
                      onChange={(e) =>
                        setCertificateData({ ...certificateData, citation_text: e.target.value })
                      }
                      placeholder="Certificate citation text..."
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium text-slate-800 outline-none focus:bg-white focus:border-blue-500 resize-none leading-relaxed transition-colors"
                    />
                  </div>
                </div>
              </div>

              {/* Pinned Bottom Batch Action */}
              <div className="p-3.5 border-t border-slate-200 bg-slate-50/80 shrink-0">
                <button
                  type="button"
                  onClick={handlePrintAll}
                  disabled={!allExaminers.length}
                  className="w-full py-2.5 px-3 bg-white hover:bg-slate-100 text-slate-800 border border-slate-200 hover:border-slate-300 rounded-xl text-xs font-bold transition-colors flex items-center justify-center gap-2 shadow-2xs disabled:opacity-50"
                >
                  <MdPrint className="text-base text-slate-500" />
                  <span>Batch Print All ({allExaminers.length}) Certificates</span>
                </button>
              </div>
            </>
          ) : (
            /* --------------------------------------------------------------- */
            /* MODE 2: LAYOUT DESIGNER SIDEBAR                                 */
            /* --------------------------------------------------------------- */
            <>
              <div className="flex-1 overflow-y-auto p-4 space-y-5 studio-scroll">
                {/* 1. Page Orientation & Background Artwork */}
                <div className="space-y-3">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                    Page Setup & Artwork
                  </span>

                  {/* Orientation Switcher */}
                  <div className="grid grid-cols-2 gap-1.5 bg-slate-100 p-1 rounded-xl border border-slate-200/80 text-xs font-semibold">
                    <button
                      type="button"
                      onClick={() => {
                        setOrientation('landscape');
                        setHasUnsavedChanges(true);
                      }}
                      className={`py-1.5 rounded-lg transition-all ${
                        orientation === 'landscape'
                          ? 'bg-white text-slate-900 shadow-2xs font-bold'
                          : 'text-slate-500 hover:text-slate-800'
                      }`}
                    >
                      A4 Landscape
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setOrientation('portrait');
                        setHasUnsavedChanges(true);
                      }}
                      className={`py-1.5 rounded-lg transition-all ${
                        orientation === 'portrait'
                          ? 'bg-white text-slate-900 shadow-2xs font-bold'
                          : 'text-slate-500 hover:text-slate-800'
                      }`}
                    >
                      A4 Portrait
                    </button>
                  </div>

                  {/* Artwork Thumbnail & Upload */}
                  <div className="border border-slate-200 rounded-xl p-2.5 bg-slate-50/70 space-y-2">
                    <div className="w-full h-24 rounded-lg bg-white border border-slate-200 overflow-hidden relative">
                      <img
                        src={resolveImageUrl(bgImage)}
                        alt="Template Preview"
                        className="w-full h-full object-cover"
                      />
                      {isUploadingBg && (
                        <div className="absolute inset-0 bg-slate-900/55 flex items-center justify-center text-white text-xs font-bold">
                          Uploading Artwork...
                        </div>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      <label className="flex-1 py-1.5 px-2.5 bg-white border border-slate-200 hover:border-blue-300 hover:bg-blue-50/40 rounded-lg text-xs font-semibold text-blue-700 cursor-pointer flex items-center justify-center gap-1.5 transition-colors">
                        <MdImage className="text-sm" />
                        <span>Upload Artwork</span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleBackgroundUpload}
                          className="hidden"
                        />
                      </label>

                      <button
                        type="button"
                        onClick={() => {
                          setBgImage('/certificate_template.jpg');
                          setHasUnsavedChanges(true);
                        }}
                        className="p-1.5 bg-white border border-slate-200 hover:bg-slate-100 text-slate-500 hover:text-slate-800 rounded-lg transition-colors"
                        title="Reset to Classic Template"
                      >
                        <MdRestartAlt className="text-base" />
                      </button>
                    </div>
                  </div>
                </div>

                {/* 2. Inject Dynamic Fields (Compact 2-Col Grid) */}
                <div className="space-y-2.5">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                    Add Dynamic Fields
                  </span>

                  <div className="grid grid-cols-2 gap-1.5">
                    {EXAMINER_FIELDS.map((field) => {
                      const alreadyAdded = elements.some((el) => el.label === field.id);
                      return (
                        <button
                          key={field.id}
                          type="button"
                          onClick={() => handleAddField(field)}
                          className={`px-2.5 py-2 rounded-lg border text-left transition-all flex flex-col gap-0.5 ${
                            alreadyAdded
                              ? 'bg-emerald-50/40 border-emerald-200/80 hover:border-emerald-300 text-slate-800'
                              : 'bg-slate-50 border-slate-200 hover:bg-amber-50 hover:border-amber-300 text-slate-700'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-1">
                            <span className="text-[11px] font-bold truncate">{field.label}</span>
                            {alreadyAdded ? (
                              <MdCheck className="text-xs text-emerald-600 shrink-0" />
                            ) : (
                              <span className="text-xs font-bold text-slate-400 shrink-0">+</span>
                            )}
                          </div>
                          <span className="text-[9px] font-mono uppercase text-slate-400">{field.type}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* 3. Active Canvas Layers */}
                <div className="space-y-2 pt-3 border-t border-slate-200">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1">
                      <MdLayers className="text-sm text-slate-400" />
                      Active Layers ({elements.length})
                    </span>

                    {confirmResetOpen ? (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setElements(DEFAULT_BLUEPRINT.schema_data);
                            setSelectedElementId(null);
                            setConfirmResetOpen(false);
                            setHasUnsavedChanges(true);
                          }}
                          className="text-[10px] font-bold text-red-600 hover:underline"
                        >
                          Confirm
                        </button>
                        <span className="text-slate-300">|</span>
                        <button
                          type="button"
                          onClick={() => setConfirmResetOpen(false)}
                          className="text-[10px] font-semibold text-slate-500 hover:underline"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmResetOpen(true)}
                        className="text-[10px] text-slate-500 hover:text-red-600 font-semibold transition-colors"
                      >
                        Reset Layout
                      </button>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    {elements.map((el) => {
                      const isSel = selectedElementId === el.id;
                      return (
                        <div
                          key={el.id}
                          onClick={() => setSelectedElementId(el.id)}
                          className={`px-2.5 py-2 rounded-lg border text-xs flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                            isSel
                              ? 'border-blue-500 bg-blue-50/70 font-bold text-blue-900'
                              : 'border-slate-200 bg-white hover:border-slate-300 text-slate-700'
                          }`}
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <span
                              className={`w-5 h-5 rounded flex items-center justify-center shrink-0 text-[11px] ${
                                el.type === 'image'
                                  ? 'bg-indigo-50 text-indigo-600'
                                  : 'bg-slate-100 text-slate-500'
                              }`}
                            >
                              {el.type === 'image' ? <MdImage /> : <MdTitle />}
                            </span>
                            <span className="truncate">{el.displayName || el.label}</span>
                          </div>

                          <div className="flex items-center gap-1 shrink-0">
                            {el.type === 'text' && (
                              <span className="font-mono text-[10px] text-slate-400 mr-1">
                                {el.fontSize}px
                              </span>
                            )}
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleRemoveElement(el.id);
                              }}
                              className="p-1 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded transition-colors"
                              title="Remove Layer"
                            >
                              <MdDeleteOutline className="text-sm" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Pinned Bottom Save Button */}
              <div className="p-3.5 border-t border-slate-200 bg-slate-50/80 shrink-0">
                <button
                  type="button"
                  onClick={handleSaveBlueprint}
                  disabled={isSavingBlueprint}
                  className="w-full py-2.5 px-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition-colors shadow-xs flex items-center justify-center gap-1.5 disabled:opacity-50"
                >
                  <MdSave className="text-base" />
                  <span>{isSavingBlueprint ? 'Saving Blueprint...' : 'Save as Master Template'}</span>
                </button>
              </div>
            </>
          )}
        </aside>

        {/* RIGHT CANVAS COLUMN */}
        <div className="flex-1 flex flex-col min-w-0 overflow-hidden bg-[#eef2f6]">
          {/* CONTEXTUAL FORMATTING & ZOOM SUB-TOOLBAR (PINS ABOVE CANVAS — NEVER BLOCKS ARTWORK) */}
          <div className="h-11 px-4 bg-white border-b border-slate-200 flex items-center justify-between gap-3 shrink-0 z-20 overflow-x-auto">
            {/* Left: Contextual Element Controls OR Helper Hint */}
            <div className="flex items-center gap-1.5 min-w-0">
              {activeMode === 'blueprint' && selectedElement ? (
                <>
                  <span className="px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 border border-blue-200 text-[11px] font-bold truncate max-w-[140px]">
                    {selectedElement.displayName || selectedElement.label}
                  </span>

                  <div className="h-4 w-px bg-slate-200 mx-1 shrink-0" />

                  {selectedElement.type === 'text' && (
                    <>
                      {/* Font Size */}
                      <div className="flex items-center bg-slate-100 rounded-lg p-0.5 border border-slate-200/80">
                        <button
                          type="button"
                          onClick={() =>
                            handleUpdateElement(selectedElement.id, {
                              fontSize: Math.max(10, (selectedElement.fontSize || 16) - 1)
                            })
                          }
                          className="px-1.5 py-0.5 text-xs font-bold text-slate-700 hover:bg-white rounded transition-colors"
                          title="Decrease font size"
                        >
                          A-
                        </button>
                        <input
                          type="number"
                          min="10"
                          max="72"
                          value={selectedElement.fontSize || 16}
                          onChange={(e) =>
                            handleUpdateElement(selectedElement.id, {
                              fontSize: Math.max(10, Math.min(72, parseInt(e.target.value, 10) || 16))
                            })
                          }
                          className="w-10 text-center text-[11px] font-mono font-bold text-slate-800 bg-transparent outline-none"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            handleUpdateElement(selectedElement.id, {
                              fontSize: Math.min(72, (selectedElement.fontSize || 16) + 1)
                            })
                          }
                          className="px-1.5 py-0.5 text-xs font-bold text-slate-700 hover:bg-white rounded transition-colors"
                          title="Increase font size"
                        >
                          A+
                        </button>
                      </div>

                      {/* Bold / Italic / Uppercase */}
                      <button
                        type="button"
                        onClick={() =>
                          handleUpdateElement(selectedElement.id, { bold: !selectedElement.bold })
                        }
                        className={`w-7 h-7 rounded-lg flex items-center justify-center border transition-colors ${
                          selectedElement.bold
                            ? 'bg-blue-600 border-blue-600 text-white'
                            : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                        }`}
                        title="Bold"
                      >
                        <MdFormatBold className="text-base" />
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          handleUpdateElement(selectedElement.id, { italic: !selectedElement.italic })
                        }
                        className={`w-7 h-7 rounded-lg flex items-center justify-center border transition-colors ${
                          selectedElement.italic
                            ? 'bg-blue-600 border-blue-600 text-white'
                            : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                        }`}
                        title="Italic"
                      >
                        <MdFormatItalic className="text-base" />
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          handleUpdateElement(selectedElement.id, {
                            uppercase: !selectedElement.uppercase
                          })
                        }
                        className={`h-7 px-1.5 rounded-lg flex items-center justify-center border text-[10px] font-bold transition-colors ${
                          selectedElement.uppercase
                            ? 'bg-blue-600 border-blue-600 text-white'
                            : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                        }`}
                        title="Toggle Uppercase"
                      >
                        AA
                      </button>

                      <div className="h-4 w-px bg-slate-200 mx-0.5 shrink-0" />

                      {/* Text Align */}
                      <div className="flex items-center bg-slate-100 rounded-lg p-0.5 border border-slate-200/80">
                        {[
                          { val: 'left', icon: MdFormatAlignLeft, title: 'Align Left' },
                          { val: 'center', icon: MdFormatAlignCenter, title: 'Align Center' },
                          { val: 'right', icon: MdFormatAlignRight, title: 'Align Right' }
                        ].map(({ val, icon: AlignIcon, title }) => (
                          <button
                            key={val}
                            type="button"
                            onClick={() => handleUpdateElement(selectedElement.id, { align: val })}
                            className={`w-6 h-6 rounded flex items-center justify-center transition-colors ${
                              (selectedElement.align || 'center') === val
                                ? 'bg-white text-blue-600 shadow-2xs'
                                : 'text-slate-500 hover:text-slate-800'
                            }`}
                            title={title}
                          >
                            <AlignIcon className="text-sm" />
                          </button>
                        ))}
                      </div>

                      {/* Text Color */}
                      <label
                        className="h-7 px-1.5 bg-white border border-slate-200 rounded-lg flex items-center gap-1 cursor-pointer hover:border-slate-300"
                        title="Text Color"
                      >
                        <input
                          type="color"
                          value={selectedElement.color || '#1e293b'}
                          onChange={(e) =>
                            handleUpdateElement(selectedElement.id, { color: e.target.value })
                          }
                          className="w-4 h-4 rounded cursor-pointer border-0 bg-transparent p-0"
                        />
                        <span className="font-mono text-[10px] font-semibold text-slate-500 hidden xl:inline uppercase">
                          {selectedElement.color || '#1e293b'}
                        </span>
                      </label>
                    </>
                  )}

                  <div className="h-4 w-px bg-slate-200 mx-0.5 shrink-0" />

                  {/* Center Horizontally */}
                  <button
                    type="button"
                    onClick={() => handleCenterHorizontally(selectedElement)}
                    className="h-7 px-2 rounded-lg bg-white border border-slate-200 hover:border-blue-300 hover:text-blue-600 text-slate-600 text-[11px] font-semibold flex items-center gap-1 transition-colors whitespace-nowrap"
                    title="Center horizontally on page"
                  >
                    <MdCenterFocusStrong className="text-sm" />
                    <span className="hidden xl:inline">Center H</span>
                  </button>

                  {/* Delete Selected */}
                  <button
                    type="button"
                    onClick={() => handleRemoveElement(selectedElement.id)}
                    className="w-7 h-7 rounded-lg bg-white border border-slate-200 hover:bg-red-50 hover:border-red-200 text-slate-400 hover:text-red-600 flex items-center justify-center transition-colors"
                    title="Remove Element (Delete)"
                  >
                    <MdDeleteOutline className="text-base" />
                  </button>
                </>
              ) : (
                <p className="text-xs text-slate-500 font-medium truncate">
                  {activeMode === 'blueprint'
                    ? 'Click any element on the certificate to drag, resize, or format. Use arrow keys to nudge.'
                    : 'Print-accurate preview. Edit text on the left or switch to Layout Designer to adjust positions.'}
                </p>
              )}
            </div>

            {/* Right: Alignment Guides Toggle & Zoom Controls */}
            <div className="flex items-center gap-2 shrink-0">
              {activeMode === 'blueprint' && (
                <button
                  type="button"
                  onClick={() => setShowGuides((prev) => !prev)}
                  className={`h-7 px-2 rounded-lg border text-[11px] font-semibold flex items-center gap-1 transition-colors whitespace-nowrap ${
                    showGuides
                      ? 'bg-blue-50 border-blue-300 text-blue-700'
                      : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                  title="Toggle center & margin alignment guides"
                >
                  <MdGridOn className="text-sm" />
                  <span className="hidden sm:inline">Guides</span>
                </button>
              )}

              <div className="flex items-center bg-slate-100 rounded-lg p-0.5 border border-slate-200/80 text-xs font-semibold text-slate-600">
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.max(0.35, Math.round((z - 0.1) * 100) / 100))}
                  className="w-6 h-6 hover:bg-white rounded flex items-center justify-center transition-colors"
                  title="Zoom Out"
                >
                  <MdZoomOut className="text-sm" />
                </button>
                <span className="px-2 min-w-[3.25rem] text-center font-mono text-[11px] font-bold text-slate-700">
                  {Math.round(zoom * 100)}%
                </span>
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.min(1.4, Math.round((z + 0.1) * 100) / 100))}
                  className="w-6 h-6 hover:bg-white rounded flex items-center justify-center transition-colors"
                  title="Zoom In"
                >
                  <MdZoomIn className="text-sm" />
                </button>
                <button
                  type="button"
                  onClick={() => fitCanvasToStage()}
                  className="w-6 h-6 hover:bg-white rounded flex items-center justify-center transition-colors ml-0.5 border-l border-slate-200 pl-0.5"
                  title="Fit Certificate to Screen"
                >
                  <MdFitScreen className="text-sm" />
                </button>
              </div>
            </div>
          </div>

          {/* INTERACTIVE CANVAS STAGE */}
          <main
            ref={stageRef}
            onClick={() => setSelectedElementId(null)}
            className="flex-1 overflow-auto p-6 md:p-8 flex items-start justify-center studio-scroll bg-[#151d2e] bg-[radial-gradient(rgba(203,213,225,0.45)_1px,transparent_1px)] [background-size:16px_16px]"
          >
            {/* Scaled Layout Wrapper (Prevents Clipping & Scroll Bugs) */}
            <div
              className="relative shrink-0 shadow-[0_24px_60px_rgba(0,0,0,0.45)] rounded-sm ring-1 ring-white/15 bg-white my-auto"
              style={{
                width: activeCanvas.width * zoom,
                height: activeCanvas.height * zoom
              }}
            >
              <div
                id="certificate-canvas-container"
                className="relative bg-white overflow-hidden select-none"
                style={{
                  width: activeCanvas.width,
                  height: activeCanvas.height,
                  transform: `scale(${zoom})`,
                  transformOrigin: 'top left'
                }}
              >
                {/* Background Certificate Artwork */}
                <img
                  src={resolveImageUrl(bgImage)}
                  alt="Certificate Background"
                  className="absolute inset-0 w-full h-full object-cover z-0 pointer-events-none select-none"
                  crossOrigin="anonymous"
                />

                {/* Optional Alignment Guides (Center Crosshair + Safe Print Margin) */}
                {activeMode === 'blueprint' && showGuides && (
                  <div className="absolute inset-0 z-10 pointer-events-none">
                    <div className="absolute inset-[5%] border border-dashed border-blue-400/50" />
                    <div className="absolute inset-y-0 left-1/2 w-px bg-blue-500/45" />
                    <div className="absolute inset-x-0 top-1/2 h-px bg-blue-500/45" />
                  </div>
                )}

                {/* Draggable & Resizable Elements */}
                {elements.map((el) => {
                  const pixelX = (el.x_pct / 100) * activeCanvas.width;
                  const pixelY = (el.y_pct / 100) * activeCanvas.height;
                  const pixelWidth = (el.w_pct / 100) * activeCanvas.width;
                  const isSelected = activeMode === 'blueprint' && selectedElementId === el.id;

                  return (
                    <Rnd
                      key={el.id}
                      bounds="parent"
                      disableDragging={activeMode !== 'blueprint'}
                      enableResizing={activeMode === 'blueprint'}
                      position={{ x: pixelX, y: pixelY }}
                      size={{
                        width: pixelWidth,
                        height: el.type === 'image' ? pixelWidth : 'auto'
                      }}
                      scale={zoom}
                      onDragStart={() => {
                        if (activeMode === 'blueprint') setSelectedElementId(el.id);
                      }}
                      onDragStop={(e, d) => {
                        handleUpdateElement(el.id, {
                          x_pct: (d.x / activeCanvas.width) * 100,
                          y_pct: (d.y / activeCanvas.height) * 100
                        });
                      }}
                      onResizeStop={(e, dir, ref, delta, position) => {
                        handleUpdateElement(el.id, {
                          w_pct: (parseInt(ref.style.width, 10) / activeCanvas.width) * 100,
                          x_pct: (position.x / activeCanvas.width) * 100,
                          y_pct: (position.y / activeCanvas.height) * 100
                        });
                      }}
                      onClick={(e) => {
                        e.stopPropagation();
                        if (activeMode === 'blueprint') setSelectedElementId(el.id);
                      }}
                      className={`z-20 transition-shadow ${
                        activeMode === 'blueprint'
                          ? isSelected
                            ? 'cursor-move ring-2 ring-blue-500 ring-offset-1 bg-blue-500/[0.04]'
                            : 'cursor-move hover:ring-1 hover:ring-dashed hover:ring-blue-400/80'
                          : 'cursor-default'
                      }`}
                    >
                      <div
                        className={`w-full h-full relative flex items-center ${
                          el.align === 'center'
                            ? 'justify-center text-center'
                            : el.align === 'right'
                            ? 'justify-end text-right'
                            : 'justify-start text-left'
                        } ${el.type === 'image' && el.label === 'examiner_photo' ? 'rounded-full' : ''}`}
                        style={{
                          aspectRatio: el.type === 'image' ? '1 / 1' : 'auto',
                          fontSize: `${el.fontSize}px`,
                          color: el.color || '#1e293b',
                          fontWeight: el.bold ? 'bold' : 'normal',
                          fontStyle: el.italic ? 'italic' : 'normal',
                          textTransform: el.uppercase ? 'uppercase' : 'none',
                          lineHeight: 1.2
                        }}
                      >
                        {getMappedValue(el)}
                      </div>
                    </Rnd>
                  );
                })}
              </div>
            </div>
          </main>
        </div>
      </div>

      {/* REACT PORTAL FOR HIGH FIDELITY PRINTING */}
      {mounted && typeof document !== 'undefined' && createPortal(printPortalMarkup, document.body)}
    </div>
  );
}