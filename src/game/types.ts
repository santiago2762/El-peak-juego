/**
 * Game Types and Configurations for Vanguardia Cyber: Protocolo Apex
 */

export type GameState =
  | 'TITLE'
  | 'HUB_MAP'
  | 'PLAYING'
  | 'STORY_MODE'
  | 'PAUSED'
  | 'SHOP'
  | 'GAMEOVER'
  | 'VICTORY';

export type CombatMode = 'SECTOR' | 'BOSS_RUSH' | 'SURVIVAL';

export type DroneSkinId =
  | 'SENTINEL_CYAN'
  | 'SOLAR_FALCON'
  | 'PHANTOM_ROSE'
  | 'APEX_GOLD'
  | 'CRYO_OWL'
  | 'TITAN_SERAPH';

export interface CompanionDroneInfo {
  id: DroneSkinId;
  name: string;
  tag: string;
  cost: number;
  bodyColor: number;
  glowColor: number;
  accentHex: string;
  damageBonus: number;
  fireRateBonus: number;
  magnetBonus: number;
  weaponType?: WeaponType;
  shieldRegenAmount?: number;
  perkDescription: string;
}

export type HubInteractableId =
  | 'SHOP_KIOSK'
  | 'SHOE_SHOP'
  | 'CASINO'
  | 'UPGRADE_LAB'
  | 'HOVERBIKE_DOCK'
  | 'SOCCER_COURT'
  | 'BASKET_COURT'
  | 'NPC_COMMANDER'
  | 'NPC_MEDIC'
  | 'NPC_COACH'
  | 'NPC_DJ'
  | 'NPC_MECHANIC'
  | 'MISSION_PORTAL'
  | 'ACHIEVEMENTS_HALL'
  | 'RC_TRACK'
  | 'STORY_ARCHIVE'
  | 'NEXUS_CAFE'
  | 'WISHING_FOUNTAIN'
  | 'PARKOUR_CHEST';

export type CyberAchievementId =
  | 'FIRST_BLOOD'
  | 'MINIBOSS_HUNTER'
  | 'BOSS_SLAYER'
  | 'SECTOR_40_CHAMPION'
  | 'SCORE_5K'
  | 'SCORE_25K'
  | 'STADIUM_ACE'
  | 'CASINO_HIGHROLLER'
  | 'BIO_ENGINEER'
  | 'REALITY_BREAKER'
  | 'STREAK_MASTER'
  | 'RING_RUNNER'
  | 'SURVIVAL_LEGEND'
  | 'ARSENAL_COLLECTOR'
  | 'RC_GRAND_PRIX'
  | 'PARKOUR_SUMMIT';

export type AchievementEmblemKind =
  | 'CROSSHAIR'
  | 'GUARDIAN_COIL'
  | 'BOSS_CROWN'
  | 'SERAPH_WINGS'
  | 'STAR_PYRAMID'
  | 'HELIX_TROPHY'
  | 'STADIUM_SPHERE'
  | 'ROYAL_DIAMOND'
  | 'DNA_RING'
  | 'REALITY_PRISM';

export interface CyberAchievementDef {
  id: CyberAchievementId;
  title: string;
  subtitle: string;
  description: string;
  category: 'COMBAT' | 'SCORE' | 'HUB';
  hologramColor: number;
  accentHex: string;
  emblemKind: AchievementEmblemKind;
  rewardCoins: number;
}

export type PlayerUpgradeKey =
  | 'vitality'
  | 'shieldCore'
  | 'firepower'
  | 'fireRate'
  | 'agility'
  | 'luckMagnet';

export type PlayerUpgrades = Record<PlayerUpgradeKey, number>;

export interface PlayerUpgradeConfig {
  key: PlayerUpgradeKey;
  name: string;
  shortTag: string;
  description: string;
  bonusPerLevel: string;
  costs: number[];
  maxLevel: number;
  accentColor: string;
}

export type RcUpgradeKey = 'engine' | 'nitro' | 'handling' | 'chassis';

export type RcUpgrades = Record<RcUpgradeKey, number>;

export interface RcUpgradeConfig {
  key: RcUpgradeKey;
  name: string;
  shortTag: string;
  description: string;
  bonusPerLevel: string;
  costs: number[];
  maxLevel: number;
  accentColor: string;
}

export interface BossHudSnapshot {
  hp: number;
  maxHp: number;
  name: string;
  shield?: number;
  maxShield?: number;
  phase?: 1 | 2 | 3;
  bossKey?: string;
  activeAttackLabel?: string;
  isStaggered?: boolean;
}

export interface HubNearbyTarget {
  id: HubInteractableId;
  title: string;
  actionLabel: string;
  subtitle: string;
}

export type HubSportMode = 'NONE' | 'SOCCER_PENALTY' | 'BASKET_SHOOTOUT';

export interface HubSportsState {
  soccerGoals: number;
  soccerSaves: number;
  basketPoints: number;
  nearbyBall: 'SOCCER' | 'BASKET' | null;
  activeMode: HubSportMode;
  phase: 'AIM_HEIGHT' | 'AIM_POWER' | 'IN_FLIGHT' | 'RESULT';
  heightGauge: number;
  powerGauge: number;
  lockedHeight: number;
  lockedPower: number;
  aimOffset: number;
  basketZoneLabel: string;
  basketIsThree: boolean;
  lastResultText: string | null;
  lastResultSuccess: boolean | null;
  isTournament?: boolean;
  wager?: number;
  tournamentShotsTaken?: number;
  tournamentShotsMax?: number;
  tournamentScore?: number;
  tournamentTimeLeft?: number;
}

export interface ShoeInfo {
  id: string;
  name: string;
  styleTag: string;
  cost: number;
  primaryColor: number;
  soleGlowColor: number;
  unlocked: boolean;
  speedBonus: number;
  jumpBonus: number;
  kickMultiplier: number;
  extraJump?: boolean;
  casinoExclusive?: boolean;
  casinoTier?: 'NORMAL' | 'PREMIUM';
  perkDescription: string;
}

export type ControlAction =
  | 'moveLeft'
  | 'moveRight'
  | 'moveForward'
  | 'moveBackward'
  | 'crouch'
  | 'jump'
  | 'shoot'
  | 'bomb'
  | 'cycleWeapon'
  | 'reload'
  | 'interact';

export type ControlBindings = Record<ControlAction, string>;

export type TouchControlsMode = 'AUTO' | 'ON' | 'OFF';
export type TouchMovementStyle = 'JOYSTICK' | 'DPAD';
export type TouchScaleSize = 'COMPACT' | 'IPAD' | 'LARGE';

export interface TouchControlsSettings {
  mode: TouchControlsMode;
  movementStyle: TouchMovementStyle;
  scale: TouchScaleSize;
  opacity: number;
}

export type WeaponType =
  | 'PISTOL'
  | 'SMG'
  | 'BLASTER'
  | 'SPREAD'
  | 'RAIL'
  | 'ROCKET'
  | 'TESLA_BEAM'
  | 'PLASMA_CANNON'
  | 'ANTIMATTER'
  | 'GAMMA_RAY'
  | 'QUANTUM_DEVASTATOR'
  | 'CASINO_JACKPOT'
  | 'CASINO_ROYAL_FLUSH'
  | 'CASINO_MIDAS_OMEGA'
  | 'CHAIN_VOLT'
  | 'CRYO_SHARD'
  | 'GRAV_PULSE'
  | 'SOLAR_FLARE';

export type BgmTrackId = 'ORBITAL' | 'COMBAT_SYNTH' | 'CHILL_PLAZA' | 'BOSS_HYPER';

export type HubWeatherType = 'ACID_RAIN' | 'NEON_STORM' | 'STATIC_HAZE';

export type ArenaMutatorId =
  | 'NONE'
  | 'LUNAR_GRAVITY'
  | 'HYPER_SPEED'
  | 'DOUBLE_CREDITS'
  | 'GLASS_CANNON';

export interface ArenaMutatorDef {
  id: ArenaMutatorId;
  name: string;
  shortTag: string;
  description: string;
  accentHex: string;
}

export type CombatPowerupKind =
  | 'OVERDRIVE'
  | 'MAGNET_SURGE'
  | 'INVULN_PRISM'
  | 'APEX_BATTERY';

export interface CombatPowerupEntity {
  id: number;
  kind: CombatPowerupKind;
  x: number;
  y: number;
  z: number;
  life: number;
  mesh: any;
  collected: boolean;
}

export interface AllyTurretEntity {
  id: number;
  x: number;
  y: number;
  z: number;
  activeTimer: number;
  maxActiveTimer: number;
  shootCooldown: number;
  mesh: any;
}

export type VanguardContractId =
  | 'HUNTER_KILLS'
  | 'STADIUM_PRO'
  | 'PARRY_ACE'
  | 'RING_MASTER'
  | 'GALLERY_SHARPSHOOTER'
  | 'SECTOR_CONQUEROR'
  | 'RC_CHAMPION'
  | 'EXPLORER_PLAZA';

export interface VanguardContractDef {
  id: VanguardContractId;
  title: string;
  description: string;
  target: number;
  rewardCoins: number;
  accentHex: string;
}

export interface WeaponInfo {
  id: WeaponType;
  name: string;
  category: string;
  description: string;
  damage: number;
  fireRateCooldown: number;
  bulletSpeed: number;
  cost: number;
  unlocked: boolean;
  color: number;
  coreColor: number;
  glowColor: string;
  hasShellCasings: boolean;
  gravityEffect: number;
  penetrating?: boolean;
  isExplosive?: boolean;
  isContinuous?: boolean;
  burstCount?: number;
  chainCount?: number;
  slowDuration?: number;
  burnDps?: number;
  gravityPullRadius?: number;
  casinoExclusive?: boolean;
  casinoTier?: 'NORMAL' | 'PREMIUM';
}

export interface SuitInfo {
  id: string;
  name: string;
  role: string;
  category: 'BASICO' | 'TRADICIONAL' | 'AVANZADA' | 'FUTURISTA' | 'APEX_SUPREMO';
  cost: number;
  color: number;
  accentColor: number;
  unlocked: boolean;
  bonusHp: number;
  speedMultiplier: number;
  jumpMultiplier: number;
  damageMultiplier: number;
  extraBombs: number;
  magnetRadius?: number;
  canTripleJump?: boolean;
  canQuadJump?: boolean;
  hpRegenRate?: number;
  explosiveBullets?: boolean;
  coinBonusMultiplier?: number;
  dashCooldownMultiplier?: number;
  extraDashInvuln?: number;
  specialAccessory?: string;
  casinoExclusive?: boolean;
  casinoTier?: 'NORMAL' | 'PREMIUM';
  perkDescription: string;
}

export interface PlayerStats {
  playerName: string;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  speed: number;
  jumpPower: number;
  grounded: boolean;
  isCrouching: boolean;
  canDoubleJump: boolean;
  jumpsRemaining: number;
  maxJumps: number;
  hp: number;
  maxHp: number;
  shield: number;
  maxShield: number;
  facing: 1 | -1;
  facingX: number;
  facingZ: number;
  bombsCount: number;
  maxBombs: number;
  coins: number;
  score: number;
  coinCombo: number;
  comboTimer: number;
  currentSuitId: string;
  currentShoeId: string;
  currentWeapon: WeaponType;
  unlockedWeapons: WeaponType[];
  upgrades: PlayerUpgrades;
  rcUpgrades?: RcUpgrades;
  dashCooldown: number;
  dashMaxCooldown: number;
  invincibleTimer: number;
  shootCooldown: number;
  apexCharge: number;
  apexActiveTimer: number;
  combatMode: CombatMode;
  bossRushIndex: number;
  bossRushTotal: number;
  survivalWave: number;
  hoverbikeMounted: boolean;
  hoverbikeTurbo: boolean;
  hoverbikeSpeed: number;
  activeDroneId: DroneSkinId;
  unlockedDrones: DroneSkinId[];
  droneLevel: number;
  killStreak?: number;
  lastRankGrade?: 'S' | 'A' | 'B';
  lastRankBonus?: number;
  activeMutator?: ArenaMutatorId;
  overdriveTimer?: number;
  magnetSurgeTimer?: number;
  invulnPrismTimer?: number;
  parriesCount?: number;
  stuntRingsCleared?: number;
  stuntRingsTotal?: number;
  shootingGalleryScore?: number;
  bgmTrack?: BgmTrackId;
  rcRaceActive?: boolean;
  rcWins?: number;
  cafeSpeedTimer?: number;
  parkourChestsClaimed?: number;
  hubWeather?: HubWeatherType;
  hubWeatherTimeLeft?: number;
  ammo?: number;
  maxAmmo?: number;
  reloading?: boolean;
  reloadProgress?: number;
  weaponHeat?: number;
}

export type EnemyType = 'SKULL' | 'DRONE' | 'BOSS' | 'MINIBOSS';

export interface EnemyData {
  id: number;
  type: EnemyType;
  bossKey?: string;
  name?: string;
  x: number;
  y: number;
  z: number;
  hp: number;
  maxHp: number;
  vx: number;
  vy: number;
  vz: number;
  patrolMinX: number;
  patrolMaxX: number;
  patrolMinZ: number;
  patrolMaxZ: number;
  shootCooldown: number;
  meshGroup: any;
  damage: number;
  points: number;
  isDead?: boolean;
  slowTimer?: number;
  burnTimer?: number;
  burnDps?: number;
  bossPhase?: 1 | 2 | 3;
  bossShield?: number;
  maxBossShield?: number;
  attackState?: 'IDLE' | 'TELEGRAPH' | 'EXECUTING' | 'STAGGERED';
  attackTimer?: number;
  attackKind?: 'CHARGE' | 'MORTAR' | 'SPIRAL' | 'SHOCK_WAVE' | 'SUMMON';
  activePattern?: 'CHARGE' | 'MORTAR' | 'SPIRAL' | 'SHOCK_WAVE' | 'SUMMON';
  attackLabel?: string;
  chargeDirX?: number;
  chargeDirZ?: number;
  patternCd?: number;
  summonCount?: number;
}

export interface PlatformData {
  x: number;
  y: number;
  z: number;
  w: number;
  h: number;
  d: number;
  color?: number;
  isMoving?: boolean;
  moveRangeX?: number;
  moveRangeY?: number;
  moveRangeZ?: number;
  moveSpeed?: number;
  baseX?: number;
  baseY?: number;
  baseZ?: number;
}

export interface LaserGateData {
  x: number;
  y: number;
  z: number;
  w: number;
  d: number;
  clearanceY: number;
  orientation?: 'X' | 'Z';
  pulsePhase?: number;
}

export interface CoverBlockData {
  x: number;
  y: number;
  z: number;
  w: number;
  h: number;
  d: number;
}

export interface ExplosiveBarrelData {
  id?: number;
  x: number;
  y: number;
  z: number;
  kind?: 'PLASMA' | 'CRYO';
  exploded?: boolean;
  mesh?: any;
}

export interface JumpPadData {
  x: number;
  y: number;
  z: number;
  boostY?: number;
  mesh?: any;
}

export interface ArenaTeleporterData {
  id: string;
  x: number;
  y: number;
  z: number;
  targetX: number;
  targetY: number;
  targetZ: number;
  color?: number;
  mesh?: any;
}

export interface HealingZoneData {
  x: number;
  y: number;
  z: number;
  radius: number;
  healPerSec: number;
  shieldPerSec: number;
  mesh?: any;
}

export interface SupplyCrateData {
  id: number;
  x: number;
  y: number;
  z: number;
  hp: number;
  broken?: boolean;
  rewardKind?: 'COINS' | 'HP' | 'POWERUP';
  mesh?: any;
}

export interface SpeedPadData {
  x: number;
  y: number;
  z: number;
  dirX: number;
  dirZ: number;
  boostSpeed?: number;
  mesh?: any;
}

export interface RcRaceRacerStatus {
  id: string;
  name: string;
  colorHex: string;
  isPlayer: boolean;
  lap: number;
  rank: number;
  finished: boolean;
  finishTimeSec: number | null;
}

export interface RcRaceState {
  active: boolean;
  phase: 'COUNTDOWN' | 'RACING' | 'FINISHED';
  countdown: number;
  lap: number;
  maxLaps: number;
  position: number;
  totalRacers: number;
  playerSpeed: number;
  boostCharge: number;
  raceTime: number;
  bestLapTime: number | null;
  lastResultText: string | null;
  lastRewardCoins: number;
  playerAltitude?: number;
  standings: RcRaceRacerStatus[];
}

export interface Projectile {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  damage: number;
  isEnemy: boolean;
  weaponType?: WeaponType;
  life: number;
  maxLife: number;
  mesh: any;
  penetrating?: boolean;
  gravity?: number;
  trailParticles?: boolean;
  isExplosive?: boolean;
}

export interface ShellCasing {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  rotX: number;
  rotY: number;
  rotZ: number;
  vRotX: number;
  vRotY: number;
  life: number;
  mesh: any;
}

export interface BombEntity {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  timer: number;
  mesh: any;
}

export type CoinType = 'BIT' | 'GEAR' | 'CORE';

export interface CoinEntity {
  id: number;
  type: CoinType;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  value: number;
  mesh: any;
  collected: boolean;
  isMagnetized?: boolean;
}

export interface HealthPackEntity {
  id: number;
  x: number;
  y: number;
  z: number;
  healAmount: number;
  mesh: any;
  collected: boolean;
}

export interface ShieldPackEntity {
  id: number;
  x: number;
  y: number;
  z: number;
  shieldAmount: number;
  mesh: any;
  collected: boolean;
}

export type ArenaFormat =
  | 'HACK_NODES'
  | 'PURGE_SWARM'
  | 'CORE_EXTRACTION'
  | 'SKY_BRIDGE'
  | 'REACTOR_CORE'
  | 'GAUNTLET_LABYRINTH'
  | 'BOSS_COLISEUM';

export interface ArenaNodeConfig {
  id: string;
  x: number;
  y: number;
  z: number;
  kind: 'NODE' | 'KEY';
  label?: string;
  hp?: number;
}

export interface ArenaNodeEntity {
  id: string;
  x: number;
  y: number;
  z: number;
  kind: 'NODE' | 'KEY';
  label: string;
  hp: number;
  maxHp: number;
  captureProgress: number;
  completed: boolean;
  mesh: any;
}

export interface ActiveCombatObjective {
  format: ArenaFormat;
  formatLabel: string;
  sectorTitle: string;
  loreSnippet: string;
  threatSummary: string;
  current: number;
  target: number;
  wave: number;
  maxWaves: number;
  portalUnlocked: boolean;
  detailText: string;
  speakerName?: string;
  radioLine?: string;
}

export interface LevelConfig {
  sector: number;
  title: string;
  subtitle: string;
  objectiveText: string;
  arenaFormat?: ArenaFormat;
  arenaFormatLabel?: string;
  actNumber?: number;
  actName?: string;
  loreBrief?: string;
  threatSummary?: string;
  arenaWidth?: number;
  arenaDepth?: number;
  arenaNodes?: ArenaNodeConfig[];
  reinforcementWaves?: number;
  themeColor: number;
  skyColor: number;
  fogDensity: number;
  terminalX: number;
  terminalY: number;
  terminalZ?: number;
  platforms: PlatformData[];
  laserGates?: LaserGateData[];
  coverBlocks?: CoverBlockData[];
  barrels?: ExplosiveBarrelData[];
  jumpPads?: JumpPadData[];
  teleporters?: ArenaTeleporterData[];
  healingZones?: HealingZoneData[];
  supplyCrates?: SupplyCrateData[];
  speedPads?: SpeedPadData[];
  enemies: Array<{
    type: EnemyType;
    bossKey?: string;
    x: number;
    y: number;
    z?: number;
    patrolMinX: number;
    patrolMaxX: number;
    patrolMinZ?: number;
    patrolMaxZ?: number;
    hpBonus?: number;
    name?: string;
  }>;
  coins: Array<{ x: number; y: number; z?: number; type?: CoinType; value?: number }>;
  healthPacks?: Array<{ x: number; y: number; z?: number; healAmount?: number }>;
  shieldPacks?: Array<{ x: number; y: number; z?: number; shieldAmount?: number }>;
}

export type OperatorBadge = 'APEX' | 'STRIKER' | 'ENGINEER' | 'CYBER';

export interface OperatorProfile {
  id: string;
  name: string;
  pin?: string;
  badge: OperatorBadge;
  createdAt: number;
  lastLoginAt: number;
  coins: number;
  score: number;
  pendingSector: number;
  currentSuitId: string;
  currentShoeId: string;
  currentWeapon: WeaponType;
  unlockedSuits: string[];
  unlockedShoes: string[];
  unlockedWeapons: WeaponType[];
  upgrades: PlayerUpgrades;
  soccerGoals: number;
  basketPoints: number;
  storyUnlocked?: boolean;
  storyCompleted?: boolean;
  storyChapter?: number;
  unlockedAchievements?: CyberAchievementId[];
  enemiesDefeated?: number;
  minibossesDefeated?: number;
  bossesDefeated?: number;
  casinoWins?: number;
  unlockedDrones?: DroneSkinId[];
  activeDroneId?: DroneSkinId;
  droneLevel?: number;
  bestSurvivalWave?: number;
  bestSurvivalScore?: number;
  bossRushWins?: number;
  bestBossRushTimeSec?: number | null;
  parriesCount?: number;
  ringsCircuitDone?: number;
  shootingGalleryBest?: number;
  maxKillStreak?: number;
  rcWins?: number;
  rcUpgrades?: RcUpgrades;
  parkourChestsClaimed?: number;
  contractsProgress?: Partial<Record<VanguardContractId, number>>;
  contractsClaimed?: VanguardContractId[];
}

export type SaveSlotIndex = 1 | 2 | 3;

export interface GameSaveSlot {
  slot: SaveSlotIndex;
  isEmpty: boolean;
  savedAt: number;
  operatorId: string;
  operatorName: string;
  badge: OperatorBadge;
  modeState: 'HUB_MAP' | 'PLAYING' | 'STORY_MODE';
  locationLabel: string;
  currentSector: number;
  pendingSector: number;
  coins: number;
  score: number;
  hp: number;
  maxHp: number;
  shield: number;
  maxShield: number;
  bombsCount: number;
  currentSuitId: string;
  currentShoeId: string;
  currentWeapon: WeaponType;
  unlockedSuits: string[];
  unlockedShoes: string[];
  unlockedWeapons: WeaponType[];
  upgrades: PlayerUpgrades;
  rcUpgrades?: RcUpgrades;
  soccerGoals: number;
  soccerSaves: number;
  basketPoints: number;
  storyUnlocked: boolean;
  storyChapter: number;
  storyCompleted: boolean;
  unlockedAchievements?: CyberAchievementId[];
  enemiesDefeated?: number;
  minibossesDefeated?: number;
  bossesDefeated?: number;
  casinoWins?: number;
  unlockedDrones?: DroneSkinId[];
  activeDroneId?: DroneSkinId;
  droneLevel?: number;
  bestSurvivalWave?: number;
  bestSurvivalScore?: number;
  bossRushWins?: number;
  bestBossRushTimeSec?: number | null;
  parriesCount?: number;
  ringsCircuitDone?: number;
  shootingGalleryBest?: number;
  maxKillStreak?: number;
  rcWins?: number;
  parkourChestsClaimed?: number;
  contractsProgress?: Partial<Record<VanguardContractId, number>>;
  contractsClaimed?: VanguardContractId[];
}

export interface StoryChapterState {
  chapter: number;
  totalChapters: number;
  title: string;
  subtitle: string;
  objectiveText: string;
  progressCurrent: number;
  progressTarget: number;
  speakerRole: 'STORY_WARDEN' | 'STORY_ALLY';
  speakerName: string;
  voiceLine: string;
  spokenScript?: string;
  emotionHint: string;
  midTransmission?: {
    speakerRole: 'STORY_WARDEN' | 'STORY_ALLY';
    speakerName: string;
    voiceLine: string;
    emotionHint: string;
  } | null;
  isCompleted: boolean;
  isEpilogue: boolean;
}

export interface HubTransitionEvent {
  phase: 'LOBBY_ENTER' | 'PORTAL_WARP' | 'MISSION_RETURN';
  title: string;
  subtitle: string;
  accentHex: string;
  durationMs: number;
}

export interface TacticalRadarSnapshot {
  mode: 'COMBAT' | 'HUB';
  playerX: number;
  playerZ: number;
  facingX: number;
  facingZ: number;
  arenaHalfW: number;
  arenaHalfD: number;
  portal?: { x: number; z: number; unlocked: boolean };
  nodes: Array<{ x: number; z: number; kind: 'NODE' | 'KEY' | 'STORY'; completed: boolean }>;
  enemies: Array<{ x: number; z: number; type: EnemyType; enraged?: boolean }>;
  pickups: Array<{ x: number; z: number; kind: 'HP' | 'SHIELD' | 'BARREL' }>;
  stations?: Array<{ id: string; x: number; z: number; label: string; color: string }>;
}
