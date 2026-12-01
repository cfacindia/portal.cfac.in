"use client";
import React, { useState, useEffect } from 'react';

export default function SchoolStudentEnrollment() {
    const [school, setSchool] = useState(null);
    const [availableCourses, setAvailableCourses] = useState([]);
    const [selectedSession, setSelectedSession] = useState('2026');
    const [isCurrentSessionLocked, setIsCurrentSessionLocked] = useState(false);
    
    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState({ text: '', type: '' });

    // Files state
    const [photoFile, setPhotoFile] = useState(null);
    const [ageProofFile, setAgeProofFile] = useState(null);

    // Generate a quick random password in the background
    const generatePassword = () => Math.random().toString(36).slice(-8).toUpperCase();

    const [formData, setFormData] = useState({
        name: '', email: '', contact_phone: '', gender: '', dob: '', 
        father_name: '', mother_name: '', father_occupation: '', mother_occupation: '', 
        address: '', age_proof_type: 'Aadhaar Card', selected_course: '', password: generatePassword()
    });

    useEffect(() => {
        const stored = localStorage.getItem('cfac_school_admin');
        if (!stored) {
            window.location.href = '/school-portal/login';
            return;
        }
        const parsedSchool = JSON.parse(stored);
        setSchool(parsedSchool);
        
        const savedSession = localStorage.getItem('cfac_selected_session') || '2026';
        setSelectedSession(savedSession);

        const checkLock = async (schCode, sess) => {
            try {
                const sRes = await fetch(`https://cfac.in/api/school-sessions/${schCode}`);
                if (sRes.ok) {
                    const sData = await sRes.json();
                    const match = (sData.sessions || []).find(s => s.session_name === sess);
                    setIsCurrentSessionLocked(match ? (match.is_locked === true || match.is_locked === 1 || match.status === 'Archived') : false);
                }
            } catch(e) {}
        };
        checkLock(parsedSchool.code, savedSession);

        const handleSessionChange = (e) => {
            if (e.detail && e.detail.session) {
                setSelectedSession(e.detail.session);
                if (typeof e.detail.isLocked !== 'undefined') {
                    setIsCurrentSessionLocked(e.detail.isLocked || e.detail.isArchived || false);
                } else {
                    checkLock(parsedSchool.code, e.detail.session);
                }
            }
        };
        window.addEventListener('cfac_session_changed', handleSessionChange);

        fetch(`https://cfac.in/api/schools/code/${parsedSchool.code}`)
            .then(res => res.json())
            .then(liveSchool => {
                let courses = [];
                if (liveSchool && liveSchool.courses_offered) {
                    let raw = liveSchool.courses_offered;
                    while (typeof raw === 'string') {
                        try { raw = JSON.parse(raw); } catch(e) { break; }
                    }
                    if (Array.isArray(raw) && raw.length > 0 && raw.every(item => typeof item === 'string' && item.length === 1)) {
                        try { raw = JSON.parse(raw.join('')); } catch(e) {}
                    }
                    if (Array.isArray(raw)) {
                        courses = raw.filter(c => typeof c === 'string' && c.length > 2);
                    }
                }
                setAvailableCourses(courses);
            })
            .catch(err => console.error("Failed to load live courses.", err));

        return () => window.removeEventListener('cfac_session_changed', handleSessionChange);
    }, []);

    const handleInputChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleFileChange = (e, type) => {
        const file = e.target.files[0];
        if (file && file.size > 5 * 1024 * 1024) {
            alert("File size must be less than 5MB");
            e.target.value = null;
            return;
        }
        if (type === 'photo') setPhotoFile(file);
        if (type === 'age_proof') setAgeProofFile(file);
    };

    // --- NEW: SMART IMAGE COMPRESSION ---
const compressImage = (file) => {
    return new Promise((resolve) => {
        if (!file || !file.type || !file.type.startsWith('image/')) {
            return resolve(file);
        }

        // Ultimate safeguard: If compression takes longer than 5 seconds, use the original file.
        const timeout = setTimeout(() => resolve(file), 5000);

        try {
            const reader = new FileReader();
            reader.onerror = () => { clearTimeout(timeout); resolve(file); };
            
            reader.onload = (event) => {
                const img = new Image();
                img.onerror = () => { clearTimeout(timeout); resolve(file); };
                
                img.onload = () => {
                    try {
                        const canvas = document.createElement('canvas');
                        const MAX_WIDTH = 800; 
                        let scaleSize = MAX_WIDTH / img.width;
                        if (scaleSize > 1) scaleSize = 1; 
                        
                        canvas.width = img.width * scaleSize;
                        canvas.height = img.height * scaleSize;
                        
                        const ctx = canvas.getContext('2d');
                        if (!ctx) throw new Error("Canvas context failed");
                        
                        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
                        
                        canvas.toBlob((blob) => {
                            clearTimeout(timeout);
                            if (blob) {
                                const safeName = (file.name || 'photo.jpg').replace(/\.[^/.]+$/, ".jpg");
                                const newFile = new File([blob], safeName, {
                                    type: 'image/jpeg',
                                    lastModified: Date.now(),
                                });
                                resolve(newFile);
                            } else {
                                resolve(file);
                            }
                        }, 'image/jpeg', 0.8); 
                    } catch (err) {
                        clearTimeout(timeout);
                        resolve(file);
                    }
                };
                img.src = event.target.result;
            };
            reader.readAsDataURL(file);
        } catch (err) {
            clearTimeout(timeout);
            resolve(file);
        }
    });
};

// --- NEW: DIRECT PHP FILE UPLOADER (Bypasses Firewall) ---
    const uploadFileViaPHP = async (file) => {
        if (!file) return null;
        
        const formData = new FormData();
        formData.append('file', file);
        
        try {
            // Points to the PHP script you placed in public_html/portal.cfac.in/
            const res = await fetch('https://portal.cfac.in/upload.php', {
                method: 'POST',
                body: formData
            });
            const data = await res.json();
            if (data.success) {
                return data.url; // Returns the saved path
            } else {
                console.error("PHP Upload Error:", data.error);
                return null;
            }
        } catch (err) {
            console.error("Network error during PHP upload:", err);
            return null;
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (isCurrentSessionLocked) {
            setMessage({ text: `Session ${selectedSession} is locked. New student enrollments are disabled for this session.`, type: 'error' });
            return;
        }
        if (!formData.selected_course) {
            setMessage({ text: 'Please select a course.', type: 'error' });
            return;
        }

        setLoading(true);
        setMessage({ text: '', type: '' });

        try {
            let stream = 'General';
            let class_grade = formData.selected_course;
            if (formData.selected_course.includes(' - ')) {
                const parts = formData.selected_course.split(' - ');
                stream = parts[0].trim();
                class_grade = parts[1].trim();
            }

            // 1. Upload files first using the lightweight PHP handler
            let uploadedPhotoUrl = null;
            let uploadedProofUrl = null;

            if (photoFile) {
                const compressedPhoto = await compressImage(photoFile);
                uploadedPhotoUrl = await uploadFileViaPHP(compressedPhoto);
            }
            
            if (ageProofFile) {
                const compressedProof = await compressImage(ageProofFile);
                uploadedProofUrl = await uploadFileViaPHP(compressedProof);
            }

            // 2. Build lightweight JSON payload with the returned URLs
            const payload = {
                ...formData,
                school_code: school.code,
                session_name: selectedSession,
                enrollment_status: 'Pending',
                stream: stream,
                class_grade: class_grade,
                photo_url: uploadedPhotoUrl,
                age_proof_url: uploadedProofUrl
            };
            delete payload.selected_course;

            // 3. SAFEGUARD: Add a strict timeout to prevent infinite hangs
            const controller = new AbortController();
            const timeoutId = setTimeout(() => controller.abort(), 20000);

            // 4. Submit the lightweight text data to the Node API
            const res = await fetch('https://cfac.in/api/students/json', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload),
                signal: controller.signal // Attach the timeout controller
            });
            
            clearTimeout(timeoutId); // Clear timeout if request succeeds early
            const data = await res.json();
            
            if (res.ok) {
                setMessage({ text: `Success! Application submitted for CFAC Verification. [Ref: ${data.reference_no}]`, type: 'success' });
                setFormData({
                    name: '', email: '', contact_phone: '', gender: '', dob: '', 
                    father_name: '', mother_name: '', father_occupation: '', mother_occupation: '', 
                    address: '', age_proof_type: 'Aadhaar Card', selected_course: '', password: generatePassword()
                });
                setPhotoFile(null);
                setAgeProofFile(null);
                document.getElementById('photo-upload').value = '';
                document.getElementById('age-proof-upload').value = '';
                window.scrollTo({ top: 0, behavior: 'smooth' });
            } else {
                setMessage({ text: data.error || 'Failed to register student.', type: 'error' });
            }
        } catch (error) {
            // Handle the specific AbortController timeout error cleanly
            if (error.name === 'AbortError') {
                setMessage({ text: 'Server connection timed out. Please check your internet and try again.', type: 'error' });
            } else {
                setMessage({ text: 'Network Error. Could not connect to the server.', type: 'error' });
            }
        } finally {
            setLoading(false); // This is now guaranteed to execute
        }
    };

    if (!school) return <div className="py-20 text-center text-blue-600 font-bold animate-pulse">Loading Enrollment Engine...</div>;

    return (
        <div className="max-w-4xl mx-auto space-y-6 animate-fade-in font-sans pb-12">
            
            <div className="bg-white p-6 md:p-8 rounded-3xl shadow-sm border border-slate-200 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 relative overflow-hidden">
                <div className="absolute top-0 right-0 w-64 h-64 bg-blue-50 rounded-full blur-3xl -translate-y-1/2 translate-x-1/3 opacity-60"></div>
                <div className="relative z-10">
                    <h2 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
                        <span className="text-3xl">📝</span> Direct Student Enrollment
                    </h2>
                    <p className="text-slate-500 font-medium mt-1">Submit new student applications for <span className="font-bold text-blue-600">{school.name}</span>.</p>
                </div>
            </div>

            {message.text && (
                <div className={`p-4 rounded-xl font-bold text-center shadow-sm border ${message.type === 'success' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-red-50 text-red-700 border-red-200'}`}>
                    {message.text}
                </div>
            )}

            {isCurrentSessionLocked && (
                <div className="p-4 sm:p-5 bg-amber-50 border-2 border-amber-300 rounded-2xl flex items-start gap-3.5 text-amber-900 shadow-sm animate-fade-in">
                    <span className="text-2xl mt-0.5">🔒</span>
                    <div>
                        <h4 className="font-black text-sm uppercase tracking-wider text-amber-900">Academic Session {selectedSession} is Officially Locked</h4>
                        <p className="text-xs font-semibold text-amber-800 mt-1 leading-relaxed">
                            This academic session has been finalized and locked by school administration. New student enrollments are disabled for Session {selectedSession}. To enroll new students, switch to an upcoming academic session (such as Session 2027) using the session dropdown in the top header.
                        </p>
                    </div>
                </div>
            )}

            <form onSubmit={handleSubmit} className="bg-white rounded-3xl shadow-xl border border-slate-200 overflow-hidden">
                
                {/* Section 1: Academic Details */}
                <div className="p-6 md:p-8 border-b border-slate-100 bg-slate-50/50">
                    <h3 className="text-sm font-black text-blue-600 uppercase tracking-widest mb-6">Academic Selection</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                            <label className="text-xs font-bold text-slate-500 uppercase">Target Institute</label>
                            <div className="w-full mt-1 p-3.5 bg-slate-100 border border-slate-200 rounded-xl font-black text-slate-700 cursor-not-allowed">
                                {school.name} ({school.code})
                            </div>
                        </div>
                        <div>
                            <label className="text-xs font-bold text-slate-500 uppercase">Select Course / Grade <span className="text-red-500">*</span></label>
                            <select required name="selected_course" value={formData.selected_course} onChange={handleInputChange} className="w-full mt-1 p-3.5 bg-white border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none font-bold text-slate-800 shadow-sm">
                                <option value="">-- Choose Authorized Course --</option>
                                {availableCourses.map(course => (
                                    <option key={course} value={course}>{course}</option>
                                ))}
                            </select>
                        </div>
                    </div>
                </div>

                {/* Section 2: Personal Details */}
                <div className="p-6 md:p-8 border-b border-slate-100">
                    <h3 className="text-sm font-black text-slate-400 uppercase tracking-widest mb-6">Student Information</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="md:col-span-2">
                            <label className="text-xs font-bold text-slate-500 uppercase">Full Name <span className="text-red-500">*</span></label>
                            <input required type="text" name="name" value={formData.name} onChange={handleInputChange} className="w-full mt-1 p-3.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none font-bold" placeholder="e.g. John Doe" />
                        </div>
                        <div>
                            <label className="text-xs font-bold text-slate-500 uppercase">Date of Birth <span className="text-red-500">*</span></label>
                            <input required type="date" name="dob" value={formData.dob} onChange={handleInputChange} className="w-full mt-1 p-3.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none font-bold text-slate-700" />
                        </div>
                        <div>
                            <label className="text-xs font-bold text-slate-500 uppercase">Gender <span className="text-red-500">*</span></label>
                            <select required name="gender" value={formData.gender} onChange={handleInputChange} className="w-full mt-1 p-3.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none font-bold text-slate-700">
                                <option value="">Select</option>
                                <option value="Male">Male</option>
                                <option value="Female">Female</option>
                                <option value="Other">Other</option>
                            </select>
                        </div>
                        <div>
                            <label className="text-xs font-bold text-slate-500 uppercase">Contact Phone <span className="text-red-500">*</span></label>
                            <input required type="tel" name="contact_phone" value={formData.contact_phone} onChange={handleInputChange} className="w-full mt-1 p-3.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none font-bold" placeholder="10-digit number" />
                        </div>
                        <div>
                            <label className="text-xs font-bold text-slate-500 uppercase">Email Address (Optional)</label>
                            <input type="email" name="email" value={formData.email} onChange={handleInputChange} className="w-full mt-1 p-3.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none font-bold" placeholder="Used for receipts & notices" />
                        </div>
                        <div className="md:col-span-2">
                            <label className="text-xs font-bold text-slate-500 uppercase">Full Residential Address <span className="text-red-500">*</span></label>
                            <textarea required name="address" rows="2" value={formData.address} onChange={handleInputChange} className="w-full mt-1 p-3.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none font-bold resize-none"></textarea>
                        </div>
                    </div>
                </div>

                {/* Section 3: Parent Details */}
                <div className="p-6 md:p-8 border-b border-slate-100 bg-slate-50/50">
                    <h3 className="text-sm font-black text-slate-400 uppercase tracking-widest mb-6">Parent / Guardian Information</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                            <label className="text-xs font-bold text-slate-500 uppercase">Father's Name</label>
                            <input type="text" name="father_name" value={formData.father_name} onChange={handleInputChange} className="w-full mt-1 p-3.5 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none font-medium" />
                        </div>
                        <div>
                            <label className="text-xs font-bold text-slate-500 uppercase">Father's Occupation</label>
                            <input type="text" name="father_occupation" value={formData.father_occupation} onChange={handleInputChange} className="w-full mt-1 p-3.5 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none font-medium" />
                        </div>
                        <div>
                            <label className="text-xs font-bold text-slate-500 uppercase">Mother's Name</label>
                            <input type="text" name="mother_name" value={formData.mother_name} onChange={handleInputChange} className="w-full mt-1 p-3.5 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none font-medium" />
                        </div>
                        <div>
                            <label className="text-xs font-bold text-slate-500 uppercase">Mother's Occupation</label>
                            <input type="text" name="mother_occupation" value={formData.mother_occupation} onChange={handleInputChange} className="w-full mt-1 p-3.5 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none font-medium" />
                        </div>
                    </div>
                </div>

                {/* Section 4: Documents */}
                <div className="p-6 md:p-8">
                    <h3 className="text-sm font-black text-slate-400 uppercase tracking-widest mb-6">Required Documents</h3>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-4">
                        {/* Photo Upload */}
                        <div className="bg-slate-50 p-5 rounded-2xl border border-slate-200">
                            <label className="text-xs font-black text-slate-700 uppercase block mb-3">Student Passport Photo</label>
                            <input id="photo-upload" type="file" accept="image/*" onChange={(e) => handleFileChange(e, 'photo')} className="w-full text-sm text-slate-500 file:mr-4 file:py-2.5 file:px-4 file:rounded-xl file:border-0 file:text-sm file:font-black file:bg-blue-100 file:text-blue-700 hover:file:bg-blue-200 cursor-pointer" />
                        </div>

                        {/* Age Proof Upload */}
                        <div className="bg-slate-50 p-5 rounded-2xl border border-slate-200">
                            <div className="flex gap-4 mb-3">
                                <label className="text-xs font-black text-slate-700 uppercase leading-loose">Age Proof Document</label>
                                <select name="age_proof_type" value={formData.age_proof_type} onChange={handleInputChange} className="text-xs p-1.5 border border-slate-300 rounded font-bold outline-none flex-1">
                                    <option value="Aadhaar Card">Aadhaar Card</option>
                                    <option value="Birth Certificate">Birth Certificate</option>
                                    <option value="School ID">School ID</option>
                                </select>
                            </div>
                            <input id="age-proof-upload" type="file" accept="image/*,.pdf" onChange={(e) => handleFileChange(e, 'age_proof')} className="w-full text-sm text-slate-500 file:mr-4 file:py-2.5 file:px-4 file:rounded-xl file:border-0 file:text-sm file:font-black file:bg-slate-200 file:text-slate-700 hover:file:bg-slate-300 cursor-pointer" />
                        </div>
                    </div>
                     <div className="bg-amber-50 p-4 rounded-xl border border-amber-200 text-amber-700 text-sm font-bold text-center mt-6">
                        ⚠️ Note: The Student Portal Password will be visible in your Registry only after CFAC HQ verifies and approves this application.
                    </div>
                </div>

                <div className="p-6 md:p-8 border-t border-slate-100 bg-slate-50 flex justify-end">
                    <button 
                        type="submit" 
                        disabled={loading || isCurrentSessionLocked} 
                        className="w-full md:w-auto bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 disabled:cursor-not-allowed text-white font-black px-12 py-4 rounded-xl shadow-lg transition-transform hover:-translate-y-0.5 disabled:hover:translate-y-0 text-lg flex items-center justify-center gap-3"
                    >
                        {isCurrentSessionLocked ? <><span>🔒</span> Session {selectedSession} Locked (Enrollment Disabled)</> : loading ? 'Processing...' : <><span>📝</span> Submit for CFAC Verification</>}
                    </button>
                </div>
            </form>
        </div>
    );
}