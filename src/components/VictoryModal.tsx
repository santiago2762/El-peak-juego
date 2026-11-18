/**
 * Victory & Sector 4 Boss Cleared Modal
 */

import React from 'react';
import { Trophy, Sparkles, RotateCcw, ShoppingBag, ShieldCheck } from 'lucide-react';
import { soundManager } from '../audio/soundManager';

interface VictoryModalProps {
  playerName: string;
  score: number;
  coins: number;
  suitName: string;
  onPlayAgain: () => void;
  onOpenShop: () => void;
}

export const VictoryModal: React.FC<VictoryModalProps> = ({
  playerName,
  score,
  coins,
  suitName,
  onPlayAgain,
  onOpenShop,
}) => {
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-slate-950/90 pointer-events-auto select-none">
      <div className="w-full max-w-lg bg-slate-900 border-2 border-amber-500/80 rounded-2xl p-6 shadow-[0_0_40px_rgba(245,158,11,0.35)] text-center font-mono">
        <div className="w-16 h-16 mx-auto mb-3 rounded-full bg-amber-500/20 border-2 border-amber-400 flex items-center justify-center text-amber-400">
          <Trophy className="w-9 h-9" />
        </div>

        <h2 className="text-2xl sm:text-3xl font-black text-amber-400 tracking-wider mb-1">
          ¡MISIÓN CUMPLIDA!
        </h2>
        <p className="text-xs sm:text-sm text-cyan-300 mb-6">
          <span className="text-white font-bold">{playerName}</span>, has conquistado los 40 Sectores Cyberpunk y derrotado a los 8 Mini-Jefes y Jefes Supremos como <span className="text-amber-300 font-bold">Maestro Ingeniero Apex</span>.
        </p>

        {/* Stats card */}
        <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-4 mb-6 grid grid-cols-3 gap-3 text-xs">
          <div>
            <div className="text-slate-500">PUNTUACIÓN</div>
            <div className="text-lg font-bold text-cyan-400 tabular-nums">{score}</div>
          </div>
          <div>
            <div className="text-slate-500">MONEDAS</div>
            <div className="text-lg font-bold text-amber-400 tabular-nums">{coins}</div>
          </div>
          <div>
            <div className="text-slate-500">TRAJE USADO</div>
            <div className="text-xs font-bold text-emerald-400 truncate mt-1">{suitName}</div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row gap-3">
          <button
            onClick={() => {
              soundManager.playClick();
              onOpenShop();
            }}
            className="flex-1 py-3 bg-slate-800 hover:bg-slate-700 text-amber-400 font-bold rounded-xl text-xs flex items-center justify-center gap-2 border border-amber-500/40 transition cursor-pointer"
          >
            <ShoppingBag className="w-4 h-4" /> VER ARMERÍA APEX
          </button>

          <button
            onClick={() => {
              soundManager.playClick();
              onPlayAgain();
            }}
            className="flex-1 py-3 bg-gradient-to-r from-amber-500 to-yellow-600 hover:from-amber-400 hover:to-yellow-500 text-slate-950 font-black rounded-xl text-xs flex items-center justify-center gap-2 transition cursor-pointer shadow-[0_0_15px_rgba(245,158,11,0.3)]"
          >
            <RotateCcw className="w-4 h-4" /> JUGAR DE NUEVO
          </button>
        </div>
      </div>
    </div>
  );
};
