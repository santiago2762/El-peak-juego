/**
 * Low-occlusion HUD Overlay for the Playable 3D Base / Hub Plaza
 * Keeps >85% of the central 3D plaza unobstructed, avoids backdrop-blur over WebGL,
 * displays Sports Scoreboard (Soccer & Basketball), Shoe Shop shortcut, and touch controls.
 */

import React, { useState } from 'react';
import {
  Heart,
  Shield,
  Coins,
  ShoppingBag,
  Volume2,
  VolumeX,
  Rocket,
  Sparkles,
  MessageSquare,
  Gamepad2,
  Keyboard,
  Footprints,
  RotateCcw,
  Trophy,
} from 'lucide-react';
import {
  ControlAction,
  ControlBindings,
  HubInteractableId,
  HubNearbyTarget,
  HubSportsState,
  LevelConfig,
  PlayerStats,
} from '../game/types';
import { formatKeyCode } from '../game/controls';
import { soundManager } from '../audio/soundManager';

interface HubOverlayProps {
  stats: PlayerStats;
  controls: ControlBindings;
  pendingSector: number;
  nextSectorConfig: LevelConfig;
  nearbyTarget: HubNearbyTarget | null;
  sportsState: HubSportsState;
  isMuted: boolean;
  onToggleMute: () => void;
  onOpenShop: () => void;
  onOpenShoeShop: () => void;
  onOpenControls: () => void;
  onResetBalls: () => void;
  onLaunchMission: () => void;
  onInteractTarget: (id: HubInteractableId) => void;
  onVirtualAction: (action: ControlAction, pressed: boolean) => void;
}

export const HubOverlay: React.FC<HubOverlayProps> = ({
  stats,
  controls,
  pendingSector,
  nextSectorConfig,
  nearbyTarget,
  sportsState,
  isMuted,
  onToggleMute,
  onOpenShop,
  onOpenShoeShop,
  onOpenControls,
  onResetBalls,
  onLaunchMission,
  onInteractTarget,
  onVirtualAction,
}) => {
  const [showTouchPad, setShowTouchPad] = useState(false);
  const padded = pendingSector < 10 ? `0${pendingSector}` : `${pendingSector}`;
  const isBossNext = pendingSector % 10 === 0;
  const isMiniBossNext = !isBossNext && pendingSector % 5 === 0;

  const targetColors =
    nearbyTarget?.id === 'SHOP_KIOSK'
      ? 'border-amber-400/80 bg-slate-950/95 text-amber-300 shadow-[0_0_25px_rgba(245,158,11,0.28)]'
      : nearbyTarget?.id === 'SHOE_SHOP'
      ? 'border-fuchsia-400/80 bg-slate-950/95 text-fuchsia-200 shadow-[0_0_25px_rgba(217,70,239,0.28)]'
      : nearbyTarget?.id === 'NPC_MEDIC'
      ? 'border-emerald-400/80 bg-slate-950/95 text-emerald-300 shadow-[0_0_25px_rgba(16,185,129,0.28)]'
      : nearbyTarget?.id === 'NPC_COACH'
      ? 'border-orange-400/80 bg-slate-950/95 text-orange-200 shadow-[0_0_25px_rgba(249,115,22,0.28)]'
      : nearbyTarget?.id === 'NPC_DJ'
      ? 'border-purple-400/80 bg-slate-950/95 text-purple-200 shadow-[0_0_25px_rgba(168,85,247,0.28)]'
      : nearbyTarget?.id === 'MISSION_PORTAL'
      ? 'border-pink-400/80 bg-slate-950/95 text-pink-200 shadow-[0_0_28px_rgba(236,72,153,0.32)]'
      : 'border-cyan-400/80 bg-slate-950/95 text-cyan-200 shadow-[0_0_25px_rgba(0,240,255,0.28)]';

  const buttonColors =
    nearbyTarget?.id === 'SHOP_KIOSK'
      ? 'bg-amber-500 hover:bg-amber-400 text-slate-950'
      : nearbyTarget?.id === 'SHOE_SHOP'
      ? 'bg-fuchsia-500 hover:bg-fuchsia-400 text-slate-950'
      : nearbyTarget?.id === 'NPC_MEDIC'
      ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
      : nearbyTarget?.id === 'NPC_COACH'
      ? 'bg-orange-500 hover:bg-orange-400 text-slate-950'
      : nearbyTarget?.id === 'NPC_DJ'
      ? 'bg-purple-500 hover:bg-purple-400 text-white'
      : nearbyTarget?.id === 'MISSION_PORTAL'
      ? 'bg-gradient-to-r from-cyan-400 to-pink-500 hover:from-cyan-300 hover:to-pink-400 text-slate-950'
      : 'bg-cyan-500 hover:bg-cyan-400 text-slate-950';

  const bindTouchAction = (action: ControlAction) => ({
    onPointerDown: (e: React.PointerEvent) => {
      e.preventDefault();
      onVirtualAction(action, true);
    },
    onPointerUp: (e: React.PointerEvent) => {
      e.preventDefault();
      onVirtualAction(action, false);
    },
    onPointerLeave: () => onVirtualAction(action, false),
    onPointerCancel: () => onVirtualAction(action, false),
  });

  return (
    <div className="absolute inset-0 pointer-events-none z-20 flex flex-col justify-between p-3 sm:p-5 select-none font-mono">
      {/* Top Perimeter Clusters */}
      <div className="w-full flex items-start justify-between gap-3">
        {/* Left: Compact Plaza Vitals + Sports Mini-Scoreboard */}
        <div className="flex flex-col gap-2">
          <div className="pointer-events-auto bg-slate-950/90 border border-cyan-500/45 px-3 py-2.5 rounded-xl shadow-[0_0_18px_rgba(0,240,255,0.16)] min-w-[210px] sm:min-w-[260px]">
            <div className="flex items-center justify-between gap-2 text-[11px] mb-1.5">
              <span className="text-emerald-400 font-black tracking-wider">PLAZA ORBITAL 3D</span>
              <span className="text-cyan-300 font-bold truncate max-w-[110px]">{stats.playerName}</span>
            </div>

            <div className="flex items-center gap-3 text-xs font-bold mb-1">
              <span className="flex items-center gap-1 text-emerald-400 tabular-nums">
                <Heart className="w-3.5 h-3.5 fill-emerald-400" />
                {Math.round(stats.hp)}/{stats.maxHp}
              </span>
              <span className="flex items-center gap-1 text-cyan-400 tabular-nums">
                <Shield className="w-3.5 h-3.5 fill-cyan-400" />
                {Math.round(stats.shield)}/{stats.maxShield}
              </span>
              <span className="flex items-center gap-1 text-amber-400 tabular-nums">
                <Coins className="w-3.5 h-3.5" />
                {stats.coins}
              </span>
            </div>

            <div className="text-[10px] text-slate-400 truncate">
              Próximo:{' '}
              <span className={isBossNext ? 'text-red-400 font-bold' : isMiniBossNext ? 'text-amber-300 font-bold' : 'text-cyan-300 font-bold'}>
                Sector {padded} · {nextSectorConfig.title}
              </span>
            </div>
          </div>

          {/* Sports Scoreboard Card */}
          <div className="pointer-events-auto bg-slate-950/90 border border-emerald-500/35 px-3 py-1.5 rounded-xl flex items-center justify-between gap-3 text-[11px]">
            <div className="flex items-center gap-2.5">
              <Trophy className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              <span className="text-emerald-300 font-bold tabular-nums">
                ⚽ {sportsState.soccerGoals}
              </span>
              <span className="text-slate-700">|</span>
              <span className="text-orange-300 font-bold tabular-nums">
                🏀 {sportsState.basketPoints} pts
              </span>
            </div>
            <button
              onClick={onResetBalls}
              className="p-1 rounded-md bg-slate-800 hover:bg-slate-700 text-slate-300 transition cursor-pointer"
              title="Reiniciar balones al centro"
            >
              <RotateCcw className="w-3 h-3" />
            </button>
          </div>
        </div>

        {/* Center-top navigation hint bar (desktop) */}
        <div className="hidden xl:flex items-center gap-2 bg-slate-950/90 border border-slate-800 px-3.5 py-2 rounded-xl text-[11px] text-slate-300">
          <span className="text-cyan-400 font-bold">
            {formatKeyCode(controls.moveForward)}/{formatKeyCode(controls.moveLeft)}/{formatKeyCode(controls.moveBackward)}/{formatKeyCode(controls.moveRight)}
          </span>{' '}
          caminar
          <span className="text-slate-600">·</span>
          <span className="text-orange-400 font-bold">[{formatKeyCode(controls.shoot)}]</span> patear / tirar
          <span className="text-slate-600">·</span>
          <span className="text-amber-400 font-bold">[{formatKeyCode(controls.interact)}] o Clic</span> tiendas / NPC / portal
        </div>

        {/* Right: Quick Action Buttons */}
        <div className="flex items-center gap-2 pointer-events-auto">
          <button
            onClick={() => setShowTouchPad((v) => !v)}
            className="hidden sm:flex md:hidden p-2.5 bg-slate-950/90 hover:bg-slate-800 border border-slate-700 text-slate-300 rounded-xl transition cursor-pointer"
            title="Mostrar controles táctiles"
          >
            <Gamepad2 className="w-4 h-4 text-cyan-400" />
          </button>

          <button
            onClick={() => {
              soundManager.playClick();
              onOpenControls();
            }}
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
            onClick={() => {
              soundManager.playClick();
              onOpenShoeShop();
            }}
            className="flex items-center gap-1.5 px-2.5 sm:px-3 py-2 sm:py-2.5 bg-slate-950/90 hover:bg-slate-800 border border-fuchsia-500/60 hover:border-fuchsia-400 text-fuchsia-300 rounded-xl text-xs font-bold transition cursor-pointer"
            title="Zapatería Cyber-Stride"
          >
            <Footprints className="w-4 h-4 text-fuchsia-400" />
            <span className="hidden lg:inline">ZAPATOS</span>
          </button>

          <button
            onClick={() => {
              soundManager.playClick();
              onOpenShop();
            }}
            className="flex items-center gap-1.5 px-2.5 sm:px-3 py-2 sm:py-2.5 bg-slate-950/90 hover:bg-slate-800 border border-amber-500/60 hover:border-amber-400 text-amber-300 rounded-xl text-xs font-bold transition cursor-pointer"
          >
            <ShoppingBag className="w-4 h-4 text-amber-400" />
            <span className="hidden sm:inline">TIENDA</span>
          </button>

          <button
            onClick={() => {
              soundManager.playClick();
              onLaunchMission();
            }}
            className="flex items-center gap-1.5 px-3.5 py-2 sm:py-2.5 bg-gradient-to-r from-emerald-500 to-cyan-500 hover:from-emerald-400 hover:to-cyan-400 text-slate-950 rounded-xl text-xs font-black transition cursor-pointer shadow-[0_0_16px_rgba(16,185,129,0.3)]"
          >
            <Rocket className="w-4 h-4" />
            <span>INICIAR {padded}</span>
          </button>
        </div>
      </div>

      {/* Bottom Area: Ball Prompt + Station Proximity Prompt + Touch Controls */}
      <div className="w-full flex flex-col items-center gap-2.5">
        {sportsState.nearbyBall && (
          <div className="pointer-events-auto flex items-center gap-3 px-4 py-2 rounded-xl border-2 border-emerald-400/80 bg-slate-950/95 text-emerald-200 text-xs font-black shadow-[0_0_20px_rgba(16,185,129,0.28)]">
            <span>
              {sportsState.nearbyBall === 'SOCCER'
                ? `⚽ BALÓN DE FÚTBOL · [${formatKeyCode(controls.shoot)}] PATEAR AL ARCO (+10 🪙/gol)`
                : `🏀 BALÓN DE BÁSQUET · [${formatKeyCode(controls.shoot)}] TIRAR AL ARO (+10/+15 🪙)`}
            </span>
            <button
              onPointerDown={(e) => {
                e.preventDefault();
                onVirtualAction('shoot', true);
              }}
              onPointerUp={(e) => {
                e.preventDefault();
                onVirtualAction('shoot', false);
              }}
              className="px-3 py-1 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black cursor-pointer"
            >
              {sportsState.nearbyBall === 'SOCCER' ? 'PATEAR' : 'TIRAR'}
            </button>
          </div>
        )}

        {nearbyTarget && (
          <div
            className={`pointer-events-auto flex flex-col sm:flex-row items-center gap-3 px-4 py-3 rounded-2xl border-2 max-w-xl w-full sm:w-auto ${targetColors}`}
          >
            <div className="flex-1 text-center sm:text-left">
              <div className="text-xs sm:text-sm font-black tracking-wide flex items-center justify-center sm:justify-start gap-1.5">
                {nearbyTarget.id === 'MISSION_PORTAL' ? (
                  <Sparkles className="w-4 h-4 text-pink-400" />
                ) : nearbyTarget.id === 'SHOP_KIOSK' ? (
                  <ShoppingBag className="w-4 h-4 text-amber-400" />
                ) : nearbyTarget.id === 'SHOE_SHOP' ? (
                  <Footprints className="w-4 h-4 text-fuchsia-400" />
                ) : (
                  <MessageSquare className="w-4 h-4" />
                )}
                {nearbyTarget.title}
              </div>
              <div className="text-[11px] text-slate-300">{nearbyTarget.subtitle}</div>
            </div>

            <button
              onClick={() => {
                soundManager.playClick();
                onInteractTarget(nearbyTarget.id);
              }}
              className={`px-4 py-2 rounded-xl text-xs font-black tracking-wide transition cursor-pointer whitespace-nowrap ${buttonColors}`}
            >
              [{formatKeyCode(controls.interact)}] {nearbyTarget.actionLabel}
            </button>
          </div>
        )}

        {/* Touch D-Pad (shown automatically on mobile screens or toggled) */}
        <div
          className={`w-full items-end justify-between gap-4 ${
            showTouchPad ? 'flex' : 'flex md:hidden'
          }`}
        >
          <div className="pointer-events-auto grid grid-cols-3 gap-1.5 w-36">
            <div />
            <button
              {...bindTouchAction('moveForward')}
              className="h-11 rounded-xl bg-slate-900/90 border border-cyan-500/50 text-cyan-300 font-black active:bg-cyan-500/40"
            >
              ▲
            </button>
            <div />
            <button
              {...bindTouchAction('moveLeft')}
              className="h-11 rounded-xl bg-slate-900/90 border border-cyan-500/50 text-cyan-300 font-black active:bg-cyan-500/40"
            >
              ◀
            </button>
            <button
              {...bindTouchAction('moveBackward')}
              className="h-11 rounded-xl bg-slate-900/90 border border-cyan-500/50 text-cyan-300 font-black active:bg-cyan-500/40"
            >
              ▼
            </button>
            <button
              {...bindTouchAction('moveRight')}
              className="h-11 rounded-xl bg-slate-900/90 border border-cyan-500/50 text-cyan-300 font-black active:bg-cyan-500/40"
            >
              ▶
            </button>
          </div>

          <div className="pointer-events-auto flex items-center gap-2">
            {sportsState.nearbyBall && (
              <button
                {...bindTouchAction('shoot')}
                className="px-3.5 h-12 rounded-xl bg-emerald-500 border border-emerald-300 text-slate-950 font-black text-xs active:scale-95"
              >
                {sportsState.nearbyBall === 'SOCCER' ? '⚽ PATEAR' : '🏀 TIRAR'}
              </button>
            )}
            <button
              onClick={() => {
                soundManager.playClick();
                onInteractTarget(nearbyTarget?.id || 'SHOP_KIOSK');
              }}
              className="px-4 h-12 rounded-xl bg-amber-500/90 border border-amber-300 text-slate-950 font-black text-xs active:scale-95"
            >
              {nearbyTarget ? `USAR [${formatKeyCode(controls.interact)}]` : 'TIENDA'}
            </button>
            <button
              {...bindTouchAction('jump')}
              className="w-12 h-12 rounded-full bg-emerald-500/25 border-2 border-emerald-400 text-emerald-200 font-black text-xs active:bg-emerald-500/50"
            >
              ⬆
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
