import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import { Mail, Lock, User, ShieldCheck, Zap, ArrowRight, UserCircle2 } from 'lucide-react';

const AuthPage = () => {
  const [isLogin, setIsLogin] = useState(true); // Default to login to make it easier for test users
  const [role, setRole] = useState('Freelancer');
  const [formData, setFormData] = useState({ name: '', email: '', password: '' });
  const [loading, setLoading] = useState(false);
  
  const navigate = useNavigate();
  const { login } = useAuth();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const endpoint = isLogin ? '/api/auth/login' : '/api/auth/register';
      const payload = isLogin 
        ? { email: formData.email, password: formData.password }
        : { ...formData, role };
        
      const { data } = await axios.post(`${import.meta.env.VITE_API_BASE_URL}${endpoint}`, payload);
      
      login(data);
      // alert(`${isLogin ? 'Mission Success' : 'Neural Link Established'}`);
      navigate('/dashboard');
    } catch (error) {
      console.error('Auth Error:', error);
      const msg = error.response?.data?.message || 'Neural connection failed. Check your credentials.';
      alert(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#020617] flex items-center justify-center p-6 font-['Outfit'] selection:bg-emerald-500/30">
      {/* Background Neural Network Simulation */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none opacity-20">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-emerald-500/20 rounded-full blur-[120px]"></div>
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-blue-500/20 rounded-full blur-[120px]"></div>
      </div>

      <motion.div 
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="w-full max-w-xl relative z-10"
      >
        <div className="bg-white/[0.03] border border-white/5 backdrop-blur-3xl rounded-[40px] overflow-hidden shadow-2xl p-12">
          <header className="text-center mb-10">
            <div className="w-16 h-16 bg-gradient-to-br from-emerald-400 to-emerald-600 rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-lg shadow-emerald-500/20">
               <Zap className="text-white w-8 h-8 fill-white" />
            </div>
            <h1 className="text-4xl font-black italic tracking-tighter uppercase mb-2">
               Nexus<span className="text-emerald-500">.</span> portal
            </h1>
            <p className="text-slate-500 text-xs font-black uppercase tracking-[0.3em] italic">Accessing Neural Network Grid</p>
          </header>

          {/* Toggle Switching Grid */}
          <div className="bg-white/5 p-1.5 rounded-2xl flex mb-10 border border-white/5">
            <button 
              onClick={() => setIsLogin(true)}
              className={`flex-1 py-4 rounded-xl text-xs font-black uppercase tracking-widest transition-all duration-500 ${isLogin ? 'bg-emerald-500 text-black shadow-lg shadow-emerald-500/20' : 'text-slate-500 hover:text-slate-300'}`}
            >
              Sign In
            </button>
            <button 
              onClick={() => setIsLogin(false)}
              className={`flex-1 py-4 rounded-xl text-xs font-black uppercase tracking-widest transition-all duration-500 ${!isLogin ? 'bg-emerald-500 text-black shadow-lg shadow-emerald-500/20' : 'text-slate-500 hover:text-slate-300'}`}
            >
              Join Us
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            <AnimatePresence mode="wait">
              {!isLogin && (
                <motion.div 
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  className="space-y-6"
                >
                  {/* Role Selector Dashboard */}
                  <div className="grid grid-cols-2 gap-4">
                     {['Client', 'Freelancer'].map(r => (
                       <button
                         key={r}
                         type="button"
                         onClick={() => setRole(r)}
                         className={`py-4 rounded-2xl border transition-all duration-500 flex flex-col items-center gap-2 ${role === r ? 'bg-emerald-500/10 border-emerald-500/50 text-emerald-400' : 'bg-white/5 border-white/5 text-slate-500'}`}
                       >
                         {r === 'Client' ? <ShieldCheck className="w-5 h-5" /> : <UserCircle2 className="w-5 h-5" />}
                         <span className="text-[10px] font-black uppercase tracking-widest">{r} Mode</span>
                       </button>
                     ))}
                  </div>

                  <div className="relative group">
                    <User className="absolute left-6 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-600 group-focus-within:text-emerald-500 transition-colors" />
                    <input 
                      type="text" 
                      required 
                      placeholder="Operational Name"
                      value={formData.name}
                      onChange={(e) => setFormData({...formData, name: e.target.value})}
                      className="w-full bg-white/5 border border-white/10 rounded-2xl py-5 px-14 text-white font-bold focus:outline-none focus:border-emerald-500/50 transition-all placeholder:text-slate-700"
                    />
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            <div className="relative group">
              <Mail className="absolute left-6 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-600 group-focus-within:text-emerald-500 transition-colors" />
              <input 
                type="email" 
                required 
                placeholder="Neural Identification (Email)"
                value={formData.email}
                onChange={(e) => setFormData({...formData, email: e.target.value})}
                className="w-full bg-white/5 border border-white/10 rounded-2xl py-5 px-14 text-white font-bold focus:outline-none focus:border-emerald-500/50 transition-all placeholder:text-slate-700"
              />
            </div>

            <div className="relative group">
              <Lock className="absolute left-6 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-600 group-focus-within:text-emerald-500 transition-colors" />
              <input 
                type="password" 
                required 
                placeholder="Secure Access Key"
                value={formData.password}
                onChange={(e) => setFormData({...formData, password: e.target.value})}
                className="w-full bg-white/5 border border-white/10 rounded-2xl py-5 px-14 text-white font-bold focus:outline-none focus:border-emerald-500/50 transition-all placeholder:text-slate-700"
              />
            </div>

            <button 
              type="submit" 
              disabled={loading}
              className="w-full bg-emerald-500 text-black py-5 rounded-2xl font-black uppercase tracking-[0.2em] italic text-xs hover:bg-emerald-400 transition-all shadow-xl shadow-emerald-500/20 group flex items-center justify-center gap-3"
            >
              {loading ? (
                 <div className="w-5 h-5 border-2 border-black border-t-transparent rounded-full animate-spin"></div>
              ) : (
                <>
                  {isLogin ? 'Authorize Access' : 'Establish Link'}
                  <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                </>
              )}
            </button>
          </form>

          <footer className="mt-10 text-center">
            <p className="text-slate-600 text-[10px] font-black uppercase tracking-[0.15em]">
              Protocol: <span className="text-emerald-500/50">SECURE SHA-2 NIGHTHAWK INTEGRATED</span>
            </p>
          </footer>
        </div>
        
        {/* Test Login Hints */}
        <div className="mt-8 text-center space-y-2">
           <p className="text-slate-500 text-[10px] font-black uppercase tracking-widest opacity-50">Quick Test Credentials</p>
           <p className="text-slate-400 text-xs font-bold font-mono">
             acme@test.com / 123456 <span className="mx-4 text-slate-700">|</span> freelancer@test.com / 123456
           </p>
        </div>
      </motion.div>
    </div>
  );
};

export default AuthPage;
