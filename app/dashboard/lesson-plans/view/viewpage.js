"use client";
import React, { useState, useEffect } from 'react';
import dynamic from 'next/dynamic';
import 'react-quill-new/dist/quill.snow.css';

const ReactQuill = dynamic(() => import('react-quill-new'), { ssr: false });

export default function LessonPlanViewer() {
  const [lessons, setLessons] = useState([]);
  const [courses, setCourses] = useState([]); 
  const [loading, setLoading] = useState(true);
  const [selectedCourse, setSelectedCourse] = useState('');
  
  const [activeModal, setActiveModal] = useState(null);
  const [isEditing, setIsEditing] = useState(false);
  const [editData, setEditData] = useState(null);
  const [editFile, setEditFile] = useState(null);
  const [saving, setSaving] = useState(false);

  const getCurrentWeek = () => {
    const now = new Date();
    const start = new Date(now.getFullYear(), 0, 1);
    return Math.floor((now - start) / (1000 * 60 * 60 * 24 * 7)) + 1;
  };
  const currentWeek = getCurrentWeek();

  const fetchAllData = async () => {
    try {
      const [lessonsRes, streamsRes] = await Promise.all([
        fetch('http://localhost:5000/api/lesson-plans'),
        fetch('http://localhost:5000/api/streams')
      ]);
      
      if (lessonsRes.ok) setLessons(await lessonsRes.json());
      if (streamsRes.ok) {
        const streamData = await streamsRes.json();
        // FIX: Ensuring we always have at least one valid string
        const names = streamData.map(s => s.name || "Unnamed Course");
        setCourses(names);
        
        // FIX: Only set a selected course if there actually is one
        if (names.length > 0) {
            setSelectedCourse(names[0]);
        }
      }
    } catch (error) {
      console.error("Error fetching data:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchAllData(); }, []);

  const getEmbedUrl = (url) => {
    if (!url) return null;
    if (url.includes('youtube.com/watch?v=')) return url.replace('watch?v=', 'embed/');
    if (url.includes('youtu.be/')) return url.replace('youtu.be/', 'youtube.com/embed/');
    return url;
  };

  const hasContent = (htmlString) => {
    if (!htmlString) return false;
    return htmlString.replace(/<[^>]*>?/gm, '').trim().length > 0;
  };

  const handleEditClick = () => {
    setEditData({ ...activeModal }); 
    setIsEditing(true);
  };

  const handleEditChange = (e) => setEditData({ ...editData, [e.target.name]: e.target.value });
  const handleEditQuillChange = (val, fieldName) => setEditData({ ...editData, [fieldName]: val });
  
  const submitEdit = async (e) => {
    e.preventDefault();
    setSaving(true);
    
    const submitData = new FormData();
    Object.keys(editData).forEach(key => {
      if(key !== 'file_path') submitData.append(key, editData[key]);
    });
    if (editFile) submitData.append('lesson_file', editFile);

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

  const quillModules = { toolbar: [['bold', 'italic', 'underline'], [{'list': 'ordered'}, {'list': 'bullet'}], ['clean']] };

  return (
    <div className="max-w-7xl mx-auto space-y-6 animate-fade-in relative">
      
      {/* THE NAVIGATION HUB */}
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
          <h2 className="text-2xl font-bold text-gray-800">Syllabus Viewer</h2>
          <p className="text-gray-500 text-sm mt-1">Current Active Week: <strong className="text-blue-600">Week {currentWeek}</strong></p>
        </div>
      </div>

      {/* COURSE SELECTION TABS */}
      <div className="flex gap-2 overflow-x-auto pb-2">
        {courses.length === 0 && !loading && (
            <div className="text-red-500 font-bold p-2">Warning: No courses found in database.</div>
        )}
        {courses.map(course => (
          <button 
            key={course} onClick={() => setSelectedCourse(course)}
            className={`px-6 py-2 rounded-full font-bold text-sm transition-colors whitespace-nowrap ${selectedCourse === course ? 'bg-blue-600 text-white shadow-md' : 'bg-white text-gray-600 border hover:bg-gray-50'}`}
          >
            {course}
          </button>
        ))}
      </div>

      {loading ? (
        <p className="text-center p-8 font-bold text-gray-500">Loading curriculum...</p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {Array.from({ length: 48 }, (_, i) => i + 1).map((weekNum) => {
            // FIX: Gracefully handle missing course selections
            const lesson = lessons.find(l => (l.course_name === selectedCourse || selectedCourse === '') && l.week_number === weekNum);
            const isLocked = weekNum > currentWeek;

            return (
              <div key={weekNum} className={`bg-white rounded-xl border flex flex-col overflow-hidden transition-all ${isLocked ? 'border-gray-200 bg-gray-50 opacity-75' : 'border-blue-100 shadow-md hover:shadow-lg'}`}>
                <div className={`${isLocked ? 'bg-gray-300' : 'bg-blue-900'} p-3 text-white flex justify-between items-center`}>
                  <span className="font-bold text-sm">Week {weekNum}</span>
                  {isLocked && <span className="text-xs font-bold bg-gray-800 px-2 py-1 rounded">🔒 Locked</span>}
                </div>

                <div className="p-5 flex-1 flex flex-col">
                  {lesson ? (
                    <>
                      <h3 className={`text-lg font-bold mb-3 ${isLocked ? 'text-gray-500' : 'text-gray-900'}`}>{lesson.topic}</h3>
                      {!isLocked && lesson.file_path && !lesson.video_link && (
                        <div className="h-32 mb-4 rounded-lg overflow-hidden border">
                          <img src={`http://localhost:5000/api${lesson.file_path}`} alt="Preview" className="w-full h-full object-cover" />
                        </div>
                      )}
                      <div className="mt-auto pt-4">
                        <button 
                          disabled={isLocked} onClick={() => { setActiveModal(lesson); setIsEditing(false); }}
                          className={`w-full py-2 rounded-lg font-bold text-sm transition-colors ${isLocked ? 'bg-gray-200 text-gray-400 cursor-not-allowed' : 'bg-blue-100 text-blue-700 hover:bg-blue-600 hover:text-white'}`}
                        >
                          {isLocked ? 'Unlocks later' : '👁️ View Lesson'}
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
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-5xl max-h-[90vh] overflow-y-auto relative">
            
            <div className="sticky top-0 bg-white border-b border-gray-100 p-6 flex justify-between items-center z-10">
              <div>
                <span className="text-blue-600 font-bold text-sm uppercase">Week {activeModal.week_number} • {activeModal.course_name}</span>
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
                    <input type="text" required name="topic" value={editData.topic} onChange={handleEditChange} className="w-full mt-1 p-3 border rounded-lg font-bold" />
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div><label className="text-xs font-bold text-gray-600 uppercase">Objectives</label><ReactQuill theme="snow" modules={quillModules} value={editData.general_objectives} onChange={(v) => handleEditQuillChange(v, 'general_objectives')} className="mt-1 h-32 mb-10" /></div>
                    <div><label className="text-xs font-bold text-gray-600 uppercase">Method</label><ReactQuill theme="snow" modules={quillModules} value={editData.teaching_method} onChange={(v) => handleEditQuillChange(v, 'teaching_method')} className="mt-1 h-32 mb-10" /></div>
                  </div>
                  
                  <div><label className="text-xs font-bold text-gray-600 uppercase">Previous Knowledge</label><ReactQuill theme="snow" modules={quillModules} value={editData.previous_knowledge} onChange={(v) => handleEditQuillChange(v, 'previous_knowledge')} className="mt-1 h-24 mb-10" /></div>
                  <div><label className="text-xs font-bold text-gray-600 uppercase">Materials Required</label><ReactQuill theme="snow" modules={quillModules} value={editData.material_required} onChange={(v) => handleEditQuillChange(v, 'material_required')} className="mt-1 h-24 mb-10" /></div>
                  <div><label className="text-xs font-bold text-gray-600 uppercase">Procedure</label><ReactQuill theme="snow" modules={quillModules} value={editData.procedure} onChange={(v) => handleEditQuillChange(v, 'procedure')} className="mt-1 h-48 mb-12" /></div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div><label className="text-xs font-bold text-gray-600 uppercase">Comprehensive Question</label><ReactQuill theme="snow" modules={quillModules} value={editData.comprehensive_question} onChange={(v) => handleEditQuillChange(v, 'comprehensive_question')} className="mt-1 h-24 mb-10" /></div>
                    <div><label className="text-xs font-bold text-gray-600 uppercase">Homework</label><ReactQuill theme="snow" modules={quillModules} value={editData.homework} onChange={(v) => handleEditQuillChange(v, 'homework')} className="mt-1 h-24 mb-10" /></div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-4">
                    <div>
                      <label className="text-xs font-bold text-blue-800 uppercase">Replace Image/Doc (Optional)</label>
                      <input type="file" onChange={(e) => setEditFile(e.target.files[0])} className="w-full mt-2 p-2 border rounded" accept=".jpg,.jpeg,.png,.pdf" />
                    </div>
                    <div>
                      <label className="text-xs font-bold text-blue-800 uppercase">Update Video Link</label>
                      <input type="url" name="video_link" value={editData.video_link} onChange={handleEditChange} className="w-full mt-2 p-2 border rounded" />
                    </div>
                  </div>

                  <div className="flex gap-4 pt-4 border-t">
                    <button type="button" onClick={() => setIsEditing(false)} className="flex-1 bg-gray-200 text-gray-700 font-bold py-3 rounded-xl hover:bg-gray-300">Cancel</button>
                    <button type="submit" disabled={saving} className="flex-1 bg-orange-600 hover:bg-orange-700 text-white font-bold py-3 rounded-xl">{saving ? 'Saving...' : '💾 Save Changes'}</button>
                  </div>
                </form>
              ) : (
                <div className="space-y-8">
                  {(activeModal.video_link || activeModal.file_path) && (
                    <div className="w-full max-w-3xl mx-auto rounded-xl overflow-hidden bg-gray-100 border border-gray-200 aspect-video shadow-inner">
                      {activeModal.video_link ? (
                        <iframe src={getEmbedUrl(activeModal.video_link)} className="w-full h-full" allowFullScreen></iframe>
                      ) : (
                        <img src={`http://localhost:5000/api${activeModal.file_path}`} className="w-full h-full object-contain" alt="Lesson" />
                      )}
                    </div>
                  )}

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    {hasContent(activeModal.general_objectives) && (<div><h3 className="text-lg font-extrabold text-blue-900 border-b-2 border-blue-100 pb-2 mb-2 uppercase tracking-wide">General Objectives</h3><div className="ql-editor p-0 text-gray-700" dangerouslySetInnerHTML={{ __html: activeModal.general_objectives }} /></div>)}
                    {hasContent(activeModal.teaching_method) && (<div><h3 className="text-lg font-extrabold text-blue-900 border-b-2 border-blue-100 pb-2 mb-2 uppercase tracking-wide">Teaching Method</h3><div className="ql-editor p-0 text-gray-700" dangerouslySetInnerHTML={{ __html: activeModal.teaching_method }} /></div>)}
                    {hasContent(activeModal.previous_knowledge) && (<div><h3 className="text-lg font-extrabold text-purple-900 border-b-2 border-purple-100 pb-2 mb-2 uppercase tracking-wide">Previous Knowledge</h3><div className="ql-editor p-0 text-gray-700" dangerouslySetInnerHTML={{ __html: activeModal.previous_knowledge }} /></div>)}
                    {hasContent(activeModal.material_required) && (<div><h3 className="text-lg font-extrabold text-purple-900 border-b-2 border-purple-100 pb-2 mb-2 uppercase tracking-wide">Materials Required</h3><div className="ql-editor p-0 text-gray-700" dangerouslySetInnerHTML={{ __html: activeModal.material_required }} /></div>)}
                    
                    {hasContent(activeModal.procedure) && (<div className="md:col-span-2 bg-gray-50 p-6 rounded-xl border border-gray-200"><h3 className="text-xl font-extrabold text-gray-900 mb-4 uppercase tracking-wide">Classwork Procedure</h3><div className="ql-editor p-0 text-gray-800" dangerouslySetInnerHTML={{ __html: activeModal.procedure }} /></div>)}
                    
                    {hasContent(activeModal.comprehensive_question) && (<div className="bg-orange-50 p-6 rounded-xl border border-orange-200"><h3 className="text-lg font-extrabold text-orange-900 mb-3 uppercase tracking-wide">Comprehensive Question</h3><div className="ql-editor p-0 text-orange-900" dangerouslySetInnerHTML={{ __html: activeModal.comprehensive_question }} /></div>)}
                    {hasContent(activeModal.homework) && (<div className="bg-green-50 p-6 rounded-xl border border-green-200"><h3 className="text-lg font-extrabold text-green-900 mb-3 uppercase tracking-wide">Homework Assignment</h3><div className="ql-editor p-0 text-green-900" dangerouslySetInnerHTML={{ __html: activeModal.homework }} /></div>)}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}