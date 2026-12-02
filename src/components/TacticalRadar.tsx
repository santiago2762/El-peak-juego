/**
 * Zero-rerender Canvas Tactical Radar (360° Arena Combat & Plaza Orbital Map)
 * Reads directly from a mutable ref inside requestAnimationFrame.
 */

import React, { useEffect, useRef } from 'react';
import { TacticalRadarSnapshot } from '../game/types';

interface TacticalRadarProps {
  radarRef?: React.MutableRefObject<TacticalRadarSnapshot | null>;
  mode: 'COMBAT' | 'HUB';
}

const CANVAS_SIZE = 116;

export const TacticalRadar: React.FC<TacticalRadarProps> = ({ radarRef, mode }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = CANVAS_SIZE * dpr;
    canvas.height = CANVAS_SIZE * dpr;

    let rafId = 0;

    const mapX = (wx: number, halfW: number) => {
      const pad = 10;
      const span = CANVAS_SIZE - pad * 2;
      const norm = (wx / Math.max(8, halfW) + 1) * 0.5;
      return pad + Math.max(0, Math.min(1, norm)) * span;
    };

    const mapZ = (wz: number, halfD: number) => {
      const pad = 10;
      const span = CANVAS_SIZE - pad * 2;
      const norm = (wz / Math.max(8, halfD) + 1) * 0.5;
      return pad + Math.max(0, Math.min(1, norm)) * span;
    };

    const draw = (nowMs: number) => {
      rafId = window.requestAnimationFrame(draw);

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);

      // Background grid
      ctx.fillStyle = '#040914';
      ctx.fillRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);

      const cx = CANVAS_SIZE * 0.5;
      const cy = CANVAS_SIZE * 0.5;

      // Perimeter box
      ctx.strokeStyle = 'rgba(0, 240, 255, 0.25)';
      ctx.lineWidth = 1;
      ctx.strokeRect(8.5, 8.5, CANVAS_SIZE - 17, CANVAS_SIZE - 17);

      // Crosshairs & inner range circle
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.14)';
      ctx.beginPath();
      ctx.moveTo(cx, 8);
      ctx.lineTo(cx, CANVAS_SIZE - 8);
      ctx.moveTo(8, cy);
      ctx.lineTo(CANVAS_SIZE - 8, cy);
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(cx, cy, (CANVAS_SIZE - 20) * 0.34, 0, Math.PI * 2);
      ctx.stroke();

      // Subtle radar sweep
      const sweepAngle = (nowMs * 0.0022) % (Math.PI * 2);
      const grad = ctx.createRadialGradient(cx, cy, 2, cx, cy, 48);
      grad.addColorStop(0, 'rgba(0, 240, 255, 0.08)');
      grad.addColorStop(1, 'rgba(0, 240, 255, 0.0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, 48, sweepAngle - 0.45, sweepAngle);
      ctx.closePath();
      ctx.fill();

      const snap = radarRef?.current;
      if (!snap || snap.mode !== mode) {
        ctx.fillStyle = 'rgba(148, 163, 184, 0.7)';
        ctx.font = 'bold 9px ui-monospace, monospace';
        ctx.textAlign = 'center';
        ctx.fillText('ESCANEANDO...', cx, cy + 3);
        ctx.restore();
        return;
      }

      const hw = snap.arenaHalfW;
      const hd = snap.arenaHalfD;

      if (snap.mode === 'HUB' && snap.stations) {
        for (const st of snap.stations) {
          const sx = mapX(st.x, hw);
          const sz = mapZ(st.z, hd);
          ctx.fillStyle = st.color;
          ctx.beginPath();
          ctx.arc(sx, sz, 3.2, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = '#e2e8f0';
          ctx.font = 'bold 7px ui-monospace, monospace';
          ctx.textAlign = 'center';
          ctx.fillText(st.label, sx, sz - 5);
        }
      }

      if (snap.mode === 'COMBAT') {
        // Pickups (HP, Shield, Barrels)
        for (const p of snap.pickups) {
          const px = mapX(p.x, hw);
          const pz = mapZ(p.z, hd);
          if (p.kind === 'HP') {
            ctx.fillStyle = '#34d399';
            ctx.fillRect(px - 1.5, pz - 1.5, 3, 3);
          } else if (p.kind === 'SHIELD') {
            ctx.fillStyle = '#38bdf8';
            ctx.fillRect(px - 1.5, pz - 1.5, 3, 3);
          } else {
            ctx.fillStyle = '#fb923c';
            ctx.beginPath();
            ctx.moveTo(px, pz - 2.5);
            ctx.lineTo(px + 2.2, pz + 2);
            ctx.lineTo(px - 2.2, pz + 2);
            ctx.closePath();
            ctx.fill();
          }
        }

        // Objective Nodes / Keys
        for (const n of snap.nodes) {
          const nx = mapX(n.x, hw);
          const nz = mapZ(n.z, hd);
          if (n.completed) {
            ctx.fillStyle = 'rgba(100, 116, 139, 0.45)';
            ctx.fillRect(nx - 1.5, nz - 1.5, 3, 3);
          } else {
            ctx.fillStyle = n.kind === 'KEY' ? '#fbbf24' : n.kind === 'STORY' ? '#e879f9' : '#22d3ee';
            ctx.save();
            ctx.translate(nx, nz);
            ctx.rotate(Math.PI * 0.25);
            ctx.fillRect(-2.5, -2.5, 5, 5);
            ctx.restore();
          }
        }

        // Extraction Portal
        if (snap.portal) {
          const tx = mapX(snap.portal.x, hw);
          const tz = mapZ(snap.portal.z, hd);
          ctx.strokeStyle = snap.portal.unlocked ? '#34d399' : '#f59e0b';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(tx, tz, snap.portal.unlocked ? 5.2 : 4, 0, Math.PI * 2);
          ctx.stroke();

          ctx.fillStyle = snap.portal.unlocked ? '#10b981' : 'rgba(245, 158, 11, 0.55)';
          ctx.beginPath();
          ctx.arc(tx, tz, 2.3, 0, Math.PI * 2);
          ctx.fill();
        }

        // Enemies
        for (const e of snap.enemies) {
          const ex = mapX(e.x, hw);
          const ez = mapZ(e.z, hd);
          if (e.type === 'BOSS' || e.type === 'MINIBOSS') {
            ctx.strokeStyle = e.enraged ? '#f97316' : '#ef4444';
            ctx.lineWidth = 1.3;
            ctx.beginPath();
            ctx.arc(ex, ez, 5.2, 0, Math.PI * 2);
            ctx.stroke();

            ctx.fillStyle = e.enraged ? '#fb923c' : '#ff2a55';
            ctx.save();
            ctx.translate(ex, ez);
            ctx.rotate(Math.PI * 0.25);
            ctx.fillRect(-3, -3, 6, 6);
            ctx.restore();
          } else {
            ctx.fillStyle = '#f43f5e';
            ctx.beginPath();
            ctx.arc(ex, ez, 2.4, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }

      // Player directional triangle
      const plX = mapX(snap.playerX, hw);
      const plZ = mapZ(snap.playerZ, hd);
      const angle = Math.atan2(snap.facingZ, snap.facingX);

      ctx.save();
      ctx.translate(plX, plZ);
      ctx.rotate(angle);
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#00f0ff';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(5.2, 0);
      ctx.lineTo(-3.4, -3.2);
      ctx.lineTo(-1.8, 0);
      ctx.lineTo(-3.4, 3.2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      ctx.restore();
    };

    rafId = window.requestAnimationFrame(draw);
    return () => {
      window.cancelAnimationFrame(rafId);
    };
  }, [radarRef, mode]);

  if (!radarRef) return null;

  return (
    <div className="pointer-events-auto bg-slate-950/90 border border-cyan-500/40 rounded-xl p-1.5 shadow-[0_0_14px_rgba(0,240,255,0.14)] w-fit">
      <div className="flex items-center justify-between px-1 pb-1 text-[9px] font-black tracking-wider text-cyan-300">
        <span>{mode === 'HUB' ? 'MAPA PLAZA' : 'RADAR 360°'}</span>
        <span className="text-slate-400 font-bold">
          {mode === 'HUB' ? 'ORBITAL' : 'TÁCTICO'}
        </span>
      </div>
      <canvas
        ref={canvasRef}
        style={{ width: CANVAS_SIZE, height: CANVAS_SIZE }}
        className="block rounded-lg border border-slate-800/90"
      />
    </div>
  );
};
