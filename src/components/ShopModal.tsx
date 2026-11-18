/**
 * Apex Suits, Tactical Weapons & Forcefield Cyber Armory
 * Features 15 Engineering Suits, 6 Purchasable Weapons, and Shield Restoration Upgrades.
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
} from 'lucide-react';
import { ControlBindings, ShoeInfo, SuitInfo, WeaponInfo, WeaponType } from '../game/types';
import { formatKeyCode } from '../game/controls';
import { soundManager } from '../audio/soundManager';

interface ShopModalProps {
  initialTab?: 'SUITS' | 'WEAPONS' | 'SHOES';
  suits: SuitInfo[];
  activeSuitId: string;
  shoes: ShoeInfo[];
  activeShoeId: string;
  weapons: Record<WeaponType, WeaponInfo>;
  currentWeapon: WeaponType;
  unlockedWeapons: WeaponType[];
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
  onBuyBomb: () => void;
  onBuyRepair: () => void;
  onBuyShieldRecharge: () => void;
  onBuyShieldOvercharge: () => void;
  onClose: () => void;
}

export const ShopModal: React.FC<ShopModalProps> = ({
  initialTab = 'SUITS',
  suits,
  activeSuitId,
  shoes,
  activeShoeId,
  weapons,
  currentWeapon,
  unlockedWeapons,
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
  onBuyBomb,
  onBuyRepair,
  onBuyShieldRecharge,
  onBuyShieldOvercharge,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<'SUITS' | 'WEAPONS' | 'SHOES'>(initialTab);
  const [selectedCategory, setSelectedCategory] = useState<'ALL' | 'BASICO' | 'TRADICIONAL' | 'AVANZADA' | 'FUTURISTA' | 'APEX_SUPREMO'>('ALL');
  const [weaponTierFilter, setWeaponTierFilter] = useState<'ALL' | 'BÁSICA' | 'MEDIA' | 'ÉLITE'>('ALL');

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  const filteredSuits = suits.filter((s) => {
    if (selectedCategory === 'ALL') return true;
    return s.category === selectedCategory;
  });

  const allWeapons: WeaponInfo[] = Object.values(weapons);
  const weaponList = allWeapons.filter((w) => {
    if (weaponTierFilter === 'ALL') return true;
    return w.category.startsWith(weaponTierFilter);
  });

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-3 sm:p-5 bg-slate-950/85 pointer-events-auto select-none">
      <div className="w-full max-w-5xl bg-slate-900 border-2 border-cyan-500/50 rounded-2xl shadow-[0_0_35px_rgba(0,240,255,0.25)] flex flex-col max-h-[92vh] overflow-hidden font-mono">
        {/* Header */}
        <div className="flex items-center justify-between px-5 sm:px-6 py-4 border-b border-slate-800 bg-slate-950/90">
          <div className="flex items-center gap-3">
            <Sparkles className="w-6 h-6 text-amber-400" />
            <div>
              <h2 className="text-lg sm:text-xl font-black tracking-wider text-cyan-400">
                ARMERÍA APEX // TECNOLOGÍA & ARSENAL
              </h2>
              <p className="text-xs text-slate-400 hidden sm:block">
                Exoesqueletos de ingeniería, armas de alta energía y restauración de escudo
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 sm:gap-4">
            <div className="flex items-center gap-2 bg-amber-500/10 border border-amber-500/40 px-3.5 py-1.5 rounded-lg text-amber-300 font-bold">
              <Coins className="w-4 h-4 text-amber-400" />
              <span className="tabular-nums text-sm font-black">{coins}</span>
              <span className="text-[10px] text-amber-400/80 hidden sm:inline">CRÉDITOS</span>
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

        {/* Top Mode Navigation Tabs */}
        <div className="flex flex-wrap items-center gap-2 px-6 pt-3 pb-2 bg-slate-950/50 border-b border-slate-800">
          <button
            onClick={() => {
              soundManager.playClick();
              setActiveTab('SUITS');
            }}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold tracking-wider transition cursor-pointer ${
              activeTab === 'SUITS'
                ? 'bg-cyan-500/20 border border-cyan-400 text-cyan-300 shadow-[0_0_12px_rgba(0,240,255,0.2)]'
                : 'bg-slate-900 border border-slate-800 text-slate-400 hover:text-white'
            }`}
          >
            <Shield className="w-4 h-4 text-cyan-400" />
            TRAJES DE INGENIERÍA ({suits.length})
          </button>

          <button
            onClick={() => {
              soundManager.playClick();
              setActiveTab('WEAPONS');
            }}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold tracking-wider transition cursor-pointer ${
              activeTab === 'WEAPONS'
                ? 'bg-pink-500/20 border border-pink-400 text-pink-300 shadow-[0_0_12px_rgba(255,0,127,0.2)]'
                : 'bg-slate-900 border border-slate-800 text-slate-400 hover:text-white'
            }`}
          >
            <Crosshair className="w-4 h-4 text-pink-400" />
            ARSENAL DE ARMAS ({weaponList.length})
          </button>

          <button
            onClick={() => {
              soundManager.playClick();
              setActiveTab('SHOES');
            }}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold tracking-wider transition cursor-pointer ${
              activeTab === 'SHOES'
                ? 'bg-fuchsia-500/20 border border-fuchsia-400 text-fuchsia-300 shadow-[0_0_12px_rgba(217,70,239,0.2)]'
                : 'bg-slate-900 border border-slate-800 text-slate-400 hover:text-white'
            }`}
          >
            <Footprints className="w-4 h-4 text-fuchsia-400" />
            ZAPATERÍA CYBER-STRIDE ({shoes.length})
          </button>
        </div>

        {/* Content Body */}
        <div className="p-4 sm:p-6 overflow-y-auto space-y-6">
          {/* Tactical Supplies Section (Consumables: Shield, Health, Bombs) */}
          <div>
            <div className="flex items-center justify-between mb-2.5">
              <h3 className="text-xs font-bold text-slate-400 tracking-wider flex items-center gap-1.5">
                <Zap className="w-3.5 h-3.5 text-amber-400" /> SUMINISTROS TÁCTICOS Y RECUPERACIÓN DE ESCUDO
              </h3>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {/* Recharge Shield (+50) */}
              <div className="bg-slate-950/80 border border-cyan-500/40 rounded-xl p-3 flex flex-col justify-between">
                <div className="flex items-start gap-2.5 mb-2">
                  <div className="p-2 rounded-lg bg-cyan-500/20 text-cyan-400">
                    <Shield className="w-4 h-4 fill-cyan-400/40" />
                  </div>
                  <div>
                    <h4 className="font-bold text-white text-xs">Célula de Escudo (+50)</h4>
                    <p className="text-[11px] text-slate-400">
                      Escudo: <span className="text-cyan-400 font-bold">{Math.round(shield)}/{maxShield}</span>
                    </p>
                  </div>
                </div>
                <button
                  disabled={shield >= maxShield || coins < 35}
                  onClick={onBuyShieldRecharge}
                  className="w-full py-1.5 bg-cyan-600 hover:bg-cyan-500 disabled:opacity-40 text-slate-950 text-xs font-black rounded-lg transition cursor-pointer"
                >
                  35 🪙 Recargar
                </button>
              </div>

              {/* Overcharge Shield (+75 Capacidad) */}
              <div className="bg-slate-950/80 border border-sky-500/40 rounded-xl p-3 flex flex-col justify-between">
                <div className="flex items-start gap-2.5 mb-2">
                  <div className="p-2 rounded-lg bg-sky-500/20 text-sky-400">
                    <Zap className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="font-bold text-white text-xs">Sobrecarga de Escudo</h4>
                    <p className="text-[11px] text-slate-400">
                      Expande a <span className="text-sky-300 font-bold">{Math.max(maxShield + 25, 75)} Cap.</span>
                    </p>
                  </div>
                </div>
                <button
                  disabled={coins < 70}
                  onClick={onBuyShieldOvercharge}
                  className="w-full py-1.5 bg-sky-600 hover:bg-sky-500 disabled:opacity-40 text-slate-950 text-xs font-black rounded-lg transition cursor-pointer"
                >
                  70 🪙 Sobrecarga
                </button>
              </div>

              {/* Nano Repair (+50 HP) */}
              <div className="bg-slate-950/80 border border-emerald-500/40 rounded-xl p-3 flex flex-col justify-between">
                <div className="flex items-start gap-2.5 mb-2">
                  <div className="p-2 rounded-lg bg-emerald-500/20 text-emerald-400">
                    <Heart className="w-4 h-4 fill-emerald-400/40" />
                  </div>
                  <div>
                    <h4 className="font-bold text-white text-xs">Nanoreparación (+50 HP)</h4>
                    <p className="text-[11px] text-slate-400">
                      Salud: <span className="text-emerald-400 font-bold">{Math.round(hp)}/{maxHp}</span>
                    </p>
                  </div>
                </div>
                <button
                  disabled={hp >= maxHp || coins < 50}
                  onClick={onBuyRepair}
                  className="w-full py-1.5 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-slate-950 text-xs font-black rounded-lg transition cursor-pointer"
                >
                  50 🪙 Reparar
                </button>
              </div>

              {/* Buy Quantum Bomb */}
              <div className="bg-slate-950/80 border border-orange-500/40 rounded-xl p-3 flex flex-col justify-between">
                <div className="flex items-start gap-2.5 mb-2">
                  <div className="p-2 rounded-lg bg-orange-500/20 text-orange-400">
                    <Bomb className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="font-bold text-white text-xs">Bomba Cuántica EMP</h4>
                    <p className="text-[11px] text-slate-400">
                      Capacidad: <span className="text-orange-400 font-bold">{bombs}/{maxBombs}</span>
                    </p>
                  </div>
                </div>
                <button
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
                  <span className="text-xs text-pink-400 font-bold flex items-center gap-1 mr-1">
                    <Crosshair className="w-4 h-4" /> GAMA:
                  </span>
                  {(['ALL', 'BÁSICA', 'MEDIA', 'ÉLITE'] as const).map((tier) => (
                    <button
                      key={tier}
                      onClick={() => {
                        soundManager.playClick();
                        setWeaponTierFilter(tier);
                      }}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-bold tracking-wider transition cursor-pointer ${
                        weaponTierFilter === tier
                          ? 'bg-pink-500/20 border border-pink-400 text-pink-300'
                          : 'bg-slate-950/60 border border-slate-800 text-slate-400 hover:text-white'
                      }`}
                    >
                      {tier === 'ALL' ? `TODAS (${allWeapons.length})` : tier}
                    </button>
                  ))}
                </div>
                <span className="text-[11px] text-slate-400 hidden sm:inline">
                  Alterna con <span className="text-cyan-400">{formatKeyCode(controls?.cycleWeapon || 'KeyQ')}</span> o <span className="text-cyan-400">botón 🔄</span>
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
                {weaponList.map((weapon) => {
                  const isEquipped = currentWeapon === weapon.id;
                  const isUnlocked = unlockedWeapons.includes(weapon.id) || weapon.unlocked;
                  const canAfford = coins >= weapon.cost;

                  return (
                    <div
                      key={weapon.id}
                      className={`relative bg-slate-950/85 border-2 rounded-xl p-4 flex flex-col justify-between transition ${
                        isEquipped
                          ? 'border-pink-500 shadow-[0_0_20px_rgba(255,0,127,0.35)]'
                          : isUnlocked
                          ? 'border-slate-700 hover:border-slate-500'
                          : 'border-slate-800 opacity-90'
                      }`}
                    >
                      <div>
                        {/* Header */}
                        <div className="flex items-start justify-between mb-1.5">
                          <div>
                            <h4 className="font-bold text-white text-base leading-tight">{weapon.name}</h4>
                            <span className="text-[10px] text-pink-400 font-bold tracking-wider">{weapon.category}</span>
                          </div>
                          {isEquipped ? (
                            <span className="text-[10px] font-black px-2 py-0.5 rounded bg-pink-500/20 text-pink-300 border border-pink-500/50">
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

                        {/* Description */}
                        <p className="text-xs text-slate-300 mb-3 bg-slate-900/70 p-2 rounded-lg border border-slate-800 leading-relaxed min-h-[44px]">
                          {weapon.description}
                        </p>

                        {/* Stats Breakdown */}
                        <div className="space-y-1.5 text-[11px] mb-3 bg-slate-950/60 p-2.5 rounded-lg border border-slate-800/80">
                          <div className="flex justify-between items-center text-slate-400">
                            <span>Daño Base:</span>
                            <span className="font-bold text-pink-400 tabular-nums">
                              {weapon.damage} {weapon.burstCount ? `x${weapon.burstCount} (${weapon.damage * weapon.burstCount})` : ''}
                            </span>
                          </div>
                          <div className="flex justify-between items-center text-slate-400">
                            <span>Cadencia de Fuego:</span>
                            <span className="font-bold text-cyan-400 tabular-nums">{weapon.fireRateCooldown}s</span>
                          </div>
                          <div className="flex justify-between items-center text-slate-400">
                            <span>Velocidad Balística:</span>
                            <span className="font-bold text-amber-400 tabular-nums">{weapon.bulletSpeed} m/s</span>
                          </div>

                          {/* Attribute Tags */}
                          <div className="flex flex-wrap gap-1 pt-1 border-t border-slate-800/60">
                            {weapon.penetrating && (
                              <span className="text-[9px] px-1.5 py-0.5 rounded bg-pink-500/20 text-pink-300 border border-pink-500/40 font-bold">
                                PERFORANTE
                              </span>
                            )}
                            {weapon.isExplosive && (
                              <span className="text-[9px] px-1.5 py-0.5 rounded bg-orange-500/20 text-orange-300 border border-orange-500/40 font-bold">
                                DAÑO DE ÁREA
                              </span>
                            )}
                            {weapon.hasShellCasings && (
                              <span className="text-[9px] px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/40 font-bold">
                                CASQUILLOS FÍSICOS
                              </span>
                            )}
                            {weapon.gravityEffect > 0 && (
                              <span className="text-[9px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700 font-bold">
                                CAÍDA BALÍSTICA
                              </span>
                            )}
                            {weapon.isContinuous && (
                              <span className="text-[9px] px-1.5 py-0.5 rounded bg-sky-500/20 text-sky-300 border border-sky-500/40 font-bold">
                                FUEGO CONTINUO
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Action Button */}
                      {isEquipped ? (
                        <button
                          disabled
                          className="w-full py-2 bg-slate-800 text-pink-400 text-xs font-bold rounded-lg flex items-center justify-center gap-2"
                        >
                          <Check className="w-4 h-4" /> En Uso
                        </button>
                      ) : isUnlocked ? (
                        <button
                          onClick={() => onEquipWeapon(weapon.id)}
                          className="w-full py-2 bg-cyan-600 hover:bg-cyan-500 text-slate-950 text-xs font-bold rounded-lg transition cursor-pointer"
                        >
                          Equipar Arma
                        </button>
                      ) : (
                        <button
                          disabled={!canAfford}
                          onClick={() => onUnlockWeapon(weapon.id)}
                          className="w-full py-2 bg-gradient-to-r from-amber-500 to-yellow-600 hover:from-amber-400 hover:to-yellow-500 disabled:opacity-40 text-slate-950 text-xs font-black rounded-lg transition cursor-pointer shadow-[0_0_12px_rgba(245,158,11,0.25)] flex items-center justify-center gap-1.5"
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
              {/* Category Filter */}
              <div className="flex items-center gap-1.5 border-b border-slate-800 pb-2.5 mb-3 overflow-x-auto">
                <span className="text-xs text-slate-400 flex items-center gap-1 mr-1 shrink-0">
                  <Filter className="w-3.5 h-3.5" /> GAMA:
                </span>
                {(
                  [
                    { id: 'ALL', label: `TODOS (${suits.length})` },
                    { id: 'BASICO', label: 'BÁSICO' },
                    { id: 'TRADICIONAL', label: 'MEDIO' },
                    { id: 'AVANZADA', label: 'AVANZADO' },
                    { id: 'FUTURISTA', label: 'FUTURISTA' },
                    { id: 'APEX_SUPREMO', label: 'APEX SUPREMO' },
                  ] as const
                ).map((cat) => (
                  <button
                    key={cat.id}
                    onClick={() => {
                      soundManager.playClick();
                      setSelectedCategory(cat.id);
                    }}
                    className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold tracking-wider transition cursor-pointer shrink-0 ${
                      selectedCategory === cat.id
                        ? 'bg-cyan-500/20 border border-cyan-400 text-cyan-300'
                        : 'bg-slate-950/60 border border-slate-800 text-slate-400 hover:text-white'
                    }`}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>

              {/* 15 Suits Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
                {filteredSuits.map((suit) => {
                  const isActive = suit.id === activeSuitId;
                  const canAfford = coins >= suit.cost;

                  return (
                    <div
                      key={suit.id}
                      className={`relative bg-slate-950/85 border-2 rounded-xl p-4 flex flex-col justify-between transition ${
                        isActive
                          ? 'border-cyan-400 shadow-[0_0_20px_rgba(0,240,255,0.35)]'
                          : suit.unlocked
                          ? 'border-slate-700 hover:border-slate-500'
                          : 'border-slate-800 opacity-80'
                      }`}
                    >
                      <div>
                        {/* Header */}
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

                        {/* Color dot & Category */}
                        <div className="flex items-center gap-2 mb-2.5">
                          <div
                            className="w-3.5 h-3.5 rounded-full border border-white/40 shadow-sm"
                            style={{ backgroundColor: `#${suit.color.toString(16).padStart(6, '0')}` }}
                          />
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-900 border border-slate-700 text-slate-300">
                            {suit.category}
                          </span>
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

                        {/* Perk Description */}
                        <p className="text-xs text-slate-300 mb-3 bg-slate-900/70 p-2.5 rounded-lg border border-slate-800 leading-relaxed min-h-[44px]">
                          {suit.perkDescription}
                        </p>

                        {/* Stats */}
                        <div className="grid grid-cols-2 gap-1.5 text-[11px] mb-3.5 text-slate-400">
                          <div>
                            HP: <span className="text-emerald-400 font-bold">+{suit.bonusHp}</span>
                          </div>
                          <div>
                            Daño: <span className="text-pink-400 font-bold">x{suit.damageMultiplier}</span>
                          </div>
                          <div>
                            Velocidad: <span className="text-cyan-400 font-bold">x{suit.speedMultiplier}</span>
                          </div>
                          <div>
                            Bombas: <span className="text-amber-400 font-bold">+{suit.extraBombs}</span>
                          </div>
                          {suit.magnetRadius && (
                            <div className="col-span-2 text-sky-400">
                              Imán Monedas: <span className="font-bold">{suit.magnetRadius}m</span>
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Action button */}
                      {isActive ? (
                        <button
                          disabled
                          className="w-full py-2 bg-slate-800 text-cyan-400 text-xs font-bold rounded-lg flex items-center justify-center gap-2"
                        >
                          <Check className="w-4 h-4" /> En Uso
                        </button>
                      ) : suit.unlocked ? (
                        <button
                          onClick={() => onEquipSuit(suit.id)}
                          className="w-full py-2 bg-cyan-600 hover:bg-cyan-500 text-slate-950 text-xs font-bold rounded-lg transition cursor-pointer"
                        >
                          Equipar Traje
                        </button>
                      ) : (
                        <button
                          disabled={!canAfford}
                          onClick={() => onUnlockSuit(suit.id)}
                          className="w-full py-2 bg-amber-600 hover:bg-amber-500 disabled:opacity-40 text-slate-950 text-xs font-bold rounded-lg transition cursor-pointer"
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
                  Mejora tu velocidad en combate, saltos y potencia de disparo en Fútbol & Básquet
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
                {shoes.map((shoe) => {
                  const isActive = shoe.id === activeShoeId;
                  const canAfford = coins >= shoe.cost;
                  const primaryHex = `#${shoe.primaryColor.toString(16).padStart(6, '0')}`;
                  const soleHex = `#${shoe.soleGlowColor.toString(16).padStart(6, '0')}`;

                  return (
                    <div
                      key={shoe.id}
                      className={`relative bg-slate-950/85 border-2 rounded-xl p-4 flex flex-col justify-between transition ${
                        isActive
                          ? 'border-fuchsia-400 shadow-[0_0_20px_rgba(217,70,239,0.35)]'
                          : shoe.unlocked
                          ? 'border-slate-700 hover:border-slate-500'
                          : 'border-slate-800 opacity-85'
                      }`}
                    >
                      <div>
                        <div className="flex items-start justify-between mb-2">
                          <div>
                            <h4 className="font-bold text-white text-base leading-tight">{shoe.name}</h4>
                            <span className="text-[10px] text-fuchsia-400 font-bold tracking-wider">{shoe.styleTag}</span>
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

                        {/* Two-tone Shoe Color & Sole Neon Preview */}
                        <div className="flex items-center gap-2 mb-2.5">
                          <div className="flex items-center gap-1 bg-slate-900 px-2 py-1 rounded border border-slate-700">
                            <span className="w-3.5 h-3.5 rounded-sm border border-white/30" style={{ backgroundColor: primaryHex }} />
                            <span className="w-3.5 h-1.5 rounded-sm" style={{ backgroundColor: soleHex, boxShadow: `0 0 6px ${soleHex}` }} />
                          </div>
                          {shoe.extraJump && (
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/40 font-bold">
                              +1 SALTO AÉREO
                            </span>
                          )}
                        </div>

                        <p className="text-xs text-slate-300 mb-3 bg-slate-900/70 p-2.5 rounded-lg border border-slate-800 leading-relaxed min-h-[44px]">
                          {shoe.perkDescription}
                        </p>

                        <div className="grid grid-cols-3 gap-1.5 text-[11px] mb-3.5 text-slate-400 bg-slate-950/60 p-2 rounded-lg border border-slate-800/80">
                          <div>
                            Vel:{' '}
                            <span className="text-cyan-400 font-bold tabular-nums">
                              +{Math.round(shoe.speedBonus * 100)}%
                            </span>
                          </div>
                          <div>
                            Salto:{' '}
                            <span className="text-emerald-400 font-bold tabular-nums">
                              +{Math.round(shoe.jumpBonus * 100)}%
                            </span>
                          </div>
                          <div>
                            Tiro:{' '}
                            <span className="text-amber-400 font-bold tabular-nums">
                              x{shoe.kickMultiplier.toFixed(2)}
                            </span>
                          </div>
                        </div>
                      </div>

                      {isActive ? (
                        <button
                          disabled
                          className="w-full py-2 bg-slate-800 text-fuchsia-300 text-xs font-bold rounded-lg flex items-center justify-center gap-2"
                        >
                          <Check className="w-4 h-4" /> En Uso
                        </button>
                      ) : shoe.unlocked ? (
                        <button
                          onClick={() => onEquipShoe(shoe.id)}
                          className="w-full py-2 bg-fuchsia-500 hover:bg-fuchsia-400 text-slate-950 text-xs font-black rounded-lg transition cursor-pointer"
                        >
                          Equipar Calzado
                        </button>
                      ) : (
                        <button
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
        </div>

        {/* Footer */}
        <div className="px-6 py-3 border-t border-slate-800 bg-slate-950/80 flex flex-col sm:flex-row justify-between items-center gap-2 text-xs text-slate-400">
          <span>
            Usa <span className="text-cyan-400 font-bold">{formatKeyCode(controls?.cycleWeapon || 'KeyQ')}</span> o <span className="text-cyan-400 font-bold">🔄</span> para alternar armas desbloqueadas durante la batalla.
          </span>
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
