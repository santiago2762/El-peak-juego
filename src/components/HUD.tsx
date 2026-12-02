/**
 * High-performance, low-occlusion HUD & Collapsible Bottom Dock
 * Conforms to Three.js and Game Craft guidelines (zero backdrop-filter over WebGL, >85% free viewport).
 */

import React, { useState } from 'react';
import {
  Heart,
  Shield,
  Coins,
  Bomb,
  Volume2,
  VolumeX,
  ShoppingBag,
  Pause,
  ChevronDown,
  ChevronUp,
  Sparkles,
  Keyboard,
  Wind,
  ArrowUpCircle,
  Gamepad2,
  Radio,
  CheckCircle2,
  Music,
  RotateCcw,
  Flame,
} from 'lucide-react';
import {
  ActiveCombatObjective,
  BgmTrackId,
  BossHudSnapshot,
  ControlAction,
  ControlBindings,
  PlayerStats,
  TacticalRadarSnapshot,
  TouchControlsSettings,
} from '../game/types';
import { ARENA_MUTATORS, WEAPONS } from '../game/constants';
import { formatKeyCode, isTouchControlsVisible } from '../game/controls';
import { soundManager } from '../audio/soundManager';
import { TouchPad } from './TouchPad';
import { TacticalRadar } from './TacticalRadar';

interface HUDProps {
  stats: PlayerStats;
  controls: ControlBindings;
  touchSettings: TouchControlsSettings;
  bossData?: BossHudSnapshot | null;
  combatObjective?: ActiveCombatObjective | null;
  radarRef?: React.MutableRefObject<TacticalRadarSnapshot | null>;
  sector: number;
  sectorTitle: string;
  isMuted: boolean;
  onToggleMute: () => void;
  onQuickToggleTouch: () => void;
  onOpenShop: () => void;
  onOpenUpgrades?: () => void;
  onOpenControls: () => void;
  onTriggerDash?: () => void;
  onTriggerApex?: () => void;
  onPause: () => void;
  onCycleWeapon: () => void;
  onReloadWeapon?: () => void;
  onCycleBgm?: () => void;
  onVirtualAction: (action: ControlAction, pressed: boolean) => void;
  onVirtualMoveVector: (x: number, z: number) => void;
}

export const HUD: React.FC<HUDProps> = ({
  stats,
  controls,
  touchSettings,
  bossData,
  combatObjective,
  radarRef,
  sector,
  sectorTitle,
  isMuted,
  onToggleMute,
  onQuickToggleTouch,
  onOpenShop,
  onOpenUpgrades,
  onOpenControls,
  onTriggerDash,
  onTriggerApex,
  onPause,
  onCycleWeapon,
  onReloadWeapon,
  onCycleBgm,
  onVirtualAction,
  onVirtualMoveVector,
}) => {
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [showRadioLore, setShowRadioLore] = useState(false);
  const touchVisible = isTouchControlsVisible(touchSettings);
  const currentWeaponInfo = WEAPONS[stats.currentWeapon] || WEAPONS.BLASTER;
  const mutatorDef =
    stats.activeMutator && stats.activeMutator !== 'NONE'
      ? ARENA_MUTATORS[stats.activeMutator]
      : null;
  const bgmShortLabels: Record<BgmTrackId, string> = {
    ORBITAL: 'ORBITAL',
    COMBAT_SYNTH: 'SYNTH',
    CHILL_PLAZA: 'PLAZA',
    BOSS_HYPER: 'HYPER',
  };
  const currentBgmLabel = bgmShortLabels[stats.bgmTrack || 'ORBITAL'];

  const hpPercent = Math.max(0, Math.min(100, (stats.hp / stats.maxHp) * 100));
  const shieldPercent = Math.max(0, Math.min(100, (stats.shield / stats.maxShield) * 100));
  const dashReady = stats.dashCooldown <= 0.05;
  const dashProgress =
    stats.dashMaxCooldown > 0
      ? Math.max(0, Math.min(100, (1 - stats.dashCooldown / stats.dashMaxCooldown) * 100))
      : 100;
  const bioRank = Object.values(stats.upgrades).reduce((a, b) => a + b, 0);

  return (
    <div className="absolute inset-0 pointer-events-none z-20 flex flex-col justify-between p-3 sm:p-5 select-none font-mono">
      {/* Top Perimeter Status Clusters */}
      <div className="w-full flex items-start justify-between gap-3">
        {/* Left Status: Health, Shield, Sector & Tactical Radar */}
        <div className="flex flex-col items-start gap-2">
          <div className="flex flex-col gap-1.5 pointer-events-auto bg-slate-950/90 border border-cyan-500/40 p-2.5 sm:p-3 rounded-xl shadow-[0_0_15px_rgba(0,240,255,0.15)] min-w-[220px] sm:min-w-[275px]">
            {/* Player Name & Sector / Arcade Mode Badge */}
            <div className="flex items-center justify-between gap-2 text-xs mb-1">
              <span className="text-cyan-400 font-bold tracking-wider tabular-nums">
                {stats.combatMode === 'BOSS_RUSH'
                  ? `BOSS RUSH · JEFE ${stats.bossRushIndex + 1}/${stats.bossRushTotal}`
                  : stats.combatMode === 'SURVIVAL'
                  ? `OLEADAS · OLEADA ${stats.survivalWave}`
                  : `SECTOR ${sector < 10 ? `0${sector}` : sector}/40`}
              </span>
              <span className="text-amber-300 text-[10px] font-bold truncate max-w-[120px]" title={sectorTitle}>
                {stats.playerName}
              </span>
            </div>

            {mutatorDef && (
              <div
                className="flex items-center justify-between gap-1.5 px-2 py-0.5 rounded-md border text-[10px] font-black tracking-wide mb-0.5"
                style={{
                  borderColor: `${mutatorDef.accentHex}75`,
                  backgroundColor: `${mutatorDef.accentHex}1A`,
                  color: mutatorDef.accentHex,
                }}
                title={mutatorDef.description}
              >
                <span className="truncate">MUTADOR: {mutatorDef.shortTag}</span>
              </div>
            )}

            {/* HP Bar */}
            <div className="flex flex-col gap-0.5">
              <div className="flex justify-between items-center text-[11px] text-slate-300">
                <span className="flex items-center gap-1 text-emerald-400 font-bold">
                  <Heart className="w-3.5 h-3.5 fill-emerald-400 text-emerald-400" /> HP
                </span>
                <span className="tabular-nums font-bold text-emerald-400">
                  {Math.round(stats.hp)} / {stats.maxHp}
                </span>
              </div>
              <div className="w-full h-2.5 bg-slate-800 rounded-full overflow-hidden border border-emerald-500/30">
                <div
                  className="h-full bg-gradient-to-r from-emerald-500 to-teal-400 transition-all duration-150"
                  style={{ width: `${hpPercent}%` }}
                />
              </div>
            </div>

            {/* Shield Bar */}
            <div className="flex flex-col gap-0.5">
              <div className="flex justify-between items-center text-[11px] text-slate-300">
                <span className="flex items-center gap-1 text-cyan-400 font-bold">
                  <Shield className="w-3.5 h-3.5 fill-cyan-400 text-cyan-400" /> ESCUDO
                </span>
                <span className="tabular-nums font-bold text-cyan-400">
                  {Math.round(stats.shield)} / {stats.maxShield}
                </span>
              </div>
              <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden border border-cyan-500/30">
                <div
                  className="h-full bg-cyan-400 transition-all duration-150"
                  style={{ width: `${shieldPercent}%` }}
                />
              </div>
            </div>

            {/* Tactical Dash Status Bar */}
            <div className="flex items-center justify-between gap-2 pt-1 text-[10px]">
              <button
                type="button"
                onClick={onTriggerDash}
                disabled={!dashReady}
                className={`flex items-center gap-1 font-bold transition cursor-pointer ${
                  dashReady ? 'text-sky-300 hover:text-white' : 'text-slate-500'
                }`}
                title="Impulso Táctico [Shift]"
              >
                <Wind className="w-3 h-3" />
                <span>DASH [Shift]</span>
              </button>
              <div className="flex-1 h-1.5 bg-slate-800 rounded-full overflow-hidden border border-sky-500/30">
                <div
                  className={`h-full transition-all duration-100 ${dashReady ? 'bg-sky-400' : 'bg-slate-500'}`}
                  style={{ width: `${dashProgress}%` }}
                />
              </div>
              <span className="tabular-nums font-bold text-slate-300 w-10 text-right">
                {dashReady ? 'LISTO' : `${stats.dashCooldown.toFixed(1)}s`}
              </span>
            </div>

            {/* Protocolo Apex Ultimate Bar [R] */}
            <div className="flex items-center justify-between gap-2 pt-0.5 text-[10px]">
              <button
                type="button"
                onClick={onTriggerApex}
                disabled={stats.apexCharge < 100 && stats.apexActiveTimer <= 0}
                className={`flex items-center gap-1 font-black transition cursor-pointer whitespace-nowrap shrink-0 ${
                  stats.apexActiveTimer > 0
                    ? 'text-amber-300'
                    : stats.apexCharge >= 100
                    ? 'text-yellow-300 hover:text-white'
                    : 'text-slate-400'
                }`}
                title="Definitiva Protocolo Apex [R]"
              >
                <Sparkles className="w-3 h-3 text-amber-400" />
                <span>APEX [R]</span>
              </button>
              <div className="flex-1 h-1.5 bg-slate-800 rounded-full overflow-hidden border border-amber-500/35">
                <div
                  className={`h-full transition-all duration-100 ${
                    stats.apexActiveTimer > 0
                      ? 'bg-gradient-to-r from-amber-400 to-rose-400'
                      : stats.apexCharge >= 100
                      ? 'bg-amber-400'
                      : 'bg-amber-500/75'
                  }`}
                  style={{
                    width: `${
                      stats.apexActiveTimer > 0
                        ? Math.min(100, (stats.apexActiveTimer / 6.0) * 100)
                        : Math.min(100, stats.apexCharge)
                    }%`,
                  }}
                />
              </div>
              <span className="tabular-nums font-bold text-amber-300 w-12 text-right">
                {stats.apexActiveTimer > 0
                  ? `${stats.apexActiveTimer.toFixed(1)}s`
                  : stats.apexCharge >= 100
                  ? 'LISTO'
                  : `${Math.round(stats.apexCharge)}%`}
              </span>
            </div>
          </div>

          <div className="flex items-start gap-2 flex-wrap">
            {radarRef && (
              <div className="hidden sm:block">
                <TacticalRadar mode="COMBAT" radarRef={radarRef} />
              </div>
            )}
            <div className="flex flex-col gap-1.5">
              {(stats.killStreak || 0) >= 2 && (
                <div className="pointer-events-auto px-2.5 py-1.5 rounded-lg bg-gradient-to-r from-rose-950/95 to-amber-950/95 border border-rose-400/70 text-rose-200 font-black text-[11px] tracking-wider tabular-nums shadow-[0_0_16px_rgba(244,63,94,0.3)]">
                  RACHA x{stats.killStreak}
                </div>
              )}
              {(stats.overdriveTimer || 0) > 0 && (
                <div className="pointer-events-auto px-2.5 py-1 rounded-lg bg-rose-950/95 border border-rose-400/80 text-rose-200 font-black text-[10px] tracking-wider tabular-nums">
                  ⚡ OVERDRIVE {stats.overdriveTimer!.toFixed(1)}s
                </div>
              )}
              {(stats.magnetSurgeTimer || 0) > 0 && (
                <div className="pointer-events-auto px-2.5 py-1 rounded-lg bg-amber-950/95 border border-amber-400/80 text-amber-200 font-black text-[10px] tracking-wider tabular-nums">
                  🧲 IMÁN {stats.magnetSurgeTimer!.toFixed(1)}s
                </div>
              )}
              {(stats.invulnPrismTimer || 0) > 0 && (
                <div className="pointer-events-auto px-2.5 py-1 rounded-lg bg-cyan-950/95 border border-cyan-400/80 text-cyan-200 font-black text-[10px] tracking-wider tabular-nums">
                  🛡️ PRISMA {stats.invulnPrismTimer!.toFixed(1)}s
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Center: Boss Bar & 360° Arena Objective Tracker */}
        <div className="flex flex-col items-center gap-2 pointer-events-auto max-w-md">
          {bossData && bossData.hp > 0 && (
            <div
              className={`flex flex-col items-center bg-slate-950/95 border-2 px-4 py-2.5 rounded-xl min-w-[290px] sm:min-w-[380px] transition-colors ${
                bossData.isStaggered
                  ? 'border-amber-400 shadow-[0_0_28px_rgba(251,191,36,0.4)]'
                  : bossData.phase === 3
                  ? 'border-rose-500 shadow-[0_0_30px_rgba(244,63,94,0.42)]'
                  : (bossData.shield ?? 0) > 0
                  ? 'border-cyan-400/85 shadow-[0_0_26px_rgba(34,211,238,0.3)]'
                  : 'border-red-500/75 shadow-[0_0_25px_rgba(255,0,85,0.3)]'
              }`}
            >
              <div className="flex items-center justify-between gap-2 w-full text-xs font-bold mb-1.5">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="text-red-300 truncate font-black">⚠ {bossData.name}</span>
                  <span
                    className={`px-1.5 py-0.5 rounded text-[9px] font-black tracking-wider border shrink-0 ${
                      bossData.phase === 3
                        ? 'bg-rose-500/20 border-rose-400 text-rose-200'
                        : bossData.phase === 2
                        ? 'bg-cyan-500/20 border-cyan-400 text-cyan-200'
                        : 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                    }`}
                  >
                    {bossData.phase === 3
                      ? 'FASE III · CRÍTICA'
                      : bossData.phase === 2
                      ? 'FASE II'
                      : 'FASE I'}
                  </span>
                </div>
                <span className="tabular-nums text-red-300 shrink-0">
                  {Math.max(0, Math.round(bossData.hp))} / {bossData.maxHp}
                </span>
              </div>

              {(bossData.maxShield ?? 0) > 0 && (
                <div className="w-full mb-1.5">
                  <div className="flex items-center justify-between text-[9px] font-black text-cyan-300 mb-0.5">
                    <span>ESCUDO DE FASE</span>
                    <span className="tabular-nums">
                      {Math.max(0, Math.round(bossData.shield ?? 0))} / {bossData.maxShield}
                    </span>
                  </div>
                  <div className="w-full h-2 bg-slate-900 rounded-full overflow-hidden border border-cyan-400/55">
                    <div
                      className="h-full bg-gradient-to-r from-cyan-500 via-sky-400 to-teal-300 transition-all duration-100"
                      style={{
                        width: `${Math.max(
                          0,
                          Math.min(100, ((bossData.shield ?? 0) / (bossData.maxShield || 1)) * 100)
                        )}%`,
                      }}
                    />
                  </div>
                </div>
              )}

              <div className="w-full h-3 bg-slate-900 rounded-full overflow-hidden border border-red-500/50">
                <div
                  className="h-full bg-gradient-to-r from-red-600 via-pink-600 to-amber-500 transition-all duration-100"
                  style={{ width: `${Math.max(0, Math.min(100, (bossData.hp / bossData.maxHp) * 100))}%` }}
                />
              </div>

              {bossData.isStaggered ? (
                <div className="mt-1.5 w-full text-center px-2 py-0.5 rounded bg-amber-500/20 border border-amber-400/70 text-[10px] font-black tracking-wider text-amber-200">
                  💥 ESCUDO ROTO · ATURDIDO (+50% DAÑO)
                </div>
              ) : bossData.activeAttackLabel ? (
                <div className="mt-1.5 w-full text-center px-2 py-0.5 rounded bg-rose-950/90 border border-rose-400/70 text-[10px] font-black tracking-wider text-rose-200">
                  ⚠ {bossData.activeAttackLabel}
                </div>
              ) : null}
            </div>
          )}

          {combatObjective && (
            <div
              className={`w-full px-3.5 py-2 rounded-xl border text-xs shadow-lg ${
                combatObjective.portalUnlocked
                  ? 'bg-emerald-950/90 border-emerald-400/75 text-emerald-100'
                  : 'bg-slate-950/92 border-cyan-500/45 text-slate-200'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 min-w-0">
                  {combatObjective.portalUnlocked ? (
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  ) : (
                    <Radio className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                  )}
                  <span className="text-[10px] font-black tracking-wider uppercase truncate">
                    {combatObjective.formatLabel}
                  </span>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-[11px] font-black tabular-nums text-cyan-300">
                    {combatObjective.portalUnlocked ? 'PORTAL LISTO' : `${combatObjective.current}/${combatObjective.target}`}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      const next = !showRadioLore;
                      setShowRadioLore(next);
                      if (next && combatObjective.radioLine) {
                        soundManager.speakNpcLine(
                          combatObjective.radioLine,
                          combatObjective.speakerName?.includes('Arquitecto') ? 'STORY_WARDEN' : 'STORY_ALLY'
                        );
                      }
                    }}
                    className="px-2 py-0.5 rounded bg-slate-900 hover:bg-slate-800 border border-slate-700 text-[10px] font-bold text-amber-300 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    {showRadioLore ? 'Ocultar Intel' : 'Radio Historia'}
                  </button>
                </div>
              </div>
              <div className="text-[11px] font-bold mt-0.5 text-white truncate">
                {combatObjective.detailText}
              </div>
              {showRadioLore && (
                <div className="mt-1.5 pt-1.5 border-t border-slate-800 text-[11px] text-slate-300 leading-snug space-y-1">
                  {combatObjective.radioLine && (
                    <div className="text-amber-200">
                      <span className="font-black">{combatObjective.speakerName}:</span> {combatObjective.radioLine}
                    </div>
                  )}
                  <div className="text-slate-400">{combatObjective.loreSnippet}</div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right Status: Coins, Score, Bombs & Navigation buttons */}
        <div className="flex items-center gap-2 pointer-events-auto">
          {/* Bombs, Coins & Score Box */}
          <div className="hidden sm:flex items-center gap-3 bg-slate-950/90 border border-slate-800 px-3 py-2 rounded-xl text-xs">
            {/* Bombs */}
            <div className="flex items-center gap-1.5 text-orange-400 font-bold" title="Bombas Cuánticas [G]">
              <Bomb className="w-4 h-4 fill-orange-500/40 text-orange-400" />
              <span className="tabular-nums">{stats.bombsCount}</span>
            </div>
            <div className="w-[1px] h-4 bg-slate-700" />
            {/* Coins */}
            <div className="flex items-center gap-1.5 text-amber-400 font-bold" title="Nano-Créditos de Innovación">
              <Coins className="w-4 h-4 text-amber-400" />
              <span className="tabular-nums">{stats.coins}</span>
            </div>
            <div className="w-[1px] h-4 bg-slate-700" />
            {/* Score */}
            <div className="text-slate-300">
              PTS: <span className="tabular-nums font-bold text-cyan-400">{stats.score}</span>
            </div>
            {/* Coin Combo Multiplier Badge */}
            {stats.coinCombo > 1 && (
              <div className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-gradient-to-r from-amber-500 to-pink-500 text-slate-950 font-black text-[10px] tracking-wider shadow-[0_0_12px_rgba(245,158,11,0.5)]">
                <Sparkles className="w-3 h-3 fill-slate-950" />
                <span>COMBO x{stats.coinCombo}</span>
              </div>
            )}
          </div>

          {/* Action Header Buttons */}
          <button
            type="button"
            onClick={onQuickToggleTouch}
            className={`flex items-center gap-1.5 px-2.5 py-2 sm:py-2.5 rounded-xl border text-xs font-bold transition cursor-pointer whitespace-nowrap shrink-0 ${
              touchVisible
                ? 'bg-cyan-500/20 border-cyan-400 text-cyan-200 shadow-[0_0_12px_rgba(0,240,255,0.28)]'
                : 'bg-slate-950/90 hover:bg-slate-800 border-slate-700 text-slate-300'
            }`}
            title="Activar/ocultar controles táctiles para iPad"
          >
            <Gamepad2 className="w-4 h-4 text-cyan-300" />
            <span className="hidden md:inline">{touchVisible ? 'IPAD ON' : 'TÁCTIL'}</span>
          </button>

          <button
            onClick={onOpenControls}
            className="p-2 sm:p-2.5 bg-slate-950/90 hover:bg-slate-800 border border-cyan-500/40 hover:border-cyan-400 text-cyan-300 rounded-xl transition cursor-pointer"
            title="Configurar controles de teclado y táctil iPad"
          >
            <Keyboard className="w-4 h-4" />
          </button>

          {onCycleBgm && (
            <button
              type="button"
              onClick={() => {
                soundManager.playClick();
                onCycleBgm();
              }}
              className="flex items-center gap-1.5 px-2.5 py-2 sm:py-2.5 bg-slate-950/90 hover:bg-slate-800 border border-purple-500/50 hover:border-purple-400 text-purple-300 rounded-xl text-xs font-bold transition cursor-pointer whitespace-nowrap shrink-0"
              title="Cambiar emisora de música synth"
            >
              <Music className="w-4 h-4 text-purple-400" />
              <span className="hidden lg:inline">{currentBgmLabel}</span>
            </button>
          )}

          <button
            onClick={onToggleMute}
            className="p-2 sm:p-2.5 bg-slate-950/90 hover:bg-slate-800 border border-slate-700 text-slate-300 rounded-xl transition cursor-pointer"
            title={isMuted ? 'Activar sonido' : 'Silenciar sonido'}
          >
            {isMuted ? <VolumeX className="w-4 h-4 text-red-400" /> : <Volume2 className="w-4 h-4 text-cyan-400" />}
          </button>

          {onOpenUpgrades && (
            <button
              onClick={onOpenUpgrades}
              className="flex items-center gap-1.5 px-2.5 sm:px-3 py-2 sm:py-2.5 bg-slate-950/90 hover:bg-slate-800 border border-emerald-500/60 hover:border-emerald-400 text-emerald-300 rounded-xl text-xs font-bold transition cursor-pointer tabular-nums"
              title="Bio-Forja: Mejoras de Personaje"
            >
              <ArrowUpCircle className="w-4 h-4 text-emerald-400" />
              <span className="hidden lg:inline">BIO NV {bioRank}</span>
            </button>
          )}

          <button
            onClick={onOpenShop}
            className="flex items-center gap-1.5 px-3 py-2 sm:py-2.5 bg-slate-950/90 hover:bg-slate-800 border border-amber-500/60 hover:border-amber-400 text-amber-400 rounded-xl text-xs font-bold transition cursor-pointer"
            title={`Abrir Armería Apex [${formatKeyCode(controls.interact)}]`}
          >
            <ShoppingBag className="w-4 h-4" />
            <span className="hidden sm:inline">TIENDA</span>
          </button>

          <button
            onClick={onPause}
            className="p-2 sm:p-2.5 bg-slate-950/90 hover:bg-slate-800 border border-slate-700 text-slate-300 rounded-xl transition cursor-pointer"
            title="Pausar juego [Esc]"
          >
            <Pause className="w-4 h-4 text-slate-200" />
          </button>
        </div>
      </div>

      {/* Multi-Touch iPad / Tablet Control Deck */}
      {touchVisible && (
        <TouchPad
          context="COMBAT"
          settings={touchSettings}
          stats={stats}
          onVirtualAction={onVirtualAction}
          onVirtualMoveVector={onVirtualMoveVector}
          onTriggerDash={onTriggerDash}
          onTriggerApex={onTriggerApex}
          onCycleWeapon={onCycleWeapon}
          onReloadWeapon={onReloadWeapon}
        />
      )}

      {/* Three.js Mandatory Unified Collapsible Bottom Dock */}
      <div className={`w-full flex flex-col items-center pointer-events-auto ${touchVisible ? 'pb-1' : ''}`}>
        {/* Toggle Collapse Button */}
        <button
          onClick={() => setDockCollapsed(!dockCollapsed)}
          className="flex items-center gap-1.5 px-3 py-1 bg-slate-950/90 border border-slate-800 text-slate-400 hover:text-white rounded-t-lg text-[10px] tracking-wider transition cursor-pointer"
        >
          {dockCollapsed ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          <span>{dockCollapsed ? 'MOSTRAR DOCK' : 'OCULTAR DOCK'}</span>
        </button>

        {/* Collapsible Dock Container */}
        {!dockCollapsed && (
          <div
            className={`w-full bg-slate-950/95 border border-cyan-500/40 rounded-xl p-2 sm:p-2.5 shadow-[0_0_20px_rgba(0,240,255,0.2)] flex flex-wrap items-center justify-between gap-2 sm:gap-3 text-xs ${
              touchVisible ? 'max-w-[290px] sm:max-w-md' : 'max-w-3xl'
            }`}
          >
            {/* Active Weapon Indicator, Magazine & Thermal Heat */}
            <div className="flex flex-wrap items-center gap-2 sm:gap-3">
              <button
                onClick={onCycleWeapon}
                className="flex items-center gap-2 px-3 py-1.5 bg-slate-900 hover:bg-slate-800 border border-slate-700 rounded-lg text-slate-200 transition cursor-pointer whitespace-nowrap shrink-0"
              >
                <div
                  className="w-3 h-3 rounded-full"
                  style={{ backgroundColor: currentWeaponInfo.glowColor }}
                />
                <span className="font-bold">{currentWeaponInfo.name}</span>
                <span className="text-[10px] text-cyan-400 font-mono">[{formatKeyCode(controls.cycleWeapon)}]</span>
              </button>

              {/* Magazine + Reload / Thermal Gauge */}
              <div className="flex items-center gap-2 px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-700/80">
                <div className="flex flex-col min-w-[78px]">
                  <div className="flex items-center justify-between gap-1.5 text-[10px] font-black tabular-nums">
                    <span className={stats.reloading ? 'text-cyan-300' : 'text-white'}>
                      {stats.reloading
                        ? 'RECARGANDO...'
                        : `${stats.ammo ?? stats.maxAmmo ?? 20}/${stats.maxAmmo ?? 20}`}
                    </span>
                    <span className="flex items-center gap-0.5 text-amber-300">
                      <Flame className="w-2.5 h-2.5" />
                      {Math.round(stats.weaponHeat ?? 0)}%
                    </span>
                  </div>
                  <div className="w-full h-1.5 mt-0.5 rounded-full bg-slate-950 overflow-hidden border border-slate-800">
                    {stats.reloading ? (
                      <div
                        className="h-full bg-gradient-to-r from-cyan-400 to-emerald-400 transition-all duration-75"
                        style={{ width: `${Math.round((stats.reloadProgress ?? 0) * 100)}%` }}
                      />
                    ) : (
                      <div
                        className="h-full bg-gradient-to-r from-emerald-400 via-amber-400 to-rose-500 transition-all duration-75"
                        style={{ width: `${Math.min(100, Math.round(stats.weaponHeat ?? 0))}%` }}
                      />
                    )}
                  </div>
                </div>

                {onReloadWeapon && (
                  <button
                    type="button"
                    onClick={onReloadWeapon}
                    disabled={
                      !!stats.reloading ||
                      ((stats.ammo ?? 1) >= (stats.maxAmmo ?? 1) && (stats.weaponHeat ?? 0) < 18)
                    }
                    className="flex items-center gap-1 px-2 py-1 rounded bg-cyan-500/20 hover:bg-cyan-500/35 disabled:opacity-40 border border-cyan-400/60 text-cyan-200 font-black text-[10px] transition cursor-pointer whitespace-nowrap shrink-0"
                    title={`Recargar arma [${formatKeyCode(controls.reload)}]`}
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>[{formatKeyCode(controls.reload)}]</span>
                  </button>
                )}
              </div>

              <span className="text-[11px] text-slate-400 hidden lg:inline">
                Daño: <span className="text-white font-bold tabular-nums">{currentWeaponInfo.damage}</span>
              </span>
              {stats.isCrouching && (
                <span className="px-2 py-0.5 rounded bg-emerald-500/20 border border-emerald-400/60 text-emerald-300 font-bold text-[10px]">
                  AGACHADO
                </span>
              )}
            </div>

            {/* Bombs & Drone Indicators */}
            <div className="flex items-center gap-2">
              <span className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-sky-950 border border-sky-500/40 text-sky-300 font-bold text-[10px] tabular-nums">
                DRON NV.{stats.droneLevel}
              </span>
              {stats.apexCharge >= 100 && onTriggerApex && (
                <button
                  type="button"
                  onClick={onTriggerApex}
                  className="px-3 py-1.5 rounded-lg bg-gradient-to-r from-amber-400 to-yellow-300 hover:from-amber-300 hover:to-yellow-200 text-slate-950 font-black text-xs transition cursor-pointer whitespace-nowrap shrink-0"
                >
                  ⚡ APEX [R]
                </button>
              )}
              <button
                onClick={() => {
                  onVirtualAction('bomb', true);
                  setTimeout(() => onVirtualAction('bomb', false), 80);
                }}
                disabled={stats.bombsCount <= 0}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-orange-600/30 hover:bg-orange-600/50 disabled:opacity-40 border border-orange-500/60 rounded-lg text-orange-300 font-bold transition cursor-pointer whitespace-nowrap shrink-0"
              >
                <Bomb className="w-3.5 h-3.5" />
                <span>BOMBA [{formatKeyCode(controls.bomb)}] ({stats.bombsCount})</span>
              </button>
            </div>

            {/* Suit & Quick Hint */}
            <div className="text-[11px] text-slate-400 hidden md:flex items-center gap-2">
              <span className="text-cyan-400">
                {formatKeyCode(controls.moveForward)}/{formatKeyCode(controls.moveBackward)}/{formatKeyCode(controls.moveLeft)}/{formatKeyCode(controls.moveRight)}
              </span>{' '}
              3D · <span className="text-sky-300">Shift</span> Dash ·{' '}
              <span className="text-amber-300">R</span> Apex ·{' '}
              <span className="text-cyan-400">{formatKeyCode(controls.jump)}</span> {stats.maxJumps}x Salto ·{' '}
              <span className="text-pink-400">{formatKeyCode(controls.shoot)}</span> Disparo
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
