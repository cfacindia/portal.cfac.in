"use client";
import React, { useState, useEffect, useRef, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
    Monitor, Smartphone, Columns2, SlidersHorizontal,
    Copy, Check, ExternalLink, Upload, Trash2, Plus,
    Globe, Palette, User, BookOpen, Award, Image as ImageIcon,
    Share2, Save, Eye, EyeOff, RefreshCw, CheckCircle2, AlertCircle
} from 'lucide-react';
import SiteLanding from '../../site/[slug]/SiteLanding';
import {
    CURATED_IMAGE_LIBRARY,
    CURATED_STUDIO_IMAGES
} from '../../site/[slug]/courseHelpers';

const API_BASE = 'https://cfac.in/api';

const COLOR_PRESETS = [
    { name: 'Deep Lapis', hex: '#1e3a8a' },
    { name: 'Forest Ink', hex: '#14532d' },
    { name: 'Terracotta', hex: '#9a3412' },
    { name: 'Royal Indigo', hex: '#3730a3' },
    { name: 'Antique Bronze', hex: '#78350f' },
    { name: 'Obsidian', hex: '#18181b' }
];

const TEMPLATE_OPTIONS = [
    {
        id: 'classic',
        label: 'Archival Classic',
        note: 'Alabaster paper & deep charcoal ink',
        bgSwatch: '#FAF8F4',
        inkSwatch: '#171513'
    },
    {
        id: 'studio',
        label: 'Heritage Atelier',
        note: 'Warm linen canvas & exhibition framing',
        bgSwatch: '#F5EFE6',
        inkSwatch: '#1C1917'
    },
    {
        id: 'modern',
        label: 'Contemporary Gallery',
        note: 'Crisp gallery white & architectural grid',
        bgSwatch: '#FFFFFF',
        inkSwatch: '#0A0A0A'
    }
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

const EDITOR_TABS = [
    { id: 'domain', num: '01', label: 'Domain', icon: Globe, sectionId: 'top' },
    { id: 'theme', num: '02', label: 'Identity', icon: Palette, sectionId: 'about' },
    { id: 'principal', num: '03', label: 'Principal', icon: User, sectionId: 'principal' },
    { id: 'courses', num: '04', label: 'Courses', icon: BookOpen, sectionId: 'courses' },
    { id: 'awards', num: '05', label: 'Awards', icon: Award, sectionId: 'achievements' },
    { id: 'gallery', num: '06', label: 'Fees & Gallery', icon: ImageIcon, sectionId: 'gallery' },
    { id: 'links', num: '07', label: 'Contact & Legal', icon: Share2, sectionId: 'contact' }
];

const resolvePreviewUrl = (url) => {
    if (!url) return '';
    if (url.startsWith('http://') || url.startsWith('https://')) return url;
    if (url.startsWith('/website-assets/') || url.startsWith('/logo')) return url;
    if (url.startsWith('/uploads/')) return `${API_BASE}${url}`;
    return url;
};

export default function SchoolWebsiteEditor() {
    const [school, setSchool] = useState(null);
    const [hallOfFame, setHallOfFame] = useState([]);
    const [feeHighlights, setFeeHighlights] = useState([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [uploadingKey, setUploadingKey] = useState('');
    const [statusMessage, setStatusMessage] = useState({ type: '', text: '' });
    const [copiedKey, setCopiedKey] = useState('');

    // Studio workspace states
    const [viewMode, setViewMode] = useState('split'); // 'split' | 'desktop' | 'mobile' | 'editor'
    const [activeTab, setActiveTab] = useState('theme');
    const previewScrollRef = useRef(null);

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

    const loadWebsiteConfig = async (code, fallbackSchool = null) => {
        try {
            const res = await fetch(`${API_BASE}/schools/${encodeURIComponent(code)}/website`);
            if (!res.ok) throw new Error('Unable to load website settings.');
            const data = await res.json();
            setSchool(data.school || fallbackSchool);
            setHallOfFame(Array.isArray(data.hall_of_fame) ? data.hall_of_fame : []);
            setFeeHighlights(Array.isArray(data.fee_highlights) ? data.fee_highlights : []);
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
            if (fallbackSchool) {
                setSchool(fallbackSchool);
                const fallbackSlug = (fallbackSchool.name || fallbackSchool.code || 'my-school')
                    .toLowerCase()
                    .replace(/[^a-z0-9]+/g, '-')
                    .replace(/^-|-$/g, '');
                setForm(prev => ({ ...prev, slug: prev.slug || fallbackSlug }));
            }
            setStatusMessage({ type: 'error', text: err.message || 'Failed to load website editor.' });
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        const stored = localStorage.getItem('cfac_school_admin');
        if (!stored) {
            window.location.href = '/school-portal/login';
            return;
        }
        try {
            const parsed = JSON.parse(stored);
            loadWebsiteConfig(parsed.code, parsed);
        } catch (e) {
            window.location.href = '/school-portal/login';
        }
    }, []);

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
                setStatusMessage({ type: 'success', text: 'Image uploaded. Click Save & Publish to update your live website.' });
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

    const addCuratedGalleryImage = (imgUrl) => {
        setForm(prev => {
            if (prev.gallery_images.length >= 12) {
                setStatusMessage({ type: 'error', text: 'Maximum 12 gallery photos allowed.' });
                return prev;
            }
            if (prev.gallery_images.includes(imgUrl)) return prev;
            return { ...prev, gallery_images: [...prev.gallery_images, imgUrl] };
        });
    };

    const handleSave = async (e) => {
        if (e) e.preventDefault();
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
            setStatusMessage({ type: 'success', text: `Published! Your website is live at ${data.website_url}` });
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

    const scrollToPreviewSection = (sectionId) => {
        const container = previewScrollRef.current;
        if (!container) return;
        if (!sectionId || sectionId === 'top') {
            container.scrollTo({ top: 0, behavior: 'smooth' });
            return;
        }
        const cleanId = sectionId.includes('#') ? sectionId.split('#').pop() : sectionId;
        const target = container.querySelector(`#${cleanId}`);
        if (target) {
            const containerRect = container.getBoundingClientRect();
            const targetRect = target.getBoundingClientRect();
            const offsetTop = targetRect.top - containerRect.top + container.scrollTop - 68;
            container.scrollTo({ top: Math.max(0, offsetTop), behavior: 'smooth' });
        }
    };

    const handleTabChange = (tab) => {
        setActiveTab(tab.id);
        if (viewMode === 'split') {
            scrollToPreviewSection(tab.sectionId);
        }
    };

    const livePreviewData = useMemo(() => ({
        school: school || {
            name: 'Associated Arts Academy',
            code: 'CFAC-101',
            institution_type: 'Associated Institution',
            city: 'Kolkata',
            state: 'West Bengal',
            courses: []
        },
        website: form,
        hall_of_fame: hallOfFame,
        fee_highlights: feeHighlights
    }), [school, form, hallOfFame, feeHighlights]);

    if (loading) {
        return (
            <div className="min-h-[60vh] flex flex-col items-center justify-center gap-3 text-stone-500">
                <div className="w-12 h-12 rounded-xl bg-white border border-stone-200 p-2 flex items-center justify-center shadow-sm">
                    <img src="/logo.png" alt="CFAC" className="w-full h-full object-contain" />
                </div>
                <p className="text-sm font-semibold tracking-wide text-stone-600">Loading Website Studio...</p>
            </div>
        );
    }

    const activeSlug = savedSlug || form.slug || 'your-school';
    const liveUrl = `https://${activeSlug}.cfac.in`;
    const previewUrl = `/site/${activeSlug}`;
    const coursesList = school?.courses || [];

    const showEditorPane = viewMode === 'split' || viewMode === 'editor';
    const showPreviewPane = viewMode === 'split' || viewMode === 'desktop' || viewMode === 'mobile';

    return (
        <div className="w-full max-w-[1600px] mx-auto pb-10 space-y-5">
            {/* Editorial Fonts for Live Preview Accuracy */}
            <style dangerouslySetInnerHTML={{ __html: `
                @import url('https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500;600&family=Playfair+Display:ital,wght@0,500;0,600;0,700;1,400;1,600&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap');
                .font-site-display { font-family: 'Playfair Display', Georgia, serif !important; }
                .font-site-sans { font-family: 'Plus Jakarta Sans', ui-sans-serif, system-ui, sans-serif !important; }
                .font-site-mono { font-family: 'IBM Plex Mono', ui-monospace, monospace !important; }
            ` }} />

            {/* ============================================================== */}
            {/* STUDIO COMMAND BAR (3-Zone Clean Architecture)                 */}
            {/* ============================================================== */}
            <div className="bg-white rounded-2xl border border-stone-200 px-4 sm:px-6 py-4 flex flex-col xl:flex-row xl:items-center justify-between gap-4">
                {/* Zone 1: Co-Branded Studio Identity & Live Subdomain */}
                <div className="flex items-center gap-3.5 min-w-0">
                    <div className="w-11 h-11 rounded-xl bg-[#FAF8F4] border border-stone-200 p-1.5 flex items-center justify-center shrink-0">
                        <img src="/logo.png" alt="CFAC" className="w-full h-full object-contain" />
                    </div>
                    <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5">
                            <h1 className="font-site-display text-lg sm:text-xl font-semibold text-stone-900 tracking-tight truncate">
                                School Website Studio
                            </h1>
                            <span className="text-xs text-stone-400" aria-hidden="true">·</span>
                            <span className={`text-xs font-medium ${form.is_published ? 'text-emerald-700' : 'text-amber-700'}`}>
                                {form.is_published ? 'Published Live' : 'Draft Mode'}
                            </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-0.5 text-xs">
                            <span className="font-site-mono text-stone-600 truncate max-w-[260px] sm:max-w-none">
                                {liveUrl}
                            </span>
                            <button
                                type="button"
                                onClick={() => copyText('main', liveUrl)}
                                className="inline-flex items-center gap-1 font-medium text-stone-600 hover:text-stone-950 transition-colors whitespace-nowrap"
                            >
                                {copiedKey === 'main' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                                <span>{copiedKey === 'main' ? 'Copied' : 'Copy'}</span>
                            </button>
                            <a
                                href={previewUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1 font-medium text-stone-600 hover:text-stone-950 transition-colors whitespace-nowrap"
                            >
                                <span>Open Route</span>
                                <ExternalLink className="w-3 h-3" />
                            </a>
                        </div>
                    </div>
                </div>

                {/* Zone 2: Interactive Viewport Switcher */}
                <div className="flex items-center gap-1 p-1 bg-stone-100 rounded-xl border border-stone-200/80 self-start xl:self-center overflow-x-auto max-w-full">
                    {[
                        { id: 'split', label: 'Split Studio', icon: Columns2 },
                        { id: 'desktop', label: 'Website View', icon: Monitor },
                        { id: 'mobile', label: 'Mobile View', icon: Smartphone },
                        { id: 'editor', label: 'Editor', icon: SlidersHorizontal }
                    ].map(mode => {
                        const Icon = mode.icon;
                        const active = viewMode === mode.id;
                        return (
                            <button
                                key={mode.id}
                                type="button"
                                onClick={() => setViewMode(mode.id)}
                                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold transition-all whitespace-nowrap shrink-0 ${
                                    active
                                        ? 'bg-white text-stone-950 shadow-sm'
                                        : 'text-stone-600 hover:text-stone-900'
                                }`}
                            >
                                <Icon className="w-3.5 h-3.5" />
                                <span>{mode.label}</span>
                            </button>
                        );
                    })}
                </div>

                {/* Zone 3: Primary Save & Publish Action */}
                <div className="flex items-center gap-2.5 shrink-0">
                    <a
                        href={liveUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="px-3.5 py-2.5 rounded-xl border border-stone-200 bg-white hover:bg-stone-50 text-stone-800 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
                    >
                        <span>Live Site</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                    <button
                        type="button"
                        onClick={handleSave}
                        disabled={saving}
                        className="px-5 py-2.5 rounded-xl text-white text-xs font-semibold inline-flex items-center gap-2 transition-all hover:opacity-92 disabled:opacity-50 whitespace-nowrap shrink-0 shadow-sm"
                        style={{ backgroundColor: form.primary_color || '#1e3a8a' }}
                    >
                        {saving ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                        <span>{saving ? 'Publishing...' : 'Save & Publish'}</span>
                    </button>
                </div>
            </div>

            {/* Status Toast Banner */}
            <AnimatePresence>
                {statusMessage.text && (
                    <motion.div
                        initial={{ opacity: 0, y: -6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -6 }}
                        className={`px-4 py-3 rounded-xl border text-sm font-medium flex items-center justify-between gap-3 ${
                            statusMessage.type === 'error'
                                ? 'bg-rose-50 border-rose-200 text-rose-800'
                                : 'bg-emerald-50 border-emerald-200 text-emerald-900'
                        }`}
                    >
                        <span className="flex items-center gap-2">
                            {statusMessage.type === 'error'
                                ? <AlertCircle className="w-4 h-4 shrink-0" />
                                : <CheckCircle2 className="w-4 h-4 shrink-0" />}
                            <span>{statusMessage.text}</span>
                        </span>
                        <button
                            type="button"
                            onClick={() => setStatusMessage({ type: '', text: '' })}
                            className="text-xs font-semibold opacity-70 hover:opacity-100 whitespace-nowrap"
                        >
                            Dismiss
                        </button>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* ============================================================== */}
            {/* MAIN WORKSPACE: SPLIT STUDIO / FULL WEBSITE / MOBILE VIEW      */}
            {/* ============================================================== */}
            <div className={`grid grid-cols-1 ${viewMode === 'split' ? 'xl:grid-cols-12 gap-6 items-start' : 'gap-6'}`}>
                {/* LEFT PANEL: CURATED TABBED EDITOR */}
                {showEditorPane && (
                    <form
                        onSubmit={handleSave}
                        className={`${viewMode === 'split' ? 'xl:col-span-4' : 'max-w-4xl mx-auto w-full'} bg-white rounded-2xl border border-stone-200 overflow-hidden`}
                    >
                        {/* Section Navigation Strip */}
                        <div className="border-b border-stone-200 bg-[#FAF8F4] px-3 py-2.5 overflow-x-auto">
                            <div className="flex items-center gap-1 min-w-max">
                                {EDITOR_TABS.map(tab => {
                                    const Icon = tab.icon;
                                    const active = activeTab === tab.id;
                                    return (
                                        <button
                                            key={tab.id}
                                            type="button"
                                            onClick={() => handleTabChange(tab)}
                                            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold transition-all whitespace-nowrap shrink-0 ${
                                                active
                                                    ? 'bg-stone-900 text-white shadow-sm'
                                                    : 'text-stone-600 hover:text-stone-950 hover:bg-stone-200/60'
                                            }`}
                                        >
                                            <Icon className="w-3.5 h-3.5" />
                                            <span>{tab.label}</span>
                                        </button>
                                    );
                                })}
                            </div>
                        </div>

                        {/* Active Editor Tab Content */}
                        <div className={`p-5 sm:p-6 space-y-6 ${viewMode === 'split' ? 'xl:max-h-[760px] xl:overflow-y-auto' : ''}`}>
                            {/* TAB 01: DOMAIN & SECTION VISIBILITY */}
                            {activeTab === 'domain' && (
                                <div className="space-y-6">
                                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-stone-200">
                                        <div>
                                            <p className="font-site-mono text-[11px] text-stone-400">01 / Address &amp; Visibility</p>
                                            <h2 className="font-site-display text-xl font-semibold text-stone-900">
                                                Subdomain &amp; Sections
                                            </h2>
                                        </div>
                                        <button
                                            type="button"
                                            onClick={() => setForm(prev => ({ ...prev, is_published: !prev.is_published }))}
                                            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border text-xs font-semibold transition-colors whitespace-nowrap ${
                                                form.is_published
                                                    ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                                                    : 'bg-stone-100 border-stone-200 text-stone-700'
                                            }`}
                                        >
                                            {form.is_published ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                                            <span>{form.is_published ? 'Published (Live)' : 'Hidden (Draft)'}</span>
                                        </button>
                                    </div>

                                    <div className="space-y-2.5">
                                        <label className="block text-xs font-semibold text-stone-700">
                                            Official CFAC Subdomain Address
                                        </label>
                                        <div className="flex flex-col sm:flex-row gap-2.5">
                                            <div className="flex-1 flex items-center bg-stone-50 border border-stone-200 rounded-xl overflow-hidden focus-within:border-stone-900">
                                                <span className="px-3 py-2.5 text-xs font-site-mono text-stone-400 bg-stone-100 border-r border-stone-200">
                                                    https://
                                                </span>
                                                <input
                                                    type="text"
                                                    value={form.slug}
                                                    onChange={(e) => handleSlugInput(e.target.value)}
                                                    placeholder="your-school-name"
                                                    className="flex-1 px-3 py-2.5 text-sm font-site-mono font-medium text-stone-900 outline-none !bg-transparent !border-0"
                                                />
                                                <span className="px-3 py-2.5 text-xs font-site-mono text-stone-500 bg-stone-100 border-l border-stone-200">
                                                    .cfac.in
                                                </span>
                                            </div>
                                            <button
                                                type="button"
                                                onClick={verifySlugAvailability}
                                                disabled={checkingSlug || !form.slug}
                                                className="px-4 py-2.5 rounded-xl bg-stone-900 hover:bg-stone-800 text-white text-xs font-semibold disabled:opacity-50 whitespace-nowrap"
                                            >
                                                {checkingSlug ? 'Checking...' : 'Check'}
                                            </button>
                                        </div>
                                        {slugStatus.checked && (
                                            <p className={`text-xs font-medium ${slugStatus.available ? 'text-emerald-700' : 'text-rose-700'}`}>
                                                {slugStatus.available
                                                    ? `Available — https://${form.slug}.cfac.in is ready to publish.`
                                                    : slugStatus.reason}
                                            </p>
                                        )}
                                    </div>

                                    <div className="space-y-3 pt-2 border-t border-stone-200">
                                        <p className="text-xs font-semibold text-stone-700">
                                            Active Website Sections
                                        </p>
                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                                            {[
                                                { key: 'show_principal', label: 'Principal Desk' },
                                                { key: 'show_courses', label: 'Academic Programs' },
                                                { key: 'show_fee_policy', label: 'Fee Policy & Ledger' },
                                                { key: 'show_achievements', label: 'Achievements & Honors' },
                                                { key: 'show_gallery', label: 'Campus Photo Gallery' },
                                                { key: 'show_hall_of_fame', label: 'Student Hall of Fame' },
                                                { key: 'show_apply', label: 'Apply Online CTA' },
                                                { key: 'show_fee_portal', label: 'Student Portal Link' }
                                            ].map(item => {
                                                const checked = form.section_toggles[item.key] !== false;
                                                return (
                                                    <label
                                                        key={item.key}
                                                        className={`flex items-center justify-between gap-3 px-3.5 py-3 rounded-xl border cursor-pointer transition-colors text-xs font-medium ${
                                                            checked
                                                                ? 'bg-[#FAF8F4] border-stone-300 text-stone-900'
                                                                : 'bg-white border-stone-200 text-stone-500'
                                                        }`}
                                                    >
                                                        <span>{item.label}</span>
                                                        <input
                                                            type="checkbox"
                                                            checked={checked}
                                                            onChange={(e) => setForm(prev => ({
                                                                ...prev,
                                                                section_toggles: { ...prev.section_toggles, [item.key]: e.target.checked }
                                                            }))}
                                                            className="w-4 h-4 accent-stone-900"
                                                        />
                                                    </label>
                                                );
                                            })}
                                        </div>
                                    </div>
                                </div>
                            )}

                            {/* TAB 02: IDENTITY, THEME, HERO & ABOUT */}
                            {activeTab === 'theme' && (
                                <div className="space-y-6">
                                    <div className="pb-4 border-b border-stone-200">
                                        <p className="font-site-mono text-[11px] text-stone-400">02 / Visual Direction &amp; Story</p>
                                        <h2 className="font-site-display text-xl font-semibold text-stone-900">
                                            Theme, Hero Photography &amp; About
                                        </h2>
                                    </div>

                                    {/* Template Style Swatches */}
                                    <div className="space-y-2.5">
                                        <label className="block text-xs font-semibold text-stone-700">Editorial Aesthetic</label>
                                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                                            {TEMPLATE_OPTIONS.map(t => {
                                                const active = form.template_style === t.id;
                                                return (
                                                    <button
                                                        key={t.id}
                                                        type="button"
                                                        onClick={() => setForm(prev => ({ ...prev, template_style: t.id }))}
                                                        className={`text-left p-3 rounded-xl border transition-all ${
                                                            active
                                                                ? 'border-stone-900 bg-stone-50 ring-1 ring-stone-900'
                                                                : 'border-stone-200 bg-white hover:border-stone-300'
                                                        }`}
                                                    >
                                                        <div className="flex items-center gap-2 mb-2">
                                                            <span
                                                                className="w-5 h-5 rounded-md border border-stone-300"
                                                                style={{ backgroundColor: t.bgSwatch }}
                                                            />
                                                            <span
                                                                className="w-3 h-3 rounded-full"
                                                                style={{ backgroundColor: t.inkSwatch }}
                                                            />
                                                        </div>
                                                        <p className="text-xs font-semibold text-stone-900">{t.label}</p>
                                                        <p className="text-[11px] text-stone-500 mt-0.5 leading-snug">{t.note}</p>
                                                    </button>
                                                );
                                            })}
                                        </div>
                                    </div>

                                    {/* Brand Accent Color */}
                                    <div className="space-y-2.5">
                                        <label className="block text-xs font-semibold text-stone-700">
                                            Accent Color (Buttons &amp; Institutional Highlights)
                                        </label>
                                        <div className="flex flex-wrap items-center gap-2.5">
                                            {COLOR_PRESETS.map(c => (
                                                <button
                                                    key={c.hex}
                                                    type="button"
                                                    title={c.name}
                                                    onClick={() => setForm(prev => ({ ...prev, primary_color: c.hex }))}
                                                    className={`w-8 h-8 rounded-full border-2 transition-transform ${
                                                        form.primary_color === c.hex
                                                            ? 'scale-110 border-stone-950 ring-2 ring-stone-300'
                                                            : 'border-white shadow-sm hover:scale-105'
                                                    }`}
                                                    style={{ backgroundColor: c.hex }}
                                                />
                                            ))}
                                            <label className="inline-flex items-center gap-2 px-2.5 py-1.5 rounded-lg border border-stone-200 bg-stone-50 cursor-pointer text-xs font-site-mono text-stone-600">
                                                <input
                                                    type="color"
                                                    value={form.primary_color}
                                                    onChange={(e) => setForm(prev => ({ ...prev, primary_color: e.target.value }))}
                                                    className="w-5 h-5 rounded cursor-pointer border-0 bg-transparent"
                                                />
                                                <span>{form.primary_color}</span>
                                            </label>
                                        </div>
                                    </div>

                                    {/* Hero Photograph Upload + Curated Library Picker */}
                                    <div className="space-y-3 pt-2 border-t border-stone-200">
                                        <div className="flex items-center justify-between gap-2">
                                            <label className="text-xs font-semibold text-stone-700">Hero Feature Photograph</label>
                                            <div className="flex items-center gap-2">
                                                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-stone-900 hover:bg-stone-800 text-white text-xs font-semibold cursor-pointer">
                                                    <Upload className="w-3.5 h-3.5" />
                                                    <span>{uploadingKey === 'banner' ? 'Uploading...' : 'Upload Photo'}</span>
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
                                                        className="px-2.5 py-1.5 rounded-lg bg-rose-50 text-rose-700 text-xs font-semibold hover:bg-rose-100"
                                                    >
                                                        Reset
                                                    </button>
                                                )}
                                            </div>
                                        </div>

                                        <div className="aspect-[16/9] w-full rounded-xl overflow-hidden border border-stone-200 bg-stone-100">
                                            <img
                                                src={resolvePreviewUrl(form.banner_url) || CURATED_STUDIO_IMAGES.hero}
                                                alt="Hero Preview"
                                                className="w-full h-full object-cover"
                                            />
                                        </div>

                                        <div>
                                            <p className="text-[11px] font-medium text-stone-500 mb-2">
                                                Or pick a curated CFAC studio photograph:
                                            </p>
                                            <div className="grid grid-cols-5 gap-2">
                                                {CURATED_IMAGE_LIBRARY.map(img => {
                                                    const selected = (form.banner_url || CURATED_STUDIO_IMAGES.hero) === img.url;
                                                    return (
                                                        <button
                                                            key={img.id}
                                                            type="button"
                                                            title={img.label}
                                                            onClick={() => setForm(prev => ({ ...prev, banner_url: img.url }))}
                                                            className={`aspect-[4/3] rounded-lg overflow-hidden border-2 transition-all ${
                                                                selected ? 'border-stone-900 scale-[1.03]' : 'border-transparent opacity-80 hover:opacity-100'
                                                            }`}
                                                        >
                                                            <img src={img.url} alt={img.label} className="w-full h-full object-cover" />
                                                        </button>
                                                    );
                                                })}
                                            </div>
                                        </div>
                                    </div>

                                    {/* Copy Inputs */}
                                    <div className="space-y-4 pt-2 border-t border-stone-200">
                                        <div>
                                            <label className="block text-xs font-semibold text-stone-700 mb-1.5">Tagline (Hero Subtitle)</label>
                                            <input
                                                type="text"
                                                value={form.tagline}
                                                onChange={(e) => setForm(prev => ({ ...prev, tagline: e.target.value }))}
                                                placeholder="e.g., Nurturing Young Artists & Classical Talent Since 2018"
                                                className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 bg-white text-sm text-stone-900 focus:border-stone-900 outline-none"
                                            />
                                        </div>

                                        <div>
                                            <label className="block text-xs font-semibold text-stone-700 mb-1.5">About Your Institution</label>
                                            <textarea
                                                rows={4}
                                                value={form.about_text}
                                                onChange={(e) => setForm(prev => ({ ...prev, about_text: e.target.value }))}
                                                placeholder="Describe your teaching philosophy, faculty, studio environment, and certification path..."
                                                className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 bg-white text-sm text-stone-900 focus:border-stone-900 outline-none"
                                            />
                                        </div>

                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                            <div>
                                                <label className="block text-xs font-semibold text-stone-700 mb-1.5">Class Days &amp; Timings</label>
                                                <input
                                                    type="text"
                                                    value={form.timings}
                                                    onChange={(e) => setForm(prev => ({ ...prev, timings: e.target.value }))}
                                                    placeholder="e.g., Tue–Sun, 4:00 PM – 7:30 PM"
                                                    className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 bg-white text-sm text-stone-900 focus:border-stone-900 outline-none"
                                                />
                                            </div>
                                            <div>
                                                <label className="block text-xs font-semibold text-stone-700 mb-1.5">WhatsApp Inquiry Number</label>
                                                <input
                                                    type="text"
                                                    value={form.social_links.whatsapp}
                                                    onChange={(e) => setForm(prev => ({ ...prev, social_links: { ...prev.social_links, whatsapp: e.target.value } }))}
                                                    placeholder="e.g., 9876543210"
                                                    className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 bg-white text-sm text-stone-900 focus:border-stone-900 outline-none"
                                                />
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            )}

                            {/* TAB 03: PRINCIPAL'S DESK */}
                            {activeTab === 'principal' && (
                                <div className="space-y-6">
                                    <div className="pb-4 border-b border-stone-200">
                                        <p className="font-site-mono text-[11px] text-stone-400">03 / Academic Leadership</p>
                                        <h2 className="font-site-display text-xl font-semibold text-stone-900">
                                            Principal&apos;s Profile &amp; Message
                                        </h2>
                                    </div>

                                    <div className="flex flex-col sm:flex-row items-start gap-5">
                                        <div className="w-32 h-40 rounded-xl border border-stone-200 bg-stone-100 overflow-hidden flex items-center justify-center shrink-0">
                                            {form.principal_photo_url ? (
                                                <img
                                                    src={resolvePreviewUrl(form.principal_photo_url)}
                                                    alt="Principal Preview"
                                                    className="w-full h-full object-cover"
                                                />
                                            ) : (
                                                <span className="text-xs font-medium text-stone-400 text-center px-3">No Portrait</span>
                                            )}
                                        </div>
                                        <div className="space-y-3">
                                            <p className="text-sm font-semibold text-stone-900">
                                                {school?.principal_name || 'Head of Institution'}
                                            </p>
                                            <p className="text-xs text-stone-500 leading-relaxed">
                                                Upload a portrait photo (4:5 vertical recommended) for the editorial Principal&apos;s Desk section.
                                            </p>
                                            <div className="flex flex-wrap gap-2">
                                                <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-stone-900 hover:bg-stone-800 text-white text-xs font-semibold cursor-pointer">
                                                    <Upload className="w-3.5 h-3.5" />
                                                    <span>{uploadingKey === 'principal' ? 'Uploading...' : (form.principal_photo_url ? 'Change Portrait' : 'Upload Portrait')}</span>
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
                                                        className="px-3 py-2 rounded-lg bg-rose-50 text-rose-700 text-xs font-semibold hover:bg-rose-100"
                                                    >
                                                        Remove
                                                    </button>
                                                )}
                                            </div>
                                        </div>
                                    </div>

                                    <div className="space-y-4">
                                        <div>
                                            <label className="block text-xs font-semibold text-stone-700 mb-1.5">Principal&apos;s Pull Quote</label>
                                            <textarea
                                                rows={3}
                                                value={form.principal_quote}
                                                onChange={(e) => setForm(prev => ({ ...prev, principal_quote: e.target.value }))}
                                                placeholder="e.g., Every child carries an artist within; our role is to nurture discipline, curiosity, and joy."
                                                className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 bg-white text-sm text-stone-900 focus:border-stone-900 outline-none"
                                            />
                                        </div>
                                        <div>
                                            <label className="block text-xs font-semibold text-stone-700 mb-1.5">About the Principal (Biography)</label>
                                            <textarea
                                                rows={4}
                                                value={form.principal_bio}
                                                onChange={(e) => setForm(prev => ({ ...prev, principal_bio: e.target.value }))}
                                                placeholder="Qualifications, teaching journey, awards, and artistic vision..."
                                                className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 bg-white text-sm text-stone-900 focus:border-stone-900 outline-none"
                                            />
                                        </div>
                                    </div>
                                </div>
                            )}

                            {/* TAB 04: COURSES CUSTOMIZER */}
                            {activeTab === 'courses' && (
                                <div className="space-y-5">
                                    <div className="pb-4 border-b border-stone-200">
                                        <p className="font-site-mono text-[11px] text-stone-400">04 / Academic Catalog</p>
                                        <h2 className="font-site-display text-xl font-semibold text-stone-900">
                                            Course Cards &amp; Photography
                                        </h2>
                                        <p className="text-xs text-stone-500 mt-1">
                                            Customize titles, durations, descriptions, and photos. Blank images automatically use discipline-matched CFAC studio artwork.
                                        </p>
                                    </div>

                                    {coursesList.length === 0 ? (
                                        <div className="rounded-xl border border-stone-200 bg-[#FAF8F4] p-5 text-sm text-stone-600">
                                            No courses are currently assigned to your school profile. Sample CFAC discipline cards are displayed in preview until courses are linked.
                                        </div>
                                    ) : (
                                        <div className="space-y-4">
                                            {coursesList.map((courseKey, idx) => {
                                                const detail = form.course_details?.[courseKey] || {};
                                                const uploadId = `course-${idx}`;
                                                return (
                                                    <div key={courseKey} className="rounded-xl border border-stone-200 bg-[#FAF8F4] p-4 space-y-3">
                                                        <div className="flex items-start justify-between gap-3">
                                                            <div className="min-w-0">
                                                                <p className="font-site-mono text-[10px] text-stone-500">Synced Discipline</p>
                                                                <h4 className="font-semibold text-stone-900 text-sm truncate">{courseKey}</h4>
                                                            </div>
                                                            {detail.image_url && (
                                                                <img
                                                                    src={resolvePreviewUrl(detail.image_url)}
                                                                    alt={courseKey}
                                                                    className="w-16 h-12 rounded-lg object-cover border border-stone-200 shrink-0"
                                                                />
                                                            )}
                                                        </div>

                                                        <div className="flex flex-wrap items-center gap-2">
                                                            <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white hover:bg-stone-100 border border-stone-200 text-xs font-semibold text-stone-800 cursor-pointer">
                                                                <Upload className="w-3.5 h-3.5" />
                                                                <span>{uploadingKey === uploadId ? 'Uploading...' : (detail.image_url ? 'Change Image' : 'Upload Image')}</span>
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
                                                                    className="px-2.5 py-1.5 rounded-lg bg-rose-50 text-rose-700 text-xs font-semibold"
                                                                >
                                                                    Use Default Art
                                                                </button>
                                                            )}
                                                        </div>

                                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                                                            <input
                                                                type="text"
                                                                value={detail.title || ''}
                                                                onChange={(e) => updateCourseDetail(courseKey, 'title', e.target.value)}
                                                                placeholder="Display Title (optional)"
                                                                className="w-full px-3 py-2 rounded-lg border border-stone-200 bg-white text-xs text-stone-900 outline-none focus:border-stone-900"
                                                            />
                                                            <input
                                                                type="text"
                                                                value={detail.duration || ''}
                                                                onChange={(e) => updateCourseDetail(courseKey, 'duration', e.target.value)}
                                                                placeholder="Duration / Age (e.g. 1 Year)"
                                                                className="w-full px-3 py-2 rounded-lg border border-stone-200 bg-white text-xs text-stone-900 outline-none focus:border-stone-900"
                                                            />
                                                        </div>

                                                        <textarea
                                                            rows={2}
                                                            value={detail.description || ''}
                                                            onChange={(e) => updateCourseDetail(courseKey, 'description', e.target.value)}
                                                            placeholder="Short description of what students learn in this course..."
                                                            className="w-full px-3 py-2 rounded-lg border border-stone-200 bg-white text-xs text-stone-900 outline-none focus:border-stone-900"
                                                        />
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    )}
                                </div>
                            )}

                            {/* TAB 05: ACHIEVEMENTS & EXHIBITIONS */}
                            {activeTab === 'awards' && (
                                <div className="space-y-5">
                                    <div className="flex items-center justify-between gap-3 pb-4 border-b border-stone-200">
                                        <div>
                                            <p className="font-site-mono text-[11px] text-stone-400">05 / Milestones</p>
                                            <h2 className="font-site-display text-xl font-semibold text-stone-900">
                                                Achievements &amp; Awards
                                            </h2>
                                        </div>
                                        <button
                                            type="button"
                                            onClick={addAchievement}
                                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-stone-900 hover:bg-stone-800 text-white text-xs font-semibold shrink-0"
                                        >
                                            <Plus className="w-3.5 h-3.5" />
                                            <span>Add Honor</span>
                                        </button>
                                    </div>

                                    {form.achievements.length === 0 ? (
                                        <div className="rounded-xl border border-stone-200 bg-[#FAF8F4] p-6 text-center space-y-2">
                                            <Award className="w-6 h-6 mx-auto text-stone-400" />
                                            <p className="text-sm font-medium text-stone-700">No achievements added yet</p>
                                            <p className="text-xs text-stone-500">
                                                Add exhibitions, state medals, or CFAC distinctions to activate the dark editorial Honors showcase.
                                            </p>
                                        </div>
                                    ) : (
                                        <div className="space-y-4">
                                            {form.achievements.map((ach, idx) => {
                                                const achUploadId = `ach-${idx}`;
                                                return (
                                                    <div key={ach.id || idx} className="rounded-xl border border-stone-200 bg-[#FAF8F4] p-4 space-y-3">
                                                        <div className="flex items-center justify-between gap-2">
                                                            <span className="font-site-mono text-xs text-stone-500 tabular-nums">
                                                                Honor {String(idx + 1).padStart(2, '0')}
                                                            </span>
                                                            <button
                                                                type="button"
                                                                onClick={() => removeAchievement(idx)}
                                                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-50 text-rose-700 text-xs font-semibold hover:bg-rose-100"
                                                            >
                                                                <Trash2 className="w-3 h-3" /> Delete
                                                            </button>
                                                        </div>

                                                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                                                            <input
                                                                type="text"
                                                                value={ach.title || ''}
                                                                onChange={(e) => updateAchievement(idx, 'title', e.target.value)}
                                                                placeholder="Award / Milestone Title *"
                                                                className="w-full px-3 py-2 rounded-lg border border-stone-200 bg-white text-sm text-stone-900 sm:col-span-2 outline-none focus:border-stone-900"
                                                            />
                                                            <input
                                                                type="text"
                                                                value={ach.year || ''}
                                                                onChange={(e) => updateAchievement(idx, 'year', e.target.value)}
                                                                placeholder="Year (2026)"
                                                                className="w-full px-3 py-2 rounded-lg border border-stone-200 bg-white text-sm text-stone-900 outline-none focus:border-stone-900"
                                                            />
                                                        </div>

                                                        <input
                                                            type="text"
                                                            value={ach.subtitle || ''}
                                                            onChange={(e) => updateAchievement(idx, 'subtitle', e.target.value)}
                                                            placeholder="Category (e.g. National Art Exhibition Gold)"
                                                            className="w-full px-3 py-2 rounded-lg border border-stone-200 bg-white text-sm text-stone-900 outline-none focus:border-stone-900"
                                                        />

                                                        <textarea
                                                            rows={2}
                                                            value={ach.description || ''}
                                                            onChange={(e) => updateAchievement(idx, 'description', e.target.value)}
                                                            placeholder="Brief description of the milestone..."
                                                            className="w-full px-3 py-2 rounded-lg border border-stone-200 bg-white text-sm text-stone-900 outline-none focus:border-stone-900"
                                                        />

                                                        <div className="flex flex-wrap items-center gap-3">
                                                            {ach.image_url && (
                                                                <img
                                                                    src={resolvePreviewUrl(ach.image_url)}
                                                                    alt="Achievement"
                                                                    className="w-16 h-12 object-cover rounded-lg border border-stone-200"
                                                                />
                                                            )}
                                                            <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white hover:bg-stone-100 border border-stone-200 text-xs font-semibold text-stone-800 cursor-pointer">
                                                                <Upload className="w-3.5 h-3.5" />
                                                                <span>{uploadingKey === achUploadId ? 'Uploading...' : (ach.image_url ? 'Change Photo' : 'Upload Photo')}</span>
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
                                                                    className="px-2.5 py-1.5 rounded-lg bg-rose-50 text-rose-700 text-xs font-semibold"
                                                                >
                                                                    Remove
                                                                </button>
                                                            )}
                                                        </div>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    )}
                                </div>
                            )}

                            {/* TAB 06: FEE POLICY & GALLERY */}
                            {activeTab === 'gallery' && (
                                <div className="space-y-6">
                                    <div className="pb-4 border-b border-stone-200">
                                        <p className="font-site-mono text-[11px] text-stone-400">06 / Fees &amp; Exhibition Archive</p>
                                        <h2 className="font-site-display text-xl font-semibold text-stone-900">
                                            Fee Policy &amp; Campus Gallery
                                        </h2>
                                    </div>

                                    <div>
                                        <label className="block text-xs font-semibold text-stone-700 mb-1.5">
                                            Fee Policy &amp; Admission Fee Summary
                                        </label>
                                        <textarea
                                            rows={3}
                                            value={form.fee_summary}
                                            onChange={(e) => setForm(prev => ({ ...prev, fee_summary: e.target.value }))}
                                            placeholder="e.g., Monthly tuition starts from ₹500–₹1,200 depending on course level. Annual admission & exam fees are billed via official CFAC digital invoices."
                                            className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 bg-white text-sm text-stone-900 focus:border-stone-900 outline-none"
                                        />
                                    </div>

                                    <div className="pt-4 border-t border-stone-200 space-y-4">
                                        <div className="flex flex-wrap items-center justify-between gap-2">
                                            <div>
                                                <p className="text-xs font-semibold text-stone-800">
                                                    Campus &amp; Event Gallery ({form.gallery_images.length}/12)
                                                </p>
                                                <p className="text-[11px] text-stone-500">
                                                    Upload your own campus moments or add curated studio frames.
                                                </p>
                                            </div>
                                            <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-stone-900 hover:bg-stone-800 text-white text-xs font-semibold cursor-pointer">
                                                <Upload className="w-3.5 h-3.5" />
                                                <span>{uploadingKey === 'gallery' ? 'Uploading...' : 'Upload Photo'}</span>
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

                                        {form.gallery_images.length > 0 && (
                                            <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5">
                                                {form.gallery_images.map((imgUrl, idx) => (
                                                    <div key={idx} className="relative group rounded-xl overflow-hidden border border-stone-200 aspect-[4/3] bg-stone-100">
                                                        <img src={resolvePreviewUrl(imgUrl)} alt="School gallery" className="w-full h-full object-cover" />
                                                        <button
                                                            type="button"
                                                            aria-label="Remove gallery photo"
                                                            onClick={() => removeGalleryImage(idx)}
                                                            className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-stone-950/85 text-white flex items-center justify-center hover:bg-rose-600 transition-colors"
                                                        >
                                                            <Trash2 className="w-3 h-3" />
                                                        </button>
                                                    </div>
                                                ))}
                                            </div>
                                        )}

                                        <div className="pt-2">
                                            <p className="text-[11px] font-medium text-stone-500 mb-2">
                                                Quick-add from curated CFAC gallery stock:
                                            </p>
                                            <div className="grid grid-cols-5 gap-2">
                                                {CURATED_IMAGE_LIBRARY.map(img => (
                                                    <button
                                                        key={img.id}
                                                        type="button"
                                                        onClick={() => addCuratedGalleryImage(img.url)}
                                                        title={`Add ${img.label}`}
                                                        className="group relative aspect-[4/3] rounded-lg overflow-hidden border border-stone-200 hover:border-stone-900 transition-all"
                                                    >
                                                        <img src={img.url} alt={img.label} className="w-full h-full object-cover" />
                                                        <span className="absolute inset-0 bg-stone-950/0 group-hover:bg-stone-950/40 flex items-center justify-center transition-colors">
                                                            <Plus className="w-4 h-4 text-white opacity-0 group-hover:opacity-100" />
                                                        </span>
                                                    </button>
                                                ))}
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            )}

                            {/* TAB 07: SOCIAL LINKS & LEGAL POLICIES */}
                            {activeTab === 'links' && (
                                <div className="space-y-6">
                                    <div className="pb-4 border-b border-stone-200">
                                        <p className="font-site-mono text-[11px] text-stone-400">07 / Channels &amp; Governance</p>
                                        <h2 className="font-site-display text-xl font-semibold text-stone-900">
                                            Social Links &amp; Legal Overrides
                                        </h2>
                                    </div>

                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                        <div>
                                            <label className="block text-xs font-semibold text-stone-700 mb-1.5">Google Maps Link</label>
                                            <input
                                                type="text"
                                                value={form.social_links.map_url}
                                                onChange={(e) => setForm(prev => ({ ...prev, social_links: { ...prev.social_links, map_url: e.target.value } }))}
                                                placeholder="https://maps.google.com/..."
                                                className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 bg-white text-sm text-stone-900 outline-none focus:border-stone-900"
                                            />
                                        </div>
                                        <div>
                                            <label className="block text-xs font-semibold text-stone-700 mb-1.5">Instagram URL</label>
                                            <input
                                                type="text"
                                                value={form.social_links.instagram}
                                                onChange={(e) => setForm(prev => ({ ...prev, social_links: { ...prev.social_links, instagram: e.target.value } }))}
                                                placeholder="https://instagram.com/..."
                                                className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 bg-white text-sm text-stone-900 outline-none focus:border-stone-900"
                                            />
                                        </div>
                                        <div>
                                            <label className="block text-xs font-semibold text-stone-700 mb-1.5">Facebook URL</label>
                                            <input
                                                type="text"
                                                value={form.social_links.facebook}
                                                onChange={(e) => setForm(prev => ({ ...prev, social_links: { ...prev.social_links, facebook: e.target.value } }))}
                                                placeholder="https://facebook.com/..."
                                                className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 bg-white text-sm text-stone-900 outline-none focus:border-stone-900"
                                            />
                                        </div>
                                        <div>
                                            <label className="block text-xs font-semibold text-stone-700 mb-1.5">YouTube URL</label>
                                            <input
                                                type="text"
                                                value={form.social_links.youtube}
                                                onChange={(e) => setForm(prev => ({ ...prev, social_links: { ...prev.social_links, youtube: e.target.value } }))}
                                                placeholder="https://youtube.com/..."
                                                className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 bg-white text-sm text-stone-900 outline-none focus:border-stone-900"
                                            />
                                        </div>
                                    </div>

                                    <div className="space-y-4 pt-2 border-t border-stone-200">
                                        <div>
                                            <label className="block text-xs font-semibold text-stone-700 mb-1.5">
                                                Custom Cancellation &amp; Refund Policy (Optional)
                                            </label>
                                            <textarea
                                                rows={3}
                                                value={form.custom_refund_policy}
                                                onChange={(e) => setForm(prev => ({ ...prev, custom_refund_policy: e.target.value }))}
                                                placeholder="Leave blank to use the standard Razorpay-compliant CFAC refund policy..."
                                                className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 bg-white text-sm text-stone-900 outline-none focus:border-stone-900"
                                            />
                                        </div>
                                        <div>
                                            <label className="block text-xs font-semibold text-stone-700 mb-1.5">
                                                Custom Terms &amp; Conditions (Optional)
                                            </label>
                                            <textarea
                                                rows={3}
                                                value={form.custom_terms}
                                                onChange={(e) => setForm(prev => ({ ...prev, custom_terms: e.target.value }))}
                                                placeholder="Leave blank to use standard institutional terms..."
                                                className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 bg-white text-sm text-stone-900 outline-none focus:border-stone-900"
                                            />
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* Editor Footer Bar */}
                        <div className="px-5 py-3.5 bg-[#FAF8F4] border-t border-stone-200 flex items-center justify-between gap-3">
                            <p className="text-xs text-stone-500">
                                Changes update the live preview immediately.
                            </p>
                            <button
                                type="submit"
                                disabled={saving}
                                className="px-4 py-2 rounded-lg text-white text-xs font-semibold transition-opacity hover:opacity-90 disabled:opacity-50 whitespace-nowrap"
                                style={{ backgroundColor: form.primary_color || '#1e3a8a' }}
                            >
                                {saving ? 'Saving...' : 'Save Changes'}
                            </button>
                        </div>
                    </form>
                )}

                {/* RIGHT PANEL: LIVE INTERACTIVE WEBSITE PREVIEW (DESKTOP / MOBILE FRAME) */}
                {showPreviewPane && (
                    <div className={`${viewMode === 'split' ? 'xl:col-span-8' : 'w-full'} space-y-3`}>
                        {/* Browser / Viewport Control Strip */}
                        <div className="bg-stone-900 text-stone-200 rounded-t-2xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
                            <div className="flex items-center gap-3 min-w-0">
                                <div className="flex items-center gap-1.5 shrink-0" aria-hidden="true">
                                    <span className="w-2.5 h-2.5 rounded-full bg-stone-600" />
                                    <span className="w-2.5 h-2.5 rounded-full bg-stone-600" />
                                    <span className="w-2.5 h-2.5 rounded-full bg-stone-600" />
                                </div>
                                <div className="px-3 py-1 rounded-lg bg-stone-800 border border-stone-700 text-[11px] font-site-mono text-stone-300 truncate max-w-[240px] sm:max-w-xs">
                                    {liveUrl}
                                </div>
                            </div>

                            <div className="flex items-center gap-1.5 overflow-x-auto">
                                {[
                                    { id: 'top', label: 'Hero' },
                                    { id: 'about', label: 'About' },
                                    { id: 'principal', label: 'Principal' },
                                    { id: 'courses', label: 'Programs' },
                                    { id: 'gallery', label: 'Gallery' },
                                    { id: 'contact', label: 'Contact' }
                                ].map(sec => (
                                    <button
                                        key={sec.id}
                                        type="button"
                                        onClick={() => scrollToPreviewSection(sec.id)}
                                        className="px-2.5 py-1 rounded-md text-[11px] font-medium text-stone-300 hover:text-white hover:bg-stone-800 transition-colors whitespace-nowrap"
                                    >
                                        {sec.label}
                                    </button>
                                ))}
                            </div>
                        </div>

                        {/* Viewport Stage */}
                        {viewMode === 'mobile' ? (
                            <div className="bg-stone-200/70 rounded-b-2xl border border-t-0 border-stone-300 py-8 px-4 flex justify-center">
                                {/* Authentic 390px Mobile Phone Frame */}
                                <div className="w-full max-w-[390px] bg-stone-950 rounded-[40px] p-3 shadow-2xl border border-stone-800">
                                    <div className="w-28 h-5 mx-auto mb-2 rounded-full bg-stone-900" aria-hidden="true" />
                                    <div
                                        ref={previewScrollRef}
                                        className="w-full h-[740px] bg-[#FAF8F4] rounded-[28px] overflow-y-auto overflow-x-hidden relative"
                                    >
                                        <SiteLanding
                                            data={livePreviewData}
                                            basePath={previewUrl}
                                            forceMobile={true}
                                            isPreview={true}
                                            onNavigateSection={scrollToPreviewSection}
                                        />
                                    </div>
                                </div>
                            </div>
                        ) : (
                            <div
                                ref={previewScrollRef}
                                className={`w-full ${viewMode === 'split' ? 'h-[800px]' : 'h-[85vh] min-h-[760px]'} bg-[#FAF8F4] rounded-b-2xl border border-t-0 border-stone-300 overflow-y-auto overflow-x-hidden shadow-sm relative`}
                            >
                                <SiteLanding
                                    data={livePreviewData}
                                    basePath={previewUrl}
                                    forceMobile={false}
                                    isPreview={true}
                                    onNavigateSection={scrollToPreviewSection}
                                />
                            </div>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
}
