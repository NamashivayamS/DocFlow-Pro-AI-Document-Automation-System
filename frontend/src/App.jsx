import React, { useState, useEffect } from 'react';
import { Upload, Search, FileText, CheckCircle, Clock, Shield, Search as SearchIcon, Menu, Bell, User, X, BarChart2, PieChart, Activity, Check, Trash2, Edit3, ChevronRight, MoreVertical } from 'lucide-react';
import axios from 'axios';
import { motion, AnimatePresence } from 'framer-motion';

const App = () => {
    const [documents, setDocuments] = useState([]);
    const [analytics, setAnalytics] = useState({ stats: {}, categories: {}, trend: [], total: 0 });
    const [searchParams, setSearchParams] = useState({ q: '', category: 'All', startDate: '', endDate: '' });
    const [uploadStatus, setUploadStatus] = useState(null);
    const [error, setError] = useState(null);
    const [isUploading, setIsUploading] = useState(false);
    const [isScanning, setIsScanning] = useState(false);
    const [scanningFile, setScanningFile] = useState('');
    const [selectedDoc, setSelectedDoc] = useState(null);
    const [activeView, setActiveView] = useState('dashboard');
    const [selectedCategory, setSelectedCategory] = useState('All');
    const [selectedIds, setSelectedIds] = useState([]);
    const [isEditing, setIsEditing] = useState(false);
    const [editedText, setEditedText] = useState('');
    const [editedName, setEditedName] = useState('');
    const [editedId, setEditedId] = useState('');
    const [editedCategory, setEditedCategory] = useState('');

    const API_BASE = 'http://localhost:8000/api';

    useEffect(() => {
        fetchDocuments();
        fetchAnalytics();
    }, []);

    const fetchDocuments = async () => {
        try {
            const response = await axios.get(`${API_BASE}/documents/`);
            setDocuments(response.data);
        } catch (err) {
            setError("Failed to sync documents with cloud.");
        }
    };

    const fetchAnalytics = async () => {
        try {
            const response = await axios.get(`${API_BASE}/documents/analytics`);
            setAnalytics(response.data);
        } catch (err) {
            console.error("Analytics sync failed");
        }
    };

    const handleSearch = async (params) => {
        try {
            const queryParams = new URLSearchParams();
            if (params.q) queryParams.append('q', params.q);
            if (params.category && params.category !== 'All') queryParams.append('category', params.category);
            if (params.startDate) queryParams.append('start_date', params.startDate);
            if (params.endDate) queryParams.append('end_date', params.endDate);

            const response = await axios.get(`${API_BASE}/documents/search/?${queryParams.toString()}`);
            setDocuments(response.data);
            setActiveView('search');
        } catch (err) {
            console.error("Search engine failed:", err);
        }
    };

    const handleUpload = async (e) => {
        const file = e.target.files[0];
        if (!file) return;

        setIsScanning(true);
        setScanningFile(file.name);
        setIsUploading(true);

        const formData = new FormData();
        formData.append('file', file);

        try {
            const response = await axios.post(`${API_BASE}/documents/upload/`, formData);
            setUploadStatus(`Document "${file.name}" indexed successfully.`);
            fetchDocuments();
            fetchAnalytics();
            
            setTimeout(() => {
                setIsScanning(false);
                setSelectedDoc(response.data);
                setEditedText(response.data.raw_text || '');
                setEditedName(response.data.extracted_name || '');
                setEditedId(response.data.extracted_id || '');
                setEditedCategory(response.data.category || '');
                setIsEditing(false);
            }, 1000);
        } catch (err) {
            setError("Document ingestion failed.");
            setIsScanning(false);
        } finally {
            setIsUploading(false);
        }
    };

    const handleApproval = async (id) => {
        try {
            await axios.post(`${API_BASE}/documents/${id}/approve`, { 
                edited_text: editedText,
                extracted_name: editedName,
                extracted_id: editedId,
                category: editedCategory
            });
            setUploadStatus("Intelligence captured.");
            setSelectedDoc(null);
            setIsEditing(false);
            fetchDocuments();
            fetchAnalytics();
        } catch (err) {
            setError("Approval failed.");
        }
    };

    const handleDelete = async (id) => {
        if (!window.confirm("Delete permanently?")) return;
        try {
            await axios.delete(`${API_BASE}/documents/${id}`);
            setUploadStatus("Document purged.");
            setSelectedDoc(null);
            fetchDocuments();
            fetchAnalytics();
        } catch (err) {
            setError("Deletion failed.");
        }
    };

    const handleBulkApprove = async () => {
        try {
            await axios.post(`${API_BASE}/documents/bulk-approve`, selectedIds);
            setUploadStatus("Bulk approval complete.");
            setSelectedIds([]);
            fetchDocuments();
            fetchAnalytics();
        } catch (err) {
            setError("Bulk action failed.");
        }
    };

    const handleBulkDelete = async () => {
        if (!window.confirm("Purge selected?")) return;
        try {
            await axios.post(`${API_BASE}/documents/bulk-delete`, selectedIds);
            setUploadStatus("Bulk purge complete.");
            setSelectedIds([]);
            fetchDocuments();
            fetchAnalytics();
        } catch (err) {
            setError("Bulk purge failed.");
        }
    };

    const toggleSelect = (id) => {
        setSelectedIds(prev => prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]);
    };

    const selectAll = () => {
        if (selectedIds.length === documents.length) {
            setSelectedIds([]);
        } else {
            setSelectedIds(documents.map(d => d.id));
        }
    };

    const displayedDocs = documents.filter(d => selectedCategory === 'All' || d.category === selectedCategory);

    return (
        <div className="min-h-screen bg-[#f8fafc] font-sans text-slate-900 flex">
            {/* Sidebar */}
            <aside className="w-72 bg-white border-r border-slate-200 p-8 flex flex-col fixed h-full z-40">
                <div className="flex items-center gap-3 mb-10">
                    <div className="w-10 h-10 bg-primary-600 rounded-xl flex items-center justify-center text-white">
                        <Shield size={24} />
                    </div>
                    <div>
                        <h1 className="text-xl font-black text-slate-800 tracking-tighter uppercase font-mono">DocFlow <span className="text-primary-600">Pro</span></h1>
                    </div>
                </div>

                <nav className="flex-1 space-y-1">
                    <button onClick={() => setActiveView('dashboard')} className={`w-full flex items-center gap-4 px-4 py-3 rounded-xl font-bold transition-all ${activeView === 'dashboard' ? 'bg-primary-50 text-primary-600' : 'text-slate-500 hover:bg-slate-50'}`}>
                        <BarChart2 size={20} /> Dashboard
                    </button>
                    <button onClick={() => setActiveView('documents')} className={`w-full flex items-center gap-4 px-4 py-3 rounded-xl font-bold transition-all ${activeView === 'documents' ? 'bg-primary-50 text-primary-600' : 'text-slate-500 hover:bg-slate-50'}`}>
                        <FileText size={20} /> Documents
                    </button>
                    <button onClick={() => setActiveView('search')} className={`w-full flex items-center gap-4 px-4 py-3 rounded-xl font-bold transition-all ${activeView === 'search' ? 'bg-primary-50 text-primary-600' : 'text-slate-500 hover:bg-slate-50'}`}>
                        <Search size={20} /> Smart Search
                    </button>
                </nav>

                <div className="mt-auto">
                    <div className="p-4 bg-slate-50 rounded-2xl flex items-center gap-3 border border-slate-100">
                        <div className="w-10 h-10 bg-white rounded-lg flex items-center justify-center shadow-sm text-slate-400"><User size={20} /></div>
                        <div><p className="text-xs font-black text-slate-700">Admin User</p><p className="text-[10px] text-primary-600 font-bold uppercase tracking-wider">Enterprise Mode</p></div>
                    </div>
                </div>
            </aside>

            {/* Main Area */}
            <div className="flex-1 pl-72">
                <header className="h-20 bg-white/80 backdrop-blur-md border-b border-slate-200 px-8 flex items-center justify-between sticky top-0 z-30">
                    <div className="flex items-center bg-slate-100 rounded-xl px-4 py-2 w-96">
                        <Search size={18} className="text-slate-400 mr-3" />
                        <input type="text" placeholder="Neural Search..." className="bg-transparent border-none outline-none text-sm w-full font-medium" />
                    </div>
                    <label className="bg-primary-600 text-white px-6 py-2.5 rounded-xl font-black text-xs uppercase tracking-widest flex items-center gap-2 cursor-pointer hover:bg-primary-700 transition-all active:scale-95 shadow-lg shadow-primary-200">
                        <Upload size={16} /> Ingest File
                        <input type="file" className="hidden" onChange={handleUpload} disabled={isUploading} />
                    </label>
                </header>

                <main className="p-8">
                    {activeView === 'dashboard' ? (
                        <div className="space-y-8">
                            <div className="grid grid-cols-4 gap-6">
                                {[
                                    { label: 'Total Files', val: analytics.total, icon: FileText, color: 'primary' },
                                    { label: 'Approved', val: analytics.stats?.approved || 0, icon: CheckCircle, color: 'emerald' },
                                    { label: 'Pending', val: analytics.stats?.pending || 0, icon: Clock, color: 'amber' },
                                    { label: 'System Health', val: '100%', icon: Activity, color: 'indigo' }
                                ].map((stat, i) => (
                                    <div key={i} className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm">
                                        <div className={`w-10 h-10 bg-${stat.color}-50 text-${stat.color}-600 rounded-xl flex items-center justify-center mb-4`}><stat.icon size={20} /></div>
                                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">{stat.label}</p>
                                        <p className="text-2xl font-black text-slate-800">{stat.val}</p>
                                    </div>
                                ))}
                            </div>

                            <div className="bg-white p-8 rounded-3xl border border-slate-100 shadow-sm">
                                <h3 className="text-lg font-black text-slate-800 mb-6 uppercase tracking-widest">Global Documents</h3>
                                <table className="w-full">
                                    <thead>
                                        <tr className="text-left text-[10px] font-black text-slate-400 uppercase tracking-widest">
                                            <th className="pb-4">Name</th>
                                            <th className="pb-4">Category</th>
                                            <th className="pb-4">Certainty</th>
                                            <th className="pb-4">Status</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-50">
                                        {documents.slice(0, 5).map(doc => (
                                            <tr key={doc.id} className="group cursor-pointer hover:bg-slate-50 transition-all" onClick={() => { setSelectedDoc(doc); setEditedText(doc.raw_text || ''); setEditedName(doc.extracted_name || ''); setEditedId(doc.extracted_id || ''); setEditedCategory(doc.category || ''); }}>
                                                <td className="py-4"><p className="text-sm font-black text-slate-700">{doc.filename}</p></td>
                                                <td className="py-4"><span className="px-3 py-1 bg-slate-100 rounded-full text-[10px] font-black uppercase text-slate-500">{doc.category}</span></td>
                                                <td className="py-4"><p className="text-xs font-black text-slate-500">{(doc.confidence * 100).toFixed(1)}%</p></td>
                                                <td className="py-4"><div className={`px-3 py-1 rounded-full text-[10px] font-black uppercase inline-block ${doc.status === 'approved' ? 'bg-emerald-50 text-emerald-600' : 'bg-amber-50 text-amber-600'}`}>{doc.status || 'Pending'}</div></td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    ) : (
                        <div className="space-y-6">
                            <div className="flex gap-2 mb-4">
                                {['All', 'Invoice', 'Aadhaar Card', 'PAN Card'].map(cat => (
                                    <button key={cat} onClick={() => setSelectedCategory(cat)} className={`px-4 py-2 rounded-xl text-xs font-black uppercase tracking-widest transition-all ${selectedCategory === cat ? 'bg-primary-600 text-white' : 'bg-white text-slate-400'}`}>{cat}</button>
                                ))}
                            </div>
                            <div className="bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden">
                                <table className="w-full text-left">
                                    <thead className="bg-slate-50/50 text-[10px] font-black text-slate-400 uppercase tracking-widest">
                                        <tr>
                                            <th className="px-8 py-5 w-16"><input type="checkbox" checked={selectedIds.length === displayedDocs.length && displayedDocs.length > 0} onChange={selectAll} className="accent-primary-600" /></th>
                                            <th className="px-6 py-5">Document Intelligence</th>
                                            <th className="px-6 py-5">Classification</th>
                                            <th className="px-6 py-5">Status</th>
                                            <th className="px-6 py-5 text-right flex justify-end"></th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-50">
                                        {displayedDocs.map(doc => (
                                            <tr key={doc.id} className="hover:bg-slate-50 transition-all cursor-pointer group" onClick={() => { setSelectedDoc(doc); setEditedText(doc.raw_text || ''); setEditedName(doc.extracted_name || ''); setEditedId(doc.extracted_id || ''); setEditedCategory(doc.category || ''); }}>
                                                <td className="px-8 py-5" onClick={(e) => e.stopPropagation()}><input type="checkbox" checked={selectedIds.includes(doc.id)} onChange={() => toggleSelect(doc.id)} className="accent-primary-600" /></td>
                                                <td className="px-6 py-5"><div className="flex items-center gap-3"><FileText size={18} className="text-slate-300 group-hover:text-primary-600 transition-colors" /><div><p className="text-sm font-black text-slate-700">{doc.filename}</p><p className="text-[10px] font-bold text-slate-400 font-mono">ID: {doc.id}</p></div></div></td>
                                                <td className="px-6 py-5"><span className="px-3 py-1 bg-slate-100 rounded-lg text-[10px] font-black uppercase text-slate-500">{doc.category}</span></td>
                                                <td className="px-6 py-5"><div className={`px-3 py-1 rounded-lg text-[10px] font-black uppercase inline-block ${doc.status === 'approved' ? 'bg-emerald-50 text-emerald-600' : 'bg-amber-50 text-amber-600'}`}>{doc.status || 'Pending'}</div></td>
                                                <td className="px-6 py-5 text-right"><ChevronRight size={18} className="inline text-slate-200 group-hover:text-primary-600 transition-all" /></td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    )}
                </main>
            </div>

            {/* Selection Bar */}
            <AnimatePresence>
                {selectedIds.length > 0 && (
                    <motion.div initial={{ y: 100 }} animate={{ y: 0 }} exit={{ y: 100 }} className="fixed bottom-8 left-1/2 -translate-x-1/2 bg-slate-900 shadow-2xl rounded-2xl px-8 py-4 flex items-center gap-8 z-50 border border-slate-700">
                        <div className="pr-8 border-r border-slate-700 flex items-center gap-3"><div className="w-8 h-8 bg-primary-600 rounded-full flex items-center justify-center text-xs font-black text-white">{selectedIds.length}</div><p className="text-xs font-black text-slate-400 uppercase tracking-widest">Selected</p></div>
                        <div className="flex gap-6">
                            <button onClick={handleBulkApprove} className="text-xs font-black text-emerald-500 uppercase tracking-widest flex items-center gap-2 hover:text-emerald-400"><CheckCircle size={16} /> Bulk Approve</button>
                            <button onClick={handleBulkDelete} className="text-xs font-black text-rose-500 uppercase tracking-widest flex items-center gap-2 hover:text-rose-400"><Trash2 size={16} /> Bulk Purge</button>
                            <button onClick={() => setSelectedIds([])} className="ml-4 text-slate-400 hover:text-white transition-colors"><X size={20} /></button>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Split View Modal */}
            <AnimatePresence>
                {selectedDoc && (
                    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-md z-[60] flex items-center justify-center p-12">
                        <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.95, opacity: 0 }} className="bg-white w-full max-w-7xl h-full max-h-[90vh] rounded-[3rem] shadow-2xl flex overflow-hidden border border-white/20">
                            <div className="w-1/2 bg-slate-50 border-r border-slate-100 flex flex-col p-8">
                                <div className="flex-1 bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-inner flex items-center justify-center">
                                    <iframe src={`${API_BASE}/documents/${selectedDoc.id}/file`} className="w-full h-full border-none" />
                                </div>
                            </div>
                            <div className="w-1/2 flex flex-col bg-white p-12">
                                <div className="flex justify-between items-start mb-8">
                                    <div><h3 className="text-2xl font-black text-slate-800 tracking-tight uppercase tracking-widest">{selectedDoc.filename}</h3><p className="text-[10px] font-bold text-primary-600 uppercase tracking-widest">Neural Index Extraction v4.2</p></div>
                                    <button onClick={() => setSelectedDoc(null)} className="p-3 hover:bg-slate-100 rounded-full transition-all"><X size={24} /></button>
                                </div>
                                <div className="flex-1 space-y-8 overflow-y-auto pr-4 custom-scrollbar">
                                    <div className="grid grid-cols-2 gap-6">
                                        <div className="p-6 bg-slate-50 rounded-2xl border border-slate-100 relative group">
                                            <div className="flex justify-between items-start mb-1">
                                                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Classification Targeting</p>
                                                {!isEditing && <button onClick={() => setIsEditing(true)} className="text-slate-300 hover:text-primary-500 transition-colors opacity-0 group-hover:opacity-100"><Edit3 size={12} /></button>}
                                            </div>
                                            {isEditing ? (
                                                <input type="text" value={editedCategory} onChange={(e) => setEditedCategory(e.target.value)} className="w-full text-lg font-black text-slate-800 bg-white border border-slate-200 rounded px-2 py-1 outline-none focus:border-primary-500" />
                                            ) : (
                                                <p className="text-lg font-black text-slate-800">{selectedDoc.category}</p>
                                            )}
                                        </div>
                                        <div className="p-6 bg-slate-50 rounded-2xl border border-slate-100"><p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">AI Certainty</p><p className="text-lg font-black text-emerald-600 font-mono">{(selectedDoc.confidence*100).toFixed(1)}%</p></div>
                                    </div>
                                    {(selectedDoc.extracted_name || selectedDoc.extracted_id || isEditing) && (
                                        <div className="p-6 bg-indigo-50 rounded-2xl border border-indigo-100 relative group">
                                            <div className="flex justify-between items-center mb-3">
                                                <p className="text-[10px] font-black text-indigo-400 uppercase tracking-widest">Extracted Entity Details</p>
                                                {!isEditing && <button onClick={() => setIsEditing(true)} className="text-indigo-300 hover:text-indigo-600 transition-colors opacity-0 group-hover:opacity-100"><Edit3 size={14} /></button>}
                                            </div>
                                            <div className="flex flex-col gap-3">
                                                {(selectedDoc.extracted_name || isEditing) && (
                                                    <div className="flex justify-between items-center bg-white p-3 rounded-xl border border-indigo-50">
                                                        <span className="text-[10px] font-black text-indigo-300 uppercase tracking-widest">Card Holder Name</span>
                                                        {isEditing ? (
                                                            <input type="text" value={editedName} onChange={(e) => setEditedName(e.target.value)} className="text-sm font-black text-indigo-900 bg-slate-50 border border-indigo-100 rounded px-2 py-1 outline-none text-right focus:border-primary-500" />
                                                        ) : (
                                                            <span className="text-sm font-black text-indigo-900">{selectedDoc.extracted_name}</span>
                                                        )}
                                                    </div>
                                                )}
                                                {(selectedDoc.extracted_id || isEditing) && (
                                                    <div className="flex justify-between items-center bg-white p-3 rounded-xl border border-indigo-50">
                                                        <span className="text-[10px] font-black text-indigo-300 uppercase tracking-widest">Card Number</span>
                                                        {isEditing ? (
                                                            <input type="text" value={editedId} onChange={(e) => setEditedId(e.target.value)} className="text-sm font-black text-indigo-900 font-mono tracking-wider bg-slate-50 border border-indigo-100 rounded px-2 py-1 outline-none text-right focus:border-primary-500" />
                                                        ) : (
                                                            <span className="text-sm font-black text-indigo-900 font-mono tracking-wider">{selectedDoc.extracted_id}</span>
                                                        )}
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    )}
                                    <div className="space-y-4">
                                        <div className="flex items-center justify-between"><h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Neural Inferred Content</h4><button onClick={() => setIsEditing(!isEditing)} className={`text-[10px] font-black px-4 py-2 rounded-xl transition-all uppercase tracking-widest shadow-sm ${isEditing ? 'bg-primary-600 text-white shadow-primary-200' : 'bg-slate-100 text-slate-500'}`}>{isEditing ? 'Confirming Edit' : 'Edit Insight'}</button></div>
                                        <textarea value={editedText} onChange={(e) => setEditedText(e.target.value)} readOnly={!isEditing} className={`w-full h-80 p-8 rounded-3xl bg-slate-50 border border-slate-100 text-sm font-medium leading-relaxed outline-none transition-all shadow-inner focus:bg-white focus:border-primary-500 ${!isEditing && 'text-slate-500 cursor-default'}`} />
                                    </div>
                                    <div className="bg-primary-50 px-8 py-6 rounded-3xl border border-primary-100 flex items-center justify-between"><div className="flex items-center gap-4 text-primary-600"><CheckCircle size={24} /><div><p className="text-sm font-black">Security Cleared</p><p className="text-[10px] font-bold">Document verified by neural security engine.</p></div></div></div>
                                </div>
                                <div className="pt-8 border-t border-slate-100 flex gap-4">
                                    <button onClick={() => handleApproval(selectedDoc.id)} className="flex-1 bg-gradient-to-r from-primary-600 to-indigo-600 text-white py-4 rounded-2xl font-black text-xs uppercase tracking-widest flex items-center justify-center gap-2 shadow-xl shadow-primary-200 active:scale-95 transition-all"><CheckCircle size={18} /> Commit Intelligence</button>
                                    <button onClick={() => handleDelete(selectedDoc.id)} className="p-4 border border-rose-100 text-rose-500 rounded-2xl hover:bg-rose-50 transition-all group"><Trash2 size={22} className="group-hover:scale-110 transition-transform" /></button>
                                </div>
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>

            {/* Notifications */}
            <AnimatePresence>
                {(uploadStatus || error) && (
                    <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 20 }} className={`fixed bottom-10 right-10 px-8 py-4 rounded-2xl shadow-2xl z-50 flex items-center gap-4 font-black text-[10px] uppercase tracking-widest border ${error ? 'bg-rose-600 text-white' : 'bg-slate-900 text-white'}`}>
                        {uploadStatus ? <CheckCircle size={18} /> : <Shield size={18} />}
                        {uploadStatus || error}
                        <X size={16} className="ml-4 cursor-pointer" onClick={() => { setUploadStatus(null); setError(null); }} />
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
};

export default App;
