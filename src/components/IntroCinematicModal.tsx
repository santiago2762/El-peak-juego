/**
 * Cinematic Voiced Lore Prologue Modal
 * Explains the trap simulation Lore and plays expressive human Spanish AI speech for each beat.
 */

import React, { useCallback, useEffect, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Play,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { INTRO_LORE_BEATS } from '../game/story';
import { soundManager } from '../audio/soundManager';

interface IntroCinematicModalProps {
  playerName: string;
  onFinish: () => void;
  onClose: () => void;
}

export const IntroCinematicModal: React.FC<IntroCinematicModalProps> = ({
  playerName,
  onFinish,
  onClose,
}) => {
  const [beatIdx, setBeatIdx] = useState(0);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [voiceMode, setVoiceMode] = useState<'HUMAN_AI' | 'FALLBACK' | null>(null);
  const [mutedVoice, setMutedVoice] = useState(false);

  const beat = INTRO_LORE_BEATS[beatIdx] || INTRO_LORE_BEATS[0];
  const isLast = beatIdx >= INTRO_LORE_BEATS.length - 1;

  const speakBeat = useCallback(
    (idx: number) => {
      const target = INTRO_LORE_BEATS[idx] || INTRO_LORE_BEATS[0];
      if (mutedVoice) {
        soundManager.stopNpcVoice();
        setIsSpeaking(false);
        return;
      }
      setIsSpeaking(true);
      const rawScript = target.spokenScript || target.text;
      const personalized = rawScript.replace(/Ing\. Apex/g, playerName || 'Operador');
      soundManager.speakNpcLine(
        personalized,
        target.speakerRole,
        () => setIsSpeaking(false),
        target.emotionHint,
        (mode) => setVoiceMode(mode)
      );
    },
    [mutedVoice, playerName]
  );

  useEffect(() => {
    soundManager.playEntrySweep();
    speakBeat(0);
    return () => {
      soundManager.stopNpcVoice();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Escape') {
        e.preventDefault();
        soundManager.stopNpcVoice();
        soundManager.playClick();
        onFinish();
      } else if (e.code === 'ArrowRight' || e.code === 'Enter') {
        e.preventDefault();
        soundManager.playClick();
        if (isLast) {
          soundManager.stopNpcVoice();
          onFinish();
        } else {
          const next = beatIdx + 1;
          setBeatIdx(next);
          speakBeat(next);
        }
      } else if (e.code === 'ArrowLeft' && beatIdx > 0) {
        e.preventDefault();
        soundManager.playClick();
        const prev = beatIdx - 1;
        setBeatIdx(prev);
        speakBeat(prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [beatIdx, isLast, onFinish, speakBeat]);

  const accentStyles =
    beat.accent === 'rose'
      ? {
          border: 'border-rose-500/80 shadow-[0_0_50px_rgba(244,63,94,0.3)]',
          badge: 'bg-rose-500/15 border-rose-400/50 text-rose-300',
          bar: 'bg-rose-400',
          title: 'text-rose-300',
        }
      : beat.accent === 'amber'
      ? {
          border: 'border-amber-400/80 shadow-[0_0_50px_rgba(245,158,11,0.3)]',
          badge: 'bg-amber-500/15 border-amber-400/50 text-amber-300',
          bar: 'bg-amber-400',
          title: 'text-amber-300',
        }
      : {
          border: 'border-cyan-400/80 shadow-[0_0_50px_rgba(0,240,255,0.3)]',
          badge: 'bg-cyan-500/15 border-cyan-400/50 text-cyan-300',
          bar: 'bg-cyan-400',
          title: 'text-cyan-300',
        };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/92 pointer-events-auto select-none font-mono">
      <div className={`w-full max-w-2xl bg-slate-900 border-2 rounded-2xl p-6 sm:p-8 transition-colors ${accentStyles.border}`}>
        {/* Top Bar */}
        <div className="flex items-start justify-between gap-3 mb-5 border-b border-slate-800 pb-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 mb-1.5">
              <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md border text-[11px] font-bold ${accentStyles.badge}`}>
                <ShieldAlert className="w-3.5 h-3.5" />
                {beat.tag}
              </span>
              <span className="text-[11px] text-slate-400 tabular-nums">
                Escena {beatIdx + 1} / {INTRO_LORE_BEATS.length}
              </span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black text-white leading-tight">
              {beat.title}
            </h2>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                soundManager.playClick();
                const nextMute = !mutedVoice;
                setMutedVoice(nextMute);
                if (nextMute) {
                  soundManager.stopNpcVoice();
                  setIsSpeaking(false);
                } else {
                  setIsSpeaking(true);
                  const rawScript = beat.spokenScript || beat.text;
                  const personalized = rawScript.replace(/Ing\. Apex/g, playerName || 'Operador');
                  soundManager.speakNpcLine(
                    personalized,
                    beat.speakerRole,
                    () => setIsSpeaking(false),
                    beat.emotionHint,
                    (mode) => setVoiceMode(mode)
                  );
                }
              }}
              className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-cyan-300 cursor-pointer"
              title={mutedVoice ? 'Activar voz del prólogo' : 'Silenciar voz'}
            >
              {mutedVoice ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={() => {
                soundManager.stopNpcVoice();
                soundManager.playClick();
                onClose();
              }}
              className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
              title="Cerrar prólogo"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Speaker & Expressive Equalizer Strip */}
        <div className="bg-slate-950 border border-slate-800 rounded-xl p-5 mb-5">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
            <div className="flex items-center gap-2.5">
              <Sparkles className={`w-4 h-4 ${accentStyles.title}`} />
              <span className={`text-xs sm:text-sm font-black tracking-wide ${accentStyles.title}`}>
                {beat.speakerName}
              </span>
              {voiceMode && (
                <span className="text-[10px] px-2 py-0.5 rounded bg-slate-900 border border-slate-700 text-slate-300">
                  {voiceMode === 'HUMAN_AI' ? 'Voz Humana IA' : 'Voz Local'}
                </span>
              )}
            </div>

            {/* Voice Wave Equalizer Bars */}
            <div className="flex items-center gap-2">
              <div className="flex items-end gap-0.5 h-4" aria-hidden="true">
                {[0.55, 0.95, 0.7, 1, 0.6].map((h, i) => (
                  <div
                    key={i}
                    className={`w-1 rounded-sm transition-all duration-200 ${accentStyles.bar}`}
                    style={{
                      height: isSpeaking ? `${Math.round(h * 100)}%` : '25%',
                      opacity: isSpeaking ? 1 : 0.4,
                    }}
                  />
                ))}
              </div>
              <button
                type="button"
                onClick={() => {
                  soundManager.playClick();
                  speakBeat(beatIdx);
                }}
                className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-[11px] font-bold text-cyan-300 cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" /> Repetir Voz
              </button>
            </div>
          </div>

          <p className="text-sm sm:text-base text-slate-100 leading-relaxed min-h-[96px]">
            "{beat.text}"
          </p>
        </div>

        {/* Progress Stepper */}
        <div className="grid grid-cols-3 gap-2 mb-5">
          {INTRO_LORE_BEATS.map((item, idx) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                soundManager.playClick();
                setBeatIdx(idx);
                speakBeat(idx);
              }}
              className={`h-2 rounded-full transition-colors cursor-pointer ${
                idx === beatIdx
                  ? accentStyles.bar
                  : idx < beatIdx
                  ? 'bg-slate-500'
                  : 'bg-slate-800 hover:bg-slate-700'
              }`}
              title={`Ir a escena ${idx + 1}`}
            />
          ))}
        </div>

        {/* Navigation Controls */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={beatIdx === 0}
              onClick={() => {
                soundManager.playClick();
                const prev = Math.max(0, beatIdx - 1);
                setBeatIdx(prev);
                speakBeat(prev);
              }}
              className="flex items-center gap-1 px-3.5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-200 text-xs font-bold cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" /> Anterior
            </button>

            <button
              type="button"
              onClick={() => {
                soundManager.stopNpcVoice();
                soundManager.playClick();
                onFinish();
              }}
              className="px-3.5 py-2.5 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-700 text-slate-300 text-xs font-bold cursor-pointer"
            >
              Saltar Intro
            </button>
          </div>

          {!isLast ? (
            <button
              type="button"
              onClick={() => {
                soundManager.playClick();
                const next = beatIdx + 1;
                setBeatIdx(next);
                speakBeat(next);
              }}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-sky-400 hover:from-cyan-400 hover:to-sky-300 text-slate-950 font-black text-xs sm:text-sm cursor-pointer"
            >
              Siguiente Escena <ChevronRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                soundManager.stopNpcVoice();
                soundManager.playClick();
                onFinish();
              }}
              className="flex items-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-amber-500 to-emerald-400 hover:from-amber-400 hover:to-emerald-300 text-slate-950 font-black text-xs sm:text-sm cursor-pointer shadow-[0_0_24px_rgba(245,158,11,0.35)]"
            >
              <Play className="w-4 h-4 fill-slate-950" /> Entrar a la Plaza Orbital 3D
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
