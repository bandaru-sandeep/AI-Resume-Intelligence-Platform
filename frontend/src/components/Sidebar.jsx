import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { 
  LayoutGrid, 
  FileText, 
  FileCheck2, 
  MessageSquareCode, 
  Cpu, 
  Sliders, 
  LogOut,
  Sparkles,
  X
} from 'lucide-react';
import { authService } from '../services/api';

const Sidebar = ({ isOpen, onClose }) => {
  const location = useLocation();
  const user = authService.getCurrentUser();

  const navItems = [
    { name: 'Dashboard', path: '/', icon: LayoutGrid },
    { name: 'Resume Analyzer', path: '/resume', icon: FileText },
    { name: 'Job Matcher', path: '/job-match', icon: FileCheck2 },
    { name: 'RAG Chat Assistant', path: '/chat', icon: MessageSquareCode },
    { name: 'Mock Interview', path: '/interview', icon: Cpu },
    { name: 'Settings', path: '/settings', icon: Sliders },
  ];

  const handleLogout = () => {
    authService.logout();
  };

  return (
    <>
      {/* Mobile Backdrop Overlay */}
      {isOpen && (
        <div 
          onClick={onClose}
          className="fixed inset-0 bg-black/60 backdrop-blur-sm z-30 lg:hidden transition-opacity duration-300"
        />
      )}

      {/* Sidebar Panel */}
      <aside className={`
        w-64 h-screen fixed left-0 top-0 premium-sidebar flex flex-col z-40
        transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]
        lg:translate-x-0 ${isOpen ? 'translate-x-0' : '-translate-x-full'}
      `}>
        {/* Header */}
        <div className="p-6 border-b border-slate-900 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="bg-indigo-600/10 p-2 rounded-xl text-indigo-400 border border-indigo-500/10">
              <Sparkles size={20} className="animate-pulse" />
            </div>
            <div>
              <h1 className="font-bold text-sm text-white tracking-tight leading-none">Antigravity</h1>
              <span className="text-[10px] font-bold text-indigo-400 uppercase tracking-widest mt-1 block">Career AI</span>
            </div>
          </div>
          
          {/* Close button on mobile */}
          <button 
            onClick={onClose}
            className="p-1 rounded-lg text-slate-500 hover:text-white hover:bg-slate-800 lg:hidden"
          >
            <X size={18} />
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 px-3 py-6 space-y-1 overflow-y-auto scrollbar">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = location.pathname === item.path;
            
            return (
              <NavLink
                key={item.path}
                to={item.path}
                onClick={onClose}
                className={`
                  flex items-center space-x-3 px-4 py-3 rounded-xl transition-all duration-200 group text-xs font-semibold
                  ${isActive 
                    ? 'bg-indigo-600/10 text-indigo-400 border border-indigo-500/10' 
                    : 'text-slate-400 hover:bg-slate-900/60 hover:text-slate-200 border border-transparent'
                  }
                `}
              >
                <Icon size={16} className={`transition-transform group-hover:scale-105 ${isActive ? 'text-indigo-400' : 'text-slate-500'}`} />
                <span>{item.name}</span>
              </NavLink>
            );
          })}
        </nav>

        {/* User Session Footer */}
        {user && (
          <div className="p-4 border-t border-slate-900 bg-slate-950/20">
            <div className="bg-slate-900/30 border border-slate-900 p-3 rounded-xl space-y-3 mb-1">
              <div className="flex items-center justify-between gap-2">
                <div className="overflow-hidden">
                  <p className="text-xs font-bold text-white truncate">{user.name}</p>
                  <p className="text-[10px] text-slate-500 truncate mt-0.5">{user.email}</p>
                </div>
                <span className="text-[8px] font-extrabold uppercase tracking-widest bg-indigo-950 border border-indigo-900/30 text-indigo-400 px-2 py-0.5 rounded-full">
                  {user.role}
                </span>
              </div>
              <button
                onClick={handleLogout}
                className="w-full flex items-center justify-center space-x-2 px-3 py-2 rounded-lg text-xs font-semibold border border-slate-800 text-slate-400 hover:bg-red-950/15 hover:text-red-400 hover:border-red-950 transition-all duration-200"
              >
                <LogOut size={12} />
                <span>Sign Out</span>
              </button>
            </div>
          </div>
        )}
      </aside>
    </>
  );
};

export default Sidebar;
