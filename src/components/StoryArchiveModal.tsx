/**
 * Story Archive & Character Dossiers Modal (Códice de Historia APEX-40)
 * Lets operators inspect the 5 character dossiers with Spanish voice playback
 * and review/replay unlocked chapters of the 6-chapter Story Mode.
 */

import React, { useEffect, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  Lock,
  Play,
  ShieldAlert,
  Sparkles,
  UserCheck,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { STORY_CHAPTERS, STORY_CHARACTER_DOSSIERS } from '../game/story';
import { soundManager } from '../audio/soundManager';

interface StoryArchiveModalProps {
  isOpen: boolean;
  storyUnlocked: boolean;
  storyChapter: number;
  storyCompleted: boolean;
  onLaunchChapter: (chapter: number) => void;
  onClose: () => void;
}

export const StoryArchiveModal: React.FC<StoryArchiveModalProps> = ({
  isOpen,
  storyUnlocked,
  storyChapter,
  storyCompleted,
  onLaunchChapter,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<'DOSSIERS' | 'CHAPTERS'>('DOSSIERS');
  const [speakingId, setSpeakingId] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) {
      soundManager.stopNpcVoice();
      setSpeakingId(null);
      return;
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Escape') {
        e.preventDefault();
        soundManager.stopNpcVoice();
        soundManager.playClick();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      soundManager.stopNpcVoice();
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSpeak = (id: string, line: string, role: string, emotionHint: string) => {
    soundManager.playClick();
    if (speakingId === id) {
      soundManager.stopNpcVoice();
      setSpeakingId(null);
      return;
    }
    setSpeakingId(id);
    soundManager.speakNpcLine(
      line,
      role,
      () => setSpeakingId((cur) => (cur === id ? null : cur)),
      emotionHint
    );
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-slate-950/92 pointer-events-auto select-none font-mono">
      <div className="w-full max-w-4xl bg-slate-900 border-2 border-purple-400/75 rounded-2xl overflow-hidden shadow-[0_0_45px_rgba(168,85,247,0.3)] flex flex-col max-h-[88vh]">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-5 py-4 bg-gradient-to-r from-purple-950 via-slate-950 to-cyan-950 border-b border-slate-800">
          <div className="flex items-center gap-3 min-w-0">
            <div className="p-2.5 rounded-xl bg-purple-500/20 border border-purple-400/60 text-purple-300 shrink-0">
              <BookOpen className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="text-[10px] font-black tracking-widest text-purple-300 uppercase">
                OBSERVATORIO DE HISTORIA · PROTOCOLO APEX-40
              </div>
              <h2 className="text-lg sm:text-xl font-black text-white tracking-wider truncate">
                CÓDICE DE MEMORIA & ARCHIVOS SECRETOS
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              soundManager.stopNpcVoice();
              soundManager.playClick();
              onClose();
            }}
            className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition cursor-pointer shrink-0"
            title="Cerrar Códice [Esc]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="flex items-center gap-2 px-5 py-3 bg-slate-950 border-b border-slate-800">
          <button
            type="button"
            onClick={() => {
              soundManager.playClick();
              setActiveTab('DOSSIERS');
            }}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-black border transition cursor-pointer whitespace-nowrap shrink-0 ${
              activeTab === 'DOSSIERS'
                ? 'bg-purple-500/20 border-purple-400 text-purple-200'
                : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
            }`}
          >
            <UserCheck className="w-4 h-4" />
            PERSONAJES APEX-40 ({STORY_CHARACTER_DOSSIERS.length})
          </button>
          <button
            type="button"
            onClick={() => {
              soundManager.playClick();
              setActiveTab('CHAPTERS');
            }}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-black border transition cursor-pointer whitespace-nowrap shrink-0 ${
              activeTab === 'CHAPTERS'
                ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
            }`}
          >
            <Sparkles className="w-4 h-4" />
            CAPÍTULOS & CRÓNICA ({STORY_CHAPTERS.length})
          </button>
        </div>

        {/* Content Body */}
        <div className="p-5 overflow-y-auto space-y-3">
          {activeTab === 'DOSSIERS' ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {STORY_CHARACTER_DOSSIERS.map((dossier) => {
                const isSpeaking = speakingId === dossier.id;
                const hasSheet = Boolean(dossier.portraitUrl);
                return (
                  <div
                    key={dossier.id}
                    className={`bg-slate-950 border border-slate-800 rounded-2xl p-4 flex flex-col justify-between gap-3 ${
                      hasSheet ? 'md:col-span-2' : ''
                    }`}
                    style={{ borderColor: `${dossier.accentHex}55` }}
                  >
                    <div className={hasSheet ? 'grid grid-cols-1 md:grid-cols-[290px_1fr] gap-4 items-start' : ''}>
                      {dossier.portraitUrl && (
                        <div className="bg-slate-900 border border-sky-500/40 rounded-xl overflow-hidden">
                          <img
                            src={dossier.portraitUrl}
                            alt={`Hoja de diseño de ${dossier.name}`}
                            className="w-full h-auto block object-contain bg-white"
                          />
                        </div>
                      )}

                      <div>
                        <div className="flex items-start justify-between gap-2 mb-2">
                          <div>
                            <div
                              className="text-[10px] font-black tracking-wider uppercase"
                              style={{ color: dossier.accentHex }}
                            >
                              {dossier.role}
                            </div>
                            <h3 className="text-base font-black text-white">{dossier.name}</h3>
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              handleSpeak(
                                dossier.id,
                                dossier.sampleLine,
                                dossier.voiceRole,
                                dossier.emotionHint
                              )
                            }
                            className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-[11px] font-black transition cursor-pointer whitespace-nowrap shrink-0 ${
                              isSpeaking
                                ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300'
                                : 'bg-slate-900 hover:bg-slate-800 border-slate-700 text-cyan-300'
                            }`}
                          >
                            {isSpeaking ? (
                              <>
                                <VolumeX className="w-3.5 h-3.5" />
                                DETENER
                              </>
                            ) : (
                              <>
                                <Volume2 className="w-3.5 h-3.5" />
                                ESCUCHAR VOZ
                              </>
                            )}
                          </button>
                        </div>

                        {(dossier.age || dossier.height || dossier.personality) && (
                          <div className="flex flex-wrap gap-2 mb-2.5 text-[11px]">
                            {dossier.age && (
                              <span className="px-2 py-0.5 rounded-md bg-sky-500/15 border border-sky-400/40 text-sky-200 font-bold">
                                Edad: {dossier.age}
                              </span>
                            )}
                            {dossier.height && (
                              <span className="px-2 py-0.5 rounded-md bg-sky-500/15 border border-sky-400/40 text-sky-200 font-bold">
                                Estatura: {dossier.height}
                              </span>
                            )}
                            {dossier.personality && (
                              <span className="px-2 py-0.5 rounded-md bg-slate-900 border border-slate-700 text-slate-200">
                                {dossier.personality}
                              </span>
                            )}
                          </div>
                        )}

                        <p className="text-xs text-slate-300 leading-relaxed mb-2.5">
                          {dossier.summary}
                        </p>

                        <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-2.5 mb-2.5">
                          <div className="flex items-center gap-1.5 text-[10px] font-black text-amber-300 mb-0.5">
                            <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
                            DATO CLASIFICADO
                          </div>
                          <p className="text-[11px] text-slate-300 leading-snug">
                            {dossier.secretNote}
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="text-[11px] text-slate-400 italic border-t border-slate-800/80 pt-2">
                      "{dossier.sampleLine}"
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="space-y-3">
              {!storyUnlocked && (
                <div className="bg-amber-950/35 border border-amber-500/50 rounded-xl px-4 py-3 text-xs text-amber-200 flex items-center gap-2.5">
                  <Lock className="w-4 h-4 text-amber-400 shrink-0" />
                  <span>
                    Completa el Sector 40 de la Campaña Principal para desbloquear y jugar los 6 capítulos del Modo Historia.
                  </span>
                </div>
              )}

              {STORY_CHAPTERS.map((ch) => {
                const isDone = storyCompleted || (storyUnlocked && ch.chapter < storyChapter);
                const isUnlocked = storyCompleted || (storyUnlocked && ch.chapter <= storyChapter);
                const chapterSpeakId = `ch-${ch.chapter}`;
                const isSpeaking = speakingId === chapterSpeakId;

                return (
                  <div
                    key={ch.chapter}
                    className={`bg-slate-950 border rounded-2xl p-4 transition ${
                      isUnlocked ? 'border-cyan-500/45' : 'border-slate-800 opacity-75'
                    }`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 mb-0.5">
                          <span className="text-[10px] font-black px-2 py-0.5 rounded bg-slate-900 border border-slate-700 text-amber-300 tabular-nums">
                            CAPÍTULO {ch.chapter}/6
                          </span>
                          {isDone ? (
                            <span className="inline-flex items-center gap-1 text-[10px] font-black text-emerald-300">
                              <CheckCircle2 className="w-3.5 h-3.5" /> COMPLETADO
                            </span>
                          ) : isUnlocked ? (
                            <span className="text-[10px] font-black text-cyan-300">DISPONIBLE</span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-[10px] font-bold text-slate-500">
                              <Lock className="w-3 h-3" /> BLOQUEADO
                            </span>
                          )}
                        </div>
                        <h3 className="text-sm sm:text-base font-black text-white">{ch.title}</h3>
                        <div className="text-[11px] text-slate-400">{ch.subtitle}</div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() =>
                            handleSpeak(
                              chapterSpeakId,
                              ch.spokenScript || ch.voiceLine,
                              ch.speakerRole,
                              ch.emotionHint
                            )
                          }
                          className={`flex items-center gap-1.5 px-3 py-2 rounded-xl border text-[11px] font-bold cursor-pointer whitespace-nowrap shrink-0 ${
                            isSpeaking
                              ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300'
                              : 'bg-slate-900 hover:bg-slate-800 border-slate-700 text-cyan-300'
                          }`}
                        >
                          <Volume2 className="w-3.5 h-3.5" />
                          {isSpeaking ? 'DETENER' : 'VOZ'}
                        </button>

                        <button
                          type="button"
                          disabled={!isUnlocked}
                          onClick={() => {
                            soundManager.stopNpcVoice();
                            soundManager.playClick();
                            onLaunchChapter(ch.chapter);
                          }}
                          className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-rose-500 hover:from-amber-400 hover:to-rose-400 disabled:opacity-40 text-slate-950 text-[11px] font-black cursor-pointer whitespace-nowrap shrink-0"
                        >
                          <Play className="w-3.5 h-3.5" />
                          JUGAR CAPÍTULO
                        </button>
                      </div>
                    </div>

                    <p className="text-xs text-slate-300 leading-snug mb-2">
                      <span className="text-amber-300 font-bold">Misión:</span> {ch.objectiveText}
                    </p>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
                      <div className="bg-slate-900/80 border border-slate-800 rounded-xl px-3 py-2">
                        <div className="font-black text-cyan-300 mb-0.5">{ch.speakerName}</div>
                        <div className="text-slate-300">"{ch.voiceLine}"</div>
                      </div>
                      {ch.midVoiceLine && (
                        <div className="bg-slate-900/80 border border-slate-800 rounded-xl px-3 py-2">
                          <div className="font-black text-rose-300 mb-0.5">
                            Transmisión en Curso · {ch.midSpeakerName}
                          </div>
                          <div className="text-slate-300">"{ch.midVoiceLine}"</div>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
