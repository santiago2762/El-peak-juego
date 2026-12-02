/**
 * Vanguard Contracts & Operator Rank Modal
 * Shows current Operator Rank tier & progress plus 6 repeatable/milestone tactical contracts.
 */

import React from 'react';
import { X, ClipboardList, Award, Coins, CheckCircle2, Sparkles } from 'lucide-react';
import { VanguardContractId } from '../game/types';
import { VANGUARD_CONTRACTS, getOperatorRank } from '../game/constants';
import { soundManager } from '../audio/soundManager';

interface ContractsModalProps {
  isOpen: boolean;
  onClose: () => void;
  score: number;
  progress: Partial<Record<VanguardContractId, number>>;
  claimed: VanguardContractId[];
  onClaimContract: (id: VanguardContractId) => void;
}

export const ContractsModal: React.FC<ContractsModalProps> = ({
  isOpen,
  onClose,
  score,
  progress,
  claimed,
  onClaimContract,
}) => {
  if (!isOpen) return null;

  const rank = getOperatorRank(score);
  const rankPct = rank.nextThreshold
    ? Math.max(0, Math.min(100, (score / rank.nextThreshold) * 100))
    : 100;

  const claimableCount = VANGUARD_CONTRACTS.filter(
    (c) => !claimed.includes(c.id) && (progress[c.id] || 0) >= c.target
  ).length;

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-slate-950/90 pointer-events-auto select-none">
      <div className="w-full max-w-4xl bg-slate-900 border-2 border-cyan-400/70 rounded-2xl overflow-hidden shadow-[0_0_45px_rgba(0,240,255,0.28)] font-mono flex flex-col max-h-[88vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 bg-gradient-to-r from-slate-950 via-cyan-950/70 to-slate-950 border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-cyan-500/20 border border-cyan-400/60 text-cyan-300">
              <ClipboardList className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[10px] font-black tracking-widest text-cyan-300 uppercase">
                COMANDO CENTRAL VANGUARDIA
              </span>
              <h2 className="text-lg sm:text-xl font-black text-white tracking-wider flex items-center gap-2">
                CONTRATOS & RANGO DE OPERADOR
                {claimableCount > 0 && (
                  <span className="text-[11px] px-2 py-0.5 rounded-md bg-amber-400 text-slate-950 font-black tabular-nums">
                    {claimableCount} LISTO{claimableCount > 1 ? 'S' : ''}
                  </span>
                )}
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

        {/* Body */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-5">
          {/* Operator Rank Card */}
          <div
            className="bg-slate-950 border-2 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            style={{ borderColor: `${rank.accentHex}99` }}
          >
            <div className="flex items-center gap-3.5">
              <div
                className="w-12 h-12 rounded-xl border-2 flex items-center justify-center shrink-0"
                style={{
                  borderColor: rank.accentHex,
                  backgroundColor: `${rank.accentHex}22`,
                }}
              >
                <Award className="w-6 h-6" style={{ color: rank.accentHex }} />
              </div>
              <div>
                <div className="flex items-center gap-2 mb-0.5">
                  <span
                    className="text-[10px] font-black px-2 py-0.5 rounded border tabular-nums"
                    style={{
                      color: rank.accentHex,
                      borderColor: `${rank.accentHex}70`,
                      backgroundColor: `${rank.accentHex}1A`,
                    }}
                  >
                    RANGO {rank.tier}/6
                  </span>
                  <span className="text-xs text-slate-400 tabular-nums">
                    Puntaje Acumulado: <strong className="text-white">{score.toLocaleString()} PTS</strong>
                  </span>
                </div>
                <h3 className="text-lg sm:text-xl font-black text-white tracking-wide">
                  {rank.title}
                </h3>
              </div>
            </div>

            <div className="sm:w-64 space-y-1.5">
              <div className="flex justify-between text-[11px] font-bold tabular-nums">
                <span className="text-slate-400">
                  {rank.nextThreshold ? 'Siguiente Rango' : 'Máxima Jerarquía'}
                </span>
                <span style={{ color: rank.accentHex }}>
                  {rank.nextThreshold ? `${score} / ${rank.nextThreshold}` : 'COMPLETADO Ω'}
                </span>
              </div>
              <div className="w-full h-2.5 bg-slate-900 rounded-full overflow-hidden border border-slate-800">
                <div
                  className="h-full transition-all duration-300"
                  style={{ width: `${rankPct}%`, backgroundColor: rank.accentHex }}
                />
              </div>
            </div>
          </div>

          {/* Contracts Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {VANGUARD_CONTRACTS.map((contract) => {
              const current = progress[contract.id] || 0;
              const clamped = Math.min(current, contract.target);
              const pct = Math.max(0, Math.min(100, (clamped / contract.target) * 100));
              const isClaimed = claimed.includes(contract.id);
              const isReady = !isClaimed && current >= contract.target;

              return (
                <div
                  key={contract.id}
                  className={`bg-slate-950 border-2 rounded-2xl p-4 flex flex-col justify-between gap-3 transition ${
                    isReady
                      ? 'border-amber-400/80 shadow-[0_0_22px_rgba(251,191,36,0.18)]'
                      : isClaimed
                      ? 'border-emerald-500/40 opacity-80'
                      : 'border-slate-800'
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-2 mb-1.5">
                      <h4 className="text-sm font-black text-white leading-snug">
                        {contract.title}
                      </h4>
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-500/15 border border-amber-400/45 text-amber-300 text-[11px] font-black tabular-nums whitespace-nowrap shrink-0">
                        <Coins className="w-3 h-3" /> +{contract.rewardCoins} 🪙
                      </span>
                    </div>

                    <p className="text-xs text-slate-300 leading-relaxed mb-3">
                      {contract.description}
                    </p>

                    <div className="space-y-1">
                      <div className="flex justify-between text-[11px] font-bold tabular-nums">
                        <span className="text-slate-400">Progreso</span>
                        <span style={{ color: isClaimed ? '#34d399' : contract.accentHex }}>
                          {clamped} / {contract.target}
                        </span>
                      </div>
                      <div className="w-full h-2 bg-slate-900 rounded-full overflow-hidden border border-slate-800">
                        <div
                          className="h-full transition-all duration-200"
                          style={{
                            width: `${pct}%`,
                            backgroundColor: isClaimed ? '#10b981' : contract.accentHex,
                          }}
                        />
                      </div>
                    </div>
                  </div>

                  {isClaimed ? (
                    <div className="w-full py-2 px-3 rounded-xl bg-emerald-950/70 border border-emerald-500/40 text-emerald-300 text-xs font-black flex items-center justify-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4" /> COBRADO
                    </div>
                  ) : isReady ? (
                    <button
                      type="button"
                      onClick={() => {
                        soundManager.playClick();
                        onClaimContract(contract.id);
                      }}
                      className="w-full py-2 px-3 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-300 hover:from-amber-300 hover:to-yellow-200 text-slate-950 text-xs font-black flex items-center justify-center gap-1.5 transition cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <Sparkles className="w-4 h-4" /> COBRAR RECOMPENSA (+{contract.rewardCoins} 🪙)
                    </button>
                  ) : (
                    <div className="w-full py-2 px-3 rounded-xl bg-slate-900 border border-slate-800 text-slate-400 text-xs font-bold text-center">
                      EN PROGRESO ({Math.round(pct)}%)
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
