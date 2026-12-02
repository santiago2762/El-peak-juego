/**
 * Multi-Touch Ergonomic iPad & Tablet Control Deck
 * Supports 360-degree analog virtual joystick + D-pad toggle, pointer-capture multi-touch,
 * Combat, Orbital Plaza, Drivable Hoverbike, and Sports Shootout modes.
 * Zero backdrop-filter over WebGL canvas.
 */

import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Bomb,
  Crosshair,
  Flame,
  Footprints,
  Hand,
  LogOut,
  RefreshCw,
  RotateCcw,
  Sparkles,
  Wind,
  Zap,
} from 'lucide-react';
import {
  ControlAction,
  HubInteractableId,
  HubNearbyTarget,
  HubSportsState,
  PlayerStats,
  TouchControlsSettings,
} from '../game/types';
import { soundManager } from '../audio/soundManager';

export type TouchPadContext = 'COMBAT' | 'HUB' | 'HOVERBIKE' | 'SPORTS' | 'RC_CAR';

interface TouchPadProps {
  context: TouchPadContext;
  settings: TouchControlsSettings;
  stats: PlayerStats;
  nearbyTarget?: HubNearbyTarget | null;
  sportsState?: HubSportsState;
  rcBoostCharge?: number;
  onVirtualAction: (action: ControlAction, pressed: boolean) => void;
  onVirtualMoveVector: (x: number, z: number) => void;
  onVirtualHoverbikeTurbo?: (active: boolean) => void;
  onTriggerDash?: () => void;
  onTriggerApex?: () => void;
  onCycleWeapon?: () => void;
  onReloadWeapon?: () => void;
  onInteractTarget?: (id: HubInteractableId) => void;
  onDismountHoverbike?: () => void;
  onConfirmSportAction?: () => void;
  onSetSportAim?: (offset: number) => void;
  onTriggerRcBoost?: () => void;
  onExitRcRace?: () => void;
}

export const TouchPad: React.FC<TouchPadProps> = ({
  context,
  settings,
  stats,
  nearbyTarget,
  sportsState,
  rcBoostCharge,
  onVirtualAction,
  onVirtualMoveVector,
  onVirtualHoverbikeTurbo,
  onTriggerDash,
  onTriggerApex,
  onCycleWeapon,
  onReloadWeapon,
  onInteractTarget,
  onDismountHoverbike,
  onConfirmSportAction,
  onSetSportAim,
  onTriggerRcBoost,
  onExitRcRace,
}) => {
  const stickBaseRef = useRef<HTMLDivElement>(null);
  const stickPointerIdRef = useRef<number | null>(null);
  const [knobOffset, setKnobOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [stickActive, setStickActive] = useState(false);

  // Tap-to-toggle crouch state for comfortable two-thumb iPad gameplay in Combat
  const [crouchLocked, setCrouchLocked] = useState(false);

  // Release joystick & crouch cleanly on unmount or mode change
  useEffect(() => {
    return () => {
      onVirtualMoveVector(0, 0);
      onVirtualHoverbikeTurbo?.(false);
    };
  }, [context, onVirtualMoveVector, onVirtualHoverbikeTurbo]);

  useEffect(() => {
    if (context !== 'COMBAT' && crouchLocked) {
      setCrouchLocked(false);
      onVirtualAction('crouch', false);
    }
  }, [context, crouchLocked, onVirtualAction]);

  const sizeConfig =
    settings.scale === 'LARGE'
      ? {
          joyPx: 148,
          knobPx: 62,
          maxRadius: 50,
          dpadBtn: 'h-14 text-xl',
          dpadWidth: 'w-48',
          primaryBtn: 'w-24 h-24 text-sm',
          secondaryBtn: 'w-16 h-16 text-xs',
          miniBtn: 'w-14 h-14 text-xs',
        }
      : settings.scale === 'COMPACT'
      ? {
          joyPx: 112,
          knobPx: 48,
          maxRadius: 36,
          dpadBtn: 'h-11 text-base',
          dpadWidth: 'w-36',
          primaryBtn: 'w-16 h-16 text-xs',
          secondaryBtn: 'w-12 h-12 text-[11px]',
          miniBtn: 'w-11 h-11 text-[10px]',
        }
      : {
          // IPAD default ergonomic scale
          joyPx: 132,
          knobPx: 54,
          maxRadius: 44,
          dpadBtn: 'h-13 text-lg',
          dpadWidth: 'w-44',
          primaryBtn: 'w-20 h-20 text-xs',
          secondaryBtn: 'w-14 h-14 text-xs',
          miniBtn: 'w-12 h-12 text-[11px]',
        };

  const updateStickFromClient = (clientX: number, clientY: number) => {
    const el = stickBaseRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const dx = clientX - cx;
    const dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    const maxR = sizeConfig.maxRadius;
    const clampedDist = Math.min(dist, maxR);
    const angle = Math.atan2(dy, dx);
    const ox = dist > 0.001 ? Math.cos(angle) * clampedDist : 0;
    const oy = dist > 0.001 ? Math.sin(angle) * clampedDist : 0;

    setKnobOffset({ x: ox, y: oy });

    const norm = clampedDist / maxR;
    if (norm < 0.14) {
      onVirtualMoveVector(0, 0);
    } else {
      const scaled = (norm - 0.14) / 0.86;
      const nx = (ox / (clampedDist || 1)) * scaled;
      const nz = (oy / (clampedDist || 1)) * scaled;
      onVirtualMoveVector(nx, nz);
    }
  };

  const releaseStick = (e?: React.PointerEvent<HTMLDivElement>) => {
    if (e && stickPointerIdRef.current !== null && e.pointerId !== stickPointerIdRef.current) {
      return;
    }
    stickPointerIdRef.current = null;
    setStickActive(false);
    setKnobOffset({ x: 0, y: 0 });
    onVirtualMoveVector(0, 0);
  };

  const bindHoldAction = (action: ControlAction) => ({
    onPointerDown: (e: React.PointerEvent<HTMLButtonElement>) => {
      e.preventDefault();
      e.stopPropagation();
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // ignore if unsupported
      }
      onVirtualAction(action, true);
    },
    onPointerUp: (e: React.PointerEvent<HTMLButtonElement>) => {
      e.preventDefault();
      e.stopPropagation();
      onVirtualAction(action, false);
    },
    onPointerCancel: (e: React.PointerEvent<HTMLButtonElement>) => {
      e.preventDefault();
      onVirtualAction(action, false);
    },
  });

  const dashReady = stats.dashCooldown <= 0.05;
  const apexReady = stats.apexCharge >= 100 && stats.apexActiveTimer <= 0;
  const isSoccer = sportsState?.activeMode === 'SOCCER_PENALTY';

  return (
    <div
      className="fixed inset-x-0 bottom-0 z-30 pointer-events-none select-none touch-none px-4 sm:px-6 flex items-end justify-between gap-4 font-mono"
      style={{
        opacity: settings.opacity,
        paddingBottom: 'max(0.85rem, env(safe-area-inset-bottom))',
        paddingLeft: 'max(1rem, env(safe-area-inset-left))',
        paddingRight: 'max(1rem, env(safe-area-inset-right))',
      }}
    >
      {/* LEFT THUMB ZONE: 360° Joystick, D-Pad, or Sports Goal Aim */}
      <div className="pointer-events-auto touch-none select-none flex flex-col items-start gap-2">
        {context === 'SPORTS' ? (
          isSoccer && onSetSportAim ? (
            <div className="bg-slate-950/90 border-2 border-cyan-500/55 rounded-2xl p-2.5 flex flex-col gap-2 shadow-[0_0_24px_rgba(0,240,255,0.2)]">
              <div className="text-[10px] font-black text-cyan-300 tracking-wider text-center">
                APUNTAR AL ARCO
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  {...bindHoldAction('moveLeft')}
                  className="px-3.5 py-3 rounded-xl bg-slate-900 border-2 border-cyan-400 text-cyan-200 font-black text-xs active:bg-cyan-500/35 active:scale-95 transition"
                >
                  ◀ IZQ
                </button>
                <button
                  type="button"
                  onPointerDown={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    onSetSportAim(0);
                  }}
                  className="px-3 py-3 rounded-xl bg-slate-900 border border-slate-600 text-slate-200 font-black text-xs active:bg-slate-700 active:scale-95 transition"
                >
                  CENTRO
                </button>
                <button
                  type="button"
                  {...bindHoldAction('moveRight')}
                  className="px-3.5 py-3 rounded-xl bg-slate-900 border-2 border-cyan-400 text-cyan-200 font-black text-xs active:bg-cyan-500/35 active:scale-95 transition"
                >
                  DER ▶
                </button>
              </div>
            </div>
          ) : (
            <div />
          )
        ) : settings.movementStyle === 'JOYSTICK' ? (
          <div className="flex flex-col items-center gap-1.5">
            <div
              ref={stickBaseRef}
              onPointerDown={(e) => {
                e.preventDefault();
                e.stopPropagation();
                stickPointerIdRef.current = e.pointerId;
                setStickActive(true);
                try {
                  e.currentTarget.setPointerCapture(e.pointerId);
                } catch {
                  // ignore capture errors
                }
                updateStickFromClient(e.clientX, e.clientY);
              }}
              onPointerMove={(e) => {
                if (stickPointerIdRef.current !== e.pointerId) return;
                e.preventDefault();
                updateStickFromClient(e.clientX, e.clientY);
              }}
              onPointerUp={releaseStick}
              onPointerCancel={releaseStick}
              className={`relative rounded-full border-2 flex items-center justify-center transition-colors ${
                stickActive
                  ? 'bg-slate-950/90 border-cyan-400 shadow-[0_0_28px_rgba(0,240,255,0.4)]'
                  : 'bg-slate-950/80 border-cyan-500/55 shadow-[0_0_18px_rgba(0,240,255,0.18)]'
              }`}
              style={{ width: sizeConfig.joyPx, height: sizeConfig.joyPx }}
            >
              {/* Inner Crosshair Guides */}
              <div className="absolute inset-3 rounded-full border border-cyan-400/20 pointer-events-none" />
              <span className="absolute top-1.5 text-[9px] font-black text-cyan-400/60 pointer-events-none">▲</span>
              <span className="absolute bottom-1.5 text-[9px] font-black text-cyan-400/60 pointer-events-none">▼</span>
              <span className="absolute left-2 text-[9px] font-black text-cyan-400/60 pointer-events-none">◀</span>
              <span className="absolute right-2 text-[9px] font-black text-cyan-400/60 pointer-events-none">▶</span>

              {/* Draggable Thumb Knob */}
              <div
                className={`rounded-full border-2 pointer-events-none flex items-center justify-center ${
                  stickActive
                    ? 'bg-gradient-to-br from-cyan-400 to-blue-500 border-white shadow-[0_0_20px_rgba(0,240,255,0.8)]'
                    : 'bg-gradient-to-br from-cyan-500/80 to-slate-800 border-cyan-300'
                }`}
                style={{
                  width: sizeConfig.knobPx,
                  height: sizeConfig.knobPx,
                  transform: `translate(${knobOffset.x}px, ${knobOffset.y}px)`,
                }}
              >
                <div className="w-3 h-3 rounded-full bg-white/80" />
              </div>
            </div>
            <span className="text-[9px] font-bold text-cyan-300/80 tracking-widest uppercase">
              {context === 'RC_CAR'
                ? 'VOLANTE / ACELERAR'
                : context === 'HOVERBIKE'
                ? 'CONDUCIR'
                : 'MOVIMIENTO 360°'}
            </span>
          </div>
        ) : (
          <div className={`grid grid-cols-3 gap-1.5 ${sizeConfig.dpadWidth}`}>
            <div />
            <button
              type="button"
              {...bindHoldAction('moveForward')}
              className={`${sizeConfig.dpadBtn} rounded-xl bg-slate-950/90 border-2 border-cyan-400 text-cyan-300 font-black flex items-center justify-center active:bg-cyan-500/40 active:scale-95 transition`}
            >
              ▲
            </button>
            <div />
            <button
              type="button"
              {...bindHoldAction('moveLeft')}
              className={`${sizeConfig.dpadBtn} rounded-xl bg-slate-950/90 border-2 border-cyan-400 text-cyan-300 font-black flex items-center justify-center active:bg-cyan-500/40 active:scale-95 transition`}
            >
              ◀
            </button>
            <button
              type="button"
              {...bindHoldAction('moveBackward')}
              className={`${sizeConfig.dpadBtn} rounded-xl bg-slate-950/90 border-2 border-cyan-400 text-cyan-300 font-black flex items-center justify-center active:bg-cyan-500/40 active:scale-95 transition`}
            >
              ▼
            </button>
            <button
              type="button"
              {...bindHoldAction('moveRight')}
              className={`${sizeConfig.dpadBtn} rounded-xl bg-slate-950/90 border-2 border-cyan-400 text-cyan-300 font-black flex items-center justify-center active:bg-cyan-500/40 active:scale-95 transition`}
            >
              ▶
            </button>
          </div>
        )}
      </div>

      {/* RIGHT THUMB ZONE: Ergonomic Context-Specific Action Cluster */}
      <div className="pointer-events-auto touch-none select-none flex flex-col items-end gap-2.5">
        {context === 'COMBAT' && (
          <>
            {/* Top Utility Arc: Swap Weapon, Bomb, Apex Ultimate */}
            <div className="flex items-center gap-2">
              {onTriggerApex && (
                <button
                  type="button"
                  onPointerDown={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    onTriggerApex();
                  }}
                  disabled={!apexReady && stats.apexActiveTimer <= 0}
                  className={`${sizeConfig.miniBtn} rounded-2xl border-2 flex flex-col items-center justify-center font-black active:scale-95 transition ${
                    stats.apexActiveTimer > 0
                      ? 'bg-amber-400 border-white text-slate-950 shadow-[0_0_20px_rgba(251,191,36,0.75)]'
                      : apexReady
                      ? 'bg-gradient-to-br from-amber-400 to-rose-500 border-yellow-200 text-slate-950 shadow-[0_0_20px_rgba(251,191,36,0.7)]'
                      : 'bg-slate-950/85 border-amber-500/40 text-amber-300/80'
                  }`}
                >
                  <Sparkles className="w-4 h-4" />
                  <span className="text-[9px] tabular-nums leading-none mt-0.5">
                    {stats.apexActiveTimer > 0
                      ? `${stats.apexActiveTimer.toFixed(0)}s`
                      : apexReady
                      ? 'APEX'
                      : `${Math.round(stats.apexCharge)}%`}
                  </span>
                </button>
              )}

              {onCycleWeapon && (
                <button
                  type="button"
                  onPointerDown={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    onCycleWeapon();
                  }}
                  className={`${sizeConfig.miniBtn} rounded-2xl bg-slate-950/90 border-2 border-amber-400/80 text-amber-300 flex flex-col items-center justify-center font-black active:scale-95 transition`}
                >
                  <RefreshCw className="w-4 h-4" />
                  <span className="text-[9px] leading-none mt-0.5">ARMA</span>
                </button>
              )}

              {onReloadWeapon && (
                <button
                  type="button"
                  onPointerDown={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    onReloadWeapon();
                  }}
                  disabled={
                    !!stats.reloading ||
                    ((stats.ammo ?? 1) >= (stats.maxAmmo ?? 1) && (stats.weaponHeat ?? 0) < 18)
                  }
                  className={`${sizeConfig.miniBtn} rounded-2xl border-2 flex flex-col items-center justify-center font-black active:scale-95 transition ${
                    stats.reloading
                      ? 'bg-cyan-500/30 border-cyan-300 text-cyan-100'
                      : 'bg-slate-950/90 border-cyan-400/80 text-cyan-300 disabled:opacity-45'
                  }`}
                >
                  <RotateCcw className="w-4 h-4" />
                  <span className="text-[9px] tabular-nums leading-none mt-0.5">
                    {stats.reloading
                      ? 'RECARG.'
                      : `${stats.ammo ?? stats.maxAmmo ?? 20}/${stats.maxAmmo ?? 20}`}
                  </span>
                </button>
              )}

              <button
                type="button"
                {...bindHoldAction('bomb')}
                disabled={stats.bombsCount <= 0}
                className={`${sizeConfig.miniBtn} rounded-2xl bg-slate-950/90 border-2 border-orange-500/85 text-orange-300 disabled:opacity-40 flex flex-col items-center justify-center font-black active:scale-95 transition`}
              >
                <Bomb className="w-4 h-4" />
                <span className="text-[9px] tabular-nums leading-none mt-0.5">
                  BOMBA ({stats.bombsCount})
                </span>
              </button>
            </div>

            {/* Bottom Main Combat Thumb Cluster: Crouch Toggle, Dash, Jump, Fire */}
            <div className="flex items-end gap-2.5">
              <button
                type="button"
                onPointerDown={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  const next = !crouchLocked;
                  setCrouchLocked(next);
                  onVirtualAction('crouch', next);
                }}
                className={`${sizeConfig.secondaryBtn} rounded-2xl border-2 flex flex-col items-center justify-center font-black active:scale-95 transition ${
                  crouchLocked || stats.isCrouching
                    ? 'bg-emerald-500/45 border-emerald-300 text-white shadow-[0_0_16px_rgba(16,185,129,0.55)]'
                    : 'bg-slate-950/90 border-emerald-500/65 text-emerald-300'
                }`}
              >
                <ArrowDown className="w-5 h-5" />
                <span className="text-[9px] leading-none mt-0.5">
                  {crouchLocked ? 'AGACHADO' : 'AGACHAR'}
                </span>
              </button>

              {onTriggerDash && (
                <button
                  type="button"
                  onPointerDown={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    onTriggerDash();
                  }}
                  disabled={!dashReady}
                  className={`${sizeConfig.secondaryBtn} rounded-2xl border-2 flex flex-col items-center justify-center font-black active:scale-95 transition ${
                    dashReady
                      ? 'bg-sky-500/30 border-sky-400 text-sky-200 shadow-[0_0_16px_rgba(56,189,248,0.45)]'
                      : 'bg-slate-950/85 border-slate-700 text-slate-500'
                  }`}
                >
                  <Wind className="w-5 h-5" />
                  <span className="text-[9px] tabular-nums leading-none mt-0.5">
                    {dashReady ? 'DASH' : `${stats.dashCooldown.toFixed(1)}s`}
                  </span>
                </button>
              )}

              <button
                type="button"
                {...bindHoldAction('jump')}
                className={`${sizeConfig.secondaryBtn} rounded-full bg-gradient-to-br from-emerald-500 to-teal-700 border-2 border-emerald-300 text-white flex flex-col items-center justify-center font-black active:scale-95 shadow-[0_0_18px_rgba(16,185,129,0.4)] transition`}
              >
                <ArrowUp className="w-5 h-5" />
                <span className="text-[9px] leading-none mt-0.5">
                  SALTO {stats.maxJumps > 2 ? `${stats.maxJumps}X` : ''}
                </span>
              </button>

              <button
                type="button"
                {...bindHoldAction('shoot')}
                className={`${sizeConfig.primaryBtn} rounded-full bg-gradient-to-br from-pink-500 via-rose-600 to-red-700 border-2 border-pink-300 text-white flex flex-col items-center justify-center font-black active:scale-95 shadow-[0_0_24px_rgba(244,63,94,0.55)] transition`}
              >
                <Crosshair className="w-6 h-6" />
                <span className="text-[10px] tracking-wider mt-0.5">DISPARAR</span>
              </button>
            </div>
          </>
        )}

        {context === 'HUB' && (
          <div className="flex flex-col items-end gap-2">
            {!sportsState?.nearbyBall && (
              <div className="flex items-center gap-2">
                {onCycleWeapon && (
                  <button
                    type="button"
                    onPointerDown={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      onCycleWeapon();
                    }}
                    className={`${sizeConfig.miniBtn} rounded-2xl bg-slate-950/90 border-2 border-amber-400/80 text-amber-300 flex flex-col items-center justify-center font-black active:scale-95 transition`}
                  >
                    <RefreshCw className="w-4 h-4" />
                    <span className="text-[9px] leading-none mt-0.5">ARMA</span>
                  </button>
                )}

                {onReloadWeapon && (
                  <button
                    type="button"
                    onPointerDown={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      onReloadWeapon();
                    }}
                    disabled={
                      !!stats.reloading ||
                      ((stats.ammo ?? 1) >= (stats.maxAmmo ?? 1) && (stats.weaponHeat ?? 0) < 18)
                    }
                    className={`${sizeConfig.miniBtn} rounded-2xl border-2 flex flex-col items-center justify-center font-black active:scale-95 transition ${
                      stats.reloading
                        ? 'bg-cyan-500/30 border-cyan-300 text-cyan-100'
                        : 'bg-slate-950/90 border-cyan-400/80 text-cyan-300 disabled:opacity-45'
                    }`}
                  >
                    <RotateCcw className="w-4 h-4" />
                    <span className="text-[9px] tabular-nums leading-none mt-0.5">
                      {stats.reloading ? 'RECARG.' : `${stats.ammo ?? stats.maxAmmo ?? 20}`}
                    </span>
                  </button>
                )}

                <button
                  type="button"
                  {...bindHoldAction('shoot')}
                  className={`${sizeConfig.miniBtn} rounded-2xl bg-gradient-to-br from-rose-500/90 to-pink-600/90 border-2 border-pink-300 text-white flex flex-col items-center justify-center font-black active:scale-95 shadow-[0_0_14px_rgba(244,63,94,0.45)] transition`}
                >
                  <Crosshair className="w-4 h-4" />
                  <span className="text-[9px] leading-none mt-0.5">PROBAR</span>
                </button>
              </div>
            )}

            <div className="flex items-end gap-2.5">
              {sportsState?.nearbyBall && (
                <button
                  type="button"
                  {...bindHoldAction('shoot')}
                  className={`${sizeConfig.secondaryBtn} rounded-2xl bg-gradient-to-br from-emerald-400 to-cyan-500 border-2 border-white text-slate-950 flex flex-col items-center justify-center font-black active:scale-95 shadow-[0_0_20px_rgba(16,185,129,0.5)] transition`}
                >
                  <Footprints className="w-5 h-5" />
                  <span className="text-[9px] leading-none mt-0.5">
                    {sportsState.nearbyBall === 'SOCCER' ? 'PATEAR' : 'TIRAR'}
                  </span>
                </button>
              )}

            {onTriggerDash && (
              <button
                type="button"
                onPointerDown={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  onTriggerDash();
                }}
                disabled={!dashReady}
                className={`${sizeConfig.secondaryBtn} rounded-2xl border-2 flex flex-col items-center justify-center font-black active:scale-95 transition ${
                  dashReady
                    ? 'bg-sky-500/30 border-sky-400 text-sky-200 shadow-[0_0_16px_rgba(56,189,248,0.45)]'
                    : 'bg-slate-950/85 border-slate-700 text-slate-500'
                }`}
              >
                <Wind className="w-5 h-5" />
                <span className="text-[9px] tabular-nums leading-none mt-0.5">
                  {dashReady ? 'DASH' : `${stats.dashCooldown.toFixed(1)}s`}
                </span>
              </button>
            )}

            <button
              type="button"
              {...bindHoldAction('jump')}
              className={`${sizeConfig.secondaryBtn} rounded-full bg-gradient-to-br from-emerald-500 to-teal-700 border-2 border-emerald-300 text-white flex flex-col items-center justify-center font-black active:scale-95 shadow-[0_0_18px_rgba(16,185,129,0.4)] transition`}
            >
              <ArrowUp className="w-5 h-5" />
              <span className="text-[9px] leading-none mt-0.5">SALTAR</span>
            </button>

            <button
              type="button"
              onPointerDown={(e) => {
                e.preventDefault();
                e.stopPropagation();
                soundManager.playClick();
                onInteractTarget?.(nearbyTarget?.id || 'SHOP_KIOSK');
              }}
              className={`${sizeConfig.primaryBtn} rounded-full border-2 flex flex-col items-center justify-center text-center px-1.5 font-black active:scale-95 transition ${
                nearbyTarget
                  ? 'bg-gradient-to-br from-amber-400 to-orange-500 border-white text-slate-950 shadow-[0_0_24px_rgba(251,191,36,0.55)]'
                  : 'bg-slate-900/95 border-amber-400/75 text-amber-300'
              }`}
            >
              <Hand className="w-5 h-5" />
              <span className="text-[9px] leading-tight mt-0.5 line-clamp-2">
                {nearbyTarget ? 'ENTRAR / USAR' : 'ARMERÍA'}
              </span>
            </button>
            </div>
          </div>
        )}

        {context === 'HOVERBIKE' && (
          <div className="flex items-end gap-2.5">
            {onDismountHoverbike && (
              <button
                type="button"
                onPointerDown={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  onDismountHoverbike();
                }}
                className={`${sizeConfig.secondaryBtn} rounded-2xl bg-rose-600/90 border-2 border-rose-300 text-white flex flex-col items-center justify-center font-black active:scale-95 transition`}
              >
                <LogOut className="w-5 h-5" />
                <span className="text-[9px] leading-none mt-0.5">BAJAR</span>
              </button>
            )}

            <button
              type="button"
              {...bindHoldAction('jump')}
              className={`${sizeConfig.secondaryBtn} rounded-2xl bg-emerald-600/85 border-2 border-emerald-300 text-white flex flex-col items-center justify-center font-black active:scale-95 transition`}
            >
              <Zap className="w-5 h-5" />
              <span className="text-[9px] leading-none mt-0.5">DERRAPE</span>
            </button>

            <button
              type="button"
              onPointerDown={(e) => {
                e.preventDefault();
                e.stopPropagation();
                try {
                  e.currentTarget.setPointerCapture(e.pointerId);
                } catch {
                  // ignore
                }
                onVirtualHoverbikeTurbo?.(true);
              }}
              onPointerUp={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onVirtualHoverbikeTurbo?.(false);
              }}
              onPointerCancel={() => onVirtualHoverbikeTurbo?.(false)}
              className={`${sizeConfig.primaryBtn} rounded-full bg-gradient-to-br from-cyan-400 to-amber-400 border-2 border-white text-slate-950 flex flex-col items-center justify-center font-black active:scale-95 shadow-[0_0_24px_rgba(0,240,255,0.55)] transition`}
            >
              <Flame className="w-6 h-6" />
              <span className="text-[10px] leading-none mt-0.5">TURBO</span>
            </button>
          </div>
        )}

        {context === 'SPORTS' && onConfirmSportAction && (
          <button
            type="button"
            disabled={sportsState?.phase === 'IN_FLIGHT' || sportsState?.phase === 'RESULT'}
            onPointerDown={(e) => {
              e.preventDefault();
              e.stopPropagation();
              onConfirmSportAction();
            }}
            className={`${sizeConfig.primaryBtn} rounded-full bg-gradient-to-br from-emerald-400 to-cyan-400 border-2 border-white text-slate-950 disabled:opacity-45 flex flex-col items-center justify-center text-center px-2 font-black active:scale-95 shadow-[0_0_24px_rgba(16,185,129,0.5)] transition`}
          >
            <Zap className="w-6 h-6" />
            <span className="text-[10px] leading-tight mt-0.5">
              {sportsState?.phase === 'AIM_HEIGHT'
                ? 'ALTURA'
                : sportsState?.phase === 'AIM_POWER'
                ? isSoccer
                  ? '¡PATEAR!'
                  : '¡LANZAR!'
                : '...'}
            </span>
          </button>
        )}

        {context === 'RC_CAR' && (
          <div className="flex items-end gap-2.5">
            {onExitRcRace && (
              <button
                type="button"
                onPointerDown={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  onExitRcRace();
                }}
                className={`${sizeConfig.secondaryBtn} rounded-2xl bg-rose-600/90 border-2 border-rose-300 text-white flex flex-col items-center justify-center font-black active:scale-95 transition`}
              >
                <LogOut className="w-5 h-5" />
                <span className="text-[9px] leading-none mt-0.5">SALIR</span>
              </button>
            )}

            <button
              type="button"
              onPointerDown={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onTriggerRcBoost?.();
              }}
              className={`${sizeConfig.primaryBtn} rounded-full bg-gradient-to-br from-amber-400 via-orange-400 to-cyan-400 border-2 border-white text-slate-950 flex flex-col items-center justify-center font-black active:scale-95 shadow-[0_0_24px_rgba(251,191,36,0.6)] transition`}
            >
              <Flame className="w-6 h-6" />
              <span className="text-[10px] leading-none mt-0.5">NITRO</span>
              {typeof rcBoostCharge === 'number' && (
                <span className="text-[9px] tabular-nums leading-none mt-0.5">
                  {Math.round(rcBoostCharge)}%
                </span>
              )}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
