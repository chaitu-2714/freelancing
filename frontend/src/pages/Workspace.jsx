import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import io from 'socket.io-client';
import { 
  CheckCircle2, Clock, Plus, Zap, MessageSquare, 
  FileText, DollarSign, Activity, ChevronRight, 
  Trash2, ShieldCheck, PlayCircle, Star
} from 'lucide-react';

const Workspace = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { token, user } = useAuth();
  
  const [data, setData] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [activeTab, setActiveTab] = useState('Workspace');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  
  // Task form
  const [taskForm, setTaskForm] = useState({ title: '', priority: 'Medium', dueDate: '' });
  const [showTaskForm, setShowTaskForm] = useState(false);
  
  // Chat
  const [messages, setMessages] = useState([]);
  const [chatInput, setChatInput] = useState('');
  const socketRef = useRef(null);

  useEffect(() => {
    if (!token) return;
    fetchWorkspaceData();

    socketRef.current = io(import.meta.env.VITE_API_BASE_URL);
    socketRef.current.emit('join_room', id);

    socketRef.current.on('receive_message', (msg) => {
      setMessages(prev => [...prev, msg]);
    });

    return () => {
      if (socketRef.current) socketRef.current.disconnect();
    };
  }, [id, token]);

  const fetchWorkspaceData = async () => {
    try {
      setLoading(true);
      const res = await axios.get(`${import.meta.env.VITE_API_BASE_URL}/api/contracts/${id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setData(res.data.contract);
      setTasks(res.data.tasks);
      
      // Fetch messages
      const msgRes = await axios.get(`${import.meta.env.VITE_API_BASE_URL}/api/messages/${res.data.contract.job._id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setMessages(msgRes.data);
      
      setLoading(false);
    } catch (err) {
      setError(err.response?.data?.message || 'Unauthorized Access');
      setLoading(false);
    }
  };

  const handleAddTask = async (e) => {
    e.preventDefault();
    try {
      const res = await axios.post(`${import.meta.env.VITE_API_BASE_URL}/api/contracts/${id}/tasks`, taskForm, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setTasks([...tasks, res.data]);
      setShowTaskForm(false);
      setTaskForm({ title: '', priority: 'Medium', dueDate: '' });
      fetchWorkspaceData(); // Refresh activities
    } catch (err) {
      console.error(err);
    }
  };

  const updateTaskStatus = async (taskId, newStatus) => {
    try {
      const res = await axios.patch(`${import.meta.env.VITE_API_BASE_URL}/api/contracts/${id}/tasks/${taskId}`, { status: newStatus }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setTasks(prev => prev.map(t => t._id === taskId ? res.data : t));
      fetchWorkspaceData(); // Refresh activities
    } catch (err) {
      console.error(err);
    }
  };

  const releaseMilestone = async (milestoneId) => {
    if (!window.confirm('Release payment for this milestone?')) return;
    try {
      const res = await axios.patch(`${import.meta.env.VITE_API_BASE_URL}/api/contracts/${id}/milestones/${milestoneId}/release`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setData(res.data);
      fetchWorkspaceData();
    } catch (err) {
      console.error(err);
    }
  };

  const sendMessage = async () => {
    if (!chatInput.trim()) return;
    try {
      const msgData = {
        content: chatInput,
        receiverId: user.role === 'Client' ? data.freelancer._id : data.client._id,
        jobId: data.job._id
      };
      const res = await axios.post(`${import.meta.env.VITE_API_BASE_URL}/api/messages/send`, msgData, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      socketRef.current.emit('sendMessage', {
        text: chatInput,
        chatRoomId: id
      });
      
      setMessages([...messages, res.data]);
      setChatInput('');
    } catch (err) {
      console.error(err);
    }
  };

  if (loading) return (
    <div className="min-h-screen bg-slate-900 flex items-center justify-center">
      <div className="w-12 h-12 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin"></div>
    </div>
  );

  if (error) return (
    <div className="min-h-screen bg-slate-900 flex flex-col items-center justify-center p-10">
      <Zap className="w-16 h-16 text-rose-500 mb-6 animate-pulse" />
      <h1 className="text-3xl font-black uppercase tracking-tighter mb-4 italic text-rose-500">{error}</h1>
      <button onClick={() => navigate('/dashboard')} className="btn-secondary px-8">Return to Central Hub</button>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#020617] text-slate-100 font-['Outfit']">
      {/* Workspace Header */}
      <div className="p-8 border-b border-white/5 bg-white/[0.01] sticky top-0 z-30 backdrop-blur-xl">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
          <div>
            <div className="flex items-center gap-3 mb-2">
               <ShieldCheck className="w-5 h-5 text-emerald-500" />
               <h1 className="text-3xl font-black italic uppercase tracking-widest">{data.job.title}</h1>
            </div>
            <div className="flex gap-4 items-center">
              <span className="text-[10px] bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 px-3 py-1 rounded-full font-black tracking-widest uppercase">{data.status} Workspace</span>
              <span className="w-1 h-1 bg-slate-700 rounded-full"></span>
              <p className="text-slate-500 text-xs font-black uppercase tracking-widest">Active Phase: 0{data.milestones.filter(m => m.status === 'Released').length + 1}</p>
            </div>
          </div>
          <div className="flex items-center gap-6 bg-white/5 p-4 rounded-[2rem] border border-white/5">
             <div className="text-right">
                <p className="text-[9px] font-black text-slate-500 uppercase tracking-widest mb-1">Collaboration Between</p>
                <div className="flex items-center gap-3">
                   <span className="font-black italic text-xs text-white">{data.client.name}</span>
                   <ChevronRight className="w-3 h-3 text-slate-700" />
                   <span className="font-black italic text-xs text-emerald-400">{data.freelancer.name}</span>
                </div>
             </div>
             <img src={data.freelancer.profileImage || `https://api.dicebear.com/7.x/avataaars/svg?seed=${data.freelancer.name}`} className="w-14 h-14 rounded-2xl border-2 border-emerald-500/20 object-cover" />
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto p-8 grid grid-cols-1 lg:grid-cols-4 gap-8">
        {/* Workspace Sidebar */}
        <div className="lg:col-span-1 space-y-6">
          <div className="bg-white/[0.02] border border-white/5 rounded-[40px] p-2 overflow-hidden sticky top-36">
            {['Workspace', 'Tasks', 'Timeline', 'Chat'].map(tab => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`w-full flex items-center gap-4 px-8 py-5 rounded-[32px] transition-all relative ${activeTab === tab ? 'text-emerald-400' : 'text-slate-500 hover:text-slate-300'}`}
              >
                {activeTab === tab && <motion.div layoutId="tabBG" className="absolute inset-0 bg-white/5 border border-white/5 rounded-[32px] -z-10" />}
                {tab === 'Workspace' && <DollarSign className="w-5 h-5" />}
                {tab === 'Tasks' && <CheckCircle2 className="w-5 h-5" />}
                {tab === 'Timeline' && <Activity className="w-5 h-5" />}
                {tab === 'Chat' && <MessageSquare className="w-5 h-5" />}
                <span className="text-xs font-black uppercase tracking-widest leading-none">{tab}</span>
              </button>
            ))}
          </div>
          
          <div className="bg-emerald-500/5 border border-emerald-500/10 rounded-[40px] p-8">
             <div className="flex items-center gap-2 mb-6">
                <Star className="w-4 h-4 text-emerald-400 fill-emerald-500/20" />
                <h4 className="text-[10px] font-black uppercase tracking-widest text-emerald-400">Budget Pulse</h4>
             </div>
             <div className="flex items-end justify-between mb-4">
                <span className="text-4xl font-black italic tracking-tighter">₹{data.job.budget}</span>
                <span className="text-[10px] font-black text-slate-500 uppercase pb-2">Hired At</span>
             </div>
             <div className="h-1.5 w-full bg-white/5 rounded-full overflow-hidden">
                <motion.div 
                    initial={{ width: 0 }}
                    animate={{ width: `${(data.milestones.filter(m => m.status === 'Released').length / data.milestones.length) * 100}%` }}
                    className="h-full bg-emerald-500 shadow-[0_0_10px_rgba(16,185,129,0.5)]"
                ></motion.div>
             </div>
             <div className="mt-4 flex justify-between text-[10px] font-black uppercase tracking-widest text-slate-500">
                <span>Burn Rate: Optimised</span>
                <span>{data.milestones.filter(m => m.status === 'Released').length} / {data.milestones.length} Paid</span>
             </div>
          </div>
        </div>

        {/* Workspace Main Area */}
        <div className="lg:col-span-3">
          <AnimatePresence mode="wait">
            {activeTab === 'Workspace' && (
              <motion.div 
                key="workspace"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-8"
              >
                <div className="bg-white/[0.02] border border-white/5 rounded-[40px] p-10">
                   <h3 className="text-xl font-black italic uppercase tracking-widest mb-8">Contract Specification</h3>
                   <div className="prose prose-invert max-w-none text-slate-400 font-light italic leading-loose text-sm whitespace-pre-wrap">
                      {data.content}
                   </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                   <div className="bg-white/[0.02] border border-white/5 rounded-[40px] p-10 overflow-hidden relative">
                      <div className="absolute top-0 left-0 w-1 h-full bg-emerald-500"></div>
                      <h3 className="text-xl font-black italic uppercase tracking-widest mb-8">Payment Milestones</h3>
                      <div className="space-y-4">
                         {data.milestones.map((m, i) => (
                           <div key={i} className="bg-white/5 border border-white/5 p-6 rounded-3xl group flex justify-between items-center transition-all hover:bg-white/[0.08]">
                              <div>
                                 <h4 className="font-bold text-sm mb-1">{m.title}</h4>
                                 <span className="text-emerald-500 font-black italic tracking-tighter">₹{m.amount}</span>
                              </div>
                              <div className="flex items-center gap-4">
                                 <span className={`text-[9px] font-black uppercase tracking-widest ${m.status === 'Released' ? 'text-emerald-400' : 'text-slate-500'}`}>{m.status}</span>
                                 {user.role === 'Client' && m.status !== 'Released' && (
                                   <button 
                                      onClick={() => releaseMilestone(m._id)}
                                      className="bg-emerald-500 text-black p-2 rounded-xl hover:scale-110 transition-transform"
                                   >
                                      <Zap className="w-4 h-4 fill-black" />
                                   </button>
                                 )}
                              </div>
                           </div>
                         ))}
                      </div>
                   </div>

                   <div className="bg-white/[0.02] border border-white/5 rounded-[40px] p-10 flex flex-col items-center justify-center text-center">
                      <div className="w-20 h-20 bg-emerald-500/10 rounded-full flex items-center justify-center mb-6 border border-emerald-500/20">
                         <PlayCircle className="w-10 h-10 text-emerald-500" />
                      </div>
                      <h3 className="text-xl font-black italic uppercase tracking-widest mb-2">Project Preview</h3>
                      <p className="text-slate-500 text-xs font-medium mb-8 uppercase tracking-widest">Global Access Control Enabled</p>
                      <button className="btn-primary w-full py-4 tracking-widest text-[10px]">Execute Live Demo</button>
                   </div>
                </div>
              </motion.div>
            )}

            {activeTab === 'Tasks' && (
              <motion.div 
                key="tasks"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-8"
              >
                <div className="flex justify-between items-center">
                   <h3 className="text-2xl font-black italic uppercase tracking-widest inline-flex items-center gap-4">
                      <span className="w-2 h-10 bg-indigo-500 rounded-full"></span>
                      Project Backlog
                   </h3>
                   <button 
                      onClick={() => setShowTaskForm(!showTaskForm)}
                      className="bg-white/5 p-3 rounded-2xl border border-white/10 hover:border-emerald-500/50 hover:bg-emerald-500/5 transition-all group"
                   >
                      <Plus className="w-6 h-6 text-slate-500 group-hover:text-emerald-400 group-hover:rotate-90 transition-all" />
                   </button>
                </div>

                {showTaskForm && (
                  <motion.div 
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="bg-white/[0.04] border border-white/10 p-8 rounded-[40px] shadow-2xl"
                  >
                    <form onSubmit={handleAddTask} className="grid grid-cols-1 md:grid-cols-4 gap-6">
                       <input 
                          required 
                          className="md:col-span-2 bg-slate-900 border border-white/10 p-4 rounded-2xl focus:border-emerald-500 outline-none text-sm font-bold" 
                          placeholder="What needs to be done?" 
                          value={taskForm.title}
                          onChange={e => setTaskForm({...taskForm, title: e.target.value})}
                       />
                       <select 
                          className="bg-slate-900 border border-white/10 p-4 rounded-2xl focus:border-emerald-500 outline-none text-xs font-black uppercase tracking-widest"
                          value={taskForm.priority}
                          onChange={e => setTaskForm({...taskForm, priority: e.target.value})}
                       >
                          <option>Low</option>
                          <option>Medium</option>
                          <option>High</option>
                          <option>Critical</option>
                       </select>
                       <button type="submit" className="bg-emerald-500 text-black font-black uppercase tracking-widest text-[10px] rounded-2xl hover:bg-emerald-400 shadow-lg shadow-emerald-500/20 py-4">Finalize Allocation</button>
                    </form>
                  </motion.div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {['Todo', 'InProgress', 'Completed'].map(status => (
                    <div key={status} className="bg-white/[0.01] border border-white/5 p-6 rounded-[3rem] min-h-[500px]">
                       <div className="flex justify-between items-center mb-8 px-4">
                          <h4 className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-500">{status}</h4>
                          <span className="w-6 h-6 bg-white/5 flex items-center justify-center rounded-full text-[10px] font-black">{tasks.filter(t => t.status === status).length}</span>
                       </div>
                       
                       <div className="space-y-4">
                          {tasks.filter(t => t.status === status).map(task => (
                            <motion.div 
                              layoutId={task._id}
                              key={task._id} 
                              className="bg-slate-900 border border-white/10 p-6 rounded-[2rem] group hover:border-emerald-500/20 transition-all cursor-grab active:cursor-grabbing"
                            >
                               <div className="flex justify-between items-start mb-4">
                                  <span className={`text-[8px] font-black uppercase tracking-widest px-2 py-0.5 rounded-full border ${task.priority === 'Critical' ? 'bg-rose-500/10 text-rose-500 border-rose-500/20' : 'bg-white/5 text-slate-500 border-white/5'}`}>{task.priority}</span>
                                  {status !== 'Completed' && (
                                    <button 
                                      onClick={() => updateTaskStatus(task._id, status === 'Todo' ? 'InProgress' : 'Completed')}
                                      className="opacity-0 group-hover:opacity-100 transition-opacity p-1.5 bg-white/5 rounded-lg hover:text-emerald-500"
                                    >
                                      <ChevronRight className="w-4 h-4" />
                                    </button>
                                  )}
                               </div>
                               <h5 className="font-bold text-sm mb-4 leading-relaxed italic">{task.title}</h5>
                               <div className="flex justify-between items-center pt-4 border-t border-white/5">
                                  <div className="flex -space-x-2">
                                     <div className="w-6 h-6 bg-emerald-500 rounded-full border-2 border-slate-900 flex items-center justify-center text-[8px] font-black text-black">A</div>
                                  </div>
                                  <span className="text-[8px] font-black text-slate-600 uppercase tracking-tighter">Target: {task.dueDate ? new Date(task.dueDate).toLocaleDateString() : 'N/A'}</span>
                               </div>
                            </motion.div>
                          ))}
                       </div>
                    </div>
                  ))}
                </div>
              </motion.div>
            )}

            {activeTab === 'Timeline' && (
              <motion.div 
                key="timeline"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="bg-white/[0.02] border border-white/5 rounded-[40px] p-10"
              >
                 <h3 className="text-2xl font-black italic uppercase tracking-widest mb-12 flex items-center gap-4">
                    <Activity className="w-6 h-6 text-emerald-400" />
                    Neural Activity History
                 </h3>
                 <div className="relative pl-10 space-y-12 before:absolute before:left-[19px] before:top-2 before:bottom-2 before:w-[2px] before:bg-gradient-to-b before:from-emerald-500 before:via-white/5 before:to-transparent">
                    {data.activities.reverse().map((act, i) => (
                      <div key={i} className="relative group">
                         <div className="absolute -left-[14px] top-1.5 w-6 h-6 bg-slate-950 border-2 border-emerald-500 rounded-lg flex items-center justify-center transform group-hover:scale-125 group-hover:rotate-12 transition-transform shadow-[0_0_15px_rgba(16,185,129,0.3)]">
                            <Clock className="w-3 h-3 text-emerald-500" />
                         </div>
                         <div className="bg-white/5 border border-white/5 p-6 rounded-3xl hover:bg-white/[0.08] transition-all">
                            <div className="flex justify-between items-start mb-2">
                               <h4 className="text-sm font-black uppercase tracking-widest text-white italic">{act.action}</h4>
                               <span className="text-[10px] font-bold text-slate-500 uppercase">{new Date(act.timestamp).toLocaleString()}</span>
                            </div>
                            <p className="text-xs text-slate-500 italic font-medium">{act.details || 'System log initiated.'}</p>
                         </div>
                      </div>
                    ))}
                 </div>
              </motion.div>
            )}

            {activeTab === 'Chat' && (
              <motion.div 
                key="chat"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="h-[calc(100vh-280px)] bg-white/[0.02] border border-white/5 rounded-[40px] flex flex-col overflow-hidden"
              >
                <div className="p-6 bg-white/5 border-b border-white/5 flex justify-between items-center">
                   <div className="flex items-center gap-4">
                      <div className="w-10 h-10 bg-indigo-500 rounded-xl flex items-center justify-center font-black italic scale-110">?</div>
                      <div>
                         <h4 className="text-sm font-black italic uppercase tracking-widest">End-to-End Encrypted Tunnel</h4>
                         <p className="text-[9px] font-black text-emerald-500 uppercase tracking-widest animate-pulse">Relay: Live</p>
                      </div>
                   </div>
                   <div className="flex gap-2">
                       <button className="p-2 hover:bg-white/10 rounded-lg text-slate-400 transition-colors"><Plus className="w-5 h-5" /></button>
                       <button className="p-2 hover:bg-white/10 rounded-lg text-slate-400 transition-colors"><FileText className="w-5 h-5" /></button>
                   </div>
                </div>

                <div className="flex-1 p-8 overflow-y-auto space-y-6 scrollbar-hide">
                  {messages.map((msg, idx) => (
                    <div key={idx} className={`flex ${msg.sender === user._id ? 'justify-end' : 'justify-start'}`}>
                       <div className={`max-w-[70%] p-5 rounded-[2.5rem] border ${msg.sender === user._id ? 'bg-emerald-600 border-emerald-500/50 rounded-br-none text-white italic shadow-lg shadow-emerald-500/10' : 'bg-slate-900 border-white/10 rounded-bl-none text-slate-300'}`}>
                          <p className="text-sm font-medium leading-relaxed">{msg.content}</p>
                          <div className={`text-[8px] font-black uppercase tracking-widest mt-3 ${msg.sender === user._id ? 'text-emerald-100' : 'text-slate-600'} text-right`}>
                             {new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </div>
                       </div>
                    </div>
                  ))}
                  {messages.length === 0 && (
                    <div className="h-full flex items-center justify-center text-slate-700 italic font-black uppercase text-[10px] tracking-widest">Initialising encrypted communication protocol...</div>
                  )}
                </div>

                <div className="p-8 bg-[#020617]/50 border-t border-white/5">
                   <div className="relative flex gap-4">
                      <input 
                        className="flex-1 bg-white/5 border border-white/10 rounded-3xl p-5 pr-20 focus:border-emerald-500 outline-none text-sm italic font-medium" 
                        placeholder="Push your data to the relay..." 
                        value={chatInput}
                        onChange={e => setChatInput(e.target.value)}
                        onKeyDown={e => e.key === 'Enter' && sendMessage()}
                      />
                      <button 
                        onClick={sendMessage}
                        className="absolute right-2 top-1.5 bottom-1.5 bg-emerald-500 text-black px-8 rounded-2xl font-black uppercase tracking-widest text-[9px] hover:bg-emerald-400 transition-all shadow-lg shadow-emerald-500/10"
                      >
                         Relay
                      </button>
                   </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
};

export default Workspace;
