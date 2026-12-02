/**
 * Customizable Keyboard Control Bindings, Presets & Persistence
 */

import { ControlAction, ControlBindings, TouchControlsSettings } from './types';

const STORAGE_KEY = 'engineer_cyber_controls_v1';
const TOUCH_STORAGE_KEY = 'engineer_cyber_touch_controls_v1';

export const DEFAULT_TOUCH_SETTINGS: TouchControlsSettings = {
  mode: 'AUTO',
  movementStyle: 'JOYSTICK',
  scale: 'IPAD',
  opacity: 0.9,
};

export function detectTouchCapableDevice(): boolean {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  const isAppleTouchTablet =
    /iPad|iPhone|iPod|Android|Tablet/i.test(ua) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const hasCoarsePointer =
    typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches;
  return isAppleTouchTablet || hasCoarsePointer || navigator.maxTouchPoints > 0;
}

export function isTouchControlsVisible(settings: TouchControlsSettings): boolean {
  if (settings.mode === 'ON') return true;
  if (settings.mode === 'OFF') return false;
  return detectTouchCapableDevice();
}

export function loadTouchControlsSettings(): TouchControlsSettings {
  try {
    const raw = localStorage.getItem(TOUCH_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_TOUCH_SETTINGS };
    const parsed = JSON.parse(raw) as Partial<TouchControlsSettings>;
    return {
      mode: parsed.mode === 'ON' || parsed.mode === 'OFF' || parsed.mode === 'AUTO' ? parsed.mode : 'AUTO',
      movementStyle: parsed.movementStyle === 'DPAD' || parsed.movementStyle === 'JOYSTICK' ? parsed.movementStyle : 'JOYSTICK',
      scale: parsed.scale === 'COMPACT' || parsed.scale === 'IPAD' || parsed.scale === 'LARGE' ? parsed.scale : 'IPAD',
      opacity: typeof parsed.opacity === 'number' ? Math.max(0.55, Math.min(1, parsed.opacity)) : 0.9,
    };
  } catch {
    return { ...DEFAULT_TOUCH_SETTINGS };
  }
}

export function saveTouchControlsSettings(settings: TouchControlsSettings): void {
  try {
    localStorage.setItem(TOUCH_STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // ignore storage errors
  }
}

export const DEFAULT_CONTROLS: ControlBindings = {
  moveLeft: 'KeyA',
  moveRight: 'KeyD',
  moveForward: 'KeyW',
  moveBackward: 'KeyS',
  crouch: 'KeyC',
  jump: 'Space',
  shoot: 'KeyX',
  bomb: 'KeyG',
  cycleWeapon: 'KeyQ',
  reload: 'KeyF',
  interact: 'KeyE',
};

export const CONTROL_PRESETS: Array<{
  id: string;
  name: string;
  description: string;
  bindings: ControlBindings;
}> = [
  {
    id: 'wasd',
    name: 'Estándar WASD',
    description: 'WASD para moverse en 3D, C agacharse, Espacio saltar, X disparar, F recargar, G bomba, Q arma, E interactuar.',
    bindings: { ...DEFAULT_CONTROLS },
  },
  {
    id: 'arrows',
    name: 'Flechas + Z / X',
    description: 'Flechas para moverse en 3D, C agacharse, Z saltar, X disparar, F recargar, V bomba, B arma, E interactuar.',
    bindings: {
      moveLeft: 'ArrowLeft',
      moveRight: 'ArrowRight',
      moveForward: 'ArrowUp',
      moveBackward: 'ArrowDown',
      crouch: 'KeyC',
      jump: 'KeyZ',
      shoot: 'KeyX',
      bomb: 'KeyV',
      cycleWeapon: 'KeyB',
      reload: 'KeyF',
      interact: 'KeyE',
    },
  },
  {
    id: 'righthand',
    name: 'Táctico J / K / L',
    description: 'WASD movimiento 3D, C agacharse, J disparar, F recargar, K saltar, L bomba, U cambiar arma, E interactuar.',
    bindings: {
      moveLeft: 'KeyA',
      moveRight: 'KeyD',
      moveForward: 'KeyW',
      moveBackward: 'KeyS',
      crouch: 'KeyC',
      jump: 'KeyK',
      shoot: 'KeyJ',
      bomb: 'KeyL',
      cycleWeapon: 'KeyU',
      reload: 'KeyF',
      interact: 'KeyE',
    },
  },
];

export const CONTROL_ACTION_META: Array<{
  action: ControlAction;
  label: string;
  hint: string;
}> = [
  { action: 'moveLeft', label: 'Mover Izquierda', hint: 'Desplazamiento lateral hacia la izquierda (-X)' },
  { action: 'moveRight', label: 'Mover Derecha', hint: 'Desplazamiento lateral hacia la derecha (+X)' },
  { action: 'moveForward', label: 'Avanzar (Fondo 3D)', hint: 'Moverse hacia el fondo en sectores 3D y Base Orbital' },
  { action: 'moveBackward', label: 'Retroceder (Frente 3D)', hint: 'Moverse hacia el frente en sectores 3D y Base Orbital' },
  { action: 'crouch', label: 'Agacharse / Cubrirse', hint: 'Cruza bajo láseres altos, cúbrete y esquiva disparos' },
  { action: 'jump', label: 'Saltar / Multisalto', hint: 'Salto principal y saltos aéreos extras' },
  { action: 'shoot', label: 'Disparar Arma', hint: 'Fuego estándar o continuo en combate' },
  { action: 'bomb', label: 'Bomba Cuántica EMP', hint: 'Lanza explosivo de área' },
  { action: 'cycleWeapon', label: 'Cambiar Arma', hint: 'Alterna entre las armas desbloqueadas' },
  { action: 'reload', label: 'Recargar Arma / Ventilar', hint: 'Expulsa la celda térmica e inserta nueva carga de plasma' },
  { action: 'interact', label: 'Interactuar / Tienda', hint: 'Hablar con NPCs, Portal o abrir Armería' },
];

export function loadControlBindings(): ControlBindings {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_CONTROLS };
    const parsed = JSON.parse(raw) as Partial<ControlBindings>;
    const merged: ControlBindings = { ...DEFAULT_CONTROLS };
    (Object.keys(DEFAULT_CONTROLS) as ControlAction[]).forEach((k) => {
      if (typeof parsed[k] === 'string' && parsed[k]!.length > 0) {
        merged[k] = parsed[k]!;
      }
    });
    return merged;
  } catch {
    return { ...DEFAULT_CONTROLS };
  }
}

export function saveControlBindings(bindings: ControlBindings): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(bindings));
  } catch {
    // ignore storage errors
  }
}

export function formatKeyCode(code: string): string {
  if (!code) return '---';
  if (code === 'Space') return 'Espacio';
  if (code === 'ArrowUp') return '↑';
  if (code === 'ArrowDown') return '↓';
  if (code === 'ArrowLeft') return '←';
  if (code === 'ArrowRight') return '→';
  if (code === 'Enter') return 'Enter';
  if (code === 'ShiftLeft' || code === 'ShiftRight') return 'Shift';
  if (code === 'ControlLeft' || code === 'ControlRight') return 'Ctrl';
  if (code === 'AltLeft' || code === 'AltRight') return 'Alt';
  if (code === 'Tab') return 'Tab';
  if (code.startsWith('Key')) return code.slice(3);
  if (code.startsWith('Digit')) return code.slice(5);
  if (code.startsWith('Numpad')) return `Num${code.slice(6)}`;
  return code;
}
