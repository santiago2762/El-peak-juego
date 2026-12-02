/**
 * Game constants: 11 Weapons (Basic, Medium, Elite), 23 Engineering Suits (Basic, Medium, High-Tier),
 * and 40 Progressive Cyber Sectors with 8 Distinct Mini-Bosses & Bosses.
 */

import {
  ArenaFormat,
  ArenaMutatorDef,
  ArenaMutatorId,
  ArenaNodeConfig,
  ArenaTeleporterData,
  CompanionDroneInfo,
  CoverBlockData,
  ExplosiveBarrelData,
  HealingZoneData,
  JumpPadData,
  LaserGateData,
  LevelConfig,
  PlatformData,
  PlayerUpgradeConfig,
  PlayerUpgrades,
  RcUpgradeConfig,
  RcUpgrades,
  ShoeInfo,
  SpeedPadData,
  SuitInfo,
  SupplyCrateData,
  VanguardContractDef,
  WeaponInfo,
  WeaponType,
} from './types';
import { getActLore } from './story';

export const COMPANION_DRONES: CompanionDroneInfo[] = [
  {
    id: 'SENTINEL_CYAN',
    name: 'Dron Centinela CX-1',
    tag: 'BASE · TÁCTICO',
    cost: 0,
    bodyColor: 0x0f172a,
    glowColor: 0x00f0ff,
    accentHex: '#00f0ff',
    damageBonus: 0,
    fireRateBonus: 1.0,
    magnetBonus: 0,
    perkDescription: 'Dron aliado estándar: dispara apoyo láser y recoge Nano-Créditos cercanos.',
  },
  {
    id: 'SOLAR_FALCON',
    name: 'Halcón Solar H-7',
    tag: 'ASALTO · FUEGO RÁPIDO',
    cost: 120,
    bodyColor: 0x7c2d12,
    glowColor: 0xf97316,
    accentHex: '#f97316',
    damageBonus: 10,
    fireRateBonus: 1.25,
    magnetBonus: 1.5,
    perkDescription: '+10 Daño de apoyo, +25% cadencia y +1.5m de imán recolector orbital.',
  },
  {
    id: 'PHANTOM_ROSE',
    name: 'Espectro Neón V-9',
    tag: 'AVANZADO · IMÁN',
    cost: 240,
    bodyColor: 0x4a044e,
    glowColor: 0xf43f5e,
    accentHex: '#f43f5e',
    damageBonus: 18,
    fireRateBonus: 1.4,
    magnetBonus: 3.0,
    perkDescription: '+18 Daño de apoyo, +40% cadencia y potente campo magnético de créditos (+3m).',
  },
  {
    id: 'APEX_GOLD',
    name: 'Serafín Apex Dorado Ω',
    tag: 'ÉLITE · SUPREMO',
    cost: 420,
    bodyColor: 0x78350f,
    glowColor: 0xfacc15,
    accentHex: '#facc15',
    damageBonus: 32,
    fireRateBonus: 1.65,
    magnetBonus: 4.5,
    perkDescription: 'Dron supremo: +32 Daño, +65% cadencia y recolección de largo alcance (+4.5m).',
  },
  {
    id: 'CRYO_OWL',
    name: 'Búho Crio-Láser C-3',
    tag: 'TÁCTICO · CONGELACIÓN',
    cost: 180,
    bodyColor: 0x082f49,
    glowColor: 0x38bdf8,
    accentHex: '#38bdf8',
    damageBonus: 15,
    fireRateBonus: 1.3,
    magnetBonus: 2.5,
    weaponType: 'CRYO_SHARD',
    perkDescription: '+15 Daño, dispara esquirlas criogénicas que ralentizan enemigos un 55% y +2.5m imán.',
  },
  {
    id: 'TITAN_SERAPH',
    name: 'Querubín Omega X-99',
    tag: 'SUPREMO · ESCUDO ACTIVO',
    cost: 580,
    bodyColor: 0x31102f,
    glowColor: 0x2dd4bf,
    accentHex: '#2dd4bf',
    damageBonus: 40,
    fireRateBonus: 1.75,
    magnetBonus: 5.5,
    shieldRegenAmount: 3,
    perkDescription: '+40 Daño, ráfaga ultra-rápida y regenera +3 de Escudo cada 6s en combate.',
  },
];

export const DRONE_UPGRADE_COSTS = [60, 130, 220, 340, 480];

export const ARENA_MUTATORS: Record<ArenaMutatorId, ArenaMutatorDef> = {
  NONE: {
    id: 'NONE',
    name: 'Estabilidad Orbital Nominal',
    shortTag: 'ESTÁNDAR',
    description: 'Parámetros físicos y económicos estándar sin anomalías.',
    accentHex: '#94a3b8',
  },
  LUNAR_GRAVITY: {
    id: 'LUNAR_GRAVITY',
    name: 'Anomalía: Gravedad Lunar',
    shortTag: 'GRAVEDAD BAJA',
    description: 'Gravedad reducida al 65% para saltos acrobáticos y combates aéreos prolongados.',
    accentHex: '#38bdf8',
  },
  HYPER_SPEED: {
    id: 'HYPER_SPEED',
    name: 'Anomalía: Flujo Hiper-Cinético',
    shortTag: '+25% VELOCIDAD',
    description: 'Sobrecarga motriz de la arena: +25% de velocidad de desplazamiento táctico.',
    accentHex: '#22d3ee',
  },
  DOUBLE_CREDITS: {
    id: 'DOUBLE_CREDITS',
    name: 'Anomalía: Lluvia de Nano-Créditos',
    shortTag: 'CRÉDITOS x2',
    description: 'Todas las recompensas y monedas recogidas en esta arena valen el doble.',
    accentHex: '#fbbf24',
  },
  GLASS_CANNON: {
    id: 'GLASS_CANNON',
    name: 'Anomalía: Sobrecarga Crítica',
    shortTag: 'DAÑO +35% GLOBAL',
    description: 'Tanto tus armas como las descargas hostiles infligen +35% de daño.',
    accentHex: '#f43f5e',
  },
};

export function getSectorMutator(sector: number): ArenaMutatorId {
  if (sector <= 1 || sector % 5 === 0) return 'NONE';
  if (sector % 6 === 0) return 'DOUBLE_CREDITS';
  if (sector % 4 === 0) return 'LUNAR_GRAVITY';
  if (sector % 3 === 0) return 'HYPER_SPEED';
  if (sector % 7 === 0) return 'GLASS_CANNON';
  return 'NONE';
}

export const VANGUARD_CONTRACTS: VanguardContractDef[] = [
  {
    id: 'HUNTER_KILLS',
    title: 'Cazador de Centinelas',
    description: 'Derrota 15 enemigos en sectores, Boss Rush u Oleadas Infinitas.',
    target: 15,
    rewardCoins: 90,
    accentHex: '#f43f5e',
  },
  {
    id: 'STADIUM_PRO',
    title: 'Estrella Deportiva Orbital',
    description: 'Suma 5 goles en Fútbol o canastas en Básquet dentro de la Plaza.',
    target: 5,
    rewardCoins: 85,
    accentHex: '#10b981',
  },
  {
    id: 'PARRY_ACE',
    title: 'Reflejos de Titanio (Parry)',
    description: 'Intercepta 4 proyectiles enemigos usando Dash [Shift] justo a tiempo.',
    target: 4,
    rewardCoins: 140,
    accentHex: '#38bdf8',
  },
  {
    id: 'RING_MASTER',
    title: 'Piloto de Acrobacias Nitro',
    description: 'Completa el circuito completo de los 6 Aros Aéreos de la Plaza Orbital.',
    target: 1,
    rewardCoins: 150,
    accentHex: '#22d3ee',
  },
  {
    id: 'GALLERY_SHARPSHOOTER',
    title: 'Tirador de Galería 3D',
    description: 'Acierta 10 blancos móviles en la Galería de Tiro al Este de la Plaza.',
    target: 10,
    rewardCoins: 110,
    accentHex: '#f59e0b',
  },
  {
    id: 'SECTOR_CONQUEROR',
    title: 'Conquistador de Sectores',
    description: 'Supera 3 sectores o rondas de Boss Rush / Oleadas.',
    target: 3,
    rewardCoins: 220,
    accentHex: '#a855f7',
  },
  {
    id: 'RC_CHAMPION',
    title: 'Campeón Pista RC',
    description: 'Gana 1 carrera con tu carrito RC contra los 3 bots en la Pista Este.',
    target: 1,
    rewardCoins: 160,
    accentHex: '#00f0ff',
  },
  {
    id: 'EXPLORER_PLAZA',
    title: 'Explorador de Mega-Plaza',
    description: 'Visita y activa 4 atracciones: Nexo Café, Fuente, Pista de Baile, Códice o Parkour.',
    target: 4,
    rewardCoins: 120,
    accentHex: '#a855f7',
  },
];

export interface OperatorRankInfo {
  title: string;
  tier: number;
  nextThreshold: number | null;
  accentHex: string;
}

export function getOperatorRank(score: number): OperatorRankInfo {
  if (score >= 45000) {
    return { title: 'Soberano Cósmico Ω', tier: 6, nextThreshold: null, accentHex: '#f43f5e' };
  }
  if (score >= 22000) {
    return { title: 'Leyenda Apex', tier: 5, nextThreshold: 45000, accentHex: '#facc15' };
  }
  if (score >= 10000) {
    return { title: 'Comandante Vanguardia', tier: 4, nextThreshold: 22000, accentHex: '#a855f7' };
  }
  if (score >= 4000) {
    return { title: 'Teniente Cyber', tier: 3, nextThreshold: 10000, accentHex: '#00f0ff' };
  }
  if (score >= 1200) {
    return { title: 'Cabo Táctico', tier: 2, nextThreshold: 4000, accentHex: '#34d399' };
  }
  return { title: 'Recluta Orbital', tier: 1, nextThreshold: 1200, accentHex: '#94a3b8' };
}

export const BOSS_RUSH_ROSTER: Array<{
  bossKey: string;
  type: 'MINIBOSS' | 'BOSS';
  name: string;
  hp: number;
  damage: number;
  points: number;
  themeColor: number;
}> = [
  {
    bossKey: 'MINIBOSS_DRILL',
    type: 'MINIBOSS',
    name: '1/8 · TITÁN PERFORADOR MK-I',
    hp: 950,
    damage: 20,
    points: 1800,
    themeColor: 0xf59e0b,
  },
  {
    bossKey: 'BOSS_DATA',
    type: 'BOSS',
    name: '2/8 · LEVIATÁN MAINFRAME',
    hp: 1550,
    damage: 24,
    points: 3000,
    themeColor: 0xa855f7,
  },
  {
    bossKey: 'MINIBOSS_TESLA',
    type: 'MINIBOSS',
    name: '3/8 · APEX GUARDIÁN TESLA',
    hp: 1850,
    damage: 25,
    points: 3400,
    themeColor: 0x3b82f6,
  },
  {
    bossKey: 'BOSS_CRONOS_EXCAVATOR',
    type: 'BOSS',
    name: '4/8 · CRONOS EXCAVADOR TITÁN',
    hp: 2400,
    damage: 28,
    points: 4500,
    themeColor: 0xf97316,
  },
  {
    bossKey: 'MINIBOSS_CRYO',
    type: 'MINIBOSS',
    name: '5/8 · COLOSO CRIO-CUÁNTICO',
    hp: 2650,
    damage: 29,
    points: 5000,
    themeColor: 0x38bdf8,
  },
  {
    bossKey: 'BOSS_HYPERION',
    type: 'BOSS',
    name: '6/8 · REACTOR SOLAR HYPERION',
    hp: 3250,
    damage: 32,
    points: 6500,
    themeColor: 0xfbbf24,
  },
  {
    bossKey: 'MINIBOSS_NANOBEAST',
    type: 'MINIBOSS',
    name: '7/8 · BIO-MECA NANOTECH APEX',
    hp: 3650,
    damage: 33,
    points: 7200,
    themeColor: 0x10b981,
  },
  {
    bossKey: 'BOSS_CRONOS_ABSOLUTE',
    type: 'BOSS',
    name: '8/8 · CRONOS TITAN ABSOLUTO',
    hp: 4600,
    damage: 36,
    points: 10000,
    themeColor: 0xf43f5e,
  },
];

export const DEFAULT_PLAYER_UPGRADES: PlayerUpgrades = {
  vitality: 0,
  shieldCore: 0,
  firepower: 0,
  fireRate: 0,
  agility: 0,
  luckMagnet: 0,
};

export const PLAYER_UPGRADE_CONFIGS: PlayerUpgradeConfig[] = [
  {
    key: 'vitality',
    name: 'Núcleo de Titanio (Vitalidad)',
    shortTag: 'SALUD MÁXIMA',
    description: 'Refuerza la estructura bio-mecánica del traje para resistir mayor castigo en combate.',
    bonusPerLevel: '+25 HP Máx por nivel',
    costs: [45, 95, 160, 240, 350],
    maxLevel: 5,
    accentColor: '#10b981',
  },
  {
    key: 'shieldCore',
    name: 'Capacitor Aegis (Escudo)',
    shortTag: 'ESCUDO + REGEN',
    description: 'Amplía la barrera energética y activa regeneración pasiva automática en misión.',
    bonusPerLevel: '+20 Escudo y +1.5/s regen',
    costs: [50, 105, 175, 260, 370],
    maxLevel: 5,
    accentColor: '#06b6d4',
  },
  {
    key: 'firepower',
    name: 'Sobrecarga Balística (Daño)',
    shortTag: 'POTENCIA DE FUEGO',
    description: 'Amplifica la salida energética de todas tus armas, rifles de casino y bombas tácticas.',
    bonusPerLevel: '+10% Daño total por nivel',
    costs: [55, 115, 190, 285, 400],
    maxLevel: 5,
    accentColor: '#f43f5e',
  },
  {
    key: 'fireRate',
    name: 'Ciclador Hiper-Rápido (Cadencia)',
    shortTag: 'VELOCIDAD DE TIRO',
    description: 'Reduce el tiempo de recarga entre disparos para saturar escudos enemigos y jefes.',
    bonusPerLevel: '-7% Enfriamiento por nivel',
    costs: [50, 105, 180, 270, 380],
    maxLevel: 5,
    accentColor: '#f59e0b',
  },
  {
    key: 'agility',
    name: 'Servomotores Apex (Agilidad)',
    shortTag: 'MOVILIDAD + SALTO',
    description: 'Optimiza propulsores de movimiento y respuesta de salto en combates y canchas 3D.',
    bonusPerLevel: '+6% Velocidad y +5% Salto',
    costs: [40, 90, 155, 235, 340],
    maxLevel: 5,
    accentColor: '#38bdf8',
  },
  {
    key: 'luckMagnet',
    name: 'Imán Cuántico Fortuna (Botín)',
    shortTag: 'MONEDAS + IMÁN',
    description: 'Aumenta tus ganancias en sectores y canchas y atrae monedas desde mucho más lejos.',
    bonusPerLevel: '+12% Monedas y +1.5m Imán',
    costs: [45, 95, 165, 250, 360],
    maxLevel: 5,
    accentColor: '#eab308',
  },
];

export const DEFAULT_RC_UPGRADES: RcUpgrades = {
  engine: 0,
  nitro: 0,
  handling: 0,
  chassis: 0,
};

export const RC_UPGRADE_CONFIGS: RcUpgradeConfig[] = [
  {
    key: 'engine',
    name: 'Motor Twin-Turbo RC',
    shortTag: 'VELOCIDAD PUNTA',
    description: 'Mejora el propulsor eléctrico del carrito RC y añade tomas de aire dobles al chasis.',
    bonusPerLevel: '+9% Vel. Máxima y Aceleración',
    costs: [40, 85, 150, 240],
    maxLevel: 4,
    accentColor: '#00f0ff',
  },
  {
    key: 'nitro',
    name: 'Capacitor Nitro Cuántico',
    shortTag: 'NITRO + RECARGA',
    description: 'Potencia el impulso turbo en rectas aéreas y acelera la recarga automática de nitro.',
    bonusPerLevel: '+12% Potencia Turbo y +22% Recarga',
    costs: [45, 95, 165, 255],
    maxLevel: 4,
    accentColor: '#facc15',
  },
  {
    key: 'handling',
    name: 'Aerodinámica & Agarre GT',
    shortTag: 'GIRO + DERRAPE',
    description: 'Alerón dual y neumáticos slick de precisión para tomar curvas y skyways sin perder tracción.',
    bonusPerLevel: '+11% Agarre y Control en Curva',
    costs: [35, 80, 140, 225],
    maxLevel: 4,
    accentColor: '#d946ef',
  },
  {
    key: 'chassis',
    name: 'Chasis Titanio & Escudo',
    shortTag: 'BLINDAJE OBSTÁCULOS',
    description: 'Refuerza la carrocería con jaula protectora para absorber impactos sin frenar el coche.',
    bonusPerLevel: '-18% Penalización al Chocar',
    costs: [35, 75, 135, 215],
    maxLevel: 4,
    accentColor: '#10b981',
  },
];

export const INITIAL_SHOES: ShoeInfo[] = [
  {
    id: 'standard_boots',
    name: 'Tenis Blancos Clásicos',
    styleTag: 'ORIGINAL · SANTIAGO',
    cost: 0,
    primaryColor: 0xf8fafc,
    soleGlowColor: 0xe2e8f0,
    unlocked: true,
    speedBonus: 0,
    jumpBonus: 0,
    kickMultiplier: 1.0,
    perkDescription: 'Tenis deportivos blancos clásicos de Santiago con suela ligera y tracción equilibrada.',
  },
  {
    id: 'cyber_runner',
    name: 'Tenis Cyber-Runner Neo',
    styleTag: 'URBANO · VELOCIDAD',
    cost: 45,
    primaryColor: 0x06b6d4,
    soleGlowColor: 0x00f0ff,
    unlocked: false,
    speedBonus: 0.12,
    jumpBonus: 0.04,
    kickMultiplier: 1.15,
    perkDescription: '+12% velocidad de carrera en combate y cancha, +15% potencia de tiro.',
  },
  {
    id: 'aero_volt',
    name: 'Sneakers Aero-Volt X',
    styleTag: 'DEPORTIVO · BÁSQUET',
    cost: 95,
    primaryColor: 0xeab308,
    soleGlowColor: 0xfef08a,
    unlocked: false,
    speedBonus: 0.18,
    jumpBonus: 0.1,
    kickMultiplier: 1.3,
    perkDescription: '+18% velocidad, +10% impulso vertical y +30% potencia en fútbol y básquet.',
  },
  {
    id: 'maglev_street',
    name: 'Tenis Mag-Lev Pulse',
    styleTag: 'AVANZADO · LEVÍTICO',
    cost: 170,
    primaryColor: 0xec4899,
    soleGlowColor: 0xff007f,
    unlocked: false,
    speedBonus: 0.24,
    jumpBonus: 0.14,
    kickMultiplier: 1.4,
    extraJump: true,
    perkDescription: 'Suela repulsora: +1 salto aéreo adicional, +24% velocidad y +14% salto.',
  },
  {
    id: 'turbo_emerald',
    name: 'Botines Turbo-Esmeralda',
    styleTag: 'ÉLITE · VELOZ',
    cost: 280,
    primaryColor: 0x10b981,
    soleGlowColor: 0x34d399,
    unlocked: false,
    speedBonus: 0.3,
    jumpBonus: 0.18,
    kickMultiplier: 1.55,
    extraJump: true,
    perkDescription: 'Propulsores deportivos de precisión: +30% velocidad, +1 salto y súper chute.',
  },
  {
    id: 'titan_wingshoes',
    name: 'Zapatillas Titan Apex Ω',
    styleTag: 'SUPREMO · GRAVITÓN',
    cost: 430,
    primaryColor: 0xf8fafc,
    soleGlowColor: 0xfbbf24,
    unlocked: false,
    speedBonus: 0.36,
    jumpBonus: 0.24,
    kickMultiplier: 1.75,
    extraJump: true,
    perkDescription: '+36% velocidad, +24% salto, +1 salto extra y tiros balísticos imparables.',
  },
  {
    id: 'nebula_jets',
    name: 'Propulsores Nébula GT',
    styleTag: 'SUPREMO · IMPULSO VIOLETA',
    cost: 490,
    primaryColor: 0x7c3aed,
    soleGlowColor: 0xc084fc,
    unlocked: false,
    speedBonus: 0.38,
    jumpBonus: 0.25,
    kickMultiplier: 1.8,
    extraJump: true,
    perkDescription: 'Turbinas Nébula GT: +38% velocidad, +25% salto, +1 salto aéreo y chute x1.80.',
  },
  // --- EXCLUSIVOS DEL CASINO (No disponibles en Zapatería) ---
  {
    id: 'casino_velvet',
    name: 'Mocasines Cyber-Velvet',
    styleTag: 'CASINO · EXCLUSIVO NORMAL',
    cost: 0,
    primaryColor: 0x9f1239,
    soleGlowColor: 0xfbbf24,
    unlocked: false,
    speedBonus: 0.22,
    jumpBonus: 0.12,
    kickMultiplier: 1.48,
    casinoExclusive: true,
    casinoTier: 'NORMAL',
    perkDescription: 'Exclusivo del Casino: +22% velocidad, +12% salto y suela dorada de precisión x1.48.',
  },
  {
    id: 'casino_roulette_air',
    name: 'Sneakers Ruleta Royale',
    styleTag: 'CASINO · EXCLUSIVO PREMIUM',
    cost: 0,
    primaryColor: 0x7e22ce,
    soleGlowColor: 0x34d399,
    unlocked: false,
    speedBonus: 0.34,
    jumpBonus: 0.2,
    kickMultiplier: 1.72,
    extraJump: true,
    casinoExclusive: true,
    casinoTier: 'PREMIUM',
    perkDescription: 'Premio Premium del Casino: +1 salto aéreo, +34% velocidad y tiros deportivos x1.72.',
  },
  {
    id: 'casino_golden_crown',
    name: 'Zapatillas Corona de Oro Ω',
    styleTag: 'CASINO · JACKPOT SUPREMO',
    cost: 0,
    primaryColor: 0xfacc15,
    soleGlowColor: 0xffffff,
    unlocked: false,
    speedBonus: 0.44,
    jumpBonus: 0.28,
    kickMultiplier: 1.95,
    extraJump: true,
    casinoExclusive: true,
    casinoTier: 'PREMIUM',
    perkDescription: 'Reliquia Jackpot del Casino: +44% velocidad, +28% salto, +1 salto extra y chute x1.95.',
  },
];

export const WEAPONS: Record<WeaponType, WeaponInfo> = {
  // --- BÁSICAS ---
  PISTOL: {
    id: 'PISTOL',
    name: 'Pistola Táctica P-10',
    category: 'BÁSICA · COMPACTA',
    description: 'Arma auxiliar ligera de alta precisión con casquillos cinéticos.',
    damage: 22,
    fireRateCooldown: 0.22,
    bulletSpeed: 32,
    cost: 0,
    unlocked: true,
    color: 0x38bdf8,
    coreColor: 0xffffff,
    glowColor: '#38bdf8',
    hasShellCasings: true,
    gravityEffect: 0,
  },
  BLASTER: {
    id: 'BLASTER',
    name: 'Fusil Plasma M4-Cyber',
    category: 'BÁSICA · ESTÁNDAR',
    description: 'Cadencia equilibrada con proyectiles de plasma y eyección de latón.',
    damage: 34,
    fireRateCooldown: 0.18,
    bulletSpeed: 35,
    cost: 0,
    unlocked: true,
    color: 0x00f0ff,
    coreColor: 0xffffff,
    glowColor: '#00f0ff',
    hasShellCasings: true,
    gravityEffect: 0,
  },
  SMG: {
    id: 'SMG',
    name: 'Subfusil Pulso V-90',
    category: 'BÁSICA · RÁFAGA',
    description: 'Cadencia ultrarrápida para barrer enjambres de drones y cráneos.',
    damage: 19,
    fireRateCooldown: 0.085,
    bulletSpeed: 38,
    cost: 60,
    unlocked: false,
    color: 0xfbbf24,
    coreColor: 0xfef08a,
    glowColor: '#fbbf24',
    hasShellCasings: true,
    gravityEffect: 0,
    isContinuous: true,
  },
  SPREAD: {
    id: 'SPREAD',
    name: 'Escopeta Wolframio SG-3',
    category: 'BÁSICA · DISPERSIÓN',
    description: 'Triple perdigón pesado de tungsteno con caída balística real.',
    damage: 28,
    fireRateCooldown: 0.34,
    bulletSpeed: 29,
    cost: 95,
    unlocked: false,
    color: 0xff9900,
    coreColor: 0xfffae6,
    glowColor: '#ff9900',
    hasShellCasings: true,
    gravityEffect: 5.5,
    burstCount: 3,
  },

  // --- MEDIAS ---
  RAIL: {
    id: 'RAIL',
    name: 'Acelerador Railgun Gauss',
    category: 'MEDIA · PERFORANTE',
    description: 'Rayo electromagnético hipersónico que atraviesa múltiples objetivos.',
    damage: 105,
    fireRateCooldown: 0.48,
    bulletSpeed: 72,
    cost: 180,
    unlocked: false,
    color: 0xff007f,
    coreColor: 0xffffff,
    glowColor: '#ff007f',
    hasShellCasings: false,
    gravityEffect: 0,
    penetrating: true,
  },
  ROCKET: {
    id: 'ROCKET',
    name: 'Lanzacohetes Mini-Vórtice',
    category: 'MEDIA · EXPLOSIVA',
    description: 'Ojiva propulsada con onda expansiva y alto impacto de área.',
    damage: 175,
    fireRateCooldown: 0.68,
    bulletSpeed: 25,
    cost: 300,
    unlocked: false,
    color: 0xef4444,
    coreColor: 0xffea00,
    glowColor: '#ef4444',
    hasShellCasings: false,
    gravityEffect: 0.7,
    isExplosive: true,
  },
  TESLA_BEAM: {
    id: 'TESLA_BEAM',
    name: 'Arco Voltáico Tesla',
    category: 'MEDIA · ALTA TENSIÓN',
    description: 'Descarga continua de arcos eléctricos de ultra-alta frecuencia.',
    damage: 32,
    fireRateCooldown: 0.09,
    bulletSpeed: 44,
    cost: 420,
    unlocked: false,
    color: 0x38bdf8,
    coreColor: 0xe0f2fe,
    glowColor: '#38bdf8',
    hasShellCasings: false,
    gravityEffect: 0,
    isContinuous: true,
  },
  PLASMA_CANNON: {
    id: 'PLASMA_CANNON',
    name: 'Cañón Dual de Plasma',
    category: 'MEDIA · DOBLE NÚCLEO',
    description: 'Dispara dos esferas térmicas paralelas con impacto devastador.',
    damage: 85,
    fireRateCooldown: 0.28,
    bulletSpeed: 38,
    cost: 580,
    unlocked: false,
    color: 0x06b6d4,
    coreColor: 0xa5f3fc,
    glowColor: '#22d3ee',
    hasShellCasings: false,
    gravityEffect: 0,
    burstCount: 2,
    isExplosive: true,
  },

  // --- ÉLITE ---
  ANTIMATTER: {
    id: 'ANTIMATTER',
    name: 'Cañón Antimateria X-9',
    category: 'ÉLITE · SINGULARIDAD',
    description: 'Orbe denso de antimateria que perfora y detona enemigos en línea.',
    damage: 290,
    fireRateCooldown: 0.78,
    bulletSpeed: 24,
    cost: 820,
    unlocked: false,
    color: 0xa855f7,
    coreColor: 0xf5d0fe,
    glowColor: '#a855f7',
    hasShellCasings: false,
    gravityEffect: 0,
    penetrating: true,
    isExplosive: true,
  },
  GAMMA_RAY: {
    id: 'GAMMA_RAY',
    name: 'Emisor de Rayos Gamma',
    category: 'ÉLITE · RADIACIÓN PURA',
    description: 'Haz esmeralda continuo y perforante de fusión nuclear concentrada.',
    damage: 90,
    fireRateCooldown: 0.14,
    bulletSpeed: 76,
    cost: 1150,
    unlocked: false,
    color: 0x10b981,
    coreColor: 0x4ade80,
    glowColor: '#34d399',
    hasShellCasings: false,
    gravityEffect: 0,
    penetrating: true,
    isContinuous: true,
  },
  QUANTUM_DEVASTATOR: {
    id: 'QUANTUM_DEVASTATOR',
    name: 'Devastador Cuántico Ω',
    category: 'ÉLITE · ARMA SUPREMA',
    description: 'Triple singularidad prismática perforante y explosiva de rango total.',
    damage: 240,
    fireRateCooldown: 0.45,
    bulletSpeed: 40,
    cost: 1650,
    unlocked: false,
    color: 0xff007f,
    coreColor: 0xffffff,
    glowColor: '#f43f5e',
    hasShellCasings: false,
    gravityEffect: 0,
    penetrating: true,
    isExplosive: true,
    burstCount: 3,
  },

  // --- EXCLUSIVAS DEL CASINO (No se venden en tienda) ---
  CASINO_JACKPOT: {
    id: 'CASINO_JACKPOT',
    name: 'Fusil Fortuna Jackpot',
    category: 'CASINO EXCLUSIVA · NORMAL',
    description: 'Exclusiva del Casino: ráfaga doble de proyectiles dorados de alta cadencia.',
    damage: 64,
    fireRateCooldown: 0.2,
    bulletSpeed: 42,
    cost: 0,
    unlocked: false,
    color: 0xfbbf24,
    coreColor: 0xffffff,
    glowColor: '#fbbf24',
    hasShellCasings: true,
    gravityEffect: 0,
    burstCount: 2,
    casinoExclusive: true,
    casinoTier: 'NORMAL',
  },
  CASINO_ROYAL_FLUSH: {
    id: 'CASINO_ROYAL_FLUSH',
    name: 'Rifle Láser Royal Flush',
    category: 'CASINO EXCLUSIVA · PREMIUM',
    description: 'Exclusiva del Casino: rayo imperial carmesí perforante de altísimo impacto.',
    damage: 215,
    fireRateCooldown: 0.32,
    bulletSpeed: 80,
    cost: 0,
    unlocked: false,
    color: 0xe11d48,
    coreColor: 0xfef08a,
    glowColor: '#f43f5e',
    hasShellCasings: false,
    gravityEffect: 0,
    penetrating: true,
    casinoExclusive: true,
    casinoTier: 'PREMIUM',
  },
  CASINO_MIDAS_OMEGA: {
    id: 'CASINO_MIDAS_OMEGA',
    name: 'Destructor Dorado Midas Ω',
    category: 'CASINO EXCLUSIVA · JACKPOT',
    description: 'Exclusiva Premium del Casino: triple descarga dorada explosiva y perforante.',
    damage: 295,
    fireRateCooldown: 0.38,
    bulletSpeed: 46,
    cost: 0,
    unlocked: false,
    color: 0xfacc15,
    coreColor: 0xffffff,
    glowColor: '#fde047',
    hasShellCasings: false,
    gravityEffect: 0,
    penetrating: true,
    isExplosive: true,
    burstCount: 3,
    casinoExclusive: true,
    casinoTier: 'PREMIUM',
  },

  // --- NUEVAS ARMAS ELEMENTALES Y GRAVITACIONALES ---
  CHAIN_VOLT: {
    id: 'CHAIN_VOLT',
    name: 'Carabina Arco-Relámpago',
    category: 'MEDIA · CADENA ELÉCTRICA',
    description: 'Pernos voltaicos que saltan hasta a 2 enemigos cercanos (5.5m) al impactar.',
    damage: 58,
    fireRateCooldown: 0.24,
    bulletSpeed: 42,
    cost: 490,
    unlocked: false,
    color: 0x22d3ee,
    coreColor: 0xffffff,
    glowColor: '#22d3ee',
    hasShellCasings: false,
    gravityEffect: 0,
    chainCount: 2,
  },
  CRYO_SHARD: {
    id: 'CRYO_SHARD',
    name: 'Lanzador Crio-Esquirla',
    category: 'ÉLITE · CONGELACIÓN',
    description: 'Cristales glaciales de cero absoluto que ralentizan enemigos un 55% durante 2.6s.',
    damage: 96,
    fireRateCooldown: 0.30,
    bulletSpeed: 38,
    cost: 760,
    unlocked: false,
    color: 0x7dd3fc,
    coreColor: 0xe0f2fe,
    glowColor: '#7dd3fc',
    hasShellCasings: false,
    gravityEffect: 0,
    slowDuration: 2.6,
  },
  GRAV_PULSE: {
    id: 'GRAV_PULSE',
    name: 'Rifle Gravitón Vórtice',
    category: 'ÉLITE · ATRACCIÓN ÁREA',
    description: 'Singularidad gravitacional que atrae enemigos cercanos hacia el punto de impacto.',
    damage: 145,
    fireRateCooldown: 0.48,
    bulletSpeed: 29,
    cost: 980,
    unlocked: false,
    color: 0x8b5cf6,
    coreColor: 0xede9fe,
    glowColor: '#8b5cf6',
    hasShellCasings: false,
    gravityEffect: 0,
    isExplosive: true,
    gravityPullRadius: 5.8,
  },
  SOLAR_FLARE: {
    id: 'SOLAR_FLARE',
    name: 'Cañón Fénix Solar',
    category: 'ÉLITE · INCENDIARIA',
    description: 'Triple esfera de plasma solar que inflige quemadura continua (18 dmg/s durante 3s).',
    damage: 88,
    fireRateCooldown: 0.36,
    bulletSpeed: 35,
    cost: 1280,
    unlocked: false,
    color: 0xf97316,
    coreColor: 0xfef08a,
    glowColor: '#fb923c',
    hasShellCasings: false,
    gravityEffect: 0,
    burstCount: 3,
    burnDps: 18,
  },
};

export const INITIAL_SUITS: SuitInfo[] = [
  // --- BÁSICOS (Accesibles desde los primeros niveles) ---
  {
    id: 'civil',
    name: 'Santiago (Original)',
    role: '16 años · 1.75 m · Siempre Leal',
    category: 'BASICO',
    cost: 0,
    color: 0x0ea5e9,
    accentColor: 0x15181e,
    unlocked: true,
    bonusHp: 0,
    speedMultiplier: 1.0,
    jumpMultiplier: 1.0,
    damageMultiplier: 1.0,
    extraBombs: 0,
    magnetRadius: 2.8,
    specialAccessory: 'santiago_style',
    perkDescription: 'Aspecto original de Santiago: cabello castaño ondulado, ojos cafés, camiseta azul, cargo negro y tenis blancos.',
  },
  {
    id: 'aprendiz',
    name: 'Técnico de Campo',
    role: 'Mantenimiento y Cableado',
    category: 'BASICO',
    cost: 40,
    color: 0x64748b,
    accentColor: 0x0f172a,
    unlocked: false,
    bonusHp: 15,
    speedMultiplier: 1.08,
    jumpMultiplier: 1.04,
    damageMultiplier: 1.08,
    extraBombs: 0,
    magnetRadius: 3.4,
    specialAccessory: 'tool_belt',
    perkDescription: 'Cinturón táctico ligero: +8% agilidad y +15 HP de refuerzo.',
  },
  {
    id: 'topografo',
    name: 'Ingeniero Topógrafo',
    role: 'Geodesia y Láser Escáner',
    category: 'BASICO',
    cost: 65,
    color: 0xeab308,
    accentColor: 0x422006,
    unlocked: false,
    bonusHp: 20,
    speedMultiplier: 1.1,
    jumpMultiplier: 1.06,
    damageMultiplier: 1.12,
    extraBombs: 1,
    magnetRadius: 4.2,
    coinBonusMultiplier: 1.25,
    specialAccessory: 'compass_visor',
    perkDescription: 'Escáner geodésico: +25% Créditos recolectados y +1 Bomba.',
  },
  {
    id: 'industrial',
    name: 'Ingeniero Industrial',
    role: 'Optimización y Lean Logistics',
    category: 'BASICO',
    cost: 95,
    color: 0x94a3b8,
    accentColor: 0x334155,
    unlocked: false,
    bonusHp: 25,
    speedMultiplier: 1.12,
    jumpMultiplier: 1.06,
    damageMultiplier: 1.15,
    extraBombs: 1,
    magnetRadius: 4.5,
    coinBonusMultiplier: 1.5,
    specialAccessory: 'clipboard_visor',
    perkDescription: '+50% Nano-Créditos al recolectar bits, engranajes y núcleos.',
  },

  // --- MEDIOS (TRADICIONAL & AVANZADA) ---
  {
    id: 'software',
    name: 'Ingeniero Software',
    role: 'Algoritmos y Arquitectura Cloud',
    category: 'TRADICIONAL',
    cost: 130,
    color: 0x06b6d4,
    accentColor: 0x0f172a,
    unlocked: false,
    bonusHp: 30,
    speedMultiplier: 1.18,
    jumpMultiplier: 1.14,
    damageMultiplier: 1.18,
    extraBombs: 1,
    magnetRadius: 4.0,
    specialAccessory: 'visor',
    perkDescription: '+18% velocidad y regeneración pasiva automática del escudo.',
  },
  {
    id: 'geotecnico',
    name: 'Ingeniero Geotécnico',
    role: 'Túneles y Mecánica de Rocas',
    category: 'TRADICIONAL',
    cost: 170,
    color: 0x78350f,
    accentColor: 0xfacc15,
    unlocked: false,
    bonusHp: 75,
    speedMultiplier: 0.96,
    jumpMultiplier: 0.98,
    damageMultiplier: 1.28,
    extraBombs: 1,
    magnetRadius: 3.0,
    specialAccessory: 'drill_shoulder',
    perkDescription: 'Coraza pesada de perforación: +75 HP y gran resistencia frontal.',
  },
  {
    id: 'quimico',
    name: 'Ingeniero Químico',
    role: 'Reactores y Nanomateriales',
    category: 'TRADICIONAL',
    cost: 210,
    color: 0x84cc16,
    accentColor: 0x14532d,
    unlocked: false,
    bonusHp: 40,
    speedMultiplier: 1.1,
    jumpMultiplier: 1.08,
    damageMultiplier: 1.32,
    extraBombs: 1,
    magnetRadius: 3.5,
    specialAccessory: 'hazard_tubes',
    perkDescription: 'Traje NBQ presurizado con plasma reactivo de alto impacto.',
  },
  {
    id: 'electronico',
    name: 'Ingeniero Electrónico',
    role: 'Sistemas Embebidos & Alta Tensión',
    category: 'AVANZADA',
    cost: 260,
    color: 0x2563eb,
    accentColor: 0x93c5fd,
    unlocked: false,
    bonusHp: 45,
    speedMultiplier: 1.12,
    jumpMultiplier: 1.1,
    damageMultiplier: 1.38,
    extraBombs: 1,
    magnetRadius: 3.8,
    specialAccessory: 'tesla_antennae',
    perkDescription: 'Bobinas electromagnéticas: +38% de potencia de fuego.',
  },
  {
    id: 'mecatronico',
    name: 'Ingeniero Mecatrónico',
    role: 'Robótica y Servomecanismos',
    category: 'AVANZADA',
    cost: 320,
    color: 0xd97706,
    accentColor: 0x1e293b,
    unlocked: false,
    bonusHp: 55,
    speedMultiplier: 1.15,
    jumpMultiplier: 1.12,
    damageMultiplier: 1.42,
    extraBombs: 2,
    magnetRadius: 4.0,
    specialAccessory: 'servo_limbs',
    perkDescription: 'Exoesqueleto hidráulico: equilibrio superior de daño y blindaje.',
  },
  {
    id: 'telecom',
    name: 'Ingeniero Telecomunicaciones',
    role: 'Redes 6G y Enlace Satelital',
    category: 'AVANZADA',
    cost: 380,
    color: 0x0284c7,
    accentColor: 0x38bdf8,
    unlocked: false,
    bonusHp: 40,
    speedMultiplier: 1.14,
    jumpMultiplier: 1.1,
    damageMultiplier: 1.3,
    extraBombs: 2,
    magnetRadius: 10.5,
    specialAccessory: 'radar_dish',
    perkDescription: 'Antena cuántica: atrae monedas desde 10.5 metros de distancia.',
  },
  {
    id: 'biomedico',
    name: 'Ingeniero Biomédico',
    role: 'Biotecnología y Nanomedicina',
    category: 'AVANZADA',
    cost: 440,
    color: 0x10b981,
    accentColor: 0x064e3b,
    unlocked: false,
    bonusHp: 65,
    speedMultiplier: 1.12,
    jumpMultiplier: 1.1,
    damageMultiplier: 1.32,
    extraBombs: 2,
    hpRegenRate: 5.5,
    magnetRadius: 3.6,
    specialAccessory: 'nanite_flasks',
    perkDescription: 'Infusión continua de nanites: regenera 5.5 HP por segundo.',
  },
  {
    id: 'ciberseguridad',
    name: 'Ingeniero Ciberseguridad',
    role: 'Cortafuegos & Defensas Activas',
    category: 'AVANZADA',
    cost: 510,
    color: 0x0891b2,
    accentColor: 0x164e63,
    unlocked: false,
    bonusHp: 60,
    speedMultiplier: 1.16,
    jumpMultiplier: 1.12,
    damageMultiplier: 1.45,
    extraBombs: 2,
    magnetRadius: 4.5,
    specialAccessory: 'cyber_shield_crest',
    perkDescription: 'Deflector encriptado: regenera escudo en combate y +45% daño.',
  },

  // --- MUY BUENOS (FUTURISTA & APEX SUPREMO) ---
  {
    id: 'cyberpunk',
    name: 'Ingeniero Cyberpunk',
    role: 'Incursión Urbana Táctica',
    category: 'FUTURISTA',
    cost: 600,
    color: 0xec4899,
    accentColor: 0x831843,
    unlocked: false,
    bonusHp: 70,
    speedMultiplier: 1.22,
    jumpMultiplier: 1.14,
    damageMultiplier: 1.55,
    extraBombs: 2,
    magnetRadius: 4.5,
    specialAccessory: 'visor',
    perkDescription: '+55% daño de plasma destructivo y alta movilidad de asalto.',
  },
  {
    id: 'aeroespacial',
    name: 'Ingeniero Aeroespacial',
    role: 'Propulsión Orbital y Gravedad Cero',
    category: 'FUTURISTA',
    cost: 700,
    color: 0x0369a1,
    accentColor: 0xfbbf24,
    unlocked: false,
    bonusHp: 65,
    speedMultiplier: 1.26,
    jumpMultiplier: 1.28,
    damageMultiplier: 1.5,
    extraBombs: 2,
    canTripleJump: true,
    magnetRadius: 5.0,
    specialAccessory: 'wings',
    perkDescription: 'Retropropulsores iónicos: ¡Desbloquea TRIPLE SALTO acrobático!',
  },
  {
    id: 'nuclear',
    name: 'Ingeniero Nuclear',
    role: 'Fisión y Reactores Tokamak',
    category: 'FUTURISTA',
    cost: 820,
    color: 0xca8a04,
    accentColor: 0x15803d,
    unlocked: false,
    bonusHp: 85,
    speedMultiplier: 1.12,
    jumpMultiplier: 1.08,
    damageMultiplier: 1.7,
    extraBombs: 3,
    explosiveBullets: true,
    magnetRadius: 4.2,
    specialAccessory: 'hazard_tubes',
    perkDescription: 'Núcleo enriquecido: todas tus balas provocan micro-explosiones.',
  },
  {
    id: 'optico',
    name: 'Ingeniero Óptico & Fotónica',
    role: 'Láseres Cuánticos de Alta Energía',
    category: 'FUTURISTA',
    cost: 950,
    color: 0xa855f7,
    accentColor: 0xf43f5e,
    unlocked: false,
    bonusHp: 60,
    speedMultiplier: 1.24,
    jumpMultiplier: 1.16,
    damageMultiplier: 1.85,
    extraBombs: 3,
    magnetRadius: 5.0,
    specialAccessory: 'prism_circuits',
    perkDescription: 'Prismas de dispersión: +85% de daño fotónico sobrecargado.',
  },
  {
    id: 'ia',
    name: 'Ingeniero Inteligencia Artificial',
    role: 'Redes Neuronales & Balística Autónoma',
    category: 'FUTURISTA',
    cost: 1120,
    color: 0x6366f1,
    accentColor: 0x4338ca,
    unlocked: false,
    bonusHp: 80,
    speedMultiplier: 1.26,
    jumpMultiplier: 1.2,
    damageMultiplier: 1.95,
    extraBombs: 3,
    magnetRadius: 6.5,
    specialAccessory: 'neural_halo',
    perkDescription: '+95% daño, regeneración de escudo inteligente y 6 bombas.',
  },
  {
    id: 'fusion_orbital',
    name: 'Arquitecto Fusión Orbital',
    role: 'Contención Estelar & Plasma Tokamak',
    category: 'APEX_SUPREMO',
    cost: 1350,
    color: 0x0ea5e9,
    accentColor: 0xfef08a,
    unlocked: false,
    bonusHp: 110,
    speedMultiplier: 1.28,
    jumpMultiplier: 1.24,
    damageMultiplier: 2.1,
    extraBombs: 4,
    canTripleJump: true,
    hpRegenRate: 4.0,
    magnetRadius: 7.0,
    specialAccessory: 'tokamak_core',
    perkDescription: 'Reactor Tokamak portátil: Daño x2.1, Triple Salto y regen HP/Escudo.',
  },
  {
    id: 'cuantico_temporal',
    name: 'Ingeniero Cuántico-Temporal',
    role: 'Control del Vacío y Entrelazamiento',
    category: 'APEX_SUPREMO',
    cost: 1650,
    color: 0x14b8a6,
    accentColor: 0x0f172a,
    unlocked: false,
    bonusHp: 130,
    speedMultiplier: 1.32,
    jumpMultiplier: 1.26,
    damageMultiplier: 2.3,
    extraBombs: 4,
    canTripleJump: true,
    explosiveBullets: true,
    magnetRadius: 8.5,
    coinBonusMultiplier: 1.75,
    specialAccessory: 'quantum_wings',
    perkDescription: 'Alas Cuánticas: Daño x2.3, balas explosivas y +75% Créditos.',
  },
  {
    id: 'pm',
    name: 'Master Director PM',
    role: 'Liderazgo & Dominio Apex',
    category: 'APEX_SUPREMO',
    cost: 1950,
    color: 0xf8fafc,
    accentColor: 0xf59e0b,
    unlocked: false,
    bonusHp: 150,
    speedMultiplier: 1.32,
    jumpMultiplier: 1.26,
    damageMultiplier: 2.5,
    extraBombs: 5,
    canTripleJump: true,
    hpRegenRate: 6.0,
    magnetRadius: 9.0,
    specialAccessory: 'titan_pauldrons',
    perkDescription: 'Armadura Legendaria PM: Daño x2.5, Triple Salto y 8 bombas.',
  },
  {
    id: 'singularidad_apex',
    name: 'Soberano Singularidad Ω',
    role: 'Ingeniería Cósmica Absoluta',
    category: 'APEX_SUPREMO',
    cost: 2400,
    color: 0xf43f5e,
    accentColor: 0xfef08a,
    unlocked: false,
    bonusHp: 200,
    speedMultiplier: 1.36,
    jumpMultiplier: 1.3,
    damageMultiplier: 2.85,
    extraBombs: 6,
    canQuadJump: true,
    hpRegenRate: 8.5,
    explosiveBullets: true,
    coinBonusMultiplier: 2.0,
    magnetRadius: 12.0,
    specialAccessory: 'singularity_aura',
    perkDescription: '¡CUÁDRUPLE SALTO! Daño x2.85, explosiones, regen masiva y x2 Créditos.',
  },
  {
    id: 'cryo_sentinel',
    name: 'Centinela Crio-Blindado',
    role: 'Contención Sub-Cero & Escudos',
    category: 'AVANZADA',
    cost: 495,
    color: 0x0284c7,
    accentColor: 0xbae6fd,
    unlocked: false,
    bonusHp: 95,
    speedMultiplier: 1.14,
    jumpMultiplier: 1.12,
    damageMultiplier: 1.55,
    extraBombs: 2,
    hpRegenRate: 3.5,
    magnetRadius: 5.5,
    specialAccessory: 'cyber_shield_crest',
    perkDescription: '+95 HP, regeneración pasiva HP/Escudo, Daño x1.55 y +2 Bombas.',
  },
  {
    id: 'neon_phantom',
    name: 'Espectro Neón Fantasma',
    role: 'Infiltración & Reflejos Dash',
    category: 'FUTURISTA',
    cost: 890,
    color: 0x581c87,
    accentColor: 0x22d3ee,
    unlocked: false,
    bonusHp: 75,
    speedMultiplier: 1.35,
    jumpMultiplier: 1.24,
    damageMultiplier: 1.8,
    extraBombs: 3,
    canTripleJump: true,
    extraDashInvuln: 0.18,
    magnetRadius: 6.5,
    specialAccessory: 'quantum_wings',
    perkDescription: '+35% velocidad, Triple Salto, Daño x1.80 y +0.18s extra de invulnerabilidad en Dash.',
  },
  {
    id: 'cronos_valkyrie',
    name: 'Valquiria Cronos-X',
    role: 'Supremacía Orbital & Vuelo Rápido',
    category: 'APEX_SUPREMO',
    cost: 1850,
    color: 0xe11d48,
    accentColor: 0xfde047,
    unlocked: false,
    bonusHp: 140,
    speedMultiplier: 1.3,
    jumpMultiplier: 1.28,
    damageMultiplier: 2.35,
    extraBombs: 4,
    canTripleJump: true,
    dashCooldownMultiplier: 0.65,
    hpRegenRate: 5.0,
    magnetRadius: 9.0,
    specialAccessory: 'wings',
    perkDescription: '+140 HP, Triple Salto, Daño x2.35, Regen 5 HP/s y -35% enfriamiento de Dash.',
  },

  // --- EXCLUSIVOS DEL CASINO (Solo mediante Ruleta de Trajes) ---
  {
    id: 'casino_croupier',
    name: 'Esmoquin Táctico Croupier',
    role: 'Exclusivo del Casino · Normal',
    category: 'AVANZADA',
    cost: 0,
    color: 0x9f1239,
    accentColor: 0xfbbf24,
    unlocked: false,
    bonusHp: 115,
    speedMultiplier: 1.24,
    jumpMultiplier: 1.16,
    damageMultiplier: 1.65,
    extraBombs: 2,
    magnetRadius: 6.5,
    coinBonusMultiplier: 1.4,
    specialAccessory: 'visor',
    casinoExclusive: true,
    casinoTier: 'NORMAL',
    perkDescription: 'Exclusivo del Casino: +115 HP, Daño x1.65, imán 6.5m y +40% Créditos.',
  },
  {
    id: 'casino_highroller',
    name: 'Armadura Diamante High-Roller',
    role: 'Exclusivo del Casino · Premium',
    category: 'FUTURISTA',
    cost: 0,
    color: 0x7c3aed,
    accentColor: 0xfef08a,
    unlocked: false,
    bonusHp: 195,
    speedMultiplier: 1.32,
    jumpMultiplier: 1.24,
    damageMultiplier: 2.25,
    extraBombs: 4,
    canTripleJump: true,
    hpRegenRate: 5.5,
    magnetRadius: 9.0,
    coinBonusMultiplier: 1.8,
    specialAccessory: 'prism_circuits',
    casinoExclusive: true,
    casinoTier: 'PREMIUM',
    perkDescription: 'Premio Premium Casino: Triple Salto, Daño x2.25, Regen HP y +80% Créditos.',
  },
  {
    id: 'casino_monarch',
    name: 'Soberano Dorado del Casino Ω',
    role: 'Exclusivo del Casino · Jackpot',
    category: 'APEX_SUPREMO',
    cost: 0,
    color: 0xfacc15,
    accentColor: 0xbe123c,
    unlocked: false,
    bonusHp: 280,
    speedMultiplier: 1.4,
    jumpMultiplier: 1.32,
    damageMultiplier: 3.1,
    extraBombs: 6,
    canQuadJump: true,
    hpRegenRate: 9.5,
    explosiveBullets: true,
    coinBonusMultiplier: 2.5,
    magnetRadius: 14.0,
    specialAccessory: 'singularity_aura',
    casinoExclusive: true,
    casinoTier: 'PREMIUM',
    perkDescription: 'Jackpot Supremo Casino: 4X Salto, Daño x3.1, balas explosivas y x2.5 Créditos.',
  },
];

// --- 40-LEVEL CAMPAIGN GENERATOR & DEFINITIONS ---
interface ActTheme {
  name: string;
  themeColor: number;
  skyColor: number;
  minibossKey: string;
  minibossName: string;
  bossKey: string;
  bossName: string;
  sectorTitles: [string, string, string, string];
  subtitles: [string, string, string, string];
}

const ACT_THEMES: ActTheme[] = [
  {
    name: 'EXCAVACIÓN SUBTERRÁNEA',
    themeColor: 0xf59e0b,
    skyColor: 0x070c18,
    minibossKey: 'MINIBOSS_DRILL',
    minibossName: 'TITÁN PERFORADOR MK-I [MINI-JEFE]',
    bossKey: 'BOSS_DATA',
    bossName: 'LEVIATÁN MAINFRAME CYBER [JEFE]',
    sectorTitles: [
      'SUBTERRÁNEO INDUSTRIAL',
      'TÚNELES DE PERFORACIÓN',
      'CONDUCTOS HIDRÁULICOS',
      'CÁMARA DE PRE-ASALTO',
    ],
    subtitles: [
      'Fundaciones y Hormigón Armado',
      'Galerías Inestables de Roca',
      'Presión de Fluidos y Válvulas',
      'Umbral del Gólem Perforador',
    ],
  },
  {
    name: 'MATRIZ DATA CENTER',
    themeColor: 0x06b6d4,
    skyColor: 0x020714,
    minibossKey: 'MINIBOSS_DRILL',
    minibossName: 'TITÁN PERFORADOR MK-I [MINI-JEFE]',
    bossKey: 'BOSS_DATA',
    bossName: 'LEVIATÁN MAINFRAME CYBER [JEFE]',
    sectorTitles: [
      'DATA CENTER PERIFÉRICO',
      'MATRIZ DE SERVIDORES',
      'ANILLO DE FIBRA CUÁNTICA',
      'AUTOPISTA DE DATOS HIPER-LUZ',
    ],
    subtitles: [
      'Torres de Enfriamiento Líquido',
      'Racks Modulares de Alta Densidad',
      'Conductos Ópticos Latencia Cero',
      'Firewall Principal del Leviatán',
    ],
  },
  {
    name: 'ALTA TENSIÓN & NANOTECH',
    themeColor: 0x3b82f6,
    skyColor: 0x03081c,
    minibossKey: 'MINIBOSS_TESLA',
    minibossName: 'APEX GUARDIÁN TESLA [MINI-JEFE]',
    bossKey: 'BOSS_CRONOS_EXCAVATOR',
    bossName: 'CRONOS EXCAVADOR TITÁN [JEFE]',
    sectorTitles: [
      'COMPLEJO NANOTECNOLÓGICO',
      'REACTORES PETROQUÍMICOS',
      'SUBESTACIÓN 500KV',
      'CONDENSADORES TESLA 100KV',
    ],
    subtitles: [
      'Biorreactores de Células Sintéticas',
      'Tuberías de Alta Presión Térmica',
      'Arcos Voltaicos Sincronizados',
      'Cámara de Sobrecarga Tesla',
    ],
  },
  {
    name: 'FUNDICIÓN CRONOS',
    themeColor: 0xf97316,
    skyColor: 0x120604,
    minibossKey: 'MINIBOSS_TESLA',
    minibossName: 'APEX GUARDIÁN TESLA [MINI-JEFE]',
    bossKey: 'BOSS_CRONOS_EXCAVATOR',
    bossName: 'CRONOS EXCAVADOR TITÁN [JEFE]',
    sectorTitles: [
      'FUNDICIÓN AUTOMATIZADA',
      'PRENSAS HIDRÁULICAS',
      'TREN DE ENSAMBLAJE PESADO',
      'PATIO DEL EXCAVADOR CRONOS',
    ],
    subtitles: [
      'Crisoles de Titanio Fundido',
      'Pistones Sísmicos Sincronizados',
      'Brazos Robóticos de Alta Carga',
      'Ante-Arena del Gigante Hidráulico',
    ],
  },
  {
    name: 'GLACIAR CRIO-CUÁNTICO',
    themeColor: 0x38bdf8,
    skyColor: 0x03111c,
    minibossKey: 'MINIBOSS_CRYO',
    minibossName: 'COLOSO CRIO-CUÁNTICO [MINI-JEFE]',
    bossKey: 'BOSS_HYPERION',
    bossName: 'REACTOR SOLAR HYPERION [JEFE]',
    sectorTitles: [
      'CÚPULA CRIOGÉNICA',
      'SUPERCONDUCTORES A CERO ABSOLUTO',
      'PUENTE DE HELIO LÍQUIDO',
      'SANTUARIO GLACIAL DE CONTENCIÓN',
    ],
    subtitles: [
      'Refrigeración Criogénica Extrema',
      'Levitación Magnética Cuántica',
      'Ejes Térmicos Sub-Cero',
      'Nido del Coloso Glacial',
    ],
  },
  {
    name: 'ÓRBITA SOLAR HYPERION',
    themeColor: 0xfbbf24,
    skyColor: 0x140b02,
    minibossKey: 'MINIBOSS_CRYO',
    minibossName: 'COLOSO CRIO-CUÁNTICO [MINI-JEFE]',
    bossKey: 'BOSS_HYPERION',
    bossName: 'REACTOR SOLAR HYPERION [JEFE]',
    sectorTitles: [
      'ELEVADOR ESPACIAL',
      'PANELES HELIOSTÁTICOS',
      'ANILLO DE PROPULSIÓN IÓNICA',
      'CORONA DEL REACTOR HYPERION',
    ],
    subtitles: [
      'Ascenso a la Órbita Baja',
      'Viento Solar y Escudos Térmicos',
      'Aceleradores de Iones Pesados',
      'Horno Estelar Orbital',
    ],
  },
  {
    name: 'BÓVEDA NANOTECH APEX',
    themeColor: 0x10b981,
    skyColor: 0x02120b,
    minibossKey: 'MINIBOSS_NANOBEAST',
    minibossName: 'BIO-MECA NANOTECH APEX [MINI-JEFE]',
    bossKey: 'BOSS_CRONOS_ABSOLUTE',
    bossName: 'CRONOS TITAN PM - FORMA ABSOLUTA [JEFE FINAL]',
    sectorTitles: [
      'LABORATORIO DE ENJAMBRES',
      'SINAPSIS BIOCIBERNÉTICA',
      'REACTOR DE ANTIMATERIA',
      'UMBRAL DE LA NANOBESTIA',
    ],
    subtitles: [
      'Auto-replicación Molecular',
      'Redes Neurales Híbridas',
      'Campos de Contención Inestables',
      'Guarida del Depredador Nanotech',
    ],
  },
  {
    name: 'CIUDADELA SUPREMA CRONOS',
    themeColor: 0xf43f5e,
    skyColor: 0x090212,
    minibossKey: 'MINIBOSS_NANOBEAST',
    minibossName: 'BIO-MECA NANOTECH APEX [MINI-JEFE]',
    bossKey: 'BOSS_CRONOS_ABSOLUTE',
    bossName: 'CRONOS TITAN PM - FORMA ABSOLUTA [JEFE FINAL]',
    sectorTitles: [
      'BASTIÓN DE PLATINO',
      'TORRES DE SINGULARIDAD',
      'PASARELA DE LOS DIRECTORES',
      'ANTECÁMARA DEL TRONO ABSOLUTO',
    ],
    subtitles: [
      'Defensas Autónomas Nivel Omega',
      'Distorsión Gravitacional Activa',
      'La Prueba Máxima de Ingeniería',
      'Última Barrera Antes de Cronos Absoluto',
    ],
  },
];

function topOf(p: PlatformData): number {
  return p.y + p.h / 2;
}

function buildStandardSector(sector: number): LevelConfig {
  const actIdx = Math.floor((sector - 1) / 5);
  const offsetInAct = (sector - 1) % 5; // 0..3
  const theme = ACT_THEMES[actIdx];
  const actLore = getActLore(sector);
  const padded = sector < 10 ? `0${sector}` : `${sector}`;

  // Rotate 6 distinct non-Mario 360° Arena tactical formats
  const formatCycle: ArenaFormat[] = [
    'HACK_NODES',
    'PURGE_SWARM',
    'CORE_EXTRACTION',
    'SKY_BRIDGE',
    'REACTOR_CORE',
    'GAUNTLET_LABYRINTH',
  ];
  const arenaFormat = formatCycle[(sector - 1) % formatCycle.length];
  const arenaFormatLabel =
    arenaFormat === 'HACK_NODES'
      ? 'SABOTAJE DE NODOS CUÁNTICOS'
      : arenaFormat === 'PURGE_SWARM'
      ? 'EXTERMINIO TÁCTICO EN OLEADAS'
      : arenaFormat === 'CORE_EXTRACTION'
      ? 'INFILTRACIÓN AL REACTOR'
      : arenaFormat === 'SKY_BRIDGE'
      ? 'PUENTE AÉREO DE VELOCIDAD'
      : arenaFormat === 'REACTOR_CORE'
      ? 'NÚCLEO DEL REACTOR CENTRAL'
      : 'LABERINTO TÁCTICO BLINDADO';

  const arenaWidth = arenaFormat === 'SKY_BRIDGE' ? 46 : 42;
  const arenaDepth = arenaFormat === 'GAUNTLET_LABYRINTH' ? 28 : 26;
  const moveSpeedBase = 1.0 + sector * 0.035;
  const enemyCount =
    arenaFormat === 'PURGE_SWARM' || arenaFormat === 'SKY_BRIDGE'
      ? Math.min(8, 5 + Math.floor(sector / 8))
      : Math.min(9, 5 + Math.floor(sector / 6));
  const hpBonus = Math.round(sector * 24 + sector * sector * 1.35);
  const coinBase = Math.round(18 + sector * 6);
  const rotSign = offsetInAct % 2 === 0 ? 1 : -1;

  // Grounded 360° Citadel Deck (no cheap Mario abysses)
  const mainDeck: PlatformData = {
    x: 0,
    y: -1.6,
    z: 0,
    w: arenaWidth,
    h: 1.6,
    d: arenaDepth,
  };
  const floorY = topOf(mainDeck); // -0.8

  // 4 Corner / Flank Elevated Balconies + Central Elevated Command Platform + Moving Tactical Lift
  const westWing: PlatformData = {
    x: arenaFormat === 'SKY_BRIDGE' ? -15.5 : -13.5,
    y: floorY + 2.35,
    z: -5.5 * rotSign,
    w: 9.2,
    h: 0.7,
    d: 7.4,
  };
  const eastWing: PlatformData = {
    x: arenaFormat === 'SKY_BRIDGE' ? 15.5 : 13.5,
    y: floorY + 2.35,
    z: 5.5 * rotSign,
    w: 9.2,
    h: 0.7,
    d: 7.4,
  };
  const northCitadel: PlatformData = {
    x: 0,
    y: floorY + 1.45,
    z: -8.6,
    w: 15.0,
    h: 0.85,
    d: 6.4,
    color: theme.themeColor,
  };
  const centralOverwatch: PlatformData = {
    x: 0,
    y: floorY + (arenaFormat === 'SKY_BRIDGE' ? 2.6 : 3.2),
    z: 0.5,
    w: arenaFormat === 'SKY_BRIDGE' ? 14.5 : arenaFormat === 'REACTOR_CORE' ? 9.6 : 7.4,
    h: 0.65,
    d: arenaFormat === 'REACTOR_CORE' ? 8.2 : 5.8,
    color: arenaFormat === 'REACTOR_CORE' ? theme.themeColor : 0xf59e0b,
  };
  const tacticalLift: PlatformData = {
    x: rotSign * 7.8,
    y: floorY + 1.8,
    z: -2.2 * rotSign,
    w: 5.6,
    h: 0.65,
    d: 5.2,
    isMoving: true,
    moveRangeY: 1.3,
    moveRangeZ: sector >= 6 ? 2.4 : 0,
    moveSpeed: moveSpeedBase * 0.85,
    baseX: rotSign * 7.8,
    baseY: floorY + 1.8,
    baseZ: -2.2 * rotSign,
  };

  const platforms: PlatformData[] = [
    mainDeck,
    westWing,
    eastWing,
    northCitadel,
    centralOverwatch,
    tacticalLift,
  ];

  // Crouchable Laser Gates guarding arena lanes and reactor approaches
  const laserGates: LaserGateData[] = [
    {
      x: -6.5,
      y: floorY,
      z: -3.2,
      w: 0.55,
      d: 6.2,
      clearanceY: 1.32,
      orientation: 'X',
      pulsePhase: 0.3,
    },
    {
      x: 6.5,
      y: floorY,
      z: 3.2,
      w: 0.55,
      d: 6.2,
      clearanceY: 1.32,
      orientation: 'X',
      pulsePhase: 1.5,
    },
    {
      x: 0,
      y: topOf(northCitadel),
      z: -6.2,
      w: 9.8,
      d: 0.55,
      clearanceY: 1.30,
      orientation: 'Z',
      pulsePhase: 2.3,
    },
  ];
  if (arenaFormat === 'CORE_EXTRACTION' || arenaFormat === 'GAUNTLET_LABYRINTH' || sector >= 4) {
    laserGates.push({
      x: 0,
      y: floorY,
      z: 5.2,
      w: 7.6,
      d: 0.55,
      clearanceY: 1.30,
      orientation: 'Z',
      pulsePhase: 3.1,
    });
  }

  // Tactical 3D Cover Bunkers arranged in a 360° crossfire ring (expanded for Labyrinth)
  const coverBlocks: CoverBlockData[] = [
    { x: -8.6, y: floorY, z: 3.6, w: 1.2, h: 1.2, d: 3.2 },
    { x: 8.6, y: floorY, z: -3.6, w: 1.2, h: 1.2, d: 3.2 },
    { x: -3.4, y: floorY, z: 4.8, w: 3.2, h: 1.18, d: 1.1 },
    { x: 3.4, y: floorY, z: -4.8, w: 3.2, h: 1.18, d: 1.1 },
    { x: westWing.x, y: topOf(westWing), z: westWing.z, w: 2.4, h: 1.12, d: 1.0 },
    { x: eastWing.x, y: topOf(eastWing), z: eastWing.z, w: 2.4, h: 1.12, d: 1.0 },
  ];
  if (arenaFormat === 'GAUNTLET_LABYRINTH') {
    coverBlocks.push(
      { x: -13.5, y: floorY, z: -1.5, w: 1.2, h: 1.35, d: 4.0 },
      { x: 13.5, y: floorY, z: 1.5, w: 1.2, h: 1.35, d: 4.0 },
      { x: 0, y: floorY, z: -1.2, w: 3.8, h: 1.25, d: 1.1 }
    );
  }

  // Volatile Plasma & Cryo Barrels near flank intersections
  const barrels: ExplosiveBarrelData[] = [
    { id: 1, x: -10.5, y: floorY, z: -1.8, kind: 'PLASMA' },
    { id: 2, x: 10.5, y: floorY, z: 1.8, kind: 'CRYO' },
    { id: 3, x: -2.2, y: floorY, z: -2.5, kind: 'PLASMA' },
    { id: 4, x: 2.4, y: floorY, z: 2.5, kind: 'CRYO' },
  ];

  // Anti-Gravity Jump Pads for effortless vertical mobility to upper tiers
  const jumpPads: JumpPadData[] = [
    { x: -16.8, y: floorY, z: 6.5, boostY: 15.2 },
    { x: 16.8, y: floorY, z: -6.5, boostY: 15.2 },
    { x: 0, y: floorY, z: 8.4, boostY: 15.8 },
    { x: -9.5, y: floorY, z: -8.4, boostY: 14.5 },
  ];

  // Tactical Bi-Directional Arena Teleporters
  const teleporters: ArenaTeleporterData[] = [
    {
      id: 'TP_W',
      x: -17.5,
      y: floorY,
      z: -8.5,
      targetX: 16.5,
      targetY: floorY + 0.5,
      targetZ: 8.0,
      color: theme.themeColor,
    },
    {
      id: 'TP_E',
      x: 17.5,
      y: floorY,
      z: 8.5,
      targetX: -16.5,
      targetY: floorY + 0.5,
      targetZ: -8.0,
      color: 0xd946ef,
    },
  ];

  // Regenerative Nano-Med Field Zone
  const healingZones: HealingZoneData[] = [
    {
      x: arenaFormat === 'REACTOR_CORE' ? 0 : rotSign * 11.5,
      y: floorY,
      z: arenaFormat === 'REACTOR_CORE' ? 6.2 : -6.8 * rotSign,
      radius: 2.6,
      healPerSec: 12,
      shieldPerSec: 8,
    },
  ];

  // Breakable Tactical Supply Crates (yield coins / HP / powerups)
  const supplyCrates: SupplyCrateData[] = [
    { id: 1, x: -14.8, y: floorY, z: 2.2, hp: 45, rewardKind: 'COINS' },
    { id: 2, x: 14.8, y: floorY, z: -2.2, hp: 45, rewardKind: 'POWERUP' },
    { id: 3, x: 0, y: floorY, z: 9.2, hp: 45, rewardKind: 'HP' },
  ];

  // High-Speed Impulse Strips across the Deck / Sky-Bridge
  const speedPads: SpeedPadData[] = [
    { x: -5.5, y: floorY, z: 0.4, dirX: 1, dirZ: 0, boostSpeed: 18 },
    { x: 5.5, y: floorY, z: -0.4, dirX: -1, dirZ: 0, boostSpeed: 18 },
  ];

  // Arena Mode-Specific Tactical Nodes / Security Keys
  const nodeCount = sector >= 12 ? 4 : 3;
  let arenaNodes: ArenaNodeConfig[] | undefined;
  let objectiveText = '';

  if (arenaFormat === 'HACK_NODES' || arenaFormat === 'REACTOR_CORE') {
    const allNodes: ArenaNodeConfig[] = [
      { id: 'N1', x: westWing.x, y: topOf(westWing), z: westWing.z - 1.8, kind: 'NODE', label: 'Nodo Oeste', hp: 140 + sector * 6 },
      { id: 'N2', x: eastWing.x, y: topOf(eastWing), z: eastWing.z + 1.8, kind: 'NODE', label: 'Nodo Este', hp: 140 + sector * 6 },
      { id: 'N3', x: 0, y: topOf(centralOverwatch), z: centralOverwatch.z, kind: 'NODE', label: arenaFormat === 'REACTOR_CORE' ? 'Núcleo Reactor' : 'Núcleo Central', hp: 160 + sector * 7 },
      { id: 'N4', x: 12.2, y: floorY, z: -7.6, kind: 'NODE', label: 'Relé Norte', hp: 140 + sector * 6 },
    ];
    arenaNodes = allNodes.slice(0, nodeCount);
    objectiveText =
      arenaFormat === 'REACTOR_CORE'
        ? `Sobrecarga los ${arenaNodes.length} Nodos del Reactor Central usando los campos curativos y activa el Portal.`
        : `Destruye o hackea los ${arenaNodes.length} Nodos Cuánticos de la arena y extrae por el Portal Norte.`;
  } else if (arenaFormat === 'CORE_EXTRACTION' || arenaFormat === 'GAUNTLET_LABYRINTH') {
    arenaNodes = [
      { id: 'K1', x: westWing.x, y: topOf(westWing), z: westWing.z, kind: 'KEY', label: 'Llave Alfa' },
      { id: 'K2', x: eastWing.x, y: topOf(eastWing), z: eastWing.z, kind: 'KEY', label: 'Llave Beta' },
      { id: 'K3', x: 0, y: topOf(centralOverwatch), z: centralOverwatch.z, kind: 'KEY', label: 'Llave del Reactor' },
    ];
    objectiveText =
      arenaFormat === 'GAUNTLET_LABYRINTH'
        ? 'Navega el laberinto blindado con los teletransportadores, recoge las 3 Llaves y escapa por el Portal.'
        : 'Cruza las barreras láser agachado, recupera las 3 Llaves de Seguridad y activa el Portal del Reactor.';
  } else {
    objectiveText =
      arenaFormat === 'SKY_BRIDGE'
        ? 'Domina el Puente Aéreo con las placas de impulso y derrota las 2 oleadas enemigas para abrir el Portal.'
        : 'Sobrevive al bloqueo de la arena: elimina ambas oleadas de refuerzos para liberar el Portal Norte.';
  }

  // 360° Arena Enemy Patrol Anchors around the whole battlefield
  const enemyAnchors = [
    { x: -11, y: floorY, z: -3.5, minX: -17, maxX: -4, minZ: -9.5, maxZ: 2.5 },
    { x: 11, y: floorY, z: 3.5, minX: 4, maxX: 17, minZ: -2.5, maxZ: 9.5 },
    { x: 0, y: topOf(northCitadel), z: -8.6, minX: -6.2, maxX: 6.2, minZ: -11.0, maxZ: -6.4 },
    { x: westWing.x, y: topOf(westWing), z: westWing.z, minX: westWing.x - 3.6, maxX: westWing.x + 3.6, minZ: westWing.z - 2.6, maxZ: westWing.z + 2.6 },
    { x: eastWing.x, y: topOf(eastWing), z: eastWing.z, minX: eastWing.x - 3.6, maxX: eastWing.x + 3.6, minZ: eastWing.z - 2.6, maxZ: eastWing.z + 2.6 },
    { x: 4.5, y: floorY + 1.4, z: -2.0, minX: -6.5, maxX: 12.0, minZ: -8.5, maxZ: 7.5 },
    { x: -4.5, y: floorY + 1.4, z: 2.0, minX: -12.0, maxX: 6.5, minZ: -7.5, maxZ: 8.5 },
    { x: 0, y: topOf(centralOverwatch) + 1.1, z: 0.5, minX: -4.5, maxX: 4.5, minZ: -3.0, maxZ: 3.5 },
    { x: 14.0, y: floorY, z: -6.5, minX: 6.0, maxX: 18.0, minZ: -10.5, maxZ: -1.0 },
  ];

  const enemies: LevelConfig['enemies'] = [];
  for (let i = 0; i < enemyCount; i++) {
    const a = enemyAnchors[i % enemyAnchors.length];
    const type = (i + sector) % 2 === 0 ? 'SKULL' : 'DRONE';
    enemies.push({
      type,
      x: a.x,
      y: type === 'DRONE' ? Math.max(a.y + 0.9, a.y) : a.y,
      z: a.z,
      patrolMinX: a.minX,
      patrolMaxX: a.maxX,
      patrolMinZ: a.minZ,
      patrolMaxZ: a.maxZ,
      hpBonus,
    });
  }

  const coins: LevelConfig['coins'] = [
    { x: -12.0, y: floorY + 0.9, z: 4.2, type: 'BIT', value: coinBase },
    { x: 12.0, y: floorY + 0.9, z: -4.2, type: 'BIT', value: coinBase },
    { x: westWing.x, y: topOf(westWing) + 1.0, z: westWing.z, type: 'GEAR', value: Math.round(coinBase * 2.0) },
    { x: eastWing.x, y: topOf(eastWing) + 1.0, z: eastWing.z, type: 'GEAR', value: Math.round(coinBase * 2.0) },
    { x: 0, y: topOf(centralOverwatch) + 1.1, z: centralOverwatch.z, type: 'CORE', value: Math.round(coinBase * 3.8) },
    { x: 0, y: topOf(northCitadel) + 1.0, z: -7.0, type: 'GEAR', value: Math.round(coinBase * 2.2) },
    { x: -6.5, y: floorY + 0.7, z: -3.2, type: 'GEAR', value: Math.round(coinBase * 1.8) },
    { x: 6.5, y: floorY + 0.7, z: 3.2, type: 'CORE', value: Math.round(coinBase * 3.2) },
  ];

  const threatSummary = `${enemyCount} centinelas + ${arenaFormat === 'PURGE_SWARM' || arenaFormat === 'SKY_BRIDGE' ? 'refuerzos oleada 2' : theme.subtitles[offsetInAct]}`;

  return {
    sector,
    title: `SECTOR ${padded}: ${theme.sectorTitles[offsetInAct]}`,
    subtitle: `${arenaFormatLabel} · ${theme.subtitles[offsetInAct]}`,
    objectiveText,
    arenaFormat,
    arenaFormatLabel,
    actNumber: actIdx + 1,
    actName: theme.name,
    loreBrief: `${actLore.biomeStory} ${actLore.allyWhisper}`,
    threatSummary,
    arenaWidth,
    arenaDepth,
    arenaNodes,
    reinforcementWaves: arenaFormat === 'PURGE_SWARM' || arenaFormat === 'SKY_BRIDGE' ? 2 : 1,
    themeColor: theme.themeColor,
    skyColor: theme.skyColor,
    fogDensity: 0.015 + Math.min(0.004, sector * 0.0001),
    terminalX: 0,
    terminalY: topOf(northCitadel),
    terminalZ: -10.2,
    platforms,
    laserGates,
    coverBlocks,
    barrels,
    jumpPads,
    teleporters,
    healingZones,
    supplyCrates,
    speedPads,
    enemies,
    coins,
    healthPacks: [
      { x: -16.5, y: floorY + 0.8, z: -8.2, healAmount: 48 + Math.floor(sector * 1.5) },
      { x: 16.5, y: floorY + 0.8, z: 8.2, healAmount: 55 + Math.floor(sector * 1.5) },
    ],
    shieldPacks: [
      { x: westWing.x + 2.5, y: topOf(westWing) + 0.8, z: westWing.z, shieldAmount: 45 },
      { x: eastWing.x - 2.5, y: topOf(eastWing) + 0.8, z: eastWing.z, shieldAmount: 50 },
    ],
  };
}

function buildBossOrMinibossSector(sector: number): LevelConfig {
  const padded = sector < 10 ? `0${sector}` : `${sector}`;
  const actIdx = Math.floor((sector - 1) / 5);
  const theme = ACT_THEMES[actIdx];
  const actLore = getActLore(sector);
  const isFinal = sector === 40;
  const isMajorBoss = sector % 10 === 0; // 10, 20, 30, 40

  const arenaConfigs: Record<
    number,
    {
      title: string;
      subtitle: string;
      objectiveText: string;
      bossKey: string;
      bossName: string;
      themeColor: number;
      skyColor: number;
      hpBonus: number;
    }
  > = {
    5: {
      title: 'SECTOR 05: BÓVEDA DEL PERFORADOR 3D',
      subtitle: 'Mini-Jefe: Titán Perforador MK-I',
      objectiveText: '¡Usa las coberturas 3D, agáchate bajo sus ráfagas y destruye al Titán Perforador MK-I!',
      bossKey: 'MINIBOSS_DRILL',
      bossName: 'TITÁN PERFORADOR MK-I [MINI-JEFE]',
      themeColor: 0xf97316,
      skyColor: 0x140605,
      hpBonus: 650,
    },
    10: {
      title: 'SECTOR 10: NÚCLEO DEL LEVIATÁN 3D',
      subtitle: 'Jefe de Acto: Leviatán Mainframe Cyber',
      objectiveText: '¡Rodea al Leviatán Mainframe en la arena 3D y destruye su núcleo cuántico!',
      bossKey: 'BOSS_DATA',
      bossName: 'LEVIATÁN MAINFRAME CYBER [JEFE]',
      themeColor: 0x06b6d4,
      skyColor: 0x020715,
      hpBonus: 1350,
    },
    15: {
      title: 'SECTOR 15: BASTIÓN APEX TESLA 3D',
      subtitle: 'Mini-Jefe: Apex Guardián Tesla',
      objectiveText: '¡Esquiva los arcos voltaicos entre plataformas y derrota al Apex Guardián Tesla!',
      bossKey: 'MINIBOSS_TESLA',
      bossName: 'APEX GUARDIÁN TESLA [MINI-JEFE]',
      themeColor: 0x3b82f6,
      skyColor: 0x020a1f,
      hpBonus: 1850,
    },
    20: {
      title: 'SECTOR 20: COLISEO EXCAVADOR CRONOS 3D',
      subtitle: 'Jefe de Acto: Cronos Excavador Titán',
      objectiveText: '¡Derrumba al colosal Cronos Excavador Titán aprovechando barriles explosivos y altura!',
      bossKey: 'BOSS_CRONOS_EXCAVATOR',
      bossName: 'CRONOS EXCAVADOR TITÁN [JEFE]',
      themeColor: 0xf97316,
      skyColor: 0x160702,
      hpBonus: 2600,
    },
    25: {
      title: 'SECTOR 25: NÚCLEO CERO ABSOLUTO 3D',
      subtitle: 'Mini-Jefe: Coloso Crio-Cuántico',
      objectiveText: '¡Funde el blindaje glacial del Coloso Crio-Cuántico desde las pasarelas elevadas!',
      bossKey: 'MINIBOSS_CRYO',
      bossName: 'COLOSO CRIO-CUÁNTICO [MINI-JEFE]',
      themeColor: 0x38bdf8,
      skyColor: 0x021220,
      hpBonus: 3100,
    },
    30: {
      title: 'SECTOR 30: CÚPULA SOLAR HYPERION 3D',
      subtitle: 'Jefe de Acto: Reactor Solar Hyperion',
      objectiveText: '¡Apaga el Reactor Solar Hyperion antes de que incinere la órbita!',
      bossKey: 'BOSS_HYPERION',
      bossName: 'REACTOR SOLAR HYPERION [JEFE]',
      themeColor: 0xfbbf24,
      skyColor: 0x1a0c02,
      hpBonus: 4200,
    },
    35: {
      title: 'SECTOR 35: NIDO BIOCIBERNÉTICO 3D',
      subtitle: 'Mini-Jefe: Bio-Meca Nanotech Apex',
      objectiveText: '¡Extermina al Bio-Meca Nanotech Apex y abre paso a la Ciudadela Final!',
      bossKey: 'MINIBOSS_NANOBEAST',
      bossName: 'BIO-MECA NANOTECH APEX [MINI-JEFE]',
      themeColor: 0x10b981,
      skyColor: 0x02160c,
      hpBonus: 4900,
    },
    40: {
      title: 'SECTOR 40: EL CRONOS TITAN PM - FORMA ABSOLUTA',
      subtitle: 'Batalla Final Suprema 3D: El Soberano del Sistema',
      objectiveText: '¡Destruye a la Forma Absoluta del Cronos Titan PM para conquistar los 40 Sectores!',
      bossKey: 'BOSS_CRONOS_ABSOLUTE',
      bossName: 'CRONOS TITAN PM - FORMA ABSOLUTA [JEFE FINAL]',
      themeColor: 0xf43f5e,
      skyColor: 0x080214,
      hpBonus: 7000,
    },
  };

  const cfg = arenaConfigs[sector];
  const rewardCore = Math.round(120 + sector * 12);
  const arenaWidth = isFinal ? 50 : 46;
  const arenaDepth = isFinal ? 26 : 24;

  // Full 360° Colosseum Floor + 4 Elevated Corner Catwalks
  const mainFloor: PlatformData = {
    x: 0,
    y: -1.6,
    z: 0,
    w: arenaWidth,
    h: 1.6,
    d: arenaDepth,
  };
  const catwalkNW: PlatformData = { x: -12, y: 2.3, z: -6.8, w: 8.5, h: 0.7, d: 5.2 };
  const catwalkSW: PlatformData = { x: -12, y: 2.3, z: 6.8, w: 8.5, h: 0.7, d: 5.2 };
  const catwalkNE: PlatformData = { x: 12, y: 2.3, z: -6.8, w: 8.5, h: 0.7, d: 5.2 };
  const catwalkSE: PlatformData = { x: 12, y: 2.3, z: 6.8, w: 8.5, h: 0.7, d: 5.2 };

  const floorY = topOf(mainFloor);

  return {
    sector,
    title: cfg ? cfg.title : `SECTOR ${padded}: ARENA DE COMBATE 3D`,
    subtitle: cfg ? cfg.subtitle : 'Combate Especial',
    objectiveText: cfg ? cfg.objectiveText : 'Derrota al enemigo principal.',
    arenaFormat: 'BOSS_COLISEUM',
    arenaFormatLabel: isMajorBoss ? 'COLISEO DE JEFE DE ACTO' : 'COLISEO DE MINI-JEFE',
    actNumber: actIdx + 1,
    actName: theme.name,
    loreBrief: `${actLore.biomeStory} ${actLore.architectTaunt}`,
    threatSummary: cfg.bossName,
    arenaWidth,
    arenaDepth,
    themeColor: cfg.themeColor,
    skyColor: cfg.skyColor,
    fogDensity: 0.015,
    terminalX: 0,
    terminalY: floorY,
    terminalZ: -arenaDepth / 2 + 2.4,
    platforms: [mainFloor, catwalkNW, catwalkSW, catwalkNE, catwalkSE],
    coverBlocks: [
      { x: -6.0, y: floorY, z: -3.4, w: 1.2, h: 1.22, d: 3.4 },
      { x: -6.0, y: floorY, z: 3.4, w: 1.2, h: 1.22, d: 3.4 },
      { x: 6.0, y: floorY, z: -3.4, w: 1.2, h: 1.22, d: 3.4 },
      { x: 6.0, y: floorY, z: 3.4, w: 1.2, h: 1.22, d: 3.4 },
    ],
    laserGates: [
      { x: -2.0, y: floorY, z: -7.2, w: 0.5, d: 4.5, clearanceY: 1.32, orientation: 'X', pulsePhase: 0.2 },
      { x: 2.0, y: floorY, z: 7.2, w: 0.5, d: 4.5, clearanceY: 1.32, orientation: 'X', pulsePhase: 1.8 },
    ],
    barrels: [
      { id: 1, x: 0, y: floorY, z: -5.4, kind: 'PLASMA' },
      { id: 2, x: 0, y: floorY, z: 5.4, kind: 'CRYO' },
      { id: 3, x: 14.0, y: floorY, z: 0, kind: 'PLASMA' },
    ],
    jumpPads: [
      { x: -17.5, y: floorY, z: 0, boostY: 15.8 },
      { x: 17.5, y: floorY, z: 0, boostY: 15.8 },
    ],
    teleporters: [
      { id: 'TP_B1', x: -18.5, y: floorY, z: -8.5, targetX: 18.5, targetY: floorY + 0.5, targetZ: 8.5, color: cfg.themeColor },
      { id: 'TP_B2', x: 18.5, y: floorY, z: 8.5, targetX: -18.5, targetY: floorY + 0.5, targetZ: -8.5, color: 0x00f0ff },
    ],
    healingZones: [
      { x: -16.0, y: floorY, z: 0, radius: 2.5, healPerSec: 10, shieldPerSec: 8 },
    ],
    supplyCrates: [
      { id: 1, x: -9.5, y: floorY, z: 7.5, hp: 50, rewardKind: 'HP' },
      { id: 2, x: 9.5, y: floorY, z: -7.5, hp: 50, rewardKind: 'POWERUP' },
    ],
    speedPads: [
      { x: -3.5, y: floorY, z: 8.5, dirX: 1, dirZ: 0, boostSpeed: 18 },
      { x: 3.5, y: floorY, z: -8.5, dirX: -1, dirZ: 0, boostSpeed: 18 },
    ],
    enemies: [
      {
        type: isMajorBoss ? 'BOSS' : 'MINIBOSS',
        bossKey: cfg.bossKey,
        name: cfg.bossName,
        x: 6,
        y: floorY,
        z: 0,
        patrolMinX: -8,
        patrolMaxX: 14,
        patrolMinZ: -6.5,
        patrolMaxZ: 6.5,
        hpBonus: cfg.hpBonus,
      },
    ],
    coins: [
      { x: -12, y: topOf(catwalkNW) + 1.0, z: -6.8, type: 'CORE', value: rewardCore },
      { x: -12, y: topOf(catwalkSW) + 1.0, z: 6.8, type: 'CORE', value: rewardCore },
      { x: 12, y: topOf(catwalkNE) + 1.0, z: -6.8, type: 'CORE', value: Math.round(rewardCore * 1.4) },
      { x: 12, y: topOf(catwalkSE) + 1.0, z: 6.8, type: 'CORE', value: Math.round(rewardCore * 1.4) },
    ],
    healthPacks: [
      { x: -12, y: topOf(catwalkNW) + 0.8, z: -6.8, healAmount: 75 + sector },
      { x: 12, y: topOf(catwalkSE) + 0.8, z: 6.8, healAmount: 75 + sector },
    ],
    shieldPacks: [
      { x: -12, y: topOf(catwalkSW) + 0.8, z: 6.8, shieldAmount: 60 },
      { x: 12, y: topOf(catwalkNE) + 0.8, z: -6.8, shieldAmount: 60 },
    ],
  };
}

export const SECTOR_LEVELS: LevelConfig[] = Array.from({ length: 40 }, (_, i) => {
  const sector = i + 1;
  return sector % 5 === 0 ? buildBossOrMinibossSector(sector) : buildStandardSector(sector);
});
