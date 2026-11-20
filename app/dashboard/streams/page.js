"use client";
import React, { useState, useEffect } from 'react';

export default function StreamsDashboard() {
  const [streams, setStreams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState(null); 
  
  // 👉 NEW: State to manage the active table filter
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState('All');
  
  const [formData, setFormData] = useState({ name: '', category: '', duration_months: 12 });

  useEffect(() => {
    fetchStreams();
  }, []);

  const fetchStreams = async () => {
    try {
      const response = await fetch('http://localhost:5000/api/streams');
      if (response.ok) setStreams(await response.json());
    } catch (error) {
      console.error("API Error fetching streams:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleTextChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });

  const getAdminDetails = () => {
      const currentUser = JSON.parse(localStorage.getItem('cfac_user') || '{}');
      return {
          admin_name: currentUser.name || currentUser.full_name || 'Admin',
          admin_email: currentUser.email || 'System'
      };
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const { admin_name, admin_email } = getAdminDetails();

    const url = editId ? `http://localhost:5000/api/streams/${editId}` : 'http://localhost:5000/api/streams';
    const method = editId ? 'PUT' : 'POST';

    try {
      const response = await fetch(url, {
        method: method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            ...formData,
            admin_name, 
            admin_email
        })
      });

      if (response.ok) {
        alert(editId ? 'Course updated successfully!' : 'Stream created successfully!');
        setShowForm(false);
        setEditId(null);
        setFormData({ name: '', category: '', duration_months: 12 });
        fetchStreams(); 
      }
    } catch (err) {
      alert('Could not connect to server.');
    }
  };

  const handleEdit = (stream) => {
      setFormData({ name: stream.name, category: stream.category, duration_months: stream.duration_months });
      setEditId(stream.id);
      setShowForm(true);
  };

  const handleDelete = async (id, name) => {
      if (!confirm(`Are you sure you want to permanently delete: ${name}?`)) return;
      const { admin_name, admin_email } = getAdminDetails();
      try {
          const response = await fetch(`http://localhost:5000/api/streams/${id}?admin_name=${encodeURIComponent(admin_name)}&admin_email=${encodeURIComponent(admin_email)}`, {
              method: 'DELETE'
          });
          if (response.ok) {
              fetchStreams();
          } else {
              alert('Failed to delete course.');
          }
      } catch (e) { console.error(e); }
  };

  // 👉 NEW: Extract unique categories for the filter and the datalist autocomplete
  const uniqueCategories = [...new Set(streams.map(s => s.category).filter(Boolean))];

  // 👉 NEW: Filter the streams based on the selected dropdown value
  const filteredStreams = selectedCategoryFilter === 'All' 
    ? streams 
    : streams.filter(stream => stream.category === selectedCategoryFilter);

  return (
    <>
      <div className="flex gap-4 mb-8 bg-blue-50 p-4 rounded-xl border border-blue-100">
        <a href="/dashboard/lesson-plans" className="flex-1 bg-white border-2 border-purple-500 text-purple-700 hover:bg-purple-600 hover:text-white text-center py-3 rounded-lg font-bold transition-colors">
          ✍️ + Create New Lesson
        </a>
        <a href="/dashboard/lesson-plans/view" className="flex-1 bg-white border-2 border-blue-500 text-blue-700 hover:bg-blue-600 hover:text-white text-center py-3 rounded-lg font-bold transition-colors">
          👁️ Manage & View Lessons
        </a>
      </div>

      <div className="space-y-6">
        <div className="flex justify-between items-center bg-white p-6 rounded-xl shadow-sm border border-gray-100">
          <div>
            <h2 className="text-2xl font-bold text-gray-800">Academic Streams & Courses</h2>
            <p className="text-gray-500 text-sm mt-1">Manage all available CFAC courses (e.g., FAD I, Beginner II).</p>
          </div>
          <button onClick={() => { setEditId(null); setFormData({ name: '', category: '', duration_months: 12 }); setShowForm(!showForm); }} className="bg-blue-600 text-white px-6 py-2.5 rounded-lg font-semibold shadow-md">
            {showForm ? 'Cancel' : '+ Add New Course'}
          </button>
        </div>

        {showForm && (
          <div className="bg-white p-6 rounded-xl shadow-sm border border-blue-200">
            <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                  <label className="text-xs font-bold text-gray-600 uppercase">Course Name</label>
                  <input required type="text" name="name" value={formData.name} onChange={handleTextChange} placeholder="e.g. FAD I" className="w-full mt-1 p-2 border rounded" />
              </div>
              <div>
                  <label className="text-xs font-bold text-gray-600 uppercase">Category</label>
                  {/* 👉 NEW: Replaced Select with a free-text Input and a Datalist for autocomplete */}
                  <input 
                      required 
                      type="text" 
                      name="category" 
                      list="category-options"
                      value={formData.category} 
                      onChange={handleTextChange} 
                      placeholder="Type or select a category"
                      className="w-full mt-1 p-2 border rounded" 
                  />
                  <datalist id="category-options">
                      {uniqueCategories.map((cat, idx) => (
                          <option key={idx} value={cat} />
                      ))}
                  </datalist>
              </div>
              <div>
                  <label className="text-xs font-bold text-gray-600 uppercase">Duration (Months)</label>
                  <input required type="number" name="duration_months" value={formData.duration_months} onChange={handleTextChange} className="w-full mt-1 p-2 border rounded" />
              </div>
              <div className="md:col-span-3">
                <button type="submit" className="bg-green-600 text-white font-bold py-3 px-6 rounded-lg">
                    {editId ? 'Update Course' : 'Save Stream'}
                </button>
              </div>
            </form>
          </div>
        )}

        <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
           {/* 👉 NEW: Filter Bar */}
           <div className="p-4 bg-gray-50 border-b border-gray-200 flex justify-between items-center">
              <span className="text-sm font-bold text-gray-600 uppercase">Filter View:</span>
              <select 
                  value={selectedCategoryFilter} 
                  onChange={(e) => setSelectedCategoryFilter(e.target.value)}
                  className="p-2 border border-gray-300 rounded shadow-sm min-w-[200px]"
              >
                  <option value="All">All Categories</option>
                  {uniqueCategories.map((cat, idx) => (
                      <option key={idx} value={cat}>{cat}</option>
                  ))}
              </select>
           </div>

           <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-200 text-gray-600 text-sm uppercase tracking-wider">
                  <th className="p-4 font-semibold">Course Name</th>
                  <th className="p-4 font-semibold">Category</th>
                  <th className="p-4 font-semibold">Duration</th>
                  <th className="p-4 font-semibold text-center">Status</th>
                  <th className="p-4 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                  {loading ? (
                      <tr><td colSpan="5" className="p-8 text-center text-gray-500">Loading...</td></tr>
                  ) : filteredStreams.length === 0 ? (
                      <tr><td colSpan="5" className="p-8 text-center text-gray-500">No courses found for this category.</td></tr>
                  ) : filteredStreams.map(stream => (
                      <tr key={stream.id}>
                          <td className="p-4 font-bold text-blue-900">{stream.name}</td>
                          <td className="p-4 text-gray-800">{stream.category}</td>
                          <td className="p-4 text-gray-600">{stream.duration_months} Months</td>
                          <td className="p-4 text-center"><span className="bg-green-100 text-green-700 py-1 px-3 rounded-full text-xs font-bold">{stream.status || 'Active'}</span></td>
                          <td className="p-4 text-right space-x-3">
                              <button onClick={() => handleEdit(stream)} className="text-blue-600 font-bold hover:underline">Edit</button>
                              <button onClick={() => handleDelete(stream.id, stream.name)} className="text-red-500 font-bold hover:underline">Delete</button>
                          </td>
                      </tr>
                  ))}
              </tbody>
           </table>
        </div>
      </div>
    </>
  );
}