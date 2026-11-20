"use client";
import React, { useState, useEffect } from 'react';
import dynamic from 'next/dynamic';

// The REAL React-Quill imports for your Windows PC
const ReactQuill = dynamic(() => import('react-quill-new'), { ssr: false });
import 'react-quill-new/dist/quill.snow.css'; 

export default function LessonPlanCreator() {
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState({ text: '', type: '' });

  const [formData, setFormData] = useState({
    stream: 'Art & Craft', course_name: '', week_number: '1', topic: '',
    general_objectives: '', teaching_method: '', previous_knowledge: '',
    material_required: '', procedure: '', comprehensive_question: '', homework: '', video_link: ''
  });

  const [customField, setCustomField] = useState({ title: '', content: '' });

  // NEW: State for Multiple Photos & Compressor
  const [selectedFiles, setSelectedFiles] = useState([]);
  const [isCompressing, setIsCompressing] = useState(false);

  useEffect(() => {
    const fetchStreams = async () => {
      try {
        const response = await fetch('http://localhost:5000/api/streams');
        if (response.ok) {
          const data = await response.json();
          const courseNames = data.map(stream => stream.name);
          setCourses(courseNames);
          if (courseNames.length > 0) {
            setFormData(prev => ({ ...prev, course_name: courseNames[0] }));
          }
        }
      } catch (error) {
        console.error("Error fetching streams", error);
      }
    };
    fetchStreams();
  }, []);

  const handleChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });
  const handleQuillChange = (value, fieldName) => setFormData({ ...formData, [fieldName]: value });
  const handleCustomQuillChange = (value) => setCustomField({ ...customField, content: value });

  // =======================================================================
  // 📸 SMART INBUILT IMAGE COMPRESSOR
  // =======================================================================
  const compressImage = (file) => {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = (event) => {
        const img = new Image();
        img.src = event.target.result;
        img.onload = () => {
          const canvas = document.createElement('canvas');
          const MAX_WIDTH = 1200; 
          const scaleSize = MAX_WIDTH / img.width;
          
          canvas.width = MAX_WIDTH;
          canvas.height = img.height * scaleSize;
          
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          
          canvas.toBlob((blob) => {
            const newFile = new File([blob], file.name.replace(/\.[^/.]+$/, ".jpg"), {
              type: 'image/jpeg',
              lastModified: Date.now(),
            });
            resolve(newFile);
          }, 'image/jpeg', 0.7); 
        };
      };
    });
  };

  const handleMultipleFileChange = async (e) => {
    setIsCompressing(true);
    const files = Array.from(e.target.files);
    const compressedFiles = [];

    for (let file of files) {
      if (file.type.startsWith('image/')) {
        const compressed = await compressImage(file);
        compressedFiles.push(compressed);
      } else {
        compressedFiles.push(file); // Leave PDFs untouched
      }
    }
    
    setSelectedFiles(compressedFiles);
    setIsCompressing(false);
  };

  const hasContent = (htmlString) => {
      if (!htmlString) return false;
      return htmlString.replace(/<[^>]*>?/gm, '').trim().length > 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage({ text: '', type: '' });

    // 👉 AUDIT TRAIL: Get logged in admin
    const currentUser = JSON.parse(localStorage.getItem('cfac_user') || '{}');
    const adminName = currentUser.name || currentUser.full_name || 'Admin';
    const adminEmail = currentUser.email || 'System';

    const submitData = new FormData();
    
    // Inject Audit Trail
    submitData.append('admin_name', adminName);
    submitData.append('admin_email', adminEmail);

    Object.keys(formData).forEach(key => {
        if (key === 'procedure') {
            let finalProcedure = formData.procedure;
            if (customField.title || hasContent(customField.content)) {
                finalProcedure += `<br><br><h3 style="color: #1e3a8a; font-weight: bold; text-transform: uppercase; font-size: 14px;">${customField.title || 'Additional Information'}</h3><div>${customField.content}</div>`;
            }
            submitData.append(key, finalProcedure);
        } else {
            submitData.append(key, formData[key] || '');
        }
    });
    
    // NEW: Append multiple compressed files safely
    selectedFiles.forEach((file) => {
        submitData.append('lesson_file', file); 
    });

    try {
      const response = await fetch('http://localhost:5000/api/lesson-plans', {
        method: 'POST', body: submitData,
      });

      if (response.ok) {
        setMessage({ text: 'Lesson Plan successfully created!', type: 'success' });
        setFormData({
          ...formData, week_number: String(Number(formData.week_number) + 1),
          topic: '', general_objectives: '', teaching_method: '', previous_knowledge: '',
          material_required: '', procedure: '', comprehensive_question: '', homework: '', video_link: ''
        });
        setCustomField({ title: '', content: '' }); 
        setSelectedFiles([]);
        document.getElementById('fileInput').value = '';
        window.scrollTo(0,0);
      } else {
        const errorText = await response.text();
        console.error("Server Error Details:", errorText);
        try {
            const errorData = JSON.parse(errorText);
            setMessage({ text: `Database Error: ${errorData.error || 'Failed to save lesson.'}`, type: 'error' });
        } catch(err) {
            setMessage({ text: `Server Error. Please check F12 Console. Details: ${errorText.substring(0, 60)}...`, type: 'error' });
        }
      }
    } catch (error) {
      console.error(error);
      setMessage({ text: 'Network/Server connection error. Is the backend running?', type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  const quillModules = {
    toolbar: [['bold', 'italic', 'underline'], [{ 'list': 'ordered'}, { 'list': 'bullet' }], ['clean']]
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6 animate-fade-in pb-12 font-sans">
      <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 border-l-4 border-l-purple-600">
        <h2 className="text-2xl font-bold text-gray-800">Syllabus & Lesson Plan Creator</h2>
        <p className="text-gray-500 text-sm mt-1">Design weekly curriculums with rich-text formatting and compressed media.</p>
      </div>

      {message.text && (
        <div className={`p-4 rounded-lg font-bold shadow-sm ${message.type === 'success' ? 'bg-green-100 text-green-800 border border-green-200' : 'bg-red-100 text-red-800 border border-red-200'}`}>
          {message.text}
        </div>
      )}

      <form onSubmit={handleSubmit} className="bg-white p-8 rounded-xl shadow-sm border border-gray-200">
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8 p-4 bg-gray-50 rounded-lg border border-gray-200">
          <div>
            <label className="text-xs font-bold text-gray-600 uppercase">Stream</label>
            <select name="stream" value={formData.stream} onChange={handleChange} className="w-full mt-1 p-2 border rounded font-semibold outline-none focus:ring-2 focus:ring-blue-500">
              <option value="Art & Craft">Art & Craft</option>
              <option value="Dance">Dance</option>
              <option value="Vocal Music">Vocal Music</option>
              <option value="Instrumental Music">Instrumental Music</option>
              <option value="Drama">Drama</option>
            </select>
          </div>
          <div>
            <label className="text-xs font-bold text-gray-600 uppercase">Course / Year (Dynamic)</label>
            <select name="course_name" value={formData.course_name} onChange={handleChange} className="w-full mt-1 p-2 border rounded font-semibold text-blue-700 bg-blue-50 outline-none focus:ring-2 focus:ring-blue-500">
              {courses.length === 0 ? <option>Loading courses...</option> : courses.map(course => <option key={course} value={course}>{course}</option>)}
            </select>
          </div>
          <div>
            <label className="text-xs font-bold text-gray-600 uppercase">Week Number (1-48)</label>
            <input type="number" min="1" max="48" required name="week_number" value={formData.week_number} onChange={handleChange} className="w-full mt-1 p-2 border rounded font-bold text-center outline-none focus:ring-2 focus:ring-blue-500" />
          </div>
        </div>

        <div className="space-y-6">
          <div>
            <label className="text-xs font-bold text-gray-600 uppercase">Lesson Topic / Title</label>
            <input type="text" required name="topic" value={formData.topic} onChange={handleChange} className="w-full mt-1 p-3 border rounded-lg bg-gray-50 font-bold text-lg outline-none focus:ring-2 focus:ring-blue-500" />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-white">
              <label className="text-xs font-bold text-gray-600 uppercase mb-2 block">General Objectives</label>
              <ReactQuill theme="snow" modules={quillModules} value={formData.general_objectives} onChange={(v) => handleQuillChange(v, 'general_objectives')} className="h-32 mb-10" />
            </div>
            <div className="bg-white">
              <label className="text-xs font-bold text-gray-600 uppercase mb-2 block">Teaching Method</label>
              <ReactQuill theme="snow" modules={quillModules} value={formData.teaching_method} onChange={(v) => handleQuillChange(v, 'teaching_method')} className="h-32 mb-10" />
            </div>
            <div className="bg-white">
              <label className="text-xs font-bold text-gray-600 uppercase mb-2 block">Previous Knowledge Required</label>
              <ReactQuill theme="snow" modules={quillModules} value={formData.previous_knowledge} onChange={(v) => handleQuillChange(v, 'previous_knowledge')} className="h-24 mb-10" />
            </div>
            <div className="bg-white">
              <label className="text-xs font-bold text-gray-600 uppercase mb-2 block">Materials Required</label>
              <ReactQuill theme="snow" modules={quillModules} value={formData.material_required} onChange={(v) => handleQuillChange(v, 'material_required')} className="h-24 mb-10" />
            </div>
          </div>

          <div className="bg-white mt-4">
            <label className="text-xs font-bold text-gray-600 uppercase mb-2 block">Procedure (Classwork Details)</label>
            <ReactQuill theme="snow" modules={quillModules} value={formData.procedure} onChange={(v) => handleQuillChange(v, 'procedure')} className="h-48 mb-12" />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-white">
              <label className="text-xs font-bold text-gray-600 uppercase mb-2 block">Comprehensive Question</label>
              <ReactQuill theme="snow" modules={quillModules} value={formData.comprehensive_question} onChange={(v) => handleQuillChange(v, 'comprehensive_question')} className="h-24 mb-10" />
            </div>
            <div className="bg-white">
              <label className="text-xs font-bold text-gray-600 uppercase mb-2 block">Homework Assignment</label>
              <ReactQuill theme="snow" modules={quillModules} value={formData.homework} onChange={(v) => handleQuillChange(v, 'homework')} className="h-24 mb-10" />
            </div>
          </div>
        </div>

        {/* --- CUSTOM FIELD --- */}
        <div className="mt-8 p-6 bg-purple-50 rounded-xl border border-purple-200 shadow-sm">
            <h3 className="font-bold text-purple-900 mb-4 flex items-center gap-2">✨ Add a Custom Field (Optional)</h3>
            <div className="grid grid-cols-1 gap-6">
                <div>
                    <label className="text-xs font-bold text-purple-800 uppercase block mb-1">Custom Field Heading</label>
                    <input type="text" placeholder="e.g. Activity Instructions, Assessment Criteria..." value={customField.title} onChange={e => setCustomField({...customField, title: e.target.value})} className="w-full p-3 border border-purple-300 rounded-lg outline-none focus:ring-2 focus:ring-purple-500 font-bold" />
                </div>
                <div className="bg-white rounded-lg">
                    <label className="text-xs font-bold text-purple-800 uppercase block mb-2 mt-2 ml-2">Custom Field Content</label>
                    <ReactQuill theme="snow" modules={quillModules} value={customField.content} onChange={handleCustomQuillChange} className="h-32 mb-10 border-none" />
                </div>
            </div>
        </div>

        {/* --- NEW MEDIA UPLOAD UI --- */}
        <div className="mt-8 p-6 bg-blue-50 rounded-xl border border-blue-200 grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="border-2 border-dashed border-blue-300 bg-white rounded-xl p-6 text-center transition-all hover:bg-blue-50/50">
            <input type="file" multiple id="fileInput" onChange={handleMultipleFileChange} className="hidden" accept="image/*,.pdf" />
            <label htmlFor="fileInput" className="cursor-pointer flex flex-col items-center">
                <span className="text-3xl mb-2">📸</span>
                <span className="font-bold text-blue-800 mb-1">Select Multiple Photos or PDFs</span>
                <span className="text-[10px] text-gray-500 font-bold uppercase tracking-widest">Images auto-compress for mobile apps</span>
            </label>
            
            {isCompressing && (
                <div className="mt-4 text-xs font-bold text-blue-600 animate-pulse">
                    ⏳ Compressing images... please wait.
                </div>
            )}

            {selectedFiles.length > 0 && !isCompressing && (
                <div className="mt-4 flex flex-wrap gap-2 justify-center">
                    {selectedFiles.map((file, idx) => (
                        <div key={idx} className="bg-blue-100 text-blue-800 text-[10px] font-bold px-2 py-1 rounded border border-blue-200 truncate max-w-[150px]">
                            {file.name} ({(file.size / 1024 / 1024).toFixed(2)} MB)
                        </div>
                    ))}
                </div>
            )}
          </div>
          <div className="flex flex-col justify-center">
            <label className="text-xs font-bold text-blue-800 uppercase flex items-center gap-2">🎥 Video Link (Optional)</label>
            <input type="url" name="video_link" value={formData.video_link} onChange={handleChange} className="w-full mt-2 p-3 bg-white border border-blue-200 rounded-lg outline-none focus:ring-2 focus:ring-blue-500" placeholder="https://youtube.com/..." />
          </div>
        </div>

        <button type="submit" disabled={loading || isCompressing} className="w-full mt-8 bg-purple-600 hover:bg-purple-700 disabled:bg-gray-400 text-white font-bold py-4 rounded-xl shadow-lg transition-transform transform hover:-translate-y-1 text-lg">
          {loading ? 'Saving with Formatting...' : isCompressing ? 'Compressing Files...' : '💾 Save Weekly Lesson Plan'}
        </button>
      </form>
    </div>
  );
}