/**
 * Interactive 3D Hub NPC Dialogue Modal with Real Spanish Voice Lines & Varied Dialogues
 * Supports Comandante Vance, Dra. Elena Vos, Entrenador Bolt, DJ Nova & Meka-R9.
 * Zero backdrop-filter over active WebGL canvas.
 */

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Shield,
  Heart,
  X,
  AlertTriangle,
  Radio,
  Stethoscope,
  ShoppingBag,
  Rocket,
  CheckCircle2,
  MessageSquare,
  Trophy,
  Music,
  Wrench,
  RotateCcw,
  Footprints,
  Coins,
  Bomb,
  Volume2,
  VolumeX,
  Shuffle,
} from 'lucide-react';
import { LevelConfig, PlayerStats } from '../game/types';
import { getActLore } from '../game/story';
import { soundManager } from '../audio/soundManager';

export type HubDialogNpcId = 'NPC_COMMANDER' | 'NPC_MEDIC' | 'NPC_COACH' | 'NPC_DJ' | 'NPC_MECHANIC';

interface NpcDialogModalProps {
  npcId: HubDialogNpcId;
  stats: PlayerStats;
  nextSectorConfig: LevelConfig;
  soccerGoals?: number;
  basketPoints?: number;
  canClaimBuff: boolean;
  onClaimBuff: () => void;
  onOpenShop: () => void;
  onOpenShoeShop?: () => void;
  onResetBalls?: () => void;
  onLaunchMission: () => void;
  onClose: () => void;
}

export const NpcDialogModal: React.FC<NpcDialogModalProps> = ({
  npcId,
  stats,
  nextSectorConfig,
  soccerGoals = 0,
  basketPoints = 0,
  canClaimBuff,
  onClaimBuff,
  onOpenShop,
  onOpenShoeShop,
  onResetBalls,
  onLaunchMission,
  onClose,
}) => {
  const [topicIndex, setTopicIndex] = useState(0);
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [voiceMode, setVoiceMode] = useState<'HUMAN_AI' | 'FALLBACK' | null>(null);

  const nextNum = nextSectorConfig.sector;
  const padded = nextNum < 10 ? `0${nextNum}` : `${nextNum}`;
  const isBoss = nextNum % 10 === 0;
  const isMiniBoss = !isBoss && nextNum % 5 === 0;
  const actLore = getActLore(nextNum);
  const actNum = nextSectorConfig.actNumber || actLore.act;
  const actName = nextSectorConfig.actName || actLore.name;
  const formatLabel = nextSectorConfig.arenaFormatLabel || 'ARENA TÁCTICA 360°';
  const threatSummary = nextSectorConfig.threatSummary || nextSectorConfig.subtitle;
  const hpPct = Math.round((stats.hp / Math.max(1, stats.maxHp)) * 100);
  const shieldPct = Math.round((stats.shield / Math.max(1, stats.maxShield)) * 100);
  const bioRank = Object.values(stats.upgrades).reduce((a, b) => a + b, 0);

  const npcDataMap = useMemo(
    () => ({
      NPC_COMMANDER: {
        roleTitle: 'OFICIAL DE OPERACIONES TÁCTICAS',
        name: 'COMANDANTE VANCE',
        borderClass: 'border-cyan-400/75 shadow-[0_0_40px_rgba(0,240,255,0.22)]',
        badgeClass: 'bg-cyan-500/15 border-cyan-400/40 text-cyan-300',
        tabActiveClass: 'bg-cyan-500/20 border-cyan-400 text-cyan-200',
        ctaClass: 'bg-cyan-500 hover:bg-cyan-400 text-slate-950 shadow-[0_0_20px_rgba(0,240,255,0.3)]',
        buffLabel: 'RECLAMAR +25 ESCUDO GRATIS',
        icon: <Radio className="w-6 h-6" />,
        buffIcon: <Shield className="w-4 h-4" />,
        topics: [
          {
            label: 'Info del Nivel',
            emotionTag: isBoss ? 'Tenso y Decidido' : 'Firme y Protector',
            emotionHint: isBoss
              ? 'Deep, tense yet deeply caring veteran Spanish commander warning a close comrade before a boss fight'
              : 'Warm, grounded Spanish tactical commander speaking naturally with protective resolve and a soft exhale',
            text: isBoss
              ? `Atento, ${stats.playerName}. El siguiente despliegue es el Sector ${padded} (${nextSectorConfig.title}) bajo formato ${formatLabel}, en el Acto ${actNum}: ${actName}. Tu amenaza principal es ${threatSummary}. Usa las cuatro pasarelas elevadas de la arena y no bajes la guardia.`
              : isMiniBoss
              ? `Escucha el parte táctico, ${stats.playerName}: el Sector ${padded}, ${nextSectorConfig.title}, opera como ${formatLabel} en ${actName}. Nuestros sensores marcan a ${threatSummary}. ${nextSectorConfig.objectiveText}`
              : `Parte oficial para el Sector ${padded}: ${nextSectorConfig.title}, dentro del Acto ${actNum} (${actName}). El escenario es una arena 360° en formato ${formatLabel}. Amenaza estimada: ${threatSummary}. Objetivo: ${nextSectorConfig.objectiveText}`,
            spokenScript: isBoss
              ? `<breath> Atento, ${stats.playerName}. El siguiente despliegue es el Sector ${padded}, ${nextSectorConfig.title}, bajo formato ${formatLabel} en ${actName}. Tu amenaza principal es ${threatSummary}. <breath> Usa las pasarelas elevadas de la arena y no bajes la guardia.`
              : isMiniBoss
              ? `<gasp> Escucha el parte táctico, ${stats.playerName}: el Sector ${padded}, ${nextSectorConfig.title}, opera como ${formatLabel} en ${actName}. Nuestros sensores marcan a ${threatSummary}. ${nextSectorConfig.objectiveText}`
              : `<breath> Parte oficial para el Sector ${padded}: ${nextSectorConfig.title}, Acto ${actNum}, ${actName}. El escenario es una arena cerrada en formato ${formatLabel}. Amenaza: ${threatSummary}. <breath> Objetivo: ${nextSectorConfig.objectiveText}`,
          },
          {
            label: 'Historia APEX-40',
            emotionTag: 'Confesión Sincera',
            emotionHint: 'Somber, intimate, determined veteran commander confiding the truth about their digital prison',
            text: `¿Quieres saber la verdad detrás de ${actName}? ${actLore.biomeStory} El Arquitecto nos borra la memoria cada vez que caemos en APEX-40 para que olvidemos el mundo real y a quienes nos esperan afuera, como Elena. Cada sector liberado resquebraja su cárcel.`,
            spokenScript: `<breath> ¿Quieres saber la verdad detrás de ${actName}? ${actLore.biomeStory} <breath> El Arquitecto nos borra la memoria cada vez que caemos en APEX-40 para que olvidemos el mundo real y a quienes nos esperan afuera... como Elena. Cada sector liberado resquebraja su cárcel.`,
          },
          {
            label: 'Táctica de Arena',
            emotionTag: 'Mentor Cercano',
            emotionHint: 'Experienced veteran Spanish mentor giving practical combat advice with warmth and respect',
            text: `En estas arenas tácticas ya no corres en línea recta: domina el centro, usa los propulsores para subir a los balcones y agáchate bajo los anillos láser sin parar de moverte. Con tu Bio-Forja en nivel ${bioRank}, pelea en 360 grados.`,
            spokenScript: `En estas arenas tácticas ya no corres en línea recta... <breath> domina el centro, usa los propulsores para subir a los balcones y agáchate bajo los anillos láser sin parar de moverte. Con tu Bio-Forja en nivel ${bioRank}, pelea en trescientos sesenta grados.`,
          },
          {
            label: 'Equipamiento',
            emotionTag: 'Consejo de Hermano',
            emotionHint: 'Encouraging older-brother tone in natural Spanish, practical and supportive',
            text:
              stats.coins >= 120
                ? `Llevas ${stats.coins} créditos acumulados, ${stats.playerName}. Antes de cruzar al Sector ${padded}, pasa por la Armería o la Bio-Forja: en formato ${formatLabel}, un arma con buena cadencia y escudo alto marcan la diferencia.`
                : `Si te faltan créditos para enfrentar el Sector ${padded}, compite en las canchas o prueba el Casino Cyber-Royale. Más vale entrar armado a ${actName} que lamentarlo frente al enemigo.`,
            spokenScript:
              stats.coins >= 120
                ? `<laugh> Llevas ${stats.coins} créditos acumulados, ${stats.playerName}. Antes de cruzar al Sector ${padded}, pasa por la Armería o la Bio-Forja. En formato ${formatLabel}, un arma con buena cadencia y escudo alto marcan la diferencia.`
                : `<breath> Si te faltan créditos para enfrentar el Sector ${padded}, compite en las canchas o prueba el Casino Cyber-Royale. Más vale entrar armado a ${actName} que lamentarlo frente al enemigo.`,
          },
          {
            label: 'Mega-Plaza 72m',
            emotionTag: 'Orgullo Táctico',
            emotionHint: 'Proud Spanish veteran commander describing the enlarged orbital plaza, teleporters and observatory',
            text: `Ampliamos la Plaza Orbital a setenta y dos metros, ${stats.playerName}. Ahora tienes cuatro portales rápidos en las esquinas, el Observatorio con el Códice de Historia al norte, la Pista RC al este y el Monumento al Titán Vanguardia vigilando el cielo.`,
            spokenScript: `<breath> Ampliamos la Plaza Orbital a setenta y dos metros, ${stats.playerName}. Ahora tienes cuatro portales rápidos en las esquinas, el Observatorio con el Códice de Historia al norte, la Pista RC al este y el Monumento al Titán Vanguardia.`,
          },
        ],
      },
      NPC_MEDIC: {
        roleTitle: 'JEFA DE BIOINGENIERÍA MED-BAY',
        name: 'DRA. ELENA VOS',
        borderClass: 'border-emerald-400/75 shadow-[0_0_40px_rgba(16,185,129,0.22)]',
        badgeClass: 'bg-emerald-500/15 border-emerald-400/40 text-emerald-300',
        tabActiveClass: 'bg-emerald-500/20 border-emerald-400 text-emerald-200',
        ctaClass: 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 shadow-[0_0_20px_rgba(16,185,129,0.3)]',
        buffLabel: 'APLICAR +35 HP NANOGEL GRATIS',
        icon: <Stethoscope className="w-6 h-6" />,
        buffIcon: <Heart className="w-4 h-4" />,
        topics: [
          {
            label: 'Diagnóstico y Sector',
            emotionTag: hpPct < 65 ? 'Preocupada y Dulce' : 'Aliviada y Cálida',
            emotionHint:
              hpPct < 65
                ? 'Concerned, gentle, caring female Spanish doctor rushing warmly to heal a wounded friend'
                : 'Relieved, smiling, affectionate female Spanish doctor speaking tenderly with gentle warmth',
            text:
              hpPct < 65
                ? `¡Ay, ${stats.playerName}, mírate cómo vienes! Tienes la salud al ${hpPct} por ciento y el Sector ${padded} (${nextSectorConfig.title}) en formato ${formatLabel} no perdona fallos. Déjame aplicarte mi Nanogel antes de enfrentar a ${threatSummary}.`
                : `Tu pulso marca ${hpPct} por ciento de salud y ${shieldPct} de escudo, ${stats.playerName}. Estás listo para el Sector ${padded}: ${nextSectorConfig.title}, en ${actName}. Recuerda tu misión ahí adentro: ${nextSectorConfig.objectiveText}`,
            spokenScript:
              hpPct < 65
                ? `<gasp> ¡Ay, ${stats.playerName}, mírate cómo vienes! <breath> Tienes la salud al ${hpPct} por ciento y el Sector ${padded}, ${nextSectorConfig.title}, en formato ${formatLabel} no perdona fallos. Déjame aplicarte mi Nanogel antes de enfrentar a ${threatSummary}.`
                : `<breath> Tu pulso marca ${hpPct} por ciento de salud y ${shieldPct} de escudo, ${stats.playerName}. Estás listo para el Sector ${padded}: ${nextSectorConfig.title}, en ${actName}. Recuerda tu misión ahí adentro: ${nextSectorConfig.objectiveText}`,
          },
          {
            label: 'Memoria y Origen',
            emotionTag: 'Apasionada y Sabia',
            emotionHint: 'Passionate female Spanish scientist revealing hidden lore about APEX-40 memory erasure',
            text: `Analicé los datos del Acto ${actNum}, ${actName}: ${actLore.biomeStory} Si ves que las jaulas del Arquitecto intentan hacerte dudar de quién eres, aferra tu mente a la voz de Elena desde el exterior.`,
            spokenScript: `Analicé los datos del Acto ${actNum}, ${actName}: <breath> ${actLore.biomeStory} Si ves que las jaulas del Arquitecto intentan hacerte dudar de quién eres... aferra tu mente a la voz de Elena desde el exterior.`,
          },
          {
            label: 'Protocolo Med-Bay',
            emotionTag: 'Promesa Cercana',
            emotionHint: 'Tender, reassuring female voice making a heartfelt promise to keep checking on the player',
            text: `Cada arena del Sector ${padded} tiene cápsulas verdes de curación y celdas de escudo escondidas en los balcones altos. Úsalas en pleno combate, y al regresar al Portal yo siempre te estaré esperando en la Med-Bay.`,
            spokenScript: `<breath> Cada arena del Sector ${padded} tiene cápsulas verdes de curación y celdas de escudo escondidas en los balcones altos. Úsalas en pleno combate... y al regresar al Portal yo siempre te estaré esperando en la Med-Bay.`,
          },
          {
            label: 'Regeneración Activa',
            emotionTag: 'Complicidad Alegre',
            emotionHint: 'Warm, upbeat female Spanish scientist sharing a smart tactical tip with a soft smile',
            text: `Entre tú y yo, diseñé en secreto los exotrajes médicos de la Armería y los módulos de la Bio-Forja para proteger tu sinapsis real. ¡Combínalos y ni ${threatSummary} podrá borrarnos!`,
            spokenScript: `<laugh> Entre tú y yo, diseñé en secreto los exotrajes médicos de la Armería y los módulos de la Bio-Forja para proteger tu sinapsis real. ¡Combínalos y ni ${threatSummary} podrá borrarnos!`,
          },
          {
            label: 'Nexo Café y Códice',
            emotionTag: 'Ternura y Curiosidad',
            emotionHint: 'Warm caring female Spanish doctor recommending the Zen pond, Nexus Cafe and Story Codex',
            text: `Cuando necesites respirar entre sectores, date una vuelta por el Estanque Koi Zen o tómate un Espresso en el Nexo Café para acelerar tus reflejos. Y si quieres leer nuestra historia completa, abre el Códice en el Observatorio Norte.`,
            spokenScript: `<breath> Cuando necesites respirar entre sectores, date una vuelta por el Estanque Koi Zen o tómate un Espresso en el Nexo Café para acelerar tus reflejos. Y si quieres leer nuestra historia completa, abre el Códice en el Observatorio Norte.`,
          },
        ],
      },
      NPC_COACH: {
        roleTitle: 'ÁRBITRO Y ENTRENADOR DEPORTIVO',
        name: 'ENTRENADOR BOLT',
        borderClass: 'border-orange-400/75 shadow-[0_0_40px_rgba(249,115,22,0.22)]',
        badgeClass: 'bg-orange-500/15 border-orange-400/40 text-orange-300',
        tabActiveClass: 'bg-orange-500/20 border-orange-400 text-orange-200',
        ctaClass: 'bg-orange-500 hover:bg-orange-400 text-slate-950 shadow-[0_0_20px_rgba(249,115,22,0.3)]',
        buffLabel: 'HIDRATACIÓN: +20 ESCUDO Y +15 HP',
        icon: <Trophy className="w-6 h-6" />,
        buffIcon: <Shield className="w-4 h-4" />,
        topics: [
          {
            label: 'Prep. Nivel y Deporte',
            emotionTag: 'Puro Fuego Competitivo',
            emotionHint: 'Passionate, energetic Spanish sports coach connecting training with the upcoming Sector arena',
            text: `¡Ajá, ahí está mi estrella, ${stats.playerName}! Antes de saltar a la arena del Sector ${padded} (${nextSectorConfig.title}, formato ${formatLabel}), ¡calienta muñeca y piernas aquí en la cancha! Llevas ${soccerGoals} goles y ${basketPoints} puntos de básquet.`,
            spokenScript: `<laugh> ¡Ajá, ahí está mi estrella, ${stats.playerName}! Antes de saltar a la arena del Sector ${padded}, ${nextSectorConfig.title}, en formato ${formatLabel}... ¡calienta muñeca y piernas aquí en la cancha! Llevas ${soccerGoals} goles y ${basketPoints} puntos de básquet.`,
          },
          {
            label: 'El Estadio Libre',
            emotionTag: 'Euforia con Historia',
            emotionHint: 'Warm, nostalgic Spanish coach talking about real stadiums outside the APEX-40 simulation',
            text: `¿Sabes por qué monté estas canchas en medio de APEX-40? Porque El Arquitecto quiere que olvidemos cómo se sentía correr bajo un estadio de verdad. Cada gol y cada victoria hasta el Sector 40 nos acerca a jugar afuera.`,
            spokenScript: `<breath> ¿Sabes por qué monté estas canchas en medio de APEX-40? Porque El Arquitecto quiere que olvidemos cómo se sentía correr bajo un estadio de verdad. Cada gol y cada victoria hasta el Sector 40 nos acerca a jugar afuera.`,
          },
          {
            label: 'Calzado y Movilidad',
            emotionTag: 'Secreto de Vestuario',
            emotionHint: 'Conspiratorial, excited Spanish sports coach whispering a pro tip with a chuckle',
            text: `Oye, para sobrevivir al ${formatLabel} del Sector ${padded} y esquivar a ${threatSummary}, necesitas tenis con buen impulso de la Zapatería Cyber-Stride. Con doble salto y derrape lateral vas a volar por toda la arena.`,
            spokenScript: `Oye, para sobrevivir al ${formatLabel} del Sector ${padded} y esquivar a ${threatSummary}... <laugh> necesitas tenis con buen impulso de la Zapatería Cyber-Stride. Con doble salto y derrape lateral vas a volar por toda la arena.`,
          },
          {
            label: 'Torneos con Apuesta',
            emotionTag: 'Hype Máximo',
            emotionHint: 'High-energy stadium announcer vibe mixed with affectionate coach pride',
            text: `¡Entra al Torneo oficial de 5 penales contra el Arquero Élite o al Contrarreloj de triples apostando Nano-Créditos! Con el premio multiplicado podrás armarte hasta los dientes para ${actName}.`,
            spokenScript: `<gasp> ¡Entra al Torneo oficial de 5 penales contra el Arquero Élite o al Contrarreloj de triples apostando Nano-Créditos! <laugh> Con el premio multiplicado podrás armarte hasta los dientes para ${actName}.`,
          },
          {
            label: 'Torre Parkour y Aros',
            emotionTag: 'Adrenalina Pura',
            emotionHint: 'Excited Spanish athletic coach challenging the player to climb the Parkour Tower and clear 10 stunt rings',
            text: `¡Atención atleta! Levantamos una Torre de Parkour enorme en la zona sur con un Cofre Dorado de +75 créditos en la cima, y expandimos el circuito aéreo a diez aros acrobáticos para la Hoverbike. ¡Ve por ese récord!`,
            spokenScript: `<laugh> ¡Atención atleta! Levantamos una Torre de Parkour enorme en la zona sur con un Cofre Dorado en la cima, y expandimos el circuito aéreo a diez aros acrobáticos para la Hoverbike. ¡Ve por ese récord!`,
          },
        ],
      },
      NPC_DJ: {
        roleTitle: 'RESIDENTE CYBER-LOUNGE SONORO',
        name: 'DJ NOVA',
        borderClass: 'border-fuchsia-400/75 shadow-[0_0_40px_rgba(217,70,239,0.22)]',
        badgeClass: 'bg-fuchsia-500/15 border-fuchsia-400/40 text-fuchsia-300',
        tabActiveClass: 'bg-fuchsia-500/20 border-fuchsia-400 text-fuchsia-200',
        ctaClass: 'bg-fuchsia-500 hover:bg-fuchsia-400 text-slate-950 shadow-[0_0_20px_rgba(217,70,239,0.3)]',
        buffLabel: 'RECLAMAR +15 NANO-CRÉDITOS VIP',
        icon: <Music className="w-6 h-6" />,
        buffIcon: <Coins className="w-4 h-4" />,
        topics: [
          {
            label: 'Frecuencia del Sector',
            emotionTag: 'Vibra Eléctrica',
            emotionHint: 'Vibrant, charismatic female Spanish club DJ briefing the player about the next sector beat and atmosphere',
            text: `¡Eeeey, ${stats.playerName}! Acabo de pinchar la frecuencia del Sector ${padded}: ${nextSectorConfig.title}. En el Acto ${actNum} (${actName}) te espera una arena ${formatLabel} con ${threatSummary}. ¡Sube el ritmo y haz que bailen con tus disparos!`,
            spokenScript: `<laugh> ¡Eeeey, ${stats.playerName}! Acabo de pinchar la frecuencia del Sector ${padded}: ${nextSectorConfig.title}. En ${actName} te espera una arena ${formatLabel} con ${threatSummary}. ¡Sube el ritmo y haz que bailen con tus disparos!`,
          },
          {
            label: 'Señal de Elena',
            emotionTag: 'Soñadora y Emotiva',
            emotionHint: 'Young Spanish woman sharing a touching secret about hearing Elena signal through her DJ mixer',
            text: `¿Te cuento algo hermoso? Entre los bajos de mi consola capté la transmisión real de Elena desde fuera de la prisión... Me dijo que cada victoria en ${actName} debilita los muros del Arquitecto. ¡Cuando caiga el Sector 40 pincharé en el mundo real!`,
            spokenScript: `<breath> ¿Te cuento algo hermoso? Entre los bajos de mi consola capté la transmisión real de Elena desde fuera de la prisión... Me dijo que cada victoria en ${actName} debilita los muros del Arquitecto. ¡Cuando caiga el Sector 40 pincharé en el mundo real!`,
          },
          {
            label: 'Bono VIP de Pista',
            emotionTag: 'Generosa y Divertida',
            emotionHint: 'Cheeky, warm female Spanish DJ slipping VIP credits to a friend with a wink in her voice',
            text: `Shhh, no se lo digas al Comandante Vance... pero toma +15 Nano-Créditos VIP cortesía de la cabina para que te prepares antes del Sector ${padded}. ¡Brilla en esa arena!`,
            spokenScript: `Shhh, no se lo digas al Comandante Vance... <laugh> pero toma quince Nano-Créditos VIP cortesía de la cabina para que te prepares antes del Sector ${padded}. ¡Brilla en esa arena!`,
          },
          {
            label: 'Casino Cyber-Royale',
            emotionTag: 'Emoción Pura',
            emotionHint: 'Playful, intrigued female Spanish speaker teasing about golden exclusive casino loot',
            text: `Si quieres reventar el ${formatLabel} del Sector ${padded} con estilo dorado, pásate primero por el Casino Cyber-Royale. Sus armas y tenis exclusivos son pura dinamita.`,
            spokenScript: `<gasp> Si quieres reventar el ${formatLabel} del Sector ${padded} con estilo dorado... pásate primero por el Casino Cyber-Royale. ¡Sus armas y tenis exclusivos son pura dinamita!`,
          },
          {
            label: 'Pista de Baile y Deseos',
            emotionTag: 'Fiesta Total',
            emotionHint: 'Playful cheerful female Spanish DJ inviting the player to step on the 4x4 reactive dancefloor and wishing fountain',
            text: `¡Oye, mira la pista de baile reactiva de cuatro por cuatro luces frente a mi cabina! Si pisas los paneles cambian de ritmo contigo, y si lanzas una moneda a la Fuente de los Deseos puedes ganar bendiciones sorpresa o jackpots de créditos.`,
            spokenScript: `<laugh> ¡Oye, mira la pista de baile reactiva frente a mi cabina! Si pisas los paneles cambian de ritmo contigo, y en la Fuente de los Deseos puedes ganar bendiciones sorpresa o jackpots de créditos.`,
          },
        ],
      },
      NPC_MECHANIC: {
        roleTitle: 'INGENIERO JEFE DEL HANGAR SUR-ESTE',
        name: 'MEKA-R9',
        borderClass: 'border-sky-400/75 shadow-[0_0_40px_rgba(14,165,233,0.22)]',
        badgeClass: 'bg-sky-500/15 border-sky-400/40 text-sky-300',
        tabActiveClass: 'bg-sky-500/20 border-sky-400 text-sky-200',
        ctaClass: 'bg-sky-500 hover:bg-sky-400 text-slate-950 shadow-[0_0_20px_rgba(14,165,233,0.3)]',
        buffLabel: stats.bombsCount < stats.maxBombs ? 'OBSEQUIAR +1 BOMBA CUÁNTICA' : 'OBSEQUIAR +25 🪙 DE CHATARRA',
        icon: <Wrench className="w-6 h-6" />,
        buffIcon: <Bomb className="w-4 h-4" />,
        topics: [
          {
            label: 'Análisis de Arena',
            emotionTag: 'Orgullo de Taller',
            emotionHint: 'Jovial, folksy veteran Spanish mechanic analyzing the next 360 arena and offering gear tips',
            text: `¡Pasa, ${stats.playerName}, no pises la grasa cuántica! Estuve mapeando la arquitectura del Sector ${padded} (${nextSectorConfig.title}): es una arena cerrada de ${actName} en modo ${formatLabel}. Hay coberturas blindadas, barriles explosivos y plataformas de salto para rodear a ${threatSummary}.`,
            spokenScript: `<laugh> ¡Pasa, ${stats.playerName}, no pises la grasa cuántica! Estuve mapeando la arquitectura del Sector ${padded}, ${nextSectorConfig.title}: es una arena cerrada de ${actName} en modo ${formatLabel}. Hay coberturas blindadas, barriles explosivos y plataformas de salto para rodear a ${threatSummary}.`,
          },
          {
            label: 'Crónica del Arquitecto',
            emotionTag: 'Sabiduría Veterana',
            emotionHint: 'Gruff yet heartfelt veteran engineer recalling how the Architect corrupted the orbital grid',
            text: `Antes de que El Arquitecto cerrara APEX-40, yo construí los motores de estas estaciones. Hoy convirtió ${actName} en un calabozo: ${actLore.biomeStory} Pero tú y tu Dron Compañero ya están reescribiendo las reglas.`,
            spokenScript: `<breath> Antes de que El Arquitecto cerrara APEX-40, yo construí los motores de estas estaciones. Hoy convirtió ${actName} en un calabozo: ${actLore.biomeStory} Pero tú y tu Dron Compañero ya están reescribiendo las reglas.`,
          },
          {
            label: 'Carga Cuántica',
            emotionTag: 'Camarada Generoso',
            emotionHint: 'Warm, gravelly veteran Spanish mechanic happily handing over homemade explosives or coins',
            text: `Ten esta Bomba Cuántica casera de regalo (o +25 créditos si vas lleno). En arenas de ${formatLabel}, una bomba bien tirada al centro limpia escuadrones y abre nodos al instante.`,
            spokenScript: `<breath> Ten esta Bomba Cuántica casera de regalo, o veinticinco créditos si vas lleno. En arenas de ${formatLabel}, una bomba bien tirada al centro limpia escuadrones y abre nodos al instante.`,
          },
          {
            label: 'Hoverbikes y Drones',
            emotionTag: 'Entusiasmo Técnico',
            emotionHint: 'Proud, energetic engineer showing off his hoverbikes and companion drone upgrades',
            text: `Afina tu Dron Compañero en la Armería para el Sector ${padded} y date una vuelta en la Hoverbike gravítica por la plaza cuando necesites despejar la mente. ¡Aquí nunca dejamos solo a un camarada!`,
            spokenScript: `<gasp> Afina tu Dron Compañero en la Armería para el Sector ${padded} y date una vuelta en la Hoverbike gravítica por la plaza cuando necesites despejar la mente. <laugh> ¡Aquí nunca dejamos solo a un camarada!`,
          },
          {
            label: 'Pista RC vs Bots',
            emotionTag: 'Pasión de Taller',
            emotionHint: 'Super excited Spanish mechanic bragging about the new RC race track against 3 AI bots',
            text: `¡Mi joya nueva está en la zona este de la Plaza: la Pista de Carreras RC! Controlas un carrito a control remoto en tres vueltas contra Nitro-Bot, Turbo-Bot y Vortex-Bot. ¡Usa las franjas verdes de turbo y el Nitro para llevarte el primer lugar!`,
            spokenScript: `<laugh> ¡Mi joya nueva está en la zona este de la Plaza: la Pista de Carreras RC! Controlas un carrito a control remoto en tres vueltas contra tres bots. ¡Usa las franjas verdes y el Nitro para ganar!`,
          },
        ],
      },
    }),
    [
      stats.playerName,
      stats.coins,
      stats.bombsCount,
      stats.maxBombs,
      nextSectorConfig.title,
      nextSectorConfig.subtitle,
      nextSectorConfig.objectiveText,
      padded,
      isBoss,
      isMiniBoss,
      actLore.biomeStory,
      actNum,
      actName,
      formatLabel,
      threatSummary,
      hpPct,
      shieldPct,
      bioRank,
      soccerGoals,
      basketPoints,
    ]
  );

  const emotionHints: Record<HubDialogNpcId, string> = useMemo(
    () => ({
      NPC_COMMANDER: 'Authoritative, warm tactical Spanish commander speaking naturally with encouraging strength',
      NPC_MEDIC: 'Caring, calm, compassionate female Spanish doctor speaking smoothly with genuine empathy',
      NPC_COACH: 'Energetic, enthusiastic Spanish sports coach speaking cheerfully and expressively',
      NPC_DJ: 'Cool, charismatic, playful female Spanish club DJ speaking with vibrant excitement',
      NPC_MECHANIC: 'Gruff, friendly, jovial veteran Spanish hangar mechanic speaking with folksy warmth',
    }),
    []
  );

  const info = npcDataMap[npcId];
  const activeTopic = info.topics[topicIndex % info.topics.length] || info.topics[0];

  const triggerVoiceForIndex = useCallback(
    (idx: number) => {
      const targetTopic = info.topics[idx % info.topics.length] || info.topics[0];
      if (!voiceEnabled) {
        soundManager.stopNpcVoice();
        setIsSpeaking(false);
        return;
      }
      setIsSpeaking(true);
      soundManager.speakNpcLine(
        targetTopic.spokenScript || targetTopic.text,
        npcId,
        () => setIsSpeaking(false),
        targetTopic.emotionHint || emotionHints[npcId],
        (mode) => setVoiceMode(mode)
      );
    },
    [emotionHints, info.topics, npcId, voiceEnabled]
  );

  useEffect(() => {
    setTopicIndex(0);
    setVoiceMode(null);
    if (voiceEnabled) {
      setIsSpeaking(true);
      soundManager.speakNpcLine(
        info.topics[0].spokenScript || info.topics[0].text,
        npcId,
        () => setIsSpeaking(false),
        info.topics[0].emotionHint || emotionHints[npcId],
        (mode) => setVoiceMode(mode)
      );
    }
    return () => {
      soundManager.stopNpcVoice();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [npcId]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Escape') {
        e.preventDefault();
        soundManager.stopNpcVoice();
        soundManager.playClick();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const handleSelectTopic = (idx: number) => {
    soundManager.playClick();
    setTopicIndex(idx);
    triggerVoiceForIndex(idx);
  };

  const handleRandomLine = () => {
    soundManager.playClick();
    const others = info.topics.map((_, i) => i).filter((i) => i !== topicIndex);
    const pick = others[Math.floor(Math.random() * others.length)] ?? 0;
    setTopicIndex(pick);
    triggerVoiceForIndex(pick);
  };

  const handleToggleVoice = () => {
    soundManager.playClick();
    const next = !voiceEnabled;
    setVoiceEnabled(next);
    if (!next) {
      soundManager.stopNpcVoice();
      setIsSpeaking(false);
    } else {
      setIsSpeaking(true);
      soundManager.speakNpcLine(
        activeTopic.spokenScript || activeTopic.text,
        npcId,
        () => setIsSpeaking(false),
        activeTopic.emotionHint || emotionHints[npcId],
        (mode) => setVoiceMode(mode)
      );
    }
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-slate-950/82 pointer-events-auto select-none font-mono">
      <div className={`w-full max-w-2xl bg-slate-900 rounded-2xl p-5 sm:p-6 border-2 shadow-2xl ${info.borderClass}`}>
        {/* Header + Voice Controls */}
        <div className="flex items-start justify-between gap-3 pb-3 mb-4 border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className={`p-2.5 rounded-xl border ${info.badgeClass}`}>{info.icon}</div>
            <div>
              <div className="text-[10px] font-bold tracking-widest text-slate-400">{info.roleTitle}</div>
              <h2 className="text-lg sm:text-xl font-black text-white">{info.name}</h2>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                soundManager.playClick();
                if (isSpeaking) {
                  soundManager.stopNpcVoice();
                  setIsSpeaking(false);
                } else {
                  setIsSpeaking(true);
                  soundManager.speakNpcLine(
                    activeTopic.spokenScript || activeTopic.text,
                    npcId,
                    () => setIsSpeaking(false),
                    activeTopic.emotionHint || emotionHints[npcId],
                    (mode) => setVoiceMode(mode)
                  );
                }
              }}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-bold transition cursor-pointer ${
                isSpeaking
                  ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300'
                  : 'bg-slate-800 hover:bg-slate-700 border-slate-700 text-cyan-300'
              }`}
              title="Escuchar o repetir línea de voz"
            >
              <Volume2 className="w-3.5 h-3.5" />
              <span>{isSpeaking ? 'Hablando...' : 'Escuchar Voz'}</span>
            </button>

            <button
              type="button"
              onClick={handleToggleVoice}
              className={`p-2 rounded-lg border transition cursor-pointer ${
                voiceEnabled
                  ? 'bg-slate-800 hover:bg-slate-700 border-cyan-500/40 text-cyan-300'
                  : 'bg-slate-950 border-slate-800 text-slate-500'
              }`}
              title={voiceEnabled ? 'Voz automática activada' : 'Voz automática desactivada'}
            >
              {voiceEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={() => {
                soundManager.stopNpcVoice();
                soundManager.playClick();
                onClose();
              }}
              className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 transition cursor-pointer"
              title="Cerrar diálogo [Esc]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Topic Selector Tabs + Random Voice Line */}
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div className="flex flex-wrap gap-1.5">
            {info.topics.map((tp, idx) => (
              <button
                key={tp.label}
                type="button"
                onClick={() => handleSelectTopic(idx)}
                className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-bold border transition cursor-pointer ${
                  topicIndex === idx
                    ? info.tabActiveClass
                    : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
                }`}
              >
                <MessageSquare className="w-3 h-3" />
                {tp.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleRandomLine}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-bold bg-slate-800 hover:bg-slate-700 border border-slate-700 text-amber-300 transition cursor-pointer shrink-0"
            title="Cambiar a otro diálogo y escucharlo"
          >
            <Shuffle className="w-3 h-3" />
            Otro Diálogo
          </button>
        </div>

        {/* Dialogue Speech Box */}
        <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 mb-4 text-xs sm:text-sm text-slate-200 leading-relaxed min-h-[104px] flex flex-col justify-between gap-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className={`inline-flex items-center px-2 py-0.5 rounded-md border text-[10px] font-bold ${info.badgeClass}`}>
              Tono: {activeTopic.emotionTag}
            </span>
            <span className="text-[10px] text-slate-500">
              {topicIndex + 1}/{info.topics.length}
            </span>
          </div>
          <p>"{activeTopic.text}"</p>
          <div className="flex items-center justify-between text-[10px] text-slate-500 border-t border-slate-800/80 pt-2">
            <span>{activeTopic.label}</span>
            <span className={isSpeaking ? 'text-emerald-400 font-bold' : 'text-slate-400'}>
              {voiceMode === 'HUMAN_AI'
                ? isSpeaking
                  ? 'Voz Humana IA hablando...'
                  : 'Voz Humana IA lista'
                : isSpeaking
                ? 'Voz en reproducción'
                : voiceEnabled
                ? 'Canal de voz listo'
                : 'Voz silenciada'}
            </span>
          </div>
        </div>

        {/* Level Info & APEX-40 Story Briefing Card */}
        <div
          className={`rounded-xl p-3 mb-4 border text-xs ${
            isBoss
              ? 'bg-red-950/45 border-red-500/60'
              : isMiniBoss
              ? 'bg-amber-950/45 border-amber-500/60'
              : 'bg-slate-950 border-slate-800'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
            <span className="text-[10px] font-black tracking-wider text-cyan-300 uppercase">
              INFORME DE NIVEL · ACTO {actNum}/8 · {actName}
            </span>
            <span className="text-[10px] font-bold text-slate-300">
              {formatLabel}
            </span>
          </div>
          <div className="font-black text-white flex items-center gap-2">
            {(isBoss || isMiniBoss) && <AlertTriangle className="w-3.5 h-3.5 text-amber-400 shrink-0" />}
            <span>{nextSectorConfig.title}</span>
          </div>
          <div className="text-[11px] text-amber-300 mt-0.5">
            Amenaza: {threatSummary} · Objetivo: {nextSectorConfig.objectiveText}
          </div>
          <div className="text-[11px] text-slate-400 mt-1 leading-snug">
            Crónica: {actLore.biomeStory}
          </div>
        </div>

        {/* Interactive Actions */}
        <div className="flex flex-col sm:flex-row gap-2.5">
          <button
            type="button"
            onClick={() => {
              soundManager.playClick();
              onClaimBuff();
            }}
            disabled={!canClaimBuff}
            className={`flex-1 py-3 px-4 rounded-xl text-xs sm:text-sm font-black flex items-center justify-center gap-2 transition ${
              canClaimBuff
                ? `${info.ctaClass} cursor-pointer`
                : 'bg-slate-800 border border-slate-700 text-slate-400 cursor-not-allowed'
            }`}
          >
            {canClaimBuff ? (
              <>
                {info.buffIcon}
                {info.buffLabel}
              </>
            ) : (
              <>
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                SUMINISTRO YA ENTREGADO
              </>
            )}
          </button>

          {npcId === 'NPC_COMMANDER' ? (
            <button
              type="button"
              onClick={() => {
                soundManager.stopNpcVoice();
                soundManager.playClick();
                onLaunchMission();
              }}
              className="py-3 px-4 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-slate-950 font-black text-xs sm:text-sm flex items-center justify-center gap-2 transition cursor-pointer"
            >
              <Rocket className="w-4 h-4" />
              DESPLEGAR {padded}
            </button>
          ) : npcId === 'NPC_COACH' ? (
            <div className="flex gap-2">
              {onResetBalls && (
                <button
                  type="button"
                  onClick={() => {
                    soundManager.stopNpcVoice();
                    onResetBalls();
                    onClose();
                  }}
                  className="py-3 px-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-slate-950 font-black text-xs flex items-center justify-center gap-1.5 transition cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                  REINICIAR BALONES
                </button>
              )}
              {onOpenShoeShop && (
                <button
                  type="button"
                  onClick={() => {
                    soundManager.stopNpcVoice();
                    soundManager.playClick();
                    onOpenShoeShop();
                  }}
                  className="py-3 px-3.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-fuchsia-500/50 text-fuchsia-300 font-black text-xs flex items-center justify-center gap-1.5 transition cursor-pointer"
                >
                  <Footprints className="w-4 h-4 text-fuchsia-400" />
                  ZAPATERÍA
                </button>
              )}
            </div>
          ) : (
            <button
              type="button"
              onClick={() => {
                soundManager.stopNpcVoice();
                soundManager.playClick();
                if (npcId === 'NPC_DJ' && onOpenShoeShop) onOpenShoeShop();
                else onOpenShop();
              }}
              className="py-3 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 border border-amber-500/50 text-amber-300 font-black text-xs sm:text-sm flex items-center justify-center gap-2 transition cursor-pointer"
            >
              <ShoppingBag className="w-4 h-4 text-amber-400" />
              {npcId === 'NPC_DJ' ? 'VER ZAPATERÍA' : 'IR A ARMERÍA'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
