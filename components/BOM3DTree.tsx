'use client';

import React, { useRef, useState, useMemo, useCallback, useEffect } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, Text, Line, Html } from '@react-three/drei';
import * as THREE from 'three';
import { motion, AnimatePresence } from 'framer-motion';
import { X, RotateCcw, Maximize2 } from 'lucide-react';

// ── types ─────────────────────────────────────────────────────────────────────
export interface TreeNode {
  id: string;
  partNumber: string;
  description: string;
  quantity: number;
  level: number;
  workCenter?: string;
  changeType?: 'added' | 'modified' | 'unchanged' | 'grouped';
  confidence?: number;
  reasoning?: string;
  processSteps?: string[];
  children?: string[];
}

interface Positioned extends TreeNode { pos: [number, number, number]; }

// ── work-centre colour palette ────────────────────────────────────────────────
const WC_PALETTE: [string, string][] = [
  ['WC-MACH',  '#3b82f6'],
  ['WC-WELD',  '#f97316'],
  ['WC-CAST',  '#ef4444'],
  ['WC-HPDC',  '#dc2626'],
  ['WC-ASSY',  '#22c55e'],
  ['WC-QC',    '#eab308'],
  ['WC-PKG',   '#a855f7'],
  ['WC-SURF',  '#ec4899'],
  ['WC-PRESS', '#06b6d4'],
  ['WC-FOUND', '#d97706'],
  ['WC-DYE',   '#14b8a6'],
  ['WC-WEAVE', '#6366f1'],
  ['WC-GRAN',  '#84cc16'],
  ['WC-COMP',  '#0ea5e9'],
  ['WC-FAT',   '#f59e0b'],
  ['WC-PANEL', '#10b981'],
  ['WC-SMT',   '#8b5cf6'],
];

const DEFAULT_COLOR = '#0d9488';

function wcColor(wc?: string): string {
  if (!wc) return DEFAULT_COLOR;
  const entry = WC_PALETTE.find(([k]) => wc.startsWith(k) || wc.includes(k.replace('WC-', '')));
  return entry ? entry[1] : DEFAULT_COLOR;
}

// ── tree layout: centered at origin ──────────────────────────────────────────
function layoutTree(nodes: TreeNode[]): { positioned: Positioned[]; radius: number } {
  if (!nodes.length) return { positioned: [], radius: 5 };

  const byLevel: Record<number, TreeNode[]> = {};
  nodes.forEach(n => {
    const l = n.level ?? 0;
    (byLevel[l] = byLevel[l] || []).push(n);
  });

  const maxLevel  = Math.max(...nodes.map(n => n.level ?? 0));
  const Y_STEP    = 3.2;
  const X_SPACING = 2.2;

  // First pass: assign raw positions — ensure every node has a stable id
  const raw: Positioned[] = nodes.map((n, globalIdx) => {
    const lvl   = n.level ?? 0;
    const peers = byLevel[lvl];
    const idx   = peers.indexOf(n);
    const count = peers.length;
    const x = count === 1 ? 0 : (idx - (count - 1) / 2) * X_SPACING;
    const y = (maxLevel - lvl) * Y_STEP;
    const z = ((idx % 3) - 1) * 0.6;
    return { ...n, id: n.id || n.partNumber || `node-${globalIdx}`, pos: [x, y, z] };
  });

  // Centre the whole cloud at origin
  const cx = raw.reduce((s, n) => s + n.pos[0], 0) / raw.length;
  const cy = raw.reduce((s, n) => s + n.pos[1], 0) / raw.length;
  const cz = raw.reduce((s, n) => s + n.pos[2], 0) / raw.length;

  const positioned: Positioned[] = raw.map(n => ({
    ...n,
    pos: [n.pos[0] - cx, n.pos[1] - cy, n.pos[2] - cz] as [number, number, number],
  }));

  // Bounding radius for camera placement
  const radius = Math.max(
    6,
    ...positioned.map(n => Math.sqrt(n.pos[0] ** 2 + n.pos[1] ** 2 + n.pos[2] ** 2))
  );

  return { positioned, radius };
}

// ── camera auto-fit ───────────────────────────────────────────────────────────
function CameraRig({ radius, controlsRef }: { radius: number; controlsRef: React.MutableRefObject<any> }) {
  const { camera } = useThree();
  const fitted = useRef(false);

  useEffect(() => {
    if (!fitted.current) {
      const dist = radius * 2.4;
      camera.position.set(0, radius * 0.3, dist);
      camera.lookAt(0, 0, 0);
      if (controlsRef.current) {
        controlsRef.current.target.set(0, 0, 0);
        controlsRef.current.update();
      }
      fitted.current = true;
    }
  }, [radius, camera, controlsRef]);

  return null;
}

// ── glow ring (always visible per node) ──────────────────────────────────────
function GlowRing({ radius, color }: { radius: number; color: string }) {
  const meshRef = useRef<THREE.Mesh>(null!);
  useFrame(state => {
    if (meshRef.current) {
      const pulse = 0.88 + Math.sin(state.clock.elapsedTime * 1.4) * 0.12;
      meshRef.current.scale.setScalar(pulse);
    }
  });
  return (
    <mesh ref={meshRef} scale={[1, 1, 1]}>
      <sphereGeometry args={[radius * 1.65, 16, 16]} />
      <meshBasicMaterial color={color} transparent opacity={0.07} depthWrite={false} />
    </mesh>
  );
}

// ── single node ───────────────────────────────────────────────────────────────
function NodeSphere({ node, onClick, isSelected }: {
  node: Positioned;
  onClick: (n: Positioned) => void;
  isSelected: boolean;
}) {
  const meshRef  = useRef<THREE.Mesh>(null!);
  const ringRef  = useRef<THREE.Mesh>(null!);
  const [hovered, setHovered] = useState(false);
  const color    = wcColor(node.workCenter);
  const isRoot   = node.level === 0;
  const radius   = isRoot ? 0.62 : node.level === 1 ? 0.44 : node.level === 2 ? 0.32 : 0.22;

  useFrame((state, delta) => {
    if (!meshRef.current) return;
    const targetScale = isSelected ? 1.3 : hovered ? 1.15 : 1.0;
    meshRef.current.scale.lerp(new THREE.Vector3(targetScale, targetScale, targetScale), 10 * delta);
    // float gently
    meshRef.current.position.y = Math.sin(state.clock.elapsedTime * 0.8 + node.pos[0]) * 0.06;
  });

  useEffect(() => {
    document.body.style.cursor = hovered ? 'pointer' : 'default';
    return () => { document.body.style.cursor = 'default'; };
  }, [hovered]);

  return (
    <group position={node.pos}>
      {/* permanent soft glow */}
      <GlowRing radius={radius} color={color} />

      {/* selected outer ring */}
      {isSelected && (
        <mesh>
          <torusGeometry args={[radius * 1.8, 0.04, 12, 48]} />
          <meshBasicMaterial color={color} transparent opacity={0.9} />
        </mesh>
      )}

      {/* main sphere */}
      <mesh
        ref={meshRef}
        onClick={e => { e.stopPropagation(); onClick(node); }}
        onPointerOver={e => { e.stopPropagation(); setHovered(true); }}
        onPointerOut={() => setHovered(false)}
        castShadow
      >
        <sphereGeometry args={[radius, 48, 48]} />
        <meshStandardMaterial
          color={color}
          emissive={color}
          emissiveIntensity={isSelected ? 0.9 : hovered ? 0.65 : 0.35}
          roughness={0.15}
          metalness={0.7}
          envMapIntensity={1.2}
        />
      </mesh>

      {/* inner bright core */}
      <mesh>
        <sphereGeometry args={[radius * 0.38, 16, 16]} />
        <meshBasicMaterial color="#ffffff" transparent opacity={0.22} />
      </mesh>

      {/* part-number label */}
      <Text
        position={[0, radius + 0.28, 0]}
        fontSize={isRoot ? 0.24 : 0.17}
        color="#ffffff"
        anchorX="center"
        anchorY="bottom"
        outlineWidth={0.025}
        outlineColor="#000000"
        renderOrder={10}
      >
        {node.partNumber}
      </Text>

      {/* description (root only) */}
      {isRoot && (
        <Text
          position={[0, radius + 0.6, 0]}
          fontSize={0.15}
          color="#94a3b8"
          anchorX="center"
          anchorY="bottom"
          maxWidth={4}
          textAlign="center"
          outlineWidth={0.015}
          outlineColor="#000"
        >
          {node.description.length > 32 ? node.description.slice(0, 30) + '…' : node.description}
        </Text>
      )}
    </group>
  );
}

// ── edge ──────────────────────────────────────────────────────────────────────
function EdgeLine({ from, to, color }: {
  from: [number, number, number];
  to:   [number, number, number];
  color: string;
}) {
  const mid: [number, number, number] = [
    (from[0] + to[0]) / 2,
    (from[1] + to[1]) / 2 - 0.5,
    (from[2] + to[2]) / 2,
  ];
  return (
    <Line
      points={[from, mid, to]}
      color={color}
      lineWidth={1.5}
      transparent
      opacity={0.5}
      dashed={false}
    />
  );
}

// ── particle stars background ─────────────────────────────────────────────────
function StarField() {
  const geom = useMemo(() => {
    const g = new THREE.BufferGeometry();
    const count = 600;
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count * 3; i++) pos[i] = (Math.random() - 0.5) * 120;
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    return g;
  }, []);

  return (
    <points geometry={geom}>
      <pointsMaterial size={0.08} color="#94a3b8" transparent opacity={0.4} sizeAttenuation />
    </points>
  );
}

// ── subtle grid floor ─────────────────────────────────────────────────────────
function GridFloor({ y }: { y: number }) {
  return (
    <gridHelper
      args={[40, 40, '#1e293b', '#0f172a']}
      position={[0, y - 1.5, 0]}
      rotation={[0, 0, 0]}
    />
  );
}

// ── auto-rotate ───────────────────────────────────────────────────────────────
function AutoRotate({ enabled }: { enabled: boolean }) {
  const groupRef = useRef<THREE.Group>(null!);
  useFrame((_, delta) => {
    if (enabled && groupRef.current) {
      groupRef.current.rotation.y += delta * 0.10;
    }
  });
  return <group ref={groupRef} />;
}

// ── scene ─────────────────────────────────────────────────────────────────────
function Scene({ nodes, radius, selected, onSelect, controlsRef }: {
  nodes: Positioned[];
  radius: number;
  selected: Positioned | null;
  onSelect: (n: Positioned) => void;
  controlsRef: React.MutableRefObject<any>;
}) {
  const [autoRotate, setAutoRotate] = useState(true);

  const edges = useMemo(() => {
    const pairs: Array<{ from: [number,number,number]; to: [number,number,number]; color: string }> = [];
    for (let i = 0; i < nodes.length; i++) {
      const n = nodes[i];
      if ((n.level ?? 0) === 0) continue;
      const parent = nodes.slice(0, i).reverse().find(p => (p.level ?? 0) === (n.level ?? 0) - 1);
      if (parent) pairs.push({ from: parent.pos, to: n.pos, color: wcColor(n.workCenter) });
    }
    return pairs;
  }, [nodes]);

  const minY = useMemo(() => Math.min(...nodes.map(n => n.pos[1])), [nodes]);

  return (
    <group onPointerDown={() => setAutoRotate(false)}>
      {/* lighting */}
      <ambientLight intensity={0.4} />
      <directionalLight position={[10, 20, 10]}  intensity={1.4} castShadow />
      <directionalLight position={[-10, 5, -10]} intensity={0.5} color="#3b82f6" />
      <pointLight      position={[0, 0, 8]}       intensity={0.8} color="#0d9488" />
      <pointLight      position={[0, 10, -8]}      intensity={0.5} color="#8b5cf6" />

      {/* environment */}
      <StarField />
      <GridFloor y={minY} />

      {/* edges */}
      {edges.map((e, i) => <EdgeLine key={i} from={e.from} to={e.to} color={e.color} />)}

      {/* nodes */}
      {nodes.map((n, i) => (
        <NodeSphere key={n.id || n.partNumber || i} node={n} onClick={onSelect} isSelected={selected?.id === n.id} />
      ))}

      {/* camera + controls */}
      <CameraRig radius={radius} controlsRef={controlsRef} />
      <OrbitControls
        ref={controlsRef}
        makeDefault
        enableDamping
        dampingFactor={0.06}
        minDistance={radius * 0.8}
        maxDistance={radius * 5}
        autoRotate={autoRotate}
        autoRotateSpeed={0.6}
      />
    </group>
  );
}

// ── detail panel ─────────────────────────────────────────────────────────────
function DetailPanel({ node, onClose }: { node: Positioned; onClose: () => void }) {
  const color = wcColor(node.workCenter);
  return (
    <motion.div
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 20 }}
      className="absolute top-16 right-4 w-72 rounded-[20px] border border-white/10 bg-[#080b14]/95 backdrop-blur-2xl p-5 z-20 shadow-2xl"
    >
      <div className="flex items-start justify-between mb-4">
        <div className="flex items-center gap-2.5">
          <div className="w-3 h-3 rounded-full ring-2 ring-white/20" style={{ backgroundColor: color }} />
          <span className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em]">
            {node.workCenter || 'No WC'}
          </span>
        </div>
        <button onClick={onClose} className="text-slate-500 hover:text-white transition-colors p-0.5">
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      <div className="space-y-3.5">
        <div>
          <p className="text-[10px] text-slate-500 uppercase tracking-widest font-semibold">Part Number</p>
          <p className="text-white font-black text-sm font-mono mt-0.5">{node.partNumber}</p>
        </div>
        <div>
          <p className="text-[10px] text-slate-500 uppercase tracking-widest font-semibold">Description</p>
          <p className="text-slate-300 text-xs font-medium mt-0.5 leading-relaxed">{node.description}</p>
        </div>

        <div className="grid grid-cols-2 gap-2">
          {[
            { l: 'Qty',      v: node.quantity },
            { l: 'BOM Level',v: node.level },
          ].map(({l,v}) => (
            <div key={l} className="bg-white/5 rounded-[10px] p-2.5 border border-white/5">
              <p className="text-[9px] text-slate-500 uppercase tracking-widest font-bold">{l}</p>
              <p className="text-white font-black text-base mt-0.5">{v}</p>
            </div>
          ))}
        </div>

        {node.confidence !== undefined && (
          <div>
            <div className="flex justify-between items-center mb-1.5">
              <p className="text-[10px] text-slate-500 uppercase tracking-widest font-semibold">AI Confidence</p>
              <p className="text-[11px] font-black" style={{ color }}>{(node.confidence * 100).toFixed(0)}%</p>
            </div>
            <div className="h-1.5 bg-white/10 rounded-full overflow-hidden">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${(node.confidence * 100).toFixed(0)}%` }}
                transition={{ duration: 0.8, ease: 'easeOut' }}
                className="h-full rounded-full"
                style={{ backgroundColor: color }}
              />
            </div>
          </div>
        )}

        {node.processSteps && node.processSteps.length > 0 && (
          <div>
            <p className="text-[10px] text-slate-500 uppercase tracking-widest font-semibold mb-2">Process Steps</p>
            <div className="space-y-1">
              {node.processSteps.map((s, i) => (
                <div key={i} className="flex items-center gap-2">
                  <div className="w-1 h-1 rounded-full shrink-0" style={{ backgroundColor: color }} />
                  <p className="text-slate-400 text-[11px] font-medium">{s}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {node.reasoning && (
          <div className="rounded-[10px] p-3 bg-white/5 border border-white/5">
            <p className="text-[9px] text-slate-500 uppercase tracking-widest font-bold mb-1">AI Reasoning</p>
            <p className="text-slate-400 text-[11px] leading-relaxed italic">{node.reasoning}</p>
          </div>
        )}

        {node.changeType && node.changeType !== 'unchanged' && (
          <div className={`rounded-[10px] px-3 py-2 text-[10px] font-black uppercase tracking-widest text-center
            ${node.changeType === 'added'    ? 'bg-emerald-500/20 text-emerald-400' :
              node.changeType === 'modified' ? 'bg-amber-500/20 text-amber-400'    :
                                              'bg-blue-500/20 text-blue-400'}`}>
            {node.changeType}
          </div>
        )}
      </div>
    </motion.div>
  );
}

// ── legend ────────────────────────────────────────────────────────────────────
function Legend({ nodes }: { nodes: Positioned[] }) {
  const wcs = useMemo(() => {
    const seen = new Set<string>();
    return nodes
      .filter(n => n.workCenter && !seen.has(n.workCenter) && seen.add(n.workCenter))
      .map(n => ({ wc: n.workCenter!, color: wcColor(n.workCenter) }));
  }, [nodes]);
  if (!wcs.length) return null;
  return (
    <div className="absolute bottom-5 left-5 bg-[#080b14]/90 backdrop-blur-xl rounded-[16px] border border-white/8 p-4 z-20 max-w-[180px]">
      <p className="text-[9px] font-black text-slate-500 uppercase tracking-[0.3em] mb-2.5">Work Centres</p>
      <div className="space-y-1.5 max-h-44 overflow-y-auto pr-1">
        {wcs.map(({ wc, color }) => (
          <div key={wc} className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full shrink-0 ring-1 ring-white/20" style={{ backgroundColor: color }} />
            <span className="text-[10px] text-slate-300 font-semibold truncate">{wc}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

// ── hint ──────────────────────────────────────────────────────────────────────
function Hint() {
  const [show, setShow] = useState(true);
  useEffect(() => { const t = setTimeout(() => setShow(false), 5000); return () => clearTimeout(t); }, []);
  return (
    <AnimatePresence>
      {show && (
        <motion.div
          initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }}
          className="absolute bottom-5 right-5 z-20 bg-[#080b14]/90 backdrop-blur-xl border border-white/8 rounded-[12px] px-4 py-2.5"
        >
          <p className="text-[10px] text-slate-400 font-semibold">
            🖱 Drag to orbit &nbsp;·&nbsp; Scroll to zoom &nbsp;·&nbsp; Click node for details
          </p>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

// ── main export ───────────────────────────────────────────────────────────────
interface BOM3DTreeProps { items: TreeNode[]; height?: number; }

export default function BOM3DTree({ items, height = 520 }: BOM3DTreeProps) {
  const [selected, setSelected]     = useState<Positioned | null>(null);
  const [fullscreen, setFullscreen] = useState(false);
  const controlsRef = useRef<any>(null);

  const { positioned, radius } = useMemo(() => layoutTree(items), [items]);

  const handleReset = useCallback(() => {
    if (controlsRef.current) {
      controlsRef.current.reset();
      controlsRef.current.target.set(0, 0, 0);
      controlsRef.current.update();
    }
  }, []);

  const h = fullscreen ? '100vh' : `${height}px`;

  if (!items.length) {
    return (
      <div className="flex items-center justify-center rounded-[24px] bg-[#070912] border border-white/5" style={{ height }}>
        <p className="text-slate-500 font-black uppercase tracking-widest text-xs">No BOM data to render</p>
      </div>
    );
  }

  const maxDepth = Math.max(...positioned.map(n => n.level));
  const wcCount  = new Set(positioned.map(n => n.workCenter).filter(Boolean)).size;

  return (
    <div
      className={`relative overflow-hidden bg-[#070912] border border-white/5
        ${fullscreen ? 'fixed inset-0 z-50 rounded-none' : 'rounded-[24px]'}`}
      style={{ height: h }}
    >
      {/* top stats bar */}
      <div className="absolute top-0 inset-x-0 z-10 flex items-center justify-between px-5 py-3.5
        bg-gradient-to-b from-[#070912] via-[#070912]/80 to-transparent pointer-events-none">
        <div className="flex items-center gap-6">
          {[
            { label: 'Parts',         value: positioned.length },
            { label: 'BOM Depth',     value: maxDepth },
            { label: 'Work Centres',  value: wcCount },
          ].map(s => (
            <div key={s.label} className="flex items-baseline gap-1.5">
              <span className="text-sm font-black text-white tabular-nums">{s.value}</span>
              <span className="text-[10px] text-slate-500 font-semibold uppercase tracking-widest">{s.label}</span>
            </div>
          ))}
        </div>
        <div className="flex items-center gap-2 pointer-events-auto">
          <div className="w-1.5 h-1.5 rounded-full bg-teal-400 animate-pulse" />
          <span className="text-[10px] font-black text-teal-400 uppercase tracking-widest">3D Assembly View</span>
        </div>
      </div>

      {/* canvas */}
      <Canvas
        shadows
        gl={{ antialias: true, alpha: false, toneMapping: THREE.ACESFilmicToneMapping }}
        camera={{ fov: 52, near: 0.1, far: 500 }}
        style={{ width: '100%', height: '100%' }}
      >
        <color attach="background" args={['#070912']} />
        <fog   attach="fog" args={['#070912', radius * 3, radius * 8]} />

        <Scene
          nodes={positioned}
          radius={radius}
          selected={selected}
          onSelect={setSelected}
          controlsRef={controlsRef}
        />
      </Canvas>

      {/* UI */}
      {/* toolbar */}
      <div className="absolute top-14 left-5 flex flex-col gap-2 z-20">
        {[
          { icon: <RotateCcw className="w-3.5 h-3.5" />, fn: handleReset,                  tip: 'Reset camera' },
          { icon: <Maximize2 className="w-3.5 h-3.5" />, fn: () => setFullscreen(f => !f), tip: 'Toggle fullscreen' },
        ].map((b, i) => (
          <button key={i} onClick={b.fn} title={b.tip}
            className="w-8 h-8 rounded-[10px] bg-[#080b14]/90 border border-white/10 text-slate-400 hover:text-teal-400 hover:border-teal-500/40 flex items-center justify-center transition-all backdrop-blur-xl">
            {b.icon}
          </button>
        ))}
      </div>

      <Legend nodes={positioned} />
      <Hint />

      <AnimatePresence>
        {selected && <DetailPanel node={selected} onClose={() => setSelected(null)} />}
      </AnimatePresence>

      {fullscreen && (
        <button onClick={() => setFullscreen(false)}
          className="absolute top-4 right-4 z-30 w-8 h-8 rounded-[10px] bg-[#080b14]/90 border border-white/10 text-slate-400 hover:text-white flex items-center justify-center backdrop-blur-xl">
          <X className="w-4 h-4" />
        </button>
      )}
    </div>
  );
}
