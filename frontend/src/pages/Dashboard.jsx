import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { motion } from 'framer-motion';
import { Link, useNavigate } from 'react-router-dom';
import io from 'socket.io-client';
import { useAuth } from '../context/AuthContext';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, 
  PieChart, Pie, Cell, Legend, AreaChart, Area
} from 'recharts';
import { 
  TrendingUp, Users, DollarSign, Briefcase, Star, 
  CheckCircle2, AlertCircle, Zap, ShieldCheck, 
  ArrowUpRight, ArrowDownRight, LayoutDashboard,
  MessageSquare, FileText, Settings, LogOut,
  Mic, Download
} from 'lucide-react';

const Dashboard = () => {
  const [profile, setProfile] = useState({ _id: '', name: 'Loading...', role: 'Freelancer', skills: [], phone: '', trustScore: 100 });
  const [earnings, setEarnings] = useState({ totalEarnings: 0, completedProjects: 0, pendingPayments: 0 });
  const [clientJobs, setClientJobs] = useState([]); // Specifically for client to see their jobs & proposals
  const [freelancerProposals, setFreelancerProposals] = useState([]); // Specifically for freelancer to see their bids
  const [allMarketplaceJobs, setAllMarketplaceJobs] = useState([]); // All global jobs for freelancer dashboard
  const [recommendedJobs, setRecommendedJobs] = useState([]); // Feature: Smart Matching
  const [careerInsights, setCareerInsights] = useState(null); // Feature: Career Engine
  const [activeTab, setActiveTab] = useState('Overview');
  
  const [jobForm, setJobForm] = useState({ title: '', description: '', budget: '', deadline: '', category: 'Web Development', skills: '' });
  
  const [messages, setMessages] = useState([]);
  const [chatMessage, setChatMessage] = useState('');
  const [selectedChatJob, setSelectedChatJob] = useState(null);
  const [selectedChatUser, setSelectedChatUser] = useState(null);
  const [aiInsight, setAiInsight] = useState({ riskLevel: 'Low', suggestions: [], successScore: 0 });
  const [activeContract, setActiveContract] = useState(null); // Feature 1: AI Contract
  const [isRecording, setIsRecording] = useState(false); // Feature 2: Voice Mode
  const [milestones, setMilestones] = useState([]); // Feature: Milestone System
  const [milestoneForm, setMilestoneForm] = useState({ title: '', amount: '', description: '', show: false });
  const [showRatingModal, setShowRatingModal] = useState(false);
  const [autoReply, setAutoReply] = useState(false); // AI Auto-Reply Toggle

  const fetchCareerInsights = async () => {
    try {
      const { data } = await axios.get(`${import.meta.env.VITE_API_BASE_URL}/api/career/insights`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setCareerInsights(data);
    } catch (err) {
      console.log('Failed to fetch career insights');
    }
  };

  const fetchRecommendedJobs = async () => {
    try {
      const { data } = await axios.get(`${import.meta.env.VITE_API_BASE_URL}/api/jobs/recommended`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setRecommendedJobs(data);
    } catch (err) {
      console.log('Failed to fetch recommended jobs');
    }
  };
  const [ratingData, setRatingData] = useState({ jobId: '', freelancerId: '', score: 5, review: '' });
  const [analytics, setAnalytics] = useState({ stats: [], pieData: [], barData: [], recommendations: [] });
  const [isDataLoading, setIsDataLoading] = useState(true);

  const socketRef = useRef(null);
  const navigate = useNavigate();
  const { token, logout: authLogout } = useAuth();

  // Utility INR formatter
  const formatINR = (amount) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0
    }).format(amount);
  };

  useEffect(() => {
    if (!token) {
      navigate('/register');
      return;
    }
    
    axios.get(`${import.meta.env.VITE_API_BASE_URL}/api/auth/profile`, { headers: { Authorization: `Bearer ${token}` } })
        .then(res => {
          setProfile(res.data);
          fetchAnalytics();
          if (res.data.role === 'Freelancer') {
            fetchFreelancerStats();
            fetchFreelancerProposals();
            fetchAllMarketplaceJobs();
            fetchRecommendedJobs();
            fetchCareerInsights();
          } else {
            fetchClientJobs();
          }
        })
        .catch(err => {
          console.error("Token verification failed, clearing session.", err);
          authLogout();
          navigate('/register');
        });
      
    socketRef.current = io(import.meta.env.VITE_API_BASE_URL);

    // Real-time Dashboard Updates
    socketRef.current.on('dashboard_update', () => {
      console.log('[SOCKET] Dashboard update requested');
      fetchAnalytics();
      if (profile.role === 'Client') fetchClientJobs();
      else { fetchFreelancerProposals(); fetchAllMarketplaceJobs(); }
    });
    
    socketRef.current.on('receive_message', (message) => {
      console.log('[FRONTEND] New message heard from socket:', message);
      setMessages(prev => {
        // Prevent duplicates for our own messages (already added locally)
        const isDuplicate = prev.some(m => m._id === message._id && m._id !== undefined);
        if (isDuplicate) return prev;
        return [...prev, message];
      });
    });

    socketRef.current.on('chat_insight_update', (insight) => {
      setAiInsight(insight);
    });

    return () => {
      if (socketRef.current) socketRef.current.disconnect();
    };
  }, [token, navigate, authLogout]);

  // Neural Auto-Select Intelligence
  useEffect(() => {
    if (activeTab === 'Chat' && !selectedChatJob) {
      const convos = profile.role === 'Freelancer' 
        ? freelancerProposals.filter(p => p.status === 'Accepted').map(p => ({ job: p.job, user: p.job.client, chatRoomId: p.chatRoomId }))
        : clientJobs.flatMap(job => job.proposals.filter(p => p.status === 'Accepted').map(p => ({ job, user: p.freelancer, chatRoomId: p.chatRoomId })));
      
      if (convos.length > 0) {
        openChatWithUser(convos[0].job, convos[0].user, convos[0].chatRoomId);
      }
    }
  }, [activeTab, clientJobs, freelancerProposals, selectedChatJob]);

  const fetchAllMarketplaceJobs = async () => {
    try {
      const { data } = await axios.get(`${import.meta.env.VITE_API_BASE_URL}/api/jobs/all`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setAllMarketplaceJobs(data);
    } catch (err) { console.error('Error fetching marketplace jobs:', err); }
  };
  const fetchAnalytics = async () => {
    try {
      setIsDataLoading(true);
      const { data } = await axios.get(`${import.meta.env.VITE_API_BASE_URL}/api/analytics/dashboard`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setAnalytics(data);
    } catch (err) {
      console.error('Error fetching analytics:', err);
    } finally {
      setIsDataLoading(false);
    }
  };

  const fetchFreelancerProposals = async () => {
    try {
      const { data } = await axios.get(`${import.meta.env.VITE_API_BASE_URL}/api/proposals/my-proposals`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setFreelancerProposals(data);
    } catch (err) {
      console.error('Error fetching proposals:', err);
    }
  };

  const openChatWithUser = async (job, user, chatRoomId) => {
    setSelectedChatJob({ ...job, chatRoomId });
    setSelectedChatUser(user);
    fetchContract(job._id);
    fetchMilestones(job._id);
    setActiveTab('Chat');
    
    if (!chatRoomId) return;

    // Fetch logs
    try {
      const res = await axios.get(`${import.meta.env.VITE_API_BASE_URL}/api/messages/${chatRoomId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setMessages(res.data);
      
      const insightRes = await axios.get(`${import.meta.env.VITE_API_BASE_URL}/api/messages/insights/${chatRoomId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setAiInsight(insightRes.data);
      
      fetchContract(job._id);

      socketRef.current.emit('join_room', chatRoomId);
    } catch (err) {
      console.log('Chat Init failed', err);
    }
  };

  const fetchFreelancerStats = async () => {
    try {
      const { data } = await axios.get(`${import.meta.env.VITE_API_BASE_URL}/api/users/stats`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setProfile(prev => ({ ...prev, ...data }));
    } catch (err) { console.error(err); }
  };

  const runProfileAnalysis = async () => {
    try {
      const { data } = await axios.post(`${import.meta.env.VITE_API_BASE_URL}/api/users/analyze-profile`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      alert('AI Profile Analysis:\n\n' + data.analysis);
    } catch (err) { alert('AI Analysis failed'); }
  };

  const handleAcceptProposal = async (proposalId) => {
    try {
      const { data } = await axios.put(`${import.meta.env.VITE_API_BASE_URL}/api/proposals/${proposalId}/accept`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      fetchClientJobs();
      alert(data.message);
      if (data.contractId) {
        navigate(`/contract/${data.contractId}`);
      } else {
        setActiveTab('Chat');
      }
    } catch (error) {
      console.error('Error accepting proposal:', error);
      alert(error.response?.data?.message || 'Error processing acceptance');
    }
  };

  const handleRejectProposal = async (proposalId) => {
    try {
      await axios.put(`${import.meta.env.VITE_API_BASE_URL}/api/proposals/${proposalId}/reject`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      fetchClientJobs();
      alert('Application Declined');
    } catch (error) {
      console.error('Error rejecting proposal:', error);
      alert('Failed to decline application');
    }
  };

  const fetchClientJobs = async () => {
    try {
      const { data } = await axios.get(`${import.meta.env.VITE_API_BASE_URL}/api/jobs/my-jobs`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setClientJobs(data);
    } catch (error) {
      console.error('Error fetching dashboard jobs:', error);
      if (error.response?.status === 401) {
        localStorage.removeItem('token');
        navigate('/register');
      }
    }
  };

  const handlePostJob = async (e) => {
    e.preventDefault();
    try {
      await axios.post(`${import.meta.env.VITE_API_BASE_URL}/api/jobs`, jobForm, {
        headers: { Authorization: `Bearer ${token}` }
      });
      alert('Job successfully posted!');
      setJobForm({ title: '', description: '', budget: '', deadline: '', category: 'Web Development', skills: '' });
      fetchClientJobs();
    } catch (error) {
      console.error('Job Posting Error:', error);
      const msg = error.response?.data?.message || (error.code === 'ERR_NETWORK' ? 'Network error - ensure backend server is running.' : 'Error posting job.');
      alert(msg);
    }
  };

  const acceptProposal = async (proposalId) => {
    try {
      await axios.post(`${import.meta.env.VITE_API_BASE_URL}/api/client/proposals/accept`, { proposalId }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      alert('Proposal accepted! Project is now in progress.');
      fetchClientJobs();
    } catch (error) {
      alert('Failed to accept proposal.');
    }
  };

  const handlePayment = async (jobId, amount, freelancerId) => {
    try {
      // 1. Create Order
      const { data: order } = await axios.post(`${import.meta.env.VITE_API_BASE_URL}/api/payments/create-order`, 
        { jobId, amount },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      // 2. Handle Mock Order (Dev Mode)
      if (order.mock) {
        console.log(">>> [DEV] Simulating Payment Success for Mock Order");
        const confirmMock = window.confirm("Development Mode: Simulating Payment Success since no valid Razorpay keys were found. Proceed?");
        if (!confirmMock) return;

        await axios.post(`${import.meta.env.VITE_API_BASE_URL}/api/payments/verify`, {
          razorpay_order_id: order.id,
          razorpay_payment_id: 'pay_mock_' + Date.now(),
          razorpay_signature: 'sig_mock_accepted', // Dummy signature for mock mode
          jobId,
          amount,
          freelancerId
        }, { headers: { Authorization: `Bearer ${token}` } });
        
        alert('Payment Simulated Successfully!');
        fetchClientJobs();
        return;
      }

      // 3. Open Real Razorpay
      const options = {
        key: 'rzp_test_key', // This should ideally come from backend config
        amount: order.amount,
        currency: order.currency,
        name: "FreelanceAI",
        description: "Project Completion Payment",
        order_id: order.id,
        handler: async (response) => {
          try {
            await axios.post(`${import.meta.env.VITE_API_BASE_URL}/api/payments/verify`, {
              ...response,
              jobId,
              amount,
              freelancerId
            }, { headers: { Authorization: `Bearer ${token}` } });
            
            alert('Payment Successful!');
            fetchClientJobs();
          } catch (err) {
            alert('Payment Verification Failed: ' + (err.response?.data?.message || err.message));
          }
        },
        prefill: {
          name: profile.name,
          email: profile.email
        },
        theme: { color: "#10b981" }
      };

      const rzp = new window.Razorpay(options);
      rzp.open();
    } catch (err) {
      console.error("Payment Error:", err);
      alert('Payment initialization failed: ' + (err.response?.data?.message || err.message));
    }
  };

  const handleRatingSubmit = async (e) => {
    e.preventDefault();
    try {
      await axios.post(`${import.meta.env.VITE_API_BASE_URL}/api/ratings`, ratingData, {
        headers: { Authorization: `Bearer ${token}` }
      });
      alert('Thank you for your feedback!');
      setShowRatingModal(false);
      fetchClientJobs();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to submit rating');
    }
  };

  const sendMessage = async () => {
    if (!chatMessage.trim() || !selectedChatJob || !selectedChatUser) return;
    
    const msgData = { 
      content: chatMessage, 
      receiverId: selectedChatUser._id, 
      jobId: selectedChatJob._id,
      chatRoomId: selectedChatJob.chatRoomId,
      autoReply: autoReply // Send toggle state to backend
    };
    
    try {
      const { data } = await axios.post(`${import.meta.env.VITE_API_BASE_URL}/api/messages/send`, msgData, {
        headers: { Authorization: `Bearer ${token}` }
      });
      console.log('[FRONTEND] Message sent via API successfully');

      // Requested socket emission
      socketRef.current.emit("sendMessage", {
        text: chatMessage,
        chatRoomId: selectedChatJob.chatRoomId
      });

      setMessages(prev => [...prev, data]);
      setChatMessage('');
    } catch (err) {
      console.error('Failed to send message', err);
    }
  };


  const handleAISuggestion = async () => {
    if (!chatMessage.trim() || !selectedChatJob) return;
    try {
      const { data } = await axios.post(`${import.meta.env.VITE_API_BASE_URL}/api/ai-assistant/suggest-reply`, 
        { draft: chatMessage, jobId: selectedChatJob._id },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setChatMessage(data.reply);
    } catch (err) {
      console.error("AI Suggestion failed", err);
    }
  };

  const startVoiceRecognition = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      alert("Voice recognition not supported in this browser.");
      return;
    }
    const recognition = new SpeechRecognition();
    recognition.lang = 'en-US';
    recognition.onstart = () => setIsRecording(true);
    recognition.onend = () => setIsRecording(false);
    recognition.onresult = (event) => {
      const transcript = event.results[0][0].transcript;
      setChatMessage(transcript);
    };
    recognition.start();
  };

  const fetchContract = async (jobId) => {
    try {
      const { data } = await axios.get(`${import.meta.env.VITE_API_BASE_URL}/api/contracts/${jobId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setActiveContract(data);
    } catch (err) {
      console.log('No contract available yet.');
      setActiveContract(null);
    }
  };

  const signProjectContract = async (jobId) => {
    try {
      const { data } = await axios.put(`${import.meta.env.VITE_API_BASE_URL}/api/contracts/${jobId}/sign`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setActiveContract(data.contract);
      alert('Contract Digitally Signed!');
    } catch (err) {
      alert('Signing failed: ' + (err.response?.data?.message || err.message));
    }
  };

  const triggerFraudScan = async (jobId, freelancerId) => {
    try {
      const { data } = await axios.get(`${import.meta.env.VITE_API_BASE_URL}/api/fraud/${jobId}/${freelancerId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      // Update the local state to show the risk level
      setClientJobs(prev => prev.map(job => {
        if (job._id === jobId) {
          return {
            ...job,
            proposals: job.proposals.map(p => {
              if (p.freelancer._id === freelancerId) {
                return { ...p, riskLevel: data.level };
              }
              return p;
            })
          };
        }
        return job;
      }));
    } catch (err) {
      console.error("Fraud Scan Task Failed:", err);
    }
  };

  const fetchMilestones = async (jobId) => {
    try {
      const { data } = await axios.get(`${import.meta.env.VITE_API_BASE_URL}/api/milestones/${jobId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setMilestones(data);
    } catch (err) {
      console.log('Failed to fetch milestones');
    }
  };

  const handleAddMilestone = async () => {
    if (!milestoneForm.title || !milestoneForm.amount || !selectedChatJob) return;
    try {
       await axios.post(`${import.meta.env.VITE_API_BASE_URL}/api/milestones`, {
          jobId: selectedChatJob._id,
          freelancerId: selectedChatUser._id,
          ...milestoneForm
       }, { headers: { Authorization: `Bearer ${token}` } });
       
       setMilestoneForm({ title: '', amount: '', description: '' });
       fetchMilestones(selectedChatJob._id);
    } catch (err) {
       alert(err.response?.data?.message || 'Error creating milestone');
    }
  };

  const updateMilestone = async (id, status) => {
     try {
        await axios.put(`${import.meta.env.VITE_API_BASE_URL}/api/milestones/${id}/status`, { status }, {
           headers: { Authorization: `Bearer ${token}` }
        });
        fetchMilestones(selectedChatJob._id);
     } catch (err) {
        alert(err.response?.data?.message || 'Error updating milestone');
     }
  };

  const handlePayMilestone = async (mId) => {
    try {
      // Create Razorpay Order
      const { data } = await axios.post(`${import.meta.env.VITE_API_BASE_URL}/api/milestones/${mId}/pay`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });

      const options = {
        key: "rzp_test_dummy_key", 
        amount: data.order.amount,
        currency: "INR",
        name: "FreelanceAI Platform",
        description: "Milestone Secure Disbursement",
        order_id: data.order.id,
        handler: async (response) => {
          // Verify on backend
          try {
            await axios.post(`${import.meta.env.VITE_API_BASE_URL}/api/milestones/verify`, {
              ...response,
              milestoneId: mId
            }, { headers: { Authorization: `Bearer ${token}` } });
            
            alert('Payment Successful & Released!');
            fetchMilestones(selectedChatJob._id);
          } catch (err) {
            alert('Payment Verification Failed');
          }
        },
        prefill: {
          name: profile.name,
          email: profile.email
        },
        theme: {
          color: "#10b981"
        }
      };

      const rzp1 = new window.Razorpay(options);
      rzp1.open();
    } catch (err) {
      alert('Payment Initiation Failed');
    }
  };

  if (isDataLoading) {
    return (
      <div className="min-h-screen bg-[#020617] flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin"></div>
          <p className="text-slate-400 font-extrabold uppercase tracking-widest text-xs animate-pulse">Syncing Neural Link...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#020617] text-white flex font-['Outfit'] overflow-hidden selection:bg-emerald-500/30 selection:text-emerald-400">
      {/* Sidebar - Sleek Minimalist */}
      <div className="w-20 lg:w-72 border-r border-white/5 flex flex-col p-6 h-screen sticky top-0 bg-[#020617]/50 backdrop-blur-3xl z-50">
        <div className="mb-12 flex items-center gap-3 group cursor-pointer px-4">
          <div className="w-10 h-10 bg-gradient-to-br from-emerald-400 to-emerald-600 rounded-xl flex items-center justify-center shadow-lg shadow-emerald-500/20 group-hover:scale-110 transition-transform duration-500">
             <Zap className="text-white w-6 h-6 fill-white" />
          </div>
          <h1 className="text-2xl font-black italic tracking-tighter hidden lg:block group-hover:translate-x-1 transition-transform">NEXUS<span className="text-emerald-500">.</span></h1>
        </div>

        <div className="space-y-4 flex-1">
          {[
            { id: 'Overview', icon: LayoutDashboard },
            { id: 'Analytics', icon: TrendingUp },
            { id: 'Chat', icon: MessageSquare },
            { id: 'Jobs', icon: Briefcase },
            { id: 'Settings', icon: Settings }
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`w-full flex items-center gap-4 px-4 py-4 rounded-2xl transition-all duration-500 group relative ${activeTab === tab.id ? 'bg-white/5 text-emerald-400' : 'text-slate-500 hover:text-slate-200 hover:bg-white/[0.02]'}`}
            >
              {activeTab === tab.id && <motion.div layoutId="activeTab" className="absolute inset-0 bg-white/5 border border-white/5 rounded-2xl -z-10" />}
              <tab.icon className={`w-6 h-6 ${activeTab === tab.id ? 'text-emerald-400' : 'group-hover:scale-110 transition-transform'}`} />
              <span className="font-bold text-sm tracking-tight hidden lg:block uppercase tracking-[0.1em]">{tab.id}</span>
            </button>
          ))}
        </div>

        <button onClick={authLogout} className="mt-auto flex items-center gap-4 px-4 py-4 rounded-2xl text-slate-500 hover:text-rose-400 hover:bg-rose-500/5 transition-all duration-300 group">
          <LogOut className="w-6 h-6 group-hover:rotate-180 transition-transform duration-500" />
          <span className="font-bold text-sm uppercase tracking-widest hidden lg:block">System Shutdown</span>
        </button>
      </div>

      <div className="flex-1 overflow-y-auto h-screen scroll-smooth">
        {/* Top Header */}
        <div className="sticky top-0 bg-[#020617]/50 backdrop-blur-xl border-b border-white/5 z-40 px-10 py-6 flex justify-between items-center">
          <div>
            <h2 className="text-3xl font-black italic tracking-tight uppercase tracking-widest">Dashboard <span className="text-emerald-500 italic lowercase text-lg">/ {activeTab}</span></h2>
            <p className="text-slate-500 text-xs font-black uppercase tracking-[0.3em] mt-1">Status: <span className="text-emerald-500">OPTIMIZED & SECURE</span></p>
          </div>
          <div className="flex items-center gap-6">
            <div className="text-right hidden sm:block">
              <p className="text-sm font-black text-white italic">{profile.name}</p>
              <div className="bg-emerald-500/10 border border-emerald-500/20 px-3 py-1 rounded-full mt-1">
                <span className="text-[10px] text-emerald-400 font-extrabold uppercase tracking-widest">{profile.role} Protocol</span>
              </div>
            </div>
            <div className="relative group">
              <img src={profile.profileImage || `https://api.dicebear.com/7.x/avataaars/svg?seed=${profile.name}`} alt="Profile" className="w-14 h-14 rounded-2xl border-2 border-white/5 group-hover:border-emerald-500/50 transition-all duration-500 cursor-pointer object-cover shadow-2xl" />
              <div className="absolute -bottom-1 -right-1 w-5 h-5 bg-emerald-500 border-4 border-[#020617] rounded-full"></div>
            </div>
          </div>
        </div>

        <div className="p-10 space-y-10">
          {(activeTab === 'Overview' || activeTab === 'Analytics') && (
            <>
              {/* Real-time Stats Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                {analytics.stats.map((stat, idx) => (
                  <motion.div 
                    key={idx}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: idx * 0.1 }}
                    className="bg-white/[0.02] border border-white/5 rounded-[40px] p-8 relative overflow-hidden group hover:border-emerald-500/30 transition-all duration-700"
                  >
                    <div className={`absolute top-0 right-0 w-32 h-32 bg-${stat.color}-500/10 blur-[60px] opacity-0 group-hover:opacity-100 transition-opacity duration-700`}></div>
                    <div className="flex justify-between items-start mb-6">
                      <div className={`p-4 bg-${stat.color}-500/10 rounded-2xl border border-${stat.color}-500/20`}>
                        {idx === 0 ? <DollarSign className={`w-6 h-6 text-${stat.color}-400`} /> : 
                         idx === 1 ? <Briefcase className={`w-6 h-6 text-${stat.color}-400`} /> :
                         idx === 2 ? <CheckCircle2 className={`w-6 h-6 text-${stat.color}-400`} /> :
                         <TrendingUp className={`w-6 h-6 text-${stat.color}-400`} />}
                      </div>
                      <div className="flex items-center gap-1 text-[10px] font-black text-emerald-400">
                        <ArrowUpRight className="w-3 h-3" />
                        {stat.trend}
                      </div>
                    </div>
                    <p className="text-slate-500 text-xs font-black uppercase tracking-[0.2em] mb-2">{stat.label}</p>
                    <h4 className="text-4xl font-black italic tracking-tighter">{stat.value}</h4>
                  </motion.div>
                ))}
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Main Chart - Analytics focus */}
                <div className="lg:col-span-2 bg-white/[0.02] border border-white/5 rounded-[40px] p-10 hover:border-white/10 transition-colors duration-700">
                  <div className="flex justify-between items-center mb-10">
                    <div>
                      <h3 className="text-2xl font-black italic tracking-tight">{profile.role === 'Freelancer' ? 'Earnings Trajectory' : 'Activity Stream'}</h3>
                      <p className="text-slate-500 text-[10px] font-bold uppercase tracking-widest mt-2">Real-time Performance Metrics</p>
                    </div>
                    <div className="bg-white/5 px-4 py-2 rounded-xl flex gap-3 text-xs font-bold text-slate-400 border border-white/5">
                      <span className="text-emerald-400">7 Days</span>
                      <span>30 Days</span>
                      <span>All Time</span>
                    </div>
                  </div>
                  <div className="h-[400px] w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={analytics.barData}>
                        <defs>
                          <linearGradient id="barGradient" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="#10b981" stopOpacity={0.8}/>
                            <stop offset="100%" stopColor="#059669" stopOpacity={0.1}/>
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(255,255,255,0.03)" />
                        <XAxis 
                          dataKey="name" 
                          axisLine={false} 
                          tickLine={false} 
                          tick={{fill: '#64748b', fontSize: 10, fontWeight: 900}} 
                          dy={15}
                        />
                        <YAxis 
                          axisLine={false} 
                          tickLine={false} 
                          tick={{fill: '#64748b', fontSize: 10, fontWeight: 900}} 
                          dx={-10}
                        />
                        <Tooltip 
                          contentStyle={{backgroundColor: '#0f172a', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '16px', color: '#fff'}}
                          cursor={{fill: 'rgba(255,255,255,0.02)'}}
                        />
                        <Bar 
                          dataKey={profile.role === 'Freelancer' ? "earnings" : "projects"} 
                          fill="url(#barGradient)" 
                          radius={[6, 6, 0, 0]} 
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* Pie Chart - Success Ratio */}
                <div className="bg-white/[0.02] border border-white/5 rounded-[40px] p-10 flex flex-col justify-center hover:border-white/10 transition-colors">
                  <div className="text-center mb-8">
                    <h3 className="text-2xl font-black italic tracking-tight">{profile.role === 'Freelancer' ? 'Success Index' : 'Hiring Velocity'}</h3>
                    <p className="text-slate-500 text-[10px] font-bold uppercase tracking-widest mt-2">{profile.role === 'Freelancer' ? 'Win/Loss Distribution' : 'Open vs Filled Vacancies'}</p>
                  </div>
                  <div className="h-[300px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={analytics.pieData}
                          innerRadius={80}
                          outerRadius={110}
                          paddingAngle={10}
                          dataKey="value"
                        >
                          {analytics.pieData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.fill} className="focus:outline-none" />
                          ))}
                        </Pie>
                        <Tooltip 
                          contentStyle={{backgroundColor: '#0f172a', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '16px'}}
                          itemStyle={{color: '#fff'}}
                        />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                  <div className="mt-8 space-y-4">
                    {analytics.pieData.map((entry, index) => (
                      <div key={index} className="flex justify-between items-center bg-white/5 p-4 rounded-2xl border border-white/5">
                        <div className="flex items-center gap-3">
                          <div className="w-3 h-3 rounded-full" style={{backgroundColor: entry.fill}}></div>
                          <span className="text-xs font-black uppercase tracking-widest text-slate-300">{entry.name}</span>
                        </div>
                        <span className="text-lg font-black italic">{entry.value}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Smart Recommendations Section */}
              <div className="bg-gradient-to-br from-emerald-500/5 to-white/[0.02] border border-emerald-500/10 rounded-[40px] p-10">
                <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-10 gap-4">
                  <div>
                    <div className="flex items-center gap-3 mb-2">
                      <Zap className="w-6 h-6 text-emerald-400 fill-emerald-500" />
                      <h3 className="text-2xl font-black italic tracking-tight uppercase tracking-widest">Neural Matches <span className="text-emerald-500/50 italic lowercase">/ Smart AI Suggestions</span></h3>
                    </div>
                    <p className="text-slate-500 text-[10px] font-bold uppercase tracking-widest ml-9">Algorithmic suggestions baked by project demand & expertise</p>
                  </div>
                  <div className="bg-emerald-500 text-black px-6 py-3 rounded-2xl font-black text-xs uppercase tracking-widest cursor-pointer hover:bg-emerald-400 transition-colors shadow-lg shadow-emerald-500/20 group flex items-center gap-2">
                    Refresh Index <Zap className="w-3 h-3 group-hover:animate-bounce" />
                  </div>
                </div>
                  {/* AI Career Growth Engine UI */}
                  {careerInsights && (
                     <div className="mb-20 grid grid-cols-1 lg:grid-cols-3 gap-8">
                        <div className="lg:col-span-2 bg-white/5 border border-white/5 p-10 rounded-[40px] relative overflow-hidden group">
                           <div className="absolute top-0 right-0 p-8 opacity-20">
                              <Zap className="w-20 h-20 text-emerald-500" />
                           </div>
                           <h3 className="text-[10px] font-black text-slate-500 uppercase tracking-[0.3em] mb-10">AI Growth Advisor v1.0</h3>
                           <p className="text-xl font-black italic mb-8 uppercase tracking-tighter text-white">"{careerInsights.insights.summary}"</p>
                           
                           <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-10">
                              {careerInsights.insights.suggestions.map((tip, idx) => (
                                 <div key={idx} className="flex gap-4 items-start bg-white/[0.02] p-6 rounded-3xl border border-white/5 group-hover:border-emerald-500/20 transition-all">
                                    <div className="w-2 h-2 bg-emerald-500 rounded-full mt-2 shadow-lg shadow-emerald-500/50"></div>
                                    <p className="text-xs text-slate-400 italic leading-relaxed">{tip}</p>
                                 </div>
                              ))}
                           </div>

                           <div className="flex flex-wrap gap-3 pt-8 border-t border-white/5">
                              {careerInsights.skillRecommendations.map((skill, idx) => (
                                 <span key={idx} className="px-4 py-2 bg-emerald-500/10 text-emerald-500 rounded-full text-[9px] font-black uppercase tracking-widest border border-emerald-500/20">Skill Gap: {skill}</span>
                              ))}
                           </div>
                        </div>

                         <div className="bg-emerald-500 p-10 rounded-[40px] text-black shadow-2xl shadow-emerald-500/10 flex flex-col justify-between">
                            <div>
                               <h4 className="text-[10px] font-black uppercase tracking-widest mb-10 opacity-70">Personal Operational Matrix</h4>
                               <div className="space-y-6">
                                  <div className="flex justify-between items-end border-b border-black/10 pb-4">
                                     <span className="text-[9px] font-bold uppercase opacity-50">Win Rate</span>
                                     <span className="text-3xl font-black italic">{careerInsights.stats.winRate}%</span>
                                  </div>
                                  <div className="flex justify-between items-end border-b border-black/10 pb-4">
                                     <span className="text-[9px] font-bold uppercase opacity-50">Career Capital</span>
                                     <span className="text-3xl font-black italic">₹{careerInsights.stats.totalEarnings}</span>
                                  </div>
                                  <div className="flex justify-between items-end">
                                     <span className="text-[9px] font-bold uppercase opacity-50">Market Trust</span>
                                     <span className="text-3xl font-black italic">{careerInsights.stats.trustScore}</span>
                                  </div>
                               </div>
                            </div>
                            
                            <div className="mt-12 pt-8 border-t border-black/10">
                               <p className="text-[10px] font-black uppercase tracking-widest mb-3 opacity-70">Growth Velocity</p>
                               <div className="h-4 bg-black/10 rounded-full overflow-hidden">
                                  <motion.div 
                                    initial={{ width: 0 }} 
                                    animate={{ width: `${careerInsights.insights.growthScore}%` }} 
                                    className="h-full bg-black shadow-lg"
                                  />
                               </div>
                            </div>
                         </div>
                     </div>
                  )}

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-20">
                  {analytics.recommendations.map((rec, idx) => (
                    <motion.div 
                      key={idx}
                      whileHover={{ scale: 1.02 }}
                      className="bg-white/5 border border-white/10 p-8 rounded-[32px] hover:bg-white/[0.08] transition-all duration-500 group relative overflow-hidden"
                    >
                      <div className="absolute top-0 right-0 p-4 opacity-50 group-hover:opacity-100 transition-opacity">
                        <ShieldCheck className="w-5 h-5 text-emerald-500" />
                      </div>
                      <div className="bg-emerald-500/10 text-emerald-400 px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-widest w-max mb-6 border border-emerald-500/20">
                        {rec.reason}
                      </div>
                      <h4 className="text-xl font-bold mb-4 line-clamp-1">{rec.title}</h4>
                      <div className="flex justify-between items-center">
                        <div>
                          <p className="text-slate-500 text-[10px] font-black uppercase tracking-[0.2em] mb-1">Proposed Value</p>
                          <span className="text-2xl font-black italic text-emerald-400">{rec.budget}</span>
                        </div>
                        <Link to={profile.role === 'Freelancer' ? "/jobs" : "/dashboard"} className="p-4 bg-white/10 rounded-2xl border border-white/10 group-hover:bg-emerald-500 group-hover:text-black transition-all duration-500">
                          <ArrowUpRight className="w-5 h-5" />
                        </Link>
                      </div>
                    </motion.div>
                  ))}
                </div>
              </div>

              {profile.role === 'Client' && (
                <div className="bg-white/[0.02] border border-white/5 rounded-[40px] p-10 mt-10">
                  <h3 className="text-2xl font-black italic uppercase tracking-widest mb-8">Recent Broadcasts</h3>
                  <div className="space-y-4">
                    {clientJobs.slice(0, 3).map(job => (
                      <div key={job._id} className="flex justify-between items-center bg-white/5 p-6 rounded-3xl border border-white/5">
                        <div>
                          <h4 className="font-bold text-lg">{job.title}</h4>
                          <span className="text-[10px] text-slate-500 uppercase font-black">{job.category}</span>
                        </div>
                        <button onClick={() => setActiveTab('Jobs')} className="text-emerald-500 font-black text-xs uppercase hover:underline">Manage</button>
                      </div>
                    ))}
                    {clientJobs.length === 0 && <p className="text-slate-500 italic">No active projects found in pipeline.</p>}
                  </div>
                </div>
              )}
            </>
          )}
        </div>

          {activeTab === 'Jobs' && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-10">
              {profile.role === 'Freelancer' ? (
                <div className="space-y-6">
                   <h2 className="text-2xl font-black flex items-center gap-3 italic">
                     <span className="w-2 h-8 bg-emerald-500 rounded-full"></span>
                     Active Proposals
                   </h2>
                   <div className="grid gap-4">
                     {freelancerProposals.map(prop => (
                       <motion.div key={prop._id} whileHover={{ x: 10 }} className="bg-white/5 border border-white/5 p-8 rounded-[32px] flex justify-between items-center group hover:border-emerald-500/30 transition-all">
                          <div>
                            <h4 className="text-xl font-black text-white group-hover:text-emerald-400 transition-colors uppercase tracking-tight italic">{prop.job?.title}</h4>
                            <div className="flex gap-4 items-center mt-3">
                              <span className="text-emerald-500 font-black text-sm">₹{prop.bidAmount}</span>
                              <span className="w-1 h-1 bg-slate-700 rounded-full"></span>
                              <span className={`text-[10px] uppercase font-black tracking-widest ${prop.status === 'Accepted' ? 'text-emerald-400' : prop.status === 'Rejected' ? 'text-rose-500 italic' : 'text-slate-500'}`}>{prop.status === 'Rejected' ? 'Declined' : prop.status || 'Pending Review'}</span>
                            </div>
                          </div>
                          {prop.status === 'Accepted' ? (
                            <button onClick={() => openChatWithUser(prop.job, prop.job.client, prop.chatRoomId)} className="bg-emerald-500 text-black py-3 px-8 rounded-2xl text-[10px] uppercase tracking-widest font-black transition-all border border-emerald-500 shadow-lg shadow-emerald-500/20">Open Comms</button>
                          ) : (
                            <button className="bg-white/5 opacity-50 py-3 px-8 rounded-2xl text-[10px] uppercase tracking-widest font-black transition-all border border-white/10 cursor-not-allowed">Pending Review</button>
                          )}
                       </motion.div>
                     ))}
                     {freelancerProposals.length === 0 && (
                     <div className="bg-white/5 p-20 text-center rounded-[40px] border border-dashed border-white/10 opacity-50 italic text-slate-500 font-black uppercase tracking-widest">
                         No active applications. Launch a new bid from the marketplace.
                       </div>
                     )}
                   </div>

                    {/* Recommended Jobs Section - Feature Implementation */}
                    {recommendedJobs.length > 0 && (
                      <div className="mb-20">
                         <h2 className="text-2xl font-black flex items-center gap-3 italic mb-8">
                            <span className="w-2 h-8 bg-emerald-500 rounded-full"></span>
                            Neural Matches for You
                         </h2>
                         <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                            {recommendedJobs.map(job => (
                              <motion.div 
                                key={job._id} 
                                whileHover={{ y: -5 }}
                                className="bg-white/5 border border-white/5 p-10 rounded-[40px] relative overflow-hidden group hover:border-emerald-500/30 transition-all"
                              >
                                 <div className="absolute top-0 right-0 p-8">
                                    <div className={`px-4 py-2 rounded-full text-[10px] font-black uppercase tracking-widest border ${job.matchScore >= 80 ? 'bg-emerald-500 text-black border-emerald-400' : 'bg-white/10 text-white border-white/5'}`}>
                                       {job.matchLabel} {job.matchScore}%
                                    </div>
                                 </div>

                                 <span className="text-[10px] font-black uppercase text-slate-500 tracking-[0.2em] block mb-4 italic">Project Alignment v1.0</span>
                                 <h4 className="text-2xl font-black italic mb-2 uppercase tracking-tighter text-white">{job.title}</h4>
                                 <p className="text-sm text-slate-400 line-clamp-2 mb-8 font-light leading-relaxed">"{job.description}"</p>
                                 
                                 <div className="flex items-center justify-between mt-auto">
                                    <div>
                                       <p className="text-[9px] font-black uppercase text-slate-500 mb-1">Proposed Value</p>
                                       <span className="text-2xl font-black text-emerald-400 italic font-['Outfit']">₹{job.budget}</span>
                                    </div>
                                    <Link to="/jobs" className="p-5 bg-white/5 border border-white/10 rounded-2xl group-hover:bg-emerald-500 group-hover:text-black transition-all">
                                       <ArrowUpRight className="w-6 h-6" />
                                    </Link>
                                 </div>
                              </motion.div>
                            ))}
                         </div>
                      </div>
                    )}

                   <h2 className="text-2xl font-black flex items-center gap-3 italic mt-16">
                     <span className="w-2 h-8 bg-emerald-500 rounded-full"></span>
                     Global Opportunities
                   </h2>
                   <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      {allMarketplaceJobs.map(job => (
                        <div key={job._id} className="bg-white/5 border border-white/5 p-8 rounded-[32px] group hover:border-emerald-500/30 transition-all flex flex-col justify-between">
                            <div>
                               <div className="flex justify-between items-start mb-4">
                                  <span className="text-[10px] bg-white/10 px-3 py-1 rounded-full uppercase font-black text-slate-400">{job.category}</span>
                                  <span className="text-emerald-500 font-black text-lg">₹{job.budget}</span>
                               </div>
                               <h4 className="text-xl font-black italic mb-2 uppercase">{job.title}</h4>
                               <p className="text-sm text-slate-400 line-clamp-2 mb-6 italic">"{job.description}"</p>
                            </div>
                            <Link to="/jobs" className="bg-white/5 group-hover:bg-emerald-500 group-hover:text-black py-3 px-6 rounded-2xl text-[10px] uppercase tracking-widest font-black transition-all border border-white/10 flex items-center justify-center gap-2">
                               Bid on Project <ArrowUpRight className="w-4 h-4" />
                            </Link>
                        </div>
                      ))}
                   </div>
                </div>
              ) : (
                <div className="space-y-12">
                  <div className="flex justify-between items-center">
                    <h2 className="text-2xl font-black flex items-center gap-3 italic">
                      <span className="w-2 h-8 bg-emerald-500 rounded-full"></span>
                      Broadcast Management
                    </h2>
                    <button onClick={() => setActiveTab('Settings')} className="bg-emerald-500 text-black px-6 py-3 rounded-2xl font-black text-[10px] uppercase tracking-widest hover:bg-emerald-400 transition-colors">Post New Scope</button>
                  </div>
                  {clientJobs.map(job => (
                    <div key={job._id} className="bg-white/[0.02] border border-white/5 rounded-[40px] p-10 group hover:border-white/10 transition-colors">
                      <div className="flex justify-between items-start mb-10 pb-8 border-b border-white/5">
                        <div>
                          <div className="flex items-center gap-3 mb-2">
                             <span className="px-3 py-1 bg-white/5 text-slate-500 rounded-full text-[10px] font-black uppercase tracking-widest border border-white/10">{job.category}</span>
                             <div className="flex gap-1">
                               {job.skills?.slice(0,3).map((s,i) => <span key={i} className="text-[8px] text-emerald-500/50 uppercase font-black">#{s}</span>)}
                             </div>
                          </div>
                          <h2 className="text-3xl font-black text-white mb-3 italic tracking-tight uppercase tracking-tighter">{job.title}</h2>
                          <div className="flex gap-3">
                            <span className="px-3 py-1 bg-emerald-500/10 text-emerald-400 rounded-full text-[10px] font-black uppercase tracking-widest border border-emerald-500/20">{job.status}</span>
                            <span className="px-3 py-1 bg-white/5 text-slate-400 rounded-full text-[10px] font-black uppercase tracking-widest font-['Outfit']">₹{job.budget} Pipeline</span>
                          </div>
                        </div>
                        <Link to="/jobs" className="text-[10px] font-black uppercase text-slate-500 hover:text-emerald-400 transition-colors tracking-widest">Edit Specification</Link>
                      </div>

                      <h4 className="text-slate-500 text-[10px] font-black uppercase tracking-[0.2em] mb-8">Vetted Applicants ({job.proposals?.length || 0})</h4>
                      
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                        {job.proposals?.length === 0 ? (
                          <div className="col-span-2 py-10 text-center text-slate-600 bg-white/5 rounded-3xl border border-dashed border-white/5 italic uppercase font-black text-[10px] tracking-widest">Searching for world-class talent...</div>
                        ) : (
                          job.proposals.map(prop => (
                            <motion.div key={prop._id} whileHover={{ y: -5 }} className="bg-slate-950 border border-white/5 p-8 rounded-[32px] group hover:border-emerald-500/30 transition-all flex flex-col">
                               <div className="flex items-center gap-5 mb-6">
                                 <div className="w-14 h-14 bg-emerald-500 rounded-2xl flex items-center justify-center font-black text-2xl text-slate-900 italic transform transition-transform group-hover:rotate-12">
                                   {prop.freelancer?.name[0]}
                                 </div>
                                 <div className="flex-1">
                                   <div className="flex justify-between items-start">
                                      <h5 className="font-black text-xl text-white group-hover:text-emerald-400 leading-none mb-2">{prop.freelancer?.name}</h5>
                                      <ShieldCheck className="w-4 h-4 text-emerald-500" />
                                   </div>
                                   <div className="flex items-center gap-2 mb-2">
                                      <span className="text-yellow-500 text-xs">★</span>
                                      <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{prop.freelancer?.averageRating?.toFixed(1) || '0.0'} Trust Index</span>
                                      
                                      {/* Neural Fraud Risk Badge */}
                                      <div 
                                        onMouseEnter={() => triggerFraudScan(job._id, prop.freelancer._id)}
                                        className={`ml-3 text-[8px] px-2 py-1 rounded-full border font-black uppercase tracking-widest transition-all cursor-help ${prop.riskLevel === 'High' ? 'bg-rose-500/10 text-rose-500 border-rose-500/20' : prop.riskLevel === 'Medium' ? 'bg-yellow-500/10 text-yellow-500 border-yellow-500/20' : 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20'}`}>
                                        {prop.riskLevel ? `Risk: ${prop.riskLevel}` : 'Neural Scan'}
                                      </div>
                                    </div>
                                 </div>
                               </div>

                               <p className="text-slate-400 text-xs italic leading-relaxed mb-8 line-clamp-3">"{prop.proposalText}"</p>

                               <div className="mt-auto flex items-center justify-between">
                                  <div>
                                    <p className="text-[8px] font-black uppercase text-slate-500 mb-1">Bid Pipeline</p>
                                    <span className="text-xl font-black text-emerald-400 italic font-['Outfit']">₹{prop.bidAmount}</span>
                                  </div>
                                  
                                  {prop.status === 'Accepted' && (
                                    <button onClick={() => openChatWithUser(job, prop.freelancer, prop.chatRoomId)} className="bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 px-6 py-3 rounded-2xl text-[10px] uppercase tracking-widest font-black transition-all hover:bg-emerald-500/20">Open Comms</button>
                                  )}
                                  
                                  {prop.status === 'Rejected' && (
                                    <span className="text-[10px] font-black uppercase tracking-widest text-rose-500 bg-rose-500/5 px-4 py-2 rounded-xl border border-rose-500/10 italic">Application Declined</span>
                                  )}

                                  {prop.status === 'Pending' && (
                                    <div className="flex gap-3">
                                      <button 
                                        onClick={() => handleRejectProposal(prop._id)}
                                        className="bg-white/5 border border-white/10 hover:bg-rose-500/10 hover:text-rose-500 px-4 py-3 rounded-2xl text-[10px] uppercase tracking-widest font-black transition-all"
                                      >
                                        Decline
                                      </button>
                                      <button 
                                        onClick={() => handleAcceptProposal(prop._id)}
                                        className="bg-white/5 border border-white/10 hover:bg-emerald-500 hover:text-black px-6 py-3 rounded-2xl text-[10px] uppercase tracking-widest font-black transition-all shadow-lg shadow-emerald-500/5 group/btn flex items-center gap-2"
                                      >
                                        Accept Bid <Zap className="w-3 h-3 group-hover/btn:fill-black" />
                                      </button>
                                    </div>
                                  )}
                               </div>
                            </motion.div>
                          ))
                        )}
                      </div>
                    </div>
                  ))}
                  {clientJobs.length === 0 && (
                    <div className="bg-white/5 p-24 text-center rounded-[40px] border border-dashed border-white/10 opacity-50">
                      <h3 className="text-xl font-black mb-4 italic uppercase tracking-widest">No Active Broadcasts</h3>
                      <button onClick={() => setActiveTab('Settings')} className="bg-emerald-500 text-black px-10 py-4 rounded-2xl font-black uppercase tracking-[0.2em] text-xs">Post Your First Project</button>
                    </div>
                  )}
                </div>
              )}
            </motion.div>
          )}

          {activeTab === 'Settings' && profile.role === 'Client' && (
            <motion.div initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} className="max-w-4xl mx-auto bg-white/[0.02] border border-white/5 p-12 rounded-[40px] relative overflow-hidden mt-10">
                <div className="absolute -top-24 -right-24 w-64 h-64 bg-emerald-500/5 rounded-full blur-3xl"></div>
                <header className="mb-16">
                  <h1 className="text-5xl font-black mb-4 tracking-tighter italic uppercase">Broadcast <span className="text-emerald-500">New Scope</span></h1>
                  <p className="text-slate-500 text-xl font-light italic">Define the milestones for your next enterprise-grade project.</p>
                </header>
                <form onSubmit={handlePostJob} className="space-y-12">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
                    <div className="space-y-3">
                      <label className="text-slate-500 text-[10px] font-black uppercase tracking-[0.3em] px-2 italic">Project Identification</label>
                      <input type="text" required value={jobForm.title} onChange={e => setJobForm({...jobForm, title: e.target.value})} className="w-full bg-white/5 border border-white/10 rounded-2xl py-6 px-8 text-xl font-bold focus:outline-none focus:border-emerald-500/50 transition-all text-white" placeholder="e.g. Next.js SaaS Engine" />
                    </div>
                    <div className="space-y-3">
                      <label className="text-slate-500 text-[10px] font-black uppercase tracking-[0.3em] px-2 italic">Job Category</label>
                      <select 
                        required 
                        value={jobForm.category} 
                        onChange={e => setJobForm({...jobForm, category: e.target.value})} 
                        className="w-full bg-white/5 border border-white/10 rounded-2xl py-6 px-8 text-xl font-bold focus:outline-none focus:border-emerald-500/50 transition-all text-white appearance-none"
                      >
                        {['Web Development', 'Mobile Apps', 'UI/UX Design', 'AI/ML', 'Content Writing', 'Data Analysis', 'Video Editing'].map(cat => (
                          <option key={cat}>{cat}</option>
                        ))}
                      </select>
                    </div>
                    <div className="space-y-3">
                      <label className="text-slate-500 text-[10px] font-black uppercase tracking-[0.3em] px-2 italic">Budgetary Cap (₹)</label>
                      <div className="relative">
                        <span className="absolute left-6 top-1/2 -translate-y-1/2 text-emerald-500 font-black text-xl">₹</span>
                        <input type="number" required value={jobForm.budget} onChange={e => setJobForm({...jobForm, budget: e.target.value})} className="w-full bg-white/5 border border-white/10 rounded-2xl py-6 pl-14 pr-8 text-xl font-bold focus:outline-none focus:border-emerald-500/50 transition-all font-['Outfit'] text-white" placeholder="50,000" />
                      </div>
                    </div>
                    <div className="space-y-3">
                      <label className="text-slate-500 text-[10px] font-black uppercase tracking-[0.3em] px-2 italic">Required Skills (Comma separated)</label>
                      <input type="text" required value={jobForm.skills} onChange={e => setJobForm({...jobForm, skills: e.target.value})} className="w-full bg-white/5 border border-white/10 rounded-2xl py-6 px-8 text-xl font-bold focus:outline-none focus:border-emerald-500/50 transition-all text-white" placeholder="React, Node.js, AI" />
                    </div>
                  </div>
                    <div className="space-y-3 relative group">
                      <div className="flex justify-between items-center px-2">
                        <label className="text-slate-500 text-[10px] font-black uppercase tracking-[0.3em] italic">Functional Specification</label>
                        <button 
                          type="button"
                          onClick={async () => {
                            if (!jobForm.description) return;
                            try {
                              const { data } = await axios.post(`${import.meta.env.VITE_API_BASE_URL}/api/jobs/improve`, { description: jobForm.description }, { headers: { Authorization: `Bearer ${token}` } });
                              setJobForm({ ...jobForm, description: data.improved });
                            } catch (err) { alert('AI Improver failed'); }
                          }}
                          className="text-[9px] font-black text-emerald-500 hover:text-emerald-400 uppercase tracking-widest flex items-center gap-1 transition-colors"
                        >
                          <Zap className="w-3 h-3 fill-emerald-500" />
                          AI Enhance
                        </button>
                      </div>
                      <textarea required value={jobForm.description} onChange={e => setJobForm({...jobForm, description: e.target.value})} rows="8" className="w-full bg-white/5 border border-white/10 rounded-[32px] py-6 px-8 text-lg font-light leading-relaxed resize-none focus:outline-none focus:border-emerald-500/50 transition-all text-white" placeholder="Detail the technical requirements and delivery expectations..."></textarea>
                    </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
                    <div className="space-y-3">
                      <label className="text-slate-500 text-[10px] font-black uppercase tracking-[0.3em] px-2 italic">Target Delivery Date</label>
                      <input type="date" required value={jobForm.deadline} onChange={e => setJobForm({...jobForm, deadline: e.target.value})} className="w-full bg-white/5 border border-white/10 rounded-2xl py-6 px-8 focus:outline-none focus:border-emerald-500/50 transition-all" style={{colorScheme: 'dark'}}/>
                    </div>
                    <div className="flex items-end">
                       <button type="submit" className="w-full bg-emerald-500 text-black py-6 rounded-2xl uppercase tracking-[0.4em] text-sm font-black italic shadow-2xl shadow-emerald-500/20 hover:bg-emerald-400 transition-all">
                         Authorize Broadcast
                       </button>
                    </div>
                  </div>
                </form>
            </motion.div>
          )}

          {activeTab === 'Settings' && profile.role === 'Freelancer' && (
             <div className="max-w-4xl mx-auto bg-white/[0.02] border border-white/5 p-24 rounded-[40px] text-center mt-10">
                <Settings className="w-16 h-16 text-slate-700 mx-auto mb-8" />
                <h3 className="text-2xl font-black italic uppercase tracking-widest text-slate-500 mb-4">Neural Config Locked</h3>
                <p className="text-slate-600 font-bold max-w-sm mx-auto">Advanced account configurations are currently being optimized. System parity will be restored in the next update.</p>
             </div>
          )}
          {activeTab === 'Profile' && (
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="max-w-4xl mx-auto space-y-10">
              <div className="bg-white/[0.02] border border-white/5 p-12 rounded-[40px] flex flex-col md:flex-row items-center gap-12 relative overflow-hidden">
                <div className="absolute top-0 right-0 p-8 opacity-5">
                  <ShieldCheck className="w-64 h-64 text-emerald-500" />
                </div>
                
                <div className="relative">
                  <div className="w-48 h-48 bg-emerald-500 rounded-[3rem] shadow-2xl shadow-emerald-500/20 flex items-center justify-center font-black text-6xl text-slate-900 border-4 border-[#020617] italic transition-transform hover:rotate-6">
                    {profile.name[0]}
                  </div>
                  <div className="absolute -bottom-4 -right-4 bg-slate-900 border border-white/10 px-4 py-2 rounded-2xl flex items-center gap-2">
                     <div className="w-2.5 h-2.5 bg-emerald-500 rounded-full animate-pulse"></div>
                     <span className="text-[10px] font-black text-white uppercase tracking-widest">Active</span>
                  </div>
                </div>

                <div className="flex-1 text-center md:text-left">
                  <h1 className="text-5xl font-black mb-4 tracking-tighter italic uppercase">{profile.name}</h1>
                  <div className="flex flex-wrap justify-center md:justify-start gap-4 mb-8">
                     <span className="px-4 py-1.5 bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 rounded-full text-[10px] font-black uppercase tracking-widest">Verified {profile.role}</span>
                     <span className="px-4 py-1.5 bg-white/5 text-slate-400 border border-white/10 rounded-full text-[10px] font-black uppercase tracking-widest">ID: {profile._id.slice(-8)}</span>
                     {profile.role === 'Freelancer' && (
                       <button 
                        onClick={runProfileAnalysis}
                        className="px-4 py-1.5 bg-white/5 text-emerald-400 border border-emerald-500/20 rounded-full text-[10px] font-black uppercase tracking-widest hover:bg-emerald-500/10 transition-colors flex items-center gap-2"
                       >
                         <Zap className="w-3 h-3 fill-emerald-400" />
                         AI Analyzer
                       </button>
                     )}
                  </div>

                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
                     <div className="p-4 bg-white/5 rounded-2xl border border-white/5">
                        <p className="text-[9px] font-black text-slate-500 uppercase mb-1">Reputation</p>
                        <h4 className="text-2xl font-black text-emerald-400">{profile.trustScore}%</h4>
                     </div>
                     <div className="p-4 bg-white/5 rounded-2xl border border-white/5">
                        <p className="text-[9px] font-black text-slate-500 uppercase mb-1">Rank</p>
                        <h4 className="text-2xl font-black text-white italic">#{profile.rank || '1'}</h4>
                     </div>
                     <div className="p-4 bg-white/5 rounded-2xl border border-white/5">
                        <p className="text-[9px] font-black text-slate-500 uppercase mb-1">P-Score</p>
                        <h4 className="text-2xl font-black text-emerald-500 italic">{profile.performanceScore || '100'}</h4>
                     </div>
                     <div className="p-4 bg-white/5 rounded-2xl border border-white/5">
                        <p className="text-[9px] font-black text-slate-500 uppercase mb-1">Node Rate</p>
                        <h4 className="text-2xl font-black text-white italic">{profile.completionRate || '100'}%</h4>
                     </div>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
                 <div className="bg-white/5 p-10 rounded-[40px] border border-white/5">
                    <h4 className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-8 px-1">Capability Stack</h4>
                    <div className="flex flex-wrap gap-3">
                       {(profile.skills || []).length === 0 ? <p className="text-slate-600 italic text-sm">Deployment ready. No tags defined.</p> : profile.skills.map(skill => (
                         <div key={skill} className="px-5 py-3 bg-slate-900 border border-white/5 rounded-2xl text-xs font-bold text-slate-300 hover:border-emerald-500/30 transition-all flex items-center gap-2">
                            <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full"></span>
                            {skill}
                         </div>
                       ))}
                    </div>
                 </div>

                 <div className="bg-white/5 p-10 rounded-[40px] border border-white/5">
                    <h4 className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-8 px-1">Network Identity</h4>
                    <div className="space-y-6">
                      <div className="flex items-center gap-5">
                         <div className="w-12 h-12 bg-white/5 rounded-2xl flex items-center justify-center text-xl border border-white/5">📱</div>
                         <div>
                           <p className="text-[9px] font-black text-slate-500 uppercase mb-1">Secure Line</p>
                           <p className="text-lg font-black text-white tracking-widest">{profile.phone || '000-000-0000'}</p>
                         </div>
                      </div>
                      <div className="flex items-center gap-5">
                         <div className="w-12 h-12 bg-white/5 rounded-2xl flex items-center justify-center text-xl border border-white/5">📧</div>
                         <div>
                           <p className="text-[9px] font-black text-slate-500 uppercase mb-1">Neural Relay</p>
                           <p className="text-lg font-black text-white tracking-tight">{profile.email}</p>
                         </div>
                      </div>
                    </div>
                 </div>
              </div>
            </motion.div>
          )}

        {activeTab === 'Chat' && (
          <div className="h-[calc(100vh-10rem)] flex gap-8 px-10 pb-10">
            {/* Conversations Sidebar */}
            <div className="w-80 flex flex-col bg-white/[0.02] border border-white/5 rounded-[40px] overflow-hidden">
              <div className="p-8 border-b border-white/5 bg-white/[0.02]">
                <h3 className="text-[10px] font-black text-slate-500 uppercase tracking-[0.3em] mb-4">Neural Relay List</h3>
                <p className="text-[8px] text-emerald-500/50 uppercase font-black tracking-widest leading-none">Status: Connected to Node</p>
              </div>
              <div className="flex-1 overflow-y-auto p-4 space-y-3 custom-scrollbar">
                {(() => {
                  const convos = profile.role === 'Freelancer' 
                    ? freelancerProposals.filter(p => p.status === 'Accepted').map(p => ({ job: p.job, user: p.job.client, chatRoomId: p.chatRoomId }))
                    : clientJobs.flatMap(job => job.proposals.filter(p => p.status === 'Accepted').map(p => ({ job, user: p.freelancer, chatRoomId: p.chatRoomId })));
                  
                  if (convos.length === 0) {
                    return (
                      <div className="p-8 text-center bg-white/[0.02] rounded-3xl border border-dashed border-white/5 opacity-50">
                        <p className="text-[9px] font-black text-slate-500 uppercase leading-relaxed">No active project streams available for uplink.</p>
                      </div>
                    );
                  }

                  return convos.map((convo, idx) => (
                    <button
                      key={idx}
                      onClick={() => openChatWithUser(convo.job, convo.user, convo.chatRoomId)}
                      className={`w-full p-6 rounded-3xl border transition-all duration-500 text-left group relative overflow-hidden ${selectedChatJob?._id === convo.job?._id && selectedChatUser?._id === convo.user?._id ? 'bg-emerald-500/10 border-emerald-500/30' : 'bg-white/5 border-white/5 hover:border-emerald-500/20'}`}
                    >
                      <div className="flex items-center gap-4 relative z-10">
                        <div className="w-10 h-10 bg-emerald-500/10 rounded-xl flex items-center justify-center font-black text-xs text-emerald-500 border border-emerald-500/20">
                           {convo.user?.name[0]}
                        </div>
                        <div className="flex-1 min-w-0">
                          <h4 className="text-xs font-black text-white truncate uppercase tracking-tighter mb-1">{convo.job?.title}</h4>
                          <p className="text-[9px] font-bold text-slate-500 uppercase tracking-widest truncate">{convo.user?.name}</p>
                        </div>
                      </div>
                      {selectedChatJob?._id === convo.job?._id && selectedChatUser?._id === convo.user?._id && (
                        <div className="absolute top-2 right-2 w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse shadow-[0_0_8px_rgba(16,185,129,0.8)]"></div>
                      )}
                    </button>
                  ));
                })()}
              </div>
            </div>

            {/* Chat Box */}
            <div className="flex-1 flex flex-col bg-white/[0.02] border border-white/5 rounded-[40px] overflow-hidden relative">
              {!selectedChatJob && (
                <div className="absolute inset-0 bg-[#020617]/95 backdrop-blur-xl z-20 flex flex-col items-center justify-center p-12 text-center overflow-hidden">
                   {/* Background Neural Decoration */}
                  <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[300px] h-[300px] bg-emerald-500/5 rounded-full blur-[80px]"></div>
                  
                  <div className="relative z-10 w-24 h-24 bg-emerald-500/10 rounded-3xl flex items-center justify-center mb-8 border border-emerald-500/20 rotate-12">
                    <MessageSquare className="w-10 h-10 text-emerald-500 -rotate-12" />
                  </div>
                  <h3 className="relative z-10 text-3xl font-black mb-4 italic tracking-tighter uppercase tracking-widest text-white">Project Stream <span className="text-emerald-500">Locked</span></h3>
                  <p className="relative z-10 text-slate-500 max-w-sm font-black text-[10px] uppercase tracking-[0.3em] leading-relaxed">
                    No active project stream detected. {profile.role === 'Client' ? 'Accept a top-tier freelancer' : 'Wait for client acceptance'} to initialize isolated secure comms.
                  </p>
                </div>
              )}
              
              <div className="p-8 bg-white/5 border-b border-white/5 flex justify-between items-center">
                <div className="flex items-center gap-6">
                   <div>
                      <h3 className="font-black text-2xl text-white italic tracking-tight mb-1">{selectedChatJob?.title || 'Negotiation Room'}</h3>
                      <div className="flex items-center gap-4">
                        <div className="flex items-center gap-2">
                          <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse"></span>
                          <p className="text-[10px] text-slate-400 font-black uppercase tracking-[0.2em]">{selectedChatUser?.name || 'Waiting for contact...'}</p>
                        </div>
                      </div>
                   </div>
                   
                   {/* AI Auto-Reply Toggle Switch */}
                   <div className="flex items-center gap-3 pl-6 border-l border-white/10">
                      <div 
                        onClick={() => setAutoReply(!autoReply)}
                        className={`w-12 h-6 rounded-full p-1 cursor-pointer transition-all duration-500 flex items-center ${autoReply ? 'bg-emerald-500' : 'bg-white/10'}`}
                      >
                         <motion.div 
                           animate={{ x: autoReply ? 24 : 0 }}
                           className={`w-4 h-4 rounded-full bg-white shadow-lg ${autoReply ? 'bg-white' : 'bg-slate-500'}`}
                         />
                      </div>
                      <div>
                        <p className="text-[8px] font-black uppercase text-white tracking-widest leading-none mb-1">Neural Auto-Reply</p>
                        <span className={`text-[9px] font-black uppercase ${autoReply ? 'text-emerald-500' : 'text-slate-600'} transition-colors`}>{autoReply ? 'Armed' : 'Standby'}</span>
                      </div>
                   </div>
                </div>
                {selectedChatJob && (
                  <div className="flex items-center gap-3 bg-white/5 px-4 py-2 rounded-xl border border-white/5">
                     <div className={`w-2 h-2 rounded-full ${aiInsight.riskLevel === 'Low' ? 'bg-emerald-500' : aiInsight.riskLevel === 'Medium' ? 'bg-yellow-500' : 'bg-rose-500'}`}></div>
                     <span className="text-[9px] font-black uppercase text-slate-300 tracking-widest">Neural Link Active</span>
                  </div>
                )}
              </div>
              
              <div className="flex-1 p-10 space-y-8 overflow-y-auto scrollbar-hide">
                {messages.length === 0 && <p className="text-center text-slate-700 italic py-20 font-black uppercase tracking-widest text-[10px] opacity-50 flex items-center justify-center gap-3"><Zap className="w-4 h-4" /> History Clear. Begin Comms.</p>}
                {messages.map((msg, i) => (
                  <div key={i} className={`flex ${msg.sender === profile._id ? 'justify-end' : 'justify-start'}`}>
                    <div className="max-w-[75%]">
                      <div className={`px-7 py-4 rounded-3xl shadow-2xl border ${msg.sender === profile._id ? 'bg-emerald-500 border-emerald-400 text-black rounded-tr-none font-bold' : 'bg-white/5 border-white/10 text-slate-200 rounded-tl-none font-light'}`}>
                        {msg.isAI && (
                          <div className="flex items-center gap-2 mb-2 opacity-50">
                             <Zap className="w-3 h-3 fill-white" />
                             <span className="text-[8px] font-black uppercase tracking-widest italic">Neural Proxy ({profile.role === 'Client' ? 'Freelancer' : 'Client'})</span>
                          </div>
                        )}
                        <p className="text-sm leading-relaxed">{msg.content}</p>
                      </div>
                      <span className={`text-[9px] font-black uppercase mt-2 block px-2 tracking-widest ${msg.sender === profile._id ? 'text-right text-emerald-500/50' : 'text-left text-slate-600'}`}>
                        {new Date(msg.createdAt || Date.now()).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
              
              <div className="p-8 bg-white/5 border-t border-white/5 flex gap-5 items-center bg-black/40 backdrop-blur-3xl">
                <button
                  onClick={startVoiceRecognition}
                  className={`h-16 w-16 flex items-center justify-center rounded-2xl transition-all shadow-xl ${isRecording ? 'bg-rose-500 animate-pulse text-white' : 'bg-white/5 text-slate-500 hover:bg-white/10 hover:text-emerald-500'}`}>
                   <Mic className="w-6 h-6" />
                </button>
                <input 
                   type="text" 
                   value={chatMessage}
                   onChange={e => setChatMessage(e.target.value)}
                   onKeyDown={e => e.key === 'Enter' && sendMessage()}
                   disabled={!selectedChatJob}
                   placeholder={isRecording ? "Listening to strategic input..." : "Transmit strategy..."}
                   className="flex-1 bg-white/5 border border-white/10 rounded-2xl px-7 py-5 text-white focus:outline-none focus:border-emerald-500/50 transition-all font-bold disabled:opacity-50 placeholder:text-slate-700" 
                />
                <button onClick={sendMessage} disabled={!selectedChatJob} className="bg-emerald-500 h-16 w-16 flex items-center justify-center rounded-2xl hover:scale-105 active:scale-95 transition-all shadow-xl shadow-emerald-500/20 disabled:opacity-50">
                   <Zap className="w-6 h-6 text-black fill-black" />
                </button>
              </div>
            </div>

            {/* AI Intelligence Sidebar - Redesigned */}
            <div className="w-96 flex flex-col gap-6 h-full overflow-y-auto pr-2 scrollbar-hide">
               {/* Deal Intelligence Card */}
               <div className="bg-white/5 border border-white/5 p-10 rounded-[40px] relative overflow-hidden">
                  <h4 className="text-[10px] font-black text-slate-500 uppercase tracking-[0.3em] mb-10">Contract Pulse</h4>
                  <div className="space-y-10">
                    <div>
                      <div className="flex justify-between items-end mb-3">
                        <span className="text-[10px] font-black text-white uppercase italic">Deal Integrity</span>
                        <span className="text-2xl font-black text-emerald-400">{aiInsight.successScore}%</span>
                      </div>
                      <div className="h-1.5 w-full bg-slate-800 rounded-full overflow-hidden">
                         <div className="h-full bg-emerald-500 transition-all duration-1000 shadow-[0_0_10px_rgba(16,185,129,0.5)]" style={{width: `${aiInsight.successScore}%`}}></div>
                      </div>
                    </div>
                    
                    {activeContract && (
                      <div className="pt-6 border-t border-white/5">
                        <div className="flex justify-between items-center mb-4">
                          <h5 className="text-[10px] font-black uppercase text-emerald-500">Legal Agreement v1.0</h5>
                          <div className="flex gap-2">
                             <div className={`w-2 h-2 rounded-full ${activeContract.signedByClient ? 'bg-emerald-500' : 'bg-slate-700'}`}></div>
                             <div className={`w-2 h-2 rounded-full ${activeContract.signedByFreelancer ? 'bg-emerald-500' : 'bg-slate-700'}`}></div>
                          </div>
                        </div>
                        <div className="bg-black/20 rounded-2xl p-6 border border-white/5 max-h-60 overflow-y-auto mb-6 custom-scrollbar text-[10px] text-slate-400 leading-relaxed font-light prose prose-invert prose-xs">
                          {activeContract.contractText}
                        </div>
                        
                        {((profile.role === 'Client' && !activeContract.signedByClient) || (profile.role === 'Freelancer' && !activeContract.signedByFreelancer)) ? (
                           <button onClick={() => signProjectContract(selectedChatJob._id)} className="w-full bg-emerald-500 text-black py-4 uppercase font-black tracking-widest text-[10px] italic rounded-2xl hover:bg-emerald-400 transition-all shadow-xl shadow-emerald-500/10">Authorize Agreement</button>
                        ) : (
                          <div className="w-full bg-white/5 text-emerald-500/50 py-4 uppercase font-black tracking-widest text-[10px] italic rounded-2xl border border-emerald-500/10 text-center flex items-center justify-center gap-2">
                             <Zap className="w-3 h-3 fill-emerald-500" /> Deal Formally Active
                          </div>
                        )}
                        
                        <button className="w-full mt-3 flex items-center justify-center gap-3 py-4 text-[10px] font-black uppercase tracking-widest text-slate-500 hover:text-white transition-colors bg-white/5 rounded-2xl border border-white/5">
                           <Download className="w-4 h-4" /> Download PDF Archive
                        </button>
                      </div>
                    )}
                  </div>
               </div>

               {/* Milestone Pipeline - Feature Implementation */}
               <div className="bg-white/5 border border-white/5 p-10 rounded-[40px] relative overflow-hidden">
                  <div className="flex justify-between items-center mb-10">
                    <h4 className="text-[10px] font-black text-slate-500 uppercase tracking-[0.3em]">Milestone Pipeline</h4>
                    {profile.role === 'Client' && (
                      <button 
                        onClick={() => setMilestoneForm({...milestoneForm, show: !milestoneForm.show})}
                        className="text-[9px] font-black uppercase text-emerald-500 hover:text-emerald-400 transition-colors"
                      >
                        {milestoneForm.show ? 'Cancel' : '+ New Scope'}
                      </button>
                    )}
                  </div>

                  {milestoneForm.show && profile.role === 'Client' && (
                    <div className="mb-8 p-6 bg-black/20 rounded-3xl border border-white/5 space-y-4">
                       <input 
                         type="text" 
                         placeholder="Deliverable Title"
                         value={milestoneForm.title}
                         onChange={e => setMilestoneForm({...milestoneForm, title: e.target.value})}
                         className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-[10px] font-black text-white focus:outline-none focus:border-emerald-500/50"
                       />
                       <input 
                         type="number" 
                         placeholder="Amount in ₹"
                         value={milestoneForm.amount}
                         onChange={e => setMilestoneForm({...milestoneForm, amount: e.target.value})}
                         className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-[10px] font-black text-white focus:outline-none focus:border-emerald-500/50"
                       />
                       <button 
                        onClick={handleAddMilestone}
                        className="w-full bg-emerald-500 text-black py-4 rounded-xl font-black uppercase tracking-widest text-[10px] italic shadow-xl shadow-emerald-500/10"
                       >
                         Authorize Milestone
                       </button>
                    </div>
                  )}

                  <div className="space-y-6">
                    {milestones.length === 0 && <p className="text-[10px] text-slate-700 italic uppercase font-black tracking-widest">No milestones initialized.</p>}
                    {milestones.map((m, i) => (
                      <div key={i} className="p-6 bg-white/[0.02] border border-white/5 rounded-3xl relative">
                        <div className="flex justify-between items-start mb-3">
                           <div>
                              <h5 className="text-[11px] font-black text-white uppercase italic leading-none mb-1">{m.title}</h5>
                              <span className="text-[9px] font-black text-emerald-500/70 italic uppercase">₹{m.amount}</span>
                           </div>
                           <div className={`text-[8px] font-black px-2 py-1 rounded-full uppercase tracking-widest border ${m.status === 'paid' ? 'bg-emerald-500/20 text-emerald-500 border-emerald-500/20' : m.status === 'completed' ? 'bg-yellow-500/20 text-yellow-500 border-yellow-500/20' : 'bg-white/5 text-slate-500 border-white/5'}`}>
                              {m.status}
                           </div>
                        </div>
                        
                        <div className="flex gap-2 mt-4">
                           {profile.role === 'Freelancer' && m.status === 'pending' && (
                              <button onClick={() => updateMilestone(m._id, 'completed')} className="flex-1 bg-white/5 hover:bg-emerald-500 hover:text-black border border-white/10 py-3 rounded-xl text-[9px] font-black uppercase tracking-widest transition-all">Mark Work Done</button>
                           )}
                           {profile.role === 'Client' && m.status === 'completed' && (
                              <button onClick={() => handlePayMilestone(m._id)} className="flex-1 bg-emerald-500 text-black py-3 rounded-xl text-[9px] font-black uppercase tracking-widest italic shadow-lg shadow-emerald-500/20">Release Capital</button>
                           )}
                        </div>
                      </div>
                    ))}
                  </div>
               </div>

               <div className="bg-emerald-500 p-8 rounded-[32px] shadow-2xl shadow-emerald-500/10">
                  <h4 className="text-[10px] font-black text-black uppercase tracking-widest mb-4">Tactical AI Advice</h4>
                  <div className="space-y-3">
                    {(aiInsight.suggestions || ['Optimizing offer parameters...', 'Verifying stakeholder intentions...']).map((s, i) => (
                      <div key={i} className="p-4 bg-black/10 rounded-2xl border border-black/5 text-[11px] font-black text-black leading-tight">
                        {s}
                      </div>
                    ))}
                  </div>
               </div>
            </div>
          </div>
        )}

        {/* Rating Modal */}
        {showRatingModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-[#020617]/95 backdrop-blur-md">
            <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="bg-white/[0.02] border border-white/10 w-full max-w-xl p-12 rounded-[40px] shadow-2xl">
              <h2 className="text-3xl font-black mb-8 italic tracking-tight uppercase">Evaluate <span className="text-emerald-500">Node</span></h2>
              <form onSubmit={handleRatingSubmit} className="space-y-8">
                <div className="space-y-3">
                  <label className="text-slate-500 text-[10px] font-black uppercase tracking-widest px-1 italic">Satisfaction Score (1-5)</label>
                  <div className="flex gap-4">
                    {[1, 2, 3, 4, 5].map(num => (
                      <button 
                        key={num}
                        type="button"
                        onClick={() => setRatingData({...ratingData, score: num})}
                        className={`w-12 h-12 rounded-xl font-black text-xl flex items-center justify-center transition-all ${ratingData.score === num ? 'bg-emerald-500 text-black' : 'bg-white/5 text-slate-500 hover:bg-white/10'}`}
                      >
                        {num}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="space-y-3">
                  <label className="text-slate-500 text-[10px] font-black uppercase tracking-widest px-1 italic">Post-Mortem Analysis</label>
                  <textarea 
                    required
                    value={ratingData.review}
                    onChange={e => setRatingData({...ratingData, review: e.target.value})}
                    placeholder="Document the performance experience..."
                    className="w-full bg-white/5 border border-white/10 rounded-2xl py-6 px-8 text-sm font-light leading-relaxed h-32 resize-none focus:outline-none focus:border-emerald-500/50 transition-all font-['Outfit']"
                  />
                </div>
                <div className="flex gap-4 pt-4">
                  <button type="submit" className="flex-1 bg-emerald-500 text-black py-4 uppercase font-black tracking-widest text-xs italic rounded-2xl">Authorize Submission</button>
                  <button type="button" onClick={() => setShowRatingModal(false)} className="px-8 bg-white/5 text-slate-500 uppercase font-black tracking-widest text-[10px] rounded-2xl hover:bg-white/10 transition-colors">Abort</button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Dashboard;
