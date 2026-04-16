import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { Bell, CheckCircle2, MessageSquare, Briefcase, DollarSign, AlertCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import io from 'socket.io-client';
import { Link } from 'react-router-dom';

const NotificationBell = () => {
  const [notifications, setNotifications] = useState([]);
  const [isOpen, setIsOpen] = useState(false);
  const { token, user } = useAuth();
  const socketRef = useRef(null);

  const unreadCount = notifications.filter(n => !n.isRead).length;

  useEffect(() => {
    if (!token || !user?._id) return;

    // Fetch initial notifications
    fetchNotifications();

    // Socket setup
    socketRef.current = io(import.meta.env.VITE_API_BASE_URL);
    socketRef.current.emit('subscribe_notifications', user._id);

    socketRef.current.on('notification_received', (newNotification) => {
      setNotifications(prev => [newNotification, ...prev]);
    });

    return () => {
      if (socketRef.current) socketRef.current.disconnect();
    };
  }, [token, user?._id]);

  const fetchNotifications = async () => {
    try {
      const { data } = await axios.get(`${import.meta.env.VITE_API_BASE_URL}/api/notifications`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setNotifications(data);
    } catch (err) {
      console.error('Failed to fetch notifications', err);
    }
  };

  const markAsRead = async (id) => {
    try {
      await axios.patch(`${import.meta.env.VITE_API_BASE_URL}/api/notifications/${id}/read`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setNotifications(prev => prev.map(n => n._id === id ? { ...n, isRead: true } : n));
    } catch (err) {
      console.error('Failed to mark notification as read', err);
    }
  };

  const getIcon = (type) => {
    switch (type) {
      case 'Proposal': return <Briefcase className="w-4 h-4 text-blue-400" />;
      case 'Message': return <MessageSquare className="w-4 h-4 text-emerald-400" />;
      case 'Contract': return <CheckCircle2 className="w-4 h-4 text-purple-400" />;
      case 'Payment': return <DollarSign className="w-4 h-4 text-yellow-400" />;
      case 'Task': return <CheckCircle2 className="w-4 h-4 text-indigo-400" />;
      default: return <AlertCircle className="w-4 h-4 text-slate-400" />;
    }
  };

  return (
    <div className="relative">
      <button 
        onClick={() => setIsOpen(!isOpen)}
        className="relative p-2 bg-white/5 border border-white/10 rounded-xl hover:bg-white/10 transition-all group"
      >
        <Bell className={`w-5 h-5 ${unreadCount > 0 ? 'text-emerald-400 animate-pulse' : 'text-slate-400'}`} />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 w-5 h-5 bg-emerald-500 text-black text-[10px] font-black rounded-full flex items-center justify-center border-2 border-slate-900 shadow-lg">
            {unreadCount}
          </span>
        )}
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div 
            initial={{ opacity: 0, y: 10, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.95 }}
            className="absolute right-0 mt-4 w-80 bg-slate-900 border border-white/10 rounded-[2rem] shadow-2xl z-[100] overflow-hidden"
          >
            <div className="p-6 border-b border-white/5 bg-white/5 flex justify-between items-center">
              <h3 className="text-sm font-black uppercase tracking-widest italic">Notifications</h3>
              <span className="text-[10px] font-bold text-slate-500 uppercase">{unreadCount} Unread</span>
            </div>
            
            <div className="max-h-[400px] overflow-y-auto">
              {notifications.length === 0 ? (
                <div className="p-10 text-center text-slate-600 font-bold uppercase tracking-widest text-[10px] italic">
                  All systems clear. No updates.
                </div>
              ) : (
                notifications.map((notif) => (
                  <div 
                    key={notif._id} 
                    className={`p-5 border-b border-white/5 hover:bg-white/[0.02] transition-colors relative group ${!notif.isRead ? 'bg-emerald-500/5' : ''}`}
                    onClick={() => markAsRead(notif._id)}
                  >
                    <div className="flex gap-4">
                      <div className="mt-1 p-2 bg-slate-800 rounded-lg border border-white/5 group-hover:scale-110 transition-transform">
                        {getIcon(notif.type)}
                      </div>
                      <div className="flex-1">
                        <div className="flex justify-between items-start mb-1">
                          <h4 className={`text-xs font-black uppercase tracking-tight ${!notif.isRead ? 'text-emerald-400' : 'text-slate-300'}`}>
                            {notif.title}
                          </h4>
                          <span className="text-[8px] font-bold text-slate-600 uppercase">
                            {new Date(notif.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-500 leading-relaxed font-medium italic">
                          {notif.message}
                        </p>
                        {notif.link && (
                          <Link 
                            to={notif.link} 
                            onClick={() => setIsOpen(false)}
                            className="inline-block mt-3 text-[9px] font-black text-emerald-500 uppercase tracking-widest hover:text-emerald-400 border-b border-emerald-500/20"
                          >
                            Execute Link
                          </Link>
                        )}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
            
            <div className="p-4 bg-white/5 text-center">
              <button className="text-[9px] font-black uppercase tracking-widest text-slate-500 hover:text-white transition-colors">
                Archive All Logs
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default NotificationBell;
