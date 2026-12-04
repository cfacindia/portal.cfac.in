"use client";
import React from 'react';
import { MdEdit } from 'react-icons/md';

const WHATSAPP_FIELDS = [
  { key: 'var1_name', label: 'Variable {{1}}: Examiner Name', placeholder: 'Examiner Full Name' },
  { key: 'var2_centre', label: 'Variable {{2}}: Exam Centre Name', placeholder: 'Centre Name, City' },
  { key: 'var3_date', label: 'Variable {{3}}: Exam Date', placeholder: 'e.g. 29th Nov, 2026' },
  { key: 'var4_time', label: 'Variable {{4}}: Reporting Time', placeholder: 'e.g. 10:00 AM' }
];

const PDF_TABLE_FIELDS = [
  { key: 'pdf_venue', label: 'Examination Venue', placeholder: 'Venue / Campus Name', colSpan: true },
  { key: 'pdf_hours', label: 'Examination Hours', placeholder: 'e.g. 7 Hours (10:00 AM – 05:00 PM)' },
  { key: 'pdf_coordinator', label: 'Centre Superintendent / Coordinator', placeholder: 'Coordinator Name (+91 ...)' }
];

export default function InvitationVariablesSection({ dispatchModal, setDispatchModal }) {
  const handleFieldChange = (key, value) => {
    setDispatchModal((prev) => ({ ...prev, [key]: value }));
  };

  return (
    <div className="bg-white p-3.5 rounded-xl border border-slate-200 space-y-3">
      <div className="flex items-center justify-between">
        <label className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
          <MdEdit className="text-blue-600 text-sm" />
          <span>Template Message Variables (Editable)</span>
        </label>
        <span className="text-[10px] text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200 font-semibold">
          Live Preview Sync
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
        {WHATSAPP_FIELDS.map(({ key, label, placeholder }) => (
          <div key={key}>
            <label className="block text-[11px] font-semibold text-slate-600 mb-0.5">{label}</label>
            <input
              type="text"
              value={dispatchModal[key] || ''}
              onChange={(e) => handleFieldChange(key, e.target.value)}
              className="w-full px-2.5 py-1.5 text-xs font-semibold text-slate-800 bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none"
              placeholder={placeholder}
            />
          </div>
        ))}
      </div>

      <div className="pt-2.5 border-t border-slate-200 space-y-2">
        <div className="text-[10.5px] font-bold text-slate-500 uppercase tracking-wider">
          Appointment Letter PDF Table Fields (Auto-Filled &amp; Editable)
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
          {PDF_TABLE_FIELDS.map(({ key, label, placeholder, colSpan }) => (
            <div key={key} className={colSpan ? 'sm:col-span-2' : ''}>
              <label className="block text-[11px] font-semibold text-slate-600 mb-0.5">{label}</label>
              <input
                type="text"
                value={dispatchModal[key] || ''}
                onChange={(e) => handleFieldChange(key, e.target.value)}
                className="w-full px-2.5 py-1.5 text-xs font-semibold text-slate-800 bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                placeholder={placeholder}
              />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
