import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import NotificationBell from './NotificationBell';

const Navbar = () => {
  const { isLoggedIn, logout, userRole } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <nav className="sticky top-0 z-50 bg-slate-900/80 backdrop-blur-md border-b border-white/5 py-4 px-8 flex justify-between items-center shadow-lg shadow-black/20">
      <Link to="/" className="group flex items-center gap-2">
        <div className="w-8 h-8 bg-emerald-500 rounded-lg flex items-center justify-center font-black text-slate-900 group-hover:rotate-12 transition-transform">AI</div>
        <span className="text-xl font-bold tracking-tight bg-gradient-to-r from-white to-slate-400 bg-clip-text text-transparent">
          Freelance<span className="text-emerald-500">AI</span>
        </span>
      </Link>

      <div className="flex gap-8 items-center text-sm font-medium">
        <Link to="/jobs" className="nav-link">Marketplace</Link>
        {!isLoggedIn ? (
          <>
            <Link to="/register" className="text-slate-300 hover:text-white transition-colors">SignIn</Link>
            <Link to="/register" className="btn-primary py-2 px-5 text-sm">Join Now</Link>
          </>
        ) : (
          <>
            <NotificationBell />
            <Link to="/dashboard" className="nav-link text-emerald-400">
               {userRole === 'Client' ? 'Client Hub' : 'Designer Dashboard'}
            </Link>
            <button onClick={handleLogout} className="btn-secondary py-2 px-5 text-sm">Logout</button>
          </>
        )}
      </div>
    </nav>
  );
}

export default Navbar;
