import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { motion } from 'framer-motion';
import { ShieldCheck, FileText, Download, CheckCircle2, Zap, ArrowLeft, Clock } from 'lucide-react';
// import ReactMarkdown from 'react-markdown';

const ContractPage = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const [contract, setContract] = useState(null);
    const [loading, setLoading] = useState(true);
    const [token] = useState(localStorage.getItem('token'));

    useEffect(() => {
        const fetchContract = async () => {
            try {
                const { data } = await axios.get(`${import.meta.env.VITE_API_BASE_URL}/api/contracts/${id}`, {
                    headers: { Authorization: `Bearer ${token}` }
                });
                setContract(data);
            } catch (err) {
                console.error("Contract Fetch Failed", err);
                alert("Unauthorized to view this contract or it doesn't exist.");
                navigate('/dashboard');
            } finally {
                setLoading(false);
            }
        };
        if (id) fetchContract();
    }, [id, token, navigate]);

    const handleSign = async () => {
        try {
            const { data } = await axios.post(`${import.meta.env.VITE_API_BASE_URL}/api/contracts/sign`, { id }, {
                headers: { Authorization: `Bearer ${token}` }
            });
            setContract(data.contract);
            alert("Digital Signature Authorized!");
        } catch (err) {
            alert(err.response?.data?.message || "Signing failed.");
        }
    };

    if (loading) return (
        <div className="min-h-screen bg-[#020617] flex items-center justify-center">
            <div className="w-16 h-16 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin"></div>
        </div>
    );

    return (
        <div className="min-h-screen bg-[#020617] text-white p-8 md:p-20 font-['Outfit']">
            <motion.button 
                initial={{ x: -20, opacity: 0 }}
                animate={{ x: 0, opacity: 1 }}
                onClick={() => navigate('/dashboard')}
                className="flex items-center gap-2 text-slate-500 hover:text-emerald-400 transition-colors mb-12 uppercase font-black text-[10px] tracking-widest"
            >
                <ArrowLeft className="w-4 h-4" /> Back to Nexus
            </motion.button>

            <div className="max-w-5xl mx-auto grid grid-cols-1 lg:grid-cols-3 gap-12">
                {/* Contract Content */}
                <motion.div 
                    initial={{ y: 20, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    className="lg:col-span-2 space-y-8"
                >
                    <div className="bg-white/5 border border-white/5 p-12 rounded-[40px] shadow-2xl relative overflow-hidden">
                        <div className="absolute top-0 right-0 p-10 opacity-5">
                            <ShieldCheck className="w-40 h-40" />
                        </div>
                        
                        <div className="flex items-center gap-4 mb-10">
                            <div className="w-12 h-12 bg-emerald-500 rounded-2xl flex items-center justify-center">
                                <FileText className="text-black w-6 h-6" />
                            </div>
                            <div>
                                <h1 className="text-3xl font-black italic uppercase tracking-tighter">Project <span className="text-emerald-500">Agreement</span></h1>
                                <p className="text-slate-500 text-[10px] font-black uppercase tracking-[0.3em]">Contract ID: {id.substring(0, 8)}...-SECURED</p>
                            </div>
                        </div>

                        <div className="prose prose-invert max-w-none prose-emerald border-t border-white/5 pt-10">
                            <div className="whitespace-pre-wrap text-slate-300 font-['Outfit'] italic tracking-tight leading-relaxed">
                                {contract.contractText}
                            </div>
                        </div>
                    </div>
                </motion.div>

                {/* Sidebar Stats & Signing */}
                <div className="space-y-8">
                    <motion.div 
                        initial={{ scale: 0.9, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        className="bg-white/5 border border-white/5 p-10 rounded-[40px]"
                    >
                        <h3 className="text-[10px] font-black uppercase tracking-widest text-slate-500 mb-8 border-b border-white/5 pb-4">Authorization Status</h3>
                        
                        <div className="space-y-6">
                            <div className="flex items-center justify-between bg-white/[0.02] p-6 rounded-3xl border border-white/5">
                                <div>
                                    <p className="text-[10px] font-black uppercase text-slate-500 mb-1 italic">Client</p>
                                    <h4 className="text-sm font-black uppercase">{contract.client.name}</h4>
                                </div>
                                {contract.signedByClient ? (
                                    <CheckCircle2 className="text-emerald-500 w-8 h-8" />
                                ) : (
                                    <Clock className="text-slate-700 w-8 h-8" />
                                )}
                            </div>
                            
                            <div className="flex items-center justify-between bg-white/[0.02] p-6 rounded-3xl border border-white/5">
                                <div>
                                    <p className="text-[10px] font-black uppercase text-slate-500 mb-1 italic">Freelancer</p>
                                    <h4 className="text-sm font-black uppercase">{contract.freelancer.name}</h4>
                                </div>
                                {contract.signedByFreelancer ? (
                                    <CheckCircle2 className="text-emerald-500 w-8 h-8" />
                                ) : (
                                    <Clock className="text-slate-700 w-8 h-8" />
                                )}
                            </div>
                        </div>

                        <div className="mt-10">
                            {((contract.signedByClient && contract.client._id === contract.client._id) || (contract.signedByFreelancer && contract.freelancer._id === contract.freelancer._id)) ? (
                                <div className="p-8 bg-emerald-500/10 border border-emerald-500/20 rounded-3xl text-center">
                                    <Zap className="w-8 h-8 text-emerald-500 mx-auto mb-4 fill-emerald-500" />
                                    <p className="text-emerald-400 font-black uppercase text-[10px] tracking-widest italic leading-relaxed">
                                        Your neural signature is verified and recorded on ledger.
                                    </p>
                                </div>
                            ) : (
                                <button 
                                    onClick={handleSign}
                                    className="w-full bg-emerald-500 text-black py-6 rounded-3xl font-black uppercase italic tracking-widest text-sm hover:scale-[1.02] transition-all shadow-2xl shadow-emerald-500/20"
                                >
                                    Authorize Agreement
                                </button>
                            )}
                        </div>
                    </motion.div>

                    <div className="bg-emerald-500 p-8 rounded-[40px] text-black shadow-2xl shadow-emerald-500/10">
                         <h4 className="text-[10px] font-black uppercase tracking-widest mb-4">Project Parameters</h4>
                         <div className="space-y-3">
                            <div className="flex justify-between items-center border-b border-black/10 pb-3">
                                <span className="text-[9px] font-bold uppercase opacity-50">Budget Allocation</span>
                                <span className="font-black italic">₹{contract.job.budget}</span>
                            </div>
                            <div className="flex justify-between items-center">
                                <span className="text-[9px] font-bold uppercase opacity-50">Secure Deposit</span>
                                <span className="font-black italic">Verifying...</span>
                            </div>
                         </div>
                         <button className="w-full mt-8 bg-black text-white py-4 rounded-2xl flex items-center justify-center gap-3 font-black uppercase text-[10px] tracking-widest">
                            <Download className="w-4 h-4" /> Download archive
                         </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default ContractPage;
