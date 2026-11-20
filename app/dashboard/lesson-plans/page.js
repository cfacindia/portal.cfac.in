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

  // 1. FORMDATA: Stripped down to only the core metadata
  const [formData, setFormData] = useState({
    stream: 'Art & Craft', course_name: '', week_number: '1', topic: '', video_link: ''
  });

  // 2. NEW DYNAMIC SECTIONS STATE: This replaces all the hardcoded fields
  const [sections, setSections] = useState([
    { id: Date.now(), title: 'General Objectives', content: '' },
    { id: Date.now() + 1, title: 'Procedure', content: '' }
  ]);

  // State for Multiple Photos & Compressor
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

  // =======================================================================
  // 🚀 DYNAMIC FIELD HANDLERS
  // =======================================================================
  const addSection = () => {
    setSections([...sections, { id: Date.now(), title: '', content: '' }]);
  };

  const removeSection = (id) => {
    setSections(sections.filter(section => section.id !== id));
  };

  const updateSectionTitle = (id, newTitle) => {
    setSections(sections.map(section => section.id === id ? { ...section, title: newTitle } : section));
  };

  const updateSectionContent = (id, newContent) => {
    setSections(sections.map(section => section.id === id ? { ...section, content: newContent } : section));
  };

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

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage({ text: '', type: '' });

    // 🔒 AUDIT TRAIL: Get logged in admin
    const currentUser = JSON.parse(localStorage.getItem('cfac_user') || '{}');
    const adminName = currentUser.name || currentUser.full_name || 'Admin';
    const adminEmail = currentUser.email || 'System';

    const submitData = new FormData();
    
    // Inject Audit Trail
    submitData.append('admin_name', adminName);
    submitData.append('admin_email', adminEmail);

    // Append standard form data
    Object.keys(formData).forEach(key => {
        submitData.append(key, formData[key] || '');
    });
    
    // 🚀 NEW: Compress the entire dynamic array into a single JSON string and send it
    submitData.append('dynamic_sections', JSON.stringify(sections));

    // Append multiple compressed files safely
    selectedFiles.forEach((file) => {
        submitData.append('lesson_file', file); 
    });

    try {
      const response = await fetch('http://localhost:5000/api/lesson-plans', {
        method: 'POST', body: submitData,
      });

      if (response.ok) {
        setMessage({ text: 'Lesson Plan successfully created!', type: 'success' });
        // Reset everything for the next week
        setFormData({
          ...formData, week_number: String(Number(formData.week_number) + 1),
          topic: '', video_link: ''
        });
        // Reset to default two blocks
        setSections([
            { id: Date.now(), title: 'General Objectives', content: '' },
            { id: Date.now() + 1, title: 'Procedure', content: '' }
        ]);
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
        <h2 className="text-2xl font-bold text-gray-800">Dynamic Syllabus Creator</h2>
        <p className="text-gray-500 text-sm mt-1">Design flexible weekly curriculums with custom headings and rich-text formatting.</p>
      </div>

      {message.text && (
        <div className={`p-4 rounded-lg font-bold shadow-sm ${message.type === 'success' ? 'bg-green-100 text-green-800 border border-green-200' : 'bg-red-100 text-red-800 border border-red-200'}`}>
          {message.text}
        </div>
      )}

      <form onSubmit={handleSubmit} className="bg-white p-8 rounded-xl shadow-sm border border-gray-200">
        
        {/* TOP METADATA BAR (Stream, Course, Week) */}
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
            <label className="text-xs font-bold text-gray-600 uppercase">Week Number (1-52)</label>
            <input type="number" min="1" max="52" required name="week_number" value={formData.week_number} onChange={handleChange} className="w-full mt-1 p-2 border rounded font-bold text-center outline-none focus:ring-2 focus:ring-blue-500" />
          </div>
        </div>

        <div>
          <label className="text-xs font-bold text-gray-600 uppercase">Lesson Topic / Title</label>
          <input type="text" required name="topic" value={formData.topic} onChange={handleChange} className="w-full mt-1 mb-8 p-3 border rounded-lg bg-gray-50 font-bold text-lg outline-none focus:ring-2 focus:ring-blue-500" />
        </div>

        {/* ========================================================= */}
        {/* DYNAMIC SECTIONS BUILDER */}
        {/* ========================================================= */}
        <div className="space-y-6">
          {sections.map((section, index) => (
            <div key={section.id} className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm relative transition-all hover:shadow-md">
              
              {/* Show Remove button only if there is more than 1 section */}
              {sections.length > 1 && (
                <button type="button" onClick={() => removeSection(section.id)} className="absolute top-4 right-4 text-red-500 hover:text-red-700 font-bold text-xs uppercase flex items-center gap-1 bg-red-50 px-2 py-1 rounded">
                  ✖ Remove Block
                </button>
              )}

              <label className="text-xs font-bold text-purple-800 uppercase block mb-2">Section Heading</label>
              <input 
                type="text" 
                required 
                value={section.title} 
                onChange={(e) => updateSectionTitle(section.id, e.target.value)} 
                placeholder="e.g., Vocal Warmups, Assessment Criteria, Materials Required..." 
                className="w-full mb-4 p-3 border border-purple-200 rounded-lg outline-none focus:ring-2 focus:ring-purple-500 font-bold text-lg text-gray-800" 
              />

              <label className="text-xs font-bold text-gray-600 uppercase mb-2 block">Content</label>
              <ReactQuill 
                theme="snow" 
                modules={quillModules} 
                value={section.content} 
                onChange={(v) => updateSectionContent(section.id, v)} 
                className="h-48 mb-10" 
              />
            </div>
          ))}

          {/* ADD NEW SECTION BUTTON */}
          <button type="button" onClick={addSection} className="w-full py-5 border-2 border-dashed border-purple-300 text-purple-700 font-bold rounded-xl hover:bg-purple-50 transition-colors flex justify-center items-center gap-2 text-lg">
            ➕ Add Another Section
          </button>
        </div>

        {/* --- MEDIA UPLOAD UI --- */}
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
            <label className="text-xs font-bold text-blue-800 uppercase flex items-center gap-2">🔗 Video Link (Optional)</label>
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