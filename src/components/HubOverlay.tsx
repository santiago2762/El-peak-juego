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
  Crown,
  LogOut,
  Target,
  Zap,
  ArrowUpCircle,
  Wind,
  Pause,
  Award,
  Music,
  ClipboardList,
  BookOpen,
  Coffee,
  Flag,
  Flame,
  Gem,
  CloudRain,
  CloudLightning,
  CloudFog,
  RefreshCw,
} from 'lucide-react';
import {
  BgmTrackId,
  ControlAction,
  ControlBindings,
  HubInteractableId,
  HubNearbyTarget,
  HubSportsState,
  HubWeatherType,
  LevelConfig,
  PlayerStats,
  RcRaceState,
  TacticalRadarSnapshot,
  TouchControlsSettings,
} from '../game/types';
import { WEAPONS } from '../game/constants';
import { formatKeyCode, isTouchControlsVisible } from '../game/controls';
import { soundManager } from '../audio/soundManager';
import { TouchPad } from './TouchPad';
import { TacticalRadar } from './TacticalRadar';

interface HubOverlayProps {
  stats: PlayerStats;
  controls: ControlBindings;
  touchSettings: TouchControlsSettings;
  pendingSector: number;
  nextSectorConfig: LevelConfig;
  nearbyTarget: HubNearbyTarget | null;
  sportsState: HubSportsState;
  rcRaceState?: RcRaceState | null;
  radarRef?: React.MutableRefObject<TacticalRadarSnapshot | null>;
  isMuted: boolean;
  achievementsCount?: number;
  achievementsTotal?: number;
  claimableContractsCount?: number;
  onToggleMute: () => void;
  onQuickToggleTouch: () => void;
  onPause?: () => void;
  onOpenShop: () => void;
  onOpenShoeShop: () => void;
  onOpenCasino: () => void;
  onOpenUpgrades?: () => void;
  onOpenAchievements?: () => void;
  onOpenContracts?: () => void;
  onOpenStoryArchive?: () => void;
  onCycleBgm?: () => void;
  onTriggerEmote?: () => void;
  onOpenControls: () => void;
  onTriggerDash?: () => void;
  onResetBalls: () => void;
  onLaunchMission: () => void;
  onInteractTarget: (id: HubInteractableId) => void;
  onVirtualAction: (action: ControlAction, pressed: boolean) => void;
  onVirtualMoveVector: (x: number, z: number) => void;
  onVirtualHoverbikeTurbo?: (active: boolean) => void;
  onConfirmSportAction: () => void;
  onSetSportAim: (offset: number) => void;
  onExitSportMode: () => void;
  onStartSoccerTournament?: (wager: number) => void;
  onStartBasketTournament?: (wager: number) => void;
  onDismountHoverbike?: () => void;
  onStartRcRace?: () => void;
  onExitRcRace?: () => void;
  onTriggerRcBoost?: () => void;
  onOpenRcGarage?: () => void;
  onCycleWeather?: () => void;
  onCycleWeapon?: () => void;
  onReloadWeapon?: () => void;
}

export const HubOverlay: React.FC<HubOverlayProps> = ({
  stats,
  controls,
  touchSettings,
  pendingSector,
  nextSectorConfig,
  nearbyTarget,
  sportsState,
  rcRaceState,
  radarRef,
  isMuted,
  achievementsCount = 0,
  achievementsTotal = 16,
  claimableContractsCount = 0,
  onToggleMute,
  onQuickToggleTouch,
  onPause,
  onOpenShop,
  onOpenShoeShop,
  onOpenCasino,
  onOpenUpgrades,
  onOpenAchievements,
  onOpenContracts,
  onOpenStoryArchive,
  onCycleBgm,
  onTriggerEmote,
  onOpenControls,
  onTriggerDash,
  onResetBalls,
  onLaunchMission,
  onInteractTarget,
  onVirtualAction,
  onVirtualMoveVector,
  onVirtualHoverbikeTurbo,
  onConfirmSportAction,
  onSetSportAim,
  onExitSportMode,
  onStartSoccerTournament,
  onStartBasketTournament,
  onDismountHoverbike,
  onStartRcRace,
  onExitRcRace,
  onTriggerRcBoost,
  onOpenRcGarage,
  onCycleWeather,
  onCycleWeapon,
  onReloadWeapon,
}) => {
  const [sportWagerChoice, setSportWagerChoice] = useState(50);
  const touchVisible = isTouchControlsVisible(touchSettings);
  const padded = pendingSector < 10 ? `0${pendingSector}` : `${pendingSector}`;
  const isBossNext = pendingSector % 10 === 0;
  const isMiniBossNext = !isBossNext && pendingSector % 5 === 0;
  const bioRank = Object.values(stats.upgrades).reduce((a, b) => a + b, 0);
  const dashReady = stats.dashCooldown <= 0.05;
  const bgmShortLabels: Record<BgmTrackId, string> = {
    ORBITAL: 'ORBITAL',
    COMBAT_SYNTH: 'SYNTH',
    CHILL_PLAZA: 'PLAZA',
    BOSS_HYPER: 'HYPER',
  };
  const currentBgmLabel = bgmShortLabels[stats.bgmTrack || 'ORBITAL'];
  const currentWeather: HubWeatherType = stats.hubWeather || 'ACID_RAIN';
  const weatherTimeLeft = stats.hubWeatherTimeLeft ?? 28;
  const weatherMeta: Record<HubWeatherType, { label: string; shortLabel: string; styleClass: string }> = {
    ACID_RAIN: {
      label: 'Lluvia Ácida',
      shortLabel: 'ÁCIDA',
      styleClass: 'border-emerald-400/70 text-emerald-300 hover:border-emerald-300',
    },
    NEON_STORM: {
      label: 'Tormenta Neón',
      shortLabel: 'TORMENTA',
      styleClass: 'border-fuchsia-400/70 text-fuchsia-300 hover:border-fuchsia-300',
    },
    STATIC_HAZE: {
      label: 'Bruma Estática',
      shortLabel: 'BRUMA',
      styleClass: 'border-amber-400/70 text-amber-200 hover:border-amber-300',
    },
  };
  const activeWeatherMeta = weatherMeta[currentWeather];
  const renderWeatherIcon = (sizeClass = 'w-4 h-4') =>
    currentWeather === 'ACID_RAIN' ? (
      <CloudRain className={`${sizeClass} text-emerald-400`} />
    ) : currentWeather === 'NEON_STORM' ? (
      <CloudLightning className={`${sizeClass} text-fuchsia-400`} />
    ) : (
      <CloudFog className={`${sizeClass} text-amber-300`} />
    );

  const targetColors =
    nearbyTarget?.id === 'SHOP_KIOSK'
      ? 'border-amber-400/80 bg-slate-950/95 text-amber-300 shadow-[0_0_25px_rgba(245,158,11,0.28)]'
      : nearbyTarget?.id === 'SHOE_SHOP'
      ? 'border-fuchsia-400/80 bg-slate-950/95 text-fuchsia-200 shadow-[0_0_25px_rgba(217,70,239,0.28)]'
      : nearbyTarget?.id === 'UPGRADE_LAB'
      ? 'border-emerald-400/80 bg-slate-950/95 text-emerald-200 shadow-[0_0_25px_rgba(16,185,129,0.3)]'
      : nearbyTarget?.id === 'CASINO'
      ? 'border-rose-400/80 bg-slate-950/95 text-amber-200 shadow-[0_0_25px_rgba(244,63,94,0.32)]'
      : nearbyTarget?.id === 'SOCCER_COURT'
      ? 'border-emerald-400/80 bg-slate-950/95 text-emerald-200 shadow-[0_0_25px_rgba(16,185,129,0.3)]'
      : nearbyTarget?.id === 'BASKET_COURT'
      ? 'border-orange-400/80 bg-slate-950/95 text-orange-200 shadow-[0_0_25px_rgba(249,115,22,0.3)]'
      : nearbyTarget?.id === 'NPC_MEDIC'
      ? 'border-emerald-400/80 bg-slate-950/95 text-emerald-300 shadow-[0_0_25px_rgba(16,185,129,0.28)]'
      : nearbyTarget?.id === 'NPC_COACH'
      ? 'border-orange-400/80 bg-slate-950/95 text-orange-200 shadow-[0_0_25px_rgba(249,115,22,0.28)]'
      : nearbyTarget?.id === 'NPC_DJ'
      ? 'border-purple-400/80 bg-slate-950/95 text-purple-200 shadow-[0_0_25px_rgba(168,85,247,0.28)]'
      : nearbyTarget?.id === 'ACHIEVEMENTS_HALL'
      ? 'border-sky-400/80 bg-slate-950/95 text-sky-200 shadow-[0_0_25px_rgba(56,189,248,0.32)]'
      : nearbyTarget?.id === 'HOVERBIKE_DOCK'
      ? 'border-cyan-400/85 bg-slate-950/95 text-cyan-200 shadow-[0_0_28px_rgba(0,240,255,0.34)]'
      : nearbyTarget?.id === 'RC_TRACK'
      ? 'border-amber-400/85 bg-slate-950/95 text-amber-200 shadow-[0_0_28px_rgba(251,191,36,0.34)]'
      : nearbyTarget?.id === 'STORY_ARCHIVE'
      ? 'border-purple-400/85 bg-slate-950/95 text-purple-200 shadow-[0_0_28px_rgba(168,85,247,0.32)]'
      : nearbyTarget?.id === 'NEXUS_CAFE'
      ? 'border-amber-500/80 bg-slate-950/95 text-amber-200 shadow-[0_0_26px_rgba(245,158,11,0.3)]'
      : nearbyTarget?.id === 'WISHING_FOUNTAIN'
      ? 'border-cyan-400/80 bg-slate-950/95 text-cyan-200 shadow-[0_0_26px_rgba(34,211,238,0.3)]'
      : nearbyTarget?.id === 'PARKOUR_CHEST'
      ? 'border-yellow-400/85 bg-slate-950/95 text-yellow-200 shadow-[0_0_28px_rgba(250,204,21,0.34)]'
      : nearbyTarget?.id === 'MISSION_PORTAL'
      ? 'border-pink-400/80 bg-slate-950/95 text-pink-200 shadow-[0_0_28px_rgba(236,72,153,0.32)]'
      : 'border-cyan-400/80 bg-slate-950/95 text-cyan-200 shadow-[0_0_25px_rgba(0,240,255,0.28)]';

  const buttonColors =
    nearbyTarget?.id === 'SHOP_KIOSK'
      ? 'bg-amber-500 hover:bg-amber-400 text-slate-950'
      : nearbyTarget?.id === 'SHOE_SHOP'
      ? 'bg-fuchsia-500 hover:bg-fuchsia-400 text-slate-950'
      : nearbyTarget?.id === 'UPGRADE_LAB'
      ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
      : nearbyTarget?.id === 'CASINO'
      ? 'bg-gradient-to-r from-rose-500 to-amber-400 hover:from-rose-400 hover:to-amber-300 text-slate-950'
      : nearbyTarget?.id === 'SOCCER_COURT'
      ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
      : nearbyTarget?.id === 'BASKET_COURT'
      ? 'bg-orange-500 hover:bg-orange-400 text-slate-950'
      : nearbyTarget?.id === 'NPC_MEDIC'
      ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
      : nearbyTarget?.id === 'NPC_COACH'
      ? 'bg-orange-500 hover:bg-orange-400 text-slate-950'
      : nearbyTarget?.id === 'NPC_DJ'
      ? 'bg-purple-500 hover:bg-purple-400 text-white'
      : nearbyTarget?.id === 'ACHIEVEMENTS_HALL'
      ? 'bg-sky-400 hover:bg-sky-300 text-slate-950'
      : nearbyTarget?.id === 'HOVERBIKE_DOCK'
      ? 'bg-cyan-400 hover:bg-cyan-300 text-slate-950'
      : nearbyTarget?.id === 'RC_TRACK'
      ? 'bg-gradient-to-r from-amber-400 to-orange-500 hover:from-amber-300 hover:to-orange-400 text-slate-950'
      : nearbyTarget?.id === 'STORY_ARCHIVE'
      ? 'bg-purple-500 hover:bg-purple-400 text-white'
      : nearbyTarget?.id === 'NEXUS_CAFE'
      ? 'bg-amber-400 hover:bg-amber-300 text-slate-950'
      : nearbyTarget?.id === 'WISHING_FOUNTAIN'
      ? 'bg-cyan-400 hover:bg-cyan-300 text-slate-950'
      : nearbyTarget?.id === 'PARKOUR_CHEST'
      ? 'bg-yellow-400 hover:bg-yellow-300 text-slate-950'
      : nearbyTarget?.id === 'MISSION_PORTAL'
      ? 'bg-gradient-to-r from-cyan-400 to-pink-500 hover:from-cyan-300 hover:to-pink-400 text-slate-950'
      : 'bg-cyan-500 hover:bg-cyan-400 text-slate-950';

  if (rcRaceState?.active) {
    const sortedStandings = [...rcRaceState.standings].sort((a, b) => a.rank - b.rank);
    const altitude = rcRaceState.playerAltitude ?? 0;
    const inSkyway = altitude >= 3.0;
    return (
      <div className="absolute inset-0 pointer-events-none z-20 flex flex-col justify-between p-3 sm:p-5 select-none font-mono">
        {/* Top RC Race Telemetry + Live Standings */}
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="pointer-events-auto bg-slate-950/95 border-2 border-amber-400/75 px-4 py-3 rounded-2xl shadow-[0_0_26px_rgba(251,191,36,0.28)] min-w-[260px]">
            <div className="text-xs font-black tracking-wider text-amber-300 flex items-center gap-2 mb-1.5">
              <Flag className="w-4 h-4 text-amber-400" />
              PISTA RC CIELO-TIERRA · CARRERA VS 3 BOTS
            </div>
            <div className="flex flex-wrap items-center gap-3 text-xs font-bold tabular-nums mb-2">
              <span className="text-cyan-300">
                VUELTA {rcRaceState.lap}/{rcRaceState.maxLaps}
              </span>
              <span className="text-emerald-300">
                POS {rcRaceState.position}°/{rcRaceState.totalRacers}
              </span>
              <span className="text-white">{rcRaceState.playerSpeed} KM/H</span>
              <span
                className={`px-2 py-0.5 rounded border text-[10px] font-black ${
                  inSkyway
                    ? 'bg-cyan-500/20 border-cyan-400 text-cyan-200'
                    : 'bg-slate-900 border-slate-700 text-slate-300'
                }`}
              >
                ALT {altitude.toFixed(1)}m · {inSkyway ? 'CIELO' : 'PISTA'}
              </span>
              <span className="text-slate-300">⏱ {rcRaceState.raceTime.toFixed(1)}s</span>
              {rcRaceState.bestLapTime !== null && (
                <span className="text-fuchsia-300">MEJOR: {rcRaceState.bestLapTime.toFixed(1)}s</span>
              )}
            </div>

            {/* Nitro Gauge */}
            <div className="flex items-center gap-2 text-[10px]">
              <span className="text-amber-300 font-black flex items-center gap-1 shrink-0">
                <Flame className="w-3.5 h-3.5" /> NITRO
              </span>
              <div className="flex-1 h-2.5 rounded-full bg-slate-900 border border-slate-700 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-amber-500 via-orange-400 to-cyan-400 transition-all duration-100"
                  style={{ width: `${Math.round(rcRaceState.boostCharge)}%` }}
                />
              </div>
              <span className="text-white font-black tabular-nums">
                {Math.round(rcRaceState.boostCharge)}%
              </span>
            </div>
          </div>

          <div className="pointer-events-auto flex flex-col items-end gap-2">
            {/* Standings Leaderboard */}
            <div className="bg-slate-950/95 border border-cyan-500/45 rounded-xl px-3 py-2 min-w-[210px] space-y-1">
              <div className="text-[10px] font-black text-cyan-300 tracking-wider uppercase">
                CLASIFICACIÓN EN VIVO
              </div>
              {sortedStandings.map((r) => (
                <div
                  key={r.id}
                  className={`flex items-center justify-between gap-2 text-[11px] px-2 py-0.5 rounded tabular-nums ${
                    r.isPlayer ? 'bg-cyan-500/20 text-white font-black' : 'text-slate-300'
                  }`}
                >
                  <span className="flex items-center gap-1.5 min-w-0 truncate">
                    <span className="text-amber-300 font-black">{r.rank}°</span>
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: r.colorHex }}
                    />
                    <span className="truncate">
                      {r.name} {r.isPlayer ? '(TÚ)' : ''}
                    </span>
                  </span>
                  <span className="text-[10px] text-slate-400 shrink-0">
                    {r.finished
                      ? r.finishTimeSec !== null
                        ? `${r.finishTimeSec.toFixed(1)}s`
                        : 'META'
                      : `V${r.lap}`}
                  </span>
                </div>
              ))}
            </div>

            <div className="flex items-center gap-2">
              {onTriggerRcBoost && rcRaceState.phase === 'RACING' && (
                <button
                  type="button"
                  onClick={onTriggerRcBoost}
                  className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 hover:from-amber-300 hover:to-orange-400 text-slate-950 font-black text-xs cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Flame className="w-4 h-4" /> TURBO [SHIFT / ESP]
                </button>
              )}
              {onExitRcRace && (
                <button
                  type="button"
                  onClick={onExitRcRace}
                  className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-950/95 hover:bg-rose-950 border-2 border-rose-500/65 text-rose-200 font-black text-xs cursor-pointer whitespace-nowrap shrink-0"
                >
                  <LogOut className="w-4 h-4" /> SALIR [ESC]
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Center Countdown or Finish Podium */}
        {rcRaceState.phase === 'COUNTDOWN' && (
          <div className="self-center pointer-events-none">
            <div className="px-10 py-5 rounded-3xl bg-slate-950/95 border-2 border-amber-400 shadow-[0_0_45px_rgba(251,191,36,0.45)] text-center">
              <div className="text-[11px] font-black tracking-widest text-cyan-300 mb-1">
                PREPÁRATE PARA SALIR
              </div>
              <div className="text-5xl sm:text-6xl font-black text-amber-300 tabular-nums">
                {rcRaceState.countdown > 0 ? rcRaceState.countdown : '¡YA!'}
              </div>
            </div>
          </div>
        )}

        {rcRaceState.phase === 'FINISHED' && (
          <div className="self-center pointer-events-auto w-full max-w-md bg-slate-950/95 border-2 border-amber-400 rounded-2xl p-5 shadow-[0_0_45px_rgba(251,191,36,0.35)] text-center">
            <div className="text-[11px] font-black tracking-widest text-cyan-300 uppercase mb-1">
              RESULTADO GRAN PREMIO RC
            </div>
            <h3 className="text-xl font-black text-white mb-1">
              {rcRaceState.lastResultText || '¡CARRERA FINALIZADA!'}
            </h3>
            <div className="text-sm font-black text-amber-300 tabular-nums mb-4">
              PREMIO: +{rcRaceState.lastRewardCoins} 🪙
            </div>

            <div className="bg-slate-900 border border-slate-800 rounded-xl p-2.5 mb-4 space-y-1 text-xs">
              {sortedStandings.map((r) => (
                <div
                  key={r.id}
                  className={`flex items-center justify-between px-2 py-1 rounded tabular-nums ${
                    r.isPlayer ? 'bg-cyan-500/20 text-white font-black' : 'text-slate-300'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <span className="text-amber-300">{r.rank}°</span>
                    <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: r.colorHex }} />
                    <span>{r.name}</span>
                  </span>
                  <span className="text-slate-400">
                    {r.finishTimeSec !== null ? `${r.finishTimeSec.toFixed(2)}s` : '--'}
                  </span>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {onStartRcRace && (
                <button
                  type="button"
                  onClick={() => {
                    soundManager.playClick();
                    onStartRcRace();
                  }}
                  className="flex-1 py-2.5 px-3 rounded-xl bg-gradient-to-r from-amber-400 to-emerald-400 hover:from-amber-300 hover:to-emerald-300 text-slate-950 font-black text-xs cursor-pointer whitespace-nowrap shrink-0"
                >
                  CORRER OTRA VEZ
                </button>
              )}
              {onOpenRcGarage && (
                <button
                  type="button"
                  onClick={() => {
                    soundManager.playClick();
                    onOpenRcGarage();
                  }}
                  className="py-2.5 px-3 rounded-xl bg-amber-500/20 hover:bg-amber-500/35 border border-amber-400/75 text-amber-200 font-black text-xs cursor-pointer whitespace-nowrap shrink-0"
                >
                  TALLER RC
                </button>
              )}
              {onExitRcRace && (
                <button
                  type="button"
                  onClick={() => {
                    soundManager.playClick();
                    onExitRcRace();
                  }}
                  className="flex-1 py-2.5 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 text-white font-black text-xs cursor-pointer whitespace-nowrap shrink-0"
                >
                  VOLVER A LA PLAZA
                </button>
              )}
            </div>
          </div>
        )}

        {/* Bottom Controls Prompt or iPad RC TouchPad */}
        <div className="flex flex-col items-center gap-2">
          {!touchVisible && rcRaceState.phase !== 'FINISHED' && (
            <div className="pointer-events-auto bg-slate-950/90 border border-slate-800 px-4 py-2 rounded-xl text-[11px] text-slate-300">
              <span className="text-cyan-300 font-bold">WASD / Flechas</span> Conducir &amp; Girar ·{' '}
              <span className="text-amber-300 font-bold">[Shift / Espacio]</span> Nitro Turbo ·{' '}
              <span className="text-emerald-300 font-bold">Franjas Verdes</span> Turbo en Pista ·{' '}
              <span className="text-rose-300 font-bold">[Esc]</span> Salir
            </div>
          )}

          {touchVisible && (
            <TouchPad
              context="RC_CAR"
              settings={touchSettings}
              stats={stats}
              rcBoostCharge={rcRaceState.boostCharge}
              onVirtualAction={onVirtualAction}
              onVirtualMoveVector={onVirtualMoveVector}
              onTriggerRcBoost={onTriggerRcBoost}
              onExitRcRace={onExitRcRace}
            />
          )}
        </div>
      </div>
    );
  }

    if (sportsState.activeMode !== 'NONE') {
    const isSoccer = sportsState.activeMode === 'SOCCER_PENALTY';
    const curHeight = sportsState.phase === 'AIM_HEIGHT' ? sportsState.heightGauge : sportsState.lockedHeight;
    const curPower = sportsState.phase === 'AIM_POWER' ? sportsState.powerGauge : sportsState.lockedPower;
    const aimPct = ((1 - sportsState.aimOffset) / 2) * 100; // +1 is left of goal (0%), -1 is right (100%)

    return (
      <div className="absolute inset-0 pointer-events-none z-20 flex flex-col justify-between p-3 sm:p-5 select-none font-mono">
        {/* Top Sport Mode Scoreboard */}
        <div className="flex items-start justify-between gap-3">
          <div className="pointer-events-auto bg-slate-950/95 border-2 border-emerald-400/60 px-4 py-2.5 rounded-2xl shadow-lg">
            <div className="text-xs font-black tracking-wider text-emerald-300 flex items-center gap-2">
              <Trophy className="w-4 h-4 text-amber-400" />
              {sportsState.isTournament
                ? isSoccer
                  ? `TORNEO OFICIAL 5 PENALES · APUESTA ${sportsState.wager || 0} 🪙`
                  : `CONTRARRELOJ 45s TRIPLES · APUESTA ${sportsState.wager || 0} 🪙`
                : isSoccer
                ? 'PENALES VS ARQUERO 3D (PRÁCTICA)'
                : `BÁSQUET SIN DEFENSA · ${sportsState.basketZoneLabel}`}
            </div>
            <div className="flex flex-wrap items-center gap-4 mt-1 text-xs font-bold tabular-nums">
              {sportsState.isTournament ? (
                isSoccer ? (
                  <>
                    <span className="text-cyan-300">
                      TIRO: {Math.min((sportsState.tournamentShotsTaken || 0) + 1, sportsState.tournamentShotsMax || 5)}/{sportsState.tournamentShotsMax || 5}
                    </span>
                    <span className="text-emerald-400">⚽ GOLES TORNEO: {sportsState.tournamentScore || 0}</span>
                    <span className="text-amber-300 text-[10px]">3+ = x2.2 · 5/5 = x3.5</span>
                  </>
                ) : (
                  <>
                    <span className="text-rose-300 font-black">
                      ⏱ {(sportsState.tournamentTimeLeft || 0).toFixed(1)}s
                    </span>
                    <span className="text-orange-300">🏀 PTS TORNEO: {sportsState.tournamentScore || 0}</span>
                    <span className="text-amber-300 text-[10px]">12+ = x2.2 · 20+ = x3.5</span>
                  </>
                )
              ) : isSoccer ? (
                <>
                  <span className="text-emerald-400">⚽ GOLES: {sportsState.soccerGoals}</span>
                  <span className="text-rose-400">🧤 ATAJADAS: {sportsState.soccerSaves}</span>
                </>
              ) : (
                <span className="text-orange-300">🏀 PUNTOS: {sportsState.basketPoints}</span>
              )}
              <span className="text-amber-400 flex items-center gap-1">
                <Coins className="w-3.5 h-3.5" /> {stats.coins}
              </span>
            </div>
          </div>

          <div className="pointer-events-auto flex flex-col sm:flex-row items-end gap-2">
            {!sportsState.isTournament && (onStartSoccerTournament || onStartBasketTournament) && (
              <div className="bg-slate-950/95 border border-amber-400/60 rounded-xl px-3 py-2 flex flex-wrap items-center gap-2 text-xs">
                <span className="text-amber-300 font-black">TORNEO:</span>
                {[25, 50, 100, 250].map((amt) => (
                  <button
                    key={amt}
                    type="button"
                    onClick={() => setSportWagerChoice(amt)}
                    className={`px-2 py-0.5 rounded font-bold tabular-nums cursor-pointer ${
                      sportWagerChoice === amt
                        ? 'bg-amber-400 text-slate-950'
                        : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                    }`}
                  >
                    {amt}
                  </button>
                ))}
                <button
                  type="button"
                  disabled={stats.coins < sportWagerChoice}
                  onClick={() =>
                    isSoccer
                      ? onStartSoccerTournament?.(sportWagerChoice)
                      : onStartBasketTournament?.(sportWagerChoice)
                  }
                  className="px-3 py-1 rounded-lg bg-gradient-to-r from-amber-500 to-yellow-400 hover:from-amber-400 hover:to-yellow-300 disabled:opacity-40 text-slate-950 font-black cursor-pointer whitespace-nowrap shrink-0"
                >
                  APOSTAR {sportWagerChoice} 🪙
                </button>
              </div>
            )}

            <button
              onClick={onExitSportMode}
              className="flex items-center gap-1.5 px-4 py-2.5 bg-slate-950/95 hover:bg-rose-950 border-2 border-rose-500/60 text-rose-200 rounded-xl text-xs font-black transition cursor-pointer whitespace-nowrap shrink-0"
            >
              <LogOut className="w-4 h-4" />
              SALIR DE CANCHA [Esc]
            </button>
          </div>
        </div>

        {/* Center Top Result Callout */}
        {sportsState.lastResultText && (
          <div className="self-center">
            <div
              className={`px-6 py-3 rounded-2xl border-2 text-sm sm:text-lg font-black tracking-wider shadow-xl ${
                sportsState.lastResultSuccess
                  ? 'bg-emerald-950/95 border-emerald-400 text-emerald-200'
                  : 'bg-rose-950/95 border-rose-400 text-rose-200'
              }`}
            >
              {sportsState.lastResultText}
            </div>
          </div>
        )}

        {/* Bottom Gauges: Direction (Soccer) + Height + Power */}
        <div
          className={`pointer-events-auto self-center w-full bg-slate-950/95 border-2 border-cyan-500/50 rounded-2xl p-4 space-y-3 shadow-[0_0_30px_rgba(0,0,0,0.65)] ${
            touchVisible ? 'max-w-md lg:max-w-lg mb-24 lg:mb-0' : 'max-w-2xl'
          }`}
        >
          {isSoccer && (
            <div>
              <div className="flex items-center justify-between text-[11px] font-bold mb-1">
                <span className="text-cyan-300 flex items-center gap-1">
                  <Target className="w-3.5 h-3.5" /> DIRECCIÓN AL ARCO (A / D)
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => onSetSportAim(0.75)}
                    className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
                  >
                    IZQ
                  </button>
                  <button
                    onClick={() => onSetSportAim(0)}
                    className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
                  >
                    CENTRO
                  </button>
                  <button
                    onClick={() => onSetSportAim(-0.75)}
                    className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
                  >
                    DER
                  </button>
                </div>
              </div>
              <div className="relative h-3 rounded-full bg-slate-900 border border-slate-700 overflow-hidden">
                <div
                  className="absolute top-0 bottom-0 w-3 -translate-x-1/2 rounded-full bg-cyan-400 shadow-[0_0_10px_#00f0ff]"
                  style={{ left: `${aimPct}%` }}
                />
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {/* Height Gauge */}
            <div className={`p-2.5 rounded-xl border ${sportsState.phase === 'AIM_HEIGHT' ? 'border-emerald-400 bg-emerald-950/25' : 'border-slate-800 bg-slate-900/60'}`}>
              <div className="flex justify-between text-[11px] font-bold mb-1">
                <span className="text-emerald-300">1. ALTURA {isSoccer ? '(RASO / ÁNGULO)' : '(ARCO DEL TIRO)'}</span>
                <span className="tabular-nums text-white">{Math.round(curHeight * 100)}%</span>
              </div>
              <div className="relative h-4 rounded-lg bg-slate-950 border border-slate-700 overflow-hidden">
                <div
                  className="absolute inset-y-0 bg-emerald-500/20 border-x border-emerald-400/50"
                  style={{ left: isSoccer ? '25%' : '35%', width: isSoccer ? '45%' : '35%' }}
                />
                <div
                  className="h-full bg-gradient-to-r from-emerald-500 to-cyan-400"
                  style={{ width: `${Math.round(curHeight * 100)}%` }}
                />
              </div>
            </div>

            {/* Power Gauge */}
            <div className={`p-2.5 rounded-xl border ${sportsState.phase === 'AIM_POWER' ? 'border-amber-400 bg-amber-950/25' : 'border-slate-800 bg-slate-900/60'}`}>
              <div className="flex justify-between text-[11px] font-bold mb-1">
                <span className="text-amber-300 flex items-center gap-1">
                  <Zap className="w-3 h-3" /> 2. FUERZA DE DISPARO
                </span>
                <span className="tabular-nums text-white">{Math.round(curPower * 100)}%</span>
              </div>
              <div className="relative h-4 rounded-lg bg-slate-950 border border-slate-700 overflow-hidden">
                {!isSoccer && (
                  <div
                    className="absolute inset-y-0 bg-amber-400/30 border-x border-amber-300"
                    style={{ left: '44%', width: '20%' }}
                  />
                )}
                <div
                  className="h-full bg-gradient-to-r from-amber-500 via-orange-500 to-rose-500"
                  style={{ width: `${Math.round(curPower * 100)}%` }}
                />
              </div>
            </div>
          </div>

          <button
            disabled={sportsState.phase === 'IN_FLIGHT' || sportsState.phase === 'RESULT'}
            onClick={onConfirmSportAction}
            className="w-full py-3 rounded-xl bg-gradient-to-r from-emerald-400 to-cyan-400 hover:from-emerald-300 hover:to-cyan-300 disabled:opacity-45 text-slate-950 font-black text-xs sm:text-sm tracking-wider transition cursor-pointer"
          >
            {sportsState.phase === 'AIM_HEIGHT'
              ? `FIJAR ALTURA [ESPACIO / ${formatKeyCode(controls.shoot)}]`
              : sportsState.phase === 'AIM_POWER'
              ? `${isSoccer ? '¡PATEAR PENAL!' : '¡LANZAR AL ARO!'} [ESPACIO / ${formatKeyCode(controls.shoot)}]`
              : sportsState.phase === 'IN_FLIGHT'
              ? 'BALÓN EN EL AIRE...'
              : 'PREPARANDO SIGUIENTE TIRO...'}
          </button>
        </div>

        {touchVisible && (
          <TouchPad
            context="SPORTS"
            settings={touchSettings}
            stats={stats}
            sportsState={sportsState}
            onVirtualAction={onVirtualAction}
            onVirtualMoveVector={onVirtualMoveVector}
            onConfirmSportAction={onConfirmSportAction}
            onSetSportAim={onSetSportAim}
          />
        )}
      </div>
    );
  }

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

          {/* Sports Scoreboard & Tactical Dash Card */}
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
              {onTriggerDash && (
                <>
                  <span className="text-slate-700">|</span>
                  <button
                    type="button"
                    onClick={onTriggerDash}
                    disabled={!dashReady}
                    className={`flex items-center gap-1 font-bold tabular-nums cursor-pointer ${
                      dashReady ? 'text-sky-300 hover:text-white' : 'text-slate-500'
                    }`}
                    title="Impulso Táctico [Shift]"
                  >
                    <Wind className="w-3 h-3" />
                    {dashReady ? 'DASH [Shift]' : `${stats.dashCooldown.toFixed(1)}s`}
                  </button>
                </>
              )}
            </div>
            <button
              onClick={onResetBalls}
              className="p-1 rounded-md bg-slate-800 hover:bg-slate-700 text-slate-300 transition cursor-pointer"
              title="Reiniciar balones al centro"
            >
              <RotateCcw className="w-3 h-3" />
            </button>
          </div>

          {((stats.stuntRingsCleared || 0) > 0 || (stats.shootingGalleryScore || 0) > 0 || (stats.rcWins || 0) > 0) && (
            <div className="pointer-events-auto bg-slate-950/90 border border-cyan-500/35 px-3 py-1.5 rounded-xl flex items-center gap-3 text-[11px] tabular-nums">
              <span className="text-cyan-300 font-bold">
                ⭕ Aros: {stats.stuntRingsCleared || 0}/{stats.stuntRingsTotal || 10}
              </span>
              <span className="text-slate-700">|</span>
              <span className="text-amber-300 font-bold">
                🎯 Galería: {stats.shootingGalleryScore || 0}
              </span>
              {(stats.rcWins || 0) > 0 && (
                <>
                  <span className="text-slate-700">|</span>
                  <span className="text-emerald-300 font-bold">
                    🏎 RC: {stats.rcWins}
                  </span>
                </>
              )}
            </div>
          )}

          {(stats.cafeSpeedTimer || 0) > 0 && (
            <div className="pointer-events-auto bg-amber-950/90 border border-amber-400/70 px-3 py-1 rounded-xl flex items-center gap-2 text-[11px] font-black text-amber-200 tabular-nums">
              <Coffee className="w-3.5 h-3.5 text-amber-300" />
              <span>CAFÉ TURBO +28% · {Math.ceil(stats.cafeSpeedTimer || 0)}s</span>
            </div>
          )}

          {radarRef && (
            <div className="hidden sm:block">
              <TacticalRadar mode="HUB" radarRef={radarRef} />
            </div>
          )}
        </div>

        {/* Center-top navigation hint bar (desktop) */}
        <div className="hidden xl:flex flex-col items-center gap-1">
          <div className="flex items-center gap-2 bg-slate-950/90 border border-slate-800 px-3.5 py-2 rounded-xl text-[11px] text-slate-300">
            <span className="text-cyan-400 font-bold">
              {formatKeyCode(controls.moveForward)}/{formatKeyCode(controls.moveLeft)}/{formatKeyCode(controls.moveBackward)}/{formatKeyCode(controls.moveRight)}
            </span>{' '}
            caminar
            <span className="text-slate-600">·</span>
            <span className="text-sky-300 font-bold">[Shift]</span> dash
            <span className="text-slate-600">·</span>
            <span className="text-orange-400 font-bold">[{formatKeyCode(controls.shoot)}]</span> patear / tirar
            <span className="text-slate-600">·</span>
            <span className="text-amber-400 font-bold">[{formatKeyCode(controls.interact)}] o Clic</span> entrar
          </div>
          <div className="bg-slate-950/85 border border-slate-800/80 px-3 py-1 rounded-lg text-[10px] text-slate-400">
            <span className="text-amber-300 font-bold">Pista RC (E)</span> ·{' '}
            <span className="text-purple-300 font-bold">Observatorio Códice (N)</span> ·{' '}
            <span className="text-yellow-300 font-bold">Torre Parkour</span> ·{' '}
            <span className="text-amber-200 font-bold">Nexo Café</span> ·{' '}
            <span className="text-cyan-300 font-bold">Fuente &amp; Portales</span>
          </div>
        </div>

        {/* Right: Quick Action Buttons */}
        <div className="flex items-center gap-2 pointer-events-auto">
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
            onClick={() => {
              soundManager.playClick();
              onOpenControls();
            }}
            className="p-2 sm:p-2.5 bg-slate-950/90 hover:bg-slate-800 border border-cyan-500/40 hover:border-cyan-400 text-cyan-300 rounded-xl transition cursor-pointer"
            title="Configurar controles de teclado y táctil iPad"
          >
            <Keyboard className="w-4 h-4" />
          </button>

          {onCycleWeather && (
            <button
              type="button"
              onClick={() => {
                soundManager.playClick();
                onCycleWeather();
              }}
              className={`flex items-center gap-1.5 px-2.5 py-2 sm:py-2.5 bg-slate-950/90 hover:bg-slate-800 border rounded-xl text-xs font-bold transition cursor-pointer whitespace-nowrap shrink-0 tabular-nums ${activeWeatherMeta.styleClass}`}
              title={`Clima Dinámico: ${activeWeatherMeta.label} (${weatherTimeLeft}s) · Clic para cambiar`}
            >
              {renderWeatherIcon('w-4 h-4')}
              <span className="hidden lg:inline">{activeWeatherMeta.shortLabel}</span>
              <span className="text-[10px] opacity-80">{weatherTimeLeft}s</span>
            </button>
          )}

          {onCycleBgm && (
            <button
              type="button"
              onClick={() => {
                soundManager.playClick();
                onCycleBgm();
              }}
              className="flex items-center gap-1.5 px-2.5 py-2 sm:py-2.5 bg-slate-950/90 hover:bg-slate-800 border border-purple-500/50 hover:border-purple-400 text-purple-300 rounded-xl text-xs font-bold transition cursor-pointer whitespace-nowrap shrink-0"
              title="Cambiar música synth de la Plaza"
            >
              <Music className="w-4 h-4 text-purple-400" />
              <span className="hidden xl:inline">{currentBgmLabel}</span>
            </button>
          )}

          {onTriggerEmote && (
            <button
              type="button"
              onClick={onTriggerEmote}
              className="flex items-center gap-1.5 px-2.5 py-2 sm:py-2.5 bg-slate-950/90 hover:bg-slate-800 border border-fuchsia-500/50 hover:border-fuchsia-400 text-fuchsia-300 rounded-xl text-xs font-bold transition cursor-pointer whitespace-nowrap shrink-0"
              title="Emote Holográfico [H]"
            >
              <Sparkles className="w-4 h-4 text-fuchsia-400" />
              <span className="hidden xl:inline">EMOTE [H]</span>
            </button>
          )}

          <button
            onClick={onToggleMute}
            className="p-2 sm:p-2.5 bg-slate-950/90 hover:bg-slate-800 border border-slate-700 text-slate-300 rounded-xl transition cursor-pointer"
            title={isMuted ? 'Activar sonido' : 'Silenciar sonido'}
          >
            {isMuted ? <VolumeX className="w-4 h-4 text-red-400" /> : <Volume2 className="w-4 h-4 text-cyan-400" />}
          </button>

          {onOpenContracts && (
            <button
              type="button"
              onClick={() => {
                soundManager.playClick();
                onOpenContracts();
              }}
              className="flex items-center gap-1.5 px-2.5 sm:px-3 py-2 sm:py-2.5 bg-slate-950/90 hover:bg-slate-800 border border-cyan-500/60 hover:border-cyan-400 text-cyan-200 rounded-xl text-xs font-bold transition cursor-pointer tabular-nums whitespace-nowrap shrink-0"
              title="Contratos Vanguardia & Rango de Operador"
            >
              <ClipboardList className="w-4 h-4 text-cyan-400" />
              <span className="hidden lg:inline">CONTRATOS</span>
              {claimableContractsCount > 0 && (
                <span className="px-1.5 py-0.5 rounded bg-amber-400 text-slate-950 text-[10px] font-black">
                  {claimableContractsCount}
                </span>
              )}
            </button>
          )}

          {onOpenStoryArchive && (
            <button
              type="button"
              onClick={() => {
                soundManager.playClick();
                onOpenStoryArchive();
              }}
              className="flex items-center gap-1.5 px-2.5 sm:px-3 py-2 sm:py-2.5 bg-slate-950/90 hover:bg-slate-800 border border-purple-500/60 hover:border-purple-400 text-purple-300 rounded-xl text-xs font-bold transition cursor-pointer whitespace-nowrap shrink-0"
              title="Códice de Historia y Expedientes APEX-40"
            >
              <BookOpen className="w-4 h-4 text-purple-400" />
              <span className="hidden lg:inline">CÓDICE</span>
            </button>
          )}

          {onOpenAchievements && (
            <button
              onClick={() => {
                soundManager.playClick();
                onOpenAchievements();
              }}
              className="flex items-center gap-1.5 px-2.5 sm:px-3 py-2 sm:py-2.5 bg-slate-950/90 hover:bg-slate-800 border border-sky-500/60 hover:border-sky-400 text-sky-300 rounded-xl text-xs font-bold transition cursor-pointer tabular-nums whitespace-nowrap shrink-0"
              title="Logros Cyber y Hologramas 3D"
            >
              <Award className="w-4 h-4 text-sky-400" />
              <span className="hidden lg:inline">LOGROS ({achievementsCount}/{achievementsTotal})</span>
            </button>
          )}

          {onOpenUpgrades && (
            <button
              onClick={() => {
                soundManager.playClick();
                onOpenUpgrades();
              }}
              className="flex items-center gap-1.5 px-2.5 sm:px-3 py-2 sm:py-2.5 bg-slate-950/90 hover:bg-slate-800 border border-emerald-500/60 hover:border-emerald-400 text-emerald-300 rounded-xl text-xs font-bold transition cursor-pointer tabular-nums whitespace-nowrap shrink-0"
              title="Bio-Forja: Mejoras de Personaje"
            >
              <ArrowUpCircle className="w-4 h-4 text-emerald-400" />
              <span className="hidden lg:inline">MEJORAS ({bioRank})</span>
            </button>
          )}

          {onOpenRcGarage && (
            <button
              type="button"
              onClick={() => {
                soundManager.playClick();
                onOpenRcGarage();
              }}
              className="flex items-center gap-1.5 px-2.5 sm:px-3 py-2 sm:py-2.5 bg-slate-950/90 hover:bg-slate-800 border border-amber-500/65 hover:border-amber-400 text-amber-300 rounded-xl text-xs font-bold transition cursor-pointer whitespace-nowrap shrink-0"
              title="Taller RC & Pista Cielo-Tierra 3D"
            >
              <Flag className="w-4 h-4 text-amber-400" />
              <span className="hidden lg:inline">TALLER RC</span>
            </button>
          )}

          <button
            onClick={() => {
              soundManager.playClick();
              onOpenCasino();
            }}
            className="flex items-center gap-1.5 px-2.5 sm:px-3 py-2 sm:py-2.5 bg-gradient-to-r from-rose-950 to-amber-950 hover:from-rose-900 hover:to-amber-900 border border-amber-400/75 text-amber-300 rounded-xl text-xs font-black transition cursor-pointer"
            title="Casino Cyber-Royale"
          >
            <Crown className="w-4 h-4 text-amber-400" />
            <span className="hidden lg:inline">CASINO</span>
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

          {onPause && (
            <button
              type="button"
              onClick={() => {
                soundManager.playClick();
                onPause();
              }}
              className="flex items-center gap-1.5 px-2.5 sm:px-3 py-2 sm:py-2.5 bg-slate-950/90 hover:bg-slate-800 border border-slate-700 hover:border-cyan-400 text-slate-200 rounded-xl text-xs font-bold transition cursor-pointer"
              title="Pausa / Guardar Partida [Esc]"
            >
              <Pause className="w-4 h-4 text-cyan-300" />
              <span className="hidden xl:inline">PAUSA / GUARDAR</span>
            </button>
          )}
        </div>
      </div>

      {/* Bottom Area: Hoverbike HUD + Ball Prompt + Station Proximity Prompt + Touch Controls */}
      <div className={`w-full flex flex-col items-center gap-2.5 ${touchVisible ? 'pb-32 sm:pb-36' : ''}`}>
        {stats.hoverbikeMounted && (
          <div className="pointer-events-auto flex flex-wrap items-center gap-4 px-5 py-2.5 rounded-2xl border-2 border-cyan-400/80 bg-slate-950/95 shadow-[0_0_25px_rgba(0,240,255,0.3)] text-xs">
            <div className="flex items-center gap-2">
              <Zap className={`w-4 h-4 ${stats.hoverbikeTurbo ? 'text-amber-300' : 'text-cyan-400'}`} />
              <span className="font-black text-white tracking-wider">HOVERBIKE APEX</span>
            </div>
            <span className="font-black text-cyan-300 tabular-nums">
              {Math.round(stats.hoverbikeSpeed * 3.6)} KM/H
            </span>
            {stats.hoverbikeTurbo && (
              <span className="px-2 py-0.5 rounded bg-amber-500/25 border border-amber-400 text-amber-300 font-black text-[10px]">
                TURBO ACTIVO
              </span>
            )}
            <span className="text-slate-300 hidden sm:inline">
              WASD Conducir · <span className="text-amber-300 font-bold">[Shift]</span> Turbo · <span className="text-emerald-300 font-bold">[Espacio]</span> Derrape
            </span>
            {onDismountHoverbike && (
              <button
                type="button"
                onClick={onDismountHoverbike}
                className="px-3 py-1 rounded-lg bg-rose-500 hover:bg-rose-400 text-slate-950 font-black text-xs cursor-pointer whitespace-nowrap shrink-0"
              >
                BAJAR [{formatKeyCode(controls.interact)}]
              </button>
            )}
          </div>
        )}

        {!stats.hoverbikeMounted && !sportsState.nearbyBall && !rcRaceState?.active && (
          <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-2 sm:gap-3 px-3.5 py-2 rounded-2xl border border-cyan-500/45 bg-slate-950/92 shadow-[0_0_20px_rgba(0,240,255,0.18)] text-[11px]">
            {(() => {
              const wInfo = WEAPONS[stats.currentWeapon] || WEAPONS.BLASTER;
              const reloadPct = Math.round((stats.reloadProgress ?? 0) * 100);
              const heatPct = Math.min(100, Math.round(stats.weaponHeat ?? 0));
              return (
                <>
                  <div className="flex items-center gap-1.5 font-black text-white">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: wInfo.glowColor }}
                    />
                    <span>{wInfo.name}</span>
                  </div>

                  <div className="flex flex-col min-w-[82px]">
                    <div className="flex items-center justify-between gap-2 text-[10px] font-black tabular-nums">
                      <span className={stats.reloading ? 'text-cyan-300' : 'text-slate-200'}>
                        {stats.reloading
                          ? `RECARGA ${reloadPct}%`
                          : `${stats.ammo ?? stats.maxAmmo ?? 20}/${stats.maxAmmo ?? 20}`}
                      </span>
                      <span className="text-amber-300 flex items-center gap-0.5">
                        <Flame className="w-2.5 h-2.5" />
                        {heatPct}%
                      </span>
                    </div>
                    <div className="w-full h-1.5 mt-0.5 rounded-full bg-slate-900 overflow-hidden border border-slate-800">
                      <div
                        className={`h-full transition-all duration-75 ${
                          stats.reloading
                            ? 'bg-gradient-to-r from-cyan-400 to-emerald-400'
                            : 'bg-gradient-to-r from-emerald-400 via-amber-400 to-rose-500'
                        }`}
                        style={{ width: `${stats.reloading ? reloadPct : heatPct}%` }}
                      />
                    </div>
                  </div>

                  {onCycleWeapon && (
                    <button
                      type="button"
                      onClick={() => {
                        soundManager.playClick();
                        onCycleWeapon();
                      }}
                      className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 border border-amber-400/60 text-amber-300 font-black transition cursor-pointer whitespace-nowrap shrink-0"
                      title={`Cambiar Arma de Plasma [${formatKeyCode(controls.cycleWeapon)}]`}
                    >
                      <RefreshCw className="w-3 h-3" />
                      <span>[{formatKeyCode(controls.cycleWeapon)}] CAMBIAR</span>
                    </button>
                  )}

                  {onReloadWeapon && (
                    <button
                      type="button"
                      onClick={() => {
                        onReloadWeapon();
                      }}
                      disabled={
                        !!stats.reloading ||
                        ((stats.ammo ?? 1) >= (stats.maxAmmo ?? 1) && (stats.weaponHeat ?? 0) < 18)
                      }
                      className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 disabled:opacity-45 border border-cyan-400/60 text-cyan-300 font-black transition cursor-pointer whitespace-nowrap shrink-0"
                      title={`Recargar Arma [${formatKeyCode(controls.reload)}]`}
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>[{formatKeyCode(controls.reload)}] RECARGAR</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onPointerDown={(e) => {
                      e.preventDefault();
                      onVirtualAction('shoot', true);
                    }}
                    onPointerUp={(e) => {
                      e.preventDefault();
                      onVirtualAction('shoot', false);
                    }}
                    onPointerLeave={() => onVirtualAction('shoot', false)}
                    className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-gradient-to-r from-rose-500 to-pink-600 hover:from-rose-400 hover:to-pink-500 text-white font-black transition cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <Target className="w-3 h-3" />
                    <span>[{formatKeyCode(controls.shoot)}] PROBAR</span>
                  </button>
                </>
              );
            })()}
          </div>
        )}

        {!stats.hoverbikeMounted && sportsState.nearbyBall && (
          <div className="pointer-events-auto flex items-center gap-3 px-4 py-2 rounded-xl border-2 border-emerald-400/80 bg-slate-950/95 text-emerald-200 text-xs font-black shadow-[0_0_20px_rgba(16,185,129,0.28)]">
            <span>
              {sportsState.nearbyBall === 'SOCCER'
                ? `⚽ ESTADIO PRO · [${formatKeyCode(controls.shoot)}] PENAL VS ARQUERO ÉLITE (+50/+75 🪙)`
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

        {!stats.hoverbikeMounted && nearbyTarget && (
          <div
            className={`pointer-events-auto flex flex-col sm:flex-row items-center gap-3 px-4 py-3 rounded-2xl border-2 max-w-xl w-full sm:w-auto ${targetColors}`}
          >
            <div className="flex-1 text-center sm:text-left">
              <div className="text-xs sm:text-sm font-black tracking-wide flex items-center justify-center sm:justify-start gap-1.5">
                {nearbyTarget.id === 'MISSION_PORTAL' ? (
                  <Sparkles className="w-4 h-4 text-pink-400" />
                ) : nearbyTarget.id === 'ACHIEVEMENTS_HALL' ? (
                  <Award className="w-4 h-4 text-sky-400" />
                ) : nearbyTarget.id === 'HOVERBIKE_DOCK' ? (
                  <Zap className="w-4 h-4 text-cyan-400" />
                ) : nearbyTarget.id === 'RC_TRACK' ? (
                  <Flag className="w-4 h-4 text-amber-400" />
                ) : nearbyTarget.id === 'STORY_ARCHIVE' ? (
                  <BookOpen className="w-4 h-4 text-purple-400" />
                ) : nearbyTarget.id === 'NEXUS_CAFE' ? (
                  <Coffee className="w-4 h-4 text-amber-300" />
                ) : nearbyTarget.id === 'WISHING_FOUNTAIN' ? (
                  <Sparkles className="w-4 h-4 text-cyan-300" />
                ) : nearbyTarget.id === 'PARKOUR_CHEST' ? (
                  <Gem className="w-4 h-4 text-yellow-300" />
                ) : nearbyTarget.id === 'SHOP_KIOSK' ? (
                  <ShoppingBag className="w-4 h-4 text-amber-400" />
                ) : nearbyTarget.id === 'SHOE_SHOP' ? (
                  <Footprints className="w-4 h-4 text-fuchsia-400" />
                ) : nearbyTarget.id === 'UPGRADE_LAB' ? (
                  <ArrowUpCircle className="w-4 h-4 text-emerald-400" />
                ) : nearbyTarget.id === 'CASINO' ? (
                  <Crown className="w-4 h-4 text-amber-400" />
                ) : nearbyTarget.id === 'SOCCER_COURT' || nearbyTarget.id === 'BASKET_COURT' ? (
                  <Trophy className="w-4 h-4 text-emerald-400" />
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
              className={`px-4 py-2 rounded-xl text-xs font-black tracking-wide transition cursor-pointer whitespace-nowrap shrink-0 ${buttonColors}`}
            >
              [{formatKeyCode(controls.interact)}] {nearbyTarget.actionLabel}
            </button>
          </div>
        )}

        {/* Multi-Touch iPad Control Deck (Free-Roam Plaza or Drivable Hoverbike) */}
        {touchVisible && (
          <TouchPad
            context={stats.hoverbikeMounted ? 'HOVERBIKE' : 'HUB'}
            settings={touchSettings}
            stats={stats}
            nearbyTarget={nearbyTarget}
            sportsState={sportsState}
            onVirtualAction={onVirtualAction}
            onVirtualMoveVector={onVirtualMoveVector}
            onVirtualHoverbikeTurbo={onVirtualHoverbikeTurbo}
            onTriggerDash={onTriggerDash}
            onCycleWeapon={onCycleWeapon}
            onReloadWeapon={onReloadWeapon}
            onInteractTarget={onInteractTarget}
            onDismountHoverbike={onDismountHoverbike}
          />
        )}
      </div>
    </div>
  );
};
