/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef, useState } from 'react';
import { GameEngine } from './game/GameEngine';
import {
  ControlAction,
  ControlBindings,
  GameState,
  HubInteractableId,
  HubNearbyTarget,
  HubSportsState,
  PlayerStats,
  WeaponType,
} from './game/types';
import { INITIAL_SUITS, SECTOR_LEVELS, WEAPONS } from './game/constants';
import { loadControlBindings } from './game/controls';
import { soundManager } from './audio/soundManager';
import { TitleScreen } from './components/TitleScreen';
import { HUD } from './components/HUD';
import { HubOverlay } from './components/HubOverlay';
import { HubDialogNpcId, NpcDialogModal } from './components/NpcDialogModal';
import { ShopModal } from './components/ShopModal';
import { PauseModal } from './components/PauseModal';
import { ControlsModal } from './components/ControlsModal';
import { GameOverModal } from './components/GameOverModal';
import { VictoryModal } from './components/VictoryModal';

export default function App() {
  const mountRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<GameEngine | null>(null);
  const shopReturnStateRef = useRef<GameState>('PLAYING');
  const wasPlayingBeforeControlsRef = useRef<boolean>(false);

  const [gameState, setGameState] = useState<GameState>('TITLE');
  const [stats, setStats] = useState<PlayerStats>({
    playerName: 'Ing. Apex',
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
    invincibleTimer: 0,
    shootCooldown: 0,
  });
  const [bossData, setBossData] = useState<{ hp: number; maxHp: number; name: string } | undefined>();
  const [sector, setSector] = useState(1);
  const [pendingSector, setPendingSector] = useState(1);
  const [nearbyHubTarget, setNearbyHubTarget] = useState<HubNearbyTarget | null>(null);
  const [hubSports, setHubSports] = useState<HubSportsState>({
    soccerGoals: 0,
    basketPoints: 0,
    nearbyBall: null,
  });
  const [shopInitialTab, setShopInitialTab] = useState<'SUITS' | 'WEAPONS' | 'SHOES'>('SUITS');
  const [activeNpcDialog, setActiveNpcDialog] = useState<HubDialogNpcId | null>(null);
  const [, setNpcBuffTick] = useState(0);
  const [controlBindings, setControlBindings] = useState<ControlBindings>(() => loadControlBindings());
  const [isControlsOpen, setIsControlsOpen] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [toast, setToast] = useState<{ text: string; type: string } | null>(null);
  const toastTimeoutRef = useRef<number | null>(null);

  const showToast = (text: string, type: 'info' | 'warn' | 'success' = 'info') => {
    if (toastTimeoutRef.current) clearTimeout(toastTimeoutRef.current);
    setToast({ text, type });
    toastTimeoutRef.current = window.setTimeout(() => {
      setToast(null);
    }, 2400);
  };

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
          engineRef.current?.setHubDialogOpen(false);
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
      onOpenShopTab: (tab) => {
        setShopInitialTab(tab);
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

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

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

  const handleStartGame = () => {
    engineRef.current?.setPlayerName(stats.playerName);
    engineRef.current?.startGame();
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

  const handleLaunchMissionFromHub = () => {
    setActiveNpcDialog(null);
    engineRef.current?.setHubDialogOpen(false);
    engineRef.current?.launchMissionFromHub();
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
  };

  const handleUnlockSuit = (suitId: string) => {
    engineRef.current?.unlockSuit(suitId);
  };

  const handleEquipShoe = (shoeId: string) => {
    engineRef.current?.applyShoe(shoeId);
  };

  const handleUnlockShoe = (shoeId: string) => {
    engineRef.current?.unlockShoe(shoeId);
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
  };

  const handleUnlockWeapon = (weaponId: WeaponType) => {
    engineRef.current?.unlockWeapon(weaponId);
  };

  const handlePause = () => {
    engineRef.current?.setState('PAUSED');
  };

  const handleResume = () => {
    engineRef.current?.setState('PLAYING');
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

  const handleOpenControls = () => {
    if (gameState === 'PLAYING') {
      wasPlayingBeforeControlsRef.current = true;
      engineRef.current?.setState('PAUSED');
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
      engineRef.current?.setState('PLAYING');
    }
  };

  const handleSaveControlBindings = (next: ControlBindings) => {
    setControlBindings(next);
    engineRef.current?.setControlBindings(next);
  };

  const canClaimActiveBuff = activeNpcDialog
    ? !!engineRef.current?.canClaimNpcBuff(activeNpcDialog)
    : false;

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#020408] text-white select-none">
      {/* 3D WebGL Canvas Container */}
      <div ref={mountRef} className="absolute inset-0 w-full h-full z-0" />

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
          activeSuit={titleActiveSuit}
          currentWeapon={titleActiveWeapon}
          controls={controlBindings}
          isControlsOpen={isControlsOpen}
          onChangePlayerName={handleChangePlayerName}
          onSelectShowcase={(key) => engineRef.current?.setTitleShowcase(key)}
          onStart={handleStartGame}
          onOpenShop={handleOpenShop}
          onOpenControls={handleOpenControls}
        />
      )}

      {/* Playable 3D Base / Hub Map HUD */}
      {gameState === 'HUB_MAP' && (
        <HubOverlay
          stats={stats}
          controls={controlBindings}
          pendingSector={pendingSector}
          nextSectorConfig={hubNextSectorConfig}
          nearbyTarget={nearbyHubTarget}
          sportsState={hubSports}
          isMuted={isMuted}
          onToggleMute={handleToggleMute}
          onOpenShop={handleOpenShop}
          onOpenShoeShop={handleOpenShoeShop}
          onOpenControls={handleOpenControls}
          onResetBalls={handleResetBalls}
          onLaunchMission={handleLaunchMissionFromHub}
          onInteractTarget={handleHubInteractTarget}
          onVirtualAction={handleVirtualAction}
        />
      )}

      {/* Interactive 3D NPC Dialogue Modal */}
      {gameState === 'HUB_MAP' && activeNpcDialog && (
        <NpcDialogModal
          npcId={activeNpcDialog}
          stats={stats}
          nextSectorConfig={hubNextSectorConfig}
          canClaimBuff={canClaimActiveBuff}
          onClaimBuff={handleClaimNpcBuff}
          onOpenShop={handleOpenShop}
          onOpenShoeShop={handleOpenShoeShop}
          onResetBalls={handleResetBalls}
          onLaunchMission={handleLaunchMissionFromHub}
          onClose={handleCloseNpcDialog}
        />
      )}

      {/* Main In-Game HUD (Visible during combat & pause) */}
      {(gameState === 'PLAYING' || gameState === 'PAUSED') && (
        <HUD
          stats={stats}
          controls={controlBindings}
          bossData={bossData}
          sector={sector}
          sectorTitle={currentSectorConfig.title}
          isMuted={isMuted}
          onToggleMute={handleToggleMute}
          onOpenShop={handleOpenShop}
          onOpenControls={handleOpenControls}
          onPause={handlePause}
          onCycleWeapon={handleCycleWeapon}
          onVirtualAction={handleVirtualAction}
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
          onBuyBomb={handleBuyBomb}
          onBuyRepair={handleBuyRepair}
          onBuyShieldRecharge={handleBuyShieldRecharge}
          onBuyShieldOvercharge={handleBuyShieldOvercharge}
          onClose={handleCloseShop}
        />
      )}

      {/* Pause Modal */}
      {gameState === 'PAUSED' && !isControlsOpen && (
        <PauseModal
          controls={controlBindings}
          onResume={handleResume}
          onRestartSector={handleRestartSector}
          onOpenShop={handleOpenShop}
          onOpenControls={handleOpenControls}
          isMuted={isMuted}
          onToggleMute={handleToggleMute}
        />
      )}

      {/* Customizable Controls Modal */}
      {isControlsOpen && (
        <ControlsModal
          bindings={controlBindings}
          onSaveBindings={handleSaveControlBindings}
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
          onRetrySector={handleRestartSector}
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
          onPlayAgain={handleRestartAll}
          onOpenShop={handleOpenShop}
        />
      )}
    </div>
  );
}
