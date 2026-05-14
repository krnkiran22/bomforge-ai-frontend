'use client';

import { useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

export interface Factory {
    id: string;
    name: string;
    location: string;
    state: string;
    industry: string;
    coordinates: [number, number];
    ebomPairs: number;
    partTypes: string[];
    visitDate: string;
    status: 'active' | 'completed' | 'processing';
    description: string;
}

// ── Fix broken default icon paths at module load (browser only) ───────────────
if (typeof window !== 'undefined') {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    delete (L.Icon.Default.prototype as any)._getIconUrl;
    L.Icon.Default.mergeOptions({
        iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
        iconUrl:       'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
        shadowUrl:     'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
    });
}

// ── Custom SVG pin ─────────────────────────────────────────────────────────────
function createCustomIcon(_status: Factory['status']) {
    // All factories are 'completed' — use teal
    const color = '#0d9488';
    const svg = `<svg width="32" height="40" viewBox="0 0 32 40" xmlns="http://www.w3.org/2000/svg">
        <defs>
            <filter id="ps" x="-20%" y="-20%" width="140%" height="140%">
                <feDropShadow dx="0" dy="2" stdDeviation="2" flood-color="rgba(0,0,0,0.22)"/>
            </filter>
        </defs>
        <path d="M16 0C7.163 0 0 7.163 0 16c0 10.84 14.4 22.72 15.04 23.26a1.28 1.28 0 001.92 0C17.6 38.72 32 26.84 32 16 32 7.163 24.837 0 16 0z"
            fill="${color}" filter="url(#ps)"/>
        <circle cx="16" cy="16" r="7" fill="white" opacity="0.9"/>
        <circle cx="16" cy="16" r="4" fill="${color}"/>
    </svg>`;
    return L.divIcon({
        html: svg,
        className: '',
        iconSize:    [32, 40],
        iconAnchor:  [16, 40],
        popupAnchor: [0, -44],
    });
}

// ── Child: fit map bounds to visible markers ───────────────────────────────────
function FitBounds({ factories }: { factories: Factory[] }) {
    const map = useMap();
    useEffect(() => {
        if (factories.length === 0) return;
        const bounds = L.latLngBounds(factories.map(f => f.coordinates));
        map.fitBounds(bounds, { padding: [60, 60] });
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [factories.map(f => f.id).join(',')]);
    return null;
}

// ── Child: pan to selected marker ─────────────────────────────────────────────
function PanToSelected({ factories, selectedId }: { factories: Factory[]; selectedId: string | null }) {
    const map = useMap();
    useEffect(() => {
        if (!selectedId) return;
        const f = factories.find(x => x.id === selectedId);
        if (f) map.setView(f.coordinates, 10, { animate: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [selectedId]);
    return null;
}

// ── Main exported component ───────────────────────────────────────────────────
interface FactoryMapProps {
    factories: Factory[];
    selectedId: string | null;
    onSelect: (id: string) => void;
}

export default function FactoryMap({ factories, selectedId, onSelect }: FactoryMapProps) {
    return (
        <MapContainer
            center={[20.5937, 78.9629]}
            zoom={5}
            className="w-full h-full rounded-[28px] overflow-hidden"
            zoomControl={false}
            scrollWheelZoom={true}
        >
            <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/">OpenStreetMap</a>'
                url="https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png"
            />

            <FitBounds    factories={factories} />
            <PanToSelected factories={factories} selectedId={selectedId} />

            {factories.map(factory => (
                <Marker
                    key={factory.id}
                    position={factory.coordinates}
                    icon={createCustomIcon(factory.status)}
                    eventHandlers={{ click: () => onSelect(factory.id) }}
                >
                    <Popup maxWidth={280}>
                        <div className="p-1 font-sans">
                            <div className="flex items-center gap-2 mb-2">
                                <span className="w-2 h-2 rounded-full bg-teal-500" />
                                <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                                    Data Collected
                                </span>
                            </div>
                            <h3 className="font-black text-sm text-slate-900 leading-tight">{factory.name}</h3>
                            <p className="text-xs text-slate-500 font-semibold mt-0.5">{factory.location}</p>
                            <div className="mt-3 pt-3 border-t border-slate-100 grid grid-cols-2 gap-2">
                                <div>
                                    <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">eBOM Pairs</p>
                                    <p className="text-base font-black text-teal-600">{factory.ebomPairs}</p>
                                </div>
                                <div>
                                    <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Industry</p>
                                    <p className="text-xs font-black text-slate-700">{factory.industry}</p>
                                </div>
                            </div>
                            <p className="mt-2 text-[10px] text-slate-400">Visited: {factory.visitDate}</p>
                        </div>
                    </Popup>
                </Marker>
            ))}
        </MapContainer>
    );
}
