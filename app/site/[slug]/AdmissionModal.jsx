"use client";
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
    X, ArrowRight, ArrowLeft, Eye, EyeOff, UploadCloud, CheckCircle2,
    Printer, ExternalLink, Loader2, ShieldCheck, AlertCircle, Camera, FileText
} from 'lucide-react';
import { parseCourseDisplay, sortCoursesByProgression, sanitizeAssociation, SITE_LINKS } from './courseHelpers';

const API_BASE = process.env.NEXT_PUBLIC_CFAC_API || 'https://cfac.in/api';
const MAX_FILE_BYTES = 5 * 1024 * 1024;

const STEPS = [
    { id: 1, label: 'Program & Student' },
    { id: 2, label: 'Family & Address' },
    { id: 3, label: 'Documents & Submit' }
];

const GENDERS = ['Male', 'Female', 'Other'];
const AGE_PROOFS = [
    { value: 'Birth Certificate', label: 'Birth Certificate' },
    { value: 'Aadhar Card', label: 'Aadhaar Card' },
    { value: 'School ID / Marksheet', label: 'School ID / Marksheet' }
];

const EMPTY_FORM = {
    stream: '', class_grade: '', name: '', gender: '', dob: '', contact_phone: '', email: '', password: '',
    father_name: '', father_occupation: '', mother_name: '', mother_occupation: '', address: '',
    age_proof_type: 'Birth Certificate'
};

const inputCls =
    'w-full min-h-[44px] rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-base text-slate-900 sm:text-sm placeholder:text-slate-400 focus:border-[color:var(--site-primary)] focus:outline-none focus:ring-2 focus:ring-[color:color-mix(in_srgb,var(--site-primary)_25%,transparent)]';

function Field({ id, label, required, hint, error, children }) {
    return (
        <div>
            <label htmlFor={id} className="mb-1.5 block text-xs font-bold text-slate-700">
                {label}{required && <span className="text-rose-600"> *</span>}
            </label>
            {children}
            {hint && !error && <p className="mt-1 text-[11px] text-slate-500">{hint}</p>}
            {error && <p className="mt-1 text-[11px] font-semibold text-rose-600">{error}</p>}
        </div>
    );
}

function PillGroup({ label, options, value, onChange, error, columns = 'flex flex-wrap' }) {
    return (
        <div role="radiogroup" aria-label={label}>
            <div className={`${columns} gap-2`}>
                {options.map((opt) => {
                    const v = typeof opt === 'string' ? opt : opt.value;
                    const l = typeof opt === 'string' ? opt : opt.label;
                    const active = value === v;
                    return (
                        <button
                            key={v}
                            type="button"
                            role="radio"
                            aria-checked={active}
                            onClick={() => onChange(v)}
                            className={`min-h-[44px] rounded-full border px-4 text-sm font-semibold transition-colors ${
                                active ? 'site-primary-bg border-transparent shadow-sm' : 'border-slate-300 bg-white text-slate-700 hover:border-slate-400'
                            }`}
                        >
                            {l}
                        </button>
                    );
                })}
            </div>
            {error && <p className="mt-1.5 text-[11px] font-semibold text-rose-600">{error}</p>}
        </div>
    );
}

function FileDrop({ id, label, accept, file, previewUrl, round, onPick, error, icon: Icon }) {
    const inputRef = useRef(null);
    return (
        <div>
            <p className="mb-1.5 text-xs font-bold text-slate-700">{label} <span className="text-rose-600">*</span></p>
            <button
                type="button"
                onClick={() => inputRef.current && inputRef.current.click()}
                className={`flex w-full items-center gap-4 rounded-2xl border-2 border-dashed p-4 text-left transition-colors ${
                    error ? 'border-rose-300 bg-rose-50/50' : 'border-slate-300 bg-[#FAF8F5] hover:border-slate-400'
                }`}
            >
                <span
                    className={`flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden border border-slate-200 bg-white ${round ? 'rounded-full' : 'rounded-xl'}`}
                >
                    {previewUrl ? (
                        <img src={previewUrl} alt={`${label} preview`} className="h-full w-full object-cover" />
                    ) : file ? (
                        <FileText className="h-6 w-6 text-slate-500" aria-hidden="true" />
                    ) : (
                        <Icon className="h-6 w-6 text-slate-400" aria-hidden="true" />
                    )}
                </span>
                <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-1.5 text-sm font-bold text-slate-800">
                        <UploadCloud className="h-4 w-4 site-primary-text" aria-hidden="true" />
                        {file ? 'Change file' : 'Upload file'}
                    </span>
                    <span className="mt-0.5 block truncate text-xs text-slate-500">
                        {file ? file.name : 'JPG, PNG or PDF up to 5 MB'}
                    </span>
                </span>
            </button>
            <input
                ref={inputRef}
                id={id}
                type="file"
                accept={accept}
                className="sr-only"
                tabIndex={-1}
                onChange={(e) => onPick(e.target.files && e.target.files[0] ? e.target.files[0] : null)}
            />
            {error && <p className="mt-1 text-[11px] font-semibold text-rose-600">{error}</p>}
        </div>
    );
}

export default function AdmissionModal({ open, onClose, initialCourse, school, courses, logoSrc }) {
    const orderedCourses = useMemo(() => sortCoursesByProgression(courses), [courses]);
    const streams = useMemo(
        () => [...new Set(orderedCourses.map((c) => parseCourseDisplay(c).stream))],
        [orderedCourses]
    );

    const [step, setStep] = useState(1);
    const [form, setForm] = useState(EMPTY_FORM);
    const [photo, setPhoto] = useState(null);
    const [ageProof, setAgeProof] = useState(null);
    const [photoUrl, setPhotoUrl] = useState('');
    const [proofUrl, setProofUrl] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [errors, setErrors] = useState({});
    const [submitError, setSubmitError] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const [receipt, setReceipt] = useState(null);

    const dialogRef = useRef(null);
    const bodyRef = useRef(null);

    const levelsForStream = (stream) =>
        orderedCourses
            .map((raw) => ({ raw, ...parseCourseDisplay(raw) }))
            .filter((c) => c.stream === stream);

    const levelOptions = form.stream ? levelsForStream(form.stream) : [];

    // Preselect the program when the modal opens from a course pill.
    useEffect(() => {
        if (!open) return;
        setForm((prev) => {
            if (initialCourse) {
                const parsed = parseCourseDisplay(initialCourse);
                return { ...prev, stream: parsed.stream, class_grade: parsed.level };
            }
            if (!prev.stream && streams.length === 1) return { ...prev, stream: streams[0] };
            return prev;
        });
    }, [open, initialCourse, streams]);

    // Object URLs for previews.
    useEffect(() => {
        if (!photo) { setPhotoUrl(''); return undefined; }
        const url = URL.createObjectURL(photo);
        setPhotoUrl(url);
        return () => URL.revokeObjectURL(url);
    }, [photo]);

    useEffect(() => {
        if (!ageProof || !ageProof.type.startsWith('image/')) { setProofUrl(''); return undefined; }
        const url = URL.createObjectURL(ageProof);
        setProofUrl(url);
        return () => URL.revokeObjectURL(url);
    }, [ageProof]);

    // Scroll lock, Escape and focus trap.
    useEffect(() => {
        if (!open) return undefined;
        const previouslyFocused = document.activeElement;
        const prevOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        const t = setTimeout(() => dialogRef.current && dialogRef.current.focus(), 30);

        const onKey = (e) => {
            if (e.key === 'Escape') { onClose(); return; }
            if (e.key !== 'Tab' || !dialogRef.current) return;
            const focusables = dialogRef.current.querySelectorAll(
                'a[href], button:not([disabled]), input:not([disabled]):not([tabindex="-1"]), textarea, select, [tabindex]:not([tabindex="-1"])'
            );
            if (!focusables.length) return;
            const first = focusables[0];
            const last = focusables[focusables.length - 1];
            if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
            else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
        };
        document.addEventListener('keydown', onKey);
        return () => {
            clearTimeout(t);
            document.removeEventListener('keydown', onKey);
            document.body.style.overflow = prevOverflow;
            if (previouslyFocused && previouslyFocused.focus) previouslyFocused.focus();
        };
    }, [open, onClose]);

    const setField = (name, value) => {
        setForm((prev) => ({ ...prev, [name]: value }));
        setErrors((prev) => (prev[name] ? { ...prev, [name]: '' } : prev));
    };

    const pickFile = (kind) => (file) => {
        if (file && file.size > MAX_FILE_BYTES) {
            setErrors((prev) => ({ ...prev, [kind]: 'File is larger than 5 MB. Please choose a smaller one.' }));
            return;
        }
        if (kind === 'photo') setPhoto(file); else setAgeProof(file);
        setErrors((prev) => ({ ...prev, [kind]: '' }));
    };

    const validate = (target) => {
        const e = {};
        if (target === 1) {
            if (!form.stream) e.stream = 'Choose a stream.';
            if (!form.class_grade) e.class_grade = 'Choose a level.';
            if (!form.name.trim()) e.name = 'Enter the student\u2019s full name.';
            if (!form.gender) e.gender = 'Select a gender.';
            if (!form.dob) e.dob = 'Select the date of birth.';
            if (!/^[0-9+\-\s]{10,15}$/.test(form.contact_phone.trim())) e.contact_phone = 'Enter a valid mobile number.';
            if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) e.email = 'Enter a valid email address.';
            if (form.password.length < 6) e.password = 'Use at least 6 characters.';
        }
        if (target === 2) {
            if (!form.father_name.trim()) e.father_name = 'Enter the father\u2019s name.';
            if (!form.mother_name.trim()) e.mother_name = 'Enter the mother\u2019s name.';
            if (!form.address.trim()) e.address = 'Enter the residential address.';
        }
        if (target === 3) {
            if (!photo) e.photo = 'Upload a passport-size photo.';
            if (!ageProof) e.age_proof = 'Upload the age proof document.';
        }
        setErrors(e);
        return Object.keys(e).length === 0;
    };

    const goNext = () => {
        if (!validate(step)) return;
        setStep((s) => Math.min(3, s + 1));
        if (bodyRef.current) bodyRef.current.scrollTo({ top: 0, behavior: 'smooth' });
    };

    const goBack = () => {
        setErrors({});
        setStep((s) => Math.max(1, s - 1));
        if (bodyRef.current) bodyRef.current.scrollTo({ top: 0, behavior: 'smooth' });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (step < 3) { goNext(); return; }
        if (!validate(1)) { setStep(1); return; }
        if (!validate(2)) { setStep(2); return; }
        if (!validate(3)) return;

        setSubmitError('');
        setSubmitting(true);
        try {
            const fd = new FormData();
            fd.append('name', form.name.trim());
            fd.append('email', form.email.trim());
            fd.append('stream', form.stream);
            fd.append('class_grade', form.class_grade);
            fd.append('contact_phone', form.contact_phone.trim());
            fd.append('father_name', form.father_name.trim());
            fd.append('mother_name', form.mother_name.trim());
            fd.append('gender', form.gender);
            fd.append('dob', form.dob);
            fd.append('father_occupation', form.father_occupation.trim());
            fd.append('mother_occupation', form.mother_occupation.trim());
            fd.append('address', form.address.trim());
            fd.append('age_proof_type', form.age_proof_type);
            fd.append('password', form.password);
            fd.append('school_code', school.code);
            fd.append('enrollment_status', 'Pending');
            fd.append('photo', photo);
            fd.append('age_proof', ageProof);

            const res = await fetch(`${API_BASE}/students`, { method: 'POST', body: fd });
            if (!res.ok) {
                let message = '';
                try {
                    const err = await res.json();
                    message = err && (err.error || err.message) ? String(err.error || err.message) : '';
                } catch (_) { /* non-JSON error body */ }
                setSubmitError(message || 'We could not submit the application. Please check the details and try again.');
                return;
            }
            let data = {};
            try { data = await res.json(); } catch (_) { /* empty body */ }
            setReceipt({
                reference_no: data.reference_no || data.registration_no || '',
                name: form.name.trim(),
                stream: form.stream,
                class_grade: form.class_grade,
                submittedAt: new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })
            });
        } catch (_) {
            setSubmitError('Network error. We could not reach the CFAC server. Please try again.');
        } finally {
            setSubmitting(false);
        }
    };

    const handleClose = () => {
        onClose();
        if (receipt) {
            setTimeout(() => {
                setReceipt(null);
                setForm(EMPTY_FORM);
                setPhoto(null);
                setAgeProof(null);
                setStep(1);
                setErrors({});
                setSubmitError('');
            }, 250);
        }
    };

    const schoolName = sanitizeAssociation(school.name);

    return (
        <AnimatePresence>
            {open && (
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.18 }}
                    onMouseDown={(e) => { if (e.target === e.currentTarget) handleClose(); }}
                    className="site-no-print-scrim fixed inset-0 z-[90] flex items-end justify-center bg-slate-900/25 backdrop-blur-sm sm:items-center sm:p-6"
                >
                    <motion.div
                        ref={dialogRef}
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="admission-title"
                        tabIndex={-1}
                        initial={{ y: 28, opacity: 0, scale: 0.98 }}
                        animate={{ y: 0, opacity: 1, scale: 1 }}
                        exit={{ y: 28, opacity: 0, scale: 0.98 }}
                        transition={{ type: 'spring', stiffness: 320, damping: 32 }}
                        className="flex max-h-[94svh] w-full max-w-2xl flex-col overflow-hidden rounded-t-3xl border border-slate-200 bg-white shadow-[0_30px_80px_-30px_rgba(15,23,42,0.45)] focus:outline-none sm:max-h-[90svh] sm:rounded-3xl"
                    >
                        {/* Header */}
                        <div className="site-no-print border-b border-slate-200 bg-[#FAF8F5] px-4 pb-4 pt-4 sm:px-6">
                            <div className="flex items-start justify-between gap-3">
                                <div className="flex min-w-0 items-center gap-3">
                                    <span className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-white p-1">
                                        {logoSrc ? (
                                            <img src={logoSrc} alt="" className="h-full w-full object-contain" />
                                        ) : (
                                            <span className="site-primary-bg flex h-full w-full items-center justify-center rounded-lg font-site-display text-lg font-bold">
                                                {(school.name || 'S').charAt(0).toUpperCase()}
                                            </span>
                                        )}
                                    </span>
                                    <div className="min-w-0">
                                        <h2 id="admission-title" className="truncate font-site-display text-lg font-bold leading-tight text-slate-900">
                                            {schoolName}
                                        </h2>
                                        <p className="mt-0.5 flex items-center gap-1.5 text-[11px] font-semibold text-slate-600">
                                            <img src={SITE_LINKS.cfacCrest} alt="" className="h-4 w-4 object-contain" />
                                            <span className="truncate">Official Admission &bull; Associated with CFAC ({school.code})</span>
                                        </p>
                                    </div>
                                </div>
                                <button
                                    type="button"
                                    onClick={handleClose}
                                    aria-label="Close admission form"
                                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                                >
                                    <X className="h-5 w-5" />
                                </button>
                            </div>

                            {!receipt && (
                                <ol className="mt-4 grid grid-cols-3 gap-2" aria-label="Application progress">
                                    {STEPS.map((s) => {
                                        const done = step > s.id;
                                        const current = step === s.id;
                                        return (
                                            <li key={s.id} aria-current={current ? 'step' : undefined}>
                                                <div className={`h-1.5 rounded-full ${done || current ? 'site-primary-bg' : 'bg-slate-200'}`} />
                                                <p className={`mt-1.5 hidden items-center gap-1 text-[11px] font-bold sm:flex ${current ? 'site-primary-text' : done ? 'text-slate-700' : 'text-slate-400'}`}>
                                                    {done ? <CheckCircle2 className="h-3 w-3" aria-hidden="true" /> : <span>{s.id}.</span>}
                                                    <span className="truncate">{s.label}</span>
                                                </p>
                                            </li>
                                        );
                                    })}
                                </ol>
                            )}
                            {!receipt && <p className="site-primary-text mt-2 text-xs font-bold sm:hidden">Step {step} of 3 &bull; {STEPS[step - 1].label}</p>}
                        </div>

                        {/* Body */}
                        {receipt ? (
                            <div ref={bodyRef} className="flex-1 overflow-y-auto px-4 py-6 sm:px-8">
                                <div className="site-print-area mx-auto max-w-md rounded-3xl border border-slate-200 bg-white p-6 text-center">
                                    <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
                                        <CheckCircle2 className="h-8 w-8" aria-hidden="true" />
                                    </span>
                                    <h3 className="mt-4 font-site-display text-2xl font-bold text-slate-900">Application Received</h3>
                                    <p className="mt-1 text-sm text-slate-600">
                                        Thank you, {receipt.name}. {schoolName} will review your application shortly.
                                    </p>

                                    <div className="mt-5 rounded-2xl border border-slate-200 bg-[#FAF8F5] p-4">
                                        <p className="text-[11px] font-bold uppercase tracking-widest text-slate-500">Application Reference No.</p>
                                        <p className="mt-1 break-all font-mono text-xl font-bold text-slate-900">
                                            {receipt.reference_no || 'Will be shared by the school'}
                                        </p>
                                    </div>

                                    <dl className="mt-4 grid grid-cols-2 gap-3 text-left text-sm">
                                        <div className="rounded-xl border border-slate-200 p-3">
                                            <dt className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Stream</dt>
                                            <dd className="mt-0.5 font-semibold text-slate-900">{receipt.stream}</dd>
                                        </div>
                                        <div className="rounded-xl border border-slate-200 p-3">
                                            <dt className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Level</dt>
                                            <dd className="mt-0.5 font-semibold text-slate-900">{receipt.class_grade}</dd>
                                        </div>
                                    </dl>

                                    <p className="mt-4 inline-flex items-center gap-2 rounded-full border border-amber-200 bg-amber-50 px-3.5 py-1.5 text-xs font-bold text-amber-800">
                                        <span className="h-2 w-2 rounded-full bg-amber-500" aria-hidden="true" />
                                        Pending School Approval
                                    </p>
                                    <p className="mt-3 text-[11px] text-slate-500">
                                        {schoolName} &bull; CFAC Associate Code {school.code} &bull; {receipt.submittedAt}
                                    </p>
                                </div>

                                <div className="site-no-print mx-auto mt-5 flex max-w-md flex-col gap-3 sm:flex-row">
                                    <button
                                        type="button"
                                        onClick={() => window.print()}
                                        className="inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-full border border-slate-300 bg-white px-5 text-sm font-bold text-slate-800 hover:bg-slate-50"
                                    >
                                        <Printer className="h-4 w-4" aria-hidden="true" /> Print Summary
                                    </button>
                                    <a
                                        href={SITE_LINKS.portal}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="site-primary-bg inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-full px-5 text-sm font-bold shadow-sm"
                                    >
                                        Go to Student Portal <ExternalLink className="h-4 w-4" aria-hidden="true" />
                                    </a>
                                </div>
                            </div>
                        ) : (
                            <form onSubmit={handleSubmit} noValidate className="flex min-h-0 flex-1 flex-col">
                                <div ref={bodyRef} className="flex-1 overflow-y-auto px-4 py-5 sm:px-6">
                                    {step === 1 && (
                                        <div className="space-y-5">
                                            <div>
                                                <p className="mb-2 text-xs font-bold text-slate-700">Stream <span className="text-rose-600">*</span></p>
                                                <PillGroup
                                                    label="Stream"
                                                    options={streams}
                                                    value={form.stream}
                                                    onChange={(v) => { setField('stream', v); setField('class_grade', ''); }}
                                                    error={errors.stream}
                                                />
                                            </div>

                                            <div>
                                                <p className="mb-2 text-xs font-bold text-slate-700">Level offered at {schoolName} <span className="text-rose-600">*</span></p>
                                                {form.stream ? (
                                                    <>
                                                        <div className="sm:hidden">
                                                            <label htmlFor="adm-level" className="sr-only">Level offered at {schoolName}</label>
                                                            <select id="adm-level" className={inputCls} value={form.class_grade} onChange={(e) => setField('class_grade', e.target.value)} aria-invalid={Boolean(errors.class_grade)}>
                                                                <option value="">Select a level</option>
                                                                {levelOptions.map((l) => <option key={l.raw} value={l.level}>{l.level}</option>)}
                                                            </select>
                                                            {errors.class_grade && <p className="mt-1 text-xs font-semibold text-rose-600">{errors.class_grade}</p>}
                                                        </div>
                                                        <div className="hidden sm:block">
                                                            <PillGroup
                                                                label="Level"
                                                                options={levelOptions.map((l) => ({ value: l.level, label: l.level }))}
                                                                value={form.class_grade}
                                                                onChange={(v) => setField('class_grade', v)}
                                                                error={errors.class_grade}
                                                            />
                                                        </div>
                                                    </>
                                                ) : (
                                                    <p className="rounded-xl border border-dashed border-slate-300 px-4 py-3 text-xs text-slate-500">
                                                        Choose a stream to see the levels this institution offers.
                                                    </p>
                                                )}
                                            </div>

                                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                                <div className="sm:col-span-2">
                                                    <Field id="adm-name" label="Student Full Name" required error={errors.name}>
                                                        <input id="adm-name" className={inputCls} value={form.name} onChange={(e) => setField('name', e.target.value)} autoComplete="name" placeholder="As on the birth certificate" />
                                                    </Field>
                                                </div>
                                                <div>
                                                    <p className="mb-1.5 text-xs font-bold text-slate-700">Gender <span className="text-rose-600">*</span></p>
                                                    <PillGroup label="Gender" options={GENDERS} value={form.gender} onChange={(v) => setField('gender', v)} error={errors.gender} />
                                                </div>
                                                <Field id="adm-dob" label="Date of Birth" required error={errors.dob}>
                                                    <input id="adm-dob" type="date" className={inputCls} value={form.dob} max={new Date().toISOString().slice(0, 10)} onChange={(e) => setField('dob', e.target.value)} autoComplete="bday" />
                                                </Field>
                                                <Field id="adm-phone" label="Mobile / WhatsApp Number" required error={errors.contact_phone}>
                                                    <input id="adm-phone" type="tel" inputMode="tel" className={inputCls} value={form.contact_phone} onChange={(e) => setField('contact_phone', e.target.value)} autoComplete="tel" placeholder="10-digit mobile number" />
                                                </Field>
                                                <Field id="adm-email" label="Email ID" required error={errors.email}>
                                                    <input id="adm-email" type="email" className={inputCls} value={form.email} onChange={(e) => setField('email', e.target.value)} autoComplete="email" placeholder="name@example.com" />
                                                </Field>
                                                <div className="sm:col-span-2">
                                                    <Field id="adm-password" label="Student Portal Login Password" required error={errors.password} hint="Used with the email above to sign in to the My CFAC student portal.">
                                                        <div className="relative">
                                                            <input
                                                                id="adm-password"
                                                                type={showPassword ? 'text' : 'password'}
                                                                className={`${inputCls} pr-12`}
                                                                value={form.password}
                                                                onChange={(e) => setField('password', e.target.value)}
                                                                autoComplete="new-password"
                                                                placeholder="At least 6 characters"
                                                            />
                                                            <button
                                                                type="button"
                                                                onClick={() => setShowPassword((v) => !v)}
                                                                aria-label={showPassword ? 'Hide password' : 'Show password'}
                                                                className="absolute right-1 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-lg text-slate-500 hover:text-slate-800"
                                                            >
                                                                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                                                            </button>
                                                        </div>
                                                    </Field>
                                                </div>
                                            </div>
                                        </div>
                                    )}

                                    {step === 2 && (
                                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                            <Field id="adm-father" label={"Father\u2019s Name"} required error={errors.father_name}>
                                                <input id="adm-father" className={inputCls} value={form.father_name} onChange={(e) => setField('father_name', e.target.value)} autoComplete="off" />
                                            </Field>
                                            <Field id="adm-father-occ" label={"Father\u2019s Occupation"}>
                                                <input id="adm-father-occ" className={inputCls} value={form.father_occupation} onChange={(e) => setField('father_occupation', e.target.value)} autoComplete="off" />
                                            </Field>
                                            <Field id="adm-mother" label={"Mother\u2019s Name"} required error={errors.mother_name}>
                                                <input id="adm-mother" className={inputCls} value={form.mother_name} onChange={(e) => setField('mother_name', e.target.value)} autoComplete="off" />
                                            </Field>
                                            <Field id="adm-mother-occ" label={"Mother\u2019s Occupation"}>
                                                <input id="adm-mother-occ" className={inputCls} value={form.mother_occupation} onChange={(e) => setField('mother_occupation', e.target.value)} autoComplete="off" />
                                            </Field>
                                            <div className="sm:col-span-2">
                                                <Field id="adm-address" label="Complete Residential Address" required error={errors.address}>
                                                    <textarea id="adm-address" rows={4} className={`${inputCls} resize-none`} value={form.address} onChange={(e) => setField('address', e.target.value)} autoComplete="street-address" placeholder="House no., street, locality, city, PIN code" />
                                                </Field>
                                            </div>
                                        </div>
                                    )}

                                    {step === 3 && (
                                        <div className="space-y-5">
                                            <FileDrop
                                                id="adm-photo"
                                                label="Passport-size Photo"
                                                accept="image/*"
                                                file={photo}
                                                previewUrl={photoUrl}
                                                round
                                                icon={Camera}
                                                onPick={pickFile('photo')}
                                                error={errors.photo}
                                            />

                                            <div>
                                                <p className="mb-2 text-xs font-bold text-slate-700">Age Proof Type</p>
                                                <PillGroup label="Age proof type" options={AGE_PROOFS} value={form.age_proof_type} onChange={(v) => setField('age_proof_type', v)} />
                                            </div>

                                            <FileDrop
                                                id="adm-proof"
                                                label={form.age_proof_type}
                                                accept="image/*,application/pdf"
                                                file={ageProof}
                                                previewUrl={proofUrl}
                                                icon={FileText}
                                                onPick={pickFile('age_proof')}
                                                error={errors.age_proof}
                                            />

                                            <div className="rounded-2xl border border-slate-200 bg-[#FAF8F5] p-4">
                                                <p className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-600">
                                                    <ShieldCheck className="h-4 w-4 text-emerald-600" aria-hidden="true" /> Review Summary
                                                </p>
                                                <dl className="grid grid-cols-1 gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
                                                    <div><dt className="text-[11px] text-slate-500">Selected Course</dt><dd className="font-semibold text-slate-900">{form.stream} &mdash; {form.class_grade}</dd></div>
                                                    <div><dt className="text-[11px] text-slate-500">Institution</dt><dd className="font-semibold text-slate-900">{schoolName}</dd></div>
                                                    <div><dt className="text-[11px] text-slate-500">Applicant</dt><dd className="font-semibold text-slate-900">{form.name}</dd></div>
                                                    <div><dt className="text-[11px] text-slate-500">Contact</dt><dd className="font-semibold text-slate-900">{form.contact_phone}</dd></div>
                                                </dl>
                                            </div>
                                        </div>
                                    )}

                                    {submitError && (
                                        <p role="alert" className="mt-5 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-sm font-semibold text-rose-700">
                                            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                                            {submitError}
                                        </p>
                                    )}
                                </div>

                                {/* Footer */}
                                <div className="flex items-center justify-between gap-3 border-t border-slate-200 bg-white px-4 py-3.5 sm:px-6">
                                    {step > 1 ? (
                                        <button
                                            type="button"
                                            onClick={goBack}
                                            className="inline-flex min-h-[48px] items-center gap-2 rounded-full border border-slate-300 bg-white px-5 text-sm font-bold text-slate-800 hover:bg-slate-50"
                                        >
                                            <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Back
                                        </button>
                                    ) : (
                                        <span className="hidden text-[11px] text-slate-500 sm:block">Step 1 of 3 &bull; takes about 3 minutes</span>
                                    )}

                                    {step < 3 ? (
                                        <button
                                            type="submit"
                                            className="site-primary-bg ml-auto inline-flex min-h-[48px] items-center gap-2 rounded-full px-6 text-sm font-bold shadow-sm"
                                        >
                                            Continue <ArrowRight className="h-4 w-4" aria-hidden="true" />
                                        </button>
                                    ) : (
                                        <button
                                            type="submit"
                                            disabled={submitting}
                                            className="site-primary-bg ml-auto inline-flex min-h-[48px] items-center gap-2 rounded-full px-6 text-sm font-bold shadow-sm disabled:opacity-60"
                                        >
                                            {submitting ? (<><Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> Submitting&hellip;</>) : (<>Submit Application <ArrowRight className="h-4 w-4" aria-hidden="true" /></>)}
                                        </button>
                                    )}
                                </div>
                            </form>
                        )}
                    </motion.div>
                </motion.div>
            )}
        </AnimatePresence>
    );
}
