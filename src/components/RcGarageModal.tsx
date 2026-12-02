import React from 'react';
import {
  X,
  Coins,
  Zap,
  Flame,
  Wind,
  Shield,
  Check,
  ArrowUpCircle,
  Flag,
  Trophy,
  Sparkles,
} from 'lucide-react';
import { RC_UPGRADE_CONFIGS } from '../game/constants';
import { RcUpgradeKey, RcUpgrades } from '../game/types';
import { soundManager } from '../audio/soundManager';

interface RcGarageModalProps {
  isOpen: boolean;
  coins: number;
  rcUpgrades: RcUpgrades;
  rcWins: number;
  onClose: () => void;
  onUpgrade: (key: RcUpgradeKey) => void;
  onStartRace: () => void;
}

const RC_UPGRADE_ICONS: Record<RcUpgradeKey, React.ComponentType<{ className?: string }>> = {
  engine: Zap,
  nitro: Flame,
  handling: Wind,
  chassis: Shield,
};

export const RcGarageModal: React.FC<RcGarageModalProps> = ({
  isOpen,
  coins,
  rcUpgrades,
  rcWins,
  onClose,
  onUpgrade,
  onStartRace,
}) => {
  if (!isOpen) return null;

  const totalLevel = Object.values(rcUpgrades).reduce((acc, v) => acc + v, 0);
  const maxTotalLevel = RC_UPGRADE_CONFIGS.reduce((acc, c) => acc + c.maxLevel, 0);

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-3 sm:p-5 bg-slate-950/90 pointer-events-auto select-none">
      <div className="w-full max-w-5xl bg-slate-900 border-2 border-amber-400/70 rounded-2xl shadow-[0_0_42px_rgba(251,191,36,0.28)] flex flex-col max-h-[92vh] overflow-hidden font-mono">
        {/* Header */}
        <div className="flex items-center justify-between px-5 sm:px-6 py-4 border-b border-slate-800 bg-gradient-to-r from-amber-950/90 via-slate-950 to-cyan-950/85">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-amber-500/20 border border-amber-400/65">
              <Flag className="w-6 h-6 text-amber-400" />
            </div>
            <div>
              <h2 className="text-lg sm:text-xl font-black tracking-wider text-amber-300">
                TALLER RC &amp; CARRERA 3D // PISTA CIELO-TIERRA
              </h2>
              <p className="text-xs text-slate-300 hidden sm:block">
                Mejora motor, nitro, aerodinámica y chasis blindado con piezas visibles en tiempo real sobre tu carrito RC
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 sm:gap-3">
            <div className="hidden md:flex items-center gap-1.5 bg-slate-900 border border-emerald-500/50 px-3 py-1.5 rounded-lg text-xs text-emerald-300 font-bold tabular-nums">
              <Trophy className="w-3.5 h-3.5 text-amber-400" />
              <span>VICTORIAS: {rcWins}</span>
            </div>
            <div className="hidden sm:flex items-center gap-1.5 bg-slate-900 border border-slate-700 px-3 py-1.5 rounded-lg text-xs text-cyan-300 font-bold tabular-nums">
              <span>TUNING: {totalLevel}/{maxTotalLevel}</span>
            </div>
            <div className="flex items-center gap-2 bg-amber-500/15 border border-amber-400/60 px-3.5 py-1.5 rounded-lg text-amber-300 font-bold">
              <Coins className="w-4 h-4 text-amber-400" />
              <span className="tabular-nums text-sm font-black">{coins}</span>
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
        </div>

        {/* Live Telemetry Summary Bar */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 px-5 py-3 bg-slate-950/85 border-b border-slate-800 text-center text-[11px]">
          <div className="bg-slate-900/90 border border-slate-800 rounded-lg py-1.5 px-2">
            <div className="text-slate-400 text-[9px] font-bold">MOTOR TWIN-TURBO</div>
            <div className="text-cyan-300 font-black tabular-nums">+{(rcUpgrades.engine || 0) * 9}% VEL.</div>
          </div>
          <div className="bg-slate-900/90 border border-slate-800 rounded-lg py-1.5 px-2">
            <div className="text-slate-400 text-[9px] font-bold">NITRO CUÁNTICO</div>
            <div className="text-amber-300 font-black tabular-nums">
              +{(rcUpgrades.nitro || 0) * 12}% IMPULSO
            </div>
          </div>
          <div className="bg-slate-900/90 border border-slate-800 rounded-lg py-1.5 px-2">
            <div className="text-slate-400 text-[9px] font-bold">AGARRE &amp; ALERÓN</div>
            <div className="text-fuchsia-300 font-black tabular-nums">+{(rcUpgrades.handling || 0) * 11}% GIRO</div>
          </div>
          <div className="bg-slate-900/90 border border-slate-800 rounded-lg py-1.5 px-2">
            <div className="text-slate-400 text-[9px] font-bold">JAULA TITANIO</div>
            <div className="text-emerald-300 font-black tabular-nums">-{Math.min(72, (rcUpgrades.chassis || 0) * 18)}% CHOQUE</div>
          </div>
        </div>

        {/* 4 RC Upgrade Cards */}
        <div className="p-5 overflow-y-auto grid grid-cols-1 md:grid-cols-2 gap-4">
          {RC_UPGRADE_CONFIGS.map((cfg) => {
            const Icon = RC_UPGRADE_ICONS[cfg.key];
            const level = rcUpgrades[cfg.key] || 0;
            const isMax = level >= cfg.maxLevel;
            const nextCost = isMax ? 0 : cfg.costs[level];
            const canAfford = !isMax && coins >= nextCost;

            return (
              <div
                key={cfg.key}
                className="bg-slate-950/90 border-2 rounded-2xl p-4 flex flex-col justify-between transition hover:border-slate-600"
                style={{
                  borderColor: isMax ? '#34d399' : `${cfg.accentColor}66`,
                }}
              >
                <div>
                  <div className="flex items-start justify-between gap-2 mb-2.5">
                    <div className="flex items-center gap-2.5">
                      <div
                        className="p-2 rounded-xl border"
                        style={{
                          backgroundColor: `${cfg.accentColor}20`,
                          borderColor: `${cfg.accentColor}55`,
                          color: cfg.accentColor,
                        }}
                      >
                        <Icon className="w-5 h-5" />
                      </div>
                      <div>
                        <div className="text-[10px] font-black tracking-wider" style={{ color: cfg.accentColor }}>
                          {cfg.shortTag}
                        </div>
                        <h3 className="text-sm font-black text-white leading-tight">{cfg.name}</h3>
                      </div>
                    </div>

                    <span className="text-xs font-black px-2 py-0.5 rounded bg-slate-900 border border-slate-700 text-slate-200 tabular-nums shrink-0">
                      NV {level}/{cfg.maxLevel}
                    </span>
                  </div>

                  {/* 4-Segment Level Progress Meter */}
                  <div className="grid grid-cols-4 gap-1.5 mb-3">
                    {Array.from({ length: cfg.maxLevel }, (_, idx) => {
                      const filled = idx < level;
                      return (
                        <div
                          key={idx}
                          className="h-2 rounded-sm border transition-colors"
                          style={{
                            backgroundColor: filled ? cfg.accentColor : '#0f172a',
                            borderColor: filled ? cfg.accentColor : '#334155',
                          }}
                        />
                      );
                    })}
                  </div>

                  <p className="text-xs text-slate-300 bg-slate-900/75 border border-slate-800 rounded-xl p-2.5 leading-relaxed mb-3 min-h-[54px]">
                    {cfg.description}
                  </p>

                  <div className="flex items-center justify-between text-[11px] mb-3 px-1">
                    <span className="text-slate-400">Mejora por nivel:</span>
                    <span className="font-black text-slate-100">{cfg.bonusPerLevel}</span>
                  </div>
                </div>

                {isMax ? (
                  <button
                    type="button"
                    disabled
                    className="w-full py-2.5 rounded-xl bg-emerald-500/20 border border-emerald-400/60 text-emerald-300 text-xs font-black flex items-center justify-center gap-1.5"
                  >
                    <Check className="w-4 h-4" /> PIEZA AL MÁXIMO
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={!canAfford}
                    onClick={() => onUpgrade(cfg.key)}
                    className="w-full py-2.5 rounded-xl font-black text-xs tracking-wider transition cursor-pointer disabled:opacity-40 flex items-center justify-center gap-1.5 text-slate-950"
                    style={{
                      backgroundColor: cfg.accentColor,
                    }}
                  >
                    <ArrowUpCircle className="w-4 h-4" />
                    INSTALAR NIVEL {level + 1} ({nextCost} 🪙)
                  </button>
                )}
              </div>
            );
          })}
        </div>

        {/* Footer with Race Launch CTA */}
        <div className="px-5 sm:px-6 py-3.5 border-t border-slate-800 bg-slate-950/95 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-300">
          <div className="flex items-center gap-2 text-center sm:text-left">
            <Sparkles className="w-4 h-4 text-cyan-400 shrink-0 hidden sm:block" />
            <span>
              Circuito panorámico por toda la Plaza: sube a la Autopista del Cielo, baja al Estadio y vuelve a despegar.
            </span>
          </div>
          <div className="flex items-center gap-2.5 w-full sm:w-auto shrink-0">
            <button
              type="button"
              onClick={() => {
                soundManager.playClick();
                onClose();
              }}
              className="flex-1 sm:flex-none px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-white font-bold rounded-xl transition cursor-pointer"
            >
              CERRAR
            </button>
            <button
              type="button"
              onClick={() => {
                soundManager.playClick();
                onStartRace();
              }}
              className="flex-1 sm:flex-none px-5 py-2.5 bg-gradient-to-r from-amber-400 via-orange-400 to-cyan-400 hover:from-amber-300 hover:to-cyan-300 text-slate-950 font-black rounded-xl transition cursor-pointer flex items-center justify-center gap-2 shadow-[0_0_20px_rgba(251,191,36,0.35)]"
            >
              <Flag className="w-4 h-4" />
              INICIAR CARRERA RC 3D
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
