import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  X,
  Coins,
  Sparkles,
  Crosshair,
  Footprints,
  Shield,
  TrendingUp,
  Crown,
  Check,
  Lock,
  Ticket,
  History,
  Gift,
} from 'lucide-react';
import { ShoeInfo, SuitInfo, WeaponInfo, WeaponType } from '../game/types';
import { soundManager } from '../audio/soundManager';

export type CasinoTab = 'MULTIPLIER' | 'WEAPONS' | 'SHOES' | 'SUITS';

interface CasinoModalProps {
  coins: number;
  score: number;
  weapons: Record<WeaponType, WeaponInfo>;
  unlockedWeapons: WeaponType[];
  shoes: ShoeInfo[];
  suits: SuitInfo[];
  onPlaceBet: (cost: number) => boolean;
  onResolveMultiplierWin: (bet: number, multiplier: number) => number;
  onResolveItemWin: (
    kind: 'WEAPON' | 'SHOES' | 'SUIT',
    itemId: string,
    paidCost: number
  ) => { status: 'UNLOCKED' | 'DUPLICATE' | 'ERROR'; refund?: number; name?: string };
  onVipCashback: (amount: number) => void;
  onClose: () => void;
}

interface StripSlot {
  id: string;
  label: string;
  sublabel: string;
  accent: string;
  border: string;
  bg: string;
  isExclusive?: boolean;
  isPremium?: boolean;
  multiplier?: number;
}

interface CasinoLedgerEntry {
  id: number;
  table: string;
  wager: number;
  outcome: string;
  payout: number;
  net: number;
  tone: 'vip' | 'win' | 'info' | 'loss';
}

const MULTIPLIER_WEIGHTS: Array<{
  mult: number;
  weight: number;
  label: string;
  sublabel: string;
  accent: string;
  border: string;
  bg: string;
}> = [
  { mult: 0, weight: 22, label: 'x0', sublabel: 'VACÍO', accent: 'text-slate-400', border: 'border-slate-700', bg: 'bg-slate-900' },
  { mult: 0.5, weight: 24, label: 'x0.5', sublabel: 'RETORNO', accent: 'text-sky-300', border: 'border-sky-600/60', bg: 'bg-sky-950/60' },
  { mult: 1.5, weight: 22, label: 'x1.5', sublabel: 'GANANCIA', accent: 'text-emerald-300', border: 'border-emerald-500/70', bg: 'bg-emerald-950/60' },
  { mult: 2, weight: 18, label: 'x2', sublabel: '¡DUPLICADO!', accent: 'text-amber-300', border: 'border-amber-400', bg: 'bg-amber-950/60' },
  { mult: 3, weight: 10, label: 'x3', sublabel: 'TRIPLE VIP', accent: 'text-pink-300', border: 'border-pink-400', bg: 'bg-pink-950/60' },
  { mult: 5, weight: 4, label: 'x5', sublabel: 'JACKPOT', accent: 'text-yellow-300', border: 'border-yellow-400', bg: 'bg-yellow-950/70' },
];

const CARD_WIDTH = 152;
const LANDING_INDEX = 26;
const TOTAL_SLOTS = 34;

export const CasinoModal: React.FC<CasinoModalProps> = ({
  coins,
  score,
  weapons,
  unlockedWeapons,
  shoes,
  suits,
  onPlaceBet,
  onResolveMultiplierWin,
  onResolveItemWin,
  onVipCashback,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<CasinoTab>('MULTIPLIER');
  const [betAmount, setBetAmount] = useState<number>(50);
  const [isSpinning, setIsSpinning] = useState<boolean>(false);
  const [activeWagerLabel, setActiveWagerLabel] = useState<string | null>(null);
  const [stripSlots, setStripSlots] = useState<StripSlot[]>([]);
  const [stripOffsetPx, setStripOffsetPx] = useState<number>(0);
  const [bannerResult, setBannerResult] = useState<{ text: string; tone: 'win' | 'vip' | 'info' | 'loss' } | null>(null);

  // Transparent Casino Session Stats & Bet Ledger
  const [totalWagered, setTotalWagered] = useState<number>(0);
  const [totalWon, setTotalWon] = useState<number>(0);
  const [vipProgress, setVipProgress] = useState<number>(0);
  const [ledger, setLedger] = useState<CasinoLedgerEntry[]>([]);

  const viewportRef = useRef<HTMLDivElement>(null);
  const rafRef = useRef<number | null>(null);
  const lastTickIdxRef = useRef<number>(-1);

  const allWeapons = useMemo(() => Object.values(weapons), [weapons]);
  const exclusiveWeapons = useMemo(() => allWeapons.filter((w) => w.casinoExclusive), [allWeapons]);
  const exclusiveShoes = useMemo(() => shoes.filter((s) => s.casinoExclusive), [shoes]);
  const exclusiveSuits = useMemo(() => suits.filter((s) => s.casinoExclusive), [suits]);

  const unlockedExclusiveCount =
    exclusiveWeapons.filter((w) => w.unlocked || unlockedWeapons.includes(w.id)).length +
    exclusiveShoes.filter((s) => s.unlocked).length +
    exclusiveSuits.filter((s) => s.unlocked).length;
  const totalExclusiveCount = exclusiveWeapons.length + exclusiveShoes.length + exclusiveSuits.length;

  useEffect(() => {
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  const mapWeaponToSlot = (w: WeaponInfo): StripSlot => {
    const isPrem = w.casinoTier === 'PREMIUM';
    const isExcl = !!w.casinoExclusive;
    return {
      id: w.id,
      label: w.name,
      sublabel: isExcl ? (isPrem ? 'CASINO PREMIUM' : 'EXCLUSIVA CASINO') : w.category,
      accent: isPrem ? 'text-yellow-300' : isExcl ? 'text-rose-300' : 'text-cyan-300',
      border: isPrem ? 'border-yellow-400' : isExcl ? 'border-rose-500' : 'border-slate-700',
      bg: isPrem ? 'bg-amber-950/70' : isExcl ? 'bg-rose-950/60' : 'bg-slate-900',
      isExclusive: isExcl,
      isPremium: isPrem,
    };
  };

  const mapShoeToSlot = (s: ShoeInfo): StripSlot => {
    const isPrem = s.casinoTier === 'PREMIUM';
    const isExcl = !!s.casinoExclusive;
    return {
      id: s.id,
      label: s.name,
      sublabel: isExcl ? (isPrem ? 'CASINO PREMIUM' : 'EXCLUSIVO CASINO') : s.styleTag,
      accent: isPrem ? 'text-yellow-300' : isExcl ? 'text-fuchsia-300' : 'text-emerald-300',
      border: isPrem ? 'border-yellow-400' : isExcl ? 'border-fuchsia-500' : 'border-slate-700',
      bg: isPrem ? 'bg-amber-950/70' : isExcl ? 'bg-fuchsia-950/60' : 'bg-slate-900',
      isExclusive: isExcl,
      isPremium: isPrem,
    };
  };

  const mapSuitToSlot = (s: SuitInfo): StripSlot => {
    const isPrem = s.casinoTier === 'PREMIUM';
    const isExcl = !!s.casinoExclusive;
    return {
      id: s.id,
      label: s.name,
      sublabel: isExcl ? (isPrem ? 'CASINO PREMIUM' : 'EXCLUSIVO CASINO') : s.category,
      accent: isPrem ? 'text-yellow-300' : isExcl ? 'text-rose-300' : 'text-cyan-300',
      border: isPrem ? 'border-yellow-400' : isExcl ? 'border-rose-500' : 'border-slate-700',
      bg: isPrem ? 'bg-amber-950/70' : isExcl ? 'bg-rose-950/60' : 'bg-slate-900',
      isExclusive: isExcl,
      isPremium: isPrem,
    };
  };

  useEffect(() => {
    if (isSpinning) return;
    setBannerResult(null);
    if (activeTab === 'MULTIPLIER') {
      const idle: StripSlot[] = Array.from({ length: 14 }, (_, i) => {
        const m = MULTIPLIER_WEIGHTS[i % MULTIPLIER_WEIGHTS.length];
        return {
          id: `idle-m-${i}`,
          label: m.label,
          sublabel: m.sublabel,
          accent: m.accent,
          border: m.border,
          bg: m.bg,
          multiplier: m.mult,
        };
      });
      setStripSlots(idle);
      setStripOffsetPx(0);
    } else if (activeTab === 'WEAPONS') {
      const pool = allWeapons.filter((w) => w.cost > 0 || w.casinoExclusive);
      setStripSlots(pool.map(mapWeaponToSlot));
      setStripOffsetPx(0);
    } else if (activeTab === 'SHOES') {
      const pool = shoes.filter((s) => s.cost > 0 || s.casinoExclusive);
      setStripSlots(pool.map(mapShoeToSlot));
      setStripOffsetPx(0);
    } else {
      const pool = suits.filter((s) => s.cost > 0 || s.casinoExclusive);
      setStripSlots(pool.map(mapSuitToSlot));
      setStripOffsetPx(0);
    }
  }, [activeTab, allWeapons, shoes, suits, isSpinning]);

  const recordSpinAndCheckVip = (entry: Omit<CasinoLedgerEntry, 'id'>) => {
    setTotalWagered((w) => w + entry.wager);
    setTotalWon((t) => t + entry.payout);
    setLedger((prev) => [{ ...entry, id: Date.now() + Math.random() }, ...prev].slice(0, 6));

    setVipProgress((prev) => {
      const next = prev + 1;
      if (next >= 5) {
        onVipCashback(40);
        return 0;
      }
      return next;
    });
  };

  const runReelAnimation = (slots: StripSlot[], wagerText: string, onFinish: (winner: StripSlot) => void) => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    setStripSlots(slots);
    setStripOffsetPx(0);
    setIsSpinning(true);
    setActiveWagerLabel(wagerText);
    setBannerResult(null);
    lastTickIdxRef.current = -1;

    const viewportW = viewportRef.current?.clientWidth || 680;
    const centerOffset = viewportW / 2 - 72;
    const jitter = (Math.random() - 0.5) * 44;
    const targetTranslate = LANDING_INDEX * CARD_WIDTH - centerOffset + jitter;
    const duration = 2750;
    const startTime = performance.now();

    const step = (now: number) => {
      const p = Math.min(1, (now - startTime) / duration);
      const eased = 1 - Math.pow(1 - p, 4);
      const curOffset = targetTranslate * eased;
      setStripOffsetPx(curOffset);

      const passedCard = Math.floor((curOffset + centerOffset) / CARD_WIDTH);
      if (passedCard !== lastTickIdxRef.current) {
        lastTickIdxRef.current = passedCard;
        soundManager.playCasinoTick();
      }

      if (p < 1) {
        rafRef.current = requestAnimationFrame(step);
      } else {
        setIsSpinning(false);
        setActiveWagerLabel(null);
        onFinish(slots[LANDING_INDEX]);
      }
    };

    rafRef.current = requestAnimationFrame(step);
  };

  const effectiveBet = Math.min(coins, betAmount);

  const handleSpinMultiplier = () => {
    if (isSpinning) return;
    if (effectiveBet <= 0 || coins < effectiveBet) {
      setBannerResult({ text: 'Créditos insuficientes para apostar en esta mesa', tone: 'loss' });
      return;
    }

    // Immediate transparent bet deduction
    if (!onPlaceBet(effectiveBet)) return;

    const pickWeighted = () => {
      const total = MULTIPLIER_WEIGHTS.reduce((acc, w) => acc + w.weight, 0);
      let roll = Math.random() * total;
      for (const item of MULTIPLIER_WEIGHTS) {
        roll -= item.weight;
        if (roll <= 0) return item;
      }
      return MULTIPLIER_WEIGHTS[0];
    };

    const generated: StripSlot[] = Array.from({ length: TOTAL_SLOTS }, (_, idx) => {
      const picked = pickWeighted();
      return {
        id: `m-${idx}-${picked.mult}`,
        label: picked.label,
        sublabel: picked.sublabel,
        accent: picked.accent,
        border: picked.border,
        bg: picked.bg,
        multiplier: picked.mult,
      };
    });

    runReelAnimation(generated, `APUESTA EN JUEGO: -${effectiveBet} 🪙`, (winner) => {
      const mult = winner.multiplier ?? 0;
      const earned = onResolveMultiplierWin(effectiveBet, mult);
      const net = earned - effectiveBet;
      const tone = mult >= 3 ? 'vip' : mult >= 1.5 ? 'win' : mult > 0 ? 'info' : 'loss';

      setBannerResult({
        text:
          mult >= 3
            ? `¡PREMIO MAYOR ${winner.label}! Apostaste ${effectiveBet} 🪙 y GANASTE +${earned} 🪙 (Neto +${net} 🪙)`
            : mult >= 1.5
            ? `¡DUPLICADOR ${winner.label}! Apostaste ${effectiveBet} 🪙 -> Cobras +${earned} 🪙 (Neto +${net} 🪙)`
            : mult > 0
            ? `Retorno ${winner.label}: recuperaste +${earned} 🪙 de tu apuesta de ${effectiveBet} 🪙`
            : `Caíste en x0 — Perdiste la apuesta de ${effectiveBet} 🪙 (Suma +1 al Medidor VIP)`,
        tone,
      });

      recordSpinAndCheckVip({
        table: 'MULTIPLICADOR',
        wager: effectiveBet,
        outcome: `${winner.label} (${winner.sublabel})`,
        payout: earned,
        net,
        tone,
      });
    });
  };

  const handleSpinItem = (kind: 'WEAPON' | 'SHOES' | 'SUIT', tier: 'NORMAL' | 'PREMIUM') => {
    if (isSpinning) return;
    const cost =
      kind === 'WEAPON'
        ? tier === 'PREMIUM'
          ? 280
          : 120
        : kind === 'SHOES'
        ? tier === 'PREMIUM'
          ? 220
          : 90
        : tier === 'PREMIUM'
        ? 340
        : 150;

    if (coins < cost) {
      setBannerResult({ text: `Créditos insuficientes: la ficha cuesta ${cost} 🪙`, tone: 'loss' });
      return;
    }

    // Immediate deduction
    if (!onPlaceBet(cost)) return;

    let pool: StripSlot[] = [];
    if (kind === 'WEAPON') {
      const filtered = allWeapons.filter((w) =>
        tier === 'PREMIUM' ? w.casinoExclusive || w.cost >= 180 : w.cost > 0 || w.casinoTier === 'NORMAL'
      );
      pool = filtered.map(mapWeaponToSlot);
    } else if (kind === 'SHOES') {
      const filtered = shoes.filter((s) =>
        tier === 'PREMIUM' ? s.casinoExclusive || s.cost >= 140 : s.cost > 0 || s.casinoTier === 'NORMAL'
      );
      pool = filtered.map(mapShoeToSlot);
    } else {
      const filtered = suits.filter((s) =>
        tier === 'PREMIUM' ? s.casinoExclusive || s.cost >= 250 : s.cost > 0 || s.casinoTier === 'NORMAL'
      );
      pool = filtered.map(mapSuitToSlot);
    }

    const pickWeightedSlot = (): StripSlot => {
      if (tier === 'PREMIUM') {
        const vipPool = pool.filter((p) => p.isExclusive || p.isPremium);
        if (vipPool.length > 0 && Math.random() < 0.72) {
          return vipPool[Math.floor(Math.random() * vipPool.length)];
        }
      } else {
        const normalExcl = pool.filter((p) => p.isExclusive && !p.isPremium);
        if (normalExcl.length > 0 && Math.random() < 0.35) {
          return normalExcl[Math.floor(Math.random() * normalExcl.length)];
        }
      }
      return pool[Math.floor(Math.random() * pool.length)];
    };

    const generated: StripSlot[] = Array.from({ length: TOTAL_SLOTS }, () => pickWeightedSlot());
    const tableLabel =
      kind === 'WEAPON'
        ? `ARMAS ${tier}`
        : kind === 'SHOES'
        ? `ZAPATOS ${tier}`
        : `TRAJES ${tier}`;

    runReelAnimation(generated, `FICHA APOSTADA: -${cost} 🪙 (${tableLabel})`, (winner) => {
      const res = onResolveItemWin(kind, winner.id, cost);
      if (res.status === 'UNLOCKED') {
        const tone = winner.isExclusive ? 'vip' : 'win';
        setBannerResult({
          text: winner.isExclusive
            ? `¡EXCLUSIVO DEL CASINO DESBLOQUEADO! ${res.name} equipado a tu inventario`
            : `¡CONSEGUISTE ${res.name}! Desbloqueado y equipado`,
          tone,
        });
        recordSpinAndCheckVip({
          table: tableLabel,
          wager: cost,
          outcome: `PREMIO: ${res.name}`,
          payout: cost,
          net: 0,
          tone,
        });
      } else if (res.status === 'DUPLICATE') {
        const ref = res.refund || 0;
        setBannerResult({
          text: `Ya tenías ${res.name} — Reembolso VIP +${ref} 🪙 acreditado`,
          tone: 'info',
        });
        recordSpinAndCheckVip({
          table: tableLabel,
          wager: cost,
          outcome: `REPETIDO: ${res.name}`,
          payout: ref,
          net: ref - cost,
          tone: 'info',
        });
      } else {
        setBannerResult({ text: 'No se pudo completar el giro', tone: 'loss' });
      }
    });
  };

  const selectedNormalCost = activeTab === 'WEAPONS' ? 120 : activeTab === 'SHOES' ? 90 : 150;
  const selectedVipCost = activeTab === 'WEAPONS' ? 280 : activeTab === 'SHOES' ? 220 : 340;
  const netBalance = totalWon - totalWagered;

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-3 sm:p-5 bg-slate-950/90 pointer-events-auto select-none">
      <div className="w-full max-w-6xl bg-slate-900 border-2 border-amber-400/75 rounded-2xl shadow-[0_0_45px_rgba(245,158,11,0.3)] flex flex-col max-h-[94vh] overflow-hidden font-mono">
        {/* Header */}
        <div className="flex items-center justify-between px-5 sm:px-6 py-3.5 border-b border-slate-800 bg-gradient-to-r from-rose-950/90 via-slate-950 to-amber-950/75">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-amber-500/20 border border-amber-400/60">
              <Crown className="w-6 h-6 text-amber-400" />
            </div>
            <div>
              <h2 className="text-lg sm:text-xl font-black tracking-wider text-amber-300">
                CASINO CYBER-ROYALE // SALA DE APUESTAS & EXCLUSIVOS
              </h2>
              <p className="text-xs text-slate-300 hidden sm:block">
                Apuesta fichas reales en cada tirada, revisa tu tabla de pagos y desbloquea ítems exclusivos
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <div className="hidden lg:flex items-center gap-1.5 bg-slate-900 border border-amber-500/40 px-3 py-1.5 rounded-lg text-xs text-amber-200 font-bold tabular-nums">
              <Gift className="w-3.5 h-3.5 text-amber-400" />
              <span>EXCLUSIVOS: {unlockedExclusiveCount}/{totalExclusiveCount}</span>
            </div>
            <div className="hidden md:flex items-center gap-1.5 bg-slate-900 border border-slate-700 px-3 py-1.5 rounded-lg text-xs text-cyan-300 font-bold">
              <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
              <span className="tabular-nums">{score} PTS</span>
            </div>
            <div className="flex items-center gap-2 bg-amber-500/15 border border-amber-400/60 px-3.5 py-1.5 rounded-lg text-amber-300 font-bold">
              <Coins className="w-4 h-4 text-amber-400" />
              <span className="tabular-nums text-sm font-black">{coins}</span>
            </div>
            <button
              disabled={isSpinning}
              onClick={() => {
                soundManager.playClick();
                onClose();
              }}
              className="p-1.5 text-slate-400 hover:text-white disabled:opacity-40 rounded-lg hover:bg-slate-800 transition cursor-pointer"
            >
              <X className="w-6 h-6" />
            </button>
          </div>
        </div>

        {/* 4 Regletas Navigation + VIP Luck Meter */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-5 pt-3 pb-2.5 bg-slate-950/75 border-b border-slate-800">
          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                { id: 'MULTIPLIER', label: 'DUPLICAR PUNTOS', icon: TrendingUp, activeClass: 'bg-emerald-500/20 border-emerald-400 text-emerald-300' },
                { id: 'WEAPONS', label: 'REGLETA ARMAS', icon: Crosshair, activeClass: 'bg-rose-500/20 border-rose-400 text-rose-300' },
                { id: 'SHOES', label: 'REGLETA ZAPATOS', icon: Footprints, activeClass: 'bg-fuchsia-500/20 border-fuchsia-400 text-fuchsia-300' },
                { id: 'SUITS', label: 'REGLETA TRAJES', icon: Shield, activeClass: 'bg-amber-500/20 border-amber-400 text-amber-300' },
              ] as const
            ).map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  disabled={isSpinning}
                  onClick={() => {
                    soundManager.playClick();
                    setActiveTab(tab.id);
                  }}
                  className={`flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-black tracking-wider border transition cursor-pointer disabled:opacity-50 ${
                    activeTab === tab.id
                      ? tab.activeClass
                      : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* Medidor Suerte VIP */}
          <div className="flex items-center gap-2.5 bg-slate-900 border border-amber-500/40 rounded-xl px-3 py-1.5 text-[11px]">
            <span className="text-amber-300 font-black">SUERTE VIP (+40 🪙):</span>
            <div className="flex items-center gap-1">
              {[0, 1, 2, 3, 4].map((i) => (
                <span
                  key={i}
                  className={`w-3.5 h-2 rounded-sm border ${
                    i < vipProgress
                      ? 'bg-amber-400 border-amber-300'
                      : 'bg-slate-950 border-slate-700'
                  }`}
                />
              ))}
            </div>
            <span className="text-slate-300 font-bold tabular-nums">{vipProgress}/5</span>
          </div>
        </div>

        {/* Body */}
        <div className="p-4 sm:p-5 overflow-y-auto space-y-4">
          {/* Animated Horizontal Regleta Reel Viewport */}
          <div className="relative bg-slate-950 border-2 border-amber-500/60 rounded-2xl p-3.5 shadow-[inset_0_0_24px_rgba(0,0,0,0.85)]">
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] mb-2">
              <span className="font-black tracking-wider text-amber-400">
                {activeTab === 'MULTIPLIER'
                  ? 'MESA 1 · MULTIPLICADOR DE CRÉDITOS (HASTA x5)'
                  : activeTab === 'WEAPONS'
                  ? 'MESA 2 · CAJA DE ARMAS NORMALES Y CASINO EXCLUSIVAS'
                  : activeTab === 'SHOES'
                  ? 'MESA 3 · CAJA DE TENIS TURBO Y EXCLUSIVOS DE CASINO'
                  : 'MESA 4 · BÓVEDA DE TRAJES EXO Y MONARCA VIP'}
              </span>
              {activeWagerLabel ? (
                <span className="px-2.5 py-0.5 rounded bg-rose-500/20 border border-rose-400/60 text-rose-200 font-black">
                  {activeWagerLabel}
                </span>
              ) : (
                <span className="text-slate-400">Reembolso VIP 65% si te sale un ítem repetido</span>
              )}
            </div>

            <div ref={viewportRef} className="relative w-full h-32 overflow-hidden rounded-xl bg-slate-900/95 border border-slate-800">
              <div className="absolute inset-y-0 left-1/2 -translate-x-1/2 w-[148px] border-x-2 border-amber-400 bg-amber-400/10 pointer-events-none z-20 flex flex-col justify-between items-center py-1">
                <div className="w-0 h-0 border-l-[7px] border-r-[7px] border-t-[9px] border-l-transparent border-r-transparent border-t-amber-400" />
                <div className="w-0 h-0 border-l-[7px] border-r-[7px] border-b-[9px] border-l-transparent border-r-transparent border-b-amber-400" />
              </div>

              <div
                className="flex items-center gap-2 h-full px-2 will-change-transform"
                style={{ transform: `translate3d(-${stripOffsetPx}px, 0, 0)` }}
              >
                {stripSlots.map((slot, i) => (
                  <div
                    key={`${slot.id}-${i}`}
                    className={`shrink-0 w-[144px] h-24 rounded-xl border-2 ${slot.border} ${slot.bg} p-2.5 flex flex-col items-center justify-center text-center`}
                  >
                    <span className={`text-xs sm:text-sm font-black leading-tight line-clamp-2 ${slot.accent}`}>
                      {slot.label}
                    </span>
                    <span className="mt-1 text-[9px] font-bold tracking-wider text-slate-300 uppercase">
                      {slot.sublabel}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {bannerResult && (
              <div
                className={`mt-3 px-4 py-2.5 rounded-xl border text-xs sm:text-sm font-black text-center ${
                  bannerResult.tone === 'vip'
                    ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                    : bannerResult.tone === 'win'
                    ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                    : bannerResult.tone === 'info'
                    ? 'bg-cyan-500/20 border-cyan-400 text-cyan-200'
                    : 'bg-rose-500/20 border-rose-500 text-rose-200'
                }`}
              >
                {bannerResult.text}
              </div>
            )}
          </div>

          {/* Active Bet Ticket + Payout Table / Spin Options */}
          {activeTab === 'MULTIPLIER' ? (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              {/* Bet Selector + Boleta */}
              <div className="lg:col-span-7 bg-slate-950/85 border border-slate-800 rounded-2xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black text-emerald-300 flex items-center gap-1.5">
                    <Ticket className="w-4 h-4 text-emerald-400" /> BOLETA DE APUESTA ACTIVA
                  </span>
                  <span className="text-[11px] text-slate-400">
                    Saldo tras giro:{' '}
                    <span className="text-white font-black tabular-nums">
                      {Math.max(0, coins - effectiveBet)} 🪙
                    </span>
                  </span>
                </div>

                <div className="flex flex-wrap gap-2">
                  {[25, 50, 100, 250].map((val) => (
                    <button
                      key={val}
                      disabled={isSpinning || coins < val}
                      onClick={() => {
                        soundManager.playClick();
                        setBetAmount(val);
                      }}
                      className={`px-3.5 py-2 rounded-xl text-xs font-black border transition cursor-pointer disabled:opacity-35 tabular-nums ${
                        betAmount === val
                          ? 'bg-emerald-500/25 border-emerald-400 text-emerald-200'
                          : 'bg-slate-900 border-slate-700 text-slate-300 hover:border-slate-500'
                      }`}
                    >
                      {val} 🪙
                    </button>
                  ))}
                  <button
                    disabled={isSpinning || coins <= 0}
                    onClick={() => {
                      soundManager.playClick();
                      setBetAmount(Math.min(500, Math.max(10, coins)));
                    }}
                    className="px-3.5 py-2 rounded-xl text-xs font-black border bg-amber-500/15 border-amber-500/60 text-amber-300 hover:bg-amber-500/25 transition cursor-pointer disabled:opacity-35 tabular-nums"
                  >
                    MAX ({Math.min(500, coins)} 🪙)
                  </button>
                </div>

                <button
                  disabled={isSpinning || coins < 10}
                  onClick={handleSpinMultiplier}
                  className="w-full py-3.5 rounded-xl bg-gradient-to-r from-emerald-400 to-cyan-400 hover:from-emerald-300 hover:to-cyan-300 disabled:opacity-40 text-slate-950 font-black text-sm tracking-wider transition cursor-pointer shadow-[0_0_20px_rgba(16,185,129,0.3)]"
                >
                  {isSpinning
                    ? `APOSTANDO ${effectiveBet} 🪙...`
                    : `APOSTAR Y GIRAR POR ${effectiveBet} 🪙`}
                </button>
              </div>

              {/* Exact Payout Table for Selected Bet */}
              <div className="lg:col-span-5 bg-slate-950/85 border border-slate-800 rounded-2xl p-4">
                <div className="text-xs font-black text-amber-300 mb-2">
                  TABLA DE PREMIOS (PARA APUESTA DE {effectiveBet} 🪙)
                </div>
                <div className="grid grid-cols-3 gap-2 text-center text-[11px]">
                  {MULTIPLIER_WEIGHTS.map((m) => (
                    <div key={m.label} className={`rounded-xl border ${m.border} ${m.bg} p-2`}>
                      <div className={`text-sm font-black ${m.accent}`}>{m.label}</div>
                      <div className="text-white font-bold tabular-nums">{Math.round(effectiveBet * m.mult)} 🪙</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Normal Spin */}
              <div className="bg-slate-950/85 border border-cyan-500/40 rounded-2xl p-4 flex flex-col justify-between gap-3">
                <div>
                  <div className="flex items-center justify-between text-xs font-black text-cyan-300 tracking-wider">
                    <span>TIRADA ESTÁNDAR // NORMAL + CASINO</span>
                    <span className="text-amber-300 tabular-nums">-{selectedNormalCost} 🪙</span>
                  </div>
                  <p className="text-xs text-slate-400 mt-1">
                    {activeTab === 'WEAPONS'
                      ? 'Posibilidad de ganar armas de armería o el Blaster Jackpot Dorado exclusivo del casino.'
                      : activeTab === 'SHOES'
                      ? 'Posibilidad de ganar calzado deportivo o los Mocasines Cyber-Velvet exclusivos del casino.'
                      : 'Posibilidad de ganar exoesqueletos o el Traje Croupier Neón exclusivo del casino.'}
                  </p>
                </div>
                <button
                  disabled={isSpinning || coins < selectedNormalCost}
                  onClick={() =>
                    handleSpinItem(activeTab === 'WEAPONS' ? 'WEAPON' : activeTab === 'SHOES' ? 'SHOES' : 'SUIT', 'NORMAL')
                  }
                  className="w-full py-3 rounded-xl bg-cyan-500 hover:bg-cyan-400 disabled:opacity-40 text-slate-950 font-black text-xs tracking-wider transition cursor-pointer"
                >
                  {isSpinning ? 'APOSTANDO...' : `APOSTAR ${selectedNormalCost} 🪙 Y GIRAR NORMAL`}
                </button>
              </div>

              {/* VIP Premium Spin */}
              <div className="bg-gradient-to-br from-amber-950/70 to-rose-950/70 border-2 border-amber-400/75 rounded-2xl p-4 flex flex-col justify-between gap-3">
                <div>
                  <div className="flex items-center justify-between text-xs font-black text-amber-300 tracking-wider">
                    <span className="flex items-center gap-1.5">
                      <Crown className="w-4 h-4 text-amber-400" /> TIRADA VIP PREMIUM (72% EXCLUSIVO)
                    </span>
                    <span className="text-yellow-300 tabular-nums">-{selectedVipCost} 🪙</span>
                  </div>
                  <p className="text-xs text-amber-100/80 mt-1">
                    {activeTab === 'WEAPONS'
                      ? 'Alta probabilidad de ganar las 3 armas exclusivas del Casino: Jackpot, Escalera Real y Midas Omega.'
                      : activeTab === 'SHOES'
                      ? 'Alta probabilidad de ganar los tenis exclusivos: Ruleta Air VIP y Botas Corona Dorada.'
                      : 'Alta probabilidad de ganar los trajes exclusivos: High-Roller Oro y Monarca del Casino.'}
                  </p>
                </div>
                <button
                  disabled={isSpinning || coins < selectedVipCost}
                  onClick={() =>
                    handleSpinItem(activeTab === 'WEAPONS' ? 'WEAPON' : activeTab === 'SHOES' ? 'SHOES' : 'SUIT', 'PREMIUM')
                  }
                  className="w-full py-3 rounded-xl bg-gradient-to-r from-amber-400 to-rose-500 hover:from-amber-300 hover:to-rose-400 disabled:opacity-40 text-slate-950 font-black text-xs tracking-wider transition cursor-pointer shadow-[0_0_20px_rgba(245,158,11,0.3)]"
                >
                  {isSpinning ? 'APOSTANDO VIP...' : `APOSTAR ${selectedVipCost} 🪙 Y GIRAR VIP`}
                </button>
              </div>
            </div>
          )}

          {/* Session Ledger + Exclusive Showcase */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            {/* Live Session Betting Ledger */}
            <div className="lg:col-span-5 bg-slate-950/85 border border-slate-800 rounded-2xl p-3.5">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-black text-slate-200 flex items-center gap-1.5">
                  <History className="w-3.5 h-3.5 text-cyan-400" /> HISTORIAL DE APUESTAS Y PREMIOS
                </span>
                <span
                  className={`text-[11px] font-black tabular-nums ${
                    netBalance >= 0 ? 'text-emerald-400' : 'text-rose-400'
                  }`}
                >
                  Neto: {netBalance >= 0 ? `+${netBalance}` : netBalance} 🪙
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2 text-[10px] mb-2.5">
                <div className="bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 flex justify-between">
                  <span className="text-slate-400">Apostado:</span>
                  <span className="text-rose-300 font-black tabular-nums">{totalWagered} 🪙</span>
                </div>
                <div className="bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 flex justify-between">
                  <span className="text-slate-400">Obtenido:</span>
                  <span className="text-emerald-300 font-black tabular-nums">{totalWon} 🪙</span>
                </div>
              </div>

              {ledger.length === 0 ? (
                <div className="text-[11px] text-slate-500 py-3 text-center border border-dashed border-slate-800 rounded-xl">
                  Realiza una apuesta para registrar tus ganancias y premios aquí.
                </div>
              ) : (
                <div className="space-y-1.5 max-h-28 overflow-y-auto pr-1">
                  {ledger.map((row) => (
                    <div
                      key={row.id}
                      className="flex items-center justify-between text-[11px] bg-slate-900/90 border border-slate-800 rounded-lg px-2.5 py-1"
                    >
                      <div className="truncate pr-2">
                        <span className="text-slate-400">-{row.wager}🪙</span>{' '}
                        <span className="text-white font-bold">{row.outcome}</span>
                      </div>
                      <span
                        className={`font-black shrink-0 tabular-nums ${
                          row.tone === 'vip'
                            ? 'text-amber-300'
                            : row.tone === 'win'
                            ? 'text-emerald-400'
                            : row.tone === 'info'
                            ? 'text-cyan-300'
                            : 'text-rose-400'
                        }`}
                      >
                        +{row.payout}🪙
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Exclusive Casino Vault Preview */}
            <div className="lg:col-span-7 bg-slate-950/85 border border-slate-800 rounded-2xl p-3.5">
              <h3 className="text-xs font-black text-amber-300 tracking-wider mb-2.5 flex items-center gap-1.5">
                <Crown className="w-3.5 h-3.5 text-amber-400" />
                {activeTab === 'SHOES'
                  ? 'ZAPATOS EXCLUSIVOS DEL CASINO (SOLO AQUÍ)'
                  : activeTab === 'SUITS'
                  ? 'TRAJES EXCLUSIVOS DEL CASINO (SOLO AQUÍ)'
                  : 'ARMAS EXCLUSIVAS DEL CASINO (SOLO AQUÍ)'}
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {activeTab === 'SHOES' &&
                  exclusiveShoes.map((s) => (
                    <div
                      key={s.id}
                      className={`p-2.5 rounded-xl border bg-slate-900/80 ${
                        s.unlocked ? 'border-emerald-400/70' : s.casinoTier === 'PREMIUM' ? 'border-amber-400/60' : 'border-fuchsia-500/50'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1.5 mb-1">
                        <span className="font-bold text-xs text-white leading-tight">{s.name}</span>
                        {s.unlocked ? <Check className="w-4 h-4 text-emerald-400 shrink-0" /> : <Lock className="w-3.5 h-3.5 text-amber-400 shrink-0" />}
                      </div>
                      <div className="text-[9px] font-bold text-amber-400 mb-1">
                        {s.casinoTier === 'PREMIUM' ? 'VIP PREMIUM' : 'CASINO NORMAL'}
                      </div>
                      <p className="text-[10px] text-slate-300 leading-snug">{s.perkDescription}</p>
                    </div>
                  ))}

                {activeTab === 'SUITS' &&
                  exclusiveSuits.map((s) => (
                    <div
                      key={s.id}
                      className={`p-2.5 rounded-xl border bg-slate-900/80 ${
                        s.unlocked ? 'border-emerald-400/70' : s.casinoTier === 'PREMIUM' ? 'border-amber-400/60' : 'border-rose-500/50'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1.5 mb-1">
                        <span className="font-bold text-xs text-white leading-tight">{s.name}</span>
                        {s.unlocked ? <Check className="w-4 h-4 text-emerald-400 shrink-0" /> : <Lock className="w-3.5 h-3.5 text-amber-400 shrink-0" />}
                      </div>
                      <div className="text-[9px] font-bold text-amber-400 mb-1">
                        {s.casinoTier === 'PREMIUM' ? 'VIP PREMIUM' : 'CASINO NORMAL'}
                      </div>
                      <p className="text-[10px] text-slate-300 leading-snug">{s.perkDescription}</p>
                    </div>
                  ))}

                {(activeTab === 'WEAPONS' || activeTab === 'MULTIPLIER') &&
                  exclusiveWeapons.map((w) => {
                    const owned = w.unlocked || unlockedWeapons.includes(w.id);
                    return (
                      <div
                        key={w.id}
                        className={`p-2.5 rounded-xl border bg-slate-900/80 ${
                          owned ? 'border-emerald-400/70' : w.casinoTier === 'PREMIUM' ? 'border-amber-400/60' : 'border-rose-500/50'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1.5 mb-1">
                          <span className="font-bold text-xs text-white leading-tight">{w.name}</span>
                          {owned ? <Check className="w-4 h-4 text-emerald-400 shrink-0" /> : <Lock className="w-3.5 h-3.5 text-amber-400 shrink-0" />}
                        </div>
                        <div className="text-[9px] font-bold text-amber-400 mb-1">
                          {w.casinoTier === 'PREMIUM' ? 'VIP PREMIUM' : 'CASINO NORMAL'}
                        </div>
                        <p className="text-[10px] text-slate-300 leading-snug">{w.description}</p>
                      </div>
                    );
                  })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
