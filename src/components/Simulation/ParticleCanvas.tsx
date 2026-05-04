import React, { useRef, useEffect } from 'react';
import { calculateMu, getMaterial, calculateEffectiveZ } from '../../physics/engine';
import type { SimulationState, RadiationType, ElementFraction } from '../../physics/types';

interface ParticleCanvasProps {
  state: SimulationState;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  active: boolean;
  type: RadiationType;
  scatterCount: number;
}

export const ParticleCanvas: React.FC<ParticleCanvasProps> = ({ state }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const particles = useRef<Particle[]>([]);
  const frameRef = useRef<number>(0);

  // Handle Resize
  useEffect(() => {
    const handleResize = () => {
      if (!canvasRef.current?.parentElement) return;
      canvasRef.current.width = canvasRef.current.parentElement.clientWidth;
      canvasRef.current.height = canvasRef.current.parentElement.clientHeight;
    };
    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Render Loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    particles.current = [];
    const spawnRate = Math.min(state.intensity / 500, 15);

    const render = () => {
      const W = canvas.width;
      const H = canvas.height;
      if (W === 0 || H === 0) { frameRef.current = requestAnimationFrame(render); return; }

      // Clear with trail
      ctx.fillStyle = 'rgba(5, 5, 8, 0.22)';
      ctx.fillRect(0, 0, W, H);

      const material = getMaterial(state.materialId);
      const mu = calculateMu(
        material, state.energy, state.densityOverride,
        state.customComposition
      );

      const pxPerCm = Math.min(60, (W - 200) / Math.max(state.thickness, 0.5));
      const shieldStartPx = 140;
      const shieldWidthPx = state.thickness * pxPerCm;
      const shieldEndPx = shieldStartPx + shieldWidthPx;

      // Get composition for coloring
      const comp: ElementFraction[] =
        state.materialId === 'custom'
          ? (state.customComposition || [])
          : (material.composition || []);

      const zEff = calculateEffectiveZ(comp);
      const shieldColor = getShieldColorFromZ(zEff, state.materialId);

      // Draw grid
      drawGrid(ctx, W, H, shieldStartPx, pxPerCm);

      // Draw shield
      const grad = ctx.createLinearGradient(shieldStartPx, 0, shieldEndPx, 0);
      grad.addColorStop(0, shieldColor.solid);
      grad.addColorStop(1, shieldColor.fade);
      ctx.fillStyle = grad;
      ctx.fillRect(shieldStartPx, 0, shieldWidthPx, H);

      // Material texture pattern
      drawMaterialPattern(ctx, state.materialId, shieldStartPx, shieldWidthPx, H, zEff);

      // Shield border
      ctx.strokeStyle = 'rgba(255,255,255,0.3)';
      ctx.lineWidth = 1;
      ctx.strokeRect(shieldStartPx, 0, shieldWidthPx, H);

      // Shield label
      ctx.save();
      ctx.fillStyle = 'rgba(255,255,255,0.6)';
      ctx.font = 'bold 11px monospace';
      ctx.textAlign = 'center';
      const labelX = shieldStartPx + shieldWidthPx / 2;
      ctx.fillText(`${state.thickness.toFixed(1)} cm`, labelX, H - 10);

      // Formula label on shield
      const formulaLabel = state.formulaString ||
        (material.formula ? material.formula : material.name);
      if (formulaLabel && shieldWidthPx > 30) {
        ctx.fillStyle = 'rgba(255,255,255,0.35)';
        ctx.font = '9px monospace';
        ctx.save();
        ctx.translate(labelX, H / 2);
        ctx.rotate(-Math.PI / 2);
        const truncated = formulaLabel.length > 20 ? formulaLabel.substring(0, 18) + '…' : formulaLabel;
        ctx.fillText(truncated, 0, 0);
        ctx.restore();
      }
      ctx.restore();

      // Source emitter
      drawSource(ctx, 60, H / 2, state.radiationType);

      // Detector panel on right
      drawDetector(ctx, W - 20, H);

      // ── Particle Logic ──────────────────────────────────────────────────
      for (let i = 0; i < spawnRate; i++) {
        const spread = state.radiationType === 'gamma' ? 4 :
                       state.radiationType === 'beta'  ? 12 : 8;
        particles.current.push({
          x: 70,
          y: H / 2 + (Math.random() - 0.5) * spread,
          vx: getParticleSpeed(state.radiationType),
          vy: (Math.random() - 0.5) * (state.radiationType === 'beta' ? 2.5 : 0.4),
          active: true,
          type: state.radiationType,
          scatterCount: 0,
        });
      }

      const alive: Particle[] = [];
      for (const p of particles.current) {
        if (!p.active) continue;
        p.x += p.vx;
        p.y += p.vy;

        // Beta scattering (multiple Coulomb)
        if (p.type === 'beta' && Math.random() < 0.08) {
          p.vy += (Math.random() - 0.5) * 2.5;
          p.vy *= 0.9;
        }

        // Inside shield — stochastic interaction
        if (p.x >= shieldStartPx && p.x <= shieldEndPx) {
          const distCm = (p.x - shieldStartPx) / pxPerCm;
          const surviveProb = Math.exp(-mu * distCm);
          if (Math.random() > surviveProb) {
            drawInteraction(ctx, p.x, p.y, p.type);
            p.active = false;
          }
        }

        if (p.active) {
          drawParticle(ctx, p);
          if (p.x > W || p.y < -10 || p.y > H + 10) p.active = false;
          else alive.push(p);
        }
      }
      particles.current = alive;

      frameRef.current = requestAnimationFrame(render);
    };

    render();
    return () => cancelAnimationFrame(frameRef.current);
  }, [state]);

  return (
    <div className="w-full h-full relative rounded-xl overflow-hidden glass-panel border border-[var(--glass-border)] bg-[#030306]">
      <canvas ref={canvasRef} className="block w-full h-full" />
      <div className="absolute top-3 left-4 text-[10px] font-mono text-white/20 pointer-events-none select-none">
        SIMULATION VIEWPORT
      </div>
      <div className="absolute top-3 right-4 flex items-center gap-2 pointer-events-none">
        <span className="text-[9px] font-mono text-white/20">{state.radiationType.toUpperCase()}</span>
        <span
          className="w-2 h-2 rounded-full animate-pulse"
          style={{ backgroundColor: getParticleColor(state.radiationType) }}
        />
      </div>
    </div>
  );
};

// ─── Helpers ─────────────────────────────────────────────────────────────────

function getParticleSpeed(type: RadiationType): number {
  if (type === 'gamma') return 9 + Math.random() * 1.5;
  if (type === 'beta')  return 6 + Math.random() * 1.5;
  return 3.5 + Math.random() * 1;
}

function getParticleColor(type: RadiationType): string {
  if (type === 'alpha') return '#ff4466';
  if (type === 'beta')  return '#00e5ff';
  return '#00ff9d';
}

function drawParticle(ctx: CanvasRenderingContext2D, p: Particle) {
  const color = getParticleColor(p.type);
  const r = p.type === 'alpha' ? 3.5 : p.type === 'beta' ? 2.5 : 2;
  ctx.beginPath();
  ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.shadowColor = color;
  ctx.shadowBlur = p.type === 'gamma' ? 6 : 3;
  ctx.fill();
  ctx.shadowBlur = 0;
}

function drawInteraction(ctx: CanvasRenderingContext2D, x: number, y: number, type: RadiationType) {
  const color = getParticleColor(type);
  // Flash burst
  const grad = ctx.createRadialGradient(x, y, 0, x, y, 8);
  grad.addColorStop(0, color);
  grad.addColorStop(1, 'transparent');
  ctx.fillStyle = grad;
  ctx.globalAlpha = 0.7;
  ctx.beginPath();
  ctx.arc(x, y, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
}

function drawGrid(ctx: CanvasRenderingContext2D, w: number, h: number, startX: number, pxPerCm: number) {
  ctx.strokeStyle = 'rgba(255,255,255,0.04)';
  ctx.lineWidth = 1;
  for (let x = startX; x < w; x += pxPerCm) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }
  // horizontal mid-line
  ctx.strokeStyle = 'rgba(255,255,255,0.03)';
  ctx.setLineDash([4, 8]);
  ctx.beginPath();
  ctx.moveTo(0, h / 2);
  ctx.lineTo(w, h / 2);
  ctx.stroke();
  ctx.setLineDash([]);
}

function drawSource(ctx: CanvasRenderingContext2D, x: number, y: number, type: RadiationType) {
  const color = getParticleColor(type);
  // Glow halo
  const glow = ctx.createRadialGradient(x, y, 0, x, y, 45);
  glow.addColorStop(0, color + '55');
  glow.addColorStop(1, 'transparent');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(x, y, 45, 0, Math.PI * 2);
  ctx.fill();
  // Core circle
  ctx.beginPath();
  ctx.arc(x, y, 9, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.shadowColor = color;
  ctx.shadowBlur = 15;
  ctx.fill();
  ctx.shadowBlur = 0;
  // Inner white dot
  ctx.beginPath();
  ctx.arc(x, y, 3, 0, Math.PI * 2);
  ctx.fillStyle = '#fff';
  ctx.fill();
  // Label
  ctx.fillStyle = color;
  ctx.font = 'bold 11px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(type.toUpperCase()[0] + type.slice(1), x, y - 18);
}

function drawDetector(ctx: CanvasRenderingContext2D, x: number, h: number) {
  ctx.fillStyle = 'rgba(0,242,255,0.08)';
  ctx.fillRect(x - 6, 0, 6, h);
  ctx.strokeStyle = 'rgba(0,242,255,0.3)';
  ctx.lineWidth = 1;
  ctx.strokeRect(x - 6, 0, 6, h);
  ctx.fillStyle = 'rgba(0,242,255,0.5)';
  ctx.font = '9px monospace';
  ctx.textAlign = 'center';
  ctx.save();
  ctx.translate(x - 3, h / 2);
  ctx.rotate(-Math.PI / 2);
  ctx.fillText('DETECTOR', 0, 0);
  ctx.restore();
}

function drawMaterialPattern(
  ctx: CanvasRenderingContext2D,
  id: string,
  x: number,
  w: number,
  h: number,
  zEff: number
) {
  if (id === 'lead' || zEff > 60) {
    ctx.strokeStyle = 'rgba(0,0,0,0.25)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = -h; i < w; i += 18) {
      ctx.moveTo(x + i, 0);
      ctx.lineTo(x + i + h, h);
    }
    ctx.stroke();
  } else if (id === 'concrete') {
    ctx.fillStyle = 'rgba(0,0,0,0.12)';
    for (let i = 0; i < (w * h) / 200; i++) {
      ctx.fillRect(x + Math.random() * w, Math.random() * h, 2 + Math.random() * 3, 2 + Math.random() * 3);
    }
  } else if (zEff > 30) {
    // Medium-Z: dot pattern
    ctx.fillStyle = 'rgba(255,255,255,0.05)';
    for (let i = 0; i < (w * h) / 400; i++) {
      ctx.beginPath();
      ctx.arc(x + Math.random() * w, Math.random() * h, 1.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function getShieldColorFromZ(
  zEff: number,
  materialId: string
): { solid: string; fade: string } {
  // Map effective Z to a color palette
  if (materialId === 'lead' || zEff > 70) {
    return { solid: 'rgba(55,55,75,0.92)', fade: 'rgba(40,40,60,0.6)' };
  }
  if (zEff > 50) {
    // Bismuth/Barium range - deep purple tint
    return { solid: 'rgba(80,50,100,0.88)', fade: 'rgba(60,40,80,0.5)' };
  }
  if (zEff > 30) {
    // Sr/Ba range - teal tint
    return { solid: 'rgba(30,80,90,0.85)', fade: 'rgba(20,60,70,0.5)' };
  }
  if (zEff > 15) {
    // Ca/Fe range - warm gray
    return { solid: 'rgba(90,80,70,0.80)', fade: 'rgba(70,60,55,0.45)' };
  }
  // Light elements (B, Si, O dominant) - light blue glass
  return { solid: 'rgba(100,160,200,0.25)', fade: 'rgba(80,130,170,0.10)' };
}
