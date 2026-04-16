import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { motion } from 'framer-motion';
import { useAuth } from '../context/AuthContext';

const Jobs = () => {
  const [jobs, setJobs] = useState([]);
  const [budgetMin, setBudgetMin] = useState('');
  const [budgetMax, setBudgetMax] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [skillsFilter, setSkillsFilter] = useState('');
  const [searchFilter, setSearchFilter] = useState('');
  const [selectedJob, setSelectedJob] = useState(null);
  const [proposal, setProposal] = useState({ proposalText: '', bidAmount: '', demoLink: '' });
  const [aiLoading, setAiLoading] = useState(false);
  const [message, setMessage] = useState('');

  const { token } = useAuth();

  useEffect(() => {
    fetchJobs();
  }, [budgetMin, budgetMax, skillsFilter, searchFilter, categoryFilter]);

  const fetchJobs = async () => {
    try {
      const url = new URL(`${import.meta.env.VITE_API_BASE_URL}/api/jobs/all`);
      if (budgetMin) url.searchParams.append('budgetMin', budgetMin);
      if (budgetMax) url.searchParams.append('budgetMax', budgetMax);
      if (skillsFilter) url.searchParams.append('skills', skillsFilter);
      if (searchFilter) url.searchParams.append('search', searchFilter);
      if (categoryFilter) url.searchParams.append('category', categoryFilter);
      
      const { data } = await axios.get(url.toString(), {
        headers: { Authorization: `Bearer ${token}` }
      });
      setJobs(data);
    } catch (error) {
      console.error(error);
    }
  };

  const handleGenerateAI = async () => {
    if (!selectedJob) return;
    setAiLoading(true);
    try {
      const { data } = await axios.post(`${import.meta.env.VITE_API_BASE_URL}/api/proposals/ai-generate`, { jobId: selectedJob._id }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setProposal({ ...proposal, proposalText: data.generatedProposalText });
    } catch (error) {
      alert('Failed to generate AI proposal. Please login as a freelancer.');
    } finally {
      setAiLoading(false);
    }
  };

  const handleBoostProposal = async () => {
    if (!proposal.proposalText || !selectedJob) return;
    setAiLoading(true);
    try {
      const { data } = await axios.post(`${import.meta.env.VITE_API_BASE_URL}/api/proposals/boost`, { 
         content: proposal.proposalText, 
         jobId: selectedJob._id 
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setProposal({ ...proposal, proposalText: data.boostedContent });
    } catch (err) {
      console.error(err);
    } finally {
      setAiLoading(false);
    }
  };

  const submitProposal = async () => {
    try {
      await axios.post(`${import.meta.env.VITE_API_BASE_URL}/api/proposals/submit`, {
        job: selectedJob._id,
        proposalText: proposal.proposalText,
        bidAmount: proposal.bidAmount,
        demoLink: proposal.demoLink
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setMessage('Proposal submitted successfully!');
      setTimeout(() => { setSelectedJob(null); setMessage(''); setProposal({ proposalText: '', bidAmount: '', demoLink: '' }); }, 2000);
    } catch (error) {
      setMessage(error.response?.data?.message || 'Error submitting');
    }
  };

  return (
    <div className="min-h-screen bg-slate-900 pb-20">
      {/* Header & Filter Section */}
      <div className="bg-slate-900/50 border-b border-white/5 py-12 px-8 mb-12">
        <div className="max-w-7xl mx-auto">
          <motion.h1 
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-4xl font-black mb-8 italic"
          >
            Project <span className="text-emerald-500">Marketplace</span>
          </motion.h1>
          
          <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
            <div className="md:col-span-2 relative group">
              <input 
                type="text" 
                placeholder="Search projects (e.g. React, Logo Design)..." 
                className="input-field pl-12"
                value={searchFilter} onChange={e => setSearchFilter(e.target.value)}
              />
              <svg className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500 group-focus-within:text-emerald-500 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"></path></svg>
            </div>
            
            <div className="relative group">
              <select 
                className="input-field appearance-none bg-slate-800"
                value={categoryFilter} onChange={e => setCategoryFilter(e.target.value)}
              >
                <option value="">All Categories</option>
                {['Web Development', 'Mobile Apps', 'UI/UX Design', 'AI/ML', 'Content Writing', 'Data Analysis', 'Video Editing'].map(cat => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
              <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none">
                <svg className="w-4 h-4 text-slate-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7"></path></svg>
              </div>
            </div>

            <div className="relative group">
              <input 
                type="number" 
                placeholder="Min Budget" 
                className="input-field pl-8"
                value={budgetMin} onChange={e => setBudgetMin(e.target.value)}
              />
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-emerald-500 font-bold">₹</span>
            </div>
            <div className="relative group">
              <input 
                type="number" 
                placeholder="Max Budget" 
                className="input-field pl-8"
                value={budgetMax} onChange={e => setBudgetMax(e.target.value)}
              />
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-emerald-500 font-bold">₹</span>
            </div>
            
            <div className="md:col-span-5 relative group">
              <input 
                type="text" 
                placeholder="Filter by specific skills (comma separated)..." 
                className="input-field pl-12 py-2"
                value={skillsFilter} onChange={e => setSkillsFilter(e.target.value)}
              />
              <svg className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500 group-focus-within:text-emerald-500 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4" /></svg>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-8 grid grid-cols-1 lg:grid-cols-3 gap-10 items-start">
        {/* Job List */}
        <div className="lg:col-span-2 space-y-6">
          {message && (
            <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="p-4 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 rounded-xl font-medium text-center">
              {message}
            </motion.div>
          )}

          {jobs.length === 0 ? (
            <div className="glass-card p-20 text-center text-slate-500 italic">
              No matching elite projects found at this moment...
            </div>
          ) : (
            jobs.map(job => (
              <motion.div 
                layout
                key={job._id} 
                whileHover={{ scale: 1.01 }}
                onClick={() => setSelectedJob(job)}
                className={`glass-card p-8 cursor-pointer transition-all border-l-4 ${selectedJob?._id === job._id ? 'border-l-emerald-500 bg-white/10' : 'border-l-transparent hover:border-l-slate-700'}`}
              >
                <div className="flex justify-between items-start mb-6">
                  <div className="flex gap-4">
                    <div className="w-12 h-12 bg-emerald-500 rounded-xl flex items-center justify-center font-black text-xl text-slate-900 italic transform transition-transform group-hover:rotate-12 overflow-hidden">
                      {job.client?.profileImage ? (
                        <img src={job.client.profileImage} alt={job.client.name} className="w-full h-full object-cover" />
                      ) : (
                        job.client?.name[0]
                      )}
                    </div>
                    <div>
                      <h3 className="text-2xl font-bold text-white mb-1 group-hover:text-emerald-400">{job.title}</h3>
                      <div className="flex gap-4 items-center">
                         <span className="px-2 py-0.5 bg-emerald-500/10 text-emerald-500 text-[9px] font-black uppercase tracking-widest rounded border border-emerald-500/20">{job.category}</span>
                         <div className="flex items-center gap-1">
                           <span className="text-yellow-500 text-xs">★</span>
                           <span className="text-[10px] font-black text-slate-400 tracking-widest uppercase">
                             {job.client?.averageRating?.toFixed(1) || '0.0'} ({job.client?.totalReviews || 0})
                           </span>
                         </div>
                         <span className="w-1 h-1 bg-slate-700 rounded-full"></span>
                         <span className="text-[10px] text-emerald-500 font-bold uppercase tracking-tight">
                           {job.client?.name}
                         </span>
                      </div>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-2xl font-black text-emerald-400">₹{job.budget}</div>
                    <div className="text-[10px] text-slate-500 uppercase tracking-widest font-bold">Fixed Price</div>
                  </div>
                </div>
                
                <p className="text-slate-400 mb-6 line-clamp-3 leading-relaxed font-light">{job.description}</p>
                
                <div className="flex flex-wrap gap-2 pt-4 border-t border-white/5">
                   {['React', 'UI Design', 'Node.js'].map(skill => (
                     <span key={skill} className="px-3 py-1 bg-slate-800 rounded-full text-[10px] font-bold text-slate-400 border border-slate-700">
                       {skill}
                     </span>
                   ))}
                   <div className="ml-auto flex items-center gap-2">
                     {job.riskScore > 50 ? (
                       <span className="text-[10px] font-black text-rose-500 bg-rose-500/10 px-2 py-0.5 rounded border border-rose-500/20 uppercase">🚨 High Risk</span>
                     ) : (
                       <span className="text-[10px] font-black text-emerald-500 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20 uppercase">✅ Trusted</span>
                     )}
                   </div>
                </div>
              </motion.div>
            ))
          )}
        </div>

        {/* Details & Apply Sidebar */}
        <aside className="sticky top-28">
           {selectedJob ? (
             <motion.div 
               initial={{ opacity: 0, scale: 0.95 }}
               animate={{ opacity: 1, scale: 1 }}
               className="glass-card p-10 bg-gradient-to-br from-slate-800 to-slate-900 border-emerald-500/20"
             >
               <h2 className="text-2xl font-black mb-6">Apply for Project</h2>

               {/* Client Info Card */}
               <div className="mb-8 p-6 bg-slate-900/50 rounded-3xl border border-white/5">
                  <h4 className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-4 italic">About the Client</h4>
                  <div className="flex items-center gap-4 mb-4">
                    <div className="w-10 h-10 bg-emerald-500 rounded-lg flex items-center justify-center font-bold text-slate-900">
                      {selectedJob.client?.name[0]}
                    </div>
                    <div>
                      <p className="text-sm font-bold text-white leading-none">{selectedJob.client?.name}</p>
                      <p className="text-[10px] text-slate-500">ID: {selectedJob.client?._id?.slice(-8)}</p>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                     <div className="bg-white/5 p-3 rounded-xl">
                        <p className="text-[8px] font-black text-slate-500 uppercase mb-1">Trust Score</p>
                        <p className="text-xs font-black text-emerald-500">{selectedJob.client?.trustScore}%</p>
                     </div>
                     <div className="bg-white/5 p-3 rounded-xl">
                        <p className="text-[8px] font-black text-slate-500 uppercase mb-1">Satisfaction</p>
                        <p className="text-xs font-black text-yellow-500">★ {selectedJob.client?.averageRating?.toFixed(1) || '0.0'}</p>
                     </div>
                  </div>
               </div>
               
               <div className="space-y-6">
                 <div>
                    <label className="block text-slate-500 uppercase text-[10px] font-black tracking-[0.2em] mb-2">Portfolio/Demo Link</label>
                    <input 
                      type="url" 
                      value={proposal.demoLink} onChange={e => setProposal({...proposal, demoLink: e.target.value})}
                      className="input-field text-xs italic" 
                      placeholder="https://behance.net/work"
                    />
                 </div>
                 <div>
                   <label className="block text-slate-500 uppercase text-[10px] font-black tracking-[0.2em] mb-2">Your Bid (₹)</label>
                   <div className="relative">
                     <span className="absolute left-4 top-1/2 -translate-y-1/2 text-emerald-500 font-bold">₹</span>
                     <input 
                       type="number" 
                       value={proposal.bidAmount} onChange={e => setProposal({...proposal, bidAmount: e.target.value})}
                       className="input-field pl-10" 
                       placeholder={selectedJob.budget}
                     />
                   </div>
                 </div>
                 
                 <div>
                   <div className="flex justify-between items-center mb-3">
                     <label className="text-slate-500 uppercase text-[10px] font-black tracking-[0.2em]">Proposal Details</label>
                     <div className="flex gap-2">
                       <button onClick={handleGenerateAI} disabled={aiLoading} className="text-[9px] font-black uppercase bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-500 px-3 py-1.5 rounded transition-colors border border-emerald-500/20">
                         {aiLoading ? 'Auto-Writing...' : '✨ Start Draft'}
                       </button>
                       {proposal.proposalText && (
                         <button onClick={handleBoostProposal} disabled={aiLoading} className="text-[9px] font-black uppercase bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-400 px-3 py-1.5 rounded transition-colors border border-indigo-500/20">
                           {aiLoading ? 'Optimizing...' : '🚀 Boost AI'}
                         </button>
                       )}
                     </div>
                   </div>
                   <textarea 
                     rows={8}
                     value={proposal.proposalText} onChange={e => setProposal({...proposal, proposalText: e.target.value})}
                     className="input-field text-sm font-light leading-relaxed resize-none"
                     placeholder="Sell your skills here..."
                   />
                 </div>
                 
                 <div className="pt-4 space-y-3">
                   <button onClick={submitProposal} className="btn-primary w-full py-4 uppercase tracking-widest text-xs font-black">
                     Secure this Project
                   </button>
                   <button onClick={() => setSelectedJob(null)} className="btn-secondary w-full py-3 uppercase tracking-widest text-[10px] font-bold">
                     Close Panel
                   </button>
                 </div>
               </div>
             </motion.div>
           ) : (
             <div className="glass-card p-12 text-center border-dashed border-white/5 opacity-50">
                <div className="w-16 h-16 bg-slate-800 rounded-full mx-auto mb-6 flex items-center justify-center text-3xl">👈</div>
                <p className="text-sm font-medium text-slate-400">Select a project from the marketplace to view details and apply.</p>
             </div>
           )}
        </aside>
      </div>
    </div>
  );
};

export default Jobs;
