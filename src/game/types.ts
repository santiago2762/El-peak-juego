/**
 * Game Types and Configurations for El Camino del Ingeniero 3D
 */

export type GameState = 'TITLE' | 'HUB_MAP' | 'PLAYING' | 'PAUSED' | 'SHOP' | 'GAMEOVER' | 'VICTORY';

export type HubInteractableId =
  | 'SHOP_KIOSK'
  | 'SHOE_SHOP'
  | 'NPC_COMMANDER'
  | 'NPC_MEDIC'
  | 'NPC_COACH'
  | 'NPC_DJ'
  | 'NPC_MECHANIC'
  | 'MISSION_PORTAL';

export interface HubNearbyTarget {
  id: HubInteractableId;
  title: string;
  actionLabel: string;
  subtitle: string;
}

export interface HubSportsState {
  soccerGoals: number;
  basketPoints: number;
  nearbyBall: 'SOCCER' | 'BASKET' | null;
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
  | 'interact';

export type ControlBindings = Record<ControlAction, string>;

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
  | 'QUANTUM_DEVASTATOR';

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
  specialAccessory?: string;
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
  invincibleTimer: number;
  shootCooldown: number;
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

export interface LevelConfig {
  sector: number;
  title: string;
  subtitle: string;
  objectiveText: string;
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
