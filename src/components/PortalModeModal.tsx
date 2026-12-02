/**
 * Portal Mode Selector Modal
 * Lets the player launch the next campaign Sector, Boss Rush (8 sequential bosses),
 * Infinite Survival Waves Arena, or Final Story Mode (if unlocked).
 */

import React from 'react';
import { X, Rocket, Skull, Infinity as InfinityIcon, BookOpen, Trophy, Timer, Sparkles } from 'lucide-react';
import { LevelConfig } from '../game/types';
import { ARENA_MUTATORS, getSectorMutator } from '../game/constants';
import { soundManager } from '../audio/soundManager';

interface PortalModeModalProps {
  pendingSector: number;
  nextSectorConfig: LevelConfig;
  storyUnlocked: boolean;
  bossRushWins: number;
  bestBossRushTimeSec: number | null;
  bestSurvivalWave: number;
  bestSurvivalScore: number;
  onLaunchSector: () => void;
  onStartBossRush: () => void;
  onStartSurvival: () => void;
  onStartStoryMode: () => void;
  onOpenStoryArchive?: () => void;
  onClose: () => void;
}

export const PortalModeModal: React.FC<PortalModeModalProps> = ({
  pendingSector,
  nextSectorConfig,
  storyUnlocked,
  bossRushWins,
  bestBossRushTimeSec,
  bestSurvivalWave,
  bestSurvivalScore,
  onLaunchSector,
  onStartBossRush,
  onStartSurvival,
  onStartStoryMode,
  onOpenStoryArchive,
  onClose,
}) => {
  const padded = pendingSector < 10 ? `0${pendingSector}` : `${pendingSector}`;
  const sectorMutatorId = getSectorMutator(pendingSector);
  const sectorMutator = ARENA_MUTATORS[sectorMutatorId];

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-slate-950/90 pointer-events-auto select-none">
      <div className="w-full max-w-3xl bg-slate-900 border-2 border-cyan-400/70 rounded-2xl overflow-hidden shadow-[0_0_40px_rgba(0,240,255,0.28)] font-mono">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 bg-gradient-to-r from-cyan-950 via-slate-950 to-fuchsia-950 border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-cyan-500/20 border border-cyan-400/60 text-cyan-300">
              <Rocket className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[10px] font-black tracking-widest text-cyan-300 uppercase">
                NEXO DE DESPLIEGUE ORBITAL
              </span>
              <h2 className="text-lg sm:text-xl font-black text-white tracking-wider">
                PORTAL DE MISIONES & ARENAS
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              soundManager.playClick();
              onClose();
            }}
            className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition cursor-pointer"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Mode Grid */}
        <div className="p-5 sm:p-6 grid grid-cols-1 md:grid-cols-2 gap-4 max-h-[78vh] overflow-y-auto">
          {/* 1. Campaign Sector */}
          <div className="bg-slate-950 border-2 border-emerald-500/60 rounded-2xl p-4 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-[10px] font-black px-2 py-0.5 rounded bg-emerald-500/20 border border-emerald-400/50 text-emerald-300">
                  CAMPAÑA PRINCIPAL
                </span>
                <span className="text-xs font-black text-emerald-400 tabular-nums">
                  SECTOR {padded}/40
                </span>
              </div>
              <h3 className="text-base font-black text-white mb-1">{nextSectorConfig.title}</h3>
              <div className="text-[11px] font-bold text-cyan-300 mb-1.5">
                {nextSectorConfig.arenaFormatLabel || 'ARENA TÁCTICA 360°'} · Acto {nextSectorConfig.actNumber || Math.ceil(pendingSector / 5)}
              </div>
              <p className="text-xs text-slate-300 leading-relaxed mb-2">
                {nextSectorConfig.objectiveText}
              </p>
              {nextSectorConfig.loreBrief && (
                <p className="text-[11px] text-slate-400 leading-snug mb-3">
                  {nextSectorConfig.loreBrief}
                </p>
              )}
              {sectorMutatorId !== 'NONE' && (
                <div
                  className="mb-3 px-2.5 py-2 rounded-xl border text-[11px]"
                  style={{
                    borderColor: `${sectorMutator.accentHex}70`,
                    backgroundColor: `${sectorMutator.accentHex}14`,
                  }}
                >
                  <div className="flex items-center gap-1.5 font-black" style={{ color: sectorMutator.accentHex }}>
                    <Sparkles className="w-3.5 h-3.5 shrink-0" />
                    <span>MUTADOR: {sectorMutator.shortTag}</span>
                  </div>
                  <div className="text-slate-300 mt-0.5 leading-snug">{sectorMutator.description}</div>
                </div>
              )}
            </div>
            <button
              type="button"
              onClick={() => {
                soundManager.playClick();
                onLaunchSector();
              }}
              className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-emerald-500 to-cyan-500 hover:from-emerald-400 hover:to-cyan-400 text-slate-950 font-black text-xs flex items-center justify-center gap-2 transition cursor-pointer whitespace-nowrap shrink-0"
            >
              <Rocket className="w-4 h-4" /> DESPLEGAR SECTOR {padded}
            </button>
          </div>

          {/* 2. Boss Rush (8 Sequential Bosses) */}
          <div className="bg-slate-950 border-2 border-rose-500/60 rounded-2xl p-4 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-[10px] font-black px-2 py-0.5 rounded bg-rose-500/20 border border-rose-400/50 text-rose-300">
                  DESAFÍO ÉLITE
                </span>
                <span className="text-xs font-black text-rose-300 tabular-nums">8 JEFES</span>
              </div>
              <h3 className="text-base font-black text-white mb-1 flex items-center gap-2">
                <Skull className="w-4 h-4 text-rose-400" /> MODO BOSS RUSH
              </h3>
              <p className="text-xs text-slate-300 leading-relaxed mb-3">
                Enfrenta a los 8 Jefes Cyber seguidos con +35 HP / +40 Escudo tras cada baja. Premio final: +750 🪙 y +8000 PTS.
              </p>
              <div className="flex items-center gap-4 text-[11px] bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 mb-4 tabular-nums">
                <span className="text-amber-300 font-bold flex items-center gap-1">
                  <Trophy className="w-3.5 h-3.5" /> Victorias: {bossRushWins}
                </span>
                <span className="text-cyan-300 font-bold flex items-center gap-1">
                  <Timer className="w-3.5 h-3.5" /> Récord:{' '}
                  {bestBossRushTimeSec !== null ? `${bestBossRushTimeSec}s` : '--'}
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                soundManager.playClick();
                onStartBossRush();
              }}
              className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-rose-600 to-amber-500 hover:from-rose-500 hover:to-amber-400 text-slate-950 font-black text-xs flex items-center justify-center gap-2 transition cursor-pointer whitespace-nowrap shrink-0"
            >
              <Skull className="w-4 h-4" /> INICIAR BOSS RUSH
            </button>
          </div>

          {/* 3. Infinite Survival Waves */}
          <div className="bg-slate-950 border-2 border-sky-500/60 rounded-2xl p-4 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-[10px] font-black px-2 py-0.5 rounded bg-sky-500/20 border border-sky-400/50 text-sky-300">
                  MODO ARCADE
                </span>
                <span className="text-xs font-black text-sky-300">INFINITO</span>
              </div>
              <h3 className="text-base font-black text-white mb-1 flex items-center gap-2">
                <InfinityIcon className="w-4 h-4 text-sky-400" /> ARENA DE OLEADAS INFINITAS
              </h3>
              <p className="text-xs text-slate-300 leading-relaxed mb-3">
                Aguanta oleadas crecientes con un Comandante Élite cada 4 oleadas. Guarda tu récord máximo por perfil.
              </p>
              <div className="flex items-center gap-4 text-[11px] bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 mb-4 tabular-nums">
                <span className="text-sky-300 font-bold">Mejor Oleada: {bestSurvivalWave}</span>
                <span className="text-amber-300 font-bold">Mejor Puntaje: {bestSurvivalScore}</span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                soundManager.playClick();
                onStartSurvival();
              }}
              className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-sky-500 to-indigo-500 hover:from-sky-400 hover:to-indigo-400 text-slate-950 font-black text-xs flex items-center justify-center gap-2 transition cursor-pointer whitespace-nowrap shrink-0"
            >
              <InfinityIcon className="w-4 h-4" /> ENTRAR A LA ARENA
            </button>
          </div>

          {/* 4. Final Story Mode (if unlocked) */}
          <div
            className={`bg-slate-950 border-2 rounded-2xl p-4 flex flex-col justify-between ${
              storyUnlocked ? 'border-amber-400/70' : 'border-slate-800 opacity-70'
            }`}
          >
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-[10px] font-black px-2 py-0.5 rounded bg-amber-500/20 border border-amber-400/50 text-amber-300">
                  HISTORIA FINAL
                </span>
                <span className="text-[10px] font-bold text-slate-400">
                  {storyUnlocked ? 'DESBLOQUEADO' : 'REQ. SECTOR 40'}
                </span>
              </div>
              <h3 className="text-base font-black text-white mb-1 flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-amber-400" /> PROTOCOLO RUPTURA
              </h3>
              <p className="text-xs text-slate-300 leading-relaxed mb-4">
                Cumple los 6 capítulos finales, derrota al Arquitecto Supremo y escapa de la simulación hacia la realidad.
              </p>
            </div>
            <div className="flex flex-col gap-2">
              <button
                type="button"
                disabled={!storyUnlocked}
                onClick={() => {
                  soundManager.playClick();
                  onStartStoryMode();
                }}
                className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-amber-500 to-rose-500 hover:from-amber-400 hover:to-rose-400 disabled:opacity-40 text-slate-950 font-black text-xs flex items-center justify-center gap-2 transition cursor-pointer whitespace-nowrap shrink-0"
              >
                <BookOpen className="w-4 h-4" /> {storyUnlocked ? 'JUGAR MODO HISTORIA' : 'COMPLETA EL SECTOR 40'}
              </button>
              {onOpenStoryArchive && (
                <button
                  type="button"
                  onClick={() => {
                    soundManager.playClick();
                    onOpenStoryArchive();
                  }}
                  className="w-full py-2 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 border border-purple-500/55 text-purple-300 font-black text-[11px] flex items-center justify-center gap-2 transition cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Sparkles className="w-3.5 h-3.5" /> ABRIR CÓDICE DE HISTORIA
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
