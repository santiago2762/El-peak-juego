/**
 * Interactive 3D Hub NPC Dialogue Modal
 * Supports Comandante Vance, Dra. Elena, Entrenador Bolt, DJ Nova & Meka-R9.
 * Zero backdrop-filter over active WebGL canvas.
 */

import React, { useEffect, useState } from 'react';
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
} from 'lucide-react';
import { LevelConfig, PlayerStats } from '../game/types';
import { soundManager } from '../audio/soundManager';

export type HubDialogNpcId = 'NPC_COMMANDER' | 'NPC_MEDIC' | 'NPC_COACH' | 'NPC_DJ' | 'NPC_MECHANIC';

interface NpcDialogModalProps {
  npcId: HubDialogNpcId;
  stats: PlayerStats;
  nextSectorConfig: LevelConfig;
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
  canClaimBuff,
  onClaimBuff,
  onOpenShop,
  onOpenShoeShop,
  onResetBalls,
  onLaunchMission,
  onClose,
}) => {
  const [topicIndex, setTopicIndex] = useState(0);

  useEffect(() => {
    setTopicIndex(0);
  }, [npcId]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Escape') {
        e.preventDefault();
        soundManager.playClick();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const nextNum = nextSectorConfig.sector;
  const padded = nextNum < 10 ? `0${nextNum}` : `${nextNum}`;
  const isBoss = nextNum % 10 === 0;
  const isMiniBoss = !isBoss && nextNum % 5 === 0;
  const hpPct = Math.round((stats.hp / Math.max(1, stats.maxHp)) * 100);
  const shieldPct = Math.round((stats.shield / Math.max(1, stats.maxShield)) * 100);

  const npcDataMap: Record<
    HubDialogNpcId,
    {
      roleTitle: string;
      name: string;
      borderClass: string;
      badgeClass: string;
      tabActiveClass: string;
      ctaClass: string;
      buffLabel: string;
      icon: React.ReactNode;
      buffIcon: React.ReactNode;
      topics: Array<{ label: string; text: string }>;
    }
  > = {
    NPC_COMMANDER: {
      roleTitle: 'OFICIAL DE OPERACIONES TÁCTICAS',
      name: 'COMANDANTE VANCE',
      borderClass: 'border-cyan-400/70 shadow-[0_0_40px_rgba(0,240,255,0.22)]',
      badgeClass: 'bg-cyan-500/15 border-cyan-400/40 text-cyan-300',
      tabActiveClass: 'bg-cyan-500/20 border-cyan-400 text-cyan-200',
      ctaClass: 'bg-cyan-500 hover:bg-cyan-400 text-slate-950 shadow-[0_0_20px_rgba(0,240,255,0.3)]',
      buffLabel: 'RECLAMAR +25 ESCUDO GRATIS',
      icon: <Radio className="w-6 h-6" />,
      buffIcon: <Shield className="w-4 h-4" />,
      topics: [
        {
          label: 'Briefing de Misión',
          text: isBoss
            ? `Atención, ${stats.playerName}. El Sector ${padded} (${nextSectorConfig.title}) está custodiado por un JEFE DE ACTO de clase Titán. Prepara armamento pesado y escudos cargados antes de cruzar el Portal Norte.`
            : isMiniBoss
            ? `Escáneres confirman un MINI-JEFE blindado en el Sector ${padded} (${nextSectorConfig.title}). Usa bombas cuánticas para romper su guardia.`
            : `Bienvenido a la Plaza Orbital, ${stats.playerName}. Siguiente despliegue: Sector ${padded} — ${nextSectorConfig.title}. ${nextSectorConfig.objectiveText}`,
        },
        {
          label: 'Plaza Renovada',
          text: 'Hemos ampliado la plaza con la Zapatería Cyber-Stride de Ziko al oeste, el Taller de Hoverbikes de Meka-R9, la Cabina de DJ Nova y dos canchas completas al sur para entrenar y ganar créditos.',
        },
        {
          label: 'Consejo Táctico',
          text: 'Equipa tenis avanzados en la Zapatería para correr más rápido en combate, ganar un salto aéreo extra y patear con más potencia.',
        },
      ],
    },
    NPC_MEDIC: {
      roleTitle: 'JEFA DE BIOINGENIERÍA MED-BAY',
      name: 'DRA. ELENA VOS',
      borderClass: 'border-emerald-400/70 shadow-[0_0_40px_rgba(16,185,129,0.22)]',
      badgeClass: 'bg-emerald-500/15 border-emerald-400/40 text-emerald-300',
      tabActiveClass: 'bg-emerald-500/20 border-emerald-400 text-emerald-200',
      ctaClass: 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 shadow-[0_0_20px_rgba(16,185,129,0.3)]',
      buffLabel: 'APLICAR +35 HP NANOGEL GRATIS',
      icon: <Stethoscope className="w-6 h-6" />,
      buffIcon: <Heart className="w-4 h-4" />,
      topics: [
        {
          label: 'Diagnóstico',
          text:
            hpPct < 65
              ? `Tus signos vitales muestran daño estructural (${hpPct}% HP), ${stats.playerName}. Aplícate una dosis gratuita de Nanogel ahora mismo.`
              : `Tus parámetros están estables (${hpPct}% HP y ${shieldPct}% Escudo), ${stats.playerName}. Mantengo una reserva lista por si deseas reforzar tu armadura.`,
        },
        {
          label: 'Protocolo Med-Bay',
          text: 'Cada regreso tras completar un sector recarga +15 de Escudo automáticamente. En cada visita puedes solicitarme una dosis médica de emergencia sin costo.',
        },
        {
          label: 'Recomendación',
          text: 'Antes de sectores con Jefes (múltiplos de 5 y 10), combina un traje médico con tenis Mag-Lev para esquivar ráfagas aéreas con mayor facilidad.',
        },
      ],
    },
    NPC_COACH: {
      roleTitle: 'ÁRBITRO Y ENTRENADOR DEPORTIVO',
      name: 'ENTRENADOR BOLT',
      borderClass: 'border-orange-400/70 shadow-[0_0_40px_rgba(249,115,22,0.22)]',
      badgeClass: 'bg-orange-500/15 border-orange-400/40 text-orange-300',
      tabActiveClass: 'bg-orange-500/20 border-orange-400 text-orange-200',
      ctaClass: 'bg-orange-500 hover:bg-orange-400 text-slate-950 shadow-[0_0_20px_rgba(249,115,22,0.3)]',
      buffLabel: 'HIDRATACIÓN: +20 ESCUDO Y +15 HP',
      icon: <Trophy className="w-6 h-6" />,
      buffIcon: <Shield className="w-4 h-4" />,
      topics: [
        {
          label: 'Cancha de Fútbol',
          text: `¡A rodar el balón, ${stats.playerName}! Camina hacia el balón en la cancha verde del suroeste para driblar y pulsa la tecla de Disparo para patear al arco. ¡Cada gol te da +10 Nano-Créditos!`,
        },
        {
          label: 'Cancha de Básquet',
          text: 'En la duela naranja del sureste, acércate al balón naranja para botarlo y pulsa la tecla de Disparo mirando hacia un aro para lanzar un tiro parabólico. ¡2 pts (+10 🪙) o triple lejano (+15 🪙)!',
        },
        {
          label: 'Calzado Deportivo',
          text: '¿Quieres chutes más potentes y tiros más precisos? Visita a Ziko en la Zapatería Cyber-Stride al oeste: sus tenis multiplican la fuerza de disparo.',
        },
      ],
    },
    NPC_DJ: {
      roleTitle: 'RESIDENTE CYBER-LOUNGE SONORO',
      name: 'DJ NOVA',
      borderClass: 'border-fuchsia-400/70 shadow-[0_0_40px_rgba(217,70,239,0.22)]',
      badgeClass: 'bg-fuchsia-500/15 border-fuchsia-400/40 text-fuchsia-300',
      tabActiveClass: 'bg-fuchsia-500/20 border-fuchsia-400 text-fuchsia-200',
      ctaClass: 'bg-fuchsia-500 hover:bg-fuchsia-400 text-slate-950 shadow-[0_0_20px_rgba(217,70,239,0.3)]',
      buffLabel: 'RECLAMAR +15 NANO-CRÉDITOS VIP',
      icon: <Music className="w-6 h-6" />,
      buffIcon: <Coins className="w-4 h-4" />,
      topics: [
        {
          label: 'Ambiente Orbital',
          text: `¡Qué ritmo traes hoy, ${stats.playerName}! Desde aquí mezclo frecuencias sintéticas para mantener la moral al 100% mientras descansas entre misiones.`,
        },
        {
          label: 'Bono VIP',
          text: 'Por pasarte por la cabina entre sectores te regalo un bono de +15 Nano-Créditos para que estrenes tenis luminosos en la Zapatería o armes tu arsenal.',
        },
        {
          label: 'Consejo Musical',
          text: 'Las canchas de fútbol y básquet al sur están a tope; si marcas canastas de tres puntos desde lejos, el público cibernético enloquece.',
        },
      ],
    },
    NPC_MECHANIC: {
      roleTitle: 'INGENIERO JEFE DEL HANGAR SUR-ESTE',
      name: 'MEKA-R9',
      borderClass: 'border-sky-400/70 shadow-[0_0_40px_rgba(14,165,233,0.22)]',
      badgeClass: 'bg-sky-500/15 border-sky-400/40 text-sky-300',
      tabActiveClass: 'bg-sky-500/20 border-sky-400 text-sky-200',
      ctaClass: 'bg-sky-500 hover:bg-sky-400 text-slate-950 shadow-[0_0_20px_rgba(14,165,233,0.3)]',
      buffLabel: stats.bombsCount < stats.maxBombs ? 'OBSEQUIAR +1 BOMBA CUÁNTICA' : 'OBSEQUIAR +25 🪙 DE CHATARRA',
      icon: <Wrench className="w-6 h-6" />,
      buffIcon: <Bomb className="w-4 h-4" />,
      topics: [
        {
          label: 'Hangar de Hoverbikes',
          text: `Saludos, colega ${stats.playerName}. Estoy calibrando las turbinas de las motos gravíticas y revisando los drones mensajeros que patrullan la plaza.`,
        },
        {
          label: 'Carga Cuántica',
          text: 'Tengo una Bomba Cuántica de repuesto en el banco de trabajo. Si ya llevas la mochila llena, te doy 25 Nano-Créditos en piezas recicladas.',
        },
        {
          label: 'Barriles y Coberturas',
          text: 'En combate 3D, dispara a los barriles de plasma rojos cuando los enemigos patrullen cerca para causar explosiones en cadena.',
        },
      ],
    },
  };

  const info = npcDataMap[npcId];
  const activeTopic = info.topics[topicIndex] || info.topics[0];

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-slate-950/80 pointer-events-auto select-none font-mono">
      <div className={`w-full max-w-xl bg-slate-900/95 rounded-2xl p-5 sm:p-6 border-2 shadow-2xl ${info.borderClass}`}>
        {/* Header */}
        <div className="flex items-start justify-between gap-3 pb-3 mb-4 border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className={`p-2.5 rounded-xl border ${info.badgeClass}`}>{info.icon}</div>
            <div>
              <div className="text-[10px] font-bold tracking-widest text-slate-400">{info.roleTitle}</div>
              <h2 className="text-lg sm:text-xl font-black text-white">{info.name}</h2>
            </div>
          </div>

          <button
            onClick={() => {
              soundManager.playClick();
              onClose();
            }}
            className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 transition cursor-pointer"
            title="Cerrar diálogo [Esc]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Topic Selector Tabs */}
        <div className="flex flex-wrap gap-2 mb-3">
          {info.topics.map((tp, idx) => (
            <button
              key={tp.label}
              onClick={() => {
                soundManager.playClick();
                setTopicIndex(idx);
              }}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold border transition cursor-pointer ${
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

        {/* Dialogue Speech Box */}
        <div className="bg-slate-950/90 border border-slate-800 rounded-xl p-4 mb-4 text-xs sm:text-sm text-slate-200 leading-relaxed min-h-[88px]">
          "{activeTopic.text}"
        </div>

        {/* Contextual Info Strip */}
        {npcId === 'NPC_COMMANDER' ? (
          <div
            className={`rounded-xl p-3 mb-4 border text-xs ${
              isBoss
                ? 'bg-red-950/45 border-red-500/60'
                : isMiniBoss
                ? 'bg-amber-950/45 border-amber-500/60'
                : 'bg-slate-950/80 border-slate-800'
            }`}
          >
            <div className="flex items-center justify-between gap-2 mb-1">
              <span className="text-slate-400 font-bold">OBJETIVO EN PORTAL NORTE</span>
              {(isBoss || isMiniBoss) && (
                <span
                  className={`flex items-center gap-1 text-[10px] font-black px-2 py-0.5 rounded ${
                    isBoss
                      ? 'bg-red-500/20 text-red-300 border border-red-500/50'
                      : 'bg-amber-500/20 text-amber-300 border border-amber-500/50'
                  }`}
                >
                  <AlertTriangle className="w-3 h-3" />
                  {isBoss ? 'JEFE DE ACTO' : 'MINI-JEFE'}
                </span>
              )}
            </div>
            <div className="font-black text-cyan-300">
              SECTOR {padded}: {nextSectorConfig.title}
            </div>
            <div className="text-slate-400 text-[11px]">{nextSectorConfig.subtitle}</div>
          </div>
        ) : (
          <div className="grid grid-cols-3 gap-2 mb-4 text-xs">
            <div className="bg-slate-950/85 border border-emerald-500/30 rounded-xl p-2.5">
              <div className="text-emerald-400 font-bold text-[10px] mb-0.5 flex items-center gap-1">
                <Heart className="w-3 h-3 fill-emerald-400" /> HP
              </div>
              <div className="text-sm font-black text-white tabular-nums">
                {Math.round(stats.hp)}/{stats.maxHp}
              </div>
            </div>
            <div className="bg-slate-950/85 border border-cyan-500/30 rounded-xl p-2.5">
              <div className="text-cyan-400 font-bold text-[10px] mb-0.5 flex items-center gap-1">
                <Shield className="w-3 h-3 fill-cyan-400" /> ESCUDO
              </div>
              <div className="text-sm font-black text-white tabular-nums">
                {Math.round(stats.shield)}/{stats.maxShield}
              </div>
            </div>
            <div className="bg-slate-950/85 border border-amber-500/30 rounded-xl p-2.5">
              <div className="text-amber-400 font-bold text-[10px] mb-0.5 flex items-center gap-1">
                <Coins className="w-3 h-3" /> CRÉDITOS
              </div>
              <div className="text-sm font-black text-amber-300 tabular-nums">{stats.coins}</div>
            </div>
          </div>
        )}

        {/* Interactive Actions */}
        <div className="flex flex-col sm:flex-row gap-2.5">
          <button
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
              onClick={() => {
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
                  onClick={() => {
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
                  onClick={() => {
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
              onClick={() => {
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
