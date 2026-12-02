/**
 * 3D Hangar Command Lobby (Title Screen)
 * Includes full Operator Sign-In, Saved Account Switcher (with optional 4-digit PIN lock),
 * New Operator Profile Registration, and open right-side 3D Hangar Turntable Showcase.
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
  ArrowUpCircle,
  Lock,
  UserPlus,
  Users,
  Trash2,
  CheckCircle2,
  KeyRound,
  Coins,
  Compass,
  X,
  Save,
  FolderOpen,
  BookOpen,
  Award,
} from 'lucide-react';
import { soundManager } from '../audio/soundManager';
import {
  ControlBindings,
  GameSaveSlot,
  OperatorBadge,
  OperatorProfile,
  PlayerStats,
  SaveSlotIndex,
  SuitInfo,
  WeaponInfo,
} from '../game/types';
import { INITIAL_SUITS, WEAPONS, getOperatorRank } from '../game/constants';
import { OPERATOR_BADGES } from '../game/profiles';
import { formatKeyCode } from '../game/controls';

interface TitleScreenProps {
  playerName: string;
  activeProfile: OperatorProfile;
  profiles: OperatorProfile[];
  saveSlots: GameSaveSlot[];
  stats: PlayerStats;
  pendingSector: number;
  storyUnlocked: boolean;
  activeSuit?: SuitInfo;
  currentWeapon?: WeaponInfo;
  controls: ControlBindings;
  isControlsOpen?: boolean;
  isUpgradesOpen?: boolean;
  isIntroOpen?: boolean;
  achievementsCount?: number;
  achievementsTotal?: number;
  onChangePlayerName: (name: string) => void;
  onSelectProfile: (profileId: string) => void;
  onCreateProfile: (name: string, badge: OperatorBadge, pin?: string) => void;
  onDeleteProfile: (profileId: string) => void;
  onSaveToSlot: (slot: SaveSlotIndex) => void;
  onLoadSaveSlot: (slot: SaveSlotIndex) => void;
  onDeleteSaveSlot: (slot: SaveSlotIndex) => void;
  onOpenIntro: () => void;
  onStartStoryMode: () => void;
  onSelectShowcase?: (key: string) => void;
  onStart: () => void;
  onOpenShop: () => void;
  onOpenUpgrades?: () => void;
  onOpenAchievements?: () => void;
  onOpenControls: () => void;
}

const CALLSIGN_SUGGESTIONS = [
  'Santiago',
  'Ing. Nova',
  'Ing. Orion',
  'Ing. Valeria',
  'Ing. Volt',
  'Ing. Cronos',
  'Ing. Titan',
  'Ing. Vector',
];

const SHOWCASE_UNITS: Array<{ key: string; label: string; tag: string; desc: string }> = [
  { key: 'HERO', label: 'Santiago · Protagonista', tag: '16 años · 1.75 m · Siempre Leal', desc: 'Cabello castaño ondulado, ojos cafés, camiseta azul, pantalón cargo negro y tenis blancos' },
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

const BADGE_ORDER: OperatorBadge[] = ['APEX', 'STRIKER', 'ENGINEER', 'CYBER'];

export const TitleScreen: React.FC<TitleScreenProps> = ({
  playerName,
  activeProfile,
  profiles,
  saveSlots,
  stats,
  pendingSector,
  storyUnlocked,
  activeSuit = INITIAL_SUITS[0],
  currentWeapon = WEAPONS.BLASTER,
  controls,
  isControlsOpen = false,
  isUpgradesOpen = false,
  isIntroOpen = false,
  achievementsCount = 0,
  achievementsTotal = 10,
  onChangePlayerName,
  onSelectProfile,
  onCreateProfile,
  onDeleteProfile,
  onSaveToSlot,
  onLoadSaveSlot,
  onDeleteSaveSlot,
  onOpenIntro,
  onStartStoryMode,
  onSelectShowcase,
  onStart,
  onOpenShop,
  onOpenUpgrades,
  onOpenAchievements,
  onOpenControls,
}) => {
  const [showcaseIdx, setShowcaseIdx] = useState(0);
  const [isAccountPanelOpen, setIsAccountPanelOpen] = useState(false);
  const [isSavePanelOpen, setIsSavePanelOpen] = useState(false);
  const [accountTab, setAccountTab] = useState<'ACCOUNTS' | 'REGISTER'>('ACCOUNTS');

  // PIN verification state when switching to a locked profile
  const [pinTargetId, setPinTargetId] = useState<string | null>(null);
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState<string | null>(null);

  // Registration form state
  const [newOpName, setNewOpName] = useState('');
  const [newOpBadge, setNewOpBadge] = useState<OperatorBadge>('APEX');
  const [newOpPin, setNewOpPin] = useState('');
  const [registerError, setRegisterError] = useState<string | null>(null);

  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (isControlsOpen || isUpgradesOpen || isAccountPanelOpen || isSavePanelOpen || isIntroOpen) return;
      const activeTag = document.activeElement?.tagName;
      if (activeTag === 'INPUT' || activeTag === 'TEXTAREA') return;
      if (e.code === 'Enter') {
        e.preventDefault();
        soundManager.playClick();
        onStart();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onStart, isControlsOpen, isUpgradesOpen, isAccountPanelOpen, isSavePanelOpen, isIntroOpen]);

  const handleRandomCallsign = () => {
    soundManager.playClick();
    const others = CALLSIGN_SUGGESTIONS.filter((n) => n !== playerName);
    const pick = others[Math.floor(Math.random() * others.length)] || 'Santiago';
    onChangePlayerName(pick);
  };

  const handleRandomNewProfileName = () => {
    soundManager.playClick();
    const pick = CALLSIGN_SUGGESTIONS[Math.floor(Math.random() * CALLSIGN_SUGGESTIONS.length)] || 'Ing. Nova';
    setNewOpName(pick);
    setRegisterError(null);
  };

  const pickShowcase = (nextIdx: number) => {
    const wrapped = (nextIdx + SHOWCASE_UNITS.length) % SHOWCASE_UNITS.length;
    setShowcaseIdx(wrapped);
    soundManager.playClick();
    onSelectShowcase?.(SHOWCASE_UNITS[wrapped].key);
  };

  const handleAttemptSelectProfile = (profile: OperatorProfile) => {
    soundManager.playClick();
    if (profile.id === activeProfile.id) {
      setIsAccountPanelOpen(false);
      return;
    }
    if (profile.pin) {
      setPinTargetId(profile.id);
      setPinInput('');
      setPinError(null);
      return;
    }
    setPinTargetId(null);
    setPinError(null);
    onSelectProfile(profile.id);
    setIsAccountPanelOpen(false);
  };

  const handleVerifyPinLogin = (profile: OperatorProfile) => {
    soundManager.playClick();
    if (pinInput.trim() === profile.pin) {
      setPinTargetId(null);
      setPinInput('');
      setPinError(null);
      onSelectProfile(profile.id);
      setIsAccountPanelOpen(false);
    } else {
      setPinError('PIN incorrecto');
    }
  };

  const handleSubmitRegister = (e: React.FormEvent) => {
    e.preventDefault();
    soundManager.playClick();
    const trimmedName = newOpName.trim();
    if (trimmedName.length < 2) {
      setRegisterError('Escribe un nombre de al menos 2 caracteres');
      return;
    }
    const cleanPin = newOpPin.trim();
    if (cleanPin.length > 0 && !/^\d{4}$/.test(cleanPin)) {
      setRegisterError('El PIN opcional debe tener exactamente 4 dígitos');
      return;
    }
    onCreateProfile(trimmedName, newOpBadge, cleanPin || undefined);
    setNewOpName('');
    setNewOpPin('');
    setRegisterError(null);
    setAccountTab('ACCOUNTS');
    setIsAccountPanelOpen(false);
  };

  const activeShowcase = SHOWCASE_UNITS[showcaseIdx];
  const badgeMeta = OPERATOR_BADGES[activeProfile.badge || 'APEX'];
  const operatorRank = getOperatorRank(stats.score);
  const bioRank = Object.values(stats.upgrades).reduce((a, b) => a + b, 0);
  const sectorLabel = pendingSector < 10 ? `0${pendingSector}` : `${pendingSector}`;

  return (
    <div className="absolute inset-0 z-30 flex flex-col justify-between p-4 sm:p-6 pointer-events-none bg-gradient-to-r from-slate-950/92 via-slate-950/55 to-transparent">
      {/* Top Unboxed Campaign Metadata Bar */}
      <header className="w-full flex flex-wrap items-center justify-between gap-4 pointer-events-auto border-b border-white/10 pb-3">
        <div className="flex items-center gap-3 text-xs sm:text-sm text-slate-300 font-tech">
          <span className="text-cyan-400 font-bold tracking-wide whitespace-nowrap">
            Vanguardia Cyber: Protocolo Apex
          </span>
          <span className="text-slate-600" aria-hidden="true">·</span>
          <span className="hidden sm:inline whitespace-nowrap">40 Sectores 3D</span>
          <span className="hidden sm:inline text-slate-600" aria-hidden="true">·</span>
          <span className="hidden md:inline whitespace-nowrap">Plaza Orbital, Bio-Forja y 8 Jefes</span>
        </div>

        <div className="flex items-center gap-4 text-xs text-slate-300 font-tech">
          <button
            type="button"
            onClick={() => {
              soundManager.playClick();
              onOpenIntro();
            }}
            className="hover:text-rose-300 text-rose-200 transition-colors cursor-pointer whitespace-nowrap"
          >
            Prólogo / Lore
          </button>
          <button
            type="button"
            onClick={() => {
              soundManager.playClick();
              onOpenShop();
            }}
            className="hover:text-amber-300 transition-colors cursor-pointer whitespace-nowrap"
          >
            Armería y Zapatería
          </button>
          {onOpenUpgrades && (
            <button
              type="button"
              onClick={() => {
                soundManager.playClick();
                onOpenUpgrades();
              }}
              className="hover:text-emerald-300 transition-colors cursor-pointer whitespace-nowrap"
            >
              Bio-Forja
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              soundManager.playClick();
              onOpenControls();
            }}
            className="hover:text-cyan-300 transition-colors cursor-pointer whitespace-nowrap"
          >
            Controles
          </button>
        </div>
      </header>

      {/* Main Split Area: Left Hangar Command Deck + Right Open 3D Turntable Showcase */}
      <div className="flex-1 min-h-0 flex flex-col lg:flex-row items-center justify-between gap-5 py-3">
        {/* Left Command Console */}
        <section className="pointer-events-auto w-full max-w-xl max-h-full overflow-y-auto bg-slate-950/90 border border-cyan-500/35 rounded-2xl p-5 sm:p-6 shadow-[0_20px_50px_rgba(0,0,0,0.65)]">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
            <p className="text-xs font-tech text-cyan-400 tracking-wider">
              Hangar Orbital 3D · Acceso de Operador
            </p>
            <div className="flex items-center gap-1.5 flex-wrap">
              <span
                className="px-2 py-0.5 rounded-md border text-[10px] font-tech font-bold"
                style={{
                  color: operatorRank.accentHex,
                  borderColor: `${operatorRank.accentHex}70`,
                  backgroundColor: `${operatorRank.accentHex}18`,
                }}
              >
                Rango: {operatorRank.title}
              </span>
              <span className={`px-2 py-0.5 rounded-md border text-[10px] font-tech font-bold ${badgeMeta.chipClass}`}>
                {badgeMeta.title}
              </span>
            </div>
          </div>

          <h1 className="font-display text-2xl sm:text-4xl font-bold leading-tight text-white tracking-tight text-balance mb-2.5">
            Vanguardia Cyber:{' '}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-sky-300 to-amber-400">
              Protocolo Apex
            </span>
          </h1>

          <p className="text-slate-300 text-xs sm:text-sm leading-relaxed mb-4">
            Acción táctica 3D cyberpunk en 40 sectores hostiles. Inicia sesión con tu perfil de operador para guardar créditos, armas, calzado, bio-mejoras y sector actual.
          </p>

          {/* Active Session & Sign-In Control Box */}
          <div className="mb-4 rounded-xl bg-slate-900/90 border border-slate-700/80 p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
              <div className="flex items-center gap-2 min-w-0">
                <User className="w-4 h-4 text-cyan-400 shrink-0" />
                <span className="text-xs font-semibold text-slate-200 truncate">
                  Sesión Activa: <span className="text-emerald-300 font-bold">{playerName.trim() || 'Santiago'}</span>
                </span>
                {activeProfile.pin && (
                  <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-amber-500/15 border border-amber-400/40 text-[10px] text-amber-300 font-tech">
                    <Lock className="w-2.5 h-2.5" />
                    PIN
                  </span>
                )}
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    soundManager.playClick();
                    setIsAccountPanelOpen(false);
                    setIsSavePanelOpen((prev) => !prev);
                  }}
                  className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                    isSavePanelOpen
                      ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                      : 'bg-slate-800 hover:bg-slate-700 border-emerald-500/40 text-emerald-300'
                  }`}
                >
                  <Save className="w-3.5 h-3.5" />
                  Partidas ({saveSlots.filter((s) => !s.isEmpty).length}/3)
                </button>

                <button
                  type="button"
                  onClick={() => {
                    soundManager.playClick();
                    setIsSavePanelOpen(false);
                    setPinTargetId(null);
                    setPinError(null);
                    setRegisterError(null);
                    setIsAccountPanelOpen((prev) => !prev);
                  }}
                  className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                    isAccountPanelOpen
                      ? 'bg-cyan-500/20 border-cyan-400 text-cyan-200'
                      : 'bg-slate-800 hover:bg-slate-700 border-slate-600 text-cyan-300'
                  }`}
                >
                  {isAccountPanelOpen ? (
                    <>
                      <X className="w-3.5 h-3.5" />
                      Cerrar Acceso
                    </>
                  ) : (
                    <>
                      <Users className="w-3.5 h-3.5" />
                      Cuentas ({profiles.length})
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Editable Callsign Row */}
            <div className="flex items-center gap-2 mb-3">
              <input
                id="engineer-name-input"
                type="text"
                maxLength={22}
                value={playerName}
                onChange={(e) => onChangePlayerName(e.target.value)}
                placeholder="Nombre de operador..."
                className="flex-1 bg-slate-950 border border-slate-700 focus:border-cyan-400 outline-none rounded-lg px-3 py-2 text-sm font-semibold text-white placeholder:text-slate-500 transition-colors"
              />
              <button
                type="button"
                onClick={handleRandomCallsign}
                title="Generar nombre aleatorio"
                className="p-2 bg-slate-950 hover:bg-slate-800 border border-slate-700 hover:border-cyan-400 text-cyan-300 rounded-lg transition-colors cursor-pointer"
              >
                <Dices className="w-4 h-4" />
              </button>
            </div>

            {/* Session Progress Strip */}
            <div className="grid grid-cols-3 gap-2 pt-2.5 border-t border-slate-800 text-[11px] font-tech">
              <div className="flex items-center gap-1.5 text-slate-300">
                <Compass className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                <span className="truncate">
                  Sector <strong className="text-white tabular-nums">{sectorLabel}/40</strong>
                </span>
              </div>
              <div className="flex items-center gap-1.5 text-slate-300">
                <Coins className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                <span className="truncate">
                  <strong className="text-amber-300 tabular-nums">{stats.coins}</strong> Créd.
                </span>
              </div>
              <div className="flex items-center gap-1.5 text-slate-300">
                <ArrowUpCircle className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                <span className="truncate">
                  Bio Nv.<strong className="text-emerald-300 tabular-nums">{bioRank}</strong>
                </span>
              </div>
            </div>

            {/* Expandable Sign-In & Profile Registration Panel */}
            {isAccountPanelOpen && (
              <div className="mt-3 pt-3 border-t border-cyan-500/30 space-y-3">
                <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-950 rounded-lg border border-slate-800 text-xs">
                  <button
                    type="button"
                    onClick={() => {
                      soundManager.playClick();
                      setAccountTab('ACCOUNTS');
                    }}
                    className={`flex items-center justify-center gap-1.5 py-1.5 rounded-md font-semibold transition-colors cursor-pointer ${
                      accountTab === 'ACCOUNTS'
                        ? 'bg-cyan-500/20 text-cyan-300'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    <Users className="w-3.5 h-3.5" />
                    Perfiles Guardados ({profiles.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      soundManager.playClick();
                      setAccountTab('REGISTER');
                    }}
                    className={`flex items-center justify-center gap-1.5 py-1.5 rounded-md font-semibold transition-colors cursor-pointer ${
                      accountTab === 'REGISTER'
                        ? 'bg-emerald-500/20 text-emerald-300'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    <UserPlus className="w-3.5 h-3.5" />
                    Nuevo Operador
                  </button>
                </div>

                {accountTab === 'ACCOUNTS' ? (
                  <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                    {profiles.map((prof) => {
                      const isCurrent = prof.id === activeProfile.id;
                      const profBadge = OPERATOR_BADGES[prof.badge || 'APEX'];
                      const showPinPrompt = pinTargetId === prof.id;
                      const pSector = prof.pendingSector < 10 ? `0${prof.pendingSector}` : `${prof.pendingSector}`;
                      return (
                        <div
                          key={prof.id}
                          className={`rounded-lg border p-2.5 transition-colors ${
                            isCurrent
                              ? 'bg-cyan-950/40 border-cyan-400/70'
                              : 'bg-slate-950 border-slate-800 hover:border-slate-600'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <button
                              type="button"
                              onClick={() => handleAttemptSelectProfile(prof)}
                              className="flex-1 min-w-0 text-left flex items-center gap-2.5 cursor-pointer"
                            >
                              <span className={`px-1.5 py-0.5 rounded border text-[10px] font-tech font-bold shrink-0 ${profBadge.chipClass}`}>
                                {profBadge.label}
                              </span>
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center gap-1.5">
                                  <span className="text-xs font-bold text-white truncate">{prof.name}</span>
                                  {prof.pin && <Lock className="w-3 h-3 text-amber-400 shrink-0" />}
                                  {isCurrent && (
                                    <span className="inline-flex items-center gap-1 text-[10px] font-tech text-emerald-300">
                                      <CheckCircle2 className="w-3 h-3" />
                                      Activa
                                    </span>
                                  )}
                                </div>
                                <div className="text-[10px] font-tech text-slate-400 tabular-nums">
                                  Sector {pSector} · {prof.coins} Créd. · {prof.unlockedWeapons.length} Armas
                                </div>
                              </div>
                            </button>

                            {profiles.length > 1 && (
                              <button
                                type="button"
                                onClick={() => {
                                  soundManager.playClick();
                                  onDeleteProfile(prof.id);
                                }}
                                title="Eliminar perfil"
                                className="p-1.5 text-slate-500 hover:text-red-400 hover:bg-red-950/40 rounded-md transition-colors cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>

                          {showPinPrompt && (
                            <div className="mt-2 pt-2 border-t border-slate-800 flex flex-wrap items-center gap-2">
                              <KeyRound className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                              <input
                                type="password"
                                inputMode="numeric"
                                maxLength={4}
                                value={pinInput}
                                onChange={(e) => {
                                  setPinInput(e.target.value.replace(/\D/g, '').slice(0, 4));
                                  setPinError(null);
                                }}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') {
                                    e.preventDefault();
                                    handleVerifyPinLogin(prof);
                                  }
                                }}
                                placeholder="PIN 4 dígitos"
                                className="w-28 bg-slate-900 border border-amber-500/50 focus:border-amber-400 outline-none rounded px-2.5 py-1 text-xs font-tech text-white tabular-nums"
                              />
                              <button
                                type="button"
                                onClick={() => handleVerifyPinLogin(prof)}
                                className="px-2.5 py-1 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-[11px] rounded cursor-pointer"
                              >
                                Desbloquear
                              </button>
                              {pinError && (
                                <span className="text-[11px] text-red-400 font-semibold">{pinError}</span>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <form onSubmit={handleSubmitRegister} className="space-y-2.5 bg-slate-950 p-3 rounded-lg border border-slate-800">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <div className="sm:col-span-2 flex items-center gap-1.5">
                        <input
                          type="text"
                          maxLength={22}
                          value={newOpName}
                          onChange={(e) => {
                            setNewOpName(e.target.value);
                            setRegisterError(null);
                          }}
                          placeholder="Nombre del nuevo operador..."
                          className="flex-1 bg-slate-900 border border-slate-700 focus:border-emerald-400 outline-none rounded-lg px-3 py-1.5 text-xs font-semibold text-white"
                        />
                        <button
                          type="button"
                          onClick={handleRandomNewProfileName}
                          title="Nombre aleatorio"
                          className="p-1.5 bg-slate-900 hover:bg-slate-800 border border-slate-700 text-emerald-300 rounded-lg cursor-pointer"
                        >
                          <Dices className="w-4 h-4" />
                        </button>
                      </div>

                      <input
                        type="password"
                        inputMode="numeric"
                        maxLength={4}
                        value={newOpPin}
                        onChange={(e) => {
                          setNewOpPin(e.target.value.replace(/\D/g, '').slice(0, 4));
                          setRegisterError(null);
                        }}
                        placeholder="PIN 4 dígitos (opc.)"
                        className="bg-slate-900 border border-slate-700 focus:border-amber-400 outline-none rounded-lg px-2.5 py-1.5 text-xs font-tech text-white tabular-nums"
                      />
                    </div>

                    <div>
                      <div className="text-[11px] text-slate-400 mb-1.5">Especialidad e Insignia</div>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                        {BADGE_ORDER.map((badgeKey) => {
                          const meta = OPERATOR_BADGES[badgeKey];
                          const selected = newOpBadge === badgeKey;
                          return (
                            <button
                              key={badgeKey}
                              type="button"
                              onClick={() => {
                                soundManager.playClick();
                                setNewOpBadge(badgeKey);
                              }}
                              className={`px-2 py-1.5 rounded-lg border text-[11px] font-tech font-bold transition-colors cursor-pointer ${
                                selected
                                  ? meta.chipClass
                                  : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
                              }`}
                            >
                              {meta.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {registerError && (
                      <div className="text-[11px] text-red-400 font-semibold">{registerError}</div>
                    )}

                    <button
                      type="submit"
                      className="w-full flex items-center justify-center gap-2 py-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs rounded-lg transition-colors cursor-pointer"
                    >
                      <UserPlus className="w-4 h-4" />
                      Crear Perfil e Iniciar Sesión
                    </button>
                  </form>
                )}
              </div>
            )}

            {/* 3-Slot Save / Load Panel Before Entering */}
            {isSavePanelOpen && (
              <div className="mt-3 pt-3 border-t border-emerald-500/35 space-y-2">
                <div className="flex items-center justify-between text-[11px] font-tech text-emerald-300">
                  <span className="font-bold flex items-center gap-1.5">
                    <Save className="w-3.5 h-3.5" /> Ranuras de Partida Guardada (Máx. 3)
                  </span>
                  <span className="text-slate-400">Guarda o carga antes de entrar</span>
                </div>

                {saveSlots.map((slot) => {
                  const formattedDate = slot.savedAt
                    ? new Date(slot.savedAt).toLocaleString('es-ES', {
                        day: '2-digit',
                        month: '2-digit',
                        hour: '2-digit',
                        minute: '2-digit',
                      })
                    : '';
                  return (
                    <div
                      key={slot.slot}
                      className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-lg bg-slate-950 border border-slate-800"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <span className="px-1.5 py-0.5 rounded bg-emerald-500/15 border border-emerald-400/40 text-[10px] font-tech font-bold text-emerald-300 tabular-nums">
                            RANURA {slot.slot}
                          </span>
                          <span className="text-xs font-bold text-white truncate">
                            {slot.isEmpty ? 'Vacía' : `${slot.operatorName} · ${slot.locationLabel}`}
                          </span>
                        </div>
                        {!slot.isEmpty && (
                          <div className="text-[10px] text-slate-400 font-tech mt-0.5 tabular-nums">
                            {slot.coins} 🪙 · Sector {slot.pendingSector}/40 · {formattedDate}
                          </div>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            soundManager.playEquip();
                            onSaveToSlot(slot.slot);
                          }}
                          className="flex items-center gap-1 px-2 py-1 rounded bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-[11px] cursor-pointer"
                          title="Guardar estado actual en esta ranura"
                        >
                          <Save className="w-3 h-3" /> Guardar
                        </button>
                        <button
                          type="button"
                          disabled={slot.isEmpty}
                          onClick={() => {
                            soundManager.playClick();
                            onLoadSaveSlot(slot.slot);
                          }}
                          className="flex items-center gap-1 px-2 py-1 rounded bg-cyan-500 hover:bg-cyan-400 disabled:opacity-35 disabled:cursor-not-allowed text-slate-950 font-bold text-[11px] cursor-pointer"
                          title="Cargar esta partida e iniciar"
                        >
                          <FolderOpen className="w-3 h-3" /> Cargar
                        </button>
                        {!slot.isEmpty && (
                          <button
                            type="button"
                            onClick={() => {
                              soundManager.playClick();
                              onDeleteSaveSlot(slot.slot);
                            }}
                            className="p-1 text-slate-500 hover:text-rose-400 cursor-pointer"
                            title="Borrar ranura"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Active Loadout Summary */}
          <div className="grid grid-cols-2 gap-4 py-3 mb-4 border-y border-white/10 text-xs">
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
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                soundManager.playClick();
                onStart();
              }}
              className="flex-1 min-w-[190px] flex items-center justify-center gap-2.5 px-6 py-3.5 bg-gradient-to-r from-cyan-500 to-sky-500 hover:from-cyan-400 hover:to-sky-400 text-slate-950 font-bold text-sm sm:text-base rounded-xl shadow-[0_0_24px_rgba(6,182,212,0.45)] transition-transform hover:scale-[1.02] active:scale-95 cursor-pointer whitespace-nowrap"
            >
              <Play className="w-5 h-5 fill-slate-950" />
              Entrar a la Plaza 3D
            </button>

            <button
              type="button"
              onClick={() => {
                soundManager.playClick();
                onStartStoryMode();
              }}
              className={`flex items-center justify-center gap-2 px-4 py-3.5 rounded-xl font-semibold text-sm transition-colors cursor-pointer whitespace-nowrap border ${
                storyUnlocked
                  ? 'bg-gradient-to-r from-rose-600/85 to-amber-500/85 hover:from-rose-500 hover:to-amber-400 border-amber-300 text-white shadow-[0_0_20px_rgba(244,63,94,0.3)]'
                  : 'bg-slate-900 border-slate-700 text-slate-400 hover:text-slate-200'
              }`}
              title={
                storyUnlocked
                  ? 'Modo Historia Final desbloqueado: escapa a la realidad'
                  : 'Se desbloquea al completar el Sector 40'
              }
            >
              {storyUnlocked ? <BookOpen className="w-4 h-4 text-amber-200" /> : <Lock className="w-3.5 h-3.5 text-slate-500" />}
              <span>{storyUnlocked ? 'Modo Historia' : 'Historia (Sec. 40)'}</span>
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

            {onOpenUpgrades && (
              <button
                type="button"
                onClick={() => {
                  soundManager.playClick();
                  onOpenUpgrades();
                }}
                className="flex items-center justify-center gap-2 px-4 py-3.5 bg-slate-900 hover:bg-slate-800 border border-emerald-500/50 hover:border-emerald-400 text-emerald-300 font-semibold text-sm rounded-xl transition-colors cursor-pointer whitespace-nowrap"
              >
                <ArrowUpCircle className="w-4 h-4 text-emerald-400" />
                Bio-Forja
              </button>
            )}

            {onOpenAchievements && (
              <button
                type="button"
                onClick={() => {
                  soundManager.playClick();
                  onOpenAchievements();
                }}
                className="flex items-center justify-center gap-2 px-4 py-3.5 bg-slate-900 hover:bg-slate-800 border border-sky-500/50 hover:border-sky-400 text-sky-300 font-semibold text-sm rounded-xl transition-colors cursor-pointer whitespace-nowrap tabular-nums"
              >
                <Award className="w-4 h-4 text-sky-400" />
                Logros ({achievementsCount}/{achievementsTotal})
              </button>
            )}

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
          Moverse 3D · <span className="text-sky-300">Shift</span> Dash ·{' '}
          <span className="text-emerald-400">{formatKeyCode(controls.crouch)}</span> Agachar ·{' '}
          <span className="text-cyan-400">{formatKeyCode(controls.jump)}</span> Saltar ·{' '}
          <span className="text-pink-400">{formatKeyCode(controls.shoot)}</span> Disparar ·{' '}
          <span className="text-amber-400">{formatKeyCode(controls.bomb)}</span> Bomba ·{' '}
          <span className="text-cyan-400">{formatKeyCode(controls.interact)}</span> Tienda/NPC
        </div>
      </footer>
    </div>
  );
};
