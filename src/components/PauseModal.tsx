/**
 * Pause Modal Overlay
 */

import React from 'react';
import { Play, RotateCcw, Volume2, VolumeX, ShoppingBag, Keyboard } from 'lucide-react';
import { soundManager } from '../audio/soundManager';
import { ControlBindings } from '../game/types';
import { formatKeyCode } from '../game/controls';

interface PauseModalProps {
  controls: ControlBindings;
  onResume: () => void;
  onRestartSector: () => void;
  onOpenShop: () => void;
  onOpenControls: () => void;
  isMuted: boolean;
  onToggleMute: () => void;
}

export const PauseModal: React.FC<PauseModalProps> = ({
  controls,
  onResume,
  onRestartSector,
  onOpenShop,
  onOpenControls,
  isMuted,
  onToggleMute,
}) => {
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-slate-950/85 pointer-events-auto select-none">
      <div className="w-full max-w-md bg-slate-900 border-2 border-cyan-500/60 rounded-2xl p-6 shadow-[0_0_30px_rgba(0,240,255,0.3)] text-center font-mono">
        <h2 className="text-2xl font-black text-cyan-400 tracking-wider mb-2">JUEGO EN PAUSA</h2>
        <p className="text-xs text-slate-400 mb-6">Protocolo de ingeniería en espera</p>

        <div className="flex flex-col gap-3">
          <button
            onClick={() => {
              soundManager.playClick();
              onResume();
            }}
            className="w-full py-3 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-slate-950 font-black rounded-xl text-sm flex items-center justify-center gap-2 transition cursor-pointer"
          >
            <Play className="w-4 h-4 fill-slate-950" /> REANUDAR MISIÓN [ESC]
          </button>

          <button
            onClick={() => {
              soundManager.playClick();
              onRestartSector();
            }}
            className="w-full py-3 bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold rounded-xl text-sm flex items-center justify-center gap-2 transition cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" /> REINICIAR SECTOR
          </button>

          <button
            onClick={() => {
              soundManager.playClick();
              onOpenShop();
            }}
            className="w-full py-3 bg-slate-800 hover:bg-slate-700 text-amber-400 font-bold rounded-xl text-sm flex items-center justify-center gap-2 border border-amber-500/40 transition cursor-pointer"
          >
            <ShoppingBag className="w-4 h-4" /> TIENDA DE TRAJES [{formatKeyCode(controls.interact)}]
          </button>

          <button
            onClick={() => {
              soundManager.playClick();
              onOpenControls();
            }}
            className="w-full py-3 bg-slate-800 hover:bg-slate-700 text-cyan-300 font-bold rounded-xl text-sm flex items-center justify-center gap-2 border border-cyan-500/40 transition cursor-pointer"
          >
            <Keyboard className="w-4 h-4 text-cyan-400" /> CONFIGURAR CONTROLES
          </button>

          <button
            onClick={() => {
              soundManager.playClick();
              onToggleMute();
            }}
            className="w-full py-2.5 bg-slate-950 hover:bg-slate-800 border border-slate-700 text-slate-400 hover:text-white rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition cursor-pointer"
          >
            {isMuted ? <VolumeX className="w-4 h-4 text-red-400" /> : <Volume2 className="w-4 h-4 text-cyan-400" />}
            {isMuted ? 'ACTIVAR SONIDO' : 'SILENCIAR SONIDO'}
          </button>
        </div>

        {/* Quick controls review */}
        <div className="mt-6 pt-4 border-t border-slate-800 text-[11px] text-slate-400 grid grid-cols-2 gap-2 text-left">
          <div>
            <span className="text-cyan-400 font-bold">
              {formatKeyCode(controls.moveForward)}/{formatKeyCode(controls.moveLeft)}/{formatKeyCode(controls.moveBackward)}/{formatKeyCode(controls.moveRight)}
            </span>
            : Mover 3D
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
          <div>
            <span className="text-cyan-400 font-bold">{formatKeyCode(controls.cycleWeapon)}</span>: Arma
          </div>
          <div className="col-span-2">
            <span className="text-cyan-400 font-bold">{formatKeyCode(controls.interact)}</span>: Tienda / NPC
          </div>
        </div>
      </div>
    </div>
  );
};
