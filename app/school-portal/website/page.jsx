"use client";
import React, { useState, useEffect } from 'react';
import { resolveCourseConceptImage } from '../../site/[slug]/courseHelpers';

const API_BASE = 'https://cfac.in/api';

const COLOR_PRESETS = [
    { name: 'Royal Navy', hex: '#1e3a8a' },
    { name: 'Emerald', hex: '#047857' },
    { name: 'Crimson Studio', hex: '#be123c' },
    { name: 'Indigo', hex: '#4338ca' },
    { name: 'Amber Craft', hex: '#b45309' },
    { name: 'Slate Dark', hex: '#0f172a' }
];

const DEFAULT_TOGGLES = {
    show_courses: true,
    show_fee_policy: true,
    show_principal: true,
    show_achievements: true,
    show_gallery: true,
    show_hall_of_fame: true,
    show_apply: true,
    show_fee_portal: true
};

const resolvePreviewUrl = (url) => {
    if (!url) return '';
    if (url.startsWith('http://') || url.startsWith('https://')) return url;
    if (url.startsWith('/uploads/')) return `${API_BASE}${url}`;
    return url;
};

export default function SchoolWebsiteEditor() {
    const [school, setSchool] = useState(null);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [uploadingKey, setUploadingKey] = useState('');
    const [statusMessage, setStatusMessage] = useState({ type: '', text: '' });
    const [copiedKey, setCopiedKey] = useState('');

    const [savedSlug, setSavedSlug] = useState('');
    const [slugStatus, setSlugStatus] = useState({ checked: false, available: true, reason: '' });
    const [checkingSlug, setCheckingSlug] = useState(false);

    const [form, setForm] = useState({
        slug: '',
        is_published: true,
        template_style: 'classic',
        primary_color: '#1e3a8a',
        tagline: '',
        about_text: '',
        banner_url: '',
        gallery_images: [],
        course_details: {},
        principal_photo_url: '',
        principal_quote: '',
        principal_bio: '',
        achievements: [],
        timings: '',
        fee_summary: '',
        social_links: { whatsapp: '', instagram: '', facebook: '', youtube: '', map_url: '' },
        section_toggles: { ...DEFAULT_TOGGLES },
        custom_refund_policy: '',
        custom_terms: ''
    });

    useEffect(() => {
        const stored = localStorage.getItem('cfac_school_admin');
        if (!stored) {
            window.location.href = '/school-portal/login';
            return;
        }
        try {
            const parsed = JSON.parse(stored);
            loadWebsiteConfig(parsed.code);
        } catch (e) {
            window.location.href = '/school-portal/login';
        }
    }, []);

    const loadWebsiteConfig = async (code) => {
        setLoading(true);
        try {
            const res = await fetch(`${API_BASE}/schools/${encodeURIComponent(code)}/website`);
            if (!res.ok) throw new Error('Unable to load website settings.');
            const data = await res.json();
            setSchool(data.school);
            const w = data.website || {};
            setSavedSlug(w.slug || '');
            setForm({
                slug: w.slug || '',
                is_published: w.is_published !== false,
                template_style: w.template_style || 'classic',
                primary_color: w.primary_color || '#1e3a8a',
                tagline: w.tagline || '',
                about_text: w.about_text || '',
                banner_url: w.banner_url || '',
                gallery_images: Array.isArray(w.gallery_images) ? w.gallery_images : [],
                course_details: (w.course_details && typeof w.course_details === 'object' && !Array.isArray(w.course_details)) ? w.course_details : {},
                principal_photo_url: w.principal_photo_url || '',
                principal_quote: w.principal_quote || '',
                principal_bio: w.principal_bio || '',
                achievements: Array.isArray(w.achievements) ? w.achievements : [],
                timings: w.timings || '',
                fee_summary: w.fee_summary || '',
                social_links: { whatsapp: '', instagram: '', facebook: '', youtube: '', map_url: '', ...(w.social_links || {}) },
                section_toggles: { ...DEFAULT_TOGGLES, ...(w.section_toggles || {}) },
                custom_refund_policy: w.custom_refund_policy || '',
                custom_terms: w.custom_terms || ''
            });
            setSlugStatus({ checked: true, available: true, reason: '' });
        } catch (err) {
            setStatusMessage({ type: 'error', text: err.message || 'Failed to load website editor.' });
        } finally {
            setLoading(false);
        }
    };

    const handleSlugInput = (val) => {
        const normalized = val.toLowerCase().replace(/[^a-z0-9-]/g, '-').replace(/--+/g, '-');
        setForm(prev => ({ ...prev, slug: normalized }));
        setSlugStatus({ checked: false, available: true, reason: '' });
    };

    const verifySlugAvailability = async () => {
        if (!school?.code || !form.slug) return;
        setCheckingSlug(true);
        try {
            const res = await fetch(`${API_BASE}/public/check-slug/${encodeURIComponent(form.slug)}?exclude_code=${encodeURIComponent(school.code)}`);
            const data = await res.json();
            setForm(prev => ({ ...prev, slug: data.normalized || prev.slug }));
            setSlugStatus({ checked: true, available: !!data.available, reason: data.reason || '' });
        } catch (err) {
            setSlugStatus({ checked: true, available: false, reason: 'Could not verify availability.' });
        } finally {
            setCheckingSlug(false);
        }
    };

    const uploadSchoolAsset = async (file) => {
        const uploadData = new FormData();
        uploadData.append('school_file', file);
        const res = await fetch(`${API_BASE}/upload/school`, { method: 'POST', body: uploadData });
        if (!res.ok) throw new Error('File upload failed.');
        const data = await res.json();
        return data.url || data.photo_url || data.filePath;
    };

    const runUpload = async (key, file, onSuccess) => {
        if (!file) return;
        setUploadingKey(key);
        try {
            const url = await uploadSchoolAsset(file);
            if (url) {
                onSuccess(url);
                setStatusMessage({ type: 'success', text: 'Image uploaded! Click Save Website Changes to publish.' });
            }
        } catch (err) {
            setStatusMessage({ type: 'error', text: err.message });
        } finally {
            setUploadingKey('');
        }
    };

    const updateCourseDetail = (courseKey, field, value) => {
        setForm(prev => ({
            ...prev,
            course_details: {
                ...(prev.course_details || {}),
                [courseKey]: {
                    ...(prev.course_details?.[courseKey] || {}),
                    [field]: value
                }
            }
        }));
    };

    const addAchievement = () => {
        setForm(prev => ({
            ...prev,
            achievements: [
                ...(prev.achievements || []),
                { id: `ach-${Date.now()}`, title: '', year: '', subtitle: '', description: '', image_url: '' }
            ],
            section_toggles: { ...prev.section_toggles, show_achievements: true }
        }));
    };

    const updateAchievement = (idx, field, value) => {
        setForm(prev => {
            const next = [...(prev.achievements || [])];
            next[idx] = { ...next[idx], [field]: value };
            return { ...prev, achievements: next };
        });
    };

    const removeAchievement = (idx) => {
        setForm(prev => ({
            ...prev,
            achievements: (prev.achievements || []).filter((_, i) => i !== idx)
        }));
    };

    const removeGalleryImage = (index) => {
        setForm(prev => ({
            ...prev,
            gallery_images: prev.gallery_images.filter((_, i) => i !== index)
        }));
    };

    const handleSave = async (e) => {
        e.preventDefault();
        if (!school?.code) return;
        setSaving(true);
        setStatusMessage({ type: '', text: '' });

        try {
            const res = await fetch(`${API_BASE}/schools/${encodeURIComponent(school.code)}/website`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(form)
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || 'Failed to save website settings.');
            setSavedSlug(data.slug);
            setForm(prev => ({ ...prev, slug: data.slug }));
            setSlugStatus({ checked: true, available: true, reason: '' });
            setStatusMessage({ type: 'success', text: `Saved! Your official website is live at ${data.website_url}` });
        } catch (err) {
            setStatusMessage({ type: 'error', text: err.message });
        } finally {
            setSaving(false);
        }
    };

    const copyText = (key, text) => {
        navigator.clipboard?.writeText(text);
        setCopiedKey(key);
        setTimeout(() => setCopiedKey(''), 2000);
    };

    if (loading) {
        return <div className="flex h-64 items-center justify-center text-slate-400 font-black tracking-widest uppercase animate-pulse text-sm">Loading Website Studio...</div>;
    }

    const liveUrl = `https://${savedSlug || form.slug}.cfac.in`;
    const previewUrl = `/site/${savedSlug || form.slug}`;
    const coursesList = school?.courses || [];

    return (
        <div className="max-w-6xl mx-auto space-y-6 pb-12 animate-fade-in">
            {/* TOP LIVE HEADER */}
            <div className="bg-gradient-to-br from-slate-900 to-slate-800 rounded-3xl p-7 md:p-9 text-white shadow-lg flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                <div>
                    <p className="text-cyan-400 text-xs font-black uppercase tracking-widest mb-1.5">Institutional Digital Presence</p>
                    <h2 className="text-2xl md:text-3xl font-black tracking-tight">My School Website Studio</h2>
                    <p className="text-slate-300 text-sm mt-1.5 max-w-2xl">
                        Customize your public institutional website, principal desk, course cards, achievements, and fee policy.
                    </p>
                    <div className="mt-4 inline-flex flex-wrap items-center gap-2 bg-white/10 border border-white/15 rounded-xl px-4 py-2">
                        <span className={`w-2 h-2 rounded-full ${form.is_published ? 'bg-emerald-400' : 'bg-amber-400'}`} />
                        <span className="font-mono text-sm font-bold text-cyan-200">{liveUrl}</span>
                    </div>
                </div>

                <div className="flex flex-wrap gap-3 shrink-0">
                    <button
                        type="button"
                        onClick={() => copyText('main', liveUrl)}
                        className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-sm font-bold border border-white/15 transition-colors"
                    >
                        {copiedKey === 'main' ? 'Copied Link!' : 'Copy URL'}
                    </button>
                    <a
                        href={previewUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-sm font-bold border border-white/15 transition-colors"
                    >
                        Portal Preview
                    </a>
                    <a
                        href={liveUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="px-5 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-sm font-black shadow-md transition-colors"
                    >
                        Open Live Website &nearr;
                    </a>
                </div>
            </div>

            {statusMessage.text && (
                <div className={`p-4 rounded-2xl border font-bold text-sm ${statusMessage.type === 'error' ? 'bg-rose-50 border-rose-200 text-rose-700' : 'bg-emerald-50 border-emerald-200 text-emerald-800'}`}>
                    {statusMessage.text}
                </div>
            )}

            <form onSubmit={handleSave} className="space-y-6">
                {/* 1. SUBDOMAIN & VISIBILITY */}
                <div className="bg-white p-6 md:p-8 rounded-3xl border border-slate-200 space-y-5">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
                        <div>
                            <h3 className="text-lg font-black text-slate-900">1. Website Address & Visibility</h3>
                            <p className="text-xs text-slate-500 mt-0.5">Customize your subdomain address. Previous URLs redirect automatically.</p>
                        </div>
                        <label className="inline-flex items-center gap-3 cursor-pointer bg-slate-50 px-4 py-2 rounded-xl border border-slate-200">
                            <input
                                type="checkbox"
                                checked={form.is_published}
                                onChange={(e) => setForm(prev => ({ ...prev, is_published: e.target.checked }))}
                                className="w-4 h-4 accent-blue-600"
                            />
                            <span className="text-sm font-bold text-slate-800">{form.is_published ? 'Website Published (Live)' : 'Hidden (Draft)'}</span>
                        </label>
                    </div>

                    <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center">
                        <div className="flex-1 flex items-center bg-slate-50 border border-slate-200 rounded-xl overflow-hidden">
                            <span className="px-3.5 py-3 text-xs font-bold text-slate-400 bg-slate-100 border-r border-slate-200">https://</span>
                            <input
                                type="text"
                                value={form.slug}
                                onChange={(e) => handleSlugInput(e.target.value)}
                                placeholder="your-school-name"
                                className="flex-1 px-3 py-3 text-sm font-mono font-bold text-slate-900 outline-none !bg-transparent !border-0 !rounded-none"
                            />
                            <span className="px-3.5 py-3 text-xs font-bold text-slate-500 bg-slate-100 border-l border-slate-200">.cfac.in</span>
                        </div>
                        <button
                            type="button"
                            onClick={verifySlugAvailability}
                            disabled={checkingSlug || !form.slug}
                            className="px-5 py-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-bold disabled:opacity-50"
                        >
                            {checkingSlug ? 'Checking...' : 'Check Availability'}
                        </button>
                    </div>

                    {slugStatus.checked && (
                        <p className={`text-xs font-bold ${slugStatus.available ? 'text-emerald-600' : 'text-rose-600'}`}>
                            {slugStatus.available
                                ? `✓ https://${form.slug}.cfac.in is available and ready.`
                                : `✕ ${slugStatus.reason}`}
                        </p>
                    )}

                    {/* INDEPENDENT SECTION TOGGLES */}
                    <div className="pt-2">
                        <p className="text-xs font-black uppercase tracking-wider text-slate-500 mb-3">Website Sections (Turn On / Off Separately)</p>
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                            {[
                                { key: 'show_principal', label: 'Principal Section' },
                                { key: 'show_courses', label: 'Course Info & Cards' },
                                { key: 'show_fee_policy', label: 'Fee Policy & Structure' },
                                { key: 'show_achievements', label: 'Achievements Section' },
                                { key: 'show_gallery', label: 'Campus Photo Gallery' },
                                { key: 'show_hall_of_fame', label: 'Student Hall of Fame' },
                                { key: 'show_apply', label: 'Apply Online Button' },
                                { key: 'show_fee_portal', label: 'Student Login Button' }
                            ].map(item => (
                                <label key={item.key} className="flex items-center gap-2.5 p-3 rounded-xl bg-slate-50 border border-slate-200 cursor-pointer text-xs font-bold text-slate-800">
                                    <input
                                        type="checkbox"
                                        checked={form.section_toggles[item.key] !== false}
                                        onChange={(e) => setForm(prev => ({
                                            ...prev,
                                            section_toggles: { ...prev.section_toggles, [item.key]: e.target.checked }
                                        }))}
                                        className="w-4 h-4 accent-blue-600"
                                    />
                                    <span>{item.label}</span>
                                </label>
                            ))}
                        </div>
                    </div>
                </div>

                {/* 2. BRANDING, THEME & HERO */}
                <div className="bg-white p-6 md:p-8 rounded-3xl border border-slate-200 space-y-5">
                    <h3 className="text-lg font-black text-slate-900">2. Theme, Color, Hero & About Us</h3>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                            <label className="block text-xs font-black uppercase tracking-wider text-slate-500 mb-2">Template Style</label>
                            <div className="grid grid-cols-3 gap-2.5">
                                {[
                                    { id: 'classic', label: 'Classic' },
                                    { id: 'studio', label: 'Art Studio' },
                                    { id: 'modern', label: 'Modern' }
                                ].map(t => (
                                    <button
                                        key={t.id}
                                        type="button"
                                        onClick={() => setForm(prev => ({ ...prev, template_style: t.id }))}
                                        className={`py-2.5 px-3 rounded-xl border text-xs font-black transition-all ${form.template_style === t.id ? 'bg-slate-900 text-white border-slate-900' : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'}`}
                                    >
                                        {t.label}
                                    </button>
                                ))}
                            </div>
                        </div>

                        <div>
                            <label className="block text-xs font-black uppercase tracking-wider text-slate-500 mb-2">Brand Accent Color</label>
                            <div className="flex flex-wrap items-center gap-2.5">
                                {COLOR_PRESETS.map(c => (
                                    <button
                                        key={c.hex}
                                        type="button"
                                        title={c.name}
                                        onClick={() => setForm(prev => ({ ...prev, primary_color: c.hex }))}
                                        className={`w-8 h-8 rounded-full border-2 transition-transform ${form.primary_color === c.hex ? 'scale-110 border-slate-900 ring-2 ring-slate-300' : 'border-white shadow'}`}
                                        style={{ backgroundColor: c.hex }}
                                    />
                                ))}
                                <input
                                    type="color"
                                    value={form.primary_color}
                                    onChange={(e) => setForm(prev => ({ ...prev, primary_color: e.target.value }))}
                                    className="w-9 h-9 rounded-lg cursor-pointer border border-slate-200"
                                />
                            </div>
                        </div>
                    </div>

                    <div>
                        <label className="block text-xs font-black uppercase tracking-wider text-slate-500 mb-2">Hero Banner Image</label>
                        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
                            {form.banner_url && (
                                <img
                                    src={resolvePreviewUrl(form.banner_url)}
                                    alt="Banner Preview"
                                    className="w-44 h-24 object-cover rounded-xl border border-slate-200"
                                />
                            )}
                            <div className="flex flex-wrap items-center gap-3">
                                <label className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold cursor-pointer border border-slate-200">
                                    {uploadingKey === 'banner' ? 'Uploading...' : (form.banner_url ? 'Change Banner' : 'Upload Banner Photo')}
                                    <input
                                        type="file"
                                        accept="image/*"
                                        onChange={(e) => runUpload('banner', e.target.files?.[0], (url) => setForm(p => ({ ...p, banner_url: url })))}
                                        className="hidden"
                                        disabled={uploadingKey === 'banner'}
                                    />
                                </label>
                                {form.banner_url && (
                                    <button
                                        type="button"
                                        onClick={() => setForm(prev => ({ ...prev, banner_url: '' }))}
                                        className="px-3 py-2 rounded-xl text-xs font-bold text-rose-600 bg-rose-50 hover:bg-rose-100"
                                    >
                                        Remove Banner
                                    </button>
                                )}
                            </div>
                        </div>
                    </div>

                    <div>
                        <label className="block text-xs font-black uppercase tracking-wider text-slate-500 mb-1.5">Tagline (Hero Subtitle)</label>
                        <input
                            type="text"
                            value={form.tagline}
                            onChange={(e) => setForm(prev => ({ ...prev, tagline: e.target.value }))}
                            placeholder="e.g., Nurturing Young Artists & Classical Talent Since 2018"
                            className="w-full p-3"
                        />
                    </div>

                    <div>
                        <label className="block text-xs font-black uppercase tracking-wider text-slate-500 mb-1.5">About Your Institution</label>
                        <textarea
                            rows={4}
                            value={form.about_text}
                            onChange={(e) => setForm(prev => ({ ...prev, about_text: e.target.value }))}
                            placeholder="Write about your teaching philosophy, faculty, achievements, and programs..."
                            className="w-full p-3"
                        />
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                        <div>
                            <label className="block text-xs font-black uppercase tracking-wider text-slate-500 mb-1.5">Class Days & Timings</label>
                            <input
                                type="text"
                                value={form.timings}
                                onChange={(e) => setForm(prev => ({ ...prev, timings: e.target.value }))}
                                placeholder="e.g., Tue–Sun, 4:00 PM – 7:30 PM"
                                className="w-full p-3"
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-black uppercase tracking-wider text-slate-500 mb-1.5">WhatsApp Inquiry Number</label>
                            <input
                                type="text"
                                value={form.social_links.whatsapp}
                                onChange={(e) => setForm(prev => ({ ...prev, social_links: { ...prev.social_links, whatsapp: e.target.value } }))}
                                placeholder="e.g., 9876543210"
                                className="w-full p-3"
                            />
                        </div>
                    </div>
                </div>

                {/* 3. PRINCIPAL'S DESK (PHOTO UPLOAD, QUOTE & DESCRIPTION) */}
                <div className="bg-white p-6 md:p-8 rounded-3xl border border-slate-200 space-y-5">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-4">
                        <div>
                            <h3 className="text-lg font-black text-slate-900">3. Principal&apos;s Profile, Quote & Photo</h3>
                            <p className="text-xs text-slate-500">Shown in the dedicated Principal&apos;s Desk section on your website ({school?.principal_name || 'Principal'}).</p>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
                        <div className="md:col-span-4 space-y-3">
                            <label className="block text-xs font-black uppercase tracking-wider text-slate-500">Principal Photo</label>
                            <div className="w-40 h-48 rounded-2xl border border-slate-200 bg-slate-50 overflow-hidden flex items-center justify-center">
                                {form.principal_photo_url ? (
                                    <img
                                        src={resolvePreviewUrl(form.principal_photo_url)}
                                        alt="Principal Preview"
                                        className="w-full h-full object-cover"
                                    />
                                ) : (
                                    <span className="text-xs font-bold text-slate-400 text-center px-4">No Photo Uploaded</span>
                                )}
                            </div>
                            <div className="flex flex-wrap gap-2">
                                <label className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold cursor-pointer">
                                    {uploadingKey === 'principal' ? 'Uploading...' : (form.principal_photo_url ? 'Change Photo' : 'Upload Photo')}
                                    <input
                                        type="file"
                                        accept="image/*"
                                        onChange={(e) => runUpload('principal', e.target.files?.[0], (url) => setForm(p => ({ ...p, principal_photo_url: url })))}
                                        className="hidden"
                                        disabled={uploadingKey === 'principal'}
                                    />
                                </label>
                                {form.principal_photo_url && (
                                    <button
                                        type="button"
                                        onClick={() => setForm(prev => ({ ...prev, principal_photo_url: '' }))}
                                        className="px-3 py-2 rounded-xl bg-rose-50 text-rose-600 text-xs font-bold"
                                    >
                                        Remove
                                    </button>
                                )}
                            </div>
                        </div>

                        <div className="md:col-span-8 space-y-4">
                            <div>
                                <label className="block text-xs font-black uppercase tracking-wider text-slate-500 mb-1.5">Principal&apos;s Quote</label>
                                <textarea
                                    rows={3}
                                    value={form.principal_quote}
                                    onChange={(e) => setForm(prev => ({ ...prev, principal_quote: e.target.value }))}
                                    placeholder="e.g., Every child carries an artist within; our role is to nurture discipline, curiosity, and joy."
                                    className="w-full p-3"
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-black uppercase tracking-wider text-slate-500 mb-1.5">About the Principal (Bio / Description)</label>
                                <textarea
                                    rows={4}
                                    value={form.principal_bio}
                                    onChange={(e) => setForm(prev => ({ ...prev, principal_bio: e.target.value }))}
                                    placeholder="Write about the principal's qualifications, years of teaching experience, awards, and vision..."
                                    className="w-full p-3"
                                />
                            </div>
                        </div>
                    </div>
                </div>

                {/* 4. PER-COURSE PICTURE & DESCRIPTION CUSTOMIZER */}
                <div className="bg-white p-6 md:p-8 rounded-3xl border border-slate-200 space-y-5">
                    <div>
                        <h3 className="text-lg font-black text-slate-900">4. Courses — Custom Picture & Description per Course</h3>
                        <p className="text-xs text-slate-500 mt-0.5">
                            Each course below appears as its own visual card on your website. Upload a picture and customize the description for each course (or leave blank to use automatic discipline defaults).
                        </p>
                    </div>

                    {coursesList.length === 0 ? (
                        <p className="text-sm text-slate-400 italic py-3">No courses are currently assigned to your school profile.</p>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                            {coursesList.map((courseKey, idx) => {
                                const detail = form.course_details?.[courseKey] || {};
                                const uploadId = `course-${idx}`;
                                const effectivePreview = detail.image_url ? resolvePreviewUrl(detail.image_url) : resolveCourseConceptImage(courseKey);
                                return (
                                    <div key={courseKey} className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
                                        <div className="flex items-start justify-between gap-3">
                                            <div>
                                                <p className="text-[10px] font-black uppercase tracking-widest text-blue-600">
                                                    {detail.image_url ? 'Custom Course Photo' : 'Shared CFAC Course Art'}
                                                </p>
                                                <h4 className="font-black text-slate-900 text-sm">{courseKey}</h4>
                                            </div>
                                            <img
                                                src={effectivePreview}
                                                alt={courseKey}
                                                className="w-20 h-14 rounded-lg object-cover border border-slate-200 shrink-0"
                                            />
                                        </div>

                                        <div className="flex flex-wrap items-center gap-2">
                                            <label className="px-3 py-1.5 rounded-lg bg-white hover:bg-slate-100 border border-slate-200 text-xs font-bold text-slate-800 cursor-pointer">
                                                {uploadingKey === uploadId ? 'Uploading...' : (detail.image_url ? 'Change Custom Picture' : 'Override with Custom Picture')}
                                                <input
                                                    type="file"
                                                    accept="image/*"
                                                    onChange={(e) => runUpload(uploadId, e.target.files?.[0], (url) => updateCourseDetail(courseKey, 'image_url', url))}
                                                    className="hidden"
                                                    disabled={uploadingKey === uploadId}
                                                />
                                            </label>
                                            {detail.image_url && (
                                                <button
                                                    type="button"
                                                    onClick={() => updateCourseDetail(courseKey, 'image_url', '')}
                                                    className="px-2.5 py-1.5 rounded-lg bg-rose-50 text-rose-600 text-xs font-bold"
                                                >
                                                    Reset to Shared Art
                                                </button>
                                            )}
                                        </div>

                                        <div className="grid grid-cols-2 gap-2.5">
                                            <input
                                                type="text"
                                                value={detail.title || ''}
                                                onChange={(e) => updateCourseDetail(courseKey, 'title', e.target.value)}
                                                placeholder="Display Title (optional)"
                                                className="w-full p-2.5 text-xs"
                                            />
                                            <input
                                                type="text"
                                                value={detail.duration || ''}
                                                onChange={(e) => updateCourseDetail(courseKey, 'duration', e.target.value)}
                                                placeholder="Duration (defaults from syllabus)"
                                                className="w-full p-2.5 text-xs"
                                            />
                                        </div>

                                        <textarea
                                            rows={2}
                                            value={detail.description || ''}
                                            onChange={(e) => updateCourseDetail(courseKey, 'description', e.target.value)}
                                            placeholder="Leave blank to pull official syllabus description automatically..."
                                            className="w-full p-2.5 text-xs"
                                        />
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>

                {/* 5. ACHIEVEMENTS BUILDER (OPTIONAL SECTION) */}
                <div className="bg-white p-6 md:p-8 rounded-3xl border border-slate-200 space-y-5">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
                        <div>
                            <h3 className="text-lg font-black text-slate-900">5. Achievements & Awards (Optional)</h3>
                            <p className="text-xs text-slate-500">Add awards, state/national exhibitions, or milestones. Hide anytime using the Achievements toggle above.</p>
                        </div>
                        <button
                            type="button"
                            onClick={addAchievement}
                            className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-black shrink-0"
                        >
                            + Add Achievement
                        </button>
                    </div>

                    {form.achievements.length === 0 ? (
                        <p className="text-sm text-slate-400 italic py-3">No achievements added yet. The Achievements section stays hidden until you add one.</p>
                    ) : (
                        <div className="space-y-4">
                            {form.achievements.map((ach, idx) => {
                                const achUploadId = `ach-${idx}`;
                                return (
                                    <div key={ach.id || idx} className="rounded-2xl border border-slate-200 bg-slate-50 p-4 space-y-3">
                                        <div className="flex items-center justify-between gap-3">
                                            <span className="text-xs font-black uppercase tracking-wider text-slate-500">Achievement #{idx + 1}</span>
                                            <button
                                                type="button"
                                                onClick={() => removeAchievement(idx)}
                                                className="px-3 py-1 rounded-lg bg-rose-50 text-rose-600 text-xs font-bold hover:bg-rose-100"
                                            >
                                                Delete
                                            </button>
                                        </div>

                                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                            <input
                                                type="text"
                                                value={ach.title || ''}
                                                onChange={(e) => updateAchievement(idx, 'title', e.target.value)}
                                                placeholder="Award / Milestone Title *"
                                                className="w-full p-2.5 text-sm sm:col-span-2"
                                            />
                                            <input
                                                type="text"
                                                value={ach.year || ''}
                                                onChange={(e) => updateAchievement(idx, 'year', e.target.value)}
                                                placeholder="Year (e.g. 2026)"
                                                className="w-full p-2.5 text-sm"
                                            />
                                        </div>

                                        <input
                                            type="text"
                                            value={ach.subtitle || ''}
                                            onChange={(e) => updateAchievement(idx, 'subtitle', e.target.value)}
                                            placeholder="Subtitle / Category (e.g. National Art Exhibition Gold)"
                                            className="w-full p-2.5 text-sm"
                                        />

                                        <textarea
                                            rows={2}
                                            value={ach.description || ''}
                                            onChange={(e) => updateAchievement(idx, 'description', e.target.value)}
                                            placeholder="Brief description of the achievement..."
                                            className="w-full p-2.5 text-sm"
                                        />

                                        <div className="flex flex-wrap items-center gap-3">
                                            {ach.image_url && (
                                                <img
                                                    src={resolvePreviewUrl(ach.image_url)}
                                                    alt="Achievement"
                                                    className="w-20 h-14 object-cover rounded-lg border border-slate-200"
                                                />
                                            )}
                                            <label className="px-3.5 py-2 rounded-xl bg-white hover:bg-slate-100 border border-slate-200 text-xs font-bold text-slate-800 cursor-pointer">
                                                {uploadingKey === achUploadId ? 'Uploading...' : (ach.image_url ? 'Change Photo' : 'Upload Photo (Optional)')}
                                                <input
                                                    type="file"
                                                    accept="image/*"
                                                    onChange={(e) => runUpload(achUploadId, e.target.files?.[0], (url) => updateAchievement(idx, 'image_url', url))}
                                                    className="hidden"
                                                    disabled={uploadingKey === achUploadId}
                                                />
                                            </label>
                                            {ach.image_url && (
                                                <button
                                                    type="button"
                                                    onClick={() => updateAchievement(idx, 'image_url', '')}
                                                    className="px-2.5 py-1.5 rounded-lg bg-rose-50 text-rose-600 text-xs font-bold"
                                                >
                                                    Remove Photo
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>

                {/* 6. FEE POLICY & CAMPUS GALLERY */}
                <div className="bg-white p-6 md:p-8 rounded-3xl border border-slate-200 space-y-5">
                    <h3 className="text-lg font-black text-slate-900">6. Fee Policy & Campus Gallery</h3>

                    <div>
                        <label className="block text-xs font-black uppercase tracking-wider text-slate-500 mb-1.5">
                            Fee Policy & Admission Fee Note (Controlled by &quot;Fee Policy &amp; Structure&quot; toggle)
                        </label>
                        <textarea
                            rows={3}
                            value={form.fee_summary}
                            onChange={(e) => setForm(prev => ({ ...prev, fee_summary: e.target.value }))}
                            placeholder="e.g., Monthly tuition starts from ₹500–₹1,200 depending on course level. Annual admission & exam registration fees are billed via official CFAC invoices."
                            className="w-full p-3"
                        />
                    </div>

                    <div className="pt-2 space-y-3">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                            <div>
                                <p className="text-xs font-black uppercase tracking-wider text-slate-500">Campus & Event Photos (Up to 12)</p>
                            </div>
                            <label className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-black cursor-pointer inline-block text-center">
                                {uploadingKey === 'gallery' ? 'Uploading...' : '+ Add Gallery Photo'}
                                <input
                                    type="file"
                                    accept="image/*"
                                    onChange={(e) => {
                                        if (form.gallery_images.length >= 12) {
                                            setStatusMessage({ type: 'error', text: 'Maximum 12 gallery photos allowed.' });
                                            return;
                                        }
                                        runUpload('gallery', e.target.files?.[0], (url) =>
                                            setForm(p => ({ ...p, gallery_images: [...p.gallery_images, url] }))
                                        );
                                    }}
                                    className="hidden"
                                    disabled={uploadingKey === 'gallery'}
                                />
                            </label>
                        </div>

                        {form.gallery_images.length === 0 ? (
                            <p className="text-sm text-slate-400 italic py-2">No custom gallery photos uploaded yet.</p>
                        ) : (
                            <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-3">
                                {form.gallery_images.map((imgUrl, idx) => (
                                    <div key={idx} className="relative group rounded-xl overflow-hidden border border-slate-200 aspect-square bg-slate-100">
                                        <img src={resolvePreviewUrl(imgUrl)} alt="School gallery" className="w-full h-full object-cover" />
                                        <button
                                            type="button"
                                            onClick={() => removeGalleryImage(idx)}
                                            className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-rose-600 text-white text-xs font-black shadow"
                                        >
                                            &times;
                                        </button>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>

                {/* 7. SOCIAL LINKS & LEGAL POLICY OVERRIDES */}
                <div className="bg-white p-6 md:p-8 rounded-3xl border border-slate-200 space-y-5">
                    <h3 className="text-lg font-black text-slate-900">7. Social Links & Policy Overrides</h3>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <label className="block text-xs font-black uppercase tracking-wider text-slate-500 mb-1.5">Google Maps Link</label>
                            <input
                                type="text"
                                value={form.social_links.map_url}
                                onChange={(e) => setForm(prev => ({ ...prev, social_links: { ...prev.social_links, map_url: e.target.value } }))}
                                placeholder="https://maps.google.com/..."
                                className="w-full p-3"
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-black uppercase tracking-wider text-slate-500 mb-1.5">Instagram URL</label>
                            <input
                                type="text"
                                value={form.social_links.instagram}
                                onChange={(e) => setForm(prev => ({ ...prev, social_links: { ...prev.social_links, instagram: e.target.value } }))}
                                placeholder="https://instagram.com/..."
                                className="w-full p-3"
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-black uppercase tracking-wider text-slate-500 mb-1.5">Facebook URL</label>
                            <input
                                type="text"
                                value={form.social_links.facebook}
                                onChange={(e) => setForm(prev => ({ ...prev, social_links: { ...prev.social_links, facebook: e.target.value } }))}
                                placeholder="https://facebook.com/..."
                                className="w-full p-3"
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-black uppercase tracking-wider text-slate-500 mb-1.5">YouTube URL</label>
                            <input
                                type="text"
                                value={form.social_links.youtube}
                                onChange={(e) => setForm(prev => ({ ...prev, social_links: { ...prev.social_links, youtube: e.target.value } }))}
                                placeholder="https://youtube.com/..."
                                className="w-full p-3"
                            />
                        </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                        <div>
                            <label className="block text-xs font-black uppercase tracking-wider text-slate-500 mb-1.5">
                                Custom Cancellation & Refund Policy (Optional)
                            </label>
                            <textarea
                                rows={3}
                                value={form.custom_refund_policy}
                                onChange={(e) => setForm(prev => ({ ...prev, custom_refund_policy: e.target.value }))}
                                placeholder="Leave blank for automatic Razorpay-ready policy..."
                                className="w-full p-3"
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-black uppercase tracking-wider text-slate-500 mb-1.5">
                                Custom Terms & Conditions (Optional)
                            </label>
                            <textarea
                                rows={3}
                                value={form.custom_terms}
                                onChange={(e) => setForm(prev => ({ ...prev, custom_terms: e.target.value }))}
                                placeholder="Leave blank for automatic Razorpay-ready terms..."
                                className="w-full p-3"
                            />
                        </div>
                    </div>
                </div>

                {/* SAVE BUTTON */}
                <div className="flex justify-end">
                    <button
                        type="submit"
                        disabled={saving}
                        className="px-8 py-4 rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-black text-base shadow-lg disabled:opacity-50"
                    >
                        {saving ? 'Saving Website...' : 'Save Website Changes'}
                    </button>
                </div>
            </form>
        </div>
    );
}
