/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Award, Sparkles, Zap } from 'lucide-react';
import { GameEngine } from './game/GameEngine';
import {
  ActiveCombatObjective,
  BossHudSnapshot,
  ControlAction,
  ControlBindings,
  CyberAchievementDef,
  CyberAchievementId,
  DroneSkinId,
  GameSaveSlot,
  GameState,
  HubInteractableId,
  HubNearbyTarget,
  HubSportsState,
  HubTransitionEvent,
  OperatorBadge,
  OperatorProfile,
  PlayerStats,
  PlayerUpgradeKey,
  RcRaceState,
  RcUpgradeKey,
  SaveSlotIndex,
  StoryChapterState,
  TacticalRadarSnapshot,
  TouchControlsSettings,
  VanguardContractId,
  WeaponType,
} from './game/types';
import { CYBER_ACHIEVEMENTS, CyberAchievementProgressCtx } from './game/achievements';
import {
  BOSS_RUSH_ROSTER,
  DEFAULT_PLAYER_UPGRADES,
  DEFAULT_RC_UPGRADES,
  INITIAL_SUITS,
  SECTOR_LEVELS,
  VANGUARD_CONTRACTS,
  WEAPONS,
} from './game/constants';
import {
  createOperatorProfile,
  loadOperatorProfiles,
  saveOperatorProfiles,
} from './game/profiles';
import { deleteSaveSlot, loadSaveSlots, writeSaveSlot } from './game/saves';
import {
  isTouchControlsVisible,
  loadControlBindings,
  loadTouchControlsSettings,
  saveTouchControlsSettings,
} from './game/controls';
import { soundManager } from './audio/soundManager';
import { TitleScreen } from './components/TitleScreen';
import { IntroCinematicModal } from './components/IntroCinematicModal';
import { StoryModeOverlay } from './components/StoryModeOverlay';
import { StoryArchiveModal } from './components/StoryArchiveModal';
import { HUD } from './components/HUD';
import { HubOverlay } from './components/HubOverlay';
import { HubDialogNpcId, NpcDialogModal } from './components/NpcDialogModal';
import { ShopModal } from './components/ShopModal';
import { CasinoModal } from './components/CasinoModal';
import { UpgradesModal } from './components/UpgradesModal';
import { RcGarageModal } from './components/RcGarageModal';
import { AchievementsModal } from './components/AchievementsModal';
import { ContractsModal } from './components/ContractsModal';
import { PortalModeModal } from './components/PortalModeModal';
import { PauseModal } from './components/PauseModal';
import { ControlsModal } from './components/ControlsModal';
import { GameOverModal } from './components/GameOverModal';
import { VictoryModal } from './components/VictoryModal';

export default function App() {
  const mountRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<GameEngine | null>(null);
  const radarRef = useRef<TacticalRadarSnapshot | null>(null);
  const shopReturnStateRef = useRef<GameState>('PLAYING');
  const wasPlayingBeforeControlsRef = useRef<boolean>(false);
  const wasPlayingBeforeUpgradesRef = useRef<boolean>(false);

  const [gameState, setGameState] = useState<GameState>('TITLE');
  const [stats, setStats] = useState<PlayerStats>({
    playerName: 'Santiago',
    x: -12,
    y: 2,
    z: 0,
    vx: 0,
    vy: 0,
    vz: 0,
    speed: 7.2,
    jumpPower: 11.8,
    grounded: false,
    canDoubleJump: true,
    isCrouching: false,
    hp: 100,
    maxHp: 100,
    shield: 50,
    maxShield: 50,
    facing: 1,
    facingX: 1,
    facingZ: 0,
    bombsCount: 3,
    maxBombs: 3,
    coins: 0,
    score: 0,
    coinCombo: 1,
    comboTimer: 0,
    jumpsRemaining: 2,
    maxJumps: 2,
    currentSuitId: 'civil',
    currentShoeId: 'standard_boots',
    currentWeapon: 'BLASTER',
    unlockedWeapons: ['PISTOL', 'BLASTER'],
    upgrades: { ...DEFAULT_PLAYER_UPGRADES },
    dashCooldown: 0,
    dashMaxCooldown: 1.4,
    invincibleTimer: 0,
    shootCooldown: 0,
    apexCharge: 0,
    apexActiveTimer: 0,
    combatMode: 'SECTOR',
    bossRushIndex: 0,
    bossRushTotal: BOSS_RUSH_ROSTER.length,
    survivalWave: 0,
    hoverbikeMounted: false,
    hoverbikeTurbo: false,
    hoverbikeSpeed: 0,
    activeDroneId: 'SENTINEL_CYAN',
    unlockedDrones: ['SENTINEL_CYAN'],
    droneLevel: 0,
    killStreak: 0,
    rcUpgrades: { ...DEFAULT_RC_UPGRADES },
  });
  const [bossData, setBossData] = useState<BossHudSnapshot | undefined>();
  const [sector, setSector] = useState(1);
  const [pendingSector, setPendingSector] = useState(1);
  const [nearbyHubTarget, setNearbyHubTarget] = useState<HubNearbyTarget | null>(null);
  const [hubSports, setHubSports] = useState<HubSportsState>({
    soccerGoals: 0,
    soccerSaves: 0,
    basketPoints: 0,
    nearbyBall: null,
    activeMode: 'NONE',
    phase: 'AIM_HEIGHT',
    heightGauge: 0.5,
    powerGauge: 0.5,
    lockedHeight: 0.5,
    lockedPower: 0.5,
    aimOffset: 0,
    basketZoneLabel: 'TIRO LIBRE (2 PTS)',
    basketIsThree: false,
    lastResultText: null,
    lastResultSuccess: null,
    isTournament: false,
    wager: 0,
    tournamentShotsTaken: 0,
    tournamentShotsMax: 5,
    tournamentScore: 0,
    tournamentTimeLeft: 0,
  });
  const [shopInitialTab, setShopInitialTab] = useState<'SUITS' | 'WEAPONS' | 'SHOES' | 'DRONES'>('SUITS');
  const [activeNpcDialog, setActiveNpcDialog] = useState<HubDialogNpcId | null>(null);
  const [isCasinoOpen, setIsCasinoOpen] = useState(false);
  const [isUpgradesOpen, setIsUpgradesOpen] = useState(false);
  const [isRcGarageOpen, setIsRcGarageOpen] = useState(false);
  const [isPortalModalOpen, setIsPortalModalOpen] = useState(false);
  const [isStoryArchiveOpen, setIsStoryArchiveOpen] = useState(false);
  const [rcRaceState, setRcRaceState] = useState<RcRaceState | null>(null);
  const [, setNpcBuffTick] = useState(0);
  const [controlBindings, setControlBindings] = useState<ControlBindings>(() => loadControlBindings());
  const [touchSettings, setTouchSettings] = useState<TouchControlsSettings>(() => loadTouchControlsSettings());
  const [isControlsOpen, setIsControlsOpen] = useState(false);
  const [profileStore, setProfileStore] = useState<{
    profiles: OperatorProfile[];
    activeId: string;
  }>(() => {
    const loaded = loadOperatorProfiles();
    saveOperatorProfiles(loaded.profiles, loaded.activeId);
    return loaded;
  });
  const profileStoreRef = useRef(profileStore);
  profileStoreRef.current = profileStore;
  const suppressAutoSaveRef = useRef(false);

  const [isMuted, setIsMuted] = useState(false);
  const [saveSlots, setSaveSlots] = useState<GameSaveSlot[]>(() => loadSaveSlots());
  const [showIntroModal, setShowIntroModal] = useState(false);
  const [hasSeenIntro, setHasSeenIntro] = useState(false);
  const [storyState, setStoryState] = useState<StoryChapterState | null>(null);
  const [combatObjective, setCombatObjective] = useState<ActiveCombatObjective | null>(null);
  const [unlockedAchievements, setUnlockedAchievements] = useState<CyberAchievementId[]>([]);
  const [achievementCtx, setAchievementCtx] = useState<CyberAchievementProgressCtx>({
    score: 0,
    pendingSector: 1,
    enemiesDefeated: 0,
    minibossesDefeated: 0,
    bossesDefeated: 0,
    soccerGoals: 0,
    basketPoints: 0,
    casinoWins: 0,
    upgrades: { ...DEFAULT_PLAYER_UPGRADES },
    storyUnlocked: false,
    storyCompleted: false,
  });
  const [isAchievementsOpen, setIsAchievementsOpen] = useState(false);
  const [isContractsOpen, setIsContractsOpen] = useState(false);
  const [achievementBanner, setAchievementBanner] = useState<CyberAchievementDef | null>(null);
  const achievementBannerTimerRef = useRef<number | null>(null);
  const [transitionEvt, setTransitionEvt] = useState<HubTransitionEvent | null>(null);
  const transitionTimerRef = useRef<number | null>(null);
  const [toast, setToast] = useState<{ text: string; type: string } | null>(null);
  const toastTimeoutRef = useRef<number | null>(null);

  const showToast = (text: string, type: 'info' | 'warn' | 'success' = 'info') => {
    if (toastTimeoutRef.current) clearTimeout(toastTimeoutRef.current);
    setToast({ text, type });
    toastTimeoutRef.current = window.setTimeout(() => {
      setToast(null);
    }, 2400);
  };

  const syncActiveProfileFromEngine = useCallback(() => {
    if (suppressAutoSaveRef.current || !engineRef.current) return;
    const progress = engineRef.current.getProfileProgressUpdate();
    setProfileStore((prev) => {
      const nextProfiles = prev.profiles.map((p) =>
        p.id === prev.activeId ? { ...p, ...progress } : p
      );
      saveOperatorProfiles(nextProfiles, prev.activeId);
      return { profiles: nextProfiles, activeId: prev.activeId };
    });
  }, []);

  useEffect(() => {
    if (!mountRef.current) return;

    const engine = new GameEngine(mountRef.current, {
      onStatsUpdate: (newStats, currentBoss, currentSector, nextPendingSector) => {
        setStats(newStats);
        setBossData(currentBoss);
        if (currentSector) setSector(currentSector);
        if (typeof nextPendingSector === 'number') setPendingSector(nextPendingSector);
      },
      onStateChange: (newState, nextPendingSector) => {
        if (newState !== 'HUB_MAP') {
          setActiveNpcDialog(null);
          setIsCasinoOpen(false);
          setIsRcGarageOpen(false);
          setIsPortalModalOpen(false);
          setIsStoryArchiveOpen(false);
          if (newState !== 'PAUSED' && newState !== 'TITLE') {
            setIsUpgradesOpen(false);
            setIsAchievementsOpen(false);
            setIsContractsOpen(false);
            engineRef.current?.setHubDialogOpen(false);
          }
        }
        if (typeof nextPendingSector === 'number') setPendingSector(nextPendingSector);
        setGameState((prev) => {
          if (newState === 'SHOP' && prev !== 'SHOP') {
            shopReturnStateRef.current = prev;
          }
          return newState;
        });
      },
      onMessage: (msg, type) => {
        showToast(msg, type);
      },
      onHubTargetChange: (target) => {
        setNearbyHubTarget(target);
      },
      onHubSportsUpdate: (sports) => {
        setHubSports(sports);
      },
      onRcRaceUpdate: (rc) => {
        setRcRaceState(rc);
      },
      onOpenShopTab: (tab) => {
        setShopInitialTab(tab);
      },
      onOpenCasino: () => {
        setActiveNpcDialog(null);
        setIsUpgradesOpen(false);
        setIsRcGarageOpen(false);
        setIsContractsOpen(false);
        setIsPortalModalOpen(false);
        setIsStoryArchiveOpen(false);
        engineRef.current?.setHubDialogOpen(true);
        setIsCasinoOpen(true);
      },
      onOpenUpgrades: () => {
        setActiveNpcDialog(null);
        setIsCasinoOpen(false);
        setIsRcGarageOpen(false);
        setIsAchievementsOpen(false);
        setIsContractsOpen(false);
        setIsPortalModalOpen(false);
        setIsStoryArchiveOpen(false);
        engineRef.current?.setHubDialogOpen(true);
        setIsUpgradesOpen(true);
      },
      onOpenRcGarage: () => {
        setActiveNpcDialog(null);
        setIsCasinoOpen(false);
        setIsUpgradesOpen(false);
        setIsAchievementsOpen(false);
        setIsContractsOpen(false);
        setIsPortalModalOpen(false);
        setIsStoryArchiveOpen(false);
        engineRef.current?.setHubDialogOpen(true);
        setIsRcGarageOpen(true);
      },
      onOpenPortalModal: () => {
        setActiveNpcDialog(null);
        setIsCasinoOpen(false);
        setIsUpgradesOpen(false);
        setIsAchievementsOpen(false);
        setIsContractsOpen(false);
        setIsStoryArchiveOpen(false);
        engineRef.current?.setHubDialogOpen(true);
        setIsPortalModalOpen(true);
      },
      onOpenStoryArchive: () => {
        setActiveNpcDialog(null);
        setIsCasinoOpen(false);
        setIsUpgradesOpen(false);
        setIsAchievementsOpen(false);
        setIsContractsOpen(false);
        setIsPortalModalOpen(false);
        engineRef.current?.setHubDialogOpen(true);
        setIsStoryArchiveOpen(true);
      },
      onOpenAchievements: () => {
        setActiveNpcDialog(null);
        setIsCasinoOpen(false);
        setIsUpgradesOpen(false);
        setIsContractsOpen(false);
        setIsPortalModalOpen(false);
        setIsStoryArchiveOpen(false);
        if (engineRef.current) {
          setAchievementCtx(engineRef.current.getAchievementProgressCtx());
          setUnlockedAchievements(Array.from(engineRef.current.unlockedAchievements));
        }
        engineRef.current?.setHubDialogOpen(true);
        setIsAchievementsOpen(true);
      },
      onAchievementsUpdate: (unlocked, newlyUnlocked, ctx) => {
        setUnlockedAchievements(unlocked);
        if (ctx) {
          setAchievementCtx(ctx);
        }
        if (newlyUnlocked) {
          if (achievementBannerTimerRef.current) {
            clearTimeout(achievementBannerTimerRef.current);
          }
          setAchievementBanner(newlyUnlocked);
          achievementBannerTimerRef.current = window.setTimeout(() => {
            setAchievementBanner(null);
          }, 4200);
        }
      },
      onStoryUpdate: (nextStory) => {
        setStoryState(nextStory);
      },
      onStoryCompleted: () => {
        syncActiveProfileFromEngine();
      },
      onCombatObjectiveUpdate: (obj) => {
        setCombatObjective(obj);
      },
      onTransitionEffect: (evt) => {
        if (transitionTimerRef.current) {
          clearTimeout(transitionTimerRef.current);
          transitionTimerRef.current = null;
        }
        setTransitionEvt(evt);
        if (evt) {
          transitionTimerRef.current = window.setTimeout(() => {
            setTransitionEvt(null);
          }, evt.durationMs);
        }
      },
      onRadarUpdate: (snap) => {
        radarRef.current = snap;
      },
      onHubInteract: (id) => {
        if (
          id === 'NPC_COMMANDER' ||
          id === 'NPC_MEDIC' ||
          id === 'NPC_COACH' ||
          id === 'NPC_DJ' ||
          id === 'NPC_MECHANIC'
        ) {
          engineRef.current?.setHubDialogOpen(true);
          setActiveNpcDialog(id);
        }
      },
    });

    engineRef.current = engine;

    const initialStore = profileStoreRef.current;
    const initialActive =
      initialStore.profiles.find((p) => p.id === initialStore.activeId) || initialStore.profiles[0];
    if (initialActive) {
      suppressAutoSaveRef.current = true;
      engine.applyProfileSnapshot(initialActive);
      window.setTimeout(() => {
        suppressAutoSaveRef.current = false;
      }, 60);
    }

    return () => {
      if (transitionTimerRef.current) {
        clearTimeout(transitionTimerRef.current);
      }
      engine.dispose();
      engineRef.current = null;
    };
  }, [syncActiveProfileFromEngine]);

  const progressFingerprint = `${profileStore.activeId}|${stats.playerName}|${stats.coins}|${stats.score}|${pendingSector}|${stats.currentSuitId}|${stats.currentShoeId}|${stats.currentWeapon}|${stats.unlockedWeapons.join(',')}|${Object.values(stats.upgrades).join(',')}|${JSON.stringify(stats.rcUpgrades || DEFAULT_RC_UPGRADES)}|${hubSports.soccerGoals}|${hubSports.basketPoints}|${unlockedAchievements.join(',')}|${stats.activeDroneId}|${stats.droneLevel}|${stats.unlockedDrones.join(',')}|${stats.combatMode}|${stats.survivalWave}|${stats.bossRushIndex}|${stats.parriesCount || 0}|${stats.stuntRingsCleared || 0}|${stats.shootingGalleryScore || 0}|${stats.rcWins || 0}|${stats.parkourChestsClaimed || 0}`;

  useEffect(() => {
    if (suppressAutoSaveRef.current || !engineRef.current) return;
    syncActiveProfileFromEngine();
  }, [progressFingerprint, syncActiveProfileFromEngine]);

  const activeProfile =
    profileStore.profiles.find((p) => p.id === profileStore.activeId) || profileStore.profiles[0];

  const currentSectorConfig =
    SECTOR_LEVELS.find((l) => l.sector === sector) || SECTOR_LEVELS[0];
  const hubNextSectorConfig =
    SECTOR_LEVELS.find((l) => l.sector === pendingSector) || SECTOR_LEVELS[0];
  const titleActiveSuit =
    (engineRef.current?.suits || INITIAL_SUITS).find((s) => s.id === stats.currentSuitId) ||
    INITIAL_SUITS[0];
  const titleActiveWeapon = WEAPONS[stats.currentWeapon] || WEAPONS.BLASTER;

  const handleChangePlayerName = (name: string) => {
    setStats((prev) => ({ ...prev, playerName: name }));
    engineRef.current?.setPlayerName(name);
  };

  const handleSelectProfile = (profileId: string) => {
    const engine = engineRef.current;
    const currentSnapshot = engine ? engine.getProfileProgressUpdate() : null;
    const prev = profileStoreRef.current;

    const updatedList = prev.profiles.map((p) =>
      p.id === prev.activeId && currentSnapshot ? { ...p, ...currentSnapshot } : p
    );
    const found = updatedList.find((p) => p.id === profileId);
    if (!found) return;

    const stamped: OperatorProfile = { ...found, lastLoginAt: Date.now() };
    const finalProfiles = updatedList.map((p) => (p.id === profileId ? stamped : p));

    suppressAutoSaveRef.current = true;
    saveOperatorProfiles(finalProfiles, stamped.id);
    setProfileStore({ profiles: finalProfiles, activeId: stamped.id });

    if (engine) {
      engine.applyProfileSnapshot(stamped);
    }
    showToast(`Sesión iniciada: ${stamped.name}`, 'success');
    window.setTimeout(() => {
      suppressAutoSaveRef.current = false;
    }, 60);
  };

  const handleCreateProfile = (name: string, badge: OperatorBadge, pin?: string) => {
    const engine = engineRef.current;
    const currentSnapshot = engine ? engine.getProfileProgressUpdate() : null;
    const prev = profileStoreRef.current;
    const created = createOperatorProfile(name, badge, pin);

    const savedPrev = prev.profiles.map((p) =>
      p.id === prev.activeId && currentSnapshot ? { ...p, ...currentSnapshot } : p
    );
    const nextProfiles = [created, ...savedPrev];

    suppressAutoSaveRef.current = true;
    saveOperatorProfiles(nextProfiles, created.id);
    setProfileStore({ profiles: nextProfiles, activeId: created.id });

    if (engine) {
      engine.applyProfileSnapshot(created);
    }
    showToast(`Perfil creado: ${created.name}`, 'success');
    window.setTimeout(() => {
      suppressAutoSaveRef.current = false;
    }, 60);
  };

  const handleDeleteProfile = (profileId: string) => {
    const prev = profileStoreRef.current;
    if (prev.profiles.length <= 1) {
      showToast('Debe existir al menos un perfil activo', 'warn');
      return;
    }

    const engine = engineRef.current;
    const wasActive = prev.activeId === profileId;
    const remaining = prev.profiles.filter((p) => p.id !== profileId);
    if (remaining.length === 0) return;

    const nextActive = (wasActive ? remaining[0] : remaining.find((p) => p.id === prev.activeId)) || remaining[0];

    suppressAutoSaveRef.current = true;
    saveOperatorProfiles(remaining, nextActive.id);
    setProfileStore({ profiles: remaining, activeId: nextActive.id });

    if (wasActive && engine) {
      engine.applyProfileSnapshot(nextActive);
    }
    showToast('Perfil eliminado', 'info');
    window.setTimeout(() => {
      suppressAutoSaveRef.current = false;
    }, 60);
  };

  const handleStartGame = () => {
    engineRef.current?.setPlayerName(stats.playerName);
    if (!hasSeenIntro && pendingSector === 1 && stats.score === 0) {
      setHasSeenIntro(true);
      setShowIntroModal(true);
      return;
    }
    engineRef.current?.startGame();
  };

  const handleFinishIntro = () => {
    setHasSeenIntro(true);
    setShowIntroModal(false);
    engineRef.current?.setPlayerName(stats.playerName);
    engineRef.current?.startGame();
  };

  const handleSaveToSlot = (slot: SaveSlotIndex) => {
    const engine = engineRef.current;
    if (!engine) return;
    const snapshot = engine.exportSaveSnapshot(slot, activeProfile.id, activeProfile.badge || 'APEX');
    const updated = writeSaveSlot(slot, snapshot);
    setSaveSlots(updated);
    showToast(`Partida guardada en Ranura ${slot}`, 'success');
  };

  const handleLoadSaveSlot = (slot: SaveSlotIndex) => {
    const found = saveSlots.find((s) => s.slot === slot);
    if (!found || found.isEmpty || !engineRef.current) {
      showToast(`La Ranura ${slot} está vacía`, 'warn');
      return;
    }
    setActiveNpcDialog(null);
    setIsCasinoOpen(false);
    setIsUpgradesOpen(false);
    setIsRcGarageOpen(false);
    setIsAchievementsOpen(false);
    setIsContractsOpen(false);
    setIsPortalModalOpen(false);
    setIsStoryArchiveOpen(false);
    setIsControlsOpen(false);
    engineRef.current.setHubDialogOpen(false);
    engineRef.current.setControlsModalOpen(false);
    engineRef.current.loadSaveSnapshot(found);
    syncActiveProfileFromEngine();
  };

  const handleDeleteSaveSlot = (slot: SaveSlotIndex) => {
    const updated = deleteSaveSlot(slot);
    setSaveSlots(updated);
    showToast(`Ranura ${slot} eliminada`, 'info');
  };

  const handleStartStoryMode = (chapter?: number) => {
    if (!engineRef.current) return;
    if (!engineRef.current.storyUnlocked && !activeProfile.storyUnlocked) {
      showToast('Completa el Sector 40 para desbloquear el Modo Historia Final', 'warn');
      return;
    }
    setActiveNpcDialog(null);
    setIsCasinoOpen(false);
    setIsUpgradesOpen(false);
    setIsRcGarageOpen(false);
    setIsAchievementsOpen(false);
    setIsContractsOpen(false);
    setIsPortalModalOpen(false);
    setIsStoryArchiveOpen(false);
    engineRef.current.setHubDialogOpen(false);
    engineRef.current.startStoryMode(chapter || Math.max(1, engineRef.current.storyChapter || 1));
  };

  const handleReturnToTitle = () => {
    soundManager.stopNpcVoice();
    setActiveNpcDialog(null);
    setIsCasinoOpen(false);
    setIsUpgradesOpen(false);
    setIsRcGarageOpen(false);
    setIsAchievementsOpen(false);
    setIsContractsOpen(false);
    setIsPortalModalOpen(false);
    setIsStoryArchiveOpen(false);
    setIsControlsOpen(false);
    engineRef.current?.setHubDialogOpen(false);
    engineRef.current?.setControlsModalOpen(false);
    syncActiveProfileFromEngine();
    engineRef.current?.setState('TITLE');
  };

  const handleOpenShop = () => {
    setActiveNpcDialog(null);
    engineRef.current?.setHubDialogOpen(false);
    setShopInitialTab('SUITS');
    if (gameState !== 'SHOP') {
      shopReturnStateRef.current = gameState;
    }
    engineRef.current?.setState('SHOP');
  };

  const handleOpenShoeShop = () => {
    setActiveNpcDialog(null);
    engineRef.current?.setHubDialogOpen(false);
    setShopInitialTab('SHOES');
    if (gameState !== 'SHOP') {
      shopReturnStateRef.current = gameState;
    }
    engineRef.current?.setState('SHOP');
  };

  const handleCloseShop = () => {
    const target = shopReturnStateRef.current === 'SHOP' ? 'PLAYING' : shopReturnStateRef.current;
    engineRef.current?.setState(target);
  };

  const handleCloseNpcDialog = () => {
    setActiveNpcDialog(null);
    engineRef.current?.setHubDialogOpen(false);
  };

  const handleClaimNpcBuff = () => {
    if (activeNpcDialog === 'NPC_COMMANDER') {
      engineRef.current?.claimCommanderShield();
    } else if (activeNpcDialog === 'NPC_MEDIC') {
      engineRef.current?.claimMedicHeal();
    } else if (activeNpcDialog === 'NPC_MECHANIC') {
      engineRef.current?.claimMechanicBomb();
    } else if (activeNpcDialog === 'NPC_DJ') {
      engineRef.current?.claimDjTip();
    } else if (activeNpcDialog === 'NPC_COACH') {
      engineRef.current?.claimCoachBoost();
    }
    setNpcBuffTick((n) => n + 1);
  };

  const handleResetBalls = () => {
    engineRef.current?.resetHubBalls(true);
  };

  const handleOpenCasino = () => {
    setActiveNpcDialog(null);
    setIsUpgradesOpen(false);
    engineRef.current?.setHubDialogOpen(true);
    setIsCasinoOpen(true);
  };

  const handleCloseCasino = () => {
    setIsCasinoOpen(false);
    engineRef.current?.setHubDialogOpen(false);
  };

  const handleOpenUpgrades = () => {
    setActiveNpcDialog(null);
    setIsCasinoOpen(false);
    setIsAchievementsOpen(false);
    let effectiveState = gameState;
    if (gameState === 'SHOP') {
      effectiveState = shopReturnStateRef.current === 'SHOP' ? 'HUB_MAP' : shopReturnStateRef.current;
      engineRef.current?.setState(effectiveState);
    }
    if (effectiveState === 'PLAYING' || effectiveState === 'STORY_MODE') {
      wasPlayingBeforeUpgradesRef.current = true;
      engineRef.current?.pauseGame();
    } else {
      wasPlayingBeforeUpgradesRef.current = false;
    }
    engineRef.current?.setHubDialogOpen(true);
    setIsUpgradesOpen(true);
  };

  const handleCloseUpgrades = () => {
    setIsUpgradesOpen(false);
    engineRef.current?.setHubDialogOpen(false);
    if (wasPlayingBeforeUpgradesRef.current) {
      wasPlayingBeforeUpgradesRef.current = false;
      engineRef.current?.resumeFromPause();
    }
  };

  const handleOpenAchievements = () => {
    setActiveNpcDialog(null);
    setIsCasinoOpen(false);
    setIsUpgradesOpen(false);
    setIsContractsOpen(false);
    if (engineRef.current) {
      setAchievementCtx(engineRef.current.getAchievementProgressCtx());
      setUnlockedAchievements(Array.from(engineRef.current.unlockedAchievements));
    }
    engineRef.current?.setHubDialogOpen(true);
    setIsAchievementsOpen(true);
  };

  const handleCloseAchievements = () => {
    setIsAchievementsOpen(false);
    engineRef.current?.setHubDialogOpen(false);
  };

  const handleOpenContracts = () => {
    setActiveNpcDialog(null);
    setIsCasinoOpen(false);
    setIsUpgradesOpen(false);
    setIsAchievementsOpen(false);
    setIsPortalModalOpen(false);
    engineRef.current?.setHubDialogOpen(true);
    setIsContractsOpen(true);
  };

  const handleCloseContracts = () => {
    setIsContractsOpen(false);
    engineRef.current?.setHubDialogOpen(false);
  };

  const handleClaimContract = (id: VanguardContractId) => {
    engineRef.current?.claimVanguardContract(id);
    syncActiveProfileFromEngine();
  };

  const handleCycleBgm = () => {
    engineRef.current?.cycleBgmTrack();
  };

  const handleTriggerEmote = () => {
    engineRef.current?.triggerPlazaEmote();
  };

  const handleUpgradeStat = (key: PlayerUpgradeKey) => {
    engineRef.current?.upgradeCharacterStat(key);
  };

  const handleOpenRcGarage = () => {
    setActiveNpcDialog(null);
    setIsCasinoOpen(false);
    setIsUpgradesOpen(false);
    setIsAchievementsOpen(false);
    setIsContractsOpen(false);
    setIsPortalModalOpen(false);
    setIsStoryArchiveOpen(false);
    if (rcRaceState?.active) {
      engineRef.current?.exitRcRace();
    }
    engineRef.current?.setHubDialogOpen(true);
    setIsRcGarageOpen(true);
  };

  const handleCloseRcGarage = () => {
    setIsRcGarageOpen(false);
    engineRef.current?.setHubDialogOpen(false);
  };

  const handleUpgradeRcPart = (key: RcUpgradeKey) => {
    engineRef.current?.upgradeRcPart(key);
    syncActiveProfileFromEngine();
  };

  const handleLaunchMissionFromHub = () => {
    setActiveNpcDialog(null);
    setIsCasinoOpen(false);
    setIsUpgradesOpen(false);
    setIsRcGarageOpen(false);
    setIsAchievementsOpen(false);
    setIsContractsOpen(false);
    setIsPortalModalOpen(false);
    engineRef.current?.setHubDialogOpen(false);
    engineRef.current?.launchMissionFromHub();
  };

  const handleStartBossRush = () => {
    setIsPortalModalOpen(false);
    engineRef.current?.setHubDialogOpen(false);
    engineRef.current?.startBossRush();
  };

  const handleStartSurvival = () => {
    setIsPortalModalOpen(false);
    engineRef.current?.setHubDialogOpen(false);
    engineRef.current?.startSurvivalArena();
  };

  const handleHubInteractTarget = (id: HubInteractableId) => {
    engineRef.current?.triggerHubInteract(id);
  };

  const handleToggleMute = () => {
    const muted = soundManager.toggleMute();
    setIsMuted(muted);
    showToast(muted ? 'Sonido silenciado' : 'Sonido activado', 'info');
  };

  const handleEquipSuit = (suitId: string) => {
    engineRef.current?.applySuit(suitId, false);
    syncActiveProfileFromEngine();
  };

  const handleUnlockSuit = (suitId: string) => {
    engineRef.current?.unlockSuit(suitId);
    syncActiveProfileFromEngine();
  };

  const handleEquipShoe = (shoeId: string) => {
    engineRef.current?.applyShoe(shoeId);
    syncActiveProfileFromEngine();
  };

  const handleUnlockShoe = (shoeId: string) => {
    engineRef.current?.unlockShoe(shoeId);
    syncActiveProfileFromEngine();
  };

  const handleEquipDrone = (droneId: DroneSkinId) => {
    engineRef.current?.equipDroneSkin(droneId);
    syncActiveProfileFromEngine();
  };

  const handleUnlockDrone = (droneId: DroneSkinId) => {
    engineRef.current?.unlockDroneSkin(droneId);
    syncActiveProfileFromEngine();
  };

  const handleUpgradeDrone = () => {
    engineRef.current?.upgradeCompanionDrone();
    syncActiveProfileFromEngine();
  };

  const handleBuyBomb = () => {
    engineRef.current?.purchaseBomb();
  };

  const handleBuyRepair = () => {
    engineRef.current?.purchaseNanoRepair();
  };

  const handleBuyShieldRecharge = () => {
    engineRef.current?.purchaseShieldRecharge();
  };

  const handleBuyShieldOvercharge = () => {
    engineRef.current?.purchaseShieldOvercharge();
  };

  const handleEquipWeapon = (weaponId: WeaponType) => {
    engineRef.current?.setWeapon(weaponId);
    syncActiveProfileFromEngine();
  };

  const handleUnlockWeapon = (weaponId: WeaponType) => {
    engineRef.current?.unlockWeapon(weaponId);
    syncActiveProfileFromEngine();
  };

  const handlePause = () => {
    engineRef.current?.pauseGame();
  };

  const handleResume = () => {
    engineRef.current?.resumeFromPause();
  };

  const handleRestartSector = () => {
    engineRef.current?.restartGame();
  };

  const handleRestartAll = () => {
    engineRef.current?.restartFromSector1();
  };

  const handleCycleWeapon = () => {
    engineRef.current?.cycleWeapon();
  };

  const handleVirtualAction = (action: ControlAction, pressed: boolean) => {
    engineRef.current?.setVirtualAction(action, pressed);
  };

  const handleVirtualMoveVector = useCallback((x: number, z: number) => {
    engineRef.current?.setVirtualMoveVector(x, z);
  }, []);

  const handleVirtualHoverbikeTurbo = useCallback((active: boolean) => {
    engineRef.current?.setVirtualHoverbikeTurbo(active);
  }, []);

  const handleOpenControls = () => {
    if (gameState === 'PLAYING' || gameState === 'STORY_MODE') {
      wasPlayingBeforeControlsRef.current = true;
      engineRef.current?.pauseGame();
    } else {
      wasPlayingBeforeControlsRef.current = false;
    }
    engineRef.current?.setControlsModalOpen(true);
    setIsControlsOpen(true);
  };

  const handleCloseControls = () => {
    setIsControlsOpen(false);
    engineRef.current?.setControlsModalOpen(false);
    if (wasPlayingBeforeControlsRef.current) {
      wasPlayingBeforeControlsRef.current = false;
      engineRef.current?.resumeFromPause();
    }
  };

  const handleSaveControlBindings = (next: ControlBindings) => {
    setControlBindings(next);
    engineRef.current?.setControlBindings(next);
  };

  const handleSaveTouchSettings = (next: TouchControlsSettings) => {
    setTouchSettings(next);
    saveTouchControlsSettings(next);
  };

  const handleQuickToggleTouch = () => {
    soundManager.playClick();
    const currentlyVisible = isTouchControlsVisible(touchSettings);
    const next: TouchControlsSettings = {
      ...touchSettings,
      mode: currentlyVisible ? 'OFF' : 'ON',
    };
    setTouchSettings(next);
    saveTouchControlsSettings(next);
    showToast(
      currentlyVisible ? 'Controles táctiles ocultados' : 'Controles táctiles iPad activados',
      'info'
    );
  };

  const canClaimActiveBuff = activeNpcDialog
    ? !!engineRef.current?.canClaimNpcBuff(activeNpcDialog)
    : false;
  const contractsSnapshot = engineRef.current?.getContractsSnapshot() || {
    progress: activeProfile.contractsProgress || {},
    claimed: activeProfile.contractsClaimed || [],
  };
  const claimableContractsCount = VANGUARD_CONTRACTS.filter(
    (c) => !contractsSnapshot.claimed.includes(c.id) && (contractsSnapshot.progress[c.id] || 0) >= c.target
  ).length;
  const prePauseState = engineRef.current?.getPrePauseState() || 'PLAYING';
  const storyUnlocked = !!(engineRef.current?.storyUnlocked || activeProfile.storyUnlocked);
  const pausedModeLabel =
    prePauseState === 'HUB_MAP'
      ? 'Plaza Orbital 3D'
      : prePauseState === 'STORY_MODE'
      ? `Modo Historia · Capítulo ${storyState?.chapter || 1}/${storyState?.totalChapters || 6}`
      : `Combate 3D · Sector ${sector < 10 ? `0${sector}` : sector}/40`;

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#020408] text-white select-none">
      {/* 3D WebGL Canvas Container */}
      <div ref={mountRef} className="absolute inset-0 w-full h-full z-0" />

      {/* 3D Lobby / Portal / Extraction Transition Overlay */}
      {transitionEvt && (
        <div className="absolute inset-0 z-40 pointer-events-none">
          {transitionEvt.phase === 'PORTAL_WARP' && (
            <div
              className="absolute inset-0"
              style={{
                background: `radial-gradient(circle at center, transparent 28%, ${transitionEvt.accentHex}38 78%, ${transitionEvt.accentHex}75 100%)`,
              }}
            />
          )}
          <div className="absolute top-24 left-1/2 -translate-x-1/2 px-4 w-full max-w-lg flex justify-center">
            <div
              className="flex items-center gap-3.5 px-5 py-3 rounded-2xl bg-slate-950/95 border-2 shadow-[0_0_32px_rgba(0,0,0,0.65)]"
              style={{
                borderColor: transitionEvt.accentHex,
                boxShadow: `0 0 32px ${transitionEvt.accentHex}40`,
              }}
            >
              <div
                className="w-10 h-10 rounded-xl border flex items-center justify-center shrink-0"
                style={{
                  borderColor: transitionEvt.accentHex,
                  backgroundColor: `${transitionEvt.accentHex}22`,
                }}
              >
                {transitionEvt.phase === 'PORTAL_WARP' ? (
                  <Zap className="w-5 h-5" style={{ color: transitionEvt.accentHex }} />
                ) : (
                  <Sparkles className="w-5 h-5" style={{ color: transitionEvt.accentHex }} />
                )}
              </div>
              <div className="min-w-0">
                <div
                  className="text-[10px] font-black tracking-[0.22em] uppercase"
                  style={{ color: transitionEvt.accentHex }}
                >
                  {transitionEvt.phase === 'PORTAL_WARP'
                    ? 'SALTO CUÁNTICO EN CURSO'
                    : transitionEvt.phase === 'MISSION_RETURN'
                    ? 'EXTRACCIÓN COMPLETADA'
                    : 'DESPLIEGUE ORBITAL'}
                </div>
                <div className="text-sm sm:text-base font-black text-white tracking-wide truncate">
                  {transitionEvt.title}
                </div>
                <div className="text-xs text-slate-300 truncate">{transitionEvt.subtitle}</div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Logros Cyber Unlock Banner */}
      {achievementBanner && (
        <div className="absolute top-4 left-1/2 -translate-x-1/2 z-50 pointer-events-none px-4 w-full max-w-md">
          <div
            className="flex items-center gap-3 px-4 py-3 rounded-2xl bg-slate-950/95 border-2 shadow-[0_0_28px_rgba(0,240,255,0.28)]"
            style={{ borderColor: achievementBanner.accentHex }}
          >
            <div
              className="w-10 h-10 rounded-xl border flex items-center justify-center shrink-0"
              style={{
                borderColor: achievementBanner.accentHex,
                backgroundColor: `${achievementBanner.accentHex}25`,
              }}
            >
              <Award className="w-5 h-5" style={{ color: achievementBanner.accentHex }} />
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-[10px] font-black tracking-widest uppercase" style={{ color: achievementBanner.accentHex }}>
                LOGRO CYBER DESBLOQUEADO · +{achievementBanner.rewardCoins} 🪙
              </div>
              <div className="text-sm font-black text-white truncate">{achievementBanner.title}</div>
              <div className="text-[11px] text-slate-300 truncate">Holograma 3D activado en la Plaza Orbital</div>
            </div>
          </div>
        </div>
      )}

      {/* Toast Notification */}
      {toast && (
        <div className="absolute top-16 left-1/2 -translate-x-1/2 z-50 pointer-events-none transition-all">
          <div
            className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-mono font-bold border shadow-lg ${
              toast.type === 'success'
                ? 'bg-emerald-950/95 border-emerald-400 text-emerald-200'
                : toast.type === 'warn'
                ? 'bg-red-950/95 border-red-500 text-red-200'
                : 'bg-cyan-950/95 border-cyan-400 text-cyan-200'
            }`}
          >
            {toast.text}
          </div>
        </div>
      )}

      {/* Title Screen */}
      {gameState === 'TITLE' && (
        <TitleScreen
          playerName={stats.playerName}
          activeProfile={activeProfile}
          profiles={profileStore.profiles}
          saveSlots={saveSlots}
          stats={stats}
          pendingSector={pendingSector}
          storyUnlocked={storyUnlocked}
          activeSuit={titleActiveSuit}
          currentWeapon={titleActiveWeapon}
          controls={controlBindings}
          isControlsOpen={isControlsOpen}
          isUpgradesOpen={isUpgradesOpen}
          isIntroOpen={showIntroModal}
          achievementsCount={unlockedAchievements.length}
          achievementsTotal={CYBER_ACHIEVEMENTS.length}
          onChangePlayerName={handleChangePlayerName}
          onSelectProfile={handleSelectProfile}
          onCreateProfile={handleCreateProfile}
          onDeleteProfile={handleDeleteProfile}
          onSaveToSlot={handleSaveToSlot}
          onLoadSaveSlot={handleLoadSaveSlot}
          onDeleteSaveSlot={handleDeleteSaveSlot}
          onOpenIntro={() => {
            setHasSeenIntro(true);
            setShowIntroModal(true);
          }}
          onStartStoryMode={() => handleStartStoryMode(1)}
          onSelectShowcase={(key) => engineRef.current?.setTitleShowcase(key)}
          onStart={handleStartGame}
          onOpenShop={handleOpenShop}
          onOpenUpgrades={handleOpenUpgrades}
          onOpenAchievements={handleOpenAchievements}
          onOpenControls={handleOpenControls}
        />
      )}

      {/* Voiced Lore Prologue Cinematic */}
      {showIntroModal && (
        <IntroCinematicModal
          playerName={stats.playerName}
          onFinish={handleFinishIntro}
          onClose={() => setShowIntroModal(false)}
        />
      )}

      {/* Playable 3D Base / Hub Map HUD */}
      {(gameState === 'HUB_MAP' || (gameState === 'PAUSED' && prePauseState === 'HUB_MAP')) && (
        <HubOverlay
          stats={stats}
          controls={controlBindings}
          touchSettings={touchSettings}
          pendingSector={pendingSector}
          nextSectorConfig={hubNextSectorConfig}
          nearbyTarget={nearbyHubTarget}
          sportsState={hubSports}
          rcRaceState={rcRaceState}
          radarRef={radarRef}
          isMuted={isMuted}
          achievementsCount={unlockedAchievements.length}
          achievementsTotal={CYBER_ACHIEVEMENTS.length}
          claimableContractsCount={claimableContractsCount}
          onToggleMute={handleToggleMute}
          onQuickToggleTouch={handleQuickToggleTouch}
          onPause={handlePause}
          onOpenShop={handleOpenShop}
          onOpenShoeShop={handleOpenShoeShop}
          onOpenCasino={handleOpenCasino}
          onOpenUpgrades={handleOpenUpgrades}
          onOpenAchievements={handleOpenAchievements}
          onOpenContracts={handleOpenContracts}
          onOpenStoryArchive={() => {
            setActiveNpcDialog(null);
            setIsCasinoOpen(false);
            setIsUpgradesOpen(false);
            setIsAchievementsOpen(false);
            setIsContractsOpen(false);
            setIsPortalModalOpen(false);
            engineRef.current?.setHubDialogOpen(true);
            setIsStoryArchiveOpen(true);
          }}
          onCycleBgm={handleCycleBgm}
          onTriggerEmote={handleTriggerEmote}
          onOpenControls={handleOpenControls}
          onTriggerDash={() => engineRef.current?.triggerDash()}
          onResetBalls={handleResetBalls}
          onLaunchMission={() => {
            engineRef.current?.setHubDialogOpen(true);
            setIsPortalModalOpen(true);
          }}
          onInteractTarget={handleHubInteractTarget}
          onVirtualAction={handleVirtualAction}
          onVirtualMoveVector={handleVirtualMoveVector}
          onVirtualHoverbikeTurbo={handleVirtualHoverbikeTurbo}
          onConfirmSportAction={() => engineRef.current?.confirmSportAction()}
          onSetSportAim={(offset) => engineRef.current?.setSportAimOffset(offset)}
          onExitSportMode={() => engineRef.current?.exitSportMode()}
          onStartSoccerTournament={(wager) => engineRef.current?.startSoccerTournament(wager)}
          onStartBasketTournament={(wager) => engineRef.current?.startBasketTournament(wager)}
          onDismountHoverbike={() => engineRef.current?.dismountHoverbike()}
          onStartRcRace={() => engineRef.current?.startRcRace()}
          onExitRcRace={() => engineRef.current?.exitRcRace()}
          onTriggerRcBoost={() => engineRef.current?.triggerRcBoost()}
          onOpenRcGarage={handleOpenRcGarage}
          onCycleWeather={() => engineRef.current?.cycleHubWeather(true)}
          onCycleWeapon={handleCycleWeapon}
          onReloadWeapon={() => engineRef.current?.triggerWeaponReload()}
        />
      )}

      {/* Interactive Mission Portal Mode Selector Modal */}
      {gameState === 'HUB_MAP' && isPortalModalOpen && (
        <PortalModeModal
          pendingSector={pendingSector}
          nextSectorConfig={hubNextSectorConfig}
          storyUnlocked={storyUnlocked}
          bossRushWins={engineRef.current?.bossRushWins ?? activeProfile.bossRushWins ?? 0}
          bestBossRushTimeSec={engineRef.current?.bestBossRushTimeSec ?? activeProfile.bestBossRushTimeSec ?? null}
          bestSurvivalWave={engineRef.current?.bestSurvivalWave ?? activeProfile.bestSurvivalWave ?? 0}
          bestSurvivalScore={engineRef.current?.bestSurvivalScore ?? activeProfile.bestSurvivalScore ?? 0}
          onLaunchSector={handleLaunchMissionFromHub}
          onStartBossRush={handleStartBossRush}
          onStartSurvival={handleStartSurvival}
          onStartStoryMode={() => handleStartStoryMode(1)}
          onOpenStoryArchive={() => {
            setIsPortalModalOpen(false);
            engineRef.current?.setHubDialogOpen(true);
            setIsStoryArchiveOpen(true);
          }}
          onClose={() => {
            setIsPortalModalOpen(false);
            engineRef.current?.setHubDialogOpen(false);
          }}
        />
      )}

      {/* Story Archive & Character Dossiers Modal */}
      {gameState === 'HUB_MAP' && (
        <StoryArchiveModal
          isOpen={isStoryArchiveOpen}
          storyUnlocked={storyUnlocked}
          storyChapter={engineRef.current?.storyChapter ?? activeProfile.storyChapter ?? 1}
          storyCompleted={!!(engineRef.current?.storyCompleted || activeProfile.storyCompleted)}
          onLaunchChapter={(ch) => handleStartStoryMode(ch)}
          onClose={() => {
            setIsStoryArchiveOpen(false);
            engineRef.current?.setHubDialogOpen(false);
          }}
        />
      )}

      {/* Interactive 3D NPC Dialogue Modal */}
      {gameState === 'HUB_MAP' && activeNpcDialog && (
        <NpcDialogModal
          npcId={activeNpcDialog}
          stats={stats}
          nextSectorConfig={hubNextSectorConfig}
          soccerGoals={hubSports.soccerGoals}
          basketPoints={hubSports.basketPoints}
          canClaimBuff={canClaimActiveBuff}
          onClaimBuff={handleClaimNpcBuff}
          onOpenShop={handleOpenShop}
          onOpenShoeShop={handleOpenShoeShop}
          onResetBalls={handleResetBalls}
          onLaunchMission={handleLaunchMissionFromHub}
          onClose={handleCloseNpcDialog}
        />
      )}

      {/* Cyber-Royale Casino Modal */}
      {gameState === 'HUB_MAP' && isCasinoOpen && engineRef.current && (
        <CasinoModal
          coins={stats.coins}
          score={stats.score}
          weapons={engineRef.current.weapons}
          unlockedWeapons={stats.unlockedWeapons}
          shoes={engineRef.current.shoes}
          suits={engineRef.current.suits}
          onPlaceBet={(cost) => engineRef.current?.placeCasinoBet(cost) ?? false}
          onResolveMultiplierWin={(bet, multiplier) =>
            engineRef.current?.resolveCasinoMultiplierWin(bet, multiplier) ?? 0
          }
          onResolveItemWin={(kind, itemId, paidCost) => {
            const res = engineRef.current?.resolveCasinoItemWin(kind, itemId, paidCost) ?? {
              status: 'ERROR' as const,
            };
            syncActiveProfileFromEngine();
            return res;
          }}
          onVipCashback={(amount) => engineRef.current?.grantCasinoVipCashback(amount)}
          onClose={handleCloseCasino}
        />
      )}

      {/* Main In-Game HUD (Visible during sector combat, Story Mode, & non-hub pause) */}
      {(gameState === 'PLAYING' ||
        gameState === 'STORY_MODE' ||
        (gameState === 'PAUSED' && prePauseState !== 'HUB_MAP')) && (
        <HUD
          stats={stats}
          controls={controlBindings}
          touchSettings={touchSettings}
          bossData={bossData}
          combatObjective={combatObjective}
          radarRef={radarRef}
          sector={gameState === 'STORY_MODE' || prePauseState === 'STORY_MODE' ? 40 : sector}
          sectorTitle={
            gameState === 'STORY_MODE' || prePauseState === 'STORY_MODE'
              ? storyState?.title || 'Modo Historia'
              : stats.combatMode === 'BOSS_RUSH'
              ? 'Modo Boss Rush'
              : stats.combatMode === 'SURVIVAL'
              ? 'Arena de Oleadas Infinitas'
              : currentSectorConfig.title
          }
          isMuted={isMuted}
          onToggleMute={handleToggleMute}
          onQuickToggleTouch={handleQuickToggleTouch}
          onOpenShop={handleOpenShop}
          onOpenUpgrades={handleOpenUpgrades}
          onOpenControls={handleOpenControls}
          onTriggerDash={() => engineRef.current?.triggerDash()}
          onTriggerApex={() => engineRef.current?.triggerApexUltimate()}
          onPause={handlePause}
          onCycleWeapon={handleCycleWeapon}
          onReloadWeapon={() => engineRef.current?.triggerWeaponReload()}
          onCycleBgm={handleCycleBgm}
          onVirtualAction={handleVirtualAction}
          onVirtualMoveVector={handleVirtualMoveVector}
        />
      )}

      {/* Playable 3D Story Mode Objective & Reality Epilogue Overlay */}
      {(gameState === 'STORY_MODE' || (gameState === 'PAUSED' && prePauseState === 'STORY_MODE')) &&
        storyState && (
          <StoryModeOverlay
            storyState={storyState}
            playerName={stats.playerName}
            score={stats.score}
            coins={stats.coins}
            onPause={handlePause}
            onReturnToHub={() => {
              engineRef.current?.enterHubMap(pendingSector, {
                fromMission: true,
                reasonLabel: 'Retorno desde Modo Historia',
              });
            }}
            onReplayStory={() => handleStartStoryMode(1)}
          />
        )}

      {/* Shop Modal */}
      {gameState === 'SHOP' && engineRef.current && (
        <ShopModal
          initialTab={shopInitialTab}
          suits={engineRef.current.suits}
          activeSuitId={stats.currentSuitId}
          shoes={engineRef.current.shoes}
          activeShoeId={stats.currentShoeId}
          weapons={engineRef.current.weapons}
          currentWeapon={stats.currentWeapon}
          unlockedWeapons={stats.unlockedWeapons}
          droneLevel={stats.droneLevel}
          activeDroneId={stats.activeDroneId}
          unlockedDrones={stats.unlockedDrones}
          coins={stats.coins}
          bombs={stats.bombsCount}
          maxBombs={stats.maxBombs}
          hp={stats.hp}
          maxHp={stats.maxHp}
          shield={stats.shield}
          maxShield={stats.maxShield}
          controls={controlBindings}
          onEquipSuit={handleEquipSuit}
          onUnlockSuit={handleUnlockSuit}
          onEquipShoe={handleEquipShoe}
          onUnlockShoe={handleUnlockShoe}
          onEquipWeapon={handleEquipWeapon}
          onUnlockWeapon={handleUnlockWeapon}
          onEquipDrone={handleEquipDrone}
          onUnlockDrone={handleUnlockDrone}
          onUpgradeDrone={handleUpgradeDrone}
          onBuyBomb={handleBuyBomb}
          onBuyRepair={handleBuyRepair}
          onBuyShieldRecharge={handleBuyShieldRecharge}
          onBuyShieldOvercharge={handleBuyShieldOvercharge}
          onOpenUpgrades={handleOpenUpgrades}
          onClose={handleCloseShop}
        />
      )}

      {/* Bio-Forge Character Upgrades Modal */}
      {isUpgradesOpen && (
        <UpgradesModal
          coins={stats.coins}
          stats={stats}
          upgrades={stats.upgrades}
          onUpgradeStat={handleUpgradeStat}
          onClose={handleCloseUpgrades}
        />
      )}

      {/* RC Car Garage & 3D Race Tuning Modal */}
      {gameState === 'HUB_MAP' && (
        <RcGarageModal
          isOpen={isRcGarageOpen}
          coins={stats.coins}
          rcUpgrades={stats.rcUpgrades || DEFAULT_RC_UPGRADES}
          rcWins={stats.rcWins || 0}
          onClose={handleCloseRcGarage}
          onUpgrade={handleUpgradeRcPart}
          onStartRace={() => {
            setIsRcGarageOpen(false);
            engineRef.current?.setHubDialogOpen(false);
            engineRef.current?.startRcRace();
          }}
        />
      )}

      {/* Logros Cyber Gallery Modal */}
      {isAchievementsOpen && (
        <AchievementsModal
          unlockedIds={unlockedAchievements}
          progressCtx={achievementCtx}
          onClose={handleCloseAchievements}
        />
      )}

      {/* Vanguard Contracts & Operator Rank Modal */}
      <ContractsModal
        isOpen={isContractsOpen}
        onClose={handleCloseContracts}
        score={stats.score}
        progress={contractsSnapshot.progress}
        claimed={contractsSnapshot.claimed}
        onClaimContract={handleClaimContract}
      />

      {/* Pause Modal with 3-Slot Save & Load */}
      {gameState === 'PAUSED' && !isControlsOpen && !isUpgradesOpen && !isAchievementsOpen && !isContractsOpen && !isStoryArchiveOpen && (
        <PauseModal
          pausedModeLabel={pausedModeLabel}
          saveSlots={saveSlots}
          controls={controlBindings}
          onResume={handleResume}
          onRestartSector={handleRestartSector}
          onSaveToSlot={handleSaveToSlot}
          onLoadFromSlot={handleLoadSaveSlot}
          onReturnToTitle={handleReturnToTitle}
          onOpenShop={handleOpenShop}
          onOpenUpgrades={handleOpenUpgrades}
          onOpenControls={handleOpenControls}
          isMuted={isMuted}
          onToggleMute={handleToggleMute}
        />
      )}

      {/* Customizable Controls Modal */}
      {isControlsOpen && (
        <ControlsModal
          bindings={controlBindings}
          touchSettings={touchSettings}
          onSaveBindings={handleSaveControlBindings}
          onSaveTouchSettings={handleSaveTouchSettings}
          onClose={handleCloseControls}
        />
      )}

      {/* Game Over Modal */}
      {gameState === 'GAMEOVER' && (
        <GameOverModal
          playerName={stats.playerName}
          score={stats.score}
          coins={stats.coins}
          sector={sector}
          combatMode={stats.combatMode}
          survivalWave={stats.survivalWave}
          onRetrySector={handleRestartSector}
          onReturnToHub={() => engineRef.current?.returnToHubFromCombat()}
          onRestartAll={handleRestartAll}
        />
      )}

      {/* Victory Modal */}
      {gameState === 'VICTORY' && (
        <VictoryModal
          playerName={stats.playerName}
          score={stats.score}
          coins={stats.coins}
          suitName={engineRef.current?.activeSuit.name || 'Ingeniero Apex'}
          combatMode={stats.combatMode}
          storyUnlocked={storyUnlocked}
          rankGrade={stats.lastRankGrade}
          rankBonus={stats.lastRankBonus}
          onStartStoryMode={() => handleStartStoryMode(1)}
          onReturnToHub={() => engineRef.current?.returnToHubFromCombat()}
          onPlayAgain={handleRestartAll}
          onOpenShop={handleOpenShop}
        />
      )}
    </div>
  );
}
