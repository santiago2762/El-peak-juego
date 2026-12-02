/**
 * Logros Cyber Gallery Modal
 * Displays unlocked and locked milestones along with 3D Hub hologram status & progress bars.
 */

import React, { useState } from 'react';
import { Award, CheckCircle2, Coins, Lock, Sparkles, Trophy, X } from 'lucide-react';
import {
  CYBER_ACHIEVEMENTS,
  CyberAchievementProgressCtx,
  getAchievementProgress,
} from '../game/achievements';
import { CyberAchievementId } from '../game/types';
import { soundManager } from '../audio/soundManager';

interface AchievementsModalProps {
  unlockedIds: CyberAchievementId[];
  progressCtx: CyberAchievementProgressCtx;
  onClose: () => void;
}

type CategoryFilter = 'ALL' | 'COMBAT' | 'SCORE' | 'HUB';

export const AchievementsModal: React.FC<AchievementsModalProps> = ({
  unlockedIds,
  progressCtx,
  onClose,
}) => {
  const [filter, setFilter] = useState<CategoryFilter>('ALL');
  const unlockedSet = new Set(unlockedIds);

  const visible = CYBER_ACHIEVEMENTS.filter((item) =>
    filter === 'ALL' ? true : item.category === filter
  );

  const totalRewardsEarned = CYBER_ACHIEVEMENTS.filter((a) => unlockedSet.has(a.id)).reduce(
    (sum, a) => sum + a.rewardCoins,
    0
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-950/88">
      <div className="w-full max-w-4xl max-h-[90vh] flex flex-col bg-[#060d1b] border border-cyan-500/50 rounded-2xl shadow-[0_0_50px_rgba(0,240,255,0.18)] overflow-hidden">
        {/* Header */}
        <header className="flex items-center justify-between gap-4 px-5 py-4 border-b border-slate-800 bg-slate-950/90">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-cyan-500/15 border border-cyan-400/60 flex items-center justify-center shrink-0">
              <Award className="w-5 h-5 text-cyan-300" />
            </div>
            <div className="min-w-0">
              <h2 className="text-lg sm:text-xl font-black tracking-wide text-white truncate">
                LOGROS CYBER · GALERÍA DE HOLOGRAMAS 3D
              </h2>
              <p className="text-xs text-slate-400 truncate">
                Cada hito desbloqueado enciende un monumento holográfico flotante alrededor de la Plaza Orbital
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              soundManager.playClick();
              onClose();
            }}
            className="p-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 hover:border-cyan-400 text-slate-300 hover:text-white transition cursor-pointer shrink-0"
            title="Cerrar"
          >
            <X className="w-5 h-5" />
          </button>
        </header>

        {/* Summary & Filter Controls */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 border-b border-slate-800/80 bg-slate-900/50">
          <div className="flex items-center gap-4 text-xs font-bold tabular-nums">
            <span className="flex items-center gap-1.5 text-cyan-300">
              <Sparkles className="w-4 h-4 text-cyan-400" />
              {unlockedSet.size} / {CYBER_ACHIEVEMENTS.length} Hologramas Activos
            </span>
            <span className="text-slate-700">|</span>
            <span className="flex items-center gap-1.5 text-amber-300">
              <Coins className="w-4 h-4 text-amber-400" />
              +{totalRewardsEarned} Nano-Créditos obtenidos
            </span>
          </div>

          <div className="flex items-center gap-1.5 p-1 bg-slate-950 rounded-xl border border-slate-800 text-xs">
            {(
              [
                { id: 'ALL', label: 'Todos' },
                { id: 'COMBAT', label: 'Combate y Jefes' },
                { id: 'SCORE', label: 'Puntaje' },
                { id: 'HUB', label: 'Plaza y Hazañas' },
              ] as Array<{ id: CategoryFilter; label: string }>
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  soundManager.playClick();
                  setFilter(tab.id);
                }}
                className={`px-3 py-1.5 rounded-lg font-bold transition cursor-pointer whitespace-nowrap shrink-0 ${
                  filter === tab.id
                    ? 'bg-cyan-500 text-slate-950'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Achievement Cards Grid */}
        <div className="flex-1 overflow-y-auto p-5 grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {visible.map((def) => {
            const isUnlocked = unlockedSet.has(def.id);
            const prog = getAchievementProgress(def.id, progressCtx, isUnlocked);
            const pct = Math.min(100, Math.round((prog.current / Math.max(1, prog.target)) * 100));

            return (
              <div
                key={def.id}
                className={`rounded-xl border p-4 flex flex-col justify-between gap-3 transition ${
                  isUnlocked
                    ? 'bg-slate-900/90 border-cyan-400/60 shadow-[0_0_20px_rgba(0,240,255,0.1)]'
                    : 'bg-slate-950/80 border-slate-800'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    <div
                      className="w-10 h-10 rounded-xl border flex items-center justify-center shrink-0"
                      style={{
                        borderColor: isUnlocked ? def.accentHex : '#334155',
                        backgroundColor: isUnlocked ? `${def.accentHex}22` : '#0f172a',
                      }}
                    >
                      {isUnlocked ? (
                        <Trophy className="w-5 h-5" style={{ color: def.accentHex }} />
                      ) : (
                        <Lock className="w-4 h-4 text-slate-500" />
                      )}
                    </div>

                    <div className="min-w-0">
                      <div className="text-[11px] font-bold tracking-wider uppercase" style={{ color: isUnlocked ? def.accentHex : '#64748b' }}>
                        {def.subtitle}
                      </div>
                      <h3 className={`text-sm sm:text-base font-black truncate ${isUnlocked ? 'text-white' : 'text-slate-300'}`}>
                        {def.title}
                      </h3>
                      <p className="text-xs text-slate-400 mt-0.5 leading-snug">
                        {def.description}
                      </p>
                    </div>
                  </div>

                  <div className="shrink-0 text-right tabular-nums">
                    <div className="text-xs font-black text-amber-300 flex items-center justify-end gap-1">
                      <Coins className="w-3.5 h-3.5 text-amber-400" />+{def.rewardCoins}
                    </div>
                    <div className="text-[10px] font-bold mt-1 flex items-center justify-end gap-1">
                      {isUnlocked ? (
                        <span className="text-emerald-400 flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3" /> Holograma 3D
                        </span>
                      ) : (
                        <span className="text-slate-500">En espera</span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Progress Bar */}
                <div>
                  <div className="flex items-center justify-between text-[11px] font-mono mb-1 tabular-nums">
                    <span className={isUnlocked ? 'text-cyan-300 font-bold' : 'text-slate-400'}>
                      {prog.label}
                    </span>
                    <span className={isUnlocked ? 'text-emerald-300 font-bold' : 'text-slate-500'}>
                      {pct}%
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-900 border border-slate-800 overflow-hidden">
                    <div
                      className="h-full transition-all duration-300"
                      style={{
                        width: `${pct}%`,
                        backgroundColor: isUnlocked ? def.accentHex : '#475569',
                      }}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Footer */}
        <footer className="px-5 py-3 border-t border-slate-800 bg-slate-950/90 flex items-center justify-between gap-3 text-xs text-slate-400">
          <span>Haz clic sobre cualquier holograma en la Plaza Orbital o presiona [{''}E{''}] cerca de él para abrir esta galería.</span>
          <button
            type="button"
            onClick={() => {
              soundManager.playClick();
              onClose();
            }}
            className="px-4 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-black transition cursor-pointer whitespace-nowrap shrink-0"
          >
            VOLVER
          </button>
        </footer>
      </div>
    </div>
  );
};
