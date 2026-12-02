/**
 * Playable 3D Story Mode Overlay & Epilogue Awakening Modal
 * Tracks objectives across the 6 post-Sector 40 escape chapters, plays voiced transmissions,
 * and shows the Reality Returned epilogue upon defeating El Arquitecto Supremo.
 */

import React, { useEffect, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  Compass,
  Pause,
  RotateCcw,
  Sparkles,
  Sun,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { StoryChapterState } from '../game/types';
import { soundManager } from '../audio/soundManager';

interface StoryModeOverlayProps {
  storyState: StoryChapterState;
  playerName: string;
  score: number;
  coins: number;
  onPause: () => void;
  onReturnToHub: () => void;
  onReplayStory: () => void;
}

export const StoryModeOverlay: React.FC<StoryModeOverlayProps> = ({
  storyState,
  playerName,
  score,
  coins,
  onPause,
  onReturnToHub,
  onReplayStory,
}) => {
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [voiceMode, setVoiceMode] = useState<'HUMAN_AI' | 'FALLBACK' | null>(null);
  const [mutedTransmission, setMutedTransmission] = useState(false);

  useEffect(() => {
    if (storyState.isEpilogue || mutedTransmission) {
      soundManager.stopNpcVoice();
      setIsSpeaking(false);
      return;
    }
    setIsSpeaking(true);
    soundManager.speakNpcLine(
      storyState.spokenScript || storyState.voiceLine,
      storyState.speakerRole,
      () => setIsSpeaking(false),
      storyState.emotionHint,
      (mode) => setVoiceMode(mode)
    );
    return () => {
      soundManager.stopNpcVoice();
    };
  }, [storyState.chapter, storyState.isEpilogue, storyState.voiceLine, storyState.spokenScript, storyState.speakerRole, storyState.emotionHint, mutedTransmission]);

  if (storyState.isEpilogue) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/92 pointer-events-auto select-none font-mono">
        <div className="w-full max-w-xl bg-slate-900 border-2 border-amber-300/80 rounded-2xl p-6 sm:p-8 shadow-[0_0_60px_rgba(253,224,71,0.35)] text-center">
          <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-amber-400/20 border-2 border-amber-300 flex items-center justify-center text-amber-300">
            <Sun className="w-9 h-9" />
          </div>

          <div className="text-xs font-bold tracking-widest text-cyan-300 mb-1">
            DESPERTAR COMPLETADO · LIBERTAD RESTAURADA
          </div>
          <h2 className="text-2xl sm:text-3xl font-black text-white mb-3">
            ¡HAS REGRESADO A LA REALIDAD!
          </h2>

          <p className="text-xs sm:text-sm text-slate-200 leading-relaxed mb-5">
            Con el núcleo del <span className="text-amber-300 font-bold">Arquitecto Supremo</span> destruido, el protocolo de tortura APEX-40 colapsó por completo. Abres los ojos en el laboratorio real junto a <span className="text-emerald-300 font-bold">Elena</span>, libre para siempre de la prisión digital, <span className="text-cyan-300 font-bold">{playerName}</span>.
          </p>

          <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 mb-6 grid grid-cols-3 gap-3 text-xs">
            <div>
              <div className="text-slate-500">CAPÍTULOS</div>
              <div className="text-lg font-black text-emerald-400 tabular-nums">
                {storyState.totalChapters} / {storyState.totalChapters}
              </div>
            </div>
            <div>
              <div className="text-slate-500">PUNTUACIÓN</div>
              <div className="text-lg font-black text-cyan-400 tabular-nums">{score}</div>
            </div>
            <div>
              <div className="text-slate-500">CRÉDITOS</div>
              <div className="text-lg font-black text-amber-400 tabular-nums">{coins}</div>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            <button
              type="button"
              onClick={() => {
                soundManager.stopNpcVoice();
                soundManager.playClick();
                onReplayStory();
              }}
              className="flex-1 py-3 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 border border-cyan-500/50 text-cyan-300 font-black text-xs flex items-center justify-center gap-2 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" /> REPETIR MODO HISTORIA
            </button>
            <button
              type="button"
              onClick={() => {
                soundManager.stopNpcVoice();
                soundManager.playClick();
                onReturnToHub();
              }}
              className="flex-1 py-3 px-4 rounded-xl bg-gradient-to-r from-amber-400 to-emerald-400 hover:from-amber-300 hover:to-emerald-300 text-slate-950 font-black text-xs flex items-center justify-center gap-2 cursor-pointer"
            >
              <Compass className="w-4 h-4" /> EXPLORAR PLAZA ORBITAL
            </button>
          </div>
        </div>
      </div>
    );
  }

  const pct =
    storyState.progressTarget > 0
      ? Math.min(100, Math.round((storyState.progressCurrent / storyState.progressTarget) * 100))
      : 0;
  const isWarden = storyState.speakerRole === 'STORY_WARDEN';

  return (
    <div className="absolute inset-x-0 top-24 sm:top-20 z-20 pointer-events-none px-3 sm:px-5 flex flex-col items-center gap-2 font-mono select-none">
      {/* Compact Top-Center Story Chapter & Objective Card */}
      <div className="pointer-events-auto w-full max-w-xl bg-slate-950/92 border-2 border-amber-400/65 rounded-2xl p-3 sm:p-3.5 shadow-[0_0_26px_rgba(245,158,11,0.25)]">
        <div className="flex items-center justify-between gap-2 mb-1">
          <div className="flex items-center gap-2 min-w-0">
            <BookOpen className="w-4 h-4 text-amber-400 shrink-0" />
            <span className="text-xs sm:text-sm font-black text-amber-300 truncate">
              {storyState.title}
            </span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <span className="text-[11px] font-bold text-slate-300 tabular-nums">
              {storyState.chapter}/{storyState.totalChapters}
            </span>
            <button
              type="button"
              onClick={onPause}
              className="p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-cyan-300 cursor-pointer"
              title="Pausar / Guardar Partida [Esc]"
            >
              <Pause className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <p className="text-[11px] sm:text-xs text-slate-200 leading-snug mb-2">
          {storyState.isCompleted ? (
            <span className="inline-flex items-center gap-1.5 text-emerald-300 font-bold">
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
              ¡Objetivo listo! Cruza el portal brillante al final de la arena.
            </span>
          ) : (
            storyState.objectiveText
          )}
        </p>

        <div className="flex items-center gap-2.5 mb-2">
          <div className="flex-1 h-2 bg-slate-900 rounded-full overflow-hidden border border-slate-700">
            <div
              className="h-full bg-gradient-to-r from-amber-500 to-emerald-400 transition-all duration-200"
              style={{ width: `${pct}%` }}
            />
          </div>
          <span className="text-[11px] font-bold text-amber-300 tabular-nums">
            {storyState.progressCurrent}/{storyState.progressTarget}
          </span>
        </div>

        {/* Live Narrative Voice Strip */}
        <div className={`rounded-xl px-3 py-2 border text-[11px] flex items-start justify-between gap-2 ${isWarden ? 'bg-rose-950/45 border-rose-500/45' : 'bg-cyan-950/40 border-cyan-500/40'}`}>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 font-black mb-0.5">
              <Sparkles className={`w-3 h-3 shrink-0 ${isWarden ? 'text-rose-400' : 'text-cyan-300'}`} />
              <span className={isWarden ? 'text-rose-300' : 'text-cyan-300'}>
                {storyState.speakerName}
              </span>
              {voiceMode === 'HUMAN_AI' && (
                <span className="text-[9px] text-emerald-300 font-bold">· Voz IA</span>
              )}
              {isSpeaking && (
                <span className="text-[9px] text-amber-300 font-bold">· Transmitiendo</span>
              )}
            </div>
            <p className="text-slate-300 leading-snug line-clamp-2">"{storyState.voiceLine}"</p>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => {
                soundManager.playClick();
                setIsSpeaking(true);
                soundManager.speakNpcLine(
                  storyState.spokenScript || storyState.voiceLine,
                  storyState.speakerRole,
                  () => setIsSpeaking(false),
                  storyState.emotionHint,
                  (mode) => setVoiceMode(mode)
                );
              }}
              className="p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-cyan-300 cursor-pointer"
              title="Escuchar transmisión"
            >
              <Volume2 className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => {
                soundManager.playClick();
                const next = !mutedTransmission;
                setMutedTransmission(next);
                if (next) soundManager.stopNpcVoice();
              }}
              className="p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-400 cursor-pointer"
              title={mutedTransmission ? 'Activar voz automática' : 'Silenciar transmisión'}
            >
              {mutedTransmission ? <VolumeX className="w-3.5 h-3.5 text-rose-400" /> : <Volume2 className="w-3.5 h-3.5 text-emerald-400" />}
            </button>
          </div>
        </div>

        {/* Mid-Chapter Tactical Radio Interception Strip */}
        {storyState.midTransmission && (
          <div
            className={`mt-2 rounded-xl px-3 py-2 border text-[11px] flex items-start justify-between gap-2 ${
              storyState.midTransmission.speakerRole === 'STORY_WARDEN'
                ? 'bg-rose-950/60 border-rose-400/60'
                : 'bg-emerald-950/55 border-emerald-400/60'
            }`}
          >
            <div className="min-w-0 flex-1">
              <div
                className={`font-black text-[10px] tracking-wider uppercase mb-0.5 ${
                  storyState.midTransmission.speakerRole === 'STORY_WARDEN'
                    ? 'text-rose-300'
                    : 'text-emerald-300'
                }`}
              >
                SEÑAL EN VIVO · {storyState.midTransmission.speakerName}
              </div>
              <p className="text-slate-200 leading-snug">
                "{storyState.midTransmission.voiceLine}"
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                soundManager.playClick();
                setIsSpeaking(true);
                soundManager.speakNpcLine(
                  storyState.midTransmission!.voiceLine,
                  storyState.midTransmission!.speakerRole,
                  () => setIsSpeaking(false),
                  storyState.midTransmission!.emotionHint,
                  (mode) => setVoiceMode(mode)
                );
              }}
              className="p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-amber-300 cursor-pointer shrink-0"
              title="Reproducir señal interceptada"
            >
              <Volume2 className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
