import React from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';

const Home = () => {
  return (
    <div className="flex flex-col min-h-screen bg-slate-900 border-t border-white/5">
      {/* Hero Section */}
      <section className="relative py-24 px-8 overflow-hidden bg-[radial-gradient(circle_at_top_right,_var(--tw-gradient-stops))] from-emerald-500/10 via-slate-900 to-slate-900">
        <div className="max-w-7xl mx-auto grid lg:grid-cols-2 gap-12 items-center relative z-10">
          <motion.div 
            initial={{ opacity: 0, x: -30 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.8 }}
          >
            <h1 className="text-6xl md:text-7xl font-black leading-tight mb-6 bg-gradient-to-r from-white via-white to-slate-500 bg-clip-text text-transparent italic">
              Empower your <br />
              <span className="text-emerald-500 not-italic">Creative Vision</span>
            </h1>
            <p className="text-xl text-slate-400 mb-8 max-w-xl leading-relaxed">
              The world's first AI-powered marketplace for top-tier creative talent. 
              Find the perfect designer, developer, or AI expert in seconds.
            </p>
            
            <div className="flex flex-col sm:flex-row gap-4 mb-10">
              <div className="relative flex-1 group">
                <input 
                  type="text" 
                  placeholder="Try 'Next.js Developer' or 'Logo Design'..."
                  className="input-field pl-12 group-focus-within:ring-emerald-500/50"
                />
                <svg className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500 group-focus-within:text-emerald-500 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"></path></svg>
              </div>
              <button className="btn-primary whitespace-nowrap">Search Talents</button>
            </div>

            <div className="flex items-center gap-4 text-sm text-slate-500 italic">
              <span>Popular:</span>
              <span className="hover:text-emerald-400 cursor-pointer">UI Design</span>
              <span className="hover:text-emerald-400 cursor-pointer">AI Agents</span>
              <span className="hover:text-emerald-400 cursor-pointer">3D Motion</span>
            </div>
          </motion.div>

          <motion.div 
            initial={{ opacity: 0, scale: 0.9, rotate: 2 }}
            animate={{ opacity: 1, scale: 1, rotate: 0 }}
            transition={{ duration: 1, ease: "easeOut" }}
            className="hidden lg:block relative"
          >
            <div className="glass-card p-4 relative z-10 overflow-hidden">
               <img 
                 src="https://images.unsplash.com/photo-1550745165-9bc0b252726f?q=80&w=2070&auto=format&fit=crop" 
                 alt="UI Design" 
                 className="rounded-xl w-full h-[400px] object-cover hover:scale-105 transition-transform duration-700"
               />
               <div className="absolute top-8 right-8 bg-emerald-500 text-slate-900 font-bold px-4 py-1 rounded-full text-xs shadow-lg shadow-emerald-500/50">
                 ACTIVE PROJECTS: 1,248
               </div>
            </div>
            {/* Decorative blobs */}
            <div className="absolute -top-10 -left-10 w-40 h-40 bg-emerald-500/20 rounded-full blur-3xl animate-pulse-soft"></div>
            <div className="absolute -bottom-10 -right-10 w-60 h-60 bg-indigo-500/10 rounded-full blur-3xl animate-pulse-soft"></div>
          </motion.div>
        </div>
      </section>

      {/* Category Grid */}
      <section className="py-24 px-8 bg-slate-900/50">
        <div className="max-w-7xl mx-auto text-center mb-16">
          <h2 className="text-3xl font-bold mb-4">Explore Marketplace by Category</h2>
          <div className="h-1 w-20 bg-emerald-500 mx-auto rounded-full"></div>
        </div>

        <div className="max-w-7xl mx-auto grid grid-cols-2 md:grid-cols-4 gap-6">
          {[
            { title: "AI & ML", icon: "🤖", color: "from-purple-500/10 to-indigo-500/10" },
            { title: "Web Dev", icon: "💻", color: "from-emerald-500/10 to-teal-500/10" },
            { title: "Design", icon: "🎨", color: "from-pink-500/10 to-rose-500/10" },
            { title: "Writing", icon: "✍️", color: "from-amber-500/10 to-orange-500/10" },
          ].map((cat, i) => (
            <motion.div 
              key={i}
              whileHover={{ y: -10 }}
              className={`glass-card p-8 group cursor-pointer border-transparent bg-gradient-to-br ${cat.color} hover:border-emerald-500/30 transition-all`}
            >
              <div className="text-4xl mb-4 group-hover:scale-125 transition-transform">{cat.icon}</div>
              <h3 className="text-lg font-bold group-hover:text-emerald-400 transition-colors">{cat.title}</h3>
              <p className="text-xs text-slate-500 mt-2">500+ Active Experts</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-32 px-8">
        <div className="max-w-5xl mx-auto glass-card p-12 overflow-hidden relative bg-gradient-to-r from-emerald-600/20 to-indigo-600/20 text-center">
            <h2 className="text-4xl font-black mb-6">Ready to start your next big thing?</h2>
            <p className="text-slate-400 mb-10 max-w-2xl mx-auto">
              Join thousands of creators who are already shipping amazing products with FreelanceAI.
            </p>
            <div className="flex gap-4 justify-center">
               <Link to="/register" className="btn-primary px-10">Get Started Now</Link>
               <Link to="/jobs" className="btn-secondary px-10">Browse Projects</Link>
            </div>
            {/* Decors */}
            <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-emerald-500 to-indigo-500"></div>
        </div>
      </section>

      {/* Footer Minimal */}
      <footer className="py-12 px-8 border-t border-white/5 text-center text-slate-500 text-sm">
        <div className="flex justify-center gap-12 mb-8">
          <span className="hover:text-emerald-400 cursor-pointer">Privacy</span>
          <span className="hover:text-emerald-400 cursor-pointer">Terms</span>
          <span className="hover:text-emerald-400 cursor-pointer">Support</span>
          <span className="hover:text-emerald-400 cursor-pointer">Community</span>
        </div>
        <p>© 2026 FreelanceAI. Made for the future of work.</p>
      </footer>
    </div>
  );
};

export default Home;
