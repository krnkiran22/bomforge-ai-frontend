'use client';

import { useEffect, useRef, useMemo } from 'react';

export interface GlobeConfig {
    industry: string;
    pairs: number;
    bomTypes: string[];
    color: string;
    glow: string;
}

// ── Seeded PRNG ───────────────────────────────────────────────────────────────
function seededRandom(seed: number) {
    let s = (seed ^ 0xdeadbeef) >>> 0;
    return () => {
        s ^= s << 13; s ^= s >> 17; s ^= s << 5;
        return (s >>> 0) / 0x100000000;
    };
}

type Particle = {
    x: number; y: number; z: number;
    layer: 'surface' | 'haze' | 'wisp';
    baseAlpha: number;
};

// ── Three-layer volumetric dust ───────────────────────────────────────────────
function buildParticles(count: number, seed: number): Particle[] {
    const rand = seededRandom(seed);
    const out: Particle[] = [];

    for (let i = 0; i < count; i++) {
        const u   = rand() * 2 - 1;
        const phi = rand() * Math.PI * 2;
        const sin = Math.sqrt(1 - u * u);
        const nx  = sin * Math.cos(phi);
        const ny  = u;
        const nz  = sin * Math.sin(phi);

        const t = rand();
        let r: number;
        let baseAlpha: number;
        let layer: Particle['layer'];

        if (t < 0.72) {
            // Dense surface shell
            r         = 0.92 + rand() * 0.10;
            baseAlpha = 0.75 + rand() * 0.25;   // 0.75 – 1.00
            layer     = 'surface';
        } else if (t < 0.90) {
            // Volumetric inner haze
            r         = 0.40 + rand() * 0.52;
            baseAlpha = 0.20 + rand() * 0.30;   // 0.20 – 0.50
            layer     = 'haze';
        } else {
            // Thin outer atmosphere
            r         = 1.02 + rand() * 0.12;
            baseAlpha = 0.12 + rand() * 0.22;   // 0.12 – 0.34
            layer     = 'wisp';
        }

        out.push({ x: nx * r, y: ny * r, z: nz * r, layer, baseAlpha });
    }
    return out;
}

interface Props {
    config: GlobeConfig;
    maxPairs: number;
    size?: number;
}

export default function BOMDustGlobe({ config, maxPairs, size = 280 }: Props) {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const angleRef  = useRef(0);
    const rafRef    = useRef<number>(0);

    // 800 → 2000 particles depending on industry weight
    const particleCount = useMemo(
        () => Math.round(800 + (config.pairs / maxPairs) * 1200),
        [config.pairs, maxPairs]
    );

    const R  = size * 0.40;
    const cx = size / 2;
    const cy = size / 2;

    const particles = useMemo(() => {
        const seed = config.industry.split('').reduce((a, c) => (a * 31 + c.charCodeAt(0)) | 0, 0);
        return buildParticles(particleCount, Math.abs(seed) + particleCount);
    }, [particleCount, config.industry]);

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        const dpr = window.devicePixelRatio || 1;
        // Reset canvas (also resets transform)
        canvas.width  = size * dpr;
        canvas.height = size * dpr;
        canvas.style.width  = `${size}px`;
        canvas.style.height = `${size}px`;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

        // Parse hex color once
        const hex = config.color.replace('#', '');
        const rC  = parseInt(hex.slice(0, 2), 16);
        const gC  = parseInt(hex.slice(2, 4), 16);
        const bC  = parseInt(hex.slice(4, 6), 16);

        function draw() {
            if (!ctx) return;

            // Fill with near-black so particles pop — keeps the dark feel
            ctx.fillStyle = 'rgba(10, 12, 28, 1)';
            ctx.fillRect(0, 0, size, size);

            const omega = angleRef.current;
            const cosA  = Math.cos(omega);
            const sinA  = Math.sin(omega);

            // Soft radial glow
            const grd = ctx.createRadialGradient(cx, cy, 0, cx, cy, R * 1.5);
            grd.addColorStop(0,    `rgba(${rC},${gC},${bC},0.22)`);
            grd.addColorStop(0.45, `rgba(${rC},${gC},${bC},0.08)`);
            grd.addColorStop(1,    'rgba(10,12,28,0)');
            ctx.fillStyle = grd;
            ctx.beginPath();
            ctx.arc(cx, cy, R * 1.5, 0, Math.PI * 2);
            ctx.fill();

            // Project & depth-sort
            const proj = particles.map(p => {
                const px  = p.x * cosA - p.z * sinA;
                const pz  = p.x * sinA + p.z * cosA;
                const py  = p.y;
                const fov = 3.0;
                const sc  = R * fov / (fov + pz);
                return {
                    sx: cx + px * sc,
                    sy: cy + py * sc,
                    pz,
                    layer: p.layer,
                    baseAlpha: p.baseAlpha,
                };
            });
            proj.sort((a, b) => a.pz - b.pz); // back → front

            for (const pt of proj) {
                // 0 = far back, 1 = front face
                const dn = Math.max(0, Math.min(1, (pt.pz + 1.3) / 2.6));

                // Strong depth shading — back is dim, front is bright
                const alpha = pt.baseAlpha * (0.35 + dn * 0.65);

                // Dot sizes — now properly visible
                let dotSize: number;
                if (pt.layer === 'surface') {
                    dotSize = 0.9 + dn * 1.3;      // 0.9 – 2.2 px
                } else if (pt.layer === 'haze') {
                    dotSize = 0.5 + dn * 0.8;      // 0.5 – 1.3 px
                } else {
                    dotSize = 0.4 + dn * 0.6;      // 0.4 – 1.0 px
                }

                ctx.beginPath();
                ctx.arc(pt.sx, pt.sy, dotSize, 0, Math.PI * 2);
                ctx.fillStyle = `rgba(${rC},${gC},${bC},${alpha.toFixed(3)})`;
                ctx.fill();
            }

            angleRef.current += 0.004;
            rafRef.current = requestAnimationFrame(draw);
        }

        rafRef.current = requestAnimationFrame(draw);
        return () => {
            cancelAnimationFrame(rafRef.current);
        };
    }, [particles, config.color, cx, cy, R, size]);

    return (
        <div style={{ width: size, height: size, borderRadius: '50%', overflow: 'hidden' }}>
            <canvas ref={canvasRef} style={{ width: size, height: size, display: 'block' }} />
        </div>
    );
}
