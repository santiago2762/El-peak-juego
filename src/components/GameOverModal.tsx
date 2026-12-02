/**
 * Game Over & Defeat Modal Overlay
 */

import React from 'react';
import { RotateCcw, AlertTriangle, ArrowLeft, Compass } from 'lucide-react';
import { soundManager } from '../audio/soundManager';

import { CombatMode } from '../game/types';

interface GameOverModalProps {
  playerName: string;
  score: number;
  coins: number;
  sector: number;
  combatMode?: CombatMode;
  survivalWave?: number;
  onRetrySector: () => void;
  onRestartAll: () => void;
  onReturnToHub?: () => void;
}

export const GameOverModal: React.FC<GameOverModalProps> = ({
  playerName,
  score,
  coins,
  sector,
  combatMode = 'SECTOR',
  survivalWave = 1,
  onRetrySector,
  onRestartAll,
  onReturnToHub,
}) => {
  const locationLabel =
    combatMode === 'BOSS_RUSH'
      ? 'el Desafío Boss Rush'
      : combatMode === 'SURVIVAL'
      ? `la Oleada ${survivalWave}`
      : `el Sector ${sector < 10 ? `0${sector}` : sector}`;
  const retryLabel =
    combatMode === 'BOSS_RUSH'
      ? 'REINTENTAR BOSS RUSH'
      : combatMode === 'SURVIVAL'
      ? 'REINTENTAR ARENA DE OLEADAS'
      : `REINTENTAR SECTOR ${sector < 10 ? `0${sector}` : sector}`;

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-slate-950/90 pointer-events-auto select-none">
      <div className="w-full max-w-md bg-slate-900 border-2 border-red-500/70 rounded-2xl p-6 shadow-[0_0_35px_rgba(255,0,85,0.4)] text-center font-mono">
        <div className="w-14 h-14 mx-auto mb-3 rounded-full bg-red-500/20 border border-red-500/50 flex items-center justify-center text-red-500">
          <AlertTriangle className="w-8 h-8" />
        </div>

        <h2 className="text-3xl font-black text-red-500 tracking-widest mb-1">MISIÓN FALLIDA</h2>
        <p className="text-xs text-slate-400 mb-6">
          El exoesqueleto de <span className="text-white font-bold">{playerName}</span> cayó en {locationLabel}.
        </p>

        {/* Stats */}
        <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-4 mb-6 flex justify-around text-xs">
          <div>
            <div className="text-slate-500">PUNTUACIÓN</div>
            <div className="text-lg font-bold text-cyan-400 tabular-nums">{score}</div>
          </div>
          <div className="w-[1px] bg-slate-800" />
          <div>
            <div className="text-slate-500">MONEDAS SALVADAS</div>
            <div className="text-lg font-bold text-amber-400 tabular-nums">{coins}</div>
          </div>
        </div>

        {/* Buttons */}
        <div className="flex flex-col gap-2.5">
          <button
            onClick={() => {
              soundManager.playClick();
              onRetrySector();
            }}
            className="w-full py-3 bg-gradient-to-r from-red-600 to-rose-700 hover:from-red-500 hover:to-rose-600 text-white font-black rounded-xl text-sm flex items-center justify-center gap-2 transition cursor-pointer shadow-[0_0_15px_rgba(255,0,85,0.3)] whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-4 h-4" /> {retryLabel}
          </button>

          {onReturnToHub && (
            <button
              onClick={() => {
                soundManager.playClick();
                onReturnToHub();
              }}
              className="w-full py-2.5 bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-400/50 text-cyan-200 font-bold rounded-xl text-xs flex items-center justify-center gap-2 transition cursor-pointer whitespace-nowrap shrink-0"
            >
              <Compass className="w-4 h-4" /> VOLVER A LA PLAZA ORBITAL
            </button>
          )}

          <button
            onClick={() => {
              soundManager.playClick();
              onRestartAll();
            }}
            className="w-full py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold rounded-xl text-xs flex items-center justify-center gap-2 transition cursor-pointer whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="w-4 h-4" /> REINICIAR DESDE SECTOR 01
          </button>
        </div>
      </div>
    </div>
  );
};
