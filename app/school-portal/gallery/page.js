"use client";
import React, { useState, useEffect, useRef } from 'react';

export default function SchoolGalleryAdmin() {
    const [school, setSchool] = useState(null);
    const [artworks, setArtworks] = useState([]);
    const [loading, setLoading] = useState(true);
    const [customConfig, setCustomConfig] = useState({ name: '', position: 'Top' });

    // Upload Form State
    const [regNo, setRegNo] = useState('');
    const [title, setTitle] = useState('');
    const [category, setCategory] = useState('Artwork of the Month');
    const [selectedFile, setSelectedFile] = useState(null);
    const [previewUrl, setPreviewUrl] = useState(null);
    const [isUploading, setIsUploading] = useState(false);

    const fileInputRef = useRef(null);

    useEffect(() => {
        const stored = localStorage.getItem('cfac_school_admin');
        if (!stored) { window.location.href = '/school-portal/login'; return; }
        const parsedSchool = JSON.parse(stored);
        setSchool(parsedSchool);
        
        // Load custom category if exists
        const features = typeof parsedSchool.features_config === 'string' ? JSON.parse(parsedSchool.features_config) : (parsedSchool.features_config || {});
        if (features.gallery_custom) setCustomConfig(features.gallery_custom);

        fetchGallery(parsedSchool.code);
    }, []);

    const fetchGallery = async (code) => {
        try {
            const res = await fetch(`http://localhost:5000/api/gallery/${code}`);
            if (res.ok) setArtworks(await res.json());
        } catch (e) {} finally { setLoading(false); }
    };

    const saveCustomCategory = async () => {
        if (!customConfig.name) return alert("Please enter a category name.");
        try {
            const res = await fetch(`http://localhost:5000/api/school/${school.code}/gallery-config`, {
                method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(customConfig)
            });
            if (res.ok) {
                alert("Custom Category Saved!");
                const updatedSchool = { ...school, features_config: { ...school.features_config, gallery_custom: customConfig } };
                localStorage.setItem('cfac_school_admin', JSON.stringify(updatedSchool));
            }
        } catch (e) { alert("Failed to save."); }
    };

    const handleFileSelect = (e) => {
        const file = e.target.files[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (event) => {
            const img = new Image();
            img.onload = () => {
                const canvas = document.createElement('canvas');
                let width = img.width; let height = img.height;
                const MAX_DIMENSION = 1200;
                if (width > height && width > MAX_DIMENSION) { height *= MAX_DIMENSION / width; width = MAX_DIMENSION; } 
                else if (height > MAX_DIMENSION) { width *= MAX_DIMENSION / height; height = MAX_DIMENSION; }
                canvas.width = width; canvas.height = height;
                const ctx = canvas.getContext('2d');
                ctx.drawImage(img, 0, 0, width, height);

                canvas.toBlob((blob) => {
                    const compressedFile = new File([blob], file.name.replace(/\.[^/.]+$/, ".jpg"), { type: 'image/jpeg', lastModified: Date.now() });
                    setSelectedFile(compressedFile);
                    setPreviewUrl(URL.createObjectURL(compressedFile));
                }, 'image/jpeg', 0.85);
            };
            img.src = event.target.result;
        };
        reader.readAsDataURL(file);
    };

    const handleUpload = async (e) => {
        e.preventDefault();
        if (!selectedFile) return alert("Please select an artwork image.");
        if (artworks.length >= 50) return alert("Storage limit reached! Please delete older artworks to upload new ones.");
        
        setIsUploading(true);

        try {
            // 1. UPLOAD IMAGE VIA PHP TUNNEL TO BYPASS FIREWALL
            const uploadData = new FormData();
            uploadData.append("file", selectedFile);

            const phpRes = await fetch("https://portal.cfac.in/upload.php", {
                method: "POST",
                body: uploadData
            });
            
            const phpText = await phpRes.text();
            let phpResult;
            try { 
                phpResult = JSON.parse(phpText); 
            } catch(err) { 
                throw new Error("PHP Tunnel failed: " + phpText.substring(0, 80)); 
            }

            if (!phpResult.success || !phpResult.url) {
                throw new Error(phpResult.error || "PHP failed to secure the image.");
            }

            // 2. SEND LIGHTWEIGHT JSON PAYLOAD TO NODE.JS BACKEND
            const payload = {
                school_code: school.code,
                registration_no: regNo,
                title: title,
                category: category,
                image_url: phpResult.url
            };

            // 🚀 FIX: Hardcoded the absolute URL to replace API_BASE
            const res = await fetch('http://localhost:5000/api/gallery/json', { 
                method: 'POST', 
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload) 
            });

            if (res.ok) {
                alert("Artwork published successfully!");
                setRegNo(''); setTitle(''); setSelectedFile(null); setPreviewUrl(null);
                if (fileInputRef.current) fileInputRef.current.value = '';
                fetchGallery(school.code);
            } else {
                const errData = await res.json();
                throw new Error(errData.error || "Server rejected the artwork data.");
            }
        } catch (err) { 
            alert("Upload Error: " + err.message); 
            console.error(err);
        } finally { 
            setIsUploading(false); 
        }
    };

    const handleDelete = async (id) => {
        if (!window.confirm("Remove this artwork from the gallery?")) return;
        try {
            const res = await fetch(`http://localhost:5000/api/gallery/${id}`, { method: 'DELETE' });
            if (res.ok) fetchGallery(school.code);
        } catch (e) { alert("Failed to delete."); }
    };

    if (loading) return <div className="py-20 text-center text-blue-600 font-bold animate-pulse">Loading Engine...</div>;

    const storagePercentage = (artworks.length / 50) * 100;

    return (
        <div className="max-w-7xl mx-auto space-y-6 animate-fade-in font-sans pb-12">
            
            {/* HEADER & STORAGE METER */}
            <div className="bg-white p-6 md:p-8 rounded-3xl shadow-sm border border-slate-200 flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
                <div>
                    <h2 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2"><span className="text-3xl">🖼️</span> Hall of Fame</h2>
                    <p className="text-slate-500 font-medium mt-1">Showcase top masterpieces. Optimized for Instagram/Social Media sharing.</p>
                </div>
                
                <div className="w-full md:w-72 bg-slate-50 p-4 rounded-2xl border border-slate-200">
                    <div className="flex justify-between text-xs font-black uppercase tracking-widest mb-2">
                        <span className="text-slate-500">Storage Limit</span>
                        <span className={artworks.length >= 50 ? "text-red-600" : "text-blue-600"}>{artworks.length} / 50</span>
                    </div>
                    <div className="w-full h-3 bg-slate-200 rounded-full overflow-hidden">
                        <div className={`h-full transition-all duration-500 ${artworks.length >= 50 ? 'bg-red-500' : artworks.length > 40 ? 'bg-amber-500' : 'bg-blue-500'}`} style={{ width: `${storagePercentage}%` }}></div>
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                
                {/* SETTINGS & UPLOAD COLUMN */}
                <div className="lg:col-span-1 space-y-6">
                    
                    {/* CUSTOM CATEGORY CREATOR */}
                    <div className="bg-white rounded-3xl shadow-sm border border-purple-100 overflow-hidden">
                        <div className="p-4 bg-purple-50 border-b border-purple-100"><h3 className="font-black text-purple-900 text-sm uppercase tracking-widest">✨ Custom Category</h3></div>
                        <div className="p-5 space-y-3">
                            <input type="text" placeholder="e.g., Diwali Special, Annual Gala" value={customConfig.name} onChange={e => setCustomConfig({...customConfig, name: e.target.value})} className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold outline-none focus:ring-2 focus:ring-purple-500" />
                            <select value={customConfig.position} onChange={e => setCustomConfig({...customConfig, position: e.target.value})} className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-700 outline-none focus:ring-2 focus:ring-purple-500">
                                <option value="Top">Show at the TOP of Gallery</option>
                                <option value="Bottom">Show at the BOTTOM of Gallery</option>
                            </select>
                            <button onClick={saveCustomCategory} className="w-full bg-purple-100 hover:bg-purple-200 text-purple-800 font-bold py-2.5 rounded-xl text-sm transition-colors border border-purple-200">Save Custom Category</button>
                        </div>
                    </div>

                    {/* UPLOADER */}
                    <div className="bg-white rounded-3xl shadow-sm border border-blue-100 overflow-hidden">
                        <div className="p-4 bg-blue-50 border-b border-blue-100"><h3 className="font-black text-blue-900 text-sm uppercase tracking-widest">📤 Upload Masterpiece</h3></div>
                        <form onSubmit={handleUpload} className="p-5 space-y-4">
                            <div><label className="text-[10px] font-black text-slate-400 uppercase">Student Reg No</label><input type="text" placeholder="CFAC-XXX-001" value={regNo} onChange={e => setRegNo(e.target.value)} required className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl mt-1 font-bold outline-none focus:ring-2 focus:ring-blue-500" /></div>
                            <div><label className="text-[10px] font-black text-slate-400 uppercase">Artwork Title</label><input type="text" placeholder="Sunset over Mountains" value={title} onChange={e => setTitle(e.target.value)} required className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl mt-1 font-bold outline-none focus:ring-2 focus:ring-blue-500" /></div>
                            
                            <div>
                                <label className="text-[10px] font-black text-slate-400 uppercase">Placement Category</label>
                                <select value={category} onChange={e => setCategory(e.target.value)} className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl mt-1 font-bold text-slate-700 outline-none focus:ring-2 focus:ring-blue-500">
                                    <option value="Artwork of the Month">🏆 Artwork of the Month</option>
                                    <option value="Artwork of the Week">📅 Artwork of the Week</option>
                                    <option value="Honorable Mention">🎗️ Honorable Mention</option>
                                    <option value="Featured Artwork">⭐ Featured Artwork</option>
                                    {customConfig.name && <option value={customConfig.name}>✨ {customConfig.name} (Custom)</option>}
                                </select>
                            </div>

                            <div className="pt-2">
                                <input type="file" accept="image/*" onChange={handleFileSelect} ref={fileInputRef} className="hidden" id="artwork-upload" />
                                <label htmlFor="artwork-upload" className="flex flex-col items-center justify-center w-full h-24 border-2 border-blue-200 border-dashed rounded-xl cursor-pointer bg-blue-50/50 hover:bg-blue-50 transition-colors">
                                    <span className="text-2xl mb-1">📸</span><p className="text-xs font-bold text-blue-600">Select Photo</p>
                                </label>
                            </div>
                            {previewUrl && <img src={previewUrl} alt="Preview" className="w-full h-32 object-cover rounded-xl border border-slate-200" />}

                            <button type="submit" disabled={isUploading || artworks.length >= 50} className="w-full bg-slate-900 hover:bg-black text-white font-black py-4 rounded-xl shadow-lg transition-transform hover:-translate-y-0.5 disabled:opacity-50 mt-2">
                                {isUploading ? 'Publishing...' : 'Publish to Gallery'}
                            </button>
                        </form>
                    </div>
                </div>

                {/* CURRENT EXHIBITIONS */}
                <div className="lg:col-span-2 bg-white rounded-3xl shadow-sm border border-slate-200 overflow-hidden flex flex-col h-[800px]">
                    <div className="p-6 border-b border-slate-100 bg-slate-50"><h3 className="font-black text-slate-800">Current Exhibitions</h3></div>
                    <div className="flex-1 overflow-y-auto p-4 custom-scrollbar bg-slate-50/50">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            {artworks.map(art => (
                                <div key={art.id} className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden p-3 flex gap-4 items-center">
                                    <div className="w-20 h-20 shrink-0 bg-slate-100 rounded-xl overflow-hidden border border-slate-200"><img src={`http://localhost:5000/api${art.image_url}`} className="w-full h-full object-cover" /></div>
                                    <div className="flex-1 min-w-0">
                                        <p className="text-[9px] font-black text-blue-600 uppercase tracking-widest">{art.category}</p>
                                        <h4 className="font-bold text-sm text-slate-900 truncate">{art.title}</h4>
                                        <p className="text-xs text-slate-500 truncate">{art.student_name}</p>
                                    </div>
                                    <button onClick={() => handleDelete(art.id)} className="w-8 h-8 rounded-lg bg-red-50 text-red-500 hover:bg-red-500 hover:text-white transition-colors shrink-0 shadow-sm">🗑️</button>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>

            </div>
        </div>
    );
}