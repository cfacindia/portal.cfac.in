"use client";
import React, { useState, useEffect, useMemo, useCallback } from 'react';
import dynamic from 'next/dynamic';
import 'react-quill-new/dist/quill.snow.css';

const ReactQuill = dynamic(() => import('react-quill-new'), { ssr: false });

export default function LessonPlanViewer() {
  const [lessons, setLessons] = useState([]);
  const [courses, setCourses] = useState([]); 
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState(null); // Added to prevent infinite loading screens
  const [selectedCourse, setSelectedCourse] = useState('');
  
  const [activeModal, setActiveModal] = useState(null);
  const [isEditing, setIsEditing] = useState(false);
  const [editData, setEditData] = useState(null);
  const [saving, setSaving] = useState(false);

  const [selectedFiles, setSelectedFiles] = useState([]);
  const [isCompressing, setIsCompressing] = useState(false);

  const fetchAllData = async () => {
    try {
      const [lessonsRes, streamsRes] = await Promise.all([
        fetch('http://localhost:5000/api/lesson-plans'),
        fetch('http://localhost:5000/api/streams')
      ]);
      
      if (lessonsRes.ok) {
        setLessons(await lessonsRes.json());
      } else {
        setFetchError("Failed to load lesson plans from server.");
      }

      if (streamsRes.ok) {
        const streamData = await streamsRes.json();
        const names = streamData.map(s => s.name || "Unnamed Course");
        
        // ✨ Eliminates duplicate keys (like two '7th Year' courses)
        const uniqueNames = [...new Set(names)];
        setCourses(uniqueNames);
        
        if (uniqueNames.length > 0) setSelectedCourse(uniqueNames[0]);
      }
    } catch (error) {
      console.error("Error fetching data:", error);
      setFetchError("Network error: Could not connect to API.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchAllData(); }, []);

  // --- MEMOIZED DATA MAP (Eliminates O(N) Loop Lag / Browser Freezing) ---
  const lessonsMap = useMemo(() => {
    const map = new Map();
    lessons.forEach(l => {
      if (l.course_name === selectedCourse || selectedCourse === '') {
        if (!map.has(l.week_number)) {
          map.set(l.week_number, l);
        }
      }
    });
    return map;
  }, [lessons, selectedCourse]);

  // --- DYNAMIC DATE CALCULATOR ---
  const getDatesForWeek = useCallback((weekNum) => {
    const currentYear = new Date().getFullYear();
    const sessionStart = new Date(currentYear, 0, 1); 
    
    const weekStart = new Date(sessionStart);
    weekStart.setDate(sessionStart.getDate() + (weekNum - 1) * 7);
    
    const weekEnd = new Date(weekStart);
    weekEnd.setDate(weekStart.getDate() + 6);
    
    const formatDate = (date) => date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    return `${formatDate(weekStart)} - ${formatDate(weekEnd)}`;
  }, []);

  const modalImages = useMemo(() => {
    return activeModal?.file_path ? activeModal.file_path.split(',').map(s => s.trim()).filter(s => s !== '') : [];
  }, [activeModal]);

  const getEmbedUrl = useCallback((url) => {
    if (!url) return null;
    if (url.includes('youtube.com/watch?v=')) return url.replace('watch?v=', 'embed/');
    if (url.includes('youtu.be/')) return url.replace('youtu.be/', 'youtube.com/embed/');
    return url;
  }, []);

  const hasContent = useCallback((htmlString) => {
    if (!htmlString) return false;
    return htmlString.replace(/<[^>]*>?/gm, '').trim().length > 0;
  }, []);

  const handleEditClick = () => {
    let parsedSections = [];
    
    if (activeModal.dynamic_sections) {
        try { 
            parsedSections = typeof activeModal.dynamic_sections === 'string' 
                ? JSON.parse(activeModal.dynamic_sections) 
                : activeModal.dynamic_sections; 
        } catch(e){}
    } else {
        if (hasContent(activeModal.general_objectives)) parsedSections.push({ id: Date.now()+1, title: 'General Objectives', content: activeModal.general_objectives });
        if (hasContent(activeModal.teaching_method)) parsedSections.push({ id: Date.now()+2, title: 'Teaching Method', content: activeModal.teaching_method });
        if (hasContent(activeModal.previous_knowledge)) parsedSections.push({ id: Date.now()+3, title: 'Previous Knowledge', content: activeModal.previous_knowledge });
        if (hasContent(activeModal.material_required)) parsedSections.push({ id: Date.now()+4, title: 'Materials Required', content: activeModal.material_required });
        if (hasContent(activeModal.procedure)) parsedSections.push({ id: Date.now()+5, title: 'Classwork Procedure', content: activeModal.procedure });
        if (hasContent(activeModal.comprehensive_question)) parsedSections.push({ id: Date.now()+6, title: 'Comprehensive Question', content: activeModal.comprehensive_question });
        if (hasContent(activeModal.homework)) parsedSections.push({ id: Date.now()+7, title: 'Homework Assignment', content: activeModal.homework });
    }
    
    setEditData({ ...activeModal, dynamic_sections_array: parsedSections }); 
    setSelectedFiles([]); 
    setIsEditing(true);
  };

  const handleEditChange = useCallback((e) => setEditData(prev => ({ ...prev, [e.target.name]: e.target.value })), []);
  
  const addSection = useCallback(() => {
      setEditData(prev => ({
          ...prev,
          dynamic_sections_array: [...(prev.dynamic_sections_array || []), { id: Date.now(), title: '', content: '' }]
      }));
  }, []);

  const updateSectionTitle = useCallback((index, value) => {
      setEditData(prev => {
        const newSections = [...prev.dynamic_sections_array];
        newSections[index].title = value; 
        return { ...prev, dynamic_sections_array: newSections };
      });
  }, []);

  const updateSectionContent = useCallback((index, value) => {
      setEditData(prev => {
        const newSections = [...prev.dynamic_sections_array];
        newSections[index].content = value;
        return { ...prev, dynamic_sections_array: newSections };
      });
  }, []);

  const removeSection = useCallback((index) => {
      setEditData(prev => {
        const newSections = prev.dynamic_sections_array.filter((_, i) => i !== index);
        return { ...prev, dynamic_sections_array: newSections };
      });
  }, []);
  
  const compressImage = (file) => {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = (event) => {
        const img = new window.Image();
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
        compressedFiles.push(await compressImage(file));
      } else {
        compressedFiles.push(file); 
      }
    }
    setSelectedFiles(compressedFiles);
    setIsCompressing(false);
  };

  const submitEdit = async (e) => {
    e.preventDefault();
    setSaving(true);
    
    const submitData = new FormData();
    Object.keys(editData).forEach(key => {
      if(key !== 'file_path' && key !== 'dynamic_sections_array' && key !== 'dynamic_sections') {
        submitData.append(key, editData[key] || '');
      }
    });

    if (editData.dynamic_sections_array) {
        submitData.append('dynamic_sections', JSON.stringify(editData.dynamic_sections_array));
    }

    const currentUser = JSON.parse(localStorage.getItem('cfac_user') || '{}');
    submitData.append('admin_name', currentUser.name || currentUser.full_name || 'Admin');
    submitData.append('admin_email', currentUser.email || 'System');

    selectedFiles.forEach((file) => {
        submitData.append('lesson_file', file); 
    });

    try {
      const res = await fetch(`http://localhost:5000/api/lesson-plans/${editData.id}`, {
        method: 'PUT',
        body: submitData
      });
      if (res.ok) {
        alert("Lesson updated successfully!");
        setIsEditing(false);
        setActiveModal(null); 
        fetchAllData(); 
      } else {
        alert("Failed to update.");
      }
    } catch (err) {
      alert("Server error.");
    } finally {
      setSaving(false);
    }
  };

  const quillModules = useMemo(() => ({ toolbar: [['bold', 'italic', 'underline'], [{'list': 'ordered'}, {'list': 'bullet'}], ['clean']] }), []);

  return (
    <div className="max-w-7xl mx-auto space-y-6 animate-fade-in relative">
      
      <div className="flex flex-col sm:flex-row gap-4 bg-white p-4 rounded-xl border border-gray-100 shadow-sm">
        <a href="/dashboard/lesson-plans" className="flex-1 bg-gray-50 border border-gray-200 text-gray-700 hover:bg-gray-100 text-center py-3 rounded-lg font-bold transition-colors">
          ✍️ Create New Lesson
        </a>
        <a href="/dashboard/lesson-plans/view" className="flex-1 bg-blue-600 text-white text-center py-3 rounded-lg font-bold shadow-md transition-colors">
          👁️ Manage & View Lessons
        </a>
      </div>

      <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 border-l-4 border-l-blue-600 flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-gray-800">Admin Syllabus Viewer</h2>
          <p className="text-gray-500 text-sm mt-1">View and edit all lessons across all weeks.</p>
        </div>
      </div>

      <div className="flex gap-2 overflow-x-auto pb-2">
        {courses.length === 0 && !loading && !fetchError && (
            <div className="text-orange-500 font-bold p-2">Warning: No courses found in database.</div>
        )}
        {courses.map((course, index) => (
          <button 
            key={`${course}-${index}`} 
            onClick={() => setSelectedCourse(course)}
            className={`px-6 py-2 rounded-full font-bold text-sm transition-colors whitespace-nowrap ${selectedCourse === course ? 'bg-blue-600 text-white shadow-md' : 'bg-white text-gray-600 border hover:bg-gray-50'}`}
          >
            {course}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="text-center p-12">
            <p className="font-bold text-gray-500 animate-pulse">Loading curriculum...</p>
        </div>
      ) : fetchError ? (
        <div className="text-center p-12 bg-red-50 border border-red-200 rounded-xl">
            <p className="font-bold text-red-600 text-lg mb-2">⚠️ Connection Error</p>
            <p className="text-red-500">{fetchError}</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {Array.from({ length: 52 }, (_, i) => i + 1).map((weekNum) => {
            const lesson = lessonsMap.get(weekNum);

            return (
              <div key={weekNum} className="bg-white rounded-xl border border-blue-100 shadow-md hover:shadow-lg flex flex-col overflow-hidden transition-all">
                <div className="bg-blue-900 p-3 text-white flex justify-between items-center">
                  <span className="font-bold text-sm">
                    Week {weekNum} <span className="text-blue-200 font-medium ml-1 text-xs">({getDatesForWeek(weekNum)})</span>
                  </span>
                </div>

                <div className="p-5 flex-1 flex flex-col">
                  {lesson ? (
                    <>
                      <h3 className="text-lg font-bold mb-3 text-gray-900">{lesson.topic}</h3>
                      
                      {/* FAST LAZY-LOADED PREVIEW LOGIC */}
                      {lesson.video_link ? (
                        <div className="h-32 mb-4 rounded-lg overflow-hidden border relative group bg-gray-900 flex items-center justify-center">
                          <div className="absolute inset-0 z-10"></div> 
                          <iframe src={getEmbedUrl(lesson.video_link)} className="w-full h-full opacity-90" loading="lazy" allowFullScreen title="Video Preview"></iframe>
                          <div className="absolute bg-red-600 text-white px-2 py-1 rounded text-xs font-bold shadow-lg z-20">▶ Video</div>
                        </div>
                      ) : lesson.file_path ? (
                        <div className="h-32 mb-4 rounded-lg overflow-hidden border relative group bg-gray-100">
                          <img 
                            src={`http://localhost:5000/api${lesson.file_path.split(',')[0].trim()}`} 
                            alt="Preview" 
                            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105" 
                            loading="lazy"
                          />
                          {lesson.file_path.split(',').length > 1 && (
                              <div className="absolute bottom-2 right-2 bg-black/80 backdrop-blur-sm text-white text-[10px] font-bold px-2 py-1 rounded-md shadow z-10">
                                  +{lesson.file_path.split(',').length - 1} Photos
                              </div>
                          )}
                        </div>
                      ) : null}

                      <div className="mt-auto pt-4">
                        <button 
                          onClick={() => { setActiveModal(lesson); setIsEditing(false); }}
                          className="w-full py-2 rounded-lg font-bold text-sm transition-colors bg-blue-100 text-blue-700 hover:bg-blue-600 hover:text-white"
                        >
                          👁️ View Lesson
                        </button>
                      </div>
                    </>
                  ) : (
                    <div className="flex-1 flex items-center justify-center text-center text-gray-400 font-medium italic text-sm">
                      No lesson plan available.
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* THE VIEW/EDIT MODAL */}
      {activeModal && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-5xl max-h-[90vh] overflow-y-auto relative">
            
            <div className="sticky top-0 bg-white border-b border-gray-100 p-6 flex justify-between items-center z-20">
              <div>
                <span className="text-blue-600 font-bold text-sm uppercase">
                  Week {activeModal.week_number} <span className="text-gray-500 font-medium">({getDatesForWeek(activeModal.week_number)})</span> • {activeModal.course_name}
                </span>
                <h2 className="text-2xl font-bold text-gray-900 mt-1">{isEditing ? 'Editing Lesson Plan' : activeModal.topic}</h2>
              </div>
              <div className="flex items-center gap-4">
                {!isEditing && (
                  <button onClick={handleEditClick} className="bg-orange-100 text-orange-700 hover:bg-orange-200 px-4 py-2 rounded-lg font-bold text-sm">
                    ✏️ Edit Lesson
                  </button>
                )}
                <button onClick={() => setActiveModal(null)} className="text-gray-400 hover:text-red-500 font-bold text-3xl transition-colors">&times;</button>
              </div>
            </div>

            <div className="p-8">
              {isEditing ? (
                <form onSubmit={submitEdit} className="space-y-6">
                  <div>
                    <label className="text-xs font-bold text-gray-600 uppercase">Lesson Topic</label>
                    <input type="text" required name="topic" value={editData.topic} onChange={handleEditChange} className="w-full mt-1 p-3 border rounded-lg font-bold shadow-sm" />
                  </div>
                  
                  <div className="bg-white p-6 rounded-xl border shadow-sm mt-6">
                      <div className="flex justify-between items-end mb-6 border-b pb-4">
                          <div>
                              <h3 className="text-lg font-bold text-gray-800">Dynamic Lesson Sections</h3>
                              <p className="text-xs text-gray-500">Add custom headings and content blocks for this lesson.</p>
                          </div>
                          <button type="button" onClick={addSection} className="bg-blue-100 text-blue-700 hover:bg-blue-200 px-4 py-2 rounded-lg text-sm font-bold transition-colors shadow-sm">
                              + Add Section
                          </button>
                      </div>

                      <div className="space-y-8">
                          {(editData.dynamic_sections_array || []).map((section, idx) => (
                              <div key={section.id || idx} className="p-4 bg-gray-50 rounded-xl border border-gray-200 relative shadow-sm">
                                  <button type="button" onClick={() => removeSection(idx)} className="absolute top-4 right-4 text-red-500 hover:text-red-700 font-bold bg-red-50 hover:bg-red-100 p-2 rounded-lg text-xs transition-colors z-10">
                                      🗑️ Remove
                                  </button>
                                  
                                  <div className="mb-4 pr-24">
                                      <label className="text-xs font-bold text-gray-600 uppercase">Section Heading</label>
                                      <input 
                                          type="text" 
                                          required 
                                          value={section.title || ''} 
                                          onChange={(e) => updateSectionTitle(idx, e.target.value)} 
                                          className="w-full mt-1 p-3 border rounded-lg font-bold text-gray-800 shadow-sm focus:ring-2 focus:ring-blue-500 outline-none transition-shadow" 
                                          placeholder="e.g. Classwork Procedure, Task, Homework..."
                                      />
                                  </div>
                                  
                                  <div>
                                      <label className="text-xs font-bold text-gray-600 uppercase">Content</label>
                                      <div className="bg-white rounded-lg mt-1 shadow-sm">
                                          <ReactQuill 
                                              theme="snow" 
                                              modules={quillModules} 
                                              value={section.content || ''} 
                                              onChange={(val) => updateSectionContent(idx, val)} 
                                              className="h-48 mb-10" 
                                          />
                                      </div>
                                  </div>
                              </div>
                          ))}
                          {(!editData.dynamic_sections_array || editData.dynamic_sections_array.length === 0) && (
                              <div className="text-center p-12 border-2 border-dashed rounded-xl text-gray-400 font-bold bg-gray-50">
                                  No sections added. Click "+ Add Section" above to start building your lesson plan.
                              </div>
                          )}
                      </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-8 p-6 bg-gray-50 rounded-xl border">
                    <div>
                      <label className="text-xs font-bold text-blue-800 uppercase flex items-center gap-2">Replace Images/Docs (Optional)</label>
                      <input type="file" multiple onChange={handleMultipleFileChange} className="w-full mt-2 p-2 border rounded bg-white shadow-sm" accept=".jpg,.jpeg,.png,.pdf" />
                      {isCompressing && <p className="text-xs font-bold text-blue-600 animate-pulse mt-2">⏳ Compressing images...</p>}
                      {selectedFiles.length > 0 && !isCompressing && <p className="text-xs font-bold text-emerald-600 mt-2">✓ {selectedFiles.length} files compressed and ready.</p>}
                    </div>
                    <div>
                      <label className="text-xs font-bold text-blue-800 uppercase">Update Video Link</label>
                      <input type="url" name="video_link" value={editData.video_link} onChange={handleEditChange} className="w-full mt-2 p-2 border rounded bg-white shadow-sm" />
                    </div>
                  </div>

                  <div className="flex gap-4 pt-6 border-t mt-6">
                    <button type="button" onClick={() => setIsEditing(false)} className="flex-1 bg-gray-200 text-gray-700 font-bold py-3 rounded-xl hover:bg-gray-300 transition-colors">Cancel</button>
                    <button type="submit" disabled={saving || isCompressing} className="flex-1 bg-orange-600 hover:bg-orange-700 disabled:bg-gray-400 text-white font-bold py-3 rounded-xl shadow-md transition-colors">{saving ? 'Saving...' : '💾 Save Changes'}</button>
                  </div>
                </form>
              ) : (
                <div className="space-y-8 pb-10">
                  
                  {activeModal.video_link && (
                    <div className="w-full max-w-4xl mx-auto rounded-xl overflow-hidden border border-gray-200 relative bg-gray-900 aspect-video shadow-md">
                      <iframe src={getEmbedUrl(activeModal.video_link)} className="w-full h-full" allowFullScreen loading="lazy"></iframe>
                    </div>
                  )}

                  {modalImages.length > 0 && (
                    <div className="w-full max-w-4xl mx-auto mt-6">
                      <div className="flex gap-4 overflow-x-auto pb-4 snap-x">
                        {modalImages.map((img, idx) => (
                          <div key={idx} className="relative h-64 min-w-[80%] md:min-w-[60%] rounded-xl shadow-sm border border-gray-200 bg-gray-50 snap-center overflow-hidden flex-shrink-0">
                            <img 
                              src={`http://localhost:5000/api${img}`} 
                              alt={`Lesson Content ${idx + 1}`} 
                              className="w-full h-full object-contain" 
                              loading="lazy"
                            />
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {(() => {
                      let sectionsToRender = [];
                      if (activeModal.dynamic_sections) {
                          try { sectionsToRender = typeof activeModal.dynamic_sections === 'string' ? JSON.parse(activeModal.dynamic_sections) : activeModal.dynamic_sections; } catch(e){}
                      } else {
                          if (hasContent(activeModal.general_objectives)) sectionsToRender.push({ id: 1, title: 'General Objectives', content: activeModal.general_objectives });
                          if (hasContent(activeModal.teaching_method)) sectionsToRender.push({ id: 2, title: 'Teaching Method', content: activeModal.teaching_method });
                          if (hasContent(activeModal.previous_knowledge)) sectionsToRender.push({ id: 3, title: 'Previous Knowledge', content: activeModal.previous_knowledge });
                          if (hasContent(activeModal.material_required)) sectionsToRender.push({ id: 4, title: 'Materials Required', content: activeModal.material_required });
                          if (hasContent(activeModal.procedure)) sectionsToRender.push({ id: 5, title: 'Classwork Procedure', content: activeModal.procedure });
                          if (hasContent(activeModal.comprehensive_question)) sectionsToRender.push({ id: 6, title: 'Comprehensive Question', content: activeModal.comprehensive_question });
                          if (hasContent(activeModal.homework)) sectionsToRender.push({ id: 7, title: 'Homework Assignment', content: activeModal.homework });
                      }

                      return (
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-8">
                              {sectionsToRender.map((section, idx) => {
                                  return (
                                      <div key={section.id || idx} className={`${idx % 2 === 0 ? 'bg-blue-50/50 border-blue-100' : 'bg-gray-50/50 border-gray-100'} p-6 rounded-xl border shadow-sm`}>
                                          <h3 className="text-lg font-extrabold text-blue-900 border-b-2 border-blue-100 pb-2 mb-3 uppercase tracking-wide">
                                              {section.title || 'Untitled Section'}
                                          </h3>
                                          <div className="ql-editor p-0 text-gray-800 leading-relaxed" dangerouslySetInnerHTML={{ __html: section.content || '' }} />
                                      </div>
                                  );
                              })}
                              {sectionsToRender.length === 0 && (
                                  <div className="col-span-1 md:col-span-2 text-center py-12 text-gray-500 italic border-2 border-dashed rounded-xl bg-gray-50">
                                      No text content available for this lesson.
                                  </div>
                              )}
                          </div>
                      );
                  })()}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}