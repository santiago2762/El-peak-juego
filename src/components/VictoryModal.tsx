/**
 * Victory & Sector 40 Boss Cleared Modal
 * Unlocks the final Story Mode to destroy El Arquitecto Supremo and escape back to Reality.
 */

import React from 'react';
import { Trophy, RotateCcw, ShoppingBag, BookOpen, ShieldAlert, Compass } from 'lucide-react';
import { soundManager } from '../audio/soundManager';

import { CombatMode } from '../game/types';

interface VictoryModalProps {
  playerName: string;
  score: number;
  coins: number;
  suitName: string;
  combatMode?: CombatMode;
  storyUnlocked?: boolean;
  rankGrade?: 'S' | 'A' | 'B';
  rankBonus?: number;
  onStartStoryMode: () => void;
  onPlayAgain: () => void;
  onOpenShop: () => void;
  onReturnToHub?: () => void;
}

export const VictoryModal: React.FC<VictoryModalProps> = ({
  playerName,
  score,
  coins,
  suitName,
  combatMode = 'SECTOR',
  storyUnlocked = true,
  rankGrade,
  rankBonus,
  onStartStoryMode,
  onPlayAgain,
  onOpenShop,
  onReturnToHub,
}) => {
  const isBossRushWin = combatMode === 'BOSS_RUSH';
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-slate-950/90 pointer-events-auto select-none">
      <div className="w-full max-w-lg bg-slate-900 border-2 border-amber-500/80 rounded-2xl p-6 shadow-[0_0_40px_rgba(245,158,11,0.35)] text-center font-mono">
        <div className="w-16 h-16 mx-auto mb-3 rounded-full bg-amber-500/20 border-2 border-amber-400 flex items-center justify-center text-amber-400">
          <Trophy className="w-9 h-9" />
        </div>

        <h2 className="text-2xl sm:text-3xl font-black text-amber-400 tracking-wider mb-1">
          {isBossRushWin ? '¡BOSS RUSH COMPLETADO!' : '¡40 SECTORES CONQUISTADOS!'}
        </h2>
        <p className="text-xs sm:text-sm text-cyan-300 mb-4">
          <span className="text-white font-bold">{playerName}</span>,{' '}
          {isBossRushWin
            ? 'aniquilaste a los 8 Jefes Cyber consecutivos'
            : 'rompiste el sello de Cronos Titan Absoluto'}{' '}
          con el traje <span className="text-amber-300 font-bold">{suitName}</span>.
        </p>

        {/* Lore Fracture Reveal */}
        <div className="bg-rose-950/45 border border-rose-500/50 rounded-xl p-3.5 mb-5 text-left text-xs text-rose-100 leading-relaxed">
          <div className="flex items-center gap-1.5 text-rose-300 font-black mb-1">
            <ShieldAlert className="w-4 h-4 shrink-0" />
            {isBossRushWin ? 'RÉCORD DE ÉLITE REGISTRADO' : 'PROTOCOLO DE RUPTURA ACTIVADO'}
          </div>
          {isBossRushWin ? (
            <>
              Tu victoria en el <span className="text-amber-300 font-bold">Boss Rush</span> quedó guardada en tu perfil de operador con recompensa de{' '}
              <span className="text-white font-bold">+750 Nano-Créditos y +8000 PTS</span>.
            </>
          ) : (
            <>
              La simulación APEX-40 se está resquebrajando. Ahora puedes iniciar el{' '}
              <span className="text-amber-300 font-bold">Modo Historia Final</span> para cumplir los últimos 4 objetivos, destruir al{' '}
              <span className="text-white font-bold">Arquitecto Supremo</span> y regresar por fin a la realidad.
            </>
          )}
        </div>

        {/* Stats card */}
        <div className={`bg-slate-950/80 border border-slate-800 rounded-xl p-4 mb-5 grid ${rankGrade ? 'grid-cols-2 sm:grid-cols-4' : 'grid-cols-3'} gap-3 text-xs`}>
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
          {rankGrade && (
            <div>
              <div className="text-slate-500">RANGO FINAL</div>
              <div className={`text-lg font-black tabular-nums ${rankGrade === 'S' ? 'text-amber-300' : rankGrade === 'A' ? 'text-cyan-300' : 'text-emerald-300'}`}>
                {rankGrade} {rankBonus ? <span className="text-[11px] text-amber-400">+{rankBonus}🪙</span> : null}
              </div>
            </div>
          )}
        </div>

        {/* Primary Story Mode CTA (when unlocked) */}
        {storyUnlocked && (
          <button
            type="button"
            onClick={() => {
              soundManager.playClick();
              onStartStoryMode();
            }}
            className="w-full py-3.5 mb-3 bg-gradient-to-r from-rose-500 via-amber-400 to-emerald-400 hover:from-rose-400 hover:via-amber-300 hover:to-emerald-300 text-slate-950 font-black rounded-xl text-xs sm:text-sm flex items-center justify-center gap-2 transition cursor-pointer shadow-[0_0_24px_rgba(245,158,11,0.4)] whitespace-nowrap shrink-0"
          >
            <BookOpen className="w-4 h-4" /> INICIAR MODO HISTORIA: REGRESAR A LA REALIDAD
          </button>
        )}

        {/* Secondary Action Buttons */}
        <div className="flex flex-col sm:flex-row gap-2.5">
          {onReturnToHub && (
            <button
              type="button"
              onClick={() => {
                soundManager.playClick();
                onReturnToHub();
              }}
              className="flex-1 py-2.5 px-3 bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 font-bold rounded-xl text-xs flex items-center justify-center gap-1.5 border border-emerald-400/50 transition cursor-pointer whitespace-nowrap shrink-0"
            >
              <Compass className="w-4 h-4" /> VOLVER AL LOBBY
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              soundManager.playClick();
              onOpenShop();
            }}
            className="flex-1 py-2.5 px-3 bg-slate-800 hover:bg-slate-700 text-amber-400 font-bold rounded-xl text-xs flex items-center justify-center gap-1.5 border border-amber-500/40 transition cursor-pointer whitespace-nowrap shrink-0"
          >
            <ShoppingBag className="w-4 h-4" /> ARMERÍA APEX
          </button>

          <button
            type="button"
            onClick={() => {
              soundManager.playClick();
              onPlayAgain();
            }}
            className="flex-1 py-2.5 px-3 bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold rounded-xl text-xs flex items-center justify-center gap-1.5 border border-slate-700 transition cursor-pointer whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-4 h-4" /> REINICIAR
          </button>
        </div>
      </div>
    </div>
  );
};
