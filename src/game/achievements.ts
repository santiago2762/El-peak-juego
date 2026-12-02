/**
 * Logros Cyber Catalog & Progress Evaluation
 * Defines milestones that unlock floating 3D holographic monuments in the Orbital Plaza.
 */

import { CyberAchievementDef, CyberAchievementId, PlayerUpgrades } from './types';

export const CYBER_ACHIEVEMENTS: CyberAchievementDef[] = [
  {
    id: 'FIRST_BLOOD',
    title: 'Primer Contacto',
    subtitle: 'Bautismo Táctico',
    description: 'Derrota a tu primer enemigo o supera el Sector 01.',
    category: 'COMBAT',
    hologramColor: 0x00f0ff,
    accentHex: '#00f0ff',
    emblemKind: 'CROSSHAIR',
    rewardCoins: 40,
  },
  {
    id: 'MINIBOSS_HUNTER',
    title: 'Cazador de Guardianes',
    subtitle: 'Destructor de Élite',
    description: 'Derrota a cualquier Mini-Jefe de sector (5, 15, 25, 35) o Cortafuegos.',
    category: 'COMBAT',
    hologramColor: 0xf59e0b,
    accentHex: '#f59e0b',
    emblemKind: 'GUARDIAN_COIL',
    rewardCoins: 120,
  },
  {
    id: 'BOSS_SLAYER',
    title: 'Matatitanes Cyber',
    subtitle: 'Verdugo de Acto',
    description: 'Derrota a un Jefe Supremo de Acto (Sector 10, 20, 30 o 40).',
    category: 'COMBAT',
    hologramColor: 0xf43f5e,
    accentHex: '#f43f5e',
    emblemKind: 'BOSS_CROWN',
    rewardCoins: 200,
  },
  {
    id: 'SECTOR_40_CHAMPION',
    title: 'Soberano de los 40 Sectores',
    subtitle: 'Caída de Cronos',
    description: 'Vence a Cronos Titan Absoluto en el Sector 40.',
    category: 'COMBAT',
    hologramColor: 0xfacc15,
    accentHex: '#facc15',
    emblemKind: 'SERAPH_WINGS',
    rewardCoins: 450,
  },
  {
    id: 'SCORE_5K',
    title: 'Puntuación Táctica 5K',
    subtitle: 'Rango Operativo',
    description: 'Alcanza 5,000 puntos totales de combate y plaza.',
    category: 'SCORE',
    hologramColor: 0x38bdf8,
    accentHex: '#38bdf8',
    emblemKind: 'STAR_PYRAMID',
    rewardCoins: 80,
  },
  {
    id: 'SCORE_25K',
    title: 'Leyenda Orbital 25K',
    subtitle: 'Máxima Eficiencia',
    description: 'Alcanza 25,000 puntos totales acumulados.',
    category: 'SCORE',
    hologramColor: 0xfbbf24,
    accentHex: '#fbbf24',
    emblemKind: 'HELIX_TROPHY',
    rewardCoins: 250,
  },
  {
    id: 'STADIUM_ACE',
    title: 'Estrella del Estadio',
    subtitle: 'Dominio Deportivo 3D',
    description: 'Anota 3 goles en Penales o suma 10 pts en Básquet.',
    category: 'HUB',
    hologramColor: 0x10b981,
    accentHex: '#10b981',
    emblemKind: 'STADIUM_SPHERE',
    rewardCoins: 100,
  },
  {
    id: 'CASINO_HIGHROLLER',
    title: 'Rey de Cyber-Royale',
    subtitle: 'Fortuna Neón',
    description: 'Consigue un multiplicador ganador o premio exclusivo en el Casino.',
    category: 'HUB',
    hologramColor: 0xec4899,
    accentHex: '#ec4899',
    emblemKind: 'ROYAL_DIAMOND',
    rewardCoins: 120,
  },
  {
    id: 'BIO_ENGINEER',
    title: 'Bio-Ingeniero Evolucionado',
    subtitle: 'Sincronía Genética',
    description: 'Alcanza Rango Bio-Forja nivel 5 o superior.',
    category: 'HUB',
    hologramColor: 0x14b8a6,
    accentHex: '#14b8a6',
    emblemKind: 'DNA_RING',
    rewardCoins: 150,
  },
  {
    id: 'REALITY_BREAKER',
    title: 'Libertador de la Realidad',
    subtitle: 'Despertar del Núcleo',
    description: 'Completa los 6 capítulos del Modo Historia Final.',
    category: 'COMBAT',
    hologramColor: 0xe2e8f0,
    accentHex: '#f8fafc',
    emblemKind: 'REALITY_PRISM',
    rewardCoins: 500,
  },
  {
    id: 'STREAK_MASTER',
    title: 'Tormenta Imparable',
    subtitle: 'Racha Táctica 5x',
    description: 'Consigue una racha de 5 bajas consecutivas sin perder impulso.',
    category: 'COMBAT',
    hologramColor: 0xef4444,
    accentHex: '#ef4444',
    emblemKind: 'CROSSHAIR',
    rewardCoins: 110,
  },
  {
    id: 'RING_RUNNER',
    title: 'As del Circuito Orbital',
    subtitle: 'Acrobacia en Aros Nitro',
    description: 'Cruza los Aros Aéreos Nitro alrededor de la Plaza Orbital.',
    category: 'HUB',
    hologramColor: 0x22d3ee,
    accentHex: '#22d3ee',
    emblemKind: 'HELIX_TROPHY',
    rewardCoins: 140,
  },
  {
    id: 'SURVIVAL_LEGEND',
    title: 'Muro de Titanio',
    subtitle: 'Superviviente Oleada 5',
    description: 'Alcanza la Oleada 5 o superior en la Arena de Oleadas Infinitas.',
    category: 'COMBAT',
    hologramColor: 0x8b5cf6,
    accentHex: '#8b5cf6',
    emblemKind: 'GUARDIAN_COIL',
    rewardCoins: 180,
  },
  {
    id: 'ARSENAL_COLLECTOR',
    title: 'Coleccionista Maestro',
    subtitle: 'Armería de Vanguardia',
    description: 'Desbloquea al menos 5 armas o 5 trajes en tu perfil de operador.',
    category: 'SCORE',
    hologramColor: 0xf59e0b,
    accentHex: '#f59e0b',
    emblemKind: 'STAR_PYRAMID',
    rewardCoins: 130,
  },
  {
    id: 'RC_GRAND_PRIX',
    title: 'Piloto Supremo RC',
    subtitle: 'Gran Premio Mega-Plaza',
    description: 'Gana una carrera de carritos RC contra los 3 bots en la Pista Este.',
    category: 'HUB',
    hologramColor: 0x00f0ff,
    accentHex: '#00f0ff',
    emblemKind: 'STAR_PYRAMID',
    rewardCoins: 160,
  },
  {
    id: 'PARKOUR_SUMMIT',
    title: 'Escalador del Cielo',
    subtitle: 'Cima Skywalk Plaza',
    description: 'Sube la Torre Parkour Neón y abre el Cofre Dorado en la cima.',
    category: 'HUB',
    hologramColor: 0xfacc15,
    accentHex: '#facc15',
    emblemKind: 'HELIX_TROPHY',
    rewardCoins: 130,
  },
];

export interface CyberAchievementProgressCtx {
  score: number;
  pendingSector: number;
  enemiesDefeated: number;
  minibossesDefeated: number;
  bossesDefeated: number;
  soccerGoals: number;
  basketPoints: number;
  casinoWins: number;
  upgrades: PlayerUpgrades;
  storyUnlocked: boolean;
  storyCompleted: boolean;
  maxKillStreak?: number;
  ringsCircuitDone?: number;
  bestSurvivalWave?: number;
  unlockedWeaponsCount?: number;
  unlockedSuitsCount?: number;
  rcWins?: number;
  parkourChestsClaimed?: number;
}

export function isAchievementMet(id: CyberAchievementId, ctx: CyberAchievementProgressCtx): boolean {
  const bioRank = Object.values(ctx.upgrades || {}).reduce((a, b) => a + b, 0);
  switch (id) {
    case 'FIRST_BLOOD':
      return ctx.enemiesDefeated >= 1 || ctx.pendingSector >= 2;
    case 'MINIBOSS_HUNTER':
      return ctx.minibossesDefeated >= 1 || ctx.pendingSector >= 6;
    case 'BOSS_SLAYER':
      return ctx.bossesDefeated >= 1 || ctx.pendingSector >= 11 || ctx.storyUnlocked;
    case 'SECTOR_40_CHAMPION':
      return ctx.storyUnlocked || ctx.storyCompleted;
    case 'SCORE_5K':
      return ctx.score >= 5000;
    case 'SCORE_25K':
      return ctx.score >= 25000;
    case 'STADIUM_ACE':
      return ctx.soccerGoals >= 3 || ctx.basketPoints >= 10;
    case 'CASINO_HIGHROLLER':
      return ctx.casinoWins >= 1;
    case 'BIO_ENGINEER':
      return bioRank >= 5;
    case 'REALITY_BREAKER':
      return ctx.storyCompleted;
    case 'STREAK_MASTER':
      return (ctx.maxKillStreak || 0) >= 5;
    case 'RING_RUNNER':
      return (ctx.ringsCircuitDone || 0) >= 1;
    case 'SURVIVAL_LEGEND':
      return (ctx.bestSurvivalWave || 0) >= 5;
    case 'ARSENAL_COLLECTOR':
      return (ctx.unlockedWeaponsCount || 0) >= 5 || (ctx.unlockedSuitsCount || 0) >= 5;
    case 'RC_GRAND_PRIX':
      return (ctx.rcWins || 0) >= 1;
    case 'PARKOUR_SUMMIT':
      return (ctx.parkourChestsClaimed || 0) >= 1;
    default:
      return false;
  }
}

export function getAchievementProgress(
  id: CyberAchievementId,
  ctx: CyberAchievementProgressCtx,
  alreadyUnlocked = false
): { current: number; target: number; label: string } {
  const bioRank = Object.values(ctx.upgrades || {}).reduce((a, b) => a + b, 0);
  if (alreadyUnlocked) {
    switch (id) {
      case 'SCORE_5K':
        return { current: 5000, target: 5000, label: '5,000 / 5,000 PTS' };
      case 'SCORE_25K':
        return { current: 25000, target: 25000, label: '25,000 / 25,000 PTS' };
      case 'BIO_ENGINEER':
        return { current: Math.max(5, bioRank), target: 5, label: `Rango ${Math.max(5, bioRank)} / 5` };
      default:
        return { current: 1, target: 1, label: 'Hito completado' };
    }
  }

  switch (id) {
    case 'FIRST_BLOOD':
      return {
        current: ctx.enemiesDefeated >= 1 || ctx.pendingSector >= 2 ? 1 : 0,
        target: 1,
        label: `${Math.min(1, ctx.enemiesDefeated)} / 1 enemigo`,
      };
    case 'MINIBOSS_HUNTER':
      return {
        current: ctx.minibossesDefeated >= 1 || ctx.pendingSector >= 6 ? 1 : 0,
        target: 1,
        label: `${Math.min(1, ctx.minibossesDefeated)} / 1 mini-jefe`,
      };
    case 'BOSS_SLAYER':
      return {
        current: ctx.bossesDefeated >= 1 || ctx.pendingSector >= 11 || ctx.storyUnlocked ? 1 : 0,
        target: 1,
        label: `${Math.min(1, ctx.bossesDefeated)} / 1 jefe de acto`,
      };
    case 'SECTOR_40_CHAMPION':
      return {
        current: ctx.storyUnlocked ? 1 : 0,
        target: 1,
        label: `Sector ${Math.min(40, ctx.pendingSector)} / 40`,
      };
    case 'SCORE_5K':
      return {
        current: Math.min(5000, Math.round(ctx.score)),
        target: 5000,
        label: `${Math.min(5000, Math.round(ctx.score)).toLocaleString()} / 5,000 PTS`,
      };
    case 'SCORE_25K':
      return {
        current: Math.min(25000, Math.round(ctx.score)),
        target: 25000,
        label: `${Math.min(25000, Math.round(ctx.score)).toLocaleString()} / 25,000 PTS`,
      };
    case 'STADIUM_ACE': {
      const ratioGoal = ctx.soccerGoals / 3;
      const ratioBasket = ctx.basketPoints / 10;
      return ratioGoal >= ratioBasket
        ? {
            current: Math.min(3, ctx.soccerGoals),
            target: 3,
            label: `${Math.min(3, ctx.soccerGoals)} / 3 goles (o 10 pts básquet)`,
          }
        : {
            current: Math.min(10, ctx.basketPoints),
            target: 10,
            label: `${Math.min(10, ctx.basketPoints)} / 10 pts básquet (o 3 goles)`,
          };
    }
    case 'CASINO_HIGHROLLER':
      return {
        current: Math.min(1, ctx.casinoWins),
        target: 1,
        label: `${Math.min(1, ctx.casinoWins)} / 1 victoria casino`,
      };
    case 'BIO_ENGINEER':
      return {
        current: Math.min(5, bioRank),
        target: 5,
        label: `Rango ${bioRank} / 5`,
      };
    case 'REALITY_BREAKER':
      return {
        current: ctx.storyCompleted ? 1 : 0,
        target: 1,
        label: ctx.storyCompleted ? 'Realidad liberada' : 'Completa Historia Final',
      };
    case 'STREAK_MASTER':
      return {
        current: Math.min(5, ctx.maxKillStreak || 0),
        target: 5,
        label: `Racha máx ${Math.min(5, ctx.maxKillStreak || 0)} / 5`,
      };
    case 'RING_RUNNER':
      return {
        current: Math.min(1, ctx.ringsCircuitDone || 0),
        target: 1,
        label: `${Math.min(1, ctx.ringsCircuitDone || 0)} / 1 circuito completo`,
      };
    case 'SURVIVAL_LEGEND':
      return {
        current: Math.min(5, ctx.bestSurvivalWave || 0),
        target: 5,
        label: `Oleada ${Math.min(5, ctx.bestSurvivalWave || 0)} / 5`,
      };
    case 'ARSENAL_COLLECTOR': {
      const w = ctx.unlockedWeaponsCount || 0;
      const s = ctx.unlockedSuitsCount || 0;
      const best = Math.max(w, s);
      return {
        current: Math.min(5, best),
        target: 5,
        label: `${Math.min(5, best)} / 5 piezas (${w} armas · ${s} trajes)`,
      };
    }
    default:
      return { current: 0, target: 1, label: '0 / 1' };
  }
}
