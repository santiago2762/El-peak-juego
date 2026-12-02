/**
 * Customizable Keyboard Controls & Preset Configuration Modal
 */

import React, { useEffect, useState } from 'react';
import { Keyboard, RotateCcw, X, Check, Sparkles, Tablet } from 'lucide-react';
import { ControlAction, ControlBindings, TouchControlsSettings } from '../game/types';
import {
  CONTROL_ACTION_META,
  CONTROL_PRESETS,
  DEFAULT_CONTROLS,
  DEFAULT_TOUCH_SETTINGS,
  formatKeyCode,
} from '../game/controls';
import { soundManager } from '../audio/soundManager';

interface ControlsModalProps {
  bindings: ControlBindings;
  touchSettings: TouchControlsSettings;
  onSaveBindings: (next: ControlBindings) => void;
  onSaveTouchSettings: (next: TouchControlsSettings) => void;
  onClose: () => void;
}

export const ControlsModal: React.FC<ControlsModalProps> = ({
  bindings,
  touchSettings,
  onSaveBindings,
  onSaveTouchSettings,
  onClose,
}) => {
  const [draft, setDraft] = useState<ControlBindings>({ ...bindings });
  const [listeningAction, setListeningAction] = useState<ControlAction | null>(null);
  const [swapMessage, setSwapMessage] = useState<string | null>(null);

  useEffect(() => {
    setDraft({ ...bindings });
  }, [bindings]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (listeningAction) {
        e.preventDefault();
        e.stopPropagation();

        if (e.code === 'Escape') {
          soundManager.playClick();
          setListeningAction(null);
          return;
        }
        if (e.code === 'MetaLeft' || e.code === 'MetaRight' || e.code === 'ContextMenu') {
          return;
        }

        const previousCode = draft[listeningAction];
        const nextBindings: ControlBindings = { ...draft };

        // Swap keys cleanly if another action already used e.code
        const conflictingAction = (Object.keys(nextBindings) as ControlAction[]).find(
          (act) => act !== listeningAction && nextBindings[act] === e.code
        );

        nextBindings[listeningAction] = e.code;
        if (conflictingAction) {
          nextBindings[conflictingAction] = previousCode;
          const conflictMeta = CONTROL_ACTION_META.find((m) => m.action === conflictingAction);
          setSwapMessage(
            `Tecla intercambiada con "${conflictMeta?.label || conflictingAction}" (${formatKeyCode(previousCode)})`
          );
        } else {
          setSwapMessage(null);
        }

        soundManager.playEquip();
        setDraft(nextBindings);
        onSaveBindings(nextBindings);
        setListeningAction(null);
        return;
      }

      if (e.code === 'Escape') {
        e.preventDefault();
        soundManager.playClick();
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown, true);
    return () => window.removeEventListener('keydown', handleKeyDown, true);
  }, [listeningAction, draft, onSaveBindings, onClose]);

  const handleApplyPreset = (presetBindings: ControlBindings) => {
    soundManager.playEquip();
    const next = { ...presetBindings };
    setDraft(next);
    onSaveBindings(next);
    setListeningAction(null);
    setSwapMessage(null);
  };

  const handleReset = () => {
    soundManager.playClick();
    const next = { ...DEFAULT_CONTROLS };
    setDraft(next);
    onSaveBindings(next);
    onSaveTouchSettings({ ...DEFAULT_TOUCH_SETTINGS });
    setListeningAction(null);
    setSwapMessage('Controles de teclado y táctiles iPad restaurados.');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-950/90 pointer-events-auto select-none font-mono">
      <div className="w-full max-w-3xl bg-slate-900 border-2 border-cyan-500/60 rounded-2xl shadow-[0_0_35px_rgba(0,240,255,0.28)] flex flex-col max-h-[92vh] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-5 sm:px-6 py-4 border-b border-slate-800 bg-slate-950">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-cyan-500/15 border border-cyan-500/40 text-cyan-400">
              <Keyboard className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-black tracking-wider text-cyan-400">
                CONTROLES: IPAD TÁCTIL Y TECLADO
              </h2>
              <p className="text-[11px] text-slate-400">
                Ajusta el joystick táctil para iPad/Tablet o remapea las teclas de escritorio.
              </p>
            </div>
          </div>

          <button
            onClick={() => {
              soundManager.playClick();
              onClose();
            }}
            className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition cursor-pointer"
            title="Cerrar"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Content */}
        <div className="p-4 sm:p-6 overflow-y-auto space-y-5">
          {/* iPad / Tablet Touch Controls Configuration */}
          <div className="p-4 rounded-2xl bg-slate-950/90 border border-cyan-500/45 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Tablet className="w-4 h-4 text-cyan-400" />
                <span className="text-xs font-black tracking-wider text-cyan-300">
                  CONTROLES TÁCTILES (IPAD / TABLET)
                </span>
              </div>
              <span className="text-[10px] text-slate-400">Multi-touch con Joystick 360°</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div>
                <div className="text-[10px] font-bold text-slate-400 mb-1.5">VISIBILIDAD</div>
                <div className="grid grid-cols-3 gap-1">
                  {(
                    [
                      { id: 'AUTO', label: 'Auto' },
                      { id: 'ON', label: 'Activo' },
                      { id: 'OFF', label: 'Oculto' },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        soundManager.playClick();
                        onSaveTouchSettings({ ...touchSettings, mode: opt.id });
                      }}
                      className={`py-2 px-2 rounded-lg border font-bold text-[11px] cursor-pointer transition whitespace-nowrap ${
                        touchSettings.mode === opt.id
                          ? 'bg-cyan-500/25 border-cyan-400 text-cyan-200'
                          : 'bg-slate-900 border-slate-700 text-slate-400 hover:text-white'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="text-[10px] font-bold text-slate-400 mb-1.5">ESTILO IZQUIERDO</div>
                <div className="grid grid-cols-2 gap-1">
                  {(
                    [
                      { id: 'JOYSTICK', label: 'Joystick 360°' },
                      { id: 'DPAD', label: 'Cruceta' },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        soundManager.playClick();
                        onSaveTouchSettings({ ...touchSettings, movementStyle: opt.id });
                      }}
                      className={`py-2 px-2 rounded-lg border font-bold text-[11px] cursor-pointer transition whitespace-nowrap ${
                        touchSettings.movementStyle === opt.id
                          ? 'bg-emerald-500/25 border-emerald-400 text-emerald-200'
                          : 'bg-slate-900 border-slate-700 text-slate-400 hover:text-white'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="text-[10px] font-bold text-slate-400 mb-1.5">TAMAÑO IPAD</div>
                <div className="grid grid-cols-3 gap-1">
                  {(
                    [
                      { id: 'COMPACT', label: 'Chico' },
                      { id: 'IPAD', label: 'iPad' },
                      { id: 'LARGE', label: 'Pro' },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        soundManager.playClick();
                        onSaveTouchSettings({ ...touchSettings, scale: opt.id });
                      }}
                      className={`py-2 px-2 rounded-lg border font-bold text-[11px] cursor-pointer transition whitespace-nowrap ${
                        touchSettings.scale === opt.id
                          ? 'bg-amber-500/25 border-amber-400 text-amber-200'
                          : 'bg-slate-900 border-slate-700 text-slate-400 hover:text-white'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Quick Keyboard Presets */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold text-slate-400 tracking-wider flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-amber-400" /> PERFILES RÁPIDOS DE TECLADO
              </span>
              <button
                onClick={handleReset}
                className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[11px] font-bold text-slate-300 transition cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5 text-cyan-400" />
                Restaurar
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {CONTROL_PRESETS.map((preset) => {
                const isActive = (Object.keys(preset.bindings) as ControlAction[]).every(
                  (k) => draft[k] === preset.bindings[k]
                );
                return (
                  <button
                    key={preset.id}
                    onClick={() => handleApplyPreset(preset.bindings)}
                    className={`text-left p-3 rounded-xl border transition cursor-pointer ${
                      isActive
                        ? 'bg-cyan-500/15 border-cyan-400 text-cyan-200 shadow-[0_0_14px_rgba(0,240,255,0.2)]'
                        : 'bg-slate-950/80 border-slate-800 hover:border-slate-600 text-slate-300'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs font-black text-white">{preset.name}</span>
                      {isActive && <Check className="w-3.5 h-3.5 text-cyan-400" />}
                    </div>
                    <p className="text-[10px] text-slate-400 leading-snug">{preset.description}</p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Swap / Info Notice */}
          {swapMessage && (
            <div className="px-3.5 py-2 rounded-xl bg-amber-500/15 border border-amber-400/50 text-amber-200 text-xs font-bold">
              {swapMessage}
            </div>
          )}

          {/* Keybinding Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {CONTROL_ACTION_META.map((item) => {
              const isListening = listeningAction === item.action;
              const currentKey = formatKeyCode(draft[item.action]);

              return (
                <div
                  key={item.action}
                  className={`flex items-center justify-between gap-3 p-3 rounded-xl border transition ${
                    isListening
                      ? 'bg-cyan-950/60 border-cyan-400 shadow-[0_0_16px_rgba(0,240,255,0.25)]'
                      : 'bg-slate-950/85 border-slate-800 hover:border-slate-700'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-white truncate">{item.label}</div>
                    <div className="text-[10px] text-slate-400 truncate">{item.hint}</div>
                  </div>

                  <button
                    onClick={() => {
                      soundManager.playClick();
                      setListeningAction(isListening ? null : item.action);
                    }}
                    className={`shrink-0 min-w-[98px] px-3 py-2 rounded-lg text-xs font-black tracking-wider border transition cursor-pointer ${
                      isListening
                        ? 'bg-amber-500 text-slate-950 border-amber-300'
                        : 'bg-slate-800 hover:bg-slate-700 text-cyan-300 border-cyan-500/40'
                    }`}
                  >
                    {isListening ? 'PULSA TECLA...' : currentKey}
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 sm:px-6 py-3 border-t border-slate-800 bg-slate-950 flex flex-col sm:flex-row justify-between items-center gap-2 text-[11px] text-slate-400">
          <span>
            Pausa rápida siempre en <span className="text-cyan-400 font-bold">[ESC]</span> · Apoyo táctil disponible en pantalla.
          </span>
          <button
            onClick={() => {
              soundManager.playClick();
              onClose();
            }}
            className="w-full sm:w-auto px-6 py-2 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-slate-950 font-black rounded-lg transition cursor-pointer"
          >
            GUARDAR Y VOLVER
          </button>
        </div>
      </div>
    </div>
  );
};
