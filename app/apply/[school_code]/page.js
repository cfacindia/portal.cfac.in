"use client";
import React, { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';

export default function PublicRegistrationForm() {
  const params = useParams();
  const schoolCode = params.school_code;

  const [school, setSchool] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [successData, setSuccessData] = useState(null); 
  const [errorMsg, setErrorMsg] = useState('');

  const [streams, setStreams] = useState([]);
  const [allCourses, setAllCourses] = useState([]);

  const [formData, setFormData] = useState({
      name: '', email: '', stream: '', class_grade: '', contact_phone: '',
      father_name: '', mother_name: '', gender: '', dob: '',
      father_occupation: '', mother_occupation: '', address: '',
      age_proof_type: 'Aadhar Card', password: Math.random().toString(36).slice(-6)
  });

  const [files, setFiles] = useState({ photo: null, age_proof: null });

  useEffect(() => {
      fetch(`http://localhost:5000/api/schools/code/${schoolCode}`)
          .then(res => {
              if(!res.ok) throw new Error("School not found");
              return res.json();
          })
          .then(data => {
              setSchool(data);
              let parsedCourses = [];
              try { parsedCourses = JSON.parse(data.courses_offered); } catch(e){}
              
              const availableStreams = [...new Set(parsedCourses.map(c => c.includes(" - ") ? c.split(" - ")[0] : "General"))];
              setStreams(availableStreams);
              setAllCourses(parsedCourses);
              setLoading(false);
          })
          .catch(err => {
              setErrorMsg("Invalid School Link. Please contact your school administration.");
              setLoading(false);
          });
  }, [schoolCode]);

  const getFilteredCourses = () => {
      if (!formData.stream) return [];
      return allCourses.filter(c => c.startsWith(formData.stream + " - ")).map(c => c.split(" - ")[1]);
  };

  const handleTextChange = (e) => setFormData({...formData, [e.target.name]: e.target.value});
  const handleFileChange = (e) => setFiles({...files, [e.target.name]: e.target.files[0]});

  const handleSubmit = async (e) => {
      e.preventDefault();
      setErrorMsg('');

      if (!formData.stream || !formData.class_grade || !formData.name || !formData.email || !formData.contact_phone) {
          setErrorMsg("Please fill out all required fields including Email.");
          window.scrollTo({ top: 0, behavior: 'smooth' });
          return;
      }

      setSubmitting(true);

      const submitData = new FormData();
      Object.keys(formData).forEach(key => submitData.append(key, formData[key]));
      
      submitData.append('school_code', schoolCode);
      submitData.append('enrollment_status', 'Pending'); 
      
      if(files.photo) submitData.append('photo', files.photo);
      if(files.age_proof) submitData.append('age_proof', files.age_proof);

      try {
          const res = await fetch('http://localhost:5000/api/students', { method: 'POST', body: submitData });
          
          if (res.ok) {
              const data = await res.json();
              // FIX: Capture the new reference_no instead of registration_no
              setSuccessData(data.reference_no); 
              window.scrollTo({ top: 0, behavior: 'smooth' });
          } else {
              setErrorMsg("Failed to submit application. Please check your network.");
              window.scrollTo({ top: 0, behavior: 'smooth' });
          }
      } catch (err) {
          setErrorMsg("Network error. Could not connect to CFAC server.");
          window.scrollTo({ top: 0, behavior: 'smooth' });
      } finally {
          setSubmitting(false);
      }
  };

  if (loading) return <div className="min-h-screen flex justify-center items-center font-bold text-gray-500">Loading Application Form...</div>;
  if (errorMsg && !school) return <div className="min-h-screen flex justify-center items-center font-bold text-red-500">{errorMsg}</div>;

  return (
      <div className="min-h-screen bg-gray-50 py-10 px-4 sm:px-6 font-sans">
          <div className="max-w-3xl mx-auto bg-white rounded-2xl shadow-xl overflow-hidden border border-gray-100">
              
              <div className="bg-gradient-to-r from-blue-900 to-indigo-800 p-10 text-center text-white relative overflow-hidden">
                  <div className="absolute top-0 left-0 w-full h-full opacity-10 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')]"></div>
                  
                  <div className="relative z-10 flex flex-col items-center">
                      <div className="w-24 h-24 bg-white rounded-full flex items-center justify-center shadow-2xl mb-4 border-4 border-blue-200 overflow-hidden">
                          <img src="/logo.png" alt="CFAC Logo" className="w-full h-full object-contain p-2" />
                      </div>
                      <h1 className="text-3xl font-extrabold tracking-tight">Contemporary Foundation for Art and Craft</h1>
                      <p className="mt-3 text-blue-100 font-medium text-lg border-t border-blue-700 pt-3">
                          Registration for <span className="text-white font-bold">{school.name}</span>
                      </p>
                      <p className="text-sm text-blue-300 mt-1 font-mono">{school.code}</p>
                  </div>
              </div>

              <div className="p-8">
                  {successData && (
                      <div className="py-8 animate-fade-in">
                          <div className="bg-green-50 border border-green-200 p-8 rounded-2xl text-center shadow-sm">
                              <div className="w-20 h-20 bg-green-500 rounded-full flex items-center justify-center text-white text-4xl mx-auto mb-6 shadow-lg shadow-green-200">✓</div>
                              <h2 className="text-2xl font-black text-green-900 mb-2">Application Received Successfully!</h2>
                              <p className="text-green-800 font-medium mb-6">Your registration has been forwarded to the school administration for verification. An automated email has been sent to your registered address.</p>
                              
                              <div className="bg-white border border-green-100 p-6 rounded-xl inline-block text-left mb-8 shadow-sm">
                                  <p className="text-xs text-gray-500 uppercase tracking-widest font-bold mb-1">Temporary Reference ID</p>
                                  <p className="text-2xl font-mono font-black text-blue-700">{successData}</p>
                              </div>

                              <p className="text-gray-600 text-sm max-w-md mx-auto mb-8">
                                  You will receive another email with your official Registration ID and portal login credentials once the school officially approves this application.
                              </p>

                              <div className="bg-blue-50 border border-blue-100 p-6 rounded-xl flex flex-col sm:flex-row items-center justify-center gap-4 max-w-lg mx-auto">
                                  <span className="text-4xl">📞</span>
                                  <div className="text-left">
                                      <p className="text-sm font-extrabold text-blue-900 uppercase tracking-wider mb-1">Need Support Assistance?</p>
                                      <p className="text-xs text-blue-700 mb-1">Contact the CFAC National Helpline</p>
                                      <p className="text-xl font-black text-blue-800">011 6926 9860</p>
                                  </div>
                              </div>
                          </div>
                      </div>
                  )}

                  {errorMsg && !successData && (
                      <div className="mb-8 bg-red-50 border-l-4 border-red-500 p-4 rounded-r-lg shadow-sm">
                          <p className="text-red-700 font-bold">{errorMsg}</p>
                      </div>
                  )}

                  {!successData && (
                      <form onSubmit={handleSubmit} className="space-y-8 animate-fade-in">
                          
                          <div className="bg-gray-50 p-6 rounded-xl border border-gray-200 shadow-sm">
                              <h4 className="text-sm font-extrabold text-gray-800 uppercase tracking-widest mb-4 border-b pb-2">1. Academic Selection</h4>
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                  <div>
                                      <label className="text-xs font-bold text-gray-500 uppercase">Stream <span className="text-red-500">*</span></label>
                                      <select required name="stream" value={formData.stream} onChange={(e) => setFormData({...formData, stream: e.target.value, class_grade: ''})} className="w-full mt-1 p-3 border rounded-lg bg-white font-bold shadow-sm focus:ring-2 focus:ring-blue-500 outline-none">
                                          <option value="">-- Select Stream --</option>
                                          {streams.map(st => <option key={st} value={st}>{st}</option>)}
                                      </select>
                                  </div>
                                  <div>
                                      <label className="text-xs font-bold text-gray-500 uppercase">Course / Class <span className="text-red-500">*</span></label>
                                      <select required name="class_grade" value={formData.class_grade} onChange={handleTextChange} disabled={!formData.stream} className="w-full mt-1 p-3 border rounded-lg bg-white font-bold shadow-sm disabled:bg-gray-100 focus:ring-2 focus:ring-blue-500 outline-none">
                                          <option value="">-- Select Course --</option>
                                          {getFilteredCourses().map(c => <option key={c} value={c}>{c}</option>)}
                                      </select>
                                  </div>
                              </div>
                          </div>

                          <div className="bg-gray-50 p-6 rounded-xl border border-gray-200 shadow-sm">
                              <h4 className="text-sm font-extrabold text-gray-800 uppercase tracking-widest mb-4 border-b pb-2">2. Personal Details</h4>
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                  <div className="md:col-span-2">
                                      <label className="text-xs font-bold text-gray-500 uppercase">Student Full Name <span className="text-red-500">*</span></label>
                                      <input required type="text" name="name" value={formData.name} onChange={handleTextChange} className="w-full mt-1 p-3 border rounded-lg shadow-sm font-bold focus:ring-2 focus:ring-blue-500 outline-none" />
                                  </div>
                                  <div>
                                      <label className="text-xs font-bold text-gray-500 uppercase">Date of Birth</label>
                                      <input type="date" name="dob" value={formData.dob} onChange={handleTextChange} className="w-full mt-1 p-3 border rounded-lg shadow-sm focus:ring-2 focus:ring-blue-500 outline-none" />
                                  </div>
                                  <div>
                                      <label className="text-xs font-bold text-gray-500 uppercase">Gender</label>
                                      <select name="gender" value={formData.gender} onChange={handleTextChange} className="w-full mt-1 p-3 border rounded-lg shadow-sm bg-white focus:ring-2 focus:ring-blue-500 outline-none">
                                          <option value="">-- Select --</option>
                                          <option value="Male">Male</option>
                                          <option value="Female">Female</option>
                                      </select>
                                  </div>
                              </div>
                          </div>

                          <div className="bg-gray-50 p-6 rounded-xl border border-gray-200 shadow-sm">
                              <h4 className="text-sm font-extrabold text-gray-800 uppercase tracking-widest mb-4 border-b pb-2">3. Guardian & Contact</h4>
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                  <div className="md:col-span-2">
                                      <label className="text-xs font-bold text-gray-500 uppercase">Parent/Student Email Address <span className="text-red-500">*</span></label>
                                      <input required type="email" name="email" value={formData.email} onChange={handleTextChange} placeholder="Will be used for Official Communications" className="w-full mt-1 p-3 border rounded-lg shadow-sm font-bold focus:ring-2 focus:ring-blue-500 outline-none bg-yellow-50 border-yellow-200 text-blue-900" />
                                  </div>
                                  
                                  <div>
                                      <label className="text-xs font-bold text-gray-500 uppercase">Father's Name</label>
                                      <input type="text" name="father_name" value={formData.father_name} onChange={handleTextChange} className="w-full mt-1 p-3 border rounded-lg shadow-sm focus:ring-2 focus:ring-blue-500 outline-none" />
                                  </div>
                                  <div>
                                      <label className="text-xs font-bold text-gray-500 uppercase">Father's Occupation</label>
                                      <input type="text" name="father_occupation" value={formData.father_occupation} onChange={handleTextChange} className="w-full mt-1 p-3 border rounded-lg shadow-sm focus:ring-2 focus:ring-blue-500 outline-none" />
                                  </div>
                                  <div>
                                      <label className="text-xs font-bold text-gray-500 uppercase">Mother's Name</label>
                                      <input type="text" name="mother_name" value={formData.mother_name} onChange={handleTextChange} className="w-full mt-1 p-3 border rounded-lg shadow-sm focus:ring-2 focus:ring-blue-500 outline-none" />
                                  </div>
                                  <div>
                                      <label className="text-xs font-bold text-gray-500 uppercase">Mother's Occupation</label>
                                      <input type="text" name="mother_occupation" value={formData.mother_occupation} onChange={handleTextChange} className="w-full mt-1 p-3 border rounded-lg shadow-sm focus:ring-2 focus:ring-blue-500 outline-none" />
                                  </div>
                                  <div className="md:col-span-2">
                                      <label className="text-xs font-bold text-gray-500 uppercase">Active WhatsApp / Phone No. <span className="text-red-500">*</span></label>
                                      <input required type="tel" name="contact_phone" value={formData.contact_phone} onChange={handleTextChange} className="w-full mt-1 p-3 border rounded-lg shadow-sm font-bold focus:ring-2 focus:ring-blue-500 outline-none" />
                                  </div>
                                  <div className="md:col-span-2">
                                      <label className="text-xs font-bold text-gray-500 uppercase">Complete Address</label>
                                      <textarea name="address" value={formData.address} onChange={handleTextChange} rows="3" className="w-full mt-1 p-3 border rounded-lg shadow-sm focus:ring-2 focus:ring-blue-500 outline-none"></textarea>
                                  </div>
                              </div>
                          </div>

                          <div className="bg-gray-50 p-6 rounded-xl border border-gray-200 shadow-sm">
                              <h4 className="text-sm font-extrabold text-gray-800 uppercase tracking-widest mb-4 border-b pb-2">4. Required Documents</h4>
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                  <div>
                                      <label className="text-xs font-bold text-gray-500 uppercase block mb-2">Student Photo (Max 200KB)</label>
                                      <input type="file" name="photo" accept="image/*" onChange={handleFileChange} className="w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100" />
                                  </div>
                                  <div>
                                      <div className="flex justify-between items-center mb-2">
                                          <label className="text-xs font-bold text-gray-500 uppercase">Age Proof</label>
                                          <select name="age_proof_type" value={formData.age_proof_type} onChange={handleTextChange} className="text-xs border-b bg-transparent font-bold text-gray-700 outline-none">
                                              <option value="Aadhar Card">Aadhar Card</option>
                                              <option value="Birth Certificate">Birth Certificate</option>
                                              <option value="School ID">School ID</option>
                                          </select>
                                      </div>
                                      <input type="file" name="age_proof" accept="image/*,.pdf" onChange={handleFileChange} className="w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100" />
                                  </div>
                              </div>
                          </div>

                          <button type="submit" disabled={submitting} className="w-full bg-blue-600 hover:bg-blue-700 text-white font-extrabold py-5 rounded-xl shadow-xl transition-all transform hover:-translate-y-1 text-lg disabled:opacity-50 disabled:transform-none">
                              {submitting ? 'Processing Application...' : 'Submit Registration for Verification'}
                          </button>
                          
                          <p className="text-center text-xs text-gray-400 mt-4">By submitting, you agree to CFAC Academic Terms & Conditions.</p>
                      </form>
                  )}
              </div>
          </div>
      </div>
  );
}