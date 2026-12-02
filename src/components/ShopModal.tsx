/**
 * Apex Suits, Tactical Weapons & Cyber-Stride Shoes Storefront
 * Flashy themed storefront spotlight cards, custom SVG artwork, and stat comparison bars.
 */

import React, { useEffect, useState } from 'react';
import {
  X,
  Check,
  Lock,
  Zap,
  Shield,
  Heart,
  Bomb,
  Coins,
  Sparkles,
  Filter,
  Crosshair,
  Footprints,
  ArrowUpCircle,
  Star,
  Cpu,
} from 'lucide-react';
import {
  CompanionDroneInfo,
  ControlBindings,
  DroneSkinId,
  ShoeInfo,
  SuitInfo,
  WeaponInfo,
  WeaponType,
} from '../game/types';
import { COMPANION_DRONES, DRONE_UPGRADE_COSTS } from '../game/constants';
import { formatKeyCode } from '../game/controls';
import { soundManager } from '../audio/soundManager';

interface ShopModalProps {
  initialTab?: 'SUITS' | 'WEAPONS' | 'SHOES' | 'DRONES';
  suits: SuitInfo[];
  activeSuitId: string;
  shoes: ShoeInfo[];
  activeShoeId: string;
  weapons: Record<WeaponType, WeaponInfo>;
  currentWeapon: WeaponType;
  unlockedWeapons: WeaponType[];
  droneLevel: number;
  activeDroneId: DroneSkinId;
  unlockedDrones: DroneSkinId[];
  coins: number;
  bombs: number;
  maxBombs: number;
  hp: number;
  maxHp: number;
  shield: number;
  maxShield: number;
  controls?: ControlBindings;
  onEquipSuit: (id: string) => void;
  onUnlockSuit: (id: string) => void;
  onEquipShoe: (id: string) => void;
  onUnlockShoe: (id: string) => void;
  onEquipWeapon: (id: WeaponType) => void;
  onUnlockWeapon: (id: WeaponType) => void;
  onEquipDrone: (id: DroneSkinId) => void;
  onUnlockDrone: (id: DroneSkinId) => void;
  onUpgradeDrone: () => void;
  onBuyBomb: () => void;
  onBuyRepair: () => void;
  onBuyShieldRecharge: () => void;
  onBuyShieldOvercharge: () => void;
  onOpenUpgrades?: () => void;
  onClose: () => void;
}

const StatBar: React.FC<{ label: string; valueText: string; pct: number; barClass: string }> = ({
  label,
  valueText,
  pct,
  barClass,
}) => (
  <div className="space-y-0.5">
    <div className="flex justify-between items-center text-[10px]">
      <span className="text-slate-400">{label}</span>
      <span className="font-bold text-slate-200 tabular-nums">{valueText}</span>
    </div>
    <div className="h-1.5 rounded-full bg-slate-900 overflow-hidden">
      <div
        className={`h-full rounded-full ${barClass}`}
        style={{ width: `${Math.max(8, Math.min(100, pct))}%` }}
      />
    </div>
  </div>
);

export const ShopModal: React.FC<ShopModalProps> = ({
  initialTab = 'SUITS',
  suits,
  activeSuitId,
  shoes,
  activeShoeId,
  weapons,
  currentWeapon,
  unlockedWeapons,
  droneLevel,
  activeDroneId,
  unlockedDrones,
  coins,
  bombs,
  maxBombs,
  hp,
  maxHp,
  shield,
  maxShield,
  controls,
  onEquipSuit,
  onUnlockSuit,
  onEquipShoe,
  onUnlockShoe,
  onEquipWeapon,
  onUnlockWeapon,
  onEquipDrone,
  onUnlockDrone,
  onUpgradeDrone,
  onBuyBomb,
  onBuyRepair,
  onBuyShieldRecharge,
  onBuyShieldOvercharge,
  onOpenUpgrades,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<'SUITS' | 'WEAPONS' | 'SHOES' | 'DRONES'>(initialTab);
  const [selectedCategory, setSelectedCategory] = useState<'ALL' | 'BASICO' | 'TRADICIONAL' | 'AVANZADA' | 'FUTURISTA' | 'APEX_SUPREMO'>('ALL');
  const [weaponTierFilter, setWeaponTierFilter] = useState<'ALL' | 'BÁSICA' | 'MEDIA' | 'ÉLITE'>('ALL');

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  const visibleSuits = suits.filter((s) => !s.casinoExclusive || s.unlocked);
  const filteredSuits = visibleSuits.filter((s) => {
    if (selectedCategory === 'ALL') return true;
    return s.category === selectedCategory;
  });

  const visibleShoes = shoes.filter((sh) => !sh.casinoExclusive || sh.unlocked);

  const allWeapons: WeaponInfo[] = Object.values(weapons).filter(
    (w) => !w.casinoExclusive || w.unlocked || unlockedWeapons.includes(w.id)
  );
  const weaponList = allWeapons.filter((w) => {
    if (weaponTierFilter === 'ALL') return true;
    return w.category.startsWith(weaponTierFilter);
  });

  const featuredSuit =
    visibleSuits.find((s) => !s.unlocked && coins >= s.cost) ||
    visibleSuits.find((s) => s.id === activeSuitId) ||
    visibleSuits[0];
  const featuredWeapon =
    allWeapons.find((w) => !(unlockedWeapons.includes(w.id) || w.unlocked) && coins >= w.cost) ||
    weapons[currentWeapon] ||
    allWeapons[0];
  const featuredShoe =
    visibleShoes.find((sh) => !sh.unlocked && coins >= sh.cost) ||
    visibleShoes.find((sh) => sh.id === activeShoeId) ||
    visibleShoes[0];

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-3 sm:p-5 bg-slate-950/88 pointer-events-auto select-none">
      <div
        className={`w-full max-w-5xl bg-slate-900 border-2 rounded-2xl flex flex-col max-h-[92vh] overflow-hidden font-mono ${
          activeTab === 'SHOES'
            ? 'border-fuchsia-400/75 shadow-[0_0_40px_rgba(217,70,239,0.28)]'
            : activeTab === 'WEAPONS'
            ? 'border-rose-400/75 shadow-[0_0_40px_rgba(244,63,94,0.26)]'
            : 'border-cyan-400/75 shadow-[0_0_40px_rgba(0,240,255,0.25)]'
        }`}
      >
        {/* Thematic Storefront Header */}
        <div
          className={`flex items-center justify-between px-5 sm:px-6 py-4 border-b border-slate-800 ${
            activeTab === 'SHOES'
              ? 'bg-gradient-to-r from-fuchsia-950 via-slate-950 to-cyan-950'
              : activeTab === 'WEAPONS'
              ? 'bg-gradient-to-r from-rose-950 via-slate-950 to-amber-950'
              : 'bg-gradient-to-r from-cyan-950 via-slate-950 to-amber-950'
          }`}
        >
          <div className="flex items-center gap-3">
            <div
              className={`p-2.5 rounded-xl border ${
                activeTab === 'SHOES'
                  ? 'bg-fuchsia-500/20 border-fuchsia-400/60 text-fuchsia-300'
                  : activeTab === 'WEAPONS'
                  ? 'bg-rose-500/20 border-rose-400/60 text-rose-300'
                  : activeTab === 'DRONES'
                  ? 'bg-sky-500/20 border-sky-400/60 text-sky-300'
                  : 'bg-cyan-500/20 border-cyan-400/60 text-cyan-300'
              }`}
            >
              {activeTab === 'SHOES' ? (
                <Footprints className="w-6 h-6" />
              ) : activeTab === 'WEAPONS' ? (
                <Crosshair className="w-6 h-6" />
              ) : activeTab === 'DRONES' ? (
                <Cpu className="w-6 h-6" />
              ) : (
                <Sparkles className="w-6 h-6" />
              )}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2 mb-0.5">
                <span
                  className={`text-[10px] font-black px-2 py-0.5 rounded border tracking-widest ${
                    activeTab === 'SHOES'
                      ? 'bg-fuchsia-500/20 border-fuchsia-400/50 text-fuchsia-200'
                      : activeTab === 'WEAPONS'
                      ? 'bg-rose-500/20 border-rose-400/50 text-rose-200'
                      : activeTab === 'DRONES'
                      ? 'bg-sky-500/20 border-sky-400/50 text-sky-200'
                      : 'bg-cyan-500/20 border-cyan-400/50 text-cyan-200'
                  }`}
                >
                  {activeTab === 'SHOES'
                    ? 'BOUTIQUE DEPORTIVA OESTE'
                    : activeTab === 'WEAPONS'
                    ? 'FORJA DE PLASMA APEX'
                    : activeTab === 'DRONES'
                    ? 'ROBÓTICA AUTÓNOMA MEKA-R9'
                    : 'HANGAR CENTRAL DE BLINDAJE'}
                </span>
                <span className="text-[10px] text-amber-300 font-bold">
                  GARANTÍA ORBITAL 100%
                </span>
              </div>
              <h2
                className={`text-lg sm:text-xl font-black tracking-wider ${
                  activeTab === 'SHOES'
                    ? 'text-fuchsia-300'
                    : activeTab === 'WEAPONS'
                    ? 'text-rose-300'
                    : activeTab === 'DRONES'
                    ? 'text-sky-300'
                    : 'text-cyan-300'
                }`}
              >
                {activeTab === 'SHOES'
                  ? 'ZAPATERÍA CYBER-STRIDE · CALZADO TURBO'
                  : activeTab === 'WEAPONS'
                  ? 'ARSENAL BALÍSTICO · ARMAS DE PLASMA'
                  : activeTab === 'DRONES'
                  ? 'TALLER DE DRONES COMPAÑEROS 3D'
                  : 'ARMERÍA APEX · EXOTRAJES & ESCUDOS'}
              </h2>
              <p className="text-xs text-slate-300 hidden sm:block">
                {activeTab === 'SHOES'
                  ? 'Tenis antigravedad, impulso extra de salto y potencia de chute para Estadio de Fútbol y Básquet'
                  : activeTab === 'WEAPONS'
                  ? 'Rifles, escopetas de dispersión, railguns perforantes y lanzacohetes tácticos'
                  : activeTab === 'DRONES'
                  ? 'Mini-dron aliado en 3D que dispara automáticamente y atrae Nano-Créditos en combate'
                  : 'Exoesqueletos de ingeniería avanzada, escudos de energía y bombas EMP'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 sm:gap-3">
            {onOpenUpgrades && (
              <button
                type="button"
                onClick={() => {
                  soundManager.playClick();
                  onOpenUpgrades();
                }}
                className="hidden sm:flex items-center gap-1.5 bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/60 px-3 py-1.5 rounded-lg text-emerald-300 text-xs font-black transition cursor-pointer"
              >
                <ArrowUpCircle className="w-4 h-4" /> BIO-FORJA
              </button>
            )}
            <div className="flex items-center gap-2 bg-amber-500/15 border border-amber-400/50 px-3.5 py-1.5 rounded-lg text-amber-300 font-bold">
              <Coins className="w-4 h-4 text-amber-400" />
              <span className="tabular-nums text-sm font-black">{coins}</span>
              <span className="text-[10px] text-amber-400/80 hidden sm:inline">CRÉDITOS</span>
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

        {/* Store Navigation Tabs */}
        <div className="flex flex-wrap items-center gap-2 px-6 pt-3 pb-2.5 bg-slate-950 border-b border-slate-800">
          <button
            type="button"
            onClick={() => {
              soundManager.playClick();
              setActiveTab('SUITS');
            }}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold tracking-wider transition cursor-pointer ${
              activeTab === 'SUITS'
                ? 'bg-cyan-500/20 border border-cyan-400 text-cyan-200 shadow-[0_0_16px_rgba(0,240,255,0.22)]'
                : 'bg-slate-900 border border-slate-800 text-slate-400 hover:text-white'
            }`}
          >
            <Shield className="w-4 h-4 text-cyan-400" />
            TRAJES DE INGENIERÍA ({visibleSuits.length})
          </button>

          <button
            type="button"
            onClick={() => {
              soundManager.playClick();
              setActiveTab('WEAPONS');
            }}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold tracking-wider transition cursor-pointer ${
              activeTab === 'WEAPONS'
                ? 'bg-rose-500/20 border border-rose-400 text-rose-200 shadow-[0_0_16px_rgba(244,63,94,0.24)]'
                : 'bg-slate-900 border border-slate-800 text-slate-400 hover:text-white'
            }`}
          >
            <Crosshair className="w-4 h-4 text-rose-400" />
            ARSENAL DE ARMAS ({allWeapons.length})
          </button>

          <button
            type="button"
            onClick={() => {
              soundManager.playClick();
              setActiveTab('SHOES');
            }}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold tracking-wider transition cursor-pointer whitespace-nowrap shrink-0 ${
              activeTab === 'SHOES'
                ? 'bg-fuchsia-500/20 border border-fuchsia-400 text-fuchsia-200 shadow-[0_0_16px_rgba(217,70,239,0.24)]'
                : 'bg-slate-900 border border-slate-800 text-slate-400 hover:text-white'
            }`}
          >
            <Footprints className="w-4 h-4 text-fuchsia-400" />
            ZAPATERÍA ({visibleShoes.length})
          </button>

          <button
            type="button"
            onClick={() => {
              soundManager.playClick();
              setActiveTab('DRONES');
            }}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold tracking-wider transition cursor-pointer whitespace-nowrap shrink-0 ${
              activeTab === 'DRONES'
                ? 'bg-sky-500/20 border border-sky-400 text-sky-200 shadow-[0_0_16px_rgba(56,189,248,0.24)]'
                : 'bg-slate-900 border border-slate-800 text-slate-400 hover:text-white'
            }`}
          >
            <Cpu className="w-4 h-4 text-sky-400" />
            DRON 3D ({COMPANION_DRONES.length})
          </button>
        </div>

        {/* Content Body */}
        <div className="p-4 sm:p-6 overflow-y-auto space-y-6">
          {/* Featured Storefront Window Showcase */}
          {activeTab === 'SUITS' && featuredSuit && (
            <div className="bg-gradient-to-r from-cyan-950/90 via-slate-950 to-amber-950/60 border-2 border-cyan-400/50 rounded-2xl p-4 flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="p-3 rounded-2xl bg-slate-900 border border-cyan-400/40 shrink-0">
                  <svg width="54" height="54" viewBox="0 0 64 64">
                    <path
                      d="M32 6 L52 14 V31 C52 44 43 54 32 59 C21 54 12 44 12 31 V14 Z"
                      fill={`#${featuredSuit.color.toString(16).padStart(6, '0')}`}
                      stroke={`#${featuredSuit.accentColor.toString(16).padStart(6, '0')}`}
                      strokeWidth="3.5"
                    />
                    <rect x="23" y="18" width="18" height="7" rx="3" fill="#0f172a" />
                    <rect x="25" y="20" width="14" height="3" rx="1.5" fill={`#${featuredSuit.accentColor.toString(16).padStart(6, '0')}`} />
                    <circle cx="32" cy="36" r="7" fill={`#${featuredSuit.accentColor.toString(16).padStart(6, '0')}`} />
                  </svg>
                </div>
                <div>
                  <div className="flex items-center gap-1.5 text-[11px] font-black text-amber-300 mb-0.5">
                    <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                    {featuredSuit.unlocked ? 'EXOTRAJE DESTACADO EN VITRINA' : 'RECOMENDADO PARA DESBLOQUEAR'}
                  </div>
                  <h3 className="text-base sm:text-lg font-black text-white">{featuredSuit.name}</h3>
                  <p className="text-xs text-slate-300">{featuredSuit.perkDescription}</p>
                </div>
              </div>
              {!featuredSuit.unlocked && coins >= featuredSuit.cost && (
                <button
                  type="button"
                  onClick={() => onUnlockSuit(featuredSuit.id)}
                  className="px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs whitespace-nowrap cursor-pointer"
                >
                  Comprar por {featuredSuit.cost} 🪙
                </button>
              )}
            </div>
          )}

          {activeTab === 'WEAPONS' && featuredWeapon && (
            <div className="bg-gradient-to-r from-rose-950/90 via-slate-950 to-amber-950/70 border-2 border-rose-400/50 rounded-2xl p-4 flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="p-3 rounded-2xl bg-slate-900 border border-rose-400/40 shrink-0">
                  <svg width="78" height="40" viewBox="0 0 84 40">
                    <rect x="6" y="12" width="40" height="13" rx="3" fill="#334155" />
                    <rect x="46" y="14" width="32" height="7" rx="2" fill={featuredWeapon.glowColor} />
                    <rect x="20" y="6" width="18" height="6" rx="2" fill={featuredWeapon.glowColor} />
                    <rect x="14" y="25" width="9" height="11" rx="2" fill="#1e293b" />
                    <circle cx="78" cy="17.5" r="3" fill="#ffffff" />
                  </svg>
                </div>
                <div>
                  <div className="flex items-center gap-1.5 text-[11px] font-black text-rose-300 mb-0.5">
                    <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                    VITRINA PRINCIPAL DE ARSENAL
                  </div>
                  <h3 className="text-base sm:text-lg font-black text-white">{featuredWeapon.name}</h3>
                  <p className="text-xs text-slate-300">{featuredWeapon.description}</p>
                </div>
              </div>
              {!(unlockedWeapons.includes(featuredWeapon.id) || featuredWeapon.unlocked) && coins >= featuredWeapon.cost && (
                <button
                  type="button"
                  onClick={() => onUnlockWeapon(featuredWeapon.id)}
                  className="px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs whitespace-nowrap cursor-pointer"
                >
                  Comprar por {featuredWeapon.cost} 🪙
                </button>
              )}
            </div>
          )}

          {activeTab === 'SHOES' && featuredShoe && (
            <div className="bg-gradient-to-r from-fuchsia-950/90 via-slate-950 to-cyan-950/75 border-2 border-fuchsia-400/60 rounded-2xl p-4 flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="p-3 rounded-2xl bg-slate-900 border border-fuchsia-400/40 shrink-0">
                  <svg width="78" height="44" viewBox="0 0 84 48">
                    <path
                      d="M12 31 L19 12 L34 15 L51 23 L71 25 C76 26 77 33 73 35 L12 35 Z"
                      fill={`#${featuredShoe.primaryColor.toString(16).padStart(6, '0')}`}
                    />
                    <path d="M22 19 L44 26" stroke="#ffffff" strokeWidth="2.5" strokeLinecap="round" />
                    <rect x="10" y="34" width="64" height="7" rx="3.5" fill={`#${featuredShoe.soleGlowColor.toString(16).padStart(6, '0')}`} />
                  </svg>
                </div>
                <div>
                  <div className="flex items-center gap-1.5 text-[11px] font-black text-fuchsia-300 mb-0.5">
                    <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                    ESCAPARATE CYBER-STRIDE
                  </div>
                  <h3 className="text-base sm:text-lg font-black text-white">{featuredShoe.name}</h3>
                  <p className="text-xs text-slate-300">{featuredShoe.perkDescription}</p>
                </div>
              </div>
              {!featuredShoe.unlocked && coins >= featuredShoe.cost && (
                <button
                  type="button"
                  onClick={() => onUnlockShoe(featuredShoe.id)}
                  className="px-5 py-2.5 rounded-xl bg-fuchsia-400 hover:bg-fuchsia-300 text-slate-950 font-black text-xs whitespace-nowrap cursor-pointer"
                >
                  Comprar por {featuredShoe.cost} 🪙
                </button>
              )}
            </div>
          )}

          {/* Tactical Supplies Section (Consumables: Shield, Health, Bombs) */}
          <div>
            <div className="flex items-center justify-between mb-2.5">
              <h3 className="text-xs font-bold text-slate-400 tracking-wider flex items-center gap-1.5">
                <Zap className="w-3.5 h-3.5 text-amber-400" /> SUMINISTROS TÁCTICOS Y RECUPERACIÓN DE ESCUDO
              </h3>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {/* Recharge Shield (+50) */}
              <div className="bg-slate-950 border border-cyan-500/40 rounded-xl p-3 flex flex-col justify-between">
                <div className="flex items-start gap-2.5 mb-2">
                  <div className="p-2 rounded-lg bg-cyan-500/20 text-cyan-400">
                    <Shield className="w-4 h-4 fill-cyan-400/40" />
                  </div>
                  <div>
                    <h4 className="font-bold text-white text-xs">Célula de Escudo (+50)</h4>
                    <p className="text-[11px] text-slate-400 tabular-nums">
                      Escudo: <span className="text-cyan-400 font-bold">{Math.round(shield)}/{maxShield}</span>
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={shield >= maxShield || coins < 35}
                  onClick={onBuyShieldRecharge}
                  className="w-full py-1.5 bg-cyan-600 hover:bg-cyan-500 disabled:opacity-40 text-slate-950 text-xs font-black rounded-lg transition cursor-pointer"
                >
                  35 🪙 Recargar
                </button>
              </div>

              {/* Overcharge Shield */}
              <div className="bg-slate-950 border border-sky-500/40 rounded-xl p-3 flex flex-col justify-between">
                <div className="flex items-start gap-2.5 mb-2">
                  <div className="p-2 rounded-lg bg-sky-500/20 text-sky-400">
                    <Zap className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="font-bold text-white text-xs">Sobrecarga de Escudo</h4>
                    <p className="text-[11px] text-slate-400 tabular-nums">
                      Expande a <span className="text-sky-300 font-bold">{Math.max(maxShield + 25, 75)} Cap.</span>
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={coins < 70}
                  onClick={onBuyShieldOvercharge}
                  className="w-full py-1.5 bg-sky-600 hover:bg-sky-500 disabled:opacity-40 text-slate-950 text-xs font-black rounded-lg transition cursor-pointer"
                >
                  70 🪙 Sobrecarga
                </button>
              </div>

              {/* Nano Repair (+50 HP) */}
              <div className="bg-slate-950 border border-emerald-500/40 rounded-xl p-3 flex flex-col justify-between">
                <div className="flex items-start gap-2.5 mb-2">
                  <div className="p-2 rounded-lg bg-emerald-500/20 text-emerald-400">
                    <Heart className="w-4 h-4 fill-emerald-400/40" />
                  </div>
                  <div>
                    <h4 className="font-bold text-white text-xs">Nanoreparación (+50 HP)</h4>
                    <p className="text-[11px] text-slate-400 tabular-nums">
                      Salud: <span className="text-emerald-400 font-bold">{Math.round(hp)}/{maxHp}</span>
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={hp >= maxHp || coins < 50}
                  onClick={onBuyRepair}
                  className="w-full py-1.5 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-slate-950 text-xs font-black rounded-lg transition cursor-pointer"
                >
                  50 🪙 Reparar
                </button>
              </div>

              {/* Buy Quantum Bomb */}
              <div className="bg-slate-950 border border-orange-500/40 rounded-xl p-3 flex flex-col justify-between">
                <div className="flex items-start gap-2.5 mb-2">
                  <div className="p-2 rounded-lg bg-orange-500/20 text-orange-400">
                    <Bomb className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="font-bold text-white text-xs">Bomba Cuántica EMP</h4>
                    <p className="text-[11px] text-slate-400 tabular-nums">
                      Capacidad: <span className="text-orange-400 font-bold">{bombs}/{maxBombs}</span>
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={bombs >= maxBombs || coins < 40}
                  onClick={onBuyBomb}
                  className="w-full py-1.5 bg-orange-600 hover:bg-orange-500 disabled:opacity-40 text-white text-xs font-black rounded-lg transition cursor-pointer"
                >
                  40 🪙 Comprar
                </button>
              </div>
            </div>
          </div>

          {/* MAIN TAB 1: WEAPONS ARSENAL */}
          {activeTab === 'WEAPONS' && (
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3 border-b border-slate-800 pb-2">
                <div className="flex items-center gap-1.5 overflow-x-auto">
                  <span className="text-xs text-rose-400 font-bold flex items-center gap-1 mr-1">
                    <Crosshair className="w-4 h-4" /> GAMA:
                  </span>
                  {(['ALL', 'BÁSICA', 'MEDIA', 'ÉLITE'] as const).map((tier) => (
                    <button
                      key={tier}
                      type="button"
                      onClick={() => {
                        soundManager.playClick();
                        setWeaponTierFilter(tier);
                      }}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-bold tracking-wider transition cursor-pointer ${
                        weaponTierFilter === tier
                          ? 'bg-rose-500/20 border border-rose-400 text-rose-300'
                          : 'bg-slate-950 border border-slate-800 text-slate-400 hover:text-white'
                      }`}
                    >
                      {tier === 'ALL' ? `TODAS (${allWeapons.length})` : tier}
                    </button>
                  ))}
                </div>
                <span className="text-[11px] text-slate-400 hidden sm:inline">
                  Alterna con <span className="text-cyan-400">{formatKeyCode(controls?.cycleWeapon || 'KeyQ')}</span>
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
                {weaponList.map((weapon) => {
                  const isEquipped = currentWeapon === weapon.id;
                  const isUnlocked = unlockedWeapons.includes(weapon.id) || weapon.unlocked;
                  const canAfford = coins >= weapon.cost;
                  const totalBurstDmg = weapon.damage * (weapon.burstCount || 1);

                  return (
                    <div
                      key={weapon.id}
                      className={`relative bg-slate-950 border-2 rounded-xl p-4 flex flex-col justify-between transition duration-200 hover:-translate-y-0.5 ${
                        isEquipped
                          ? 'border-rose-500 shadow-[0_0_24px_rgba(244,63,94,0.4)]'
                          : isUnlocked
                          ? 'border-slate-700 hover:border-rose-400/60'
                          : 'border-slate-800 hover:border-amber-500/50'
                      }`}
                    >
                      <div>
                        <div className="flex items-start justify-between mb-1.5">
                          <div>
                            <h4 className="font-bold text-white text-base leading-tight">{weapon.name}</h4>
                            <span className="text-[10px] text-rose-400 font-bold tracking-wider">{weapon.category}</span>
                            {weapon.casinoExclusive && (
                              <span className="ml-1.5 text-[9px] px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-400/50 font-black">
                                EXCLUSIVO CASINO
                              </span>
                            )}
                          </div>
                          {isEquipped ? (
                            <span className="text-[10px] font-black px-2 py-0.5 rounded bg-rose-500/20 text-rose-300 border border-rose-500/50">
                              EQUIPADA
                            </span>
                          ) : !isUnlocked ? (
                            <div className="flex items-center gap-1 text-[11px] font-bold text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded border border-amber-500/30">
                              <Lock className="w-3 h-3" />
                              <span>{weapon.cost} 🪙</span>
                            </div>
                          ) : (
                            <span className="text-[10px] text-emerald-400 font-bold">DISPONIBLE</span>
                          )}
                        </div>

                        <div className="flex items-center gap-3 mb-2.5 bg-slate-900 p-2.5 rounded-xl border border-slate-800">
                          <svg width="64" height="30" viewBox="0 0 72 32" className="shrink-0">
                            <rect x="6" y="10" width="34" height="11" rx="2.5" fill="#334155" />
                            <rect x="40" y="12" width="26" height="5.5" rx="2" fill={weapon.glowColor} />
                            <rect x="18" y="6" width="14" height="4" rx="1" fill={weapon.glowColor} />
                            <rect x="12" y="21" width="7" height="9" rx="1" fill="#1e293b" />
                            <circle cx="67" cy="14.7" r="2.5" fill="#ffffff" />
                          </svg>
                          <p className="text-xs text-slate-300 leading-snug">{weapon.description}</p>
                        </div>

                        <div className="space-y-1.5 mb-3 bg-slate-900/60 p-2.5 rounded-lg border border-slate-800">
                          <StatBar
                            label="Poder de Daño"
                            valueText={weapon.burstCount ? `${weapon.damage}x${weapon.burstCount}` : `${weapon.damage}`}
                            pct={(totalBurstDmg / 180) * 100}
                            barClass="bg-gradient-to-r from-rose-500 to-amber-400"
                          />
                          <StatBar
                            label="Velocidad Balística"
                            valueText={`${weapon.bulletSpeed} m/s`}
                            pct={(weapon.bulletSpeed / 42) * 100}
                            barClass="bg-gradient-to-r from-cyan-500 to-sky-400"
                          />

                          <div className="flex flex-wrap gap-1 pt-1.5 border-t border-slate-800">
                            {weapon.penetrating && (
                              <span className="text-[9px] px-1.5 py-0.5 rounded bg-pink-500/20 text-pink-300 border border-pink-500/40 font-bold">
                                PERFORANTE
                              </span>
                            )}
                            {weapon.isExplosive && (
                              <span className="text-[9px] px-1.5 py-0.5 rounded bg-orange-500/20 text-orange-300 border border-orange-500/40 font-bold">
                                ÁREA
                              </span>
                            )}
                            {weapon.isContinuous && (
                              <span className="text-[9px] px-1.5 py-0.5 rounded bg-sky-500/20 text-sky-300 border border-sky-500/40 font-bold">
                                CONTINUO
                              </span>
                            )}
                            {weapon.chainCount && weapon.chainCount > 0 && (
                              <span className="text-[9px] px-1.5 py-0.5 rounded bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 font-bold tabular-nums">
                                CADENA x{weapon.chainCount}
                              </span>
                            )}
                            {weapon.slowDuration && weapon.slowDuration > 0 && (
                              <span className="text-[9px] px-1.5 py-0.5 rounded bg-sky-400/20 text-sky-200 border border-sky-400/40 font-bold">
                                CRIO -55%
                              </span>
                            )}
                            {weapon.gravityPullRadius && weapon.gravityPullRadius > 0 && (
                              <span className="text-[9px] px-1.5 py-0.5 rounded bg-violet-500/20 text-violet-300 border border-violet-500/40 font-bold">
                                VÓRTICE GRAV
                              </span>
                            )}
                            {weapon.burnDps && weapon.burnDps > 0 && (
                              <span className="text-[9px] px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/40 font-bold tabular-nums">
                                QUEMADURA {weapon.burnDps}/s
                              </span>
                            )}
                            <span className="text-[9px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700 font-bold tabular-nums">
                              CD {weapon.fireRateCooldown}s
                            </span>
                          </div>
                        </div>
                      </div>

                      {isEquipped ? (
                        <button
                          type="button"
                          disabled
                          className="w-full py-2 bg-slate-800 text-rose-300 text-xs font-bold rounded-lg flex items-center justify-center gap-2"
                        >
                          <Check className="w-4 h-4" /> En Uso
                        </button>
                      ) : isUnlocked ? (
                        <button
                          type="button"
                          onClick={() => onEquipWeapon(weapon.id)}
                          className="w-full py-2 bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-black rounded-lg transition cursor-pointer"
                        >
                          Equipar Arma
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={!canAfford}
                          onClick={() => onUnlockWeapon(weapon.id)}
                          className="w-full py-2 bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-400 hover:to-yellow-400 disabled:opacity-40 text-slate-950 text-xs font-black rounded-lg transition cursor-pointer flex items-center justify-center gap-1.5"
                        >
                          <Coins className="w-3.5 h-3.5" /> Comprar ({weapon.cost} 🪙)
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* MAIN TAB 2: SUITS */}
          {activeTab === 'SUITS' && (
            <div>
              <div className="flex items-center gap-1.5 border-b border-slate-800 pb-2.5 mb-3 overflow-x-auto">
                <span className="text-xs text-slate-400 flex items-center gap-1 mr-1 shrink-0">
                  <Filter className="w-3.5 h-3.5" /> GAMA:
                </span>
                {(
                  [
                    { id: 'ALL', label: `TODOS (${visibleSuits.length})` },
                    { id: 'BASICO', label: 'BÁSICO' },
                    { id: 'TRADICIONAL', label: 'MEDIO' },
                    { id: 'AVANZADA', label: 'AVANZADO' },
                    { id: 'FUTURISTA', label: 'FUTURISTA' },
                    { id: 'APEX_SUPREMO', label: 'APEX SUPREMO' },
                  ] as const
                ).map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => {
                      soundManager.playClick();
                      setSelectedCategory(cat.id);
                    }}
                    className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold tracking-wider transition cursor-pointer shrink-0 ${
                      selectedCategory === cat.id
                        ? 'bg-cyan-500/20 border border-cyan-400 text-cyan-300'
                        : 'bg-slate-950 border border-slate-800 text-slate-400 hover:text-white'
                    }`}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
                {filteredSuits.map((suit) => {
                  const isActive = suit.id === activeSuitId;
                  const canAfford = coins >= suit.cost;
                  const suitHex = `#${suit.color.toString(16).padStart(6, '0')}`;
                  const accentHex = `#${suit.accentColor.toString(16).padStart(6, '0')}`;

                  return (
                    <div
                      key={suit.id}
                      className={`relative bg-slate-950 border-2 rounded-xl p-4 flex flex-col justify-between transition duration-200 hover:-translate-y-0.5 ${
                        isActive
                          ? 'border-cyan-400 shadow-[0_0_24px_rgba(0,240,255,0.4)]'
                          : suit.unlocked
                          ? 'border-slate-700 hover:border-cyan-400/60'
                          : 'border-slate-800 hover:border-amber-500/50'
                      }`}
                    >
                      <div>
                        <div className="flex items-start justify-between mb-2">
                          <div>
                            <h4 className="font-bold text-white text-base leading-tight">{suit.name}</h4>
                            <span className="text-[11px] text-cyan-400">{suit.role}</span>
                          </div>
                          {isActive ? (
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-cyan-500/20 text-cyan-300 border border-cyan-500/40">
                              EQUIPADO
                            </span>
                          ) : !suit.unlocked ? (
                            <div className="flex items-center gap-1 text-[11px] font-bold text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded border border-amber-500/30">
                              <Lock className="w-3 h-3" />
                              <span>{suit.cost} 🪙</span>
                            </div>
                          ) : (
                            <span className="text-[10px] text-emerald-400 font-bold">DESBLOQUEADO</span>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5 mb-2.5">
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-900 border border-slate-700 text-slate-300">
                            {suit.category}
                          </span>
                          {suit.casinoExclusive && (
                            <span className="text-[9px] px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-400/50 font-black">
                              EXCLUSIVO CASINO
                            </span>
                          )}
                          {suit.canQuadJump && (
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-rose-500/20 text-rose-300 border border-rose-500/40 font-bold">
                              4X SALTO
                            </span>
                          )}
                          {!suit.canQuadJump && suit.canTripleJump && (
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/40 font-bold">
                              3X SALTO
                            </span>
                          )}
                          {suit.hpRegenRate && (
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                              REGEN HP
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-3 mb-3 bg-slate-900 p-2.5 rounded-xl border border-slate-800">
                          <svg width="46" height="46" viewBox="0 0 64 64" className="shrink-0">
                            <path
                              d="M32 6 L52 14 V31 C52 44 43 54 32 59 C21 54 12 44 12 31 V14 Z"
                              fill={suitHex}
                              stroke={accentHex}
                              strokeWidth="3.5"
                            />
                            <rect x="23" y="18" width="18" height="7" rx="3" fill="#0f172a" />
                            <rect x="25" y="20" width="14" height="3" rx="1.5" fill={accentHex} />
                            <circle cx="32" cy="36" r="7" fill={accentHex} />
                          </svg>
                          <p className="text-xs text-slate-300 leading-snug">{suit.perkDescription}</p>
                        </div>

                        <div className="space-y-1.5 mb-3.5 bg-slate-900/60 p-2.5 rounded-lg border border-slate-800">
                          <StatBar
                            label="Blindaje Extra"
                            valueText={`+${suit.bonusHp} HP`}
                            pct={(suit.bonusHp / 280) * 100}
                            barClass="bg-gradient-to-r from-emerald-500 to-teal-300"
                          />
                          <StatBar
                            label="Multiplicador Daño"
                            valueText={`x${suit.damageMultiplier.toFixed(2)}`}
                            pct={(suit.damageMultiplier / 2.2) * 100}
                            barClass="bg-gradient-to-r from-pink-500 to-rose-400"
                          />
                          <StatBar
                            label="Velocidad & Bombas"
                            valueText={`x${suit.speedMultiplier.toFixed(2)} · +${suit.extraBombs} EMP`}
                            pct={(suit.speedMultiplier / 1.55) * 100}
                            barClass="bg-gradient-to-r from-cyan-500 to-amber-400"
                          />
                        </div>
                      </div>

                      {isActive ? (
                        <button
                          type="button"
                          disabled
                          className="w-full py-2 bg-slate-800 text-cyan-400 text-xs font-bold rounded-lg flex items-center justify-center gap-2"
                        >
                          <Check className="w-4 h-4" /> En Uso
                        </button>
                      ) : suit.unlocked ? (
                        <button
                          type="button"
                          onClick={() => onEquipSuit(suit.id)}
                          className="w-full py-2 bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-black rounded-lg transition cursor-pointer"
                        >
                          Equipar Traje
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={!canAfford}
                          onClick={() => onUnlockSuit(suit.id)}
                          className="w-full py-2 bg-amber-500 hover:bg-amber-400 disabled:opacity-40 text-slate-950 text-xs font-black rounded-lg transition cursor-pointer"
                        >
                          Desbloquear ({suit.cost} 🪙)
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* MAIN TAB 3: CYBER SHOES & SNEAKERS */}
          {activeTab === 'SHOES' && (
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3 border-b border-slate-800 pb-2">
                <span className="text-xs text-fuchsia-300 font-bold flex items-center gap-1.5">
                  <Footprints className="w-4 h-4 text-fuchsia-400" /> CALZADO TÁCTICO Y DEPORTIVO DE ALTA TRACCIÓN
                </span>
                <span className="text-[11px] text-slate-400">
                  Aumenta agilidad en sectores 3D, saltos aéreos y potencia de chute en Fútbol y Básquet
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
                {visibleShoes.map((shoe) => {
                  const isActive = shoe.id === activeShoeId;
                  const canAfford = coins >= shoe.cost;
                  const primaryHex = `#${shoe.primaryColor.toString(16).padStart(6, '0')}`;
                  const soleHex = `#${shoe.soleGlowColor.toString(16).padStart(6, '0')}`;

                  return (
                    <div
                      key={shoe.id}
                      className={`relative bg-slate-950 border-2 rounded-xl p-4 flex flex-col justify-between transition duration-200 hover:-translate-y-0.5 ${
                        isActive
                          ? 'border-fuchsia-400 shadow-[0_0_24px_rgba(217,70,239,0.42)]'
                          : shoe.unlocked
                          ? 'border-slate-700 hover:border-fuchsia-400/60'
                          : 'border-slate-800 hover:border-amber-500/50'
                      }`}
                    >
                      <div>
                        <div className="flex items-start justify-between mb-2">
                          <div>
                            <h4 className="font-bold text-white text-base leading-tight">{shoe.name}</h4>
                            <span className="text-[10px] text-fuchsia-400 font-bold tracking-wider">{shoe.styleTag}</span>
                            {shoe.casinoExclusive && (
                              <span className="ml-1.5 text-[9px] px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-400/50 font-black">
                                EXCLUSIVO CASINO
                              </span>
                            )}
                          </div>
                          {isActive ? (
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-fuchsia-500/20 text-fuchsia-300 border border-fuchsia-500/40">
                              EQUIPADO
                            </span>
                          ) : !shoe.unlocked ? (
                            <div className="flex items-center gap-1 text-[11px] font-bold text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded border border-amber-500/30">
                              <Lock className="w-3 h-3" />
                              <span>{shoe.cost} 🪙</span>
                            </div>
                          ) : (
                            <span className="text-[10px] text-emerald-400 font-bold">EN ARMARIO</span>
                          )}
                        </div>

                        <div className="flex items-center gap-3 mb-2.5 bg-slate-900 p-2.5 rounded-xl border border-slate-800">
                          <svg width="68" height="38" viewBox="0 0 84 48" className="shrink-0">
                            <path
                              d="M12 31 L19 12 L34 15 L51 23 L71 25 C76 26 77 33 73 35 L12 35 Z"
                              fill={primaryHex}
                            />
                            <path d="M22 19 L44 26" stroke="#ffffff" strokeWidth="2.5" strokeLinecap="round" />
                            <rect x="10" y="34" width="64" height="7" rx="3.5" fill={soleHex} />
                          </svg>
                          <div>
                            {shoe.extraJump && (
                              <div className="mb-1">
                                <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/40 font-bold">
                                  +1 SALTO AÉREO
                                </span>
                              </div>
                            )}
                            <p className="text-xs text-slate-300 leading-snug">{shoe.perkDescription}</p>
                          </div>
                        </div>

                        <div className="space-y-1.5 mb-3.5 bg-slate-900/60 p-2.5 rounded-lg border border-slate-800">
                          <StatBar
                            label="Velocidad"
                            valueText={`+${Math.round(shoe.speedBonus * 100)}%`}
                            pct={(shoe.speedBonus / 0.5) * 100}
                            barClass="bg-gradient-to-r from-cyan-500 to-sky-400"
                          />
                          <StatBar
                            label="Impulso Salto"
                            valueText={`+${Math.round(shoe.jumpBonus * 100)}%`}
                            pct={(shoe.jumpBonus / 0.35) * 100}
                            barClass="bg-gradient-to-r from-emerald-500 to-teal-300"
                          />
                          <StatBar
                            label="Potencia Deportiva"
                            valueText={`x${shoe.kickMultiplier.toFixed(2)}`}
                            pct={((shoe.kickMultiplier - 0.8) / 1.1) * 100}
                            barClass="bg-gradient-to-r from-fuchsia-500 to-amber-400"
                          />
                        </div>
                      </div>

                      {isActive ? (
                        <button
                          type="button"
                          disabled
                          className="w-full py-2 bg-slate-800 text-fuchsia-300 text-xs font-bold rounded-lg flex items-center justify-center gap-2"
                        >
                          <Check className="w-4 h-4" /> En Uso
                        </button>
                      ) : shoe.unlocked ? (
                        <button
                          type="button"
                          onClick={() => onEquipShoe(shoe.id)}
                          className="w-full py-2 bg-fuchsia-500 hover:bg-fuchsia-400 text-slate-950 text-xs font-black rounded-lg transition cursor-pointer"
                        >
                          Equipar Calzado
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={!canAfford}
                          onClick={() => onUnlockShoe(shoe.id)}
                          className="w-full py-2 bg-amber-500 hover:bg-amber-400 disabled:opacity-40 text-slate-950 text-xs font-black rounded-lg transition cursor-pointer"
                        >
                          Comprar ({shoe.cost} 🪙)
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* MAIN TAB 4: 3D COMPANION DRONES */}
          {activeTab === 'DRONES' && (
            <div className="space-y-4">
              {/* Drone Level Upgrade Card */}
              <div className="bg-gradient-to-r from-sky-950/90 via-slate-950 to-cyan-950/80 border-2 border-sky-400/60 rounded-2xl p-4 flex flex-col sm:flex-row items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <div className="p-3 rounded-2xl bg-slate-900 border border-sky-400/50 text-sky-300 shrink-0">
                    <Cpu className="w-8 h-8" />
                  </div>
                  <div>
                    <div className="text-[11px] font-black text-sky-300 tracking-wider uppercase">
                      NÚCLEO DE COMBATE DEL COMPAÑERO · NIVEL {droneLevel}/5
                    </div>
                    <h3 className="text-base sm:text-lg font-black text-white">
                      Potenciación Autónomo-Láser e Imán
                    </h3>
                    <p className="text-xs text-slate-300">
                      Cada nivel suma +8 daño por disparo, reduce recarga en 0.14s y amplía +1.1m el imán de Nano-Créditos.
                    </p>
                  </div>
                </div>
                {droneLevel >= DRONE_UPGRADE_COSTS.length ? (
                  <span className="px-4 py-2 rounded-xl bg-emerald-500/20 border border-emerald-400/60 text-emerald-300 text-xs font-black whitespace-nowrap shrink-0">
                    NIVEL MÁXIMO (5/5)
                  </span>
                ) : (
                  <button
                    type="button"
                    disabled={coins < DRONE_UPGRADE_COSTS[droneLevel]}
                    onClick={onUpgradeDrone}
                    className="px-5 py-2.5 rounded-xl bg-sky-400 hover:bg-sky-300 disabled:opacity-40 text-slate-950 font-black text-xs whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    MEJORAR A NV.{droneLevel + 1} ({DRONE_UPGRADE_COSTS[droneLevel]} 🪙)
                  </button>
                )}
              </div>

              {/* Drone Skins Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {COMPANION_DRONES.map((drone: CompanionDroneInfo) => {
                  const isActive = activeDroneId === drone.id;
                  const isUnlocked = unlockedDrones.includes(drone.id) || drone.cost === 0;
                  const canAfford = coins >= drone.cost;
                  return (
                    <div
                      key={drone.id}
                      className={`bg-slate-950 border-2 rounded-xl p-4 flex flex-col justify-between transition ${
                        isActive
                          ? 'border-sky-400 shadow-[0_0_24px_rgba(56,189,248,0.35)]'
                          : isUnlocked
                          ? 'border-slate-700 hover:border-sky-400/60'
                          : 'border-slate-800 hover:border-amber-500/50'
                      }`}
                    >
                      <div>
                        <div className="flex items-start justify-between mb-2">
                          <div>
                            <h4 className="font-bold text-white text-base">{drone.name}</h4>
                            <span className="text-[10px] font-bold tracking-wider" style={{ color: drone.accentHex }}>
                              {drone.tag}
                            </span>
                          </div>
                          {isActive ? (
                            <span className="text-[10px] font-black px-2 py-0.5 rounded bg-sky-500/20 text-sky-300 border border-sky-400/50">
                              EQUIPADO
                            </span>
                          ) : !isUnlocked ? (
                            <div className="flex items-center gap-1 text-[11px] font-bold text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded border border-amber-500/30">
                              <Lock className="w-3 h-3" />
                              <span>{drone.cost} 🪙</span>
                            </div>
                          ) : (
                            <span className="text-[10px] text-emerald-400 font-bold">DESBLOQUEADO</span>
                          )}
                        </div>

                        <p className="text-xs text-slate-300 mb-3 leading-relaxed">{drone.perkDescription}</p>

                        <div className="space-y-1.5 mb-3.5 bg-slate-900/60 p-2.5 rounded-lg border border-slate-800">
                          <StatBar
                            label="Daño de Apoyo"
                            valueText={`+${drone.damageBonus + droneLevel * 8} (+Base)`}
                            pct={((drone.damageBonus + 14) / 50) * 100}
                            barClass="bg-gradient-to-r from-sky-500 to-cyan-300"
                          />
                          <StatBar
                            label="Cadencia & Imán"
                            valueText={`x${drone.fireRateBonus.toFixed(2)} · +${drone.magnetBonus.toFixed(1)}m`}
                            pct={(drone.fireRateBonus / 1.7) * 100}
                            barClass="bg-gradient-to-r from-amber-500 to-emerald-400"
                          />
                        </div>
                      </div>

                      {isActive ? (
                        <button
                          type="button"
                          disabled
                          className="w-full py-2 bg-slate-800 text-sky-300 text-xs font-bold rounded-lg flex items-center justify-center gap-2"
                        >
                          <Check className="w-4 h-4" /> En Servicio
                        </button>
                      ) : isUnlocked ? (
                        <button
                          type="button"
                          onClick={() => onEquipDrone(drone.id)}
                          className="w-full py-2 bg-sky-400 hover:bg-sky-300 text-slate-950 text-xs font-black rounded-lg transition cursor-pointer"
                        >
                          Equipar Dron 3D
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={!canAfford}
                          onClick={() => onUnlockDrone(drone.id)}
                          className="w-full py-2 bg-amber-500 hover:bg-amber-400 disabled:opacity-40 text-slate-950 text-xs font-black rounded-lg transition cursor-pointer"
                        >
                          Desbloquear ({drone.cost} 🪙)
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3 border-t border-slate-800 bg-slate-950 flex flex-col sm:flex-row justify-between items-center gap-2 text-xs text-slate-400">
          <span>
            Usa <span className="text-cyan-400 font-bold">{formatKeyCode(controls?.cycleWeapon || 'KeyQ')}</span> o el botón de arma para alternar armamento durante la batalla.
          </span>
          <button
            type="button"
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
