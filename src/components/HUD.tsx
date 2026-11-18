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
} from 'lucide-react';
import { ControlAction, ControlBindings, PlayerStats } from '../game/types';
import { WEAPONS } from '../game/constants';
import { formatKeyCode } from '../game/controls';

interface HUDProps {
  stats: PlayerStats;
  controls: ControlBindings;
  bossData?: { hp: number; maxHp: number; name: string };
  sector: number;
  sectorTitle: string;
  isMuted: boolean;
  onToggleMute: () => void;
  onOpenShop: () => void;
  onOpenControls: () => void;
  onPause: () => void;
  onCycleWeapon: () => void;
  onVirtualAction: (action: ControlAction, pressed: boolean) => void;
}

export const HUD: React.FC<HUDProps> = ({
  stats,
  controls,
  bossData,
  sector,
  sectorTitle,
  isMuted,
  onToggleMute,
  onOpenShop,
  onOpenControls,
  onPause,
  onCycleWeapon,
  onVirtualAction,
}) => {
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const currentWeaponInfo = WEAPONS[stats.currentWeapon] || WEAPONS.BLASTER;

  const hpPercent = Math.max(0, Math.min(100, (stats.hp / stats.maxHp) * 100));
  const shieldPercent = Math.max(0, Math.min(100, (stats.shield / stats.maxShield) * 100));

  return (
    <div className="absolute inset-0 pointer-events-none z-20 flex flex-col justify-between p-3 sm:p-5 select-none font-mono">
      {/* Top Perimeter Status Clusters */}
      <div className="w-full flex items-start justify-between gap-3">
        {/* Left Status: Health, Shield & Sector */}
        <div className="flex flex-col gap-1.5 pointer-events-auto bg-slate-950/90 border border-cyan-500/40 p-2.5 sm:p-3 rounded-xl shadow-[0_0_15px_rgba(0,240,255,0.15)] min-w-[220px] sm:min-w-[275px]">
          {/* Player Name & Sector Badge */}
          <div className="flex items-center justify-between gap-2 text-xs mb-1">
            <span className="text-cyan-400 font-bold tracking-wider">
              SECTOR {sector < 10 ? `0${sector}` : sector}/40
            </span>
            <span className="text-amber-300 text-[10px] font-bold truncate max-w-[120px]" title={sectorTitle}>
              {stats.playerName}
            </span>
          </div>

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
        </div>

        {/* Center: Boss Bar if active */}
        {bossData && bossData.hp > 0 && (
          <div className="flex flex-col items-center pointer-events-auto bg-slate-950/95 border-2 border-red-500/70 px-4 py-2 rounded-xl shadow-[0_0_25px_rgba(255,0,85,0.3)] min-w-[280px] sm:min-w-[360px]">
            <div className="flex items-center justify-between w-full text-xs font-bold text-red-400 mb-1">
              <span>⚠ {bossData.name}</span>
              <span className="tabular-nums">
                {Math.max(0, Math.round(bossData.hp))} / {bossData.maxHp}
              </span>
            </div>
            <div className="w-full h-3 bg-slate-900 rounded-full overflow-hidden border border-red-500/50">
              <div
                className="h-full bg-gradient-to-r from-red-600 via-pink-600 to-amber-500 transition-all duration-100"
                style={{ width: `${Math.max(0, Math.min(100, (bossData.hp / bossData.maxHp) * 100))}%` }}
              />
            </div>
          </div>
        )}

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
            onClick={onOpenControls}
            className="p-2 sm:p-2.5 bg-slate-950/90 hover:bg-slate-800 border border-cyan-500/40 hover:border-cyan-400 text-cyan-300 rounded-xl transition cursor-pointer"
            title="Configurar controles de teclado"
          >
            <Keyboard className="w-4 h-4" />
          </button>

          <button
            onClick={onToggleMute}
            className="p-2 sm:p-2.5 bg-slate-950/90 hover:bg-slate-800 border border-slate-700 text-slate-300 rounded-xl transition cursor-pointer"
            title={isMuted ? 'Activar sonido' : 'Silenciar sonido'}
          >
            {isMuted ? <VolumeX className="w-4 h-4 text-red-400" /> : <Volume2 className="w-4 h-4 text-cyan-400" />}
          </button>

          <button
            onClick={onOpenShop}
            className="flex items-center gap-1.5 px-3 py-2 sm:py-2.5 bg-slate-950/90 hover:bg-slate-800 border border-amber-500/60 hover:border-amber-400 text-amber-400 rounded-xl text-xs font-bold transition cursor-pointer"
            title={`Abrir Tienda Apex [${formatKeyCode(controls.interact)}]`}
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

      {/* Touch Screen Controls for Mobile/Tablet */}
      <div className="w-full flex justify-between items-end pb-16 sm:pb-2 pointer-events-none">
        {/* Left 4-Way 3D Touch D-Pad */}
        <div className="pointer-events-auto grid grid-cols-3 gap-1.5 w-40 select-none touch-none">
          <div />
          <button
            onPointerDown={(e) => {
              e.preventDefault();
              onVirtualAction('moveForward', true);
            }}
            onPointerUp={(e) => {
              e.preventDefault();
              onVirtualAction('moveForward', false);
            }}
            onPointerLeave={() => onVirtualAction('moveForward', false)}
            onPointerCancel={() => onVirtualAction('moveForward', false)}
            className="h-12 bg-slate-900/90 border-2 border-cyan-400 text-cyan-300 rounded-xl flex items-center justify-center font-black text-lg active:bg-cyan-500/40 active:scale-95 shadow-[0_0_12px_rgba(0,240,255,0.25)] transition"
            title={`Adelante [${formatKeyCode(controls.moveForward)}]`}
          >
            ▲
          </button>
          <div />
          <button
            onPointerDown={(e) => {
              e.preventDefault();
              onVirtualAction('moveLeft', true);
            }}
            onPointerUp={(e) => {
              e.preventDefault();
              onVirtualAction('moveLeft', false);
            }}
            onPointerLeave={() => onVirtualAction('moveLeft', false)}
            onPointerCancel={() => onVirtualAction('moveLeft', false)}
            className="h-12 bg-slate-900/90 border-2 border-cyan-400 text-cyan-300 rounded-xl flex items-center justify-center font-black text-lg active:bg-cyan-500/40 active:scale-95 shadow-[0_0_12px_rgba(0,240,255,0.25)] transition"
            title={`Izquierda [${formatKeyCode(controls.moveLeft)}]`}
          >
            ◀
          </button>
          <button
            onPointerDown={(e) => {
              e.preventDefault();
              onVirtualAction('moveBackward', true);
            }}
            onPointerUp={(e) => {
              e.preventDefault();
              onVirtualAction('moveBackward', false);
            }}
            onPointerLeave={() => onVirtualAction('moveBackward', false)}
            onPointerCancel={() => onVirtualAction('moveBackward', false)}
            className="h-12 bg-slate-900/90 border-2 border-cyan-400 text-cyan-300 rounded-xl flex items-center justify-center font-black text-lg active:bg-cyan-500/40 active:scale-95 shadow-[0_0_12px_rgba(0,240,255,0.25)] transition"
            title={`Atrás [${formatKeyCode(controls.moveBackward)}]`}
          >
            ▼
          </button>
          <button
            onPointerDown={(e) => {
              e.preventDefault();
              onVirtualAction('moveRight', true);
            }}
            onPointerUp={(e) => {
              e.preventDefault();
              onVirtualAction('moveRight', false);
            }}
            onPointerLeave={() => onVirtualAction('moveRight', false)}
            onPointerCancel={() => onVirtualAction('moveRight', false)}
            className="h-12 bg-slate-900/90 border-2 border-cyan-400 text-cyan-300 rounded-xl flex items-center justify-center font-black text-lg active:bg-cyan-500/40 active:scale-95 shadow-[0_0_12px_rgba(0,240,255,0.25)] transition"
            title={`Derecha [${formatKeyCode(controls.moveRight)}]`}
          >
            ▶
          </button>
        </div>

        {/* Right Touch Actions */}
        <div className="pointer-events-auto flex items-end gap-2 select-none touch-none">
          {/* Weapon Swap */}
          <button
            onPointerDown={(e) => {
              e.preventDefault();
              onCycleWeapon();
            }}
            className="w-12 h-12 bg-slate-900/90 border-2 border-amber-400 text-amber-300 rounded-xl flex items-center justify-center text-lg active:scale-95 transition"
            title={`Cambiar Arma [${formatKeyCode(controls.cycleWeapon)}]`}
          >
            🔄
          </button>

          {/* Bomb */}
          <button
            onPointerDown={(e) => {
              e.preventDefault();
              onVirtualAction('bomb', true);
            }}
            onPointerUp={(e) => {
              e.preventDefault();
              onVirtualAction('bomb', false);
            }}
            className="w-12 h-12 bg-slate-900/90 border-2 border-orange-500 text-orange-400 rounded-xl flex items-center justify-center text-lg active:scale-95 transition"
            title={`Lanzar Bomba [${formatKeyCode(controls.bomb)}]`}
          >
            💣
          </button>

          {/* Shoot */}
          <button
            onPointerDown={(e) => {
              e.preventDefault();
              onVirtualAction('shoot', true);
            }}
            onPointerUp={(e) => {
              e.preventDefault();
              onVirtualAction('shoot', false);
            }}
            onPointerCancel={() => onVirtualAction('shoot', false)}
            className="w-16 h-16 bg-gradient-to-br from-pink-600 to-rose-700 border-2 border-pink-400 text-white rounded-2xl flex items-center justify-center text-2xl active:scale-95 shadow-[0_0_15px_rgba(255,0,127,0.4)] transition"
            title={`Disparar [${formatKeyCode(controls.shoot)}]`}
          >
            🔫
          </button>

          {/* Crouch */}
          <button
            onPointerDown={(e) => {
              e.preventDefault();
              onVirtualAction('crouch', true);
            }}
            onPointerUp={(e) => {
              e.preventDefault();
              onVirtualAction('crouch', false);
            }}
            onPointerLeave={() => onVirtualAction('crouch', false)}
            onPointerCancel={() => onVirtualAction('crouch', false)}
            className={`w-12 h-12 rounded-xl border-2 flex items-center justify-center text-lg font-black active:scale-95 transition ${
              stats.isCrouching
                ? 'bg-emerald-500/40 border-emerald-300 text-white shadow-[0_0_14px_rgba(16,185,129,0.45)]'
                : 'bg-slate-900/90 border-emerald-500/70 text-emerald-300'
            }`}
            title={`Agacharse [${formatKeyCode(controls.crouch)}]`}
          >
            ⬇
          </button>

          {/* Jump */}
          <button
            onPointerDown={(e) => {
              e.preventDefault();
              onVirtualAction('jump', true);
            }}
            onPointerUp={(e) => {
              e.preventDefault();
              onVirtualAction('jump', false);
            }}
            onPointerLeave={() => onVirtualAction('jump', false)}
            onPointerCancel={() => onVirtualAction('jump', false)}
            className="w-14 h-14 bg-gradient-to-br from-emerald-600 to-teal-700 border-2 border-emerald-400 text-white rounded-2xl flex items-center justify-center text-xl font-black active:scale-95 shadow-[0_0_15px_rgba(16,185,129,0.3)] transition"
            title={`Saltar [${formatKeyCode(controls.jump)}]`}
          >
            ⬆
          </button>
        </div>
      </div>

      {/* Three.js Mandatory Unified Collapsible Bottom Dock */}
      <div className="w-full flex flex-col items-center pointer-events-auto">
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
          <div className="w-full max-w-3xl bg-slate-950/95 border border-cyan-500/40 rounded-xl p-2.5 shadow-[0_0_20px_rgba(0,240,255,0.2)] flex flex-wrap items-center justify-between gap-3 text-xs">
            {/* Active Weapon Indicator */}
            <div className="flex items-center gap-3">
              <button
                onClick={onCycleWeapon}
                className="flex items-center gap-2 px-3 py-1.5 bg-slate-900 hover:bg-slate-800 border border-slate-700 rounded-lg text-slate-200 transition cursor-pointer"
              >
                <div
                  className="w-3 h-3 rounded-full"
                  style={{ backgroundColor: currentWeaponInfo.glowColor }}
                />
                <span className="font-bold">{currentWeaponInfo.name}</span>
                <span className="text-[10px] text-cyan-400 font-mono">[{formatKeyCode(controls.cycleWeapon)}]</span>
              </button>
              <span className="text-[11px] text-slate-400 hidden sm:inline">
                Daño: <span className="text-white font-bold">{currentWeaponInfo.damage}</span>
              </span>
              {stats.isCrouching && (
                <span className="px-2 py-0.5 rounded bg-emerald-500/20 border border-emerald-400/60 text-emerald-300 font-bold text-[10px]">
                  AGACHADO
                </span>
              )}
            </div>

            {/* Bombs Indicator */}
            <div className="flex items-center gap-2">
              <button
                onClick={() => {
                  onVirtualAction('bomb', true);
                  setTimeout(() => onVirtualAction('bomb', false), 80);
                }}
                disabled={stats.bombsCount <= 0}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-orange-600/30 hover:bg-orange-600/50 disabled:opacity-40 border border-orange-500/60 rounded-lg text-orange-300 font-bold transition cursor-pointer"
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
              3D · <span className="text-emerald-400">{formatKeyCode(controls.crouch)}</span> Agachar ·{' '}
              <span className="text-cyan-400">{formatKeyCode(controls.jump)}</span> {stats.maxJumps}x Salto ·{' '}
              <span className="text-pink-400">{formatKeyCode(controls.shoot)}</span> Disparo
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
