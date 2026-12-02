import React from 'react';
import {
  X,
  Coins,
  Heart,
  Shield,
  Crosshair,
  Zap,
  Wind,
  Sparkles,
  Check,
  ArrowUpCircle,
} from 'lucide-react';
import { PLAYER_UPGRADE_CONFIGS } from '../game/constants';
import { PlayerStats, PlayerUpgradeKey, PlayerUpgrades } from '../game/types';
import { soundManager } from '../audio/soundManager';

interface UpgradesModalProps {
  coins: number;
  stats: PlayerStats;
  upgrades: PlayerUpgrades;
  onUpgradeStat: (key: PlayerUpgradeKey) => void;
  onClose: () => void;
}

const UPGRADE_ICONS: Record<PlayerUpgradeKey, React.ComponentType<{ className?: string }>> = {
  vitality: Heart,
  shieldCore: Shield,
  firepower: Crosshair,
  fireRate: Zap,
  agility: Wind,
  luckMagnet: Sparkles,
};

export const UpgradesModal: React.FC<UpgradesModalProps> = ({
  coins,
  stats,
  upgrades,
  onUpgradeStat,
  onClose,
}) => {
  const totalLevel = Object.values(upgrades).reduce((acc, v) => acc + v, 0);
  const maxTotalLevel = PLAYER_UPGRADE_CONFIGS.reduce((acc, c) => acc + c.maxLevel, 0);

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-3 sm:p-5 bg-slate-950/90 pointer-events-auto select-none">
      <div className="w-full max-w-5xl bg-slate-900 border-2 border-emerald-400/65 rounded-2xl shadow-[0_0_40px_rgba(16,185,129,0.28)] flex flex-col max-h-[92vh] overflow-hidden font-mono">
        {/* Header */}
        <div className="flex items-center justify-between px-5 sm:px-6 py-4 border-b border-slate-800 bg-gradient-to-r from-emerald-950/90 via-slate-950 to-cyan-950/80">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-emerald-500/20 border border-emerald-400/60">
              <ArrowUpCircle className="w-6 h-6 text-emerald-400" />
            </div>
            <div>
              <h2 className="text-lg sm:text-xl font-black tracking-wider text-emerald-300">
                BIO-FORJA APEX // MEJORAS DE PERSONAJE
              </h2>
              <p className="text-xs text-slate-300 hidden sm:block">
                Potencia de forma permanente tu salud, escudo, daño, cadencia, agilidad y botín en los 40 sectores
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden md:flex items-center gap-1.5 bg-slate-900 border border-slate-700 px-3 py-1.5 rounded-lg text-xs text-emerald-300 font-bold tabular-nums">
              <span>RANGO BIO: {totalLevel}/{maxTotalLevel}</span>
            </div>
            <div className="flex items-center gap-2 bg-amber-500/15 border border-amber-400/60 px-3.5 py-1.5 rounded-lg text-amber-300 font-bold">
              <Coins className="w-4 h-4 text-amber-400" />
              <span className="tabular-nums text-sm font-black">{coins}</span>
            </div>
            <button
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

        {/* Live Hero Attribute Summary Bar */}
        <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 px-5 py-3 bg-slate-950/80 border-b border-slate-800 text-center text-[11px]">
          <div className="bg-slate-900/90 border border-slate-800 rounded-lg py-1.5 px-2">
            <div className="text-slate-400 text-[9px] font-bold">HP MÁX</div>
            <div className="text-emerald-400 font-black tabular-nums">{stats.maxHp}</div>
          </div>
          <div className="bg-slate-900/90 border border-slate-800 rounded-lg py-1.5 px-2">
            <div className="text-slate-400 text-[9px] font-bold">ESCUDO MÁX</div>
            <div className="text-cyan-400 font-black tabular-nums">{stats.maxShield}</div>
          </div>
          <div className="bg-slate-900/90 border border-slate-800 rounded-lg py-1.5 px-2">
            <div className="text-slate-400 text-[9px] font-bold">BONO DAÑO</div>
            <div className="text-rose-400 font-black tabular-nums">+{upgrades.firepower * 10}%</div>
          </div>
          <div className="bg-slate-900/90 border border-slate-800 rounded-lg py-1.5 px-2">
            <div className="text-slate-400 text-[9px] font-bold">CADENCIA</div>
            <div className="text-amber-400 font-black tabular-nums">-{upgrades.fireRate * 7}% CD</div>
          </div>
          <div className="bg-slate-900/90 border border-slate-800 rounded-lg py-1.5 px-2">
            <div className="text-slate-400 text-[9px] font-bold">VELOCIDAD</div>
            <div className="text-sky-400 font-black tabular-nums">{stats.speed.toFixed(1)} m/s</div>
          </div>
          <div className="bg-slate-900/90 border border-slate-800 rounded-lg py-1.5 px-2">
            <div className="text-slate-400 text-[9px] font-bold">FORTUNA</div>
            <div className="text-yellow-400 font-black tabular-nums">+{upgrades.luckMagnet * 12}% 🪙</div>
          </div>
        </div>

        {/* 6 Attribute Upgrade Cards */}
        <div className="p-5 overflow-y-auto grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {PLAYER_UPGRADE_CONFIGS.map((cfg) => {
            const Icon = UPGRADE_ICONS[cfg.key];
            const level = upgrades[cfg.key] || 0;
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

                  {/* 5-Segment Level Progress Meter */}
                  <div className="grid grid-cols-5 gap-1.5 mb-3">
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

                  <p className="text-xs text-slate-300 bg-slate-900/75 border border-slate-800 rounded-xl p-2.5 leading-relaxed mb-3 min-h-[56px]">
                    {cfg.description}
                  </p>

                  <div className="flex items-center justify-between text-[11px] mb-3 px-1">
                    <span className="text-slate-400">Efecto por nivel:</span>
                    <span className="font-black text-slate-100">{cfg.bonusPerLevel}</span>
                  </div>
                </div>

                {isMax ? (
                  <button
                    disabled
                    className="w-full py-2.5 rounded-xl bg-emerald-500/20 border border-emerald-400/60 text-emerald-300 text-xs font-black flex items-center justify-center gap-1.5"
                  >
                    <Check className="w-4 h-4" /> POTENCIADO AL MÁXIMO
                  </button>
                ) : (
                  <button
                    disabled={!canAfford}
                    onClick={() => onUpgradeStat(cfg.key)}
                    className="w-full py-2.5 rounded-xl font-black text-xs tracking-wider transition cursor-pointer disabled:opacity-40 flex items-center justify-center gap-1.5 text-slate-950"
                    style={{
                      backgroundColor: cfg.accentColor,
                    }}
                  >
                    <ArrowUpCircle className="w-4 h-4" />
                    MEJORAR NIVEL {level + 1} ({nextCost} 🪙)
                  </button>
                )}
              </div>
            );
          })}
        </div>

        {/* Footer */}
        <div className="px-6 py-3 border-t border-slate-800 bg-slate-950/90 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-400">
          <span>Todas las mejoras se acumulan con tu Exo-Traje y Calzado equipado.</span>
          <button
            onClick={() => {
              soundManager.playClick();
              onClose();
            }}
            className="w-full sm:w-auto px-6 py-2 bg-slate-800 hover:bg-slate-700 text-white font-bold rounded-lg transition cursor-pointer"
          >
            VOLVER AL JUEGO
          </button>
        </div>
      </div>
    </div>
  );
};
