/**
 * Pause Modal Overlay with 3-Slot Save & Load Game Manager
 */

import React, { useState } from 'react';
import {
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
  ShoppingBag,
  Keyboard,
  ArrowUpCircle,
  Save,
  FolderOpen,
  Home,
  CheckCircle2,
} from 'lucide-react';
import { soundManager } from '../audio/soundManager';
import { ControlBindings, GameSaveSlot, SaveSlotIndex } from '../game/types';
import { formatKeyCode } from '../game/controls';

interface PauseModalProps {
  pausedModeLabel?: string;
  saveSlots: GameSaveSlot[];
  controls: ControlBindings;
  onResume: () => void;
  onRestartSector: () => void;
  onSaveToSlot: (slot: SaveSlotIndex) => void;
  onLoadFromSlot: (slot: SaveSlotIndex) => void;
  onReturnToTitle: () => void;
  onOpenShop: () => void;
  onOpenUpgrades?: () => void;
  onOpenControls: () => void;
  isMuted: boolean;
  onToggleMute: () => void;
}

export const PauseModal: React.FC<PauseModalProps> = ({
  pausedModeLabel = 'Misión Activa',
  saveSlots,
  controls,
  onResume,
  onRestartSector,
  onSaveToSlot,
  onLoadFromSlot,
  onReturnToTitle,
  onOpenShop,
  onOpenUpgrades,
  onOpenControls,
  isMuted,
  onToggleMute,
}) => {
  const [recentSlotSaved, setRecentSlotSaved] = useState<SaveSlotIndex | null>(null);

  const formatSavedDate = (ts: number) => {
    if (!ts) return '';
    try {
      return new Date(ts).toLocaleString('es-ES', {
        day: '2-digit',
        month: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return '';
    }
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-slate-950/88 pointer-events-auto select-none">
      <div className="w-full max-w-xl max-h-[92vh] overflow-y-auto bg-slate-900 border-2 border-cyan-500/60 rounded-2xl p-5 sm:p-6 shadow-[0_0_30px_rgba(0,240,255,0.3)] text-center font-mono">
        <div className="text-[11px] font-bold text-amber-300 tracking-wider mb-1">
          {pausedModeLabel}
        </div>
        <h2 className="text-2xl font-black text-cyan-400 tracking-wider mb-1">JUEGO EN PAUSA</h2>
        <p className="text-xs text-slate-400 mb-5">Vanguardia Cyber: Protocolo Apex</p>

        {/* Primary Action Buttons */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 mb-5">
          <button
            type="button"
            onClick={() => {
              soundManager.playClick();
              onResume();
            }}
            className="sm:col-span-2 w-full py-3 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-slate-950 font-black rounded-xl text-sm flex items-center justify-center gap-2 transition cursor-pointer"
          >
            <Play className="w-4 h-4 fill-slate-950" /> REANUDAR PARTIDA [ESC]
          </button>

          <button
            type="button"
            onClick={() => {
              soundManager.playClick();
              onOpenShop();
            }}
            className="py-2.5 px-3 bg-slate-800 hover:bg-slate-700 text-amber-400 font-bold rounded-xl text-xs flex items-center justify-center gap-2 border border-amber-500/40 transition cursor-pointer"
          >
            <ShoppingBag className="w-4 h-4" /> ARMERÍA Y ZAPATOS
          </button>

          {onOpenUpgrades && (
            <button
              type="button"
              onClick={() => {
                soundManager.playClick();
                onOpenUpgrades();
              }}
              className="py-2.5 px-3 bg-slate-800 hover:bg-slate-700 text-emerald-300 font-bold rounded-xl text-xs flex items-center justify-center gap-2 border border-emerald-500/40 transition cursor-pointer"
            >
              <ArrowUpCircle className="w-4 h-4 text-emerald-400" /> BIO-FORJA
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              soundManager.playClick();
              onRestartSector();
            }}
            className="py-2.5 px-3 bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold rounded-xl text-xs flex items-center justify-center gap-2 transition cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" /> REINICIAR ZONA
          </button>

          <button
            type="button"
            onClick={() => {
              soundManager.playClick();
              onOpenControls();
            }}
            className="py-2.5 px-3 bg-slate-800 hover:bg-slate-700 text-cyan-300 font-bold rounded-xl text-xs flex items-center justify-center gap-2 border border-cyan-500/40 transition cursor-pointer"
          >
            <Keyboard className="w-4 h-4 text-cyan-400" /> CONTROLES
          </button>
        </div>

        {/* 3-Slot Save & Load Section */}
        <div className="bg-slate-950 border border-emerald-500/40 rounded-xl p-3.5 mb-5 text-left">
          <div className="flex items-center justify-between gap-2 mb-2.5">
            <span className="text-xs font-black text-emerald-300 flex items-center gap-1.5">
              <Save className="w-4 h-4 text-emerald-400" /> GUARDAR / CARGAR PARTIDA (3 RANURAS)
            </span>
            <span className="text-[10px] text-slate-400">Progreso completo local</span>
          </div>

          <div className="space-y-2">
            {saveSlots.map((slot) => (
              <div
                key={slot.slot}
                className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-lg bg-slate-900 border border-slate-800"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="px-1.5 py-0.5 rounded bg-cyan-500/20 border border-cyan-400/40 text-[10px] font-black text-cyan-300 tabular-nums">
                      RANURA {slot.slot}
                    </span>
                    <span className="text-xs font-bold text-white truncate">
                      {slot.isEmpty ? 'Vacía — Lista para guardar' : `${slot.operatorName} · ${slot.locationLabel}`}
                    </span>
                    {recentSlotSaved === slot.slot && (
                      <span className="inline-flex items-center gap-1 text-[10px] text-emerald-300 font-bold">
                        <CheckCircle2 className="w-3 h-3" /> Guardado
                      </span>
                    )}
                  </div>
                  {!slot.isEmpty && (
                    <div className="text-[10px] text-slate-400 mt-0.5 tabular-nums">
                      {slot.coins} 🪙 · Sector {slot.pendingSector}/40 · {formatSavedDate(slot.savedAt)}
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      soundManager.playEquip();
                      onSaveToSlot(slot.slot);
                      setRecentSlotSaved(slot.slot);
                    }}
                    className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-[11px] cursor-pointer"
                  >
                    <Save className="w-3 h-3" /> Guardar
                  </button>
                  <button
                    type="button"
                    disabled={slot.isEmpty}
                    onClick={() => {
                      soundManager.playClick();
                      onLoadFromSlot(slot.slot);
                    }}
                    className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 disabled:opacity-35 disabled:cursor-not-allowed text-slate-950 font-black text-[11px] cursor-pointer"
                  >
                    <FolderOpen className="w-3 h-3" /> Cargar
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Sound & Return to Hangar Footer */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 mb-4">
          <button
            type="button"
            onClick={() => {
              soundManager.playClick();
              onToggleMute();
            }}
            className="py-2.5 bg-slate-950 hover:bg-slate-800 border border-slate-700 text-slate-300 hover:text-white rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition cursor-pointer"
          >
            {isMuted ? <VolumeX className="w-4 h-4 text-red-400" /> : <Volume2 className="w-4 h-4 text-cyan-400" />}
            {isMuted ? 'ACTIVAR SONIDO' : 'SILENCIAR SONIDO'}
          </button>

          <button
            type="button"
            onClick={() => {
              soundManager.playClick();
              onReturnToTitle();
            }}
            className="py-2.5 bg-slate-950 hover:bg-rose-950/60 border border-rose-500/40 text-rose-200 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition cursor-pointer"
          >
            <Home className="w-4 h-4 text-rose-400" /> SALIR AL HANGAR INICIAL
          </button>
        </div>

        {/* Quick controls review */}
        <div className="pt-3 border-t border-slate-800 text-[11px] text-slate-400 grid grid-cols-2 gap-1.5 text-left">
          <div>
            <span className="text-cyan-400 font-bold">
              {formatKeyCode(controls.moveForward)}/{formatKeyCode(controls.moveLeft)}/{formatKeyCode(controls.moveBackward)}/{formatKeyCode(controls.moveRight)}
            </span>
            : Mover 3D
          </div>
          <div>
            <span className="text-sky-300 font-bold">Shift</span>: Dash Táctico
          </div>
          <div>
            <span className="text-emerald-400 font-bold">{formatKeyCode(controls.crouch)}</span>: Agacharse
          </div>
          <div>
            <span className="text-cyan-400 font-bold">{formatKeyCode(controls.jump)}</span>: Saltar
          </div>
          <div>
            <span className="text-pink-400 font-bold">{formatKeyCode(controls.shoot)}</span>: Disparar
          </div>
          <div>
            <span className="text-amber-400 font-bold">{formatKeyCode(controls.bomb)}</span>: Bomba
          </div>
        </div>
      </div>
    </div>
  );
};
