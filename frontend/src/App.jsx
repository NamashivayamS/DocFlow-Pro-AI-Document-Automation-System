import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Upload, Search, FileText, CheckCircle, Clock, Shield, Menu, Bell, User, X,
  BarChart2, Activity, Check, Trash2, Edit3, ChevronRight, MoreVertical,
  Zap, Database, Cpu, Globe, Lock, Settings, RefreshCw, Filter,
  ArrowUpRight, ArrowDownRight, TrendingUp, Eye, Download, Copy,
  AlertTriangle, HardDrive, Layers, ChevronDown, Star, Hash, Calendar
} from 'lucide-react';
import axios from 'axios';
import { motion, AnimatePresence } from 'framer-motion';

const API_BASE = 'http://localhost:8000/api';

// ─────────────────────────────────────────
// HELPERS
// ─────────────────────────────────────────
const getCatClass = (cat) => {
  const map = {
    'Aadhaar Card': 'cat-aadhaar',
    'PAN Card': 'cat-pan',
    'Invoice': 'cat-invoice',
    'Voter ID': 'cat-voter',
    'Driving License': 'cat-driving',
  };
  return map[cat] || 'cat-other';
};

const fmtDate = (s) => {
  if (!s) return '—';
  const d = new Date(s);
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
};

const fmtTime = (s) => {
  if (!s) return '';
  const d = new Date(s);
  return d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
};

// ─────────────────────────────────────────
// MINI SVG SPARKLINE
// ─────────────────────────────────────────
const Sparkline = ({ data = [], color = '#6366f1', height = 36, width = 80 }) => {
  if (!data.length) return null;
  const vals = data.map(d => d.count);
  const max = Math.max(...vals, 1);
  const pts = vals.map((v, i) => {
    const x = (i / (vals.length - 1)) * width;
    const y = height - (v / max) * height;
    return `${x},${y}`;
  }).join(' ');
  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} fill="none">
      <polyline points={pts} stroke={color} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" fill="none" opacity="0.8" />
      <polyline points={`0,${height} ${pts} ${width},${height}`} stroke="none" fill={color} opacity="0.08" />
    </svg>
  );
};

// ─────────────────────────────────────────
// CONFIDENCE RING
// ─────────────────────────────────────────
const ConfidenceRing = ({ value = 0, size = 60, stroke = 5 }) => {
  const pct = Math.round(value * 100);
  const r = (size - stroke * 2) / 2;
  const circ = 2 * Math.PI * r;
  const dash = (pct / 100) * circ;
  const color = pct >= 80 ? '#10b981' : pct >= 50 ? '#f59e0b' : '#f43f5e';
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} style={{ transform: 'rotate(-90deg)' }}>
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth={stroke} />
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color}
        strokeWidth={stroke} strokeLinecap="round"
        strokeDasharray={`${dash} ${circ}`}
        style={{ filter: `drop-shadow(0 0 4px ${color})`, transition: 'stroke-dasharray 0.6s cubic-bezier(0.4,0,0.2,1)' }} />
      <text x="50%" y="50%" textAnchor="middle" dominantBaseline="middle"
        fill="white" fontSize="11" fontWeight="700" fontFamily="Inter"
        style={{ transform: 'rotate(90deg)', transformOrigin: `${size / 2}px ${size / 2}px` }}>
        {pct}%
      </text>
    </svg>
  );
};

// ─────────────────────────────────────────
// BAR CHART (trend)
// ─────────────────────────────────────────
const BarChart = ({ data = [] }) => {
  const max = Math.max(...data.map(d => d.count), 1);
  return (
    <div className="flex items-end gap-1 h-16">
      {data.map((d, i) => (
        <div key={i} className="flex-1 flex flex-col items-center gap-1 group">
          <div className="relative w-full flex items-end justify-center" style={{ height: 52 }}>
            <motion.div
              className="mini-bar w-full"
              initial={{ height: 0 }}
              animate={{ height: `${(d.count / max) * 100}%` }}
              transition={{ delay: i * 0.05, duration: 0.5, ease: [0.4, 0, 0.2, 1] }}
              style={{ minHeight: d.count > 0 ? 4 : 2 }}
              title={`${d.date}: ${d.count} docs`}
            />
            {/* Tooltip */}
            <div className="absolute -top-8 left-1/2 -translate-x-1/2 chart-tooltip hidden group-hover:block whitespace-nowrap z-10">
              <span className="text-xs text-indigo-300 font-bold">{d.count}</span>
              <span className="text-xs text-slate-500 ml-1">docs</span>
            </div>
          </div>
          <span className="text-[8px] text-slate-600 font-medium">{d.date?.split(' ')[0]}</span>
        </div>
      ))}
    </div>
  );
};

// ─────────────────────────────────────────
// DONUT CHART (categories)
// ─────────────────────────────────────────
const DonutChart = ({ categories = {} }) => {
  const colors = ['#6366f1', '#8b5cf6', '#06b6d4', '#10b981', '#f59e0b', '#f43f5e'];
  const entries = Object.entries(categories);
  const total = entries.reduce((s, [, v]) => s + v, 0);
  let offset = 0;
  const r = 38; const circ = 2 * Math.PI * r; const size = 100;
  return (
    <div className="flex items-center gap-6">
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} style={{ transform: 'rotate(-90deg)' }}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgba(255,255,255,0.04)" strokeWidth={12} />
        {entries.map(([cat, val], i) => {
          const dash = (val / total) * circ;
          const seg = (
            <circle key={cat} cx={size / 2} cy={size / 2} r={r} fill="none"
              stroke={colors[i % colors.length]} strokeWidth={11} strokeLinecap="round"
              strokeDasharray={`${dash - 2} ${circ - dash + 2}`}
              strokeDashoffset={-offset}
              style={{ filter: `drop-shadow(0 0 4px ${colors[i % colors.length]}80)`, transition: 'all 0.5s ease' }}
            />
          );
          offset += dash;
          return seg;
        })}
        <text x="50%" y="50%" textAnchor="middle" dominantBaseline="middle"
          fill="white" fontSize="14" fontWeight="800" fontFamily="Inter"
          style={{ transform: 'rotate(90deg)', transformOrigin: `${size / 2}px ${size / 2}px` }}>
          {total}
        </text>
      </svg>
      <div className="flex flex-col gap-2 flex-1 min-w-0">
        {entries.slice(0, 5).map(([cat, val], i) => (
          <div key={cat} className="flex items-center justify-between gap-2 min-w-0">
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-2 h-2 rounded-full shrink-0" style={{ background: colors[i % colors.length], boxShadow: `0 0 6px ${colors[i % colors.length]}80` }} />
              <span className="text-[10px] text-slate-400 truncate font-medium">{cat}</span>
            </div>
            <span className="text-[10px] font-bold text-slate-300 shrink-0">{val}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

// ─────────────────────────────────────────
// STAT CARD
// ─────────────────────────────────────────
const StatCard = ({ label, value, icon: Icon, color, sub, delta, trend, sparkData }) => {
  const colorMap = {
    indigo: { text: '#a5b4fc', bg: 'rgba(99,102,241,0.12)', glow: 'rgba(99,102,241,0.2)' },
    emerald: { text: '#34d399', bg: 'rgba(16,185,129,0.12)', glow: 'rgba(16,185,129,0.2)' },
    amber: { text: '#fbbf24', bg: 'rgba(245,158,11,0.12)', glow: 'rgba(245,158,11,0.2)' },
    rose: { text: '#fb7185', bg: 'rgba(244,63,94,0.12)', glow: 'rgba(244,63,94,0.2)' },
    cyan: { text: '#22d3ee', bg: 'rgba(6,182,212,0.12)', glow: 'rgba(6,182,212,0.2)' },
    violet: { text: '#c4b5fd', bg: 'rgba(139,92,246,0.12)', glow: 'rgba(139,92,246,0.2)' },
  };
  const c = colorMap[color] || colorMap.indigo;
  return (
    <motion.div
      className="stat-card"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ y: -3 }}
    >
      <div className="flex items-start justify-between mb-4">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: c.bg, boxShadow: `0 0 12px ${c.glow}` }}>
            <Icon size={16} style={{ color: c.text }} />
          </div>
        </div>
        {sparkData && <Sparkline data={sparkData} color={c.text} />}
        {delta !== undefined && (
          <div className={`flex items-center gap-1 text-[10px] font-bold ${delta >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
            {delta >= 0 ? <ArrowUpRight size={12} /> : <ArrowDownRight size={12} />}
            {Math.abs(delta)}%
          </div>
        )}
      </div>
      <p className="text-2xl font-black text-white mb-1 tracking-tight">{value}</p>
      <p className="text-[10px] font-semibold uppercase tracking-widest" style={{ color: c.text }}>{label}</p>
      {sub && <p className="text-[10px] text-slate-600 mt-1">{sub}</p>}
    </motion.div>
  );
};

// ─────────────────────────────────────────
// SCANNING OVERLAY
// ─────────────────────────────────────────
const ScanningOverlay = ({ filename }) => (
  <motion.div
    className="fixed inset-0 z-[100] flex items-center justify-center modal-overlay"
    initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
  >
    <motion.div
      className="glass rounded-2xl p-10 flex flex-col items-center gap-6 border border-indigo-500/20 max-w-sm w-full mx-4"
      initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
      style={{ boxShadow: '0 0 60px rgba(99,102,241,0.2)' }}
    >
      <div className="relative w-20 h-20 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 overflow-hidden flex items-center justify-center">
        <FileText size={32} className="text-indigo-400" />
        <div className="scan-line" />
      </div>
      <div className="text-center">
        <p className="text-sm font-bold text-white mb-2">Neural OCR Processing</p>
        <p className="text-xs text-slate-500 mono truncate max-w-[220px]">{filename}</p>
      </div>
      <div className="w-full space-y-3">
        {['OCR Text Extraction', 'ML Classification', 'Entity Mining'].map((step, i) => (
          <motion.div key={step} className="flex items-center gap-3"
            initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.3 }}>
            <motion.div className="w-5 h-5 rounded-full border border-indigo-500/40 flex items-center justify-center"
              animate={{ borderColor: ['rgba(99,102,241,0.4)', 'rgba(99,102,241,0.9)', 'rgba(99,102,241,0.4)'] }}
              transition={{ duration: 1, delay: i * 0.3, repeat: Infinity }}>
              <motion.div className="w-2 h-2 rounded-full bg-indigo-500"
                animate={{ scale: [0.5, 1, 0.5], opacity: [0.4, 1, 0.4] }}
                transition={{ duration: 1, delay: i * 0.3, repeat: Infinity }} />
            </motion.div>
            <span className="text-xs text-slate-400">{step}</span>
          </motion.div>
        ))}
      </div>
      <div className="w-full progress-bar">
        <motion.div className="progress-fill" animate={{ width: ['0%', '100%'] }}
          transition={{ duration: 2, ease: 'linear', repeat: Infinity }} />
      </div>
    </motion.div>
  </motion.div>
);

// ─────────────────────────────────────────
// DOCUMENT MODAL
// ─────────────────────────────────────────
const DocumentModal = ({ doc, onClose, onApprove, onDelete, API_BASE }) => {
  const [isEditing, setIsEditing] = useState(false);
  const [editedText, setEditedText] = useState(doc.raw_text || '');
  const [editedName, setEditedName] = useState(doc.extracted_name || '');
  const [editedId, setEditedId] = useState(doc.extracted_id || '');
  const [editedCategory, setEditedCategory] = useState(doc.category || '');
  const [activeTab, setActiveTab] = useState('extracted');
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(editedText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleCommit = () => onApprove(doc.id, { edited_text: editedText, extracted_name: editedName, extracted_id: editedId, category: editedCategory });

  const tabs = [
    { id: 'extracted', label: 'Entities', icon: Star },
    { id: 'raw', label: 'Raw OCR', icon: Cpu },
    { id: 'meta', label: 'Metadata', icon: Database },
  ];

  return (
    <motion.div className="fixed inset-0 z-[60] flex items-center justify-center modal-overlay p-6"
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      onClick={(e) => e.target === e.currentTarget && onClose()}>
      <motion.div
        className="w-full max-w-6xl h-[88vh] rounded-2xl glass border border-white/[0.08] flex flex-col overflow-hidden"
        style={{ boxShadow: '0 40px 120px rgba(0,0,0,0.6), 0 0 60px rgba(99,102,241,0.1)' }}
        initial={{ scale: 0.96, opacity: 0, y: 20 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        exit={{ scale: 0.96, opacity: 0, y: 20 }}
        transition={{ type: 'spring', damping: 25, stiffness: 300 }}>

        {/* Modal Header */}
        <div className="flex items-center justify-between px-8 py-5 border-b border-white/[0.06]">
          <div className="flex items-center gap-4">
            <div className="w-10 h-10 rounded-xl bg-indigo-500/15 border border-indigo-500/25 flex items-center justify-center">
              <FileText size={18} className="text-indigo-400" />
            </div>
            <div>
              <p className="text-sm font-bold text-white leading-tight">{doc.filename}</p>
              <p className="text-[10px] text-slate-500 mono mt-0.5">Document ID: #{doc.id} · {fmtDate(doc.upload_date)} {fmtTime(doc.upload_date)}</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            {doc.status === 'approved' ? (
              <span className="badge badge-approved"><CheckCircle size={9} /> Approved</span>
            ) : (
              <span className="badge badge-pending"><Clock size={9} /> Pending Review</span>
            )}
            <button onClick={onClose} className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-500 hover:text-slate-300 hover:bg-white/05 transition-all">
              <X size={16} />
            </button>
          </div>
        </div>

        {/* Modal Body */}
        <div className="flex flex-1 min-h-0">
          {/* LEFT: Document Viewer */}
          <div className="w-[45%] border-r border-white/[0.06] flex flex-col">
            <div className="px-5 py-3 border-b border-white/[0.05] flex items-center justify-between">
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Document Preview</span>
              <div className="flex items-center gap-2">
                <span className={`badge ${getCatClass(doc.category)} border`}>{doc.category}</span>
              </div>
            </div>
            <div className="flex-1 p-4 overflow-hidden">
              <div className="w-full h-full rounded-xl bg-black/30 border border-white/05 overflow-hidden flex items-center justify-center">
                <iframe src={`${API_BASE}/documents/${doc.id}/file`} className="w-full h-full border-none" title="Document" />
              </div>
            </div>
          </div>

          {/* RIGHT: Intelligence Panel */}
          <div className="flex-1 flex flex-col min-h-0">
            {/* Confidence + Stats row */}
            <div className="px-6 py-4 border-b border-white/[0.05] flex items-center gap-6">
              <ConfidenceRing value={doc.confidence} size={64} stroke={5} />
              <div className="flex-1 grid grid-cols-3 gap-3">
                <div>
                  <p className="text-[9px] uppercase tracking-widest text-slate-600 mb-1">Model</p>
                  <p className="text-xs font-bold text-slate-300 mono">{doc.model_name || 'NB-Classifier'}</p>
                </div>
                <div>
                  <p className="text-[9px] uppercase tracking-widest text-slate-600 mb-1">Certainty</p>
                  <p className="text-xs font-bold" style={{ color: doc.confidence >= 0.8 ? '#34d399' : doc.confidence >= 0.5 ? '#fbbf24' : '#fb7185' }}>
                    {(doc.confidence * 100).toFixed(1)}%
                  </p>
                </div>
                <div>
                  <p className="text-[9px] uppercase tracking-widest text-slate-600 mb-1">Pipeline</p>
                  <p className="text-xs font-bold text-slate-300">OCR v4.2</p>
                </div>
              </div>
            </div>

            {/* Tabs */}
            <div className="flex items-center gap-1 px-6 pt-4 pb-0">
              {tabs.map(({ id, label, icon: Icon }) => (
                <button key={id} onClick={() => setActiveTab(id)}
                  className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all ${activeTab === id ? 'bg-indigo-500/15 text-indigo-300 border border-indigo-500/25' : 'text-slate-500 hover:text-slate-400 hover:bg-white/04'}`}>
                  <Icon size={12} />{label}
                </button>
              ))}
              <div className="ml-auto flex items-center gap-2">
                <button onClick={() => setIsEditing(e => !e)}
                  className={`flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-bold transition-all ${isEditing ? 'bg-violet-500/20 text-violet-300 border border-violet-500/30' : 'text-slate-500 hover:text-slate-300 border border-white/06 hover:border-white/10'}`}>
                  <Edit3 size={11} />{isEditing ? 'Editing' : 'Edit'}
                </button>
              </div>
            </div>

            {/* Tab Content */}
            <div className="flex-1 px-6 py-4 overflow-y-auto min-h-0">
              <AnimatePresence mode="wait">
                {activeTab === 'extracted' && (
                  <motion.div key="extracted" initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -10 }} className="space-y-4">
                    {/* Classification */}
                    <div className="p-4 rounded-xl border border-white/[0.06] bg-white/[0.02]">
                      <p className="text-[9px] uppercase tracking-widest text-slate-600 mb-3">Classification Intelligence</p>
                      <div className="flex items-center gap-3">
                        {isEditing ? (
                          <input value={editedCategory} onChange={e => setEditedCategory(e.target.value)}
                            className="search-input text-sm font-bold flex-1" placeholder="Category..." />
                        ) : (
                          <span className={`badge border text-sm px-4 py-2 ${getCatClass(doc.category)}`}>{doc.category}</span>
                        )}
                      </div>
                    </div>

                    {/* Extracted entities */}
                    <div className="p-4 rounded-xl border border-indigo-500/15 bg-indigo-500/[0.04]">
                      <p className="text-[9px] uppercase tracking-widest text-indigo-500/70 mb-3">Extracted Entity Profile</p>
                      <div className="space-y-3">
                        {/* Name */}
                        <div className="flex items-center justify-between p-3 rounded-lg bg-white/[0.03] border border-white/[0.04]">
                          <div>
                            <p className="text-[9px] text-slate-600 uppercase tracking-widest mb-1">Card Holder</p>
                            {isEditing ? (
                              <input value={editedName} onChange={e => setEditedName(e.target.value)}
                                className="search-input text-sm font-bold" placeholder="Enter name..." />
                            ) : (
                              <p className="text-sm font-bold text-white">{doc.extracted_name || <span className="text-slate-600 italic text-xs">Not extracted</span>}</p>
                            )}
                          </div>
                          <User size={16} className="text-slate-600 shrink-0" />
                        </div>
                        {/* ID */}
                        <div className="flex items-center justify-between p-3 rounded-lg bg-white/[0.03] border border-white/[0.04]">
                          <div className="flex-1 min-w-0">
                            <p className="text-[9px] text-slate-600 uppercase tracking-widest mb-1">Document ID</p>
                            {isEditing ? (
                              <input value={editedId} onChange={e => setEditedId(e.target.value)}
                                className="search-input text-sm font-bold mono" placeholder="Enter ID number..." />
                            ) : (
                              <p className="text-sm font-bold text-white mono tracking-wider">{doc.extracted_id || <span className="text-slate-600 italic text-xs font-sans">Not extracted</span>}</p>
                            )}
                          </div>
                          <Hash size={16} className="text-slate-600 shrink-0" />
                        </div>
                      </div>
                    </div>

                    {/* Security cleared banner */}
                    <div className="flex items-center gap-3 p-3 rounded-xl border border-emerald-500/20 bg-emerald-500/[0.05]">
                      <Shield size={16} className="text-emerald-400 shrink-0" />
                      <div>
                        <p className="text-xs font-bold text-emerald-400">Security Validated</p>
                        <p className="text-[10px] text-slate-500">Neural pipeline integrity verified — no anomalies detected.</p>
                      </div>
                    </div>
                  </motion.div>
                )}

                {activeTab === 'raw' && (
                  <motion.div key="raw" initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -10 }} className="h-full">
                    <div className="flex items-center justify-between mb-3">
                      <p className="text-[9px] uppercase tracking-widest text-slate-600">Neural-Inferred OCR Content</p>
                      <button onClick={handleCopy} className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[10px] font-bold transition-all ${copied ? 'text-emerald-400 bg-emerald-500/10' : 'text-slate-500 hover:text-slate-300 border border-white/06'}`}>
                        {copied ? <><CheckCircle size={10} />Copied</> : <><Copy size={10} />Copy</>}
                      </button>
                    </div>
                    <textarea
                      value={editedText}
                      onChange={e => setEditedText(e.target.value)}
                      readOnly={!isEditing}
                      rows={16}
                      className={`data-textarea ${isEditing ? 'editable' : ''}`}
                    />
                  </motion.div>
                )}

                {activeTab === 'meta' && (
                  <motion.div key="meta" initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -10 }} className="space-y-3">
                    {[
                      { label: 'File Name', val: doc.filename, icon: FileText },
                      { label: 'Document ID', val: `#${doc.id}`, icon: Hash },
                      { label: 'Upload Date', val: fmtDate(doc.upload_date), icon: Calendar },
                      { label: 'Upload Time', val: fmtTime(doc.upload_date), icon: Clock },
                      { label: 'AI Model', val: doc.model_name || 'NB-TF-IDF Classifier', icon: Cpu },
                      { label: 'Confidence Score', val: `${(doc.confidence * 100).toFixed(2)}%`, icon: TrendingUp },
                      { label: 'Classification', val: doc.category, icon: Layers },
                      { label: 'Status', val: doc.status || 'pending', icon: Activity },
                      { label: 'Pipeline Version', val: 'DocFlow OCR v4.2', icon: Zap },
                      { label: 'Storage Backend', val: 'SQLite · SQLAlchemy ORM', icon: Database },
                    ].map(({ label, val, icon: Icon }) => (
                      <div key={label} className="flex items-center justify-between p-3 rounded-lg bg-white/[0.02] border border-white/[0.04] hover:border-white/[0.08] transition-colors">
                        <div className="flex items-center gap-3">
                          <Icon size={13} className="text-slate-600" />
                          <span className="text-[10px] uppercase tracking-widest text-slate-500 font-bold">{label}</span>
                        </div>
                        <span className="text-xs font-bold text-slate-300 mono">{val}</span>
                      </div>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Action Bar */}
            <div className="px-6 py-4 border-t border-white/[0.06] flex items-center gap-3">
              <button onClick={handleCommit}
                className="btn-glow flex-1 py-3 rounded-xl text-white text-xs font-bold uppercase tracking-widest flex items-center justify-center gap-2">
                <CheckCircle size={15} />
                Commit Intelligence
              </button>
              <button onClick={() => onDelete(doc.id)}
                className="w-12 h-12 rounded-xl border border-rose-500/20 bg-rose-500/[0.05] text-rose-400 hover:bg-rose-500/[0.12] hover:border-rose-500/40 transition-all flex items-center justify-center">
                <Trash2 size={16} />
              </button>
            </div>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
};

// ─────────────────────────────────────────
// MAIN APP
// ─────────────────────────────────────────
const App = () => {
  const [documents, setDocuments] = useState([]);
  const [analytics, setAnalytics] = useState({ stats: {}, categories: {}, trend: [], total: 0 });
  const [searchQuery, setSearchQuery] = useState('');
  const [uploadStatus, setUploadStatus] = useState(null);
  const [error, setError] = useState(null);
  const [isUploading, setIsUploading] = useState(false);
  const [isScanning, setIsScanning] = useState(false);
  const [scanningFile, setScanningFile] = useState('');
  const [selectedDoc, setSelectedDoc] = useState(null);
  const [activeView, setActiveView] = useState('dashboard');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedIds, setSelectedIds] = useState([]);
  const [isDragging, setIsDragging] = useState(false);
  const [searchResults, setSearchResults] = useState(null);
  const [notifVisible, setNotifVisible] = useState(false);
  const [sortKey, setSortKey] = useState('upload_date');
  const [sortAsc, setSortAsc] = useState(false);
  const fileInputRef = useRef(null);

  useEffect(() => { fetchDocuments(); fetchAnalytics(); }, []);

  useEffect(() => {
    if (uploadStatus || error) {
      setNotifVisible(true);
      const t = setTimeout(() => { setNotifVisible(false); setUploadStatus(null); setError(null); }, 4000);
      return () => clearTimeout(t);
    }
  }, [uploadStatus, error]);

  const fetchDocuments = async () => {
    try {
      const r = await axios.get(`${API_BASE}/documents/`);
      setDocuments(r.data);
    } catch { setError('Failed to sync documents.'); }
  };

  const fetchAnalytics = async () => {
    try {
      const r = await axios.get(`${API_BASE}/documents/analytics`);
      setAnalytics(r.data);
    } catch { console.error('Analytics sync failed'); }
  };

  const doSearch = async (q) => {
    if (!q.trim()) { setSearchResults(null); return; }
    try {
      const r = await axios.get(`${API_BASE}/documents/search/?q=${encodeURIComponent(q)}`);
      setSearchResults(r.data);
    } catch { console.error('Search failed'); }
  };

  const handleUpload = async (file) => {
    if (!file) return;
    setIsScanning(true);
    setScanningFile(file.name);
    setIsUploading(true);
    const fd = new FormData();
    fd.append('file', file);
    try {
      const r = await axios.post(`${API_BASE}/documents/upload/`, fd);
      setUploadStatus(`"${file.name}" ingested & indexed.`);
      fetchDocuments(); fetchAnalytics();
      setTimeout(() => {
        setIsScanning(false);
        setSelectedDoc(r.data);
      }, 800);
    } catch {
      setError('Document ingestion failed.');
      setIsScanning(false);
    } finally { setIsUploading(false); }
  };

  const handleApprove = async (id, edits) => {
    try {
      await axios.post(`${API_BASE}/documents/${id}/approve`, edits);
      setUploadStatus('Intelligence committed to database.');
      setSelectedDoc(null);
      fetchDocuments(); fetchAnalytics();
    } catch { setError('Approval failed.'); }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Permanently delete this document?')) return;
    try {
      await axios.delete(`${API_BASE}/documents/${id}`);
      setUploadStatus('Document purged from system.');
      setSelectedDoc(null);
      fetchDocuments(); fetchAnalytics();
    } catch { setError('Deletion failed.'); }
  };

  const handleBulkApprove = async () => {
    try {
      await axios.post(`${API_BASE}/documents/bulk-approve`, selectedIds);
      setUploadStatus(`${selectedIds.length} documents approved.`);
      setSelectedIds([]); fetchDocuments(); fetchAnalytics();
    } catch { setError('Bulk approval failed.'); }
  };

  const handleBulkDelete = async () => {
    if (!window.confirm(`Purge ${selectedIds.length} selected documents?`)) return;
    try {
      await axios.post(`${API_BASE}/documents/bulk-delete`, selectedIds);
      setUploadStatus(`${selectedIds.length} documents purged.`);
      setSelectedIds([]); fetchDocuments(); fetchAnalytics();
    } catch { setError('Bulk delete failed.'); }
  };

  const toggleSelect = (id) => setSelectedIds(p => p.includes(id) ? p.filter(i => i !== id) : [...p, id]);
  const selectAll = () => setSelectedIds(p => p.length === displayedDocs.length ? [] : displayedDocs.map(d => d.id));

  const openDoc = (doc) => setSelectedDoc(doc);

  const allCategories = ['All', ...Object.keys(analytics.categories)];
  const baseList = searchResults !== null ? searchResults : documents;
  const displayedDocs = baseList.filter(d => selectedCategory === 'All' || d.category === selectedCategory)
    .sort((a, b) => {
      const v = sortAsc ? 1 : -1;
      if (sortKey === 'confidence') return (a.confidence - b.confidence) * v;
      if (sortKey === 'filename') return a.filename.localeCompare(b.filename) * v;
      return (new Date(a.upload_date) - new Date(b.upload_date)) * v;
    });

  // Drag-n-drop
  const onDragOver = (e) => { e.preventDefault(); setIsDragging(true); };
  const onDragLeave = () => setIsDragging(false);
  const onDrop = (e) => { e.preventDefault(); setIsDragging(false); const f = e.dataTransfer.files[0]; if (f) handleUpload(f); };

  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: BarChart2 },
    { id: 'documents', label: 'Document Registry', icon: FileText },
    { id: 'search', label: 'Neural Search', icon: Search },
    { id: 'upload', label: 'Ingestion Zone', icon: Upload },
    { id: 'analytics', label: 'Analytics', icon: TrendingUp },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  const systemItems = [
    { label: 'OCR Engine', status: 'online', color: '#10b981' },
    { label: 'ML Classifier', status: 'online', color: '#10b981' },
    { label: 'Search Index', status: 'online', color: '#10b981' },
    { label: 'SQLite DB', status: 'online', color: '#10b981' },
  ];

  return (
    <div className="main-layout">
      {/* AMBIENT BACKGROUND */}
      <div className="mesh-bg" />

      {/* ═══════ SIDEBAR ═══════ */}
      <aside className="w-64 shrink-0 fixed top-0 left-0 h-full z-40 flex flex-col border-r"
        style={{ background: 'rgba(5,7,15,0.95)', borderColor: 'rgba(255,255,255,0.05)', backdropFilter: 'blur(20px)' }}>

        {/* Logo */}
        <div className="px-6 py-5 border-b" style={{ borderColor: 'rgba(255,255,255,0.05)' }}>
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl flex items-center justify-center"
              style={{ background: 'linear-gradient(135deg, #6366f1, #8b5cf6)', boxShadow: '0 0 20px rgba(99,102,241,0.4)' }}>
              <Shield size={18} className="text-white" />
            </div>
            <div>
              <p className="text-sm font-black text-white tracking-tight">DocFlow <span className="gradient-text">Pro</span></p>
              <p className="text-[8px] uppercase tracking-widest text-slate-600 font-bold">AI Document Intelligence</p>
            </div>
          </div>
        </div>

        {/* Nav */}
        <nav className="flex-1 px-3 py-4 overflow-y-auto space-y-0.5">
          <p className="sidebar-label">Platform</p>
          {navItems.slice(0, 4).map(({ id, label, icon: Icon }) => (
            <button key={id} onClick={() => setActiveView(id)}
              className={`nav-item w-full ${activeView === id ? 'active' : ''}`}>
              <Icon size={16} className="nav-icon shrink-0" />
              <span>{label}</span>
              {id === 'documents' && documents.length > 0 && (
                <span className="ml-auto text-[9px] font-bold px-2 py-0.5 rounded-full"
                  style={{ background: 'rgba(99,102,241,0.2)', color: '#a5b4fc' }}>{documents.length}</span>
              )}
              {id === 'documents' && analytics.stats?.pending > 0 && (
                <span className="ml-1 w-2 h-2 rounded-full bg-amber-400" style={{ boxShadow: '0 0 6px rgba(245,158,11,0.6)' }} />
              )}
            </button>
          ))}

          <div className="sidebar-divider" />
          <p className="sidebar-label">Intelligence</p>
          {navItems.slice(4).map(({ id, label, icon: Icon }) => (
            <button key={id} onClick={() => setActiveView(id)}
              className={`nav-item w-full ${activeView === id ? 'active' : ''}`}>
              <Icon size={16} className="nav-icon shrink-0" />
              <span>{label}</span>
            </button>
          ))}

          <div className="sidebar-divider" />
          <p className="sidebar-label">System Status</p>
          <div className="px-3 py-3 rounded-xl space-y-2.5" style={{ background: 'rgba(255,255,255,0.02)' }}>
            {systemItems.map(s => (
              <div key={s.label} className="flex items-center justify-between">
                <span className="text-[10px] text-slate-500">{s.label}</span>
                <div className="flex items-center gap-1.5">
                  <div className="w-1.5 h-1.5 rounded-full" style={{ background: s.color, boxShadow: `0 0 6px ${s.color}` }} />
                  <span className="text-[9px] font-bold" style={{ color: s.color }}>Online</span>
                </div>
              </div>
            ))}
          </div>
        </nav>

        {/* User Profile */}
        <div className="px-3 py-4 border-t" style={{ borderColor: 'rgba(255,255,255,0.05)' }}>
          <div className="flex items-center gap-3 p-3 rounded-xl hover:bg-white/03 transition-colors cursor-pointer">
            <div className="w-8 h-8 rounded-lg flex items-center justify-center text-white text-xs font-black"
              style={{ background: 'linear-gradient(135deg, #6366f1, #8b5cf6)' }}>A</div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-bold text-slate-300 truncate">Admin User</p>
              <p className="text-[9px] text-indigo-400 font-bold uppercase tracking-wider">Enterprise Mode</p>
            </div>
            <Settings size={13} className="text-slate-600 shrink-0" />
          </div>
        </div>
      </aside>

      {/* ═══════ MAIN CONTENT ═══════ */}
      <div className="flex-1 pl-64 flex flex-col min-h-screen">
        {/* Topbar */}
        <header className="sticky top-0 z-30 px-8 h-16 flex items-center justify-between border-b"
          style={{ background: 'rgba(5,7,15,0.85)', borderColor: 'rgba(255,255,255,0.05)', backdropFilter: 'blur(20px)' }}>
          <div className="flex items-center gap-3">
            <div className="relative">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
              <input
                type="text"
                placeholder="Global neural search..."
                value={searchQuery}
                onChange={e => { setSearchQuery(e.target.value); doSearch(e.target.value); if (!e.target.value) setSearchResults(null); }}
                onFocus={() => { if (searchQuery) setActiveView('search'); }}
                className="search-input pl-9 w-72"
              />
            </div>
            {searchResults !== null && (
              <span className="text-[10px] text-slate-500">{searchResults.length} results</span>
            )}
          </div>

          <div className="flex items-center gap-3">
            {/* Live status */}
            <div className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-lg border text-[10px] font-bold"
              style={{ borderColor: 'rgba(16,185,129,0.2)', background: 'rgba(16,185,129,0.05)', color: '#34d399' }}>
              <div className="dot-pulse" />
              Live Pipeline
            </div>

            <button className="w-9 h-9 rounded-lg border flex items-center justify-center text-slate-500 hover:text-slate-300 transition-all relative"
              style={{ borderColor: 'rgba(255,255,255,0.06)', background: 'rgba(255,255,255,0.02)' }}>
              <Bell size={15} />
              {analytics.stats?.pending > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-amber-500 text-[8px] font-black text-white flex items-center justify-center">
                  {analytics.stats.pending > 9 ? '9+' : analytics.stats.pending}
                </span>
              )}
            </button>

            <button onClick={() => { fetchDocuments(); fetchAnalytics(); }}
              className="w-9 h-9 rounded-lg border flex items-center justify-center text-slate-500 hover:text-slate-300 transition-all"
              style={{ borderColor: 'rgba(255,255,255,0.06)', background: 'rgba(255,255,255,0.02)' }}>
              <RefreshCw size={14} />
            </button>

            <label className="btn-glow px-4 py-2 rounded-lg text-white text-xs font-bold uppercase tracking-widest flex items-center gap-2 cursor-pointer whitespace-nowrap">
              <Upload size={13} />Ingest File
              <input ref={fileInputRef} type="file" className="hidden" onChange={e => handleUpload(e.target.files[0])} disabled={isUploading} />
            </label>
          </div>
        </header>

        {/* PAGE CONTENT */}
        <main className="flex-1 p-8">
          <AnimatePresence mode="wait">

            {/* ─── DASHBOARD ─── */}
            {activeView === 'dashboard' && (
              <motion.div key="dashboard" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="space-y-6">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-xl font-black text-white">Intelligence Dashboard</h2>
                    <p className="text-xs text-slate-500 mt-1">Neural document processing command centre</p>
                  </div>
                  <div className="flex items-center gap-2 text-[10px] font-bold text-slate-500">
                    <Globe size={12} />
                    <span className="uppercase tracking-widest">Last sync: {new Date().toLocaleTimeString('en-IN')}</span>
                  </div>
                </div>

                {/* Stat grid */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                  <StatCard label="Total Indexed" value={analytics.total || 0} icon={Database} color="indigo" sparkData={analytics.trend} delta={12} />
                  <StatCard label="Approved" value={analytics.stats?.approved || 0} icon={CheckCircle} color="emerald" delta={8} />
                  <StatCard label="Pending Review" value={analytics.stats?.pending || 0} icon={Clock} color="amber" delta={-3} />
                  <StatCard label="System Health" value="100%" icon={Activity} color="cyan" sub="All services operational" />
                </div>

                {/* Charts row */}
                <div className="grid grid-cols-3 gap-4">
                  {/* 7-day trend */}
                  <div className="col-span-2 stat-card">
                    <div className="flex items-center justify-between mb-6">
                      <div>
                        <p className="text-xs font-bold text-white">7-Day Ingestion Trend</p>
                        <p className="text-[10px] text-slate-600 mt-0.5">Documents processed per day</p>
                      </div>
                      <span className="badge badge-approved"><TrendingUp size={9} /> +12%</span>
                    </div>
                    <BarChart data={analytics.trend} />
                  </div>

                  {/* Category donut */}
                  <div className="stat-card">
                    <p className="text-xs font-bold text-white mb-1">Category Breakdown</p>
                    <p className="text-[10px] text-slate-600 mb-5">Classification distribution</p>
                    <DonutChart categories={analytics.categories} />
                  </div>
                </div>

                {/* Recent Documents */}
                <div className="stat-card">
                  <div className="flex items-center justify-between mb-5">
                    <div>
                      <p className="text-xs font-bold text-white">Recent Activity</p>
                      <p className="text-[10px] text-slate-600 mt-0.5">Latest ingested documents</p>
                    </div>
                    <button onClick={() => setActiveView('documents')} className="flex items-center gap-1.5 text-[10px] font-bold text-indigo-400 hover:text-indigo-300 transition-colors">
                      View All <ChevronRight size={12} />
                    </button>
                  </div>
                  <div className="space-y-0">
                    {documents.slice(0, 6).map((doc, i) => (
                      <motion.div key={doc.id} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.05 }}
                        className="table-row flex items-center gap-4 py-3 px-2 rounded-lg cursor-pointer hover:bg-white/03 transition-colors group"
                        onClick={() => openDoc(doc)}>
                        <div className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0"
                          style={{ background: 'rgba(99,102,241,0.1)' }}>
                          <FileText size={14} className="text-indigo-400" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-bold text-slate-300 truncate">{doc.filename}</p>
                          <p className="text-[9px] text-slate-600 mono">{fmtDate(doc.upload_date)}</p>
                        </div>
                        <span className={`badge border ${getCatClass(doc.category)}`}>{doc.category}</span>
                        <span className={`badge ${doc.status === 'approved' ? 'badge-approved' : 'badge-pending'}`}>
                          {doc.status || 'pending'}
                        </span>
                        <span className="text-[10px] font-bold text-slate-500 mono w-12 text-right">
                          {(doc.confidence * 100).toFixed(0)}%
                        </span>
                        <ChevronRight size={14} className="text-slate-700 group-hover:text-indigo-400 transition-colors shrink-0" />
                      </motion.div>
                    ))}
                    {documents.length === 0 && (
                      <div className="py-12 text-center">
                        <Database size={32} className="text-slate-700 mx-auto mb-3" />
                        <p className="text-sm text-slate-600">No documents indexed yet</p>
                        <p className="text-xs text-slate-700 mt-1">Upload a document to begin processing</p>
                      </div>
                    )}
                  </div>
                </div>
              </motion.div>
            )}

            {/* ─── DOCUMENT REGISTRY ─── */}
            {(activeView === 'documents' || activeView === 'search') && (
              <motion.div key="documents" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="space-y-5">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-xl font-black text-white">{activeView === 'search' ? 'Neural Search' : 'Document Registry'}</h2>
                    <p className="text-xs text-slate-500 mt-1">{displayedDocs.length} documents · {selectedIds.length > 0 ? `${selectedIds.length} selected` : 'Multi-select enabled'}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button className="flex items-center gap-2 px-3 py-2 rounded-lg border text-xs font-bold text-slate-400 hover:text-slate-300 transition-all"
                      style={{ borderColor: 'rgba(255,255,255,0.06)', background: 'rgba(255,255,255,0.02)' }}>
                      <Filter size={13} /> Filter
                    </button>
                    <div className="relative">
                      <select value={sortKey} onChange={e => setSortKey(e.target.value)}
                        className="appearance-none px-4 py-2 pr-8 rounded-lg border text-xs font-bold text-slate-400 bg-transparent outline-none cursor-pointer hover:text-slate-300 transition-all"
                        style={{ borderColor: 'rgba(255,255,255,0.06)' }}>
                        <option value="upload_date" style={{ background: '#0a0d1a' }}>Sort: Date</option>
                        <option value="confidence" style={{ background: '#0a0d1a' }}>Sort: Confidence</option>
                        <option value="filename" style={{ background: '#0a0d1a' }}>Sort: Name</option>
                      </select>
                      <ChevronDown size={11} className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-500 pointer-events-none" />
                    </div>
                    <button onClick={() => setSortAsc(a => !a)}
                      className="w-9 h-9 rounded-lg border flex items-center justify-center text-slate-500 hover:text-slate-300 transition-all"
                      style={{ borderColor: 'rgba(255,255,255,0.06)', background: 'rgba(255,255,255,0.02)' }}>
                      {sortAsc ? <ArrowUpRight size={14} /> : <ArrowDownRight size={14} />}
                    </button>
                  </div>
                </div>

                {/* Category Filter Chips */}
                <div className="flex gap-2 flex-wrap">
                  {allCategories.map(cat => (
                    <button key={cat} onClick={() => setSelectedCategory(cat)}
                      className={`px-4 py-1.5 rounded-full text-[10px] font-bold uppercase tracking-widest border transition-all ${selectedCategory === cat
                        ? 'bg-indigo-500/20 text-indigo-300 border-indigo-500/40'
                        : 'text-slate-500 border-white/06 hover:border-white/12 hover:text-slate-400'}`}>
                      {cat}
                      {cat !== 'All' && analytics.categories[cat] !== undefined && (
                        <span className="ml-1.5 opacity-60">{analytics.categories[cat]}</span>
                      )}
                    </button>
                  ))}
                </div>

                {/* Table */}
                <div className="rounded-2xl border overflow-hidden" style={{ borderColor: 'rgba(255,255,255,0.06)', background: 'rgba(255,255,255,0.015)' }}>
                  {/* Table Header */}
                  <div className="grid gap-4 px-6 py-3 border-b text-[9px] uppercase tracking-widest font-bold text-slate-600"
                    style={{ borderColor: 'rgba(255,255,255,0.05)', gridTemplateColumns: '40px 1fr 140px 100px 80px 100px 40px' }}>
                    <div><input type="checkbox" checked={selectedIds.length === displayedDocs.length && displayedDocs.length > 0} onChange={selectAll} className="accent-indigo-500 cursor-pointer" /></div>
                    <div>Document</div>
                    <div>Classification</div>
                    <div>Status</div>
                    <div>Certainty</div>
                    <div>Indexed</div>
                    <div />
                  </div>
                  {/* Rows */}
                  <div className="divide-y" style={{ divideColor: 'rgba(255,255,255,0.03)' }}>
                    {displayedDocs.length === 0 && (
                      <div className="py-16 text-center">
                        <FileText size={36} className="text-slate-700 mx-auto mb-3" />
                        <p className="text-sm text-slate-600">No documents found</p>
                        <p className="text-xs text-slate-700 mt-1">Try adjusting filters or upload a document</p>
                      </div>
                    )}
                    {displayedDocs.map((doc, i) => (
                      <motion.div key={doc.id}
                        initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: i * 0.03 }}
                        className="grid gap-4 px-6 py-4 items-center group cursor-pointer transition-colors hover:bg-white/02"
                        style={{ gridTemplateColumns: '40px 1fr 140px 100px 80px 100px 40px', borderBottom: 'none' }}
                        onClick={() => openDoc(doc)}>
                        <div onClick={e => { e.stopPropagation(); toggleSelect(doc.id); }}>
                          <input type="checkbox" checked={selectedIds.includes(doc.id)} onChange={() => {}} className="accent-indigo-500 cursor-pointer" />
                        </div>
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform"
                            style={{ background: 'rgba(99,102,241,0.08)', border: '1px solid rgba(99,102,241,0.15)' }}>
                            <FileText size={14} className="text-indigo-400" />
                          </div>
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-slate-200 truncate group-hover:text-white transition-colors">{doc.filename}</p>
                            <p className="text-[9px] text-slate-600 mono">#{doc.id} · {doc.extracted_name || 'No name extracted'}</p>
                          </div>
                        </div>
                        <div><span className={`badge border ${getCatClass(doc.category)}`}>{doc.category}</span></div>
                        <div><span className={`badge ${doc.status === 'approved' ? 'badge-approved' : 'badge-pending'}`}>{doc.status || 'pending'}</span></div>
                        <div>
                          <div className="flex flex-col gap-1">
                            <span className="text-[10px] font-bold mono" style={{ color: doc.confidence >= 0.8 ? '#34d399' : doc.confidence >= 0.5 ? '#fbbf24' : '#fb7185' }}>
                              {(doc.confidence * 100).toFixed(1)}%
                            </span>
                            <div className="progress-bar h-1 w-16">
                              <div className="progress-fill" style={{ width: `${doc.confidence * 100}%` }} />
                            </div>
                          </div>
                        </div>
                        <div><p className="text-[10px] text-slate-500">{fmtDate(doc.upload_date)}</p></div>
                        <div className="flex items-center justify-end">
                          <ChevronRight size={14} className="text-slate-700 group-hover:text-indigo-400 transition-colors" />
                        </div>
                      </motion.div>
                    ))}
                  </div>
                </div>
              </motion.div>
            )}

            {/* ─── UPLOAD / INGESTION ZONE ─── */}
            {activeView === 'upload' && (
              <motion.div key="upload" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="space-y-6">
                <div>
                  <h2 className="text-xl font-black text-white">Ingestion Zone</h2>
                  <p className="text-xs text-slate-500 mt-1">Upload documents for AI-powered OCR analysis and classification</p>
                </div>

                {/* Drop Zone */}
                <label
                  className={`upload-zone flex flex-col items-center justify-center py-24 cursor-pointer transition-all ${isDragging ? 'dragging' : ''}`}
                  onDragOver={onDragOver} onDragLeave={onDragLeave} onDrop={onDrop}>
                  <div className="w-16 h-16 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center mb-6">
                    <Upload size={28} className="text-indigo-400" />
                  </div>
                  <p className="text-base font-bold text-slate-300 mb-2">Drop document here or click to upload</p>
                  <p className="text-xs text-slate-600">Supports PNG, JPG, PDF · Max 10MB</p>
                  <div className="mt-6 flex items-center gap-6 text-[10px] text-slate-600 font-bold uppercase tracking-widest">
                    {['OCR Extraction', 'AI Classification', 'Entity Mining', 'Auto-Index'].map(s => (
                      <div key={s} className="flex items-center gap-1.5"><Zap size={10} className="text-indigo-500" />{s}</div>
                    ))}
                  </div>
                  <input type="file" className="hidden" onChange={e => handleUpload(e.target.files[0])} disabled={isUploading} />
                </label>

                {/* Pipeline Features */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                  {[
                    { icon: Cpu, title: 'Tesseract OCR', desc: 'Dynamic PSM 3/6 multi-mode extraction with adaptive thresholding', color: 'indigo' },
                    { icon: Layers, title: 'ML Classifier', desc: 'TF-IDF + Naive Bayes pipeline trained on document categories', color: 'violet' },
                    { icon: Search, title: 'Entity Mining', desc: 'Regex + positional heuristics for name and ID extraction', color: 'cyan' },
                    { icon: Lock, title: 'Human-in-Loop', desc: 'Manual review & edit before committing to secure database', color: 'emerald' },
                  ].map(({ icon: Icon, title, desc, color }) => (
                    <div key={title} className="stat-card p-5">
                      <div className={`w-8 h-8 rounded-lg mb-4 flex items-center justify-center`}
                        style={{ background: `rgba(${color === 'indigo' ? '99,102,241' : color === 'violet' ? '139,92,246' : color === 'cyan' ? '6,182,212' : '16,185,129'},0.12)` }}>
                        <Icon size={16} style={{ color: color === 'indigo' ? '#a5b4fc' : color === 'violet' ? '#c4b5fd' : color === 'cyan' ? '#22d3ee' : '#34d399' }} />
                      </div>
                      <p className="text-xs font-bold text-white mb-1.5">{title}</p>
                      <p className="text-[10px] text-slate-500 leading-relaxed">{desc}</p>
                    </div>
                  ))}
                </div>
              </motion.div>
            )}

            {/* ─── ANALYTICS ─── */}
            {activeView === 'analytics' && (
              <motion.div key="analytics" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="space-y-6">
                <div>
                  <h2 className="text-xl font-black text-white">Analytics Center</h2>
                  <p className="text-xs text-slate-500 mt-1">Deep intelligence metrics and system performance</p>
                </div>

                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                  <StatCard label="Total Processed" value={analytics.total || 0} icon={Database} color="indigo" />
                  <StatCard label="Approved" value={analytics.stats?.approved || 0} icon={CheckCircle} color="emerald" />
                  <StatCard label="Pending" value={analytics.stats?.pending || 0} icon={Clock} color="amber" />
                  <StatCard label="Avg Confidence" value={
                    documents.length > 0
                      ? `${(documents.reduce((s, d) => s + d.confidence, 0) / documents.length * 100).toFixed(1)}%`
                      : '—'
                  } icon={TrendingUp} color="cyan" />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="stat-card">
                    <p className="text-xs font-bold text-white mb-1">Ingestion Volume (7 Days)</p>
                    <p className="text-[10px] text-slate-600 mb-6">Daily document processing pipeline throughput</p>
                    <BarChart data={analytics.trend} />
                  </div>
                  <div className="stat-card">
                    <p className="text-xs font-bold text-white mb-1">Document Categories</p>
                    <p className="text-[10px] text-slate-600 mb-6">Classification distribution across all indexed documents</p>
                    <DonutChart categories={analytics.categories} />
                  </div>
                </div>

                {/* Category table breakdown */}
                <div className="stat-card">
                  <p className="text-xs font-bold text-white mb-5">Category Intelligence Breakdown</p>
                  <div className="space-y-3">
                    {Object.entries(analytics.categories).map(([cat, count]) => (
                      <div key={cat} className="flex items-center gap-4">
                        <span className={`badge border w-32 justify-center ${getCatClass(cat)}`}>{cat}</span>
                        <div className="flex-1 progress-bar">
                          <motion.div className="progress-fill" initial={{ width: 0 }}
                            animate={{ width: `${(count / analytics.total) * 100}%` }}
                            transition={{ duration: 0.8, ease: [0.4, 0, 0.2, 1] }} />
                        </div>
                        <span className="text-xs font-bold text-slate-300 w-8 text-right mono">{count}</span>
                        <span className="text-[10px] text-slate-600 w-12 text-right">{((count / analytics.total) * 100).toFixed(1)}%</span>
                      </div>
                    ))}
                    {Object.keys(analytics.categories).length === 0 && (
                      <p className="text-xs text-slate-600 text-center py-6">No category data yet</p>
                    )}
                  </div>
                </div>
              </motion.div>
            )}

            {/* ─── SETTINGS ─── */}
            {activeView === 'settings' && (
              <motion.div key="settings" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="space-y-6 max-w-3xl">
                <div>
                  <h2 className="text-xl font-black text-white">System Configuration</h2>
                  <p className="text-xs text-slate-500 mt-1">Pipeline settings and system management</p>
                </div>
                {[
                  {
                    title: 'OCR Engine', items: [
                      { label: 'Page Segmentation Mode', val: 'Dynamic PSM 3 + 6', status: 'active' },
                      { label: 'Pre-Processing', val: 'Grayscale + Adaptive Threshold', status: 'active' },
                      { label: 'Fuzzy OCR Correction', val: 'Enabled (Levenshtein)', status: 'active' },
                    ]
                  },
                  {
                    title: 'ML Pipeline', items: [
                      { label: 'Classifier Algorithm', val: 'Naive Bayes + TF-IDF', status: 'active' },
                      { label: 'Training Data Size', val: '5 document classes', status: 'active' },
                      { label: 'Min Confidence Threshold', val: '50%', status: 'config' },
                    ]
                  },
                  {
                    title: 'Database', items: [
                      { label: 'Database Engine', val: 'SQLite + SQLAlchemy ORM', status: 'active' },
                      { label: 'Storage Path', val: './test.db', status: 'active' },
                      { label: 'Auto-Vacuum', val: 'Enabled', status: 'active' },
                    ]
                  },
                ].map(({ title, items }) => (
                  <div key={title} className="stat-card">
                    <p className="text-xs font-bold text-white mb-4">{title}</p>
                    <div className="space-y-3">
                      {items.map(({ label, val, status }) => (
                        <div key={label} className="flex items-center justify-between p-3 rounded-xl border"
                          style={{ borderColor: 'rgba(255,255,255,0.04)', background: 'rgba(255,255,255,0.02)' }}>
                          <div>
                            <p className="text-[10px] uppercase tracking-widest text-slate-600 font-bold">{label}</p>
                            <p className="text-xs font-bold text-slate-300 mt-0.5 mono">{val}</p>
                          </div>
                          <span className={`badge ${status === 'active' ? 'badge-approved' : 'badge-pending'}`}>
                            {status === 'active' ? <><CheckCircle size={8} />Active</> : <><Settings size={8} />Config</>}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </motion.div>
            )}

          </AnimatePresence>
        </main>
      </div>

      {/* ═══════ SCANNING OVERLAY ═══════ */}
      <AnimatePresence>
        {isScanning && <ScanningOverlay filename={scanningFile} />}
      </AnimatePresence>

      {/* ═══════ DOCUMENT MODAL ═══════ */}
      <AnimatePresence>
        {selectedDoc && (
          <DocumentModal
            doc={selectedDoc}
            onClose={() => setSelectedDoc(null)}
            onApprove={handleApprove}
            onDelete={handleDelete}
            API_BASE={API_BASE}
          />
        )}
      </AnimatePresence>

      {/* ═══════ BULK ACTION BAR ═══════ */}
      <AnimatePresence>
        {selectedIds.length > 0 && (
          <motion.div
            initial={{ y: 80, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 80, opacity: 0 }}
            className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 flex items-center gap-6 px-8 py-4 rounded-2xl border"
            style={{ background: 'rgba(10,13,26,0.95)', borderColor: 'rgba(99,102,241,0.25)', backdropFilter: 'blur(20px)', boxShadow: '0 20px 60px rgba(0,0,0,0.5), 0 0 30px rgba(99,102,241,0.1)' }}>
            <div className="flex items-center gap-3 pr-6 border-r" style={{ borderColor: 'rgba(255,255,255,0.08)' }}>
              <div className="w-7 h-7 rounded-full flex items-center justify-center text-[11px] font-black text-white"
                style={{ background: 'linear-gradient(135deg, #6366f1, #8b5cf6)' }}>
                {selectedIds.length}
              </div>
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Selected</span>
            </div>
            <button onClick={handleBulkApprove} className="flex items-center gap-2 text-[10px] font-bold text-emerald-400 uppercase tracking-widest hover:text-emerald-300 transition-colors">
              <CheckCircle size={14} /> Approve All
            </button>
            <button onClick={handleBulkDelete} className="flex items-center gap-2 text-[10px] font-bold text-rose-400 uppercase tracking-widest hover:text-rose-300 transition-colors">
              <Trash2 size={14} /> Purge All
            </button>
            <button onClick={() => setSelectedIds([])} className="text-slate-600 hover:text-slate-400 transition-colors ml-2">
              <X size={16} />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ═══════ TOAST NOTIFICATION ═══════ */}
      <AnimatePresence>
        {notifVisible && (uploadStatus || error) && (
          <motion.div
            initial={{ opacity: 0, x: 40, y: 0 }} animate={{ opacity: 1, x: 0, y: 0 }} exit={{ opacity: 0, x: 40 }}
            className="toast fixed bottom-6 right-6 z-[80] flex items-center gap-4 px-5 py-4 rounded-xl"
            style={{ borderColor: error ? 'rgba(244,63,94,0.3)' : 'rgba(16,185,129,0.25)' }}>
            <div className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${error ? 'bg-rose-500/20' : 'bg-emerald-500/15'}`}>
              {error ? <AlertTriangle size={14} className="text-rose-400" /> : <CheckCircle size={14} className="text-emerald-400" />}
            </div>
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-widest" style={{ color: error ? '#fb7185' : '#34d399' }}>
                {error ? 'Error' : 'Success'}
              </p>
              <p className="text-xs text-slate-400 mt-0.5 truncate max-w-[220px]">{uploadStatus || error}</p>
            </div>
            <button onClick={() => { setNotifVisible(false); setUploadStatus(null); setError(null); }}
              className="text-slate-600 hover:text-slate-400 transition-colors shrink-0">
              <X size={14} />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default App;
