'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import {
    ArrowLeft, CheckCircle, XCircle, Loader2, ChevronRight,
    Download, Upload, ExternalLink, AlertCircle, Link2, RefreshCw,
} from 'lucide-react';

// ─── types ───────────────────────────────────────────────────────────────────
interface ERPBom { name: string; item: string; item_name: string; quantity: number; uom: string; is_active: number; creation: string; }
type ConnectStatus = 'idle' | 'loading' | 'success' | 'error';
type FetchStatus   = 'idle' | 'loading' | 'success' | 'error';

const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

// Demo credentials — pre-filled for presentation
const DEMO_URL    = process.env.NEXT_PUBLIC_ERP_URL    || 'https://erpnext-lgg-cso.m.frappe.cloud';
const DEMO_KEY    = process.env.NEXT_PUBLIC_ERP_KEY    || '9dc731c73b499ee';
const DEMO_SECRET = process.env.NEXT_PUBLIC_ERP_SECRET || 'c49727f5eb6efdf';

// ─── main page ───────────────────────────────────────────────────────────────
export default function IntegrationsPage() {
    /* ERPNext state */
    const [erpUrl,    setErpUrl]    = useState(DEMO_URL);
    const [erpKey,    setErpKey]    = useState(DEMO_KEY);
    const [erpSecret, setErpSecret] = useState(DEMO_SECRET);
    const [erpUser,   setErpUser]   = useState('');
    const [connStatus, setConnStatus] = useState<ConnectStatus>('idle');
    const [connMsg,    setConnMsg]    = useState('');

    /* BOM list state */
    const [boms,       setBoms]       = useState<ERPBom[]>([]);
    const [fetchStatus, setFetchStatus] = useState<FetchStatus>('idle');
    const [fetchMsg,    setFetchMsg]    = useState('');

    /* Import single BOM */
    const [importing, setImporting] = useState<string | null>(null);
    const [importedBom, setImportedBom] = useState<any>(null);
    const [importMsg, setImportMsg] = useState('');

    // ── connect ────────────────────────────────────────────────────────────
    const handleConnect = async () => {
        if (!erpUrl || !erpKey || !erpSecret) { setConnMsg('Please fill all fields.'); setConnStatus('error'); return; }
        setConnStatus('loading'); setConnMsg('');
        try {
            const res = await fetch(`${API}/api/erpnext/test`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ baseUrl: erpUrl, apiKey: erpKey, apiSecret: erpSecret }),
            });
            const data = await res.json();
            if (data.success) { setConnStatus('success'); setErpUser(data.user); setConnMsg(`Connected as ${data.user}`); }
            else              { setConnStatus('error');   setConnMsg(data.message || 'Connection failed'); }
        } catch {
            setConnStatus('error'); setConnMsg('Network error — is the backend running?');
        }
    };

    // ── fetch BOMs ─────────────────────────────────────────────────────────
    const handleFetchBoms = async () => {
        setFetchStatus('loading'); setBoms([]); setFetchMsg('');
        try {
            const params = new URLSearchParams({ baseUrl: erpUrl, apiKey: erpKey, apiSecret: erpSecret });
            const res  = await fetch(`${API}/api/erpnext/boms?${params}`);
            const data = await res.json();
            if (data.success) { setFetchStatus('success'); setBoms(data.boms); setFetchMsg(`${data.boms.length} BOMs found`); }
            else              { setFetchStatus('error');   setFetchMsg(data.message || 'Failed to fetch BOMs'); }
        } catch {
            setFetchStatus('error'); setFetchMsg('Network error');
        }
    };

    // ── import one BOM ─────────────────────────────────────────────────────
    const handleImport = async (bomName: string) => {
        setImporting(bomName); setImportedBom(null); setImportMsg('');
        try {
            const params = new URLSearchParams({ baseUrl: erpUrl, apiKey: erpKey, apiSecret: erpSecret });
            const res  = await fetch(`${API}/api/erpnext/bom/${encodeURIComponent(bomName)}?${params}`);
            const data = await res.json();
            if (data.success) { setImportedBom(data); setImportMsg(`Imported ${data.ebomRows?.length} parts from "${data.bomName}"`); }
            else              { setImportMsg(data.message || 'Import failed'); }
        } catch {
            setImportMsg('Network error during import');
        } finally { setImporting(null); }
    };

    const connected = connStatus === 'success';

    return (
        <div className="min-h-screen bg-[#F5F5F7]">
            {/* ── nav ── */}
            <nav className="sticky top-0 z-50 bg-white/80 backdrop-blur-xl border-b border-slate-200/60 px-6 py-4">
                <div className="container mx-auto flex items-center justify-between">
                    <div className="flex items-center gap-4">
                        <Link href="/" className="flex items-center gap-2 text-slate-500 hover:text-slate-900 transition-colors">
                            <ArrowLeft className="w-4 h-4" />
                            <span className="text-sm font-semibold">Back</span>
                        </Link>
                        <span className="text-slate-300">|</span>
                        <div className="flex items-center gap-2">
                            <Link2 className="w-4 h-4 text-teal-600" />
                            <span className="text-sm font-black text-[#1D1D1F] uppercase tracking-widest">Integrations</span>
                        </div>
                    </div>
                    <a href="https://docs.erpnext.com/docs/user/manual/en/manufacturing/bill-of-materials" target="_blank" rel="noreferrer"
                        className="flex items-center gap-1.5 text-xs font-bold text-teal-600 hover:text-teal-700 transition-colors">
                        ERPNext Docs <ExternalLink className="w-3 h-3" />
                    </a>
                </div>
            </nav>

            <div className="container mx-auto px-6 py-10 max-w-5xl space-y-8">

                {/* ── header ── */}
                <div>
                    <h1 className="text-4xl font-black text-[#1D1D1F] tracking-tighter">ERP Integrations</h1>
                    <p className="text-slate-500 font-medium mt-2">Connect BOMForge AI directly to your ERP system — import eBOMs and push back converted mBOMs without touching a file.</p>
                </div>

                {/* ── integration cards row ── */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {[
                        { name: 'ERPNext', logo: '🟢', desc: 'Open source · Free API', status: 'available', color: 'teal' },
                        { name: 'Odoo',    logo: '🟣', desc: 'Community Edition · XML-RPC', status: 'coming', color: 'purple' },
                        { name: 'Tally',   logo: '🔵', desc: 'TallyPrime · XML export', status: 'coming', color: 'blue' },
                    ].map(card => (
                        <div key={card.name}
                            className={`bg-white rounded-[20px] p-5 border mac-shadow flex items-center justify-between
                                ${card.status === 'available' ? 'border-teal-200 ring-1 ring-teal-100' : 'border-slate-100 opacity-60'}`}>
                            <div className="flex items-center gap-3">
                                <span className="text-2xl">{card.logo}</span>
                                <div>
                                    <p className="font-black text-[#1D1D1F] text-sm">{card.name}</p>
                                    <p className="text-[11px] text-slate-400 font-semibold">{card.desc}</p>
                                </div>
                            </div>
                            {card.status === 'available'
                                ? <span className="text-[10px] font-black text-teal-600 bg-teal-50 px-2.5 py-1 rounded-full uppercase tracking-widest">Live</span>
                                : <span className="text-[10px] font-black text-slate-400 bg-slate-50 px-2.5 py-1 rounded-full uppercase tracking-widest">Soon</span>
                            }
                        </div>
                    ))}
                </div>

                {/* ── ERPNext setup ── */}
                <div className="bg-white rounded-[28px] border border-slate-100 mac-shadow overflow-hidden">
                    {/* header bar */}
                    <div className="px-8 py-5 border-b border-slate-100 flex items-center justify-between">
                        <div className="flex items-center gap-3">
                            <span className="text-xl">🟢</span>
                            <div>
                                <p className="font-black text-[#1D1D1F]">ERPNext / Frappe</p>
                                <p className="text-xs text-slate-400 font-semibold">Free · Open Source · No API cost</p>
                            </div>
                        </div>
                        {connected && (
                            <div className="flex items-center gap-2 text-teal-600 bg-teal-50 px-3 py-1.5 rounded-full">
                                <CheckCircle className="w-3.5 h-3.5" />
                                <span className="text-[11px] font-black uppercase tracking-widest">Connected — {erpUser}</span>
                            </div>
                        )}
                    </div>

                    <div className="p-8 space-y-6">
                        {/* how to get key info box */}
                        <div className="bg-amber-50 border border-amber-200 rounded-[16px] p-4 flex gap-3">
                            <AlertCircle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                            <div className="text-sm text-amber-800 space-y-1">
                                <p className="font-bold">How to get your ERPNext API Key</p>
                                <ol className="font-medium space-y-0.5 list-decimal list-inside text-xs">
                                    <li>Log in to ERPNext → click your avatar (top right)</li>
                                    <li>Go to <strong>My Profile</strong> → <strong>API Access</strong> tab</li>
                                    <li>Click <strong>Generate Keys</strong> — copy both API Key and API Secret</li>
                                    <li>No payment. No approval. Works instantly.</li>
                                </ol>
                                <p className="text-xs font-medium mt-1">
                                    No ERPNext? Get a free instance at{' '}
                                    <a href="https://frappe.cloud" target="_blank" rel="noreferrer" className="underline font-bold">frappe.cloud</a>
                                </p>
                            </div>
                        </div>

                        {/* credentials form */}
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            {[
                                { label: 'ERPNext URL', placeholder: 'https://yoursite.frappe.cloud', value: erpUrl, set: setErpUrl, type: 'url' },
                                { label: 'API Key',     placeholder: 'Paste your API Key',           value: erpKey, set: setErpKey, type: 'text' },
                                { label: 'API Secret',  placeholder: 'Paste your API Secret',        value: erpSecret, set: setErpSecret, type: 'password' },
                            ].map(field => (
                                <div key={field.label}>
                                    <label className="block text-xs font-black text-slate-500 uppercase tracking-widest mb-1.5">{field.label}</label>
                                    <input
                                        type={field.type}
                                        value={field.value}
                                        onChange={e => field.set(e.target.value)}
                                        placeholder={field.placeholder}
                                        className="w-full px-4 py-3 rounded-[12px] border border-slate-200 text-sm font-medium text-[#1D1D1F] placeholder:text-slate-300 focus:outline-none focus:ring-2 focus:ring-teal-400 focus:border-transparent transition-all"
                                    />
                                </div>
                            ))}
                        </div>

                        {/* connect button + status */}
                        <div className="flex items-center gap-4">
                            <button
                                onClick={handleConnect}
                                disabled={connStatus === 'loading'}
                                className="flex items-center gap-2 px-6 py-3 rounded-full bg-teal-600 hover:bg-teal-500 disabled:opacity-50 text-white font-black text-sm transition-colors"
                            >
                                {connStatus === 'loading'
                                    ? <><Loader2 className="w-4 h-4 animate-spin" /> Connecting…</>
                                    : connected
                                        ? <><RefreshCw className="w-4 h-4" /> Reconnect</>
                                        : <><Link2 className="w-4 h-4" /> Test Connection</>
                                }
                            </button>
                            {connMsg && (
                                <motion.div initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }}
                                    className={`flex items-center gap-2 text-sm font-bold
                                        ${connStatus === 'success' ? 'text-teal-600' : 'text-red-500'}`}>
                                    {connStatus === 'success'
                                        ? <CheckCircle className="w-4 h-4" />
                                        : <XCircle className="w-4 h-4" />
                                    }
                                    {connMsg}
                                </motion.div>
                            )}
                        </div>
                    </div>
                </div>

                {/* ── BOM list (only visible after connect) ── */}
                <AnimatePresence>
                {connected && (
                    <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 16 }}
                        className="bg-white rounded-[28px] border border-slate-100 mac-shadow overflow-hidden">

                        <div className="px-8 py-5 border-b border-slate-100 flex items-center justify-between">
                            <div>
                                <p className="font-black text-[#1D1D1F]">Bills of Materials in ERPNext</p>
                                <p className="text-xs text-slate-400 font-semibold mt-0.5">Import an eBOM to convert it, or push a converted mBOM back</p>
                            </div>
                            <button
                                onClick={handleFetchBoms}
                                disabled={fetchStatus === 'loading'}
                                className="flex items-center gap-2 px-5 py-2.5 rounded-full bg-slate-900 hover:bg-slate-700 disabled:opacity-50 text-white font-black text-xs transition-colors"
                            >
                                {fetchStatus === 'loading'
                                    ? <><Loader2 className="w-3.5 h-3.5 animate-spin" /> Fetching…</>
                                    : <><Download className="w-3.5 h-3.5" /> Fetch BOMs</>
                                }
                            </button>
                        </div>

                        {fetchMsg && (
                            <div className={`px-8 py-3 text-xs font-bold border-b border-slate-100
                                ${fetchStatus === 'error' ? 'bg-red-50 text-red-600' : 'bg-teal-50 text-teal-700'}`}>
                                {fetchMsg}
                            </div>
                        )}

                        {boms.length > 0 ? (
                            <div className="divide-y divide-slate-50">
                                {boms.map(bom => (
                                    <div key={bom.name} className="px-8 py-4 flex items-center justify-between hover:bg-slate-50 transition-colors group">
                                        <div className="flex items-center gap-4">
                                            <div className={`w-2 h-2 rounded-full shrink-0 ${bom.is_active ? 'bg-teal-400' : 'bg-slate-300'}`} />
                                            <div>
                                                <p className="font-black text-[#1D1D1F] text-sm">{bom.item_name || bom.item}</p>
                                                <p className="text-xs text-slate-400 font-semibold">{bom.name} · Qty {bom.quantity} {bom.uom}</p>
                                            </div>
                                        </div>
                                        <button
                                            onClick={() => handleImport(bom.name)}
                                            disabled={importing === bom.name}
                                            className="flex items-center gap-1.5 px-4 py-2 rounded-full border border-teal-200 text-teal-600 hover:bg-teal-600 hover:text-white hover:border-teal-600 font-black text-xs transition-all disabled:opacity-50"
                                        >
                                            {importing === bom.name
                                                ? <><Loader2 className="w-3 h-3 animate-spin" /> Importing…</>
                                                : <><Upload className="w-3 h-3" /> Import eBOM</>
                                            }
                                        </button>
                                    </div>
                                ))}
                            </div>
                        ) : fetchStatus === 'success' ? (
                            <div className="px-8 py-12 text-center text-slate-400 font-semibold text-sm">No BOMs found in this ERPNext instance.</div>
                        ) : fetchStatus !== 'loading' ? (
                            <div className="px-8 py-12 text-center text-slate-300 font-semibold text-sm">Click "Fetch BOMs" to load your BOM list</div>
                        ) : null}
                    </motion.div>
                )}
                </AnimatePresence>

                {/* ── imported BOM preview ── */}
                <AnimatePresence>
                {importedBom && (
                    <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                        className="bg-white rounded-[28px] border border-teal-200 ring-1 ring-teal-100 mac-shadow overflow-hidden">

                        <div className="px-8 py-5 border-b border-teal-100 bg-teal-50 flex items-center justify-between">
                            <div className="flex items-center gap-3">
                                <CheckCircle className="w-5 h-5 text-teal-600" />
                                <div>
                                    <p className="font-black text-teal-800">eBOM Imported — Ready to Convert</p>
                                    <p className="text-xs text-teal-600 font-semibold">{importMsg}</p>
                                </div>
                            </div>
                            <Link
                                href="/upload"
                                className="flex items-center gap-2 px-5 py-2.5 rounded-full bg-teal-600 hover:bg-teal-500 text-white font-black text-xs transition-colors"
                            >
                                Convert to mBOM <ChevronRight className="w-3.5 h-3.5" />
                            </Link>
                        </div>

                        {/* part table preview */}
                        <div className="overflow-x-auto">
                            <table className="w-full text-sm">
                                <thead className="bg-slate-50 border-b border-slate-100">
                                    <tr>
                                        {['#','Part Number','Description','Qty','Unit','Drawing Ref'].map(h => (
                                            <th key={h} className="px-5 py-3 text-left text-[10px] font-black text-slate-500 uppercase tracking-widest whitespace-nowrap">{h}</th>
                                        ))}
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-50">
                                    {(importedBom.ebomRows || []).slice(0, 10).map((row: any) => (
                                        <tr key={row.sno} className="hover:bg-slate-50 transition-colors">
                                            <td className="px-5 py-3 text-slate-400 font-semibold text-xs">{row.sno}</td>
                                            <td className="px-5 py-3 font-bold text-[#1D1D1F] whitespace-nowrap">{row.partNumber}</td>
                                            <td className="px-5 py-3 text-slate-600 font-medium max-w-xs truncate">{row.description}</td>
                                            <td className="px-5 py-3 font-bold text-[#1D1D1F]">{row.quantity}</td>
                                            <td className="px-5 py-3 text-slate-400 font-semibold">{row.unit}</td>
                                            <td className="px-5 py-3 text-slate-400 font-mono text-xs">{row.drawingRef}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                            {(importedBom.ebomRows?.length || 0) > 10 && (
                                <p className="px-5 py-3 text-xs text-slate-400 font-semibold border-t border-slate-50">
                                    …and {importedBom.ebomRows.length - 10} more parts. Click "Convert to mBOM" to process all.
                                </p>
                            )}
                        </div>
                    </motion.div>
                )}
                </AnimatePresence>

                {/* ── coming soon cards ── */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {[
                        {
                            name: 'Odoo Community',
                            logo: '🟣',
                            desc: 'Connect to Odoo via XML-RPC. Import Manufacturing BOMs (mrp.bom) and push back converted mBOMs. Free for Community Edition.',
                            bullets: ['XML-RPC API — no extra cost', 'mrp.bom model support', 'Works with Odoo 14, 15, 16, 17'],
                        },
                        {
                            name: 'Tally / TallyPrime',
                            logo: '🔵',
                            desc: 'Exchange BOMs via Tally XML format — the most widely used accounting+ERP for Indian SMEs. No API key required.',
                            bullets: ['Native Tally XML format', 'Works with TallyPrime 3+', 'One-click export/import'],
                        },
                    ].map(card => (
                        <div key={card.name} className="bg-white rounded-[24px] border border-slate-100 mac-shadow p-7 opacity-70">
                            <div className="flex items-center gap-3 mb-4">
                                <span className="text-2xl">{card.logo}</span>
                                <div>
                                    <div className="flex items-center gap-2">
                                        <p className="font-black text-[#1D1D1F]">{card.name}</p>
                                        <span className="text-[10px] font-black text-slate-400 bg-slate-100 px-2 py-0.5 rounded-full uppercase tracking-widest">Coming Soon</span>
                                    </div>
                                </div>
                            </div>
                            <p className="text-sm text-slate-500 font-medium leading-relaxed mb-4">{card.desc}</p>
                            <ul className="space-y-1.5">
                                {card.bullets.map(b => (
                                    <li key={b} className="flex items-center gap-2 text-xs text-slate-400 font-semibold">
                                        <div className="w-1 h-1 rounded-full bg-slate-300" />
                                        {b}
                                    </li>
                                ))}
                            </ul>
                        </div>
                    ))}
                </div>

                {/* ── SAP enterprise note ── */}
                <div className="bg-[#1D1D1F] rounded-[24px] p-8 flex flex-col md:flex-row items-start gap-6">
                    <div className="flex-1">
                        <p className="text-white font-black text-lg tracking-tight">SAP S/4HANA & Oracle Cloud</p>
                        <p className="text-slate-400 font-medium text-sm mt-2 leading-relaxed">
                            Enterprise ERP integrations via SAP OData APIs and Oracle REST SCM APIs. 
                            Requires a licensed SAP/Oracle system. Available in the BOMForge AI Enterprise tier.
                            Contact us to discuss a pilot with your existing ERP environment.
                        </p>
                    </div>
                    <div className="shrink-0 flex flex-col gap-2">
                        <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Supported protocols</span>
                        {['SAP OData v4 (BOM API)', 'SAP RFC / BAPI', 'Oracle SCM REST API', 'IDoc file exchange'].map(p => (
                            <div key={p} className="flex items-center gap-2 text-xs text-slate-300 font-semibold">
                                <div className="w-1 h-1 rounded-full bg-slate-600" />{p}
                            </div>
                        ))}
                    </div>
                </div>

            </div>
        </div>
    );
}
