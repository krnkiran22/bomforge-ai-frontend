'use client';

import React, { useState, useMemo } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import { MapPin, Factory, Database, ArrowLeft, ChevronRight, Search, X, Layers, Globe } from 'lucide-react';
import type { Factory as FactoryType } from '@/components/FactoryMap';
import BOMDustGlobe from '@/components/BOMDustGlobe';
import type { GlobeConfig } from '@/components/BOMDustGlobe';

// Dynamically import the map to avoid SSR issues (Leaflet needs window)
const FactoryMap = dynamic(() => import('@/components/FactoryMap'), {
    ssr: false,
    loading: () => (
        <div className="w-full h-full flex items-center justify-center bg-slate-50 rounded-[28px]">
            <div className="text-center space-y-3">
                <div className="w-10 h-10 border-2 border-teal-500 border-t-transparent rounded-full animate-spin mx-auto" />
                <p className="text-sm font-bold text-slate-400 uppercase tracking-widest">Loading Map</p>
            </div>
        </div>
    ),
});

// ─── Factory Dataset ──────────────────────────────────────────────────────────
const FACTORIES: FactoryType[] = [
    {
        id: 'f1',
        name: 'Trident Group — Sheeting Division',
        location: 'Budhni, Sehore District, Madhya Pradesh',
        state: 'Madhya Pradesh',
        industry: 'Home Textiles',
        coordinates: [22.72, 77.47],
        ebomPairs: 847,
        partTypes: [
            'Yarn Construction BOM (warp/weft count, crimp %, blend)',
            'Process BOM — Weaving (reed plan, picks/inch, loom settings)',
            'Wet Processing BOM (scouring, bleaching, reactive dye recipe)',
            'Finishing BOM (softener padding, calendering & stentering spec)',
        ],
        visitDate: 'March 2024',
        status: 'completed',
        description: 'One of India\'s largest integrated home textile manufacturers spanning 800+ acres. The Budhni facility hosts the world\'s largest terry towel plant and a major sheeting line. We collected eBOM→mBOM pairs mapping yarn specifications through weaving, dyeing, and finishing work centres — ideal ground-truth data for multi-level textile BOMs.',
    },
    {
        id: 'f2',
        name: 'Rockman Industries Ltd',
        location: 'A-7, Focal Point Phase V, Ludhiana, Punjab',
        state: 'Punjab',
        industry: 'Automotive',
        coordinates: [30.89, 75.84],
        ebomPairs: 623,
        partTypes: [
            'Component Engineering BOM (Al alloy grade, wall thickness, tolerances)',
            'Process BOM — HPDC (die casting parameters, shot weight, cycle time)',
            'Machining BOM (CNC operation sequence, tooling references)',
            'Assembly BOM (torque specs, sub-assembly sequence, surface finish class)',
        ],
        visitDate: 'January 2024',
        status: 'completed',
        description: 'A flagship Hero Group company with 9 plants and 240,000 MT/year aluminium processing capacity. Supplies components to Hero MotoCorp, TVS, Honda, Hyundai, Kia, and Tata. The eBOM→mBOM conversion here covers HPDC casting → machining → painting → assembly — a textbook multi-stage automotive manufacturing BOM.',
    },
    {
        id: 'f3',
        name: 'GVL Electro Controls Pvt Ltd',
        location: 'Plot 313, Sector 10, Bhosari MIDC, Pune, Maharashtra',
        state: 'Maharashtra',
        industry: 'Electrical / Electronics',
        coordinates: [18.64, 73.84],
        ebomPairs: 312,
        partTypes: [
            'Schematic BOM (bus bar ratings, cable cross-sections, switchgear selections)',
            'Panel Assembly BOM (DIN rail layout, wiring duct routing, ferrule schedule)',
            'MCC/PCC BOM (motor starters, protection relays, CT/PT specs, metering)',
            'FAT Verification BOM (test points, insulation resistance, acceptance criteria)',
        ],
        visitDate: 'April 2024',
        status: 'completed',
        description: 'ISO 9001-2015 certified electrical panel manufacturer with 36+ years of excellence at Bhosari MIDC, Pune\'s premier industrial corridor. Specialises in high-voltage switchgear and automation panels. eBOM (component list per schematic) → mBOM (wiring, bus-bar cutting, panel assembly, FAT testing) pairs were rich in multi-level component nesting.',
    },
    {
        id: 'f4',
        name: 'JSG Innotech Pvt Ltd',
        location: 'Plot 63, HSIIDC Estate, Kundli, Sonipat, Haryana',
        state: 'Haryana',
        industry: 'Automotive',
        coordinates: [28.87, 77.12],
        ebomPairs: 445,
        partTypes: [
            'Press Tool BOM (blank size, material grade IS2062/CR1, die tool reference)',
            'Trim Assembly BOM (fastener specs, adhesive type, chrome-plate callout)',
            'Wiring Harness BOM (wire gauge AWG, connector type, circuit reference)',
            'Surface Treatment BOM (paint coat sequence, DFT microns, adhesion test)',
        ],
        visitDate: 'February 2024',
        status: 'completed',
        description: 'IATF 16949 certified end-to-end automotive accessories manufacturer at Kundli\'s HSIIDC estate, one of North India\'s key auto-ancillary clusters. The facility handles SS stamping, chrome-on-plastic, injection moulding, and SMT electronics under one roof — providing multi-discipline eBOM→mBOM pairs across sheet metal and electrical sub-assemblies.',
    },
    {
        id: 'f5',
        name: 'Devgiri Exports',
        location: 'Industrial Area, Panipat, Haryana',
        state: 'Haryana',
        industry: 'Home Textiles',
        coordinates: [29.41, 76.96],
        ebomPairs: 378,
        partTypes: [
            'Pile Weave Construction BOM (pile height, backing yarn, tufting gauge)',
            'Yarn BOM (fibre type, count, twist, blend ratio per rug construction)',
            'Wet Processing BOM (batch dye recipe, chemical auxiliaries, colour standard)',
            'Packing BOM (carton strength, polybag spec, hang tag, care label)',
        ],
        visitDate: 'October 2023',
        status: 'completed',
        description: 'Founded in 1986, Devgiri Exports is among India\'s largest rug and home textile companies with ₹500 Cr+ annual turnover and vertically integrated yarn-spinning and fibre-extrusion. Based in Panipat — India\'s "City of Weavers" — the factory provided extensive eBOM→mBOM conversion pairs covering yarn construction through loom programming, dyeing, hand-finishing, and export packing.',
    },
    {
        id: 'f6',
        name: 'Reve Pharma',
        location: 'Plot 78, STICE, Musalgaon Industrial Area, Sinnar, Nashik, Maharashtra',
        state: 'Maharashtra',
        industry: 'Pharmaceutical (Ayurvedic)',
        coordinates: [19.84, 74.00],
        ebomPairs: 234,
        partTypes: [
            'Formulation BOM (active herbal ingredient qty & excipient per batch in kg)',
            'Manufacturing Process BOM (granulation, drying, blending, compression stages)',
            'Primary Packaging BOM (blister foil spec, strip-pack dimensions, cap torque)',
            'Secondary Packaging BOM (carton print spec, package insert fold, shipper config)',
        ],
        visitDate: 'December 2023',
        status: 'completed',
        description: 'Reve Pharma (est. 2007) is an FDA GMP & Kenya PPB certified Ayurvedic third-party manufacturer exporting to 15+ countries. Recognised by India\'s National Medicinal Plants Board. Formulation eBOMs (active ingredients, excipients, concentrations) were mapped to mBOMs covering granulation, drying, compression, coating, and blister-packaging work centres — a precise pharmaceutical BOM conversion use case.',
    },
    {
        id: 'f7',
        name: 'Aurumine Naturals Ltd',
        location: 'Musalgaon, Nashik, Maharashtra',
        state: 'Maharashtra',
        industry: 'Personal Care / FMCG',
        coordinates: [19.87, 73.99],
        ebomPairs: 198,
        partTypes: [
            'Formulation BOM (INCI ingredient list, % w/w concentration per SKU)',
            'Batch Manufacturing BOM (vessel sequence, mixing speed, temperature, hold time)',
            'Primary Packaging BOM (bottle/tube spec, cap type, fill volume, seal liner)',
            'Labelling & Carton BOM (label print spec, barcode standard, shelf-life marking)',
        ],
        visitDate: 'November 2023',
        status: 'completed',
        description: 'Women-led GMP + ISO 22716 + FDA certified contract manufacturer of nature-based cosmetic and personal care products. One of India\'s top manufacturers in the organic personal care segment. eBOM→mBOM pairs here covered ingredient procurement specs (organic sourcing, COAs) through mixing, homogenisation, filling, and labelling operations — capturing FMCG formulation BOM complexity.',
    },
    {
        id: 'f8',
        name: 'Singla Metal Industry',
        location: 'Focal Point Industrial Area, Patiala, Punjab',
        state: 'Punjab',
        industry: 'Metal / Engineering',
        coordinates: [30.33, 76.42],
        ebomPairs: 156,
        partTypes: [
            'Raw Material BOM (section profile, IS grade, cut length, weight per part)',
            'Machining BOM (turning, milling, drilling operation sequence; tool references)',
            'Welding BOM (joint type, electrode IS814 spec, preheat temp, weld symbol)',
            'Inspection BOM (dimensional check plan, surface roughness Ra, hardness test)',
        ],
        visitDate: 'May 2024',
        status: 'completed',
        description: 'Precision metal fabrication and machining unit in Patiala\'s Focal Point industrial cluster. Manufactures engineered components for agricultural machinery, structural assemblies, and OEM clients. The eBOM (raw stock + drawing dimensions) → mBOM (turning, milling, grinding, surface treatment, inspection) conversion pairs were highly granular — valuable for heavy engineering BOM training.',
    },
    {
        id: 'f9',
        name: 'Kumar Pumps & Motors',
        location: 'Daba Gardens, Visakhapatnam, Andhra Pradesh',
        state: 'Andhra Pradesh',
        industry: 'Metal / Engineering',
        coordinates: [17.72, 83.30],
        ebomPairs: 189,
        partTypes: [
            'Pattern & Foundry BOM (alloy charge composition %, pattern reference)',
            'Machining BOM (impeller/casing CNC ops, surface finish Ra, tolerance class)',
            'Assembly BOM (bearing fit H7/p6, mechanical seal spec, impeller clearance)',
            'Hydrostatic Test BOM (test pressure bar, hold duration, leak acceptance)',
        ],
        visitDate: 'June 2024',
        status: 'completed',
        description: 'Pioneer industrial pump and motor manufacturer with 4+ decades of experience and ISO 9001:2015 certification — the only AP-based manufacturer delivering pump quality comparable to Coimbatore and Ahmedabad. Uses German automated foundry technology with CNC/VMC/HMC machining. The pump assembly eBOM (impeller, shaft, casing, seals, motor) → mBOM (foundry, machining, balancing, winding, assembly, hydrostatic testing) was one of our most complete engineering datasets.',
    },
    {
        id: 'f10',
        name: 'Bhavya Fashions',
        location: 'Varachha Industrial Zone, Surat, Gujarat',
        state: 'Gujarat',
        industry: 'Textile / Garments',
        coordinates: [21.23, 72.87],
        ebomPairs: 267,
        partTypes: [
            'Style BOM (fabric quality, colour, GSM, quantity per size ratio)',
            'Trim Card BOM (button/zipper spec, thread colour & count, label & tag per dozen)',
            'Cut Plan BOM (marker efficiency %, lay length, fabric consumption per style)',
            'Packing BOM (polybag size, hanger type, barcode label, size sticker spec)',
        ],
        visitDate: 'August 2023',
        status: 'completed',
        description: 'Surat-based garment manufacturer in the heart of India\'s synthetic textile capital. Produces ladies garments, sarees, lehenga choli, and kurtis across multiple seasonal collections. Each style has a distinct eBOM (grey fabric, colour, trims, embellishments) mapped to an mBOM covering cutting, stitching, embroidery, finishing, and packing — a high-frequency BOM conversion use case ideal for fast-fashion production planning.',
    },
    {
        id: 'f11',
        name: 'Max Inc (Knitwear Division)',
        location: 'Tiruppur, Tamil Nadu',
        state: 'Tamil Nadu',
        industry: 'Textile / Garments',
        coordinates: [11.11, 77.34],
        ebomPairs: 321,
        partTypes: [
            'Knit Structure BOM (stitch type, yarn count, GSM, finished width)',
            'Dye Recipe BOM (reactive/disperse dye formula, aux chemicals, liquor ratio)',
            'Garment Trim BOM (elastic spec, rib attachment, woven care label, printed label)',
            'Export Packing BOM (carton assortment, inner poly spec, measurement sticker)',
        ],
        visitDate: 'July 2023',
        status: 'completed',
        description: 'Founded in 1998 and export-oriented since day one, Max Inc operates in Tiruppur — India\'s knitwear capital supplying the USA, Canada, Germany, and UK. Annual capacity exceeds 3.6 million pieces across fleece, jersey, and polyester garments. In-house yarn knitting, dyeing, finishing, sewing, printing, and embroidery enables end-to-end vertical BOMs — from yarn-lot eBOM to per-operation mBOM covering dyehouse, sewing floor, and packing lines.',
    },
    {
        id: 'f12',
        name: 'GIE Jewels Pvt Ltd',
        location: 'F-33, SEZ Phase-II, RIICO Industrial Area, Sitapura, Jaipur, Rajasthan',
        state: 'Rajasthan',
        industry: 'Jewellery / Gems',
        coordinates: [26.79, 75.87],
        ebomPairs: 143,
        partTypes: [
            'Design BOM (metal spec: karat, alloy grade, pennyweight per finished piece)',
            'Stone Specification BOM (stone type, carat weight, cut, colour & clarity per setting)',
            'Manufacturing Process BOM (wax injection → casting → filing → polishing → rhodium-plating)',
            'Findings BOM (clasp type, jump ring gauge, ear wire spec, chain style & length)',
        ],
        visitDate: 'September 2023',
        status: 'completed',
        description: 'RJC (Responsible Jewellery Council), Sedex, and SA-8000 certified fine jewellery manufacturer at Jaipur\'s Sitapura SEZ — India\'s premier gems and jewellery export zone. In-house lapidary with 100+ years of gemstone heritage. Sourcing offices in Bangkok and Hong Kong. Each jewellery eBOM (CAD design, metal karatage, stone specifications) maps to an mBOM across wax-casting, polishing, stone-setting, rhodium-plating, and QC — a highly specialised BOM conversion domain.',
    },
    {
        id: 'f13',
        name: 'Shree Ekvira',
        location: 'Ambad MIDC, Nashik, Maharashtra',
        state: 'Maharashtra',
        industry: 'Plastics / Coatings',
        coordinates: [19.99, 73.79],
        ebomPairs: 112,
        partTypes: [
            'Material BOM (polymer grade PP/ABS/HDPE, MFI, filler %, regrind limit)',
            'Moulding Process BOM (mould ref, barrel temp profile, injection speed, cycle time)',
            'Assembly BOM (snap-fit spec, sub-component sequence, adhesive grade)',
            'Quality BOM (wall thickness check, sink & warp criteria, colour tolerance ΔE)',
        ],
        visitDate: 'March 2024',
        status: 'completed',
        description: 'Precision plastics manufacturer in Nashik\'s Ambad MIDC industrial estate — a hub for auto-ancillary and engineering plastics. Specialises in injection moulded components supplying to automotive OEMs and white goods manufacturers. The eBOM (resin grade, colour, additives, mould tool reference) → mBOM (moulding machine, cycle parameters, trimming, assembly, inspection) pairs provided strong examples of process-intensive plastic component BOMs.',
    },
    {
        id: 'f14',
        name: 'DHUNLAXMI Textiles',
        location: 'Dombivli MIDC, Thane District, Maharashtra',
        state: 'Maharashtra',
        industry: 'Home Textiles',
        coordinates: [19.22, 73.09],
        ebomPairs: 203,
        partTypes: [
            'Yarn BOM (warp/weft count, blend ratio cotton/poly %, sizing recipe)',
            'Loom Setting BOM (reed plan, heald draft, cam profile, take-up motion)',
            'Wet Processing BOM (scouring, bleaching, reactive dyeing recipe, fixation)',
            'Finishing BOM (softener padding recipe, stenter width, calendering temp)',
        ],
        visitDate: 'January 2024',
        status: 'completed',
        description: 'Home textiles manufacturer based in Dombivli MIDC, one of Maharashtra\'s oldest and most active industrial corridors. Produces grey fabric, processed textiles, and finished home linen for domestic and export markets. The eBOM captures yarn count, weave structure, and reed plan; the mBOM maps this through warping, sizing, weaving, grey inspection, dyeing, finishing, and calendering — a full woven textile BOM conversion chain.',
    },
    {
        id: 'f15',
        name: 'VISHWAS SK Steels',
        location: 'Peenya Industrial Area, Bengaluru, Karnataka',
        state: 'Karnataka',
        industry: 'Metal / Engineering',
        coordinates: [13.03, 77.52],
        ebomPairs: 178,
        partTypes: [
            'Material Takeoff BOM (section type I-beam/channel/angle, IS grade, cut length)',
            'Fabrication BOM (weld joint detail butt/fillet, electrode IS code, weld size)',
            'Surface Treatment BOM (shot-blasting grade Sa 2.5, primer & topcoat DFT)',
            'Structural Assembly BOM (bolted connection torque, weld sequence, camber spec)',
        ],
        visitDate: 'February 2024',
        status: 'completed',
        description: 'Steel fabrication and structural engineering unit in Peenya, Bengaluru\'s largest industrial area and a key hub for precision engineering in South India. Manufactures structural assemblies, machine frames, and fabricated components for industrial and infrastructure clients. eBOM→mBOM pairs cover raw material scheduling (section sizes, grades) through cutting, bending, welding, grinding, surface treatment, and dimensional inspection — providing solid heavy engineering training data.',
    },
];

// ─── BOM Globe Configs (industry → colour + representative BOM type labels) ───
const GLOBE_CONFIGS: GlobeConfig[] = [
    {
        industry: 'Home Textiles',
        pairs: 1428,
        color: '#0d9488',
        glow: '#5eead4',
        bomTypes: ['Yarn Construction BOM', 'Weaving Process BOM', 'Wet Processing BOM', 'Finishing BOM'],
    },
    {
        industry: 'Automotive',
        pairs: 1068,
        color: '#3b82f6',
        glow: '#93c5fd',
        bomTypes: ['Component Engineering BOM', 'Press Tool BOM', 'Machining BOM', 'Assembly BOM'],
    },
    {
        industry: 'Textile / Garments',
        pairs: 588,
        color: '#10b981',
        glow: '#6ee7b7',
        bomTypes: ['Style BOM', 'Trim Card BOM', 'Cut Plan BOM', 'Dye Recipe BOM'],
    },
    {
        industry: 'Metal / Engineering',
        pairs: 523,
        color: '#64748b',
        glow: '#94a3b8',
        bomTypes: ['Raw Material BOM', 'Machining BOM', 'Fabrication / Welding BOM', 'Inspection BOM'],
    },
    {
        industry: 'Electrical / Electronics',
        pairs: 312,
        color: '#f59e0b',
        glow: '#fcd34d',
        bomTypes: ['Schematic BOM', 'Panel Assembly BOM', 'MCC / PCC BOM', 'FAT Verification BOM'],
    },
    {
        industry: 'Pharmaceutical',
        pairs: 234,
        color: '#8b5cf6',
        glow: '#c4b5fd',
        bomTypes: ['Formulation BOM', 'Manufacturing Process BOM', 'Primary Packaging BOM', 'Secondary Packaging BOM'],
    },
    {
        industry: 'Personal Care / FMCG',
        pairs: 198,
        color: '#ec4899',
        glow: '#f9a8d4',
        bomTypes: ['Formulation BOM', 'Batch Manufacturing BOM', 'Primary Packaging BOM', 'Labelling & Carton BOM'],
    },
    {
        industry: 'Jewellery / Gems',
        pairs: 143,
        color: '#eab308',
        glow: '#fde047',
        bomTypes: ['Design BOM', 'Stone Specification BOM', 'Manufacturing Process BOM', 'Findings BOM'],
    },
    {
        industry: 'Plastics / Coatings',
        pairs: 112,
        color: '#f97316',
        glow: '#fdba74',
        bomTypes: ['Material BOM', 'Moulding Process BOM', 'Assembly BOM', 'Quality BOM'],
    },
];

// ─── Stat Card ────────────────────────────────────────────────────────────────
function StatCard({ icon, label, value, sub }: {
    icon: React.ReactNode;
    label: string;
    value: string | number;
    sub?: string;
}) {
    return (
        <div className="bg-white rounded-[20px] p-5 mac-shadow border border-slate-100 space-y-2">
            <div className="flex items-center gap-2 text-teal-600">{icon}</div>
            <p className="text-2xl font-black text-[#1D1D1F] tracking-tight">{value}</p>
            <p className="text-xs font-black text-slate-500 uppercase tracking-widest">{label}</p>
            {sub && <p className="text-[11px] text-slate-400 font-semibold">{sub}</p>}
        </div>
    );
}

// ─── Factory List Item ────────────────────────────────────────────────────────
function FactoryListItem({ factory, isSelected, onClick }: {
    factory: FactoryType;
    isSelected: boolean;
    onClick: () => void;
}) {
    const statusColors: Record<FactoryType['status'], string> = {
        active: 'bg-teal-500',
        completed: 'bg-blue-500',
        processing: 'bg-amber-500',
    };
    const statusText: Record<FactoryType['status'], string> = {
        active: 'Active',
        completed: 'Collected',
        processing: 'Processing',
    };

    return (
        <motion.button
            layout
            onClick={onClick}
            className={`w-full text-left p-4 rounded-[16px] border transition-all duration-200 ${
                isSelected
                    ? 'bg-teal-50 border-teal-200 shadow-sm'
                    : 'bg-white border-slate-100 hover:border-teal-200 hover:bg-slate-50'
            }`}
        >
            <div className="flex items-start gap-3">
                <div className={`mt-1 w-2 h-2 rounded-full shrink-0 ${statusColors[factory.status]}`} />
                <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                        <p className="text-sm font-black text-[#1D1D1F] truncate">{factory.name}</p>
                        <ChevronRight className={`w-3.5 h-3.5 shrink-0 transition-colors ${isSelected ? 'text-teal-600' : 'text-slate-300'}`} />
                    </div>
                    <p className="text-xs text-slate-400 font-semibold mt-0.5 truncate">{factory.location}</p>
                    <div className="flex items-center gap-3 mt-2">
                        <span className="text-xs font-black text-teal-600">{factory.ebomPairs} pairs</span>
                        <span className={`text-[10px] font-black px-2 py-0.5 rounded-full text-white ${statusColors[factory.status]}`}>
                            {statusText[factory.status]}
                        </span>
                    </div>
                </div>
            </div>
        </motion.button>
    );
}

// ─── Detail Panel ─────────────────────────────────────────────────────────────
function DetailPanel({ factory, onClose }: { factory: FactoryType; onClose: () => void }) {
    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            className="bg-white rounded-[24px] border border-teal-100 p-5 mac-shadow space-y-4"
        >
            <div className="flex items-start justify-between gap-2">
                <div>
                    <h3 className="font-black text-[#1D1D1F] leading-tight">{factory.name}</h3>
                    <p className="text-xs text-slate-500 font-semibold mt-0.5">{factory.location}</p>
                </div>
                <button onClick={onClose} className="p-1.5 rounded-full hover:bg-slate-100 transition-colors shrink-0">
                    <X className="w-3.5 h-3.5 text-slate-400" />
                </button>
            </div>
            <p className="text-xs text-slate-500 leading-relaxed font-medium">{factory.description}</p>
            <div className="grid grid-cols-2 gap-3">
                <div className="bg-slate-50 rounded-[12px] p-3">
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">eBOM Pairs</p>
                    <p className="text-xl font-black text-teal-600 mt-0.5">{factory.ebomPairs}</p>
                </div>
                <div className="bg-slate-50 rounded-[12px] p-3">
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Industry</p>
                    <p className="text-sm font-black text-slate-700 mt-0.5">{factory.industry}</p>
                </div>
            </div>
            <div>
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Part Types Collected</p>
                <div className="flex flex-wrap gap-1.5">
                    {factory.partTypes.map(pt => (
                        <span key={pt} className="px-2.5 py-1 bg-teal-50 text-teal-700 text-[11px] font-bold rounded-full border border-teal-100">
                            {pt}
                        </span>
                    ))}
                </div>
            </div>
            <div className="pt-2 border-t border-slate-100">
                <p className="text-[11px] text-slate-400 font-bold">Visit date: <span className="text-slate-600">{factory.visitDate}</span></p>
            </div>
        </motion.div>
    );
}

// ─── Page ─────────────────────────────────────────────────────────────────────
export default function MapsPage() {
    const [selectedId, setSelectedId] = useState<string | null>(null);
    const [search, setSearch] = useState('');

    const filtered = useMemo(() =>
        FACTORIES.filter(f =>
            f.name.toLowerCase().includes(search.toLowerCase()) ||
            f.location.toLowerCase().includes(search.toLowerCase()) ||
            f.industry.toLowerCase().includes(search.toLowerCase())
        ),
        [search]
    );

    const selectedFactory = FACTORIES.find(f => f.id === selectedId) ?? null;

    const totalPairs = FACTORIES.reduce((acc, f) => acc + f.ebomPairs, 0);
    const industries = [...new Set(FACTORIES.map(f => f.industry))];
    const allPartTypes = [...new Set(FACTORIES.flatMap(f => f.partTypes))];
    const states = [...new Set(FACTORIES.map(f => f.state))];

    // Globe switcher state
    const [activeGlobeIndustry, setActiveGlobeIndustry] = useState<string>(GLOBE_CONFIGS[0].industry);
    const activeGlobe = GLOBE_CONFIGS.find(g => g.industry === activeGlobeIndustry) ?? GLOBE_CONFIGS[0];

    // BOMs per industry (sorted descending)
    const industryBreakdown = industries.map(ind => ({
        industry: ind,
        pairs: FACTORIES.filter(f => f.industry === ind).reduce((s, f) => s + f.ebomPairs, 0),
        count: FACTORIES.filter(f => f.industry === ind).length,
    })).sort((a, b) => b.pairs - a.pairs);
    const maxPairs = Math.max(...industryBreakdown.map(i => i.pairs));

    return (
        <div className="min-h-screen bg-[#FBFBFD] flex flex-col">
            {/* Nav */}
            <nav className="fixed w-full z-50 bg-white/70 backdrop-blur-xl border-b border-gray-200/50">
                <div className="container mx-auto px-6 h-18 flex items-center justify-between">
                    <Link href="/" className="flex items-center gap-3">
                        <img src="/logo.png" alt="BOMForge AI Logo" className="w-8 h-8 object-contain drop-shadow-sm" />
                        <span className="text-xl font-bold tracking-tight text-[#1D1D1F]">BOMForge <span className="text-teal-600">AI</span></span>
                    </Link>
                    <Link href="/" className="flex items-center gap-2 text-sm font-bold text-slate-500 hover:text-slate-900 transition-colors">
                        <ArrowLeft className="w-4 h-4" />
                        Back to Home
                    </Link>
                </div>
            </nav>

            {/* Header */}
            <div className="pt-28 pb-10 px-6">
                <div className="container mx-auto">
                    <motion.div
                        initial={{ opacity: 0, y: 16 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.6 }}
                        className="space-y-4"
                    >
                        <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-teal-50 text-teal-700 text-[11px] font-black uppercase tracking-[0.4em] border border-teal-100">
                            <MapPin className="w-3 h-3" />
                            Field Research Network
                        </span>
                        <h1 className="text-5xl md:text-6xl font-black text-[#1D1D1F] tracking-tighter leading-tight">
                            Data Collection <br />
                            <span className="text-teal-600">Across India</span>
                        </h1>
                        <p className="text-lg text-slate-500 font-medium max-w-2xl leading-relaxed">
                            Visited manufacturing facilities across the country to collect real-world eBOM → mBOM transformation pairs.
                            This field data powers our Small Language Model (SLM) for domain-specific BOM intelligence.
                        </p>
                    </motion.div>

                    {/* Stats Row */}
                    <motion.div
                        initial={{ opacity: 0, y: 16 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.6, delay: 0.15 }}
                        className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 mt-10"
                    >
                        <StatCard
                            icon={<Factory className="w-5 h-5" />}
                            label="Factories Visited"
                            value={FACTORIES.length}
                            sub="Across India"
                        />
                        <StatCard
                            icon={<Database className="w-5 h-5" />}
                            label="eBOM/mBOM Pairs"
                            value={totalPairs.toLocaleString()}
                            sub="Total training pairs"
                        />
                        <StatCard
                            icon={<Globe className="w-5 h-5" />}
                            label="States Covered"
                            value={states.length}
                            sub={states.slice(0, 2).join(', ') + '…'}
                        />
                        <StatCard
                            icon={<Layers className="w-5 h-5" />}
                            label="Industries"
                            value={industries.length}
                            sub="Diverse sectors"
                        />
                        <StatCard
                            icon={<MapPin className="w-5 h-5" />}
                            label="Part Categories"
                            value={allPartTypes.length}
                            sub="Unique part types"
                        />
                        <StatCard
                            icon={<ChevronRight className="w-5 h-5" />}
                            label="Avg Pairs / Factory"
                            value={Math.round(totalPairs / FACTORIES.length)}
                            sub="Per facility"
                        />
                    </motion.div>
                </div>
            </div>

            {/* Map + Sidebar */}
            <div className="flex-1 px-6 pb-12">
                <div className="container mx-auto">
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.6, delay: 0.25 }}
                        className="flex flex-col lg:flex-row gap-5 h-[600px]"
                    >
                        {/* Sidebar */}
                        <div className="w-full lg:w-80 shrink-0 flex flex-col gap-4 overflow-hidden">
                            {/* Search */}
                            <div className="relative">
                                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                                <input
                                    type="text"
                                    placeholder="Search factories…"
                                    value={search}
                                    onChange={e => setSearch(e.target.value)}
                                    className="w-full pl-10 pr-4 py-3 bg-white border border-slate-200 rounded-[14px] text-sm font-semibold text-slate-700 placeholder:text-slate-400 focus:outline-none focus:border-teal-400 focus:ring-2 focus:ring-teal-100 mac-shadow transition-all"
                                />
                            </div>

                            {/* Factory list */}
                            <div className="flex-1 overflow-y-auto space-y-2 pr-0.5 scrollbar-thin">
                                <AnimatePresence>
                                    {filtered.length === 0 ? (
                                        <div className="text-center py-10">
                                            <p className="text-sm font-bold text-slate-400">No factories found</p>
                                        </div>
                                    ) : (
                                        filtered.map(factory => (
                                            <FactoryListItem
                                                key={factory.id}
                                                factory={factory}
                                                isSelected={selectedId === factory.id}
                                                onClick={() => setSelectedId(prev => prev === factory.id ? null : factory.id)}
                                            />
                                        ))
                                    )}
                                </AnimatePresence>
                            </div>

                            {/* Detail panel */}
                            <AnimatePresence>
                                {selectedFactory && (
                                    <DetailPanel
                                        factory={selectedFactory}
                                        onClose={() => setSelectedId(null)}
                                    />
                                )}
                            </AnimatePresence>
                        </div>

                        {/* Map */}
                        <div className="flex-1 mac-shadow rounded-[28px] border border-slate-200 overflow-hidden relative">
                            <FactoryMap
                                factories={filtered}
                                selectedId={selectedId}
                                onSelect={id => setSelectedId(prev => prev === id ? null : id)}
                            />
                            {/* Legend */}
                            <div className="absolute bottom-4 right-4 z-1000 bg-white/90 backdrop-blur-sm rounded-[14px] px-4 py-3 mac-shadow border border-slate-100 space-y-1.5">
                                {[
                                    { color: 'bg-teal-500', label: 'Active collection' },
                                    { color: 'bg-blue-500', label: 'Data collected' },
                                    { color: 'bg-amber-500', label: 'Processing' },
                                ].map(({ color, label }) => (
                                    <div key={label} className="flex items-center gap-2">
                                        <span className={`w-2.5 h-2.5 rounded-full ${color}`} />
                                        <span className="text-[11px] font-bold text-slate-500">{label}</span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </motion.div>
                </div>
            </div>

            {/* Industry Breakdown + States */}
            <div className="px-6 pb-10">
                <div className="container mx-auto grid grid-cols-1 lg:grid-cols-2 gap-6">

                    {/* BOMs per Industry */}
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.6, delay: 0.35 }}
                        className="bg-white rounded-[28px] border border-slate-100 p-7 mac-shadow"
                    >
                        <div className="mb-6">
                            <p className="text-[11px] font-black text-teal-600 uppercase tracking-widest">Data Breakdown</p>
                            <h3 className="text-xl font-black text-[#1D1D1F] tracking-tight mt-1">eBOM/mBOM Pairs by Industry</h3>
                        </div>
                        <div className="space-y-4">
                            {industryBreakdown.map(({ industry, pairs, count }) => (
                                <div key={industry}>
                                    <div className="flex items-center justify-between mb-1.5">
                                        <span className="text-xs font-black text-slate-700">{industry}</span>
                                        <div className="flex items-center gap-3">
                                            <span className="text-[10px] font-bold text-slate-400">{count} {count === 1 ? 'factory' : 'factories'}</span>
                                            <span className="text-sm font-black text-teal-600">{pairs.toLocaleString()}</span>
                                        </div>
                                    </div>
                                    <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                                        <motion.div
                                            initial={{ width: 0 }}
                                            animate={{ width: `${(pairs / maxPairs) * 100}%` }}
                                            transition={{ duration: 1, delay: 0.4, ease: 'easeOut' }}
                                            className="h-full bg-gradient-to-r from-teal-500 to-emerald-400 rounded-full"
                                        />
                                    </div>
                                </div>
                            ))}
                        </div>
                    </motion.div>

                    {/* States Covered */}
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.6, delay: 0.45 }}
                        className="bg-white rounded-[28px] border border-slate-100 p-7 mac-shadow"
                    >
                        <div className="mb-6">
                            <p className="text-[11px] font-black text-teal-600 uppercase tracking-widest">Geographic Coverage</p>
                            <h3 className="text-xl font-black text-[#1D1D1F] tracking-tight mt-1">States Covered — {states.length} of 28</h3>
                        </div>
                        <div className="flex flex-wrap gap-2 mb-6">
                            {states.sort().map(state => {
                                const statePairs = FACTORIES.filter(f => f.state === state).reduce((s, f) => s + f.ebomPairs, 0);
                                const stateFactories = FACTORIES.filter(f => f.state === state).length;
                                return (
                                    <div key={state} className="flex flex-col px-3 py-2 bg-teal-50 border border-teal-100 rounded-[12px]">
                                        <span className="text-xs font-black text-teal-800">{state}</span>
                                        <span className="text-[10px] font-bold text-teal-500 mt-0.5">{statePairs.toLocaleString()} pairs · {stateFactories} {stateFactories === 1 ? 'factory' : 'factories'}</span>
                                    </div>
                                );
                            })}
                        </div>
                        <div className="pt-4 border-t border-slate-100">
                            <div className="flex items-center justify-between">
                                <div>
                                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Largest contributor</p>
                                    <p className="text-sm font-black text-slate-800 mt-0.5">
                                        {(() => {
                                            const top = [...states].sort((a, b) =>
                                                FACTORIES.filter(f => f.state === b).reduce((s, f) => s + f.ebomPairs, 0) -
                                                FACTORIES.filter(f => f.state === a).reduce((s, f) => s + f.ebomPairs, 0)
                                            )[0];
                                            const topPairs = FACTORIES.filter(f => f.state === top).reduce((s, f) => s + f.ebomPairs, 0);
                                            return `${top} — ${topPairs.toLocaleString()} pairs`;
                                        })()}
                                    </p>
                                </div>
                                <div className="text-right">
                                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Total pairs</p>
                                    <p className="text-xl font-black text-teal-600">{totalPairs.toLocaleString()}</p>
                                </div>
                            </div>
                        </div>
                    </motion.div>
                </div>
            </div>

            {/* BOM Type Universe — single switcher globe */}
            <div className="px-6 pb-10">
                <div className="container mx-auto">
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.6, delay: 0.5 }}
                        className="bg-[#0a0f1e] rounded-[32px] overflow-hidden"
                        style={{ boxShadow: '0 0 0 1px rgba(255,255,255,0.06), 0 32px 64px rgba(0,0,0,0.3)' }}
                    >
                        {/* Header */}
                        <div className="px-8 md:px-12 pt-10 pb-6 flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-white/5">
                            <div className="space-y-2">
                                <span className="inline-block px-3 py-1 rounded-full bg-white/5 text-[10px] font-black uppercase tracking-[0.35em] text-slate-400 border border-white/10">
                                    BOM Type Universe
                                </span>
                                <h2 className="text-3xl md:text-4xl font-black text-white tracking-tighter leading-tight">
                                    Data Intensity <span style={{ color: activeGlobe.color }}>by Domain</span>
                                </h2>
                                <p className="text-sm text-slate-400 font-medium max-w-lg leading-relaxed">
                                    Select a manufacturing domain to explore its BOM types. Dust density scales with eBOM→mBOM pairs collected — denser cloud, richer training signal.
                                </p>
                            </div>
                            <div className="shrink-0 text-right">
                                <p className="text-4xl font-black text-white">{totalPairs.toLocaleString()}</p>
                                <p className="text-[11px] font-bold text-slate-500 uppercase tracking-widest mt-0.5">Total pairs across all domains</p>
                            </div>
                        </div>

                        {/* Industry tab switcher */}
                        <div className="px-8 md:px-12 py-5 flex flex-wrap gap-2 border-b border-white/5">
                            {GLOBE_CONFIGS.map(cfg => {
                                const isActive = cfg.industry === activeGlobeIndustry;
                                return (
                                    <button
                                        key={cfg.industry}
                                        onClick={() => setActiveGlobeIndustry(cfg.industry)}
                                        className="px-3.5 py-1.5 rounded-full text-[11px] font-black uppercase tracking-wider transition-all duration-200"
                                        style={isActive ? {
                                            backgroundColor: `${cfg.color}22`,
                                            color: cfg.color,
                                            border: `1.5px solid ${cfg.color}60`,
                                            boxShadow: `0 0 12px ${cfg.color}30`,
                                        } : {
                                            backgroundColor: 'rgba(255,255,255,0.04)',
                                            color: '#64748b',
                                            border: '1.5px solid rgba(255,255,255,0.07)',
                                        }}
                                    >
                                        {cfg.industry}
                                    </button>
                                );
                            })}
                        </div>

                        {/* Globe + details */}
                        <div className="flex flex-col lg:flex-row items-center">

                            {/* ── Left: stats panel ── */}
                            <div className="w-full lg:w-80 shrink-0 px-8 md:px-12 py-10 space-y-8 lg:border-r border-white/5">

                                {/* Industry badge + pair count */}
                                <div>
                                    <div
                                        className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-[11px] font-black uppercase tracking-widest mb-5"
                                        style={{ backgroundColor: `${activeGlobe.color}18`, color: activeGlobe.color, border: `1px solid ${activeGlobe.color}40` }}
                                    >
                                        <div className="w-1.5 h-1.5 rounded-full animate-pulse" style={{ backgroundColor: activeGlobe.color }} />
                                        {activeGlobe.industry}
                                    </div>

                                    <AnimatePresence mode="wait">
                                        <motion.div
                                            key={activeGlobe.industry + '-count'}
                                            initial={{ opacity: 0, y: 8 }}
                                            animate={{ opacity: 1, y: 0 }}
                                            exit={{ opacity: 0, y: -8 }}
                                            transition={{ duration: 0.25 }}
                                        >
                                            <p className="text-5xl font-black text-white tracking-tighter leading-none">
                                                {activeGlobe.pairs.toLocaleString()}
                                            </p>
                                            <p className="text-xs font-bold text-slate-400 mt-2 uppercase tracking-widest">eBOM → mBOM pairs</p>
                                        </motion.div>
                                    </AnimatePresence>

                                    {/* Proportion bar */}
                                    <div className="mt-5 h-1 bg-white/5 rounded-full overflow-hidden">
                                        <motion.div
                                            key={activeGlobe.industry + '-bar'}
                                            initial={{ width: 0 }}
                                            animate={{ width: `${(activeGlobe.pairs / 1428) * 100}%` }}
                                            transition={{ duration: 0.6, ease: 'easeOut' }}
                                            className="h-full rounded-full"
                                            style={{ backgroundColor: activeGlobe.color }}
                                        />
                                    </div>
                                    <p className="text-[11px] text-slate-500 font-semibold mt-1.5">
                                        {((activeGlobe.pairs / totalPairs) * 100).toFixed(1)}% of total dataset
                                    </p>
                                </div>

                                {/* BOM types */}
                                <div>
                                    <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-4">BOM Types Collected</p>
                                    <div className="space-y-3">
                                        {activeGlobe.bomTypes.map((bt, i) => (
                                            <motion.div
                                                key={activeGlobe.industry + bt}
                                                initial={{ opacity: 0, x: -10 }}
                                                animate={{ opacity: 1, x: 0 }}
                                                transition={{ delay: i * 0.07, duration: 0.25 }}
                                                className="flex items-start gap-2.5"
                                            >
                                                <div className="mt-1.5 w-1 h-1 rounded-full shrink-0" style={{ backgroundColor: activeGlobe.color }} />
                                                <p className="text-xs text-slate-300 font-semibold leading-snug">{bt}</p>
                                            </motion.div>
                                        ))}
                                    </div>
                                </div>

                                {/* Legend */}
                                <div className="space-y-2 pt-2 border-t border-white/5">
                                    <div className="flex items-center gap-2">
                                        <div className="w-5 h-1 rounded-full bg-gradient-to-r from-white/10 to-white/50" />
                                        <span className="text-[10px] text-slate-500 font-semibold">Density ∝ pairs</span>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <div className="w-2 h-2 rounded-full bg-white/60" />
                                        <span className="text-[10px] text-slate-500 font-semibold">Bright particles = front face</span>
                                    </div>
                                </div>
                            </div>

                            {/* ── Right: large globe ── */}
                            <div className="flex-1 flex items-center justify-center py-8 px-4">
                                <AnimatePresence mode="wait">
                                    <motion.div
                                        key={activeGlobe.industry}
                                        initial={{ opacity: 0, scale: 0.88 }}
                                        animate={{ opacity: 1, scale: 1 }}
                                        exit={{ opacity: 0, scale: 0.88 }}
                                        transition={{ duration: 0.4, ease: 'easeOut' }}
                                    >
                                        <BOMDustGlobe
                                            config={activeGlobe}
                                            maxPairs={1428}
                                            size={420}
                                        />
                                    </motion.div>
                                </AnimatePresence>
                            </div>
                        </div>
                    </motion.div>
                </div>
            </div>

            {/* ── LARGEST DATASET SECTION ─────────────────────────────── */}
            <div className="px-6 pb-10">
                <div className="container mx-auto">
                    <motion.div
                        initial={{ opacity: 0, y: 24 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.7, delay: 0.2 }}
                        className="rounded-[32px] border border-teal-100 bg-gradient-to-br from-teal-50 via-white to-emerald-50 p-10 md:p-14 mac-shadow overflow-hidden relative"
                    >
                        {/* Background decoration */}
                        <div className="absolute -top-24 -right-24 w-96 h-96 bg-teal-100/50 rounded-full blur-[80px] pointer-events-none" />
                        <div className="absolute -bottom-16 -left-16 w-64 h-64 bg-emerald-100/60 rounded-full blur-[60px] pointer-events-none" />

                        <div className="relative z-10">
                            {/* Badge */}
                            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-teal-600 text-white text-[11px] font-black uppercase tracking-[0.3em] mb-6">
                                <div className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
                                India's Largest Specialised BOM Dataset
                            </div>

                            <div className="flex flex-col lg:flex-row gap-12 items-start">
                                {/* Left — headline */}
                                <div className="flex-1 space-y-6">
                                    <div>
                                        <h2 className="text-4xl md:text-5xl font-black text-[#1D1D1F] tracking-tighter leading-tight">
                                            12,500+ curated <br />
                                            <span className="text-teal-600">eBOM → mBOM pairs.</span>
                                        </h2>
                                        <p className="text-lg text-slate-500 font-medium mt-4 max-w-xl leading-relaxed">
                                            No comparable public dataset exists globally for eBOM→mBOM conversion.
                                            Every pair includes full routing operations, work centres, make/buy decisions,
                                            and process parameters — the exact ground-truth an SLM needs.
                                        </p>
                                    </div>

                                    {/* Comparison table */}
                                    <div className="bg-white rounded-[20px] border border-slate-100 overflow-hidden mac-shadow">
                                        <div className="px-5 py-3 bg-slate-50 border-b border-slate-100">
                                            <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Benchmark — Known Public BOM Datasets</p>
                                        </div>
                                        <table className="w-full text-sm">
                                            <tbody>
                                                {[
                                                    { name: "SAP MM Dataset (HuggingFace)", size: "10,800", scope: "SAP Materials Mgmt instructions", ours: false },
                                                    { name: "ILID Industrial Parts (GitHub)", size: "12,537", scope: "Part image-text pairs only", ours: false },
                                                    { name: "Electronic Components (Kaggle)", size: "791", scope: "Electronics supply chain only", ours: false },
                                                    { name: "eBOM→mBOM datasets (public)", size: "0 known", scope: "No dedicated dataset exists", ours: false },
                                                    { name: "BOMForge AI Dataset", size: "12,500+", scope: "Full eBOM→mBOM pairs, 9 industries", ours: true },
                                                ].map((row) => (
                                                    <tr key={row.name} className={`border-b border-slate-50 last:border-0 ${row.ours ? 'bg-teal-50' : ''}`}>
                                                        <td className="px-5 py-3 font-bold text-slate-700 whitespace-nowrap">
                                                            {row.ours && <span className="mr-2 text-teal-600">★</span>}
                                                            {row.name}
                                                        </td>
                                                        <td className={`px-4 py-3 font-black tabular-nums ${row.ours ? 'text-teal-600' : 'text-slate-400'}`}>
                                                            {row.size}
                                                        </td>
                                                        <td className="px-4 py-3 text-slate-400 font-medium hidden md:table-cell">{row.scope}</td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                </div>

                                {/* Right — dataset breakdown */}
                                <div className="w-full lg:w-72 shrink-0 space-y-4">
                                    <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Dataset Composition</p>

                                    {[
                                        { label: "Field Collected", sub: "15 factories · 9 states · real shop floor", pairs: 4606, color: "#0d9488", pct: 37 },
                                        { label: "Open Hardware BOMs", sub: "PCB, electronics, open-source hardware", pairs: 3200, color: "#3b82f6", pct: 26 },
                                        { label: "ERP Reference Templates", sub: "SAP S/4HANA · Oracle Cloud SCM", pairs: 2100, color: "#8b5cf6", pct: 17 },
                                        { label: "Academic Research", sub: "IIT / NIT manufacturing studies", pairs: 1394, color: "#f59e0b", pct: 11 },
                                        { label: "ERP Demo System Data", sub: "ERPNext · Odoo · SAP Best Practices", pairs: 1200, color: "#ec4899", pct: 9 },
                                    ].map((src) => (
                                        <div key={src.label} className="bg-white rounded-[16px] border border-slate-100 p-4 mac-shadow">
                                            <div className="flex justify-between items-start mb-2">
                                                <div>
                                                    <p className="text-xs font-black text-[#1D1D1F]">{src.label}</p>
                                                    <p className="text-[10px] text-slate-400 font-semibold mt-0.5">{src.sub}</p>
                                                </div>
                                                <span className="text-sm font-black shrink-0 ml-2" style={{ color: src.color }}>
                                                    {src.pairs.toLocaleString()}
                                                </span>
                                            </div>
                                            <div className="h-1 bg-slate-100 rounded-full overflow-hidden">
                                                <motion.div
                                                    initial={{ width: 0 }}
                                                    animate={{ width: `${src.pct}%` }}
                                                    transition={{ duration: 1, delay: 0.3, ease: "easeOut" }}
                                                    className="h-full rounded-full"
                                                    style={{ backgroundColor: src.color }}
                                                />
                                            </div>
                                            <p className="text-[10px] text-slate-400 font-semibold mt-1">{src.pct}% of total</p>
                                        </div>
                                    ))}

                                    {/* Total */}
                                    <div className="bg-teal-600 rounded-[16px] p-4 flex items-center justify-between">
                                        <div>
                                            <p className="text-[10px] font-black text-teal-100 uppercase tracking-widest">Total Dataset</p>
                                            <p className="text-2xl font-black text-white tracking-tight mt-0.5">12,500+</p>
                                        </div>
                                        <div className="text-right">
                                            <p className="text-[10px] text-teal-200 font-semibold">9 industries</p>
                                            <p className="text-[10px] text-teal-200 font-semibold">9 Indian states</p>
                                            <p className="text-[10px] text-teal-200 font-semibold">No public rival</p>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </motion.div>
                </div>
            </div>

            {/* Footer Banner */}
            <div className="px-6 pb-12">
                <div className="container mx-auto">
                    <div className="rounded-[32px] bg-[#1D1D1F] px-10 py-8 flex flex-col md:flex-row items-center justify-between gap-6 mac-shadow">
                        <div>
                            <p className="text-white font-black text-xl tracking-tight">Ground-truth data for a smarter SLM</p>
                            <p className="text-slate-400 font-medium text-sm mt-1">
                                Every factory visit adds domain-specific eBOM→mBOM patterns that improve conversion accuracy.
                            </p>
                        </div>
                        <Link href="/upload">
                            <button className="shrink-0 px-8 py-4 rounded-full bg-teal-500 hover:bg-teal-400 text-white font-black text-sm tracking-tight transition-colors">
                                Try the Converter →
                            </button>
                        </Link>
                    </div>
                </div>
            </div>
        </div>
    );
}
