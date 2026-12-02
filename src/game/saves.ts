/**
 * 3-Slot Manual Save / Load Game Persistence
 * Stores up to 3 independent game snapshots (Plaza, Sector Combat, or Story Mode).
 */

import { DEFAULT_PLAYER_UPGRADES, DEFAULT_RC_UPGRADES } from './constants';
import { GameSaveSlot, SaveSlotIndex } from './types';

export const SAVE_SLOTS_STORAGE_KEY = 'vanguardia_save_slots_v1';

export function createEmptySaveSlot(slot: SaveSlotIndex): GameSaveSlot {
  return {
    slot,
    isEmpty: true,
    savedAt: 0,
    operatorId: '',
    operatorName: `Ranura ${slot}`,
    badge: 'APEX',
    modeState: 'HUB_MAP',
    locationLabel: 'Ranura Vacía',
    currentSector: 1,
    pendingSector: 1,
    coins: 0,
    score: 0,
    hp: 100,
    maxHp: 100,
    shield: 50,
    maxShield: 50,
    bombsCount: 3,
    currentSuitId: 'civil',
    currentShoeId: 'standard_boots',
    currentWeapon: 'BLASTER',
    unlockedSuits: ['civil'],
    unlockedShoes: ['standard_boots'],
    unlockedWeapons: ['PISTOL', 'BLASTER'],
    upgrades: { ...DEFAULT_PLAYER_UPGRADES },
    rcUpgrades: { ...DEFAULT_RC_UPGRADES },
    soccerGoals: 0,
    soccerSaves: 0,
    basketPoints: 0,
    storyUnlocked: false,
    storyChapter: 1,
    storyCompleted: false,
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
    parkourChestsClaimed: 0,
    contractsProgress: {},
    contractsClaimed: [],
  };
}

export function loadSaveSlots(): GameSaveSlot[] {
  const defaults: GameSaveSlot[] = [
    createEmptySaveSlot(1),
    createEmptySaveSlot(2),
    createEmptySaveSlot(3),
  ];
  try {
    const raw = localStorage.getItem(SAVE_SLOTS_STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return defaults;

    return ([1, 2, 3] as SaveSlotIndex[]).map((slotIdx) => {
      const found = parsed.find((x) => x && Number(x.slot) === slotIdx);
      if (!found || found.isEmpty) return createEmptySaveSlot(slotIdx);
      return {
        ...createEmptySaveSlot(slotIdx),
        ...found,
        slot: slotIdx,
        isEmpty: false,
        upgrades: { ...DEFAULT_PLAYER_UPGRADES, ...(found.upgrades || {}) },
        rcUpgrades: { ...DEFAULT_RC_UPGRADES, ...(found.rcUpgrades || {}) },
        unlockedSuits: Array.isArray(found.unlockedSuits) && found.unlockedSuits.length > 0 ? found.unlockedSuits : ['civil'],
        unlockedShoes: Array.isArray(found.unlockedShoes) && found.unlockedShoes.length > 0 ? found.unlockedShoes : ['standard_boots'],
        unlockedWeapons:
          Array.isArray(found.unlockedWeapons) && found.unlockedWeapons.length > 0
            ? found.unlockedWeapons
            : ['PISTOL', 'BLASTER'],
        currentSector: Math.max(1, Math.min(40, Number(found.currentSector) || 1)),
        pendingSector: Math.max(1, Math.min(40, Number(found.pendingSector) || 1)),
        storyChapter: Math.max(1, Math.min(6, Number(found.storyChapter) || 1)),
        unlockedAchievements: Array.isArray(found.unlockedAchievements) ? found.unlockedAchievements : [],
        enemiesDefeated: Math.max(0, Number(found.enemiesDefeated) || 0),
        minibossesDefeated: Math.max(0, Number(found.minibossesDefeated) || 0),
        bossesDefeated: Math.max(0, Number(found.bossesDefeated) || 0),
        casinoWins: Math.max(0, Number(found.casinoWins) || 0),
        unlockedDrones:
          Array.isArray(found.unlockedDrones) && found.unlockedDrones.length > 0
            ? found.unlockedDrones
            : ['SENTINEL_CYAN'],
        activeDroneId: found.activeDroneId || 'SENTINEL_CYAN',
        droneLevel: Math.max(0, Math.min(5, Number(found.droneLevel) || 0)),
        bestSurvivalWave: Math.max(0, Number(found.bestSurvivalWave) || 0),
        bestSurvivalScore: Math.max(0, Number(found.bestSurvivalScore) || 0),
        bossRushWins: Math.max(0, Number(found.bossRushWins) || 0),
        bestBossRushTimeSec:
          typeof found.bestBossRushTimeSec === 'number' && found.bestBossRushTimeSec > 0
            ? found.bestBossRushTimeSec
            : null,
        parriesCount: Math.max(0, Number(found.parriesCount) || 0),
        ringsCircuitDone: Math.max(0, Number(found.ringsCircuitDone) || 0),
        shootingGalleryBest: Math.max(0, Number(found.shootingGalleryBest) || 0),
        maxKillStreak: Math.max(0, Number(found.maxKillStreak) || 0),
        rcWins: Math.max(0, Number(found.rcWins) || 0),
        parkourChestsClaimed: Math.max(0, Number(found.parkourChestsClaimed) || 0),
        contractsProgress: found.contractsProgress && typeof found.contractsProgress === 'object' ? found.contractsProgress : {},
        contractsClaimed: Array.isArray(found.contractsClaimed) ? found.contractsClaimed : [],
      };
    });
  } catch {
    return defaults;
  }
}

export function persistSaveSlots(slots: GameSaveSlot[]): void {
  try {
    localStorage.setItem(SAVE_SLOTS_STORAGE_KEY, JSON.stringify(slots));
  } catch {
    // ignore storage quota failures
  }
}

export function writeSaveSlot(slotIdx: SaveSlotIndex, data: GameSaveSlot): GameSaveSlot[] {
  const current = loadSaveSlots();
  const next = current.map((s) => (s.slot === slotIdx ? { ...data, slot: slotIdx, isEmpty: false, savedAt: Date.now() } : s));
  persistSaveSlots(next);
  return next;
}

export function deleteSaveSlot(slotIdx: SaveSlotIndex): GameSaveSlot[] {
  const current = loadSaveSlots();
  const next = current.map((s) => (s.slot === slotIdx ? createEmptySaveSlot(slotIdx) : s));
  persistSaveSlots(next);
  return next;
}
