import React, { useState } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { Menu, Sparkles } from 'lucide-react';
import Sidebar from './components/Sidebar';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import ResumeUpload from './pages/ResumeUpload';
import JobMatch from './pages/JobMatch';
import RAGAssistant from './pages/RAGAssistant';
import MockInterview from './pages/MockInterview';
import Settings from './pages/Settings';

// Secure Private Route Guard Component
const PrivateRoute = ({ children }) => {
  const token = localStorage.getItem('token');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return token ? (
    <div className="flex min-h-screen text-slate-100 bg-[#06080F]">
      {/* Sidebar Navigation */}
      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      
      {/* Main Content Layout Wrapper */}
      <div className="flex-1 flex flex-col min-h-screen lg:pl-64">
        
        {/* Mobile Header Bar */}
        <header className="lg:hidden flex items-center justify-between px-6 py-4 border-b border-slate-900 bg-[#080A11]/85 backdrop-blur-md sticky top-0 z-30">
          <div className="flex items-center space-x-3">
            <div className="bg-indigo-600/10 p-1.5 rounded-xl text-indigo-400 border border-indigo-500/10">
              <Sparkles size={16} className="animate-pulse" />
            </div>
            <span className="font-bold text-sm text-white tracking-tight">Antigravity</span>
          </div>
          <button
            onClick={() => setSidebarOpen(true)}
            className="p-2 rounded-xl border border-slate-800 text-slate-400 hover:text-white bg-slate-900/50 hover:bg-slate-800"
          >
            <Menu size={18} />
          </button>
        </header>

        {/* Main View Area */}
        <main className="flex-1 relative overflow-hidden flex flex-col">
          {/* Decorative Subtle Glowing Halos */}
          <div className="ambient-glow top-0 right-0 bg-indigo-600/5"></div>
          <div className="ambient-glow bottom-0 left-0 bg-emerald-600/3"></div>
          
          <div className="relative z-10 w-full flex-1 flex flex-col">
            {children}
          </div>
        </main>
      </div>
    </div>
  ) : (
    <Navigate to="/login" replace />
  );
};

const App = () => {
  return (
    <Router>
      <Routes>
        {/* Public Auth Routes */}
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />

        {/* Protected Feature Routes */}
        <Route 
          path="/" 
          element={
            <PrivateRoute>
              <Dashboard />
            </PrivateRoute>
          } 
        />
        <Route 
          path="/resume" 
          element={
            <PrivateRoute>
              <ResumeUpload />
            </PrivateRoute>
          } 
        />
        <Route 
          path="/job-match" 
          element={
            <PrivateRoute>
              <JobMatch />
            </PrivateRoute>
          } 
        />
        <Route 
          path="/chat" 
          element={
            <PrivateRoute>
              <RAGAssistant />
            </PrivateRoute>
          } 
        />
        <Route 
          path="/interview" 
          element={
            <PrivateRoute>
              <MockInterview />
            </PrivateRoute>
          } 
        />
        <Route 
          path="/settings" 
          element={
            <PrivateRoute>
              <Settings />
            </PrivateRoute>
          } 
        />

        {/* Fallback Catch */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Router>
  );
};

export default App;
