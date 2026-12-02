/**
 * Local Operator Profile & Session Persistence
 * Stores Operator accounts, optional 4-digit PIN locks, and saved 3D Sector progression.
 */

import { DEFAULT_PLAYER_UPGRADES, DEFAULT_RC_UPGRADES } from './constants';
import { OperatorBadge, OperatorProfile } from './types';

export const PROFILES_STORAGE_KEY = 'vanguardia_operator_profiles_v1';
export const ACTIVE_PROFILE_STORAGE_KEY = 'vanguardia_active_profile_v1';

export const OPERATOR_BADGES: Record<
  OperatorBadge,
  { label: string; title: string; chipClass: string; borderClass: string; desc: string }
> = {
  APEX: {
    label: 'APEX',
    title: 'Comandante Apex',
    chipClass: 'bg-cyan-500/20 text-cyan-300 border-cyan-400/50',
    borderClass: 'border-cyan-400/60',
    desc: 'Líder táctico de vanguardia orbital',
  },
  STRIKER: {
    label: 'STRIKER',
    title: 'Asalto Striker',
    chipClass: 'bg-pink-500/20 text-pink-300 border-pink-400/50',
    borderClass: 'border-pink-400/60',
    desc: 'Especialista en fuego rápido y arena',
  },
  ENGINEER: {
    label: 'INGENIERO',
    title: 'Ingeniero Bio-Forja',
    chipClass: 'bg-emerald-500/20 text-emerald-300 border-emerald-400/50',
    borderClass: 'border-emerald-400/60',
    desc: 'Experto en escudos, núcleos y mejoras',
  },
  CYBER: {
    label: 'CYBER',
    title: 'Agente Cyber-Royale',
    chipClass: 'bg-amber-500/20 text-amber-300 border-amber-400/50',
    borderClass: 'border-amber-400/60',
    desc: 'Piloto de élite y maestro de apuestas',
  },
};

export function createOperatorProfile(
  name: string,
  badge: OperatorBadge = 'APEX',
  pin?: string
): OperatorProfile {
  const now = Date.now();
  const cleanName = name.trim().slice(0, 22) || 'Santiago';
  const cleanPin = pin && /^\d{4}$/.test(pin.trim()) ? pin.trim() : undefined;
  return {
    id: `op_${now}_${Math.random().toString(36).slice(2, 7)}`,
    name: cleanName,
    ...(cleanPin ? { pin: cleanPin } : {}),
    badge,
    createdAt: now,
    lastLoginAt: now,
    coins: 0,
    score: 0,
    pendingSector: 1,
    currentSuitId: 'civil',
    currentShoeId: 'standard_boots',
    currentWeapon: 'BLASTER',
    unlockedSuits: ['civil'],
    unlockedShoes: ['standard_boots'],
    unlockedWeapons: ['PISTOL', 'BLASTER'],
    upgrades: { ...DEFAULT_PLAYER_UPGRADES },
    soccerGoals: 0,
    basketPoints: 0,
    unlockedAchievements: [],
    enemiesDefeated: 0,
    minibossesDefeated: 0,
    bossesDefeated: 0,
    casinoWins: 0,
    unlockedDrones: ['SENTINEL_CYAN'],
    activeDroneId: 'SENTINEL_CYAN',
    droneLevel: 0,
    bestSurvivalWave: 0,
    bestSurvivalScore: 0,
    bossRushWins: 0,
    bestBossRushTimeSec: null,
    parriesCount: 0,
    ringsCircuitDone: 0,
    shootingGalleryBest: 0,
    maxKillStreak: 0,
    rcWins: 0,
    rcUpgrades: { ...DEFAULT_RC_UPGRADES },
    parkourChestsClaimed: 0,
    contractsProgress: {},
    contractsClaimed: [],
  };
}

export function loadOperatorProfiles(): { profiles: OperatorProfile[]; activeId: string } {
  try {
    const raw = localStorage.getItem(PROFILES_STORAGE_KEY);
    const savedActive = localStorage.getItem(ACTIVE_PROFILE_STORAGE_KEY) || '';
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        const sanitized: OperatorProfile[] = parsed
          .filter((item) => item && typeof item.id === 'string' && typeof item.name === 'string')
          .map((item) => ({
            ...createOperatorProfile(item.name, item.badge || 'APEX', item.pin),
            ...item,
            upgrades: { ...DEFAULT_PLAYER_UPGRADES, ...(item.upgrades || {}) },
            unlockedSuits: Array.isArray(item.unlockedSuits) && item.unlockedSuits.length > 0 ? item.unlockedSuits : ['civil'],
            unlockedShoes: Array.isArray(item.unlockedShoes) && item.unlockedShoes.length > 0 ? item.unlockedShoes : ['standard_boots'],
            unlockedWeapons:
              Array.isArray(item.unlockedWeapons) && item.unlockedWeapons.length > 0
                ? item.unlockedWeapons
                : ['PISTOL', 'BLASTER'],
            pendingSector: Math.max(1, Math.min(40, Number(item.pendingSector) || 1)),
            coins: Math.max(0, Number(item.coins) || 0),
            score: Math.max(0, Number(item.score) || 0),
            soccerGoals: Math.max(0, Number(item.soccerGoals) || 0),
            basketPoints: Math.max(0, Number(item.basketPoints) || 0),
            unlockedAchievements: Array.isArray(item.unlockedAchievements) ? item.unlockedAchievements : [],
            enemiesDefeated: Math.max(0, Number(item.enemiesDefeated) || 0),
            minibossesDefeated: Math.max(0, Number(item.minibossesDefeated) || 0),
            bossesDefeated: Math.max(0, Number(item.bossesDefeated) || 0),
            casinoWins: Math.max(0, Number(item.casinoWins) || 0),
            unlockedDrones:
              Array.isArray(item.unlockedDrones) && item.unlockedDrones.length > 0
                ? item.unlockedDrones
                : ['SENTINEL_CYAN'],
            activeDroneId: item.activeDroneId || 'SENTINEL_CYAN',
            droneLevel: Math.max(0, Math.min(5, Number(item.droneLevel) || 0)),
            bestSurvivalWave: Math.max(0, Number(item.bestSurvivalWave) || 0),
            bestSurvivalScore: Math.max(0, Number(item.bestSurvivalScore) || 0),
            bossRushWins: Math.max(0, Number(item.bossRushWins) || 0),
            bestBossRushTimeSec:
              typeof item.bestBossRushTimeSec === 'number' && item.bestBossRushTimeSec > 0
                ? item.bestBossRushTimeSec
                : null,
            parriesCount: Math.max(0, Number(item.parriesCount) || 0),
            ringsCircuitDone: Math.max(0, Number(item.ringsCircuitDone) || 0),
            shootingGalleryBest: Math.max(0, Number(item.shootingGalleryBest) || 0),
            maxKillStreak: Math.max(0, Number(item.maxKillStreak) || 0),
            rcWins: Math.max(0, Number(item.rcWins) || 0),
            rcUpgrades: { ...DEFAULT_RC_UPGRADES, ...(item.rcUpgrades || {}) },
            parkourChestsClaimed: Math.max(0, Number(item.parkourChestsClaimed) || 0),
            contractsProgress: item.contractsProgress && typeof item.contractsProgress === 'object' ? item.contractsProgress : {},
            contractsClaimed: Array.isArray(item.contractsClaimed) ? item.contractsClaimed : [],
          }));

        if (sanitized.length > 0) {
          const activeExists = sanitized.some((p) => p.id === savedActive);
          return {
            profiles: sanitized,
            activeId: activeExists ? savedActive : sanitized[0].id,
          };
        }
      }
    }
  } catch {
    // Ignore corrupted storage and seed clean default operator profile
  }

  const fallback = createOperatorProfile('Santiago', 'APEX');
  return { profiles: [fallback], activeId: fallback.id };
}

export function saveOperatorProfiles(profiles: OperatorProfile[], activeId: string): void {
  try {
    localStorage.setItem(PROFILES_STORAGE_KEY, JSON.stringify(profiles));
    localStorage.setItem(ACTIVE_PROFILE_STORAGE_KEY, activeId);
  } catch {
    // Ignore storage quota errors
  }
}
