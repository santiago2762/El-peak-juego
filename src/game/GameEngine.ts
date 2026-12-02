/**
 * Vanguardia Cyber: Protocolo Apex - 3D Cyber Edition Game Engine
 * Three.js 60fps simulation, PBR lighting, realistic ballistic weapons,
 * ejected brass shell casings, tiered magnetic currency, character upgrades & tactical dash.
 */

import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { soundManager } from '../audio/soundManager';
import {
  ARENA_MUTATORS,
  BOSS_RUSH_ROSTER,
  COMPANION_DRONES,
  DEFAULT_PLAYER_UPGRADES,
  DEFAULT_RC_UPGRADES,
  DRONE_UPGRADE_COSTS,
  getSectorMutator,
  INITIAL_SHOES,
  INITIAL_SUITS,
  PLAYER_UPGRADE_CONFIGS,
  RC_UPGRADE_CONFIGS,
  SECTOR_LEVELS,
  VANGUARD_CONTRACTS,
  WEAPONS,
} from './constants';
import { loadControlBindings, saveControlBindings } from './controls';
import {
  buildHubMapScene,
  buildTitleLobbyScene,
  CharacterRig,
  createAchievementHologramVisual,
  createAllyTurretMesh,
  createArenaNodeMesh,
  createArenaPerimeterMesh,
  createArenaTeleporterMesh,
  createBiomeSkyMonumentMesh,
  createBombMesh,
  createBossMesh,
  createCoinMesh,
  createCombatPowerupMesh,
  createCompanionDroneMesh,
  createCoverBlockMesh,
  createCyberDroneMesh,
  createCyberSkyline,
  createCyberSkullMesh,
  createDamageNumberSprite,
  createExplosiveBarrelMesh,
  createHealingZoneMesh,
  createHealthPackMesh,
  createJumpPadMesh,
  createLaserGateMesh,
  createPlatformMesh,
  createPlayerMesh,
  createProjectileMesh,
  createRcCarMesh,
  createShellCasingMesh,
  createShieldPackMesh,
  createSpeedPadMesh,
  createSupplyCrateMesh,
  createTerminalMesh,
  createWeaponMesh,
  HubMapBuildResult,
  TitleLobbyBuildResult,
} from './meshFactory';
import {
  CYBER_ACHIEVEMENTS,
  CyberAchievementProgressCtx,
  isAchievementMet,
} from './achievements';
import { getActLore, STORY_CHAPTERS } from './story';
import {
  ActiveCombatObjective,
  AllyTurretEntity,
  ArenaMutatorId,
  ArenaNodeEntity,
  ArenaTeleporterData,
  BgmTrackId,
  BombEntity,
  BossHudSnapshot,
  CoinEntity,
  CombatMode,
  CombatPowerupEntity,
  CombatPowerupKind,
  CompanionDroneInfo,
  ControlAction,
  ControlBindings,
  CoverBlockData,
  CyberAchievementDef,
  CyberAchievementId,
  DroneSkinId,
  EnemyData,
  ExplosiveBarrelData,
  GameSaveSlot,
  GameState,
  HealingZoneData,
  HealthPackEntity,
  HubInteractableId,
  HubNearbyTarget,
  HubSportsState,
  HubTransitionEvent,
  HubWeatherType,
  JumpPadData,
  LaserGateData,
  LevelConfig,
  OperatorBadge,
  OperatorProfile,
  PlatformData,
  PlayerStats,
  PlayerUpgradeKey,
  PlayerUpgrades,
  Projectile,
  RcRaceRacerStatus,
  RcRaceState,
  RcUpgradeKey,
  RcUpgrades,
  SaveSlotIndex,
  ShellCasing,
  ShieldPackEntity,
  ShoeInfo,
  SpeedPadData,
  StoryChapterState,
  SuitInfo,
  SupplyCrateData,
  TacticalRadarSnapshot,
  VanguardContractId,
  WeaponInfo,
  WeaponType,
} from './types';

const _hubRayMouse = new THREE.Vector2();
const _hubRaycaster = new THREE.Raycaster();
const _tempVec3One = new THREE.Vector3(1, 1, 1);
const _tetherStart = new THREE.Vector3();
const _tetherEnd = new THREE.Vector3();
const _tetherDir = new THREE.Vector3();
const _tetherUp = new THREE.Vector3(0, 1, 0);
const _sparkUnitGeo = new THREE.ConeGeometry(0.055, 0.30, 5);
const _heatUnitGeo = new THREE.SphereGeometry(0.088, 6, 5);
const _ventUnitGeo = new THREE.OctahedronGeometry(0.115, 0);
const _heatBaseColor = new THREE.Color();
const _heatEmissiveGlow = new THREE.Color(0xff5a1f);
const _particleAxis = new THREE.Vector3(0, 1, 0);
const _particleDir = new THREE.Vector3();
const _camLookSmooth = new THREE.Vector3();

export interface GameEngineCallbacks {
  onStatsUpdate: (
    stats: PlayerStats,
    bossData?: BossHudSnapshot,
    sector?: number,
    pendingSector?: number
  ) => void;
  onStateChange: (state: GameState, pendingSector?: number) => void;
  onMessage: (msg: string, type?: 'info' | 'warn' | 'success') => void;
  onHubTargetChange?: (target: HubNearbyTarget | null) => void;
  onHubInteract?: (id: HubInteractableId) => void;
  onHubSportsUpdate?: (sports: HubSportsState) => void;
  onOpenShopTab?: (tab: 'SUITS' | 'WEAPONS' | 'SHOES' | 'DRONES') => void;
  onOpenCasino?: () => void;
  onOpenUpgrades?: () => void;
  onOpenRcGarage?: () => void;
  onOpenAchievements?: () => void;
  onOpenPortalModal?: () => void;
  onOpenStoryArchive?: () => void;
  onRcRaceUpdate?: (state: RcRaceState) => void;
  onAchievementsUpdate?: (
    unlocked: CyberAchievementId[],
    newlyUnlocked?: CyberAchievementDef,
    ctx?: CyberAchievementProgressCtx
  ) => void;
  onStoryUpdate?: (story: StoryChapterState) => void;
  onStoryCompleted?: (summary: { coins: number; score: number }) => void;
  onCombatObjectiveUpdate?: (obj: ActiveCombatObjective | null) => void;
  onTransitionEffect?: (evt: HubTransitionEvent | null) => void;
  onRadarUpdate?: (snap: TacticalRadarSnapshot) => void;
}

export class GameEngine {
  private container: HTMLElement;
  private callbacks: GameEngineCallbacks;

  // Three.js Core
  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  private renderer!: THREE.WebGLRenderer;
  private isSoftwareGl: boolean = false;
  private clock: THREE.Clock = new THREE.Clock();
  private frameId: number = 0;
  private isRunning: boolean = false;

  // Lighting
  private keyLight!: THREE.DirectionalLight;
  private rimLight!: THREE.DirectionalLight;
  private hemiLight!: THREE.HemisphereLight;

  // Game State
  public state: GameState = 'TITLE';
  private preShopState: GameState = 'PLAYING';
  private prePauseState: 'PLAYING' | 'HUB_MAP' | 'STORY_MODE' = 'PLAYING';
  public currentSector: number = 1;
  public suits: SuitInfo[] = JSON.parse(JSON.stringify(INITIAL_SUITS));
  public activeSuit: SuitInfo = this.suits[0];
  public shoes: ShoeInfo[] = JSON.parse(JSON.stringify(INITIAL_SHOES));
  public activeShoe: ShoeInfo = this.shoes[0];
  public weapons: Record<WeaponType, WeaponInfo> = JSON.parse(JSON.stringify(WEAPONS));

  // Player Entity
  public playerMesh!: THREE.Group;
  public player: PlayerStats = {
    playerName: 'Santiago',
    x: -14,
    y: 0.2,
    z: 0,
    vx: 0,
    vy: 0,
    vz: 0,
    speed: 7.4,
    jumpPower: 11.8,
    grounded: false,
    isCrouching: false,
    canDoubleJump: true,
    jumpsRemaining: 2,
    maxJumps: 2,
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
    currentSuitId: 'civil',
    currentShoeId: 'standard_boots',
    currentWeapon: 'BLASTER',
    unlockedWeapons: ['PISTOL', 'BLASTER'],
    upgrades: { ...DEFAULT_PLAYER_UPGRADES },
    rcUpgrades: { ...DEFAULT_RC_UPGRADES },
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
    lastRankGrade: undefined,
    lastRankBonus: undefined,
    activeMutator: 'NONE',
    overdriveTimer: 0,
    magnetSurgeTimer: 0,
    invulnPrismTimer: 0,
    parriesCount: 0,
    stuntRingsCleared: 0,
    stuntRingsTotal: 10,
    shootingGalleryScore: 0,
    bgmTrack: soundManager.getBgmTrack(),
    rcRaceActive: false,
    rcWins: 0,
    cafeSpeedTimer: 0,
    parkourChestsClaimed: 0,
    hubWeather: 'ACID_RAIN',
    hubWeatherTimeLeft: 28,
    ammo: 20,
    maxAmmo: 20,
    reloading: false,
    reloadProgress: 0,
    weaponHeat: 0,
  };

  // Level Entities
  private currentLevelConfig!: LevelConfig;
  private platforms: Array<{ mesh: THREE.Group; data: PlatformData }> = [];
  private laserGates: Array<{ mesh: THREE.Group; data: LaserGateData }> = [];
  private coverBlocks: CoverBlockData[] = [];
  private coverMeshes: THREE.Group[] = [];
  private barrels: ExplosiveBarrelData[] = [];
  private jumpPads: JumpPadData[] = [];
  private enemies: EnemyData[] = [];
  private coins: CoinEntity[] = [];
  private healthPacks: HealthPackEntity[] = [];
  private shieldPacks: ShieldPackEntity[] = [];
  private projectiles: Projectile[] = [];
  private shellCasings: ShellCasing[] = [];
  private bombs: BombEntity[] = [];
  private terminalMesh: THREE.Group | null = null;
  private skylineMesh: THREE.Group | null = null;
  private arenaPerimeterMesh: THREE.Group | null = null;
  private arenaNodes: ArenaNodeEntity[] = [];
  private arenaTeleporters: ArenaTeleporterData[] = [];
  private healingZones: HealingZoneData[] = [];
  private supplyCrates: SupplyCrateData[] = [];
  private speedPads: SpeedPadData[] = [];
  private biomeMonumentMesh: THREE.Group | null = null;
  private arenaTpCooldown: number = 0;
  private arenaHealMsgCd: number = 0;
  private arenaWaveCurrent: number = 1;
  private arenaMaxWaves: number = 1;
  private arenaReinforcementsSpawned: boolean = false;
  private arenaPortalUnlocked: boolean = true;
  private lastObjectiveKey: string = '';
  private lastSafeX: number = -14;
  private lastSafeY: number = 0.2;
  private lastSafeZ: number = 0;
  private jumpPadCooldown: number = 0;

  // 3D Base / Hub Map State & Playable Sports Courts
  private hubData: HubMapBuildResult | null = null;
  public pendingSector: number = 1;
  private lastNearbyId: HubInteractableId | null = null;
  private hubCommanderBuffUsed: boolean = false;
  private hubMedicHealUsed: boolean = false;
  private hubMechanicBuffUsed: boolean = false;
  private hubDjBuffUsed: boolean = false;
  private hubCoachBuffUsed: boolean = false;
  private isHubDialogOpen: boolean = false;
  public rcWins: number = 0;
  public parkourChestsClaimed: number = 0;
  private parkourChestCooldown: number = 0;
  private hubTpCooldown: number = 0;
  private wishingCooldown: number = 0;
  private danceStepCount: number = 0;
  private explorerVisited: Set<string> = new Set();
  private cafeSpeedTimer: number = 0;

  // Playable 3D RC Car Race State (Mega-Plaza East Grand Prix Spline Track vs 3 AI Bots)
  private rcRace = {
    active: false,
    phase: 'COUNTDOWN' as 'COUNTDOWN' | 'RACING' | 'FINISHED',
    countdown: 3.0,
    lastCountdownInt: 4,
    maxLaps: 3,
    raceTime: 0,
    lapStartTime: 0,
    bestLapTime: null as number | null,
    playerX: 0,
    playerY: 0.07,
    playerZ: 0,
    playerHeading: 0,
    playerSpeed: 0,
    playerLatVel: 0,
    playerSteerVisual: 0,
    playerRoll: 0,
    playerPitch: 0,
    playerSPrev: 0.99,
    playerUnwrappedS: -0.01,
    obstacleHitCd: 0,
    playerLap: 1,
    playerFinished: false,
    playerFinishTime: null as number | null,
    boostCharge: 100,
    boostActiveTimer: 0,
    lastResultText: null as string | null,
    lastRewardCoins: 0,
    bots: [] as Array<{
      id: string;
      name: string;
      colorHex: string;
      baseSpeed: number;
      laneOffset: number;
      s: number;
      lap: number;
      finished: boolean;
      finishTime: number | null;
      wobblePhase: number;
      roll: number;
      steerVisual: number;
    }>,
  };

  private soccerBallState = { x: -21.0, y: 0.38, z: 22.0, vx: 0, vy: 0, vz: 0, resetTimer: 0 };
  private basketBallState = { x: 21.5, y: 0.34, z: 22.0, vx: 0, vy: 0, vz: 0, resetTimer: 0, prevY: 0.34, scoredCooldown: 0 };
  private soccerGoals: number = 0;
  private soccerSaves: number = 0;
  private basketPoints: number = 0;
  private lastNearbyBall: 'SOCCER' | 'BASKET' | null = null;

  // Story Mode (Post-40 Missions Escape to Reality) & 3D Entry Animation Timers
  public storyUnlocked: boolean = false;
  public storyCompleted: boolean = false;
  public storyChapter: number = 1;
  private storyMidTriggered: boolean = false;
  private storyNodes: Array<{ x: number; y: number; z: number; collected: boolean; mesh: THREE.Group; isBeacon?: boolean }> = [];
  private storyPortalActive: boolean = false;
  private titleIntroTimer: number = 0;
  private hubEntryTimer: number = 0;
  private hubEntryMode: 'INITIAL' | 'RETURN' = 'INITIAL';
  private hubEntryLandSparked: boolean = false;
  private missionEntryTimer: number = 0;
  private portalLaunchTimer: number = 0;
  private portalLaunchDuration: number = 0.98;
  private portalLaunchKind: 'SECTOR' | 'BOSS_RUSH' | 'SURVIVAL' | 'STORY' | null = null;
  private portalLaunchChapter: number = 1;

  // Interactive 3D Sports Shootout State (Penalties vs Goalkeeper & Uncontested Basketball)
  private activeSportMode: 'NONE' | 'SOCCER_PENALTY' | 'BASKET_SHOOTOUT' = 'NONE';
  private sportPhase: 'AIM_HEIGHT' | 'AIM_POWER' | 'IN_FLIGHT' | 'RESULT' = 'AIM_HEIGHT';
  private sportHeightGauge: number = 0.5;
  private sportHeightDir: number = 1;
  private sportPowerGauge: number = 0.5;
  private sportPowerDir: number = 1;
  private sportLockedHeight: number = 0.5;
  private sportLockedPower: number = 0.5;
  private sportAimOffset: number = 0;
  private keeperDiveSide: -1 | 0 | 1 = 0;
  private keeperDiveTargetY: number = 0.72;
  private keeperDiveSpreadZ: number = 1.65;
  private keeperDiveTimer: number = 0;
  private basketSpotIdx: number = 0;
  private sportResultText: string = '';
  private sportResultSuccess: boolean = false;
  private sportResultTimer: number = 0;
  private sportFlightTimeout: number = 0;
  private sportBallHandled: boolean = false;
  private keeperAnimState: 'IDLE_READY' | 'PENALTY_STANCE' | 'DIVING' | 'CELEBRATE_SAVE' | 'DEJECTED_GOAL' = 'IDLE_READY';
  private keeperAnimTimer: number = 0;
  private sportIsTournament: boolean = false;
  private sportWager: number = 0;
  private sportShotsTaken: number = 0;
  private sportShotsMax: number = 5;
  private sportTournamentScore: number = 0;
  private sportTournamentTimeLeft: number = 0;

  // 3D Title Lobby Hangar Showcase State
  private titleLobbyData: TitleLobbyBuildResult | null = null;
  private titleShowcaseKey: string = 'HERO';
  private titleShowcaseMesh: THREE.Group | null = null;

  // Permanent Character & RC Upgrades & Tactical Dash State
  public upgrades: PlayerUpgrades = { ...DEFAULT_PLAYER_UPGRADES };
  public rcUpgrades: RcUpgrades = { ...DEFAULT_RC_UPGRADES };
  private shieldOverchargeBonus: number = 0;
  private dashActiveTimer: number = 0;

  // Logros Cyber Milestone & Hologram State
  public unlockedAchievements: Set<CyberAchievementId> = new Set();
  public enemiesDefeated: number = 0;
  public minibossesDefeated: number = 0;
  public bossesDefeated: number = 0;
  public casinoWins: number = 0;

  // Companion 3D Drone, Boss Rush / Survival Arcade, Hoverbike & Visceral Combat State
  private companionDroneMesh: THREE.Group | null = null;
  private dronePos = new THREE.Vector3(-15.5, 2.2, 1.2);
  private droneShootCooldown: number = 0;
  private damageSprites: Array<{ sprite: THREE.Sprite; vy: number; life: number; maxLife: number }> = [];
  private damageTexCache = new Map<string, THREE.CanvasTexture>();
  private slowMoTimer: number = 0;
  private bossRushTimerSec: number = 0;
  private bossRushSpawnDelay: number = 0;
  private survivalWaveClearDelay: number = 0;
  public bestSurvivalWave: number = 0;
  public bestSurvivalScore: number = 0;
  public bossRushWins: number = 0;
  public bestBossRushTimeSec: number | null = null;

  private hoverbikePos = new THREE.Vector3(13.8, 0.14, -9.2);
  private hoverbikeHeading: number = -Math.PI * 0.72;
  private hoverbikeVel: number = 0;
  private hoverbikeTilt: number = 0;
  private hoverbikeTurboSfxCooldown: number = 0;

  // Visual FX, Hitstop & Character Procedural Animation State
  private particles: Array<{
    mesh: THREE.Mesh;
    mat: THREE.MeshBasicMaterial;
    kind: 'SPARK' | 'HEAT' | 'VENT';
    vx: number;
    vy: number;
    vz: number;
    gravity: number;
    drag: number;
    baseScale: number;
    life: number;
    maxLife: number;
    seed: number;
  }> = [];
  private cameraShake: number = 0;
  private hitstopTimer: number = 0;
  private playerScaleTarget = new THREE.Vector3(1, 1, 1);
  private heroWalkPhase: number = 0;
  private heroWalkBlend: number = 0;
  private heroCrouchBlend: number = 0;
  private heroTurnRate: number = 0;
  private heroInteractTimer: number = 0;
  private heroRecoilTimer: number = 0;
  private heroKickTimer: number = 0;

  // Spectacle & Tactical Combat Polish ("Sorpréndeme")
  private muzzleLight: THREE.PointLight | null = null;
  private muzzleLightTimer: number = 0;
  private aimReticleMesh: THREE.Group | null = null;
  private hackTetherMesh: THREE.Mesh | null = null;
  private enemyFxState = new Map<number, { flash: number; shockCd: number; enraged: boolean }>();
  private telegraphedShockwaves: Array<{
    x: number;
    y: number;
    z: number;
    maxRadius: number;
    duration: number;
    elapsed: number;
    damage: number;
    ringMesh: THREE.Mesh;
    fillMesh: THREE.Mesh;
    ringMat: THREE.MeshBasicMaterial;
    fillMat: THREE.MeshBasicMaterial;
  }> = [];
  private expandingRings: Array<{
    mesh: THREE.Mesh;
    geo: THREE.BufferGeometry;
    mat: THREE.MeshBasicMaterial;
    life: number;
    maxLife: number;
    growPerSec: number;
  }> = [];
  private plazaFireworks: Array<{
    x: number;
    y: number;
    z: number;
    vy: number;
    color: number;
    fuse: number;
    mesh: THREE.Mesh;
  }> = [];
  private killStreakCount: number = 0;
  private killStreakTimer: number = 0;
  private missionElapsedSec: number = 0;
  private missionDamageTaken: number = 0;
  private hoverbikeAirY: number = 0;
  private hoverbikeAirVy: number = 0;
  private hoverbikeStuntCooldown: number = 0;
  private radarEmitTimer: number = 0;

  // Expanded Gameplay: Mutators, Power-Ups, Turrets, Weather, Contracts, Plaza Gallery & Emote
  private activeMutator: ArenaMutatorId = 'NONE';
  private combatPowerups: CombatPowerupEntity[] = [];
  private allyTurrets: AllyTurretEntity[] = [];
  private weatherParticles: Array<{ mesh: THREE.Mesh; vy: number; vx: number; vz: number }> = [];
  private droneShieldRegenTimer: number = 0;
  private parriesCount: number = 0;
  private ringsCircuitDone: number = 0;
  private ringResetTimer: number = 0;
  private shootingGalleryScore: number = 0;
  private shootingGalleryBest: number = 0;
  private maxKillStreak: number = 0;
  private contractsProgress: Partial<Record<VanguardContractId, number>> = {};
  private contractsClaimed: VanguardContractId[] = [];
  private emoteSpinTimer: number = 0;
  private plazaLaserCd: number = 0;
  private heroRecoilMax: number = 0.14;
  private heroDeployTimer: number = 0;
  private heroDeployMax: number = 0.38;
  private heroReloadTimer: number = 0;
  private heroReloadMax: number = 0.78;
  private weaponHeatLevel: number = 0;
  private reloadVentBurstDone: boolean = false;
  private weaponAmmoMap: Partial<Record<WeaponType, number>> = {};
  private camLookInitialized: boolean = false;
  private camYawOffset: number = 0;
  private camTargetYawOffset: number = 0;
  private camPitchOffset: number = 0;
  private camTargetPitchOffset: number = 0;
  private camZoomDist: number = 1.0;
  private camTargetZoomDist: number = 1.0;
  private camLookAheadX: number = 0;
  private camLookAheadZ: number = 0;
  private chaseCamHeading: number = 0;
  private chaseCamHeadingInit: boolean = false;
  private isPointerDown: boolean = false;
  private pointerDownX: number = 0;
  private pointerDownY: number = 0;
  private pointerLastX: number = 0;
  private pointerLastY: number = 0;
  private pointerMovedDist: number = 0;
  private heroAimBlend: number = 0;
  private heroAimPitch: number = 0;
  private heroAimActiveTimer: number = 0;
  private bossChargeLanes: Array<{
    enemyId: number;
    mesh: THREE.Mesh;
    mat: THREE.MeshBasicMaterial;
  }> = [];

  // Dynamic Hub Plaza Weather System (Lluvia Ácida / Tormenta Neón / Bruma Estática)
  private hubWeather: HubWeatherType = 'ACID_RAIN';
  private hubWeatherTimer: number = 28;
  private hubWeatherLightningTimer: number = 3.5;
  private hubWeatherFlash: number = 0;
  private hubWeatherParticles: Array<{ mesh: THREE.Mesh; vx: number; vy: number; vz: number; baseScaleY: number }> = [];
  private _weatherBgTarget = new THREE.Color();
  private _weatherFogTarget = new THREE.Color();
  private _weatherKeyTarget = new THREE.Color();
  private _weatherRimTarget = new THREE.Color();
  private _weatherHemiSkyTarget = new THREE.Color();

  // Input Handling & Customizable Controls
  private controlBindings: ControlBindings = loadControlBindings();
  private keys: Record<string, boolean> = {};
  private justPressedKeys: Record<string, boolean> = {};
  private virtualActions: Partial<Record<ControlAction, boolean>> = {};
  private justPressedVirtualActions: Partial<Record<ControlAction, boolean>> = {};
  private virtualMoveX: number = 0;
  private virtualMoveZ: number = 0;
  private virtualHoverbikeTurbo: boolean = false;
  private isControlsModalOpen: boolean = false;

  constructor(container: HTMLElement, callbacks: GameEngineCallbacks) {
    this.container = container;
    this.callbacks = callbacks;

    this.initWebGL();
    this.initInputListeners();
    this.applySuit(this.activeSuit.id, false);
    this.enterTitleLobby();
    if (!this.isSoftwareGl) {
      try {
        this.renderer.compile(this.scene, this.camera);
      } catch {
        // safe fallback
      }
    }
    this.startLoop();
  }

  private initWebGL() {
    this.isSoftwareGl = (() => {
      const gl = document.createElement('canvas').getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x050914);
    this.scene.fog = new THREE.FogExp2(0x050914, 0.022);

    const initW = Math.max(1, this.container.clientWidth);
    const initH = Math.max(1, this.container.clientHeight);
    this.camera = new THREE.PerspectiveCamera(52, initW / initH, 0.1, 1000);
    this.camera.position.set(0, 4, 18);

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.setSize(initW, initH);
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    this.container.appendChild(this.renderer.domElement);

    // Procedural Studio Environment Reflection
    try {
      const pmremGenerator = new THREE.PMREMGenerator(this.renderer);
      this.scene.environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
      pmremGenerator.dispose();
    } catch {
      // safe fallback
    }

    // 3-Point Cyber Studio Lighting Rig
    this.keyLight = new THREE.DirectionalLight(0x00f0ff, 1.2);
    this.keyLight.position.set(12, 18, 12);
    this.keyLight.castShadow = !this.isSoftwareGl;
    this.keyLight.shadow.mapSize.width = 1024;
    this.keyLight.shadow.mapSize.height = 1024;
    this.keyLight.shadow.bias = -0.0005;
    this.scene.add(this.keyLight);

    this.rimLight = new THREE.DirectionalLight(0xff007f, 0.85);
    this.rimLight.position.set(-15, 12, -8);
    this.scene.add(this.rimLight);

    this.hemiLight = new THREE.HemisphereLight(0x0a192f, 0x030712, 0.65);
    this.scene.add(this.hemiLight);

    // Distant Cyber City Skyline
    this.skylineMesh = createCyberSkyline();
    this.scene.add(this.skylineMesh);

    // Dynamic Weapon Muzzle Light (single reusable PointLight)
    this.muzzleLight = new THREE.PointLight(0x00f0ff, 0, 11);
    this.scene.add(this.muzzleLight);

    // 3D Aim Lock-On Reticle Ring
    this.aimReticleMesh = new THREE.Group();
    const outerReticle = new THREE.Mesh(
      new THREE.RingGeometry(0.85, 1.05, 24),
      new THREE.MeshBasicMaterial({ color: 0x00f0ff, side: THREE.DoubleSide, transparent: true, opacity: 0.85 })
    );
    outerReticle.rotation.x = -Math.PI / 2;
    const innerReticle = new THREE.Mesh(
      new THREE.RingGeometry(0.35, 0.5, 16),
      new THREE.MeshBasicMaterial({ color: 0xfacc15, side: THREE.DoubleSide, transparent: true, opacity: 0.9 })
    );
    innerReticle.rotation.x = -Math.PI / 2;
    this.aimReticleMesh.add(outerReticle, innerReticle);
    this.aimReticleMesh.userData.outerMat = outerReticle.material;
    this.aimReticleMesh.visible = false;
    this.scene.add(this.aimReticleMesh);

    // 3D Node Sabotage Tether Beam
    this.hackTetherMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.06, 1, 8, 1, true),
      new THREE.MeshBasicMaterial({ color: 0x00f0ff, transparent: true, opacity: 0.78 })
    );
    this.hackTetherMesh.visible = false;
    this.scene.add(this.hackTetherMesh);

    window.addEventListener('resize', this.onWindowResize);
    window.addEventListener('pointerup', this.onCanvasPointerUp);
    this.renderer.domElement.addEventListener('pointerdown', this.onCanvasPointerDown);
    this.renderer.domElement.addEventListener('pointermove', this.onCanvasPointerMove);
    this.renderer.domElement.addEventListener('pointercancel', this.onCanvasPointerCancel);
    this.renderer.domElement.addEventListener('wheel', this.onCanvasWheel, { passive: false });
  }

  private onCanvasPointerDown = (e: PointerEvent) => {
    this.isPointerDown = true;
    this.pointerDownX = e.clientX;
    this.pointerDownY = e.clientY;
    this.pointerLastX = e.clientX;
    this.pointerLastY = e.clientY;
    this.pointerMovedDist = 0;
  };

  private onCanvasPointerMove = (e: PointerEvent) => {
    if (!this.isPointerDown) return;
    const dx = e.clientX - this.pointerLastX;
    const dy = e.clientY - this.pointerLastY;
    this.pointerLastX = e.clientX;
    this.pointerLastY = e.clientY;
    this.pointerMovedDist += Math.hypot(dx, dy);

    const canOrbit =
      !this.isControlsModalOpen &&
      !this.isHubDialogOpen &&
      ((this.state === 'HUB_MAP' && this.activeSportMode === 'NONE') ||
        this.state === 'PLAYING' ||
        this.state === 'STORY_MODE');
    if (!canOrbit) return;

    this.camTargetYawOffset -= dx * 0.0058;
    this.camTargetPitchOffset = THREE.MathUtils.clamp(
      this.camTargetPitchOffset + dy * 0.004,
      -0.36,
      0.46
    );
  };

  private onCanvasPointerCancel = () => {
    this.isPointerDown = false;
  };

  private onCanvasPointerUp = (e: PointerEvent) => {
    const wasDown = this.isPointerDown;
    this.isPointerDown = false;
    if (!wasDown || this.pointerMovedDist > 6) return;
    if (this.state !== 'HUB_MAP' || this.isHubDialogOpen || this.isControlsModalOpen || this.activeSportMode !== 'NONE' || !this.hubData) return;

    const rect = this.renderer.domElement.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    if (e.clientX < rect.left || e.clientX > rect.right || e.clientY < rect.top || e.clientY > rect.bottom) return;

    _hubRayMouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    _hubRayMouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    _hubRaycaster.setFromCamera(_hubRayMouse, this.camera);

    const hits = _hubRaycaster.intersectObjects(this.hubData.clickables, true);
    if (hits.length > 0) {
      let obj: THREE.Object3D | null = hits[0].object;
      while (obj && !obj.userData.interactId) {
        obj = obj.parent;
      }
      const interactId = obj?.userData?.interactId as HubInteractableId | undefined;
      if (interactId) {
        soundManager.playClick();
        this.triggerHubInteract(interactId);
      }
    }
  };

  private onCanvasWheel = (e: WheelEvent) => {
    const canZoom =
      !this.isControlsModalOpen &&
      !this.isHubDialogOpen &&
      ((this.state === 'HUB_MAP' && this.activeSportMode === 'NONE') ||
        this.state === 'PLAYING' ||
        this.state === 'STORY_MODE');
    if (!canZoom) return;
    e.preventDefault();
    this.camTargetZoomDist = THREE.MathUtils.clamp(this.camTargetZoomDist + e.deltaY * 0.00075, 0.65, 1.55);
  };

  private onWindowResize = () => {
    if (!this.container || !this.renderer) return;
    const width = Math.max(1, this.container.clientWidth);
    const height = Math.max(1, this.container.clientHeight);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  };

  private isCodeBoundAnywhere(code: string): boolean {
    return (Object.values(this.controlBindings) as string[]).includes(code);
  }

  private matchesControl(code: string, action: ControlAction): boolean {
    if (this.controlBindings[action] === code) return true;
    // Allow natural secondary Arrow movement aliases if the user did not bind that arrow key elsewhere
    if (!this.isCodeBoundAnywhere(code)) {
      if (action === 'moveLeft' && code === 'ArrowLeft') return true;
      if (action === 'moveRight' && code === 'ArrowRight') return true;
      if (action === 'moveForward' && code === 'ArrowUp') return true;
      if (action === 'moveBackward' && code === 'ArrowDown') return true;
    }
    return false;
  }

  private isActionDown(action: ControlAction): boolean {
    if (this.virtualActions[action]) return true;
    const bound = this.controlBindings[action];
    if (this.keys[bound]) return true;
    // Secondary arrow aliases when unbound
    if (action === 'moveLeft' && !this.isCodeBoundAnywhere('ArrowLeft') && this.keys['ArrowLeft']) return true;
    if (action === 'moveRight' && !this.isCodeBoundAnywhere('ArrowRight') && this.keys['ArrowRight']) return true;
    if (action === 'moveForward' && !this.isCodeBoundAnywhere('ArrowUp') && this.keys['ArrowUp']) return true;
    if (action === 'moveBackward' && !this.isCodeBoundAnywhere('ArrowDown') && this.keys['ArrowDown']) return true;
    if (action === 'shoot' && !this.isCodeBoundAnywhere('KeyJ') && this.keys['KeyJ']) return true;
    return false;
  }

  private isActionJustPressed(action: ControlAction): boolean {
    if (this.justPressedVirtualActions[action]) return true;
    const bound = this.controlBindings[action];
    if (this.justPressedKeys[bound]) return true;
    return false;
  }

  private onKeyDown = (e: KeyboardEvent) => {
    const activeTag = (document.activeElement as HTMLElement | null)?.tagName;
    if (activeTag === 'INPUT' || activeTag === 'TEXTAREA' || this.isControlsModalOpen) {
      return;
    }

    if (this.state === 'TITLE') {
      return;
    }

    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
      e.preventDefault();
    }

    if (!this.keys[e.code]) {
      this.justPressedKeys[e.code] = true;
    }
    this.keys[e.code] = true;

    if (this.state === 'HUB_MAP' && this.rcRace.active && !this.isHubDialogOpen && !this.isControlsModalOpen) {
      if (e.code === 'Escape') {
        this.exitRcRace();
        return;
      }
      if (e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'Space') {
        this.triggerRcBoost();
        return;
      }
    }

    if (this.state === 'HUB_MAP' && this.activeSportMode !== 'NONE' && !this.isHubDialogOpen && !this.isControlsModalOpen) {
      if (e.code === 'Escape') {
        this.exitSportMode();
        return;
      }
      if (e.code === 'Space' || e.code === 'Enter' || this.matchesControl(e.code, 'shoot')) {
        this.confirmSportAction();
        return;
      }
    }

    if (this.matchesControl(e.code, 'bomb') && (this.state === 'PLAYING' || this.state === 'STORY_MODE')) {
      this.launchBomb();
    }
    if (e.code === 'KeyR' && (this.state === 'PLAYING' || this.state === 'STORY_MODE')) {
      this.triggerApexUltimate();
    }
    if (
      (e.code === 'ShiftLeft' || e.code === 'ShiftRight') &&
      (this.state === 'PLAYING' || (this.state === 'HUB_MAP' && !this.player.hoverbikeMounted && !this.rcRace.active) || this.state === 'STORY_MODE')
    ) {
      this.triggerDash();
    }
    if (
      this.matchesControl(e.code, 'cycleWeapon') &&
      (this.state === 'PLAYING' ||
        this.state === 'STORY_MODE' ||
        (this.state === 'HUB_MAP' && !this.rcRace.active && this.activeSportMode === 'NONE' && !this.isHubDialogOpen && !this.isControlsModalOpen))
    ) {
      this.cycleWeapon();
    }
    if (
      this.matchesControl(e.code, 'reload') &&
      (this.state === 'PLAYING' ||
        this.state === 'STORY_MODE' ||
        (this.state === 'HUB_MAP' && !this.rcRace.active && this.activeSportMode === 'NONE' && !this.isHubDialogOpen && !this.isControlsModalOpen))
    ) {
      this.triggerWeaponReload();
    }
    if (e.code === 'KeyH' && this.state === 'HUB_MAP' && !this.rcRace.active) {
      this.triggerPlazaEmote();
    }
    if (
      e.code === 'KeyC' &&
      !this.isCodeBoundAnywhere('KeyC') &&
      (this.state === 'HUB_MAP' || this.state === 'PLAYING' || this.state === 'STORY_MODE')
    ) {
      this.camTargetYawOffset = 0;
      this.camTargetPitchOffset = 0;
      this.camTargetZoomDist = 1.0;
    }
    if (e.code === 'Escape') {
      if (this.state === 'HUB_MAP' && this.rcRace.active) {
        this.exitRcRace();
        return;
      }
      if (this.state === 'HUB_MAP' && this.player.hoverbikeMounted) {
        this.dismountHoverbike();
        return;
      }
      if (this.state === 'PLAYING' || this.state === 'STORY_MODE') {
        this.pauseGame();
      } else if (this.state === 'HUB_MAP' && !this.isHubDialogOpen && this.activeSportMode === 'NONE') {
        this.pauseGame();
      } else if (this.state === 'PAUSED') {
        this.resumeFromPause();
      } else if (this.state === 'SHOP') {
        this.setState(this.preShopState === 'SHOP' ? 'PLAYING' : this.preShopState);
      }
    }
    if (this.matchesControl(e.code, 'interact')) {
      if (this.state === 'HUB_MAP') {
        if (this.rcRace.active) {
          this.exitRcRace();
          return;
        }
        if (this.player.hoverbikeMounted) {
          this.dismountHoverbike();
          return;
        }
        if (!this.isHubDialogOpen && this.activeSportMode === 'NONE') {
          if (this.lastNearbyId) {
            this.triggerHubInteract(this.lastNearbyId);
          } else {
            this.triggerHeroInteractAnim();
            this.callbacks.onOpenShopTab?.('SUITS');
            this.setState('SHOP');
          }
        }
      } else if (this.state === 'PLAYING' || this.state === 'STORY_MODE' || this.state === 'PAUSED') {
        this.callbacks.onOpenShopTab?.('SUITS');
        this.setState('SHOP');
      } else if (this.state === 'SHOP') {
        this.setState(this.preShopState === 'SHOP' ? 'PLAYING' : this.preShopState);
      }
    }
    if (e.code === 'Enter' && this.state === 'HUB_MAP' && !this.isHubDialogOpen && this.activeSportMode === 'NONE' && !this.player.hoverbikeMounted && !this.rcRace.active && this.lastNearbyId) {
      this.triggerHubInteract(this.lastNearbyId);
    }
  };

  private onKeyUp = (e: KeyboardEvent) => {
    this.keys[e.code] = false;
  };

  private onWindowBlur = () => {
    this.keys = {};
    this.justPressedKeys = {};
    this.virtualActions = {};
    this.justPressedVirtualActions = {};
    this.virtualMoveX = 0;
    this.virtualMoveZ = 0;
    this.virtualHoverbikeTurbo = false;
  };

  private initInputListeners() {
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onWindowBlur);
  }

  // --- Controls & External Input API ---
  public getControlBindings(): ControlBindings {
    return { ...this.controlBindings };
  }

  public setControlBindings(bindings: ControlBindings) {
    this.controlBindings = { ...bindings };
    saveControlBindings(this.controlBindings);
    this.keys = {};
    this.justPressedKeys = {};
    this.virtualActions = {};
    this.justPressedVirtualActions = {};
    this.virtualMoveX = 0;
    this.virtualMoveZ = 0;
    this.virtualHoverbikeTurbo = false;
  }

  public setControlsModalOpen(open: boolean) {
    this.isControlsModalOpen = open;
    if (open) {
      this.keys = {};
      this.justPressedKeys = {};
      this.virtualActions = {};
      this.justPressedVirtualActions = {};
      this.virtualMoveX = 0;
      this.virtualMoveZ = 0;
      this.virtualHoverbikeTurbo = false;
    }
  }

  public setVirtualMoveVector(x: number, z: number) {
    this.virtualMoveX = Math.max(-1, Math.min(1, Number.isFinite(x) ? x : 0));
    this.virtualMoveZ = Math.max(-1, Math.min(1, Number.isFinite(z) ? z : 0));
  }

  public setVirtualHoverbikeTurbo(active: boolean) {
    this.virtualHoverbikeTurbo = active;
  }

  public getContractsSnapshot(): {
    progress: Partial<Record<VanguardContractId, number>>;
    claimed: VanguardContractId[];
  } {
    return {
      progress: { ...this.contractsProgress },
      claimed: [...this.contractsClaimed],
    };
  }

  public claimVanguardContract(id: VanguardContractId): boolean {
    const def = VANGUARD_CONTRACTS.find((c) => c.id === id);
    if (!def) return false;
    if (this.contractsClaimed.includes(id)) return false;
    const curr = this.contractsProgress[id] || 0;
    if (curr < def.target) return false;

    this.contractsClaimed.push(id);
    this.player.coins += def.rewardCoins;
    this.player.score += def.rewardCoins * 5;
    soundManager.playUpgradeLevelUp();
    if (this.state === 'HUB_MAP') {
      this.triggerPlazaFireworks(4);
    }
    this.callbacks.onMessage(`📋 ¡Contrato "${def.title}" cobrado! +${def.rewardCoins} 🪙`, 'success');
    this.evaluateAchievements(true);
    this.emitStatsSnapshot();
    return true;
  }

  private incrementContractProgress(id: VanguardContractId, delta = 1) {
    this.contractsProgress[id] = (this.contractsProgress[id] || 0) + delta;
  }

  public cycleBgmTrack(): BgmTrackId {
    const next = soundManager.cycleBgmTrack();
    this.player.bgmTrack = next;
    const labels: Record<BgmTrackId, string> = {
      ORBITAL: 'Radio: Pulso Orbital',
      COMBAT_SYNTH: 'Radio: Synthwave Táctico',
      CHILL_PLAZA: 'Radio: Chill Lounge Plaza',
      BOSS_HYPER: 'Radio: Hiper-Turbo Jefe',
    };
    this.callbacks.onMessage(`🎵 ${labels[next]}`, 'info');
    this.emitStatsSnapshot();
    return next;
  }

  public triggerPlazaEmote() {
    if (
      this.state !== 'HUB_MAP' ||
      this.isHubDialogOpen ||
      this.isControlsModalOpen ||
      this.activeSportMode !== 'NONE' ||
      this.player.hoverbikeMounted
    ) {
      return;
    }
    this.emoteSpinTimer = 0.72;
    if (this.player.grounded) {
      this.player.vy = 7.5;
      this.player.grounded = false;
    }
    this.triggerHeroInteractAnim();
    soundManager.playEmote();
    this.spawnSparks(this.player.x, this.player.y + 1.0, this.player.z, 18, 0xd946ef);
    this.spawnExpandingRing(this.player.x, 0.16, this.player.z, 0xd946ef, 0.35, 9, 0.35);
  }

  public setVirtualAction(action: ControlAction, pressed: boolean) {
    if (pressed && !this.virtualActions[action]) {
      this.justPressedVirtualActions[action] = true;
    }
    this.virtualActions[action] = pressed;

    if (pressed && action === 'shoot' && this.state === 'HUB_MAP' && this.activeSportMode !== 'NONE') {
      this.confirmSportAction();
    }
    if (pressed && action === 'bomb' && (this.state === 'PLAYING' || this.state === 'STORY_MODE')) {
      this.launchBomb();
    }
    if (pressed && action === 'cycleWeapon' && (this.state === 'PLAYING' || this.state === 'STORY_MODE')) {
      this.cycleWeapon();
    }
    if (pressed && action === 'interact' && this.state === 'HUB_MAP' && !this.isHubDialogOpen && this.activeSportMode === 'NONE' && !this.rcRace.active) {
      this.triggerHubInteract(this.lastNearbyId || 'SHOP_KIOSK');
    }
  }

  public setVirtualKey(code: string, pressed: boolean) {
    if (pressed && !this.keys[code]) {
      this.justPressedKeys[code] = true;
    }
    this.keys[code] = pressed;
    if (pressed && this.matchesControl(code, 'bomb') && (this.state === 'PLAYING' || this.state === 'STORY_MODE')) {
      this.launchBomb();
    }
    if (pressed && this.matchesControl(code, 'cycleWeapon') && (this.state === 'PLAYING' || this.state === 'STORY_MODE')) {
      this.cycleWeapon();
    }
    if (pressed && this.matchesControl(code, 'interact') && this.state === 'HUB_MAP' && !this.isHubDialogOpen) {
      this.triggerHubInteract(this.lastNearbyId || 'SHOP_KIOSK');
    }
  }

  public pauseGame() {
    if (this.state === 'PLAYING' || this.state === 'HUB_MAP' || this.state === 'STORY_MODE') {
      this.prePauseState = this.state;
      this.setState('PAUSED');
    }
  }

  public resumeFromPause() {
    if (this.state === 'PAUSED') {
      const target = this.prePauseState || 'PLAYING';
      this.setState(target);
    }
  }

  public getPrePauseState(): 'PLAYING' | 'HUB_MAP' | 'STORY_MODE' {
    return this.prePauseState;
  }

  public setState(newState: GameState) {
    if (newState === 'SHOP' && this.state !== 'SHOP') {
      this.preShopState = this.state;
    }
    if (newState === 'PAUSED' && (this.state === 'PLAYING' || this.state === 'HUB_MAP' || this.state === 'STORY_MODE')) {
      this.prePauseState = this.state;
    }
    if (newState === 'PAUSED' || newState === 'GAMEOVER' || newState === 'TITLE' || newState === 'PLAYING' || newState === 'SHOP') {
      this.virtualActions = {};
      this.justPressedVirtualActions = {};
      this.virtualMoveX = 0;
      this.virtualMoveZ = 0;
      this.virtualHoverbikeTurbo = false;
    }
    if (newState === 'PAUSED' || newState === 'GAMEOVER' || newState === 'TITLE' || newState === 'PLAYING') {
      soundManager.stopNpcVoice();
    }
    this.state = newState;
    this.callbacks.onStateChange(newState, this.pendingSector);

    if (newState === 'PLAYING' || newState === 'STORY_MODE') {
      soundManager.startAmbientBGM();
    }
  }

  public setPlayerName(name: string) {
    const clean = name.trim().slice(0, 22);
    this.player.playerName = clean || 'Santiago';
    this.emitStatsSnapshot();
  }

  public applyProfileSnapshot(profile: OperatorProfile) {
    this.suits = JSON.parse(JSON.stringify(INITIAL_SUITS));
    this.shoes = JSON.parse(JSON.stringify(INITIAL_SHOES));
    this.weapons = JSON.parse(JSON.stringify(WEAPONS));

    profile.unlockedSuits.forEach((sid) => {
      const s = this.suits.find((x) => x.id === sid);
      if (s) s.unlocked = true;
    });
    profile.unlockedShoes.forEach((shId) => {
      const sh = this.shoes.find((x) => x.id === shId);
      if (sh) sh.unlocked = true;
    });
    profile.unlockedWeapons.forEach((wk) => {
      if (this.weapons[wk]) this.weapons[wk].unlocked = true;
    });

    this.player.playerName = profile.name || 'Santiago';
    this.player.coins = Math.max(0, profile.coins || 0);
    this.player.score = Math.max(0, profile.score || 0);
    this.pendingSector = Math.max(1, Math.min(40, profile.pendingSector || 1));
    this.currentSector = this.pendingSector;
    this.upgrades = { ...DEFAULT_PLAYER_UPGRADES, ...(profile.upgrades || {}) };
    this.rcUpgrades = { ...DEFAULT_RC_UPGRADES, ...(profile.rcUpgrades || {}) };
    this.player.rcUpgrades = { ...this.rcUpgrades };
    this.soccerGoals = profile.soccerGoals || 0;
    this.basketPoints = profile.basketPoints || 0;
    this.storyUnlocked = !!profile.storyUnlocked;
    this.storyCompleted = !!profile.storyCompleted;
    this.storyChapter = Math.max(1, Math.min(6, profile.storyChapter || 1));
    this.unlockedAchievements = new Set<CyberAchievementId>(profile.unlockedAchievements || []);
    this.enemiesDefeated = Math.max(0, profile.enemiesDefeated || 0);
    this.minibossesDefeated = Math.max(0, profile.minibossesDefeated || 0);
    this.bossesDefeated = Math.max(0, profile.bossesDefeated || 0);
    this.casinoWins = Math.max(0, profile.casinoWins || 0);
    this.player.unlockedDrones =
      Array.isArray(profile.unlockedDrones) && profile.unlockedDrones.length > 0
        ? profile.unlockedDrones
        : ['SENTINEL_CYAN'];
    this.player.activeDroneId = this.player.unlockedDrones.includes(profile.activeDroneId || 'SENTINEL_CYAN')
      ? (profile.activeDroneId || 'SENTINEL_CYAN')
      : 'SENTINEL_CYAN';
    this.player.droneLevel = Math.max(0, Math.min(5, profile.droneLevel || 0));
    this.bestSurvivalWave = Math.max(0, profile.bestSurvivalWave || 0);
    this.bestSurvivalScore = Math.max(0, profile.bestSurvivalScore || 0);
    this.bossRushWins = Math.max(0, profile.bossRushWins || 0);
    this.bestBossRushTimeSec =
      typeof profile.bestBossRushTimeSec === 'number' && profile.bestBossRushTimeSec > 0
        ? profile.bestBossRushTimeSec
        : null;
    this.parriesCount = Math.max(0, profile.parriesCount || 0);
    this.ringsCircuitDone = Math.max(0, profile.ringsCircuitDone || 0);
    this.shootingGalleryBest = Math.max(0, profile.shootingGalleryBest || 0);
    this.maxKillStreak = Math.max(0, profile.maxKillStreak || 0);
    this.rcWins = Math.max(0, profile.rcWins || 0);
    this.parkourChestsClaimed = Math.max(0, profile.parkourChestsClaimed || 0);
    this.player.rcWins = this.rcWins;
    this.player.parkourChestsClaimed = this.parkourChestsClaimed;
    this.contractsProgress = { ...(profile.contractsProgress || {}) };
    this.contractsClaimed = Array.isArray(profile.contractsClaimed) ? [...profile.contractsClaimed] : [];
    this.player.parriesCount = this.parriesCount;

    const targetSuit = this.suits.find((s) => s.id === profile.currentSuitId && s.unlocked) || this.suits[0];
    const targetShoe = this.shoes.find((s) => s.id === profile.currentShoeId && s.unlocked) || this.shoes[0];
    this.activeSuit = targetSuit;
    this.activeShoe = targetShoe;
    this.player.currentSuitId = targetSuit.id;
    this.player.currentShoeId = targetShoe.id;

    const validWeapons = Object.keys(this.weapons).filter(
      (k) => this.weapons[k as WeaponType].unlocked || profile.unlockedWeapons.includes(k as WeaponType)
    ) as WeaponType[];
    this.player.unlockedWeapons = validWeapons.length > 0 ? validWeapons : ['PISTOL', 'BLASTER'];
    this.player.currentWeapon = this.player.unlockedWeapons.includes(profile.currentWeapon)
      ? profile.currentWeapon
      : 'BLASTER';

    this.shieldOverchargeBonus = 0;
    this.recalculatePlayerStats(true);
    this.rebuildPlayerMesh();
    this.rebuildCompanionDroneMesh();
    this.evaluateAchievements(false);
    this.emitStatsSnapshot();
    this.emitHubSportsSnapshot();
  }

  public getProfileProgressUpdate(): Partial<OperatorProfile> {
    return {
      name: this.player.playerName,
      coins: this.player.coins,
      score: this.player.score,
      pendingSector: this.pendingSector,
      currentSuitId: this.player.currentSuitId,
      currentShoeId: this.player.currentShoeId,
      currentWeapon: this.player.currentWeapon,
      unlockedSuits: this.suits.filter((s) => s.unlocked).map((s) => s.id),
      unlockedShoes: this.shoes.filter((s) => s.unlocked).map((s) => s.id),
      unlockedWeapons: [...this.player.unlockedWeapons],
      upgrades: { ...this.upgrades },
      rcUpgrades: { ...this.rcUpgrades },
      soccerGoals: this.soccerGoals,
      basketPoints: this.basketPoints,
      storyUnlocked: this.storyUnlocked,
      storyCompleted: this.storyCompleted,
      storyChapter: this.storyChapter,
      unlockedAchievements: [...this.unlockedAchievements],
      enemiesDefeated: this.enemiesDefeated,
      minibossesDefeated: this.minibossesDefeated,
      bossesDefeated: this.bossesDefeated,
      casinoWins: this.casinoWins,
      unlockedDrones: [...this.player.unlockedDrones],
      activeDroneId: this.player.activeDroneId,
      droneLevel: this.player.droneLevel,
      bestSurvivalWave: this.bestSurvivalWave,
      bestSurvivalScore: this.bestSurvivalScore,
      bossRushWins: this.bossRushWins,
      bestBossRushTimeSec: this.bestBossRushTimeSec,
      parriesCount: this.parriesCount,
      ringsCircuitDone: this.ringsCircuitDone,
      shootingGalleryBest: this.shootingGalleryBest,
      maxKillStreak: this.maxKillStreak,
      rcWins: this.rcWins,
      parkourChestsClaimed: this.parkourChestsClaimed,
      contractsProgress: { ...this.contractsProgress },
      contractsClaimed: [...this.contractsClaimed],
      lastLoginAt: Date.now(),
    };
  }

  public exportSaveSnapshot(slot: SaveSlotIndex, operatorId: string, badge: OperatorBadge): GameSaveSlot {
    const rawMode = this.state === 'PAUSED' ? this.prePauseState : this.state;
    const modeState: 'HUB_MAP' | 'PLAYING' | 'STORY_MODE' =
      rawMode === 'STORY_MODE' ? 'STORY_MODE' : rawMode === 'PLAYING' ? 'PLAYING' : 'HUB_MAP';

    const secPad = this.currentSector < 10 ? `0${this.currentSector}` : `${this.currentSector}`;
    const locationLabel =
      modeState === 'STORY_MODE'
        ? `Modo Historia · Cap. ${this.storyChapter}/6`
        : modeState === 'PLAYING'
        ? `Sector ${secPad}/40`
        : `Mega Plaza Orbital · Próx. S.${this.pendingSector < 10 ? `0${this.pendingSector}` : this.pendingSector}`;

    return {
      slot,
      isEmpty: false,
      savedAt: Date.now(),
      operatorId,
      operatorName: this.player.playerName || 'Santiago',
      badge,
      modeState,
      locationLabel,
      currentSector: this.currentSector,
      pendingSector: this.pendingSector,
      coins: Math.max(0, Math.round(this.player.coins)),
      score: Math.max(0, Math.round(this.player.score)),
      hp: Math.max(1, Math.round(this.player.hp)),
      maxHp: this.player.maxHp,
      shield: Math.max(0, Math.round(this.player.shield)),
      maxShield: this.player.maxShield,
      bombsCount: this.player.bombsCount,
      currentSuitId: this.player.currentSuitId,
      currentShoeId: this.player.currentShoeId,
      currentWeapon: this.player.currentWeapon,
      unlockedSuits: this.suits.filter((s) => s.unlocked).map((s) => s.id),
      unlockedShoes: this.shoes.filter((s) => s.unlocked).map((s) => s.id),
      unlockedWeapons: [...this.player.unlockedWeapons],
      upgrades: { ...this.upgrades },
      rcUpgrades: { ...this.rcUpgrades },
      soccerGoals: this.soccerGoals,
      soccerSaves: this.soccerSaves,
      basketPoints: this.basketPoints,
      storyUnlocked: this.storyUnlocked,
      storyChapter: this.storyChapter,
      storyCompleted: this.storyCompleted,
      unlockedAchievements: [...this.unlockedAchievements],
      enemiesDefeated: this.enemiesDefeated,
      minibossesDefeated: this.minibossesDefeated,
      bossesDefeated: this.bossesDefeated,
      casinoWins: this.casinoWins,
      unlockedDrones: [...this.player.unlockedDrones],
      activeDroneId: this.player.activeDroneId,
      droneLevel: this.player.droneLevel,
      bestSurvivalWave: this.bestSurvivalWave,
      bestSurvivalScore: this.bestSurvivalScore,
      bossRushWins: this.bossRushWins,
      bestBossRushTimeSec: this.bestBossRushTimeSec,
      parriesCount: this.parriesCount,
      ringsCircuitDone: this.ringsCircuitDone,
      shootingGalleryBest: this.shootingGalleryBest,
      maxKillStreak: this.maxKillStreak,
      rcWins: this.rcWins,
      parkourChestsClaimed: this.parkourChestsClaimed,
      contractsProgress: { ...this.contractsProgress },
      contractsClaimed: [...this.contractsClaimed],
    };
  }

  public loadSaveSnapshot(save: GameSaveSlot) {
    if (save.isEmpty) return;
    this.suits = JSON.parse(JSON.stringify(INITIAL_SUITS));
    this.shoes = JSON.parse(JSON.stringify(INITIAL_SHOES));
    this.weapons = JSON.parse(JSON.stringify(WEAPONS));

    save.unlockedSuits.forEach((sid) => {
      const s = this.suits.find((x) => x.id === sid);
      if (s) s.unlocked = true;
    });
    save.unlockedShoes.forEach((shId) => {
      const sh = this.shoes.find((x) => x.id === shId);
      if (sh) sh.unlocked = true;
    });
    save.unlockedWeapons.forEach((wk) => {
      if (this.weapons[wk]) this.weapons[wk].unlocked = true;
    });

    this.player.playerName = save.operatorName || 'Santiago';
    this.player.coins = Math.max(0, save.coins || 0);
    this.player.score = Math.max(0, save.score || 0);
    this.currentSector = Math.max(1, Math.min(40, save.currentSector || 1));
    this.pendingSector = Math.max(1, Math.min(40, save.pendingSector || 1));
    this.upgrades = { ...DEFAULT_PLAYER_UPGRADES, ...(save.upgrades || {}) };
    this.rcUpgrades = { ...DEFAULT_RC_UPGRADES, ...(save.rcUpgrades || {}) };
    this.player.rcUpgrades = { ...this.rcUpgrades };
    this.soccerGoals = save.soccerGoals || 0;
    this.soccerSaves = save.soccerSaves || 0;
    this.basketPoints = save.basketPoints || 0;
    this.storyUnlocked = !!save.storyUnlocked;
    this.storyCompleted = !!save.storyCompleted;
    this.storyChapter = Math.max(1, Math.min(6, save.storyChapter || 1));
    this.unlockedAchievements = new Set<CyberAchievementId>(save.unlockedAchievements || []);
    this.enemiesDefeated = Math.max(0, save.enemiesDefeated || 0);
    this.minibossesDefeated = Math.max(0, save.minibossesDefeated || 0);
    this.bossesDefeated = Math.max(0, save.bossesDefeated || 0);
    this.casinoWins = Math.max(0, save.casinoWins || 0);
    this.player.unlockedDrones =
      Array.isArray(save.unlockedDrones) && save.unlockedDrones.length > 0
        ? save.unlockedDrones
        : ['SENTINEL_CYAN'];
    this.player.activeDroneId = this.player.unlockedDrones.includes(save.activeDroneId || 'SENTINEL_CYAN')
      ? (save.activeDroneId || 'SENTINEL_CYAN')
      : 'SENTINEL_CYAN';
    this.player.droneLevel = Math.max(0, Math.min(5, save.droneLevel || 0));
    this.bestSurvivalWave = Math.max(0, save.bestSurvivalWave || 0);
    this.bestSurvivalScore = Math.max(0, save.bestSurvivalScore || 0);
    this.bossRushWins = Math.max(0, save.bossRushWins || 0);
    this.bestBossRushTimeSec =
      typeof save.bestBossRushTimeSec === 'number' && save.bestBossRushTimeSec > 0
        ? save.bestBossRushTimeSec
        : null;
    this.parriesCount = Math.max(0, save.parriesCount || 0);
    this.ringsCircuitDone = Math.max(0, save.ringsCircuitDone || 0);
    this.shootingGalleryBest = Math.max(0, save.shootingGalleryBest || 0);
    this.maxKillStreak = Math.max(0, save.maxKillStreak || 0);
    this.rcWins = Math.max(0, save.rcWins || 0);
    this.parkourChestsClaimed = Math.max(0, save.parkourChestsClaimed || 0);
    this.player.rcWins = this.rcWins;
    this.player.parkourChestsClaimed = this.parkourChestsClaimed;
    this.contractsProgress = { ...(save.contractsProgress || {}) };
    this.contractsClaimed = Array.isArray(save.contractsClaimed) ? [...save.contractsClaimed] : [];
    this.player.parriesCount = this.parriesCount;

    const targetSuit = this.suits.find((s) => s.id === save.currentSuitId && s.unlocked) || this.suits[0];
    const targetShoe = this.shoes.find((s) => s.id === save.currentShoeId && s.unlocked) || this.shoes[0];
    this.activeSuit = targetSuit;
    this.activeShoe = targetShoe;
    this.player.currentSuitId = targetSuit.id;
    this.player.currentShoeId = targetShoe.id;

    const validWeapons = Object.keys(this.weapons).filter(
      (k) => this.weapons[k as WeaponType].unlocked || save.unlockedWeapons.includes(k as WeaponType)
    ) as WeaponType[];
    this.player.unlockedWeapons = validWeapons.length > 0 ? validWeapons : ['PISTOL', 'BLASTER'];
    this.player.currentWeapon = this.player.unlockedWeapons.includes(save.currentWeapon)
      ? save.currentWeapon
      : 'BLASTER';

    this.shieldOverchargeBonus = 0;
    this.recalculatePlayerStats(true);
    this.player.hp = Math.min(this.player.maxHp, Math.max(1, save.hp || this.player.maxHp));
    this.player.shield = Math.min(this.player.maxShield, Math.max(0, save.shield ?? this.player.maxShield));
    this.player.bombsCount = Math.min(this.player.maxBombs, Math.max(0, save.bombsCount ?? this.player.maxBombs));
    this.rebuildPlayerMesh();
    this.rebuildCompanionDroneMesh();
    this.evaluateAchievements(false);

    if (save.modeState === 'STORY_MODE') {
      this.startStoryMode(save.storyChapter);
    } else if (save.modeState === 'PLAYING') {
      this.loadLevel(this.currentSector);
      this.setState('PLAYING');
    } else {
      this.enterHubMap(this.pendingSector);
    }
    this.emitStatsSnapshot();
    this.emitHubSportsSnapshot();
    this.callbacks.onMessage(`Partida cargada desde Ranura ${save.slot}: ${save.locationLabel}`, 'success');
  }

  public getAchievementProgressCtx(): CyberAchievementProgressCtx {
    return {
      score: this.player.score,
      pendingSector: this.pendingSector,
      enemiesDefeated: this.enemiesDefeated,
      minibossesDefeated: this.minibossesDefeated,
      bossesDefeated: this.bossesDefeated,
      soccerGoals: this.soccerGoals,
      basketPoints: this.basketPoints,
      casinoWins: this.casinoWins,
      upgrades: { ...this.upgrades },
      storyUnlocked: this.storyUnlocked,
      storyCompleted: this.storyCompleted,
      maxKillStreak: this.maxKillStreak,
      ringsCircuitDone: this.ringsCircuitDone,
      bestSurvivalWave: this.bestSurvivalWave,
      unlockedWeaponsCount: this.player.unlockedWeapons.length,
      unlockedSuitsCount: this.suits.filter((s) => s.unlocked).length,
      rcWins: this.rcWins,
      parkourChestsClaimed: this.parkourChestsClaimed,
    };
  }

  private activateHubAchievementHologram(def: CyberAchievementDef) {
    if (!this.hubData) return;
    const slot = this.hubData.achievementHolos.find((h) => h.id === def.id);
    if (!slot) return;
    slot.unlocked = true;
    while (slot.mount.children.length > 0) {
      slot.mount.remove(slot.mount.children[0]);
    }
    if (slot.tex) {
      slot.tex.dispose();
      slot.tex = null;
    }
    const built = createAchievementHologramVisual(
      def,
      true,
      this.renderer.capabilities.getMaxAnisotropy()
    );
    slot.mount.add(built.visual);
    slot.spinners = built.spinners;
    slot.floaters = built.floaters;
    slot.tex = built.tex;
    if (built.tex) {
      this.hubData.disposables.textures.push(built.tex);
    }
    slot.mount.traverse((child) => {
      child.userData.interactId = 'ACHIEVEMENTS_HALL';
    });
    this.spawnSparks(slot.x, 1.85, slot.z, 26, def.hologramColor);
  }

  public evaluateAchievements(allowRewardAndToast = true) {
    const ctx = this.getAchievementProgressCtx();
    let newest: CyberAchievementDef | undefined;

    for (const def of CYBER_ACHIEVEMENTS) {
      if (this.unlockedAchievements.has(def.id)) continue;
      if (isAchievementMet(def.id, ctx)) {
        this.unlockedAchievements.add(def.id);
        newest = def;
        if (allowRewardAndToast) {
          this.player.coins += def.rewardCoins;
          soundManager.playUpgradeLevelUp();
          this.callbacks.onMessage(
            `🏆 LOGRO CYBER: ${def.title} (+${def.rewardCoins} 🪙 · Holograma 3D activo)`,
            'success'
          );
          if (this.state === 'HUB_MAP') {
            this.activateHubAchievementHologram(def);
            this.triggerPlazaFireworks(4);
          }
        }
      }
    }

    this.callbacks.onAchievementsUpdate?.(
      [...this.unlockedAchievements],
      newest,
      this.getAchievementProgressCtx()
    );
  }

  private getBossHudSnapshot(): BossHudSnapshot | undefined {
    const boss = this.enemies.find((e) => (e.type === 'BOSS' || e.type === 'MINIBOSS') && !e.isDead);
    if (!boss) return undefined;
    const labelMap: Record<string, string> = {
      CHARGE: 'EMBESTIDA SÍSMICA',
      MORTAR: 'MORTERO PREDICTIVO',
      SPIRAL: 'ABANICO DE PLASMA',
      SHOCK_WAVE: 'ONDA DE CHOQUE',
      SUMMON: 'DESPLIEGUE DE DRONES',
    };
    return {
      hp: Math.max(0, Math.round(boss.hp)),
      maxHp: boss.maxHp,
      shield: Math.max(0, Math.round(boss.bossShield || 0)),
      maxShield: boss.maxBossShield || 0,
      name: boss.name || (boss.type === 'MINIBOSS' ? 'MINI-JEFE CYBER' : 'JEFE CYBER'),
      phase: boss.bossPhase || 1,
      activeAttackLabel:
        boss.attackState === 'TELEGRAPH' && boss.activePattern
          ? labelMap[boss.activePattern] || boss.activePattern
          : undefined,
      isStaggered: boss.attackState === 'STAGGERED',
    };
  }

  private emitStatsSnapshot() {
    this.player.hubWeather = this.hubWeather;
    this.player.hubWeatherTimeLeft = Math.max(1, Math.ceil(this.hubWeatherTimer));
    this.player.rcUpgrades = { ...this.rcUpgrades };
    this.callbacks.onStatsUpdate(
      { ...this.player },
      this.getBossHudSnapshot(),
      this.currentSector,
      this.pendingSector
    );
  }

  public startGame() {
    this.player.coinCombo = 1;
    this.player.comboTimer = 0;
    this.player.dashCooldown = 0;
    this.dashActiveTimer = 0;
    const startSec = Math.max(1, Math.min(40, this.pendingSector || 1));
    this.currentSector = startSec;
    this.pendingSector = startSec;
    this.applySuit(this.activeSuit.id, true);
    this.enterHubMap(startSec);
    soundManager.startAmbientBGM();
  }

  public restartGame() {
    this.applySuit(this.activeSuit.id, true);
    if (this.state === 'STORY_MODE' || (this.state === 'PAUSED' && this.prePauseState === 'STORY_MODE')) {
      this.startStoryMode(this.storyChapter);
      return;
    }
    if (this.state === 'HUB_MAP' || (this.state === 'PAUSED' && this.prePauseState === 'HUB_MAP')) {
      this.enterHubMap(this.pendingSector);
      return;
    }
    if (this.player.combatMode === 'BOSS_RUSH') {
      this.startBossRush();
      return;
    }
    if (this.player.combatMode === 'SURVIVAL') {
      this.startSurvivalArena();
      return;
    }
    this.loadLevel(this.currentSector);
    this.setState('PLAYING');
  }

  public restartFromSector1() {
    this.currentSector = 1;
    this.pendingSector = 1;
    this.player.combatMode = 'SECTOR';
    this.player.score = 0;
    this.player.coinCombo = 1;
    this.applySuit(this.activeSuit.id, true);
    this.enterHubMap(1);
  }

  public setHubDialogOpen(open: boolean) {
    this.isHubDialogOpen = open;
    if (open) {
      this.keys = {};
      this.justPressedKeys = {};
    }
  }

  private clearLevelEntities() {
    this.platforms.forEach((p) => this.scene.remove(p.mesh));
    this.laserGates.forEach((g) => this.scene.remove(g.mesh));
    this.coverMeshes.forEach((m) => this.scene.remove(m));
    this.barrels.forEach((b) => {
      if (b.mesh) this.scene.remove(b.mesh);
    });
    this.jumpPads.forEach((jp) => {
      if (jp.mesh) this.scene.remove(jp.mesh);
    });
    this.enemies.forEach((e) => this.scene.remove(e.meshGroup));
    this.coins.forEach((c) => this.scene.remove(c.mesh));
    this.healthPacks.forEach((h) => this.scene.remove(h.mesh));
    this.shieldPacks.forEach((sp) => this.scene.remove(sp.mesh));
    this.projectiles.forEach((p) => this.scene.remove(p.mesh));
    this.shellCasings.forEach((sc) => this.scene.remove(sc.mesh));
    this.bombs.forEach((b) => this.scene.remove(b.mesh));
    this.particles.forEach((pt) => {
      this.scene.remove(pt.mesh);
      pt.mat.dispose();
    });
    this.damageSprites.forEach((ds) => {
      this.scene.remove(ds.sprite);
      ds.sprite.material.dispose();
    });
    if (this.terminalMesh) {
      this.scene.remove(this.terminalMesh);
      this.terminalMesh = null;
    }
    if (this.arenaPerimeterMesh) {
      this.scene.remove(this.arenaPerimeterMesh);
      this.arenaPerimeterMesh = null;
    }
    if (this.biomeMonumentMesh) {
      this.scene.remove(this.biomeMonumentMesh);
      this.biomeMonumentMesh = null;
    }
    this.arenaNodes.forEach((an) => this.scene.remove(an.mesh));
    this.arenaTeleporters.forEach((tp) => { if (tp.mesh) this.scene.remove(tp.mesh); });
    this.healingZones.forEach((hz) => { if (hz.mesh) this.scene.remove(hz.mesh); });
    this.supplyCrates.forEach((sc) => { if (sc.mesh) this.scene.remove(sc.mesh); });
    this.speedPads.forEach((sp) => { if (sp.mesh) this.scene.remove(sp.mesh); });
    this.storyNodes.forEach((sn) => this.scene.remove(sn.mesh));
    this.telegraphedShockwaves.forEach((sw) => {
      this.scene.remove(sw.ringMesh);
      this.scene.remove(sw.fillMesh);
      sw.ringMesh.geometry.dispose();
      sw.fillMesh.geometry.dispose();
      sw.ringMat.dispose();
      sw.fillMat.dispose();
    });
    this.expandingRings.forEach((er) => {
      this.scene.remove(er.mesh);
      er.geo.dispose();
      er.mat.dispose();
    });
    this.combatPowerups.forEach((cp) => this.scene.remove(cp.mesh));
    this.allyTurrets.forEach((at) => this.scene.remove(at.mesh));
    this.weatherParticles.forEach((wp) => {
      this.scene.remove(wp.mesh);
      wp.mesh.geometry.dispose();
      (wp.mesh.material as THREE.Material).dispose();
    });

    this.platforms = [];
    this.laserGates = [];
    this.coverBlocks = [];
    this.coverMeshes = [];
    this.barrels = [];
    this.jumpPads = [];
    this.enemies = [];
    this.coins = [];
    this.healthPacks = [];
    this.shieldPacks = [];
    this.projectiles = [];
    this.shellCasings = [];
    this.bombs = [];
    this.particles = [];
    this.damageSprites = [];
    this.arenaNodes = [];
    this.arenaTeleporters = [];
    this.healingZones = [];
    this.supplyCrates = [];
    this.speedPads = [];
    this.arenaTpCooldown = 0;
    this.arenaHealMsgCd = 0;
    this.storyMidTriggered = false;
    this.telegraphedShockwaves = [];
    this.bossChargeLanes.forEach((lane) => {
      this.scene.remove(lane.mesh);
      lane.mesh.geometry.dispose();
      lane.mat.dispose();
    });
    this.bossChargeLanes = [];
    this.expandingRings = [];
    this.combatPowerups = [];
    this.allyTurrets = [];
    this.weatherParticles = [];
    this.enemyFxState.clear();
    this.arenaWaveCurrent = 1;
    this.arenaMaxWaves = 1;
    this.arenaReinforcementsSpawned = false;
    this.arenaPortalUnlocked = true;
    this.lastObjectiveKey = '';
    this.storyNodes = [];
    this.storyPortalActive = false;
    this.slowMoTimer = 0;
    this.player.apexActiveTimer = 0;
    this.player.overdriveTimer = 0;
    this.player.magnetSurgeTimer = 0;
    this.player.invulnPrismTimer = 0;
    this.droneShieldRegenTimer = 0;
    this.player.killStreak = 0;
    this.killStreakCount = 0;
    this.killStreakTimer = 0;
    this.missionElapsedSec = 0;
    this.missionDamageTaken = 0;
    this.bossRushSpawnDelay = 0;
    this.survivalWaveClearDelay = 0;
    if (this.aimReticleMesh) this.aimReticleMesh.visible = false;
    if (this.hackTetherMesh) this.hackTetherMesh.visible = false;
    if (this.muzzleLight) this.muzzleLight.intensity = 0;
  }

  private clearHubWeatherParticles() {
    const disposedGeos = new Set<THREE.BufferGeometry>();
    const disposedMats = new Set<THREE.Material>();
    for (const wp of this.hubWeatherParticles) {
      this.scene.remove(wp.mesh);
      if (!disposedGeos.has(wp.mesh.geometry)) {
        wp.mesh.geometry.dispose();
        disposedGeos.add(wp.mesh.geometry);
      }
      const mat = wp.mesh.material as THREE.Material;
      if (!disposedMats.has(mat)) {
        mat.dispose();
        disposedMats.add(mat);
      }
    }
    this.hubWeatherParticles = [];
  }

  private clearHubScene() {
    this.clearHubWeatherParticles();
    this.hubWeatherFlash = 0;
    this.keyLight.intensity = 1.2;
    this.rimLight.color.setHex(0xff007f);
    this.rimLight.intensity = 0.85;
    this.hemiLight.color.setHex(0x0a192f);
    this.hemiLight.intensity = 0.65;

    this.plazaFireworks.forEach((fw) => {
      this.scene.remove(fw.mesh);
      fw.mesh.geometry.dispose();
      (fw.mesh.material as THREE.Material).dispose();
    });
    this.plazaFireworks = [];
    this.expandingRings.forEach((er) => {
      this.scene.remove(er.mesh);
      er.geo.dispose();
      er.mat.dispose();
    });
    this.expandingRings = [];
    this.hoverbikeAirY = 0;
    this.hoverbikeAirVy = 0;
    this.hoverbikeStuntCooldown = 0;
    if (this.hubData) {
      this.scene.remove(this.hubData.root);
      this.hubData.disposables.textures.forEach((tex) => tex.dispose());
      this.hubData = null;
    }
    this.lastNearbyId = null;
    this.callbacks.onHubTargetChange?.(null);
  }

  private clearTitleLobbyScene() {
    if (this.titleShowcaseMesh) {
      this.scene.remove(this.titleShowcaseMesh);
      this.titleShowcaseMesh = null;
    }
    if (this.titleLobbyData) {
      this.scene.remove(this.titleLobbyData.root);
      this.titleLobbyData.disposables.textures.forEach((tex) => tex.dispose());
      this.titleLobbyData = null;
    }
  }

  public enterTitleLobby() {
    this.clearLevelEntities();
    this.clearHubScene();
    this.clearTitleLobbyScene();
    this.callbacks.onCombatObjectiveUpdate?.(null);

    if (this.skylineMesh) {
      this.skylineMesh.visible = true;
    }

    this.scene.background = new THREE.Color(0x040916);
    this.scene.fog = new THREE.FogExp2(0x040916, 0.017);
    this.keyLight.color.setHex(0x00f0ff);

    this.titleLobbyData = buildTitleLobbyScene(this.renderer.capabilities.getMaxAnisotropy());
    this.scene.add(this.titleLobbyData.root);

    this.titleIntroTimer = 2.6;
    this.setTitleShowcase(this.titleShowcaseKey || 'HERO');
    this.camera.position.set(-4.8, 9.8, 16.5);
    this.camera.lookAt(2.4, 2.2, 0);
  }

  public setTitleShowcase(key: string) {
    this.titleShowcaseKey = key;
    if (this.titleShowcaseMesh) {
      this.scene.remove(this.titleShowcaseMesh);
      this.titleShowcaseMesh = null;
    }
    if (!this.titleLobbyData) return;

    const { pedestalX, pedestalY, pedestalZ } = this.titleLobbyData;

    if (key === 'HERO') {
      if (this.playerMesh) {
        this.playerMesh.visible = true;
        this.playerMesh.position.set(pedestalX, pedestalY, pedestalZ);
        this.playerMesh.rotation.y = -0.35;
      }
      return;
    }

    if (this.playerMesh) {
      this.playerMesh.visible = false;
    }

    let preview: THREE.Group;
    if (key === 'SKULL') {
      preview = createCyberSkullMesh();
      preview.scale.setScalar(1.35);
      preview.position.set(pedestalX, pedestalY + 0.15, pedestalZ);
    } else if (key === 'DRONE') {
      preview = createCyberDroneMesh();
      preview.scale.setScalar(1.35);
      preview.position.set(pedestalX, pedestalY + 0.55, pedestalZ);
    } else {
      preview = createBossMesh(key, 0.66);
      preview.position.set(pedestalX, pedestalY, pedestalZ);
    }
    preview.rotation.y = -0.45;
    this.scene.add(preview);
    this.titleShowcaseMesh = preview;
  }

  public enterHubMap(
    targetSector: number,
    opts?: { fromMission?: boolean; reasonLabel?: string }
  ) {
    this.pendingSector = Math.max(1, Math.min(40, targetSector));
    this.player.combatMode = 'SECTOR';
    this.player.hoverbikeMounted = false;
    this.player.hoverbikeTurbo = false;
    this.player.hoverbikeSpeed = 0;
    this.hoverbikePos.set(13.8, 0.14, -9.2);
    this.hoverbikeHeading = -Math.PI * 0.72;
    this.hoverbikeVel = 0;
    this.hoverbikeTilt = 0;
    this.portalLaunchTimer = 0;
    this.portalLaunchKind = null;
    if (this.camera && this.camera.fov !== 55) {
      this.camera.fov = 55;
      this.camera.updateProjectionMatrix();
    }

    this.clearLevelEntities();
    this.clearHubScene();
    this.clearTitleLobbyScene();
    this.heroReloadTimer = 0;
    this.heroDeployTimer = 0;
    this.weaponHeatLevel = 0;
    this.camLookInitialized = false;
    this.syncWeaponHudFields();
    this.callbacks.onCombatObjectiveUpdate?.(null);

    if (this.skylineMesh) {
      this.skylineMesh.visible = false;
    }

    const nextCfg = SECTOR_LEVELS.find((l) => l.sector === this.pendingSector) || SECTOR_LEVELS[0];

    // Dynamic 3D Orbital Plaza Weather Atmosphere
    const wPreset = this.getHubWeatherPreset(this.hubWeather);
    this.scene.background = new THREE.Color(wPreset.bgColor);
    this.scene.fog = new THREE.FogExp2(wPreset.fogColor, wPreset.fogDensity);
    this.keyLight.color.setHex(wPreset.keyColor);
    this.keyLight.intensity = wPreset.keyIntensity;
    this.rimLight.color.setHex(wPreset.rimColor);
    this.rimLight.intensity = wPreset.rimIntensity;
    this.hemiLight.color.setHex(wPreset.hemiSky);
    this.hemiLight.intensity = wPreset.hemiIntensity;
    this.hubWeatherFlash = 0;
    this.spawnHubWeatherParticles();

    this.evaluateAchievements(false);
    this.hubData = buildHubMapScene(
      this.pendingSector,
      nextCfg.themeColor,
      this.renderer.capabilities.getMaxAnisotropy(),
      [...this.unlockedAchievements],
      this.rcUpgrades
    );
    this.scene.add(this.hubData.root);

    this.hubCommanderBuffUsed = false;
    this.hubMedicHealUsed = false;
    this.hubMechanicBuffUsed = false;
    this.hubDjBuffUsed = false;
    this.hubCoachBuffUsed = false;
    this.isHubDialogOpen = false;
    this.lastNearbyBall = null;
    this.activeSportMode = 'NONE';
    this.rcRace.active = false;
    this.player.rcRaceActive = false;
    this.parkourChestCooldown = 0;
    this.hubTpCooldown = 0;
    this.wishingCooldown = 0;
    this.danceStepCount = 0;
    this.emitRcRaceSnapshot();
    this.sportIsTournament = false;
    this.sportWager = 0;
    this.sportShotsTaken = 0;
    this.sportTournamentScore = 0;
    this.sportTournamentTimeLeft = 0;
    this.sportPhase = 'AIM_HEIGHT';
    this.sportResultText = '';

    this.resetHubBalls(false);
    this.emitHubSportsSnapshot();

    const isReturn = Boolean(opts?.fromMission);
    if (isReturn || this.pendingSector > 1) {
      this.player.shield = Math.min(this.player.maxShield, this.player.shield + 15);
    }

    this.hubEntryMode = isReturn ? 'RETURN' : 'INITIAL';
    this.hubEntryLandSparked = false;
    this.player.vx = 0;
    this.player.vy = 0;
    this.player.vz = 0;
    this.player.grounded = true;
    this.player.invincibleTimer = 0;

    if (isReturn) {
      // Hero emerges victoriously from the North Quantum Portal
      this.player.x = 0;
      this.player.y = 0.03;
      this.player.z = -24.2;
      this.player.facingX = 0;
      this.player.facingZ = 1;
      if (this.playerMesh) {
        this.playerMesh.visible = true;
        this.playerMesh.position.set(0, 0.85, -28.0);
        this.playerMesh.rotation.set(0, 0, 0);
      }
      if (this.hubData) {
        this.hubData.entryBeam.group.position.set(0, 0, -24.2);
        this.hubData.entryBeam.group.visible = true;
        const beamMat = this.hubData.entryBeam.core.material as THREE.MeshBasicMaterial;
        beamMat.color.setHex(0x34d399);
        beamMat.opacity = 0.34;
      }
      this.hubEntryTimer = 2.05;
      this.triggerHeroInteractAnim();
      this.camera.position.set(-4.8, 6.2, -16.2);
      this.camera.lookAt(0, 2.2, -28.5);
      this.spawnSparks(0, 1.5, -25.2, 34, 0x34d399);
      this.spawnSparks(0, 2.0, -24.2, 20, 0xfacc15);
      this.triggerPlazaFireworks(4);
      soundManager.playExtractionReturn();

      const subtitle =
        opts?.reasonLabel || `Regreso seguro a la Plaza Orbital · Siguiente: Sector ${this.pendingSector < 10 ? `0${this.pendingSector}` : this.pendingSector}`;
      this.callbacks.onTransitionEffect?.({
        phase: 'MISSION_RETURN',
        title: 'REGRESO A LA PLAZA ORBITAL',
        subtitle,
        accentHex: '#34d399',
        durationMs: 2050,
      });
      this.callbacks.onMessage(`¡Extracción completada! ${subtitle} (+15 Escudo)`, 'success');
    } else {
      // Dramatic Orbital Drop-Beam Entry into Central Plaza
      this.player.x = 0;
      this.player.y = 0.03;
      this.player.z = 6.2;
      this.player.facingX = 0;
      this.player.facingZ = -1;
      if (this.playerMesh) {
        this.playerMesh.visible = true;
        this.playerMesh.position.set(0, 4.8, 6.2);
        this.playerMesh.rotation.set(0, Math.PI, 0);
      }
      if (this.hubData) {
        this.hubData.entryBeam.group.position.set(0, 0, 6.2);
        this.hubData.entryBeam.group.visible = true;
        const beamMat = this.hubData.entryBeam.core.material as THREE.MeshBasicMaterial;
        beamMat.color.setHex(0x00f0ff);
        beamMat.opacity = 0.32;
      }
      this.hubEntryTimer = 1.95;
      this.camera.position.set(5.5, 17.8, 25.5);
      this.camera.lookAt(0, 1.6, -2.5);
      this.spawnSparks(0, 1.4, 6.2, 28, 0x00f0ff);
      soundManager.playSafeZoneChime();
      soundManager.playEntrySweep();

      this.callbacks.onTransitionEffect?.({
        phase: 'LOBBY_ENTER',
        title: 'PLAZA ORBITAL APEX CONECTADA',
        subtitle: `Operador ${this.player.playerName} desplegado · Tiendas, Hangar, Casino y Arenas activos`,
        accentHex: '#00f0ff',
        durationMs: 1950,
      });

      if (this.pendingSector === 1) {
        this.callbacks.onMessage('Plaza Orbital 3D: Conduce la Hoverbike, juega Torneos, Casino o entra al Portal', 'info');
      } else {
        this.callbacks.onMessage(`Plaza Orbital: Listo para Sector ${this.pendingSector}`, 'success');
      }
    }

    this.emitStatsSnapshot();
    this.setState('HUB_MAP');
  }

  public returnToHubFromCombat() {
    const label =
      this.player.combatMode === 'BOSS_RUSH'
        ? 'Extracción desde Boss Rush completada'
        : this.player.combatMode === 'SURVIVAL'
        ? `Extracción desde Arena (Oleada ${Math.max(1, this.player.survivalWave)})`
        : `Retorno táctico · Sector ${this.pendingSector < 10 ? `0${this.pendingSector}` : this.pendingSector}`;
    this.enterHubMap(this.pendingSector, {
      fromMission: true,
      reasonLabel: label,
    });
  }

  private beginPortalLaunch(
    kind: 'SECTOR' | 'BOSS_RUSH' | 'SURVIVAL' | 'STORY',
    chapter = 1
  ) {
    if (this.state !== 'HUB_MAP' || !this.hubData) {
      this.portalLaunchKind = kind;
      this.portalLaunchChapter = chapter;
      this.executePendingPortalLaunch();
      return;
    }
    this.isHubDialogOpen = false;
    this.activeSportMode = 'NONE';
    this.player.hoverbikeMounted = false;
    this.player.hoverbikeTurbo = false;
    this.player.hoverbikeSpeed = 0;
    this.portalLaunchKind = kind;
    this.portalLaunchChapter = chapter;
    this.portalLaunchDuration = 0.98;
    this.portalLaunchTimer = this.portalLaunchDuration;
    this.hubEntryTimer = 0;
    if (this.hubData.entryBeam) {
      this.hubData.entryBeam.group.visible = false;
    }

    const padded = this.pendingSector < 10 ? `0${this.pendingSector}` : `${this.pendingSector}`;
    const infoMap: Record<
      'SECTOR' | 'BOSS_RUSH' | 'SURVIVAL' | 'STORY',
      { title: string; subtitle: string; hex: string }
    > = {
      SECTOR: {
        title: `SALTO CUÁNTICO · SECTOR ${padded}`,
        subtitle: 'Acelerando vórtice espacial hacia la zona de combate...',
        hex: '#00f0ff',
      },
      BOSS_RUSH: {
        title: 'PORTAL DE ÉLITE · BOSS RUSH',
        subtitle: 'Enlazando arena directa contra los 8 Jefes Cyber...',
        hex: '#f43f5e',
      },
      SURVIVAL: {
        title: 'ARENA DE OLEADAS INFINITAS',
        subtitle: 'Abriendo brecha dimensional de alta intensidad...',
        hex: '#38bdf8',
      },
      STORY: {
        title: `MODO HISTORIA · CAPÍTULO ${chapter}`,
        subtitle: 'Rompiendo el cortafuegos central de APEX-40...',
        hex: '#fbbf24',
      },
    };
    const meta = infoMap[kind];
    soundManager.playPortalWarp();
    this.spawnSparks(0, 3.2, -28.6, 36, 0x00f0ff);
    this.spawnSparks(0, 3.2, -28.6, 20, 0xfbbf24);
    this.callbacks.onTransitionEffect?.({
      phase: 'PORTAL_WARP',
      title: meta.title,
      subtitle: meta.subtitle,
      accentHex: meta.hex,
      durationMs: 980,
    });
  }

  private executePendingPortalLaunch() {
    const kind = this.portalLaunchKind || 'SECTOR';
    const chapter = this.portalLaunchChapter || 1;
    this.portalLaunchKind = null;
    this.portalLaunchTimer = 0;
    if (this.camera && this.camera.fov !== 55) {
      this.camera.fov = 55;
      this.camera.updateProjectionMatrix();
    }

    if (kind === 'BOSS_RUSH') {
      this.startBossRushDirect();
    } else if (kind === 'SURVIVAL') {
      this.startSurvivalArenaDirect();
    } else if (kind === 'STORY') {
      this.startStoryModeDirect(chapter);
    } else {
      this.activeSportMode = 'NONE';
      this.player.hoverbikeMounted = false;
      this.player.hoverbikeTurbo = false;
      this.player.hoverbikeSpeed = 0;
      this.player.combatMode = 'SECTOR';
      this.clearHubScene();
      if (this.skylineMesh) {
        this.skylineMesh.visible = true;
      }
      this.loadLevel(this.pendingSector);
      this.setState('PLAYING');
      soundManager.startAmbientBGM();
    }
  }

  public launchMissionFromHub() {
    this.beginPortalLaunch('SECTOR');
  }

  public triggerHeroInteractAnim() {
    this.heroInteractTimer = 0.72;
  }

  public triggerNpcInteractAnim(id: HubInteractableId) {
    if (!this.hubData) return;
    const station = this.hubData.stations.find((st) => st.id === id);
    if (station?.npcGroup) {
      station.npcGroup.userData.interactAnimTimer = 1.05;
    }
  }

  public mountHoverbike() {
    if (!this.hubData || this.state !== 'HUB_MAP' || this.activeSportMode !== 'NONE') return;
    this.player.hoverbikeMounted = true;
    this.player.hoverbikeTurbo = false;
    this.player.hoverbikeSpeed = 0;
    this.player.isCrouching = false;
    this.player.grounded = true;
    this.player.y = 0.03;
    this.hoverbikeVel = 0;
    this.hoverbikeTilt = 0;
    soundManager.playHoverbikeTurbo();
    this.spawnSparks(this.hoverbikePos.x, 0.7, this.hoverbikePos.z, 18, 0x00f0ff);
    this.callbacks.onMessage('¡Hoverbike Cyber Activada! WASD conducir · [Shift] Turbo · [Espacio] Derrape · [E] Bajar', 'success');
    this.emitStatsSnapshot();
  }

  public dismountHoverbike() {
    if (!this.player.hoverbikeMounted) return;
    this.player.hoverbikeMounted = false;
    this.player.hoverbikeTurbo = false;
    this.player.hoverbikeSpeed = 0;
    this.hoverbikeVel = 0;
    this.hoverbikeTilt = 0;

    const sideX = Math.cos(this.hoverbikeHeading) * 1.65;
    const sideZ = -Math.sin(this.hoverbikeHeading) * 1.65;
    this.player.x = this.hoverbikePos.x + sideX;
    this.player.z = this.hoverbikePos.z + sideZ;
    const dCenter = Math.hypot(this.player.x, this.player.z);
    if (dCenter > 125.0) {
      this.player.x *= 125.0 / dCenter;
      this.player.z *= 125.0 / dCenter;
    }
    this.player.y = 0.03;
    this.player.vx = 0;
    this.player.vz = 0;
    this.player.grounded = true;
    if (this.playerMesh) {
      this.playerMesh.rotation.z = 0;
      this.playerMesh.rotation.x = 0;
      this.playerMesh.position.set(this.player.x, this.player.y, this.player.z);
    }
    if (this.hubData?.drivableHoverbike) {
      this.hubData.drivableHoverbike.rotation.z = 0;
      this.hubData.drivableHoverbike.rotation.x = 0;
    }
    soundManager.playClick();
    this.callbacks.onMessage('Has desmontado de la Hoverbike', 'info');
    this.emitStatsSnapshot();
  }

  private markPlazaDiscovery(key: string) {
    if (!this.explorerVisited.has(key)) {
      this.explorerVisited.add(key);
      this.incrementContractProgress('EXPLORER_PLAZA', 1);
    }
  }

  public triggerHubInteract(id: HubInteractableId) {
    this.triggerHeroInteractAnim();
    this.triggerNpcInteractAnim(id);
    if (id === 'SHOP_KIOSK') {
      this.callbacks.onOpenShopTab?.('SUITS');
      this.setState('SHOP');
    } else if (id === 'SHOE_SHOP') {
      this.callbacks.onOpenShopTab?.('SHOES');
      this.setState('SHOP');
    } else if (id === 'CASINO') {
      this.callbacks.onOpenCasino?.();
    } else if (id === 'UPGRADE_LAB') {
      this.callbacks.onOpenUpgrades?.();
    } else if (id === 'HOVERBIKE_DOCK') {
      if (this.player.hoverbikeMounted) {
        this.dismountHoverbike();
      } else {
        this.mountHoverbike();
      }
    } else if (id === 'SOCCER_COURT') {
      this.enterSoccerPenaltyMode();
    } else if (id === 'BASKET_COURT') {
      this.enterBasketShootoutMode();
    } else if (id === 'RC_TRACK') {
      this.markPlazaDiscovery('RC_TRACK');
      if (this.callbacks.onOpenRcGarage) {
        this.callbacks.onOpenRcGarage();
      } else {
        this.startRcRace();
      }
    } else if (id === 'STORY_ARCHIVE') {
      this.markPlazaDiscovery('STORY_ARCHIVE');
      this.callbacks.onOpenStoryArchive?.();
    } else if (id === 'NEXUS_CAFE') {
      this.markPlazaDiscovery('NEXUS_CAFE');
      this.cafeSpeedTimer = 45.0;
      this.player.cafeSpeedTimer = 45.0;
      this.player.shield = Math.min(this.player.maxShield, this.player.shield + 15);
      soundManager.playPowerupPickup();
      this.spawnSparks(28, 1.3, -33, 22, 0xfbbf24);
      this.callbacks.onMessage('☕ ¡Espresso Turbo de Nexo Café! +22% Velocidad en la Plaza (45s) y +15 Escudo', 'success');
      this.emitStatsSnapshot();
    } else if (id === 'WISHING_FOUNTAIN') {
      if (this.wishingCooldown > 0) {
        this.callbacks.onMessage('La Fuente Cuántica está recargando su pulso estelar...', 'info');
        return;
      }
      if (this.player.coins < 10) {
        this.callbacks.onMessage('Necesitas 10 🪙 para lanzar una moneda a la Fuente', 'warn');
        return;
      }
      this.player.coins -= 10;
      this.wishingCooldown = 2.5;
      this.markPlazaDiscovery('WISHING_FOUNTAIN');
      const roll = Math.random();
      if (roll < 0.28) {
        this.player.coins += 35;
        soundManager.playCoin(5);
        this.triggerPlazaFireworks(3);
        this.callbacks.onMessage('⛲ ¡DESEO CUMPLIDO! La Fuente multiplicó tu ofrenda: +35 🪙', 'success');
      } else if (roll < 0.54) {
        this.player.hp = Math.min(this.player.maxHp, this.player.hp + 45);
        soundManager.playEquip();
        this.callbacks.onMessage('⛲ ¡Bendición Vital! +45 HP restaurados en la Fuente', 'success');
      } else if (roll < 0.80) {
        this.player.shield = Math.min(this.player.maxShield, this.player.shield + 45);
        soundManager.playShieldRecharge();
        this.callbacks.onMessage('⛲ ¡Aura Orbital! +45 Escudo cargado en la Fuente', 'success');
      } else {
        this.player.apexCharge = Math.min(100, this.player.apexCharge + 45);
        soundManager.playApexUltimate();
        this.callbacks.onMessage('⛲ ¡Deseo Estelar! +45% Energía Definitiva APEX', 'success');
      }
      this.spawnSparks(0, 1.5, -2.0, 26, 0x38bdf8);
      this.emitStatsSnapshot();
    } else if (id === 'PARKOUR_CHEST') {
      if (this.parkourChestCooldown > 0) {
        this.callbacks.onMessage(`Cofre en enfriamiento (${Math.ceil(this.parkourChestCooldown)}s)...`, 'info');
        return;
      }
      if (this.player.y < 5.0) {
        this.callbacks.onMessage('¡Sube por los escalones neón hasta la cima (6m) para abrir el Cofre Dorado!', 'warn');
        return;
      }
      this.markPlazaDiscovery('PARKOUR_CHEST');
      this.parkourChestCooldown = 18.0;
      this.parkourChestsClaimed += 1;
      this.player.parkourChestsClaimed = this.parkourChestsClaimed;
      this.player.coins += 60;
      this.player.score += 500;
      soundManager.playCasinoWin(true);
      this.triggerPlazaFireworks(4);
      this.spawnSparks(-44, 7.2, 15, 28, 0xfacc15);
      this.evaluateAchievements(true);
      this.callbacks.onMessage('🏆 ¡COFRE PARKOUR SKYWALK ABIERTO! +60 🪙 y +500 PTS', 'success');
      this.emitStatsSnapshot();
    } else if (id === 'MISSION_PORTAL') {
      if (this.callbacks.onOpenPortalModal) {
        this.callbacks.onOpenPortalModal();
      } else {
        this.launchMissionFromHub();
      }
    } else if (id === 'ACHIEVEMENTS_HALL') {
      this.callbacks.onOpenAchievements?.();
    } else {
      this.callbacks.onHubInteract?.(id);
    }
  }

  public canClaimNpcBuff(npcId: HubInteractableId): boolean {
    switch (npcId) {
      case 'NPC_COMMANDER':
        return !this.hubCommanderBuffUsed;
      case 'NPC_MEDIC':
        return !this.hubMedicHealUsed;
      case 'NPC_MECHANIC':
        return !this.hubMechanicBuffUsed;
      case 'NPC_DJ':
        return !this.hubDjBuffUsed;
      case 'NPC_COACH':
        return !this.hubCoachBuffUsed;
      default:
        return false;
    }
  }

  public canClaimCommanderShield(): boolean {
    return !this.hubCommanderBuffUsed;
  }

  public claimCommanderShield(): boolean {
    if (this.hubCommanderBuffUsed) return false;
    this.hubCommanderBuffUsed = true;
    this.player.shield = Math.min(this.player.maxShield, this.player.shield + 25);
    this.triggerHeroInteractAnim();
    this.triggerNpcInteractAnim('NPC_COMMANDER');
    soundManager.playShieldRecharge();
    this.emitStatsSnapshot();
    this.callbacks.onMessage('+25 Escudo Táctico otorgado por Comandante Vance', 'success');
    return true;
  }

  public canClaimMedicHeal(): boolean {
    return !this.hubMedicHealUsed;
  }

  public claimMedicHeal(): boolean {
    if (this.hubMedicHealUsed) return false;
    this.hubMedicHealUsed = true;
    this.player.hp = Math.min(this.player.maxHp, this.player.hp + 35);
    this.triggerHeroInteractAnim();
    this.triggerNpcInteractAnim('NPC_MEDIC');
    soundManager.playEquip();
    this.emitStatsSnapshot();
    this.callbacks.onMessage('+35 HP Nanogel aplicado por Dra. Elena', 'success');
    return true;
  }

  public claimMechanicBomb(): boolean {
    if (this.hubMechanicBuffUsed) return false;
    this.hubMechanicBuffUsed = true;
    this.triggerHeroInteractAnim();
    this.triggerNpcInteractAnim('NPC_MECHANIC');
    if (this.player.bombsCount < this.player.maxBombs) {
      this.player.bombsCount++;
      soundManager.playEquip();
      this.callbacks.onMessage('+1 Bomba Cuántica obsequiada por Meka-R9', 'success');
    } else {
      this.player.coins += 25;
      soundManager.playCoin(2);
      this.callbacks.onMessage('+25 Nano-Créditos de chatarra entregados por Meka-R9', 'success');
    }
    this.emitStatsSnapshot();
    return true;
  }

  public claimDjTip(): boolean {
    if (this.hubDjBuffUsed) return false;
    this.hubDjBuffUsed = true;
    this.player.coins += 15;
    this.player.score += 120;
    this.triggerHeroInteractAnim();
    this.triggerNpcInteractAnim('NPC_DJ');
    soundManager.playCoin(3);
    this.emitStatsSnapshot();
    this.callbacks.onMessage('+15 Nano-Créditos VIP cortesía de DJ Nova', 'success');
    return true;
  }

  public claimCoachBoost(): boolean {
    if (this.hubCoachBuffUsed) return false;
    this.hubCoachBuffUsed = true;
    this.player.shield = Math.min(this.player.maxShield, this.player.shield + 20);
    this.player.hp = Math.min(this.player.maxHp, this.player.hp + 15);
    this.triggerHeroInteractAnim();
    this.triggerNpcInteractAnim('NPC_COACH');
    soundManager.playShieldRecharge();
    this.emitStatsSnapshot();
    this.callbacks.onMessage('+20 Escudo y +15 HP Atlético de Entrenador Bolt', 'success');
    return true;
  }

  public resetHubBalls(notify = true) {
    if (!this.hubData) return;
    const sc = this.hubData.soccerCourt;
    const bc = this.hubData.basketCourt;

    this.soccerBallState = {
      x: sc.cx,
      y: 0.38,
      z: sc.cz,
      vx: 0,
      vy: 0,
      vz: 0,
      resetTimer: 0,
    };
    this.hubData.soccerBall.position.set(sc.cx, 0.38, sc.cz);

    this.basketBallState = {
      x: bc.cx,
      y: 0.34,
      z: bc.cz,
      vx: 0,
      vy: 0,
      vz: 0,
      resetTimer: 0,
      prevY: 0.34,
      scoredCooldown: 0,
    };
    this.hubData.basketball.position.set(bc.cx, 0.34, bc.cz);

    if (notify) {
      soundManager.playClick();
      this.callbacks.onMessage('Balones de Fútbol y Básquet reiniciados al centro', 'info');
    }
  }

  // --- Casino Cyber-Royale Spin & Multiplier Economy ---
  public placeCasinoBet(cost: number): boolean {
    if (cost <= 0 || this.player.coins < cost) {
      this.callbacks.onMessage(`Necesitas ${cost} 🪙 para apostar en esta mesa`, 'warn');
      return false;
    }
    this.player.coins -= cost;
    soundManager.playCasinoBet();
    this.emitStatsSnapshot();
    return true;
  }

  public resolveCasinoMultiplierWin(bet: number, multiplier: number): number {
    const payout = Math.round(bet * multiplier);
    if (payout > 0) {
      this.player.coins += payout;
    }
    if (multiplier >= 2) {
      this.casinoWins += 1;
      this.player.score += payout * 5;
      soundManager.playCasinoWin(multiplier >= 3);
      if (this.state === 'HUB_MAP') {
        this.triggerPlazaFireworks(multiplier >= 3 ? 5 : 3);
      }
      this.callbacks.onMessage(`¡MULTIPLICADOR x${multiplier}! Premio acreditado: +${payout} 🪙`, 'success');
    } else if (multiplier > 0) {
      soundManager.playCoin(2);
      this.callbacks.onMessage(`Retorno x${multiplier}: +${payout} 🪙 recuperados`, 'info');
    } else {
      soundManager.playPlayerHurt();
      this.callbacks.onMessage(`x0 — Apuesta de ${bet} 🪙 perdida. ¡Suma progreso al Bono VIP!`, 'warn');
    }
    this.evaluateAchievements(true);
    this.emitStatsSnapshot();
    return payout;
  }

  public resolveCasinoItemWin(
    kind: 'WEAPON' | 'SHOES' | 'SUIT',
    itemId: string,
    paidCost: number
  ): { status: 'UNLOCKED' | 'DUPLICATE' | 'ERROR'; refund?: number; name?: string } {
    if (kind === 'WEAPON') {
      const wKey = itemId as WeaponType;
      const w = this.weapons[wKey];
      if (!w) return { status: 'ERROR' };
      if (w.unlocked || this.player.unlockedWeapons.includes(wKey)) {
        const refund = Math.round(paidCost * 0.65);
        this.player.coins += refund;
        soundManager.playCoin(2);
        this.emitStatsSnapshot();
        this.callbacks.onMessage(`Repetido: ${w.name} — Reembolso VIP +${refund} 🪙`, 'info');
        return { status: 'DUPLICATE', refund, name: w.name };
      }
      w.unlocked = true;
      this.casinoWins += 1;
      this.player.unlockedWeapons.push(wKey);
      this.setWeapon(wKey);
      soundManager.playCasinoWin(!!w.casinoExclusive);
      if (this.state === 'HUB_MAP') this.triggerPlazaFireworks(4);
      this.evaluateAchievements(true);
      this.emitStatsSnapshot();
      this.callbacks.onMessage(`¡PREMIO CASINO! Arma ${w.name} desbloqueada y equipada`, 'success');
      return { status: 'UNLOCKED', name: w.name };
    }

    if (kind === 'SHOES') {
      const shoe = this.shoes.find((s) => s.id === itemId);
      if (!shoe) return { status: 'ERROR' };
      if (shoe.unlocked) {
        const refund = Math.round(paidCost * 0.65);
        this.player.coins += refund;
        soundManager.playCoin(2);
        this.emitStatsSnapshot();
        this.callbacks.onMessage(`Repetido: ${shoe.name} — Reembolso VIP +${refund} 🪙`, 'info');
        return { status: 'DUPLICATE', refund, name: shoe.name };
      }
      shoe.unlocked = true;
      this.casinoWins += 1;
      this.applyShoe(shoe.id);
      soundManager.playCasinoWin(!!shoe.casinoExclusive);
      if (this.state === 'HUB_MAP') this.triggerPlazaFireworks(4);
      this.evaluateAchievements(true);
      this.emitStatsSnapshot();
      this.callbacks.onMessage(`¡PREMIO CASINO! Calzado ${shoe.name} desbloqueado y equipado`, 'success');
      return { status: 'UNLOCKED', name: shoe.name };
    }

    const suit = this.suits.find((s) => s.id === itemId);
    if (!suit) return { status: 'ERROR' };
    if (suit.unlocked) {
      const refund = Math.round(paidCost * 0.65);
      this.player.coins += refund;
      soundManager.playCoin(2);
      this.emitStatsSnapshot();
      this.callbacks.onMessage(`Repetido: ${suit.name} — Reembolso VIP +${refund} 🪙`, 'info');
      return { status: 'DUPLICATE', refund, name: suit.name };
    }
    suit.unlocked = true;
    this.casinoWins += 1;
    this.applySuit(suit.id, false);
    soundManager.playCasinoWin(!!suit.casinoExclusive);
    if (this.state === 'HUB_MAP') this.triggerPlazaFireworks(5);
    this.evaluateAchievements(true);
    this.emitStatsSnapshot();
    this.callbacks.onMessage(`¡PREMIO CASINO! Traje ${suit.name} desbloqueado y equipado`, 'success');
    return { status: 'UNLOCKED', name: suit.name };
  }

  public grantCasinoVipCashback(amount = 40) {
    this.player.coins += amount;
    soundManager.playCasinoWin(false);
    this.callbacks.onMessage(`¡BONO SUERTE VIP! +${amount} 🪙 cashback acreditados`, 'success');
    this.emitStatsSnapshot();
  }

  public casinoMultiplyCoins(bet: number, multiplier: number): boolean {
    if (!this.placeCasinoBet(bet)) return false;
    this.resolveCasinoMultiplierWin(bet, multiplier);
    return true;
  }

  public casinoSpinItem(
    kind: 'WEAPON' | 'SHOES' | 'SUIT',
    itemId: string,
    cost: number
  ): { status: 'UNLOCKED' | 'DUPLICATE' | 'ERROR'; refund?: number; name?: string } {
    if (!this.placeCasinoBet(cost)) return { status: 'ERROR' };
    return this.resolveCasinoItemWin(kind, itemId, cost);
  }

  // --- Interactive 3D Sports Shootouts (Soccer Penalties vs Goalkeeper & Uncontested Basketball) ---
  private readonly BASKET_SPOTS = [
    { xOffset: -2.0, zOffset: 0.0, label: 'TIRO LIBRE (2 PTS)', isThree: false },
    { xOffset: -3.8, zOffset: -1.8, label: 'MEDIA DISTANCIA (2 PTS)', isThree: false },
    { xOffset: -6.2, zOffset: 0.0, label: 'TRIPLE CENTRO (3 PTS)', isThree: true },
    { xOffset: -5.4, zOffset: 3.1, label: 'TRIPLE ESQUINA (3 PTS)', isThree: true },
  ];

  public emitHubSportsSnapshot() {
    const spot = this.BASKET_SPOTS[this.basketSpotIdx % this.BASKET_SPOTS.length];
    this.callbacks.onHubSportsUpdate?.({
      soccerGoals: this.soccerGoals,
      soccerSaves: this.soccerSaves,
      basketPoints: this.basketPoints,
      nearbyBall: this.lastNearbyBall,
      activeMode: this.activeSportMode,
      phase: this.sportPhase,
      heightGauge: this.sportHeightGauge,
      powerGauge: this.sportPowerGauge,
      lockedHeight: this.sportLockedHeight,
      lockedPower: this.sportLockedPower,
      aimOffset: this.sportAimOffset,
      basketZoneLabel: spot.label,
      basketIsThree: spot.isThree,
      lastResultText: this.sportResultText,
      lastResultSuccess: this.sportResultSuccess,
      isTournament: this.sportIsTournament,
      wager: this.sportWager,
      tournamentShotsTaken: this.sportShotsTaken,
      tournamentShotsMax: this.sportShotsMax,
      tournamentScore: this.sportTournamentScore,
      tournamentTimeLeft: this.sportTournamentTimeLeft,
    });
  }

  public enterSoccerPenaltyMode() {
    if (!this.hubData || this.state !== 'HUB_MAP') return;
    if (this.player.hoverbikeMounted) this.dismountHoverbike();
    this.activeSportMode = 'SOCCER_PENALTY';
    this.sportIsTournament = false;
    this.sportWager = 0;
    this.sportShotsTaken = 0;
    this.sportTournamentScore = 0;
    this.sportResultText = '';
    this.sportAimOffset = 0;
    this.keeperAnimState = 'PENALTY_STANCE';
    this.keeperAnimTimer = 0;
    this.prepareNextSportShot();
    soundManager.playWhistle();
    this.callbacks.onMessage('¡TANDA DE PENALES! Apunta, fija ALTURA y FUERZA — o apuesta en Torneo Oficial', 'info');
  }

  public startSoccerTournament(wager: number): boolean {
    if (!this.hubData || this.state !== 'HUB_MAP') return false;
    if (wager <= 0 || this.player.coins < wager) {
      this.callbacks.onMessage(`Necesitas ${wager} 🪙 para apostar en la Tanda de Penales`, 'warn');
      return false;
    }
    if (this.player.hoverbikeMounted) this.dismountHoverbike();
    this.player.coins -= wager;
    this.activeSportMode = 'SOCCER_PENALTY';
    this.sportIsTournament = true;
    this.sportWager = wager;
    this.sportShotsTaken = 0;
    this.sportShotsMax = 5;
    this.sportTournamentScore = 0;
    this.sportTournamentTimeLeft = 0;
    this.sportResultText = `TORNEO 5 PENALES · APUESTA ${wager} 🪙`;
    this.sportResultSuccess = true;
    this.sportAimOffset = 0;
    this.keeperAnimState = 'PENALTY_STANCE';
    this.keeperAnimTimer = 0;
    soundManager.playCasinoBet();
    soundManager.playWhistle();
    this.prepareNextSportShot();
    this.emitStatsSnapshot();
    this.emitHubSportsSnapshot();
    this.callbacks.onMessage(`¡Torneo de 5 Penales iniciado! Apuesta: ${wager} 🪙 · 3+ Goles = x2.2 | 5/5 = x3.5`, 'success');
    return true;
  }

  public enterBasketShootoutMode() {
    if (!this.hubData || this.state !== 'HUB_MAP') return;
    if (this.player.hoverbikeMounted) this.dismountHoverbike();
    this.activeSportMode = 'BASKET_SHOOTOUT';
    this.sportIsTournament = false;
    this.sportWager = 0;
    this.sportTournamentScore = 0;
    this.sportTournamentTimeLeft = 0;
    this.sportResultText = '';
    this.basketSpotIdx = 0;
    this.prepareNextSportShot();
    soundManager.playWhistle();
    this.callbacks.onMessage('¡TIROS DE BÁSQUET! Mide ALTURA y FUERZA — o inicia Contrarreloj con Apuesta', 'info');
  }

  public startBasketTournament(wager: number): boolean {
    if (!this.hubData || this.state !== 'HUB_MAP') return false;
    if (wager <= 0 || this.player.coins < wager) {
      this.callbacks.onMessage(`Necesitas ${wager} 🪙 para apostar en el Contrarreloj de Triples`, 'warn');
      return false;
    }
    if (this.player.hoverbikeMounted) this.dismountHoverbike();
    this.player.coins -= wager;
    this.activeSportMode = 'BASKET_SHOOTOUT';
    this.sportIsTournament = true;
    this.sportWager = wager;
    this.sportShotsTaken = 0;
    this.sportTournamentScore = 0;
    this.sportTournamentTimeLeft = 45.0;
    this.basketSpotIdx = 2; // Start at 3-point arc!
    this.sportResultText = `CONTRARRELOJ 45s · APUESTA ${wager} 🪙`;
    this.sportResultSuccess = true;
    soundManager.playCasinoBet();
    soundManager.playWhistle();
    this.prepareNextSportShot();
    this.emitStatsSnapshot();
    this.emitHubSportsSnapshot();
    this.callbacks.onMessage(`¡Contrarreloj 45s! 12+ pts = x2.2 | 20+ pts = x3.5 (Apuesta ${wager} 🪙)`, 'success');
    return true;
  }

  public exitSportMode() {
    if (this.activeSportMode === 'NONE') return;
    this.activeSportMode = 'NONE';
    this.sportIsTournament = false;
    this.sportWager = 0;
    this.sportShotsTaken = 0;
    this.sportTournamentScore = 0;
    this.sportTournamentTimeLeft = 0;
    this.sportPhase = 'AIM_HEIGHT';
    this.sportResultText = '';
    this.keeperAnimState = 'IDLE_READY';
    this.keeperAnimTimer = 0;
    if (this.hubData) {
      const sc = this.hubData.soccerCourt;
      this.hubData.goalkeeperMesh.position.set(sc.cx - sc.halfW + 0.65, 0.03, sc.cz);
      this.hubData.goalkeeperMesh.rotation.set(0, Math.PI / 2, 0);
      this.hubData.goalTargetRing.visible = false;
      this.resetHubBalls(false);
    }
    this.emitHubSportsSnapshot();
    soundManager.playClick();
    this.callbacks.onMessage('Has salido del modo deportivo', 'info');
  }

  public setSportAimOffset(offset: number) {
    this.sportAimOffset = THREE.MathUtils.clamp(offset, -1, 1);
    this.emitHubSportsSnapshot();
  }

  private prepareNextSportShot() {
    if (!this.hubData) return;
    this.sportPhase = 'AIM_HEIGHT';
    this.sportHeightGauge = 0.2;
    this.sportHeightDir = 1;
    this.sportPowerGauge = 0.2;
    this.sportPowerDir = 1;
    this.sportBallHandled = false;
    this.keeperDiveTimer = 0;
    this.keeperDiveSide = 0;
    this.keeperAnimState = this.activeSportMode === 'SOCCER_PENALTY' ? 'PENALTY_STANCE' : 'IDLE_READY';
    this.keeperAnimTimer = 0;

    if (this.activeSportMode === 'SOCCER_PENALTY') {
      const sc = this.hubData.soccerCourt;
      const spotX = sc.cx - 2.6;
      const spotZ = sc.cz;
      this.soccerBallState = { x: spotX, y: 0.38, z: spotZ, vx: 0, vy: 0, vz: 0, resetTimer: 0 };
      this.hubData.soccerBall.position.set(spotX, 0.38, spotZ);
      this.player.x = spotX + 1.65;
      this.player.y = 0.03;
      this.player.z = spotZ + 0.2;
      this.player.vx = 0;
      this.player.vz = 0;
      if (this.playerMesh) {
        this.playerMesh.position.set(this.player.x, 0.03, this.player.z);
        this.playerMesh.rotation.y = -Math.PI / 2;
      }
      this.hubData.goalkeeperMesh.position.set(sc.cx - sc.halfW + 0.65, 0.03, sc.cz);
      this.hubData.goalkeeperMesh.rotation.set(0, Math.PI / 2, 0);
    } else if (this.activeSportMode === 'BASKET_SHOOTOUT') {
      const bc = this.hubData.basketCourt;
      const spot = this.BASKET_SPOTS[this.basketSpotIdx % this.BASKET_SPOTS.length];
      const px = bc.cx + spot.xOffset + 2.2;
      const pz = bc.cz + spot.zOffset;
      this.player.x = px;
      this.player.y = 0.03;
      this.player.z = pz;
      this.player.vx = 0;
      this.player.vz = 0;
      if (this.playerMesh) {
        this.playerMesh.position.set(px, 0.03, pz);
        this.playerMesh.rotation.y = Math.atan2(bc.hoopEastX - px, bc.hoopZ - pz);
      }
      const ballX = px + 0.55;
      const ballZ = pz;
      this.basketBallState = {
        x: ballX,
        y: 1.35,
        z: ballZ,
        vx: 0,
        vy: 0,
        vz: 0,
        resetTimer: 0,
        prevY: 1.35,
        scoredCooldown: 0,
      };
      this.hubData.basketball.position.set(ballX, 1.35, ballZ);
    }
    this.emitHubSportsSnapshot();
  }

  public confirmSportAction() {
    if (this.activeSportMode === 'NONE' || !this.hubData) return;

    if (this.sportPhase === 'AIM_HEIGHT') {
      this.sportLockedHeight = this.sportHeightGauge;
      this.sportPhase = 'AIM_POWER';
      this.sportPowerGauge = 0.15;
      this.sportPowerDir = 1;
      soundManager.playClick();
      this.emitHubSportsSnapshot();
      return;
    }

    if (this.sportPhase === 'AIM_POWER') {
      this.sportLockedPower = this.sportPowerGauge;
      this.sportPhase = 'IN_FLIGHT';
      this.sportFlightTimeout = 2.6;
      this.sportBallHandled = false;
      this.triggerHeroInteractAnim();

      if (this.activeSportMode === 'SOCCER_PENALTY') {
        const sc = this.hubData.soccerCourt;
        const sb = this.soccerBallState;
        const targetX = sc.cx - sc.halfW + 0.15;
        const targetZ = sc.cz + this.sportAimOffset * (sc.goalHalfW + 0.35);
        const speedHoriz = THREE.MathUtils.lerp(11.5, 23.0, this.sportLockedPower) * (0.92 + 0.08 * this.activeShoe.kickMultiplier);
        const dx = targetX - sb.x;
        const dz = targetZ - sb.z;
        const dist = Math.hypot(dx, dz) || 1;
        const flightT = dist / speedHoriz;
        const targetY = 0.38 + this.sportLockedHeight * (sc.goalHeight + 0.65);
        const g = 18.0;

        sb.vx = (dx / dist) * speedHoriz;
        sb.vz = (dz / dist) * speedHoriz;
        sb.vy = (targetY - sb.y + 0.5 * g * flightT * flightT) / flightT;

        // Elite Predictive Goalkeeper AI: 80-93% shot-reading across big goalposts!
        const readChance = Math.min(0.93, 0.80 + this.soccerGoals * 0.02);
        const absAim = Math.abs(this.sportAimOffset);
        if (absAim < 0.34) {
          this.keeperDiveSide = this.sportAimOffset === 0 ? 0 : this.sportAimOffset > 0 ? 1 : -1;
          this.keeperDiveSpreadZ = Math.abs(this.sportAimOffset) * 0.72;
        } else if (Math.random() < readChance) {
          this.keeperDiveSide = this.sportAimOffset > 0 ? 1 : -1;
          this.keeperDiveSpreadZ = THREE.MathUtils.lerp(1.55, 2.38, Math.min(1, absAim));
        } else {
          this.keeperDiveSide = Math.random() < 0.35 ? 0 : (this.sportAimOffset > 0 ? -1 : 1);
          this.keeperDiveSpreadZ = 1.95;
        }
        this.keeperDiveTargetY = THREE.MathUtils.clamp(targetY * 0.78, 0.42, 2.35);
        this.keeperDiveTimer = 1.15;
        this.keeperAnimState = 'DIVING';
        this.keeperAnimTimer = 1.15;
        this.heroKickTimer = 0.36;

        soundManager.playJump(false);
        this.spawnSparks(sb.x, sb.y, sb.z, 10, 0x10b981);
      } else {
        const bc = this.hubData.basketCourt;
        const bb = this.basketBallState;
        const dxH = bc.hoopEastX - bb.x;
        const dzH = bc.hoopZ - bb.z;
        const horizDist = Math.hypot(dxH, dzH) || 1;

        // Height controls arc steepness (flight duration); Power controls distance accuracy (0.50 = sweet spot!)
        const idealFlight = 0.62 + horizDist * 0.055;
        const flightT = idealFlight * THREE.MathUtils.lerp(0.72, 1.38, this.sportLockedHeight);
        const shoeAssist = Math.min(0.18, (this.activeShoe.kickMultiplier - 1) * 0.12);
        const powerError = (this.sportLockedPower - 0.54) * (1 - shoeAssist);
        const reachScale = 1 + powerError * 0.58;
        const arcBoost = (this.sportLockedHeight - 0.5) * 1.3;
        const g = 19.5;
        const dyH = bc.hoopY + 0.25 + arcBoost - bb.y;

        bb.vx = (dxH * reachScale) / flightT;
        bb.vz = (dzH * reachScale) / flightT;
        bb.vy = (dyH + 0.5 * g * flightT * flightT) / flightT;
        bb.prevY = bb.y;
        this.player.vy = 4.5;
        this.player.grounded = false;

        soundManager.playJump(true);
        this.spawnSparks(bb.x, bb.y, bb.z, 10, 0xf97316);
      }
      this.emitHubSportsSnapshot();
    }
  }

  // --- Suit, Shoe, Weapon Mesh & Companion Drone Customization ---
  private rebuildPlayerMesh() {
    const prevRotY = this.playerMesh ? this.playerMesh.rotation.y : 0;
    if (this.playerMesh) {
      this.scene.remove(this.playerMesh);
    }
    this.playerMesh = createPlayerMesh(this.activeSuit, this.activeShoe, this.player.currentWeapon);
    if (this.titleLobbyData) {
      this.playerMesh.position.set(
        this.titleLobbyData.pedestalX,
        this.titleLobbyData.pedestalY,
        this.titleLobbyData.pedestalZ
      );
      this.playerMesh.rotation.y = prevRotY;
      this.playerMesh.visible = this.titleShowcaseKey === 'HERO';
    } else {
      this.playerMesh.position.set(this.player.x, this.player.y, this.player.z);
      this.playerMesh.rotation.y = prevRotY;
    }
    this.scene.add(this.playerMesh);
  }

  private getWeaponClipMax(wType: WeaponType): number {
    switch (wType) {
      case 'PISTOL': return 15;
      case 'SMG': return 32;
      case 'BLASTER': return 20;
      case 'SPREAD': return 8;
      case 'RAIL': return 6;
      case 'ROCKET': return 4;
      case 'TESLA_BEAM': return 26;
      case 'PLASMA_CANNON': return 6;
      case 'ANTIMATTER': return 3;
      case 'CRYO_SHARD': return 16;
      case 'SOLAR_FLARE': return 10;
      case 'CHAIN_VOLT': return 18;
      case 'GRAV_PULSE': return 12;
      case 'GAMMA_RAY': return 8;
      case 'QUANTUM_DEVASTATOR': return 5;
      case 'CASINO_JACKPOT': return 24;
      case 'CASINO_ROYAL_FLUSH': return 10;
      case 'CASINO_MIDAS_OMEGA': return 5;
      default: return 20;
    }
  }

  private getWeaponReloadTime(wType: WeaponType): number {
    switch (wType) {
      case 'PISTOL': return 0.65;
      case 'SMG': return 0.80;
      case 'BLASTER': return 0.72;
      case 'SPREAD': return 0.90;
      case 'RAIL': return 0.98;
      case 'ROCKET': return 1.08;
      case 'TESLA_BEAM': return 0.84;
      case 'PLASMA_CANNON': return 1.02;
      case 'ANTIMATTER': return 1.12;
      case 'CRYO_SHARD': return 0.78;
      case 'SOLAR_FLARE': return 0.88;
      case 'CHAIN_VOLT': return 0.80;
      case 'GRAV_PULSE': return 0.86;
      case 'GAMMA_RAY': return 0.95;
      case 'QUANTUM_DEVASTATOR': return 1.08;
      case 'CASINO_JACKPOT': return 0.75;
      case 'CASINO_ROYAL_FLUSH': return 0.92;
      case 'CASINO_MIDAS_OMEGA': return 1.10;
      default: return 0.78;
    }
  }

  private getWeaponDeployTime(wType: WeaponType): number {
    switch (wType) {
      case 'PISTOL': return 0.28;
      case 'SMG':
      case 'CRYO_SHARD':
      case 'CHAIN_VOLT': return 0.34;
      case 'SPREAD':
      case 'BLASTER':
      case 'CASINO_JACKPOT':
      case 'GRAV_PULSE': return 0.38;
      case 'RAIL':
      case 'GAMMA_RAY':
      case 'CASINO_ROYAL_FLUSH':
      case 'TESLA_BEAM': return 0.44;
      default: return 0.50;
    }
  }

  private getWeaponHeatGain(wType: WeaponType): number {
    switch (wType) {
      case 'PISTOL': return 0.08;
      case 'SMG': return 0.055;
      case 'BLASTER': return 0.09;
      case 'SPREAD': return 0.19;
      case 'RAIL':
      case 'GAMMA_RAY': return 0.26;
      case 'ROCKET':
      case 'PLASMA_CANNON': return 0.30;
      case 'ANTIMATTER':
      case 'QUANTUM_DEVASTATOR':
      case 'CASINO_MIDAS_OMEGA': return 0.36;
      case 'SOLAR_FLARE': return 0.24;
      case 'TESLA_BEAM': return 0.075;
      default: return 0.12;
    }
  }

  private syncWeaponHudFields() {
    const wType = this.player.currentWeapon;
    const maxAmmo = this.getWeaponClipMax(wType);
    if (this.weaponAmmoMap[wType] === undefined) {
      this.weaponAmmoMap[wType] = maxAmmo;
    }
    this.player.ammo = Math.max(0, Math.min(maxAmmo, this.weaponAmmoMap[wType] ?? maxAmmo));
    this.player.maxAmmo = maxAmmo;
    this.player.reloading = this.heroReloadTimer > 0;
    this.player.reloadProgress =
      this.heroReloadTimer > 0 && this.heroReloadMax > 0
        ? Math.max(0, Math.min(1, 1 - this.heroReloadTimer / this.heroReloadMax))
        : 0;
    this.player.weaponHeat = Math.round(Math.max(0, Math.min(1, this.weaponHeatLevel)) * 100);
  }

  private refillAllWeaponMags() {
    (Object.keys(WEAPONS) as WeaponType[]).forEach((wt) => {
      this.weaponAmmoMap[wt] = this.getWeaponClipMax(wt);
    });
    this.heroReloadTimer = 0;
    this.weaponHeatLevel = 0;
    this.syncWeaponHudFields();
  }

  public triggerWeaponDeploy(playSfx = true) {
    const wType = this.player.currentWeapon;
    const dur = this.getWeaponDeployTime(wType);
    this.heroDeployMax = dur;
    this.heroDeployTimer = dur;
    this.heroReloadTimer = 0;
    this.weaponHeatLevel = Math.max(0, this.weaponHeatLevel * 0.45);
    this.syncWeaponHudFields();
    if (playSfx && this.state !== 'TITLE') {
      soundManager.playWeaponDeploy(wType);
    }
    if (this.playerMesh && this.state !== 'TITLE') {
      const w = WEAPONS[wType];
      const fx = this.player.facingX || 0;
      const fz = this.player.facingZ || 1;
      this.spawnSparks(
        this.player.x + fx * 0.65,
        this.player.y + 1.25,
        this.player.z + fz * 0.65,
        8,
        w?.color || 0x00f0ff
      );
    }
  }

  public triggerWeaponReload(): boolean {
    if (this.state !== 'PLAYING' && this.state !== 'STORY_MODE' && this.state !== 'HUB_MAP') return false;
    if (this.heroReloadTimer > 0) return false;
    if (this.player.hoverbikeMounted || this.rcRace.active || this.activeSportMode !== 'NONE') return false;
    const wType = this.player.currentWeapon;
    const maxAmmo = this.getWeaponClipMax(wType);
    const curAmmo = this.weaponAmmoMap[wType] ?? maxAmmo;
    if (curAmmo >= maxAmmo && this.weaponHeatLevel < 0.18) {
      return false;
    }
    const reloadDur = this.getWeaponReloadTime(wType);
    this.heroReloadMax = reloadDur;
    this.heroReloadTimer = reloadDur;
    this.heroDeployTimer = 0;
    this.reloadVentBurstDone = false;
    soundManager.playWeaponReload(wType);
    this.syncWeaponHudFields();
    this.emitStatsSnapshot();
    return true;
  }

  private refreshEquippedWeaponMesh(triggerDeploy = false) {
    const rig = this.playerMesh?.userData.rig as CharacterRig | undefined;
    if (!rig) {
      this.rebuildPlayerMesh();
      if (triggerDeploy) this.triggerWeaponDeploy(true);
      return;
    }
    if (rig.gunGroup) {
      rig.rightForearm.remove(rig.gunGroup);
    }
    const nextGun = createWeaponMesh(this.player.currentWeapon);
    nextGun.position.set(0.02, -0.30, 0.08);
    rig.rightForearm.add(nextGun);
    rig.gunGroup = nextGun;
    this.syncWeaponHudFields();
    if (triggerDeploy) {
      this.triggerWeaponDeploy(true);
    }
  }

  private getActiveDroneInfo(): CompanionDroneInfo {
    return (
      COMPANION_DRONES.find((d) => d.id === this.player.activeDroneId) || COMPANION_DRONES[0]
    );
  }

  private rebuildCompanionDroneMesh() {
    if (this.companionDroneMesh) {
      this.scene.remove(this.companionDroneMesh);
      this.companionDroneMesh = null;
    }
    const skin = this.getActiveDroneInfo();
    const mesh = createCompanionDroneMesh(skin);
    mesh.position.set(this.player.x - 1.2, this.player.y + 2.1, this.player.z + 1.1);
    mesh.visible = this.state !== 'TITLE' && this.state !== 'GAMEOVER' && this.state !== 'VICTORY';
    this.scene.add(mesh);
    this.companionDroneMesh = mesh;
  }

  public equipDroneSkin(id: DroneSkinId) {
    if (!this.player.unlockedDrones.includes(id)) {
      this.callbacks.onMessage('Dron bloqueado. Desbloquéalo en la Tienda.', 'warn');
      return;
    }
    this.player.activeDroneId = id;
    this.rebuildCompanionDroneMesh();
    const info = this.getActiveDroneInfo();
    soundManager.playEquip();
    this.callbacks.onMessage(`Dron Compañero equipado: ${info.name}`, 'success');
    this.emitStatsSnapshot();
  }

  public unlockDroneSkin(id: DroneSkinId): boolean {
    const info = COMPANION_DRONES.find((d) => d.id === id);
    if (!info) return false;
    if (this.player.unlockedDrones.includes(id)) {
      this.equipDroneSkin(id);
      return true;
    }
    if (this.player.coins < info.cost) {
      this.callbacks.onMessage(`Necesitas ${info.cost} 🪙 para desbloquear ${info.name}`, 'warn');
      return false;
    }
    this.player.coins -= info.cost;
    this.player.unlockedDrones.push(id);
    this.player.activeDroneId = id;
    this.rebuildCompanionDroneMesh();
    soundManager.playEquip();
    this.callbacks.onMessage(`¡Dron ${info.name} desbloqueado y desplegado!`, 'success');
    this.emitStatsSnapshot();
    return true;
  }

  public upgradeCompanionDrone(): boolean {
    const lvl = this.player.droneLevel;
    if (lvl >= DRONE_UPGRADE_COSTS.length) {
      this.callbacks.onMessage('Tu Dron Compañero ya está al Nivel Máximo (Nv.5)', 'info');
      return false;
    }
    const cost = DRONE_UPGRADE_COSTS[lvl];
    if (this.player.coins < cost) {
      this.callbacks.onMessage(`Necesitas ${cost} 🪙 para mejorar el Dron a Nv.${lvl + 1}`, 'warn');
      return false;
    }
    this.player.coins -= cost;
    this.player.droneLevel = lvl + 1;
    soundManager.playUpgradeLevelUp();
    if (this.companionDroneMesh) {
      this.spawnSparks(this.dronePos.x, this.dronePos.y, this.dronePos.z, 20, this.getActiveDroneInfo().glowColor);
    }
    this.callbacks.onMessage(`¡Dron Compañero mejorado a Nivel ${this.player.droneLevel}! (+Daño, Cadencia e Imán)`, 'success');
    this.emitStatsSnapshot();
    return true;
  }

  private updateCompanionDrone(dt: number, t: number) {
    if (!this.companionDroneMesh) {
      this.rebuildCompanionDroneMesh();
    }
    if (!this.companionDroneMesh) return;

    const showDrone =
      this.state === 'HUB_MAP' ||
      this.state === 'PLAYING' ||
      this.state === 'STORY_MODE' ||
      (this.state === 'PAUSED' && this.prePauseState !== 'TITLE' as unknown);
    this.companionDroneMesh.visible = showDrone;
    if (!showDrone) return;

    const fx = this.player.facingX || 0;
    const fz = this.player.facingZ || 1;
    const targetX = this.player.x - fx * 1.15 - fz * 1.05;
    const targetY = this.player.y + (this.player.hoverbikeMounted ? 2.25 : 2.05) + Math.sin(t * 3.1) * 0.22;
    const targetZ = this.player.z - fz * 1.15 + fx * 1.05;

    this.dronePos.x = THREE.MathUtils.damp(this.dronePos.x, targetX, 6.5, dt);
    this.dronePos.y = THREE.MathUtils.damp(this.dronePos.y, targetY, 6.5, dt);
    this.dronePos.z = THREE.MathUtils.damp(this.dronePos.z, targetZ, 6.5, dt);
    this.companionDroneMesh.position.copy(this.dronePos);
    this.animateEnemySubParts(this.companionDroneMesh, t, dt, 3);

    if (this.state !== 'PLAYING' && this.state !== 'STORY_MODE') {
      const lookYaw = Math.atan2(fx, fz);
      this.companionDroneMesh.rotation.y = THREE.MathUtils.damp(this.companionDroneMesh.rotation.y, lookYaw, 6, dt);
      return;
    }

    const skin = this.getActiveDroneInfo();
    const lvl = this.player.droneLevel;

    // 0. Shield Regen Drone Perk (TITAN_SERAPH)
    if (skin.shieldRegenAmount && skin.shieldRegenAmount > 0) {
      this.droneShieldRegenTimer += dt;
      if (this.droneShieldRegenTimer >= 6.0) {
        this.droneShieldRegenTimer = 0;
        if (this.player.shield < this.player.maxShield) {
          this.player.shield = Math.min(this.player.maxShield, this.player.shield + skin.shieldRegenAmount);
          this.spawnSparks(this.player.x, this.player.y + 1.2, this.player.z, 8, skin.glowColor);
        }
      }
    }

    // 1. Companion Drone Nano-Credit Magnet Assist
    const droneMagnetRadius = 4.2 + skin.magnetBonus + lvl * 1.1;
    for (const c of this.coins) {
      if (c.collected) continue;
      const dx = this.player.x - c.x;
      const dy = this.player.y + 1.0 - c.y;
      const dz = this.player.z - c.z;
      const dist = Math.hypot(dx, dy, dz);
      if (dist < droneMagnetRadius && dist > 0.001) {
        const pull = 12 + lvl * 2.5;
        c.x += (dx / dist) * pull * dt;
        c.y += (dy / dist) * pull * dt;
        c.z += (dz / dist) * pull * dt;
        c.mesh.position.set(c.x, c.y, c.z);
        c.isMagnetized = true;
      }
    }

    // 2. Companion Drone Auto-Support Fire
    this.droneShootCooldown = Math.max(0, this.droneShootCooldown - dt);
    let nearestEnemy: EnemyData | null = null;
    let nearestDist = 18.5;
    for (const e of this.enemies) {
      if (e.isDead) continue;
      const d = Math.hypot(e.x - this.dronePos.x, e.y + 1.0 - this.dronePos.y, e.z - this.dronePos.z);
      if (d < nearestDist) {
        nearestDist = d;
        nearestEnemy = e;
      }
    }

    if (nearestEnemy) {
      const dx = nearestEnemy.x - this.dronePos.x;
      const targetAimY = nearestEnemy.y + (nearestEnemy.type === 'BOSS' ? 1.9 : nearestEnemy.type === 'MINIBOSS' ? 1.4 : 0.85);
      const dy = targetAimY - this.dronePos.y;
      const dz = nearestEnemy.z - this.dronePos.z;
      this.companionDroneMesh.rotation.y = Math.atan2(dx, dz);

      if (this.droneShootCooldown <= 0) {
        this.droneShootCooldown = Math.max(0.42, (1.35 - lvl * 0.14) / skin.fireRateBonus);
        const dist3 = Math.hypot(dx, dy, dz) || 1;
        const speed = 26;
        const dmg = 14 + lvl * 8 + skin.damageBonus;
        const droneWeapon: WeaponType = skin.weaponType || 'BLASTER';
        const bMesh = createProjectileMesh(droneWeapon, 0.65);
        bMesh.position.copy(this.dronePos);
        bMesh.rotation.y = Math.atan2(-dz, dx);
        this.scene.add(bMesh);
        this.projectiles.push({
          x: this.dronePos.x,
          y: this.dronePos.y,
          z: this.dronePos.z,
          vx: (dx / dist3) * speed,
          vy: (dy / dist3) * speed,
          vz: (dz / dist3) * speed,
          damage: dmg,
          isEnemy: false,
          weaponType: droneWeapon,
          life: 1.05,
          maxLife: 1.05,
          mesh: bMesh,
        });
        this.spawnSparks(this.dronePos.x, this.dronePos.y, this.dronePos.z, 3, skin.glowColor);
      }
    } else {
      const lookYaw = Math.atan2(fx, fz);
      this.companionDroneMesh.rotation.y = THREE.MathUtils.damp(this.companionDroneMesh.rotation.y, lookYaw, 6, dt);
    }
  }

  private recalculatePlayerStats(resetHp = false) {
    const suit = this.activeSuit;
    const shoe = this.activeShoe;
    const upg = this.upgrades;

    const baseHp = 100 + suit.bonusHp + upg.vitality * 25;
    this.player.maxHp = baseHp;
    if (resetHp || this.player.hp > baseHp) {
      this.player.hp = baseHp;
    }

    const baseShield = 50 + this.shieldOverchargeBonus + upg.shieldCore * 20;
    this.player.maxShield = baseShield;
    if (resetHp) {
      this.player.shield = baseShield;
    }

    this.player.maxBombs = 3 + suit.extraBombs;
    if (resetHp) {
      this.player.bombsCount = this.player.maxBombs;
    }

    this.player.dashMaxCooldown = 1.4 * (suit.dashCooldownMultiplier ?? 1.0);
    const agilSpeed = upg.agility * 0.06;
    const agilJump = upg.agility * 0.05;
    this.player.speed = 7.2 * (suit.speedMultiplier + shoe.speedBonus + agilSpeed);
    this.player.jumpPower = 11.8 * (suit.jumpMultiplier + shoe.jumpBonus + agilJump);
    const baseJumps = suit.canQuadJump ? 4 : suit.canTripleJump ? 3 : 2;
    this.player.maxJumps = baseJumps + (shoe.extraJump ? 1 : 0);
    this.player.jumpsRemaining = this.player.maxJumps;
    this.player.upgrades = { ...upg };
  }

  public upgradeCharacterStat(key: PlayerUpgradeKey): boolean {
    const cfg = PLAYER_UPGRADE_CONFIGS.find((c) => c.key === key);
    if (!cfg) return false;
    const currLevel = this.upgrades[key] || 0;
    if (currLevel >= cfg.maxLevel) {
      this.callbacks.onMessage(`${cfg.name} ya está al nivel máximo`, 'info');
      return false;
    }
    const cost = cfg.costs[currLevel];
    if (this.player.coins < cost) {
      this.callbacks.onMessage(`Necesitas ${cost} 🪙 para mejorar ${cfg.shortTag}`, 'warn');
      return false;
    }
    this.player.coins -= cost;
    this.upgrades[key] = currLevel + 1;
    const prevMaxHp = this.player.maxHp;
    const prevMaxShield = this.player.maxShield;
    this.recalculatePlayerStats(false);
    if (key === 'vitality') {
      this.player.hp = Math.min(this.player.maxHp, this.player.hp + (this.player.maxHp - prevMaxHp));
    }
    if (key === 'shieldCore') {
      this.player.shield = Math.min(this.player.maxShield, this.player.shield + (this.player.maxShield - prevMaxShield));
    }
    soundManager.playUpgradeLevelUp();
    if (this.state === 'HUB_MAP' || this.state === 'PLAYING' || this.state === 'STORY_MODE') {
      this.spawnSparks(this.player.x, this.player.y + 1.1, this.player.z, 22, 0x34d399);
    }
    this.callbacks.onMessage(`¡${cfg.shortTag} mejorado a Nivel ${currLevel + 1}!`, 'success');
    this.evaluateAchievements(true);
    this.emitStatsSnapshot();
    return true;
  }

  public upgradeRcPart(key: RcUpgradeKey): boolean {
    const cfg = RC_UPGRADE_CONFIGS.find((c) => c.key === key);
    if (!cfg) return false;
    const currLevel = this.rcUpgrades[key] || 0;
    if (currLevel >= cfg.maxLevel) {
      this.callbacks.onMessage(`${cfg.name} ya está al nivel máximo`, 'info');
      return false;
    }
    const cost = cfg.costs[currLevel];
    if (this.player.coins < cost) {
      this.callbacks.onMessage(`Necesitas ${cost} 🪙 para mejorar ${cfg.shortTag}`, 'warn');
      return false;
    }

    this.player.coins -= cost;
    this.rcUpgrades = { ...this.rcUpgrades, [key]: currLevel + 1 };
    this.player.rcUpgrades = { ...this.rcUpgrades };

    // Live hot-swap 3D RC Car mesh in Hub so visual mods appear immediately
    if (this.hubData) {
      const tr = this.hubData.rcTrack;
      const oldCar = tr.playerCar;
      const nextCar = createRcCarMesh(0x00f0ff, 0xfacc15, 0xfacc15, this.rcUpgrades);
      nextCar.position.copy(oldCar.position);
      nextCar.rotation.order = 'YXZ';
      nextCar.rotation.copy(oldCar.rotation);
      nextCar.traverse((child) => {
        child.userData.interactId = 'RC_TRACK';
      });
      this.hubData.root.remove(oldCar);
      this.hubData.root.add(nextCar);
      const clickIdx = this.hubData.clickables.indexOf(oldCar);
      if (clickIdx >= 0) {
        this.hubData.clickables[clickIdx] = nextCar;
      } else {
        this.hubData.clickables.push(nextCar);
      }
      tr.playerCar = nextCar;
      this.spawnSparks(nextCar.position.x, nextCar.position.y + 0.35, nextCar.position.z, 20, 0x00f0ff);
    }

    soundManager.playUpgradeLevelUp();
    this.callbacks.onMessage(`🏎️ ¡${cfg.name} mejorado a Nivel ${currLevel + 1}!`, 'success');
    this.evaluateAchievements(true);
    this.emitStatsSnapshot();
    return true;
  }

  public triggerDash(): boolean {
    if (this.state !== 'HUB_MAP' && this.state !== 'PLAYING' && this.state !== 'STORY_MODE') return false;
    if (this.isHubDialogOpen || this.isControlsModalOpen) return false;
    if (this.state === 'HUB_MAP' && this.activeSportMode !== 'NONE') return false;
    if (this.player.dashCooldown > 0) return false;

    this.player.dashCooldown = this.player.dashMaxCooldown;
    this.dashActiveTimer = 0.22;
    const dashInvuln = 0.26 + (this.activeSuit.extraDashInvuln ?? 0);
    this.player.invincibleTimer = Math.max(this.player.invincibleTimer, dashInvuln);
    soundManager.playDash();
    this.spawnSparks(this.player.x, this.player.y + 0.85, this.player.z, 16, 0x00f0ff);
    this.spawnExpandingRing(this.player.x, this.player.y + 0.22, this.player.z, 0x00f0ff, 0.4, 8.5, 0.26);
    this.playerScaleTarget.set(1.18, 0.88, 1.18);
    this.emitStatsSnapshot();
    return true;
  }

  public applySuit(suitId: string, resetHp = false) {
    const found = this.suits.find((s) => s.id === suitId);
    if (!found) return;
    this.activeSuit = found;
    this.player.currentSuitId = suitId;

    this.recalculatePlayerStats(resetHp);
    this.rebuildPlayerMesh();

    soundManager.playEquip();
    this.callbacks.onMessage(`Traje equipado: ${found.name}`, 'info');
    this.emitStatsSnapshot();
  }

  public unlockSuit(suitId: string): boolean {
    const suit = this.suits.find((s) => s.id === suitId);
    if (!suit || suit.unlocked) return false;

    if (this.player.coins >= suit.cost) {
      this.player.coins -= suit.cost;
      suit.unlocked = true;
      this.applySuit(suitId, false);
      this.callbacks.onMessage(`¡Desbloqueado traje ${suit.name}!`, 'success');
      return true;
    } else {
      this.callbacks.onMessage(`Créditos insuficientes (${this.player.coins}/${suit.cost})`, 'warn');
      return false;
    }
  }

  public applyShoe(shoeId: string) {
    const found = this.shoes.find((sh) => sh.id === shoeId);
    if (!found) return;
    this.activeShoe = found;
    this.player.currentShoeId = shoeId;

    this.recalculatePlayerStats(false);
    this.rebuildPlayerMesh();
    soundManager.playEquip();
    this.callbacks.onMessage(`Calzado equipado: ${found.name}`, 'info');
    this.emitStatsSnapshot();
  }

  public unlockShoe(shoeId: string): boolean {
    const shoe = this.shoes.find((sh) => sh.id === shoeId);
    if (!shoe || shoe.unlocked) return false;

    if (this.player.coins >= shoe.cost) {
      this.player.coins -= shoe.cost;
      shoe.unlocked = true;
      this.applyShoe(shoeId);
      this.callbacks.onMessage(`¡Calzado adquirido: ${shoe.name}!`, 'success');
      return true;
    } else {
      this.callbacks.onMessage(`Créditos insuficientes (${this.player.coins}/${shoe.cost})`, 'warn');
      return false;
    }
  }

  public purchaseBomb(): boolean {
    if (this.player.bombsCount >= this.player.maxBombs) {
      this.callbacks.onMessage('Capacidad de bombas al máximo', 'warn');
      return false;
    }
    if (this.player.coins >= 40) {
      this.player.coins -= 40;
      this.player.bombsCount++;
      soundManager.playEquip();
      this.callbacks.onMessage('+1 Bomba Cuántica adquirida', 'success');
      this.emitStatsSnapshot();
      return true;
    }
    this.callbacks.onMessage('Necesitas 40 Nano-Créditos', 'warn');
    return false;
  }

  public purchaseNanoRepair(): boolean {
    if (this.player.hp >= this.player.maxHp) {
      this.callbacks.onMessage('Integridad de armadura al 100%', 'warn');
      return false;
    }
    if (this.player.coins >= 50) {
      this.player.coins -= 50;
      this.player.hp = Math.min(this.player.maxHp, this.player.hp + 50);
      soundManager.playEquip();
      this.callbacks.onMessage('+50 HP Nanoreparación completada', 'success');
      this.emitStatsSnapshot();
      return true;
    }
    this.callbacks.onMessage('Necesitas 50 Nano-Créditos', 'warn');
    return false;
  }

  public purchaseShieldRecharge(): boolean {
    if (this.player.shield >= this.player.maxShield) {
      this.callbacks.onMessage('Escudo de energía al 100%', 'warn');
      return false;
    }
    const cost = 35;
    if (this.player.coins >= cost) {
      this.player.coins -= cost;
      this.player.shield = Math.min(this.player.maxShield, this.player.shield + 50);
      soundManager.playShieldRecharge();
      this.callbacks.onMessage('+50 Escudo de Energía Restaurado', 'success');
      this.emitStatsSnapshot();
      return true;
    }
    this.callbacks.onMessage(`Necesitas ${cost} Nano-Créditos para recargar escudo`, 'warn');
    return false;
  }

  public purchaseShieldOvercharge(): boolean {
    const cost = 70;
    if (this.player.coins >= cost) {
      this.player.coins -= cost;
      this.shieldOverchargeBonus += 25;
      this.recalculatePlayerStats(false);
      this.player.shield = this.player.maxShield;
      soundManager.playShieldRecharge();
      this.callbacks.onMessage(`¡Sobrecarga de Escudo! Capacidad: ${this.player.maxShield}`, 'success');
      this.emitStatsSnapshot();
      return true;
    }
    this.callbacks.onMessage(`Necesitas ${cost} Nano-Créditos para sobrecarga`, 'warn');
    return false;
  }

  public unlockWeapon(weaponId: WeaponType): boolean {
    const w = this.weapons[weaponId];
    if (!w) return false;
    if (w.unlocked || this.player.unlockedWeapons.includes(weaponId)) {
      this.setWeapon(weaponId);
      return true;
    }
    if (this.player.coins >= w.cost) {
      this.player.coins -= w.cost;
      w.unlocked = true;
      if (!this.player.unlockedWeapons.includes(weaponId)) {
        this.player.unlockedWeapons.push(weaponId);
      }
      this.setWeapon(weaponId);
      soundManager.playEquip();
      this.callbacks.onMessage(`¡Arma ${w.name} desbloqueada y equipada!`, 'success');
      this.emitStatsSnapshot();
      return true;
    }
    this.callbacks.onMessage(`Créditos insuficientes para ${w.name} (${this.player.coins}/${w.cost})`, 'warn');
    return false;
  }

  public cycleWeapon() {
    const unlocked = this.player.unlockedWeapons.length > 0
      ? this.player.unlockedWeapons
      : (['PISTOL', 'BLASTER'] as WeaponType[]);
    const idx = unlocked.indexOf(this.player.currentWeapon);
    const nextIdx = (idx + 1) % unlocked.length;
    this.player.currentWeapon = unlocked[nextIdx];
    this.refreshEquippedWeaponMesh(true);
    const w = this.weapons[this.player.currentWeapon] || WEAPONS[this.player.currentWeapon];
    this.callbacks.onMessage(`Arma: ${w.name}`, 'info');
    this.emitStatsSnapshot();
  }

  public setWeapon(type: WeaponType) {
    if (!this.player.unlockedWeapons.includes(type)) {
      this.callbacks.onMessage('Arma bloqueada. Desbloquéala en la Armería.', 'warn');
      return;
    }
    this.player.currentWeapon = type;
    this.refreshEquippedWeaponMesh(true);
    const w = this.weapons[type] || WEAPONS[type];
    this.callbacks.onMessage(`Arma equipada: ${w.name}`, 'info');
    this.emitStatsSnapshot();
  }

  // --- Level Loading & Arcade Modes (Boss Rush / Infinite Survival Waves) ---
  public loadLevel(sectorNum: number) {
    this.currentSector = sectorNum;
    const lvl = SECTOR_LEVELS.find((l) => l.sector === sectorNum) || SECTOR_LEVELS[0];
    this.currentLevelConfig = lvl;
    this.player.combatMode = 'SECTOR';

    // Clear previous entities, title showcase, and any 3D Hub map
    this.clearLevelEntities();
    this.clearHubScene();
    this.clearTitleLobbyScene();
    this.refillAllWeaponMags();
    this.camLookInitialized = false;
    this.triggerWeaponDeploy(false);
    if (this.skylineMesh) {
      this.skylineMesh.visible = true;
    }

    // Set atmosphere colors
    this.scene.background = new THREE.Color(lvl.skyColor);
    this.scene.fog = new THREE.FogExp2(lvl.skyColor, lvl.fogDensity);
    this.keyLight.color.setHex(lvl.themeColor);

    // Build 3D Platforms
    lvl.platforms.forEach((pd) => {
      const mesh = createPlatformMesh(pd, lvl.themeColor);
      this.scene.add(mesh);
      this.platforms.push({ mesh, data: { ...pd } });
    });

    // Build Overhead Laser Gates (Crouch obstacles)
    if (lvl.laserGates) {
      lvl.laserGates.forEach((gate) => {
        const gData = { ...gate };
        const mesh = createLaserGateMesh(gData, lvl.themeColor);
        this.scene.add(mesh);
        this.laserGates.push({ mesh, data: gData });
      });
    }

    // Build 3D Cover Barricades
    if (lvl.coverBlocks) {
      lvl.coverBlocks.forEach((cb) => {
        const cData = { ...cb };
        const mesh = createCoverBlockMesh(cData, lvl.themeColor);
        this.scene.add(mesh);
        this.coverBlocks.push(cData);
        this.coverMeshes.push(mesh);
      });
    }

    // Build Explosive Plasma / Cryo Barrels
    if (lvl.barrels) {
      lvl.barrels.forEach((b, idx) => {
        const bKind = b.kind || 'PLASMA';
        const mesh = createExplosiveBarrelMesh(bKind);
        mesh.position.set(b.x, b.y, b.z);
        this.scene.add(mesh);
        this.barrels.push({
          id: b.id ?? idx + 1,
          x: b.x,
          y: b.y,
          z: b.z,
          kind: bKind,
          exploded: false,
          mesh,
        });
      });
    }

    // Build Anti-Gravity Jump Pads
    if (lvl.jumpPads) {
      lvl.jumpPads.forEach((jp) => {
        const mesh = createJumpPadMesh(lvl.themeColor);
        mesh.position.set(jp.x, jp.y, jp.z);
        this.scene.add(mesh);
        this.jumpPads.push({
          ...jp,
          mesh,
        });
      });
    }

    // Build 360° Arena Perimeter Barrier Walls + Sky Biome Monument
    const arenaW = lvl.arenaWidth || 42;
    const arenaD = lvl.arenaDepth || 26;
    const mainPlat = lvl.platforms[0];
    const floorTopY = mainPlat ? mainPlat.y + mainPlat.h / 2 : -0.8;
    this.arenaPerimeterMesh = createArenaPerimeterMesh(arenaW, arenaD, floorTopY, lvl.themeColor);
    this.scene.add(this.arenaPerimeterMesh);
    this.biomeMonumentMesh = createBiomeSkyMonumentMesh(lvl.actNumber || Math.ceil(sectorNum / 5), lvl.themeColor);
    this.biomeMonumentMesh.position.set(0, 7.5, -34);
    this.scene.add(this.biomeMonumentMesh);

    // Arena Mutator & Ambient Weather Motes & Capturable Turrets
    this.activeMutator = getSectorMutator(sectorNum);
    this.player.activeMutator = this.activeMutator;
    this.spawnArenaWeatherMotes(lvl.themeColor, arenaW, arenaD);
    if (
      lvl.arenaFormat === 'PURGE_SWARM' ||
      lvl.arenaFormat === 'CORE_EXTRACTION' ||
      lvl.arenaFormat === 'SKY_BRIDGE' ||
      lvl.arenaFormat === 'BOSS_COLISEUM'
    ) {
      this.spawnArenaTurrets([
        { x: -9.5, y: floorTopY, z: -5.5 },
        { x: 9.5, y: floorTopY, z: 5.5 },
      ]);
    }

    // Build Bi-Directional Teleporters, Healing Zones, Breakable Supply Crates & Speed Boost Pads
    if (lvl.teleporters) {
      lvl.teleporters.forEach((tp) => {
        const mesh = createArenaTeleporterMesh(tp.color ?? lvl.themeColor);
        mesh.position.set(tp.x, tp.y, tp.z);
        this.scene.add(mesh);
        this.arenaTeleporters.push({ ...tp, mesh });
      });
    }
    if (lvl.healingZones) {
      lvl.healingZones.forEach((hz) => {
        const mesh = createHealingZoneMesh(hz.radius);
        mesh.position.set(hz.x, hz.y, hz.z);
        this.scene.add(mesh);
        this.healingZones.push({ ...hz, mesh });
      });
    }
    if (lvl.supplyCrates) {
      lvl.supplyCrates.forEach((sc) => {
        const mesh = createSupplyCrateMesh(sc.rewardKind || 'COINS');
        mesh.position.set(sc.x, sc.y, sc.z);
        this.scene.add(mesh);
        this.supplyCrates.push({ ...sc, broken: false, mesh });
      });
    }
    if (lvl.speedPads) {
      lvl.speedPads.forEach((sp) => {
        const mesh = createSpeedPadMesh(sp.dirX, sp.dirZ);
        mesh.position.set(sp.x, sp.y, sp.z);
        this.scene.add(mesh);
        this.speedPads.push({ ...sp, mesh });
      });
    }

    // Build 360° Arena Tactical Nodes / Security Keys
    if (lvl.arenaNodes && lvl.arenaNodes.length > 0) {
      lvl.arenaNodes.forEach((nc, idx) => {
        const mesh = createArenaNodeMesh(lvl.themeColor, nc.kind);
        mesh.position.set(nc.x, nc.y, nc.z);
        this.scene.add(mesh);
        const maxHp = nc.hp || 140;
        this.arenaNodes.push({
          id: nc.id,
          x: nc.x,
          y: nc.y,
          z: nc.z,
          kind: nc.kind,
          label: nc.label || `${nc.kind === 'KEY' ? 'Llave' : 'Nodo'} ${idx + 1}`,
          hp: maxHp,
          maxHp,
          captureProgress: 0,
          completed: false,
          mesh,
        });
      });
    }

    this.arenaWaveCurrent = 1;
    this.arenaMaxWaves = lvl.reinforcementWaves || 1;
    this.arenaReinforcementsSpawned = false;
    this.arenaPortalUnlocked = false;

    // Build Terminal Exit Beacon in 3D
    const termZ = lvl.terminalZ || 0;
    this.terminalMesh = createTerminalMesh(lvl.themeColor);
    this.terminalMesh.position.set(lvl.terminalX, lvl.terminalY, termZ);
    this.scene.add(this.terminalMesh);
    this.updateArenaTerminalVisual();

    // Build Tiered Coins in 3D
    lvl.coins.forEach((c, idx) => {
      const coinType = c.type || 'BIT';
      const cz = c.z || 0;
      const mesh = createCoinMesh(coinType);
      mesh.position.set(c.x, c.y, cz);
      this.scene.add(mesh);
      this.coins.push({
        id: idx,
        type: coinType,
        x: c.x,
        y: c.y,
        z: cz,
        vx: 0,
        vy: 0,
        value: c.value || (coinType === 'CORE' ? 80 : coinType === 'GEAR' ? 25 : 10),
        mesh,
        collected: false,
      });
    });

    // Build Health Packs in 3D
    if (lvl.healthPacks) {
      lvl.healthPacks.forEach((h, idx) => {
        const hz = h.z || 0;
        const mesh = createHealthPackMesh();
        mesh.position.set(h.x, h.y, hz);
        this.scene.add(mesh);
        this.healthPacks.push({
          id: idx,
          x: h.x,
          y: h.y,
          z: hz,
          healAmount: h.healAmount || 40,
          mesh,
          collected: false,
        });
      });
    }

    // Build Shield Battery Packs in 3D
    const shieldSpawns =
      lvl.shieldPacks && lvl.shieldPacks.length > 0
        ? lvl.shieldPacks
        : [
            { x: Math.round((lvl.terminalX + (lvl.platforms[0]?.x || -10)) * 0.45), y: 2.5, z: 0, shieldAmount: 45 },
          ];

    shieldSpawns.forEach((sp, idx) => {
      const sz = sp.z || 0;
      const mesh = createShieldPackMesh();
      mesh.position.set(sp.x, sp.y, sz);
      this.scene.add(mesh);
      this.shieldPacks.push({
        id: idx,
        x: sp.x,
        y: sp.y,
        z: sz,
        shieldAmount: sp.shieldAmount || 45,
        mesh,
        collected: false,
      });
    });

    // Build 3D Patrolling Enemies
    let enemyId = 0;
    lvl.enemies.forEach((ed) => {
      let group: THREE.Group;
      let hp = 70 + lvl.sector * 25 + (ed.hpBonus || 0);
      let damage = 16 + lvl.sector * 2.2;
      let points = 100;
      let name = ed.name || '';
      const bossKey = ed.bossKey || 'BOSS_DEFAULT';

      if (ed.type === 'SKULL') {
        group = createCyberSkullMesh();
        damage = 14 + lvl.sector * 2.0;
        points = 120 + lvl.sector * 15;
        name = name || `Centinela Skull Nvl.${lvl.sector}`;
      } else if (ed.type === 'DRONE') {
        group = createCyberDroneMesh();
        hp = 55 + lvl.sector * 22 + (ed.hpBonus || 0) * 0.7;
        damage = 13 + lvl.sector * 2.2;
        points = 150 + lvl.sector * 18;
        name = name || `Drone Centinela Nvl.${lvl.sector}`;
      } else if (ed.type === 'MINIBOSS') {
        const mbScale = 0.88 + lvl.sector * 0.008;
        group = createBossMesh(bossKey, mbScale);
        hp = 800 + lvl.sector * 65 + (ed.hpBonus || 0);
        damage = 22 + lvl.sector * 1.1;
        points = 2500 + lvl.sector * 120;
        name = name || `MINI-JEFE SECTOR ${lvl.sector}`;
      } else {
        const bScale = 1.0 + lvl.sector * 0.01;
        group = createBossMesh(bossKey, bScale);
        hp = 1200 + lvl.sector * 90 + (ed.hpBonus || 0);
        damage = 28 + lvl.sector * 1.25;
        points = 5000 + lvl.sector * 250;
        name = name || `JEFE SECTOR ${lvl.sector}`;
      }

      const ez = ed.z || 0;
      group.position.set(ed.x, ed.y, ez);
      this.scene.add(group);

      const speedX = ((ed.type === 'BOSS' || ed.type === 'MINIBOSS') ? 2.8 : 3.4) + lvl.sector * 0.05;
      const speedZ = ((ed.type === 'BOSS' || ed.type === 'MINIBOSS') ? 2.2 : 1.9) + lvl.sector * 0.035;

      this.enemies.push({
        id: ++enemyId,
        type: ed.type,
        bossKey: ed.bossKey,
        name,
        x: ed.x,
        y: ed.y,
        z: ez,
        hp,
        maxHp: hp,
        vx: (enemyId % 2 === 0 ? 1 : -1) * speedX,
        vy: 0,
        vz: (enemyId % 3 === 0 ? 1 : -1) * speedZ,
        patrolMinX: ed.patrolMinX,
        patrolMaxX: ed.patrolMaxX,
        patrolMinZ: ed.patrolMinZ ?? ez - 2.6,
        patrolMaxZ: ed.patrolMaxZ ?? ez + 2.6,
        shootCooldown: Math.random() * 1.5 + 0.9,
        meshGroup: group,
        damage,
        points,
        ...(ed.type === 'BOSS' || ed.type === 'MINIBOSS'
          ? {
              bossPhase: 1 as const,
              bossShield: 0,
              maxBossShield: 0,
              attackState: 'IDLE' as const,
              attackTimer: 0,
              patternCd: 2.2,
              summonCount: 0,
            }
          : {}),
      });
    });

    // Reset Player position on South-West Arena Deployment Pad facing Center-North
    const startPlat = lvl.platforms[0];
    const startY = startPlat ? startPlat.y + startPlat.h / 2 + 0.8 : 0.2;
    this.player.x = -12;
    this.player.y = startY;
    this.player.z = 8.0;
    this.player.vx = 0;
    this.player.vy = 0;
    this.player.vz = 0;
    this.player.isCrouching = false;
    this.player.facing = 1;
    this.player.facingX = 0.65;
    this.player.facingZ = -0.76;
    this.player.grounded = false;
    this.player.jumpsRemaining = this.player.maxJumps;
    this.player.invincibleTimer = 0.6;
    this.lastSafeX = -12;
    this.lastSafeY = startY;
    this.lastSafeZ = 8.0;
    this.jumpPadCooldown = 0;

    if (this.playerMesh) {
      this.playerMesh.visible = true;
      this.playerMesh.position.set(this.player.x, this.player.y, this.player.z);
      this.playerMesh.rotation.y = Math.atan2(this.player.facingX, this.player.facingZ);
    }

    this.missionEntryTimer = 1.35;
    this.camera.position.set(this.player.x - 4.5, Math.max(10.5, this.player.y + 11.5), this.player.z + 17.5);
    this.camera.lookAt(0, Math.max(0.5, this.player.y + 1.0), -1.0);
    this.spawnSparks(this.player.x, this.player.y + 0.8, this.player.z, 20, lvl.themeColor);
    soundManager.playEntrySweep();
    this.emitArenaObjective(true);

    this.callbacks.onMessage(`${lvl.title} · ${lvl.arenaFormatLabel || 'ARENA 360°'}`, 'info');
  }

  private updateArenaTerminalVisual() {
    if (!this.terminalMesh) return;
    const archMat = this.terminalMesh.userData.archMat as THREE.MeshStandardMaterial | undefined;
    const planeMat = this.terminalMesh.userData.planeMat as THREE.MeshBasicMaterial | undefined;
    if (this.arenaPortalUnlocked) {
      this.terminalMesh.scale.setScalar(1.06);
      if (archMat) archMat.emissiveIntensity = 1.55;
      if (planeMat) planeMat.opacity = 0.55;
    } else {
      this.terminalMesh.scale.setScalar(0.86);
      if (archMat) archMat.emissiveIntensity = 0.25;
      if (planeMat) planeMat.opacity = 0.08;
    }
  }

  private completeArenaNode(node: ArenaNodeEntity) {
    if (node.completed) return;
    node.completed = true;
    node.captureProgress = 1;

    const crystalMat = node.mesh.userData.crystalMat as THREE.MeshStandardMaterial | undefined;
    const ringMat = node.mesh.userData.ringMat as THREE.MeshBasicMaterial | undefined;
    if (crystalMat) {
      crystalMat.color.setHex(0x10b981);
      crystalMat.emissive.setHex(0x10b981);
      crystalMat.emissiveIntensity = 0.45;
    }
    if (ringMat) {
      ringMat.color.setHex(0x10b981);
      ringMat.opacity = 0.25;
    }
    if (node.kind === 'KEY') {
      this.scene.remove(node.mesh);
    }

    this.player.coins += 40;
    this.player.score += 350;
    soundManager.playCoin(5);
    this.spawnSparks(node.x, node.y + 1.1, node.z, 22, node.kind === 'KEY' ? 0xfacc15 : 0x10b981);

    const done = this.arenaNodes.filter((n) => n.completed).length;
    const total = this.arenaNodes.length;
    if (done >= total) {
      this.arenaPortalUnlocked = true;
      this.updateArenaTerminalVisual();
      soundManager.playVictory();
      this.callbacks.onMessage(
        node.kind === 'KEY'
          ? '¡3/3 Llaves obtenidas! Portal de Extracción ACTIVADO en la Ciudadela Norte.'
          : '¡Todos los Nodos saboteados! Cruza el Portal Norte para extraer.',
        'success'
      );
    } else {
      this.callbacks.onMessage(
        node.kind === 'KEY'
          ? `¡${node.label} recogida! (${done}/${total}) · +40 🪙`
          : `¡${node.label} saboteado! (${done}/${total}) · +40 🪙`,
        'success'
      );
    }
    this.emitArenaObjective(true);
  }

  private spawnArenaReinforcements() {
    if (this.arenaReinforcementsSpawned) return;
    this.arenaReinforcementsSpawned = true;
    this.arenaWaveCurrent = 2;

    const lvl = this.currentLevelConfig;
    const mainPlat = lvl.platforms[0];
    const floorY = mainPlat ? mainPlat.y + mainPlat.h / 2 : -0.8;
    const count = Math.min(7, 4 + Math.floor(lvl.sector / 7));
    const hpBonus = Math.round(lvl.sector * 22 + lvl.sector * lvl.sector * 1.1);
    const anchors = [
      { x: -13, z: -7.5, minX: -18, maxX: -4, minZ: -10.5, maxZ: 2 },
      { x: 13, z: -7.5, minX: 4, maxX: 18, minZ: -10.5, maxZ: 2 },
      { x: -13, z: 7.5, minX: -18, maxX: -4, minZ: -2, maxZ: 10.5 },
      { x: 13, z: 7.5, minX: 4, maxX: 18, minZ: -2, maxZ: 10.5 },
      { x: 0, z: -4.5, minX: -10, maxX: 10, minZ: -9.5, maxZ: 5 },
      { x: -6, z: 2.5, minX: -14, maxX: 4, minZ: -5, maxZ: 9 },
      { x: 6, z: 2.5, minX: -4, maxX: 14, minZ: -5, maxZ: 9 },
    ];

    let nextId = this.enemies.length + 100;
    for (let i = 0; i < count; i++) {
      const a = anchors[i % anchors.length];
      const type = i % 2 === 0 ? 'DRONE' : 'SKULL';
      const group = type === 'DRONE' ? createCyberDroneMesh() : createCyberSkullMesh();
      const y = type === 'DRONE' ? floorY + 1.3 : floorY;
      group.position.set(a.x, y, a.z);
      this.scene.add(group);
      this.spawnSparks(a.x, y + 0.8, a.z, 14, lvl.themeColor);

      const hp = (type === 'DRONE' ? 60 : 75) + lvl.sector * 24 + hpBonus * 0.85;
      this.enemies.push({
        id: ++nextId,
        type,
        name: `${type === 'DRONE' ? 'Dron Refuerzo' : 'Centinela Refuerzo'} O2`,
        x: a.x,
        y,
        z: a.z,
        hp,
        maxHp: hp,
        vx: (i % 2 === 0 ? 1 : -1) * (3.5 + lvl.sector * 0.05),
        vy: 0,
        vz: (i % 3 === 0 ? 1 : -1) * (2.2 + lvl.sector * 0.04),
        patrolMinX: a.minX,
        patrolMaxX: a.maxX,
        patrolMinZ: a.minZ,
        patrolMaxZ: a.maxZ,
        shootCooldown: 0.9 + i * 0.25,
        meshGroup: group,
        damage: 15 + lvl.sector * 2.1,
        points: 160 + lvl.sector * 18,
      });
    }

    soundManager.playShieldRecharge();
    this.callbacks.onMessage(`¡OLEADA 2/2 ACTIVA! (${count} refuerzos desplegados en la arena)`, 'warn');
    this.emitArenaObjective(true);
  }

  private emitArenaObjective(force = false) {
    if (this.state !== 'PLAYING' || this.player.combatMode !== 'SECTOR') return;
    const lvl = this.currentLevelConfig;
    if (!lvl) return;
    const format = lvl.arenaFormat || 'BOSS_COLISEUM';
    const actLore = getActLore(lvl.sector);
    let current = 0;
    let target = 1;
    let detailText = lvl.objectiveText;

    if (format === 'HACK_NODES' || format === 'REACTOR_CORE') {
      target = Math.max(1, this.arenaNodes.length);
      current = this.arenaNodes.filter((n) => n.completed).length;
      detailText = this.arenaPortalUnlocked
        ? '¡Nodos sobrecargados! Entra al Portal Norte para extraer.'
        : `Dispara o acércate a los Nodos del Reactor (${current}/${target})`;
    } else if (format === 'CORE_EXTRACTION' || format === 'GAUNTLET_LABYRINTH') {
      target = Math.max(1, this.arenaNodes.length);
      current = this.arenaNodes.filter((n) => n.completed).length;
      detailText = this.arenaPortalUnlocked
        ? '¡Llaves aseguradas! Entra al Portal del Reactor Norte.'
        : `Usa teletransportadores y agáchate bajo láseres para recoger Llaves (${current}/${target})`;
    } else if (format === 'PURGE_SWARM' || format === 'SKY_BRIDGE') {
      const alive = this.enemies.filter((e) => !e.isDead).length;
      target = Math.max(1, this.arenaMaxWaves);
      current = this.arenaPortalUnlocked ? target : this.arenaWaveCurrent - 1;
      detailText = this.arenaPortalUnlocked
        ? '¡Arena despejada! Entra al Portal Norte para continuar.'
        : `Oleada ${this.arenaWaveCurrent}/${this.arenaMaxWaves} · ${alive} hostiles restantes`;
    } else {
      const bossAlive = this.enemies.some((e) => (e.type === 'BOSS' || e.type === 'MINIBOSS') && !e.isDead);
      current = bossAlive ? 0 : 1;
      target = 1;
      detailText = bossAlive
        ? `Derrota a ${lvl.threatSummary || 'el Guardián del Coliseo'}`
        : '¡Guardián abatido! Entra al Portal Norte para avanzar.';
    }

    const key = `${lvl.sector}|${format}|${current}|${target}|${this.arenaWaveCurrent}|${this.arenaPortalUnlocked}|${detailText}`;
    if (!force && key === this.lastObjectiveKey) return;
    this.lastObjectiveKey = key;

    const isArchitect = format === 'BOSS_COLISEUM' || lvl.sector % 2 === 0;
    this.callbacks.onCombatObjectiveUpdate?.({
      format,
      formatLabel: lvl.arenaFormatLabel || 'ARENA TÁCTICA 360°',
      sectorTitle: lvl.title,
      loreSnippet: lvl.loreBrief || actLore.biomeStory,
      threatSummary: lvl.threatSummary || lvl.subtitle,
      current,
      target,
      wave: this.arenaWaveCurrent,
      maxWaves: this.arenaMaxWaves,
      portalUnlocked: this.arenaPortalUnlocked,
      detailText,
      speakerName: isArchitect ? 'El Arquitecto' : 'Elena (Enlace Exterior)',
      radioLine: isArchitect ? actLore.architectTaunt : actLore.allyWhisper,
    });
  }

  private buildArcadeArenaFloor(themeColor: number, skyColor: number, title: string, subtitle: string) {
    this.clearLevelEntities();
    this.clearHubScene();
    this.clearTitleLobbyScene();
    if (this.skylineMesh) {
      this.skylineMesh.visible = true;
    }

    this.scene.background = new THREE.Color(skyColor);
    this.scene.fog = new THREE.FogExp2(skyColor, 0.015);
    this.keyLight.color.setHex(themeColor);

    const arenaPlatforms: PlatformData[] = [
      { x: 0, y: 0, z: 0, w: 50, h: 1.4, d: 22 },
      { x: -12, y: 2.8, z: -5.5, w: 8, h: 0.7, d: 5 },
      { x: 12, y: 2.8, z: -5.5, w: 8, h: 0.7, d: 5 },
      { x: -12, y: 2.8, z: 5.5, w: 8, h: 0.7, d: 5 },
      { x: 12, y: 2.8, z: 5.5, w: 8, h: 0.7, d: 5 },
    ];
    arenaPlatforms.forEach((pd) => {
      const mesh = createPlatformMesh(pd, themeColor);
      this.scene.add(mesh);
      this.platforms.push({ mesh, data: { ...pd } });
    });

    const covers: CoverBlockData[] = [
      { x: -7, y: 0.7, z: 0, w: 1.4, h: 1.35, d: 3.4 },
      { x: 7, y: 0.7, z: 0, w: 1.4, h: 1.35, d: 3.4 },
      { x: 0, y: 0.7, z: -5.8, w: 3.2, h: 1.25, d: 1.4 },
      { x: 0, y: 0.7, z: 5.8, w: 3.2, h: 1.25, d: 1.4 },
    ];
    covers.forEach((cb) => {
      const mesh = createCoverBlockMesh(cb, themeColor);
      this.scene.add(mesh);
      this.coverBlocks.push({ ...cb });
      this.coverMeshes.push(mesh);
    });

    [
      { x: -18, y: 0.7, z: 0, boostY: 16.5 },
      { x: 18, y: 0.7, z: 0, boostY: 16.5 },
    ].forEach((jp) => {
      const mesh = createJumpPadMesh(themeColor);
      mesh.position.set(jp.x, jp.y, jp.z);
      this.scene.add(mesh);
      this.jumpPads.push({ ...jp, mesh });
    });

    (
      [
        { x: -3.5, y: 0.7, z: -3.5, kind: 'PLASMA' },
        { x: 3.5, y: 0.7, z: 3.5, kind: 'CRYO' },
      ] as Array<{ x: number; y: number; z: number; kind: 'PLASMA' | 'CRYO' }>
    ).forEach((b, idx) => {
      const bm = createExplosiveBarrelMesh(b.kind);
      bm.position.set(b.x, b.y, b.z);
      this.scene.add(bm);
      this.barrels.push({ id: idx + 1, x: b.x, y: b.y, z: b.z, kind: b.kind, exploded: false, mesh: bm });
    });

    this.spawnArenaWeatherMotes(themeColor, 50, 22);
    this.spawnArenaTurrets([
      { x: -9.5, y: 0.7, z: -5.5 },
      { x: 9.5, y: 0.7, z: 5.5 },
    ]);

    const hpMesh = createHealthPackMesh();
    hpMesh.position.set(-16, 1.5, 3.8);
    this.scene.add(hpMesh);
    this.healthPacks.push({ id: 701, x: -16, y: 1.5, z: 3.8, healAmount: 55, mesh: hpMesh, collected: false });

    const shMesh = createShieldPackMesh();
    shMesh.position.set(-16, 1.5, -3.8);
    this.scene.add(shMesh);
    this.shieldPacks.push({ id: 702, x: -16, y: 1.5, z: -3.8, shieldAmount: 55, mesh: shMesh, collected: false });

    this.currentLevelConfig = {
      sector: 40,
      title,
      subtitle,
      objectiveText: subtitle,
      themeColor,
      skyColor,
      fogDensity: 0.015,
      terminalX: 999,
      terminalY: 0,
      terminalZ: 0,
      platforms: arenaPlatforms,
      enemies: [],
      coins: [],
    };

    this.player.x = -15;
    this.player.y = 1.4;
    this.player.z = 0;
    this.player.vx = 0;
    this.player.vy = 0;
    this.player.vz = 0;
    this.player.isCrouching = false;
    this.player.facing = 1;
    this.player.facingX = 1;
    this.player.facingZ = 0;
    this.player.grounded = false;
    this.player.jumpsRemaining = this.player.maxJumps;
    this.player.invincibleTimer = 0.8;
    this.lastSafeX = -15;
    this.lastSafeY = 1.4;
    this.lastSafeZ = 0;

    if (this.playerMesh) {
      this.playerMesh.visible = true;
      this.playerMesh.position.set(this.player.x, this.player.y, this.player.z);
      this.playerMesh.rotation.y = Math.PI / 2;
    }
    this.missionEntryTimer = 1.3;
    this.camera.position.set(this.player.x - 5.5, 11.5, 20.5);
    this.camera.lookAt(this.player.x + 1.8, 1.5, 0);
    soundManager.playEntrySweep();
  }

  public startBossRush() {
    if (this.state === 'HUB_MAP' && this.hubData) {
      this.beginPortalLaunch('BOSS_RUSH');
      return;
    }
    this.startBossRushDirect();
  }

  private startBossRushDirect() {
    this.activeSportMode = 'NONE';
    this.player.hoverbikeMounted = false;
    this.applySuit(this.activeSuit.id, true);
    this.buildArcadeArenaFloor(0xf43f5e, 0x0b0514, 'MODO BOSS RUSH', 'Derrota a los 8 Jefes Cyber consecutivos');
    this.player.combatMode = 'BOSS_RUSH';
    this.activeMutator = 'NONE';
    this.player.activeMutator = 'NONE';
    this.player.bossRushIndex = 0;
    this.player.bossRushTotal = BOSS_RUSH_ROSTER.length;
    this.player.survivalWave = 0;
    this.bossRushTimerSec = 0;
    this.bossRushSpawnDelay = 0;
    this.spawnBossRushStage(0);
    this.setState('PLAYING');
    soundManager.startAmbientBGM();
    this.emitStatsSnapshot();
  }

  private spawnBossRushStage(index: number) {
    const cfg = BOSS_RUSH_ROSTER[index] || BOSS_RUSH_ROSTER[0];
    this.player.bossRushIndex = index;
    this.keyLight.color.setHex(cfg.themeColor);

    const scale = cfg.type === 'BOSS' ? 1.15 : 0.98;
    const group = createBossMesh(cfg.bossKey, scale);
    group.position.set(11, 0.75, 0);
    this.scene.add(group);
    this.enemies.push({
      id: 1000 + index,
      type: cfg.type,
      bossKey: cfg.bossKey,
      name: cfg.name,
      x: 11,
      y: 0.75,
      z: 0,
      hp: cfg.hp,
      maxHp: cfg.hp,
      vx: 3.1 + index * 0.18,
      vy: 0,
      vz: 2.4 + index * 0.12,
      patrolMinX: -4,
      patrolMaxX: 19,
      patrolMinZ: -7.5,
      patrolMaxZ: 7.5,
      shootCooldown: 1.1,
      meshGroup: group,
      damage: cfg.damage,
      points: cfg.points,
      bossPhase: 1,
      bossShield: 0,
      maxBossShield: 0,
      attackState: 'IDLE',
      attackTimer: 0,
      patternCd: 2.1,
      summonCount: 0,
    });
    this.spawnSparks(11, 2.2, 0, 28, cfg.themeColor);
    this.callbacks.onMessage(`BOSS RUSH ${index + 1}/${BOSS_RUSH_ROSTER.length}: ${cfg.name}`, 'warn');
  }

  public startSurvivalArena() {
    if (this.state === 'HUB_MAP' && this.hubData) {
      this.beginPortalLaunch('SURVIVAL');
      return;
    }
    this.startSurvivalArenaDirect();
  }

  private startSurvivalArenaDirect() {
    this.activeSportMode = 'NONE';
    this.player.hoverbikeMounted = false;
    this.applySuit(this.activeSuit.id, true);
    this.buildArcadeArenaFloor(0x38bdf8, 0x050b16, 'ARENA DE OLEADAS INFINITAS', 'Sobrevive y escala el récord de oleadas');
    this.player.combatMode = 'SURVIVAL';
    this.player.survivalWave = 1;
    this.player.bossRushIndex = 0;
    this.survivalWaveClearDelay = 0;
    this.spawnSurvivalWave(1);
    this.setState('PLAYING');
    soundManager.startAmbientBGM();
    this.emitStatsSnapshot();
  }

  private spawnSurvivalWave(wave: number) {
    this.player.survivalWave = wave;
    const cycleMutators: ArenaMutatorId[] = ['NONE', 'LUNAR_GRAVITY', 'HYPER_SPEED', 'DOUBLE_CREDITS', 'GLASS_CANNON'];
    this.activeMutator = wave <= 1 ? 'NONE' : cycleMutators[(wave - 1) % cycleMutators.length];
    this.player.activeMutator = this.activeMutator;
    const enemyCount = Math.min(11, 3 + Math.floor(wave * 1.15));
    const hasMiniBoss = wave % 4 === 0;

    for (let i = 0; i < enemyCount; i++) {
      const isDrone = i % 2 === 1;
      const sx = 6 + (i % 3) * 5.2 + (Math.random() - 0.5) * 2.5;
      const sz = ((i % 5) - 2) * 3.4;
      const sy = isDrone ? 2.4 : 0.85;
      const group = isDrone ? createCyberDroneMesh() : createCyberSkullMesh();
      group.position.set(sx, sy, sz);
      this.scene.add(group);
      const hp = (isDrone ? 75 : 95) + wave * 34;
      this.enemies.push({
        id: Date.now() + i,
        type: isDrone ? 'DRONE' : 'SKULL',
        name: `Oleada ${wave} · ${isDrone ? 'Dron' : 'Skull'}`,
        x: sx,
        y: sy,
        z: sz,
        hp,
        maxHp: hp,
        vx: (i % 2 === 0 ? 1 : -1) * Math.min(6.4, 3.2 + wave * 0.22),
        vy: 0,
        vz: (i % 3 === 0 ? 1 : -1) * 2.3,
        patrolMinX: -18,
        patrolMaxX: 21,
        patrolMinZ: -8.5,
        patrolMaxZ: 8.5,
        shootCooldown: 0.9 + (i % 3) * 0.4,
        meshGroup: group,
        damage: 14 + wave * 2.2,
        points: 140 + wave * 35,
      });
    }

    if (hasMiniBoss) {
      const bossEntry = BOSS_RUSH_ROSTER[(wave / 4 - 1) % BOSS_RUSH_ROSTER.length];
      const group = createBossMesh(bossEntry.bossKey, 0.96);
      group.position.set(14, 0.75, 0);
      this.scene.add(group);
      const bHp = 1100 + wave * 180;
      this.enemies.push({
        id: Date.now() + 999,
        type: 'MINIBOSS',
        bossKey: bossEntry.bossKey,
        name: `COMANDANTE OLEADA ${wave}`,
        x: 14,
        y: 0.75,
        z: 0,
        hp: bHp,
        maxHp: bHp,
        vx: 3.3,
        vy: 0,
        vz: 2.2,
        patrolMinX: -8,
        patrolMaxX: 20,
        patrolMinZ: -7.5,
        patrolMaxZ: 7.5,
        shootCooldown: 1.0,
        meshGroup: group,
        damage: 20 + wave * 1.8,
        points: 1800 + wave * 220,
        bossPhase: 1,
        bossShield: 0,
        maxBossShield: 0,
        attackState: 'IDLE',
        attackTimer: 0,
        patternCd: 2.2,
        summonCount: 0,
      });
    }

    this.callbacks.onMessage(
      hasMiniBoss ? `¡OLEADA ${wave} + COMANDANTE ÉLITE!` : `¡OLEADA ${wave} INICIADA! (${enemyCount} hostiles)`,
      hasMiniBoss ? 'warn' : 'info'
    );
  }

  // --- Playable 3D Story Mode: "Protocolo Ruptura: Regreso a la Realidad" ---
  public startStoryMode(chapter = 1) {
    if (this.state === 'HUB_MAP' && this.hubData) {
      this.beginPortalLaunch('STORY', chapter);
      return;
    }
    this.startStoryModeDirect(chapter);
  }

  private startStoryModeDirect(chapter = 1) {
    this.player.combatMode = 'SECTOR';
    const targetCh = Math.max(1, Math.min(6, chapter));
    this.storyChapter = targetCh;
    this.storyUnlocked = true;
    this.storyMidTriggered = false;
    this.refillAllWeaponMags();
    this.camLookInitialized = false;
    this.applySuit(this.activeSuit.id, true);
    this.triggerWeaponDeploy(false);
    this.buildStoryChapter3D(targetCh);
    this.setState('STORY_MODE');
    soundManager.startAmbientBGM();
  }

  private emitStoryState(progressCurrent: number, progressTarget: number, isCompleted = false, isEpilogue = false) {
    const cfg = STORY_CHAPTERS.find((c) => c.chapter === this.storyChapter) || STORY_CHAPTERS[0];
    let midTransmission: StoryChapterState['midTransmission'] = null;
    if (progressTarget > 0 && progressCurrent >= Math.ceil(progressTarget / 2) && cfg.midVoiceLine && cfg.midSpeakerName) {
      if (!this.storyMidTriggered) {
        this.storyMidTriggered = true;
        this.callbacks.onMessage(`📡 ${cfg.midSpeakerName}: "${cfg.midVoiceLine}"`, 'info');
      }
      midTransmission = {
        speakerRole: cfg.midSpeakerRole || 'STORY_ALLY',
        speakerName: cfg.midSpeakerName,
        voiceLine: cfg.midVoiceLine,
        emotionHint: cfg.midEmotionHint || 'Urgent tactical radio transmission in Spanish',
      };
    }

    this.callbacks.onStoryUpdate?.({
      chapter: cfg.chapter,
      totalChapters: STORY_CHAPTERS.length,
      title: cfg.title,
      subtitle: cfg.subtitle,
      objectiveText: cfg.objectiveText,
      progressCurrent,
      progressTarget,
      speakerRole: cfg.speakerRole,
      speakerName: cfg.speakerName,
      voiceLine: cfg.voiceLine,
      spokenScript: cfg.spokenScript,
      emotionHint: cfg.emotionHint,
      midTransmission,
      isCompleted,
      isEpilogue,
    });
  }

  private buildStoryChapter3D(chapter: number) {
    this.clearLevelEntities();
    this.clearHubScene();
    this.clearTitleLobbyScene();
    if (this.skylineMesh) {
      this.skylineMesh.visible = true;
    }

    const cfg = STORY_CHAPTERS.find((c) => c.chapter === chapter) || STORY_CHAPTERS[0];
    this.scene.background = new THREE.Color(cfg.skyColor);
    this.scene.fog = new THREE.FogExp2(cfg.skyColor, 0.017);
    this.keyLight.color.setHex(cfg.themeColor);

    const addPlat = (pd: PlatformData) => {
      const mesh = createPlatformMesh(pd, cfg.themeColor);
      this.scene.add(mesh);
      this.platforms.push({ mesh, data: { ...pd } });
    };

    const addStoryNode = (x: number, y: number, z: number, isBeacon = false) => {
      const group = new THREE.Group();
      const mat = new THREE.MeshStandardMaterial({
        color: isBeacon ? 0x38bdf8 : 0xfacc15,
        emissive: isBeacon ? 0x0284c7 : 0xeab308,
        emissiveIntensity: 1.4,
        roughness: 0.15,
        metalness: 0.7,
      });
      const crystal = new THREE.Mesh(
        isBeacon ? new THREE.CylinderGeometry(0.32, 0.42, 1.35, 8) : new THREE.OctahedronGeometry(0.58, 0),
        mat
      );
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(0.82, 0.05, 8, 24),
        new THREE.MeshBasicMaterial({ color: isBeacon ? 0x00f0ff : 0xfef08a })
      );
      ring.rotation.x = Math.PI / 2;
      group.add(crystal, ring);
      group.position.set(x, y, z);
      this.scene.add(group);
      this.storyNodes.push({ x, y, z, collected: false, mesh: group, isBeacon });
    };

    const spawnEnemy = (
      id: number,
      type: 'SKULL' | 'DRONE' | 'MINIBOSS' | 'BOSS',
      x: number,
      y: number,
      z: number,
      minX: number,
      maxX: number,
      name: string,
      bossKey?: string
    ) => {
      let group: THREE.Group;
      let hp = 180;
      let damage = 20;
      let points = 300;

      if (type === 'DRONE') {
        group = createCyberDroneMesh();
        hp = 160 + chapter * 35;
        damage = 18 + chapter * 3;
      } else if (type === 'SKULL') {
        group = createCyberSkullMesh();
        hp = 210 + chapter * 40;
        damage = 20 + chapter * 3;
      } else if (type === 'MINIBOSS') {
        group = createBossMesh(bossKey || 'MINIBOSS_TESLA', 0.98);
        hp = 1850;
        damage = 28;
        points = 3500;
      } else {
        group = createBossMesh(bossKey || 'BOSS_CRONOS_ABSOLUTE', 1.24);
        hp = 3800;
        damage = 34;
        points = 9000;
      }

      group.position.set(x, y, z);
      this.scene.add(group);
      this.enemies.push({
        id,
        type,
        bossKey,
        name,
        x,
        y,
        z,
        hp,
        maxHp: hp,
        vx: (id % 2 === 0 ? 1 : -1) * (type === 'BOSS' ? 3.2 : 3.6),
        vy: 0,
        vz: (id % 2 === 0 ? -1 : 1) * 2.2,
        patrolMinX: minX,
        patrolMaxX: maxX,
        patrolMinZ: z - 3.2,
        patrolMaxZ: z + 3.2,
        shootCooldown: 1.0 + (id % 3) * 0.45,
        meshGroup: group,
        damage,
        points,
        ...(type === 'BOSS' || type === 'MINIBOSS'
          ? {
              bossPhase: 1 as const,
              bossShield: 0,
              maxBossShield: 0,
              attackState: 'IDLE' as const,
              attackTimer: 0,
              patternCd: 2.2,
              summonCount: 0,
            }
          : {}),
      });
    };

    let terminalX = 0;
    let terminalY = 0.75;
    let terminalZ = -9.5;
    const storyArenaW = 38;
    const storyArenaD = 22;

    if (chapter === 1) {
      addPlat({ x: 0, y: 0, z: 0, w: storyArenaW, h: 1.4, d: storyArenaD });
      addPlat({ x: -11.5, y: 2.8, z: -4.5, w: 8.5, h: 0.7, d: 5.8 });
      addPlat({ x: 11.5, y: 2.8, z: 4.5, w: 8.5, h: 0.7, d: 5.8 });
      addPlat({ x: 0, y: 3.4, z: 0, w: 7.0, h: 0.7, d: 5.5, color: 0xfacc15 });

      const jp1 = createJumpPadMesh(cfg.themeColor);
      jp1.position.set(-14.5, 0.7, 5.5);
      this.scene.add(jp1);
      this.jumpPads.push({ x: -14.5, y: 0.7, z: 5.5, boostY: 15.2, mesh: jp1 });

      const jp2 = createJumpPadMesh(cfg.themeColor);
      jp2.position.set(14.5, 0.7, -5.5);
      this.scene.add(jp2);
      this.jumpPads.push({ x: 14.5, y: 0.7, z: -5.5, boostY: 15.2, mesh: jp2 });

      addStoryNode(-11.5, 4.1, -4.5);
      addStoryNode(0, 4.7, 0);
      addStoryNode(11.5, 4.1, 4.5);

      spawnEnemy(1, 'DRONE', -6, 2.2, -3.5, -15, 4, 'Dron Borra-Memoria');
      spawnEnemy(2, 'SKULL', 8, 0.7, 2.0, 0, 16, 'Centinela Amnesia');
      spawnEnemy(3, 'DRONE', 0, 2.5, -6.5, -10, 10, 'Vigilante Neural');

      terminalX = 0;
      terminalY = 0.75;
      terminalZ = -8.8;
      this.storyPortalActive = false;
      this.emitStoryState(0, 3);
    } else if (chapter === 2) {
      addPlat({ x: 0, y: 0, z: 0, w: storyArenaW, h: 1.4, d: storyArenaD });
      addPlat({ x: -10, y: 2.8, z: -4.5, w: 8, h: 0.8, d: 5.5 });
      addPlat({ x: 10, y: 2.8, z: 4.5, w: 8, h: 0.8, d: 5.5 });

      const barrelPts = [
        [-4.5, 0.7, 4.0],
        [4.5, 0.7, -4.0],
      ];
      barrelPts.forEach(([bx, by, bz], idx) => {
        const bKind = idx % 2 === 1 ? ('CRYO' as const) : ('PLASMA' as const);
        const bm = createExplosiveBarrelMesh(bKind);
        bm.position.set(bx, by, bz);
        this.scene.add(bm);
        this.barrels.push({ id: idx + 1, x: bx, y: by, z: bz, kind: bKind, exploded: false, mesh: bm });
      });

      spawnEnemy(1, 'SKULL', -5, 0.9, -2.5, -14, 2, 'Purga Alfa');
      spawnEnemy(2, 'DRONE', 2, 2.5, 2.5, -6, 12, 'Purga Beta');
      spawnEnemy(3, 'SKULL', 8, 0.9, -3.2, 0, 15, 'Purga Gamma');
      spawnEnemy(4, 'DRONE', 6, 4.0, 4.5, 2, 14, 'Purga Delta');
      spawnEnemy(5, 'MINIBOSS', 9, 0.8, 0, -6, 15, 'CARCELERO CORTAFUEGOS', 'MINIBOSS_TESLA');

      terminalX = 0;
      terminalY = 0.75;
      terminalZ = -8.8;
      this.storyPortalActive = false;
      this.emitStoryState(0, 5);
    } else if (chapter === 3) {
      // Chapter 3: Ecos del Hangar Olvidado (Beacons + Teleporters + Crates)
      addPlat({ x: 0, y: 0, z: 0, w: storyArenaW, h: 1.4, d: storyArenaD });
      addPlat({ x: -12, y: 2.6, z: -5.0, w: 8, h: 0.7, d: 5.5 });
      addPlat({ x: 12, y: 2.6, z: 5.0, w: 8, h: 0.7, d: 5.5 });

      const tpA = createArenaTeleporterMesh(cfg.themeColor);
      tpA.position.set(-15, 0.7, 7);
      this.scene.add(tpA);
      this.arenaTeleporters.push({ id: 'S3_TP1', x: -15, y: 0.7, z: 7, targetX: 15, targetY: 1.1, targetZ: -7, mesh: tpA });

      const tpB = createArenaTeleporterMesh(0xfacc15);
      tpB.position.set(15, 0.7, -7);
      this.scene.add(tpB);
      this.arenaTeleporters.push({ id: 'S3_TP2', x: 15, y: 0.7, z: -7, targetX: -15, targetY: 1.1, targetZ: 7, mesh: tpB });

      const cMesh = createSupplyCrateMesh('POWERUP');
      cMesh.position.set(0, 0.7, 4.5);
      this.scene.add(cMesh);
      this.supplyCrates.push({ id: 31, x: 0, y: 0.7, z: 4.5, hp: 40, rewardKind: 'POWERUP', broken: false, mesh: cMesh });

      addStoryNode(-12, 3.9, -5.0, true);
      addStoryNode(12, 3.9, 5.0, true);
      addStoryNode(0, 1.8, 0, true);

      spawnEnemy(1, 'DRONE', -7, 2.3, 2.0, -15, 3, 'Escáner Hangar Alfa');
      spawnEnemy(2, 'SKULL', 7, 0.8, -2.5, -2, 16, 'Guardia de Vanguardia');
      spawnEnemy(3, 'DRONE', 0, 2.6, -5.5, -10, 10, 'Rastreador Fantasma');

      terminalX = 0;
      terminalY = 0.75;
      terminalZ = -8.8;
      this.storyPortalActive = false;
      this.emitStoryState(0, 3);
    } else if (chapter === 4) {
      // Chapter 4: Bóveda de Ruptura Láser (Laser Gates + Speed Pads + 3 Exit Beacons)
      addPlat({ x: 0, y: 0, z: 0, w: storyArenaW, h: 1.4, d: storyArenaD });
      addPlat({ x: -11.5, y: 2.5, z: -4.5, w: 8, h: 0.7, d: 5.5 });
      addPlat({ x: 11.5, y: 2.5, z: 4.5, w: 8, h: 0.7, d: 5.5 });

      const sp1 = createSpeedPadMesh(1, 0);
      sp1.position.set(-4, 0.7, 4.5);
      this.scene.add(sp1);
      this.speedPads.push({ x: -4, y: 0.7, z: 4.5, dirX: 1, dirZ: 0, boostSpeed: 18, mesh: sp1 });

      const gates: LaserGateData[] = [
        { x: -6.5, y: 0.7, z: 0, w: 0.8, d: 10.0, clearanceY: 1.38, orientation: 'X' },
        { x: 6.5, y: 0.7, z: 0, w: 0.8, d: 10.0, clearanceY: 1.38, orientation: 'X' },
        { x: 0, y: 0.7, z: -5.5, w: 11.0, d: 0.8, clearanceY: 1.38, orientation: 'Z' },
      ];
      gates.forEach((g) => {
        const mesh = createLaserGateMesh(g, cfg.themeColor);
        this.scene.add(mesh);
        this.laserGates.push({ mesh, data: g });
      });

      addStoryNode(-11.5, 3.8, -4.5, true);
      addStoryNode(11.5, 3.8, 4.5, true);
      addStoryNode(0, 1.8, 0, true);

      spawnEnemy(1, 'DRONE', -4, 2.4, 3.5, -14, 6, 'Interceptor Túnel');
      spawnEnemy(2, 'SKULL', 8, 0.9, -3.5, -4, 15, 'Guardián Láser');

      terminalX = 0;
      terminalY = 0.75;
      terminalZ = -8.8;
      this.storyPortalActive = false;
      this.emitStoryState(0, 3);
    } else if (chapter === 5) {
      // Chapter 5: La Prueba del Espejo Neural (Shadow MiniBoss + 2 Amnesia Cores)
      addPlat({ x: 0, y: 0, z: 0, w: storyArenaW, h: 1.4, d: storyArenaD });
      addPlat({ x: -12, y: 2.8, z: -4.5, w: 7.5, h: 0.7, d: 5.0 });
      addPlat({ x: 12, y: 2.8, z: 4.5, w: 7.5, h: 0.7, d: 5.0 });

      const jpA = createJumpPadMesh(cfg.themeColor);
      jpA.position.set(-14.5, 0.7, -4.5);
      this.scene.add(jpA);
      this.jumpPads.push({ x: -14.5, y: 0.7, z: -4.5, boostY: 15.5, mesh: jpA });

      const hz = createHealingZoneMesh(2.4);
      hz.position.set(-13, 0.7, 5);
      this.scene.add(hz);
      this.healingZones.push({ x: -13, y: 0.7, z: 5, radius: 2.4, healPerSec: 12, shieldPerSec: 10, mesh: hz });

      addStoryNode(-12, 4.1, -4.5);
      addStoryNode(12, 4.1, 4.5);

      spawnEnemy(1, 'MINIBOSS', 7, 0.75, 0, -8, 14, 'CLON SOMBRA APEX', 'MINIBOSS_NANOBEAST');
      spawnEnemy(2, 'DRONE', -4, 2.4, -3.5, -14, 6, 'Eco Neural Alfa');
      spawnEnemy(3, 'DRONE', 4, 2.4, 3.5, -6, 14, 'Eco Neural Beta');

      terminalX = 0;
      terminalY = 0.75;
      terminalZ = -8.8;
      this.storyPortalActive = false;
      this.emitStoryState(0, 3);
    } else {
      // Chapter 6: El Núcleo del Arquitecto (Final Boss + Turrets + Teleporters + Portal Blanco)
      addPlat({ x: 0, y: 0, z: 0, w: storyArenaW, h: 1.4, d: storyArenaD });
      addPlat({ x: -11, y: 2.6, z: -5.0, w: 7, h: 0.7, d: 5.0 });
      addPlat({ x: -11, y: 2.6, z: 5.0, w: 7, h: 0.7, d: 5.0 });
      addPlat({ x: 11, y: 2.6, z: -5.0, w: 7, h: 0.7, d: 5.0 });
      addPlat({ x: 11, y: 2.6, z: 5.0, w: 7, h: 0.7, d: 5.0 });

      const jpMesh = createJumpPadMesh(cfg.themeColor);
      jpMesh.position.set(-15, 0.7, 0);
      this.scene.add(jpMesh);
      this.jumpPads.push({ x: -15, y: 0.7, z: 0, boostY: 16.0, mesh: jpMesh });

      const hz6 = createHealingZoneMesh(2.4);
      hz6.position.set(-14, 0.7, 6.5);
      this.scene.add(hz6);
      this.healingZones.push({ x: -14, y: 0.7, z: 6.5, radius: 2.4, healPerSec: 14, shieldPerSec: 10, mesh: hz6 });

      this.spawnArenaTurrets([
        { x: -8.5, y: 0.7, z: -5.5 },
        { x: 8.5, y: 0.7, z: 5.5 },
      ]);

      spawnEnemy(1, 'BOSS', 6, 0.75, 0, -8, 14, 'EL ARQUITECTO SUPREMO', 'BOSS_CRONOS_ABSOLUTE');

      terminalX = 0;
      terminalY = 0.75;
      terminalZ = -8.8;
      this.storyPortalActive = false;
      this.emitStoryState(0, 1);
    }

    this.arenaPerimeterMesh = createArenaPerimeterMesh(storyArenaW, storyArenaD, 0.7, cfg.themeColor);
    this.scene.add(this.arenaPerimeterMesh);

    this.currentLevelConfig = {
      sector: 40 + chapter,
      title: cfg.title,
      subtitle: cfg.subtitle,
      objectiveText: cfg.objectiveText,
      arenaWidth: storyArenaW,
      arenaDepth: storyArenaD,
      themeColor: cfg.themeColor,
      skyColor: cfg.skyColor,
      fogDensity: 0.017,
      terminalX,
      terminalY,
      terminalZ,
      platforms: this.platforms.map((p) => p.data),
      enemies: [],
      coins: [],
    };

    // Medical & Shield support packs in every Story arena
    const hpMesh = createHealthPackMesh();
    hpMesh.position.set(-14, 1.6, 3.0);
    this.scene.add(hpMesh);
    this.healthPacks.push({ id: 901, x: -14, y: 1.6, z: 3.0, healAmount: 60, mesh: hpMesh, collected: false });

    const shMesh = createShieldPackMesh();
    shMesh.position.set(14, 1.6, -3.0);
    this.scene.add(shMesh);
    this.shieldPacks.push({ id: 902, x: 14, y: 1.6, z: -3.0, shieldAmount: 60, mesh: shMesh, collected: false });

    this.terminalMesh = createTerminalMesh(chapter === 6 ? 0xffffff : cfg.themeColor);
    this.terminalMesh.position.set(terminalX, terminalY, terminalZ);
    this.terminalMesh.visible = chapter !== 6;
    this.scene.add(this.terminalMesh);

    this.player.x = -12;
    this.player.y = 1.4;
    this.player.z = 7.0;
    this.player.vx = 0;
    this.player.vy = 0;
    this.player.vz = 0;
    this.player.facing = 1;
    this.player.facingX = 0.65;
    this.player.facingZ = -0.76;
    this.player.grounded = false;
    this.player.jumpsRemaining = this.player.maxJumps;
    this.player.invincibleTimer = 0.8;
    this.lastSafeX = -12;
    this.lastSafeY = 1.4;
    this.lastSafeZ = 7.0;

    if (this.playerMesh) {
      this.playerMesh.visible = true;
      this.playerMesh.position.set(this.player.x, this.player.y, this.player.z);
      this.playerMesh.rotation.y = Math.atan2(this.player.facingX, this.player.facingZ);
    }

    this.missionEntryTimer = 1.4;
    this.camLookInitialized = false;
    this.camLookAheadX = 0;
    this.camLookAheadZ = 0;
    this.camera.position.set(this.player.x - 4.5, 11.5, this.player.z + 16.5);
    this.camera.lookAt(0, 1.5, -1.0);
    this.spawnSparks(this.player.x, this.player.y + 1.0, this.player.z, 24, cfg.themeColor);
    soundManager.playEntrySweep();
    this.emitStatsSnapshot();
    this.callbacks.onCombatObjectiveUpdate?.(null);
    this.callbacks.onMessage(`${cfg.title} · ${cfg.subtitle}`, 'info');
  }

  private getAimVector3D(spawnX: number, spawnY: number, spawnZ: number): { dx: number; dy: number; dz: number } {
    const fx = this.player.facingX;
    const fz = this.player.facingZ;
    const fLen = Math.hypot(fx, fz) || 1;
    const nfx = fx / fLen;
    const nfz = fz / fLen;

    let bestDist = 24;
    let bestVec: { dx: number; dy: number; dz: number } | null = null;

    // Soft 3D Aim-Assist towards enemies inside forward ~47° cone
    for (const enemy of this.enemies) {
      if (enemy.isDead) continue;
      const dx = enemy.x - spawnX;
      const dy = (enemy.y + (enemy.type === 'BOSS' ? 2.2 : enemy.type === 'MINIBOSS' ? 1.6 : 0.9)) - spawnY;
      const dz = enemy.z - spawnZ;
      const horiz = Math.hypot(dx, dz);
      const dist3d = Math.hypot(dx, dy, dz);
      if (horiz < 0.01 || dist3d > bestDist || Math.abs(dy) > 6.5) continue;

      const dot = (dx / horiz) * nfx + (dz / horiz) * nfz;
      if (dot >= 0.66) {
        bestDist = dist3d;
        const len3 = dist3d || 1;
        bestVec = { dx: dx / len3, dy: dy / len3, dz: dz / len3 };
      }
    }

    // Also assist aiming at unexploded plasma barrels or uncompleted arena NODE pylons
    if (!bestVec) {
      for (const barrel of this.barrels) {
        if (barrel.exploded) continue;
        const dx = barrel.x - spawnX;
        const dy = barrel.y + 0.65 - spawnY;
        const dz = barrel.z - spawnZ;
        const horiz = Math.hypot(dx, dz);
        const dist3d = Math.hypot(dx, dy, dz);
        if (horiz < 0.01 || dist3d > 18 || Math.abs(dy) > 3.5) continue;
        const dot = (dx / horiz) * nfx + (dz / horiz) * nfz;
        if (dot >= 0.78) {
          bestVec = { dx: dx / dist3d, dy: dy / dist3d, dz: dz / dist3d };
          break;
        }
      }
    }

    if (!bestVec) {
      for (const node of this.arenaNodes) {
        if (node.completed || node.kind !== 'NODE') continue;
        const dx = node.x - spawnX;
        const dy = node.y + 1.15 - spawnY;
        const dz = node.z - spawnZ;
        const horiz = Math.hypot(dx, dz);
        const dist3d = Math.hypot(dx, dy, dz);
        if (horiz < 0.01 || dist3d > 20 || Math.abs(dy) > 5.0) continue;
        const dot = (dx / horiz) * nfx + (dz / horiz) * nfz;
        if (dot >= 0.72) {
          bestVec = { dx: dx / dist3d, dy: dy / dist3d, dz: dz / dist3d };
          break;
        }
      }
    }

    return bestVec || { dx: nfx, dy: 0, dz: nfz };
  }

  private rotateHorizDir(dx: number, dz: number, angleRad: number): { x: number; z: number } {
    const c = Math.cos(angleRad);
    const s = Math.sin(angleRad);
    return {
      x: dx * c - dz * s,
      z: dx * s + dz * c,
    };
  }

  // --- Realistic 3D Shooting, Brass Casings, Criticals, Floating Damage & Protocolo Apex ---
  private spawnFloatingDamage(x: number, y: number, z: number, amount: number, isCrit: boolean) {
    const rounded = Math.max(1, Math.round(amount));
    const label = isCrit ? `¡CRÍTICO! ${rounded}` : `${rounded}`;
    const sprite = createDamageNumberSprite(
      label,
      isCrit,
      this.damageTexCache,
      this.renderer.capabilities.getMaxAnisotropy()
    );
    sprite.position.set(x + (Math.random() - 0.5) * 0.55, y + 0.35, z + (Math.random() - 0.5) * 0.4);
    sprite.scale.set(isCrit ? 2.85 : 2.15, isCrit ? 1.08 : 0.82, 1);
    this.scene.add(sprite);
    this.damageSprites.push({
      sprite,
      vy: isCrit ? 2.4 : 1.75,
      life: isCrit ? 0.92 : 0.72,
      maxLife: isCrit ? 0.92 : 0.72,
    });
  }

  private spawnFloatingText(x: number, y: number, z: number, label: string) {
    const sprite = createDamageNumberSprite(
      label,
      true,
      this.damageTexCache,
      this.renderer.capabilities.getMaxAnisotropy()
    );
    sprite.position.set(x, y, z);
    sprite.scale.set(2.9, 1.08, 1);
    this.scene.add(sprite);
    this.damageSprites.push({
      sprite,
      vy: 2.2,
      life: 1.0,
      maxLife: 1.0,
    });
  }

  public triggerApexUltimate(): boolean {
    if (this.state !== 'PLAYING' && this.state !== 'STORY_MODE') return false;
    if (this.player.apexCharge < 100) {
      this.callbacks.onMessage(`Protocolo Apex al ${Math.round(this.player.apexCharge)}%`, 'info');
      return false;
    }

    this.player.apexCharge = 0;
    this.player.apexActiveTimer = 6.0;
    this.player.shield = Math.min(this.player.maxShield, this.player.shield + 45);
    this.player.invincibleTimer = Math.max(this.player.invincibleTimer, 1.2);
    this.cameraShake = 0.55;
    this.hitstopTimer = 0.06;
    soundManager.playApexUltimate();
    this.spawnSparks(this.player.x, this.player.y + 1.0, this.player.z, 36, 0xfacc15);
    this.spawnSparks(this.player.x, this.player.y + 1.0, this.player.z, 26, 0x00f0ff);

    // Expanding Golden/Cyan Shockwave Ring (Loop-managed)
    this.spawnExpandingRing(this.player.x, this.player.y + 0.25, this.player.z, 0xfacc15, 0.55, 28, 0.45);
    this.spawnExpandingRing(this.player.x, this.player.y + 0.3, this.player.z, 0x00f0ff, 0.4, 22, 0.38);

    const novaDmg = (290 + this.upgrades.firepower * 48) * this.activeSuit.damageMultiplier;
    this.enemies.forEach((enemy) => {
      if (enemy.isDead) return;
      const dist = Math.hypot(enemy.x - this.player.x, enemy.y - this.player.y, enemy.z - this.player.z);
      if (dist <= 13.5) {
        this.applyDamageToEnemy(enemy, novaDmg, { kind: 'APEX', isCrit: true, x: enemy.x, y: enemy.y + 1.4, z: enemy.z });
        this.spawnSparks(enemy.x, enemy.y + 1.0, enemy.z, 14, 0xfacc15);
      }
    });

    this.callbacks.onMessage('¡PROTOCOLO APEX ACTIVADO! Onda Nova + 6s Hipercadencia y Críticos', 'success');
    this.emitStatsSnapshot();
    return true;
  }

  private fireWeapon() {
    if (this.heroReloadTimer > 0) return;
    if (this.player.shootCooldown > 0) return;
    const wType = this.player.currentWeapon;
    const maxAmmo = this.getWeaponClipMax(wType);
    if (this.weaponAmmoMap[wType] === undefined) {
      this.weaponAmmoMap[wType] = maxAmmo;
    }
    const infiniteClip = this.player.apexActiveTimer > 0 || (this.player.overdriveTimer || 0) > 0;
    if (!infiniteClip && (this.weaponAmmoMap[wType] ?? 0) <= 0) {
      this.triggerWeaponReload();
      return;
    }

    const w = WEAPONS[wType];
    const fireRateMult = Math.max(0.55, 1 - this.upgrades.fireRate * 0.07) * (this.player.apexActiveTimer > 0 ? 0.62 : 1.0);
    const overdriveRateMult = (this.player.overdriveTimer || 0) > 0 ? 0.65 : 1.0;
    this.player.shootCooldown = w.fireRateCooldown * fireRateMult * overdriveRateMult;
    this.heroDeployTimer = 0;

    if (!infiniteClip) {
      this.weaponAmmoMap[wType] = Math.max(0, (this.weaponAmmoMap[wType] ?? maxAmmo) - 1);
    }
    this.weaponHeatLevel = Math.min(1, this.weaponHeatLevel + this.getWeaponHeatGain(wType));

    const recoilDuration =
      wType === 'SMG'
        ? 0.085
        : wType === 'PISTOL'
        ? 0.115
        : wType === 'SPREAD'
        ? 0.21
        : wType === 'RAIL' || wType === 'GAMMA_RAY' || wType === 'CASINO_ROYAL_FLUSH'
        ? 0.23
        : wType === 'ROCKET' || wType === 'PLASMA_CANNON' || wType === 'SOLAR_FLARE'
        ? 0.26
        : wType === 'ANTIMATTER' || wType === 'QUANTUM_DEVASTATOR' || wType === 'CASINO_MIDAS_OMEGA'
        ? 0.30
        : 0.14;
    this.heroRecoilMax = recoilDuration;
    this.heroRecoilTimer = recoilDuration;

    const glassMult = this.activeMutator === 'GLASS_CANNON' ? 1.35 : 1.0;
    const damage = w.damage * this.activeSuit.damageMultiplier * (1 + this.upgrades.firepower * 0.1) * glassMult;
    soundManager.playLaser(wType);

    const muzzleOffset =
      wType === 'PISTOL'
        ? 0.72
        : wType === 'RAIL' || wType === 'GAMMA_RAY' || wType === 'CASINO_ROYAL_FLUSH'
        ? 1.24
        : wType === 'ROCKET' || wType === 'ANTIMATTER' || wType === 'QUANTUM_DEVASTATOR' || wType === 'CASINO_MIDAS_OMEGA'
        ? 1.15
        : 0.92;
    const muzzleX = this.player.x + this.player.facingX * muzzleOffset;
    const muzzleY = this.player.y + (this.player.isCrouching ? 0.78 : 1.32);
    const muzzleZ = this.player.z + this.player.facingZ * muzzleOffset;

    const aim = this.getAimVector3D(muzzleX, muzzleY, muzzleZ);
    this.heroAimActiveTimer = 0.72;
    this.heroAimPitch = THREE.MathUtils.clamp(Math.asin(THREE.MathUtils.clamp(aim.dy, -0.5, 0.5)), -0.45, 0.45);

    // Rich Weapon-Specific Muzzle Sparks & Thermal Heat Particles + Dynamic Light Pulse
    this.spawnWeaponFireVfx(muzzleX, muzzleY, muzzleZ, aim.dx, aim.dy, aim.dz, wType, w.color, this.weaponHeatLevel);
    if (this.muzzleLight) {
      this.muzzleLight.color.setHex(w.color);
      this.muzzleLight.position.set(muzzleX, muzzleY + 0.2, muzzleZ);
      this.muzzleLight.intensity = w.isExplosive || w.penetrating ? 5.5 : 3.2;
      this.muzzleLightTimer = 0.075;
    }

    if (!infiniteClip && (this.weaponAmmoMap[wType] ?? 0) <= 0) {
      this.triggerWeaponReload();
    } else {
      this.syncWeaponHudFields();
    }

    // Eject Realistic Brass Shell Casing
    if (w.hasShellCasings) {
      const casingMesh = createShellCasingMesh(this.player.currentWeapon);
      const rightSideX = -this.player.facingZ;
      const rightSideZ = this.player.facingX;
      casingMesh.position.set(muzzleX, muzzleY + 0.08, muzzleZ);
      this.scene.add(casingMesh);

      this.shellCasings.push({
        x: muzzleX,
        y: muzzleY + 0.08,
        z: muzzleZ,
        vx: -this.player.facingX * (Math.random() * 2 + 1.5) + rightSideX * 2.2,
        vy: Math.random() * 3.2 + 4.2,
        vz: -this.player.facingZ * (Math.random() * 2 + 1.5) + rightSideZ * 2.2,
        rotX: Math.random() * Math.PI,
        rotY: Math.random() * Math.PI,
        rotZ: Math.random() * Math.PI,
        vRotX: (Math.random() - 0.5) * 20,
        vRotY: (Math.random() - 0.5) * 20,
        life: 2.2,
        mesh: casingMesh,
      });
    }

    const weaponType = this.player.currentWeapon;
    const isExplosive = !!this.activeSuit.explosiveBullets || !!w.isExplosive;

    const spawnBullet = (
      vx: number,
      vy: number,
      vz: number,
      opts: {
        life: number;
        dmg: number;
        gravity?: number;
        penetrating?: boolean;
        explosive?: boolean;
        forwardOffset?: number;
      }
    ) => {
      const mesh = createProjectileMesh(weaponType, 1);
      const fwd = opts.forwardOffset || 0;
      const sx = muzzleX + aim.dx * fwd;
      const sy = muzzleY + aim.dy * fwd;
      const sz = muzzleZ + aim.dz * fwd;
      mesh.position.set(sx, sy, sz);
      mesh.rotation.y = Math.atan2(-vz, vx);
      this.scene.add(mesh);

      this.projectiles.push({
        x: sx,
        y: sy,
        z: sz,
        vx,
        vy,
        vz,
        damage: opts.dmg,
        isEnemy: false,
        weaponType,
        life: opts.life,
        maxLife: opts.life,
        penetrating: opts.penetrating,
        gravity: opts.gravity,
        isExplosive: opts.explosive,
        mesh,
      });
    };

    if (weaponType === 'PISTOL' || weaponType === 'SMG' || weaponType === 'BLASTER' || weaponType === 'CHAIN_VOLT' || weaponType === 'CRYO_SHARD' || weaponType === 'GRAV_PULSE') {
      const jitterY = weaponType === 'SMG' ? (Math.random() - 0.5) * 1.4 : 0;
      spawnBullet(aim.dx * w.bulletSpeed, aim.dy * w.bulletSpeed + jitterY, aim.dz * w.bulletSpeed, {
        life: weaponType === 'GRAV_PULSE' ? 1.45 : weaponType === 'CHAIN_VOLT' ? 1.15 : 1.4,
        dmg: damage,
        gravity: w.gravityEffect,
        explosive: isExplosive,
      });
    } else if (weaponType === 'SOLAR_FLARE') {
      [-0.1, 0, 0.1].forEach((angle) => {
        const dirRot = this.rotateHorizDir(aim.dx, aim.dz, angle);
        spawnBullet(dirRot.x * w.bulletSpeed, aim.dy * w.bulletSpeed, dirRot.z * w.bulletSpeed, {
          life: 1.15,
          dmg: damage,
          explosive: isExplosive,
        });
      });
    } else if (weaponType === 'SPREAD') {
      [-0.16, 0, 0.16].forEach((angle) => {
        const dirRot = this.rotateHorizDir(aim.dx, aim.dz, angle);
        spawnBullet(dirRot.x * w.bulletSpeed, aim.dy * w.bulletSpeed + angle * 2.5, dirRot.z * w.bulletSpeed, {
          life: 1.0,
          dmg: damage,
          gravity: w.gravityEffect,
          explosive: isExplosive,
        });
      });
    } else if (weaponType === 'RAIL' || weaponType === 'GAMMA_RAY') {
      spawnBullet(aim.dx * w.bulletSpeed, aim.dy * w.bulletSpeed, aim.dz * w.bulletSpeed, {
        life: 0.78,
        dmg: damage,
        penetrating: true,
        explosive: isExplosive,
        forwardOffset: 0.9,
      });
    } else if (weaponType === 'ROCKET') {
      spawnBullet(aim.dx * w.bulletSpeed, aim.dy * w.bulletSpeed, aim.dz * w.bulletSpeed, {
        life: 2.0,
        dmg: damage,
        gravity: w.gravityEffect,
        explosive: true,
        forwardOffset: 0.25,
      });
    } else if (weaponType === 'TESLA_BEAM') {
      spawnBullet(
        aim.dx * w.bulletSpeed,
        aim.dy * w.bulletSpeed + (Math.random() - 0.5) * 2.2,
        aim.dz * w.bulletSpeed,
        {
          life: 0.55,
          dmg: damage,
          explosive: isExplosive,
          forwardOffset: 0.3,
        }
      );
    } else if (weaponType === 'PLASMA_CANNON') {
      spawnBullet(aim.dx * w.bulletSpeed, aim.dy * w.bulletSpeed, aim.dz * w.bulletSpeed, {
        life: 1.5,
        dmg: damage * 2,
        explosive: true,
        forwardOffset: 0.3,
      });
    } else if (weaponType === 'CASINO_JACKPOT') {
      [-0.04, 0.04].forEach((angle) => {
        const dirRot = this.rotateHorizDir(aim.dx, aim.dz, angle);
        spawnBullet(dirRot.x * w.bulletSpeed, aim.dy * w.bulletSpeed, dirRot.z * w.bulletSpeed, {
          life: 1.3,
          dmg: damage,
          explosive: isExplosive,
          forwardOffset: 0.2,
        });
      });
    } else if (weaponType === 'CASINO_ROYAL_FLUSH') {
      [-0.24, -0.12, 0, 0.12, 0.24].forEach((angle) => {
        const dirRot = this.rotateHorizDir(aim.dx, aim.dz, angle);
        spawnBullet(dirRot.x * w.bulletSpeed, aim.dy * w.bulletSpeed + Math.abs(angle) * 0.5, dirRot.z * w.bulletSpeed, {
          life: 1.15,
          dmg: damage,
          penetrating: true,
          explosive: isExplosive,
          forwardOffset: 0.25,
        });
      });
    } else if (weaponType === 'CASINO_MIDAS_OMEGA') {
      spawnBullet(aim.dx * w.bulletSpeed, aim.dy * w.bulletSpeed, aim.dz * w.bulletSpeed, {
        life: 1.65,
        dmg: damage,
        penetrating: true,
        explosive: true,
        forwardOffset: 0.55,
      });
    } else if (weaponType === 'QUANTUM_DEVASTATOR') {
      [-0.14, 0, 0.14].forEach((angle) => {
        const dirRot = this.rotateHorizDir(aim.dx, aim.dz, angle);
        spawnBullet(dirRot.x * w.bulletSpeed, aim.dy * w.bulletSpeed, dirRot.z * w.bulletSpeed, {
          life: 1.8,
          dmg: damage,
          penetrating: true,
          explosive: true,
          forwardOffset: 0.5,
        });
      });
    } else {
      // ANTIMATTER: Massive Singularity Core
      spawnBullet(aim.dx * w.bulletSpeed, aim.dy * w.bulletSpeed, aim.dz * w.bulletSpeed, {
        life: 2.2,
        dmg: damage,
        penetrating: true,
        explosive: true,
        forwardOffset: 0.5,
      });
    }
  }

  public launchBomb() {
    if (this.state !== 'PLAYING' && this.state !== 'STORY_MODE') return;
    if (this.player.bombsCount <= 0) {
      this.callbacks.onMessage('¡Sin bombas cuánticas!', 'warn');
      return;
    }
    this.player.bombsCount--;
    soundManager.playClick();

    const mesh = createBombMesh();
    const sx = this.player.x + this.player.facingX * 0.7;
    const sy = this.player.y + (this.player.isCrouching ? 0.85 : 1.25);
    const sz = this.player.z + this.player.facingZ * 0.7;
    mesh.position.set(sx, sy, sz);
    this.scene.add(mesh);

    this.bombs.push({
      x: sx,
      y: sy,
      z: sz,
      vx: this.player.facingX * 11.5,
      vy: 8.5,
      vz: this.player.facingZ * 11.5,
      timer: 1.35,
      mesh,
    });
  }

  private detonateBarrel(barrel: ExplosiveBarrelData) {
    if (barrel.exploded) return;
    barrel.exploded = true;
    if (barrel.mesh) {
      this.scene.remove(barrel.mesh);
    }

    const isCryo = barrel.kind === 'CRYO';
    soundManager.playBombExplosion();
    this.cameraShake = 0.45;
    if (isCryo) {
      this.spawnSparks(barrel.x, barrel.y + 0.6, barrel.z, 28, 0x38bdf8);
      this.spawnSparks(barrel.x, barrel.y + 0.6, barrel.z, 16, 0xe0f2fe);
      this.spawnExpandingRing(barrel.x, barrel.y + 0.2, barrel.z, 0x38bdf8, 0.4, 16, 0.38);
    } else {
      this.spawnSparks(barrel.x, barrel.y + 0.6, barrel.z, 28, 0xf97316);
      this.spawnSparks(barrel.x, barrel.y + 0.6, barrel.z, 16, 0xfacc15);
    }

    const blastRadius = isCryo ? 6.6 : 6.2;
    const barrelDamage = Math.round((isCryo ? 145 : 190) + this.currentSector * 12);

    this.enemies.forEach((enemy) => {
      if (enemy.isDead) return;
      const dist = Math.hypot(enemy.x - barrel.x, enemy.y - barrel.y, enemy.z - barrel.z);
      if (dist < blastRadius) {
        if (isCryo) {
          enemy.slowTimer = Math.max(enemy.slowTimer || 0, 4.0);
          this.spawnFloatingText(enemy.x, enemy.y + 1.85, enemy.z, '¡CONGELADO!');
        }
        this.applyDamageToEnemy(enemy, barrelDamage, { kind: 'EXPLOSIVE', isCrit: true, x: enemy.x, y: enemy.y + 1.2, z: enemy.z });
        this.spawnSparks(enemy.x, enemy.y + 0.9, enemy.z, 12, isCryo ? 0x38bdf8 : 0xff3300);
      }
    });

    this.callbacks.onMessage(
      isCryo ? '❄️ ¡Barril Criogénico detonado! Enemigos ralentizados' : '¡Barril de Plasma detonado!',
      'info'
    );
  }

  private explodeBomb(bomb: BombEntity) {
    soundManager.playBombExplosion();
    this.cameraShake = 0.55;
    this.hitstopTimer = 0.06;

    this.spawnSparks(bomb.x, bomb.y, bomb.z, 36, 0xff3300);
    this.spawnSparks(bomb.x, bomb.y, bomb.z, 20, 0x00f0ff);

    // Shockwave ring (Loop-managed)
    this.spawnExpandingRing(bomb.x, bomb.y + 0.15, bomb.z, 0x00ffff, 0.45, 19, 0.38);

    const blastRadius = 8.5;
    const bombDamage = 280 * this.activeSuit.damageMultiplier * (1 + this.upgrades.firepower * 0.1);

    this.enemies.forEach((enemy) => {
      if (enemy.isDead) return;
      const dist = Math.hypot(enemy.x - bomb.x, enemy.y - bomb.y, enemy.z - bomb.z);
      if (dist < blastRadius) {
        this.applyDamageToEnemy(enemy, bombDamage, { kind: 'EXPLOSIVE', isCrit: true, x: enemy.x, y: enemy.y + 1.2, z: enemy.z });
        this.spawnSparks(enemy.x, enemy.y + 0.8, enemy.z, 12, 0xff0055);
      }
    });

    this.barrels.forEach((barrel) => {
      if (!barrel.exploded && Math.hypot(barrel.x - bomb.x, barrel.y - bomb.y, barrel.z - bomb.z) < blastRadius) {
        this.detonateBarrel(barrel);
      }
    });

    this.scene.remove(bomb.mesh);
  }

  private clearBossChargeLane(enemyId: number) {
    for (let i = this.bossChargeLanes.length - 1; i >= 0; i--) {
      const lane = this.bossChargeLanes[i];
      if (lane.enemyId === enemyId) {
        this.scene.remove(lane.mesh);
        lane.mesh.geometry.dispose();
        lane.mat.dispose();
        this.bossChargeLanes.splice(i, 1);
      }
    }
  }

  private spawnBossChargeLane(enemyId: number, x: number, y: number, z: number, yaw: number, len: number, color: number) {
    this.clearBossChargeLane(enemyId);
    const geo = new THREE.PlaneGeometry(3.2, len);
    const mat = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.36,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.rotation.order = 'YXZ';
    mesh.rotation.y = yaw;
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(x + Math.sin(yaw) * (len * 0.5), y + 0.09, z + Math.cos(yaw) * (len * 0.5));
    this.scene.add(mesh);
    this.bossChargeLanes.push({ enemyId, mesh, mat });
  }

  private applyDamageToEnemy(
    enemy: EnemyData,
    rawDamage: number,
    opts?: { kind?: 'PLASMA' | 'EXPLOSIVE' | 'DOT' | 'APEX'; isCrit?: boolean; x?: number; y?: number; z?: number; silentText?: boolean }
  ): number {
    if (enemy.isDead) return 0;

    if ((enemy.bossShield || 0) > 0) {
      const bonusMult = opts?.kind === 'EXPLOSIVE' || opts?.kind === 'APEX' ? 1.2 : 1.05;
      const shieldDmg = Math.max(1, Math.round(rawDamage * bonusMult));
      enemy.bossShield = Math.max(0, (enemy.bossShield || 0) - shieldDmg);
      this.triggerEnemyHitFlash(enemy);
      if (!opts?.silentText) {
        this.spawnFloatingDamage(opts?.x ?? enemy.x, opts?.y ?? enemy.y + 1.3, opts?.z ?? enemy.z, shieldDmg, false);
      }
      if (Math.random() < 0.7) {
        this.spawnSparks(opts?.x ?? enemy.x, opts?.y ?? enemy.y + 1.4, opts?.z ?? enemy.z, 6, 0x38bdf8);
      }
      if ((enemy.bossShield || 0) <= 0) {
        enemy.attackState = 'STAGGERED';
        enemy.attackTimer = 2.6;
        enemy.patternCd = 3.1;
        this.clearBossChargeLane(enemy.id);
        this.slowMoTimer = Math.max(this.slowMoTimer, 0.22);
        soundManager.playParry();
        this.spawnExpandingRing(enemy.x, enemy.y + 0.35, enemy.z, 0xfacc15, 0.7, 18, 0.42);
        this.spawnSparks(enemy.x, enemy.y + 1.6, enemy.z, 28, 0xfacc15);
        this.spawnFloatingText(enemy.x, enemy.y + 2.4, enemy.z, '¡ESCUDO ROTO! +50% DAÑO');
        this.callbacks.onMessage(`💥 ¡ESCUDO DE ${enemy.name || 'JEFE'} DESTRUIDO! Aturdido 2.6s (+50% daño)`, 'success');
      }
      return shieldDmg;
    }

    const staggerMult = enemy.attackState === 'STAGGERED' ? 1.5 : 1.0;
    const hpDmg = Math.max(1, Math.round(rawDamage * staggerMult));
    enemy.hp -= hpDmg;
    this.triggerEnemyHitFlash(enemy);
    if (!opts?.silentText) {
      this.spawnFloatingDamage(
        opts?.x ?? enemy.x,
        opts?.y ?? enemy.y + 1.2,
        opts?.z ?? enemy.z,
        hpDmg,
        !!opts?.isCrit || enemy.attackState === 'STAGGERED'
      );
    }

    if ((enemy.type === 'BOSS' || enemy.type === 'MINIBOSS') && enemy.hp > 0 && !enemy.isDead) {
      const fx = this.getEnemyFx(enemy);
      if ((enemy.bossPhase || 1) < 2 && enemy.hp <= enemy.maxHp * 0.65) {
        enemy.bossPhase = 2;
        const shieldAmt = Math.round(enemy.maxHp * (enemy.type === 'BOSS' ? 0.32 : 0.24));
        enemy.maxBossShield = shieldAmt;
        enemy.bossShield = shieldAmt;
        enemy.attackState = 'IDLE';
        enemy.attackTimer = 0;
        enemy.patternCd = 1.4;
        this.clearBossChargeLane(enemy.id);
        soundManager.playBossShockwaveWarn();
        this.spawnExpandingRing(enemy.x, enemy.y + 0.4, enemy.z, 0x38bdf8, 0.9, 18, 0.45);
        this.spawnSparks(enemy.x, enemy.y + 1.8, enemy.z, 26, 0x38bdf8);
        this.callbacks.onMessage(`🛡️ ¡${enemy.name || 'JEFE'} ACTIVA FASE II: ESCUDO TÁCTICO!`, 'warn');
      } else if ((enemy.bossPhase || 1) < 3 && enemy.hp <= enemy.maxHp * 0.35) {
        enemy.bossPhase = 3;
        fx.enraged = true;
        enemy.attackState = 'IDLE';
        enemy.attackTimer = 0;
        enemy.patternCd = 1.1;
        this.clearBossChargeLane(enemy.id);
        soundManager.playBossShockwaveWarn();
        this.spawnExpandingRing(enemy.x, enemy.y + 0.4, enemy.z, 0xf43f5e, 1.0, 22, 0.48);
        this.spawnSparks(enemy.x, enemy.y + 2.0, enemy.z, 34, 0xf43f5e);
        this.callbacks.onMessage(`🔥 ¡${enemy.name || 'JEFE'} ENTRA EN FASE III: SOBRECARGA CARMESÍ!`, 'warn');
      }
    }

    if (enemy.hp <= 0 && !enemy.isDead) {
      this.destroyEnemy(enemy);
    }
    return hpDmg;
  }

  private destroyEnemy(enemy: EnemyData) {
    enemy.isDead = true;
    this.clearBossChargeLane(enemy.id);
    this.enemyFxState.delete(enemy.id);
    soundManager.playEnemyDestroyed();
    this.enemiesDefeated += 1;
    if (enemy.type === 'MINIBOSS') {
      this.minibossesDefeated += 1;
    } else if (enemy.type === 'BOSS') {
      this.bossesDefeated += 1;
    }
    this.player.score += enemy.points;

    // Multi-Kill Streak ("RACHA LETAL")
    this.killStreakCount += 1;
    this.maxKillStreak = Math.max(this.maxKillStreak, this.killStreakCount);
    this.killStreakTimer = 4.4;
    this.player.killStreak = this.killStreakCount;
    this.incrementContractProgress('HUNTER_KILLS', 1);
    if (this.killStreakCount >= 3) {
      soundManager.playKillstreak(this.killStreakCount);
      this.player.apexCharge = Math.min(100, this.player.apexCharge + 4);
      this.player.score += this.killStreakCount * 35;
      if (this.killStreakCount === 3 || this.killStreakCount === 5 || this.killStreakCount % 5 === 0) {
        this.callbacks.onMessage(`🔥 ¡RACHA LETAL x${this.killStreakCount}! (+${this.killStreakCount * 35} PTS · +APEX)`, 'success');
      }
    }

    // Expanding burst ring on kill
    this.spawnExpandingRing(
      enemy.x,
      enemy.y + 0.25,
      enemy.z,
      enemy.type === 'BOSS' ? 0xfacc15 : enemy.type === 'MINIBOSS' ? 0xf43f5e : 0x00f0ff,
      0.35,
      enemy.type === 'BOSS' ? 16 : 9,
      enemy.type === 'BOSS' ? 0.5 : 0.28
    );

    // Charge Protocolo Apex on kills & trigger Bullet-Time Slow-Mo Kill Cam on Boss/MiniBoss
    const apexGain = enemy.type === 'BOSS' || enemy.type === 'MINIBOSS' ? 35 : 14;
    this.player.apexCharge = Math.min(100, this.player.apexCharge + apexGain);
    if (enemy.type === 'BOSS' || enemy.type === 'MINIBOSS') {
      this.slowMoTimer = 1.05;
      soundManager.playBossSlowMo();
    }

    // Drop Nano-Créditos with suit + luck + mutator multiplier
    const bonusSuit = this.activeSuit.coinBonusMultiplier || 1.0;
    const bonusLuck = 1 + this.upgrades.luckMagnet * 0.12;
    const mutCoins = this.activeMutator === 'DOUBLE_CREDITS' ? 2.0 : 1.0;
    let baseDrop = Math.floor(Math.random() * 15 + 15 + this.currentSector * 1.5);
    if (enemy.type === 'BOSS') {
      baseDrop = 250 + this.currentSector * 22;
    } else if (enemy.type === 'MINIBOSS') {
      baseDrop = 160 + this.currentSector * 14;
    }
    const earned = Math.round(baseDrop * bonusSuit * bonusLuck * mutCoins);
    this.player.coins += earned;

    this.spawnSparks(enemy.x, enemy.y + 0.8, enemy.z, enemy.type === 'BOSS' ? 32 : enemy.type === 'MINIBOSS' ? 26 : 18, 0x00f0ff);
    this.scene.remove(enemy.meshGroup);

    // 28% chance for defeated enemy to drop an Energy Shield Cell at enemy 3D spot
    if (Math.random() < 0.28) {
      const dropMesh = createShieldPackMesh();
      dropMesh.position.set(enemy.x, enemy.y + 0.55, enemy.z);
      this.scene.add(dropMesh);
      this.shieldPacks.push({
        id: Date.now() + Math.random(),
        x: enemy.x,
        y: enemy.y + 0.55,
        z: enemy.z,
        shieldAmount: 25,
        mesh: dropMesh,
        collected: false,
      });
    }

    // 24% chance to drop a Temporary 3D Combat Power-Up (Overdrive / Magnet Surge / Invuln Prism / Apex Battery)
    if (Math.random() < 0.24) {
      const kinds: CombatPowerupKind[] = ['OVERDRIVE', 'MAGNET_SURGE', 'INVULN_PRISM', 'APEX_BATTERY'];
      const kind = kinds[Math.floor(Math.random() * kinds.length)];
      const pMesh = createCombatPowerupMesh(kind);
      pMesh.position.set(enemy.x + 0.45, Math.max(0.65, enemy.y + 0.65), enemy.z);
      this.scene.add(pMesh);
      this.combatPowerups.push({
        id: Date.now() + Math.random(),
        kind,
        x: enemy.x + 0.45,
        y: Math.max(0.65, enemy.y + 0.65),
        z: enemy.z,
        life: 14,
        mesh: pMesh,
        collected: false,
      });
    }

    if (this.state === 'STORY_MODE') {
      if (this.storyChapter === 2) {
        const deadCount = this.enemies.filter((e) => e.isDead).length;
        this.emitStoryState(deadCount, Math.max(1, this.enemies.length));
      } else if (this.storyChapter === 5) {
        const shadowDead = !this.enemies.some((e) => e.type === 'MINIBOSS' && !e.isDead);
        const nodesDone = this.storyNodes.filter((n) => n.collected).length;
        this.emitStoryState(nodesDone + (shadowDead ? 1 : 0), this.storyNodes.length + 1);
        if (enemy.type === 'MINIBOSS') {
          this.callbacks.onMessage('¡Clon Sombra APEX vencido! Recoge los Núcleos de Amnesia y sal por el Portal.', 'success');
        }
      } else if (this.storyChapter === 6 && enemy.type === 'BOSS') {
        this.storyPortalActive = true;
        if (this.terminalMesh) {
          this.terminalMesh.visible = true;
        }
        this.emitStoryState(1, 1);
        soundManager.playVictory();
        this.callbacks.onMessage('¡EL ARQUITECTO SUPREMO HA CAÍDO! Cruza el Portal Blanco hacia la Realidad.', 'success');
      }
      this.evaluateAchievements(true);
      return;
    }

    if (this.player.combatMode === 'BOSS_RUSH') {
      const anyAlive = this.enemies.some((e) => !e.isDead);
      if (!anyAlive) {
        if (this.player.bossRushIndex + 1 >= BOSS_RUSH_ROSTER.length) {
          const { rank, bonus } = this.computeMissionRank(true);
          this.player.lastRankGrade = rank;
          this.player.lastRankBonus = bonus;
          this.player.coins += 750 + bonus;
          this.player.score += 8000;
          this.bossRushWins += 1;
          const finishSec = Math.round(this.bossRushTimerSec);
          if (this.bestBossRushTimeSec === null || finishSec < this.bestBossRushTimeSec) {
            this.bestBossRushTimeSec = finishSec;
          }
          soundManager.playVictory();
          soundManager.playRankFanfare(rank);
          this.incrementContractProgress('SECTOR_CONQUEROR', 1);
          this.evaluateAchievements(true);
          this.callbacks.onMessage(`¡BOSS RUSH COMPLETADO EN ${finishSec}s! RANGO ${rank} (+${750 + bonus} 🪙)`, 'success');
          this.setState('VICTORY');
        } else {
          this.bossRushSpawnDelay = 1.65;
          soundManager.playVictory();
          this.callbacks.onMessage(`¡Jefe ${this.player.bossRushIndex + 1}/8 derrotado! (+35 HP / +40 Escudo en camino)`, 'success');
          this.evaluateAchievements(true);
        }
      }
      return;
    }

    if (this.player.combatMode === 'SURVIVAL') {
      const anyAlive = this.enemies.some((e) => !e.isDead);
      if (!anyAlive && this.survivalWaveClearDelay <= 0) {
        this.survivalWaveClearDelay = 1.75;
        this.bestSurvivalWave = Math.max(this.bestSurvivalWave, this.player.survivalWave);
        this.bestSurvivalScore = Math.max(this.bestSurvivalScore, this.player.score);
        this.incrementContractProgress('SECTOR_CONQUEROR', 1);
        soundManager.playVictory();
        this.callbacks.onMessage(`¡Oleada ${this.player.survivalWave} superada! Preparando siguiente oleada...`, 'success');
      }
      this.evaluateAchievements(true);
      return;
    }

    if (enemy.type === 'BOSS') {
      this.arenaPortalUnlocked = true;
      this.updateArenaTerminalVisual();
      if (this.currentSector === 40) {
        const { rank, bonus } = this.computeMissionRank(false);
        this.player.lastRankGrade = rank;
        this.player.lastRankBonus = bonus;
        this.player.coins += bonus;
        this.storyUnlocked = true;
        this.storyChapter = 1;
        this.incrementContractProgress('SECTOR_CONQUEROR', 1);
        this.callbacks.onMessage(`¡CRONOS TITAN DESTRUIDO! RANGO ${rank} (+${bonus} 🪙) · MODO HISTORIA DESBLOQUEADO.`, 'success');
        soundManager.playVictory();
        soundManager.playRankFanfare(rank);
        this.evaluateAchievements(true);
        this.setState('VICTORY');
      } else {
        this.callbacks.onMessage(`¡${enemy.name || 'Jefe'} Eliminado! Avanza al Portal de Extracción Norte.`, 'success');
        soundManager.playVictory();
        this.evaluateAchievements(true);
      }
    } else if (enemy.type === 'MINIBOSS') {
      this.arenaPortalUnlocked = true;
      this.updateArenaTerminalVisual();
      this.callbacks.onMessage(`¡${enemy.name || 'Mini-Jefe'} Neutralizado! Portal de extracción desbloqueado.`, 'success');
      soundManager.playVictory();
      this.evaluateAchievements(true);
    } else {
      const format = this.currentLevelConfig?.arenaFormat;
      if (format === 'PURGE_SWARM' || format === 'SKY_BRIDGE') {
        const anyAlive = this.enemies.some((e) => !e.isDead);
        if (!anyAlive) {
          if (!this.arenaReinforcementsSpawned && this.arenaMaxWaves > 1) {
            this.spawnArenaReinforcements();
          } else {
            this.arenaPortalUnlocked = true;
            this.updateArenaTerminalVisual();
            soundManager.playVictory();
            this.callbacks.onMessage('¡Arena despejada! Portal de Extracción Norte ACTIVO.', 'success');
          }
        }
      }
      this.evaluateAchievements(true);
    }
    this.emitArenaObjective(true);
  }

  private pushParticle(opts: {
    x: number;
    y: number;
    z: number;
    vx: number;
    vy: number;
    vz: number;
    color: number;
    kind: 'SPARK' | 'HEAT' | 'VENT';
    life: number;
    baseScale: number;
    gravity?: number;
    drag?: number;
  }) {
    if (this.particles.length >= 260) {
      const oldest = this.particles.shift();
      if (oldest) {
        this.scene.remove(oldest.mesh);
        oldest.mat.dispose();
      }
    }
    const geo =
      opts.kind === 'SPARK' ? _sparkUnitGeo : opts.kind === 'HEAT' ? _heatUnitGeo : _ventUnitGeo;
    const mat = new THREE.MeshBasicMaterial({
      color: opts.color,
      transparent: true,
      opacity: opts.kind === 'VENT' ? 0.62 : 0.94,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(opts.x, opts.y, opts.z);
    mesh.scale.setScalar(opts.baseScale);
    this.scene.add(mesh);

    this.particles.push({
      mesh,
      mat,
      kind: opts.kind,
      vx: opts.vx,
      vy: opts.vy,
      vz: opts.vz,
      gravity: opts.gravity ?? (opts.kind === 'SPARK' ? -13.5 : opts.kind === 'HEAT' ? 3.8 : 2.1),
      drag: opts.drag ?? (opts.kind === 'SPARK' ? 2.4 : 1.6),
      baseScale: opts.baseScale,
      life: opts.life,
      maxLife: opts.life,
      seed: Math.random() * 6.28,
    });
  }

  private spawnSparks(x: number, y: number, z: number, count = 10, color = 0x00f0ff) {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const elev = (Math.random() - 0.25) * 0.9;
      const speed = Math.random() * 8.5 + 3.2;
      this.pushParticle({
        x,
        y,
        z,
        vx: Math.cos(angle) * Math.cos(elev) * speed,
        vy: Math.sin(elev) * speed + 2.4,
        vz: Math.sin(angle) * Math.cos(elev) * speed,
        color,
        kind: 'SPARK',
        life: 0.34 + Math.random() * 0.16,
        baseScale: 0.72 + Math.random() * 0.45,
      });
    }
  }

  private spawnWeaponFireVfx(
    mx: number,
    my: number,
    mz: number,
    dx: number,
    dy: number,
    dz: number,
    weaponType: WeaponType,
    weaponColor: number,
    heatLevel: number
  ) {
    const isHeavy =
      weaponType === 'ROCKET' ||
      weaponType === 'PLASMA_CANNON' ||
      weaponType === 'ANTIMATTER' ||
      weaponType === 'QUANTUM_DEVASTATOR' ||
      weaponType === 'CASINO_MIDAS_OMEGA' ||
      weaponType === 'SOLAR_FLARE';
    const isRail = weaponType === 'RAIL' || weaponType === 'GAMMA_RAY' || weaponType === 'CASINO_ROYAL_FLUSH';
    const sparkCount = isHeavy ? 14 : isRail ? 12 : weaponType === 'SPREAD' ? 11 : 7;

    for (let i = 0; i < sparkCount; i++) {
      const spread = weaponType === 'SPREAD' ? 0.56 : isHeavy ? 0.44 : 0.28;
      const sx = dx + (Math.random() - 0.5) * spread;
      const sy = dy + (Math.random() - 0.5) * spread;
      const sz = dz + (Math.random() - 0.5) * spread;
      const sLen = Math.hypot(sx, sy, sz) || 1;
      const spd = (isRail ? 15 : isHeavy ? 11.5 : 10) + Math.random() * 6.5;
      const col = i % 3 === 0 ? 0xffffff : i % 2 === 0 ? weaponColor : 0xfacc15;
      this.pushParticle({
        x: mx,
        y: my,
        z: mz,
        vx: (sx / sLen) * spd,
        vy: (sy / sLen) * spd + 0.9,
        vz: (sz / sLen) * spd,
        color: col,
        kind: 'SPARK',
        life: 0.22 + Math.random() * 0.14,
        baseScale: isHeavy ? 1.15 : 0.82,
        gravity: -11.5,
        drag: 3.4,
      });
    }

    // Buoyant Heat Embers & Plasma Glow Shimmer
    const heatCount = Math.round((isHeavy ? 8 : isRail ? 6 : 4) + heatLevel * 5);
    const rx = -dz;
    const rz = dx;
    for (let i = 0; i < heatCount; i++) {
      const side = (Math.random() - 0.5) * 0.48;
      const heatCol = weaponType === 'CRYO_SHARD' ? 0x67e8f9 : i % 2 === 0 ? 0xff7a18 : weaponColor;
      this.pushParticle({
        x: mx - dx * 0.25 + rx * side,
        y: my + (Math.random() - 0.3) * 0.18,
        z: mz - dz * 0.25 + rz * side,
        vx: dx * (1.2 + Math.random() * 1.8) + rx * side * 2.6,
        vy: 1.4 + Math.random() * 2.2,
        vz: dz * (1.2 + Math.random() * 1.8) + rz * side * 2.6,
        color: heatCol,
        kind: 'HEAT',
        life: 0.38 + Math.random() * 0.24,
        baseScale: (isHeavy ? 1.05 : 0.78) * (0.8 + heatLevel * 0.45),
        gravity: 3.2,
        drag: 2.2,
      });
    }

    // Rocket / Heavy Cannon rear backblast or thermal vent puff
    if (weaponType === 'ROCKET' || weaponType === 'PLASMA_CANNON' || heatLevel > 0.55) {
      for (let i = 0; i < 4; i++) {
        this.pushParticle({
          x: mx - dx * 0.55,
          y: my,
          z: mz - dz * 0.55,
          vx: -dx * (2.5 + Math.random() * 2.5) + (Math.random() - 0.5) * 1.8,
          vy: 1.6 + Math.random() * 1.4,
          vz: -dz * (2.5 + Math.random() * 2.5) + (Math.random() - 0.5) * 1.8,
          color: heatLevel > 0.72 ? 0xff5a1f : weaponColor,
          kind: 'VENT',
          life: 0.44 + Math.random() * 0.16,
          baseScale: 0.85,
          gravity: 2.5,
          drag: 2.8,
        });
      }
    }
  }

  private spawnReloadHeatVent(x: number, y: number, z: number, fx: number, fz: number, weaponColor: number) {
    const rx = -fz;
    const rz = fx;
    for (let i = 0; i < 12; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const isSpark = i < 5;
      this.pushParticle({
        x: x + fx * 0.65 + rx * side * 0.16,
        y: y + 1.24,
        z: z + fz * 0.65 + rz * side * 0.16,
        vx: rx * side * (2.4 + Math.random() * 2.6) + fx * 0.8,
        vy: 1.8 + Math.random() * 2.4,
        vz: rz * side * (2.4 + Math.random() * 2.6) + fz * 0.8,
        color: isSpark ? weaponColor : i % 3 === 0 ? 0xff7a18 : 0xbae6fd,
        kind: isSpark ? 'SPARK' : 'VENT',
        life: isSpark ? 0.30 : 0.52,
        baseScale: isSpark ? 0.75 : 1.05,
        gravity: isSpark ? -10 : 2.8,
        drag: 2.4,
      });
    }
  }

  private updateParticles(dt: number, t: number) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.life -= dt;
      if (pt.life <= 0) {
        this.scene.remove(pt.mesh);
        pt.mat.dispose();
        this.particles.splice(i, 1);
        continue;
      }

      const damp = Math.exp(-pt.drag * dt);
      pt.vx *= damp;
      pt.vz *= damp;
      pt.vy = pt.vy * damp + pt.gravity * dt;

      pt.mesh.position.x += pt.vx * dt;
      pt.mesh.position.y += pt.vy * dt;
      pt.mesh.position.z += pt.vz * dt;

      const lifeRatio = Math.max(0.001, pt.life / pt.maxLife);
      if (pt.kind === 'SPARK') {
        const spd = Math.hypot(pt.vx, pt.vy, pt.vz);
        if (spd > 0.05) {
          _particleDir.set(pt.vx / spd, pt.vy / spd, pt.vz / spd);
          pt.mesh.quaternion.setFromUnitVectors(_particleAxis, _particleDir);
        }
        const stretch = Math.min(2.6, 0.75 + spd * 0.12);
        const w = Math.max(0.08, lifeRatio) * pt.baseScale;
        pt.mesh.scale.set(w, w * stretch, w);
        pt.mat.opacity = Math.min(1, lifeRatio * 1.35);
      } else if (pt.kind === 'HEAT') {
        const flicker = 0.8 + 0.25 * Math.sin(t * 28 + pt.seed);
        const s = Math.max(0.05, Math.sin(lifeRatio * Math.PI * 0.85)) * pt.baseScale * flicker;
        pt.mesh.scale.setScalar(s);
        pt.mat.opacity = lifeRatio * 0.92;
      } else {
        const grow = (1 + (1 - lifeRatio) * 1.45) * pt.baseScale;
        pt.mesh.scale.setScalar(grow);
        pt.mesh.rotation.y += dt * 4.5;
        pt.mesh.rotation.x += dt * 3.0;
        pt.mat.opacity = lifeRatio * 0.56;
      }
    }
  }

  private dampAngle(current: number, target: number, lambda: number, dt: number): number {
    let diff = target - current;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    return current + diff * (1 - Math.exp(-lambda * dt));
  }

  private shortestAngleDiff(current: number, target: number): number {
    let diff = target - current;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    return diff;
  }

  // --- Procedural Character Rig Animation (Walk / Idle / Crouch / Jump / Recoil / Reload / Deploy / Interact) ---
  private animateCharacterRig(
    rig: CharacterRig | undefined,
    opts: {
      speedRatio: number;
      grounded: boolean;
      isCrouching?: boolean;
      crouchBlend?: number;
      walkPhase: number;
      walkBlend: number;
      time: number;
      interactT: number;
      interactMax: number;
      recoilT: number;
      recoilMax?: number;
      deployT?: number;
      deployMax?: number;
      reloadT?: number;
      reloadMax?: number;
      heat?: number;
      turnRate?: number;
      aimPitch?: number;
      aimBlend?: number;
      weaponType?: WeaponType;
      isHero: boolean;
      role?: string;
    },
    dt: number
  ) {
    if (!rig) return;

    const wb = opts.walkBlend;
    const ph = opts.walkPhase;
    const cb = opts.crouchBlend ?? (opts.isCrouching ? 1 : 0);
    const idleBreath = Math.sin(opts.time * 2.6);
    const interP = opts.interactT > 0 ? Math.sin((opts.interactT / opts.interactMax) * Math.PI) : 0;
    const kickP = opts.isHero && this.heroKickTimer > 0 ? Math.sin((this.heroKickTimer / 0.36) * Math.PI) : 0;
    const rMax = Math.max(0.06, opts.recoilMax || 0.14);
    const recoilP = opts.recoilT > 0 ? Math.min(1, opts.recoilT / rMax) : 0;
    const recoilSnap = recoilP > 0 ? Math.pow(Math.sin(recoilP * Math.PI), 0.72) : 0;
    const deployP =
      opts.deployT && opts.deployT > 0 && opts.deployMax
        ? 1 - Math.max(0, Math.min(1, opts.deployT / opts.deployMax))
        : 1;
    const isDeploying = !!(opts.deployT && opts.deployT > 0);
    const reloadP =
      opts.reloadT && opts.reloadT > 0 && opts.reloadMax
        ? 1 - Math.max(0, Math.min(1, opts.reloadT / opts.reloadMax))
        : 0;
    const isReloading = !!(opts.reloadT && opts.reloadT > 0);
    const heat = Math.max(0, Math.min(1, opts.heat ?? 0));
    const turnRate = THREE.MathUtils.clamp(opts.turnRate ?? 0, -1, 1);
    const aimBlend = THREE.MathUtils.clamp(opts.aimBlend ?? 0, 0, 1);
    const aimWorldPitch = -THREE.MathUtils.clamp(opts.aimPitch ?? 0, -0.45, 0.45) * aimBlend;
    const wt = opts.weaponType || 'BLASTER';

    // Determine Weapon Grip Profile for Stance, Deploy, Reload & Recoil Choreography
    const isOneHandPistol = wt === 'PISTOL';
    const isHeavyShoulder = wt === 'ROCKET';
    const isHeavyCannon =
      wt === 'PLASMA_CANNON' ||
      wt === 'ANTIMATTER' ||
      wt === 'CASINO_MIDAS_OMEGA' ||
      wt === 'QUANTUM_DEVASTATOR' ||
      wt === 'SOLAR_FLARE';
    const isLongPrecision = wt === 'RAIL' || wt === 'GAMMA_RAY' || wt === 'CASINO_ROYAL_FLUSH';
    const isShotgunPump = wt === 'SPREAD';
    const isTesla = wt === 'TESLA_BEAM';
    const isRapidCqb = wt === 'SMG' || wt === 'CHAIN_VOLT' || wt === 'CRYO_SHARD';

    // 1. Legs & Knees (Crisp stride, Airborne tuck, Kick, or Crouch — feet stay planted cleanly while turning)
    if (kickP > 0.01) {
      rig.leftLeg.rotation.x = THREE.MathUtils.damp(rig.leftLeg.rotation.x, 0.25 * kickP, 22, dt);
      rig.leftLowerLeg.rotation.x = THREE.MathUtils.damp(rig.leftLowerLeg.rotation.x, 0.18 * kickP, 22, dt);
      rig.rightLeg.rotation.x = THREE.MathUtils.damp(rig.rightLeg.rotation.x, -1.25 * kickP, 26, dt);
      rig.rightLowerLeg.rotation.x = THREE.MathUtils.damp(rig.rightLowerLeg.rotation.x, 0.22 * kickP, 26, dt);
    } else if (!opts.grounded) {
      const airL = -0.34 - cb * 0.36;
      const airLKnee = 0.58 + cb * 0.65;
      const airR = 0.22 - cb * 0.45;
      const airRKnee = 0.44 + cb * 0.68;
      rig.leftLeg.rotation.x = THREE.MathUtils.damp(rig.leftLeg.rotation.x, airL, 16, dt);
      rig.leftLowerLeg.rotation.x = THREE.MathUtils.damp(rig.leftLowerLeg.rotation.x, airLKnee, 16, dt);
      rig.rightLeg.rotation.x = THREE.MathUtils.damp(rig.rightLeg.rotation.x, airR, 16, dt);
      rig.rightLowerLeg.rotation.x = THREE.MathUtils.damp(rig.rightLowerLeg.rotation.x, airRKnee, 16, dt);
    } else {
      const walkSwing = 0.78 * (1 - cb * 0.38);
      const lSwing = Math.sin(ph) * walkSwing * wb - cb * 0.84;
      const rSwing = Math.sin(ph + Math.PI) * walkSwing * wb - cb * 0.68;
      const lKnee = Math.max(0, -Math.cos(ph) * 0.96 + 0.1) * wb * (1 - cb * 0.45) + cb * 1.44;
      const rKnee = Math.max(0, -Math.cos(ph + Math.PI) * 0.96 + 0.1) * wb * (1 - cb * 0.45) + cb * 1.28;

      rig.leftLeg.rotation.x = THREE.MathUtils.damp(rig.leftLeg.rotation.x, lSwing, 22, dt);
      rig.rightLeg.rotation.x = THREE.MathUtils.damp(rig.rightLeg.rotation.x, rSwing, 22, dt);
      rig.leftLowerLeg.rotation.x = THREE.MathUtils.damp(rig.leftLowerLeg.rotation.x, lKnee, 22, dt);
      rig.rightLowerLeg.rotation.x = THREE.MathUtils.damp(rig.rightLowerLeg.rotation.x, rKnee, 22, dt);
    }

    // 2. Hips & Torso (Double-frequency crisp stride bob + Upper-Body Turn Bank + Stance Twist)
    const strideBob = opts.grounded ? Math.abs(Math.sin(ph)) * 0.058 * wb * (1 - cb * 0.4) : 0;
    const baseHipsY = THREE.MathUtils.lerp(0.96, 0.56, cb);
    const targetHipsY = baseHipsY + strideBob + idleBreath * 0.014 * (1 - wb);
    rig.hips.position.y = THREE.MathUtils.damp(rig.hips.position.y, targetHipsY, 20, dt);
    rig.hips.rotation.z = THREE.MathUtils.damp(rig.hips.rotation.z, Math.sin(ph) * 0.042 * wb, 18, dt);

    const reloadBell = isReloading ? Math.sin(reloadP * Math.PI) : 0;
    const deployBell = isDeploying ? Math.sin(deployP * Math.PI) : 0;
    const stanceTorsoYaw =
      opts.isHero && !interP
        ? isLongPrecision
          ? 0.24 * (1 - wb * 0.45)
          : isHeavyCannon || isHeavyShoulder
          ? 0.18 * (1 - wb * 0.4)
          : isShotgunPump
          ? 0.16 * (1 - wb * 0.45)
          : 0.08 * aimBlend
        : 0;
    const heavyKickPitch = opts.isHero ? -recoilSnap * (isHeavyCannon || isHeavyShoulder ? 0.19 : isLongPrecision || isShotgunPump ? 0.12 : 0.045) : 0;
    const reloadTorsoTwist = isReloading ? reloadBell * (isHeavyCannon || isHeavyShoulder ? -0.26 : -0.16) : 0;
    const targetTorsoLean =
      0.13 * wb + 0.24 * cb + 0.12 * interP + idleBreath * 0.015 + heavyKickPitch + reloadBell * 0.09 + aimWorldPitch * 0.18;
    const targetTorsoTwist = -Math.sin(ph) * 0.10 * wb + stanceTorsoYaw + reloadTorsoTwist + turnRate * 0.16;
    const targetTorsoBank = opts.isHero ? -turnRate * 0.11 * (0.35 + wb * 0.65) : 0;
    rig.torso.rotation.x = THREE.MathUtils.damp(rig.torso.rotation.x, targetTorsoLean, 20, dt);
    rig.torso.rotation.y = THREE.MathUtils.damp(rig.torso.rotation.y, targetTorsoTwist, 18, dt);
    rig.torso.rotation.z = THREE.MathUtils.damp(rig.torso.rotation.z, targetTorsoBank, 18, dt);

    // 3. Head (Stabilization + Sightline Aim Tracking + Look-Into-Turn + Reload Glance)
    const interactNod = interP > 0 ? Math.sin((1 - opts.interactT / opts.interactMax) * Math.PI * 2) * 0.16 : 0;
    const headPitch = -0.05 * wb - 0.21 * cb + interactNod + reloadBell * 0.15 + idleBreath * 0.022 + aimWorldPitch * 0.55;
    const headYaw = !opts.isHero
      ? Math.sin(opts.time * 0.9) * 0.12 * (1 - interP)
      : -stanceTorsoYaw * 0.72 + turnRate * 0.2 - reloadBell * 0.12;
    rig.head.rotation.x = THREE.MathUtils.damp(rig.head.rotation.x, headPitch, 18, dt);
    rig.head.rotation.y = THREE.MathUtils.damp(rig.head.rotation.y, headYaw, 18, dt);

    // 4. Arms, Forearms & Per-Weapon Deploy / Reload / Recoil / Aiming Choreography
    if (opts.isHero) {
      const airOffset = opts.grounded ? 0 : -0.32;

      let stanceArmLX = -0.15;
      let stanceArmLY = 0;
      let stanceArmLZ = 0;
      let stanceForeLX = -0.45;
      let stanceForeLY = 0;
      let stanceSupportWeight = 0;

      if (isOneHandPistol) {
        stanceArmLX = 0.18 + recoilSnap * 0.15;
        stanceArmLY = 0.08 * aimBlend;
        stanceArmLZ = -0.08;
        stanceForeLX = -0.68;
        stanceForeLY = 0.05 * aimBlend;
        stanceSupportWeight = 0.22 * (1 - wb * 0.65) + 0.12 * aimBlend;
      } else if (isHeavyShoulder) {
        stanceArmLX = -0.78 - recoilSnap * 0.24 + aimWorldPitch * 0.3;
        stanceArmLY = 0.46;
        stanceArmLZ = 0.34; // Positive Z swings LeftArm inward across chest toward foregrip
        stanceForeLX = -0.94 + recoilSnap * 0.16;
        stanceForeLY = 0.24;
        stanceSupportWeight = THREE.MathUtils.clamp(0.82 + aimBlend * 0.18 - wb * 0.22, 0.55, 1.0);
      } else if (isHeavyCannon) {
        stanceArmLX = -0.64 - recoilSnap * 0.28 + aimWorldPitch * 0.3;
        stanceArmLY = 0.48;
        stanceArmLZ = 0.36;
        stanceForeLX = -0.82 + recoilSnap * 0.18;
        stanceForeLY = 0.26;
        stanceSupportWeight = THREE.MathUtils.clamp(0.84 + aimBlend * 0.16 - wb * 0.22, 0.58, 1.0);
      } else if (isLongPrecision) {
        stanceArmLX = -0.86 - recoilSnap * 0.14 + aimWorldPitch * 0.32;
        stanceArmLY = 0.52;
        stanceArmLZ = 0.38;
        stanceForeLX = -0.62;
        stanceForeLY = 0.24;
        stanceSupportWeight = THREE.MathUtils.clamp(0.88 + aimBlend * 0.12 - wb * 0.22, 0.62, 1.0);
      } else if (isShotgunPump) {
        const pumpMotion = Math.sin(recoilP * Math.PI) * 0.28;
        stanceArmLX = -0.72 - pumpMotion + aimWorldPitch * 0.3;
        stanceArmLY = 0.46;
        stanceArmLZ = 0.34;
        stanceForeLX = -0.74 + pumpMotion * 0.85;
        stanceForeLY = 0.24;
        stanceSupportWeight = THREE.MathUtils.clamp(0.82 + aimBlend * 0.18 - wb * 0.24, 0.55, 1.0);
      } else if (isTesla) {
        stanceArmLX = -0.70 + Math.sin(opts.time * 26) * recoilP * 0.06 + aimWorldPitch * 0.28;
        stanceArmLY = 0.42;
        stanceArmLZ = 0.30;
        stanceForeLX = -0.86;
        stanceForeLY = 0.20;
        stanceSupportWeight = THREE.MathUtils.clamp(0.76 + aimBlend * 0.24 - wb * 0.25, 0.48, 1.0);
      } else if (isRapidCqb) {
        stanceArmLX = -0.58 - recoilSnap * 0.09 + aimWorldPitch * 0.28;
        stanceArmLY = 0.40;
        stanceArmLZ = 0.30;
        stanceForeLX = -0.88;
        stanceForeLY = 0.20;
        stanceSupportWeight = THREE.MathUtils.clamp(0.74 + aimBlend * 0.26 - wb * 0.28, 0.45, 1.0);
      } else {
        stanceArmLX = -0.60 - recoilSnap * 0.11 + aimWorldPitch * 0.28;
        stanceArmLY = 0.42;
        stanceArmLZ = 0.32;
        stanceForeLX = -0.84;
        stanceForeLY = 0.22;
        stanceSupportWeight = THREE.MathUtils.clamp(0.72 + aimBlend * 0.28 - wb * 0.28, 0.42, 1.0);
      }

      let walkArmL = THREE.MathUtils.lerp(
        -0.15 + Math.sin(ph + Math.PI) * 0.54 * wb + airOffset - cb * 0.16,
        stanceArmLX - cb * 0.12,
        stanceSupportWeight
      );
      let walkArmLY = THREE.MathUtils.lerp(0, stanceArmLY, stanceSupportWeight);
      let walkArmLZ = THREE.MathUtils.lerp(0, stanceArmLZ, stanceSupportWeight);
      let walkForeL = THREE.MathUtils.lerp(
        -0.45 - Math.max(0, Math.sin(ph + Math.PI)) * 0.36 * wb - cb * 0.22,
        stanceForeLX - cb * 0.12,
        stanceSupportWeight
      );
      let walkForeLY = THREE.MathUtils.lerp(0, stanceForeLY, stanceSupportWeight);

      // Left-Hand Support Choreographies for Reload & Deploy
      if (isReloading) {
        if (reloadP < 0.35) {
          const p = reloadP / 0.35;
          walkArmL = THREE.MathUtils.lerp(walkArmL, 0.35, p);
          walkArmLY = THREE.MathUtils.lerp(walkArmLY, 0.05, p);
          walkArmLZ = THREE.MathUtils.lerp(walkArmLZ, -0.14, p);
          walkForeL = THREE.MathUtils.lerp(walkForeL, -0.55, p);
          walkForeLY = THREE.MathUtils.lerp(walkForeLY, 0, p);
        } else if (reloadP < 0.78) {
          const p = (reloadP - 0.35) / 0.43;
          walkArmL = THREE.MathUtils.lerp(0.35, -0.88, p);
          walkArmLY = THREE.MathUtils.lerp(0.05, 0.48, p);
          walkArmLZ = THREE.MathUtils.lerp(-0.14, 0.38, p);
          walkForeL = THREE.MathUtils.lerp(-0.55, -1.12, p);
          walkForeLY = THREE.MathUtils.lerp(0, 0.24, p);
        } else {
          const p = (reloadP - 0.78) / 0.22;
          walkArmL = THREE.MathUtils.lerp(-0.88, stanceArmLX, p);
          walkArmLY = THREE.MathUtils.lerp(0.48, stanceArmLY, p);
          walkArmLZ = THREE.MathUtils.lerp(0.38, stanceArmLZ, p);
          walkForeL = THREE.MathUtils.lerp(-1.12, stanceForeLX, p);
          walkForeLY = THREE.MathUtils.lerp(0.24, stanceForeLY, p);
        }
      } else if (isDeploying) {
        const dEase = Math.sin(deployP * Math.PI);
        walkArmL = THREE.MathUtils.lerp(walkArmL, -0.78, dEase * 0.7);
        walkArmLY = THREE.MathUtils.lerp(walkArmLY, 0.36, dEase * 0.7);
        walkArmLZ = THREE.MathUtils.lerp(walkArmLZ, 0.28, dEase * 0.7);
        walkForeL = THREE.MathUtils.lerp(walkForeL, -0.94, dEase * 0.7);
      }

      const interactArmL = -1.28;
      const interactArmLZ = 0.18;
      const interactForeL = -0.82;

      rig.leftArm.rotation.x = THREE.MathUtils.damp(
        rig.leftArm.rotation.x,
        THREE.MathUtils.lerp(walkArmL, interactArmL, interP),
        22,
        dt
      );
      rig.leftArm.rotation.y = THREE.MathUtils.damp(rig.leftArm.rotation.y, walkArmLY * (1 - interP), 22, dt);
      rig.leftArm.rotation.z = THREE.MathUtils.damp(
        rig.leftArm.rotation.z,
        THREE.MathUtils.lerp(walkArmLZ, interactArmLZ, interP),
        22,
        dt
      );
      rig.leftForearm.rotation.x = THREE.MathUtils.damp(
        rig.leftForearm.rotation.x,
        THREE.MathUtils.lerp(walkForeL, interactForeL, interP),
        22,
        dt
      );
      rig.leftForearm.rotation.y = THREE.MathUtils.damp(rig.leftForearm.rotation.y, walkForeLY * (1 - interP), 22, dt);

      // Right Arm & Forearm: tailored per-weapon aim pose, deploy sweep, reload cant & recoil kick
      let baseArmRX = -0.36;
      let baseArmRY = 0;
      let baseArmRZ = 0;
      let baseForeRX = -0.96;
      let armRecoilX = -0.26;
      let foreRecoilX = 0.20;
      let gunZKick = 0.085;
      let gunPitchKick = -0.16;

      if (isOneHandPistol) {
        baseArmRX = -1.04 + Math.sin(ph) * 0.09 * wb;
        baseArmRY = 0.04;
        baseArmRZ = -0.04;
        baseForeRX = -0.34;
        armRecoilX = -0.42;
        foreRecoilX = -0.22;
        gunZKick = 0.065;
        gunPitchKick = -0.34;
      } else if (isHeavyShoulder) {
        baseArmRX = -0.58 + Math.sin(ph) * 0.08 * wb;
        baseArmRY = -0.06;
        baseArmRZ = -0.06;
        baseForeRX = -1.02;
        armRecoilX = -0.36;
        foreRecoilX = 0.16;
        gunZKick = 0.14;
        gunPitchKick = -0.22;
      } else if (isHeavyCannon) {
        baseArmRX = -0.34 + Math.sin(ph) * 0.09 * wb;
        baseArmRY = -0.05;
        baseArmRZ = 0.04;
        baseForeRX = -0.94;
        armRecoilX = -0.40;
        foreRecoilX = 0.26;
        gunZKick = 0.15;
        gunPitchKick = -0.26;
      } else if (isLongPrecision) {
        baseArmRX = -0.48 + Math.sin(ph) * 0.08 * wb;
        baseArmRY = -0.08;
        baseArmRZ = -0.04;
        baseForeRX = -1.00;
        armRecoilX = -0.32;
        foreRecoilX = 0.18;
        gunZKick = 0.135;
        gunPitchKick = -0.24;
      } else if (isShotgunPump) {
        baseArmRX = -0.42 + Math.sin(ph) * 0.11 * wb;
        baseArmRY = -0.06;
        baseArmRZ = -0.03;
        baseForeRX = -0.96;
        armRecoilX = -0.38;
        foreRecoilX = 0.24;
        gunZKick = 0.12;
        gunPitchKick = -0.30;
      } else if (isTesla) {
        const buzz = recoilP * Math.sin(opts.time * 42) * 0.055;
        baseArmRX = -0.38 + Math.sin(ph) * 0.11 * wb + buzz;
        baseArmRY = -0.04;
        baseForeRX = -0.94;
        armRecoilX = -0.18;
        foreRecoilX = 0.12;
        gunZKick = 0.07;
        gunPitchKick = -0.10;
      } else if (isRapidCqb) {
        const buzz = recoilP * Math.sin(opts.time * 48) * 0.04;
        baseArmRX = -0.36 + Math.sin(ph) * 0.13 * wb + buzz;
        baseArmRY = -0.05;
        baseForeRX = -1.00;
        armRecoilX = -0.18;
        foreRecoilX = 0.14;
        gunZKick = 0.07;
        gunPitchKick = -0.15;
      } else {
        baseArmRX = -0.38 + Math.sin(ph) * 0.13 * wb;
        baseArmRY = -0.04;
        baseForeRX = -0.96;
        armRecoilX = -0.26;
        foreRecoilX = 0.20;
        gunZKick = 0.09;
        gunPitchKick = -0.18;
      }

      // Smoothly bring arm into crisp aim stance when actively firing/locking targets
      baseArmRX = THREE.MathUtils.lerp(baseArmRX, baseArmRX - 0.14, aimBlend) + aimWorldPitch * 0.28;
      baseForeRX = THREE.MathUtils.lerp(baseForeRX, baseForeRX + 0.12, aimBlend) + aimWorldPitch * 0.16;

      let walkArmR = baseArmRX + recoilSnap * armRecoilX + airOffset * 0.35 + cb * 0.14;
      let walkArmRZ = baseArmRZ;
      let walkForeR = baseForeRX + recoilSnap * foreRecoilX - cb * 0.12;

      if (isReloading) {
        if (isOneHandPistol) {
          walkArmR = THREE.MathUtils.lerp(baseArmRX, -0.78, reloadBell);
          walkForeR = THREE.MathUtils.lerp(baseForeRX, -0.82, reloadBell);
          walkArmRZ = -0.28 * reloadBell;
        } else if (isHeavyShoulder || isHeavyCannon) {
          walkArmR = THREE.MathUtils.lerp(baseArmRX, -0.12, reloadBell);
          walkForeR = THREE.MathUtils.lerp(baseForeRX, -0.58, reloadBell);
          walkArmRZ = -0.22 * reloadBell;
        } else {
          walkArmR = THREE.MathUtils.lerp(baseArmRX, -0.54, reloadBell);
          walkForeR = THREE.MathUtils.lerp(baseForeRX, -1.12, reloadBell);
          walkArmRZ = -0.24 * reloadBell;
        }
      } else if (isDeploying) {
        const inv = 1 - deployP;
        const dropArc = Math.pow(inv, 1.4);
        if (isOneHandPistol) {
          walkArmR = THREE.MathUtils.lerp(baseArmRX, 0.55, dropArc);
          walkForeR = THREE.MathUtils.lerp(baseForeRX, -1.25, dropArc);
        } else if (isHeavyShoulder || isHeavyCannon) {
          walkArmR = THREE.MathUtils.lerp(baseArmRX, 0.35, dropArc);
          walkForeR = THREE.MathUtils.lerp(baseForeRX, -0.35, dropArc);
        } else {
          walkArmR = THREE.MathUtils.lerp(baseArmRX, 0.22, dropArc);
          walkForeR = THREE.MathUtils.lerp(baseForeRX, -0.55, dropArc);
        }
        walkArmRZ = -0.32 * deployBell;
      }

      rig.rightArm.rotation.x = THREE.MathUtils.damp(rig.rightArm.rotation.x, walkArmR, 24, dt);
      rig.rightArm.rotation.y = THREE.MathUtils.damp(rig.rightArm.rotation.y, baseArmRY * (0.4 + 0.6 * aimBlend), 20, dt);
      rig.rightArm.rotation.z = THREE.MathUtils.damp(rig.rightArm.rotation.z, walkArmRZ, 22, dt);
      rig.rightForearm.rotation.x = THREE.MathUtils.damp(rig.rightForearm.rotation.x, walkForeR, 24, dt);

      // Animate Gun Group Seated in Palm (cancels arm/forearm X pitch so barrel stays level toward target)
      if (rig.gunGroup) {
        const liveArmPitch = rig.rightArm.rotation.x + rig.rightForearm.rotation.x;
        let gunTargetZ = 0.082 - recoilSnap * gunZKick;
        let gunTargetY = -0.305;
        let gunTargetRotX = -liveArmPitch + aimWorldPitch + recoilSnap * gunPitchKick;
        let gunTargetRotY = -(rig.torso.rotation.y * 0.25 + rig.rightArm.rotation.y * 0.5) * aimBlend;
        let gunTargetRotZ = isTesla && recoilP > 0 ? Math.sin(opts.time * 50) * 0.08 : 0;

        if (isDeploying) {
          const inv = 1 - deployP;
          if (isOneHandPistol) {
            gunTargetRotX = -inv * Math.PI * 2;
            gunTargetRotZ = Math.sin(deployP * Math.PI) * 0.45;
          } else if (isLongPrecision) {
            gunTargetRotY += -inv * 0.85;
            gunTargetRotX += inv * 0.45;
            gunTargetZ = 0.082 - inv * 0.14;
          } else if (isHeavyShoulder || isHeavyCannon) {
            gunTargetRotX += inv * 0.72 - Math.sin(deployP * Math.PI * 1.4) * 0.14;
            gunTargetY = -0.305 - inv * 0.14;
            gunTargetRotZ = inv * 0.35;
          } else if (isShotgunPump) {
            gunTargetRotX += -inv * 0.65;
            gunTargetZ = 0.082 - inv * 0.10;
          } else {
            gunTargetRotZ = -inv * 0.95;
            gunTargetRotX += inv * 0.38;
          }
        } else if (isReloading) {
          const magCycle = Math.sin(reloadP * Math.PI);
          if (isOneHandPistol) {
            gunTargetRotZ = 0.52 * magCycle;
            gunTargetRotX += -0.35 * magCycle;
          } else if (isHeavyShoulder || isHeavyCannon) {
            gunTargetRotZ = -0.44 * magCycle;
            gunTargetRotX += 0.48 * magCycle;
          } else if (isLongPrecision) {
            gunTargetRotZ = 0.38 * magCycle;
            gunTargetRotY += -0.28 * magCycle;
          } else {
            gunTargetRotZ = 0.48 * magCycle;
            gunTargetRotX += -0.22 * magCycle;
          }
        }

        rig.gunGroup.position.y = THREE.MathUtils.damp(rig.gunGroup.position.y, gunTargetY, 26, dt);
        rig.gunGroup.position.z = THREE.MathUtils.damp(rig.gunGroup.position.z, gunTargetZ, 26, dt);
        rig.gunGroup.rotation.x = THREE.MathUtils.damp(rig.gunGroup.rotation.x, gunTargetRotX, 26, dt);
        rig.gunGroup.rotation.y = THREE.MathUtils.damp(rig.gunGroup.rotation.y, gunTargetRotY, 24, dt);
        rig.gunGroup.rotation.z = THREE.MathUtils.damp(rig.gunGroup.rotation.z, gunTargetRotZ, 24, dt);

        const parts = rig.gunGroup.userData.parts as
          | {
              slide?: THREE.Object3D;
              mag?: THREE.Object3D;
              barrel?: THREE.Object3D;
              core?: THREE.Object3D;
              ring?: THREE.Object3D;
              prongs?: THREE.Object3D;
              prongsList?: THREE.Object3D[];
              coils?: THREE.Object3D[];
              vents?: THREE.Object3D[];
              muzzleTip?: THREE.Object3D;
            }
          | undefined;

        if (parts) {
          // 1. Magazine / Power Cell Eject & Snap Insert on Reload
          if (parts.mag) {
            const bx = parts.mag.userData.baseX ?? parts.mag.position.x;
            const by = parts.mag.userData.baseY ?? parts.mag.position.y;
            const bz = parts.mag.userData.baseZ ?? parts.mag.position.z;
            const brotX = parts.mag.userData.baseRotX ?? parts.mag.rotation.x;
            if (isReloading) {
              // Phase 0..0.48 drop down/out, 0.48..0.85 slide back up & snap home
              const ejectAmt = reloadP < 0.48 ? reloadP / 0.48 : Math.max(0, 1 - (reloadP - 0.48) / 0.37);
              const snapBump = reloadP > 0.85 ? Math.sin(((reloadP - 0.85) / 0.15) * Math.PI) * 0.025 : 0;
              parts.mag.position.y = by - ejectAmt * 0.24 + snapBump;
              parts.mag.position.x = bx + (isShotgunPump ? ejectAmt * 0.14 : 0);
              parts.mag.position.z = bz + ejectAmt * 0.04;
              parts.mag.rotation.x = brotX + ejectAmt * 0.36;
              parts.mag.visible = !(reloadP > 0.38 && reloadP < 0.56);
            } else {
              parts.mag.position.set(bx, by, bz);
              parts.mag.rotation.x = brotX;
              parts.mag.visible = true;
            }
          }

          // 2. Slide / Pump / Bolt Rack (Deploy + Recoil + Final Reload Chamber)
          if (parts.slide) {
            const bz = parts.slide.userData.baseZ ?? parts.slide.position.z;
            const by = parts.slide.userData.baseY ?? parts.slide.position.y;
            const reloadRack = isReloading && reloadP > 0.72 ? Math.sin(((reloadP - 0.72) / 0.28) * Math.PI) * 0.13 : 0;
            const deployRack = isDeploying && deployP > 0.45 ? Math.sin(((deployP - 0.45) / 0.55) * Math.PI) * 0.12 : 0;
            if (isShotgunPump) {
              parts.slide.position.z = bz - Math.sin(recoilP * Math.PI) * 0.15 - reloadRack - deployRack;
            } else {
              parts.slide.position.z = bz - recoilSnap * 0.115 - reloadRack - deployRack;
            }
            parts.slide.position.y = by;
          }

          // 3. Barrel Break / Vent Shift / Recoil Barrel Reciprocation
          if (parts.barrel) {
            const bz = parts.barrel.userData.baseZ ?? parts.barrel.position.z;
            const brotX = parts.barrel.userData.baseRotX ?? parts.barrel.rotation.x;
            const barrelKick = recoilSnap * (isLongPrecision || isHeavyCannon ? 0.095 : 0.045);
            const barrelBreak = isReloading && isHeavyShoulder ? Math.sin(reloadP * Math.PI) * 0.28 : 0;
            parts.barrel.position.z = bz - barrelKick;
            parts.barrel.rotation.x = brotX + barrelBreak;
          }

          // 4. Thermal Heat Vents Flare Open with Heat + Mid-Reload Purge
          if (parts.vents && parts.vents.length > 0) {
            const ventMidReload = isReloading ? Math.sin(reloadP * Math.PI) * 0.085 : 0;
            const heatFlare = heat * 0.055 + recoilSnap * 0.03 + ventMidReload;
            parts.vents.forEach((v, idx) => {
              const bx = v.userData.baseX ?? v.position.x;
              const by = v.userData.baseY ?? v.position.y;
              const dirSign = bx !== 0 ? Math.sign(bx) : idx % 2 === 0 ? 1 : -1;
              v.position.x = bx + dirSign * heatFlare;
              v.position.y = by + (bx === 0 ? heatFlare * 0.75 : 0);
            });
          }

          // 5. Accelerator Coils Stagger Pulse (Rail / Precision)
          if (parts.coils && parts.coils.length > 0) {
            parts.coils.forEach((c, idx) => {
              const bz = c.userData.baseZ ?? c.position.z;
              const deploySlide = isDeploying ? -(1 - deployP) * (0.14 + idx * 0.05) : 0;
              const pulse = 1 + recoilSnap * 0.22 * (1 + idx * 0.15) + heat * 0.12;
              c.position.z = bz + deploySlide - recoilSnap * 0.03 * (idx + 1);
              c.scale.setScalar(pulse);
            });
          }

          // 6. Energy Core (Reverse-drain during Reload, Surge on Deploy & Recoil)
          if (parts.core) {
            const reloadShrink = isReloading
              ? reloadP < 0.55
                ? 1 - (reloadP / 0.55) * 0.62
                : 0.38 + ((reloadP - 0.55) / 0.45) * 0.74
              : 1;
            const deployExpand = isDeploying ? 0.35 + deployP * 0.65 : 1;
            const pulseScale =
              (1 + recoilSnap * 0.38 + heat * 0.14 + Math.sin(opts.time * 4.8) * 0.05) * reloadShrink * deployExpand;
            parts.core.scale.setScalar(Math.max(0.2, pulseScale));
            if (wt === 'QUANTUM_DEVASTATOR' || wt === 'CASINO_MIDAS_OMEGA' || wt === 'SOLAR_FLARE' || wt === 'CRYO_SHARD') {
              parts.core.rotation.z += dt * (2.6 + recoilP * 16 + (isDeploying ? 12 : 0));
              parts.core.rotation.y += dt * (1.6 + recoilP * 10);
            }
          }

          // 7. Gyro Rings
          if (parts.ring) {
            parts.ring.rotation.z += dt * (2.8 + recoilP * 18 + (isReloading ? -8 : 0) + (isDeploying ? 14 : 0));
            if (wt === 'GRAV_PULSE' || wt === 'ANTIMATTER' || wt === 'CASINO_MIDAS_OMEGA') {
              parts.ring.rotation.x = Math.sin(opts.time * 3.4) * 0.26;
            }
          }

          // 8. Prong Group & Individual Prongs Flare (Deploy Unfold + Recoil Bloom + Heat Vibration)
          if (parts.prongs) {
            const deployFold = isDeploying ? (1 - deployP) * 0.85 : 0;
            parts.prongs.rotation.z = (parts.prongs.userData.baseRotZ ?? 0) + deployFold + (isTesla ? recoilSnap * 0.35 : 0);
          }
          if (parts.prongsList && parts.prongsList.length > 0) {
            parts.prongsList.forEach((pr, idx) => {
              const bx = pr.userData.baseX ?? pr.position.x;
              const by = pr.userData.baseY ?? pr.position.y;
              const flare = recoilSnap * 0.088 + heat * 0.032 + (isReloading ? reloadBell * 0.045 : 0);
              const osc = Math.sin(opts.time * (isTesla ? 10 : 4.5) + idx * 1.4) * 0.018;
              const sx = bx >= 0 ? 1 : -1;
              const sy = by >= 0 ? 1 : -1;
              pr.position.x = bx + sx * (flare + osc);
              if (Math.abs(by) > 0.02) {
                pr.position.y = by + sy * flare * 0.6;
              }
            });
          }

          if (parts.muzzleTip) {
            const tipBoost = 1 + recoilSnap * 0.52 + heat * 0.16;
            parts.muzzleTip.scale.set(tipBoost, tipBoost, tipBoost);
          }
        }

        // Dynamic Thermal Glow & Orange-Hot Barrel Overheat Shimmer on Gun Materials (Zero allocations)
        const heatMats = rig.gunGroup.userData.heatMats as
          | Array<{ mat: THREE.MeshStandardMaterial; baseHex: number; baseInt: number }>
          | undefined;
        if (heatMats && heatMats.length > 0) {
          const hotBlend = Math.max(0, Math.min(0.82, heat * 0.78));
          const reloadDim = isReloading && reloadP < 0.65 ? 0.32 : 1.0;
          const intensityMult = (1 + heat * 1.15 + recoilSnap * 0.85) * reloadDim;
          for (let i = 0; i < heatMats.length; i++) {
            const hm = heatMats[i];
            _heatBaseColor.setHex(hm.baseHex);
            if (hotBlend > 0.05) {
              _heatBaseColor.lerp(_heatEmissiveGlow, hotBlend);
            }
            hm.mat.emissive.copy(_heatBaseColor);
            hm.mat.emissiveIntensity = hm.baseInt * intensityMult;
          }
        }
      }
    } else {
      // Hub NPCs: keep arms cleanly neutral in Y/Z and breathe naturally
      rig.leftArm.rotation.y = THREE.MathUtils.damp(rig.leftArm.rotation.y, 0, 14, dt);
      rig.leftArm.rotation.z = THREE.MathUtils.damp(rig.leftArm.rotation.z, 0, 14, dt);
      rig.leftForearm.rotation.y = THREE.MathUtils.damp(rig.leftForearm.rotation.y, 0, 14, dt);
      rig.rightArm.rotation.y = THREE.MathUtils.damp(rig.rightArm.rotation.y, 0, 14, dt);
      rig.rightArm.rotation.z = THREE.MathUtils.damp(rig.rightArm.rotation.z, 0, 14, dt);
      const role = opts.role || 'ARMORER';
      if (role === 'COMMANDER') {
        const targetRArm = THREE.MathUtils.lerp(0.08 + idleBreath * 0.03, -1.62, interP);
        const targetRFore = THREE.MathUtils.lerp(-0.25, -1.18, interP);
        const targetLArm = THREE.MathUtils.lerp(-0.35, -0.58, interP);
        const targetLFore = THREE.MathUtils.lerp(-0.75, -0.95, interP);

        rig.rightArm.rotation.x = THREE.MathUtils.damp(rig.rightArm.rotation.x, targetRArm, 11, dt);
        rig.rightForearm.rotation.x = THREE.MathUtils.damp(rig.rightForearm.rotation.x, targetRFore, 11, dt);
        rig.leftArm.rotation.x = THREE.MathUtils.damp(rig.leftArm.rotation.x, targetLArm, 11, dt);
        rig.leftForearm.rotation.x = THREE.MathUtils.damp(rig.leftForearm.rotation.x, targetLFore, 11, dt);
      } else if (role === 'ARMORER') {
        const wave = Math.sin(opts.time * 12) * 0.24 * interP;
        rig.rightArm.rotation.x = THREE.MathUtils.damp(
          rig.rightArm.rotation.x,
          THREE.MathUtils.lerp(-0.22 + idleBreath * 0.04, -1.25 + wave, interP),
          11,
          dt
        );
        rig.rightForearm.rotation.x = THREE.MathUtils.damp(
          rig.rightForearm.rotation.x,
          THREE.MathUtils.lerp(-0.65, -0.85, interP),
          11,
          dt
        );
        rig.leftArm.rotation.x = THREE.MathUtils.damp(
          rig.leftArm.rotation.x,
          THREE.MathUtils.lerp(-0.1, -0.65, interP),
          11,
          dt
        );
      } else {
        const sweep = Math.sin(opts.time * 7) * 0.28 * interP;
        rig.rightArm.rotation.x = THREE.MathUtils.damp(
          rig.rightArm.rotation.x,
          THREE.MathUtils.lerp(-0.28 + idleBreath * 0.03, -1.12, interP),
          11,
          dt
        );
        rig.rightArm.rotation.y = THREE.MathUtils.damp(rig.rightArm.rotation.y, sweep, 12, dt);
        rig.rightForearm.rotation.x = THREE.MathUtils.damp(
          rig.rightForearm.rotation.x,
          THREE.MathUtils.lerp(-0.6, -0.45, interP),
          11,
          dt
        );
        rig.leftArm.rotation.x = THREE.MathUtils.damp(
          rig.leftArm.rotation.x,
          THREE.MathUtils.lerp(-0.12, -0.7, interP),
          11,
          dt
        );
      }

      if (rig.beacon) {
        rig.beacon.rotation.y += dt * (2.2 + interP * 5.0);
        rig.beacon.position.y = 2.85 + Math.sin(opts.time * 3.0) * 0.09 + interP * 0.14;
      }
    }
  }

  // --- 5-State Expressive Goalkeeper Procedural Animation ---
  private animateGoalkeeperRig(t: number, dt: number) {
    if (!this.hubData) return;
    const gk = this.hubData.goalkeeperMesh;
    const rig = gk.userData.rig as CharacterRig | undefined;
    if (!rig) return;
    const sc = this.hubData.soccerCourt;

    if (this.keeperAnimTimer > 0) {
      this.keeperAnimTimer = Math.max(0, this.keeperAnimTimer - dt);
      if (this.keeperAnimTimer === 0 && (this.keeperAnimState === 'CELEBRATE_SAVE' || this.keeperAnimState === 'DEJECTED_GOAL')) {
        this.keeperAnimState = this.activeSportMode === 'SOCCER_PENALTY' ? 'PENALTY_STANCE' : 'IDLE_READY';
      }
    }

    if (this.keeperAnimState === 'DIVING') {
      const targetZ = sc.cz + this.keeperDiveSide * this.keeperDiveSpreadZ;
      const diveHeight = this.keeperDiveTargetY;
      gk.position.z = THREE.MathUtils.damp(gk.position.z, targetZ, 18.5, dt);
      gk.position.y = THREE.MathUtils.damp(gk.position.y, diveHeight, 16.5, dt);
      gk.rotation.z = THREE.MathUtils.damp(gk.rotation.z, -this.keeperDiveSide * 1.18, 16, dt);

      rig.hips.position.y = THREE.MathUtils.damp(rig.hips.position.y, 0.9, 14, dt);
      rig.torso.rotation.x = THREE.MathUtils.damp(rig.torso.rotation.x, 0.25, 14, dt);
      rig.leftArm.rotation.x = THREE.MathUtils.damp(rig.leftArm.rotation.x, -2.65, 16, dt);
      rig.leftArm.rotation.z = THREE.MathUtils.damp(rig.leftArm.rotation.z, 0.54, 16, dt);
      rig.leftForearm.rotation.x = THREE.MathUtils.damp(rig.leftForearm.rotation.x, -0.1, 16, dt);
      rig.rightArm.rotation.x = THREE.MathUtils.damp(rig.rightArm.rotation.x, -2.65, 16, dt);
      rig.rightArm.rotation.z = THREE.MathUtils.damp(rig.rightArm.rotation.z, -0.54, 16, dt);
      rig.rightForearm.rotation.x = THREE.MathUtils.damp(rig.rightForearm.rotation.x, -0.1, 16, dt);
      rig.leftLeg.rotation.x = THREE.MathUtils.damp(rig.leftLeg.rotation.x, 0.35, 14, dt);
      rig.rightLeg.rotation.x = THREE.MathUtils.damp(rig.rightLeg.rotation.x, -0.15, 14, dt);
      rig.leftLowerLeg.rotation.x = THREE.MathUtils.damp(rig.leftLowerLeg.rotation.x, 0.3, 14, dt);
      rig.rightLowerLeg.rotation.x = THREE.MathUtils.damp(rig.rightLowerLeg.rotation.x, 0.45, 14, dt);
      return;
    }

    if (this.keeperAnimState === 'CELEBRATE_SAVE') {
      const jump = Math.abs(Math.sin(t * 9.5)) * 0.42;
      gk.position.y = THREE.MathUtils.damp(gk.position.y, 0.03 + jump, 14, dt);
      gk.rotation.z = THREE.MathUtils.damp(gk.rotation.z, 0, 10, dt);
      rig.hips.position.y = THREE.MathUtils.damp(rig.hips.position.y, 0.96, 12, dt);
      rig.torso.rotation.x = THREE.MathUtils.damp(rig.torso.rotation.x, -0.12, 12, dt);
      rig.leftArm.rotation.x = THREE.MathUtils.damp(rig.leftArm.rotation.x, -2.75 + Math.sin(t * 14) * 0.18, 16, dt);
      rig.leftArm.rotation.z = THREE.MathUtils.damp(rig.leftArm.rotation.z, 0.52, 16, dt);
      rig.rightArm.rotation.x = THREE.MathUtils.damp(rig.rightArm.rotation.x, -2.75 - Math.sin(t * 14) * 0.18, 16, dt);
      rig.rightArm.rotation.z = THREE.MathUtils.damp(rig.rightArm.rotation.z, -0.52, 16, dt);
      rig.leftForearm.rotation.x = THREE.MathUtils.damp(rig.leftForearm.rotation.x, -0.2, 14, dt);
      rig.rightForearm.rotation.x = THREE.MathUtils.damp(rig.rightForearm.rotation.x, -0.2, 14, dt);
      rig.head.rotation.x = THREE.MathUtils.damp(rig.head.rotation.x, -0.18, 10, dt);
      return;
    }

    if (this.keeperAnimState === 'DEJECTED_GOAL') {
      gk.position.y = THREE.MathUtils.damp(gk.position.y, 0.03, 12, dt);
      gk.rotation.z = THREE.MathUtils.damp(gk.rotation.z, 0, 10, dt);
      rig.hips.position.y = THREE.MathUtils.damp(rig.hips.position.y, 0.68, 10, dt);
      rig.torso.rotation.x = THREE.MathUtils.damp(rig.torso.rotation.x, 0.35, 10, dt);
      rig.head.rotation.x = THREE.MathUtils.damp(rig.head.rotation.x, 0.42, 10, dt);
      rig.leftLeg.rotation.x = THREE.MathUtils.damp(rig.leftLeg.rotation.x, -0.55, 10, dt);
      rig.leftLowerLeg.rotation.x = THREE.MathUtils.damp(rig.leftLowerLeg.rotation.x, 0.95, 10, dt);
      rig.rightLeg.rotation.x = THREE.MathUtils.damp(rig.rightLeg.rotation.x, -0.55, 10, dt);
      rig.rightLowerLeg.rotation.x = THREE.MathUtils.damp(rig.rightLowerLeg.rotation.x, 0.95, 10, dt);
      rig.leftArm.rotation.x = THREE.MathUtils.damp(rig.leftArm.rotation.x, -1.65, 10, dt);
      rig.leftForearm.rotation.x = THREE.MathUtils.damp(rig.leftForearm.rotation.x, -1.35, 10, dt);
      rig.rightArm.rotation.x = THREE.MathUtils.damp(rig.rightArm.rotation.x, -1.65, 10, dt);
      rig.rightForearm.rotation.x = THREE.MathUtils.damp(rig.rightForearm.rotation.x, -1.35, 10, dt);
      return;
    }

    if (this.keeperAnimState === 'PENALTY_STANCE') {
      const sway = this.sportAimOffset * 1.45 + Math.sin(t * 6.5) * 0.65;
      gk.position.z = THREE.MathUtils.damp(gk.position.z, sc.cz + sway, 10, dt);
      gk.position.y = THREE.MathUtils.damp(gk.position.y, 0.03, 10, dt);
      gk.rotation.z = THREE.MathUtils.damp(gk.rotation.z, 0, 10, dt);
      rig.hips.position.y = THREE.MathUtils.damp(rig.hips.position.y, 0.78 + Math.abs(Math.sin(t * 8.4)) * 0.04, 14, dt);
      rig.torso.rotation.x = THREE.MathUtils.damp(rig.torso.rotation.x, 0.24, 12, dt);
      rig.leftLeg.rotation.x = THREE.MathUtils.damp(rig.leftLeg.rotation.x, -0.42, 12, dt);
      rig.leftLowerLeg.rotation.x = THREE.MathUtils.damp(rig.leftLowerLeg.rotation.x, 0.78, 12, dt);
      rig.rightLeg.rotation.x = THREE.MathUtils.damp(rig.rightLeg.rotation.x, -0.42, 12, dt);
      rig.rightLowerLeg.rotation.x = THREE.MathUtils.damp(rig.rightLowerLeg.rotation.x, 0.78, 12, dt);
      rig.leftArm.rotation.x = THREE.MathUtils.damp(rig.leftArm.rotation.x, -0.85, 14, dt);
      rig.leftArm.rotation.z = THREE.MathUtils.damp(rig.leftArm.rotation.z, 0.65 + Math.sin(t * 6) * 0.12, 14, dt);
      rig.leftForearm.rotation.x = THREE.MathUtils.damp(rig.leftForearm.rotation.x, -0.65, 14, dt);
      rig.rightArm.rotation.x = THREE.MathUtils.damp(rig.rightArm.rotation.x, -0.85, 14, dt);
      rig.rightArm.rotation.z = THREE.MathUtils.damp(rig.rightArm.rotation.z, -0.65 - Math.sin(t * 6) * 0.12, 14, dt);
      rig.rightForearm.rotation.x = THREE.MathUtils.damp(rig.rightForearm.rotation.x, -0.65, 14, dt);
      return;
    }

    // IDLE_READY in free-roam plaza
    gk.position.z = THREE.MathUtils.damp(gk.position.z, sc.cz + Math.sin(t * 2.2) * 0.5, 5, dt);
    gk.position.y = THREE.MathUtils.damp(gk.position.y, 0.03, 8, dt);
    gk.rotation.z = THREE.MathUtils.damp(gk.rotation.z, 0, 8, dt);
    this.animateCharacterRig(
      rig,
      {
        speedRatio: 0.2,
        grounded: true,
        isCrouching: false,
        crouchBlend: 0,
        walkPhase: t * 3.5,
        walkBlend: 0.25,
        time: t,
        interactT: 0,
        interactMax: 1,
        recoilT: 0,
        isHero: false,
        role: 'GOALKEEPER',
      },
      dt
    );
  }

  private updateHubAmbientLandmarks(t: number, dt: number, portalTurbo = 1) {
    if (!this.hubData) return;

    this.hubData.orbitalSkyRing.rotation.y += dt * 0.085;

    for (const sh of this.hubData.shuttles) {
      const ang = t * sh.speed + sh.phase;
      const sx = Math.cos(ang) * sh.radiusX;
      const sz = Math.sin(ang) * sh.radiusZ;
      const sy = sh.height + Math.sin(t * 1.35 + sh.phase) * 0.55;
      const tx = -Math.sin(ang) * sh.radiusX * sh.speed;
      const tz = Math.cos(ang) * sh.radiusZ * sh.speed;
      sh.obj.position.set(sx, sy, sz);
      sh.obj.rotation.y = Math.atan2(tx, tz);
      sh.obj.rotation.z = -Math.sign(sh.speed) * 0.16;
    }

    this.hubData.djSpotlights.forEach((pivot, idx) => {
      pivot.rotation.x = Math.sin(t * 1.55 + idx * 1.8) * 0.36;
      pivot.rotation.z = Math.cos(t * 1.15 + idx * 2.3) * 0.32;
    });

    for (const eq of this.hubData.djEqBars) {
      const sy = 0.42 + Math.abs(Math.sin(t * eq.speed + eq.phase)) * 1.35;
      eq.mesh.scale.y = sy;
      eq.mesh.position.y = eq.baseY + sy * 0.58;
    }

    const pv = this.hubData.portalVortex;
    pv.outerRing.rotation.z += dt * 0.55 * portalTurbo;
    pv.innerGyro.rotation.z -= dt * 1.1 * portalTurbo;
    pv.vortexRings.forEach((vr, idx) => {
      vr.rotation.z += dt * (idx % 2 === 0 ? 1.8 : -2.2) * (1 + idx * 0.25) * portalTurbo;
      vr.rotation.x = Math.sin(t * 1.4 + idx) * (0.18 + Math.min(0.4, (portalTurbo - 1) * 0.08));
    });
    const warpMat = pv.warpDisc.material as THREE.MeshBasicMaterial;
    warpMat.opacity = Math.min(0.95, 0.38 + Math.sin(t * 3.5) * 0.08 + (portalTurbo - 1) * 0.11);

    for (const jp of this.hubData.hubJumpPads) {
      jp.ring.rotation.z += dt * 2.4;
      jp.ring.position.y = 0.52 + Math.sin(t * 3.2 + jp.x) * 0.08;
    }

    // Mega-Plaza Live Attractions: Sky Monorail Tram, Cyber-Corgi Pet, Zen Koi Fish, Wishing Fountain, Teleporters & Parkour Chest
    if (this.hubData.monorailTrain) {
      const monoAng = t * 0.22;
      const mr = 96.0;
      const mx = Math.cos(monoAng) * mr;
      const mz = Math.sin(monoAng) * mr;
      this.hubData.monorailTrain.position.set(mx, 16.5, mz);
      this.hubData.monorailTrain.rotation.y = Math.atan2(-Math.sin(monoAng), Math.cos(monoAng));
    }
    if (this.hubData.petDog) {
      const petAng = t * 0.42;
      const px = Math.cos(petAng) * 8.2;
      const pz = -2.0 + Math.sin(petAng) * 8.2;
      this.hubData.petDog.position.set(px, Math.abs(Math.sin(t * 9)) * 0.08, pz);
      this.hubData.petDog.rotation.y = Math.atan2(-Math.sin(petAng), Math.cos(petAng));
    }
    if (this.hubData.zenFish) {
      for (const koi of this.hubData.zenFish) {
        const ka = t * 0.75 + koi.phase;
        const kx = Math.cos(ka) * koi.radiusX;
        const kz = Math.sin(ka) * koi.radiusZ;
        koi.mesh.position.set(kx, 0.38 + Math.sin(t * 3 + koi.phase) * 0.03, kz);
        koi.mesh.rotation.y = Math.atan2(-Math.sin(ka) * koi.radiusX, Math.cos(ka) * koi.radiusZ);
      }
    }
    if (this.hubData.wishingGlow) {
      this.hubData.wishingGlow.rotation.y += dt * 1.4;
      this.hubData.wishingGlow.scale.setScalar(0.95 + Math.sin(t * 3.2) * 0.14);
    }
    if (this.hubData.hubTeleporters) {
      for (const tp of this.hubData.hubTeleporters) {
        tp.ring.rotation.z += dt * 2.5;
      }
    }
    if (this.hubData.parkourChestMesh) {
      this.hubData.parkourChestMesh.visible = this.parkourChestCooldown <= 0;
    }

    if (this.hubData.entryBeam.group.visible) {
      this.hubData.entryBeam.rings.forEach((ring, idx) => {
        ring.rotation.z += dt * (2.6 + idx * 0.8);
        const climb = (t * 4.2 + idx * 1.8) % 5.4;
        ring.position.y = 0.3 + climb;
        const rMat = ring.material as THREE.MeshBasicMaterial;
        rMat.opacity = Math.max(0.08, (1 - climb / 5.4) * Math.min(1, this.hubEntryTimer / 0.55));
      });
    }
  }

  private updateDamageSprites(dt: number) {
    for (let i = this.damageSprites.length - 1; i >= 0; i--) {
      const ds = this.damageSprites[i];
      ds.life -= dt;
      ds.sprite.position.y += ds.vy * dt;
      ds.vy *= Math.pow(0.25, dt);
      const mat = ds.sprite.material as THREE.SpriteMaterial;
      mat.opacity = Math.max(0, Math.min(1, (ds.life / ds.maxLife) * 1.45));
      if (ds.life <= 0) {
        this.scene.remove(ds.sprite);
        mat.dispose();
        this.damageSprites.splice(i, 1);
      }
    }
  }

  // --- Main Simulation Update ---
  private update(dt: number) {
    const rawDt = dt;
    const t = this.clock.getElapsedTime();
    this.updateDamageSprites(rawDt);

    if (this.hoverbikeTurboSfxCooldown > 0) {
      this.hoverbikeTurboSfxCooldown = Math.max(0, this.hoverbikeTurboSfxCooldown - dt);
    }
    if (this.hoverbikeStuntCooldown > 0) {
      this.hoverbikeStuntCooldown = Math.max(0, this.hoverbikeStuntCooldown - dt);
    }
    if (this.muzzleLight && this.muzzleLightTimer > 0) {
      this.muzzleLightTimer = Math.max(0, this.muzzleLightTimer - rawDt);
      if (this.muzzleLightTimer <= 0) {
        this.muzzleLight.intensity = 0;
      } else {
        this.muzzleLight.intensity *= Math.pow(0.002, rawDt);
      }
    }
    if (this.heroInteractTimer > 0) {
      this.heroInteractTimer = Math.max(0, this.heroInteractTimer - dt);
    }
    if (this.heroKickTimer > 0) {
      this.heroKickTimer = Math.max(0, this.heroKickTimer - dt);
    }
    if (this.heroRecoilTimer > 0) {
      this.heroRecoilTimer = Math.max(0, this.heroRecoilTimer - dt);
    }
    if (this.heroDeployTimer > 0) {
      this.heroDeployTimer = Math.max(0, this.heroDeployTimer - rawDt);
    }
    const prevHeatBucket = Math.floor(this.weaponHeatLevel * 20);
    if (this.heroReloadTimer > 0) {
      this.heroReloadTimer = Math.max(0, this.heroReloadTimer - rawDt);
      const reloadProgress =
        this.heroReloadMax > 0 ? 1 - this.heroReloadTimer / this.heroReloadMax : 1;
      if (!this.reloadVentBurstDone && reloadProgress >= 0.44) {
        this.reloadVentBurstDone = true;
        const w = WEAPONS[this.player.currentWeapon];
        this.spawnReloadHeatVent(
          this.player.x,
          this.player.y,
          this.player.z,
          this.player.facingX || 0,
          this.player.facingZ || 1,
          w?.color || 0x00f0ff
        );
      }
      if (this.heroReloadTimer <= 0) {
        const wType = this.player.currentWeapon;
        this.weaponAmmoMap[wType] = this.getWeaponClipMax(wType);
        this.weaponHeatLevel = Math.max(0, this.weaponHeatLevel * 0.25);
        this.syncWeaponHudFields();
        this.emitStatsSnapshot();
      } else {
        this.syncWeaponHudFields();
        if (Math.floor(reloadProgress * 12) !== Math.floor(((reloadProgress - rawDt / Math.max(0.1, this.heroReloadMax))) * 12)) {
          this.emitStatsSnapshot();
        }
      }
    } else if (this.weaponHeatLevel > 0) {
      this.weaponHeatLevel = Math.max(0, this.weaponHeatLevel - rawDt * 0.28);
      this.syncWeaponHudFields();
      if (Math.floor(this.weaponHeatLevel * 20) !== prevHeatBucket) {
        this.emitStatsSnapshot();
      }
    }
    if (this.jumpPadCooldown > 0) {
      this.jumpPadCooldown = Math.max(0, this.jumpPadCooldown - dt);
    }
    if (this.player.dashCooldown > 0) {
      this.player.dashCooldown = Math.max(0, this.player.dashCooldown - dt);
    }
    if (this.dashActiveTimer > 0) {
      this.dashActiveTimer = Math.max(0, this.dashActiveTimer - dt);
    }
    if (this.heroAimActiveTimer > 0) {
      this.heroAimActiveTimer = Math.max(0, this.heroAimActiveTimer - rawDt);
    }
    if (!this.isControlsModalOpen && !this.isHubDialogOpen && (this.state === 'HUB_MAP' || this.state === 'PLAYING' || this.state === 'STORY_MODE')) {
      if (this.keys['KeyQ'] && !this.isCodeBoundAnywhere('KeyQ')) {
        this.camTargetYawOffset += 1.65 * rawDt;
      }
      if (this.keys['KeyE'] && !this.isCodeBoundAnywhere('KeyE')) {
        this.camTargetYawOffset -= 1.65 * rawDt;
      }
    }
    this.camYawOffset = THREE.MathUtils.damp(this.camYawOffset, this.camTargetYawOffset, 11, rawDt);
    this.camPitchOffset = THREE.MathUtils.damp(this.camPitchOffset, this.camTargetPitchOffset, 11, rawDt);
    this.camZoomDist = THREE.MathUtils.damp(this.camZoomDist, this.camTargetZoomDist, 10, rawDt);
    const wantAim = this.heroAimActiveTimer > 0 || (!this.isControlsModalOpen && (this.state === 'PLAYING' || this.state === 'STORY_MODE') && this.isActionDown('shoot'));
    this.heroAimBlend = THREE.MathUtils.damp(this.heroAimBlend, wantAim ? 1 : 0, wantAim ? 18 : 8, rawDt);
    if (wantAim) {
      const aimVec = this.getAimVector3D(
        this.player.x + this.player.facingX * 0.9,
        this.player.y + (this.player.isCrouching ? 0.78 : 1.32),
        this.player.z + this.player.facingZ * 0.9
      );
      const targetPitch = THREE.MathUtils.clamp(Math.asin(THREE.MathUtils.clamp(aimVec.dy, -0.5, 0.5)), -0.45, 0.45);
      this.heroAimPitch = THREE.MathUtils.damp(this.heroAimPitch, targetPitch, 16, rawDt);
    } else {
      this.heroAimPitch = THREE.MathUtils.damp(this.heroAimPitch, 0, 10, rawDt);
    }
    this.updateExpandingRings(rawDt);

    if (this.state === 'HUB_MAP') {
      this.updateHubWeather(rawDt, t);

      if (this.parkourChestCooldown > 0) this.parkourChestCooldown = Math.max(0, this.parkourChestCooldown - rawDt);
      if (this.hubTpCooldown > 0) this.hubTpCooldown = Math.max(0, this.hubTpCooldown - rawDt);
      if (this.wishingCooldown > 0) this.wishingCooldown = Math.max(0, this.wishingCooldown - rawDt);
      if (this.cafeSpeedTimer > 0) {
        this.cafeSpeedTimer = Math.max(0, this.cafeSpeedTimer - rawDt);
        this.player.cafeSpeedTimer = this.cafeSpeedTimer;
        if (Math.floor((this.cafeSpeedTimer + rawDt) * 2) !== Math.floor(this.cafeSpeedTimer * 2)) {
          this.emitStatsSnapshot();
        }
      }

      this.updatePlazaFireworks(rawDt);
      this.radarEmitTimer += rawDt;
      if (this.radarEmitTimer >= 0.08) {
        this.radarEmitTimer = 0;
        this.emitRadarSnapshot('HUB');
      }

      if (this.rcRace.active && this.hubData) {
        this.updateRcRace(dt, t);
        this.justPressedKeys = {};
        this.justPressedVirtualActions = {};
        return;
      }

      // Dedicated 3D Portal Dive Warp Animation before entering Mission / Boss Rush / Story
      if (this.portalLaunchTimer > 0 && this.hubData) {
        this.portalLaunchTimer = Math.max(0, this.portalLaunchTimer - rawDt);
        const p = 1 - this.portalLaunchTimer / this.portalLaunchDuration;
        const ease = p * p * (3 - 2 * p);

        this.updateHubAmbientLandmarks(t, rawDt, 1 + p * 6.5);
        for (const od of this.hubData.orbitDrones) {
          const ang = t * od.speed + od.phase;
          od.obj.position.set(Math.cos(ang) * od.radius, od.height + Math.sin(t * 2.1 + od.phase) * 0.45, Math.sin(ang) * od.radius);
          od.obj.rotation.y = -ang;
        }
        this.updateParticles(rawDt, t);
        if (Math.random() < 0.65) {
          this.spawnSparks(
            (Math.random() - 0.5) * 2.4,
            1.4 + Math.random() * 2.8,
            -27.8 - Math.random() * 1.4,
            3,
            p > 0.55 ? 0xfbbf24 : 0x00f0ff
          );
        }

        const targetX = THREE.MathUtils.lerp(this.player.x, 0, ease);
        const targetY = THREE.MathUtils.lerp(Math.max(0.2, this.player.y), 2.75, ease);
        const targetZ = THREE.MathUtils.lerp(this.player.z, -29.0, ease);
        if (this.playerMesh) {
          this.playerMesh.visible = true;
          this.playerMesh.position.set(targetX, targetY, targetZ);
          this.playerMesh.rotation.y += rawDt * (6 + p * 14);
          const shrink = Math.max(0.18, 1 - ease * 0.72);
          this.playerMesh.scale.setScalar(shrink);
          this.animateCharacterRig(
            this.playerMesh.userData.rig as CharacterRig | undefined,
            {
              speedRatio: 1,
              grounded: false,
              isCrouching: false,
              crouchBlend: 0,
              walkPhase: t * 14,
              walkBlend: 0.4,
              time: t,
              interactT: 0.35,
              interactMax: 0.72,
              recoilT: 0,
              recoilMax: this.heroRecoilMax,
              weaponType: this.player.currentWeapon,
              isHero: true,
            },
            rawDt
          );
        }

        this.camera.fov = THREE.MathUtils.lerp(55, 78, ease);
        this.camera.updateProjectionMatrix();
        this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, 0, 7, rawDt);
        this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, THREE.MathUtils.lerp(5.8, 3.45, ease), 7, rawDt);
        this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, THREE.MathUtils.lerp(-15.5, -24.6, ease), 7, rawDt);
        this.camera.lookAt(0, 3.35, -29.4);

        if (this.portalLaunchTimer <= 0) {
          this.executePendingPortalLaunch();
        }
        this.justPressedKeys = {};
        this.justPressedVirtualActions = {};
        return;
      }

      if (this.activeSportMode !== 'NONE' && this.hubData) {
        // -----------------------------------------------------------------
        // DEDICATED 3D SPORTS SHOOTOUT MODE (SOCCER PENALTIES / BASKETBALL)
        // -----------------------------------------------------------------
        const sc = this.hubData.soccerCourt;
        const bc = this.hubData.basketCourt;
        const sb = this.soccerBallState;
        const bb = this.basketBallState;

        if (!this.isHubDialogOpen && !this.isControlsModalOpen) {
          if (this.activeSportMode === 'BASKET_SHOOTOUT' && this.sportIsTournament && this.sportTournamentTimeLeft > 0) {
            const prevTick = Math.floor(this.sportTournamentTimeLeft * 4);
            this.sportTournamentTimeLeft = Math.max(0, this.sportTournamentTimeLeft - dt);
            if (Math.floor(this.sportTournamentTimeLeft * 4) !== prevTick) {
              this.emitHubSportsSnapshot();
            }
          }

          if (this.activeSportMode === 'SOCCER_PENALTY' && (this.sportPhase === 'AIM_HEIGHT' || this.sportPhase === 'AIM_POWER')) {
            let aimDelta = 0;
            if (this.isActionDown('moveLeft')) aimDelta += 1.45 * dt;
            if (this.isActionDown('moveRight')) aimDelta -= 1.45 * dt;
            if (Math.abs(this.virtualMoveX) > 0.14) {
              aimDelta -= this.virtualMoveX * 1.45 * dt;
            }
            if (aimDelta !== 0) {
              this.sportAimOffset = THREE.MathUtils.clamp(this.sportAimOffset + aimDelta, -1, 1);
            }
          }

          const hSpeed = this.activeSportMode === 'SOCCER_PENALTY' ? 1.68 : 1.45;
          const pSpeed = this.activeSportMode === 'SOCCER_PENALTY' ? 1.88 : 1.65;

          if (this.sportPhase === 'AIM_HEIGHT') {
            this.sportHeightGauge += this.sportHeightDir * dt * hSpeed;
            if (this.sportHeightGauge >= 1) {
              this.sportHeightGauge = 1;
              this.sportHeightDir = -1;
            } else if (this.sportHeightGauge <= 0) {
              this.sportHeightGauge = 0;
              this.sportHeightDir = 1;
            }
            this.emitHubSportsSnapshot();
          } else if (this.sportPhase === 'AIM_POWER') {
            this.sportPowerGauge += this.sportPowerDir * dt * pSpeed;
            if (this.sportPowerGauge >= 1) {
              this.sportPowerGauge = 1;
              this.sportPowerDir = -1;
            } else if (this.sportPowerGauge <= 0) {
              this.sportPowerGauge = 0;
              this.sportPowerDir = 1;
            }
            this.emitHubSportsSnapshot();
          } else if (this.sportPhase === 'IN_FLIGHT') {
            this.sportFlightTimeout -= dt;

            if (this.activeSportMode === 'SOCCER_PENALTY') {
              sb.vy -= 18.0 * dt;
              sb.x += sb.vx * dt;
              sb.y += sb.vy * dt;
              sb.z += sb.vz * dt;
              if (sb.y <= 0.38) {
                sb.y = 0.38;
                sb.vy = Math.abs(sb.vy) * 0.45;
              }
              this.hubData.soccerBall.position.set(sb.x, sb.y, sb.z);
              const sSphere = this.hubData.soccerBall.userData.sphere as THREE.Object3D | undefined;
              if (sSphere) {
                sSphere.rotation.z -= (sb.vx * dt) / 0.38;
                sSphere.rotation.x += (sb.vz * dt) / 0.38;
              }

              // Animate 3D Goalkeeper 5-State Rig & Live Target Ring
              this.animateGoalkeeperRig(t, dt);
              const gk = this.hubData.goalkeeperMesh;

              const goalLineX = sc.cx - sc.halfW + 0.35;
              if (!this.sportBallHandled && sb.x <= goalLineX) {
                this.sportBallHandled = true;
                const relZ = sb.z - sc.cz;
                const inMouthZ = Math.abs(relZ) <= sc.goalHalfW - 0.16;
                const underBar = sb.y <= sc.goalHeight - 0.12;
                const hitPost = Math.abs(Math.abs(relZ) - sc.goalHalfW) < 0.24 && sb.y <= sc.goalHeight + 0.18;
                const hitBar = inMouthZ && Math.abs(sb.y - sc.goalHeight) < 0.24;

                const gkCenterY = gk.position.y + 0.95;
                const dzBlock = Math.abs(sb.z - gk.position.z);
                const dyBlock = Math.abs(sb.y - gkCenterY);
                const unbeatableRocketCorner =
                  this.sportLockedPower >= 0.78 &&
                  Math.abs(relZ) > sc.goalHalfW * 0.78 &&
                  sb.y > sc.goalHeight * 0.74;
                const keeperBlocked =
                  inMouthZ &&
                  underBar &&
                  !unbeatableRocketCorner &&
                  dzBlock < 1.24 &&
                  dyBlock < 1.38;

                const applySoccerShotOutcome = (scoredGoal: boolean) => {
                  if (this.sportIsTournament) {
                    this.sportShotsTaken += 1;
                    if (scoredGoal) {
                      this.sportTournamentScore += 1;
                    }
                    if (this.sportShotsTaken >= this.sportShotsMax && this.sportWager > 0) {
                      const g = this.sportTournamentScore;
                      const mult = g >= 5 ? 3.5 : g >= 3 ? 2.2 : 0;
                      const payout = Math.round(this.sportWager * mult);
                      this.sportWager = 0;
                      if (payout > 0) {
                        this.player.coins += payout;
                        this.player.score += payout * 4;
                        this.casinoWins += 1;
                        soundManager.playCasinoWin(mult >= 3.5);
                        this.triggerPlazaFireworks(mult >= 3.5 ? 5 : 3);
                        this.sportResultText = `¡TORNEO PENALES ${g}/5! PREMIO x${mult}: +${payout} 🪙`;
                        this.sportResultSuccess = true;
                        this.callbacks.onMessage(`¡Ganaste el Torneo de Penales (${g}/5)! +${payout} 🪙`, 'success');
                        this.evaluateAchievements(true);
                        this.emitStatsSnapshot();
                      } else {
                        soundManager.playPlayerHurt();
                        this.sportResultText = `TORNEO FINALIZADO (${g}/5 GOLES) · SIN PREMIO`;
                        this.sportResultSuccess = false;
                        this.callbacks.onMessage(`Torneo finalizado con ${g}/5 goles (mín. 3 para ganar)`, 'warn');
                      }
                      this.sportResultTimer = 2.4;
                      return;
                    }
                  }
                };

                if (keeperBlocked) {
                  sb.vx = Math.abs(sb.vx) * 0.45 + 2.5;
                  sb.vy = 2.8;
                  this.soccerSaves += 1;
                  this.keeperAnimState = 'CELEBRATE_SAVE';
                  this.keeperAnimTimer = 1.6;
                  this.sportResultText = '¡ATAJADÓN DEL ARQUERO!';
                  this.sportResultSuccess = false;
                  soundManager.playEnemyHit();
                  soundManager.playCrowdGroan();
                  this.spawnSparks(sb.x, sb.y, sb.z, 14, 0xf43f5e);
                  this.callbacks.onMessage('¡El Arquero Élite voló y tapó tu tiro! Busca el ángulo imposible', 'warn');
                  this.sportResultTimer = 1.65;
                  applySoccerShotOutcome(false);
                } else if (hitPost || hitBar) {
                  sb.vx = Math.abs(sb.vx) * 0.5;
                  sb.vy = 3.2;
                  this.keeperAnimState = 'CELEBRATE_SAVE';
                  this.keeperAnimTimer = 1.4;
                  this.sportResultText = hitBar ? '¡AL TRAVESAÑO!' : '¡AL PALO!';
                  this.sportResultSuccess = false;
                  soundManager.playRimClang();
                  this.spawnSparks(sb.x, sb.y, sb.z, 12, 0xfacc15);
                  this.callbacks.onMessage('¡Uff! Pegó en el poste', 'info');
                  this.sportResultTimer = 1.65;
                  applySoccerShotOutcome(false);
                } else if (inMouthZ && underBar) {
                  const topCorner = Math.abs(relZ) > sc.goalHalfW * 0.68 || sb.y > sc.goalHeight * 0.7;
                  const luckMult = 1 + this.upgrades.luckMagnet * 0.12;
                  const reward = Math.round((topCorner ? 75 : 50) * luckMult);
                  this.soccerGoals += 1;
                  this.keeperAnimState = 'DEJECTED_GOAL';
                  this.keeperAnimTimer = 1.6;
                  this.player.coins += reward;
                  this.player.score += topCorner ? 450 : 280;
                  this.sportResultText = topCorner ? `¡GOLAZO IMPOSIBLE AL ÁNGULO! +${reward} 🪙` : `¡GOLAZO DE PENAL! +${reward} 🪙`;
                  this.sportResultSuccess = true;
                  soundManager.playGoalCheer();
                  this.spawnSparks(sb.x, sb.y + 0.3, sb.z, 26, 0x34d399);
                  this.callbacks.onMessage(`¡GOOOOL! +${reward} Nano-Créditos`, 'success');
                  this.evaluateAchievements(true);
                  this.emitStatsSnapshot();
                  this.sportResultTimer = 1.65;
                  applySoccerShotOutcome(true);
                } else {
                  this.keeperAnimState = 'CELEBRATE_SAVE';
                  this.keeperAnimTimer = 1.3;
                  this.sportResultText = '¡TIRO DESVIADO!';
                  this.sportResultSuccess = false;
                  soundManager.playCrowdGroan();
                  this.callbacks.onMessage('¡Balón fuera! Ajusta la altura y dirección', 'warn');
                  this.sportResultTimer = 1.65;
                  applySoccerShotOutcome(false);
                }
                this.sportPhase = 'RESULT';
                this.emitHubSportsSnapshot();
              } else if (this.sportFlightTimeout <= 0 && !this.sportBallHandled) {
                this.sportBallHandled = true;
                this.sportResultText = '¡TIRO CORTO / FUERA!';
                this.sportResultSuccess = false;
                this.sportPhase = 'RESULT';
                this.sportResultTimer = 1.4;
                if (this.sportIsTournament) {
                  this.sportShotsTaken += 1;
                  if (this.sportShotsTaken >= this.sportShotsMax && this.sportWager > 0) {
                    const g = this.sportTournamentScore;
                    const mult = g >= 5 ? 3.5 : g >= 3 ? 2.2 : 0;
                    const payout = Math.round(this.sportWager * mult);
                    this.sportWager = 0;
                    if (payout > 0) {
                      this.player.coins += payout;
                      this.player.score += payout * 4;
                      this.casinoWins += 1;
                      soundManager.playCasinoWin(mult >= 3.5);
                      this.sportResultText = `¡TORNEO PENALES ${g}/5! PREMIO x${mult}: +${payout} 🪙`;
                      this.sportResultSuccess = true;
                      this.evaluateAchievements(true);
                      this.emitStatsSnapshot();
                    } else {
                      soundManager.playPlayerHurt();
                      this.sportResultText = `TORNEO FINALIZADO (${g}/5 GOLES) · SIN PREMIO`;
                    }
                    this.sportResultTimer = 2.4;
                  }
                }
                this.emitHubSportsSnapshot();
              }
            } else if (this.activeSportMode === 'BASKET_SHOOTOUT') {
              bb.prevY = bb.y;
              bb.vy -= 19.5 * dt;
              bb.x += bb.vx * dt;
              bb.y += bb.vy * dt;
              bb.z += bb.vz * dt;
              if (bb.y <= 0.34) {
                bb.y = 0.34;
                bb.vy = Math.abs(bb.vy) * 0.65;
                bb.vx *= 0.85;
              }

              const hx = bc.hoopEastX;
              const boardX = bc.cx + (bc.halfW - 0.38);
              if (Math.abs(bb.x - boardX) < 0.38 && bb.y > 2.85 && bb.y < 4.35 && Math.abs(bb.z - bc.hoopZ) < 1.0) {
                bb.x = boardX - 0.42;
                bb.vx = -bb.vx * 0.58;
                soundManager.playRimClang();
              }

              const rimDist = Math.hypot(bb.x - hx, bb.z - bc.hoopZ);
              if (Math.abs(bb.y - bc.hoopY) < 0.26 && rimDist > bc.rimRadius - 0.14 && rimDist < bc.rimRadius + 0.25) {
                const nxR = (bb.x - hx) / (rimDist || 1);
                const nzR = (bb.z - bc.hoopZ) / (rimDist || 1);
                bb.vx = -bb.vx * 0.42 + nxR * 2.2;
                bb.vz = -bb.vz * 0.42 + nzR * 2.2;
                bb.vy = Math.abs(bb.vy) * 0.42;
                soundManager.playRimClang();
              }

              if (!this.sportBallHandled && bb.prevY >= bc.hoopY && bb.y < bc.hoopY && bb.vy < 0 && rimDist < bc.rimRadius + 0.12) {
                this.sportBallHandled = true;
                const spot = this.BASKET_SPOTS[this.basketSpotIdx % this.BASKET_SPOTS.length];
                const pts = spot.isThree ? 3 : 2;
                const luckMult = 1 + this.upgrades.luckMagnet * 0.12;
                const reward = Math.round((spot.isThree ? 35 : 20) * luckMult);
                this.basketPoints += pts;
                if (this.sportIsTournament) {
                  this.sportTournamentScore += pts;
                }
                this.player.coins += reward;
                this.player.score += pts * 90;
                this.sportResultText = spot.isThree ? `¡TRIPLE LIMPIO +3 PTS! +${reward} 🪙` : `¡CANASTA +2 PTS! +${reward} 🪙`;
                this.sportResultSuccess = true;
                soundManager.playGoalCheer();
                this.spawnSparks(hx, bc.hoopY, bc.hoopZ, 24, 0xfbbf24);
                this.callbacks.onMessage(`¡CANASTA +${pts} PTS! +${reward} 🪙`, 'success');
                this.evaluateAchievements(true);
                this.emitStatsSnapshot();
                this.sportPhase = 'RESULT';
                this.sportResultTimer = this.sportIsTournament ? 0.95 : 1.6;
                this.emitHubSportsSnapshot();
              } else if (this.sportFlightTimeout <= 0 || (!this.sportBallHandled && bb.y <= 0.4 && bb.x > bc.cx + 1.5)) {
                this.sportBallHandled = true;
                this.sportResultText = '¡FALLASTE EL ARO!';
                this.sportResultSuccess = false;
                soundManager.playPlayerHurt();
                this.sportPhase = 'RESULT';
                this.sportResultTimer = this.sportIsTournament ? 0.9 : 1.45;
                this.emitHubSportsSnapshot();
              }

              this.hubData.basketball.position.set(bb.x, bb.y, bb.z);
              const bSphere = this.hubData.basketball.userData.sphere as THREE.Object3D | undefined;
              if (bSphere) {
                bSphere.rotation.z -= (bb.vx * dt) / 0.34;
                bSphere.rotation.x += (bb.vz * dt) / 0.34;
              }
            }
          } else if (this.sportPhase === 'RESULT') {
            this.sportResultTimer -= dt;
            if (this.activeSportMode === 'SOCCER_PENALTY') {
              sb.vy -= 18.0 * dt;
              sb.x += sb.vx * dt;
              sb.y = Math.max(0.38, sb.y + sb.vy * dt);
              this.hubData.soccerBall.position.set(sb.x, sb.y, sb.z);
            } else {
              bb.vy -= 19.5 * dt;
              bb.x += bb.vx * dt;
              bb.y = Math.max(0.34, bb.y + bb.vy * dt);
              this.hubData.basketball.position.set(bb.x, bb.y, bb.z);
            }
            if (this.sportResultTimer <= 0) {
              if (this.activeSportMode === 'SOCCER_PENALTY' && this.sportIsTournament && this.sportWager === 0 && this.sportShotsTaken >= this.sportShotsMax) {
                this.sportIsTournament = false;
                this.sportShotsTaken = 0;
                this.sportTournamentScore = 0;
              }
              if (this.activeSportMode === 'BASKET_SHOOTOUT') {
                this.basketSpotIdx = (this.basketSpotIdx + 1) % this.BASKET_SPOTS.length;
              }
              this.sportResultText = '';
              this.prepareNextSportShot();
            }
          }

          if (this.activeSportMode === 'BASKET_SHOOTOUT' && this.sportIsTournament && this.sportTournamentTimeLeft <= 0 && this.sportPhase !== 'IN_FLIGHT') {
            const pts = this.sportTournamentScore;
            const mult = pts >= 20 ? 3.5 : pts >= 12 ? 2.2 : 0;
            const payout = Math.round(this.sportWager * mult);
            this.sportIsTournament = false;
            this.sportWager = 0;
            this.sportTournamentTimeLeft = 0;
            if (payout > 0) {
              this.player.coins += payout;
              this.player.score += payout * 4;
              this.casinoWins += 1;
              soundManager.playCasinoWin(mult >= 3.5);
              this.triggerPlazaFireworks(mult >= 3.5 ? 5 : 3);
              this.sportResultText = `¡CONTRARRELOJ ${pts} PTS! PREMIO x${mult}: +${payout} 🪙`;
              this.sportResultSuccess = true;
              this.callbacks.onMessage(`¡Contrarreloj de Básquet ganado (${pts} pts)! +${payout} 🪙`, 'success');
              this.evaluateAchievements(true);
              this.emitStatsSnapshot();
            } else {
              soundManager.playPlayerHurt();
              this.sportResultText = `TIEMPO AGOTADO (${pts}/12 PTS) · SIN PREMIO`;
              this.sportResultSuccess = false;
              this.callbacks.onMessage(`Contrarreloj finalizado con ${pts} pts (mín. 12 para ganar)`, 'warn');
            }
            this.sportPhase = 'RESULT';
            this.sportResultTimer = 2.4;
            this.emitHubSportsSnapshot();
          }
        }

        // Player subtle jump settle during basketball shot
        if (this.player.y > 0.03 || this.player.vy !== 0) {
          this.player.vy -= 22.0 * dt;
          this.player.y += this.player.vy * dt;
          if (this.player.y <= 0.03) {
            this.player.y = 0.03;
            this.player.vy = 0;
            this.player.grounded = true;
          }
          if (this.playerMesh) {
            this.playerMesh.position.y = this.player.y;
          }
        }

        if (this.playerMesh) {
          this.animateCharacterRig(
            this.playerMesh.userData.rig as CharacterRig | undefined,
            {
              speedRatio: 0,
              grounded: this.player.grounded,
              isCrouching: false,
              crouchBlend: 0,
              walkPhase: this.heroWalkPhase,
              walkBlend: 0,
              time: t,
              interactT: this.heroInteractTimer,
              interactMax: 0.72,
              recoilT: 0,
              recoilMax: this.heroRecoilMax,
              weaponType: this.player.currentWeapon,
              isHero: true,
            },
            dt
          );
        }

        // Camera framing for Penalties / Basketball Shootout
        if (this.activeSportMode === 'SOCCER_PENALTY') {
          this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, sc.cx + 4.4, 5.5, dt);
          this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, 3.25, 5.5, dt);
          this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, sc.cz + 1.4, 5.5, dt);
          this.camera.lookAt(sc.cx - sc.halfW, 1.35, sc.cz + this.sportAimOffset * 0.6);
        } else {
          this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, this.player.x - 4.8, 5.5, dt);
          this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, 4.1, 5.5, dt);
          this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, this.player.z + 2.4, 5.5, dt);
          this.camera.lookAt(bc.hoopEastX, bc.hoopY - 0.15, bc.hoopZ);
        }

        // Keep particles & ambient plaza props alive
        this.updateParticles(dt, t);
        // Animate Goalkeeper stance & Goal Target Reticle during Penalty Shootout
        if (this.activeSportMode === 'SOCCER_PENALTY') {
          if (this.sportPhase !== 'IN_FLIGHT') {
            this.animateGoalkeeperRig(t, dt);
          }
          const activeH = this.sportPhase === 'AIM_HEIGHT' ? this.sportHeightGauge : this.sportLockedHeight;
          const targetY = Math.min(sc.goalHeight - 0.18, Math.max(0.42, 0.38 + activeH * (sc.goalHeight + 0.35)));
          const targetZ = sc.cz + this.sportAimOffset * (sc.goalHalfW + 0.15);
          this.hubData.goalTargetRing.visible = true;
          this.hubData.goalTargetRing.position.set(sc.cx - sc.halfW + 0.16, targetY, targetZ);
          this.hubData.goalTargetRing.rotation.x += dt * 2.2;
        } else {
          this.hubData.goalTargetRing.visible = false;
        }

        // Animate Casino Bulbs & plaza spinners & new landmarks
        this.updateHubAmbientLandmarks(t, dt, 1);
        for (const bulb of this.hubData.casinoBulbs) {
          const idx = bulb.userData.bulbIdx || 0;
          const blink = 0.75 + Math.max(0, Math.sin(t * 7 + idx * 0.85)) * 0.55;
          bulb.scale.setScalar(blink);
        }
        for (const sp of this.hubData.animatedSpinners) {
          sp.rotation.y += dt * 1.4;
          sp.rotation.z += dt * 0.65;
        }
        this.justPressedKeys = {};
        this.justPressedVirtualActions = {};
        return;
      }

      if (this.hubData) {
        this.hubData.goalTargetRing.visible = false;
      }

      // -----------------------------------------------------------------
      // DRIVABLE HOVERBIKE IN ORBITAL PLAZA (TURBO + DRIFT)
      // -----------------------------------------------------------------
      if (this.player.hoverbikeMounted && this.hubData?.drivableHoverbike) {
        const bike = this.hubData.drivableHoverbike;
        let throttle = 0;
        let steer = 0;
        if (!this.isHubDialogOpen && !this.isControlsModalOpen) {
          if (this.isActionDown('moveForward')) throttle += 1;
          if (this.isActionDown('moveBackward')) throttle -= 0.6;
          if (this.isActionDown('moveLeft')) steer += 1;
          if (this.isActionDown('moveRight')) steer -= 1;
          if (Math.abs(this.virtualMoveZ) > 0.1) {
            throttle += this.virtualMoveZ < 0 ? -this.virtualMoveZ : -this.virtualMoveZ * 0.6;
          }
          if (Math.abs(this.virtualMoveX) > 0.1) {
            steer -= this.virtualMoveX;
          }
          throttle = THREE.MathUtils.clamp(throttle, -0.6, 1);
          steer = THREE.MathUtils.clamp(steer, -1, 1);
        }
        const turbo =
          !this.isHubDialogOpen &&
          !this.isControlsModalOpen &&
          (this.keys['ShiftLeft'] || this.keys['ShiftRight'] || this.dashActiveTimer > 0 || this.virtualHoverbikeTurbo);
        const drift =
          !this.isHubDialogOpen &&
          !this.isControlsModalOpen &&
          (this.isActionDown('jump') || this.isActionDown('crouch'));

        const maxFwd = turbo ? 31.0 : 19.2;
        const maxRev = -9.5;
        const targetVel = throttle > 0 ? throttle * maxFwd : throttle < 0 ? throttle * Math.abs(maxRev) : 0;
        const accelRate = throttle !== 0 ? (turbo ? 9.4 : 6.4) : 3.2;
        this.hoverbikeVel = THREE.MathUtils.damp(this.hoverbikeVel, targetVel, accelRate, dt);

        const turnAuthority = Math.min(1.0, Math.abs(this.hoverbikeVel) / 3.8 + 0.36);
        const dirSign = this.hoverbikeVel >= -0.4 ? 1 : -1;
        const steerRate = drift ? 3.45 : 2.45;
        this.hoverbikeHeading += steer * steerRate * turnAuthority * dirSign * dt;

        const fwdX = Math.sin(this.hoverbikeHeading);
        const fwdZ = Math.cos(this.hoverbikeHeading);
        this.hoverbikePos.x += fwdX * this.hoverbikeVel * dt;
        this.hoverbikePos.z += fwdZ * this.hoverbikeVel * dt;

        const bikeDistCenter = Math.hypot(this.hoverbikePos.x, this.hoverbikePos.z);
        if (bikeDistCenter > 124.5) {
          const s = 124.5 / bikeDistCenter;
          this.hoverbikePos.x *= s;
          this.hoverbikePos.z *= s;
          this.hoverbikeVel *= 0.78;
        }

        for (const col of this.hubData.colliders) {
          const dx = this.hoverbikePos.x - col.x;
          const dz = this.hoverbikePos.z - col.z;
          const d = Math.hypot(dx, dz);
          if (d < col.radius + 1.05 && d > 0.001) {
            const push = (col.radius + 1.05) / d;
            this.hoverbikePos.x = col.x + dx * push;
            this.hoverbikePos.z = col.z + dz * push;
            this.hoverbikeVel *= 0.65;
          }
        }
        for (const st of this.hubData.stations) {
          if (st.id === 'HOVERBIKE_DOCK') {
            st.x = this.hoverbikePos.x;
            st.z = this.hoverbikePos.z;
            continue;
          }
          if (st.collisionRadius > 0) {
            const dx = this.hoverbikePos.x - st.x;
            const dz = this.hoverbikePos.z - st.z;
            const d = Math.hypot(dx, dz);
            if (d < st.collisionRadius + 0.85 && d > 0.001) {
              const push = (st.collisionRadius + 0.85) / d;
              this.hoverbikePos.x = st.x + dx * push;
              this.hoverbikePos.z = st.z + dz * push;
              this.hoverbikeVel *= 0.65;
            }
          }
        }

        // Hoverbike Antigravity Pad Stunt Launch!
        if (this.hoverbikeAirY <= 0.05 && this.hoverbikeStuntCooldown <= 0 && Math.abs(this.hoverbikeVel) > 6.5) {
          for (const jp of this.hubData.hubJumpPads) {
            if (Math.hypot(this.hoverbikePos.x - jp.x, this.hoverbikePos.z - jp.z) < 1.55) {
              this.hoverbikeAirVy = 14.5;
              this.hoverbikeStuntCooldown = 2.6;
              this.player.coins += 20;
              this.player.score += 180;
              soundManager.playHoverbikeTurbo();
              soundManager.playCoin(4);
              this.spawnSparks(jp.x, 0.8, jp.z, 22, 0x00f0ff);
              this.spawnExpandingRing(jp.x, 0.25, jp.z, 0xfacc15, 0.5, 11, 0.34);
              this.callbacks.onMessage('¡SALTO ACROBÁTICO EN HOVERBIKE! +20 🪙', 'success');
              this.emitStatsSnapshot();
              break;
            }
          }
        }
        if (this.hoverbikeAirY > 0 || this.hoverbikeAirVy !== 0) {
          this.hoverbikeAirVy -= 24.0 * dt;
          this.hoverbikeAirY += this.hoverbikeAirVy * dt;
          if (this.hoverbikeAirY <= 0) {
            this.hoverbikeAirY = 0;
            this.hoverbikeAirVy = 0;
            this.spawnExpandingRing(this.hoverbikePos.x, 0.16, this.hoverbikePos.z, 0x00f0ff, 0.4, 8, 0.24);
          }
        }

        this.hoverbikeTilt = THREE.MathUtils.damp(
          this.hoverbikeTilt,
          -steer * Math.min(1, Math.abs(this.hoverbikeVel) / 14) * (drift ? 0.52 : 0.34),
          9,
          dt
        );
        const airNosePitch = this.hoverbikeAirY > 0 ? THREE.MathUtils.clamp(-this.hoverbikeAirVy * 0.024, -0.32, 0.32) : 0;
        const pitch = THREE.MathUtils.clamp(-throttle * 0.08 + airNosePitch, -0.35, 0.35);
        bike.position.set(this.hoverbikePos.x, 0.18 + this.hoverbikeAirY + Math.sin(t * 7.5) * 0.04, this.hoverbikePos.z);
        bike.rotation.set(pitch, this.hoverbikeHeading, this.hoverbikeTilt);

        const flames = bike.userData.flames as THREE.Mesh[] | undefined;
        if (flames) {
          const fScale = turbo ? 1.85 + Math.sin(t * 36) * 0.25 : 0.75 + Math.min(0.8, Math.abs(this.hoverbikeVel) / 18);
          flames.forEach((fm) => fm.scale.set(turbo ? 1.35 : 1.0, turbo ? 1.35 : 1.0, fScale));
        }

        if (turbo && Math.abs(this.hoverbikeVel) > 6 && this.hoverbikeTurboSfxCooldown <= 0) {
          soundManager.playHoverbikeTurbo();
          this.hoverbikeTurboSfxCooldown = 0.62;
        }
        if ((turbo || (drift && Math.abs(this.hoverbikeVel) > 8)) && Math.random() < 0.45) {
          this.spawnSparks(
            this.hoverbikePos.x - fwdX * 1.45,
            0.35 + this.hoverbikeAirY,
            this.hoverbikePos.z - fwdZ * 1.45,
            3,
            drift ? 0xfacc15 : 0x00f0ff
          );
        }

        this.player.x = this.hoverbikePos.x - fwdX * 0.15;
        this.player.z = this.hoverbikePos.z - fwdZ * 0.15;
        this.player.y = 0.62 + this.hoverbikeAirY;
        this.player.vx = fwdX * this.hoverbikeVel;
        this.player.vz = fwdZ * this.hoverbikeVel;
        this.player.facingX = fwdX;
        this.player.facingZ = fwdZ;
        this.player.hoverbikeTurbo = !!(turbo && Math.abs(this.hoverbikeVel) > 2);
        this.player.hoverbikeSpeed = Math.abs(this.hoverbikeVel);

        if (this.playerMesh) {
          this.playerMesh.visible = true;
          this.playerMesh.position.set(this.player.x, 0.62 + this.hoverbikeAirY, this.player.z);
          this.playerMesh.rotation.set(pitch, this.hoverbikeHeading, this.hoverbikeTilt * 0.65);
          this.animateCharacterRig(
            this.playerMesh.userData.rig as CharacterRig | undefined,
            {
              speedRatio: Math.min(1, Math.abs(this.hoverbikeVel) / 18),
              grounded: true,
              isCrouching: true,
              crouchBlend: 0.72,
              walkPhase: 0,
              walkBlend: 0,
              time: t,
              interactT: 0,
              interactMax: 0.72,
              recoilT: 0,
              recoilMax: this.heroRecoilMax,
              weaponType: this.player.currentWeapon,
              isHero: true,
            },
            dt
          );
        }

        this.animateGoalkeeperRig(t, dt);
        this.updateHubAmbientLandmarks(t, dt, 1);
        for (const bulb of this.hubData.casinoBulbs) {
          const idx = bulb.userData.bulbIdx || 0;
          const blink = 0.75 + Math.max(0, Math.sin(t * 7 + idx * 0.85)) * 0.55;
          bulb.scale.setScalar(blink);
        }
        for (const sp of this.hubData.animatedSpinners) {
          sp.rotation.y += dt * 1.4;
          sp.rotation.z += dt * 0.65;
        }
        for (const fl of this.hubData.animatedFloaters) {
          fl.obj.position.y = fl.baseY + Math.sin(t * fl.speed) * fl.amp;
        }
        for (const holo of this.hubData.achievementHolos) {
          for (const sp of holo.spinners) sp.rotation.y += dt * (holo.unlocked ? 1.35 : 0.45);
          for (const fl of holo.floaters) fl.obj.position.y = fl.baseY + Math.sin(t * fl.speed + holo.x * 0.5) * fl.amp;
        }
        for (const od of this.hubData.orbitDrones) {
          const ang = t * od.speed + od.phase;
          od.obj.position.set(Math.cos(ang) * od.radius, od.height + Math.sin(t * 2.1 + od.phase) * 0.45, Math.sin(ang) * od.radius);
          od.obj.rotation.y = -ang;
          this.animateEnemySubParts(od.obj as THREE.Group, t, dt, od.phase);
        }
        this.updateParticles(dt, t);
        this.updateCompanionDrone(dt, t);
        this.updatePlazaStuntRingsAndTargets(dt, t);

        const camDist = (turbo ? 12.6 : 10.6) * this.camZoomDist;
        if (!this.chaseCamHeadingInit) {
          this.chaseCamHeading = this.hoverbikeHeading;
          this.chaseCamHeadingInit = true;
        } else {
          this.chaseCamHeading = this.dampAngle(this.chaseCamHeading, this.hoverbikeHeading, 5.5, dt);
        }
        const effBikeHeading = this.chaseCamHeading + this.camYawOffset;
        const camBikeFwdX = Math.sin(effBikeHeading);
        const camBikeFwdZ = Math.cos(effBikeHeading);
        const bikeCamHeight = Math.max(2.6, (5.8 + this.camPitchOffset * 6.5) * this.camZoomDist + this.hoverbikeAirY * 0.55);

        this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, this.hoverbikePos.x - camBikeFwdX * camDist, 7.2, dt);
        this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, bikeCamHeight, 7.2, dt);
        this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, this.hoverbikePos.z - camBikeFwdZ * camDist, 7.2, dt);
        if (!this.camLookInitialized) {
          _camLookSmooth.set(this.hoverbikePos.x + fwdX * 4.5, 1.3 + this.hoverbikeAirY * 0.5, this.hoverbikePos.z + fwdZ * 4.5);
          this.camLookInitialized = true;
        } else {
          _camLookSmooth.x = THREE.MathUtils.damp(_camLookSmooth.x, this.hoverbikePos.x + fwdX * 4.5, 12, dt);
          _camLookSmooth.y = THREE.MathUtils.damp(_camLookSmooth.y, 1.3 + this.hoverbikeAirY * 0.5, 12, dt);
          _camLookSmooth.z = THREE.MathUtils.damp(_camLookSmooth.z, this.hoverbikePos.z + fwdZ * 4.5, 12, dt);
        }
        this.camera.lookAt(_camLookSmooth);

        if (Math.floor(t * 12) !== Math.floor((t - dt) * 12)) {
          this.emitStatsSnapshot();
        }
        this.justPressedKeys = {};
        this.justPressedVirtualActions = {};
        return;
      }

      if (this.hubData?.drivableHoverbike) {
        this.hubData.drivableHoverbike.position.set(this.hoverbikePos.x, 0.14 + Math.sin(t * 2.4) * 0.05, this.hoverbikePos.z);
        this.hubData.drivableHoverbike.rotation.set(0, this.hoverbikeHeading, 0);
        const dockSt = this.hubData.stations.find((s) => s.id === 'HOVERBIKE_DOCK');
        if (dockSt) {
          dockSt.x = this.hoverbikePos.x;
          dockSt.z = this.hoverbikePos.z;
        }
      }

      let moveX = 0;
      let moveZ = 0;
      this.player.isCrouching = !this.isHubDialogOpen && !this.isControlsModalOpen && this.isActionDown('crouch');

      if (!this.isHubDialogOpen && !this.isControlsModalOpen) {
        if (this.isActionDown('moveLeft')) moveX -= 1;
        if (this.isActionDown('moveRight')) moveX += 1;
        if (this.isActionDown('moveForward')) moveZ -= 1;
        if (this.isActionDown('moveBackward')) moveZ += 1;
        if (Math.abs(this.virtualMoveX) > 0.08) moveX += this.virtualMoveX;
        if (Math.abs(this.virtualMoveZ) > 0.08) moveZ += this.virtualMoveZ;

        const dashMult = this.dashActiveTimer > 0 ? 2.25 : 1.0;
        const cafeMult = this.cafeSpeedTimer > 0 ? 1.25 : 1.0;
        const hubSpeed = Math.max(8.4, this.player.speed * 1.15) * (this.player.isCrouching ? 0.58 : 1.0) * dashMult * cafeMult;
        const rawLen = Math.hypot(moveX, moveZ);
        if (rawLen > 0.05) {
          const mag = Math.min(1, rawLen);
          const localNx = moveX / rawLen;
          const localNz = moveZ / rawLen;
          const cy = Math.cos(this.camYawOffset);
          const sy = Math.sin(this.camYawOffset);
          const nx = localNx * cy + localNz * sy;
          const nz = -localNx * sy + localNz * cy;
          const targetVx = nx * hubSpeed * mag;
          const targetVz = nz * hubSpeed * mag;
          this.player.vx = THREE.MathUtils.damp(this.player.vx, targetVx, 18, dt);
          this.player.vz = THREE.MathUtils.damp(this.player.vz, targetVz, 18, dt);
          this.player.facingX = nx;
          this.player.facingZ = nz;
        } else if (this.dashActiveTimer > 0) {
          this.player.vx = THREE.MathUtils.damp(this.player.vx, this.player.facingX * hubSpeed, 18, dt);
          this.player.vz = THREE.MathUtils.damp(this.player.vz, this.player.facingZ * hubSpeed, 18, dt);
        } else {
          this.player.vx = THREE.MathUtils.damp(this.player.vx, 0, 16, dt);
          this.player.vz = THREE.MathUtils.damp(this.player.vz, 0, 16, dt);
        }

        this.player.x += this.player.vx * dt;
        this.player.z += this.player.vz * dt;
        if (this.playerMesh && this.emoteSpinTimer <= 0) {
          const targetRotY = Math.atan2(this.player.facingX, this.player.facingZ);
          const diff = this.shortestAngleDiff(this.playerMesh.rotation.y, targetRotY);
          this.playerMesh.rotation.y = this.dampAngle(this.playerMesh.rotation.y, targetRotY, 22, dt);
          // Smooth turn signal on torso/head only (suppress Z-lean on 180° flips; keep feet planted at rotZ=0)
          const cleanTurn = Math.abs(diff) > 2.15 ? 0 : THREE.MathUtils.clamp(diff / 1.1, -1, 1);
          this.heroTurnRate = THREE.MathUtils.damp(this.heroTurnRate, cleanTurn, 16, dt);
          this.playerMesh.rotation.z = 0;
        }

        const wasAirborneHub = !this.player.grounded;
        if (this.isActionJustPressed('jump') && this.player.grounded) {
          this.player.vy = Math.max(10.6, this.player.jumpPower * 0.92);
          this.player.grounded = false;
          soundManager.playJump(false);
          this.playerScaleTarget.set(0.84, 1.24, 0.84);
        }

        this.player.vy -= 26.0 * dt;
        this.player.y += this.player.vy * dt;

        let onHubFloor = false;
        if (this.hubData?.hubWalkables) {
          for (const wk of this.hubData.hubWalkables) {
            if (
              Math.abs(this.player.x - wk.x) < wk.w / 2 + 0.32 &&
              Math.abs(this.player.z - wk.z) < wk.d / 2 + 0.32 &&
              this.player.vy <= 0 &&
              this.player.y >= wk.y - 0.38 &&
              this.player.y <= wk.y + 0.45
            ) {
              this.player.y = wk.y;
              this.player.vy = 0;
              this.player.grounded = true;
              onHubFloor = true;
              break;
            }
          }
        }
        if (!onHubFloor && this.player.y <= 0.03) {
          this.player.y = 0.03;
          this.player.vy = 0;
          this.player.grounded = true;
        }
        if (wasAirborneHub && this.player.grounded) {
          this.playerScaleTarget.set(1.16, 0.82, 1.16);
        }

        // Antigravity Plaza Jump Pads
        if (this.hubData && this.jumpPadCooldown <= 0 && this.player.y < 0.55) {
          for (const jp of this.hubData.hubJumpPads) {
            if (Math.hypot(this.player.x - jp.x, this.player.z - jp.z) < 1.32) {
              this.player.vy = jp.boostY;
              this.player.grounded = false;
              this.jumpPadCooldown = 0.48;
              this.playerScaleTarget.set(0.78, 1.36, 0.78);
              soundManager.playJump(true);
              this.spawnSparks(jp.x, 0.75, jp.z, 18, 0x00f0ff);
              break;
            }
          }
        }

        // Hub Quick Teleporters (Center <-> Story Observatory & Center <-> RC Track)
        if (this.hubData?.hubTeleporters && this.hubTpCooldown <= 0 && this.player.y < 1.2) {
          for (const tp of this.hubData.hubTeleporters) {
            if (Math.hypot(this.player.x - tp.x, this.player.z - tp.z) < 1.35) {
              this.player.x = tp.targetX;
              this.player.z = tp.targetZ;
              this.player.y = 0.25;
              this.hubTpCooldown = 1.6;
              this.markPlazaDiscovery(tp.id);
              soundManager.playTeleportWarp();
              this.spawnSparks(tp.targetX, 0.85, tp.targetZ, 22, 0x38bdf8);
              this.spawnExpandingRing(tp.targetX, 0.2, tp.targetZ, 0x38bdf8, 0.4, 9, 0.3);
              this.callbacks.onMessage('🌀 Teletransporte Orbital completado', 'info');
              break;
            }
          }
        }

        // 4x4 Interactive Cyber-Dancefloor beside DJ Nova
        if (this.hubData?.danceTiles && this.player.y < 0.65) {
          for (const tile of this.hubData.danceTiles) {
            if (!tile.lit && Math.abs(this.player.x - tile.x) < tile.halfSize + 0.12 && Math.abs(this.player.z - tile.z) < tile.halfSize + 0.12) {
              tile.lit = true;
              const mat = tile.mesh.material as THREE.MeshBasicMaterial;
              mat.opacity = 0.95;
              mat.color.setHex(0xffffff);
              this.danceStepCount += 1;
              soundManager.playClick();
              if (this.danceStepCount % 4 === 0) {
                this.player.coins += 3;
                this.player.score += 30;
                soundManager.playCoin(2);
                this.spawnSparks(tile.x, 0.35, tile.z, 8, tile.baseColor);
                this.emitStatsSnapshot();
              }
              if (this.hubData.danceTiles.every((dtl) => dtl.lit)) {
                this.markPlazaDiscovery('DANCEFLOOR');
                this.player.coins += 25;
                this.player.score += 250;
                soundManager.playVictory();
                this.triggerPlazaFireworks(3);
                this.callbacks.onMessage('🕺 ¡PISTA DE BAILE 16/16 ILUMINADA! +25 🪙 BONUS', 'success');
                this.hubData.danceTiles.forEach((dtl) => {
                  dtl.lit = false;
                  const m = dtl.mesh.material as THREE.MeshBasicMaterial;
                  m.opacity = 0.35;
                  m.color.setHex(dtl.baseColor);
                });
                this.emitStatsSnapshot();
              }
              break;
            }
          }
        }

        const distFromCenter = Math.hypot(this.player.x, this.player.z);
        if (distFromCenter > 126.0) {
          const clampScale = 126.0 / distFromCenter;
          this.player.x *= clampScale;
          this.player.z *= clampScale;
        }
      }

      let closestTarget: HubNearbyTarget | null = null;
      let closestDist = Infinity;

      if (this.hubData) {
        // Collisions against decorative plaza obstacles (fountain, trees, hoop poles)
        if (this.player.y < 2.2) {
          for (const col of this.hubData.colliders) {
            const dx = this.player.x - col.x;
            const dz = this.player.z - col.z;
            const d = Math.hypot(dx, dz);
            if (d < col.radius + 0.42 && d > 0.001) {
              const push = (col.radius + 0.42) / d;
              this.player.x = col.x + dx * push;
              this.player.z = col.z + dz * push;
            }
          }
        }

        for (const st of this.hubData.stations) {
          const dx = this.player.x - st.x;
          const dz = this.player.z - st.z;
          const d = Math.hypot(dx, dz);

          if (st.collisionRadius > 0 && d < st.collisionRadius && d > 0.001) {
            const push = st.collisionRadius / d;
            this.player.x = st.x + dx * push;
            this.player.z = st.z + dz * push;
          }

          if (st.npcGroup) {
            if (d < 8.5) {
              const npcWorldX = st.x + st.npcGroup.position.x;
              const npcWorldZ = st.z + st.npcGroup.position.z;
              const lookAngle = Math.atan2(this.player.x - npcWorldX, this.player.z - npcWorldZ);
              let diff = lookAngle - st.npcGroup.rotation.y;
              while (diff > Math.PI) diff -= Math.PI * 2;
              while (diff < -Math.PI) diff += Math.PI * 2;
              st.npcGroup.rotation.y += diff * Math.min(1, dt * 6);
            }

            if ((st.npcGroup.userData.interactAnimTimer || 0) > 0) {
              st.npcGroup.userData.interactAnimTimer = Math.max(0, st.npcGroup.userData.interactAnimTimer - dt);
            }
            this.animateCharacterRig(
              st.npcGroup.userData.rig as CharacterRig | undefined,
              {
                speedRatio: 0,
                grounded: true,
                isCrouching: false,
                crouchBlend: 0,
                walkPhase: 0,
                walkBlend: 0,
                time: t + st.x * 0.2,
                interactT: st.npcGroup.userData.interactAnimTimer || 0,
                interactMax: 1.05,
                recoilT: 0,
                isHero: false,
                role: st.npcGroup.userData.npcRole,
              },
              dt
            );
          }

          if (d <= st.interactRadius && d < closestDist) {
            closestDist = d;
            closestTarget = {
              id: st.id,
              title: st.title,
              actionLabel: st.actionLabel,
              subtitle: st.subtitle,
            };
          }
        }

        // Animate Goalkeeper swaying ready at West goal
        this.animateGoalkeeperRig(t, dt);

        // Animate Plaza Landmarks, Orbital Halo, Shuttles, DJ Lasers & Portal Vortex
        const portalSpinBoost = this.hubEntryTimer > 0 && this.hubEntryMode === 'RETURN' ? 1 + (this.hubEntryTimer / 2.05) * 3.0 : 1;
        this.updateHubAmbientLandmarks(t, dt, portalSpinBoost);

        // Animate Casino Bulbs, Orbiting courier drones & plaza props
        for (const bulb of this.hubData.casinoBulbs) {
          const idx = bulb.userData.bulbIdx || 0;
          const blink = 0.75 + Math.max(0, Math.sin(t * 7 + idx * 0.85)) * 0.55;
          bulb.scale.setScalar(blink);
        }
        for (const sp of this.hubData.animatedSpinners) {
          sp.rotation.y += dt * 1.4;
          sp.rotation.z += dt * 0.65;
        }
        for (const fl of this.hubData.animatedFloaters) {
          fl.obj.position.y = fl.baseY + Math.sin(t * fl.speed) * fl.amp;
        }
        // Animate Logros Cyber Floating Holograms & allow close-up proximity inspection
        for (const holo of this.hubData.achievementHolos) {
          for (const sp of holo.spinners) {
            sp.rotation.y += dt * (holo.unlocked ? 1.35 : 0.45);
          }
          for (const fl of holo.floaters) {
            fl.obj.position.y = fl.baseY + Math.sin(t * fl.speed + holo.x * 0.5) * fl.amp;
          }
          const dh = Math.hypot(this.player.x - holo.x, this.player.z - holo.z);
          if (dh < 2.25 && dh < closestDist) {
            closestDist = dh;
            closestTarget = {
              id: 'ACHIEVEMENTS_HALL',
              title: holo.unlocked ? `🏆 HOLOGRAMA: ${holo.def.title.toUpperCase()}` : `🔒 HOLOGRAMA BLOQUEADO: ${holo.def.title.toUpperCase()}`,
              actionLabel: 'VER LOGROS CYBER',
              subtitle: holo.def.description,
            };
          }
        }
        for (const od of this.hubData.orbitDrones) {
          const ang = t * od.speed + od.phase;
          od.obj.position.set(
            Math.cos(ang) * od.radius,
            od.height + Math.sin(t * 2.1 + od.phase) * 0.45,
            Math.sin(ang) * od.radius
          );
          od.obj.rotation.y = -ang;
          this.animateEnemySubParts(od.obj as THREE.Group, t, dt, od.phase);
        }

        // -----------------------------------------------------------------
        // PLAYABLE 3D SOCCER & BASKETBALL COURTS SIMULATION (FREE-ROAM)
        // -----------------------------------------------------------------
        const sc = this.hubData.soccerCourt;
        const bc = this.hubData.basketCourt;
        const sb = this.soccerBallState;
        const bb = this.basketBallState;

        const shootPressed = !this.isHubDialogOpen && !this.isControlsModalOpen && this.isActionJustPressed('shoot');
        const rotY = this.playerMesh ? this.playerMesh.rotation.y : 0;
        const aimX = Math.sin(rotY);
        const aimZ = Math.cos(rotY);

        const distSoccer = Math.hypot(this.player.x - sb.x, this.player.z - sb.z);
        const distBasket = Math.hypot(this.player.x - bb.x, this.player.z - bb.z);
        const nearbyBall: 'SOCCER' | 'BASKET' | null =
          distSoccer < 2.25 && distSoccer <= distBasket
            ? 'SOCCER'
            : distBasket < 2.25
            ? 'BASKET'
            : null;

        // --- Soccer Dribble & Power Kick ---
        if (distSoccer < 1.12 && sb.y < 1.25 && distSoccer > 0.001) {
          const pushDx = (sb.x - this.player.x) / distSoccer;
          const pushDz = (sb.z - this.player.z) / distSoccer;
          const pSpeed = Math.hypot(this.player.vx, this.player.vz);
          sb.x = this.player.x + pushDx * 1.14;
          sb.z = this.player.z + pushDz * 1.14;
          sb.vx = pushDx * Math.max(4.5, pSpeed * 1.28);
          sb.vz = pushDz * Math.max(4.5, pSpeed * 1.28);
          sb.vy = Math.max(sb.vy, 1.35);
        }
        if (nearbyBall === 'SOCCER' && shootPressed) {
          const kickPower = 15.8 * this.activeShoe.kickMultiplier;
          sb.vx = aimX * kickPower;
          sb.vz = aimZ * kickPower;
          sb.vy = 4.6 + Math.min(2.2, this.activeShoe.kickMultiplier * 1.1);
          this.heroKickTimer = 0.36;
          soundManager.playJump(false);
          this.spawnSparks(sb.x, sb.y, sb.z, 8, 0x10b981);
        }

        sb.vy -= 22.0 * dt;
        sb.x += sb.vx * dt;
        sb.y += sb.vy * dt;
        sb.z += sb.vz * dt;
        if (sb.y <= 0.38) {
          sb.y = 0.38;
          if (sb.vy < -1.8) {
            sb.vy = -sb.vy * 0.56;
          } else {
            sb.vy = 0;
          }
          const drag = Math.pow(0.28, dt);
          sb.vx *= drag;
          sb.vz *= drag;
        } else {
          sb.vx *= Math.pow(0.84, dt);
          sb.vz *= Math.pow(0.84, dt);
        }

        // Soccer Pitch Sidewalls & Goal Detection
        const sRelX = sb.x - sc.cx;
        const sRelZ = sb.z - sc.cz;
        if (sRelZ > sc.halfD - 0.38) {
          sb.z = sc.cz + sc.halfD - 0.38;
          sb.vz = -Math.abs(sb.vz) * 0.72;
        } else if (sRelZ < -sc.halfD + 0.38) {
          sb.z = sc.cz - sc.halfD + 0.38;
          sb.vz = Math.abs(sb.vz) * 0.72;
        }

        const inGoalMouthZ = Math.abs(sRelZ) < sc.goalHalfW - 0.2 && sb.y < sc.goalHeight;
        if (Math.abs(sRelX) > sc.halfW - 0.38) {
          if (inGoalMouthZ) {
            if (sb.resetTimer <= 0) {
              this.soccerGoals += 1;
              this.player.coins += 10;
              this.player.score += 150;
              sb.resetTimer = 1.45;
              this.incrementContractProgress('STADIUM_PRO', 1);
              soundManager.playVictory();
              this.spawnSparks(sb.x, sb.y + 0.35, sb.z, 20, 0x34d399);
              this.callbacks.onMessage(`¡GOLAZO! +10 Nano-Créditos (Total Goles: ${this.soccerGoals})`, 'success');
              this.evaluateAchievements(true);
              this.emitStatsSnapshot();
            }
            if (Math.abs(sRelX) > sc.halfW + 1.05) {
              sb.x = sc.cx + Math.sign(sRelX) * (sc.halfW + 1.05);
              sb.vx *= -0.3;
            }
          } else {
            sb.x = sc.cx + Math.sign(sRelX) * (sc.halfW - 0.38);
            sb.vx = -sb.vx * 0.72;
          }
        }

        if (sb.resetTimer > 0) {
          sb.resetTimer -= dt;
          if (sb.resetTimer <= 0) {
            sb.x = sc.cx;
            sb.y = 0.38;
            sb.z = sc.cz;
            sb.vx = 0;
            sb.vy = 0;
            sb.vz = 0;
            this.spawnSparks(sb.x, 0.5, sb.z, 10, 0x00f0ff);
          }
        }

        this.hubData.soccerBall.position.set(sb.x, sb.y, sb.z);
        const sSphere = this.hubData.soccerBall.userData.sphere as THREE.Object3D | undefined;
        if (sSphere) {
          sSphere.rotation.z -= (sb.vx * dt) / 0.38;
          sSphere.rotation.x += (sb.vz * dt) / 0.38;
        }

        // --- Basketball Dribble & Parabolic Jump-Shot ---
        if (bb.scoredCooldown > 0) bb.scoredCooldown = Math.max(0, bb.scoredCooldown - dt);
        bb.prevY = bb.y;

        if (distBasket < 1.05 && bb.y < 1.35 && distBasket > 0.001) {
          const pushDx = (bb.x - this.player.x) / distBasket;
          const pushDz = (bb.z - this.player.z) / distBasket;
          const pSpeed = Math.hypot(this.player.vx, this.player.vz);
          bb.x = this.player.x + pushDx * 1.08;
          bb.z = this.player.z + pushDz * 1.08;
          bb.vx = pushDx * Math.max(3.6, pSpeed * 1.15);
          bb.vz = pushDz * Math.max(3.6, pSpeed * 1.15);
          if (bb.y <= 0.42 && pSpeed > 0.5) {
            bb.vy = 5.4;
          }
        }

        if (nearbyBall === 'BASKET' && shootPressed) {
          const targetHoopX = aimX >= 0 ? bc.hoopEastX : bc.hoopWestX;
          const dxH = targetHoopX - bb.x;
          const dzH = bc.hoopZ - bb.z;
          const horizDist = Math.hypot(dxH, dzH);
          const g = 21.0;
          const flightT = THREE.MathUtils.clamp(0.54 + horizDist * 0.048, 0.52, 1.02);
          const dyH = bc.hoopY + 0.22 - bb.y;
          const aimBlend = Math.min(0.28, 0.16 / this.activeShoe.kickMultiplier);
          bb.vx = dxH / flightT + aimX * aimBlend;
          bb.vz = dzH / flightT + aimZ * aimBlend;
          bb.vy = (dyH + 0.5 * g * flightT * flightT) / flightT;
          this.triggerHeroInteractAnim();
          soundManager.playJump(true);
          this.spawnSparks(bb.x, bb.y + 0.2, bb.z, 8, 0xf97316);
        }

        bb.vy -= 21.0 * dt;
        bb.x += bb.vx * dt;
        bb.y += bb.vy * dt;
        bb.z += bb.vz * dt;

        if (bb.y <= 0.34) {
          bb.y = 0.34;
          if (bb.vy < -1.6) {
            bb.vy = -bb.vy * 0.72;
          } else {
            bb.vy = 0;
          }
          const bDrag = Math.pow(0.32, dt);
          bb.vx *= bDrag;
          bb.vz *= bDrag;
        }

        [bc.hoopWestX, bc.hoopEastX].forEach((hx, idx) => {
          const side = idx === 0 ? -1 : 1;
          const boardX = bc.cx + side * (bc.halfW - 0.38);
          if (Math.abs(bb.x - boardX) < 0.38 && bb.y > 2.9 && bb.y < 4.2 && Math.abs(bb.z - bc.hoopZ) < 0.95) {
            bb.x = boardX - side * 0.4;
            bb.vx = -bb.vx * 0.65;
          }

          const rimDist = Math.hypot(bb.x - hx, bb.z - bc.hoopZ);
          if (Math.abs(bb.y - bc.hoopY) < 0.28 && rimDist > bc.rimRadius - 0.14 && rimDist < bc.rimRadius + 0.24) {
            const nxR = (bb.x - hx) / (rimDist || 1);
            const nzR = (bb.z - bc.hoopZ) / (rimDist || 1);
            bb.vx = -bb.vx * 0.5 + nxR * 2.4;
            bb.vz = -bb.vz * 0.5 + nzR * 2.4;
            bb.vy = Math.abs(bb.vy) * 0.45;
          }

          if (bb.scoredCooldown <= 0 && bb.prevY >= bc.hoopY && bb.y < bc.hoopY && bb.vy < 0 && rimDist < bc.rimRadius + 0.08) {
            const shotDist = Math.hypot(this.player.x - hx, this.player.z - bc.hoopZ);
            const pts = shotDist > 5.4 ? 3 : 2;
            const reward = pts === 3 ? 15 : 10;
            this.basketPoints += pts;
            this.player.coins += reward;
            this.player.score += pts * 60;
            bb.scoredCooldown = 1.2;
            soundManager.playCoin(4);
            this.spawnSparks(hx, bc.hoopY, bc.hoopZ, 22, 0xfbbf24);
            this.callbacks.onMessage(`¡CANASTA +${pts} PTS! +${reward} Nano-Créditos (Total: ${this.basketPoints})`, 'success');
            this.evaluateAchievements(true);
            this.emitStatsSnapshot();
          }
        });

        const bRelX = bb.x - bc.cx;
        const bRelZ = bb.z - bc.cz;
        if (Math.abs(bRelX) > bc.halfW - 0.34) {
          bb.x = bc.cx + Math.sign(bRelX) * (bc.halfW - 0.34);
          bb.vx = -bb.vx * 0.68;
        }
        if (Math.abs(bRelZ) > bc.halfD - 0.34) {
          bb.z = bc.cz + Math.sign(bRelZ) * (bc.halfD - 0.34);
          bb.vz = -bb.vz * 0.68;
        }

        this.hubData.basketball.position.set(bb.x, bb.y, bb.z);
        const bSphere = this.hubData.basketball.userData.sphere as THREE.Object3D | undefined;
        if (bSphere) {
          bSphere.rotation.z -= (bb.vx * dt) / 0.34;
          bSphere.rotation.x += (bb.vz * dt) / 0.34;
        }

        if (nearbyBall !== this.lastNearbyBall || shootPressed) {
          this.lastNearbyBall = nearbyBall;
          this.emitHubSportsSnapshot();
        }

        // Update particles spawned in Hub (ball kicks, goals, swishes, muzzle sparks, heat embers!)
        this.updateParticles(dt, t);

        // Plaza Shooting Gallery Laser Practice (East Flank) — Full Ammo/Reload/Heat/Sparks Simulation
        if (this.plazaLaserCd > 0) this.plazaLaserCd = Math.max(0, this.plazaLaserCd - dt);
        if (!this.isHubDialogOpen && !this.isControlsModalOpen && nearbyBall === null && this.isActionDown('shoot') && this.plazaLaserCd <= 0 && this.heroReloadTimer <= 0) {
          const wType = this.player.currentWeapon;
          const w = WEAPONS[wType];
          const maxAmmo = this.getWeaponClipMax(wType);
          if (this.weaponAmmoMap[wType] === undefined) {
            this.weaponAmmoMap[wType] = maxAmmo;
          }
          if ((this.weaponAmmoMap[wType] ?? 0) <= 0) {
            this.triggerWeaponReload();
          } else {
            this.weaponAmmoMap[wType] = Math.max(0, (this.weaponAmmoMap[wType] ?? maxAmmo) - 1);
            this.weaponHeatLevel = Math.min(1, this.weaponHeatLevel + this.getWeaponHeatGain(wType));
            this.plazaLaserCd = Math.max(0.11, w.fireRateCooldown);
            const rDur = wType === 'SMG' ? 0.085 : wType === 'PISTOL' ? 0.115 : wType === 'ROCKET' || wType === 'PLASMA_CANNON' || wType === 'ANTIMATTER' ? 0.25 : 0.15;
            this.heroRecoilMax = rDur;
            this.heroRecoilTimer = rDur;
            this.heroDeployTimer = 0;
            soundManager.playLaser(wType);

            const bMesh = createProjectileMesh(wType, 0.85);
            const mx = this.player.x + aimX * 0.92;
            const my = this.player.y + 1.28;
            const mz = this.player.z + aimZ * 0.92;
            bMesh.position.set(mx, my, mz);
            bMesh.rotation.y = Math.atan2(-aimZ, aimX);
            this.scene.add(bMesh);
            this.projectiles.push({
              x: mx,
              y: my,
              z: mz,
              vx: aimX * 36,
              vy: 0,
              vz: aimZ * 36,
              damage: 25,
              isEnemy: false,
              weaponType: wType,
              life: 1.0,
              maxLife: 1.0,
              mesh: bMesh,
            });
            this.spawnWeaponFireVfx(mx, my, mz, aimX, 0, aimZ, wType, w.color, this.weaponHeatLevel);
            if (this.muzzleLight) {
              this.muzzleLight.color.setHex(w.color);
              this.muzzleLight.position.set(mx, my + 0.2, mz);
              this.muzzleLight.intensity = 3.6;
              this.muzzleLightTimer = 0.075;
            }
            if ((this.weaponAmmoMap[wType] ?? 0) <= 0) {
              this.triggerWeaponReload();
            } else {
              this.syncWeaponHudFields();
            }
          }
        }

        this.updatePlazaStuntRingsAndTargets(dt, t);
      }

      const nextId = closestTarget?.id || null;
      if (nextId !== this.lastNearbyId) {
        this.lastNearbyId = nextId;
        this.callbacks.onHubTargetChange?.(closestTarget);
      }

      this.heroCrouchBlend = THREE.MathUtils.damp(this.heroCrouchBlend, this.player.isCrouching ? 1 : 0, 18, dt);

      if (this.playerMesh) {
        const speedMag = Math.hypot(this.player.vx, this.player.vz);
        const isMoving = speedMag > 0.45;
        this.heroWalkBlend = THREE.MathUtils.damp(this.heroWalkBlend, isMoving && this.player.grounded ? 1 : 0, 18, dt);
        if (isMoving && this.player.grounded) {
          this.heroWalkPhase += dt * (6.2 + speedMag * (this.player.isCrouching ? 0.55 : 0.86));
        }
        if (this.emoteSpinTimer > 0) {
          this.emoteSpinTimer = Math.max(0, this.emoteSpinTimer - dt);
          this.playerMesh.rotation.y += dt * 15;
        }

        this.playerMesh.visible = true;
        this.playerMesh.position.set(this.player.x, this.player.y, this.player.z);
        this.playerScaleTarget.lerp(_tempVec3One, 1 - Math.exp(-12 * dt));
        this.playerMesh.scale.copy(this.playerScaleTarget);

        this.animateCharacterRig(
          this.playerMesh.userData.rig as CharacterRig | undefined,
          {
            speedRatio: Math.min(1, speedMag / Math.max(1, this.player.speed)),
            grounded: this.player.grounded,
            isCrouching: this.player.isCrouching,
            crouchBlend: this.heroCrouchBlend,
            walkPhase: this.heroWalkPhase,
            walkBlend: this.heroWalkBlend,
            time: t,
            interactT: this.heroInteractTimer,
            interactMax: 0.72,
            recoilT: this.heroRecoilTimer,
            recoilMax: this.heroRecoilMax,
            deployT: this.heroDeployTimer,
            deployMax: this.heroDeployMax,
            reloadT: this.heroReloadTimer,
            reloadMax: this.heroReloadMax,
            heat: this.weaponHeatLevel,
            turnRate: this.heroTurnRate,
            weaponType: this.player.currentWeapon,
            isHero: true,
          },
          dt
        );
      }

      this.updateCompanionDrone(dt, t);

      let entryCamOverride = false;
      if (this.hubEntryTimer > 0) {
        this.hubEntryTimer = Math.max(0, this.hubEntryTimer - dt);
        const totalDur = this.hubEntryMode === 'RETURN' ? 2.05 : 1.95;
        const progress = 1 - Math.min(1, this.hubEntryTimer / totalDur);

        if (this.hubEntryMode === 'RETURN') {
          // Hero steps heroically forward from North Portal into glowing extraction beam
          const emergeEase = 1 - Math.pow(1 - Math.min(1, progress / 0.72), 2);
          const animZ = THREE.MathUtils.lerp(-28.0, -24.2, emergeEase);
          const animY = Math.sin(Math.min(1, progress / 0.72) * Math.PI) * 0.85 + 0.03;
          if (this.playerMesh && this.player.z === -24.2 && this.player.x === 0) {
            this.playerMesh.position.set(0, animY, animZ);
            this.playerMesh.rotation.y = 0;
          }
          if (!this.hubEntryLandSparked && progress >= 0.45) {
            this.hubEntryLandSparked = true;
            this.playerScaleTarget.set(1.12, 0.88, 1.12);
            this.spawnSparks(0, 1.1, -24.2, 26, 0x34d399);
          }
          if (this.hubEntryTimer === 0 && this.hubData) {
            this.hubData.entryBeam.group.visible = false;
          }
          const camEase = progress * progress * (3 - 2 * progress);
          this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, THREE.MathUtils.lerp(-4.8, 0, camEase), 4.8, dt);
          this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, THREE.MathUtils.lerp(6.0, 9.2, camEase), 4.8, dt);
          this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, THREE.MathUtils.lerp(-16.2, this.player.z + 13.8, camEase), 4.8, dt);
          this.camera.lookAt(0, THREE.MathUtils.lerp(2.2, 1.35, camEase), THREE.MathUtils.lerp(-27.2, this.player.z - 2.4, camEase));
          entryCamOverride = true;
        } else {
          // Initial Orbital Drop-Beam arrival into Central Plaza
          const landT = Math.min(1, progress / 0.58);
          const dropY = THREE.MathUtils.lerp(4.8, 0.03, landT * landT);
          if (this.playerMesh && this.player.y <= 0.05) {
            this.playerMesh.position.y = dropY;
          }
          if (!this.hubEntryLandSparked && landT >= 0.98) {
            this.hubEntryLandSparked = true;
            this.playerScaleTarget.set(1.2, 0.74, 1.2);
            this.heroCrouchBlend = 0.75;
            soundManager.playJump(false);
            this.spawnSparks(this.player.x, 0.4, this.player.z, 24, 0x00f0ff);
          }
          if (this.hubEntryTimer === 0 && this.hubData) {
            this.hubData.entryBeam.group.visible = false;
          }
        }
      }

      if (!entryCamOverride) {
        const camTargetX = this.player.x * 0.84;
        const camTargetY = 9.2 + (this.hubEntryTimer > 0 ? this.hubEntryTimer * 3.4 : 0);
        const camTargetZ = this.player.z + 13.8 + (this.hubEntryTimer > 0 ? this.hubEntryTimer * 4.6 : 0);
        this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, camTargetX, 4.5, dt);
        this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, camTargetY, 4.5, dt);
        this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, camTargetZ, 4.5, dt);
        this.camera.lookAt(this.player.x * 0.92, 1.35, this.player.z - 2.4);
      }

      this.justPressedKeys = {};
      this.justPressedVirtualActions = {};
      return;
    }

    if (this.state !== 'PLAYING' && this.state !== 'STORY_MODE') {
      if (this.state === 'TITLE' || (this.state === 'SHOP' && this.preShopState === 'TITLE')) {
        if (this.titleIntroTimer > 0) {
          this.titleIntroTimer = Math.max(0, this.titleIntroTimer - dt);
        }
        if (this.titleLobbyData) {
          for (const rot of this.titleLobbyData.rotators) {
            rot.obj.rotation[rot.axis] += rot.speed * dt;
          }
          for (const od of this.titleLobbyData.orbitDrones) {
            const ang = t * od.speed + od.phase;
            od.obj.position.set(
              this.titleLobbyData.pedestalX + Math.cos(ang) * od.radius,
              od.height + Math.sin(t * 2.2 + od.phase) * 0.32,
              this.titleLobbyData.pedestalZ + Math.sin(ang) * od.radius
            );
            od.obj.rotation.y = -ang;
            this.animateEnemySubParts(od.obj as THREE.Group, t, dt, od.phase);
          }
        }
        const px = this.titleLobbyData?.pedestalX ?? 2.8;
        const py = this.titleLobbyData?.pedestalY ?? 0.56;
        const pz = this.titleLobbyData?.pedestalZ ?? 0;

        const entryLift = this.titleIntroTimer > 0 ? Math.pow(this.titleIntroTimer / 2.6, 2) * 2.4 : 0;

        if (this.titleShowcaseKey === 'HERO' && this.playerMesh) {
          this.playerMesh.visible = true;
          this.playerMesh.position.set(px, py + entryLift, pz);
          this.playerMesh.rotation.y = -0.35 + Math.sin(t * 0.55) * 0.42;
        } else if (this.titleShowcaseMesh) {
          this.titleShowcaseMesh.rotation.y += dt * 0.68;
          this.animateEnemySubParts(this.titleShowcaseMesh, t, dt, 1);
        }

        const introLerp = this.titleIntroTimer / 2.6;
        const camGoalX = 0.35 + Math.sin(t * 0.25) * 0.45 - introLerp * 3.8;
        const camGoalY =
          (this.titleShowcaseKey.startsWith('BOSS') || this.titleShowcaseKey.startsWith('MINIBOSS') ? 3.4 : 2.65) +
          introLerp * 5.2;
        const camGoalZ =
          (this.titleShowcaseKey.startsWith('BOSS') || this.titleShowcaseKey.startsWith('MINIBOSS') ? 10.6 : 9.2) +
          introLerp * 6.0;
        this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, camGoalX, 3.6, dt);
        this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, camGoalY, 3.6, dt);
        this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, camGoalZ, 3.6, dt);
        this.camera.lookAt(1.35, py + 1.45, pz);
      }
      if (this.skylineMesh) {
        this.skylineMesh.position.x = Math.sin(t * 0.2) * 1.5;
      }
      if (this.playerMesh && this.playerMesh.visible) {
        this.heroWalkBlend = THREE.MathUtils.damp(this.heroWalkBlend, 0, 8, dt);
        this.heroCrouchBlend = THREE.MathUtils.damp(this.heroCrouchBlend, 0, 10, dt);
        this.animateCharacterRig(
          this.playerMesh.userData.rig as CharacterRig | undefined,
          {
            speedRatio: 0,
            grounded: true,
            isCrouching: false,
            crouchBlend: this.heroCrouchBlend,
            walkPhase: this.heroWalkPhase,
            walkBlend: this.heroWalkBlend,
            time: t,
            interactT: this.heroInteractTimer,
            interactMax: 0.72,
            recoilT: 0,
            recoilMax: this.heroRecoilMax,
            deployT: this.heroDeployTimer,
            deployMax: this.heroDeployMax,
            reloadT: 0,
            heat: 0,
            weaponType: this.player.currentWeapon,
            isHero: true,
          },
          dt
        );
      }
      return;
    }

    if (this.hitstopTimer > 0) {
      this.hitstopTimer -= dt;
      return;
    }

    if (this.slowMoTimer > 0) {
      this.slowMoTimer = Math.max(0, this.slowMoTimer - rawDt);
      dt = rawDt * 0.28;
    }
    if (this.player.apexActiveTimer > 0) {
      this.player.apexActiveTimer = Math.max(0, this.player.apexActiveTimer - rawDt);
    }
    if ((this.player.overdriveTimer || 0) > 0) {
      this.player.overdriveTimer = Math.max(0, (this.player.overdriveTimer || 0) - rawDt);
    }
    if ((this.player.magnetSurgeTimer || 0) > 0) {
      this.player.magnetSurgeTimer = Math.max(0, (this.player.magnetSurgeTimer || 0) - rawDt);
    }
    if ((this.player.invulnPrismTimer || 0) > 0) {
      this.player.invulnPrismTimer = Math.max(0, (this.player.invulnPrismTimer || 0) - rawDt);
    }

    this.missionElapsedSec += rawDt;
    if (this.killStreakTimer > 0) {
      this.killStreakTimer = Math.max(0, this.killStreakTimer - rawDt);
      if (this.killStreakTimer <= 0) {
        this.killStreakCount = 0;
        this.player.killStreak = 0;
      }
    }

    if (this.player.combatMode === 'BOSS_RUSH') {
      this.bossRushTimerSec += rawDt;
      if (this.bossRushSpawnDelay > 0) {
        this.bossRushSpawnDelay -= rawDt;
        if (this.bossRushSpawnDelay <= 0) {
          this.player.hp = Math.min(this.player.maxHp, this.player.hp + 35);
          this.player.shield = Math.min(this.player.maxShield, this.player.shield + 40);
          this.spawnBossRushStage(this.player.bossRushIndex + 1);
        }
      }
    } else if (this.player.combatMode === 'SURVIVAL') {
      if (this.survivalWaveClearDelay > 0) {
        this.survivalWaveClearDelay -= rawDt;
        if (this.survivalWaveClearDelay <= 0) {
          this.player.hp = Math.min(this.player.maxHp, this.player.hp + 25);
          this.player.shield = Math.min(this.player.maxShield, this.player.shield + 30);
          this.spawnSurvivalWave(this.player.survivalWave + 1);
        }
      }
    }

    // 0. Update Coin Combo Timer & Passive Suit Perks
    if (this.player.comboTimer > 0) {
      this.player.comboTimer -= dt;
      if (this.player.comboTimer <= 0) {
        this.player.coinCombo = 1;
      }
    }

    if (this.activeSuit.hpRegenRate && this.player.hp < this.player.maxHp) {
      this.player.hp = Math.min(this.player.maxHp, this.player.hp + this.activeSuit.hpRegenRate * dt);
    }

    const suitHasShieldRegen = [
      'software',
      'ciberseguridad',
      'ia',
      'fusion_orbital',
      'pm',
      'singularidad_apex',
      'casino_croupier',
      'casino_highroller',
      'casino_monarch',
      'cryo_sentinel',
      'cronos_valkyrie',
    ].includes(this.activeSuit.id);
    if ((suitHasShieldRegen || this.upgrades.shieldCore > 0) && this.player.shield < this.player.maxShield) {
      const regenPerSec = (suitHasShieldRegen ? 6.5 : 0) + this.upgrades.shieldCore * 1.5;
      this.player.shield = Math.min(this.player.maxShield, this.player.shield + regenPerSec * dt);
    }

    // 1. Moving 3D Platforms (X, Y, Z) & Player Carry
    this.platforms.forEach((p) => {
      if (p.data.isMoving) {
        let deltaX = 0;
        let deltaY = 0;
        let deltaZ = 0;

        if (p.data.moveRangeX && p.data.baseX !== undefined) {
          const newX = p.data.baseX + Math.sin(t * (p.data.moveSpeed || 1)) * p.data.moveRangeX;
          deltaX = newX - p.mesh.position.x;
          p.mesh.position.x = newX;
          p.data.x = newX;
        }
        if (p.data.moveRangeY && p.data.baseY !== undefined) {
          const newY = p.data.baseY + Math.sin(t * (p.data.moveSpeed || 1)) * p.data.moveRangeY;
          deltaY = newY - p.mesh.position.y;
          p.mesh.position.y = newY;
          p.data.y = newY;
        }
        if (p.data.moveRangeZ && p.data.baseZ !== undefined) {
          const newZ = p.data.baseZ + Math.sin(t * (p.data.moveSpeed || 1)) * p.data.moveRangeZ;
          deltaZ = newZ - p.mesh.position.z;
          p.mesh.position.z = newZ;
          p.data.z = newZ;
        }

        if (
          this.player.grounded &&
          Math.abs(this.player.y - (p.data.y + p.data.h / 2)) < 0.38 &&
          this.player.x >= p.data.x - p.data.w / 2 - 0.35 &&
          this.player.x <= p.data.x + p.data.w / 2 + 0.35 &&
          this.player.z >= p.data.z - p.data.d / 2 - 0.35 &&
          this.player.z <= p.data.z + p.data.d / 2 + 0.35
        ) {
          this.player.x += deltaX;
          this.player.y += deltaY;
          this.player.z += deltaZ;
        }
      }
    });

    // 2. Player 3D Movement, Crouching & Multi-Jump Physics
    let moveX = 0;
    let moveZ = 0;
    if (!this.isControlsModalOpen) {
      if (this.isActionDown('moveLeft')) moveX -= 1;
      if (this.isActionDown('moveRight')) moveX += 1;
      if (this.isActionDown('moveForward')) moveZ -= 1;
      if (this.isActionDown('moveBackward')) moveZ += 1;
      if (Math.abs(this.virtualMoveX) > 0.08) moveX += this.virtualMoveX;
      if (Math.abs(this.virtualMoveZ) > 0.08) moveZ += this.virtualMoveZ;
    }

    const crouchWanted = !this.isControlsModalOpen && this.isActionDown('crouch');
    this.player.isCrouching = crouchWanted;
    const dashMult = this.dashActiveTimer > 0 ? 2.35 : 1.0;
    const mutSpeedMult = this.activeMutator === 'HYPER_SPEED' ? 1.25 : 1.0;
    const speedFactor = (this.player.isCrouching ? 0.58 : 1.0) * dashMult * mutSpeedMult;

    const rawMoveLen = Math.hypot(moveX, moveZ);
    if (rawMoveLen > 0.05) {
      const mag = Math.min(1, rawMoveLen);
      const localNx = moveX / rawMoveLen;
      const localNz = moveZ / rawMoveLen;
      const cy = Math.cos(this.camYawOffset);
      const sy = Math.sin(this.camYawOffset);
      const nx = localNx * cy + localNz * sy;
      const nz = -localNx * sy + localNz * cy;
      const targetVx = nx * this.player.speed * speedFactor * mag;
      const targetVz = nz * this.player.speed * speedFactor * mag;
      this.player.vx = THREE.MathUtils.damp(this.player.vx, targetVx, 17, dt);
      this.player.vz = THREE.MathUtils.damp(this.player.vz, targetVz, 17, dt);
      this.player.facingX = nx;
      this.player.facingZ = nz;
      if (Math.abs(nx) > 0.15) {
        this.player.facing = nx > 0 ? 1 : -1;
      }
    } else if (this.dashActiveTimer > 0) {
      this.player.vx = THREE.MathUtils.damp(this.player.vx, this.player.facingX * this.player.speed * speedFactor, 18, dt);
      this.player.vz = THREE.MathUtils.damp(this.player.vz, this.player.facingZ * this.player.speed * speedFactor, 18, dt);
    } else {
      this.player.vx = THREE.MathUtils.damp(this.player.vx, 0, 14, dt);
      this.player.vz = THREE.MathUtils.damp(this.player.vz, 0, 14, dt);
    }

    // Jump / Double / Triple / Quad Jump
    const jumpPressed = !this.isControlsModalOpen && this.isActionJustPressed('jump');
    if (jumpPressed) {
      if (this.player.grounded) {
        this.player.vy = this.player.jumpPower;
        this.player.grounded = false;
        this.player.jumpsRemaining = this.player.maxJumps - 1;
        soundManager.playJump(false);
        this.playerScaleTarget.set(0.85, 1.25, 0.85);
      } else if (this.player.jumpsRemaining > 0) {
        const isBonusJump = this.player.maxJumps >= 3 && this.player.jumpsRemaining <= this.player.maxJumps - 2;
        this.player.vy = this.player.jumpPower * (isBonusJump ? 0.96 : 0.88);
        this.player.jumpsRemaining--;
        soundManager.playJump(true);
        this.spawnSparks(this.player.x, this.player.y + 0.2, this.player.z, isBonusJump ? 16 : 8, isBonusJump ? 0xfbbf24 : 0x00f0ff);
        this.playerScaleTarget.set(0.9, 1.2, 0.9);
      }
    }

    // Continuous 3D Shoot
    if (!this.isControlsModalOpen && this.isActionDown('shoot')) {
      this.fireWeapon();
    }
    if (this.player.shootCooldown > 0) {
      this.player.shootCooldown -= dt;
    }

    // Apply Gravity (with Lunar Gravity Mutator support) & 3D Integration
    const mutGravMult = this.activeMutator === 'LUNAR_GRAVITY' ? 0.65 : 1.0;
    this.player.vy -= 26.0 * mutGravMult * dt;
    this.player.x += this.player.vx * dt;
    this.player.y += this.player.vy * dt;
    this.player.z += this.player.vz * dt;

    // 360° Arena Perimeter Bounds Clamp (eliminates cheap edge falls)
    if (this.arenaPerimeterMesh && this.currentLevelConfig) {
      const halfW = (this.currentLevelConfig.arenaWidth || 42) / 2 - 0.85;
      const halfD = (this.currentLevelConfig.arenaDepth || 26) / 2 - 0.85;
      if (this.player.x < -halfW) {
        this.player.x = -halfW;
        this.player.vx = 0;
      } else if (this.player.x > halfW) {
        this.player.x = halfW;
        this.player.vx = 0;
      }
      if (this.player.z < -halfD) {
        this.player.z = -halfD;
        this.player.vz = 0;
      } else if (this.player.z > halfD) {
        this.player.z = halfD;
        this.player.vz = 0;
      }
    }

    // 3D Platform Collisions (X, Y, Z AABB)
    const halfFoot = 0.38;
    let onGround = false;

    for (const p of this.platforms) {
      const top = p.data.y + p.data.h / 2;
      const left = p.data.x - p.data.w / 2;
      const right = p.data.x + p.data.w / 2;
      const front = p.data.z + p.data.d / 2;
      const back = p.data.z - p.data.d / 2;

      if (
        this.player.x + halfFoot > left &&
        this.player.x - halfFoot < right &&
        this.player.z + halfFoot > back &&
        this.player.z - halfFoot < front
      ) {
        if (this.player.vy <= 0 && this.player.y >= top - 0.42 && this.player.y <= top + 0.65) {
          this.player.y = top;
          this.player.vy = 0;
          onGround = true;
          this.player.jumpsRemaining = this.player.maxJumps;
          if (!p.data.isMoving) {
            this.lastSafeX = this.player.x;
            this.lastSafeY = top + 0.15;
            this.lastSafeZ = this.player.z;
          }
        }
      }
    }

    // 3D Tactical Cover Barricade Collisions (Walkable Roof + Solid Sides)
    const playerHeight = this.player.isCrouching ? 1.12 : 2.15;
    for (const cb of this.coverBlocks) {
      const cLeft = cb.x - cb.w / 2;
      const cRight = cb.x + cb.w / 2;
      const cBack = cb.z - cb.d / 2;
      const cFront = cb.z + cb.d / 2;
      const cTop = cb.y + cb.h;

      const overX = this.player.x + halfFoot > cLeft && this.player.x - halfFoot < cRight;
      const overZ = this.player.z + halfFoot > cBack && this.player.z - halfFoot < cFront;

      if (overX && overZ) {
        if (this.player.vy <= 0 && this.player.y >= cTop - 0.35 && this.player.y <= cTop + 0.5) {
          this.player.y = cTop;
          this.player.vy = 0;
          onGround = true;
          this.player.jumpsRemaining = this.player.maxJumps;
        } else if (this.player.y < cTop - 0.25 && this.player.y + playerHeight > cb.y) {
          const penLeft = this.player.x + halfFoot - cLeft;
          const penRight = cRight - (this.player.x - halfFoot);
          const penBack = this.player.z + halfFoot - cBack;
          const penFront = cFront - (this.player.z - halfFoot);
          const minPen = Math.min(penLeft, penRight, penBack, penFront);
          if (minPen === penLeft) this.player.x = cLeft - halfFoot;
          else if (minPen === penRight) this.player.x = cRight + halfFoot;
          else if (minPen === penBack) this.player.z = cBack - halfFoot;
          else this.player.z = cFront + halfFoot;
        }
      }
    }

    // Explosive Barrel Push-Out
    for (const barrel of this.barrels) {
      if (barrel.exploded) continue;
      if (this.player.y < barrel.y + 1.15 && this.player.y + playerHeight > barrel.y) {
        const dx = this.player.x - barrel.x;
        const dz = this.player.z - barrel.z;
        const d = Math.hypot(dx, dz);
        if (d < 0.78 && d > 0.001) {
          const push = 0.78 / d;
          this.player.x = barrel.x + dx * push;
          this.player.z = barrel.z + dz * push;
        }
      }
    }

    const wasAirborneCombat = !this.player.grounded;
    this.player.grounded = onGround;
    if (wasAirborneCombat && onGround) {
      this.playerScaleTarget.set(1.16, 0.82, 1.16);
    }

    // Anti-Gravity Jump Pads
    for (const jp of this.jumpPads) {
      if (jp.mesh?.userData?.chevron) {
        jp.mesh.userData.chevron.rotation.y += dt * 3.5;
        jp.mesh.userData.chevron.position.y = 0.68 + Math.sin(t * 4.5) * 0.14;
      }
      if (this.jumpPadCooldown <= 0) {
        const distXZ = Math.hypot(this.player.x - jp.x, this.player.z - jp.z);
        if (distXZ < 1.1 && Math.abs(this.player.y - jp.y) < 0.85) {
          this.player.vy = jp.boostY || 15.5;
          this.player.grounded = false;
          this.player.jumpsRemaining = Math.max(1, this.player.maxJumps - 1);
          this.jumpPadCooldown = 0.35;
          soundManager.playJump(true);
          this.spawnSparks(jp.x, jp.y + 0.4, jp.z, 14, 0x00f0ff);
          this.playerScaleTarget.set(0.82, 1.3, 0.82);
        }
      }
    }

    // Overhead Security Laser Gates (CROUCH CHECK!)
    const updatedHeight = this.player.isCrouching ? 1.12 : 2.15;
    const playerBottom = this.player.y;
    const playerTop = this.player.y + updatedHeight;

    for (const gateObj of this.laserGates) {
      const g = gateObj.data;
      const beams = gateObj.mesh.userData.beams as THREE.Mesh[] | undefined;
      if (beams) {
        const pulse = 0.85 + Math.sin(t * 8 + (g.pulsePhase || 0)) * 0.15;
        beams.forEach((b) => b.scale.set(pulse, 1, pulse));
      }

      const isZ = g.orientation === 'Z';
      const halfX = isZ ? g.w / 2 : 0.42;
      const halfZ = isZ ? 0.42 : g.d / 2;

      if (
        Math.abs(this.player.x - g.x) < halfX + 0.25 &&
        Math.abs(this.player.z - g.z) < halfZ + 0.25
      ) {
        const beamBottom = g.y + g.clearanceY;
        const beamTop = g.y + g.clearanceY + 0.95;
        if (playerTop > beamBottom && playerBottom < beamTop) {
          const wasInvincible = this.player.invincibleTimer > 0;
          this.takeDamage(18 + this.currentSector * 0.5, 'Barrera Láser — ¡Agáchate para cruzar!');
          if (!wasInvincible) {
            this.spawnSparks(this.player.x, g.y + g.clearanceY + 0.2, this.player.z, 12, 0xff0055);
          }
          if (isZ) {
            const pushZ = this.player.z >= g.z ? 1 : -1;
            this.player.z = g.z + pushZ * (halfZ + 0.42);
          } else {
            const pushX = this.player.x >= g.x ? 1 : -1;
            this.player.x = g.x + pushX * (halfX + 0.42);
          }
        }
      }
    }

    // Fall into abyss -> Respawn safely near last stable platform
    if (this.player.y < -12) {
      this.takeDamage(35, 'Caída al abismo cibernético');
      this.player.x = this.lastSafeX;
      this.player.y = this.lastSafeY + 1.0;
      this.player.z = this.lastSafeZ;
      this.player.vx = 0;
      this.player.vy = 0;
      this.player.vz = 0;
    }

    // Invincibility flicker
    if (this.player.invincibleTimer > 0) {
      this.player.invincibleTimer -= dt;
      if (this.playerMesh) {
        this.playerMesh.visible = Math.floor(t * 18) % 2 === 0;
      }
    } else if (this.playerMesh) {
      this.playerMesh.visible = true;
    }

    this.heroCrouchBlend = THREE.MathUtils.damp(this.heroCrouchBlend, this.player.isCrouching ? 1 : 0, 18, dt);

    // Update Player Mesh transform & crisp articulated 3D walking/crouch/recoil/reload/deploy animation
    if (this.playerMesh) {
      this.playerMesh.position.set(this.player.x, this.player.y, this.player.z);
      const targetRotY = Math.atan2(this.player.facingX, this.player.facingZ);
      const rotDiff = this.shortestAngleDiff(this.playerMesh.rotation.y, targetRotY);
      this.playerMesh.rotation.y = this.dampAngle(this.playerMesh.rotation.y, targetRotY, 22, dt);
      const cleanTurn = Math.abs(rotDiff) > 2.15 ? 0 : THREE.MathUtils.clamp(rotDiff / 1.1, -1, 1);
      this.heroTurnRate = THREE.MathUtils.damp(this.heroTurnRate, cleanTurn, 16, dt);
      this.playerMesh.rotation.z = 0;

      const speedAbs = Math.hypot(this.player.vx, this.player.vz);
      const isWalking = this.player.grounded && speedAbs > 0.45;
      this.heroWalkBlend = THREE.MathUtils.damp(this.heroWalkBlend, isWalking ? 1 : 0, 18, dt);
      if (isWalking) {
        this.heroWalkPhase += dt * (6.0 + speedAbs * (this.player.isCrouching ? 0.55 : 0.9));
      }

      this.playerScaleTarget.lerp(_tempVec3One, 1 - Math.exp(-12 * dt));
      this.playerMesh.scale.copy(this.playerScaleTarget);

      this.animateCharacterRig(
        this.playerMesh.userData.rig as CharacterRig | undefined,
        {
          speedRatio: Math.min(1, speedAbs / Math.max(1, this.player.speed)),
          grounded: this.player.grounded,
          isCrouching: this.player.isCrouching,
          crouchBlend: this.heroCrouchBlend,
          walkPhase: this.heroWalkPhase,
          walkBlend: this.heroWalkBlend,
          time: t,
          interactT: this.heroInteractTimer,
          interactMax: 0.72,
          recoilT: this.heroRecoilTimer,
          recoilMax: this.heroRecoilMax,
          deployT: this.heroDeployTimer,
          deployMax: this.heroDeployMax,
          reloadT: this.heroReloadTimer,
          reloadMax: this.heroReloadMax,
          heat: this.weaponHeatLevel,
          turnRate: this.heroTurnRate,
          aimPitch: this.heroAimPitch,
          aimBlend: this.heroAimBlend,
          weaponType: this.player.currentWeapon,
          isHero: true,
        },
        dt
      );
    }

    // 3. Realistic 3D Projectiles Update (Ballistics, Cover Blocking, Barrels, Enemies)
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];

      if (p.gravity) {
        p.vy -= p.gravity * dt;
      }

      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      p.life -= dt;
      p.mesh.position.set(p.x, p.y, p.z);

      let removeProjectile = p.life <= 0;

      // Check Cover Block Interception (blocks enemy bullets & low crouched bullets)
      if (!removeProjectile && !p.penetrating) {
        for (const cb of this.coverBlocks) {
          if (
            p.x > cb.x - cb.w / 2 &&
            p.x < cb.x + cb.w / 2 &&
            p.z > cb.z - cb.d / 2 &&
            p.z < cb.z + cb.d / 2 &&
            p.y >= cb.y &&
            p.y <= cb.y + cb.h
          ) {
            this.spawnSparks(p.x, p.y, p.z, 5, p.isEnemy ? 0xff0055 : 0x38bdf8);
            removeProjectile = true;
            break;
          }
        }
      }

      if (!removeProjectile && !p.isEnemy) {
        // Check Explosive Barrel Hits
        for (const barrel of this.barrels) {
          if (barrel.exploded) continue;
          const bDist = Math.hypot(barrel.x - p.x, barrel.y + 0.6 - p.y, barrel.z - p.z);
          if (bDist < 0.95) {
            this.detonateBarrel(barrel);
            if (!p.penetrating) {
              removeProjectile = true;
            }
            break;
          }
        }

        // Check Breakable Tactical Supply Crates (Shoot to shatter!)
        if (!removeProjectile) {
          for (const crate of this.supplyCrates) {
            if (crate.broken) continue;
            const cDist = Math.hypot(crate.x - p.x, crate.y + 0.55 - p.y, crate.z - p.z);
            if (cDist < 1.15) {
              crate.hp -= p.damage;
              soundManager.playEnemyHit();
              this.spawnSparks(p.x, p.y, p.z, 6, 0xfacc15);
              if (crate.hp <= 0) {
                this.breakSupplyCrate(crate);
              }
              if (!p.penetrating) {
                removeProjectile = true;
                break;
              }
            }
          }
        }

        // Check Tactical Arena Objective Nodes (Shoot to Sabotage!)
        if (!removeProjectile) {
          for (const node of this.arenaNodes) {
            if (node.completed || node.kind !== 'NODE') continue;
            const nDist = Math.hypot(node.x - p.x, node.y + 1.15 - p.y, node.z - p.z);
            if (nDist < 1.35) {
              node.hp -= p.damage;
              this.spawnFloatingDamage(node.x, node.y + 1.9, node.z, p.damage, false);
              this.spawnSparks(p.x, p.y, p.z, 8, 0x00f0ff);
              soundManager.playEnemyHit();
              if (node.hp <= 0) {
                this.completeArenaNode(node);
              }
              if (!p.penetrating) {
                removeProjectile = true;
                break;
              }
            }
          }
        }

        // Check 3D Enemy Hits (with Critical Strikes, Floating 3D Damage & Apex Charge)
        if (!removeProjectile) {
          for (const enemy of this.enemies) {
            if (enemy.isDead) continue;
            const hitRadius = enemy.type === 'BOSS' ? 2.6 : enemy.type === 'MINIBOSS' ? 2.0 : 1.25;
            const hitCenterY = enemy.y + (enemy.type === 'BOSS' ? 2.0 : enemy.type === 'MINIBOSS' ? 1.5 : 0.85);
            const dist = Math.hypot(enemy.x - p.x, hitCenterY - p.y, enemy.z - p.z);
            if (dist < hitRadius) {
              const critChance =
                (this.player.overdriveTimer || 0) > 0
                  ? 1.0
                  : 0.14 + this.upgrades.luckMagnet * 0.02 + (this.player.apexActiveTimer > 0 ? 0.35 : 0);
              const isCrit = Math.random() < critChance;
              const finalDamage = isCrit ? Math.round(p.damage * 1.85) : p.damage;
              this.applyDamageToEnemy(enemy, finalDamage, {
                kind: p.isExplosive ? 'EXPLOSIVE' : 'PLASMA',
                isCrit,
                x: p.x,
                y: p.y + 0.45,
                z: p.z,
              });
              this.player.apexCharge = Math.min(100, this.player.apexCharge + (isCrit ? 4 : 2));
              if (isCrit) {
                soundManager.playCritHit();
              } else {
                soundManager.playEnemyHit();
              }
              this.spawnSparks(p.x, p.y, p.z, isCrit ? 14 : 8, isCrit ? 0xfacc15 : 0xffaa00);

              // Elemental Weapon Special Effects
              if (!enemy.isDead && p.weaponType === 'CRYO_SHARD') {
                enemy.slowTimer = Math.max(enemy.slowTimer || 0, 2.6);
                this.spawnSparks(enemy.x, enemy.y + 0.9, enemy.z, 10, 0x38bdf8);
              } else if (!enemy.isDead && p.weaponType === 'SOLAR_FLARE') {
                enemy.burnTimer = 3.0;
                enemy.burnDps = 18;
                this.spawnSparks(enemy.x, enemy.y + 0.9, enemy.z, 10, 0xf97316);
              } else if (p.weaponType === 'CHAIN_VOLT') {
                let chained = 0;
                for (const other of this.enemies) {
                  if (chained >= 2) break;
                  if (!other.isDead && other !== enemy && Math.hypot(other.x - enemy.x, other.z - enemy.z) < 5.8) {
                    const arcDmg = Math.round(finalDamage * 0.65);
                    this.applyDamageToEnemy(other, arcDmg, { kind: 'PLASMA', isCrit: false, x: other.x, y: other.y + 1.15, z: other.z });
                    this.spawnSparks(other.x, other.y + 0.9, other.z, 10, 0x38bdf8);
                    this.spawnExpandingRing(other.x, other.y + 0.25, other.z, 0x38bdf8, 0.3, 8, 0.24);
                    chained++;
                  }
                }
              } else if (p.weaponType === 'GRAV_PULSE') {
                this.spawnExpandingRing(p.x, Math.max(0.2, p.y - 0.5), p.z, 0xa855f7, 0.4, 15, 0.35);
                this.enemies.forEach((other) => {
                  if (!other.isDead) {
                    const dxP = p.x - other.x;
                    const dzP = p.z - other.z;
                    const dP = Math.hypot(dxP, dzP);
                    if (dP < 5.8 && dP > 0.25) {
                      other.x += (dxP / dP) * Math.min(2.4, dP * 0.55);
                      other.z += (dzP / dP) * Math.min(2.4, dP * 0.55);
                      if (other !== enemy) {
                        const gravDmg = Math.round(p.damage * 0.45);
                        this.applyDamageToEnemy(other, gravDmg, { kind: 'PLASMA', isCrit: false, x: other.x, y: other.y + 1.0, z: other.z });
                      }
                    }
                  }
                });
              }

              if (p.isExplosive) {
                this.spawnSparks(p.x, p.y, p.z, 16, 0xca8a04);
                this.cameraShake = 0.15;
                this.enemies.forEach((other) => {
                  if (!other.isDead && other !== enemy && Math.hypot(other.x - p.x, other.y - p.y, other.z - p.z) < 3.4) {
                    this.applyDamageToEnemy(other, 45, { kind: 'EXPLOSIVE', isCrit: false, x: other.x, y: other.y + 1.1, z: other.z });
                  }
                });
              }

              if (!p.penetrating) {
                removeProjectile = true;
                break;
              }
            }
          }
        }
      } else if (!removeProjectile && p.isEnemy) {
        // 3D Enemy Projectile vs Dash Parry or Standing/Crouched Cylinder Hitbox
        const horizDist = Math.hypot(this.player.x - p.x, this.player.z - p.z);
        const pTop = this.player.y + (this.player.isCrouching ? 1.12 : 2.15);
        if (this.dashActiveTimer > 0 && horizDist < 1.58 && p.y >= this.player.y - 0.2 && p.y <= pTop + 0.35) {
          this.player.dashCooldown *= 0.5;
          this.player.apexCharge = Math.min(100, this.player.apexCharge + 12);
          this.parriesCount += 1;
          this.player.parriesCount = this.parriesCount;
          this.incrementContractProgress('PARRY_ACE', 1);
          soundManager.playParry();
          this.spawnSparks(p.x, p.y, p.z, 18, 0x38bdf8);
          this.spawnExpandingRing(this.player.x, this.player.y + 0.3, this.player.z, 0x38bdf8, 0.35, 10, 0.25);
          this.spawnFloatingText(this.player.x, this.player.y + 2.2, this.player.z, '¡PARRY!');
          this.callbacks.onMessage('⚡ ¡PARRY DE DASH! +12% Apex & -50% Cooldown', 'success');
          removeProjectile = true;
        } else if (horizDist < 0.72 && p.y >= this.player.y - 0.1 && p.y <= pTop) {
          this.takeDamage(p.damage, 'Proyectil enemigo');
          removeProjectile = true;
        }
      }

      if (removeProjectile) {
        this.scene.remove(p.mesh);
        this.projectiles.splice(i, 1);
      }
    }

    // 4. Ejected Brass Shell Casings Update (3D Physics & Bounce Sound)
    for (let i = this.shellCasings.length - 1; i >= 0; i--) {
      const sc = this.shellCasings[i];
      sc.vy -= 24 * dt;
      sc.x += sc.vx * dt;
      sc.y += sc.vy * dt;
      sc.z += sc.vz * dt;
      sc.rotX += sc.vRotX * dt;
      sc.rotY += sc.vRotY * dt;
      sc.life -= dt;

      for (const p of this.platforms) {
        const top = p.data.y + p.data.h / 2;
        if (
          sc.x > p.data.x - p.data.w / 2 &&
          sc.x < p.data.x + p.data.w / 2 &&
          sc.z > p.data.z - p.data.d / 2 &&
          sc.z < p.data.z + p.data.d / 2
        ) {
          if (sc.y <= top + 0.1 && sc.y >= top - 0.3 && sc.vy < 0) {
            sc.y = top + 0.1;
            sc.vy = -sc.vy * 0.42;
            sc.vx *= 0.7;
            sc.vz *= 0.7;
            if (Math.abs(sc.vy) > 1.2) {
              soundManager.playCasingClink();
            }
          }
        }
      }

      sc.mesh.position.set(sc.x, sc.y, sc.z);
      sc.mesh.rotation.set(sc.rotX, sc.rotY, sc.rotZ);

      if (sc.life <= 0) {
        this.scene.remove(sc.mesh);
        this.shellCasings.splice(i, 1);
      }
    }

    // 5. 3D Bombs Update
    for (let i = this.bombs.length - 1; i >= 0; i--) {
      const b = this.bombs[i];
      b.vy -= 22 * dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.z += b.vz * dt;
      b.mesh.rotation.x += dt * 6;
      b.mesh.rotation.y += dt * 8;
      b.timer -= dt;

      for (const p of this.platforms) {
        const top = p.data.y + p.data.h / 2;
        if (
          b.x > p.data.x - p.data.w / 2 &&
          b.x < p.data.x + p.data.w / 2 &&
          b.z > p.data.z - p.data.d / 2 &&
          b.z < p.data.z + p.data.d / 2
        ) {
          if (b.y < top + 0.25 && b.y > top - 0.4) {
            b.y = top + 0.25;
            b.vy = -b.vy * 0.55;
            b.vx *= 0.8;
            b.vz *= 0.8;
          }
        }
      }

      b.mesh.position.set(b.x, b.y, b.z);

      if (b.timer <= 0) {
        this.explodeBomb(b);
        this.bombs.splice(i, 1);
      }
    }

    // 6. 3D Enemies Update & Multi-Phase Telegraphed Boss AI
    const arenaHalfW = ((this.currentLevelConfig?.arenaWidth) || 42) / 2 - 1.4;
    const arenaHalfD = ((this.currentLevelConfig?.arenaDepth) || 26) / 2 - 1.4;

    this.enemies.forEach((enemy) => {
      if (enemy.isDead) return;

      if ((enemy.burnTimer || 0) > 0) {
        enemy.burnTimer = Math.max(0, (enemy.burnTimer || 0) - dt);
        this.applyDamageToEnemy(enemy, (enemy.burnDps || 18) * dt, { kind: 'DOT', silentText: true });
        if (Math.random() < 0.25) {
          this.spawnSparks(enemy.x, enemy.y + 0.9, enemy.z, 2, 0xf97316);
        }
        if (enemy.isDead) return;
      }
      if ((enemy.slowTimer || 0) > 0) {
        enemy.slowTimer = Math.max(0, (enemy.slowTimer || 0) - dt);
      }
      const slowMult = (enemy.slowTimer || 0) > 0 ? 0.45 : 1.0;

      const isBossLike = enemy.type === 'BOSS' || enemy.type === 'MINIBOSS';
      const dxToPlayer = this.player.x - enemy.x;
      const dzToPlayer = this.player.z - enemy.z;
      const horizToPlayer = Math.hypot(dxToPlayer, dzToPlayer) || 1;
      const renderY = enemy.type === 'DRONE' ? enemy.y + Math.sin(t * 3.5 + enemy.id) * 0.55 : enemy.y;
      const dist3D = Math.hypot(dxToPlayer, this.player.y - renderY, dzToPlayer);
      const fxEntry = this.getEnemyFx(enemy);

      if (fxEntry.flash > 0) {
        fxEntry.flash = Math.max(0, fxEntry.flash - dt);
        if (fxEntry.flash <= 0) {
          this.setEnemyEmissiveBoost(enemy.meshGroup, false);
        }
      }

      if (!isBossLike) {
        // Standard Sentry Patrol
        enemy.x += enemy.vx * slowMult * dt;
        if (enemy.x > enemy.patrolMaxX) {
          enemy.x = enemy.patrolMaxX;
          enemy.vx = -Math.abs(enemy.vx);
        } else if (enemy.x < enemy.patrolMinX) {
          enemy.x = enemy.patrolMinX;
          enemy.vx = Math.abs(enemy.vx);
        }
        enemy.z += enemy.vz * slowMult * dt;
        if (enemy.z > enemy.patrolMaxZ) {
          enemy.z = enemy.patrolMaxZ;
          enemy.vz = -Math.abs(enemy.vz);
        } else if (enemy.z < enemy.patrolMinZ) {
          enemy.z = enemy.patrolMinZ;
          enemy.vz = Math.abs(enemy.vz);
        }

        enemy.meshGroup.position.set(enemy.x, renderY, enemy.z);
        this.animateEnemySubParts(enemy.meshGroup, t, dt, enemy.id);
        enemy.meshGroup.rotation.y = this.dampAngle(enemy.meshGroup.rotation.y, Math.atan2(dxToPlayer, dzToPlayer), 12, dt);

        enemy.shootCooldown -= dt;
        if (enemy.type === 'SKULL') {
          if (dist3D < 17 && enemy.shootCooldown <= 0) {
            enemy.shootCooldown = Math.random() * 1.4 + 1.65;
            this.spawnEnemyLaser3D(enemy.x, renderY + 1.0, enemy.z, this.player.x, this.player.y + 1.52, this.player.z, Math.round(enemy.damage * 0.85), 13.5);
          }
        } else if (enemy.type === 'DRONE') {
          if (dist3D < 15 && enemy.shootCooldown <= 0) {
            enemy.shootCooldown = 2.05;
            this.spawnEnemyLaser3D(enemy.x, renderY + 0.65, enemy.z, this.player.x, this.player.y + 1.45, this.player.z, Math.round(enemy.damage * 0.82), 14.2);
          }
        }
      } else {
        // MULTI-PHASE TACTICAL BOSS & MINI-BOSS ENGINE
        const phase = enemy.bossPhase || 1;
        const speedBoost = phase === 3 ? 1.32 : phase === 2 ? 1.15 : 1.0;

        if (enemy.attackState === 'STAGGERED') {
          enemy.attackTimer = Math.max(0, (enemy.attackTimer || 0) - dt);
          enemy.meshGroup.position.set(enemy.x + Math.sin(t * 44) * 0.05, renderY, enemy.z);
          if (Math.random() < 0.25) {
            this.spawnSparks(enemy.x, renderY + 1.6, enemy.z, 2, 0xfacc15);
          }
          if (enemy.attackTimer <= 0) {
            enemy.attackState = 'IDLE';
            enemy.patternCd = 1.6;
          }
        } else if (enemy.attackState === 'TELEGRAPH') {
          enemy.attackTimer = Math.max(0, (enemy.attackTimer || 0) - dt);
          const lockYaw =
            enemy.activePattern === 'CHARGE' && enemy.chargeDirX !== undefined && enemy.chargeDirZ !== undefined
              ? Math.atan2(enemy.chargeDirX, enemy.chargeDirZ)
              : Math.atan2(dxToPlayer, dzToPlayer);
          enemy.meshGroup.rotation.y = this.dampAngle(enemy.meshGroup.rotation.y, lockYaw, 10, dt);
          enemy.meshGroup.position.set(enemy.x, renderY + Math.abs(Math.sin(t * 16)) * 0.14, enemy.z);
          this.animateEnemySubParts(enemy.meshGroup, t, dt * 1.8, enemy.id);

          if (enemy.attackTimer <= 0) {
            const pat = enemy.activePattern || 'SHOCK_WAVE';
            this.clearBossChargeLane(enemy.id);
            if (pat === 'CHARGE') {
              enemy.attackState = 'EXECUTING';
              enemy.attackTimer = 0.56;
              soundManager.playHoverbikeTurbo();
              this.spawnSparks(enemy.x, renderY + 0.9, enemy.z, 22, 0xf43f5e);
            } else if (pat === 'MORTAR') {
              soundManager.playBossShockwaveWarn();
              for (let m = 0; m < 3; m++) {
                const lead = 0.28 * (m + 1);
                const mx = THREE.MathUtils.clamp(this.player.x + this.player.vx * lead + (m - 1) * 2.1, -arenaHalfW, arenaHalfW);
                const mz = THREE.MathUtils.clamp(this.player.z + this.player.vz * lead + (m % 2 === 0 ? 1.1 : -1.1), -arenaHalfD, arenaHalfD);
                this.spawnTelegraphedShockwave(mx, 0.12, mz, 3.3, 1.05 + m * 0.16, Math.round(enemy.damage * 0.95), 0xf97316);
              }
              enemy.attackState = 'IDLE';
              enemy.patternCd = phase >= 3 ? 2.4 : 3.2;
            } else if (pat === 'SPIRAL') {
              soundManager.playBossShockwaveBlast();
              const baseYaw = Math.atan2(dxToPlayer, dzToPlayer);
              [-0.52, -0.26, 0, 0.26, 0.52].forEach((angOff) => {
                const ang = baseYaw + angOff;
                const tx = enemy.x + Math.sin(ang) * 14;
                const tz = enemy.z + Math.cos(ang) * 14;
                this.spawnEnemyLaser3D(enemy.x, renderY + 1.85, enemy.z, tx, this.player.y + 1.25, tz, Math.round(enemy.damage * 0.78), 14.8);
              });
              enemy.attackState = 'IDLE';
              enemy.patternCd = phase >= 3 ? 2.2 : 3.0;
            } else if (pat === 'SUMMON') {
              const aliveDrones = this.enemies.filter((e) => !e.isDead && e.type === 'DRONE').length;
              const toSpawn = Math.max(0, Math.min(2, 3 - aliveDrones));
              for (let s = 0; s < toSpawn; s++) {
                const sx = THREE.MathUtils.clamp(enemy.x + (s === 0 ? -3.2 : 3.2), -arenaHalfW, arenaHalfW);
                const sz = THREE.MathUtils.clamp(enemy.z + (s === 0 ? 2.2 : -2.2), -arenaHalfD, arenaHalfD);
                const dGroup = createCyberDroneMesh();
                dGroup.position.set(sx, 2.35, sz);
                this.scene.add(dGroup);
                const dHp = Math.round(65 + this.currentSector * 18);
                this.enemies.push({
                  id: Date.now() + Math.floor(Math.random() * 1000) + s,
                  type: 'DRONE',
                  name: 'Dron Escolta Apex',
                  x: sx,
                  y: 2.35,
                  z: sz,
                  hp: dHp,
                  maxHp: dHp,
                  vx: s === 0 ? 3.2 : -3.2,
                  vy: 0,
                  vz: 2.1,
                  patrolMinX: -arenaHalfW,
                  patrolMaxX: arenaHalfW,
                  patrolMinZ: -arenaHalfD,
                  patrolMaxZ: arenaHalfD,
                  shootCooldown: 1.2,
                  meshGroup: dGroup,
                  damage: Math.round(enemy.damage * 0.55),
                  points: 120,
                });
                this.spawnSparks(sx, 2.35, sz, 14, 0x38bdf8);
              }
              enemy.attackState = 'IDLE';
              enemy.patternCd = 3.8;
            } else {
              this.spawnTelegraphedShockwave(
                enemy.x,
                renderY + 0.14,
                enemy.z,
                phase >= 3 ? 10.6 : 8.8,
                1.1,
                Math.round(enemy.damage * 1.15),
                phase >= 3 ? 0xf43f5e : 0xf97316
              );
              enemy.attackState = 'IDLE';
              enemy.patternCd = phase >= 3 ? 2.6 : 3.5;
            }
          }
        } else if (enemy.attackState === 'EXECUTING' && enemy.activePattern === 'CHARGE') {
          enemy.attackTimer = Math.max(0, (enemy.attackTimer || 0) - dt);
          const lungeSpeed = (phase >= 3 ? 25.0 : 21.5) * slowMult;
          enemy.x = THREE.MathUtils.clamp(enemy.x + (enemy.chargeDirX || 0) * lungeSpeed * dt, -arenaHalfW, arenaHalfW);
          enemy.z = THREE.MathUtils.clamp(enemy.z + (enemy.chargeDirZ || 0) * lungeSpeed * dt, -arenaHalfD, arenaHalfD);
          enemy.meshGroup.position.set(enemy.x, renderY, enemy.z);
          this.animateEnemySubParts(enemy.meshGroup, t, dt * 2.2, enemy.id);
          if (Math.random() < 0.6) {
            this.spawnSparks(enemy.x, renderY + 0.5, enemy.z, 4, 0xf43f5e);
          }
          if (Math.hypot(this.player.x - enemy.x, this.player.z - enemy.z) < (enemy.type === 'BOSS' ? 2.75 : 2.15) && this.player.y - renderY < 2.2) {
            this.takeDamage(enemy.damage * 1.35, 'Embestida de Jefe Cyber');
          }
          if (enemy.attackTimer <= 0) {
            this.spawnExpandingRing(enemy.x, renderY + 0.25, enemy.z, 0xf43f5e, 0.5, 14, 0.34);
            enemy.attackState = 'IDLE';
            enemy.patternCd = phase >= 3 ? 2.1 : 3.0;
          }
        } else {
          // Smooth Tactical Orbit / Pursuit within Arena Bounds
          const desiredDist = enemy.type === 'BOSS' ? 10.2 : 8.4;
          const dirX = dxToPlayer / horizToPlayer;
          const dirZ = dzToPlayer / horizToPlayer;
          const strafeSign = Math.sin(t * 0.75 + enemy.id) >= 0 ? 1 : -1;
          const perpX = -dirZ * strafeSign;
          const perpZ = dirX * strafeSign;
          const radialPush = horizToPlayer > desiredDist + 1.5 ? 1 : horizToPlayer < desiredDist - 1.8 ? -0.65 : 0;
          const moveSpeed = (enemy.type === 'BOSS' ? 3.8 : 4.2) * speedBoost * slowMult;
          const targetVx = (dirX * radialPush + perpX * 0.85) * moveSpeed;
          const targetVz = (dirZ * radialPush + perpZ * 0.85) * moveSpeed;
          enemy.vx = THREE.MathUtils.damp(enemy.vx, targetVx, 4.5, dt);
          enemy.vz = THREE.MathUtils.damp(enemy.vz, targetVz, 4.5, dt);
          enemy.x = THREE.MathUtils.clamp(enemy.x + enemy.vx * dt, -arenaHalfW, arenaHalfW);
          enemy.z = THREE.MathUtils.clamp(enemy.z + enemy.vz * dt, -arenaHalfD, arenaHalfD);

          enemy.meshGroup.position.set(enemy.x, renderY, enemy.z);
          this.animateEnemySubParts(enemy.meshGroup, t, dt, enemy.id);
          enemy.meshGroup.rotation.y = this.dampAngle(enemy.meshGroup.rotation.y, Math.atan2(dxToPlayer, dzToPlayer), 8.5, dt);

          // Standard Primary Salvos
          enemy.shootCooldown -= dt;
          if (enemy.shootCooldown <= 0) {
            const cadenceMult = phase === 3 ? 0.72 : phase === 2 ? 0.86 : 1.0;
            enemy.shootCooldown = Math.max(0.68, (1.42 - this.currentSector * 0.012) * cadenceMult);
            this.spawnEnemyLaser3D(enemy.x, renderY + 2.4, enemy.z, this.player.x, this.player.y + 1.54, this.player.z, Math.round(enemy.damage * 0.78), 15.2);
            if (enemy.type === 'BOSS' || phase >= 2) {
              this.spawnEnemyLaser3D(enemy.x, renderY + 1.45, enemy.z, this.player.x, this.player.y + 0.86, this.player.z, Math.round(enemy.damage * 0.65), 14.4);
            }
          }

          // Choose Next Telegraphed Special Pattern
          enemy.patternCd = (enemy.patternCd ?? 2.4) - dt;
          if ((enemy.patternCd || 0) <= 0) {
            const roll = Math.random();
            let chosen: 'CHARGE' | 'MORTAR' | 'SPIRAL' | 'SHOCK_WAVE' | 'SUMMON' = 'SHOCK_WAVE';
            const aliveDrones = this.enemies.filter((e) => !e.isDead && e.type === 'DRONE').length;

            if (phase >= 2 && aliveDrones < 2 && roll < 0.22) {
              chosen = 'SUMMON';
            } else if (dist3D < 9.5 && roll < 0.5) {
              chosen = 'SHOCK_WAVE';
            } else if (roll < 0.68) {
              chosen = 'CHARGE';
            } else if (roll < 0.85) {
              chosen = 'MORTAR';
            } else {
              chosen = 'SPIRAL';
            }

            enemy.activePattern = chosen;
            enemy.attackState = 'TELEGRAPH';
            enemy.attackTimer = chosen === 'CHARGE' ? 0.88 : chosen === 'SHOCK_WAVE' ? 0.92 : 0.85;
            soundManager.playBossShockwaveWarn();
            this.spawnSparks(enemy.x, renderY + 2.1, enemy.z, 16, chosen === 'CHARGE' ? 0xf43f5e : 0xfacc15);

            if (chosen === 'CHARGE') {
              const yaw = Math.atan2(dxToPlayer, dzToPlayer);
              enemy.chargeDirX = Math.sin(yaw);
              enemy.chargeDirZ = Math.cos(yaw);
              this.spawnBossChargeLane(enemy.id, enemy.x, 0.1, enemy.z, yaw, 13.5, 0xf43f5e);
            }
          }
        }
      }

      if (dist3D < (enemy.type === 'BOSS' ? 2.5 : enemy.type === 'MINIBOSS' ? 1.95 : 1.35)) {
        this.takeDamage(enemy.damage * dt * 1.4, 'Contacto con centinela');
      }
    });

    // 6b. Update Telegraphed Boss Ground Shockwave Rings (Jump or Dash to Dodge!)
    this.updateTelegraphedShockwaves(dt);

    // 7. Tiered Magnetic Coins in 3D with Innovation Combo, Magnet Surge & Mutator
    const magnetRadius =
      (this.player.magnetSurgeTimer || 0) > 0
        ? 55
        : (this.activeSuit.magnetRadius || 2.8) + 0.6 + this.upgrades.luckMagnet * 1.5;

    this.coins.forEach((c) => {
      if (!c.collected) {
        c.mesh.rotation.z += dt * (c.type === 'CORE' ? 2.0 : 3.5);
        if (c.type === 'CORE') {
          c.mesh.rotation.y += dt * 2.5;
        }

        const dx = this.player.x - c.x;
        const dy = this.player.y + 1.0 - c.y;
        const dz = this.player.z - c.z;
        const dist = Math.hypot(dx, dy, dz);

        if (dist < magnetRadius && dist > 0.001) {
          const pullSpeed = (this.player.magnetSurgeTimer || 0) > 0 ? 22 : 16 * (1 - dist / magnetRadius) + 7.5;
          c.x += (dx / dist) * pullSpeed * dt;
          c.y += (dy / dist) * pullSpeed * dt;
          c.z += (dz / dist) * pullSpeed * dt;
          c.mesh.position.set(c.x, c.y, c.z);
          c.isMagnetized = true;
        }

        if (dist < 1.45) {
          c.collected = true;
          this.player.coinCombo = Math.min(10, this.player.coinCombo + 1);
          this.player.comboTimer = 2.8;

          const comboMult = 1 + (this.player.coinCombo - 1) * 0.25;
          const bonusSuit = this.activeSuit.coinBonusMultiplier || 1.0;
          const bonusLuck = 1 + this.upgrades.luckMagnet * 0.12;
          const mutCoins = this.activeMutator === 'DOUBLE_CREDITS' ? 2.0 : 1.0;
          const totalEarned = Math.round(c.value * comboMult * bonusSuit * bonusLuck * mutCoins);

          this.player.coins += totalEarned;
          this.player.score += totalEarned * 12;

          soundManager.playCoin(this.player.coinCombo);
          this.spawnSparks(c.x, c.y, c.z, c.type === 'CORE' ? 18 : 10, c.type === 'CORE' ? 0xff007f : 0xffd700);
          this.scene.remove(c.mesh);

          if (this.player.coinCombo >= 3) {
            this.callbacks.onMessage(`¡Combo Innovación x${this.player.coinCombo}! (+${totalEarned} 🪙)`, 'success');
          }
        }
      }
    });

    // Health Packs (3D)
    this.healthPacks.forEach((h) => {
      if (!h.collected) {
        h.mesh.rotation.y += dt * 2.0;
        const dist = Math.hypot(this.player.x - h.x, this.player.y + 0.9 - h.y, this.player.z - h.z);
        if (dist < 1.45) {
          h.collected = true;
          this.player.hp = Math.min(this.player.maxHp, this.player.hp + h.healAmount);
          soundManager.playEquip();
          this.spawnSparks(h.x, h.y, h.z, 12, 0x10b981);
          this.callbacks.onMessage(`+${h.healAmount} HP Recuperado`, 'success');
          this.scene.remove(h.mesh);
        }
      }
    });

    // Shield Battery Packs (3D)
    this.shieldPacks.forEach((sp) => {
      if (!sp.collected) {
        sp.mesh.rotation.y += dt * 2.2;
        if (sp.mesh.children[2]) {
          sp.mesh.children[2].rotation.z += dt * 3.5;
        }
        const dist = Math.hypot(this.player.x - sp.x, this.player.y + 0.9 - sp.y, this.player.z - sp.z);
        if (dist < 1.45) {
          sp.collected = true;
          this.player.shield = Math.min(this.player.maxShield, this.player.shield + sp.shieldAmount);
          soundManager.playShieldRecharge();
          this.spawnSparks(sp.x, sp.y, sp.z, 14, 0x00f0ff);
          this.callbacks.onMessage(`+${sp.shieldAmount} Escudo Restaurado`, 'success');
          this.scene.remove(sp.mesh);
        }
      }
    });

    // Story Mode Collectibles (Memory Nodes & Exit Beacons)
    if (this.state === 'STORY_MODE' && this.storyNodes.length > 0) {
      let collectedCount = 0;
      this.storyNodes.forEach((node, idx) => {
        if (node.collected) {
          collectedCount += 1;
          return;
        }
        node.mesh.rotation.y += dt * 2.5;
        node.mesh.position.y = node.y + Math.sin(t * 3.2 + idx) * 0.2;
        const dist = Math.hypot(this.player.x - node.x, this.player.y + 0.9 - node.y, this.player.z - node.z);
        if (dist < 1.65) {
          node.collected = true;
          collectedCount += 1;
          this.scene.remove(node.mesh);
          this.player.coins += 65;
          this.player.score += 500;
          soundManager.playCoin(5);
          this.spawnSparks(node.x, node.y, node.z, 22, node.isBeacon ? 0x38bdf8 : 0xfacc15);
          this.callbacks.onMessage(
            node.isBeacon
              ? `¡Baliza de Salida ${collectedCount}/${this.storyNodes.length} activada! (+65 🪙)`
              : `¡Núcleo de Memoria ${collectedCount}/${this.storyNodes.length} recuperado! (+65 🪙)`,
            'success'
          );
          if (this.storyChapter === 5) {
            const shadowDead = !this.enemies.some((e) => e.type === 'MINIBOSS' && !e.isDead);
            this.emitStoryState(collectedCount + (shadowDead ? 1 : 0), this.storyNodes.length + 1);
          } else {
            this.emitStoryState(collectedCount, this.storyNodes.length);
          }
        }
      });
    }

    // 360° Arena Tactical Nodes & Security Keys (Proximity Hack / Key Pickup)
    if (this.state === 'PLAYING' && this.player.combatMode === 'SECTOR' && this.arenaNodes.length > 0) {
      for (let i = 0; i < this.arenaNodes.length; i++) {
        const node = this.arenaNodes[i];
        if (node.completed) continue;
        const core = node.mesh.userData.core as THREE.Mesh | undefined;
        const collar = node.mesh.userData.collar as THREE.Mesh | undefined;
        if (core) {
          core.rotation.y += dt * (node.kind === 'KEY' ? 2.4 : 1.6);
          if (node.kind === 'KEY') {
            core.position.y = 1.25 + Math.sin(t * 3.0 + i) * 0.16;
          }
        }
        if (collar) {
          collar.rotation.z += dt * 2.2;
        }
        const dist = Math.hypot(this.player.x - node.x, this.player.y + 0.8 - (node.y + 0.8), this.player.z - node.z);
        if (dist < 2.35) {
          if (node.kind === 'KEY') {
            this.completeArenaNode(node);
          } else {
            node.captureProgress = Math.min(1, node.captureProgress + dt * 0.95);
            if (collar) collar.scale.setScalar(1 + node.captureProgress * 0.45);
            if (node.captureProgress >= 1) {
              this.completeArenaNode(node);
            }
          }
        }
      }
      this.emitArenaObjective(false);
    }

    // Objective / 3D Terminal Exit (Normal Sectors & Story Mode Chapters 1-6)
    if (this.terminalMesh && this.terminalMesh.visible) {
      this.terminalMesh.rotation.y += dt * (this.arenaPortalUnlocked ? 1.8 : 0.45);
      const termZ = this.currentLevelConfig.terminalZ || 0;
      const termDist = Math.hypot(
        this.player.x - this.currentLevelConfig.terminalX,
        this.player.y - this.currentLevelConfig.terminalY,
        this.player.z - termZ
      );
      if (termDist < 2.25) {
        if (this.state === 'STORY_MODE') {
          if (this.storyChapter === 1 || this.storyChapter === 3 || this.storyChapter === 4) {
            const done = this.storyNodes.filter((n) => n.collected).length;
            if (done < this.storyNodes.length) {
              this.callbacks.onMessage(
                `Recoge los ${this.storyNodes.length} objetivos (${done}/${this.storyNodes.length}) antes de cruzar la terminal`,
                'warn'
              );
            } else {
              this.triggerHeroInteractAnim();
              soundManager.playVictory();
              this.startStoryMode(this.storyChapter + 1);
              return;
            }
          } else if (this.storyChapter === 2) {
            const alive = this.enemies.filter((e) => !e.isDead).length;
            if (alive > 0) {
              this.callbacks.onMessage(`Elimina a los ${alive} centinelas restantes del Cortafuegos`, 'warn');
            } else {
              this.triggerHeroInteractAnim();
              soundManager.playVictory();
              this.startStoryMode(3);
              return;
            }
          } else if (this.storyChapter === 5) {
            const shadowAlive = this.enemies.some((e) => e.type === 'MINIBOSS' && !e.isDead);
            const done = this.storyNodes.filter((n) => n.collected).length;
            if (shadowAlive || done < this.storyNodes.length) {
              this.callbacks.onMessage(
                shadowAlive
                  ? '¡Derrota primero al Clon Sombra APEX!'
                  : `Recoge ambos Núcleos de Amnesia (${done}/${this.storyNodes.length})`,
                'warn'
              );
            } else {
              this.triggerHeroInteractAnim();
              soundManager.playVictory();
              this.startStoryMode(6);
              return;
            }
          } else if (this.storyChapter === 6) {
            const bossAlive = this.enemies.find((e) => e.type === 'BOSS' && !e.isDead);
            if (!bossAlive && this.storyPortalActive) {
              this.triggerHeroInteractAnim();
              this.storyCompleted = true;
              this.player.coins += 1000;
              this.player.score += 15000;
              soundManager.playVictory();
              this.evaluateAchievements(true);
              this.emitStoryState(1, 1, true, true);
              this.callbacks.onStoryCompleted?.({ coins: this.player.coins, score: this.player.score });
              return;
            }
          }
        } else {
          const activeBoss = this.enemies.find((e) => (e.type === 'BOSS' || e.type === 'MINIBOSS') && !e.isDead);
          if (activeBoss) {
            this.callbacks.onMessage(`¡Derrota a ${activeBoss.name || 'al Jefe'} para activar el Portal!`, 'warn');
          } else if (!this.arenaPortalUnlocked) {
            this.callbacks.onMessage(
              `Portal bloqueado: ${this.currentLevelConfig.objectiveText}`,
              'warn'
            );
          } else if (this.currentSector < 40) {
            this.triggerHeroInteractAnim();
            this.incrementContractProgress('SECTOR_CONQUEROR', 1);
            const { rank, bonus } = this.computeMissionRank(false);
            this.player.lastRankGrade = rank;
            this.player.lastRankBonus = bonus;
            this.player.coins += bonus;
            soundManager.playRankFanfare(rank);
            this.enterHubMap(this.currentSector + 1, {
              fromMission: true,
              reasonLabel: `Sector ${this.currentSector < 10 ? `0${this.currentSector}` : this.currentSector} · Rango ${rank} (+${bonus} 🪙)`,
            });
          } else {
            this.triggerHeroInteractAnim();
            this.storyUnlocked = true;
            this.storyChapter = 1;
            this.callbacks.onMessage('¡SECTOR 40 CONQUISTADO! ¡MODO HISTORIA DESBLOQUEADO!', 'success');
            soundManager.playVictory();
            this.evaluateAchievements(true);
            this.setState('VICTORY');
          }
        }
      }
    }

    // Score threshold fast-check for Logros Cyber during combat/story
    if (
      (this.player.score >= 5000 && !this.unlockedAchievements.has('SCORE_5K')) ||
      (this.player.score >= 25000 && !this.unlockedAchievements.has('SCORE_25K'))
    ) {
      this.evaluateAchievements(true);
    }

    // Particles
    this.updateParticles(dt, t);

    this.updateCombatArenasExtras(rawDt, t);
    this.updateCombatPowerups(dt);
    this.updateAllyTurrets(dt, t);
    this.updateWeatherMotes(rawDt);
    this.updateCompanionDrone(dt, t);
    this.updateCombatAimReticleAndTether(t);

    this.radarEmitTimer += rawDt;
    if (this.radarEmitTimer >= 0.08) {
      this.radarEmitTimer = 0;
      this.emitRadarSnapshot('COMBAT');
    }

    if (this.missionEntryTimer > 0) {
      this.missionEntryTimer = Math.max(0, this.missionEntryTimer - rawDt);
    }

    // 3D Third-Person Tactical Chase Camera (Silky Orbit & Damped Look-Ahead)
    const entryCamBoost = this.missionEntryTimer > 0 ? this.missionEntryTimer * 3.8 : 0;
    this.camLookAheadX = THREE.MathUtils.damp(this.camLookAheadX, this.player.facingX * 1.15, 4.0, rawDt);
    this.camLookAheadZ = THREE.MathUtils.damp(this.camLookAheadZ, this.player.facingZ * 0.85, 4.0, rawDt);
    const pitchClamp = THREE.MathUtils.clamp(this.camPitchOffset, -0.34, 0.44);
    const horizD = (15.2 + entryCamBoost * 1.2) * this.camZoomDist * Math.cos(pitchClamp);
    const heightD = Math.max(3.2, (7.4 + pitchClamp * 10.5) * this.camZoomDist + entryCamBoost * 1.0);
    const targetCamX = this.player.x + this.camLookAheadX * 0.55 - entryCamBoost * 0.8 + Math.sin(this.camYawOffset) * horizD;
    const targetCamY = Math.max(3.4, this.player.y + heightD);
    const targetCamZ = this.player.z + this.camLookAheadZ * 0.55 + Math.cos(this.camYawOffset) * horizD;
    this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, targetCamX, 8.0, rawDt);
    this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, targetCamY, 8.0, rawDt);
    this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, targetCamZ, 8.0, rawDt);

    if (this.cameraShake > 0) {
      this.camera.position.x += (Math.random() - 0.5) * this.cameraShake * 1.4;
      this.camera.position.y += (Math.random() - 0.5) * this.cameraShake * 1.4;
      this.cameraShake *= 0.88;
      if (this.cameraShake < 0.01) this.cameraShake = 0;
    }

    const goalLookX = this.player.x + this.camLookAheadX;
    const goalLookY = Math.max(0.4, this.player.y + 1.05);
    const goalLookZ = this.player.z + this.camLookAheadZ - Math.cos(this.camYawOffset) * 0.9;
    if (!this.camLookInitialized) {
      _camLookSmooth.set(goalLookX, goalLookY, goalLookZ);
      this.camLookInitialized = true;
    } else {
      _camLookSmooth.x = THREE.MathUtils.damp(_camLookSmooth.x, goalLookX, 14, rawDt);
      _camLookSmooth.y = THREE.MathUtils.damp(_camLookSmooth.y, goalLookY, 14, rawDt);
      _camLookSmooth.z = THREE.MathUtils.damp(_camLookSmooth.z, goalLookZ, 14, rawDt);
    }
    this.camera.lookAt(_camLookSmooth);

    this.justPressedKeys = {};
    this.justPressedVirtualActions = {};

    this.callbacks.onStatsUpdate(
      { ...this.player },
      this.getBossHudSnapshot(),
      this.currentSector,
      this.pendingSector
    );
  }

  private spawnEnemyLaser3D(
    sx: number,
    sy: number,
    sz: number,
    tx: number,
    ty: number,
    tz: number,
    damage = 16,
    speed = 14
  ) {
    const geo = new THREE.SphereGeometry(0.22, 8, 8);
    const mat = new THREE.MeshBasicMaterial({ color: 0xff0055 });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(sx, sy, sz);
    this.scene.add(mesh);

    const dx = tx - sx;
    const dy = ty - sy;
    const dz = tz - sz;
    const len = Math.hypot(dx, dy, dz) || 1;

    this.projectiles.push({
      x: sx,
      y: sy,
      z: sz,
      vx: (dx / len) * speed,
      vy: (dy / len) * speed,
      vz: (dz / len) * speed,
      damage,
      isEnemy: true,
      life: 2.4,
      maxLife: 2.4,
      mesh,
    });
  }

  private takeDamage(amount: number, reason = 'Impacto recibido') {
    if ((this.player.invulnPrismTimer || 0) > 0) {
      this.spawnSparks(this.player.x, this.player.y + 1.1, this.player.z, 6, 0xa855f7);
      return;
    }
    if (this.player.invincibleTimer > 0) return;

    const scaledAmount = this.activeMutator === 'GLASS_CANNON' ? Math.round(amount * 1.35) : amount;
    this.missionDamageTaken += scaledAmount;
    soundManager.playPlayerHurt();
    this.cameraShake = 0.35;
    this.player.invincibleTimer = 0.85;

    if (this.player.shield > 0) {
      if (this.player.shield >= scaledAmount) {
        this.player.shield -= scaledAmount;
        return;
      } else {
        const remaining = scaledAmount - this.player.shield;
        this.player.shield = 0;
        this.player.hp -= remaining;
      }
    } else {
      this.player.hp -= scaledAmount;
    }

    if (this.player.hp <= 0) {
      this.player.hp = 0;
      if (this.player.combatMode === 'SURVIVAL') {
        this.bestSurvivalWave = Math.max(this.bestSurvivalWave, this.player.survivalWave);
        this.bestSurvivalScore = Math.max(this.bestSurvivalScore, this.player.score);
      }
      this.setState('GAMEOVER');
      this.callbacks.onMessage(`Derrotado por: ${reason}`, 'warn');
    }
  }

  // --- Animation Loop ---
  private startLoop() {
    this.isRunning = true;
    this.clock.start();

    const tick = () => {
      if (!this.isRunning) return;
      const rawDt = this.clock.getDelta();
      const dt = Math.min(rawDt, 0.05);

      this.update(dt);
      this.renderer.render(this.scene, this.camera);

      if (this.isSoftwareGl) {
        const gl = this.renderer.getContext() as WebGL2RenderingContext;
        if (gl && typeof gl.fenceSync === 'function') {
          const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
          gl.flush();
          const poll = () => {
            if (!this.isRunning) {
              if (sync) gl.deleteSync(sync);
              return;
            }
            const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
            if (state === gl.UNSIGNALED) {
              this.frameId = window.setTimeout(poll, 5);
            } else {
              if (sync) gl.deleteSync(sync);
              this.frameId = window.setTimeout(tick, 30);
            }
          };
          this.frameId = window.setTimeout(poll, 5);
        } else {
          this.frameId = window.setTimeout(tick, 33);
        }
      } else {
        this.frameId = requestAnimationFrame(tick);
      }
    };

    tick();
  }

  private animateEnemySubParts(group: THREE.Group, t: number, dt: number, seed = 0) {
    const jaw = group.userData.jaw as THREE.Object3D | undefined;
    if (jaw) {
      jaw.rotation.x = Math.abs(Math.sin(t * 4.5 + seed)) * 0.28;
    }
    const rotors = group.userData.rotors as THREE.Object3D[] | undefined;
    if (rotors) {
      rotors.forEach((rotor, idx) => {
        rotor.rotation.y += dt * (idx % 2 === 0 ? 18 : -18);
      });
    }
    const spinParts = group.userData.spinParts as Array<{ obj: THREE.Object3D; axis: 'x' | 'y' | 'z'; speed: number }> | undefined;
    if (spinParts) {
      spinParts.forEach((sp) => {
        sp.obj.rotation[sp.axis] += sp.speed * dt;
      });
    }
    const floatParts = group.userData.floatParts as
      | Array<{ obj: THREE.Object3D; baseY: number; amp: number; speed: number; phase: number }>
      | undefined;
    if (floatParts) {
      floatParts.forEach((fp) => {
        fp.obj.position.y = fp.baseY + Math.sin(t * fp.speed + fp.phase) * fp.amp;
      });
    }
  }

  public dispose() {
    this.isRunning = false;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    window.removeEventListener('resize', this.onWindowResize);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onWindowBlur);
    window.removeEventListener('pointerup', this.onCanvasPointerUp);
    this.renderer.domElement.removeEventListener('pointerdown', this.onCanvasPointerDown);
    this.renderer.domElement.removeEventListener('pointermove', this.onCanvasPointerMove);
    this.renderer.domElement.removeEventListener('pointercancel', this.onCanvasPointerCancel);
    this.renderer.domElement.removeEventListener('wheel', this.onCanvasWheel);
    this.clearHubScene();
    this.clearTitleLobbyScene();

    soundManager.stopAmbientBGM();
    this.damageSprites.forEach((ds) => {
      this.scene.remove(ds.sprite);
      (ds.sprite.material as THREE.SpriteMaterial).dispose();
    });
    this.damageSprites = [];
    this.damageTexCache.forEach((tex) => tex.dispose());
    this.damageTexCache.clear();
    this.scene.clear();
    this.renderer.dispose();
  }

  // --- "Sorpréndeme" Spectacle, Telegraphed Shockwaves, Radar & Plaza Fireworks Helpers ---
  private computeMissionRank(isBossRush: boolean): { rank: 'S' | 'A' | 'B'; bonus: number } {
    const timeCap = isBossRush ? 165 : 92;
    if (this.missionDamageTaken <= 45 && this.missionElapsedSec <= timeCap) {
      return { rank: 'S', bonus: 120 };
    }
    if (this.missionDamageTaken <= 125) {
      return { rank: 'A', bonus: 60 };
    }
    return { rank: 'B', bonus: 25 };
  }

  private getEnemyFx(enemy: EnemyData) {
    let entry = this.enemyFxState.get(enemy.id);
    if (!entry) {
      entry = {
        flash: 0,
        shockCd: enemy.type === 'BOSS' ? 3.8 : 5.4,
        enraged: false,
      };
      this.enemyFxState.set(enemy.id, entry);
    }
    return entry;
  }

  private setEnemyEmissiveBoost(group: THREE.Group, active: boolean) {
    group.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (!mesh.isMesh) return;
      const mat = mesh.material as THREE.MeshStandardMaterial;
      if (!mat || !('emissive' in mat) || !mat.emissive) return;
      if (active) {
        if (mat.userData.__origEmissiveHex === undefined) {
          mat.userData.__origEmissiveHex = mat.emissive.getHex();
          mat.userData.__origEmissiveInt = mat.emissiveIntensity;
        }
        mat.emissive.setHex(0xffffff);
        mat.emissiveIntensity = 1.9;
      } else if (mat.userData.__origEmissiveHex !== undefined) {
        mat.emissive.setHex(mat.userData.__origEmissiveHex);
        mat.emissiveIntensity = mat.userData.__origEmissiveInt ?? 0.6;
      }
    });
  }

  private triggerEnemyHitFlash(enemy: EnemyData) {
    const fx = this.getEnemyFx(enemy);
    fx.flash = 0.075;
    this.setEnemyEmissiveBoost(enemy.meshGroup, true);
  }

  private spawnExpandingRing(
    x: number,
    y: number,
    z: number,
    color: number,
    startR: number,
    growPerSec: number,
    duration: number
  ) {
    const geo = new THREE.RingGeometry(startR * 0.65, startR, 28);
    const mat = new THREE.MeshBasicMaterial({
      color,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.9,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(x, y, z);
    this.scene.add(mesh);
    this.expandingRings.push({
      mesh,
      geo,
      mat,
      life: duration,
      maxLife: duration,
      growPerSec,
    });
  }

  private updateExpandingRings(dt: number) {
    for (let i = this.expandingRings.length - 1; i >= 0; i--) {
      const er = this.expandingRings[i];
      er.life -= dt;
      er.mesh.scale.addScalar(er.growPerSec * dt);
      er.mat.opacity = Math.max(0, (er.life / er.maxLife) * 0.9);
      if (er.life <= 0) {
        this.scene.remove(er.mesh);
        er.geo.dispose();
        er.mat.dispose();
        this.expandingRings.splice(i, 1);
      }
    }
  }

  private spawnTelegraphedShockwave(
    x: number,
    y: number,
    z: number,
    maxRadius: number,
    duration: number,
    damage: number,
    color: number
  ) {
    soundManager.playBossShockwaveWarn();
    const ringGeo = new THREE.RingGeometry(maxRadius * 0.92, maxRadius, 36);
    const ringMat = new THREE.MeshBasicMaterial({
      color,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.85,
    });
    const ringMesh = new THREE.Mesh(ringGeo, ringMat);
    ringMesh.rotation.x = -Math.PI / 2;
    ringMesh.position.set(x, y, z);

    const fillGeo = new THREE.CircleGeometry(1, 32);
    const fillMat = new THREE.MeshBasicMaterial({
      color,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.24,
    });
    const fillMesh = new THREE.Mesh(fillGeo, fillMat);
    fillMesh.rotation.x = -Math.PI / 2;
    fillMesh.position.set(x, y + 0.02, z);
    fillMesh.scale.setScalar(0.2);

    this.scene.add(ringMesh, fillMesh);
    this.telegraphedShockwaves.push({
      x,
      y,
      z,
      maxRadius,
      duration,
      elapsed: 0,
      damage,
      ringMesh,
      fillMesh,
      ringMat,
      fillMat,
    });
  }

  private updateTelegraphedShockwaves(dt: number) {
    for (let i = this.telegraphedShockwaves.length - 1; i >= 0; i--) {
      const sw = this.telegraphedShockwaves[i];
      sw.elapsed += dt;
      const p = Math.min(1, sw.elapsed / sw.duration);
      sw.fillMesh.scale.setScalar(Math.max(0.2, p * sw.maxRadius));
      sw.ringMat.opacity = 0.55 + Math.sin(p * Math.PI * 6) * 0.35;
      sw.fillMat.opacity = 0.16 + p * 0.28;

      if (sw.elapsed >= sw.duration) {
        soundManager.playBossShockwaveBlast();
        this.cameraShake = Math.max(this.cameraShake, 0.32);
        this.spawnExpandingRing(sw.x, sw.y + 0.08, sw.z, 0xf43f5e, 0.7, 24, 0.36);
        this.spawnSparks(sw.x, sw.y + 0.4, sw.z, 22, 0xf43f5e);

        const distXZ = Math.hypot(this.player.x - sw.x, this.player.z - sw.z);
        const heightAboveRing = this.player.y - sw.y;
        if (distXZ <= sw.maxRadius && heightAboveRing < 1.35) {
          this.takeDamage(sw.damage, 'Onda de Choque Sísmica — ¡Salta o usa Dash!');
        }

        this.scene.remove(sw.ringMesh, sw.fillMesh);
        sw.ringMesh.geometry.dispose();
        sw.fillMesh.geometry.dispose();
        sw.ringMat.dispose();
        sw.fillMat.dispose();
        this.telegraphedShockwaves.splice(i, 1);
      }
    }
  }

  private updateCombatAimReticleAndTether(t: number) {
    // 1. Live 3D Aim Lock-On Reticle
    if (this.aimReticleMesh) {
      const fx = this.player.facingX;
      const fz = this.player.facingZ;
      const fLen = Math.hypot(fx, fz) || 1;
      const nfx = fx / fLen;
      const nfz = fz / fLen;

      let bestDist = 24;
      let targetX = 0;
      let targetY = 0;
      let targetZ = 0;
      let targetColor = 0x00f0ff;
      let targetScale = 1.0;
      let found = false;

      for (const enemy of this.enemies) {
        if (enemy.isDead) continue;
        const dx = enemy.x - this.player.x;
        const dz = enemy.z - this.player.z;
        const horiz = Math.hypot(dx, dz);
        if (horiz < 0.01 || horiz > bestDist) continue;
        const dot = (dx / horiz) * nfx + (dz / horiz) * nfz;
        if (dot >= 0.66) {
          bestDist = horiz;
          targetX = enemy.x;
          targetY = enemy.y + 0.14;
          targetZ = enemy.z;
          targetColor = enemy.type === 'BOSS' || enemy.type === 'MINIBOSS' ? 0xf43f5e : 0x00f0ff;
          targetScale = enemy.type === 'BOSS' ? 2.15 : enemy.type === 'MINIBOSS' ? 1.55 : 0.95;
          found = true;
        }
      }

      if (!found) {
        for (const node of this.arenaNodes) {
          if (node.completed || node.kind !== 'NODE') continue;
          const dx = node.x - this.player.x;
          const dz = node.z - this.player.z;
          const horiz = Math.hypot(dx, dz);
          if (horiz < 0.01 || horiz > 20) continue;
          const dot = (dx / horiz) * nfx + (dz / horiz) * nfz;
          if (dot >= 0.72) {
            targetX = node.x;
            targetY = node.y + 0.16;
            targetZ = node.z;
            targetColor = 0xfacc15;
            targetScale = 1.25;
            found = true;
            break;
          }
        }
      }

      if (found) {
        this.aimReticleMesh.visible = true;
        this.aimReticleMesh.position.set(targetX, targetY, targetZ);
        this.aimReticleMesh.rotation.y = t * 2.4;
        const pulse = targetScale * (0.94 + Math.sin(t * 9) * 0.08);
        this.aimReticleMesh.scale.setScalar(pulse);
        const outerMat = this.aimReticleMesh.userData.outerMat as THREE.MeshBasicMaterial | undefined;
        if (outerMat) outerMat.color.setHex(targetColor);
      } else {
        this.aimReticleMesh.visible = false;
      }
    }

    // 2. Live 3D Hack Tether Beam when sabotaging nearby HACK_NODES pylon
    if (this.hackTetherMesh) {
      let activeNode: ArenaNodeEntity | null = null;
      for (const node of this.arenaNodes) {
        if (node.completed || node.kind !== 'NODE') continue;
        const d = Math.hypot(this.player.x - node.x, this.player.z - node.z);
        if (d < 2.45) {
          activeNode = node;
          break;
        }
      }
      if (activeNode) {
        _tetherStart.set(this.player.x, this.player.y + 1.15, this.player.z);
        _tetherEnd.set(activeNode.x, activeNode.y + 1.25, activeNode.z);
        _tetherDir.subVectors(_tetherEnd, _tetherStart);
        const len = Math.max(0.1, _tetherDir.length());
        this.hackTetherMesh.visible = true;
        this.hackTetherMesh.position.copy(_tetherStart).addScaledVector(_tetherDir, 0.5);
        this.hackTetherMesh.scale.set(1 + Math.sin(t * 18) * 0.3, len, 1 + Math.sin(t * 18) * 0.3);
        _tetherDir.divideScalar(len);
        this.hackTetherMesh.quaternion.setFromUnitVectors(_tetherUp, _tetherDir);
      } else {
        this.hackTetherMesh.visible = false;
      }
    }
  }

  public triggerPlazaFireworks(count = 4) {
    if (!this.hubData) return;
    const palette = [0x00f0ff, 0xfacc15, 0xf43f5e, 0x34d399, 0xd946ef];
    for (let i = 0; i < count; i++) {
      const angle = (i / Math.max(1, count)) * Math.PI * 2 + Math.random() * 0.6;
      const dist = 6 + Math.random() * 14;
      const fx = Math.cos(angle) * dist;
      const fz = -4 + Math.sin(angle) * dist;
      const color = palette[i % palette.length];
      const mesh = new THREE.Mesh(
        new THREE.SphereGeometry(0.18, 6, 6),
        new THREE.MeshBasicMaterial({ color })
      );
      mesh.position.set(fx, 1.2, fz);
      this.scene.add(mesh);
      this.plazaFireworks.push({
        x: fx,
        y: 1.2,
        z: fz,
        vy: 13 + Math.random() * 4.5,
        color,
        fuse: 0.65 + Math.random() * 0.35,
        mesh,
      });
    }
  }

  private updatePlazaFireworks(dt: number) {
    for (let i = this.plazaFireworks.length - 1; i >= 0; i--) {
      const fw = this.plazaFireworks[i];
      fw.fuse -= dt;
      fw.y += fw.vy * dt;
      fw.vy -= 4.5 * dt;
      fw.mesh.position.set(fw.x, fw.y, fw.z);
      if (fw.fuse <= 0) {
        soundManager.playFireworkBurst();
        this.spawnSparks(fw.x, fw.y, fw.z, 26, fw.color);
        this.spawnSparks(fw.x, fw.y, fw.z, 12, 0xffffff);
        this.scene.remove(fw.mesh);
        fw.mesh.geometry.dispose();
        (fw.mesh.material as THREE.Material).dispose();
        this.plazaFireworks.splice(i, 1);
      }
    }
  }

  private emitRadarSnapshot(mode: 'COMBAT' | 'HUB') {
    if (!this.callbacks.onRadarUpdate) return;
    if (mode === 'HUB') {
      const stations = this.hubData
        ? [
            { id: 'CASINO', x: -16.5, z: -25.0, label: 'CAS', color: '#fb7185' },
            { id: 'UPGRADE_LAB', x: 16.5, z: -24.5, label: 'BIO', color: '#34d399' },
            { id: 'SHOP_KIOSK', x: -18.5, z: -13.5, label: 'ARM', color: '#fbbf24' },
            { id: 'SHOE_SHOP', x: -20.5, z: -2.0, label: 'ZAP', color: '#e879f9' },
            { id: 'SOCCER_COURT', x: -21.0, z: 22.0, label: 'FUT', color: '#10b981' },
            { id: 'BASKET_COURT', x: 21.5, z: 22.0, label: 'BSK', color: '#fb923c' },
            { id: 'MISSION_PORTAL', x: 0, z: -29.0, label: 'PRT', color: '#00f0ff' },
            { id: 'RC_TRACK', x: 53.5, z: -3.5, label: 'RC', color: '#facc15' },
            { id: 'STORY_ARCHIVE', x: -42.0, z: -20.0, label: 'CDX', color: '#38bdf8' },
            { id: 'NEXUS_CAFE', x: 28.0, z: -33.0, label: 'CAF', color: '#f59e0b' },
            { id: 'PARKOUR_CHEST', x: -44.0, z: 15.0, label: 'PKR', color: '#a855f7' },
          ]
        : [];
      this.callbacks.onRadarUpdate({
        mode: 'HUB',
        playerX: this.player.x,
        playerZ: this.player.z,
        facingX: this.player.facingX,
        facingZ: this.player.facingZ,
        arenaHalfW: 132,
        arenaHalfD: 132,
        nodes: [],
        enemies: [],
        pickups: [],
        stations,
      });
      return;
    }

    const halfW = (this.currentLevelConfig?.arenaWidth || 44) / 2;
    const halfD = (this.currentLevelConfig?.arenaDepth || 28) / 2;
    const nodes: TacticalRadarSnapshot['nodes'] =
      this.state === 'STORY_MODE'
        ? this.storyNodes.map((n) => ({ x: n.x, z: n.z, kind: 'STORY' as const, completed: n.collected }))
        : this.arenaNodes.map((n) => ({ x: n.x, z: n.z, kind: n.kind, completed: n.completed }));

    const pickups: TacticalRadarSnapshot['pickups'] = [];
    for (const h of this.healthPacks) {
      if (!h.collected) pickups.push({ x: h.x, z: h.z, kind: 'HP' });
    }
    for (const sp of this.shieldPacks) {
      if (!sp.collected) pickups.push({ x: sp.x, z: sp.z, kind: 'SHIELD' });
    }
    for (const b of this.barrels) {
      if (!b.exploded) pickups.push({ x: b.x, z: b.z, kind: 'BARREL' });
    }

    const enemies: TacticalRadarSnapshot['enemies'] = [];
    for (const e of this.enemies) {
      if (e.isDead) continue;
      const fx = this.enemyFxState.get(e.id);
      enemies.push({ x: e.x, z: e.z, type: e.type, enraged: fx?.enraged });
    }

    this.callbacks.onRadarUpdate({
      mode: 'COMBAT',
      playerX: this.player.x,
      playerZ: this.player.z,
      facingX: this.player.facingX,
      facingZ: this.player.facingZ,
      arenaHalfW: halfW,
      arenaHalfD: halfD,
      portal: this.currentLevelConfig
        ? {
            x: this.currentLevelConfig.terminalX,
            z: this.currentLevelConfig.terminalZ || 0,
            unlocked: this.state === 'STORY_MODE' ? this.storyPortalActive || this.storyNodes.every((n) => n.collected) : this.arenaPortalUnlocked,
          }
        : undefined,
      nodes,
      enemies,
      pickups,
    });
  }

  private spawnArenaTurrets(positions: Array<{ x: number; y: number; z: number }>) {
    positions.forEach((pos, idx) => {
      const mesh = createAllyTurretMesh();
      mesh.position.set(pos.x, pos.y, pos.z);
      this.scene.add(mesh);
      this.allyTurrets.push({
        id: idx + 1,
        x: pos.x,
        y: pos.y,
        z: pos.z,
        activeTimer: 0,
        maxActiveTimer: 18,
        shootCooldown: 0,
        mesh,
      });
    });
  }

  private spawnArenaWeatherMotes(themeColor: number, arenaW: number, arenaD: number) {
    const geo = new THREE.BoxGeometry(0.08, 0.24, 0.08);
    const mat = new THREE.MeshBasicMaterial({ color: themeColor, transparent: true, opacity: 0.48 });
    for (let i = 0; i < 26; i++) {
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(
        (Math.random() - 0.5) * (arenaW - 2),
        1 + Math.random() * 11,
        (Math.random() - 0.5) * (arenaD - 2)
      );
      this.scene.add(mesh);
      this.weatherParticles.push({
        mesh,
        vy: -(1.4 + Math.random() * 2.2),
        vx: (Math.random() - 0.5) * 0.6,
        vz: (Math.random() - 0.5) * 0.6,
      });
    }
  }

  private updateWeatherMotes(dt: number) {
    for (const wp of this.weatherParticles) {
      wp.mesh.position.x += wp.vx * dt;
      wp.mesh.position.y += wp.vy * dt;
      wp.mesh.position.z += wp.vz * dt;
      if (wp.mesh.position.y < 0.1) {
        wp.mesh.position.y = 12.5;
      }
    }
  }

  private updateCombatPowerups(dt: number) {
    for (let i = this.combatPowerups.length - 1; i >= 0; i--) {
      const cp = this.combatPowerups[i];
      if (cp.collected) continue;
      cp.life -= dt;
      cp.mesh.rotation.y += dt * 2.6;
      const ring = cp.mesh.userData.ring as THREE.Mesh | undefined;
      if (ring) ring.rotation.z += dt * 3.0;

      const dist = Math.hypot(this.player.x - cp.x, this.player.y + 0.9 - cp.y, this.player.z - cp.z);
      if (dist < 1.65) {
        cp.collected = true;
        this.scene.remove(cp.mesh);
        soundManager.playPowerupPickup();
        const colMap: Record<CombatPowerupKind, number> = {
          OVERDRIVE: 0xf97316,
          MAGNET_SURGE: 0x22d3ee,
          INVULN_PRISM: 0xa855f7,
          APEX_BATTERY: 0xfacc15,
        };
        this.spawnSparks(cp.x, cp.y, cp.z, 20, colMap[cp.kind]);
        if (cp.kind === 'OVERDRIVE') {
          this.player.overdriveTimer = 8.0;
          this.callbacks.onMessage('⚡ ¡OVERDRIVE! +50% Cadencia y Críticos Garantizados (8s)', 'success');
        } else if (cp.kind === 'MAGNET_SURGE') {
          this.player.magnetSurgeTimer = 10.0;
          this.callbacks.onMessage('🧲 ¡PULSO MAGNÉTICO! Imán total de arena (10s)', 'success');
        } else if (cp.kind === 'INVULN_PRISM') {
          this.player.invulnPrismTimer = 6.0;
          this.callbacks.onMessage('🛡️ ¡PRISMA INVULNERABLE! Inmunidad de daño (6s)', 'success');
        } else {
          this.player.apexCharge = Math.min(100, this.player.apexCharge + 40);
          this.callbacks.onMessage('🔋 ¡BATERÍA APEX! +40% Energía Definitiva', 'success');
        }
        this.combatPowerups.splice(i, 1);
      } else if (cp.life <= 0) {
        this.scene.remove(cp.mesh);
        this.combatPowerups.splice(i, 1);
      }
    }
  }

  private updateAllyTurrets(dt: number, t: number) {
    for (const turret of this.allyTurrets) {
      const head = turret.mesh.userData.head as THREE.Group | undefined;
      const trimMat = turret.mesh.userData.trimMat as THREE.MeshStandardMaterial | undefined;
      const zoneRing = turret.mesh.userData.zoneRing as THREE.Mesh | undefined;

      if (turret.activeTimer <= 0) {
        if (zoneRing) {
          zoneRing.visible = true;
          zoneRing.rotation.z = t * 1.5;
        }
        const d = Math.hypot(this.player.x - turret.x, this.player.z - turret.z);
        if (d < 2.4 && Math.abs(this.player.y - turret.y) < 1.8) {
          turret.activeTimer = turret.maxActiveTimer;
          if (trimMat) {
            trimMat.emissive.setHex(0x10b981);
            trimMat.emissiveIntensity = 1.1;
          }
          if (zoneRing) zoneRing.visible = false;
          soundManager.playTurretOnline();
          this.spawnSparks(turret.x, turret.y + 1.1, turret.z, 18, 0x10b981);
          this.callbacks.onMessage('🗼 ¡Torreta Aliada ACTIVADA (18s)! Fuego automático de apoyo', 'success');
        }
      } else {
        turret.activeTimer = Math.max(0, turret.activeTimer - dt);
        turret.shootCooldown = Math.max(0, turret.shootCooldown - dt);

        let nearest: EnemyData | null = null;
        let bestD = 19;
        for (const e of this.enemies) {
          if (e.isDead) continue;
          const dist = Math.hypot(e.x - turret.x, e.z - turret.z);
          if (dist < bestD) {
            bestD = dist;
            nearest = e;
          }
        }
        if (nearest && head) {
          const dx = nearest.x - turret.x;
          const ty = nearest.y + (nearest.type === 'BOSS' ? 1.8 : 0.85);
          const dy = ty - (turret.y + 1.15);
          const dz = nearest.z - turret.z;
          head.rotation.y = Math.atan2(dx, dz);
          if (turret.shootCooldown <= 0) {
            turret.shootCooldown = 0.55;
            const len = Math.hypot(dx, dy, dz) || 1;
            const bMesh = createProjectileMesh('BLASTER', 0.72);
            bMesh.position.set(turret.x, turret.y + 1.18, turret.z);
            bMesh.rotation.y = Math.atan2(-dz, dx);
            this.scene.add(bMesh);
            this.projectiles.push({
              x: turret.x,
              y: turret.y + 1.18,
              z: turret.z,
              vx: (dx / len) * 28,
              vy: (dy / len) * 28,
              vz: (dz / len) * 28,
              damage: 16 + this.currentSector * 1.2,
              isEnemy: false,
              weaponType: 'BLASTER',
              life: 1.0,
              maxLife: 1.0,
              mesh: bMesh,
            });
          }
        } else if (head) {
          head.rotation.y += dt * 1.2;
        }

        if (turret.activeTimer <= 0 && trimMat) {
          trimMat.emissive.setHex(0x0ea5e9);
          trimMat.emissiveIntensity = 0.4;
        }
      }
    }
  }

  private updatePlazaStuntRingsAndTargets(dt: number, t: number) {
    if (!this.hubData) return;

    // 1. Stunt Rings (6 Nitro Rings around Plaza Orbital)
    if (this.ringResetTimer > 0) {
      this.ringResetTimer = Math.max(0, this.ringResetTimer - dt);
      if (this.ringResetTimer <= 0) {
        this.hubData.stuntRings.forEach((r) => {
          r.cleared = false;
          const mat = r.group.userData.mat as THREE.MeshStandardMaterial | undefined;
          if (mat) {
            mat.color.setHex(0x00f0ff);
            mat.emissive.setHex(0x00f0ff);
          }
        });
        this.player.stuntRingsCleared = 0;
      }
    }

    const px = this.player.x;
    const py = this.player.y + (this.player.hoverbikeMounted ? 0.65 : 1.0);
    const pz = this.player.z;

    let clearedCount = 0;
    for (const ring of this.hubData.stuntRings) {
      ring.group.rotation.z = Math.sin(t * 2.1 + ring.id) * 0.08;
      if (ring.cleared) {
        clearedCount++;
        continue;
      }
      if (Math.hypot(px - ring.x, pz - ring.z) < 2.65 && Math.abs(py - ring.y) < 2.55) {
        ring.cleared = true;
        clearedCount++;
        const mat = ring.group.userData.mat as THREE.MeshStandardMaterial | undefined;
        if (mat) {
          mat.color.setHex(0x10b981);
          mat.emissive.setHex(0x10b981);
        }
        this.player.coins += 20;
        this.player.score += 150;
        const totalRings = this.hubData.stuntRings.length;
        this.player.stuntRingsCleared = clearedCount;
        soundManager.playRingPass(clearedCount);
        this.spawnSparks(ring.x, ring.y, ring.z, 18, 0x10b981);
        this.spawnFloatingText(ring.x, ring.y + 1.1, ring.z, `${clearedCount}/${totalRings} +20 🪙`);

        if (clearedCount >= totalRings) {
          this.player.coins += 120;
          this.player.score += 900;
          this.ringsCircuitDone += 1;
          this.incrementContractProgress('RING_MASTER', 1);
          this.ringResetTimer = 8.0;
          soundManager.playVictory();
          this.triggerPlazaFireworks(6);
          this.evaluateAchievements(true);
          this.callbacks.onMessage(`🌀 ¡CIRCUITO DE ${totalRings} AROS COMPLETADO! +120 🪙 BONUS`, 'success');
        } else {
          this.callbacks.onMessage(`🌀 ¡Aro Aéreo ${clearedCount}/${totalRings}! +20 🪙`, 'success');
        }
        this.emitStatsSnapshot();
      }
    }
    this.player.stuntRingsCleared = clearedCount;
    this.player.stuntRingsTotal = this.hubData.stuntRings.length;

    // 2. Oscillating East-Flank Shooting Gallery Targets & Practice Projectiles
    for (const target of this.hubData.shootingTargets) {
      if (target.cooldown > 0) target.cooldown = Math.max(0, target.cooldown - dt);
      target.group.position.z = target.baseZ + Math.sin(t * 2.1 + target.phase) * 1.15;
      target.group.position.y = target.baseY + Math.cos(t * 2.6 + target.phase) * 0.42;
      target.group.scale.setScalar(target.cooldown > 0.7 ? 0.8 : 1.0);
    }

    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      p.life -= dt;
      p.mesh.position.set(p.x, p.y, p.z);

      let hit = p.life <= 0;
      if (!hit) {
        for (const target of this.hubData.shootingTargets) {
          if (target.cooldown > 0) continue;
          const d = Math.hypot(
            target.group.position.x - p.x,
            target.group.position.y - p.y,
            target.group.position.z - p.z
          );
          if (d < 1.15) {
            hit = true;
            target.cooldown = 1.05;
            this.player.coins += 10;
            this.player.score += 80;
            this.shootingGalleryScore += 1;
            this.player.shootingGalleryScore = this.shootingGalleryScore;
            this.shootingGalleryBest = Math.max(this.shootingGalleryBest, this.shootingGalleryScore);
            this.incrementContractProgress('GALLERY_SHARPSHOOTER', 1);
            soundManager.playTargetHit();
            this.spawnSparks(target.group.position.x, target.group.position.y, target.group.position.z, 16, 0xfacc15);
            this.spawnFloatingText(target.group.position.x, target.group.position.y + 0.9, target.group.position.z, '+10 🪙');
            this.emitStatsSnapshot();
            break;
          }
        }
      }
      if (hit) {
        this.scene.remove(p.mesh);
        this.projectiles.splice(i, 1);
      }
    }
  }

  // --- Combat Arena Teleporters, Healing Zones, Breakable Supply Crates & Speed Pads ---
  private breakSupplyCrate(crate: SupplyCrateData) {
    if (crate.broken) return;
    crate.broken = true;
    if (crate.mesh) {
      this.scene.remove(crate.mesh);
    }
    soundManager.playCrateBreak();
    this.spawnSparks(crate.x, crate.y + 0.5, crate.z, 20, 0xfacc15);

    if (crate.rewardKind === 'HP') {
      const hpMesh = createHealthPackMesh();
      hpMesh.position.set(crate.x, crate.y + 0.65, crate.z);
      this.scene.add(hpMesh);
      this.healthPacks.push({
        id: Date.now() + Math.random(),
        x: crate.x,
        y: crate.y + 0.65,
        z: crate.z,
        healAmount: 45,
        mesh: hpMesh,
        collected: false,
      });
    } else if (crate.rewardKind === 'POWERUP') {
      const kinds: CombatPowerupKind[] = ['OVERDRIVE', 'MAGNET_SURGE', 'APEX_BATTERY'];
      const kind = kinds[Math.floor(Math.random() * kinds.length)];
      const pMesh = createCombatPowerupMesh(kind);
      pMesh.position.set(crate.x, crate.y + 0.75, crate.z);
      this.scene.add(pMesh);
      this.combatPowerups.push({
        id: Date.now() + Math.random(),
        kind,
        x: crate.x,
        y: crate.y + 0.75,
        z: crate.z,
        life: 16,
        mesh: pMesh,
        collected: false,
      });
    } else {
      const cMesh = createCoinMesh('CORE');
      cMesh.position.set(crate.x, crate.y + 0.65, crate.z);
      this.scene.add(cMesh);
      this.coins.push({
        id: Date.now() + Math.random(),
        type: 'CORE',
        x: crate.x,
        y: crate.y + 0.65,
        z: crate.z,
        vx: 0,
        vy: 0,
        value: 55,
        mesh: cMesh,
        collected: false,
      });
    }
    this.callbacks.onMessage('📦 ¡Caja de Suministros destruida!', 'info');
  }

  private updateCombatArenasExtras(dt: number, t: number) {
    if (this.arenaTpCooldown > 0) this.arenaTpCooldown = Math.max(0, this.arenaTpCooldown - dt);
    if (this.arenaHealMsgCd > 0) this.arenaHealMsgCd = Math.max(0, this.arenaHealMsgCd - dt);

    if (this.biomeMonumentMesh) {
      this.biomeMonumentMesh.rotation.y += dt * 0.18;
    }

    for (const tp of this.arenaTeleporters) {
      const ring = tp.mesh?.userData?.ring as THREE.Object3D | undefined;
      if (ring) ring.rotation.z += dt * 2.5;
      if (this.arenaTpCooldown <= 0) {
        const d = Math.hypot(this.player.x - tp.x, this.player.z - tp.z);
        if (d < 1.35 && Math.abs(this.player.y - tp.y) < 1.5) {
          this.player.x = tp.targetX;
          this.player.y = tp.targetY;
          this.player.z = tp.targetZ;
          this.arenaTpCooldown = 1.65;
          soundManager.playTeleportWarp();
          this.spawnSparks(tp.targetX, tp.targetY + 0.8, tp.targetZ, 22, 0x00f0ff);
          this.spawnExpandingRing(tp.targetX, tp.targetY + 0.15, tp.targetZ, 0x00f0ff, 0.4, 9, 0.3);
          this.callbacks.onMessage('🌀 ¡Teletransporte táctico de arena!', 'info');
          break;
        }
      }
    }

    for (const hz of this.healingZones) {
      const cross = hz.mesh?.userData?.cross as THREE.Object3D | undefined;
      if (cross) {
        cross.rotation.y += dt * 2.1;
        cross.position.y = 1.35 + Math.sin(t * 3.0) * 0.15;
      }
      const d = Math.hypot(this.player.x - hz.x, this.player.z - hz.z);
      if (d < hz.radius && Math.abs(this.player.y - hz.y) < 2.0) {
        if (this.player.hp < this.player.maxHp || this.player.shield < this.player.maxShield) {
          this.player.hp = Math.min(this.player.maxHp, this.player.hp + hz.healPerSec * dt);
          this.player.shield = Math.min(this.player.maxShield, this.player.shield + hz.shieldPerSec * dt);
          if (Math.random() < 0.25) {
            this.spawnSparks(this.player.x, this.player.y + 0.8, this.player.z, 2, 0x10b981);
          }
          if (this.arenaHealMsgCd <= 0) {
            this.arenaHealMsgCd = 2.6;
            this.spawnFloatingText(this.player.x, this.player.y + 2.0, this.player.z, '+NANO-CURA');
          }
        }
      }
    }

    for (const sp of this.speedPads) {
      const d = Math.hypot(this.player.x - sp.x, this.player.z - sp.z);
      if (d < 1.55 && Math.abs(this.player.y - sp.y) < 1.1) {
        const boost = sp.boostSpeed || 18;
        this.player.x += sp.dirX * boost * dt * 0.9;
        this.player.z += sp.dirZ * boost * dt * 0.9;
        this.player.dashCooldown = Math.max(0, this.player.dashCooldown - dt * 1.5);
        if (Math.random() < 0.35) {
          this.spawnSparks(this.player.x, this.player.y + 0.3, this.player.z, 2, 0x22d3ee);
        }
      }
    }

    if (this.dashActiveTimer > 0) {
      for (const crate of this.supplyCrates) {
        if (crate.broken) continue;
        if (Math.hypot(this.player.x - crate.x, this.player.z - crate.z) < 1.45 && Math.abs(this.player.y - crate.y) < 1.6) {
          this.breakSupplyCrate(crate);
        }
      }
    }
  }

  private sampleRcSpline(
    samples: Array<{ x: number; y: number; z: number; tx: number; ty: number; tz: number; nx: number; nz: number; s: number }>,
    sNorm: number
  ) {
    const n = samples.length;
    const wrapped = ((sNorm % 1) + 1) % 1;
    const fIdx = wrapped * n;
    const i0 = Math.floor(fIdx) % n;
    const i1 = (i0 + 1) % n;
    const frac = fIdx - Math.floor(fIdx);
    const a = samples[i0];
    const b = samples[i1];
    const tx = a.tx + (b.tx - a.tx) * frac;
    const ty = a.ty + (b.ty - a.ty) * frac;
    const tz = a.tz + (b.tz - a.tz) * frac;
    const t3Len = Math.hypot(tx, ty, tz) || 1;
    const hLen = Math.hypot(tx, tz) || 1;
    const uhx = tx / hLen;
    const uhz = tz / hLen;
    return {
      x: a.x + (b.x - a.x) * frac,
      y: a.y + (b.y - a.y) * frac,
      z: a.z + (b.z - a.z) * frac,
      tx: uhx,
      ty: ty / t3Len,
      tz: uhz,
      nx: -uhz,
      nz: uhx,
    };
  }

  // --- Dynamic Hub Plaza Weather System ---
  private getHubWeatherPreset(weather: HubWeatherType) {
    if (weather === 'ACID_RAIN') {
      return {
        label: 'Lluvia Ácida',
        bgColor: 0x051812,
        fogColor: 0x07261c,
        fogDensity: 0.0145,
        keyColor: 0x6ee7b7,
        keyIntensity: 1.05,
        rimColor: 0x10b981,
        rimIntensity: 0.98,
        hemiSky: 0x34d399,
        hemiIntensity: 0.56,
        particleA: 0x4ade80,
        particleB: 0xa3e635,
        scaleX: 0.65,
        scaleY: 3.6,
        scaleZ: 0.65,
      };
    }
    if (weather === 'NEON_STORM') {
      return {
        label: 'Tormenta de Neón',
        bgColor: 0x09051f,
        fogColor: 0x130833,
        fogDensity: 0.016,
        keyColor: 0x38bdf8,
        keyIntensity: 0.96,
        rimColor: 0xe879f9,
        rimIntensity: 1.32,
        hemiSky: 0xa855f7,
        hemiIntensity: 0.64,
        particleA: 0xe879f9,
        particleB: 0x22d3ee,
        scaleX: 0.85,
        scaleY: 4.1,
        scaleZ: 0.85,
      };
    }
    return {
      label: 'Bruma Estática',
      bgColor: 0x131620,
      fogColor: 0x1e2230,
      fogDensity: 0.0225,
      keyColor: 0xfbbf24,
      keyIntensity: 0.88,
      rimColor: 0xf472b6,
      rimIntensity: 0.84,
      hemiSky: 0x94a3b8,
      hemiIntensity: 0.72,
      particleA: 0xfde047,
      particleB: 0x94a3b8,
      scaleX: 1.25,
      scaleY: 0.65,
      scaleZ: 1.25,
    };
  }

  public cycleHubWeather(manual = true) {
    const order: HubWeatherType[] = ['ACID_RAIN', 'NEON_STORM', 'STATIC_HAZE'];
    const nextIdx = (order.indexOf(this.hubWeather) + 1) % order.length;
    this.hubWeather = order[nextIdx];
    this.hubWeatherTimer = 28;
    this.hubWeatherFlash = this.hubWeather === 'NEON_STORM' ? 0.85 : 0;
    this.hubWeatherLightningTimer = 2.4;

    if (this.state === 'HUB_MAP') {
      this.spawnHubWeatherParticles();
      if (manual) {
        soundManager.playClick();
      }
      const preset = this.getHubWeatherPreset(this.hubWeather);
      this.callbacks.onMessage(`🌦️ Clima en Plaza Orbital: ${preset.label}`, 'info');
    }
    this.emitStatsSnapshot();
  }

  private spawnHubWeatherParticles() {
    this.clearHubWeatherParticles();
    const preset = this.getHubWeatherPreset(this.hubWeather);
    const geo = new THREE.BoxGeometry(0.055, 0.24, 0.055);
    const matA = new THREE.MeshBasicMaterial({
      color: preset.particleA,
      transparent: true,
      opacity: this.hubWeather === 'STATIC_HAZE' ? 0.42 : 0.64,
    });
    const matB = new THREE.MeshBasicMaterial({
      color: preset.particleB,
      transparent: true,
      opacity: this.hubWeather === 'STATIC_HAZE' ? 0.36 : 0.56,
    });

    const centerX = this.rcRace.active ? this.rcRace.playerX : this.player.x;
    const centerZ = this.rcRace.active ? this.rcRace.playerZ : this.player.z;

    for (let i = 0; i < 160; i++) {
      const mat = i % 2 === 0 ? matA : matB;
      const mesh = new THREE.Mesh(geo, mat);
      const baseScaleY = preset.scaleY * (0.8 + Math.random() * 0.45);
      mesh.scale.set(preset.scaleX, baseScaleY, preset.scaleZ);
      mesh.position.set(
        centerX + (Math.random() - 0.5) * 132,
        0.5 + Math.random() * 24,
        centerZ + (Math.random() - 0.5) * 132
      );
      if (this.hubWeather === 'ACID_RAIN') {
        mesh.rotation.z = 0.14;
      } else if (this.hubWeather === 'NEON_STORM') {
        mesh.rotation.z = 0.28;
      } else {
        mesh.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, 0);
      }
      this.scene.add(mesh);

      const vx =
        this.hubWeather === 'ACID_RAIN'
          ? -3.4 + (Math.random() - 0.5) * 1.1
          : this.hubWeather === 'NEON_STORM'
          ? -7.6 + (Math.random() - 0.5) * 2.2
          : (Math.random() - 0.5) * 2.8;
      const vy =
        this.hubWeather === 'ACID_RAIN'
          ? -(23 + Math.random() * 9)
          : this.hubWeather === 'NEON_STORM'
          ? -(29 + Math.random() * 10)
          : -(1.4 + Math.random() * 1.8);
      const vz =
        this.hubWeather === 'ACID_RAIN'
          ? 1.4 + (Math.random() - 0.5) * 0.8
          : this.hubWeather === 'NEON_STORM'
          ? 3.2 + (Math.random() - 0.5) * 1.6
          : (Math.random() - 0.5) * 2.8;

      this.hubWeatherParticles.push({ mesh, vx, vy, vz, baseScaleY });
    }
  }

  private updateHubWeather(dt: number, t: number) {
    const prevSec = Math.ceil(this.hubWeatherTimer);
    this.hubWeatherTimer -= dt;
    if (this.hubWeatherTimer <= 0) {
      this.cycleHubWeather(false);
    } else if (Math.ceil(this.hubWeatherTimer) !== prevSec) {
      this.emitStatsSnapshot();
    }

    const preset = this.getHubWeatherPreset(this.hubWeather);

    // Neon Storm Lightning Flash
    if (this.hubWeather === 'NEON_STORM') {
      this.hubWeatherLightningTimer -= dt;
      if (this.hubWeatherLightningTimer <= 0) {
        this.hubWeatherFlash = 1.0;
        this.hubWeatherLightningTimer = 2.6 + Math.random() * 3.8;
      }
    }
    if (this.hubWeatherFlash > 0) {
      this.hubWeatherFlash = Math.max(0, this.hubWeatherFlash - dt * 4.5);
    }

    const flashBoost = this.hubWeatherFlash;
    this._weatherBgTarget.setHex(preset.bgColor);
    if (flashBoost > 0) {
      this._weatherBgTarget.lerp(this._weatherKeyTarget.setHex(0x3b1d6a), flashBoost * 0.72);
    }
    if (this.scene.background instanceof THREE.Color) {
      this.scene.background.lerp(this._weatherBgTarget, Math.min(1, dt * 3.2));
    }

    if (this.scene.fog instanceof THREE.FogExp2) {
      this._weatherFogTarget.setHex(preset.fogColor);
      this.scene.fog.color.lerp(this._weatherFogTarget, Math.min(1, dt * 3.2));
      this.scene.fog.density = THREE.MathUtils.damp(this.scene.fog.density, preset.fogDensity, 3.0, dt);
    }

    this._weatherKeyTarget.setHex(preset.keyColor);
    this.keyLight.color.lerp(this._weatherKeyTarget, Math.min(1, dt * 3.2));
    this.keyLight.intensity = THREE.MathUtils.damp(
      this.keyLight.intensity,
      preset.keyIntensity + flashBoost * 2.6,
      12,
      dt
    );

    this._weatherRimTarget.setHex(preset.rimColor);
    this.rimLight.color.lerp(this._weatherRimTarget, Math.min(1, dt * 3.2));
    this.rimLight.intensity = THREE.MathUtils.damp(
      this.rimLight.intensity,
      preset.rimIntensity + flashBoost * 1.4,
      10,
      dt
    );

    this._weatherHemiSkyTarget.setHex(preset.hemiSky);
    this.hemiLight.color.lerp(this._weatherHemiSkyTarget, Math.min(1, dt * 3.2));
    this.hemiLight.intensity = THREE.MathUtils.damp(this.hemiLight.intensity, preset.hemiIntensity, 4, dt);

    const cx = this.rcRace.active ? this.rcRace.playerX : this.player.x;
    const cz = this.rcRace.active ? this.rcRace.playerZ : this.player.z;

    for (let i = 0; i < this.hubWeatherParticles.length; i++) {
      const wp = this.hubWeatherParticles[i];
      if (this.hubWeather === 'STATIC_HAZE') {
        wp.mesh.position.x += (wp.vx + Math.sin(t * 0.9 + i * 0.5) * 1.1) * dt;
        wp.mesh.position.z += (wp.vz + Math.cos(t * 0.8 + i * 0.3) * 1.1) * dt;
        wp.mesh.position.y += wp.vy * dt;
        wp.mesh.rotation.y += dt * 1.4;
      } else {
        wp.mesh.position.x += wp.vx * dt;
        wp.mesh.position.y += wp.vy * dt;
        wp.mesh.position.z += wp.vz * dt;
      }

      if (wp.mesh.position.y < 0.25) {
        wp.mesh.position.y = 22 + Math.random() * 5;
        wp.mesh.position.x = cx + (Math.random() - 0.5) * 132;
        wp.mesh.position.z = cz + (Math.random() - 0.5) * 132;
      }
      if (Math.abs(wp.mesh.position.x - cx) > 72) {
        wp.mesh.position.x = cx + (Math.random() - 0.5) * 124;
      }
      if (Math.abs(wp.mesh.position.z - cz) > 72) {
        wp.mesh.position.z = cz + (Math.random() - 0.5) * 124;
      }
    }
  }

  // --- Playable 3D RC Car Race Track vs 3 AI Bots ---
  public startRcRace() {
    if (!this.hubData || this.state !== 'HUB_MAP') return;
    if (this.player.hoverbikeMounted) this.dismountHoverbike();
    this.activeSportMode = 'NONE';
    this.isHubDialogOpen = false;

    const tr = this.hubData.rcTrack;
    const startS = 0.99;
    const startSp = this.sampleRcSpline(tr.samples, startS);

    this.rcRace.active = true;
    this.rcRace.phase = 'COUNTDOWN';
    this.rcRace.countdown = 3.0;
    this.rcRace.lastCountdownInt = 4;
    this.rcRace.raceTime = 0;
    this.rcRace.lapStartTime = 0;
    this.rcRace.bestLapTime = null;
    this.rcRace.playerX = startSp.x - startSp.nx * 1.45;
    this.rcRace.playerY = startSp.y + 0.07;
    this.rcRace.playerZ = startSp.z - startSp.nz * 1.45;
    this.rcRace.playerHeading = Math.atan2(startSp.tx, startSp.tz);
    this.chaseCamHeading = this.rcRace.playerHeading;
    this.chaseCamHeadingInit = true;
    this.camLookInitialized = false;
    this.rcRace.playerSpeed = 0;
    this.rcRace.playerLatVel = 0;
    this.rcRace.playerSteerVisual = 0;
    this.rcRace.playerRoll = 0;
    this.rcRace.playerPitch = 0;
    this.rcRace.playerSPrev = startS;
    this.rcRace.playerUnwrappedS = -0.01;
    this.rcRace.obstacleHitCd = 0;
    this.rcRace.playerLap = 1;
    this.rcRace.playerFinished = false;
    this.rcRace.playerFinishTime = null;
    this.rcRace.boostCharge = 100;
    this.rcRace.boostActiveTimer = 0;
    this.rcRace.lastResultText = null;
    this.rcRace.lastRewardCoins = 0;

    this.rcRace.bots = tr.botCars.map((b, idx) => {
      const bs = -0.012 * (idx + 1);
      const sp = this.sampleRcSpline(tr.samples, bs);
      b.mesh.position.set(sp.x + sp.nx * b.laneOffset, sp.y + 0.07, sp.z + sp.nz * b.laneOffset);
      b.mesh.rotation.order = 'YXZ';
      b.mesh.rotation.y = Math.atan2(sp.tx, sp.tz);
      b.mesh.rotation.x = -Math.asin(THREE.MathUtils.clamp(sp.ty, -0.85, 0.85));
      const botChassis = b.mesh.userData.chassis as THREE.Object3D | undefined;
      if (botChassis) botChassis.rotation.set(0, 0, 0);
      return {
        id: `bot-${idx}`,
        name: b.name,
        colorHex: b.colorHex,
        baseSpeed: b.baseSpeed,
        laneOffset: b.laneOffset,
        s: bs,
        lap: 1,
        finished: false,
        finishTime: null,
        wobblePhase: idx * 1.9,
        roll: 0,
        steerVisual: 0,
      };
    });

    tr.playerCar.position.set(this.rcRace.playerX, this.rcRace.playerY, this.rcRace.playerZ);
    tr.playerCar.rotation.order = 'YXZ';
    tr.playerCar.rotation.y = this.rcRace.playerHeading;
    tr.playerCar.rotation.x = -Math.asin(THREE.MathUtils.clamp(startSp.ty, -0.85, 0.85));
    const pChassis = tr.playerCar.userData.chassis as THREE.Object3D | undefined;
    if (pChassis) pChassis.rotation.set(0, 0, 0);

    // Position Santiago standing at the RC Control Console cheering
    this.player.x = 31.6;
    this.player.y = 0.35;
    this.player.z = -3.5;
    this.player.vx = 0;
    this.player.vz = 0;
    this.player.rcRaceActive = true;
    if (this.playerMesh) {
      this.playerMesh.position.set(this.player.x, this.player.y, this.player.z);
      this.playerMesh.rotation.y = Math.PI / 2;
    }

    this.callbacks.onMessage('🏎️ ¡CIRCUITO AÉREO & TIERRA 3D! Sube al Sky Loop y vuelve a la Plaza · [Shift/Espacio] Turbo', 'info');
    this.emitRcRaceSnapshot();
    this.emitStatsSnapshot();
  }

  public exitRcRace() {
    if (!this.rcRace.active) return;
    this.rcRace.active = false;
    this.player.rcRaceActive = false;
    const exitPos = this.hubData?.rcTrack.boothExitPos || { x: 29.2, z: -3.5 };
    this.player.x = exitPos.x;
    this.player.y = 0.03;
    this.player.z = exitPos.z;
    if (this.playerMesh) {
      this.playerMesh.position.set(this.player.x, this.player.y, this.player.z);
    }
    this.camLookInitialized = false;
    soundManager.playClick();
    this.emitRcRaceSnapshot();
    this.emitStatsSnapshot();
    this.callbacks.onMessage('Has salido de la cabina RC', 'info');
  }

  public triggerRcBoost() {
    if (!this.rcRace.active || this.rcRace.phase !== 'RACING') return;
    const nitroCost = Math.max(22, 38 - this.rcUpgrades.nitro * 3);
    if (this.rcRace.boostCharge < 22 || this.rcRace.boostActiveTimer > 0) return;
    this.rcRace.boostCharge = Math.max(0, this.rcRace.boostCharge - nitroCost);
    this.rcRace.boostActiveTimer = 1.25 + this.rcUpgrades.nitro * 0.22;
    soundManager.playRcBoost();
    this.spawnSparks(this.rcRace.playerX, this.rcRace.playerY + 0.25, this.rcRace.playerZ, 18, 0xfacc15);
    this.emitRcRaceSnapshot();
  }

  private emitRcRaceSnapshot() {
    if (!this.callbacks.onRcRaceUpdate) return;
    if (!this.rcRace.active) {
      this.callbacks.onRcRaceUpdate({
        active: false,
        phase: 'COUNTDOWN',
        countdown: 0,
        lap: 1,
        maxLaps: 3,
        position: 1,
        totalRacers: 4,
        playerSpeed: 0,
        playerAltitude: 0,
        boostCharge: 100,
        raceTime: 0,
        bestLapTime: null,
        lastResultText: null,
        lastRewardCoins: 0,
        standings: [],
      });
      return;
    }

    const playerProgress = this.rcRace.playerFinished
      ? 1000 - (this.rcRace.playerFinishTime || 0)
      : this.rcRace.playerUnwrappedS;

    const entries: Array<RcRaceRacerStatus & { sortScore: number }> = [
      {
        id: 'player',
        name: `${this.player.playerName || 'Santiago'} (RC)`,
        colorHex: '#00f0ff',
        isPlayer: true,
        lap: Math.min(this.rcRace.maxLaps, this.rcRace.playerLap),
        rank: 1,
        finished: this.rcRace.playerFinished,
        finishTimeSec: this.rcRace.playerFinishTime,
        sortScore: playerProgress,
      },
      ...this.rcRace.bots.map((b) => ({
        id: b.id,
        name: b.name,
        colorHex: b.colorHex,
        isPlayer: false,
        lap: Math.min(this.rcRace.maxLaps, b.lap),
        rank: 1,
        finished: b.finished,
        finishTimeSec: b.finishTime,
        sortScore: b.finished ? 1000 - (b.finishTime || 0) : b.s,
      })),
    ];

    entries.sort((a, b) => b.sortScore - a.sortScore);
    const standings: RcRaceRacerStatus[] = entries.map((e, i) => ({
      id: e.id,
      name: e.name,
      colorHex: e.colorHex,
      isPlayer: e.isPlayer,
      lap: e.lap,
      rank: i + 1,
      finished: e.finished,
      finishTimeSec: e.finishTimeSec,
    }));
    const playerRank = standings.find((s) => s.isPlayer)?.rank || 1;

    this.callbacks.onRcRaceUpdate({
      active: true,
      phase: this.rcRace.phase,
      countdown: Math.max(0, Math.ceil(this.rcRace.countdown)),
      lap: Math.min(this.rcRace.maxLaps, this.rcRace.playerLap),
      maxLaps: this.rcRace.maxLaps,
      position: playerRank,
      totalRacers: standings.length,
      playerSpeed: Math.round(Math.abs(this.rcRace.playerSpeed) * 7.6),
      playerAltitude: Math.max(0, Number((this.rcRace.playerY - 0.07).toFixed(1))),
      boostCharge: Math.round(this.rcRace.boostCharge),
      raceTime: Number(this.rcRace.raceTime.toFixed(1)),
      bestLapTime: this.rcRace.bestLapTime,
      lastResultText: this.rcRace.lastResultText,
      lastRewardCoins: this.rcRace.lastRewardCoins,
      standings,
    });
  }

  private updateRcRace(dt: number, t: number) {
    if (!this.hubData) return;
    const tr = this.hubData.rcTrack;
    const r = this.rcRace;
    const engMult = 1 + this.rcUpgrades.engine * 0.085;
    const nitroMult = 1 + this.rcUpgrades.nitro * 0.065;
    const handMult = 1 + this.rcUpgrades.handling * 0.085;
    const chassisKeep = Math.min(0.86, 0.52 + this.rcUpgrades.chassis * 0.085);

    this.updateHubAmbientLandmarks(t, dt, 1);

    if (r.phase === 'COUNTDOWN') {
      r.countdown -= dt;
      const cInt = Math.max(0, Math.ceil(r.countdown));
      if (cInt !== r.lastCountdownInt) {
        r.lastCountdownInt = cInt;
        soundManager.playRcCountdown(cInt === 0);
        this.emitRcRaceSnapshot();
      }
      if (r.countdown <= 0) {
        r.phase = 'RACING';
        r.countdown = 0;
        soundManager.playRcCountdown(true);
        this.emitRcRaceSnapshot();
      }
    } else if (r.phase === 'RACING') {
      r.raceTime += dt;
      r.boostCharge = Math.min(100, r.boostCharge + dt * (12 * (1 + this.rcUpgrades.nitro * 0.2)));
      if (r.boostActiveTimer > 0) r.boostActiveTimer = Math.max(0, r.boostActiveTimer - dt);
      if (r.obstacleHitCd > 0) r.obstacleHitCd = Math.max(0, r.obstacleHitCd - dt);

      // Player 3D RC Car Physics with Engine/Nitro/Handling/Chassis Upgrades
      let throttle = 0;
      let steer = 0;
      if (!this.isHubDialogOpen && !this.isControlsModalOpen) {
        if (this.isActionDown('moveForward')) throttle += 1;
        if (this.isActionDown('moveBackward')) throttle -= 0.6;
        if (this.isActionDown('moveLeft')) steer += 1;
        if (this.isActionDown('moveRight')) steer -= 1;
        if (Math.abs(this.virtualMoveZ) > 0.1) {
          throttle += this.virtualMoveZ < 0 ? -this.virtualMoveZ : -this.virtualMoveZ * 0.6;
        }
        if (Math.abs(this.virtualMoveX) > 0.1) {
          steer -= this.virtualMoveX;
        }
        throttle = THREE.MathUtils.clamp(throttle, -0.6, 1);
        steer = THREE.MathUtils.clamp(steer, -1, 1);
      }

      const maxSpeed = r.boostActiveTimer > 0 ? 31.5 * engMult * nitroMult : 22.8 * engMult;
      const targetSpd = throttle > 0 ? throttle * maxSpeed : throttle < 0 ? throttle * 9.5 : 0;
      const prevSpeed = r.playerSpeed;
      const accelDamp = (r.boostActiveTimer > 0 ? 8.2 : 6.0) * (1 + this.rcUpgrades.engine * 0.08);
      r.playerSpeed = THREE.MathUtils.damp(r.playerSpeed, targetSpd, throttle !== 0 ? accelDamp : 2.9, dt);
      r.playerSteerVisual = THREE.MathUtils.damp(r.playerSteerVisual, steer, 14, dt);

      const speedNorm = Math.min(1, Math.abs(r.playerSpeed) / 22);
      const turnFactor = Math.min(1, Math.abs(r.playerSpeed) / 3.0 + 0.42);
      const revSign = r.playerSpeed >= -0.3 ? 1 : -1;
      const angularVel = steer * (3.4 * handMult) * turnFactor * revSign;
      r.playerHeading += angularVel * dt;

      const driftRatio = Math.max(0.11, 0.24 - this.rcUpgrades.handling * 0.028);
      const slipTarget = -steer * speedNorm * Math.abs(r.playerSpeed) * driftRatio;
      r.playerLatVel = THREE.MathUtils.damp(r.playerLatVel, Math.abs(steer) > 0.2 ? slipTarget : 0, Math.abs(steer) > 0.2 ? 7.2 : 11.5, dt);

      const fx = Math.sin(r.playerHeading);
      const fz = Math.cos(r.playerHeading);
      const rx = fz;
      const rz = -fx;
      r.playerX += (fx * r.playerSpeed + rx * r.playerLatVel) * dt;
      r.playerZ += (fz * r.playerSpeed + rz * r.playerLatVel) * dt;

      // Nearest 3D Spline Projection (y-weighted to separate Sky Loop bridges from Ground track)
      let bestIdx = 0;
      let bestDistSq = Infinity;
      for (let i = 0; i < tr.samples.length; i++) {
        const sp = tr.samples[i];
        const dyW = (r.playerY - sp.y) * 2.4;
        const dSq = (r.playerX - sp.x) * (r.playerX - sp.x) + dyW * dyW + (r.playerZ - sp.z) * (r.playerZ - sp.z);
        if (dSq < bestDistSq) {
          bestDistSq = dSq;
          bestIdx = i;
        }
      }

      const nearest = tr.samples[bestIdx];
      r.playerY = THREE.MathUtils.damp(r.playerY, nearest.y + 0.07, 24, dt);

      const dx = r.playerX - nearest.x;
      const dz = r.playerZ - nearest.z;
      const latDist = dx * nearest.nx + dz * nearest.nz;
      const fwdDist = dx * nearest.tx + dz * nearest.tz;
      const maxLat = tr.halfWidth - 0.36;
      if (Math.abs(latDist) > maxLat) {
        const clampedLat = THREE.MathUtils.clamp(latDist, -maxLat, maxLat);
        r.playerX = nearest.x + nearest.tx * fwdDist + nearest.nx * clampedLat;
        r.playerZ = nearest.z + nearest.tz * fwdDist + nearest.nz * clampedLat;
        r.playerSpeed *= Math.min(0.95, 0.88 + this.rcUpgrades.chassis * 0.015);
        r.playerLatVel *= 0.4;
      }

      // 3D Track Obstacles Collision (Cones, Chicane Barriers, Hazard Drums across Sky & Ground)
      for (const obs of tr.obstacles) {
        if (Math.abs(r.playerY - obs.y) > 1.8) continue;
        const odx = r.playerX - obs.x;
        const odz = r.playerZ - obs.z;
        const oDist = Math.hypot(odx, odz) || 0.001;
        const minD = obs.radius + 0.48;
        if (oDist < minD) {
          const nxObs = odx / oDist;
          const nzObs = odz / oDist;
          r.playerX = obs.x + nxObs * (minD + 0.06);
          r.playerZ = obs.z + nzObs * (minD + 0.06);
          if (r.obstacleHitCd <= 0) {
            r.obstacleHitCd = 0.42;
            r.playerSpeed *= chassisKeep;
            r.playerLatVel *= 0.35;
            soundManager.playRimClang();
            this.spawnSparks(obs.x, obs.y + 0.35, obs.z, 14, 0xf97316);
          }
        }
      }

      // 3D Green Boost Strips on Ground & Sky Bridges
      for (const pad of tr.boostStrips) {
        if (Math.abs(r.playerY - pad.y) < 1.8 && Math.hypot(r.playerX - pad.x, r.playerZ - pad.z) < 2.25) {
          if (r.boostActiveTimer <= 0.45) {
            r.boostActiveTimer = 1.05 + this.rcUpgrades.nitro * 0.16;
            r.boostCharge = Math.min(100, r.boostCharge + 35);
            soundManager.playRcBoost();
            this.spawnSparks(pad.x, pad.y + 0.25, pad.z, 14, 0x10b981);
          }
        }
      }

      // Continuous Normalized Spline Progress
      const currS =
        (((bestIdx + fwdDist / Math.max(0.1, tr.avgSegLen)) / tr.samples.length) % 1 + 1) % 1;
      let dS = currS - r.playerSPrev;
      if (dS > 0.5) dS -= 1;
      if (dS < -0.5) dS += 1;
      r.playerSPrev = currS;
      r.playerUnwrappedS += dS;

      const completedLaps = Math.max(0, Math.floor(r.playerUnwrappedS));
      if (completedLaps + 1 > r.playerLap) {
        const lapDur = Number((r.raceTime - r.lapStartTime).toFixed(2));
        r.lapStartTime = r.raceTime;
        if (r.bestLapTime === null || lapDur < r.bestLapTime) {
          r.bestLapTime = lapDur;
        }
        r.playerLap = completedLaps + 1;
        if (r.playerLap > r.maxLaps && !r.playerFinished) {
          r.playerFinished = true;
          r.playerFinishTime = Number(r.raceTime.toFixed(2));
          r.phase = 'FINISHED';

          const rankNow = 1 + r.bots.filter((b) => b.finished).length;
          const reward = rankNow === 1 ? 140 : rankNow === 2 ? 75 : rankNow === 3 ? 40 : 20;
          r.lastRewardCoins = reward;
          r.lastResultText =
            rankNow === 1
              ? `🏆 ¡1° LUGAR CAMPEÓN RC 3D! +${reward} 🪙`
              : `🏁 ¡FINALIZASTE EN ${rankNow}° LUGAR! +${reward} 🪙`;

          this.player.coins += reward;
          this.player.score += reward * 6;
          if (rankNow === 1) {
            this.rcWins += 1;
            this.player.rcWins = this.rcWins;
            this.incrementContractProgress('RC_CHAMPION', 1);
            soundManager.playCasinoWin(true);
            this.triggerPlazaFireworks(5);
          } else {
            soundManager.playVictory();
          }
          this.evaluateAchievements(true);
          this.emitStatsSnapshot();
          this.callbacks.onMessage(r.lastResultText, rankNow === 1 ? 'success' : 'info');
        } else {
          soundManager.playRingPass(r.playerLap - 1);
          this.callbacks.onMessage(`🏎️ Vuelta ${r.playerLap}/${r.maxLaps} · Tiempo vuelta: ${lapDur}s`, 'info');
        }
      }

      // Slope Pitch, Suspension Roll, Steering Pivots, Wheel Spin & Nitro Flames
      const accelDelta = (r.playerSpeed - prevSpeed) / Math.max(0.008, dt);
      r.playerRoll = THREE.MathUtils.damp(r.playerRoll, -r.playerSteerVisual * speedNorm * 0.19, 10, dt);
      r.playerPitch = THREE.MathUtils.damp(
        r.playerPitch,
        THREE.MathUtils.clamp(-accelDelta * 0.006 - (r.boostActiveTimer > 0 ? 0.06 : 0), -0.14, 0.14),
        10,
        dt
      );
      const slopePitch = -Math.asin(THREE.MathUtils.clamp(nearest.ty, -0.85, 0.85));

      tr.playerCar.position.set(r.playerX, r.playerY, r.playerZ);
      tr.playerCar.rotation.order = 'YXZ';
      tr.playerCar.rotation.y = r.playerHeading + r.playerSteerVisual * speedNorm * 0.12;
      tr.playerCar.rotation.x = THREE.MathUtils.damp(tr.playerCar.rotation.x, slopePitch, 14, dt);
      const pChassis = tr.playerCar.userData.chassis as THREE.Object3D | undefined;
      if (pChassis) {
        pChassis.rotation.z = r.playerRoll;
        pChassis.rotation.x = r.playerPitch;
      }
      const pSteerPivots = tr.playerCar.userData.frontSteerPivots as THREE.Group[] | undefined;
      if (pSteerPivots) {
        pSteerPivots.forEach((pv) => {
          pv.rotation.y = r.playerSteerVisual * 0.48;
        });
      }
      const wheels = tr.playerCar.userData.wheels as THREE.Object3D[] | undefined;
      if (wheels) {
        wheels.forEach((w) => {
          w.rotation.x += r.playerSpeed * dt * 2.8;
        });
      }
      const pFlames = tr.playerCar.userData.flames as THREE.Mesh[] | undefined;
      if (pFlames) {
        const showFlame = r.boostActiveTimer > 0 || (throttle > 0.25 && r.playerSpeed > 6);
        const fScale = r.boostActiveTimer > 0 ? 1.85 + Math.sin(t * 42) * 0.35 : 0.78 + Math.sin(t * 28) * 0.15;
        pFlames.forEach((fm) => {
          fm.visible = showFlame;
          fm.scale.set(r.boostActiveTimer > 0 ? 1.25 : 0.85, r.boostActiveTimer > 0 ? 1.25 : 0.85, fScale);
        });
      }
      if ((r.boostActiveTimer > 0 || (Math.abs(r.playerLatVel) > 2.2 && r.playerSpeed > 12)) && Math.random() < 0.55) {
        this.spawnSparks(r.playerX - fx * 0.7, r.playerY + 0.12, r.playerZ - fz * 0.7, 2, r.boostActiveTimer > 0 ? 0xfacc15 : 0x38bdf8);
      }

      // Update 3 AI Bot Cars along the 3D Sky-Ground-Sky Track
      const nSamples = tr.samples.length;
      r.bots.forEach((b, idx) => {
        if (b.finished) return;
        const wrappedS = ((b.s % 1) + 1) % 1;
        const sIdx = Math.floor(wrappedS * nSamples) % nSamples;
        const aheadIdx = (sIdx + 5) % nSamples;
        const sNow = tr.samples[sIdx];
        const sAhead = tr.samples[aheadIdx];
        const cornerDot = THREE.MathUtils.clamp(sNow.tx * sAhead.tx + sNow.tz * sAhead.tz, -1, 1);
        const cornerCross = sNow.tx * sAhead.tz - sNow.tz * sAhead.tx;
        const cornerSlow = THREE.MathUtils.lerp(0.68, 1.06, Math.max(0, cornerDot));

        const speedS = b.baseSpeed * 0.92 * cornerSlow * (1 + Math.sin(t * 1.5 + b.wobblePhase) * 0.08);
        b.s += speedS * dt;
        const bCompleted = Math.floor(b.s);
        b.lap = Math.min(r.maxLaps, Math.max(1, bCompleted + 1));
        if (bCompleted >= r.maxLaps) {
          b.finished = true;
          b.finishTime = Number(r.raceTime.toFixed(2));
        }

        const sp = this.sampleRcSpline(tr.samples, b.s);
        const weave = Math.sin(b.s * Math.PI * 12 + b.wobblePhase) * 0.65;
        const lat = THREE.MathUtils.clamp(b.laneOffset + weave, -tr.halfWidth + 0.72, tr.halfWidth - 0.72);
        const bx = sp.x + sp.nx * lat;
        const by = sp.y + 0.07;
        const bz = sp.z + sp.nz * lat;

        const targetSteer = THREE.MathUtils.clamp(-cornerCross * 2.1, -0.9, 0.9);
        b.steerVisual = THREE.MathUtils.damp(b.steerVisual, targetSteer, 8, dt);
        b.roll = THREE.MathUtils.damp(b.roll, -b.steerVisual * 0.16, 8, dt);

        const mesh = tr.botCars[idx]?.mesh;
        if (mesh) {
          mesh.position.set(bx, by, bz);
          mesh.rotation.order = 'YXZ';
          mesh.rotation.y = Math.atan2(sp.tx, sp.tz);
          mesh.rotation.x = -Math.asin(THREE.MathUtils.clamp(sp.ty, -0.85, 0.85));
          const bChassis = mesh.userData.chassis as THREE.Object3D | undefined;
          if (bChassis) {
            bChassis.rotation.z = b.roll;
            bChassis.rotation.x = -0.04;
          }
          const bPivots = mesh.userData.frontSteerPivots as THREE.Group[] | undefined;
          if (bPivots) {
            bPivots.forEach((pv) => {
              pv.rotation.y = b.steerVisual * 0.45;
            });
          }
          const bWheels = mesh.userData.wheels as THREE.Object3D[] | undefined;
          if (bWheels) {
            bWheels.forEach((w) => {
              w.rotation.x += speedS * 260 * dt;
            });
          }
          const bFlames = mesh.userData.flames as THREE.Mesh[] | undefined;
          if (bFlames) {
            bFlames.forEach((fm) => {
              fm.visible = true;
              fm.scale.set(0.9, 0.9, 0.8 + Math.sin(t * 32 + idx) * 0.22);
            });
          }
        }

        // Soft 3D car-to-car bumper interaction
        if (Math.abs(r.playerY - by) < 1.8) {
          const pbdx = r.playerX - bx;
          const pbz = r.playerZ - bz;
          const pbDist = Math.hypot(pbdx, pbz) || 0.001;
          if (pbDist < 0.96) {
            const push = (0.96 - pbDist) * 0.5;
            r.playerX += (pbdx / pbDist) * push;
            r.playerZ += (pbz / pbDist) * push;
          }
        }
      });

      if (Math.floor(t * 8) !== Math.floor((t - dt) * 8)) {
        this.emitRcRaceSnapshot();
      }
    }

    // Update particles & Silky Elevation-Following 3D RC Chase Camera
    this.updateParticles(dt, t);

    if (!this.chaseCamHeadingInit) {
      this.chaseCamHeading = r.playerHeading;
      this.chaseCamHeadingInit = true;
    } else {
      this.chaseCamHeading = this.dampAngle(this.chaseCamHeading, r.playerHeading, 6.2, dt);
    }
    const effRcHeading = this.chaseCamHeading + this.camYawOffset;
    const fwdX = Math.sin(effRcHeading);
    const fwdZ = Math.cos(effRcHeading);
    const carFwdX = Math.sin(r.playerHeading);
    const carFwdZ = Math.cos(r.playerHeading);
    const camDist = (r.boostActiveTimer > 0 ? 9.2 : 8.2) * this.camZoomDist;
    const camHeight = r.playerY + (r.boostActiveTimer > 0 ? 5.2 : 4.8) * this.camZoomDist + this.camPitchOffset * 4.5;
    this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, r.playerX - fwdX * camDist, 8.2, dt);
    this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, camHeight, 8.2, dt);
    this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, r.playerZ - fwdZ * camDist, 8.2, dt);
    if (!this.camLookInitialized) {
      _camLookSmooth.set(r.playerX + carFwdX * 5.2, r.playerY + 0.85, r.playerZ + carFwdZ * 5.2);
      this.camLookInitialized = true;
    } else {
      _camLookSmooth.x = THREE.MathUtils.damp(_camLookSmooth.x, r.playerX + carFwdX * 5.2, 13, dt);
      _camLookSmooth.y = THREE.MathUtils.damp(_camLookSmooth.y, r.playerY + 0.85, 13, dt);
      _camLookSmooth.z = THREE.MathUtils.damp(_camLookSmooth.z, r.playerZ + carFwdZ * 5.2, 13, dt);
    }
    this.camera.lookAt(_camLookSmooth);
  }
}
