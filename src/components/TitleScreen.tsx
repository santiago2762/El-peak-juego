/**
 * 3D Hangar Command Lobby (Title Screen)
 * Left-anchored command console keeping the right-side 3D Hangar Turntable clear
 * so players can inspect their live Engineer rig, redesigned enemies, and all 8 unique Bosses.
 */

import React, { useState } from 'react';
import {
  Play,
  Shield,
  User,
  Dices,
  Keyboard,
  Crosshair,
  ChevronLeft,
  ChevronRight,
  Sparkles,
} from 'lucide-react';
import { soundManager } from '../audio/soundManager';
import { ControlBindings, SuitInfo, WeaponInfo } from '../game/types';
import { INITIAL_SUITS, WEAPONS } from '../game/constants';
import { formatKeyCode } from '../game/controls';

interface TitleScreenProps {
  playerName: string;
  activeSuit?: SuitInfo;
  currentWeapon?: WeaponInfo;
  controls: ControlBindings;
  isControlsOpen?: boolean;
  onChangePlayerName: (name: string) => void;
  onSelectShowcase?: (key: string) => void;
  onStart: () => void;
  onOpenShop: () => void;
  onOpenControls: () => void;
}

const CALLSIGN_SUGGESTIONS = [
  'Ing. Nova',
  'Ing. Orion',
  'Ing. Valeria',
  'Ing. Volt',
  'Ing. Cronos',
  'Ing. Titan',
  'Ing. Vector',
  'Ing. Gauss',
];

const SHOWCASE_UNITS: Array<{ key: string; label: string; tag: string; desc: string }> = [
  { key: 'HERO', label: 'Tu Ingeniero', tag: 'Traje Equipado', desc: 'Modelo articulado con traje y armamento activos' },
  { key: 'SKULL', label: 'Cráneo Stalker', tag: 'Enemigo Base', desc: 'Mandíbula articulada, monocle láser y propulsores' },
  { key: 'DRONE', label: 'Dron VTOL', tag: 'Enemigo Aéreo', desc: 'Rotores duales rotatorios y cañones de plasma' },
  { key: 'MINIBOSS_DRILL', label: 'Titán Perforador MK-I', tag: 'Mini-Jefe · Sector 05', desc: 'Orugas blindadas y taladros de tungsteno giratorios' },
  { key: 'BOSS_DATA', label: 'Leviatán Mainframe', tag: 'Jefe · Sector 10', desc: 'Monolito flotante con anillos giroscópicos y alas de datos' },
  { key: 'MINIBOSS_TESLA', label: 'Apex Guardián Tesla', tag: 'Mini-Jefe · Sector 15', desc: 'Caminante de alto voltaje con bobinas Tesla en arco' },
  { key: 'BOSS_CRONOS_EXCAVATOR', label: 'Cronos Excavador Titán', tag: 'Jefe · Sector 20', desc: 'Coloso cuadrúpedo con sierra circular frontal y garras' },
  { key: 'MINIBOSS_CRYO', label: 'Coloso Crio-Cuántico', tag: 'Mini-Jefe · Sector 25', desc: 'Gólem glacial cristalino con fragmentos orbitales' },
  { key: 'BOSS_HYPERION', label: 'Reactor Solar Hyperion', tag: 'Jefe · Sector 30', desc: 'Astrolabio solar Dyson de 3 anillos concéntricos' },
  { key: 'MINIBOSS_NANOBEAST', label: 'Bio-Meca Nanotech', tag: 'Mini-Jefe · Sector 35', desc: 'Depredador mantis con guadañas y aguijón escorpión' },
  { key: 'BOSS_CRONOS_ABSOLUTE', label: 'Cronos Titan Absoluto', tag: 'Jefe Final · Sector 40', desc: 'Soberano serafín de platino y oro con 6 alas láser' },
];

export const TitleScreen: React.FC<TitleScreenProps> = ({
  playerName,
  activeSuit = INITIAL_SUITS[0],
  currentWeapon = WEAPONS.BLASTER,
  controls,
  isControlsOpen = false,
  onChangePlayerName,
  onSelectShowcase,
  onStart,
  onOpenShop,
  onOpenControls,
}) => {
  const [showcaseIdx, setShowcaseIdx] = useState(0);

  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (isControlsOpen) return;
      if (e.code === 'Enter') {
        e.preventDefault();
        soundManager.playClick();
        onStart();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onStart, isControlsOpen]);

  const handleRandomCallsign = () => {
    soundManager.playClick();
    const others = CALLSIGN_SUGGESTIONS.filter((n) => n !== playerName);
    const pick = others[Math.floor(Math.random() * others.length)] || 'Ing. Apex';
    onChangePlayerName(pick);
  };

  const pickShowcase = (nextIdx: number) => {
    const wrapped = (nextIdx + SHOWCASE_UNITS.length) % SHOWCASE_UNITS.length;
    setShowcaseIdx(wrapped);
    soundManager.playClick();
    onSelectShowcase?.(SHOWCASE_UNITS[wrapped].key);
  };

  const activeShowcase = SHOWCASE_UNITS[showcaseIdx];

  return (
    <div className="absolute inset-0 z-30 flex flex-col justify-between p-4 sm:p-7 pointer-events-none bg-gradient-to-r from-slate-950/92 via-slate-950/55 to-transparent">
      {/* Top Unboxed Campaign Metadata Bar */}
      <header className="w-full flex flex-wrap items-center justify-between gap-4 pointer-events-auto border-b border-white/10 pb-3">
        <div className="flex items-center gap-3 text-xs sm:text-sm text-slate-300 font-tech">
          <span className="text-cyan-400 font-bold tracking-wide whitespace-nowrap">El Camino del Ingeniero</span>
          <span className="text-slate-600" aria-hidden="true">·</span>
          <span className="hidden sm:inline whitespace-nowrap">40 Sectores 3D</span>
          <span className="hidden sm:inline text-slate-600" aria-hidden="true">·</span>
          <span className="hidden md:inline whitespace-nowrap">4 Mini-Jefes y 4 Jefes Únicos</span>
        </div>

        <div className="flex items-center gap-4 text-xs text-slate-300 font-tech">
          <button
            type="button"
            onClick={() => {
              soundManager.playClick();
              onOpenShop();
            }}
            className="hover:text-amber-300 transition-colors cursor-pointer whitespace-nowrap"
          >
            Armería y Trajes
          </button>
          <button
            type="button"
            onClick={() => {
              soundManager.playClick();
              onOpenControls();
            }}
            className="hover:text-cyan-300 transition-colors cursor-pointer whitespace-nowrap"
          >
            Configurar Controles
          </button>
        </div>
      </header>

      {/* Main Split Area: Left Hangar Command Deck + Right Open 3D Turntable Showcase */}
      <div className="flex-1 flex flex-col lg:flex-row items-center lg:items-center justify-between gap-6 py-4">
        {/* Left Command Console */}
        <section className="pointer-events-auto w-full max-w-xl bg-slate-950/88 border border-cyan-500/35 rounded-2xl p-5 sm:p-7 shadow-[0_20px_50px_rgba(0,0,0,0.6)]">
          <p className="text-xs font-tech text-cyan-400 tracking-wider mb-1.5">
            Hangar Orbital 3D · Edición Táctica
          </p>

          <h1 className="font-display text-3xl sm:text-4xl lg:text-[42px] font-bold leading-tight text-white tracking-tight text-balance mb-3">
            El Camino del <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-sky-300 to-amber-400">Ingeniero</span>
          </h1>

          <p className="text-slate-300 text-sm leading-relaxed mb-5">
            Recorre 40 sectores tridimensionales, agáchate bajo barreras láser, usa coberturas tácticas y derrota a 8 jefes de diseño único hasta enfrentar al Cronos Titan Absoluto.
          </p>

          {/* Engineer Callsign Registration */}
          <div className="mb-5">
            <div className="flex items-center justify-between mb-2 text-xs">
              <label htmlFor="engineer-name-input" className="font-semibold text-slate-200 flex items-center gap-1.5">
                <User className="w-3.5 h-3.5 text-cyan-400" />
                Nombre del Ingeniero
              </label>
              <span className="font-tech text-emerald-400">
                {playerName.trim() || 'Ing. Apex'}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <input
                id="engineer-name-input"
                type="text"
                maxLength={22}
                value={playerName}
                onChange={(e) => onChangePlayerName(e.target.value)}
                placeholder="Ej: Ing. Alexander..."
                className="flex-1 bg-slate-900 border border-slate-700 focus:border-cyan-400 outline-none rounded-xl px-4 py-2.5 text-sm font-semibold text-white placeholder:text-slate-500 transition-colors"
              />
              <button
                type="button"
                onClick={handleRandomCallsign}
                title="Generar nombre aleatorio"
                className="p-2.5 bg-slate-900 hover:bg-slate-800 border border-slate-700 hover:border-cyan-400 text-cyan-300 rounded-xl transition-colors cursor-pointer"
              >
                <Dices className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Active Loadout Summary (Clean hairline divider, unboxed metrics) */}
          <div className="grid grid-cols-2 gap-4 py-3.5 mb-5 border-y border-white/10 text-xs">
            <div className="min-w-0">
              <div className="text-slate-400 mb-0.5 flex items-center gap-1.5">
                <Shield className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                <span>Traje Activo</span>
              </div>
              <div className="font-semibold text-white truncate">{activeSuit.name}</div>
              <div className="font-tech text-[11px] text-slate-400 tabular-nums">
                {100 + activeSuit.bonusHp} HP · Daño x{activeSuit.damageMultiplier.toFixed(2)}
              </div>
            </div>

            <div className="min-w-0">
              <div className="text-slate-400 mb-0.5 flex items-center gap-1.5">
                <Crosshair className="w-3.5 h-3.5 text-pink-400 shrink-0" />
                <span>Arma Principal</span>
              </div>
              <div className="font-semibold text-white truncate">{currentWeapon.name}</div>
              <div className="font-tech text-[11px] text-slate-400 tabular-nums">
                Daño {currentWeapon.damage} · Velocidad {currentWeapon.bulletSpeed}
              </div>
            </div>
          </div>

          {/* Primary & Secondary Actions */}
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => {
                soundManager.playClick();
                onStart();
              }}
              className="flex-1 min-w-[200px] flex items-center justify-center gap-2.5 px-6 py-3.5 bg-gradient-to-r from-cyan-500 to-sky-500 hover:from-cyan-400 hover:to-sky-400 text-slate-950 font-bold text-sm sm:text-base rounded-xl shadow-[0_0_24px_rgba(6,182,212,0.45)] transition-transform hover:scale-[1.02] active:scale-95 cursor-pointer whitespace-nowrap"
            >
              <Play className="w-5 h-5 fill-slate-950" />
              Iniciar Misión
            </button>

            <button
              type="button"
              onClick={() => {
                soundManager.playClick();
                onOpenShop();
              }}
              className="flex items-center justify-center gap-2 px-4 py-3.5 bg-slate-900 hover:bg-slate-800 border border-amber-500/50 hover:border-amber-400 text-amber-300 font-semibold text-sm rounded-xl transition-colors cursor-pointer whitespace-nowrap"
            >
              <Sparkles className="w-4 h-4 text-amber-400" />
              Armería
            </button>

            <button
              type="button"
              onClick={() => {
                soundManager.playClick();
                onOpenControls();
              }}
              className="flex items-center justify-center gap-2 px-4 py-3.5 bg-slate-900 hover:bg-slate-800 border border-slate-700 hover:border-cyan-400 text-slate-200 font-semibold text-sm rounded-xl transition-colors cursor-pointer whitespace-nowrap"
            >
              <Keyboard className="w-4 h-4 text-cyan-400" />
              Controles
            </button>
          </div>
        </section>

        {/* Right Side: Interactive 3D Hangar Turntable Inspector (unobstructed character view above it) */}
        <aside className="pointer-events-auto self-stretch lg:self-end flex flex-col justify-end items-center lg:items-end w-full lg:w-auto">
          <div className="w-full sm:w-[360px] bg-slate-950/88 border border-slate-800 rounded-2xl p-3.5 shadow-xl">
            <div className="flex items-center justify-between gap-2 mb-2">
              <div className="min-w-0">
                <div className="text-[11px] font-tech text-amber-400 truncate">
                  {activeShowcase.tag}
                </div>
                <div className="text-sm font-bold text-white truncate">
                  {activeShowcase.label}
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => pickShowcase(showcaseIdx - 1)}
                  className="p-2 bg-slate-900 hover:bg-slate-800 border border-slate-700 hover:border-cyan-400 text-cyan-300 rounded-lg transition-colors cursor-pointer"
                  title="Modelo anterior"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <span className="font-tech text-[11px] text-slate-400 tabular-nums px-1">
                  {showcaseIdx + 1}/{SHOWCASE_UNITS.length}
                </span>
                <button
                  type="button"
                  onClick={() => pickShowcase(showcaseIdx + 1)}
                  className="p-2 bg-slate-900 hover:bg-slate-800 border border-slate-700 hover:border-cyan-400 text-cyan-300 rounded-lg transition-colors cursor-pointer"
                  title="Siguiente modelo"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            <p className="text-[11px] text-slate-400 leading-snug mb-2.5">
              {activeShowcase.desc}
            </p>

            {/* Quick Category Jump Buttons */}
            <div className="grid grid-cols-3 gap-1.5 p-1 bg-slate-900 rounded-lg text-[11px]">
              <button
                type="button"
                onClick={() => pickShowcase(0)}
                className={`py-1.5 rounded-md font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  showcaseIdx === 0 ? 'bg-cyan-500/20 text-cyan-300' : 'text-slate-400 hover:text-white'
                }`}
              >
                Tu Traje
              </button>
              <button
                type="button"
                onClick={() => pickShowcase(showcaseIdx === 1 ? 2 : 1)}
                className={`py-1.5 rounded-md font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  showcaseIdx === 1 || showcaseIdx === 2 ? 'bg-pink-500/20 text-pink-300' : 'text-slate-400 hover:text-white'
                }`}
              >
                Enemigos
              </button>
              <button
                type="button"
                onClick={() => pickShowcase(showcaseIdx >= 3 ? showcaseIdx + 1 : 3)}
                className={`py-1.5 rounded-md font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  showcaseIdx >= 3 ? 'bg-amber-500/20 text-amber-300' : 'text-slate-400 hover:text-white'
                }`}
              >
                8 Jefes 3D
              </button>
            </div>
          </div>
        </aside>
      </div>

      {/* Bottom Clean Controls Reference */}
      <footer className="w-full flex justify-center pointer-events-auto">
        <div className="text-center font-tech text-[11px] sm:text-xs text-slate-300 bg-slate-950/85 px-4 py-2 rounded-xl border border-slate-800/90">
          <span className="text-cyan-400">
            {formatKeyCode(controls.moveForward)}/{formatKeyCode(controls.moveLeft)}/{formatKeyCode(controls.moveBackward)}/{formatKeyCode(controls.moveRight)}
          </span>{' '}
          Moverse 3D · <span className="text-emerald-400">{formatKeyCode(controls.crouch)}</span> Agachar ·{' '}
          <span className="text-cyan-400">{formatKeyCode(controls.jump)}</span> Saltar ·{' '}
          <span className="text-pink-400">{formatKeyCode(controls.shoot)}</span> Disparar ·{' '}
          <span className="text-amber-400">{formatKeyCode(controls.bomb)}</span> Bomba ·{' '}
          <span className="text-cyan-400">{formatKeyCode(controls.interact)}</span> Tienda/NPC
        </div>
      </footer>
    </div>
  );
};
