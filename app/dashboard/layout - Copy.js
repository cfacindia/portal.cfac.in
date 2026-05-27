"use client";
import React, { useEffect, useState } from 'react';

export default function DashboardLayout({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Security Check: Make sure they have the VIP Pass!
  useEffect(() => {
    const token = localStorage.getItem('cfac_token');
    const userData = localStorage.getItem('cfac_user');

    if (!token || !userData) {
      window.location.href = '/'; // Kick them back to login if no pass
    } else {
      setUser(JSON.parse(userData));
      setLoading(false);
    }
  }, []);

  const handleLogout = () => {
    localStorage.removeItem('cfac_token');
    localStorage.removeItem('cfac_user');
    window.location.href = '/';
  };

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center bg-gray-50 text-gray-500">Loading CFAC Secure Portal...</div>;
  }

  return (
    <div className="min-h-screen bg-gray-100 flex">
      {/* SIDEBAR */}
      <div className="w-64 bg-blue-900 text-white shadow-xl flex flex-col">
        <div className="p-6 border-b border-blue-800">
          <h2 className="text-xl font-bold tracking-wider">CFAC ERP</h2>
          <p className="text-blue-300 text-xs mt-1">Super Admin Portal</p>
        </div>
        
        <nav className="flex-1 p-4 space-y-2 text-sm font-medium">
          <a href="/dashboard" className="block w-full text-left px-4 py-3 bg-blue-800 rounded-lg shadow-sm">📊 Overview</a>
          <a href="/dashboard/schools" className="block w-full text-left px-4 py-3 hover:bg-blue-800 rounded-lg transition-colors">🏫 Manage Schools</a>
          <a href="/dashboard/students" className="block w-full text-left px-4 py-3 hover:bg-blue-800 rounded-lg transition-colors">🎓 Students</a>
          <a href="#fees" className="block w-full text-left px-4 py-3 hover:bg-blue-800 rounded-lg transition-colors">💳 Fee Management</a>
          <a href="#olympiad" className="block w-full text-left px-4 py-3 hover:bg-blue-800 rounded-lg transition-colors">🎨 Art Olympiad</a>
          <a href="#results" className="block w-full text-left px-4 py-3 hover:bg-blue-800 rounded-lg transition-colors">🏆 Exam Results</a>
        </nav>

        <div className="p-4 border-t border-blue-800">
          <button onClick={handleLogout} className="w-full text-left px-4 py-2 text-red-300 hover:text-red-100 text-sm font-semibold transition-colors">
            🚪 Logout
          </button>
        </div>
      </div>

      {/* MAIN CONTENT AREA */}
      <div className="flex-1 flex flex-col h-screen overflow-hidden">
        {/* TOP HEADER */}
        <header className="bg-white shadow-sm h-16 flex items-center justify-between px-8 border-b border-gray-200">
          <h1 className="text-gray-800 font-semibold text-lg">Dashboard</h1>
          <div className="flex items-center space-x-4">
            <span className="text-sm text-gray-500">Welcome, <strong className="text-gray-800">{user.name}</strong></span>
            <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center text-blue-700 font-bold border border-blue-200">
              {user.name.charAt(0)}
            </div>
          </div>
        </header>

        {/* DYNAMIC PAGE CONTENT GOES HERE */}
        <main className="flex-1 overflow-x-hidden overflow-y-auto bg-gray-50 p-8">
          {children}
        </main>
      </div>
    </div>
  );
}