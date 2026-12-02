/**
 * Procedural 3D Mesh Generator for Vanguardia Cyber: Protocolo Apex
 * Strictly adheres to Three.js composite multi-part guidelines (3-12 parts per entity).
 * Zero external 404 dependencies. Realistic kinetic projectiles, shell casings, and tiered coins.
 */

import * as THREE from 'three';
import { CYBER_ACHIEVEMENTS } from './achievements';
import {
  CoinType,
  CombatPowerupKind,
  CompanionDroneInfo,
  CoverBlockData,
  CyberAchievementDef,
  CyberAchievementId,
  HubInteractableId,
  JumpPadData,
  LaserGateData,
  PlatformData,
  RcUpgrades,
  ShoeInfo,
  SuitInfo,
  WeaponType,
} from './types';

// Procedural Contact Shadow Plane
export function createContactShadow(radius = 1.0, opacity = 0.45): THREE.Mesh {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(32, 32, 0, 32, 32, 30);
  grad.addColorStop(0, `rgba(0, 0, 0, ${opacity})`);
  grad.addColorStop(0.7, `rgba(0, 0, 0, ${opacity * 0.4})`);
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);

  const tex = new THREE.CanvasTexture(canvas);
  const geo = new THREE.PlaneGeometry(radius * 2, radius * 2);
  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    depthWrite: false,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = 0.02; // prevent z-fighting
  return mesh;
}

export interface CharacterRig {
  hips: THREE.Group;
  torso: THREE.Group;
  head: THREE.Group;
  leftArm: THREE.Group;
  leftForearm: THREE.Group;
  rightArm: THREE.Group;
  rightForearm: THREE.Group;
  leftLeg: THREE.Group;
  leftLowerLeg: THREE.Group;
  rightLeg: THREE.Group;
  rightLowerLeg: THREE.Group;
  gunGroup?: THREE.Group;
  beacon?: THREE.Mesh;
}

interface HumanoidStyle {
  primaryColor: number;
  secondaryColor: number;
  undersuitColor: number;
  skinColor: number;
  glowColor: number;
  helmetColor: number;
  metalColor: number;
  shoePrimaryColor?: number;
  shoeSoleGlowColor?: number;
  casualSantiago?: boolean;
  weaponType?: WeaponType;
  role: 'HERO' | 'ARMORER' | 'COMMANDER' | 'MEDIC' | 'SHOEMAKER' | 'COACH' | 'DJ' | 'MECHANIC' | 'SPECTATOR' | 'DEALER' | 'GOALKEEPER' | 'BIOENGINEER' | 'BARISTA';
}

/**
 * Procedural Unique 3D Weapon Mesh Builder (18 distinct silhouettes + animated parts)
 */
export function createWeaponMesh(weaponType: WeaponType = 'BLASTER'): THREE.Group {
  const gun = new THREE.Group();
  gun.name = 'player-gun';

  const darkMetal = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.28, metalness: 0.88 });
  const gunMetal = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.32, metalness: 0.85 });
  const slateTrim = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.45, metalness: 0.7 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xb45309, emissiveIntensity: 0.35, roughness: 0.22, metalness: 0.92 });
  const crimsonMat = new THREE.MeshStandardMaterial({ color: 0xe11d48, roughness: 0.3, metalness: 0.72 });

  const makeGlowMat = (col: number, inten = 1.15) =>
    new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: inten, roughness: 0.14, metalness: 0.4 });

  const parts: {
    slide?: THREE.Object3D;
    mag?: THREE.Object3D;
    barrel?: THREE.Object3D;
    core?: THREE.Object3D;
    ring?: THREE.Object3D;
    prongs?: THREE.Object3D;
    prongsList?: THREE.Object3D[];
    coils?: THREE.Object3D[];
    vents?: THREE.Object3D[];
    muzzleTip?: THREE.Object3D;
  } = {};

  switch (weaponType) {
    case 'PISTOL': {
      const cyanGlow = makeGlowMat(0x22d3ee, 1.15);
      const frame = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.085, 0.34), slateTrim);
      frame.position.set(0, -0.01, 0.14);
      const grip = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.16, 0.10), gunMetal);
      grip.position.set(0, -0.09, 0.04);
      grip.rotation.x = 0.22;
      const mag = new THREE.Mesh(new THREE.BoxGeometry(0.064, 0.15, 0.075), cyanGlow);
      mag.position.set(0, -0.15, 0.02);
      mag.rotation.x = 0.22;
      const slide = new THREE.Mesh(new THREE.BoxGeometry(0.105, 0.08, 0.38), gunMetal);
      slide.position.set(0, 0.055, 0.16);
      const sight = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.032, 0.07), cyanGlow);
      sight.position.set(0, 0.048, 0.15);
      slide.add(sight);
      const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.032, 0.14, 8), darkMetal);
      barrel.rotation.x = Math.PI / 2;
      barrel.position.set(0, 0.045, 0.32);
      const muzzleTip = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.036, 0.08, 10), cyanGlow);
      muzzleTip.rotation.x = Math.PI / 2;
      muzzleTip.position.set(0, 0.045, 0.38);
      gun.add(frame, grip, mag, slide, barrel, muzzleTip);
      parts.slide = slide;
      parts.mag = mag;
      parts.barrel = barrel;
      parts.muzzleTip = muzzleTip;
      break;
    }
    case 'SMG': {
      const amberGlow = makeGlowMat(0xf59e0b, 1.25);
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.15, 0.44), darkMetal);
      body.position.set(0, 0.01, 0.16);
      const slide = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.06, 0.26), gunMetal);
      slide.position.set(0, 0.09, 0.16);
      const angledFore = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.14, 0.09), slateTrim);
      angledFore.position.set(0, -0.11, 0.31);
      angledFore.rotation.x = -0.35;
      const drumMag = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.11, 14), gunMetal);
      drumMag.rotation.z = Math.PI / 2;
      drumMag.position.set(0, -0.11, 0.14);
      const core = new THREE.Mesh(new THREE.BoxGeometry(0.145, 0.045, 0.24), amberGlow);
      core.position.set(0, 0.035, 0.18);
      const twinBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.044, 0.22, 10), gunMetal);
      twinBarrel.rotation.x = Math.PI / 2;
      twinBarrel.position.set(0, 0.02, 0.46);
      const muzzleTip = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.07, 10), amberGlow);
      muzzleTip.rotation.x = Math.PI / 2;
      muzzleTip.position.set(0, 0.02, 0.58);
      gun.add(body, slide, angledFore, drumMag, core, twinBarrel, muzzleTip);
      parts.slide = slide;
      parts.mag = drumMag;
      parts.barrel = twinBarrel;
      parts.core = core;
      parts.muzzleTip = muzzleTip;
      break;
    }
    case 'SPREAD': {
      const orangeGlow = makeGlowMat(0xf97316, 1.25);
      const receiver = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.17, 0.52), slateTrim);
      receiver.position.set(0, 0.0, 0.16);
      const upperTube = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.055, 0.48, 10), darkMetal);
      upperTube.rotation.x = Math.PI / 2;
      upperTube.position.set(0, 0.045, 0.56);
      const lowerTube = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.42, 10), gunMetal);
      lowerTube.rotation.x = Math.PI / 2;
      lowerTube.position.set(0, -0.045, 0.52);
      const pumpSlide = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.11, 0.24), orangeGlow);
      pumpSlide.position.set(0, -0.045, 0.48);
      const shellRack = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.08, 0.22), crimsonMat);
      shellRack.position.set(0.095, 0.02, 0.18);
      const muzzleTip = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.058, 0.11, 12), orangeGlow);
      muzzleTip.rotation.x = Math.PI / 2;
      muzzleTip.position.set(0, 0.045, 0.82);
      gun.add(receiver, upperTube, lowerTube, pumpSlide, shellRack, muzzleTip);
      parts.slide = pumpSlide;
      parts.mag = shellRack;
      parts.barrel = upperTube;
      parts.muzzleTip = muzzleTip;
      break;
    }
    case 'RAIL': {
      const pinkGlow = makeGlowMat(0xec4899, 1.35);
      const chassis = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.18, 0.58), slateTrim);
      chassis.position.set(0, 0, 0.14);
      const railTop = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.05, 0.72), darkMetal);
      railTop.position.set(0, 0.075, 0.64);
      const railBot = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.05, 0.72), darkMetal);
      railBot.position.set(0, -0.035, 0.64);
      const core = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.045, 0.68), pinkGlow);
      core.position.set(0, 0.02, 0.63);
      const mag = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.16, 0.18), pinkGlow);
      mag.position.set(0, -0.14, 0.22);
      const coils: THREE.Object3D[] = [];
      for (let i = 0; i < 3; i++) {
        const coil = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.018, 6, 14), pinkGlow);
        coil.position.set(0, 0.02, 0.45 + i * 0.18);
        gun.add(coil);
        coils.push(coil);
      }
      const scope = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.048, 0.30, 10), gunMetal);
      scope.rotation.x = Math.PI / 2;
      scope.position.set(0, 0.145, 0.18);
      const muzzleTip = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.13, 0.09), pinkGlow);
      muzzleTip.position.set(0, 0.02, 1.0);
      gun.add(chassis, railTop, railBot, core, mag, scope, muzzleTip);
      parts.barrel = railTop;
      parts.mag = mag;
      parts.coils = coils;
      parts.prongsList = [railTop, railBot];
      parts.core = core;
      parts.muzzleTip = muzzleTip;
      break;
    }
    case 'ROCKET': {
      const redGlow = makeGlowMat(0xf43f5e, 1.3);
      const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.92, 14), darkMetal);
      tube.rotation.x = Math.PI / 2;
      tube.position.set(0, 0.06, 0.32);
      const rearVent = new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.10, 0.16, 12), slateTrim);
      rearVent.rotation.x = Math.PI / 2;
      rearVent.position.set(0, 0.06, -0.18);
      const shoulderBrace = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.18, 0.24), crimsonMat);
      shoulderBrace.position.set(0, -0.02, 0.05);
      const podMag = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.26), crimsonMat);
      podMag.position.set(0, -0.11, 0.32);
      const sightPod = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.09, 0.20), goldMat);
      sightPod.position.set(-0.13, 0.11, 0.28);
      const muzzleTip = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.125, 0.14, 14), redGlow);
      muzzleTip.rotation.x = Math.PI / 2;
      muzzleTip.position.set(0, 0.06, 0.80);
      gun.add(tube, rearVent, shoulderBrace, podMag, sightPod, muzzleTip);
      parts.barrel = tube;
      parts.vents = [rearVent];
      parts.mag = podMag;
      parts.core = sightPod;
      parts.muzzleTip = muzzleTip;
      break;
    }
    case 'TESLA_BEAM': {
      const skyGlow = makeGlowMat(0x38bdf8, 1.45);
      const copperMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.25, metalness: 0.9 });
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.18, 0.48), slateTrim);
      body.position.set(0, 0, 0.16);
      const mag = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.22, 10), copperMat);
      mag.position.set(0, -0.14, 0.22);
      const coilStack = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.095, 0.32, 12), copperMat);
      coilStack.rotation.x = Math.PI / 2;
      coilStack.position.set(0, 0.02, 0.50);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.024, 8, 18), skyGlow);
      ring.position.set(0, 0.02, 0.68);
      const prongs = new THREE.Group();
      prongs.position.set(0, 0.02, 0.72);
      const prongsList: THREE.Object3D[] = [];
      [0, (Math.PI * 2) / 3, (Math.PI * 4) / 3].forEach((a) => {
        const p = new THREE.Mesh(new THREE.ConeGeometry(0.025, 0.24, 6), skyGlow);
        p.rotation.x = Math.PI / 2;
        p.position.set(Math.cos(a) * 0.095, Math.sin(a) * 0.095, 0.10);
        prongs.add(p);
        prongsList.push(p);
      });
      const core = new THREE.Mesh(new THREE.SphereGeometry(0.068, 10, 10), skyGlow);
      core.position.set(0, 0.02, 0.84);
      gun.add(body, mag, coilStack, ring, prongs, core);
      parts.mag = mag;
      parts.barrel = coilStack;
      parts.ring = ring;
      parts.prongs = prongs;
      parts.prongsList = prongsList;
      parts.core = core;
      parts.muzzleTip = core;
      break;
    }
    case 'PLASMA_CANNON': {
      const greenGlow = makeGlowMat(0x22c55e, 1.35);
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.22, 0.62), darkMetal);
      body.position.set(0, 0.02, 0.22);
      const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.34, 12), greenGlow);
      tank.rotation.x = Math.PI / 2;
      tank.position.set(0, 0.14, 0.25);
      const barrelGroup = new THREE.Group();
      const vents: THREE.Object3D[] = [];
      [-0.07, 0.07].forEach((bx) => {
        const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.056, 0.42, 10), slateTrim);
        barrel.rotation.x = Math.PI / 2;
        barrel.position.set(bx, 0.01, 0.64);
        barrelGroup.add(barrel);
        const sideVent = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.11, 0.24), greenGlow);
        sideVent.position.set(bx * 1.9, 0.04, 0.30);
        gun.add(sideVent);
        vents.push(sideVent);
      });
      const muzzleTip = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.11, 0.11), greenGlow);
      muzzleTip.position.set(0, 0.01, 0.86);
      gun.add(body, tank, barrelGroup, muzzleTip);
      parts.mag = tank;
      parts.core = tank;
      parts.barrel = barrelGroup;
      parts.vents = vents;
      parts.muzzleTip = muzzleTip;
      break;
    }
    case 'ANTIMATTER': {
      const violetGlow = makeGlowMat(0xc084fc, 1.5);
      const frame = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.24, 0.56), slateTrim);
      frame.position.set(0, 0.02, 0.18);
      const mag = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.20, 10), violetGlow);
      mag.position.set(0, -0.14, 0.22);
      const prongs = new THREE.Group();
      prongs.position.set(0, 0.02, 0.66);
      const prongsList: THREE.Object3D[] = [];
      [0, Math.PI / 2, Math.PI, Math.PI * 1.5].forEach((a) => {
        const arm = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.42), darkMetal);
        arm.position.set(Math.cos(a) * 0.13, Math.sin(a) * 0.13, 0);
        prongs.add(arm);
        prongsList.push(arm);
      });
      const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 1), violetGlow);
      core.position.set(0, 0.02, 0.72);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.022, 8, 22), violetGlow);
      ring.position.set(0, 0.02, 0.72);
      gun.add(frame, mag, prongs, core, ring);
      parts.mag = mag;
      parts.core = core;
      parts.ring = ring;
      parts.prongs = prongs;
      parts.prongsList = prongsList;
      parts.muzzleTip = core;
      break;
    }
    case 'GAMMA_RAY': {
      const emeraldGlow = makeGlowMat(0x10b981, 1.4);
      const spine = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.16, 0.76), darkMetal);
      spine.position.set(0, 0.02, 0.30);
      const core = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.72, 10), emeraldGlow);
      core.rotation.x = Math.PI / 2;
      core.position.set(0, 0.03, 0.48);
      const mag = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.17, 0.14), emeraldGlow);
      mag.position.set(0, -0.14, 0.24);
      const vents: THREE.Object3D[] = [];
      for (let i = 0; i < 4; i++) {
        const fin = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.028, 0.09), gunMetal);
        fin.position.set(0, 0.04, 0.28 + i * 0.14);
        gun.add(fin);
        vents.push(fin);
      }
      const muzzleTip = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.18, 8), emeraldGlow);
      muzzleTip.rotation.x = Math.PI / 2;
      muzzleTip.position.set(0, 0.03, 0.90);
      gun.add(spine, core, mag, muzzleTip);
      parts.barrel = spine;
      parts.mag = mag;
      parts.vents = vents;
      parts.core = core;
      parts.muzzleTip = muzzleTip;
      break;
    }
    case 'QUANTUM_DEVASTATOR': {
      const prismGlow = makeGlowMat(0xf472b6, 1.45);
      const cyanTrim = makeGlowMat(0x22d3ee, 1.25);
      const heavyBody = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.24, 0.64), slateTrim);
      heavyBody.position.set(0, 0.02, 0.22);
      const mag = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.22, 8), cyanTrim);
      mag.position.set(0, -0.14, 0.25);
      const prongs = new THREE.Group();
      prongs.position.set(0, 0.02, 0.68);
      const prongsList: THREE.Object3D[] = [];
      [0, (Math.PI * 2) / 3, (Math.PI * 4) / 3].forEach((a) => {
        const blade = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.14, 0.44), darkMetal);
        blade.position.set(Math.cos(a) * 0.15, Math.sin(a) * 0.15, 0);
        blade.rotation.z = a;
        prongs.add(blade);
        prongsList.push(blade);
      });
      const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.115, 0), prismGlow);
      core.position.set(0, 0.02, 0.74);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.20, 0.024, 8, 24), cyanTrim);
      ring.position.set(0, 0.02, 0.74);
      gun.add(heavyBody, mag, prongs, core, ring);
      parts.mag = mag;
      parts.core = core;
      parts.ring = ring;
      parts.prongs = prongs;
      parts.prongsList = prongsList;
      parts.muzzleTip = core;
      break;
    }
    case 'CASINO_JACKPOT': {
      const jackpotGlow = makeGlowMat(0xfacc15, 1.25);
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.17, 0.56), goldMat);
      body.position.set(0, 0.01, 0.20);
      const mag = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.15, 0.12), jackpotGlow);
      mag.position.set(0, -0.14, 0.20);
      const barrelGroup = new THREE.Group();
      [-0.048, 0.048].forEach((bx) => {
        const twin = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.038, 0.42, 10), slateTrim);
        twin.rotation.x = Math.PI / 2;
        twin.position.set(bx, 0.02, 0.64);
        barrelGroup.add(twin);
      });
      const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.072, 0), jackpotGlow);
      core.position.set(0, 0.13, 0.22);
      const muzzleTip = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.085, 0.09), jackpotGlow);
      muzzleTip.position.set(0, 0.02, 0.87);
      gun.add(body, mag, barrelGroup, core, muzzleTip);
      parts.mag = mag;
      parts.barrel = barrelGroup;
      parts.core = core;
      parts.muzzleTip = muzzleTip;
      break;
    }
    case 'CASINO_ROYAL_FLUSH': {
      const royalGlow = makeGlowMat(0xf43f5e, 1.3);
      const receiver = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.16, 0.54), crimsonMat);
      receiver.position.set(0, 0.01, 0.18);
      const goldRail = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.06, 0.62), goldMat);
      goldRail.position.set(0, 0.09, 0.42);
      const longBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.046, 0.66, 12), darkMetal);
      longBarrel.rotation.x = Math.PI / 2;
      longBarrel.position.set(0, 0.02, 0.72);
      const mag = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.17, 0.13), goldMat);
      mag.position.set(0, -0.14, 0.22);
      const scope = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.075, 0.28), royalGlow);
      scope.position.set(0, 0.15, 0.22);
      const muzzleTip = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.042, 0.11, 10), goldMat);
      muzzleTip.rotation.x = Math.PI / 2;
      muzzleTip.position.set(0, 0.02, 1.06);
      gun.add(receiver, goldRail, longBarrel, mag, scope, muzzleTip);
      parts.slide = goldRail;
      parts.barrel = longBarrel;
      parts.mag = mag;
      parts.core = scope;
      parts.muzzleTip = muzzleTip;
      break;
    }
    case 'CASINO_MIDAS_OMEGA': {
      const midasGlow = makeGlowMat(0xfde047, 1.45);
      const hull = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.23, 0.64), goldMat);
      hull.position.set(0, 0.02, 0.22);
      const mag = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.20, 10), midasGlow);
      mag.position.set(0, -0.14, 0.24);
      const prongs = new THREE.Group();
      prongs.position.set(0, 0.02, 0.68);
      const prongsList: THREE.Object3D[] = [];
      [-0.08, 0, 0.08].forEach((px, idx) => {
        const b = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.046, 0.44, 10), darkMetal);
        b.rotation.x = Math.PI / 2;
        b.position.set(px, idx === 1 ? 0.06 : -0.02, 0);
        prongs.add(b);
        prongsList.push(b);
      });
      const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.095, 0), midasGlow);
      core.position.set(0, 0.15, 0.30);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.022, 8, 22), midasGlow);
      ring.position.set(0, 0.02, 0.78);
      gun.add(hull, mag, prongs, core, ring);
      parts.mag = mag;
      parts.core = core;
      parts.ring = ring;
      parts.prongs = prongs;
      parts.prongsList = prongsList;
      parts.muzzleTip = ring;
      break;
    }
    case 'CHAIN_VOLT': {
      const voltGlow = makeGlowMat(0x38bdf8, 1.38);
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.15, 0.48), gunMetal);
      body.position.set(0, 0.01, 0.18);
      const mag = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.18, 10), voltGlow);
      mag.position.set(0, -0.13, 0.20);
      const prongsList: THREE.Object3D[] = [];
      [-0.075, 0.075].forEach((fx) => {
        const fork = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.055, 0.40), darkMetal);
        fork.position.set(fx, 0.02, 0.56);
        const tip = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.14, 6), voltGlow);
        tip.rotation.x = Math.PI / 2;
        tip.position.set(fx, 0.02, 0.80);
        gun.add(fork, tip);
        prongsList.push(fork);
      });
      const core = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.28, 10), voltGlow);
      core.rotation.x = Math.PI / 2;
      core.position.set(0, 0.04, 0.46);
      gun.add(body, mag, core);
      parts.mag = mag;
      parts.prongsList = prongsList;
      parts.core = core;
      parts.muzzleTip = core;
      break;
    }
    case 'CRYO_SHARD': {
      const iceGlow = makeGlowMat(0x67e8f9, 1.35);
      const whiteArmor = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.35, metalness: 0.35 });
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.18, 0.52), whiteArmor);
      body.position.set(0, 0.01, 0.18);
      const mag = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.058, 0.20, 8), iceGlow);
      mag.position.set(0, -0.13, 0.20);
      const crystalChamber = new THREE.Mesh(new THREE.OctahedronGeometry(0.105, 0), iceGlow);
      crystalChamber.scale.set(0.8, 0.8, 1.7);
      crystalChamber.position.set(0, 0.07, 0.48);
      const muzzleTip = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.055, 0.16, 6), iceGlow);
      muzzleTip.rotation.x = Math.PI / 2;
      muzzleTip.position.set(0, 0.02, 0.72);
      gun.add(body, mag, crystalChamber, muzzleTip);
      parts.mag = mag;
      parts.core = crystalChamber;
      parts.muzzleTip = muzzleTip;
      break;
    }
    case 'GRAV_PULSE': {
      const gravGlow = makeGlowMat(0xa855f7, 1.45);
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.19, 0.50), slateTrim);
      body.position.set(0, 0.02, 0.18);
      const mag = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 10), gravGlow);
      mag.position.set(0, -0.13, 0.22);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.028, 8, 22), gravGlow);
      ring.position.set(0, 0.02, 0.62);
      const core = new THREE.Mesh(new THREE.SphereGeometry(0.08, 12, 12), gravGlow);
      core.position.set(0, 0.02, 0.62);
      const dish = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.08, 0.18, 12, 1, true), darkMetal);
      dish.rotation.x = Math.PI / 2;
      dish.position.set(0, 0.02, 0.50);
      gun.add(body, mag, dish, ring, core);
      parts.mag = mag;
      parts.barrel = dish;
      parts.ring = ring;
      parts.core = core;
      parts.muzzleTip = core;
      break;
    }
    case 'SOLAR_FLARE': {
      const solarGlow = makeGlowMat(0xfb923c, 1.48);
      const goldTrim = goldMat;
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.20, 0.56), darkMetal);
      body.position.set(0, 0.02, 0.20);
      const mag = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.20, 10), solarGlow);
      mag.position.set(0, -0.14, 0.24);
      const core = new THREE.Mesh(new THREE.SphereGeometry(0.088, 12, 12), solarGlow);
      core.position.set(0, 0.03, 0.58);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.022, 8, 20), goldTrim);
      ring.position.set(0, 0.03, 0.64);
      const vents: THREE.Object3D[] = [];
      [-0.09, 0.09].forEach((vx) => {
        const vent = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.12, 0.34), goldTrim);
        vent.position.set(vx, 0.03, 0.58);
        gun.add(vent);
        vents.push(vent);
      });
      const muzzleTip = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.06, 0.12, 10), solarGlow);
      muzzleTip.rotation.x = Math.PI / 2;
      muzzleTip.position.set(0, 0.03, 0.78);
      gun.add(body, mag, core, ring, muzzleTip);
      parts.mag = mag;
      parts.vents = vents;
      parts.prongsList = vents;
      parts.core = core;
      parts.ring = ring;
      parts.muzzleTip = muzzleTip;
      break;
    }
    case 'BLASTER':
    default: {
      const cyanGlow = makeGlowMat(0x00f0ff, 1.15);
      const receiver = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.16, 0.54), darkMetal);
      receiver.position.set(0, 0, 0.14);
      const shroud = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.11, 0.36), gunMetal);
      shroud.position.set(0, 0.02, 0.45);
      const core = new THREE.Mesh(new THREE.BoxGeometry(0.125, 0.042, 0.24), cyanGlow);
      core.position.set(0, 0.025, 0.42);
      const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.048, 0.32, 10), slateTrim);
      barrel.rotation.x = Math.PI / 2;
      barrel.position.set(0, 0.02, 0.66);
      const muzzleTip = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.056, 0.09, 10), cyanGlow);
      muzzleTip.rotation.x = Math.PI / 2;
      muzzleTip.position.set(0, 0.02, 0.82);
      const mag = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.18, 0.11), slateTrim);
      mag.position.set(0, -0.14, 0.2);
      mag.rotation.x = 0.18;
      const scope = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.075, 0.24), cyanGlow);
      scope.position.set(0, 0.12, 0.14);
      gun.add(receiver, shroud, core, barrel, muzzleTip, mag, scope);
      parts.slide = shroud;
      parts.barrel = barrel;
      parts.mag = mag;
      parts.core = core;
      parts.muzzleTip = muzzleTip;
      break;
    }
  }

  // Record base transforms on every articulated weapon sub-part for Deploy, Reload, and Recoil rigs
  const saveBase = (obj?: THREE.Object3D) => {
    if (!obj) return;
    obj.userData.baseX = obj.position.x;
    obj.userData.baseY = obj.position.y;
    obj.userData.baseZ = obj.position.z;
    obj.userData.baseRotX = obj.rotation.x;
    obj.userData.baseRotY = obj.rotation.y;
    obj.userData.baseRotZ = obj.rotation.z;
  };
  saveBase(parts.slide);
  saveBase(parts.mag);
  saveBase(parts.barrel);
  saveBase(parts.core);
  saveBase(parts.ring);
  saveBase(parts.prongs);
  saveBase(parts.muzzleTip);
  parts.prongsList?.forEach(saveBase);
  parts.coils?.forEach(saveBase);
  parts.vents?.forEach(saveBase);

  // Cache emissive materials for dynamic thermal heat buildup & cooling shimmer
  const heatMats: Array<{ mat: THREE.MeshStandardMaterial; baseHex: number; baseInt: number }> = [];
  const seenMats = new Set<THREE.Material>();
  gun.traverse((child) => {
    const m = (child as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined;
    if (m && !seenMats.has(m) && m.emissive && m.emissiveIntensity > 0) {
      seenMats.add(m);
      heatMats.push({ mat: m, baseHex: m.emissive.getHex(), baseInt: m.emissiveIntensity });
    }
  });

  gun.userData.weaponType = weaponType;
  gun.userData.parts = parts;
  gun.userData.heatMats = heatMats;
  return gun;
}

/**
 * Shared Anatomical & Armored Articulated Humanoid Builder (Feet grounded at y = 0)
 */
function buildArticulatedHumanoid(style: HumanoidStyle): { group: THREE.Group; rig: CharacterRig } {
  const group = new THREE.Group();
  const isSantiago = Boolean(style.casualSantiago);

  // Varied PBR materials (distinct armor/cotton t-shirt/cargo vs skin vs optics)
  const armorMat = new THREE.MeshStandardMaterial({
    color: style.primaryColor,
    roughness: isSantiago ? 0.84 : 0.34,
    metalness: isSantiago ? 0.04 : 0.72,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: style.secondaryColor,
    roughness: isSantiago ? 0.88 : 0.48,
    metalness: isSantiago ? 0.06 : 0.55,
  });
  const fabricMat = new THREE.MeshStandardMaterial({
    color: isSantiago ? style.secondaryColor : style.undersuitColor,
    roughness: 0.88,
    metalness: 0.06,
  });
  const skinMat = new THREE.MeshStandardMaterial({
    color: style.skinColor,
    roughness: 0.72,
    metalness: 0.03,
  });
  const helmetMat = new THREE.MeshStandardMaterial({
    color: style.helmetColor,
    roughness: 0.24,
    metalness: 0.82,
  });
  const metalMat = new THREE.MeshStandardMaterial({
    color: style.metalColor,
    roughness: 0.22,
    metalness: 0.92,
  });
  const soleMat = new THREE.MeshStandardMaterial({
    color: isSantiago ? 0xdbe2ea : 0x090d16,
    roughness: 0.86,
    metalness: 0.04,
  });
  const visorMat = new THREE.MeshStandardMaterial({
    color: style.glowColor,
    emissive: style.glowColor,
    emissiveIntensity: 1.05,
    roughness: 0.1,
    metalness: 0.9,
  });
  const shoeUpperMat = new THREE.MeshStandardMaterial({
    color: style.shoePrimaryColor ?? style.secondaryColor,
    roughness: isSantiago && (style.shoePrimaryColor ?? 0xf8fafc) >= 0xe2e8f0 ? 0.42 : 0.32,
    metalness: isSantiago && (style.shoePrimaryColor ?? 0xf8fafc) >= 0xe2e8f0 ? 0.12 : 0.65,
  });
  const isCleanWhiteSole = (style.shoeSoleGlowColor ?? 0) === 0xe2e8f0;
  const shoeGlowMat = new THREE.MeshStandardMaterial({
    color: style.shoeSoleGlowColor ?? style.glowColor,
    emissive: style.shoeSoleGlowColor ?? style.glowColor,
    emissiveIntensity: isCleanWhiteSole ? 0.12 : 1.1,
    roughness: isCleanWhiteSole ? 0.55 : 0.15,
  });

  // --- HIPS & PELVIS (y = 0.96) ---
  const hips = new THREE.Group();
  hips.position.set(0, 0.96, 0);
  group.add(hips);

  const pelvisMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.22, 0.2, 12), fabricMat);
  pelvisMesh.scale.set(1.08, 1, 0.8);
  hips.add(pelvisMesh);

  if (!isSantiago) {
    // Segmented Tactical Utility Belt + Metallic Buckle + Hip Pouches
    const belt = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.11, 0.39), trimMat);
    belt.position.set(0, 0.06, 0);
    hips.add(belt);

    const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.09, 0.06), metalMat);
    buckle.position.set(0, 0.06, 0.205);
    hips.add(buckle);

    const buckleCore = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.04, 0.07), visorMat);
    buckleCore.position.set(0, 0.06, 0.21);
    hips.add(buckleCore);

    [-0.29, 0.29].forEach((px) => {
      const pouch = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.16, 0.18), trimMat);
      pouch.position.set(px, 0.02, 0.02);
      hips.add(pouch);
    });
  } else {
    // Subtle dark waistband for cargo pants
    const waistband = new THREE.Mesh(new THREE.BoxGeometry(0.51, 0.07, 0.36), trimMat);
    waistband.position.set(0, 0.07, 0);
    hips.add(waistband);
  }

  // --- LEGS (Hip Pivot y = 0.96 -> Knee at -0.44 -> Foot Sole bottom at -0.96 => y = 0.00) ---
  const createLeg = (side: -1 | 1): { leg: THREE.Group; lowerLeg: THREE.Group } => {
    const leg = new THREE.Group();
    leg.position.set(side * 0.175, 0.96, 0);

    const hipJoint = new THREE.Mesh(new THREE.SphereGeometry(isSantiago ? 0.125 : 0.115, 10, 8), fabricMat);
    leg.add(hipJoint);

    if (isSantiago) {
      // Baggy Black Cargo Pants Thigh + Flap Cargo Pocket + Seam Strip
      const cargoThigh = new THREE.Mesh(new THREE.CylinderGeometry(0.148, 0.134, 0.44, 12), fabricMat);
      cargoThigh.position.set(0, -0.22, 0);
      leg.add(cargoThigh);

      const cargoPocketMat = new THREE.MeshStandardMaterial({ color: 0x1e232c, roughness: 0.9, metalness: 0.04 });
      const cargoPocket = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.20, 0.17), cargoPocketMat);
      cargoPocket.position.set(side * 0.136, -0.24, 0.01);
      leg.add(cargoPocket);

      const pocketFlap = new THREE.Mesh(new THREE.BoxGeometry(0.076, 0.045, 0.175), trimMat);
      pocketFlap.position.set(side * 0.138, -0.155, 0.01);
      leg.add(pocketFlap);

      const cargoKnee = new THREE.Mesh(new THREE.SphereGeometry(0.128, 10, 8), fabricMat);
      cargoKnee.position.set(0, -0.44, 0);
      leg.add(cargoKnee);
    } else {
      // Tapered anatomical thigh + outer thigh armor plate
      const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.1, 0.42, 12), fabricMat);
      thigh.position.set(0, -0.22, 0);
      leg.add(thigh);

      const thighPlate = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.3, 0.17), armorMat);
      thighPlate.position.set(side * 0.085, -0.21, 0.01);
      leg.add(thighPlate);

      // Articulated Knee Sphere + Front Kneepad
      const kneeJoint = new THREE.Mesh(new THREE.SphereGeometry(0.102, 10, 8), trimMat);
      kneeJoint.position.set(0, -0.44, 0);
      leg.add(kneeJoint);

      const kneePad = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.14, 0.08), armorMat);
      kneePad.position.set(0, -0.43, 0.095);
      leg.add(kneePad);
    }

    // Lower Leg Sub-Group (Pivots at Knee y = -0.44)
    const lowerLeg = new THREE.Group();
    lowerLeg.position.set(0, -0.44, 0);
    leg.add(lowerLeg);

    if (isSantiago) {
      // Baggy Lower Cargo Leg + Gather Cuff + Outer Seam
      const cargoShin = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.114, 0.39, 12), fabricMat);
      cargoShin.position.set(0, -0.19, 0);
      lowerLeg.add(cargoShin);

      const cargoHem = new THREE.Mesh(new THREE.CylinderGeometry(0.118, 0.122, 0.065, 12), trimMat);
      cargoHem.position.set(0, -0.37, 0);
      lowerLeg.add(cargoHem);

      const outerSeam = new THREE.Mesh(
        new THREE.BoxGeometry(0.018, 0.34, 0.04),
        new THREE.MeshStandardMaterial({ color: 0x2a3140, roughness: 0.9 })
      );
      outerSeam.position.set(side * 0.118, -0.19, 0);
      lowerLeg.add(outerSeam);
    } else {
      const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.098, 0.08, 0.37, 12), fabricMat);
      shin.position.set(0, -0.19, 0);
      lowerLeg.add(shin);

      const greave = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.31, 0.11), armorMat);
      greave.position.set(0, -0.18, 0.065);
      lowerLeg.add(greave);

      const calfGuard = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.24, 0.09), trimMat);
      calfGuard.position.set(0, -0.16, -0.065);
      lowerLeg.add(calfGuard);
    }

    // Ankle + Multi-part Sculpted Sneaker / Tactical Boot (sole bottom at y = -0.52)
    const ankle = new THREE.Mesh(new THREE.SphereGeometry(0.078, 8, 8), isSantiago ? shoeUpperMat : trimMat);
    ankle.position.set(0, -0.38, 0);
    lowerLeg.add(ankle);

    const bootUpper = new THREE.Mesh(new THREE.BoxGeometry(0.195, 0.13, 0.285), shoeUpperMat);
    bootUpper.position.set(0, -0.435, 0.045);
    lowerLeg.add(bootUpper);

    const toeCap = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.095, 0.125), shoeUpperMat);
    toeCap.position.set(0, -0.45, 0.2);
    lowerLeg.add(toeCap);

    if (isSantiago) {
      const laceBridge = new THREE.Mesh(
        new THREE.BoxGeometry(0.118, 0.032, 0.17),
        new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.58 })
      );
      laceBridge.position.set(0, -0.372, 0.125);
      const heelTab = new THREE.Mesh(
        new THREE.BoxGeometry(0.135, 0.10, 0.055),
        new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.52 })
      );
      heelTab.position.set(0, -0.41, -0.095);
      const sideStripe = new THREE.Mesh(
        new THREE.BoxGeometry(0.205, 0.032, 0.14),
        new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.5 })
      );
      sideStripe.position.set(0, -0.435, 0.05);
      lowerLeg.add(laceBridge, heelTab, sideStripe);
    }

    const soleNeon = new THREE.Mesh(new THREE.BoxGeometry(0.215, 0.032, 0.39), shoeGlowMat);
    soleNeon.position.set(0, -0.478, 0.07);
    lowerLeg.add(soleNeon);

    const bootSole = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.04, 0.38), soleMat);
    bootSole.position.set(0, -0.5, 0.07);
    lowerLeg.add(bootSole);

    group.add(leg);
    return { leg, lowerLeg };
  };

  const leftLegRig = createLeg(-1);
  const rightLegRig = createLeg(1);

  // --- TORSO (Pivoted at waist inside hips at y = 0.08) ---
  const torso = new THREE.Group();
  torso.position.set(0, 0.08, 0);
  hips.add(torso);

  if (isSantiago) {
    // Sky-Blue Crewneck Short-Sleeve T-Shirt with contoured hem, collar rib, and layered gold chest emblem
    const teeWaist = new THREE.Mesh(new THREE.CylinderGeometry(0.258, 0.248, 0.26, 14), armorMat);
    teeWaist.scale.set(1.07, 1, 0.75);
    teeWaist.position.set(0, 0.14, 0);
    torso.add(teeWaist);

    const teeHemTrim = new THREE.Mesh(
      new THREE.CylinderGeometry(0.252, 0.254, 0.04, 14),
      new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.8, metalness: 0.04 })
    );
    teeHemTrim.scale.set(1.07, 1, 0.76);
    teeHemTrim.position.set(0, 0.025, 0);
    torso.add(teeHemTrim);

    const teeChest = new THREE.Mesh(new THREE.CylinderGeometry(0.308, 0.258, 0.38, 14), armorMat);
    teeChest.scale.set(1.08, 1, 0.76);
    teeChest.position.set(0, 0.43, 0);
    torso.add(teeChest);

    const teeCollarMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.76, metalness: 0.05 });
    const teeCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.142, 0.182, 0.078, 14), teeCollarMat);
    teeCollar.scale.set(1.08, 1, 0.92);
    teeCollar.position.set(0, 0.625, 0.01);
    torso.add(teeCollar);

    // Layered gold/amber chest crest on left pec matching Santiago sheet
    const emblemMat = new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      emissive: 0xd97706,
      emissiveIntensity: 0.42,
      roughness: 0.38,
    });
    const chestEmblem = new THREE.Mesh(new THREE.BoxGeometry(0.088, 0.026, 0.022), emblemMat);
    chestEmblem.position.set(0.125, 0.48, 0.22);
    chestEmblem.rotation.y = 0.24;
    const emblemStar = new THREE.Mesh(new THREE.OctahedronGeometry(0.022, 0), emblemMat);
    emblemStar.position.set(0.155, 0.505, 0.214);
    torso.add(chestEmblem, emblemStar);

    // Warm skin neck
    const skinNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.112, 0.15, 12), skinMat);
    skinNeck.position.set(0, 0.68, 0);
    torso.add(skinNeck);
  } else {
    // Tapered ergonomic ribcage + abdominal undersuit
    const absCore = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.21, 0.26, 12), fabricMat);
    absCore.scale.set(1.06, 1, 0.76);
    absCore.position.set(0, 0.14, 0);
    torso.add(absCore);

    const upperRibs = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.25, 0.38, 12), fabricMat);
    upperRibs.scale.set(1.12, 1, 0.76);
    upperRibs.position.set(0, 0.42, 0);
    torso.add(upperRibs);

    // Sculpted Chest Armor Cuirass + Beveled Pectoral Plates
    const chestPlate = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.34, 0.32), armorMat);
    chestPlate.position.set(0, 0.43, 0.04);
    torso.add(chestPlate);

    const collarRim = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 0.1, 12), trimMat);
    collarRim.scale.set(1.15, 1, 0.9);
    collarRim.position.set(0, 0.62, 0.01);
    torso.add(collarRim);

    // Recessed Chest Reactor / Role Insignia
    const reactorHousing = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.12, 0.06, 14), metalMat);
    reactorHousing.rotation.x = Math.PI / 2;
    reactorHousing.position.set(0, 0.44, 0.205);
    torso.add(reactorHousing);

    const reactorCore = new THREE.Mesh(
      style.role === 'HERO' ? new THREE.CylinderGeometry(0.072, 0.072, 0.075, 12) : new THREE.OctahedronGeometry(0.075, 0),
      visorMat
    );
    if (style.role === 'HERO') {
      reactorCore.rotation.x = Math.PI / 2;
    }
    reactorCore.position.set(0, 0.44, 0.215);
    torso.add(reactorCore);

    // Ergonomic Backpack / Power Generator
    const packShell = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.46, 0.18), trimMat);
    packShell.position.set(0, 0.41, -0.22);
    torso.add(packShell);

    const packCell = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.36, 10), visorMat);
    packCell.position.set(0, 0.41, -0.32);
    torso.add(packCell);

    [-0.14, 0.14].forEach((vx) => {
      const vent = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 0.18, 8), metalMat);
      vent.position.set(vx, 0.56, -0.25);
      vent.rotation.x = -0.25;
      torso.add(vent);
    });

    // Neck
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.115, 0.16, 12), fabricMat);
    neck.position.set(0, 0.68, 0);
    torso.add(neck);
  }

  // --- HEAD GROUP (Pivoted at base of skull y = 0.76 inside torso) ---
  const head = new THREE.Group();
  head.position.set(0, 0.76, 0);
  torso.add(head);

  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.205, 16, 14), skinMat);
  cranium.scale.set(0.92, 1.06, 1.0);
  cranium.position.set(0, 0.18, 0);
  head.add(cranium);

  // Sculpted Jaw / Chin for realistic facial silhouette
  const jaw = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.14, 0.22), skinMat);
  jaw.position.set(0, 0.07, 0.055);
  head.add(jaw);

  // Nose bridge
  const nose = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.075, 0.055), skinMat);
  nose.position.set(0, 0.15, 0.195);
  head.add(nose);

  if (isSantiago) {
    // Exposed Ears
    [-0.185, 0.185].forEach((ex) => {
      const ear = new THREE.Mesh(new THREE.SphereGeometry(0.048, 8, 8), skinMat);
      ear.scale.set(0.6, 1.15, 0.85);
      ear.position.set(ex, 0.17, -0.01);
      head.add(ear);
    });

    // Friendly Warm Brown Eyes (White Sclera + Chestnut Brown Iris + Pupil + Catchlight + Eyebrows)
    const scleraMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35 });
    const irisMat = new THREE.MeshStandardMaterial({ color: 0x4e2a16, roughness: 0.25 });
    const pupilMat = new THREE.MeshBasicMaterial({ color: 0x0f0906 });
    const catchlightMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const browMat = new THREE.MeshStandardMaterial({ color: 0x26150c, roughness: 0.85 });

    [-0.072, 0.072].forEach((lx) => {
      const sclera = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.042, 0.022), scleraMat);
      sclera.position.set(lx, 0.205, 0.192);

      const upperLid = new THREE.Mesh(new THREE.BoxGeometry(0.074, 0.012, 0.026), browMat);
      upperLid.position.set(lx, 0.226, 0.195);

      const iris = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.018, 12), irisMat);
      iris.rotation.x = Math.PI / 2;
      iris.position.set(lx, 0.205, 0.198);

      const pupil = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.02, 10), pupilMat);
      pupil.rotation.x = Math.PI / 2;
      pupil.position.set(lx, 0.205, 0.201);

      const shine = new THREE.Mesh(new THREE.SphereGeometry(0.006, 6, 6), catchlightMat);
      shine.position.set(lx + 0.008, 0.214, 0.21);

      const brow = new THREE.Mesh(new THREE.BoxGeometry(0.076, 0.018, 0.024), browMat);
      brow.position.set(lx, 0.247, 0.195);
      brow.rotation.z = lx < 0 ? 0.07 : -0.07;

      head.add(sclera, upperLid, iris, pupil, shine, brow);
    });

    // Subtle warm cheek blush & gentle smile line
    const blushMat = new THREE.MeshStandardMaterial({ color: 0xe6a08d, roughness: 0.78 });
    [-0.105, 0.105].forEach((bx) => {
      const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 6), blushMat);
      cheek.scale.set(1.25, 0.55, 0.5);
      cheek.position.set(bx, 0.145, 0.17);
      head.add(cheek);
    });

    const smile = new THREE.Mesh(
      new THREE.BoxGeometry(0.072, 0.013, 0.018),
      new THREE.MeshStandardMaterial({ color: 0x9d5b49, roughness: 0.7 })
    );
    smile.position.set(0, 0.088, 0.172);
    head.add(smile);

    // Rich Fluffy Curly Dark-Brown Hair (Crown + Sides + Back + Forehead Bangs)
    const hairDarkMat = new THREE.MeshStandardMaterial({ color: 0x26140c, roughness: 0.9, metalness: 0.03 });
    const hairMidMat = new THREE.MeshStandardMaterial({ color: 0x3f2416, roughness: 0.86, metalness: 0.04 });

    const hairCrown = new THREE.Mesh(new THREE.SphereGeometry(0.232, 14, 12), hairDarkMat);
    hairCrown.scale.set(1.0, 0.88, 1.06);
    hairCrown.position.set(0, 0.295, -0.02);
    head.add(hairCrown);

    const curlTufts: Array<[number, number, number, number, boolean]> = [
      // Forehead wavy bangs
      [-0.12, 0.308, 0.145, 0.08, true],
      [-0.045, 0.304, 0.178, 0.084, false],
      [0.04, 0.308, 0.18, 0.082, true],
      [0.12, 0.304, 0.145, 0.078, false],
      [-0.088, 0.276, 0.168, 0.058, false],
      [0.0, 0.278, 0.184, 0.056, true],
      [0.088, 0.276, 0.168, 0.058, true],
      // Fluffy top curls
      [-0.115, 0.385, 0.05, 0.088, false],
      [0.0, 0.412, 0.045, 0.096, true],
      [0.115, 0.382, 0.04, 0.086, false],
      [-0.06, 0.395, -0.07, 0.09, true],
      [0.07, 0.39, -0.07, 0.09, false],
      [-0.14, 0.34, -0.04, 0.08, true],
      [0.14, 0.34, -0.04, 0.08, false],
      // Side & back curls
      [-0.188, 0.28, 0.03, 0.08, false],
      [0.188, 0.28, 0.03, 0.08, true],
      [-0.178, 0.25, -0.10, 0.084, true],
      [0.178, 0.25, -0.10, 0.084, false],
      [-0.09, 0.27, -0.175, 0.092, false],
      [0.09, 0.27, -0.175, 0.092, true],
      [0.0, 0.22, -0.19, 0.096, false],
      [-0.08, 0.16, -0.17, 0.072, true],
      [0.08, 0.16, -0.17, 0.072, false],
    ];
    curlTufts.forEach(([cx, cy, cz, rad, useMid]) => {
      const tuft = new THREE.Mesh(
        new THREE.SphereGeometry(rad, 10, 8),
        useMid ? hairMidMat : hairDarkMat
      );
      tuft.position.set(cx, cy, cz);
      head.add(tuft);
    });
  } else {
    [-0.195, 0.195].forEach((ex) => {
      const earPod = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.05, 10), metalMat);
      earPod.rotation.z = Math.PI / 2;
      earPod.position.set(ex, 0.18, 0);
      head.add(earPod);
    });

    // Cyber Tactical Visor Frame + Glowing Dual Lenses
    const visorFrame = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.105, 0.11), metalMat);
    visorFrame.position.set(0, 0.21, 0.155);
    head.add(visorFrame);

    [-0.085, 0.085].forEach((lx) => {
      const lens = new THREE.Mesh(new THREE.BoxGeometry(0.125, 0.062, 0.04), visorMat);
      lens.position.set(lx, 0.21, 0.202);
      head.add(lens);
    });
  }

  // --- ROLE-SPECIFIC HEADGEAR ---
  if (style.role === 'HERO' && !isSantiago) {
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(0.235, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.56),
      helmetMat
    );
    dome.scale.set(0.96, 0.92, 1.05);
    dome.position.set(0, 0.23, -0.01);
    head.add(dome);

    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.275, 0.045, 16), helmetMat);
    brim.scale.set(0.96, 1, 1.12);
    brim.position.set(0, 0.255, 0.025);
    head.add(brim);

    const crest = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.06, 0.28), trimMat);
    crest.position.set(0, 0.42, -0.02);
    head.add(crest);
  } else if (style.role === 'HERO' && isSantiago) {
    // Santiago wears no helmet—only his wavy brown hair!
  } else if (style.role === 'COMMANDER') {
    const hair = new THREE.Mesh(new THREE.SphereGeometry(0.21, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), soleMat);
    hair.position.set(0, 0.21, -0.02);
    head.add(hair);

    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.245, 0.22, 0.12, 14), helmetMat);
    cap.position.set(0, 0.35, -0.01);
    head.add(cap);

    const peak = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.032, 0.18), soleMat);
    peak.position.set(0, 0.295, 0.17);
    peak.rotation.x = 0.16;
    head.add(peak);

    const badge = new THREE.Mesh(new THREE.OctahedronGeometry(0.045, 0), visorMat);
    badge.position.set(0, 0.36, 0.22);
    head.add(badge);
  } else if (style.role === 'ARMORER' || style.role === 'MECHANIC') {
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(0.225, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55),
      trimMat
    );
    dome.position.set(0, 0.22, -0.01);
    head.add(dome);

    [-0.09, 0.09].forEach((gx) => {
      const goggle = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.09, 12), visorMat);
      goggle.rotation.x = Math.PI / 2;
      goggle.position.set(gx, 0.31, 0.19);
      head.add(goggle);
    });
  } else if (style.role === 'DJ') {
    const hair = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.25, 8), armorMat);
    hair.position.set(0, 0.34, -0.02);
    head.add(hair);

    const band = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.03, 6, 18, Math.PI), visorMat);
    band.position.set(0, 0.22, 0);
    head.add(band);

    [-0.22, 0.22].forEach((hx) => {
      const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.06, 12), visorMat);
      cup.rotation.z = Math.PI / 2;
      cup.position.set(hx, 0.19, 0);
      head.add(cup);
    });
  } else if (style.role === 'SHOEMAKER' || style.role === 'COACH') {
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.22, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), helmetMat);
    cap.position.set(0, 0.22, -0.01);
    head.add(cap);

    const brim = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.03, 0.17), visorMat);
    brim.position.set(0, 0.25, style.role === 'SHOEMAKER' ? -0.17 : 0.17);
    head.add(brim);
  } else if (style.role === 'SPECTATOR') {
    const hair = new THREE.Mesh(new THREE.SphereGeometry(0.21, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.56), trimMat);
    hair.position.set(0, 0.21, -0.02);
    head.add(hair);
  } else if (style.role === 'DEALER') {
    // Casino VIP Crupier Visor Cap & Gold Rim
    const vipCap = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.23, 0.14, 14), helmetMat);
    vipCap.position.set(0, 0.34, -0.01);
    const vipRim = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.03, 14), visorMat);
    vipRim.position.set(0, 0.28, -0.01);
    const shades = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.075, 0.07), visorMat);
    shades.position.set(0, 0.16, 0.22);
    head.add(vipCap, vipRim, shades);
  } else if (style.role === 'GOALKEEPER') {
    // Padded Keeper Headgear & Emerald Tracking Visor
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.225, 0.225, 0.09, 14), helmetMat);
    band.position.set(0, 0.23, 0);
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.06, 0.08), visorMat);
    visor.position.set(0, 0.17, 0.21);
    head.add(band, visor);
  } else if (style.role === 'BIOENGINEER') {
    // Twin Bio-Scanner Cranial Crest & Cyber-Optic Visor
    const crest = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.2, 0.34), helmetMat);
    crest.position.set(0, 0.34, -0.02);
    const optic = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.085, 0.09), visorMat);
    optic.position.set(0, 0.17, 0.21);
    const antenna = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.024, 0.24, 8), visorMat);
    antenna.position.set(0.19, 0.32, -0.04);
    head.add(crest, optic, antenna);
  } else {
    // MEDIC: Sleek Bio-Crest & Halo
    const hair = new THREE.Mesh(new THREE.SphereGeometry(0.215, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.62), trimMat);
    hair.position.set(0, 0.21, -0.02);
    head.add(hair);

    const medHalo = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.024, 8, 24), visorMat);
    medHalo.rotation.x = Math.PI / 2;
    medHalo.position.set(0, 0.45, 0);
    head.add(medHalo);
  }

  // --- ARMS & FOREARMS (Pivoted at Shoulder y = 0.54 inside torso) ---
  const createArm = (side: -1 | 1): { arm: THREE.Group; forearm: THREE.Group } => {
    const arm = new THREE.Group();
    arm.position.set(side * (isSantiago ? 0.34 : 0.37), 0.53, 0);

    if (isSantiago) {
      // Short blue t-shirt sleeve with crisp rim + bare upper arm
      const sleeveShoulder = new THREE.Mesh(new THREE.SphereGeometry(0.095, 10, 8), armorMat);
      arm.add(sleeveShoulder);

      const shortSleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.09, 0.16, 12), armorMat);
      shortSleeve.position.set(0, -0.075, 0);
      arm.add(shortSleeve);

      const sleeveHem = new THREE.Mesh(
        new THREE.CylinderGeometry(0.091, 0.092, 0.025, 12),
        new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.78 })
      );
      sleeveHem.position.set(0, -0.15, 0);
      arm.add(sleeveHem);

      const bareUpperArm = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.064, 0.16, 10), skinMat);
      bareUpperArm.position.set(0, -0.22, 0);
      arm.add(bareUpperArm);

      const elbow = new THREE.Mesh(new THREE.SphereGeometry(0.064, 8, 8), skinMat);
      elbow.position.set(0, -0.30, 0);
      arm.add(elbow);
    } else {
      const shoulderJoint = new THREE.Mesh(new THREE.SphereGeometry(0.098, 10, 8), fabricMat);
      arm.add(shoulderJoint);

      // Sculpted Shoulder Pauldron
      const pauldron = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.13, 0.24), armorMat);
      pauldron.position.set(side * 0.03, 0.055, 0);
      pauldron.rotation.z = side * -0.22;
      arm.add(pauldron);

      const upperArm = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.075, 0.28, 10), fabricMat);
      upperArm.position.set(0, -0.15, 0);
      arm.add(upperArm);

      const elbow = new THREE.Mesh(new THREE.SphereGeometry(0.076, 8, 8), trimMat);
      elbow.position.set(0, -0.30, 0);
      arm.add(elbow);
    }

    // Forearm Sub-Group (Pivoted at Elbow y = -0.30)
    const forearm = new THREE.Group();
    forearm.position.set(0, -0.30, 0);
    arm.add(forearm);

    if (isSantiago) {
      const bareForearm = new THREE.Mesh(new THREE.CylinderGeometry(0.064, 0.052, 0.27, 10), skinMat);
      bareForearm.position.set(0, -0.14, 0);
      forearm.add(bareForearm);

      const bareHand = new THREE.Mesh(new THREE.BoxGeometry(0.088, 0.098, 0.096), skinMat);
      bareHand.position.set(0, -0.31, 0.015);
      const fingerBlock = new THREE.Mesh(new THREE.BoxGeometry(0.082, 0.05, 0.068), skinMat);
      fingerBlock.position.set(0, -0.355, 0.032);
      const thumb = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.055, 0.04), skinMat);
      thumb.position.set(-side * 0.048, -0.305, 0.05);
      forearm.add(bareHand, fingerBlock, thumb);
    } else {
      const bracer = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.068, 0.26, 10), armorMat);
      bracer.position.set(0, -0.14, 0);
      forearm.add(bracer);

      const wristCuff = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.06, 0.12), trimMat);
      wristCuff.position.set(0, -0.24, 0);
      forearm.add(wristCuff);

      if (style.role === 'GOALKEEPER') {
        // Oversized Padded Neon Goalkeeper Gloves
        const gloveShell = new THREE.Mesh(
          new THREE.BoxGeometry(0.18, 0.17, 0.21),
          new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.32, metalness: 0.15 })
        );
        gloveShell.position.set(0, -0.32, 0.04);
        const glovePalm = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.14, 0.06), visorMat);
        glovePalm.position.set(0, -0.32, 0.13);
        forearm.add(gloveShell, glovePalm);
      } else {
        const hand = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.11, 0.115), trimMat);
        hand.position.set(0, -0.31, 0.015);
        forearm.add(hand);
      }
    }

    torso.add(arm);
    return { arm, forearm };
  };

  const leftArmRig = createArm(-1);
  const rightArmRig = createArm(1);

  // --- HELD EQUIPMENT / ROLE TOOLS ---
  let gunGroup: THREE.Group | undefined;
  if (style.role === 'HERO') {
    gunGroup = createWeaponMesh(style.weaponType || 'BLASTER');
    gunGroup.position.set(0.0, -0.305, 0.082);
    rightArmRig.forearm.add(gunGroup);
  } else if (style.role === 'ARMORER' || style.role === 'MECHANIC') {
    // Plasma Torque Wrench in Right Hand
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.036, 0.42, 8), metalMat);
    handle.rotation.x = Math.PI / 2;
    handle.position.set(0, -0.31, 0.18);
    const wrenchHead = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.06, 0.16), visorMat);
    wrenchHead.position.set(0, -0.31, 0.4);
    rightArmRig.forearm.add(handle, wrenchHead);
  } else if (style.role === 'COMMANDER' || style.role === 'COACH') {
    // Tactical Holo-Tablet / Sports Clipboard on Left Forearm
    const tablet = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.03, 0.24), metalMat);
    tablet.position.set(-0.04, -0.26, 0.08);
    const holoScreen = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.015, 0.18), visorMat);
    holoScreen.position.set(-0.04, -0.24, 0.08);
    leftArmRig.forearm.add(tablet, holoScreen);
  } else if (style.role === 'SHOEMAKER') {
    // Showcase Mini Cyber-Sneaker Display in Hand
    const miniUpper = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.08, 0.22), visorMat);
    miniUpper.position.set(0, -0.31, 0.16);
    rightArmRig.forearm.add(miniUpper);
  } else if (style.role === 'DJ') {
    // Glowing Neon Equalizer Baton
    const baton = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.34, 8), visorMat);
    baton.rotation.x = Math.PI / 2;
    baton.position.set(0, -0.31, 0.16);
    rightArmRig.forearm.add(baton);
  } else if (style.role === 'MEDIC' || style.role === 'BIOENGINEER') {
    // Cryo-Nanite Medical / Bio-Forge Core Wand
    const wandBody = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 0.36, 8), armorMat);
    wandBody.rotation.x = Math.PI / 2;
    wandBody.position.set(0, -0.31, 0.15);
    const wandTip = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.08, 0),
      visorMat
    );
    wandTip.position.set(0, -0.31, 0.36);
    rightArmRig.forearm.add(wandBody, wandTip);
  }

  return {
    group,
    rig: {
      hips,
      torso,
      head,
      leftArm: leftArmRig.arm,
      leftForearm: leftArmRig.forearm,
      rightArm: rightArmRig.arm,
      rightForearm: rightArmRig.forearm,
      leftLeg: leftLegRig.leg,
      leftLowerLeg: leftLegRig.lowerLeg,
      rightLeg: rightLegRig.leg,
      rightLowerLeg: rightLegRig.lowerLeg,
      gunGroup,
    },
  };
}

/**
 * Procedural Engineer Hero Mesh (Articulated Anatomical Rig + Suit Accessories)
 * Scaled & styled dynamically according to active suit, with specialized engineering accessories.
 */
export function createPlayerMesh(suit: SuitInfo, shoe?: ShoeInfo, weaponType: WeaponType = 'BLASTER'): THREE.Group {
  const isSantiago = suit.id === 'civil' || suit.specialAccessory === 'santiago_style';
  const { group, rig } = buildArticulatedHumanoid({
    primaryColor: suit.color,
    secondaryColor: suit.accentColor,
    undersuitColor: 0x0f172a,
    skinColor: 0xf4cfb4,
    glowColor: 0x00f0ff,
    helmetColor: isSantiago ? suit.color : suit.color,
    metalColor: 0x334155,
    shoePrimaryColor: shoe?.primaryColor ?? (isSantiago ? 0xf8fafc : undefined),
    shoeSoleGlowColor: shoe?.soleGlowColor ?? (isSantiago ? 0xe2e8f0 : undefined),
    casualSantiago: isSantiago,
    weaponType,
    role: 'HERO',
  });
  group.name = 'player-engineer';

  // Default ready stance for level rifle (arm+forearm=-1.36 balanced by gunGroup.rx=+1.36)
  rig.rightArm.rotation.x = -0.40;
  rig.rightArm.rotation.z = 0.14;
  rig.rightForearm.rotation.x = -0.96;
  rig.leftArm.rotation.x = -0.62;
  rig.leftArm.rotation.y = 0.48;
  rig.leftArm.rotation.z = -0.26;
  rig.leftForearm.rotation.x = -0.72;
  rig.leftForearm.rotation.y = 0.22;
  if (rig.gunGroup) {
    rig.gunGroup.rotation.x = 1.36;
  }

  // --- SPECIALIZED ACCESSORIES (Mounted inside torso/head so they animate naturally) ---
  if (suit.specialAccessory === 'wings') {
    const wingMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.9, roughness: 0.2 });
    const wings = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.08, 0.34), wingMat);
    wings.position.set(0, 0.52, -0.34);
    rig.torso.add(wings);
  } else if (suit.specialAccessory === 'tesla_antennae') {
    const rodGeo = new THREE.CylinderGeometry(0.025, 0.025, 0.38, 6);
    const rodMat = new THREE.MeshStandardMaterial({ color: 0x93c5fd, emissive: 0x60a5fa, emissiveIntensity: 1.2 });
    const leftRod = new THREE.Mesh(rodGeo, rodMat);
    leftRod.position.set(-0.2, 0.48, -0.02);
    const rightRod = new THREE.Mesh(rodGeo, rodMat);
    rightRod.position.set(0.2, 0.48, -0.02);
    rig.head.add(leftRod, rightRod);
  } else if (suit.specialAccessory === 'drill_shoulder') {
    const drillMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.95, roughness: 0.15 });
    const drill = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.55, 10), drillMat);
    drill.rotation.x = Math.PI / 2;
    drill.position.set(-0.44, 0.65, 0.16);
    rig.torso.add(drill);
  } else if (suit.specialAccessory === 'radar_dish') {
    const dishMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.8 });
    const dish = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.05, 0.1, 12), dishMat);
    dish.rotation.x = -Math.PI / 3;
    dish.position.set(0.24, 0.72, -0.32);
    rig.torso.add(dish);
  } else if (suit.specialAccessory === 'nanite_flasks') {
    const flaskGeo = new THREE.CylinderGeometry(0.065, 0.065, 0.3, 8);
    const flaskMat = new THREE.MeshStandardMaterial({ color: 0x10b981, emissive: 0x34d399, emissiveIntensity: 1.5 });
    const flask1 = new THREE.Mesh(flaskGeo, flaskMat);
    flask1.position.set(-0.28, 0.08, 0.22);
    const flask2 = new THREE.Mesh(flaskGeo, flaskMat);
    flask2.position.set(0.28, 0.08, 0.22);
    rig.hips.add(flask1, flask2);
  } else if (suit.specialAccessory === 'hazard_tubes') {
    const hazMat = new THREE.MeshStandardMaterial({ color: 0x84cc16, emissive: 0x65a30d, emissiveIntensity: 1.2 });
    const can1 = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.4, 8), hazMat);
    can1.position.set(-0.26, 0.42, -0.28);
    const can2 = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.4, 8), hazMat);
    can2.position.set(0.26, 0.42, -0.28);
    rig.torso.add(can1, can2);
  } else if (suit.specialAccessory === 'titan_pauldrons') {
    const pauldronGeo = new THREE.BoxGeometry(0.32, 0.24, 0.42);
    const pauldronMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.95, roughness: 0.2 });
    const leftP = new THREE.Mesh(pauldronGeo, pauldronMat);
    leftP.position.set(-0.46, 0.62, 0);
    const rightP = new THREE.Mesh(pauldronGeo, pauldronMat);
    rightP.position.set(0.46, 0.62, 0);
    rig.torso.add(leftP, rightP);
  } else if (suit.specialAccessory === 'neural_halo') {
    const halo = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.025, 8, 24), new THREE.MeshBasicMaterial({ color: 0x818cf8 }));
    halo.rotation.x = Math.PI / 2;
    halo.position.set(0, 0.56, 0);
    rig.head.add(halo);
  } else if (suit.specialAccessory === 'helmet_light') {
    const lampMat = new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xfacc15, emissiveIntensity: 1.5 });
    const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.085, 0.12, 10), lampMat);
    lamp.rotation.x = Math.PI / 2;
    lamp.position.set(0, 0.34, 0.24);
    rig.head.add(lamp);
  } else if (suit.specialAccessory === 'tool_belt') {
    const pouchMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.5, metalness: 0.7 });
    const p1 = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.2, 0.22), pouchMat);
    p1.position.set(-0.34, 0.04, 0.06);
    const p2 = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.2, 0.22), pouchMat);
    p2.position.set(0.34, 0.04, 0.06);
    rig.hips.add(p1, p2);
  } else if (suit.specialAccessory === 'compass_visor' || suit.specialAccessory === 'clipboard_visor') {
    const scannerMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 1.1 });
    const scanner = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.09, 0.3), scannerMat);
    scanner.position.set(0.26, 0.24, 0.1);
    rig.head.add(scanner);
  } else if (suit.specialAccessory === 'servo_limbs') {
    const servoMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.9, roughness: 0.2 });
    [-0.36, 0.36].forEach((xPos) => {
      const piston = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.42, 8), servoMat);
      piston.position.set(xPos, 0.62, -0.14);
      rig.torso.add(piston);
    });
  } else if (suit.specialAccessory === 'prism_circuits') {
    const prismMat = new THREE.MeshStandardMaterial({ color: 0xe879f9, emissive: 0xc026d3, emissiveIntensity: 1.4 });
    [-0.48, 0.48].forEach((xPos) => {
      const prism = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), prismMat);
      prism.position.set(xPos, 0.68, -0.1);
      rig.torso.add(prism);
    });
  } else if (suit.specialAccessory === 'cyber_shield_crest') {
    const crestMat = new THREE.MeshBasicMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.75 });
    const crest = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.03, 6, 16), crestMat);
    crest.position.set(-0.08, -0.15, 0.12);
    crest.rotation.y = Math.PI / 2;
    rig.leftForearm.add(crest);
  } else if (suit.specialAccessory === 'tokamak_core') {
    const tokMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0ea5e9, emissiveIntensity: 1.6 });
    const tok = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.055, 10, 24), tokMat);
    tok.position.set(0, 0.45, -0.38);
    rig.torso.add(tok);
  } else if (suit.specialAccessory === 'quantum_wings') {
    const bladeMat = new THREE.MeshBasicMaterial({ color: 0x00f0ff, transparent: true, opacity: 0.85 });
    [-1, 1].forEach((s) => {
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.15, 0.05), bladeMat);
      blade.position.set(s * 0.62, 0.56, -0.34);
      blade.rotation.z = s * 0.38;
      rig.torso.add(blade);
    });
  } else if (suit.specialAccessory === 'singularity_aura') {
    const ring1 = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.03, 8, 24), new THREE.MeshBasicMaterial({ color: 0xf43f5e }));
    ring1.position.set(0, 0.48, -0.32);
    const ring2 = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.025, 8, 24), new THREE.MeshBasicMaterial({ color: 0x00f0ff }));
    ring2.rotation.x = Math.PI / 2;
    ring2.position.set(0, 0.58, 0);
    rig.torso.add(ring1);
    rig.head.add(ring2);
  }

  // Grounded contact shadow & rig reference
  const shadow = createContactShadow(0.75, 0.5);
  group.add(shadow);
  group.userData.rig = rig;

  return group;
}

/**
 * Realistic Multi-Part Projectile Mesh Generator
 */
export function createProjectileMesh(weaponType: WeaponType, dir: number): THREE.Group {
  const group = new THREE.Group();

  if (weaponType === 'PISTOL') {
    // Compact Pulse Tracer
    const core = new THREE.Mesh(
      new THREE.SphereGeometry(0.1, 8, 8),
      new THREE.MeshBasicMaterial({ color: 0xffffff })
    );
    group.add(core);

    const sheath = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.04, 0.5, 6),
      new THREE.MeshBasicMaterial({ color: 0x00f0ff, transparent: true, opacity: 0.8 })
    );
    sheath.rotation.z = (-Math.PI / 2) * dir;
    group.add(sheath);
  } else if (weaponType === 'SMG') {
    // High-Velocity Micro-Needle
    const needle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.04, 0.04, 0.45, 6),
      new THREE.MeshBasicMaterial({ color: 0xfbbf24 })
    );
    needle.rotation.z = (-Math.PI / 2) * dir;
    group.add(needle);
  } else if (weaponType === 'BLASTER') {
    // Plasma Kinetic Tracer: Incandescent Core + Glowing Aerodynamic Sheath
    const coreGeo = new THREE.CylinderGeometry(0.06, 0.06, 0.85, 8);
    const coreMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const core = new THREE.Mesh(coreGeo, coreMat);
    core.rotation.z = -Math.PI / 2 * dir;
    group.add(core);

    const sheathGeo = new THREE.CylinderGeometry(0.12, 0.08, 1.15, 8);
    const sheathMat = new THREE.MeshBasicMaterial({
      color: 0x00f0ff,
      transparent: true,
      opacity: 0.75,
    });
    const sheath = new THREE.Mesh(sheathGeo, sheathMat);
    sheath.rotation.z = -Math.PI / 2 * dir;
    group.add(sheath);
  } else if (weaponType === 'SPREAD') {
    // Tungsten Kinetic Slug: Dense metallic sphere with incendiary friction tip
    const coreGeo = new THREE.SphereGeometry(0.16, 8, 8);
    const coreMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      metalness: 0.95,
      roughness: 0.2,
    });
    const core = new THREE.Mesh(coreGeo, coreMat);
    group.add(core);

    const glowGeo = new THREE.SphereGeometry(0.2, 6, 6);
    const glowMat = new THREE.MeshBasicMaterial({
      color: 0xff8800,
      transparent: true,
      opacity: 0.6,
    });
    const glow = new THREE.Mesh(glowGeo, glowMat);
    group.add(glow);
  } else if (weaponType === 'RAIL') {
    // Hyper Railgun Gauss Beam: Hyper-focused laser bar with coaxial electromagnetic induction rings
    const beamGeo = new THREE.BoxGeometry(3.6, 0.14, 0.14);
    const beamMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const beam = new THREE.Mesh(beamGeo, beamMat);
    group.add(beam);

    const outerGlowGeo = new THREE.BoxGeometry(3.8, 0.26, 0.26);
    const outerGlowMat = new THREE.MeshBasicMaterial({
      color: 0xff007f,
      transparent: true,
      opacity: 0.6,
    });
    const outerGlow = new THREE.Mesh(outerGlowGeo, outerGlowMat);
    group.add(outerGlow);

    // Coaxial electromagnetic pulse rings along the beam
    [-1.2, 0, 1.2].forEach((xOffset) => {
      const ringGeo = new THREE.TorusGeometry(0.28, 0.03, 6, 16);
      const ringMat = new THREE.MeshBasicMaterial({ color: 0x00ffff });
      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.rotation.y = Math.PI / 2;
      ring.position.x = xOffset;
      group.add(ring);
    });
  } else if (weaponType === 'ROCKET') {
    // Quantum Mini-Rocket Missile
    const bodyGeo = new THREE.CylinderGeometry(0.12, 0.12, 0.95, 8);
    const bodyMat = new THREE.MeshStandardMaterial({ color: 0xef4444, metalness: 0.8, roughness: 0.2 });
    const body = new THREE.Mesh(bodyGeo, bodyMat);
    body.rotation.z = -Math.PI / 2 * dir;
    group.add(body);

    const tipGeo = new THREE.ConeGeometry(0.13, 0.35, 8);
    const tipMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.9, roughness: 0.1 });
    const tip = new THREE.Mesh(tipGeo, tipMat);
    tip.rotation.z = -Math.PI / 2 * dir;
    tip.position.x = dir * 0.6;
    group.add(tip);

    // Thruster exhaust flame
    const flameGeo = new THREE.ConeGeometry(0.09, 0.45, 8);
    const flameMat = new THREE.MeshBasicMaterial({ color: 0xffea00 });
    const flame = new THREE.Mesh(flameGeo, flameMat);
    flame.rotation.z = Math.PI / 2 * dir;
    flame.position.x = -dir * 0.65;
    group.add(flame);
  } else if (weaponType === 'TESLA_BEAM') {
    // Tesla High-Frequency Arc Lightning
    const arcGeo = new THREE.CylinderGeometry(0.08, 0.14, 1.4, 6);
    const arcMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
    const arc = new THREE.Mesh(arcGeo, arcMat);
    arc.rotation.z = -Math.PI / 2 * dir;
    group.add(arc);

    const auraGeo = new THREE.CylinderGeometry(0.18, 0.22, 1.6, 6);
    const auraMat = new THREE.MeshBasicMaterial({ color: 0x0284c7, transparent: true, opacity: 0.5 });
    const aura = new THREE.Mesh(auraGeo, auraMat);
    aura.rotation.z = -Math.PI / 2 * dir;
    group.add(aura);
  } else if (weaponType === 'PLASMA_CANNON') {
    // Dual Heavy Thermal Plasma Orbs
    [-0.15, 0.15].forEach((yOff) => {
      const orb = new THREE.Mesh(
        new THREE.SphereGeometry(0.24, 8, 8),
        new THREE.MeshBasicMaterial({ color: 0x06b6d4 })
      );
      orb.position.y = yOff;
      group.add(orb);

      const corona = new THREE.Mesh(
        new THREE.SphereGeometry(0.32, 6, 6),
        new THREE.MeshBasicMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.6 })
      );
      corona.position.y = yOff;
      group.add(corona);
    });
  } else if (weaponType === 'ANTIMATTER') {
    // Quantum Singularity Sphere with Accretion Disks
    const coreGeo = new THREE.SphereGeometry(0.32, 12, 12);
    const coreMat = new THREE.MeshBasicMaterial({ color: 0x180026 });
    const core = new THREE.Mesh(coreGeo, coreMat);
    group.add(core);

    const haloGeo = new THREE.SphereGeometry(0.48, 8, 8);
    const haloMat = new THREE.MeshBasicMaterial({ color: 0xa855f7, transparent: true, opacity: 0.65 });
    const halo = new THREE.Mesh(haloGeo, haloMat);
    group.add(halo);

    const diskGeo = new THREE.TorusGeometry(0.58, 0.04, 6, 16);
    const diskMat = new THREE.MeshBasicMaterial({ color: 0xf472b6 });
    const disk = new THREE.Mesh(diskGeo, diskMat);
    disk.rotation.x = Math.PI / 3;
    group.add(disk);
  } else if (weaponType === 'GAMMA_RAY') {
    // Blinding Emerald Continuous Gamma Ray
    const ray = new THREE.Mesh(
      new THREE.CylinderGeometry(0.12, 0.12, 4.0, 8),
      new THREE.MeshBasicMaterial({ color: 0x4ade80 })
    );
    ray.rotation.z = (-Math.PI / 2) * dir;
    group.add(ray);

    const corona = new THREE.Mesh(
      new THREE.CylinderGeometry(0.25, 0.25, 4.2, 8),
      new THREE.MeshBasicMaterial({ color: 0x10b981, transparent: true, opacity: 0.55 })
    );
    corona.rotation.z = (-Math.PI / 2) * dir;
    group.add(corona);
  } else if (weaponType === 'CASINO_JACKPOT') {
    // Spinning Golden Lucky Chip Discs
    const chip = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.24, 0.07, 16),
      new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xd97706, emissiveIntensity: 0.85, metalness: 0.9, roughness: 0.15 })
    );
    chip.rotation.x = Math.PI / 2;
    const rim = new THREE.Mesh(
      new THREE.TorusGeometry(0.26, 0.035, 6, 16),
      new THREE.MeshBasicMaterial({ color: 0xfef08a })
    );
    group.add(chip, rim);
  } else if (weaponType === 'CASINO_ROYAL_FLUSH') {
    // Crimson/Emerald Razor Card & Diamond Shards
    const shard = new THREE.Mesh(
      new THREE.BoxGeometry(0.55, 0.06, 0.34),
      new THREE.MeshBasicMaterial({ color: 0xf43f5e })
    );
    const core = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.16, 0),
      new THREE.MeshBasicMaterial({ color: 0xfde047 })
    );
    group.add(shard, core);
  } else if (weaponType === 'CASINO_MIDAS_OMEGA') {
    // Imperial Golden Roulette Nova Beam
    const ray = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.16, 2.8, 10),
      new THREE.MeshBasicMaterial({ color: 0xfacc15 })
    );
    ray.rotation.z = (-Math.PI / 2) * dir;
    const crownRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.42, 0.045, 8, 20),
      new THREE.MeshBasicMaterial({ color: 0xfb7185 })
    );
    crownRing.rotation.y = Math.PI / 2;
    group.add(ray, crownRing);
  } else if (weaponType === 'CHAIN_VOLT') {
    const core = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.18, 0),
      new THREE.MeshBasicMaterial({ color: 0x22d3ee })
    );
    const arc = new THREE.Mesh(
      new THREE.TorusGeometry(0.28, 0.04, 6, 12),
      new THREE.MeshBasicMaterial({ color: 0xe0f2fe })
    );
    group.add(core, arc);
  } else if (weaponType === 'CRYO_SHARD') {
    const shard = new THREE.Mesh(
      new THREE.ConeGeometry(0.14, 0.72, 6),
      new THREE.MeshStandardMaterial({ color: 0x7dd3fc, emissive: 0x38bdf8, emissiveIntensity: 0.9, metalness: 0.3, roughness: 0.1 })
    );
    shard.rotation.z = (-Math.PI / 2) * dir;
    group.add(shard);
  } else if (weaponType === 'GRAV_PULSE') {
    const voidOrb = new THREE.Mesh(
      new THREE.SphereGeometry(0.26, 12, 12),
      new THREE.MeshBasicMaterial({ color: 0x8b5cf6 })
    );
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.42, 0.04, 6, 18),
      new THREE.MeshBasicMaterial({ color: 0xddd6fe })
    );
    ring.rotation.x = Math.PI / 3;
    group.add(voidOrb, ring);
  } else if (weaponType === 'SOLAR_FLARE') {
    const sunOrb = new THREE.Mesh(
      new THREE.SphereGeometry(0.24, 12, 12),
      new THREE.MeshBasicMaterial({ color: 0xf97316 })
    );
    const flare = new THREE.Mesh(
      new THREE.SphereGeometry(0.13, 8, 8),
      new THREE.MeshBasicMaterial({ color: 0xfef08a })
    );
    group.add(sunOrb, flare);
  } else {
    // QUANTUM DEVASTATOR: Hyper-Prismatic Singularity
    const devCore = new THREE.Mesh(
      new THREE.SphereGeometry(0.42, 16, 16),
      new THREE.MeshBasicMaterial({ color: 0xffffff })
    );
    group.add(devCore);

    [Math.PI / 4, Math.PI / 2, (3 * Math.PI) / 4].forEach((rot, idx) => {
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(0.65 + idx * 0.12, 0.04, 8, 24),
        new THREE.MeshBasicMaterial({ color: idx === 0 ? 0xff007f : idx === 1 ? 0x00f0ff : 0xfacc15 })
      );
      ring.rotation.x = rot;
      ring.rotation.y = rot * 0.7;
      group.add(ring);
    });
  }

  return group;
}

/**
 * Realistic Ejected Brass Shell Casing
 */
export function createShellCasingMesh(weaponType: WeaponType): THREE.Mesh {
  const isShotgun = weaponType === 'SPREAD';
  const radius = isShotgun ? 0.06 : 0.04;
  const height = isShotgun ? 0.22 : 0.16;
  const geo = new THREE.CylinderGeometry(radius, radius, height, 8);
  const mat = new THREE.MeshStandardMaterial({
    color: isShotgun ? 0xb91c1c : 0xd97706, // Red plastic hull for shotgun, polished brass for rifle
    metalness: isShotgun ? 0.4 : 0.95,
    roughness: isShotgun ? 0.5 : 0.15,
  });
  const mesh = new THREE.Mesh(geo, mat);
  return mesh;
}

/**
 * Tiered Engineering Currency Meshes:
 * - 'BIT': Quantum Data Bit (5 Créditos)
 * - 'GEAR': Innovation Gear (25 Créditos)
 * - 'CORE': Prismatic Fusion Core (60-120 Créditos)
 */
export function createCoinMesh(type: CoinType = 'BIT'): THREE.Group {
  const group = new THREE.Group();

  if (type === 'BIT') {
    // Cyan Micro-Bit: Double pyramid octahedron with spinning data ring
    const octGeo = new THREE.OctahedronGeometry(0.3, 0);
    const octMat = new THREE.MeshStandardMaterial({
      color: 0x00f0ff,
      emissive: 0x00a3cc,
      emissiveIntensity: 0.8,
      metalness: 0.9,
      roughness: 0.1,
    });
    const crystal = new THREE.Mesh(octGeo, octMat);
    group.add(crystal);

    const ringGeo = new THREE.TorusGeometry(0.42, 0.02, 6, 16);
    const ringMat = new THREE.MeshBasicMaterial({ color: 0x00f0ff });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = Math.PI / 2;
    group.add(ring);
  } else if (type === 'GEAR') {
    // Mechanical 8-toothed Golden Gear
    const hubGeo = new THREE.CylinderGeometry(0.36, 0.36, 0.1, 16);
    const gearMat = new THREE.MeshStandardMaterial({
      color: 0xffd700,
      emissive: 0x996515,
      emissiveIntensity: 0.4,
      metalness: 0.95,
      roughness: 0.2,
    });
    const hub = new THREE.Mesh(hubGeo, gearMat);
    hub.rotation.x = Math.PI / 2;
    group.add(hub);

    // 8 Gear Teeth
    const toothGeo = new THREE.BoxGeometry(0.12, 0.15, 0.1);
    for (let i = 0; i < 8; i++) {
      const angle = (i / 8) * Math.PI * 2;
      const tooth = new THREE.Mesh(toothGeo, gearMat);
      tooth.position.set(Math.cos(angle) * 0.42, Math.sin(angle) * 0.42, 0);
      tooth.rotation.z = angle;
      group.add(tooth);
    }

    // Hexagonal axle center
    const hexGeo = new THREE.CylinderGeometry(0.12, 0.12, 0.12, 6);
    const hexMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.7 });
    const hex = new THREE.Mesh(hexGeo, hexMat);
    hex.rotation.x = Math.PI / 2;
    group.add(hex);
  } else {
    // Prismatic Fusion Core: Floating glowing icosahedron with dual gimbal rings
    const coreGeo = new THREE.IcosahedronGeometry(0.32, 0);
    const coreMat = new THREE.MeshStandardMaterial({
      color: 0xec4899,
      emissive: 0xff007f,
      emissiveIntensity: 1.2,
      metalness: 0.8,
      roughness: 0.1,
    });
    const core = new THREE.Mesh(coreGeo, coreMat);
    group.add(core);

    const ring1Geo = new THREE.TorusGeometry(0.48, 0.03, 8, 20);
    const ringMat = new THREE.MeshStandardMaterial({ color: 0xa855f7, emissive: 0xa855f7, emissiveIntensity: 0.6 });
    const ring1 = new THREE.Mesh(ring1Geo, ringMat);
    group.add(ring1);

    const ring2 = new THREE.Mesh(ring1Geo, ringMat);
    ring2.rotation.x = Math.PI / 2;
    group.add(ring2);
  }

  return group;
}

/**
 * /**
 * Cyber Stalker Skull-Mech (Multi-part articulated enemy with snapping jaw, shoulder cannons & thruster pack)
 */
export function createCyberSkullMesh(): THREE.Group {
  const group = new THREE.Group();
  group.name = 'cyber-skull';

  const armorMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.34,
    metalness: 0.86,
  });
  const darkFrameMat = new THREE.MeshStandardMaterial({
    color: 0x0b1120,
    roughness: 0.55,
    metalness: 0.72,
  });
  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    roughness: 0.2,
    metalness: 0.95,
  });
  const opticMat = new THREE.MeshStandardMaterial({
    color: 0x00ffff,
    emissive: 0x00f0ff,
    emissiveIntensity: 1.7,
    roughness: 0.1,
  });
  const crimsonMat = new THREE.MeshStandardMaterial({
    color: 0xff0055,
    emissive: 0xff0055,
    emissiveIntensity: 1.4,
    roughness: 0.15,
  });

  // Central hover spine & pelvic stabilizer
  const spine = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 0.55, 8), darkFrameMat);
  spine.position.set(0, 0.36, -0.06);
  group.add(spine);

  for (let v = 0; v < 3; v++) {
    const vert = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.1, 0.28), chromeMat);
    vert.position.set(0, 0.22 + v * 0.16, -0.14);
    group.add(vert);
  }

  // Sculpted Armored Cranium Dome + Brow Ridge
  const cranium = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.76, 0.92), armorMat);
  cranium.position.set(0, 1.02, 0);
  group.add(cranium);

  const crownCap = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.52, 0.24, 6), armorMat);
  crownCap.position.set(0, 1.48, -0.02);
  crownCap.rotation.y = Math.PI / 6;
  group.add(crownCap);

  const browRidge = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.18, 0.32), chromeMat);
  browRidge.position.set(0, 1.24, 0.38);
  browRidge.rotation.x = 0.18;
  group.add(browRidge);

  // Cheekbone Armor Plates
  [-0.46, 0.46].forEach((cx) => {
    const cheek = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.38, 0.56), darkFrameMat);
    cheek.position.set(cx, 0.9, 0.12);
    group.add(cheek);
  });

  // Deep Orbital Recess + Dual Piercing Optics + Laser Targeting Monocle
  const recess = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.26, 0.12), darkFrameMat);
  recess.position.set(0, 1.06, 0.44);
  group.add(recess);

  const leftEye = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.15, 0.12), opticMat);
  leftEye.position.set(-0.22, 1.06, 0.48);
  const rightEye = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.15, 0.12), opticMat);
  rightEye.position.set(0.22, 1.06, 0.48);
  const monocle = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.16, 10), crimsonMat);
  monocle.rotation.x = Math.PI / 2;
  monocle.position.set(0.22, 1.06, 0.52);
  group.add(leftEye, rightEye, monocle);

  // Articulated Lower Mandible Jaw with Chrome Fangs
  const jawGroup = new THREE.Group();
  jawGroup.position.set(0, 0.72, 0.14);
  const mandible = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.24, 0.62), darkFrameMat);
  mandible.position.set(0, -0.1, 0.08);
  jawGroup.add(mandible);

  [-0.22, -0.07, 0.07, 0.22].forEach((fx, idx) => {
    const fang = new THREE.Mesh(
      new THREE.ConeGeometry(0.045, idx === 0 || idx === 3 ? 0.18 : 0.12, 5),
      chromeMat
    );
    fang.position.set(fx, 0.06, 0.34);
    jawGroup.add(fang);
  });
  group.add(jawGroup);

  // Twin Shoulder Blaster Pods + Swept Horn Fins
  [-0.64, 0.64].forEach((sx, idx) => {
    const dir = idx === 0 ? -1 : 1;
    const pod = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.28, 0.54), armorMat);
    pod.position.set(sx, 0.76, 0.04);
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.42, 8), crimsonMat);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(sx, 0.76, 0.36);
    group.add(pod, barrel);

    const horn = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.62, 6), crimsonMat);
    horn.rotation.z = -dir * 0.55;
    horn.rotation.x = -0.35;
    horn.position.set(sx * 0.85, 1.56, -0.18);
    group.add(horn);
  });

  // Twin Rear Plasma Thruster Nozzles
  const thrusters: THREE.Object3D[] = [];
  [-0.24, 0.24].forEach((tx) => {
    const pack = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 0.38, 8), darkFrameMat);
    pack.rotation.x = 0.28;
    pack.position.set(tx, 0.92, -0.52);
    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.32, 6), opticMat);
    flame.rotation.x = Math.PI + 0.28;
    flame.position.set(tx, 0.74, -0.62);
    group.add(pack, flame);
    thrusters.push(flame);
  });

  group.add(createContactShadow(0.78, 0.42));
  group.userData.jaw = jawGroup;
  group.userData.thrusters = thrusters;
  return group;
}

/**
 * Ally 3D Companion Combat Drone (Pet) with spinning twin rotors, visor core, under-turret & halo
 */
export function createCompanionDroneMesh(skin: CompanionDroneInfo): THREE.Group {
  const group = new THREE.Group();
  group.name = `companion-drone-${skin.id}`;

  const bodyMat = new THREE.MeshStandardMaterial({
    color: skin.bodyColor,
    roughness: 0.24,
    metalness: 0.88,
  });
  const glowMat = new THREE.MeshStandardMaterial({
    color: skin.glowColor,
    emissive: skin.glowColor,
    emissiveIntensity: 1.55,
    roughness: 0.14,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.3,
    metalness: 0.85,
  });

  // Sculpted Core Pod
  const pod = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 1), bodyMat);
  pod.scale.set(1.15, 0.85, 1.3);
  const canopy = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.12, 0.44), trimMat);
  canopy.position.set(0, 0.22, -0.04);
  const visor = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 10), glowMat);
  visor.position.set(0, 0.02, 0.34);

  // Under-slung Mini Plasma Turret
  const turret = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.075, 0.34, 8), glowMat);
  turret.rotation.x = Math.PI / 2;
  turret.position.set(0, -0.22, 0.18);

  // Orbital Energy Halo
  const halo = new THREE.Mesh(
    new THREE.TorusGeometry(0.46, 0.024, 6, 24),
    new THREE.MeshBasicMaterial({ color: skin.glowColor, transparent: true, opacity: 0.85 })
  );
  halo.rotation.x = Math.PI / 2;
  halo.position.y = 0.06;

  const rotors: THREE.Object3D[] = [];
  [-0.44, 0.44].forEach((wx) => {
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.05, 0.16), bodyMat);
    fin.position.set(wx * 0.55, 0.06, 0);
    const guard = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.028, 6, 16), glowMat);
    guard.rotation.x = Math.PI / 2;
    guard.position.set(wx, 0.08, 0);
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.018, 0.05), trimMat);
    blade.position.set(wx, 0.09, 0);
    group.add(fin, guard, blade);
    rotors.push(blade);
  });

  group.add(pod, canopy, visor, turret, halo);
  group.userData.rotors = rotors;
  group.userData.spinParts = [{ obj: halo, axis: 'z', speed: 2.2 }];
  return group;
}

/**
 * Cached 3D Floating Damage Number Sprite (normal cyan/white or gold Critical Strike)
 */
export function createDamageNumberSprite(
  text: string,
  isCrit: boolean,
  cacheMap: Map<string, THREE.CanvasTexture>,
  maxAnisotropy = 2
): THREE.Sprite {
  const key = `${isCrit ? 'CRIT' : 'NORM'}:${text}`;
  let tex = cacheMap.get(key);
  if (!tex) {
    if (cacheMap.size > 90) {
      const oldestKey = cacheMap.keys().next().value;
      if (oldestKey) {
        cacheMap.get(oldestKey)?.dispose();
        cacheMap.delete(oldestKey);
      }
    }
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 96;
    const ctx = canvas.getContext('2d')!;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    if (isCrit) {
      ctx.font = '900 42px "Chakra Petch", "Segoe UI", sans-serif';
      ctx.lineWidth = 7;
      ctx.strokeStyle = 'rgba(24, 10, 0, 0.92)';
      ctx.strokeText(text, 128, 52);
      ctx.shadowColor = '#facc15';
      ctx.shadowBlur = 14;
      ctx.fillStyle = '#fde047';
      ctx.fillText(text, 128, 52);
    } else {
      ctx.font = '900 34px "Chakra Petch", "Segoe UI", sans-serif';
      ctx.lineWidth = 6;
      ctx.strokeStyle = 'rgba(2, 10, 22, 0.9)';
      ctx.strokeText(text, 128, 48);
      ctx.fillStyle = '#e0f2fe';
      ctx.fillText(text, 128, 48);
    }

    tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = Math.max(1, maxAnisotropy);
    cacheMap.set(key, tex);
  }

  const mat = new THREE.SpriteMaterial({
    map: tex,
    transparent: true,
    depthWrite: false,
    depthTest: false,
  });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(isCrit ? 2.5 : 1.7, isCrit ? 0.95 : 0.65, 1);
  return sprite;
}

/**
 * Hunter-Killer VTOL Cyber Gunship Drone (Ducted spinning rotors, gimbal eye, twin repeaters)
 */
export function createCyberDroneMesh(): THREE.Group {
  const group = new THREE.Group();
  group.name = 'cyber-drone';

  const hullMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.28,
    metalness: 0.88,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: 0x475569,
    roughness: 0.35,
    metalness: 0.82,
  });
  const lensMat = new THREE.MeshStandardMaterial({
    color: 0xff0055,
    emissive: 0xff0055,
    emissiveIntensity: 1.6,
    roughness: 0.1,
  });
  const cyanMat = new THREE.MeshStandardMaterial({
    color: 0x06b6d4,
    emissive: 0x00f0ff,
    emissiveIntensity: 1.25,
    roughness: 0.15,
  });

  // Faceted Stealth Central Fuselage
  const coreBody = new THREE.Mesh(new THREE.OctahedronGeometry(0.58, 1), hullMat);
  coreBody.scale.set(1.15, 0.72, 1.35);
  coreBody.position.y = 0.88;
  group.add(coreBody);

  const upperCanopy = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.18, 0.88), trimMat);
  upperCanopy.position.set(0, 1.24, -0.05);
  group.add(upperCanopy);

  // Dorsal Swept Stabilizer Fin
  const dorsalFin = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.44, 0.56), trimMat);
  dorsalFin.position.set(0, 1.44, -0.26);
  dorsalFin.rotation.x = -0.35;
  group.add(dorsalFin);

  // Armored Front Gimbal Sensor Eye & Iris Ring
  const eyeHousing = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.26, 0.22, 12), trimMat);
  eyeHousing.rotation.x = Math.PI / 2;
  eyeHousing.position.set(0, 0.88, 0.66);
  const eyeLens = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 10), lensMat);
  eyeLens.position.set(0, 0.88, 0.76);
  const eyeRing = new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.03, 6, 18), cyanMat);
  eyeRing.position.set(0, 0.88, 0.74);
  group.add(eyeHousing, eyeLens, eyeRing);

  // Twin Side Ducted VTOL Rotor Pods with Spinning Blades
  const rotors: THREE.Object3D[] = [];
  [-0.98, 0.98].forEach((rx) => {
    const strut = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.1, 0.22), trimMat);
    strut.position.set(rx * 0.58, 0.92, 0);
    group.add(strut);

    const shroud = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.08, 8, 20), hullMat);
    shroud.rotation.x = Math.PI / 2;
    shroud.position.set(rx, 0.92, 0);
    group.add(shroud);

    const glowRim = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.025, 6, 20), cyanMat);
    glowRim.rotation.x = Math.PI / 2;
    glowRim.position.set(rx, 0.92, 0);
    group.add(glowRim);

    const rotorHub = new THREE.Group();
    rotorHub.position.set(rx, 0.93, 0);
    const blade1 = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.02, 0.09), trimMat);
    const blade2 = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.02, 0.72), trimMat);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.12, 8), cyanMat);
    rotorHub.add(blade1, blade2, cap);
    group.add(rotorHub);
    rotors.push(rotorHub);
  });

  // Under-slung Twin Rotary Plasma Cannons + Rear Ion Thrusters
  [-0.26, 0.26].forEach((cx) => {
    const gun = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.075, 0.62, 8), trimMat);
    gun.rotation.x = Math.PI / 2;
    gun.position.set(cx, 0.48, 0.34);
    const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.1, 8), lensMat);
    tip.rotation.x = Math.PI / 2;
    tip.position.set(cx, 0.48, 0.66);
    group.add(gun, tip);

    const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.07, 0.26, 8), cyanMat);
    exhaust.rotation.x = Math.PI / 2;
    exhaust.position.set(cx, 0.88, -0.74);
    group.add(exhaust);
  });

  group.add(createContactShadow(0.88, 0.36));
  group.userData.rotors = rotors;
  return group;
}

/**
 * 8 Completely Unique 3D Boss & Mini-Boss Architectures
 * Every bossKey creates a bespoke silhouette, chassis, weapons & animated spinParts.
 */
export function createBossMesh(bossType = 'BOSS_DEFAULT', scale = 1.0): THREE.Group {
  const group = new THREE.Group();
  group.name = `boss-${bossType.toLowerCase()}`;

  const spinParts: Array<{ obj: THREE.Object3D; axis: 'x' | 'y' | 'z'; speed: number }> = [];
  const floatParts: Array<{ obj: THREE.Object3D; baseY: number; amp: number; speed: number; phase: number }> = [];

  const gunSteelMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.38,
    metalness: 0.9,
  });
  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    roughness: 0.22,
    metalness: 0.95,
  });

  const makeArmor = (color: number, roughness = 0.32, metalness = 0.85) =>
    new THREE.MeshStandardMaterial({ color, roughness, metalness });
  const makeGlow = (color: number, intensity = 1.65) =>
    new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: intensity, roughness: 0.12 });

  if (bossType === 'MINIBOSS_DRILL' || bossType === 'BOSS_MK1') {
    // 1. SECTOR 5 MINI-BOSS: Tracked Armored Siege Bulldozer with Dual Spinning Tungsten Drills
    const bronzeMat = makeArmor(0x7c2d12, 0.38, 0.82);
    const hazardMat = makeArmor(0xfacc15, 0.28, 0.78);
    const furnaceMat = makeGlow(0xff5500, 1.9);

    // Twin Heavy Tank Tread Pods
    [-1.45, 1.45].forEach((tx) => {
      const treadHull = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.95, 2.7), gunSteelMat);
      treadHull.position.set(tx, 0.48, 0);
      const fender = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.22, 2.85), hazardMat);
      fender.position.set(tx, 1.0, 0);
      group.add(treadHull, fender);

      [-0.85, 0, 0.85].forEach((wz) => {
        const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.98, 12), chromeMat);
        wheel.rotation.z = Math.PI / 2;
        wheel.position.set(tx, 0.34, wz);
        group.add(wheel);
      });
    });

    // Squat Sloped Bulldozer Hull + Blazing Furnace Core
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.8, 2.1), bronzeMat);
    chassis.position.set(0, 1.6, -0.1);
    const prowBlade = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.8, 0.45), hazardMat);
    prowBlade.position.set(0, 1.05, 1.05);
    prowBlade.rotation.x = -0.35;
    const furnace = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.56, 0.35, 12), furnaceMat);
    furnace.rotation.x = Math.PI / 2;
    furnace.position.set(0, 1.85, 0.92);
    group.add(chassis, prowBlade, furnace);

    // Armored Roll-Cage Turret Dome & Slit Visor
    const dome = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.95, 0.9, 8), bronzeMat);
    dome.position.set(0, 2.95, 0);
    const visor = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.2, 0.28), furnaceMat);
    visor.position.set(0, 2.95, 0.78);
    group.add(dome, visor);

    // Twin Giant Spinning Helical Siege Drills
    [-1.75, 1.75].forEach((dx, idx) => {
      const armMount = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.7, 1.1), gunSteelMat);
      armMount.position.set(dx, 1.95, 0.35);
      group.add(armMount);

      const drillGroup = new THREE.Group();
      drillGroup.position.set(dx, 1.95, 1.15);
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.54, 1.75, 10), chromeMat);
      cone.rotation.x = Math.PI / 2;
      cone.position.z = 0.65;
      const spiralRing1 = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.07, 6, 14), hazardMat);
      spiralRing1.position.z = 0.2;
      const spiralRing2 = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.06, 6, 14), furnaceMat);
      spiralRing2.position.z = 0.7;
      drillGroup.add(cone, spiralRing1, spiralRing2);
      group.add(drillGroup);
      spinParts.push({ obj: drillGroup, axis: 'z', speed: idx === 0 ? 7.5 : -7.5 });
    });

    // Twin Roaring Rear Exhaust Stacks
    [-0.75, 0.75].forEach((sx) => {
      const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 1.2, 8), gunSteelMat);
      stack.position.set(sx, 3.15, -0.88);
      const tipGlow = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.12, 8), furnaceMat);
      tipGlow.position.set(sx, 3.78, -0.88);
      group.add(stack, tipGlow);
    });
  } else if (bossType === 'BOSS_DATA') {
    // 2. SECTOR 10 BOSS: Floating Cyber-Seraph Mainframe Monolith (No Legs, Holo Blade Wings & Gyro Rings)
    const obsidianMat = makeArmor(0x0b1120, 0.24, 0.92);
    const cyanGlow = makeGlow(0x00f0ff, 1.85);
    const magentaGlow = makeGlow(0xff007f, 1.4);

    // Floating Hover Core Disc (bottom-anchored slightly above floor)
    const vortexDisc = new THREE.Mesh(new THREE.TorusGeometry(1.45, 0.08, 8, 28), cyanGlow);
    vortexDisc.rotation.x = Math.PI / 2;
    vortexDisc.position.y = 0.45;
    group.add(vortexDisc);
    spinParts.push({ obj: vortexDisc, axis: 'z', speed: 2.8 });

    // Tall Faceted Mainframe Obelisk Torso
    const corePylon = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.52, 2.9, 6), obsidianMat);
    corePylon.position.set(0, 2.25, 0);
    group.add(corePylon);

    const cpuCrystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.62, 0), cyanGlow);
    cpuCrystal.position.set(0, 2.35, 0.62);
    group.add(cpuCrystal);
    spinParts.push({ obj: cpuCrystal, axis: 'y', speed: 3.4 });

    // Dual Tilted Counter-Rotating Telemetry Gyro Rings
    const gyro1 = new THREE.Mesh(new THREE.TorusGeometry(1.75, 0.06, 8, 32), cyanGlow);
    gyro1.position.set(0, 2.35, 0);
    gyro1.rotation.x = 0.55;
    const gyro2 = new THREE.Mesh(new THREE.TorusGeometry(2.05, 0.05, 8, 32), magentaGlow);
    gyro2.position.set(0, 2.35, 0);
    gyro2.rotation.y = 0.65;
    group.add(gyro1, gyro2);
    spinParts.push({ obj: gyro1, axis: 'y', speed: 1.9 }, { obj: gyro2, axis: 'x', speed: -1.6 });

    // 6 Fanned Holographic Server Blade Wings
    const wingBladeMat = new THREE.MeshBasicMaterial({ color: 0x06b6d4, transparent: true, opacity: 0.78 });
    [-1, 1].forEach((side) => {
      for (let w = 0; w < 3; w++) {
        const wing = new THREE.Mesh(new THREE.BoxGeometry(2.2 - w * 0.35, 0.24, 0.1), wingBladeMat);
        wing.position.set(side * (1.85 + w * 0.22), 3.4 - w * 0.55, -0.45);
        wing.rotation.z = side * (0.42 - w * 0.14);
        group.add(wing);

        const tip = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.26, 0.14), magentaGlow);
        tip.position.set(side * (2.85 - w * 0.08), 3.85 - w * 0.65, -0.45);
        tip.rotation.z = side * (0.42 - w * 0.14);
        group.add(tip);
      }
    });

    // Pyramid Seraph Sensor Head with Tri-Ocular Nodes
    const headCone = new THREE.Mesh(new THREE.ConeGeometry(0.78, 1.15, 4), obsidianMat);
    headCone.position.set(0, 4.35, 0.1);
    headCone.rotation.y = Math.PI / 4;
    group.add(headCone);

    [-0.3, 0, 0.3].forEach((ox, idx) => {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 8), idx === 1 ? magentaGlow : cyanGlow);
      eye.position.set(ox, 4.18 + (idx === 1 ? 0.24 : 0), 0.56);
      group.add(eye);
    });
  } else if (bossType === 'MINIBOSS_TESLA') {
    // 3. SECTOR 15 MINI-BOSS: High-Voltage Capacitor Walker with Reverse-Jointed Legs & Twin Tesla Coils
    const cobaltMat = makeArmor(0x1e3a8a, 0.28, 0.88);
    const copperMat = makeArmor(0xd97706, 0.22, 0.92);
    const arcGlow = makeGlow(0x38bdf8, 2.0);

    // Reverse-Jointed Cyber Legs
    [-1.05, 1.05].forEach((lx) => {
      const foot = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.22, 1.1), gunSteelMat);
      foot.position.set(lx, 0.11, 0.15);
      const shin = new THREE.Mesh(new THREE.BoxGeometry(0.36, 1.1, 0.38), cobaltMat);
      shin.position.set(lx, 0.72, -0.15);
      shin.rotation.x = 0.28;
      const thigh = new THREE.Mesh(new THREE.BoxGeometry(0.46, 1.0, 0.46), gunSteelMat);
      thigh.position.set(lx, 1.52, 0.08);
      thigh.rotation.x = -0.3;
      group.add(foot, shin, thigh);
    });

    // Open Ribcage Arc-Reactor Torso
    const pelvis = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.45, 1.1), gunSteelMat);
    pelvis.position.set(0, 1.95, 0);
    const chestCage = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.75, 1.65, 6), cobaltMat);
    chestCage.position.set(0, 2.95, 0);
    const plasmaColumn = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 1.5, 12), arcGlow);
    plasmaColumn.position.set(0, 2.95, 0.42);
    group.add(pelvis, chestCage, plasmaColumn);

    // Twin Giant Shoulder Tesla Coil Towers with Rotating Discharge Rings
    [-1.55, 1.55].forEach((tx, idx) => {
      const insulatorBase = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.54, 0.8, 10), copperMat);
      insulatorBase.position.set(tx, 3.65, -0.15);
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.18, 1.45, 8), chromeMat);
      rod.position.set(tx, 4.55, -0.15);
      const sphere = new THREE.Mesh(new THREE.SphereGeometry(0.36, 14, 14), arcGlow);
      sphere.position.set(tx, 5.32, -0.15);
      group.add(insulatorBase, rod, sphere);

      const sparkRing = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.045, 6, 20), arcGlow);
      sparkRing.position.set(tx, 5.32, -0.15);
      group.add(sparkRing);
      spinParts.push({ obj: sparkRing, axis: 'y', speed: idx === 0 ? 4.5 : -4.5 });
      spinParts.push({ obj: sparkRing, axis: 'x', speed: 2.2 });

      // Underslung Electromagnetic Rail Lance
      const lance = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.16, 2.2, 8), gunSteelMat);
      lance.rotation.x = Math.PI / 2;
      lance.position.set(tx, 2.75, 0.85);
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.45, 8), arcGlow);
      tip.rotation.x = Math.PI / 2;
      tip.position.set(tx, 2.75, 2.05);
      group.add(lance, tip);
    });

    // Lightning-Rod Crested Helm
    const helm = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.56, 0.85, 6), cobaltMat);
    helm.position.set(0, 4.15, 0.12);
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.18, 0.25), arcGlow);
    visor.position.set(0, 4.12, 0.54);
    const crest = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.75, 6), arcGlow);
    crest.position.set(0, 4.88, 0.12);
    group.add(helm, visor, crest);
  } else if (bossType === 'BOSS_CRONOS_EXCAVATOR') {
    // 4. SECTOR 20 BOSS: Quadruped Hex-Crawler Heavy Juggernaut with Front Buzzsaw & Hydraulic Claws
    const steelMat = makeArmor(0x334155, 0.42, 0.85);
    const orangeMat = makeArmor(0xf97316, 0.3, 0.75);
    const crimsonGlow = makeGlow(0xf43f5e, 1.85);

    // Four Articulated Outrigger Spider-Excavator Legs
    [
      [-1.7, 1.25],
      [1.7, 1.25],
      [-1.7, -1.25],
      [1.7, -1.25],
    ].forEach(([lx, lz]) => {
      const upperLeg = new THREE.Mesh(new THREE.BoxGeometry(0.44, 1.15, 0.44), orangeMat);
      upperLeg.position.set(lx * 0.78, 1.18, lz * 0.78);
      upperLeg.rotation.z = lx < 0 ? 0.48 : -0.48;
      const lowerLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, 1.2, 8), gunSteelMat);
      lowerLeg.position.set(lx, 0.6, lz);
      const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.44, 0.2, 8), steelMat);
      foot.position.set(lx, 0.1, lz);
      group.add(upperLeg, lowerLeg, foot);
    });

    // Wide Armored Siege Chassis & Dome Bridge
    const hull = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 1.95, 1.45, 8), steelMat);
    hull.position.set(0, 2.05, 0);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(1.1, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2), orangeMat);
    dome.position.set(0, 2.75, 0);
    const bridgeVisor = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.26, 0.4), crimsonGlow);
    bridgeVisor.position.set(0, 3.05, 0.96);
    group.add(hull, dome, bridgeVisor);

    // Front Giant Vertical Spinning Buzzsaw Crusher Wheel
    const sawHub = new THREE.Group();
    sawHub.position.set(0, 1.75, 1.65);
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.05, 0.2, 16), chromeMat);
    disc.rotation.z = Math.PI / 2;
    const sawCore = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.28, 10), crimsonGlow);
    sawCore.rotation.z = Math.PI / 2;
    sawHub.add(disc, sawCore);
    for (let t = 0; t < 8; t++) {
      const ang = (t / 8) * Math.PI * 2;
      const tooth = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.42, 4), orangeMat);
      tooth.position.set(0, Math.cos(ang) * 1.15, Math.sin(ang) * 1.15);
      tooth.rotation.x = ang;
      sawHub.add(tooth);
    }
    group.add(sawHub);
    spinParts.push({ obj: sawHub, axis: 'x', speed: 6.5 });

    // Twin Heavy Hydraulic Bucket Claws + Twin Rear Turbines
    [-2.05, 2.05].forEach((cx) => {
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.55, 1.45), orangeMat);
      arm.position.set(cx, 2.35, 0.6);
      const claw = new THREE.Mesh(new THREE.BoxGeometry(0.85, 1.05, 0.85), gunSteelMat);
      claw.position.set(cx, 2.1, 1.42);
      group.add(arm, claw);
    });
    [-0.95, 0.95].forEach((tx) => {
      const turbine = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.48, 1.2, 10), gunSteelMat);
      turbine.rotation.x = Math.PI / 2;
      turbine.position.set(tx, 2.85, -1.25);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.06, 6, 16), crimsonGlow);
      ring.position.set(tx, 2.85, -1.86);
      group.add(turbine, ring);
    });
  } else if (bossType === 'MINIBOSS_CRYO') {
    // 5. SECTOR 25 MINI-BOSS: Jagged Crystalline Glacier Golem with Asymmetric Cryo-Lance & Orbiting Ice Shards
    const glacierMat = makeArmor(0x0369a1, 0.22, 0.72);
    const frostCrystalMat = new THREE.MeshStandardMaterial({
      color: 0xe0f2fe,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.45,
      roughness: 0.08,
      metalness: 0.65,
    });
    const cryoCoreGlow = makeGlow(0x38bdf8, 1.9);

    // Massive Faceted Pillar Legs
    [-1.05, 1.05].forEach((lx) => {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.64, 1.75, 6), glacierMat);
      leg.position.set(lx, 0.88, 0);
      group.add(leg);
    });

    // Angular Crystalline Torso with Translucent Cryo-Core Cage
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(1.48, 1.02, 2.05, 6), glacierMat);
    torso.position.set(0, 2.75, 0);
    const cryoCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.68, 0), cryoCoreGlow);
    cryoCore.position.set(0, 2.8, 0.82);
    group.add(torso, cryoCore);
    spinParts.push({ obj: cryoCore, axis: 'y', speed: 2.6 });

    // Jagged Back & Shoulder Ice Spires
    [-1.4, -0.65, 0, 0.65, 1.4].forEach((sx, idx) => {
      const spire = new THREE.Mesh(new THREE.ConeGeometry(0.32, 1.45 + (idx % 2) * 0.55, 5), frostCrystalMat);
      spire.position.set(sx, 4.15 + (idx === 2 ? 0.35 : 0), -0.35);
      spire.rotation.z = -sx * 0.24;
      group.add(spire);
    });

    // Asymmetric Left Frost Shield & Right Long Cryo-Lance Cannon
    const shieldArm = new THREE.Mesh(new THREE.BoxGeometry(0.55, 1.95, 1.45), frostCrystalMat);
    shieldArm.position.set(-1.95, 2.45, 0.45);
    shieldArm.rotation.y = 0.3;
    const cryoLance = new THREE.Mesh(new THREE.ConeGeometry(0.38, 2.75, 6), frostCrystalMat);
    cryoLance.rotation.x = Math.PI / 2;
    cryoLance.position.set(1.85, 2.6, 1.05);
    group.add(shieldArm, cryoLance);

    // Head Helm
    const head = new THREE.Mesh(new THREE.OctahedronGeometry(0.62, 0), glacierMat);
    head.position.set(0, 4.25, 0.2);
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.16, 0.25), cryoCoreGlow);
    visor.position.set(0, 4.25, 0.68);
    group.add(head, visor);

    // 3 Orbiting Floating Ice Shards
    const orbitGroup = new THREE.Group();
    orbitGroup.position.set(0, 2.8, 0);
    for (let s = 0; s < 3; s++) {
      const a = (s / 3) * Math.PI * 2;
      const shard = new THREE.Mesh(new THREE.OctahedronGeometry(0.3, 0), frostCrystalMat);
      shard.scale.set(0.6, 1.8, 0.6);
      shard.position.set(Math.cos(a) * 2.55, 0, Math.sin(a) * 2.55);
      orbitGroup.add(shard);
    }
    group.add(orbitGroup);
    spinParts.push({ obj: orbitGroup, axis: 'y', speed: 1.65 });
  } else if (bossType === 'BOSS_HYPERION') {
    // 6. SECTOR 30 BOSS: Celestial Dyson-Astrolabe Sun-Reactor Mech
    const solarBronzeMat = makeArmor(0x78350f, 0.26, 0.88);
    const solarGoldMat = makeArmor(0xfbbf24, 0.18, 0.94);
    const starGlow = makeGlow(0xfef08a, 2.1);
    const amberGlow = makeGlow(0xf97316, 1.7);

    // Hovering Magnetic Base Ring
    const hoverBase = new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.12, 8, 28), amberGlow);
    hoverBase.rotation.x = Math.PI / 2;
    hoverBase.position.y = 0.5;
    group.add(hoverBase);
    spinParts.push({ obj: hoverBase, axis: 'z', speed: -2.2 });

    // Armored Sun-God Torso Chassis Surrounding Miniature Star
    const coreStar = new THREE.Mesh(new THREE.SphereGeometry(0.92, 16, 16), starGlow);
    coreStar.position.set(0, 2.85, 0);
    group.add(coreStar);

    const framePillarL = new THREE.Mesh(new THREE.BoxGeometry(0.62, 2.5, 0.9), solarBronzeMat);
    framePillarL.position.set(-1.35, 2.75, 0);
    const framePillarR = new THREE.Mesh(new THREE.BoxGeometry(0.62, 2.5, 0.9), solarBronzeMat);
    framePillarR.position.set(1.35, 2.75, 0);
    group.add(framePillarL, framePillarR);

    // Three Intersecting Astrolabe Dyson Gimbal Rings
    const ringA = new THREE.Mesh(new THREE.TorusGeometry(1.75, 0.08, 8, 32), solarGoldMat);
    ringA.position.set(0, 2.85, 0);
    const ringB = new THREE.Mesh(new THREE.TorusGeometry(2.15, 0.07, 8, 32), amberGlow);
    ringB.position.set(0, 2.85, 0);
    ringB.rotation.x = Math.PI / 3;
    const ringC = new THREE.Mesh(new THREE.TorusGeometry(2.55, 0.06, 8, 32), solarGoldMat);
    ringC.position.set(0, 2.85, 0);
    ringC.rotation.y = Math.PI / 4;
    group.add(ringA, ringB, ringC);
    spinParts.push(
      { obj: ringA, axis: 'y', speed: 1.5 },
      { obj: ringB, axis: 'x', speed: -1.8 },
      { obj: ringC, axis: 'z', speed: 1.2 }
    );

    // Radiant Sun-Burst Halo Fin Collar Behind Head
    for (let f = 0; f < 7; f++) {
      const a = -0.9 + (f / 6) * 1.8;
      const fin = new THREE.Mesh(new THREE.ConeGeometry(0.22, 1.35, 4), solarGoldMat);
      fin.position.set(Math.sin(a) * 1.35, 4.45 + Math.cos(a) * 0.8, -0.45);
      fin.rotation.z = -a;
      group.add(fin);
    }

    // Golden Sovereign Head & Floating Solar Wing Cannons
    const sunHelm = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.56, 0.95, 8), solarGoldMat);
    sunHelm.position.set(0, 4.45, 0.1);
    const sunVisor = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.2, 0.24), starGlow);
    sunVisor.position.set(0, 4.45, 0.56);
    group.add(sunHelm, sunVisor);

    [-2.45, 2.45].forEach((px, idx) => {
      const wingPod = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.36, 2.3, 8), solarBronzeMat);
      wingPod.rotation.x = Math.PI / 2;
      wingPod.position.set(px, 3.0, 0.45);
      const emitter = new THREE.Mesh(new THREE.SphereGeometry(0.26, 8, 8), starGlow);
      emitter.position.set(px, 3.0, 1.62);
      group.add(wingPod, emitter);
      floatParts.push({ obj: wingPod, baseY: 3.0, amp: 0.22, speed: 2.5, phase: idx * Math.PI });
      floatParts.push({ obj: emitter, baseY: 3.0, amp: 0.22, speed: 2.5, phase: idx * Math.PI });
    });
  } else if (bossType === 'MINIBOSS_NANOBEAST') {
    // 7. SECTOR 35 MINI-BOSS: Predator Mantis / Cyber-Scorpion Hunter with Twin Nano-Scythes & Arching Plasma Tail
    const carbonMat = makeArmor(0x09090b, 0.28, 0.9);
    const emeraldArmor = makeArmor(0x065f46, 0.3, 0.85);
    const emeraldGlow = makeGlow(0x10b981, 1.9);

    // Agile Digitigrade Raptor Legs
    [-1.15, 1.15].forEach((lx) => {
      const talon = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.22, 1.05), carbonMat);
      talon.position.set(lx, 0.11, 0.2);
      const lower = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.15, 0.36), emeraldArmor);
      lower.position.set(lx, 0.72, -0.18);
      lower.rotation.x = 0.35;
      const thigh = new THREE.Mesh(new THREE.BoxGeometry(0.48, 1.05, 0.52), carbonMat);
      thigh.position.set(lx, 1.48, 0.12);
      thigh.rotation.x = -0.35;
      group.add(talon, lower, thigh);
    });

    // Forward-Hunched Predator Carapace + Glowing Rib Vents
    const carapace = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.55, 1.75), carbonMat);
    carapace.position.set(0, 2.35, 0.18);
    carapace.rotation.x = 0.32;
    group.add(carapace);

    [-0.55, 0, 0.55].forEach((ry) => {
      const rib = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.14, 0.2), emeraldGlow);
      rib.position.set(0, 2.25 + ry * 0.45, 1.05);
      group.add(rib);
    });

    // Multi-Lens Predator Skull Head
    const skull = new THREE.Mesh(new THREE.ConeGeometry(0.65, 1.15, 5), carbonMat);
    skull.rotation.x = Math.PI / 2 + 0.2;
    skull.position.set(0, 3.05, 1.18);
    group.add(skull);

    [
      [-0.24, 3.16],
      [0.24, 3.16],
      [-0.36, 2.98],
      [0.36, 2.98],
    ].forEach(([ex, ey]) => {
      const lens = new THREE.Mesh(new THREE.SphereGeometry(0.11, 6, 6), emeraldGlow);
      lens.position.set(ex, ey, 1.52);
      group.add(lens);
    });

    // Twin Giant Curved Mantis Nano-Scythe Forelimbs
    [-1.75, 1.75].forEach((sx, idx) => {
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.38, 1.35, 0.42), emeraldArmor);
      arm.position.set(sx, 2.25, 0.65);
      arm.rotation.x = -0.55;
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.25, 0.55), emeraldGlow);
      blade.position.set(sx, 1.65, 1.48);
      blade.rotation.x = 0.42;
      blade.rotation.z = idx === 0 ? -0.18 : 0.18;
      group.add(arm, blade);
    });

    // Segmented Arching Scorpion Plasma Tail
    const tailArch = [
      { y: 2.6, z: -0.95, rx: -0.45 },
      { y: 3.45, z: -1.15, rx: 0.15 },
      { y: 4.25, z: -0.75, rx: 0.72 },
      { y: 4.65, z: 0.05, rx: 1.25 },
    ];
    tailArch.forEach((seg) => {
      const sMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 0.85, 8), carbonMat);
      sMesh.position.set(0, seg.y, seg.z);
      sMesh.rotation.x = seg.rx;
      group.add(sMesh);
    });
    const stinger = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.85, 6), emeraldGlow);
    stinger.rotation.x = Math.PI / 2 + 0.35;
    stinger.position.set(0, 4.62, 0.78);
    group.add(stinger);
    floatParts.push({ obj: stinger, baseY: 4.62, amp: 0.1, speed: 5.5, phase: 0 });
  } else {
    // 8. SECTOR 40 FINAL BOSS: CRONOS TITAN PM - FORMA ABSOLUTA (Winged Platinum & Auric Seraph Sovereign)
    const platinumMat = makeArmor(0xf8fafc, 0.22, 0.9);
    const auricMat = makeArmor(0xf59e0b, 0.2, 0.94);
    const singularityGlow = makeGlow(0xff007f, 2.2);
    const cyanAura = makeGlow(0x00f0ff, 1.6);

    // Towering Armored Legs with Golden Greaves
    [-1.2, 1.2].forEach((lx) => {
      const greave = new THREE.Mesh(new THREE.BoxGeometry(0.88, 1.95, 1.15), platinumMat);
      greave.position.set(lx, 0.98, 0);
      const kneeTrim = new THREE.Mesh(new THREE.BoxGeometry(0.94, 0.28, 1.22), auricMat);
      kneeTrim.position.set(lx, 1.35, 0.04);
      group.add(greave, kneeTrim);
    });

    // Monumental Chest Plate + Blazing Singularity Core
    const chest = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 1.25, 2.35, 8), platinumMat);
    chest.position.set(0, 3.0, 0);
    const chestCollar = new THREE.Mesh(new THREE.TorusGeometry(1.15, 0.14, 8, 24), auricMat);
    chestCollar.rotation.x = Math.PI / 2;
    chestCollar.position.set(0, 4.1, 0);
    const singCore = new THREE.Mesh(new THREE.SphereGeometry(0.62, 16, 16), singularityGlow);
    singCore.position.set(0, 3.05, 1.05);
    group.add(chest, chestCollar, singCore);

    // Crowned Sovereign Helm & Rotating Singularity Halo
    const helm = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.62, 0.98, 6), auricMat);
    helm.position.set(0, 4.65, 0.08);
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.18, 0.25), singularityGlow);
    visor.position.set(0, 4.62, 0.58);
    const haloRing = new THREE.Mesh(new THREE.TorusGeometry(1.42, 0.08, 8, 32), singularityGlow);
    haloRing.position.set(0, 4.75, -0.32);
    group.add(helm, visor, haloRing);
    spinParts.push({ obj: haloRing, axis: 'z', speed: 2.1 });

    // 6 Monumental Segmented Auric & Magenta Cyber-Wings
    [-1, 1].forEach((side) => {
      for (let w = 0; w < 3; w++) {
        const wingFrame = new THREE.Mesh(new THREE.BoxGeometry(3.5 - w * 0.55, 0.28, 0.22), auricMat);
        wingFrame.position.set(side * (2.6 + w * 0.2), 4.35 - w * 0.72, -0.72);
        wingFrame.rotation.z = side * (0.38 - w * 0.16);
        const wingLaser = new THREE.Mesh(new THREE.BoxGeometry(3.2 - w * 0.55, 0.12, 0.1), singularityGlow);
        wingLaser.position.set(side * (2.6 + w * 0.2), 4.18 - w * 0.72, -0.72);
        wingLaser.rotation.z = side * (0.38 - w * 0.16);
        group.add(wingFrame, wingLaser);
      }

      // Twin Shoulder Hyper-Antimatter Cannons
      const pod = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.95, 1.45), gunSteelMat);
      pod.position.set(side * 2.05, 4.15, 0.15);
      const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.3, 2.35, 12), chromeMat);
      barrel.rotation.x = Math.PI / 2;
      barrel.position.set(side * 2.05, 4.15, 1.15);
      const muzzleRing = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.05, 6, 16), cyanAura);
      muzzleRing.position.set(side * 2.05, 4.15, 2.32);
      group.add(pod, barrel, muzzleRing);
    });

    // Orbiting Hexagonal Singularity Barrier Plates
    const barrierOrbit = new THREE.Group();
    barrierOrbit.position.set(0, 2.9, 0);
    for (let b = 0; b < 4; b++) {
      const a = (b / 4) * Math.PI * 2;
      const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.52, 0.1, 6), cyanAura);
      plate.rotation.x = Math.PI / 2;
      plate.rotation.z = a;
      plate.position.set(Math.cos(a) * 3.1, 0, Math.sin(a) * 3.1);
      barrierOrbit.add(plate);
    }
    group.add(barrierOrbit);
    spinParts.push({ obj: barrierOrbit, axis: 'y', speed: 1.45 });
  }

  group.add(createContactShadow(2.45 * scale, 0.55));
  group.userData.spinParts = spinParts;
  group.userData.floatParts = floatParts;

  if (scale !== 1.0) {
    group.scale.set(scale, scale, scale);
  }

  return group;
}

/**
 * Procedural Cyber Platform with Circuit Trim, Depth Rails & Grounded Supports
 */
export function createPlatformMesh(pd: PlatformData, themeColor = 0x06b6d4): THREE.Group {
  const group = new THREE.Group();
  group.position.set(pd.x, pd.y, pd.z || 0);

  const geo = new THREE.BoxGeometry(pd.w, pd.h, pd.d);
  const mat = new THREE.MeshStandardMaterial({
    color: 0x0b1329,
    roughness: 0.48,
    metalness: 0.62,
  });
  const baseMesh = new THREE.Mesh(geo, mat);
  baseMesh.receiveShadow = true;
  group.add(baseMesh);

  const accent = pd.color || themeColor;
  const edgeGeo = new THREE.BoxGeometry(pd.w + 0.04, 0.08, pd.d + 0.06);
  const edgeMat = new THREE.MeshStandardMaterial({
    color: accent,
    emissive: accent,
    emissiveIntensity: 0.85,
    roughness: 0.2,
    metalness: 0.8,
  });
  const edgeMesh = new THREE.Mesh(edgeGeo, edgeMat);
  edgeMesh.position.y = pd.h / 2 + 0.03;
  group.add(edgeMesh);

  // Subtle surface grid strips along depth for crisp 3D spatial reading
  const stripeMat = new THREE.MeshBasicMaterial({
    color: accent,
    transparent: true,
    opacity: 0.25,
  });
  const midRail = new THREE.Mesh(new THREE.BoxGeometry(pd.w * 0.92, 0.02, 0.08), stripeMat);
  midRail.position.y = pd.h / 2 + 0.075;
  group.add(midRail);

  if (pd.d >= 6) {
    const crossRail = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.02, pd.d * 0.86), stripeMat);
    crossRail.position.y = pd.h / 2 + 0.075;
    group.add(crossRail);
  }

  if (pd.y > 0) {
    const pillarHeight = pd.y + 5;
    const pillarGeo = new THREE.CylinderGeometry(0.32, 0.44, pillarHeight, 8);
    const pillarMat = new THREE.MeshStandardMaterial({
      color: 0x070c18,
      roughness: 0.72,
      metalness: 0.28,
    });
    const pillar = new THREE.Mesh(pillarGeo, pillarMat);
    pillar.position.y = -pillarHeight / 2;
    group.add(pillar);
  }

  return group;
}

/**
 * Overhead 3D Security Laser Gate (Player must CROUCH to pass underneath safely)
 * Bottom-center anchored on floor surface (gate.y)
 */
export function createLaserGateMesh(gate: LaserGateData, themeColor = 0x00f0ff): THREE.Group {
  const group = new THREE.Group();
  group.position.set(gate.x, gate.y, gate.z);

  const isZ = gate.orientation === 'Z'; // beams run along X axis, blocking Z movement
  const span = isZ ? gate.w : gate.d;
  const halfSpan = Math.max(0.9, span / 2 - 0.15);
  const pylonHeight = gate.clearanceY + 1.15;

  const frameMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.45,
    metalness: 0.85,
  });
  const warnMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    emissive: 0xd97706,
    emissiveIntensity: 0.55,
    roughness: 0.3,
    metalness: 0.7,
  });
  const laserMat = new THREE.MeshBasicMaterial({
    color: 0xff0055,
  });
  const auraMat = new THREE.MeshBasicMaterial({
    color: 0xff3377,
    transparent: true,
    opacity: 0.42,
  });

  // Left & Right Anchored Pylons
  [-halfSpan, halfSpan].forEach((offset) => {
    const pylon = new THREE.Mesh(new THREE.BoxGeometry(0.32, pylonHeight, 0.32), frameMat);
    pylon.position.set(isZ ? offset : 0, pylonHeight / 2, isZ ? 0 : offset);
    group.add(pylon);

    const baseFoot = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.14, 0.46), warnMat);
    baseFoot.position.set(isZ ? offset : 0, 0.07, isZ ? 0 : offset);
    group.add(baseFoot);

    const topLight = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), laserMat);
    topLight.position.set(isZ ? offset : 0, pylonHeight + 0.08, isZ ? 0 : offset);
    group.add(topLight);
  });

  // Top Header Crossbeam
  const headerGeo = isZ
    ? new THREE.BoxGeometry(halfSpan * 2 + 0.35, 0.26, 0.36)
    : new THREE.BoxGeometry(0.36, 0.26, halfSpan * 2 + 0.35);
  const header = new THREE.Mesh(headerGeo, frameMat);
  header.position.y = pylonHeight - 0.05;
  group.add(header);

  // Floor threshold hazard line (shows where gate plane sits)
  const floorStripGeo = isZ
    ? new THREE.PlaneGeometry(halfSpan * 2, 0.28)
    : new THREE.PlaneGeometry(0.28, halfSpan * 2);
  const floorStrip = new THREE.Mesh(
    floorStripGeo,
    new THREE.MeshBasicMaterial({ color: themeColor, transparent: true, opacity: 0.35 })
  );
  floorStrip.rotation.x = -Math.PI / 2;
  floorStrip.position.y = 0.03;
  group.add(floorStrip);

  // Dual Horizontal Overhead Laser Beams (high enough to crouch under cleanly!)
  const beams: THREE.Mesh[] = [];
  const beamLength = Math.max(0.6, halfSpan * 2 - 0.15);
  [gate.clearanceY + 0.16, gate.clearanceY + 0.56].forEach((by) => {
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, beamLength, 8), laserMat);
    const aura = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, beamLength, 8), auraMat);
    if (isZ) {
      beam.rotation.z = Math.PI / 2;
      aura.rotation.z = Math.PI / 2;
    } else {
      beam.rotation.x = Math.PI / 2;
      aura.rotation.x = Math.PI / 2;
    }
    beam.position.y = by;
    aura.position.y = by;
    group.add(beam, aura);
    beams.push(beam);
  });

  group.userData.beams = beams;
  return group;
}

/**
 * 3D Tactical Cover Barricade (Player & enemies cannot walk through; crouch behind to block fire)
 * Bottom-center anchored on floor surface (cover.y)
 */
export function createCoverBlockMesh(cover: CoverBlockData, themeColor = 0x00f0ff): THREE.Group {
  const group = new THREE.Group();
  group.position.set(cover.x, cover.y, cover.z);

  const armorMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.55,
    metalness: 0.72,
  });
  const darkBaseMat = new THREE.MeshStandardMaterial({
    color: 0x090f1d,
    roughness: 0.8,
    metalness: 0.35,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: themeColor,
    emissive: themeColor,
    emissiveIntensity: 0.75,
    roughness: 0.25,
    metalness: 0.8,
  });

  const mainSlab = new THREE.Mesh(new THREE.BoxGeometry(cover.w, cover.h, cover.d), armorMat);
  mainSlab.position.y = cover.h / 2;
  mainSlab.castShadow = true;
  mainSlab.receiveShadow = true;
  group.add(mainSlab);

  const plinth = new THREE.Mesh(new THREE.BoxGeometry(cover.w + 0.18, 0.18, cover.d + 0.18), darkBaseMat);
  plinth.position.y = 0.09;
  group.add(plinth);

  const capTrim = new THREE.Mesh(new THREE.BoxGeometry(cover.w + 0.06, 0.1, cover.d + 0.06), trimMat);
  capTrim.position.y = cover.h - 0.04;
  group.add(capTrim);

  group.add(createContactShadow(Math.max(cover.w, cover.d) * 0.7, 0.42));
  return group;
}

/**
 * Volatile Explosive Plasma Barrel (Detonates in 3D radius when shot)
 * Grounded at y = 0 inside group
 */
export function createExplosiveBarrelMesh(kind: 'PLASMA' | 'CRYO' = 'PLASMA'): THREE.Group {
  const group = new THREE.Group();
  const isCryo = kind === 'CRYO';

  const drumMat = new THREE.MeshStandardMaterial({
    color: isCryo ? 0x0284c7 : 0xb91c1c,
    roughness: 0.42,
    metalness: 0.65,
  });
  const rimMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.6,
    metalness: 0.85,
  });
  const hazardMat = new THREE.MeshStandardMaterial({
    color: isCryo ? 0xe0f2fe : 0xfbbf24,
    emissive: isCryo ? 0x38bdf8 : 0xf97316,
    emissiveIntensity: 1.3,
    roughness: 0.2,
  });

  const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 1.18, 14), drumMat);
  drum.position.y = 0.59;
  group.add(drum);

  [0.08, 1.12].forEach((ry) => {
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.1, 14), rimMat);
    rim.position.y = ry;
    group.add(rim);
  });

  const coreBand = new THREE.Mesh(new THREE.CylinderGeometry(0.435, 0.435, 0.24, 14), hazardMat);
  coreBand.position.y = 0.62;
  group.add(coreBand);

  const topCap = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.08, 8), hazardMat);
  topCap.position.y = 1.21;
  group.add(topCap);

  group.add(createContactShadow(0.65, 0.45));
  return group;
}

/**
 * Physical 3D Combat Power-Up Drop Mesh (Overdrive / Magnet / Invuln Prism / Apex Battery)
 */
export function createCombatPowerupMesh(kind: CombatPowerupKind): THREE.Group {
  const group = new THREE.Group();
  const palette: Record<CombatPowerupKind, number> = {
    OVERDRIVE: 0xf97316,
    MAGNET_SURGE: 0x22d3ee,
    INVULN_PRISM: 0xa855f7,
    APEX_BATTERY: 0xfacc15,
  };
  const col = palette[kind];
  const coreMat = new THREE.MeshStandardMaterial({
    color: col,
    emissive: col,
    emissiveIntensity: 1.35,
    metalness: 0.4,
    roughness: 0.18,
  });
  const geom =
    kind === 'INVULN_PRISM'
      ? new THREE.OctahedronGeometry(0.42, 0)
      : kind === 'APEX_BATTERY'
      ? new THREE.CylinderGeometry(0.28, 0.28, 0.62, 8)
      : kind === 'MAGNET_SURGE'
      ? new THREE.TorusGeometry(0.32, 0.11, 8, 16)
      : new THREE.DodecahedronGeometry(0.36, 0);
  const core = new THREE.Mesh(geom, coreMat);
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(0.56, 0.035, 6, 20),
    new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.78 })
  );
  ring.rotation.x = Math.PI / 2;
  group.add(core, ring);
  group.userData.ring = ring;
  return group;
}

/**
 * Capturable 3D Ally Defense Turret (Grounded at y=0)
 */
export function createAllyTurretMesh(): THREE.Group {
  const group = new THREE.Group();
  const baseMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.85, roughness: 0.35 });
  const trimMat = new THREE.MeshStandardMaterial({
    color: 0x64748b,
    emissive: 0x0ea5e9,
    emissiveIntensity: 0.4,
    metalness: 0.8,
    roughness: 0.25,
  });
  const headMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    emissive: 0x00f0ff,
    emissiveIntensity: 0.25,
    metalness: 0.85,
    roughness: 0.25,
  });

  const tripod = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.78, 0.35, 8), baseMat);
  tripod.position.y = 0.175;
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 0.78, 8), trimMat);
  mast.position.y = 0.7;

  const head = new THREE.Group();
  head.position.y = 1.15;
  const pod = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.42, 0.74), headMat);
  const barrelL = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.68, 8), trimMat);
  barrelL.rotation.x = Math.PI / 2;
  barrelL.position.set(-0.16, 0, 0.48);
  const barrelR = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.68, 8), trimMat);
  barrelR.rotation.x = Math.PI / 2;
  barrelR.position.set(0.16, 0, 0.48);
  head.add(pod, barrelL, barrelR);

  const zoneRing = new THREE.Mesh(
    new THREE.RingGeometry(1.7, 1.9, 24),
    new THREE.MeshBasicMaterial({ color: 0x00f0ff, side: THREE.DoubleSide, transparent: true, opacity: 0.55 })
  );
  zoneRing.rotation.x = -Math.PI / 2;
  zoneRing.position.y = 0.05;

  group.add(tripod, mast, head, zoneRing, createContactShadow(0.95, 0.42));
  group.userData.head = head;
  group.userData.zoneRing = zoneRing;
  group.userData.trimMat = trimMat;
  return group;
}

/**
 * Airborne Nitro Stunt Ring in Plaza Orbital
 */
export function createPlazaStuntRingMesh(index: number): THREE.Group {
  const group = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    color: 0x00f0ff,
    emissive: 0x00f0ff,
    emissiveIntensity: 1.3,
    roughness: 0.15,
    metalness: 0.7,
  });
  const torus = new THREE.Mesh(new THREE.TorusGeometry(2.15, 0.14, 10, 28), mat);
  const inner = new THREE.Mesh(
    new THREE.TorusGeometry(1.85, 0.04, 6, 24),
    new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.75 })
  );
  group.add(torus, inner);
  group.userData.ringIndex = index;
  group.userData.mat = mat;
  return group;
}

/**
 * Oscillating Bullseye Target Drone for Plaza Shooting Gallery
 */
export function createPlazaTargetDroneMesh(): THREE.Group {
  const group = new THREE.Group();
  const disc = new THREE.Mesh(
    new THREE.CylinderGeometry(0.68, 0.68, 0.14, 18),
    new THREE.MeshStandardMaterial({ color: 0xf43f5e, emissive: 0xe11d48, emissiveIntensity: 0.75, metalness: 0.5, roughness: 0.3 })
  );
  disc.rotation.x = Math.PI / 2;
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(0.42, 0.06, 6, 18),
    new THREE.MeshBasicMaterial({ color: 0xffffff })
  );
  ring.position.z = 0.09;
  const center = new THREE.Mesh(
    new THREE.SphereGeometry(0.16, 10, 10),
    new THREE.MeshBasicMaterial({ color: 0xfacc15 })
  );
  center.position.z = 0.12;
  group.add(disc, ring, center);
  group.userData.disc = disc;
  return group;
}

/**
 * Anti-Gravity Jump Pad (Launches player to upper 3D tiers)
 * Grounded at y = 0 inside group
 */
export function createJumpPadMesh(themeColor = 0x00f0ff): THREE.Group {
  const group = new THREE.Group();

  const baseMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.45,
    metalness: 0.85,
  });
  const glowMat = new THREE.MeshStandardMaterial({
    color: themeColor,
    emissive: themeColor,
    emissiveIntensity: 1.35,
    roughness: 0.15,
  });

  const padBase = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 1.1, 0.18, 8), baseMat);
  padBase.position.y = 0.09;
  group.add(padBase);

  const emitterRing = new THREE.Mesh(new THREE.TorusGeometry(0.74, 0.06, 8, 20), glowMat);
  emitterRing.rotation.x = Math.PI / 2;
  emitterRing.position.y = 0.2;
  group.add(emitterRing);

  const chevron = new THREE.Mesh(
    new THREE.ConeGeometry(0.32, 0.45, 4),
    new THREE.MeshBasicMaterial({ color: 0xffffff, wireframe: true })
  );
  chevron.position.y = 0.68;
  group.add(chevron);

  group.userData.chevron = chevron;
  return group;
}

/**
 * Health Pack / Nanite Repair Canister
 */
export function createHealthPackMesh(): THREE.Group {
  const group = new THREE.Group();
  const boxGeo = new THREE.BoxGeometry(0.65, 0.65, 0.65);
  const boxMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.3,
    metalness: 0.8,
  });
  const box = new THREE.Mesh(boxGeo, boxMat);
  group.add(box);

  const crossMat = new THREE.MeshBasicMaterial({ color: 0x10b981 });
  const bar1 = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.15, 0.7), crossMat);
  const bar2 = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.45, 0.7), crossMat);
  group.add(bar1);
  group.add(bar2);

  return group;
}

/**
 * Shield Battery Pack / Energy Forcefield Cell
 */
export function createShieldPackMesh(): THREE.Group {
  const group = new THREE.Group();

  // Outer Hexagonal Battery Shell
  const hexGeo = new THREE.CylinderGeometry(0.38, 0.38, 0.55, 6);
  const hexMat = new THREE.MeshStandardMaterial({
    color: 0x0369a1,
    metalness: 0.9,
    roughness: 0.2,
  });
  const hex = new THREE.Mesh(hexGeo, hexMat);
  group.add(hex);

  // Glowing Cyan Core
  const coreGeo = new THREE.CylinderGeometry(0.25, 0.25, 0.62, 6);
  const coreMat = new THREE.MeshBasicMaterial({ color: 0x00f0ff });
  const core = new THREE.Mesh(coreGeo, coreMat);
  group.add(core);

  // Orbiting Energy Shield Ring
  const ringGeo = new THREE.TorusGeometry(0.55, 0.04, 6, 20);
  const ringMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
  const ring = new THREE.Mesh(ringGeo, ringMat);
  ring.rotation.x = Math.PI / 2;
  group.add(ring);

  return group;
}

/**
 * Quantum Uplink Terminal / Exit Beacon (Level Objective)
 */
export function createTerminalMesh(themeColor = 0x00f0ff): THREE.Group {
  const group = new THREE.Group();

  const baseGeo = new THREE.CylinderGeometry(1.6, 1.8, 0.5, 16);
  const baseMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.4,
    metalness: 0.8,
  });
  const base = new THREE.Mesh(baseGeo, baseMat);
  base.position.y = 0.25;
  group.add(base);

  const archGeo = new THREE.TorusGeometry(1.8, 0.16, 12, 32, Math.PI);
  const archMat = new THREE.MeshStandardMaterial({
    color: themeColor,
    emissive: themeColor,
    emissiveIntensity: 1.0,
    roughness: 0.2,
    metalness: 0.9,
  });
  const arch = new THREE.Mesh(archGeo, archMat);
  arch.position.y = 1.9;
  group.add(arch);

  const planeGeo = new THREE.PlaneGeometry(2.4, 3.2);
  const planeMat = new THREE.MeshBasicMaterial({
    color: themeColor,
    transparent: true,
    opacity: 0.35,
    side: THREE.DoubleSide,
  });
  const plane = new THREE.Mesh(planeGeo, planeMat);
  plane.position.y = 1.8;
  group.add(plane);

  const poleGeo = new THREE.CylinderGeometry(0.08, 0.08, 3.8, 8);
  const pole = new THREE.Mesh(poleGeo, baseMat);
  pole.position.set(-1.8, 1.9, 0);
  group.add(pole);

  group.userData.archMat = archMat;
  group.userData.planeMat = planeMat;
  group.userData.themeColor = themeColor;

  return group;
}

/**
 * 3D Arena Tactical Objective Node / Security Key Relic (Bottom-center anchored at y = 0)
 */
export function createArenaNodeMesh(themeColor = 0x00f0ff, kind: 'NODE' | 'KEY' = 'NODE'): THREE.Group {
  const group = new THREE.Group();
  const activeColor = kind === 'KEY' ? 0xfacc15 : themeColor;

  const baseMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.42,
    metalness: 0.85,
  });
  const crystalMat = new THREE.MeshStandardMaterial({
    color: activeColor,
    emissive: activeColor,
    emissiveIntensity: 1.25,
    roughness: 0.15,
    metalness: 0.72,
  });
  const ringMat = new THREE.MeshBasicMaterial({
    color: activeColor,
    transparent: true,
    opacity: 0.75,
  });

  // Pedestal Base (y = 0..0.24)
  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.92, 0.24, 8), baseMat);
  plinth.position.y = 0.12;
  group.add(plinth);

  // Ground Capture Zone Ring
  const zoneRing = new THREE.Mesh(new THREE.RingGeometry(1.75, 1.92, 28), ringMat);
  zoneRing.rotation.x = -Math.PI / 2;
  zoneRing.position.y = 0.04;
  group.add(zoneRing);

  // Vertical Energy Core or Key Relic
  const coreGeo =
    kind === 'KEY'
      ? new THREE.OctahedronGeometry(0.62, 0)
      : new THREE.CylinderGeometry(0.34, 0.46, 1.65, 6);
  const core = new THREE.Mesh(coreGeo, crystalMat);
  core.position.y = kind === 'KEY' ? 1.25 : 1.15;
  group.add(core);

  // Orbiting Collar Ring
  const collar = new THREE.Mesh(
    new THREE.TorusGeometry(0.78, 0.045, 8, 24),
    new THREE.MeshBasicMaterial({ color: kind === 'KEY' ? 0xfef08a : 0xffffff })
  );
  collar.rotation.x = Math.PI / 2;
  collar.position.y = kind === 'KEY' ? 1.25 : 1.25;
  group.add(collar);

  // Top Beacon Cap (for NODE pylons)
  if (kind === 'NODE') {
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.4, 0.42, 6), baseMat);
    cap.position.y = 2.18;
    group.add(cap);
  }

  group.userData.core = core;
  group.userData.collar = collar;
  group.userData.zoneRing = zoneRing;
  group.userData.crystalMat = crystalMat;
  group.userData.ringMat = ringMat;
  group.userData.kind = kind;

  return group;
}

/**
 * 360° Arena Perimeter Barrier Walls, Corner Monoliths & Holographic Energy Rails
 */
export function createArenaPerimeterMesh(
  width: number,
  depth: number,
  floorTopY: number,
  themeColor = 0x00f0ff
): THREE.Group {
  const group = new THREE.Group();
  const hw = width / 2;
  const hd = depth / 2;

  const postMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.48,
    metalness: 0.85,
  });
  const beaconMat = new THREE.MeshStandardMaterial({
    color: themeColor,
    emissive: themeColor,
    emissiveIntensity: 1.2,
    roughness: 0.2,
  });
  const railMat = new THREE.MeshBasicMaterial({
    color: themeColor,
    transparent: true,
    opacity: 0.26,
    side: THREE.DoubleSide,
  });
  const frontRailMat = new THREE.MeshBasicMaterial({
    color: themeColor,
    transparent: true,
    opacity: 0.14,
    side: THREE.DoubleSide,
  });

  // 4 Corner Monolith Beacons
  const corners: Array<[number, number]> = [
    [-hw + 0.35, -hd + 0.35],
    [hw - 0.35, -hd + 0.35],
    [-hw + 0.35, hd - 0.35],
    [hw - 0.35, hd - 0.35],
  ];
  corners.forEach(([cx, cz]) => {
    const tower = new THREE.Mesh(new THREE.BoxGeometry(0.95, 3.4, 0.95), postMat);
    tower.position.set(cx, floorTopY + 1.7, cz);
    group.add(tower);

    const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.45, 0), beaconMat);
    crystal.position.set(cx, floorTopY + 3.85, cz);
    group.add(crystal);
  });

  // Perimeter Edge Strips (glowing boundary frame on the deck)
  const northRail = new THREE.Mesh(new THREE.BoxGeometry(width - 1.2, 1.35, 0.08), railMat);
  northRail.position.set(0, floorTopY + 0.68, -hd + 0.2);
  group.add(northRail);

  const southRail = new THREE.Mesh(new THREE.BoxGeometry(width - 1.2, 0.65, 0.08), frontRailMat);
  southRail.position.set(0, floorTopY + 0.33, hd - 0.2);
  group.add(southRail);

  const westRail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.25, depth - 1.2), railMat);
  westRail.position.set(-hw + 0.2, floorTopY + 0.62, 0);
  group.add(westRail);

  const eastRail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.25, depth - 1.2), railMat);
  eastRail.position.set(hw - 0.2, floorTopY + 0.62, 0);
  group.add(eastRail);

  // Intermediate Perimeter Pylons along North, West, East edges
  [-hw * 0.45, 0, hw * 0.45].forEach((px) => {
    const pNorth = new THREE.Mesh(new THREE.BoxGeometry(0.48, 1.85, 0.48), postMat);
    pNorth.position.set(px, floorTopY + 0.92, -hd + 0.22);
    group.add(pNorth);

    const capNorth = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.16, 0.56), beaconMat);
    capNorth.position.set(px, floorTopY + 1.9, -hd + 0.22);
    group.add(capNorth);
  });

  [-hd * 0.42, hd * 0.42].forEach((pz) => {
    [-hw + 0.22, hw - 0.22].forEach((px) => {
      const pSide = new THREE.Mesh(new THREE.BoxGeometry(0.48, 1.65, 0.48), postMat);
      pSide.position.set(px, floorTopY + 0.82, pz);
      group.add(pSide);
    });
  });

  return group;
}

/**
 * Remote-Control Cyber Racing Car (for Lobby RC Speedway vs AI Bots)
 */
export function createRcCarMesh(
  bodyColor = 0x00f0ff,
  glowColor = 0xfacc15,
  spoilerColor = 0x0f172a,
  rcUpgrades?: RcUpgrades
): THREE.Group {
  const upg: RcUpgrades = rcUpgrades || { engine: 0, nitro: 0, handling: 0, chassis: 0 };
  const car = new THREE.Group();
  const chassisGroup = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: bodyColor, roughness: 0.22, metalness: 0.85 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.45, metalness: 0.72 });
  const glowMat = new THREE.MeshBasicMaterial({ color: glowColor });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x090d16, roughness: 0.85, metalness: 0.2 });

  const chassis = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.24, 1.82), bodyMat);
  chassis.position.y = 0.23;
  const sideSkirtL = new THREE.Mesh(new THREE.BoxGeometry(0.12 + upg.handling * 0.015, 0.10, 1.38), darkMat);
  sideSkirtL.position.set(-0.50, 0.16, 0);
  const sideSkirtR = new THREE.Mesh(new THREE.BoxGeometry(0.12 + upg.handling * 0.015, 0.10, 1.38), darkMat);
  sideSkirtR.position.set(0.50, 0.16, 0);
  const frontSplitter = new THREE.Mesh(
    new THREE.BoxGeometry(1.02 + upg.handling * 0.05, 0.06, 0.26 + upg.handling * 0.03),
    darkMat
  );
  frontSplitter.position.set(0, 0.14, 0.88);
  const hood = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.14, 0.58), bodyMat);
  hood.position.set(0, 0.35, 0.46);
  hood.rotation.x = 0.16;
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.24, 0.74), darkMat);
  cabin.position.set(0, 0.45, -0.05);
  const windshield = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.16, 0.26), glowMat);
  windshield.position.set(0, 0.47, 0.24);
  const neonUnder = new THREE.Mesh(new THREE.BoxGeometry(0.88 + upg.nitro * 0.03, 0.03, 1.56), glowMat);
  neonUnder.position.set(0, 0.11, 0);

  const spoilerH = 0.43 + upg.handling * 0.025;
  const spoilerPostL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.24 + upg.handling * 0.03, 0.11), darkMat);
  spoilerPostL.position.set(-0.30, spoilerH, -0.80);
  const spoilerPostR = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.24 + upg.handling * 0.03, 0.11), darkMat);
  spoilerPostR.position.set(0.30, spoilerH, -0.80);
  const spoilerMat = new THREE.MeshStandardMaterial({ color: spoilerColor, roughness: 0.28, metalness: 0.78 });
  const spoilerWing = new THREE.Mesh(
    new THREE.BoxGeometry(1.06 + upg.handling * 0.08, 0.065, 0.26 + upg.handling * 0.025),
    spoilerMat
  );
  spoilerWing.position.set(0, 0.57 + upg.handling * 0.04, -0.82);

  // Aero Dual-Wing & Endplates (Handling Lv.2+)
  if (upg.handling >= 1) {
    [-0.56 - upg.handling * 0.04, 0.56 + upg.handling * 0.04].forEach((ex) => {
      const endplate = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.18, 0.34), glowMat);
      endplate.position.set(ex, 0.57 + upg.handling * 0.04, -0.82);
      chassisGroup.add(endplate);
    });
    if (upg.handling >= 2) {
      const upperDeck = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.04, 0.18), darkMat);
      upperDeck.position.set(0, 0.68 + upg.handling * 0.04, -0.85);
      chassisGroup.add(upperDeck);
    }
  }

  // Twin Turbo Hood Intakes & Engine Blower (Engine Lv.1+)
  if (upg.engine >= 1) {
    [-0.17, 0.17].forEach((ix) => {
      const intake = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.085, 0.26), darkMat);
      intake.position.set(ix, 0.41, 0.48);
      const intakeCore = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.035, 0.16), glowMat);
      intakeCore.position.set(ix, 0.45, 0.49);
      chassisGroup.add(intake, intakeCore);
    });
    if (upg.engine >= 3) {
      const blower = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.10, 0.28, 10), glowMat);
      blower.rotation.x = Math.PI / 2;
      blower.position.set(0, 0.46, 0.44);
      chassisGroup.add(blower);
    }
  }

  // Titanium Roll Cage & Front Bumper (Chassis Lv.1+)
  if (upg.chassis >= 1) {
    const bullBar = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.12, 0.09), glowMat);
    bullBar.position.set(0, 0.23, 0.96);
    const barL = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.68, 6), glowMat);
    barL.rotation.x = Math.PI / 2;
    barL.position.set(-0.34, 0.59, -0.05);
    const barR = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.68, 6), glowMat);
    barR.rotation.x = Math.PI / 2;
    barR.position.set(0.34, 0.59, -0.05);
    chassisGroup.add(bullBar, barL, barR);
    if (upg.chassis >= 3) {
      const roofCrest = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.025, 6, 16), glowMat);
      roofCrest.rotation.x = Math.PI / 2;
      roofCrest.position.set(0, 0.62, -0.08);
      chassisGroup.add(roofCrest);
    }
  }

  // Rear Nitro Canisters (Nitro Lv.1+)
  if (upg.nitro >= 1) {
    [-0.22, 0.22].forEach((nx) => {
      const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.34, 8), glowMat);
      tank.rotation.x = Math.PI / 2;
      tank.position.set(nx, 0.42, -0.56);
      chassisGroup.add(tank);
    });
  }

  const antenna = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.02, 0.65, 6), darkMat);
  antenna.position.set(-0.28, 0.74, -0.34);
  const antennaTip = new THREE.Mesh(new THREE.SphereGeometry(0.058, 8, 8), glowMat);
  antennaTip.position.set(-0.28, 1.08, -0.34);

  // Headlights & Taillights
  [-0.31, 0.31].forEach((hx) => {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.075, 0.06), new THREE.MeshBasicMaterial({ color: 0xffffff }));
    hl.position.set(hx, 0.25, 0.92);
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.06, 0.05), new THREE.MeshBasicMaterial({ color: 0xf43f5e }));
    tl.position.set(hx, 0.25, -0.92);
    chassisGroup.add(hl, tl);
  });

  // Twin Rear Thrusters + Boost Flames inside Chassis
  const flames: THREE.Mesh[] = [];
  const nozzleOffsets = upg.nitro >= 3 ? [-0.26, -0.09, 0.09, 0.26] : [-0.20, 0.20];
  nozzleOffsets.forEach((fx) => {
    const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.07 + upg.nitro * 0.008, 0.09, 0.14, 10), darkMat);
    nozzle.rotation.x = Math.PI / 2;
    nozzle.position.set(fx, 0.20, -0.94);
    const flame = new THREE.Mesh(
      new THREE.ConeGeometry(0.085 + upg.nitro * 0.012, 0.52 + upg.nitro * 0.08, 8),
      new THREE.MeshBasicMaterial({ color: glowColor, transparent: true, opacity: 0.88, depthWrite: false })
    );
    flame.rotation.x = -Math.PI / 2;
    flame.position.set(fx, 0.20, -1.18);
    flame.visible = false;
    chassisGroup.add(nozzle, flame);
    flames.push(flame);
  });

  chassisGroup.add(
    chassis,
    sideSkirtL,
    sideSkirtR,
    frontSplitter,
    hood,
    cabin,
    windshield,
    neonUnder,
    spoilerPostL,
    spoilerPostR,
    spoilerWing,
    antenna,
    antennaTip
  );
  car.add(chassisGroup);

  // 4 Steerable Front & Fixed Rear Wheels
  const wheels: THREE.Object3D[] = [];
  const frontSteerPivots: THREE.Group[] = [];
  const tireWidth = 0.17 + upg.handling * 0.018;
  const wheelCoords: Array<{ wx: number; wz: number; isFront: boolean }> = [
    { wx: -0.53 - upg.handling * 0.01, wz: 0.56, isFront: true },
    { wx: 0.53 + upg.handling * 0.01, wz: 0.56, isFront: true },
    { wx: -0.53 - upg.handling * 0.01, wz: -0.54, isFront: false },
    { wx: 0.53 + upg.handling * 0.01, wz: -0.54, isFront: false },
  ];
  wheelCoords.forEach(({ wx, wz, isFront }) => {
    const steerPivot = new THREE.Group();
    steerPivot.position.set(wx, 0.19, wz);

    const rollGroup = new THREE.Group();
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, tireWidth, 14), tireMat);
    w.rotation.z = Math.PI / 2;
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.105, tireWidth + 0.02, 10), glowMat);
    hub.rotation.z = Math.PI / 2;
    rollGroup.add(w, hub);

    steerPivot.add(rollGroup);
    car.add(steerPivot);
    wheels.push(rollGroup);
    if (isFront) {
      frontSteerPivots.push(steerPivot);
    }
  });

  car.add(createContactShadow(1.12, 0.45));
  car.userData.chassis = chassisGroup;
  car.userData.frontSteerPivots = frontSteerPivots;
  car.userData.wheels = wheels;
  car.userData.flames = flames;
  return car;
}

/**
 * Quantum Arena Teleporter Pad (Combat & Hub)
 */
export function createArenaTeleporterMesh(color = 0x00f0ff): THREE.Group {
  const group = new THREE.Group();
  const baseMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.35, metalness: 0.85 });
  const glowMat = new THREE.MeshBasicMaterial({ color });

  const pad = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.25, 0.16, 16), baseMat);
  pad.position.y = 0.08;
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.06, 8, 24), glowMat);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.2;
  const beam = new THREE.Mesh(
    new THREE.CylinderGeometry(0.75, 0.85, 2.2, 16, 1, true),
    new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false })
  );
  beam.position.y = 1.25;
  const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.26, 0), glowMat);
  orb.position.y = 1.65;

  group.add(pad, ring, beam, orb);
  group.userData.ring = ring;
  group.userData.orb = orb;
  return group;
}

/**
 * Regenerative Nano-Med Field Zone (Combat Arena)
 */
export function createHealingZoneMesh(radius = 2.5): THREE.Group {
  const group = new THREE.Group();
  const baseRing = new THREE.Mesh(
    new THREE.RingGeometry(radius * 0.72, radius, 28),
    new THREE.MeshBasicMaterial({ color: 0x10b981, transparent: true, opacity: 0.48, side: THREE.DoubleSide })
  );
  baseRing.rotation.x = -Math.PI / 2;
  baseRing.position.y = 0.04;

  const innerDisc = new THREE.Mesh(
    new THREE.CircleGeometry(radius * 0.7, 24),
    new THREE.MeshBasicMaterial({ color: 0x34d399, transparent: true, opacity: 0.16, side: THREE.DoubleSide })
  );
  innerDisc.rotation.x = -Math.PI / 2;
  innerDisc.position.y = 0.03;

  const cross = new THREE.Group();
  cross.position.y = 1.35;
  const crossMat = new THREE.MeshBasicMaterial({ color: 0x34d399 });
  cross.add(
    new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.22, 0.22), crossMat),
    new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.7, 0.22), crossMat)
  );
  group.add(baseRing, innerDisc, cross);
  group.userData.cross = cross;
  group.userData.ring = baseRing;
  return group;
}

/**
 * Breakable Tactical Supply Crate
 */
export function createSupplyCrateMesh(rewardKind: 'COINS' | 'HP' | 'POWERUP' = 'COINS'): THREE.Group {
  const group = new THREE.Group();
  const color = rewardKind === 'HP' ? 0x10b981 : rewardKind === 'POWERUP' ? 0x00f0ff : 0xfacc15;
  const box = new THREE.Mesh(
    new THREE.BoxGeometry(1.05, 1.05, 1.05),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.55, metalness: 0.6 })
  );
  box.position.y = 0.525;
  const band = new THREE.Mesh(
    new THREE.BoxGeometry(1.1, 0.2, 1.1),
    new THREE.MeshBasicMaterial({ color })
  );
  band.position.y = 0.55;
  const topCap = new THREE.Mesh(
    new THREE.BoxGeometry(0.5, 0.12, 0.5),
    new THREE.MeshBasicMaterial({ color })
  );
  topCap.position.y = 1.1;
  group.add(box, band, topCap);
  return group;
}

/**
 * Directional Speed Boost Pad
 */
export function createSpeedPadMesh(dirX: number, dirZ: number): THREE.Group {
  const group = new THREE.Group();
  const pad = new THREE.Mesh(
    new THREE.BoxGeometry(2.2, 0.08, 3.0),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.3, metalness: 0.8 })
  );
  pad.position.y = 0.04;
  group.add(pad);
  [-0.75, 0, 0.75].forEach((cz) => {
    const chev = new THREE.Mesh(
      new THREE.ConeGeometry(0.42, 0.55, 3),
      new THREE.MeshBasicMaterial({ color: 0x22d3ee })
    );
    chev.rotation.x = Math.PI / 2;
    chev.scale.set(1.4, 0.2, 1);
    chev.position.set(0, 0.1, cz);
    group.add(chev);
  });
  group.rotation.y = Math.atan2(dirX, dirZ);
  return group;
}

/**
 * Colossal Act-Themed Sky Monument behind Combat Arenas
 */
export function createBiomeSkyMonumentMesh(actNumber: number, themeColor: number): THREE.Group {
  const group = new THREE.Group();
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x091122, roughness: 0.6, metalness: 0.5 });
  const glowMat = new THREE.MeshBasicMaterial({ color: themeColor });
  const ringMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.45 });

  if (actNumber % 3 === 0) {
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(5.5, 0), glowMat);
    const cage = new THREE.Mesh(new THREE.IcosahedronGeometry(7.2, 0), new THREE.MeshBasicMaterial({ color: themeColor, wireframe: true }));
    const ring = new THREE.Mesh(new THREE.TorusGeometry(9.5, 0.35, 8, 36), ringMat);
    group.add(core, cage, ring);
  } else if (actNumber % 2 === 0) {
    const ring1 = new THREE.Mesh(new THREE.TorusGeometry(8.8, 0.5, 10, 40), glowMat);
    const ring2 = new THREE.Mesh(new THREE.TorusGeometry(6.4, 0.32, 8, 32), ringMat);
    ring2.rotation.x = Math.PI / 3;
    const sphere = new THREE.Mesh(new THREE.SphereGeometry(2.8, 16, 12), darkMat);
    group.add(ring1, ring2, sphere);
  } else {
    [-4.2, 4.2].forEach((ox) => {
      const spire = new THREE.Mesh(new THREE.ConeGeometry(2.2, 14, 6), darkMat);
      spire.position.x = ox;
      const trim = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 12, 8), glowMat);
      trim.position.x = ox;
      group.add(spire, trim);
    });
    const halo = new THREE.Mesh(new THREE.TorusGeometry(6.5, 0.25, 8, 32), glowMat);
    halo.rotation.x = Math.PI / 2;
    group.add(halo);
  }
  return group;
}

/**
 * Quantum EMP Bomb Mesh
 */
export function createBombMesh(): THREE.Group {
  const group = new THREE.Group();

  const coreGeo = new THREE.SphereGeometry(0.3, 12, 12);
  const coreMat = new THREE.MeshStandardMaterial({
    color: 0xff3300,
    emissive: 0xff3300,
    emissiveIntensity: 1.5,
    roughness: 0.2,
  });
  const core = new THREE.Mesh(coreGeo, coreMat);
  group.add(core);

  const ringGeo = new THREE.TorusGeometry(0.42, 0.04, 8, 16);
  const ringMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    metalness: 0.9,
    roughness: 0.2,
  });
  const ring1 = new THREE.Mesh(ringGeo, ringMat);
  const ring2 = new THREE.Mesh(ringGeo, ringMat);
  ring2.rotation.y = Math.PI / 2;
  group.add(ring1);
  group.add(ring2);

  return group;
}

/**
 * Cyber Backdrop Cityscape (Distant holographic towers framed well behind 3D combat lanes)
 */
export function createCyberSkyline(): THREE.Group {
  const group = new THREE.Group();
  group.position.z = -34;

  const towerMat = new THREE.MeshStandardMaterial({
    color: 0x050914,
    roughness: 0.85,
    metalness: 0.2,
  });

  const windowColors = [0x00f0ff, 0xff007f, 0xf59e0b];

  for (let i = 0; i < 36; i++) {
    const w = 2.8 + (i % 4) * 0.9;
    const h = 14 + (i % 5) * 4.5;
    const d = 3.2 + (i % 3) * 1.1;
    const towerGeo = new THREE.BoxGeometry(w, h, d);
    const tower = new THREE.Mesh(towerGeo, towerMat);
    tower.position.set(-54 + i * 3.6, h / 2 - 9, -(i % 4) * 3.5);
    group.add(tower);

    const beaconGeo = new THREE.SphereGeometry(0.32, 6, 6);
    const beaconMat = new THREE.MeshBasicMaterial({
      color: windowColors[i % windowColors.length],
    });
    const beacon = new THREE.Mesh(beaconGeo, beaconMat);
    beacon.position.set(tower.position.x, h - 9, tower.position.z);
    group.add(beacon);
  }

  return group;
}

export interface HubStationMeta {
  id: HubInteractableId;
  title: string;
  actionLabel: string;
  subtitle: string;
  x: number;
  z: number;
  interactRadius: number;
  collisionRadius: number;
  npcGroup?: THREE.Group;
}

export interface HubColliderCircle {
  x: number;
  z: number;
  radius: number;
}

export interface HubAchievementHologramSlot {
  id: CyberAchievementId;
  def: CyberAchievementDef;
  x: number;
  z: number;
  rotY: number;
  unlocked: boolean;
  mount: THREE.Group;
  spinners: THREE.Object3D[];
  floaters: Array<{ obj: THREE.Object3D; baseY: number; speed: number; amp: number }>;
  tex: THREE.CanvasTexture | null;
}

export interface HubMapBuildResult {
  root: THREE.Group;
  stations: HubStationMeta[];
  colliders: HubColliderCircle[];
  clickables: THREE.Object3D[];
  animatedSpinners: THREE.Object3D[];
  animatedFloaters: Array<{ obj: THREE.Object3D; baseY: number; speed: number; amp: number }>;
  orbitDrones: Array<{ obj: THREE.Object3D; radius: number; height: number; speed: number; phase: number }>;
  achievementHolos: HubAchievementHologramSlot[];
  soccerBall: THREE.Group;
  basketball: THREE.Group;
  goalkeeperMesh: THREE.Group;
  goalTargetRing: THREE.Group;
  drivableHoverbike: THREE.Group;
  casinoBulbs: THREE.Mesh[];
  portalVortex: {
    group: THREE.Group;
    outerRing: THREE.Object3D;
    innerGyro: THREE.Object3D;
    vortexRings: THREE.Object3D[];
    warpDisc: THREE.Mesh;
  };
  entryBeam: {
    group: THREE.Group;
    core: THREE.Mesh;
    rings: THREE.Mesh[];
  };
  orbitalSkyRing: THREE.Group;
  shuttles: Array<{ obj: THREE.Group; radiusX: number; radiusZ: number; height: number; speed: number; phase: number }>;
  djSpotlights: THREE.Object3D[];
  djEqBars: Array<{ mesh: THREE.Mesh; baseY: number; phase: number; speed: number }>;
  hubJumpPads: Array<{ x: number; z: number; boostY: number; ring: THREE.Object3D }>;
  stuntRings: Array<{ id: number; x: number; y: number; z: number; ry: number; group: THREE.Group; cleared: boolean }>;
  shootingTargets: Array<{ id: number; baseX: number; baseY: number; baseZ: number; phase: number; cooldown: number; group: THREE.Group }>;
  soccerCourt: {
    cx: number;
    cz: number;
    halfW: number;
    halfD: number;
    goalHalfW: number;
    goalHeight: number;
  };
  basketCourt: {
    cx: number;
    cz: number;
    halfW: number;
    halfD: number;
    hoopWestX: number;
    hoopEastX: number;
    hoopY: number;
    hoopZ: number;
    rimRadius: number;
  };
  rcTrack: {
    cx: number;
    cz: number;
    halfWidth: number;
    avgSegLen: number;
    samples: Array<{ x: number; y: number; z: number; tx: number; ty: number; tz: number; nx: number; nz: number; s: number }>;
    obstacles: Array<{ x: number; y: number; z: number; radius: number; kind: 'CONE' | 'BARRIER' | 'DRUM'; mesh: THREE.Object3D }>;
    playerCar: THREE.Group;
    botCars: Array<{
      mesh: THREE.Group;
      name: string;
      colorHex: string;
      baseSpeed: number;
      laneOffset: number;
    }>;
    boostStrips: Array<{ s: number; x: number; y: number; z: number }>;
    boothExitPos: { x: number; z: number };
    boothAnchor: THREE.Group;
  };
  hubWalkables: Array<{ x: number; y: number; z: number; w: number; h: number; d: number }>;
  hubTeleporters: Array<{ id: string; x: number; z: number; targetX: number; targetZ: number; ring: THREE.Object3D }>;
  danceTiles: Array<{ x: number; z: number; halfSize: number; mesh: THREE.Mesh; lit: boolean; baseColor: number }>;
  petDog: THREE.Group;
  monorailTrain: THREE.Group;
  parkourChestMesh: THREE.Group;
  zenFish: Array<{ mesh: THREE.Group; phase: number; radiusX: number; radiusZ: number }>;
  wishingGlow: THREE.Object3D;
  disposables: { textures: THREE.Texture[] };
}

type HubNpcRole =
  | 'ARMORER'
  | 'COMMANDER'
  | 'MEDIC'
  | 'SHOEMAKER'
  | 'COACH'
  | 'DJ'
  | 'MECHANIC'
  | 'SPECTATOR'
  | 'DEALER'
  | 'GOALKEEPER'
  | 'BIOENGINEER'
  | 'BARISTA';

/**
 * Procedural Composite Articulated NPC Character (bottom-center grounded pivot at y=0)
 */
export function createHubNpcMesh(role: HubNpcRole, includeBeacon = true): THREE.Group {
  const paletteMap: Record<
    HubNpcRole,
    { primary: number; secondary: number; undersuit: number; skin: number; glow: number; helmet: number; shoeP?: number; shoeG?: number }
  > = {
    ARMORER: { primary: 0xf59e0b, secondary: 0x1e293b, undersuit: 0x171b26, skin: 0xe2b18e, glow: 0xfbbf24, helmet: 0xb45309 },
    COMMANDER: { primary: 0x2563eb, secondary: 0x0f172a, undersuit: 0x0b1322, skin: 0xf1c7a7, glow: 0x00f0ff, helmet: 0x1e3a8a },
    MEDIC: { primary: 0x10b981, secondary: 0xe2e8f0, undersuit: 0x0f2924, skin: 0xf6d5be, glow: 0x34d399, helmet: 0x059669 },
    SHOEMAKER: { primary: 0xec4899, secondary: 0x0f172a, undersuit: 0x1e1b4b, skin: 0xf1c2a0, glow: 0x00f0ff, helmet: 0xdb2777, shoeP: 0x00f0ff, shoeG: 0xff007f },
    COACH: { primary: 0xf97316, secondary: 0x0f172a, undersuit: 0x172554, skin: 0xd99e78, glow: 0xfacc15, helmet: 0xea580c, shoeP: 0xfacc15, shoeG: 0x38bdf8 },
    DJ: { primary: 0x8b5cf6, secondary: 0x0f172a, undersuit: 0x1e1b4b, skin: 0xe6b89c, glow: 0xd946ef, helmet: 0x7c3aed },
    MECHANIC: { primary: 0x0ea5e9, secondary: 0x334155, undersuit: 0x0f172a, skin: 0xe2b18e, glow: 0x38bdf8, helmet: 0x0284c7 },
    SPECTATOR: { primary: 0x475569, secondary: 0x1e293b, undersuit: 0x0f172a, skin: 0xe8be9e, glow: 0x38bdf8, helmet: 0x334155 },
    DEALER: { primary: 0xe11d48, secondary: 0x0f172a, undersuit: 0x18181b, skin: 0xf1c7a7, glow: 0xfacc15, helmet: 0xfacc15, shoeP: 0xfacc15, shoeG: 0xf43f5e },
    GOALKEEPER: { primary: 0xfacc15, secondary: 0x0f172a, undersuit: 0x064e3b, skin: 0xe2b18e, glow: 0x34d399, helmet: 0x10b981, shoeP: 0x10b981, shoeG: 0xfacc15 },
    BIOENGINEER: { primary: 0x10b981, secondary: 0x0f172a, undersuit: 0x064e3b, skin: 0xe2b18e, glow: 0x00f0ff, helmet: 0x059669, shoeP: 0x00f0ff, shoeG: 0x34d399 },
    BARISTA: { primary: 0xf59e0b, secondary: 0x78350f, undersuit: 0x292524, skin: 0xf1c7a7, glow: 0xfde047, helmet: 0xd97706, shoeP: 0xf59e0b, shoeG: 0xfef08a },
  };
  const palette = paletteMap[role];

  const { group, rig } = buildArticulatedHumanoid({
    primaryColor: palette.primary,
    secondaryColor: palette.secondary,
    undersuitColor: palette.undersuit,
    skinColor: palette.skin,
    glowColor: palette.glow,
    helmetColor: palette.helmet,
    metalColor: 0x475569,
    shoePrimaryColor: palette.shoeP,
    shoeSoleGlowColor: palette.shoeG,
    role,
  });
  group.name = `hub-npc-${role.toLowerCase()}`;

  // Role natural resting arm posture
  if (role === 'COMMANDER' || role === 'COACH') {
    rig.leftArm.rotation.x = -0.35;
    rig.leftForearm.rotation.x = -0.75;
    rig.rightArm.rotation.x = 0.08;
    rig.rightForearm.rotation.x = -0.25;
  } else if (role === 'ARMORER' || role === 'MECHANIC' || role === 'SHOEMAKER' || role === 'DEALER') {
    rig.rightArm.rotation.x = -0.22;
    rig.rightForearm.rotation.x = -0.65;
    rig.leftArm.rotation.x = -0.1;
    rig.leftForearm.rotation.x = -0.3;
  } else if (role === 'GOALKEEPER') {
    rig.leftArm.rotation.x = -0.75;
    rig.leftArm.rotation.z = 0.35;
    rig.rightArm.rotation.x = -0.75;
    rig.rightArm.rotation.z = -0.35;
  } else if (role === 'DJ') {
    rig.rightArm.rotation.x = -0.45;
    rig.rightForearm.rotation.x = -0.8;
    rig.leftArm.rotation.x = -0.45;
    rig.leftForearm.rotation.x = -0.8;
  } else {
    rig.rightArm.rotation.x = -0.28;
    rig.rightForearm.rotation.x = -0.6;
    rig.leftArm.rotation.x = -0.12;
    rig.leftForearm.rotation.x = -0.4;
  }

  if (includeBeacon) {
    const markerMat = new THREE.MeshStandardMaterial({
      color: palette.glow,
      emissive: palette.glow,
      emissiveIntensity: 1.4,
      roughness: 0.15,
    });
    const marker = new THREE.Mesh(new THREE.OctahedronGeometry(0.19, 0), markerMat);
    marker.name = 'npc-beacon';
    marker.position.set(0, 2.85, 0);
    group.add(marker);
    rig.beacon = marker;
  }

  group.add(createContactShadow(0.8, 0.45));
  group.userData.rig = rig;
  group.userData.npcRole = role;
  group.userData.interactAnimTimer = 0;

  return group;
}

function createCyberPlazaFloorTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#07111e';
  ctx.fillRect(0, 0, 512, 512);

  // Fine technical plating grid
  ctx.strokeStyle = 'rgba(0, 240, 255, 0.14)';
  ctx.lineWidth = 2;
  const step = 64;
  for (let i = 0; i <= 512; i += step) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 512);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(512, i);
    ctx.stroke();
  }

  ctx.fillStyle = 'rgba(56, 189, 248, 0.24)';
  for (let x = 32; x < 512; x += step) {
    for (let y = 32; y < 512; y += step) {
      ctx.fillRect(x - 2, y - 2, 4, 4);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(34, 34);
  tex.anisotropy = Math.max(1, maxAnisotropy);
  return tex;
}

function createSoccerPitchTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 704;
  const ctx = canvas.getContext('2d')!;

  // Alternating mowed emerald cyber-turf stripes
  const stripes = 10;
  const sw = canvas.width / stripes;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#0d5e3a' : '#0a4d2f';
    ctx.fillRect(i * sw, 0, sw, canvas.height);
  }

  // Crisp white chalk pitch lines
  ctx.strokeStyle = 'rgba(240, 253, 250, 0.92)';
  ctx.lineWidth = 8;
  const pad = 28;
  const pw = canvas.width - pad * 2;
  const ph = canvas.height - pad * 2;
  ctx.strokeRect(pad, pad, pw, ph);

  // Halfway line & Center circle
  ctx.beginPath();
  ctx.moveTo(canvas.width / 2, pad);
  ctx.lineTo(canvas.width / 2, canvas.height - pad);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(canvas.width / 2, canvas.height / 2, 96, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(canvas.width / 2, canvas.height / 2, 10, 0, Math.PI * 2);
  ctx.fill();

  // Left & Right Penalty Boxes
  const boxW = 148;
  const boxH = 310;
  ctx.strokeRect(pad, canvas.height / 2 - boxH / 2, boxW, boxH);
  ctx.strokeRect(canvas.width - pad - boxW, canvas.height / 2 - boxH / 2, boxW, boxH);

  // Goal areas
  ctx.strokeRect(pad, canvas.height / 2 - 90, 56, 180);
  ctx.strokeRect(canvas.width - pad - 56, canvas.height / 2 - 90, 56, 180);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.max(1, maxAnisotropy);
  return tex;
}

function createBasketballCourtTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 704;
  const ctx = canvas.getContext('2d')!;

  // Polished Cyber-Maple Hardwood Plank Gradient
  ctx.fillStyle = '#9a5b25';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  for (let y = 0; y < canvas.height; y += 22) {
    ctx.fillStyle = (y / 22) % 2 === 0 ? 'rgba(255,215,155,0.08)' : 'rgba(60,25,5,0.1)';
    ctx.fillRect(0, y, canvas.width, 22);
  }

  const pad = 26;
  const pw = canvas.width - pad * 2;
  const ph = canvas.height - pad * 2;

  // Deep cyber-navy painted keys & center circle
  ctx.fillStyle = '#0f294a';
  const keyW = 185;
  const keyH = 220;
  ctx.fillRect(pad, canvas.height / 2 - keyH / 2, keyW, keyH);
  ctx.fillRect(canvas.width - pad - keyW, canvas.height / 2 - keyH / 2, keyW, keyH);

  ctx.beginPath();
  ctx.arc(canvas.width / 2, canvas.height / 2, 84, 0, Math.PI * 2);
  ctx.fill();

  // Crisp court markings
  ctx.strokeStyle = '#fef3c7';
  ctx.lineWidth = 8;
  ctx.strokeRect(pad, pad, pw, ph);

  ctx.beginPath();
  ctx.moveTo(canvas.width / 2, pad);
  ctx.lineTo(canvas.width / 2, canvas.height - pad);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(canvas.width / 2, canvas.height / 2, 84, 0, Math.PI * 2);
  ctx.stroke();

  // Key outlines & Free-throw circles
  ctx.strokeRect(pad, canvas.height / 2 - keyH / 2, keyW, keyH);
  ctx.strokeRect(canvas.width - pad - keyW, canvas.height / 2 - keyH / 2, keyW, keyH);

  ctx.beginPath();
  ctx.arc(pad + keyW, canvas.height / 2, 74, -Math.PI / 2, Math.PI / 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(canvas.width - pad - keyW, canvas.height / 2, 74, Math.PI / 2, -Math.PI / 2);
  ctx.stroke();

  // 3-Point Arcs
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.arc(pad + 55, canvas.height / 2, 238, -Math.PI * 0.44, Math.PI * 0.44);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(canvas.width - pad - 55, canvas.height / 2, 238, Math.PI * 0.56, Math.PI * 1.44);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.max(1, maxAnisotropy);
  return tex;
}

function createSoccerBallMesh(): { group: THREE.Group; tex: THREE.CanvasTexture } {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, 256, 128);
  ctx.fillStyle = '#0f172a';
  const spots = [
    [32, 32], [96, 32], [160, 32], [224, 32],
    [64, 64], [128, 64], [192, 64],
    [32, 96], [96, 96], [160, 96], [224, 96],
  ];
  spots.forEach(([sx, sy]) => {
    ctx.beginPath();
    ctx.arc(sx, sy, 14, 0, Math.PI * 2);
    ctx.fill();
  });
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;

  const group = new THREE.Group();
  const sphere = new THREE.Mesh(
    new THREE.SphereGeometry(0.38, 18, 14),
    new THREE.MeshStandardMaterial({ map: tex, roughness: 0.45, metalness: 0.1 })
  );
  sphere.castShadow = true;
  group.add(sphere);
  group.userData.sphere = sphere;
  return { group, tex };
}

function createBasketballMesh(): { group: THREE.Group; tex: THREE.CanvasTexture } {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#ea580c';
  ctx.fillRect(0, 0, 256, 128);
  ctx.strokeStyle = '#1c1917';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(0, 64);
  ctx.lineTo(256, 64);
  ctx.moveTo(64, 0);
  ctx.lineTo(64, 128);
  ctx.moveTo(192, 0);
  ctx.lineTo(192, 128);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;

  const group = new THREE.Group();
  const sphere = new THREE.Mesh(
    new THREE.SphereGeometry(0.34, 18, 14),
    new THREE.MeshStandardMaterial({ map: tex, roughness: 0.62, metalness: 0.06 })
  );
  sphere.castShadow = true;
  group.add(sphere);
  group.userData.sphere = sphere;
  return { group, tex };
}

function createCyberTreeMesh(accentColor = 0x10b981): THREE.Group {
  const tree = new THREE.Group();
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.65, metalness: 0.4 });
  const leafMat = new THREE.MeshStandardMaterial({
    color: accentColor,
    emissive: accentColor,
    emissiveIntensity: 0.35,
    roughness: 0.4,
    metalness: 0.2,
  });

  const planter = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.86, 0.36, 8), trunkMat);
  planter.position.y = 0.18;
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.24, 2.2, 8), trunkMat);
  trunk.position.y = 1.3;
  tree.add(planter, trunk);

  const canopy1 = new THREE.Mesh(new THREE.ConeGeometry(1.15, 1.35, 7), leafMat);
  canopy1.position.y = 2.65;
  const canopy2 = new THREE.Mesh(new THREE.ConeGeometry(0.85, 1.15, 7), leafMat);
  canopy2.position.y = 3.45;
  tree.add(canopy1, canopy2, createContactShadow(0.95, 0.4));
  return tree;
}

function createCyberBenchMesh(glowColor = 0x00f0ff): THREE.Group {
  const bench = new THREE.Group();
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.45, metalness: 0.8 });
  const padMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.6, metalness: 0.3 });
  const glowMat = new THREE.MeshBasicMaterial({ color: glowColor });

  const seat = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.14, 0.65), padMat);
  seat.position.y = 0.48;
  const back = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.46, 0.12), padMat);
  back.position.set(0, 0.78, -0.27);
  back.rotation.x = -0.15;
  const trim = new THREE.Mesh(new THREE.BoxGeometry(2.12, 0.05, 0.68), glowMat);
  trim.position.y = 0.41;
  [-0.85, 0.85].forEach((lx) => {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.46, 0.56), frameMat);
    leg.position.set(lx, 0.23, 0);
    bench.add(leg);
  });
  bench.add(seat, back, trim);
  return bench;
}

function createShoeDisplaySculpture(upperColor: number, soleColor: number, scale = 1.0): THREE.Group {
  const shoe = new THREE.Group();
  const upperMat = new THREE.MeshStandardMaterial({ color: upperColor, roughness: 0.25, metalness: 0.7 });
  const soleMat = new THREE.MeshStandardMaterial({
    color: soleColor,
    emissive: soleColor,
    emissiveIntensity: 1.1,
    roughness: 0.15,
  });
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.22, 0.56), upperMat);
  body.position.set(0, 0.16, 0);
  const ankle = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.2, 0.24), upperMat);
  ankle.position.set(0, 0.3, -0.14);
  const toe = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.14, 0.22), upperMat);
  toe.position.set(0, 0.12, 0.32);
  const sole = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.07, 0.76), soleMat);
  sole.position.set(0, 0.035, 0.08);
  shoe.add(body, ankle, toe, sole);
  shoe.scale.setScalar(scale);
  return shoe;
}

function createCyberHoverbikeMesh(bodyColor: number, glowColor: number): THREE.Group {
  const bike = new THREE.Group();
  const hullMat = new THREE.MeshStandardMaterial({ color: bodyColor, roughness: 0.24, metalness: 0.88 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.45, metalness: 0.85 });
  const glowMat = new THREE.MeshStandardMaterial({
    color: glowColor,
    emissive: glowColor,
    emissiveIntensity: 1.5,
  });

  const chassis = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.42, 2.35), hullMat);
  chassis.position.set(0, 0.65, 0);
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.36, 0.95, 6), hullMat);
  nose.rotation.x = Math.PI / 2;
  nose.position.set(0, 0.68, 1.52);
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.18, 0.82), darkMat);
  seat.position.set(0, 0.92, -0.25);
  const handle = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.08, 0.12), darkMat);
  handle.position.set(0, 1.05, 0.55);

  [-0.78, 0.82].forEach((pz) => {
    const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.48, 0.12, 12), glowMat);
    pad.position.set(0, 0.18, pz);
    bike.add(pad);
  });

  const flameMat = new THREE.MeshBasicMaterial({
    color: glowColor,
    transparent: true,
    opacity: 0.82,
    depthWrite: false,
  });
  const flames: THREE.Mesh[] = [];
  [-0.18, 0.18].forEach((fx) => {
    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.72, 8), flameMat);
    flame.rotation.x = -Math.PI / 2;
    flame.position.set(fx, 0.62, -1.42);
    bike.add(flame);
    flames.push(flame);
  });
  bike.userData.flames = flames;

  bike.add(chassis, nose, seat, handle, createContactShadow(1.4, 0.45));
  return bike;
}

/**
 * Procedural High-Contrast Storefront Neon Billboard Signboard (CanvasTexture)
 */
function createStorefrontSignMesh(
  title: string,
  subtitle: string,
  accentHex: string,
  bgHex: string,
  maxAnisotropy: number,
  width = 5.4,
  height = 1.2
): { mesh: THREE.Mesh; tex: THREE.CanvasTexture } {
  const canvas = document.createElement('canvas');
  canvas.width = 768;
  canvas.height = 192;
  const ctx = canvas.getContext('2d')!;

  // Dark metallic sign backing
  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Subtle diagonal hazard/tech stripes along bottom
  ctx.fillStyle = 'rgba(255,255,255,0.04)';
  for (let i = -192; i < canvas.width; i += 32) {
    ctx.beginPath();
    ctx.moveTo(i, canvas.height);
    ctx.lineTo(i + 18, canvas.height - 26);
    ctx.lineTo(i + 30, canvas.height - 26);
    ctx.lineTo(i + 12, canvas.height);
    ctx.closePath();
    ctx.fill();
  }

  // Glowing frame border
  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 8;
  ctx.strokeRect(10, 10, canvas.width - 20, canvas.height - 20);
  ctx.strokeStyle = 'rgba(255,255,255,0.28)';
  ctx.lineWidth = 2;
  ctx.strokeRect(20, 20, canvas.width - 40, canvas.height - 40);

  // Main Headline
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = accentHex;
  ctx.shadowBlur = 16;
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 50px "Chakra Petch", "Segoe UI", sans-serif';
  ctx.fillText(title, canvas.width / 2, 74);

  // Subtitle Strip
  ctx.shadowBlur = 6;
  ctx.fillStyle = accentHex;
  ctx.font = '700 25px "JetBrains Mono", monospace';
  ctx.fillText(subtitle, canvas.width / 2, 134);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.max(1, maxAnisotropy);

  const signGroupMesh = new THREE.Mesh(
    new THREE.BoxGeometry(width, height, 0.22),
    [
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.4, metalness: 0.8 }),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.4, metalness: 0.8 }),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.4, metalness: 0.8 }),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.4, metalness: 0.8 }),
      new THREE.MeshBasicMaterial({ map: tex }),
      new THREE.MeshBasicMaterial({ map: tex }),
    ]
  );
  return { mesh: signGroupMesh, tex };
}

/**
 * Procedural 3D Floating Achievement Hologram Monument (Pedestal + Volumetric Beam + Emblem + Canvas Plaque)
 */
export function createAchievementHologramVisual(
  def: CyberAchievementDef,
  unlocked: boolean,
  maxAnisotropy = 4
): {
  visual: THREE.Group;
  spinners: THREE.Object3D[];
  floaters: Array<{ obj: THREE.Object3D; baseY: number; speed: number; amp: number }>;
  tex: THREE.CanvasTexture | null;
} {
  const visual = new THREE.Group();
  const spinners: THREE.Object3D[] = [];
  const floaters: Array<{ obj: THREE.Object3D; baseY: number; speed: number; amp: number }> = [];
  let tex: THREE.CanvasTexture | null = null;

  const baseMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.32,
    metalness: 0.86,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: unlocked ? def.hologramColor : 0x334155,
    emissive: unlocked ? def.hologramColor : 0x0f172a,
    emissiveIntensity: unlocked ? 1.4 : 0.18,
    roughness: 0.2,
    metalness: 0.75,
  });

  // Octagonal projector pedestal
  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.76, 0.34, 8), baseMat);
  plinth.position.y = 0.17;
  const ringCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.66, 0.68, 0.07, 16), trimMat);
  ringCollar.position.y = 0.34;
  const lens = new THREE.Mesh(
    new THREE.CylinderGeometry(0.42, 0.48, 0.05, 16),
    new THREE.MeshBasicMaterial({ color: unlocked ? def.hologramColor : 0x1e293b })
  );
  lens.position.y = 0.37;
  const floorHalo = new THREE.Mesh(
    new THREE.RingGeometry(0.78, 0.92, 24),
    new THREE.MeshBasicMaterial({
      color: unlocked ? def.hologramColor : 0x334155,
      transparent: true,
      opacity: unlocked ? 0.62 : 0.2,
      side: THREE.DoubleSide,
    })
  );
  floorHalo.rotation.x = -Math.PI / 2;
  floorHalo.position.y = 0.032;

  visual.add(plinth, ringCollar, lens, floorHalo, createContactShadow(0.95, 0.4));

  if (!unlocked) {
    // Locked standby ghost wireframe prism
    const ghost = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.36, 0),
      new THREE.MeshBasicMaterial({
        color: 0x475569,
        wireframe: true,
        transparent: true,
        opacity: 0.32,
      })
    );
    ghost.position.y = 1.15;
    visual.add(ghost);
    spinners.push(ghost);
    floaters.push({ obj: ghost, baseY: 1.15, speed: 1.6, amp: 0.08 });
    return { visual, spinners, floaters, tex: null };
  }

  // Volumetric Hologram Projection Beam Cone
  const beamMat = new THREE.MeshBasicMaterial({
    color: def.hologramColor,
    transparent: true,
    opacity: 0.14,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(1.02, 0.36, 2.5, 20, 1, true), beamMat);
  beam.position.y = 1.62;
  visual.add(beam);

  // Floating 3D Holographic Emblem Group
  const emblem = new THREE.Group();
  emblem.position.y = 1.68;

  const holoMat = new THREE.MeshStandardMaterial({
    color: def.hologramColor,
    emissive: def.hologramColor,
    emissiveIntensity: 1.25,
    transparent: true,
    opacity: 0.78,
    roughness: 0.15,
    metalness: 0.35,
  });
  const wireMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    wireframe: true,
    transparent: true,
    opacity: 0.38,
  });
  const ringHoloMat = new THREE.MeshBasicMaterial({
    color: def.hologramColor,
    transparent: true,
    opacity: 0.85,
  });

  // Outer gyro ring common to unlocked holograms
  const gyroRing = new THREE.Mesh(new THREE.TorusGeometry(0.66, 0.032, 8, 28), ringHoloMat);
  gyroRing.rotation.x = Math.PI * 0.36;
  emblem.add(gyroRing);

  switch (def.emblemKind) {
    case 'CROSSHAIR': {
      const outer = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.045, 8, 24), holoMat);
      const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), holoMat);
      emblem.add(outer, core);
      [0, Math.PI / 2, Math.PI, Math.PI * 1.5].forEach((a) => {
        const fin = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.24, 0.06), wireMat);
        fin.position.set(Math.cos(a) * 0.44, Math.sin(a) * 0.44, 0);
        fin.rotation.z = a + Math.PI / 2;
        emblem.add(fin);
      });
      break;
    }
    case 'GUARDIAN_COIL': {
      const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 0.65, 8), holoMat);
      const coil1 = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.04, 8, 20), wireMat);
      coil1.rotation.x = Math.PI / 2;
      coil1.position.y = 0.18;
      const coil2 = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.04, 8, 20), wireMat);
      coil2.rotation.x = Math.PI / 2;
      coil2.position.y = -0.18;
      emblem.add(cyl, coil1, coil2);
      break;
    }
    case 'BOSS_CROWN': {
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.38, 0.18, 12, 1, true), holoMat);
      band.position.y = -0.12;
      const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), wireMat);
      gem.position.y = 0.22;
      emblem.add(band, gem);
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        const spike = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.36, 4), holoMat);
        spike.position.set(Math.cos(a) * 0.36, 0.12, Math.sin(a) * 0.36);
        emblem.add(spike);
      }
      break;
    }
    case 'SERAPH_WINGS': {
      const spire = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), holoMat);
      spire.scale.set(0.8, 1.5, 0.8);
      const halo = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.035, 8, 24), wireMat);
      halo.position.y = 0.42;
      halo.rotation.x = Math.PI / 2;
      emblem.add(spire, halo);
      [-1, 1].forEach((side) => {
        const wing1 = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.14, 0.06), holoMat);
        wing1.position.set(side * 0.46, 0.14, 0);
        wing1.rotation.z = side * 0.42;
        const wing2 = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.12, 0.06), wireMat);
        wing2.position.set(side * 0.4, -0.1, 0);
        wing2.rotation.z = side * 0.18;
        emblem.add(wing1, wing2);
      });
      break;
    }
    case 'STAR_PYRAMID': {
      const pTop = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.55, 4), holoMat);
      pTop.position.y = 0.14;
      const pBot = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.55, 4), wireMat);
      pBot.rotation.x = Math.PI;
      pBot.rotation.y = Math.PI / 4;
      pBot.position.y = -0.14;
      emblem.add(pTop, pBot);
      break;
    }
    case 'HELIX_TROPHY': {
      const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.14, 0.44, 12), holoMat);
      cup.position.y = 0.06;
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.24, 0.26, 10), holoMat);
      stem.position.y = -0.28;
      const orb = new THREE.Mesh(new THREE.IcosahedronGeometry(0.18, 0), wireMat);
      orb.position.y = 0.42;
      emblem.add(cup, stem, orb);
      break;
    }
    case 'STADIUM_SPHERE': {
      const ball = new THREE.Mesh(new THREE.IcosahedronGeometry(0.34, 1), holoMat);
      const wire = new THREE.Mesh(new THREE.IcosahedronGeometry(0.38, 1), wireMat);
      const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.032, 8, 24), ringHoloMat);
      hoop.rotation.y = Math.PI / 3;
      emblem.add(ball, wire, hoop);
      break;
    }
    case 'ROYAL_DIAMOND': {
      const top = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.42, 0.2, 6), holoMat);
      top.position.y = 0.2;
      const bot = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.52, 6), holoMat);
      bot.rotation.x = Math.PI;
      bot.position.y = -0.16;
      const frame = new THREE.Mesh(new THREE.OctahedronGeometry(0.46, 0), wireMat);
      emblem.add(top, bot, frame);
      break;
    }
    case 'DNA_RING': {
      const r1 = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.055, 8, 24), holoMat);
      r1.rotation.y = Math.PI / 4;
      const r2 = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.055, 8, 24), wireMat);
      r2.rotation.y = -Math.PI / 4;
      const nuc = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 10), holoMat);
      emblem.add(r1, r2, nuc);
      break;
    }
    case 'REALITY_PRISM':
    default: {
      const prism = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.62, 3), holoMat);
      const cage = new THREE.Mesh(new THREE.IcosahedronGeometry(0.5, 0), wireMat);
      const halo = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.03, 8, 28), ringHoloMat);
      halo.rotation.x = Math.PI / 2;
      emblem.add(prism, cage, halo);
      break;
    }
  }

  visual.add(emblem);
  spinners.push(emblem);
  floaters.push({ obj: emblem, baseY: 1.68, speed: 2.2, amp: 0.14 });

  // Floating Holographic CanvasTexture Nameplate Plaque
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 160;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = 'rgba(6, 14, 28, 0.78)';
  ctx.fillRect(10, 10, canvas.width - 20, canvas.height - 20);
  ctx.strokeStyle = def.accentHex;
  ctx.lineWidth = 6;
  ctx.strokeRect(10, 10, canvas.width - 20, canvas.height - 20);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = def.accentHex;
  ctx.font = '800 24px "JetBrains Mono", monospace';
  ctx.fillText(`LOGRO CYBER · +${def.rewardCoins}`, canvas.width / 2, 46);

  ctx.shadowColor = def.accentHex;
  ctx.shadowBlur = 12;
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 34px "Chakra Petch", "Segoe UI", sans-serif';
  ctx.fillText(def.title.toUpperCase(), canvas.width / 2, 104);

  tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.max(1, maxAnisotropy);

  const plaque = new THREE.Mesh(
    new THREE.PlaneGeometry(2.15, 0.68),
    new THREE.MeshBasicMaterial({
      map: tex,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );
  plaque.position.y = 2.75;
  visual.add(plaque);
  floaters.push({ obj: plaque, baseY: 2.75, speed: 2.2, amp: 0.11 });

  return { visual, spinners, floaters, tex };
}

/**
 * Complete Playable 3D Hub Map (Expanded Mega Orbital Sanctuary Plaza with Shoe Shop,
 * Playable Soccer & Basketball Courts, 6 Interactive NPCs, Logros Cyber Holograms & Rich Cyber Decorations)
 */
export function buildHubMapScene(
  nextSector: number,
  themeColor = 0x00f0ff,
  maxAnisotropy = 4,
  unlockedAchievements: CyberAchievementId[] = [],
  rcUpgrades?: RcUpgrades
): HubMapBuildResult {
  const root = new THREE.Group();
  root.name = 'hub-map-root';

  const clickables: THREE.Object3D[] = [];
  const colliders: HubColliderCircle[] = [];
  const animatedSpinners: THREE.Object3D[] = [];
  const animatedFloaters: Array<{ obj: THREE.Object3D; baseY: number; speed: number; amp: number }> = [];
  const orbitDrones: Array<{ obj: THREE.Object3D; radius: number; height: number; speed: number; phase: number }> = [];
  const disposableTextures: THREE.Texture[] = [];

  // 1. Extended Cyber Ground Deck (extends far into horizon fog)
  const floorTex = createCyberPlazaFloorTexture(maxAnisotropy);
  disposableTextures.push(floorTex);
  const deck = new THREE.Mesh(
    new THREE.CircleGeometry(310, 64),
    new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.72, metalness: 0.35 })
  );
  deck.rotation.x = -Math.PI / 2;
  deck.receiveShadow = true;
  root.add(deck);

  // Mega Sanctuary Plaza (Expanded Radius 132.0m for Full-Lobby Perimeter RC Circuit)
  const plazaMat = new THREE.MeshStandardMaterial({
    color: 0x0b192c,
    roughness: 0.45,
    metalness: 0.65,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const plaza = new THREE.Mesh(new THREE.CylinderGeometry(132.0, 134.0, 0.08, 64), plazaMat);
  plaza.position.y = -0.02;
  plaza.receiveShadow = true;
  root.add(plaza);

  const plazaRing = new THREE.Mesh(
    new THREE.RingGeometry(131.2, 131.95, 64),
    new THREE.MeshBasicMaterial({ color: 0x00f0ff })
  );
  plazaRing.rotation.x = -Math.PI / 2;
  plazaRing.position.y = 0.03;
  root.add(plazaRing);

  // Outer Hoverbike Speedway Loop Track (r = 108.0..113.0m)
  const speedwayRing = new THREE.Mesh(
    new THREE.RingGeometry(108.0, 113.0, 64),
    new THREE.MeshBasicMaterial({ color: 0x0f172a, transparent: true, opacity: 0.82, side: THREE.DoubleSide })
  );
  speedwayRing.rotation.x = -Math.PI / 2;
  speedwayRing.position.y = 0.026;
  const speedwayBorderIn = new THREE.Mesh(
    new THREE.RingGeometry(107.8, 108.05, 64),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.5 })
  );
  speedwayBorderIn.rotation.x = -Math.PI / 2;
  speedwayBorderIn.position.y = 0.03;
  const speedwayBorderOut = new THREE.Mesh(
    new THREE.RingGeometry(112.95, 113.2, 64),
    new THREE.MeshBasicMaterial({ color: 0xf43f5e, transparent: true, opacity: 0.5 })
  );
  speedwayBorderOut.rotation.x = -Math.PI / 2;
  speedwayBorderOut.position.y = 0.03;
  root.add(speedwayRing, speedwayBorderIn, speedwayBorderOut);

  // Inner Plaza Golden Orbit Ring
  const innerPlazaRing = new THREE.Mesh(
    new THREE.RingGeometry(11.6, 11.82, 48),
    new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.34 })
  );
  innerPlazaRing.rotation.x = -Math.PI / 2;
  innerPlazaRing.position.set(0, 0.029, -2.0);
  root.add(innerPlazaRing);

  // Glowing Guide Avenues Connecting All Mega-Plaza Districts
  const pathMat = new THREE.MeshBasicMaterial({ color: 0x0ea5e9, transparent: true, opacity: 0.28 });
  const addPathStrip = (x: number, z: number, w: number, d: number, color = 0x0ea5e9) => {
    const strip = new THREE.Mesh(
      new THREE.PlaneGeometry(w, d),
      color === 0x0ea5e9 ? pathMat : new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.28 })
    );
    strip.rotation.x = -Math.PI / 2;
    strip.position.set(x, 0.028, z);
    root.add(strip);
  };
  addPathStrip(0, -10.5, 3.0, 39); // North-South central promenade
  addPathStrip(0, -2.0, 42, 2.5);  // West-East avenue
  addPathStrip(0, 21.5, 24, 2.5, 0x10b981); // South Sports Avenue
  addPathStrip(0, -14.5, 38, 2.3); // Mid-North Wing Avenue
  addPathStrip(0, -25.0, 34, 2.3, 0xf43f5e); // Casino & VIP North Avenue
  addPathStrip(28.5, -3.5, 13, 2.5, 0x00f0ff); // Avenue to East RC Speedway
  addPathStrip(-31.5, -13.0, 21, 2.4, 0x38bdf8); // Avenue to Story Observatory & Zen Pond
  addPathStrip(-33.0, 15.0, 20, 2.4, 0xfacc15); // Avenue to Parkour Tower
  addPathStrip(22.5, -29.0, 12, 2.2, 0xf59e0b); // Avenue to Nexo Café
  addPathStrip(0, 34.0, 3.0, 18, 0xfacc15); // South Memorial Avenue

  // Illuminated Boulevard Neon Entrance Arches
  const addAvenueArch = (x: number, z: number, ry: number, col: number) => {
    const arch = new THREE.Group();
    arch.position.set(x, 0, z);
    arch.rotation.y = ry;
    const frameMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.35, metalness: 0.85 });
    const glowMat = new THREE.MeshBasicMaterial({ color: col });
    [-2.4, 2.4].forEach((px) => {
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.28, 4.2, 0.34), frameMat);
      p.position.set(px, 2.1, 0);
      const strip = new THREE.Mesh(new THREE.BoxGeometry(0.08, 3.8, 0.36), glowMat);
      strip.position.set(px * 0.92, 2.1, 0);
      arch.add(p, strip);
    });
    const top = new THREE.Mesh(new THREE.BoxGeometry(5.3, 0.32, 0.36), frameMat);
    top.position.y = 4.25;
    const topGlow = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.1, 0.4), glowMat);
    topGlow.position.y = 4.1;
    arch.add(top, topGlow);
    root.add(arch);
  };
  addAvenueArch(0, -12.5, 0, 0x00f0ff);
  addAvenueArch(0, 9.6, 0, 0x10b981);
  addAvenueArch(-11.8, -2.0, Math.PI / 2, 0xec4899);
  addAvenueArch(11.8, -2.0, Math.PI / 2, 0xa855f7);
  addAvenueArch(29.0, -3.5, Math.PI / 2, 0xfacc15);
  addAvenueArch(-30.0, 15.0, Math.PI / 2, 0x10b981);

  // Perimeter Bollards & Energy Railings (Radius 120.5m)
  const bollardDarkMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4, metalness: 0.8 });
  const bollardGlowMat = new THREE.MeshStandardMaterial({
    color: 0x10b981,
    emissive: 0x10b981,
    emissiveIntensity: 1.0,
  });
  for (let i = 0; i < 64; i++) {
    const angle = (i / 64) * Math.PI * 2;
    const rx = Math.cos(angle) * 120.5;
    const rz = Math.sin(angle) * 120.5;
    const bollard = new THREE.Group();
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.38, 1.8, 8), bollardDarkMat);
    post.position.y = 0.9;
    const cap = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), bollardGlowMat);
    cap.position.y = 2.0;
    bollard.add(post, cap, createContactShadow(0.65, 0.4));
    bollard.position.set(rx, 0, rz);
    root.add(bollard);
  }

  // Distant Outer Horizon Monoliths
  const monolithMat = new THREE.MeshStandardMaterial({ color: 0x050b18, roughness: 0.8, metalness: 0.25 });
  for (let i = 0; i < 48; i++) {
    const angle = (i / 48) * Math.PI * 2;
    const dist = 142 + (i % 3) * 16;
    const h = 26 + (i % 4) * 10;
    const tower = new THREE.Mesh(new THREE.BoxGeometry(6.2, h, 6.2), monolithMat);
    tower.position.set(Math.cos(angle) * dist, h / 2 - 0.5, Math.sin(angle) * dist);
    root.add(tower);

    const lightCap = new THREE.Mesh(
      new THREE.BoxGeometry(6.3, 0.5, 6.3),
      new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? 0x00f0ff : themeColor })
    );
    lightCap.position.set(tower.position.x, h - 1.2, tower.position.z);
    root.add(lightCap);
  }

  const registerClickable = (target: THREE.Object3D, id: HubInteractableId) => {
    target.traverse((child) => {
      child.userData.interactId = id;
    });
    clickables.push(target);
  };

  const shopMetalMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.4, metalness: 0.8 });
  const shopGoldMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    emissive: 0xd97706,
    emissiveIntensity: 0.65,
    roughness: 0.2,
    metalness: 0.85,
  });

  // =========================================================================
  // CENTRAL CYBER-REACTOR FOUNTAIN & SKY COMPASS MONUMENT (x: 0, z: -2.0)
  // =========================================================================
  const fountainGroup = new THREE.Group();
  fountainGroup.position.set(0, 0, -2.0);
  const basinOuter = new THREE.Mesh(new THREE.CylinderGeometry(3.5, 3.85, 0.54, 8), shopMetalMat);
  basinOuter.position.y = 0.27;
  const basinRimGlow = new THREE.Mesh(
    new THREE.TorusGeometry(3.45, 0.06, 8, 24),
    new THREE.MeshBasicMaterial({ color: 0x00f0ff })
  );
  basinRimGlow.rotation.x = Math.PI / 2;
  basinRimGlow.position.y = 0.56;
  const waterDisc = new THREE.Mesh(
    new THREE.CylinderGeometry(3.05, 3.05, 0.14, 8),
    new THREE.MeshStandardMaterial({
      color: 0x06b6d4,
      emissive: 0x00f0ff,
      emissiveIntensity: 0.95,
      roughness: 0.1,
      metalness: 0.4,
    })
  );
  waterDisc.position.y = 0.5;
  const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.78, 2.55, 8), shopMetalMat);
  spire.position.y = 1.6;
  const holoStatue = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.88, 0),
    new THREE.MeshStandardMaterial({ color: 0x00f0ff, emissive: 0x00f0ff, emissiveIntensity: 1.5, roughness: 0.1 })
  );
  holoStatue.position.y = 3.65;
  const fountainRing = new THREE.Mesh(
    new THREE.TorusGeometry(1.65, 0.06, 8, 32),
    new THREE.MeshBasicMaterial({ color: 0xfbbf24 })
  );
  fountainRing.position.y = 3.65;
  const fountainOuterRing = new THREE.Mesh(
    new THREE.TorusGeometry(2.2, 0.045, 8, 32),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
  );
  fountainOuterRing.rotation.x = Math.PI / 3;
  fountainOuterRing.position.y = 3.65;
  // Translucent energy beacon beam shooting skyward from Plaza Center
  const skyBeacon = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.42, 12.0, 12, 1, true),
    new THREE.MeshBasicMaterial({ color: 0x00f0ff, transparent: true, opacity: 0.12, side: THREE.DoubleSide, depthWrite: false })
  );
  skyBeacon.position.y = 7.4;

  // 4 Fountain Corner Pylons with glowing crystals
  for (let fp = 0; fp < 4; fp++) {
    const a = (fp / 4) * Math.PI * 2 + Math.PI / 4;
    const obelisk = new THREE.Mesh(new THREE.BoxGeometry(0.36, 1.5, 0.36), shopMetalMat);
    obelisk.position.set(Math.cos(a) * 3.35, 0.75, Math.sin(a) * 3.35);
    const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), new THREE.MeshBasicMaterial({ color: 0xfbbf24 }));
    orb.position.set(Math.cos(a) * 3.35, 1.72, Math.sin(a) * 3.35);
    fountainGroup.add(obelisk, orb);
  }

  fountainGroup.add(basinOuter, basinRimGlow, waterDisc, spire, holoStatue, fountainRing, fountainOuterRing, skyBeacon, createContactShadow(4.1, 0.48));
  root.add(fountainGroup);
  animatedSpinners.push(holoStatue, fountainRing, fountainOuterRing);
  animatedFloaters.push({ obj: holoStatue, baseY: 3.65, speed: 2.1, amp: 0.22 });
  colliders.push({ x: 0, z: -2.0, radius: 3.6 });

  // =========================================================================
  // STATION 1: ARMERÍA APEX // TRAJES Y ARMAS (x: -18.5, z: -13.5)
  // =========================================================================
  const shopGroup = new THREE.Group();
  shopGroup.position.set(-18.5, 0, -13.5);
  const shopPad = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.36, 5.4), shopMetalMat);
  shopPad.position.y = 0.18;
  const shopPadGlow = new THREE.Mesh(
    new THREE.BoxGeometry(7.36, 0.09, 5.56),
    new THREE.MeshBasicMaterial({ color: 0xf59e0b })
  );
  shopPadGlow.position.y = 0.37;
  const armoryBackWall = new THREE.Mesh(new THREE.BoxGeometry(6.4, 3.8, 0.38), shopMetalMat);
  armoryBackWall.position.set(0, 2.25, -1.9);
  const armoryBackPanel = new THREE.Mesh(
    new THREE.BoxGeometry(5.6, 2.2, 0.1),
    new THREE.MeshBasicMaterial({ color: 0xf59e0b, transparent: true, opacity: 0.16 })
  );
  armoryBackPanel.position.set(0, 2.4, -1.66);
  const counter = new THREE.Mesh(new THREE.BoxGeometry(4.5, 1.1, 1.05), shopMetalMat);
  counter.position.set(0, 0.9, 1.05);
  const counterTrim = new THREE.Mesh(new THREE.BoxGeometry(4.62, 0.14, 1.14), shopGoldMat);
  counterTrim.position.set(0, 1.48, 1.05);
  shopGroup.add(shopPad, shopPadGlow, armoryBackWall, armoryBackPanel, counter, counterTrim);

  [-2.95, 2.95].forEach((px) => {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.5, 4.2, 0.6), shopMetalMat);
    pillar.position.set(px, 2.25, -1.45);
    const strip = new THREE.Mesh(new THREE.BoxGeometry(0.14, 3.7, 0.64), shopGoldMat);
    strip.position.set(px, 2.25, -1.45);
    const frontPillar = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 3.9, 8), shopMetalMat);
    frontPillar.position.set(px, 2.15, 1.85);
    const frontRing = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.04, 6, 16), shopGoldMat);
    frontRing.rotation.x = Math.PI / 2;
    frontRing.position.set(px, 3.65, 1.85);
    shopGroup.add(pillar, strip, frontPillar, frontRing);
  });
  const roof = new THREE.Mesh(new THREE.BoxGeometry(7.0, 0.38, 4.4), shopMetalMat);
  roof.position.set(0, 4.3, -0.1);
  const roofTrim = new THREE.Mesh(new THREE.BoxGeometry(7.15, 0.1, 4.55), shopGoldMat);
  roofTrim.position.set(0, 4.48, -0.1);

  // Giant Spinning Holographic Shield Crest on Armory Roof
  const roofShieldEmblem = new THREE.Group();
  roofShieldEmblem.position.set(0, 6.65, 0.9);
  const shieldOct = new THREE.Mesh(new THREE.OctahedronGeometry(0.75, 0), shopGoldMat);
  const shieldRing = new THREE.Mesh(new THREE.TorusGeometry(1.15, 0.08, 8, 24), new THREE.MeshBasicMaterial({ color: 0x00f0ff }));
  roofShieldEmblem.add(shieldOct, shieldRing);
  animatedSpinners.push(roofShieldEmblem);
  animatedFloaters.push({ obj: roofShieldEmblem, baseY: 6.65, speed: 2.0, amp: 0.16 });

  const armorySign = createStorefrontSignMesh(
    'ARMERÍA APEX',
    'TRAJES EXO · ARMAS PLASMA · ESCUDOS',
    '#fbbf24',
    '#1a1106',
    maxAnisotropy,
    6.4,
    1.4
  );
  disposableTextures.push(armorySign.tex);
  armorySign.mesh.position.set(0, 5.2, 1.75);
  shopGroup.add(roof, roofTrim, roofShieldEmblem, armorySign.mesh);

  // Left Showcase Pedestal: Rotating Full-Light Exo-Suit Mannequin
  const suitPed = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.74, 1.1, 10), shopMetalMat);
  suitPed.position.set(-2.55, 0.88, 1.35);
  const suitPedRing = new THREE.Mesh(new THREE.TorusGeometry(0.64, 0.035, 6, 18), new THREE.MeshBasicMaterial({ color: 0x00f0ff }));
  suitPedRing.rotation.x = Math.PI / 2;
  suitPedRing.position.set(-2.55, 1.44, 1.35);
  const exoBust = new THREE.Group();
  exoBust.position.set(-2.55, 2.05, 1.35);
  const bustTorso = new THREE.Mesh(
    new THREE.BoxGeometry(0.62, 0.78, 0.36),
    new THREE.MeshStandardMaterial({ color: 0x06b6d4, emissive: 0x0891b2, emissiveIntensity: 0.65, metalness: 0.8, roughness: 0.2 })
  );
  const bustCore = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.4, 10), new THREE.MeshBasicMaterial({ color: 0xfbbf24 }));
  bustCore.rotation.x = Math.PI / 2;
  bustCore.position.y = 0.08;
  const bustHelm = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.34, 0.36), shopMetalMat);
  bustHelm.position.y = 0.58;
  const bustVisor = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.12, 0.08), new THREE.MeshBasicMaterial({ color: 0x00f0ff }));
  bustVisor.position.set(0, 0.58, 0.17);
  exoBust.add(bustTorso, bustCore, bustHelm, bustVisor);
  shopGroup.add(suitPed, suitPedRing, exoBust);
  animatedSpinners.push(exoBust);

  // Right Showcase Pedestal: Floating Holographic Plasma Cannon
  const gunPed = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.74, 1.1, 10), shopMetalMat);
  gunPed.position.set(2.55, 0.88, 1.35);
  const gunPedRing = new THREE.Mesh(new THREE.TorusGeometry(0.64, 0.035, 6, 18), new THREE.MeshBasicMaterial({ color: 0xfbbf24 }));
  gunPedRing.rotation.x = Math.PI / 2;
  gunPedRing.position.set(2.55, 1.44, 1.35);
  const rifleHolo = new THREE.Group();
  rifleHolo.position.set(2.55, 2.15, 1.35);
  const rBody = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.24, 0.2), shopMetalMat);
  const rBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 0.82, 10), new THREE.MeshBasicMaterial({ color: 0xf59e0b }));
  rBarrel.rotation.z = Math.PI / 2;
  rBarrel.position.set(0.72, 0.04, 0);
  const rScope = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.12, 0.14), new THREE.MeshBasicMaterial({ color: 0x00f0ff }));
  rScope.position.set(-0.05, 0.2, 0);
  rifleHolo.add(rBody, rBarrel, rScope);
  shopGroup.add(gunPed, gunPedRing, rifleHolo);
  animatedSpinners.push(rifleHolo);
  animatedFloaters.push({ obj: rifleHolo, baseY: 2.15, speed: 2.2, amp: 0.14 });

  const armorerNpc = createHubNpcMesh('ARMORER');
  armorerNpc.position.set(-0.2, 0.36, -0.45);
  // Amber Carpet Runner + Flanking Weapon Rack Halos for Armería
  const armoryRunner = new THREE.Mesh(
    new THREE.BoxGeometry(2.8, 0.04, 3.0),
    new THREE.MeshBasicMaterial({ color: 0xf59e0b, transparent: true, opacity: 0.5 })
  );
  armoryRunner.position.set(0, 0.04, 3.9);
  shopGroup.add(armoryRunner, armorerNpc, createContactShadow(4.4, 0.48));
  root.add(shopGroup);
  registerClickable(shopGroup, 'SHOP_KIOSK');

  // =========================================================================
  // STATION 2: ZAPATERÍA CYBER-STRIDE / TIENDA DE ZAPATOS (x: -20.5, z: -2.0)
  // =========================================================================
  const shoeShopGroup = new THREE.Group();
  shoeShopGroup.position.set(-20.5, 0, -2.0);
  shoeShopGroup.rotation.y = Math.PI / 2;

  const shoePinkMat = new THREE.MeshStandardMaterial({
    color: 0xec4899,
    emissive: 0xdb2777,
    emissiveIntensity: 1.0,
    roughness: 0.2,
  });
  const shoeCyanMat = new THREE.MeshStandardMaterial({
    color: 0x00f0ff,
    emissive: 0x00f0ff,
    emissiveIntensity: 1.0,
    roughness: 0.2,
  });

  const shoePad = new THREE.Mesh(new THREE.BoxGeometry(7.4, 0.36, 5.4), shopMetalMat);
  shoePad.position.y = 0.18;
  const shoeTrim = new THREE.Mesh(new THREE.BoxGeometry(7.55, 0.1, 5.55), shoePinkMat);
  shoeTrim.position.y = 0.36;
  const shoeHaloFloor = new THREE.Mesh(
    new THREE.RingGeometry(2.9, 3.2, 32),
    new THREE.MeshBasicMaterial({ color: 0xf472b6, transparent: true, opacity: 0.45 })
  );
  shoeHaloFloor.rotation.x = -Math.PI / 2;
  shoeHaloFloor.position.set(0, 0.04, 2.75);
  shoeShopGroup.add(shoePad, shoeTrim, shoeHaloFloor);

  const backWall = new THREE.Mesh(new THREE.BoxGeometry(6.6, 3.8, 0.38), shopMetalMat);
  backWall.position.set(0, 2.05, -1.9);
  const backNeonPanel = new THREE.Mesh(
    new THREE.BoxGeometry(5.8, 2.2, 0.12),
    new THREE.MeshBasicMaterial({ color: 0xec4899, transparent: true, opacity: 0.18 })
  );
  backNeonPanel.position.set(0, 2.2, -1.65);
  [-3.15, 3.15].forEach((sx, i) => {
    const neonCol = new THREE.Mesh(new THREE.BoxGeometry(0.32, 4.1, 0.36), shopMetalMat);
    neonCol.position.set(sx, 2.2, 1.65);
    const neonColStrip = new THREE.Mesh(new THREE.BoxGeometry(0.12, 3.8, 0.4), i === 0 ? shoePinkMat : shoeCyanMat);
    neonColStrip.position.set(sx, 2.2, 1.65);
    shoeShopGroup.add(neonCol, neonColStrip);
  });
  const shoeRoof = new THREE.Mesh(new THREE.BoxGeometry(7.0, 0.38, 4.4), shopMetalMat);
  shoeRoof.position.set(0, 4.15, -0.2);
  const shoeSign = createStorefrontSignMesh(
    'ZAPATERÍA CYBER-STRIDE',
    'TENIS TURBO · DOBLE SALTO · CHUTE X1.7',
    '#f472b6',
    '#20061b',
    maxAnisotropy,
    6.4,
    1.38
  );
  disposableTextures.push(shoeSign.tex);
  shoeSign.mesh.position.set(0, 5.05, 1.65);
  shoeShopGroup.add(backWall, backNeonPanel, shoeRoof, shoeSign.mesh);

  const giantShoeSign = createShoeDisplaySculpture(0xec4899, 0x00f0ff, 2.15);
  giantShoeSign.position.set(0, 6.25, 0.8);
  const giantShoeHalo = new THREE.Mesh(new THREE.TorusGeometry(1.3, 0.06, 8, 28), shoeCyanMat);
  giantShoeHalo.position.set(0, 6.25, 0.8);
  shoeShopGroup.add(giantShoeSign, giantShoeHalo);
  animatedSpinners.push(giantShoeSign, giantShoeHalo);
  animatedFloaters.push({ obj: giantShoeSign, baseY: 6.25, speed: 2.2, amp: 0.16 });

  // 5 Neon-Lit Sneaker Display Pedestals
  [
    { x: -2.5, upper: 0x06b6d4, sole: 0x00f0ff },
    { x: -1.25, upper: 0xeab308, sole: 0xfef08a },
    { x: 0.0, upper: 0xec4899, sole: 0xff007f },
    { x: 1.25, upper: 0x10b981, sole: 0x34d399 },
    { x: 2.5, upper: 0xf8fafc, sole: 0xfbbf24 },
  ].forEach((sc, idx) => {
    const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.46, 1.05, 10), shopMetalMat);
    ped.position.set(sc.x, 0.85, 1.65);
    const pedRing = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.035, 6, 16), new THREE.MeshBasicMaterial({ color: sc.sole }));
    pedRing.rotation.x = Math.PI / 2;
    pedRing.position.set(sc.x, 1.38, 1.65);
    const shoeModel = createShoeDisplaySculpture(sc.upper, sc.sole, 1.05);
    shoeModel.position.set(sc.x, 1.62, 1.65);
    shoeShopGroup.add(ped, pedRing, shoeModel);
    animatedSpinners.push(shoeModel);
    animatedFloaters.push({ obj: shoeModel, baseY: 1.62, speed: 2.4 + idx * 0.2, amp: 0.09 });
  });

  const shoemakerNpc = createHubNpcMesh('SHOEMAKER');
  shoemakerNpc.position.set(0, 0.36, -0.35);
  const shoeRunner = new THREE.Mesh(
    new THREE.BoxGeometry(2.8, 0.04, 2.8),
    new THREE.MeshBasicMaterial({ color: 0xf472b6, transparent: true, opacity: 0.52 })
  );
  shoeRunner.position.set(0, 0.04, 3.9);
  shoeShopGroup.add(shoeRunner, shoemakerNpc, createContactShadow(4.6, 0.48));
  root.add(shoeShopGroup);
  registerClickable(shoeShopGroup, 'SHOE_SHOP');

  // =========================================================================
  // STATION 3: CASINO CYBER-ROYALE (x: -16.5, z: -25.0)
  // =========================================================================
  const casinoBulbs: THREE.Mesh[] = [];
  const casinoGroup = new THREE.Group();
  casinoGroup.position.set(-16.5, 0, -25.0);
  casinoGroup.rotation.y = 0.26;

  const casinoCrimsonMat = new THREE.MeshStandardMaterial({
    color: 0xe11d48,
    emissive: 0xbe123c,
    emissiveIntensity: 1.05,
    roughness: 0.2,
  });
  const casinoGoldMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    emissive: 0xd97706,
    emissiveIntensity: 0.95,
    roughness: 0.16,
    metalness: 0.92,
  });
  const casinoFeltMat = new THREE.MeshStandardMaterial({ color: 0x065f46, roughness: 0.55, metalness: 0.15 });

  const casinoPad = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.38, 5.8), shopMetalMat);
  casinoPad.position.y = 0.19;
  const casinoCarpet = new THREE.Mesh(new THREE.BoxGeometry(7.7, 0.07, 5.3), casinoCrimsonMat);
  casinoCarpet.position.y = 0.39;
  // Red VIP Carpet Runner onto the avenue
  const vipRunner = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.04, 3.2), casinoCrimsonMat);
  vipRunner.position.set(0, 0.04, 4.1);
  const casinoBack = new THREE.Mesh(new THREE.BoxGeometry(7.4, 4.2, 0.44), shopMetalMat);
  casinoBack.position.set(0, 2.45, -2.15);
  const casinoRoof = new THREE.Mesh(new THREE.BoxGeometry(8.0, 0.46, 5.2), shopMetalMat);
  casinoRoof.position.set(0, 4.7, -0.2);

  const casinoSign = createStorefrontSignMesh(
    'CASINO CYBER-ROYALE',
    'RULETA X5 · ARMAS, TENIS Y TRAJES EXCLUSIVOS',
    '#facc15',
    '#2a0513',
    maxAnisotropy,
    7.0,
    1.5
  );
  disposableTextures.push(casinoSign.tex);
  casinoSign.mesh.position.set(0, 5.55, 2.05);
  casinoGroup.add(casinoPad, casinoCarpet, vipRunner, casinoBack, casinoRoof, casinoSign.mesh);

  // Double-Row Animated Marquee Light Bulbs along Casino Roof & Columns
  for (let b = 0; b < 15; b++) {
    const bx = -3.5 + b * 0.5;
    const bulbMat = new THREE.MeshBasicMaterial({ color: b % 2 === 0 ? 0xfacc15 : 0xf43f5e });
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 8), bulbMat);
    bulb.position.set(bx, 4.72, 2.44);
    bulb.userData.bulbIdx = b;
    casinoGroup.add(bulb);
    casinoBulbs.push(bulb);
  }
  for (let b = 0; b < 6; b++) {
    [-3.45, 3.45].forEach((cxP, sideIdx) => {
      const colBulb = new THREE.Mesh(
        new THREE.SphereGeometry(0.1, 8, 8),
        new THREE.MeshBasicMaterial({ color: (b + sideIdx) % 2 === 0 ? 0xfacc15 : 0xf43f5e })
      );
      colBulb.position.set(cxP, 0.9 + b * 0.65, 2.25);
      colBulb.userData.bulbIdx = b + 15;
      casinoGroup.add(colBulb);
      casinoBulbs.push(colBulb);
    });
  }

  [-3.35, 3.35].forEach((px) => {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.34, 4.3, 10), casinoGoldMat);
    col.position.set(px, 2.5, 1.9);
    casinoGroup.add(col);
  });

  // Velvet Roulette Table & Giant Spinning Roulette Crown Wheel on Roof
  const tableBaseC = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.35, 0.95, 16), shopMetalMat);
  tableBaseC.position.set(0, 0.85, 1.2);
  const tableFelt = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.4, 0.14, 18), casinoFeltMat);
  tableFelt.position.set(0, 1.36, 1.2);
  const tableRimC = new THREE.Mesh(new THREE.TorusGeometry(1.43, 0.09, 8, 24), casinoGoldMat);
  tableRimC.rotation.x = Math.PI / 2;
  tableRimC.position.set(0, 1.4, 1.2);
  casinoGroup.add(tableBaseC, tableFelt, tableRimC);

  const roofWheel = new THREE.Group();
  roofWheel.position.set(0, 7.65, 1.4);
  const wheelDish = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.45, 0.24, 24), casinoCrimsonMat);
  wheelDish.rotation.x = Math.PI / 2;
  const wheelRing = new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.14, 8, 28), casinoGoldMat);
  const wheelSpokes = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.09, 6, 12), new THREE.MeshBasicMaterial({ color: 0xfef08a }));
  const wheelCoreStar = new THREE.Mesh(new THREE.OctahedronGeometry(0.45, 0), casinoGoldMat);
  roofWheel.add(wheelDish, wheelRing, wheelSpokes, wheelCoreStar);
  casinoGroup.add(roofWheel);
  animatedSpinners.push(roofWheel);

  // Floating Golden Dice & Holographic Diamonds flanking entrance
  [-2.55, 2.55].forEach((cxOff, idx) => {
    const dice = new THREE.Mesh(
      new THREE.BoxGeometry(0.72, 0.72, 0.72),
      idx === 0 ? casinoGoldMat : casinoCrimsonMat
    );
    dice.position.set(cxOff, 2.55, 2.15);
    casinoGroup.add(dice);
    animatedSpinners.push(dice);
    animatedFloaters.push({ obj: dice, baseY: 2.55, speed: 2.3 + idx * 0.3, amp: 0.24 });
  });

  const dealerNpc = createHubNpcMesh('DEALER');
  dealerNpc.position.set(0, 0.41, -0.35);
  casinoGroup.add(dealerNpc, createContactShadow(4.8, 0.48));
  root.add(casinoGroup);
  registerClickable(casinoGroup, 'CASINO');

  // =========================================================================
  // STATION 4: COMANDANTE VANCE (x: -8.0, z: -18.0)
  // =========================================================================
  const cmdGroup = new THREE.Group();
  cmdGroup.position.set(-8.0, 0, -18.0);
  const cmdPad = new THREE.Mesh(new THREE.CylinderGeometry(2.3, 2.6, 0.22, 16), shopMetalMat);
  cmdPad.position.y = 0.11;
  const tableBase = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.9, 1.0, 12), shopMetalMat);
  tableBase.position.set(0.9, 0.72, 0.35);
  const holoMap = new THREE.Group();
  holoMap.position.set(0.9, 1.65, 0.35);
  holoMap.add(
    new THREE.Mesh(new THREE.IcosahedronGeometry(0.42, 1), new THREE.MeshBasicMaterial({ color: 0x00f0ff, wireframe: true })),
    new THREE.Mesh(new THREE.TorusGeometry(0.65, 0.03, 6, 24), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }))
  );
  cmdGroup.add(cmdPad, tableBase, holoMap);
  animatedSpinners.push(holoMap);
  animatedFloaters.push({ obj: holoMap, baseY: 1.65, speed: 1.6, amp: 0.12 });

  const commanderNpc = createHubNpcMesh('COMMANDER');
  commanderNpc.position.set(-0.6, 0.22, 0);
  cmdGroup.add(commanderNpc, createContactShadow(2.4, 0.4));
  root.add(cmdGroup);
  registerClickable(cmdGroup, 'NPC_COMMANDER');

  // =========================================================================
  // STATION 5: DRA. ELENA MED-BAY (x: 8.0, z: -18.0)
  // =========================================================================
  const medGroup = new THREE.Group();
  medGroup.position.set(8.0, 0, -18.0);
  const medWhiteMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.3, metalness: 0.5 });
  const medGreenMat = new THREE.MeshStandardMaterial({
    color: 0x10b981,
    emissive: 0x059669,
    emissiveIntensity: 1.1,
    roughness: 0.2,
  });

  const medPad = new THREE.Mesh(new THREE.CylinderGeometry(2.8, 3.1, 0.28, 16), shopMetalMat);
  medPad.position.y = 0.14;
  const podBase = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.05, 0.4, 16), medWhiteMat);
  podBase.position.set(0.85, 0.45, -0.6);
  const podGlass = new THREE.Mesh(
    new THREE.CylinderGeometry(0.78, 0.78, 2.2, 16),
    new THREE.MeshStandardMaterial({ color: 0x34d399, transparent: true, opacity: 0.38, roughness: 0.1, depthWrite: false })
  );
  podGlass.position.set(0.85, 1.75, -0.6);
  const podCap = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.95, 0.35, 16), medWhiteMat);
  podCap.position.set(0.85, 3.0, -0.6);

  const healCross = new THREE.Group();
  healCross.position.set(0.85, 1.75, -0.6);
  healCross.add(
    new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.18, 0.18), medGreenMat),
    new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.6, 0.18), medGreenMat)
  );
  medGroup.add(medPad, podBase, podGlass, podCap, healCross);
  animatedSpinners.push(healCross);
  animatedFloaters.push({ obj: healCross, baseY: 1.75, speed: 2.2, amp: 0.16 });

  const medicNpc = createHubNpcMesh('MEDIC');
  medicNpc.position.set(-0.9, 0.28, 0.6);
  medGroup.add(medicNpc, createContactShadow(3.0, 0.45));
  root.add(medGroup);
  registerClickable(medGroup, 'NPC_MEDIC');

  // =========================================================================
  // STATION 6: TALLER MECÁNICO & HANGAR DE HOVERBIKES - MEKA-R9 (x: 19.0, z: -13.5)
  // =========================================================================
  const mechGroup = new THREE.Group();
  mechGroup.position.set(19.0, 0, -13.5);
  const mechBlueMat = new THREE.MeshStandardMaterial({ color: 0x0ea5e9, emissive: 0x0284c7, emissiveIntensity: 0.85 });
  const mechPad = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.28, 4.6), shopMetalMat);
  mechPad.position.y = 0.14;
  const gantry = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.26, 0.4), mechBlueMat);
  gantry.position.set(0, 3.7, -1.3);
  [-2.4, 2.4].forEach((gx) => {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.38, 3.6, 0.45), shopMetalMat);
    leg.position.set(gx, 1.9, -1.3);
    mechGroup.add(leg);
  });
  const bike1 = createCyberHoverbikeMesh(0x0ea5e9, 0x00f0ff);
  bike1.position.set(1.4, 0.28, 0.4);
  bike1.rotation.y = -0.35;
  const bike2 = createCyberHoverbikeMesh(0xf97316, 0xfacc15);
  bike2.position.set(23.5, 0, -14.7);
  bike2.rotation.y = -0.65;
  root.add(bike2);

  const mechanicNpc = createHubNpcMesh('MECHANIC');
  mechanicNpc.position.set(-1.1, 0.28, 0.3);
  mechGroup.add(mechPad, gantry, bike1, mechanicNpc, createContactShadow(3.2, 0.45));
  root.add(mechGroup);
  registerClickable(mechGroup, 'NPC_MECHANIC');

  // Drivable Hoverbike Launch Pad (x: 13.8, z: -9.2)
  const dockPad = new THREE.Group();
  dockPad.position.set(13.8, 0, -9.2);
  const dockBase = new THREE.Mesh(new THREE.CylinderGeometry(2.15, 2.35, 0.12, 24), shopMetalMat);
  dockBase.position.y = 0.06;
  const dockRing = new THREE.Mesh(new THREE.TorusGeometry(2.05, 0.06, 8, 32), mechBlueMat);
  dockRing.rotation.x = Math.PI / 2;
  dockRing.position.y = 0.14;
  dockPad.add(dockBase, dockRing);
  root.add(dockPad);
  registerClickable(dockPad, 'HOVERBIKE_DOCK');

  const drivableHoverbike = createCyberHoverbikeMesh(0x00f0ff, 0xfbbf24);
  drivableHoverbike.position.set(13.8, 0.14, -9.2);
  drivableHoverbike.rotation.y = -Math.PI * 0.72;
  root.add(drivableHoverbike);
  registerClickable(drivableHoverbike, 'HOVERBIKE_DOCK');

  // =========================================================================
  // STATION 7: CABINA DJ NOVA & CYBER-LOUNGE + SKY LASER SHOW (x: 20.5, z: -2.0)
  // =========================================================================
  const djGroup = new THREE.Group();
  djGroup.position.set(20.5, 0, -2.0);
  djGroup.rotation.y = -Math.PI / 2;

  const djNeonMat = new THREE.MeshStandardMaterial({ color: 0xd946ef, emissive: 0xa855f7, emissiveIntensity: 1.25 });
  const djStage = new THREE.Mesh(new THREE.CylinderGeometry(3.5, 3.9, 0.36, 8), shopMetalMat);
  djStage.position.y = 0.18;
  const djFloorHalo = new THREE.Mesh(
    new THREE.TorusGeometry(3.55, 0.06, 8, 24),
    new THREE.MeshBasicMaterial({ color: 0xd946ef })
  );
  djFloorHalo.rotation.x = Math.PI / 2;
  djFloorHalo.position.y = 0.37;
  const djDeck = new THREE.Mesh(new THREE.BoxGeometry(3.0, 1.05, 0.95), shopMetalMat);
  djDeck.position.set(0, 0.86, 0.75);
  const turntableGlow = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.1, 0.8), djNeonMat);
  turntableGlow.position.set(0, 1.42, 0.75);
  const djSign = createStorefrontSignMesh(
    'CYBER-LOUNGE DJ NOVA',
    'BEATS ORBITALES · SHOW LÁSER VIP',
    '#e879f9',
    '#1b0526',
    maxAnisotropy,
    5.4,
    1.15
  );
  disposableTextures.push(djSign.tex);
  djSign.mesh.position.set(0, 4.4, -0.8);
  djGroup.add(djStage, djFloorHalo, djDeck, turntableGlow, djSign.mesh);

  const djSpotlights: THREE.Object3D[] = [];
  const djEqBars: Array<{ mesh: THREE.Mesh; baseY: number; phase: number; speed: number }> = [];

  [-2.35, 2.35].forEach((sx, idx) => {
    const tower = new THREE.Mesh(new THREE.BoxGeometry(0.95, 2.9, 0.95), shopMetalMat);
    tower.position.set(sx, 1.75, -0.5);
    const woofer = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.06, 8, 18), djNeonMat);
    woofer.position.set(sx, 2.25, 0.02);

    // Sweeping Sky Laser Cone from top of each DJ speaker tower
    const beamPivot = new THREE.Group();
    beamPivot.position.set(sx, 3.25, -0.5);
    const laserCone = new THREE.Mesh(
      new THREE.ConeGeometry(0.85, 11.5, 10, 1, true),
      new THREE.MeshBasicMaterial({
        color: idx === 0 ? 0xd946ef : 0x00f0ff,
        transparent: true,
        opacity: 0.14,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
      })
    );
    laserCone.rotation.x = Math.PI;
    laserCone.position.y = 5.75;
    beamPivot.add(laserCone);
    djGroup.add(tower, woofer, beamPivot);
    djSpotlights.push(beamPivot);
  });

  // 7 Pulsing 3D Equalizer Columns along the DJ Backdrop
  for (let eb = 0; eb < 7; eb++) {
    const bx = -1.8 + eb * 0.6;
    const eqColor = eb % 2 === 0 ? 0x00f0ff : 0xe879f9;
    const bar = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 1.45, 0.28),
      new THREE.MeshBasicMaterial({ color: eqColor })
    );
    bar.position.set(bx, 1.9, -1.25);
    djGroup.add(bar);
    djEqBars.push({
      mesh: bar,
      baseY: 1.35,
      phase: eb * 0.72,
      speed: 4.8 + (eb % 3) * 1.1,
    });
  }

  const djNpc = createHubNpcMesh('DJ');
  djNpc.position.set(0, 0.36, -0.15);
  djGroup.add(djNpc, createContactShadow(3.8, 0.45));
  root.add(djGroup);
  registerClickable(djGroup, 'NPC_DJ');

  // =========================================================================
  // STATION 7B: BIO-FORJA APEX // MEJORAS DE HÉROE (x: 16.5, z: -24.5)
  // =========================================================================
  const bioForgeGroup = new THREE.Group();
  bioForgeGroup.position.set(16.5, 0, -24.5);
  bioForgeGroup.rotation.y = -0.26;
  const bioEmeraldMat = new THREE.MeshStandardMaterial({
    color: 0x10b981,
    emissive: 0x059669,
    emissiveIntensity: 1.0,
    roughness: 0.2,
  });
  const bioCyanMat = new THREE.MeshStandardMaterial({
    color: 0x00f0ff,
    emissive: 0x00f0ff,
    emissiveIntensity: 1.1,
    roughness: 0.18,
  });

  const bioPad = new THREE.Mesh(new THREE.CylinderGeometry(4.3, 4.7, 0.36, 8), shopMetalMat);
  bioPad.position.y = 0.18;
  const bioRingBase = new THREE.Mesh(new THREE.TorusGeometry(4.15, 0.08, 8, 24), bioEmeraldMat);
  bioRingBase.rotation.x = Math.PI / 2;
  bioRingBase.position.y = 0.37;
  const bioRoof = new THREE.Mesh(new THREE.CylinderGeometry(3.8, 4.4, 0.45, 8), shopMetalMat);
  bioRoof.position.y = 4.35;
  const bioSign = createStorefrontSignMesh(
    'BIO-FORJA APEX',
    'MEJORAS PERMANENTES · HP · DAÑO · ESCUDO',
    '#34d399',
    '#051c15',
    maxAnisotropy,
    5.8,
    1.25
  );
  disposableTextures.push(bioSign.tex);
  bioSign.mesh.position.set(0, 5.1, 2.2);
  bioForgeGroup.add(bioPad, bioRingBase, bioRoof, bioSign.mesh, createContactShadow(4.4, 0.45));

  for (let p = 0; p < 4; p++) {
    const ang = (p / 4) * Math.PI * 2 + Math.PI / 4;
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 4.0, 8), shopMetalMat);
    col.position.set(Math.cos(ang) * 3.25, 2.3, Math.sin(ang) * 3.25);
    const colStrip = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 3.2, 8), p % 2 === 0 ? bioEmeraldMat : bioCyanMat);
    colStrip.position.set(Math.cos(ang) * 3.25, 2.3, Math.sin(ang) * 3.25);
    bioForgeGroup.add(col, colStrip);
  }

  // Central Holographic Cyber-Core Helix
  const corePed = new THREE.Mesh(new THREE.CylinderGeometry(0.82, 0.98, 0.95, 12), shopMetalMat);
  corePed.position.set(1.2, 0.82, 0.6);
  const coreHelix = new THREE.Group();
  coreHelix.position.set(1.2, 2.25, 0.6);
  const helixInner = new THREE.Mesh(new THREE.OctahedronGeometry(0.45, 0), bioCyanMat);
  const helixRingA = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.045, 8, 24), bioEmeraldMat);
  helixRingA.rotation.x = 0.6;
  const helixRingB = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.045, 8, 24), bioCyanMat);
  helixRingB.rotation.y = 0.9;
  coreHelix.add(helixInner, helixRingA, helixRingB);
  bioForgeGroup.add(corePed, coreHelix);
  animatedSpinners.push(coreHelix);
  animatedFloaters.push({ obj: coreHelix, baseY: 2.25, speed: 2.1, amp: 0.16 });

  const bioNpc = createHubNpcMesh('BIOENGINEER');
  bioNpc.position.set(-1.1, 0.36, 0.5);
  bioForgeGroup.add(bioNpc);
  root.add(bioForgeGroup);
  registerClickable(bioForgeGroup, 'UPGRADE_LAB');

  // =========================================================================
  // STATION 8: ENTRENADOR BOLT (ÁRBITRO & COACH DEPORTIVO) (x: 0, z: 20.5)
  // =========================================================================
  const coachGroup = new THREE.Group();
  coachGroup.position.set(0, 0, 20.5);
  const coachPad = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.4, 0.22, 16), shopMetalMat);
  coachPad.position.y = 0.11;
  const scoreArchL = new THREE.Mesh(new THREE.BoxGeometry(0.28, 3.6, 0.28), shopMetalMat);
  scoreArchL.position.set(-2.2, 1.8, -1.4);
  const scoreArchR = new THREE.Mesh(new THREE.BoxGeometry(0.28, 3.6, 0.28), shopMetalMat);
  scoreArchR.position.set(2.2, 1.8, -1.4);
  const scoreBoard = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.85, 0.35), shopMetalMat);
  scoreBoard.position.set(0, 3.6, -1.4);
  const scoreScreen = new THREE.Mesh(
    new THREE.BoxGeometry(4.3, 0.52, 0.4),
    new THREE.MeshBasicMaterial({ color: 0x10b981 })
  );
  scoreScreen.position.set(0, 3.6, -1.4);
  coachGroup.add(coachPad, scoreArchL, scoreArchR, scoreBoard, scoreScreen);

  const coachNpc = createHubNpcMesh('COACH');
  coachNpc.position.set(0, 0.22, 0);
  coachGroup.add(coachNpc, createContactShadow(2.4, 0.4));
  root.add(coachGroup);
  registerClickable(coachGroup, 'NPC_COACH');

  // =========================================================================
  // STATION 9: QUANTUM MISSION PORTAL & VORTEX GATEWAY (x: 0, z: -29.0)
  // =========================================================================
  const portalGroup = new THREE.Group();
  portalGroup.position.set(0, 0, -29.0);
  const portalAccentMat = new THREE.MeshStandardMaterial({
    color: themeColor,
    emissive: themeColor,
    emissiveIntensity: 1.25,
    roughness: 0.15,
    metalness: 0.85,
  });
  const daisLower = new THREE.Mesh(new THREE.CylinderGeometry(4.8, 5.4, 0.35, 16), shopMetalMat);
  daisLower.position.y = 0.175;
  const daisUpper = new THREE.Mesh(new THREE.CylinderGeometry(3.8, 4.1, 0.25, 16), shopMetalMat);
  daisUpper.position.y = 0.47;
  const daisRingGlow = new THREE.Mesh(
    new THREE.TorusGeometry(4.55, 0.06, 8, 32),
    new THREE.MeshBasicMaterial({ color: themeColor })
  );
  daisRingGlow.rotation.x = Math.PI / 2;
  daisRingGlow.position.y = 0.36;
  portalGroup.add(daisLower, daisUpper, daisRingGlow);

  [-3.05, 3.05].forEach((px, idx) => {
    const pylon = new THREE.Mesh(new THREE.BoxGeometry(0.74, 5.4, 1.15), shopMetalMat);
    pylon.position.set(px, 2.95, 0);
    pylon.rotation.z = idx === 0 ? -0.14 : 0.14;
    const pylonStrip = new THREE.Mesh(new THREE.BoxGeometry(0.16, 4.6, 1.2), portalAccentMat);
    pylonStrip.position.set(px * 0.88, 2.95, 0);
    pylonStrip.rotation.z = idx === 0 ? -0.14 : 0.14;
    portalGroup.add(pylon, pylonStrip);
  });

  const outerRing = new THREE.Mesh(new THREE.TorusGeometry(2.95, 0.26, 12, 36), portalAccentMat);
  outerRing.position.set(0, 3.45, 0);
  const innerGyro = new THREE.Mesh(new THREE.TorusGeometry(2.42, 0.08, 8, 32), new THREE.MeshBasicMaterial({ color: 0xffffff }));
  innerGyro.position.set(0, 3.45, 0);

  // Nested Quantum Vortex Rings for Portal Entry Acceleration
  const vortexRings: THREE.Object3D[] = [];
  const vortexColors = [0x00f0ff, 0xfbbf24, 0xd946ef];
  for (let vr = 0; vr < 3; vr++) {
    const rMesh = new THREE.Mesh(
      new THREE.TorusGeometry(1.92 - vr * 0.45, 0.055, 8, 28),
      new THREE.MeshBasicMaterial({ color: vortexColors[vr], transparent: true, opacity: 0.86 })
    );
    rMesh.position.set(0, 3.45, (vr - 1) * 0.14);
    portalGroup.add(rMesh);
    vortexRings.push(rMesh);
  }

  const warpDisc = new THREE.Mesh(
    new THREE.CircleGeometry(2.38, 32),
    new THREE.MeshBasicMaterial({
      color: themeColor,
      transparent: true,
      opacity: 0.42,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  warpDisc.position.set(0, 3.45, 0);

  const portalSign = createStorefrontSignMesh(
    'PORTAL CUÁNTICO APEX',
    'SECTORES · BOSS RUSH · OLEADAS · HISTORIA',
    '#38bdf8',
    '#041122',
    maxAnisotropy,
    6.4,
    1.2
  );
  disposableTextures.push(portalSign.tex);
  portalSign.mesh.position.set(0, 6.85, 0.35);

  portalGroup.add(outerRing, innerGyro, warpDisc, portalSign.mesh);
  animatedSpinners.push(innerGyro);

  [-4.1, 4.1].forEach((bx, idx) => {
    const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), portalAccentMat);
    crystal.position.set(bx, 1.95, 1.65);
    portalGroup.add(crystal);
    animatedFloaters.push({ obj: crystal, baseY: 1.95, speed: 2.4 + idx * 0.4, amp: 0.24 });
  });
  portalGroup.add(createContactShadow(4.8, 0.5));
  root.add(portalGroup);
  registerClickable(portalGroup, 'MISSION_PORTAL');

  const portalVortex = {
    group: portalGroup,
    outerRing,
    innerGyro,
    vortexRings,
    warpDisc,
  };

  // Dynamic Teleport / Extraction Beam Rig (moves between Lobby Entry & Mission Return)
  const entryBeamGroup = new THREE.Group();
  entryBeamGroup.position.set(0, 0, 6.2);
  entryBeamGroup.visible = false;
  const entryBeamCore = new THREE.Mesh(
    new THREE.CylinderGeometry(1.05, 1.45, 14.0, 20, 1, true),
    new THREE.MeshBasicMaterial({
      color: 0x00f0ff,
      transparent: true,
      opacity: 0.28,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  entryBeamCore.position.y = 7.0;
  entryBeamGroup.add(entryBeamCore);
  const entryBeamRings: THREE.Mesh[] = [];
  for (let er = 0; er < 3; er++) {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(1.35 + er * 0.22, 0.06, 8, 28),
      new THREE.MeshBasicMaterial({ color: er % 2 === 0 ? 0x00f0ff : 0xfbbf24, transparent: true, opacity: 0.85 })
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.4 + er * 1.4;
    entryBeamGroup.add(ring);
    entryBeamRings.push(ring);
  }
  root.add(entryBeamGroup);
  const entryBeam = {
    group: entryBeamGroup,
    core: entryBeamCore,
    rings: entryBeamRings,
  };

  // =========================================================================
  // EXPANDED PLAYABLE 3D SOCCER STADIUM & HUGE GOALS (SW Plaza cx: -21.0, cz: 22.0)
  // =========================================================================
  const soccerCourt = {
    cx: -21.0,
    cz: 22.0,
    halfW: 13.2,
    halfD: 7.5,
    goalHalfW: 2.75,
    goalHeight: 3.15,
  };
  const soccerGroup = new THREE.Group();
  soccerGroup.position.set(soccerCourt.cx, 0, soccerCourt.cz);

  const pitchTex = createSoccerPitchTexture(maxAnisotropy);
  disposableTextures.push(pitchTex);
  const pitchMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(soccerCourt.halfW * 2, soccerCourt.halfD * 2),
    new THREE.MeshStandardMaterial({ map: pitchTex, roughness: 0.82, metalness: 0.08, polygonOffset: true, polygonOffsetFactor: -1 })
  );
  pitchMesh.rotation.x = -Math.PI / 2;
  pitchMesh.position.y = 0.04;
  pitchMesh.receiveShadow = true;
  soccerGroup.add(pitchMesh);

  const curbMat = new THREE.MeshStandardMaterial({ color: 0x10b981, emissive: 0x059669, emissiveIntensity: 0.78 });
  [
    { x: 0, z: -soccerCourt.halfD - 0.16, w: soccerCourt.halfW * 2 + 0.36, d: 0.28 },
    { x: 0, z: soccerCourt.halfD + 0.16, w: soccerCourt.halfW * 2 + 0.36, d: 0.28 },
  ].forEach((b) => {
    const curb = new THREE.Mesh(new THREE.BoxGeometry(b.w, 0.26, b.d), curbMat);
    curb.position.set(b.x, 0.13, b.z);
    soccerGroup.add(curb);
  });

  const postMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, emissive: 0x38bdf8, emissiveIntensity: 0.25, roughness: 0.2, metalness: 0.45 });
  const netMat = new THREE.MeshBasicMaterial({ color: 0xa7f3d0, transparent: true, opacity: 0.34, side: THREE.DoubleSide, wireframe: true });
  const goalDepth = 1.85;
  const endSpan = soccerCourt.halfD - soccerCourt.goalHalfW;
  const endCenterOffset = soccerCourt.goalHalfW + endSpan / 2;

  [-1, 1].forEach((side) => {
    const gx = side * soccerCourt.halfW;
    const goal = new THREE.Group();
    goal.position.set(gx, 0, 0);

    [-soccerCourt.goalHalfW, soccerCourt.goalHalfW].forEach((gz) => {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, soccerCourt.goalHeight, 12), postMat);
      post.position.set(0, soccerCourt.goalHeight / 2, gz);
      const backBar = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, goalDepth, 8), postMat);
      backBar.rotation.z = Math.PI / 2;
      backBar.position.set(side * (goalDepth * 0.5), soccerCourt.goalHeight, gz);
      const backPost = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, soccerCourt.goalHeight, 8), postMat);
      backPost.position.set(side * goalDepth, soccerCourt.goalHeight / 2, gz);
      const sideNet = new THREE.Mesh(new THREE.PlaneGeometry(goalDepth, soccerCourt.goalHeight), netMat);
      sideNet.position.set(side * (goalDepth * 0.5), soccerCourt.goalHeight / 2, gz);
      goal.add(post, backBar, backPost, sideNet);
    });
    const crossbar = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, soccerCourt.goalHalfW * 2 + 0.18, 12), postMat);
    crossbar.rotation.x = Math.PI / 2;
    crossbar.position.set(0, soccerCourt.goalHeight, 0);

    const netBack = new THREE.Mesh(new THREE.PlaneGeometry(soccerCourt.goalHalfW * 2, soccerCourt.goalHeight), netMat);
    netBack.rotation.y = Math.PI / 2;
    netBack.position.set(side * goalDepth, soccerCourt.goalHeight / 2, 0);

    const netTop = new THREE.Mesh(new THREE.PlaneGeometry(goalDepth, soccerCourt.goalHalfW * 2), netMat);
    netTop.rotation.x = Math.PI / 2;
    netTop.position.set(side * (goalDepth * 0.5), soccerCourt.goalHeight, 0);

    // Goal LED Accent Strip
    const goalHalo = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 0.1, soccerCourt.goalHalfW * 2 + 0.14),
      new THREE.MeshBasicMaterial({ color: side === -1 ? 0x10b981 : 0x38bdf8 })
    );
    goalHalo.position.set(0, soccerCourt.goalHeight + 0.12, 0);

    goal.add(crossbar, netBack, netTop, goalHalo);
    soccerGroup.add(goal);

    [-endCenterOffset, endCenterOffset].forEach((ez) => {
      const endCurb = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.26, endSpan), curbMat);
      endCurb.position.set(gx + side * 0.14, 0.13, ez);
      soccerGroup.add(endCurb);
    });
  });

  // Tall Stadium Floodlights & Corner Neon Flags
  [
    [-soccerCourt.halfW - 0.65, -soccerCourt.halfD - 0.65],
    [soccerCourt.halfW + 0.65, -soccerCourt.halfD - 0.65],
    [-soccerCourt.halfW - 0.65, soccerCourt.halfD + 0.65],
    [soccerCourt.halfW + 0.65, soccerCourt.halfD + 0.65],
  ].forEach(([fx, fz]) => {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.18, 6.2, 8), shopMetalMat);
    pole.position.set(fx, 3.1, fz);
    const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.34, 0.36), new THREE.MeshBasicMaterial({ color: 0xe0f2fe }));
    lamp.position.set(fx, 6.25, fz);
    const flag = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.22, 0.04), new THREE.MeshBasicMaterial({ color: 0x34d399 }));
    flag.position.set(fx, 1.35, fz);
    soccerGroup.add(pole, lamp, flag);
  });

  const soccerSign = createStorefrontSignMesh(
    'ESTADIO FÚTBOL PRO 3D',
    'ARCOS GRANDES · ARQUERO ÉLITE DIFÍCIL',
    '#34d399',
    '#052318',
    maxAnisotropy,
    7.2,
    1.35
  );
  disposableTextures.push(soccerSign.tex);
  soccerSign.mesh.position.set(0, 5.4, -soccerCourt.halfD - 0.65);
  soccerGroup.add(soccerSign.mesh);

  // 3D Goalkeeper stationed at West Goal
  const goalkeeperMesh = createHubNpcMesh('GOALKEEPER', false);
  goalkeeperMesh.position.set(soccerCourt.cx - soccerCourt.halfW + 0.72, 0.03, soccerCourt.cz);
  goalkeeperMesh.rotation.y = Math.PI / 2;
  root.add(goalkeeperMesh);

  // 3D Glowing Goal Target Reticle inside West Goal (visible during SOCCER_PENALTY)
  const goalTargetRing = new THREE.Group();
  const targetOuter = new THREE.Mesh(
    new THREE.RingGeometry(0.36, 0.48, 24),
    new THREE.MeshBasicMaterial({ color: 0x34d399, side: THREE.DoubleSide })
  );
  targetOuter.rotation.y = Math.PI / 2;
  const targetInner = new THREE.Mesh(
    new THREE.RingGeometry(0.13, 0.2, 16),
    new THREE.MeshBasicMaterial({ color: 0xfacc15, side: THREE.DoubleSide })
  );
  targetInner.rotation.y = Math.PI / 2;
  goalTargetRing.add(targetOuter, targetInner);
  goalTargetRing.position.set(soccerCourt.cx - soccerCourt.halfW + 0.2, 1.5, soccerCourt.cz);
  goalTargetRing.visible = false;
  root.add(goalTargetRing);

  root.add(soccerGroup);
  registerClickable(soccerGroup, 'SOCCER_COURT');

  const soccerBallBuilt = createSoccerBallMesh();
  disposableTextures.push(soccerBallBuilt.tex);
  const soccerBall = soccerBallBuilt.group;
  soccerBall.position.set(soccerCourt.cx, 0.38, soccerCourt.cz);
  root.add(soccerBall);

  // =========================================================================
  // PLAYABLE 3D BASKETBALL COURT (SE Plaza cx: 21.5, cz: 22.0)
  // =========================================================================
  const basketCourt = {
    cx: 21.5,
    cz: 22.0,
    halfW: 9.2,
    halfD: 6.0,
    hoopWestX: 13.1,
    hoopEastX: 29.9,
    hoopY: 3.15,
    hoopZ: 22.0,
    rimRadius: 0.46,
  };
  const basketGroup = new THREE.Group();
  basketGroup.position.set(basketCourt.cx, 0, basketCourt.cz);

  const woodTex = createBasketballCourtTexture(maxAnisotropy);
  disposableTextures.push(woodTex);
  const courtMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(basketCourt.halfW * 2, basketCourt.halfD * 2),
    new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.36, metalness: 0.14, polygonOffset: true, polygonOffsetFactor: -1 })
  );
  courtMesh.rotation.x = -Math.PI / 2;
  courtMesh.position.y = 0.04;
  courtMesh.receiveShadow = true;
  basketGroup.add(courtMesh);

  const bCurbMat = new THREE.MeshStandardMaterial({ color: 0xf97316, emissive: 0xea580c, emissiveIntensity: 0.6 });
  [
    { x: 0, z: -basketCourt.halfD - 0.14, w: basketCourt.halfW * 2 + 0.3, d: 0.24 },
    { x: 0, z: basketCourt.halfD + 0.14, w: basketCourt.halfW * 2 + 0.3, d: 0.24 },
    { x: -basketCourt.halfW - 0.14, z: 0, w: 0.24, d: basketCourt.halfD * 2 + 0.3 },
    { x: basketCourt.halfW + 0.14, z: 0, w: 0.24, d: basketCourt.halfD * 2 + 0.3 },
  ].forEach((b) => {
    const curb = new THREE.Mesh(new THREE.BoxGeometry(b.w, 0.2, b.d), bCurbMat);
    curb.position.set(b.x, 0.1, b.z);
    basketGroup.add(curb);
  });

  const rimMat = new THREE.MeshStandardMaterial({ color: 0xff4500, emissive: 0xea580c, emissiveIntensity: 0.5, roughness: 0.3 });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0xe0f2fe,
    transparent: true,
    opacity: 0.38,
    roughness: 0.1,
    metalness: 0.2,
  });

  [-1, 1].forEach((side) => {
    const poleX = side * (basketCourt.halfW + 0.15);
    const hoopX = side * (basketCourt.halfW - 0.8); // world X: 13.1 & 29.9
    const boardX = side * (basketCourt.halfW - 0.38);

    const stanchion = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 3.6, 10), shopMetalMat);
    stanchion.position.set(poleX, 1.8, 0);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.18, 0.18), shopMetalMat);
    arm.position.set(poleX - side * 0.35, 3.5, 0);

    const backboard = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.15, 1.75), glassMat);
    backboard.position.set(boardX, 3.55, 0);
    const boardTrim = new THREE.Mesh(new THREE.BoxGeometry(0.09, 1.2, 1.8), new THREE.MeshBasicMaterial({ color: 0xf97316, wireframe: true }));
    boardTrim.position.set(boardX, 3.55, 0);

    const rim = new THREE.Mesh(new THREE.TorusGeometry(basketCourt.rimRadius, 0.045, 8, 22), rimMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.set(hoopX, basketCourt.hoopY, 0);

    const net = new THREE.Mesh(
      new THREE.CylinderGeometry(basketCourt.rimRadius * 0.92, basketCourt.rimRadius * 0.55, 0.55, 12, 1, true),
      new THREE.MeshBasicMaterial({ color: 0xf8fafc, wireframe: true, transparent: true, opacity: 0.72 })
    );
    net.position.set(hoopX, basketCourt.hoopY - 0.28, 0);

    basketGroup.add(stanchion, arm, backboard, boardTrim, rim, net);
    colliders.push({ x: basketCourt.cx + poleX, z: basketCourt.cz, radius: 0.5 });
  });

  const spectBench = createCyberBenchMesh(0xf97316);
  spectBench.position.set(0, 0, -basketCourt.halfD - 1.15);
  basketGroup.add(spectBench);
  const spectator1 = createHubNpcMesh('SPECTATOR', false);
  spectator1.position.set(-0.55, 0.02, -basketCourt.halfD - 1.05);
  const spectator2 = createHubNpcMesh('SPECTATOR', false);
  spectator2.position.set(0.55, 0.02, -basketCourt.halfD - 1.05);
  basketGroup.add(spectator1, spectator2);

  // Basketball Stadium Tiered Bleachers on South Flank with Cheering Spectators
  const bBleacherBase = new THREE.Mesh(new THREE.BoxGeometry(12.0, 0.85, 1.8), shopMetalMat);
  bBleacherBase.position.set(0, 0.42, basketCourt.halfD + 1.55);
  const bBleacherTop = new THREE.Mesh(new THREE.BoxGeometry(12.0, 1.5, 1.1), shopMetalMat);
  bBleacherTop.position.set(0, 0.75, basketCourt.halfD + 2.55);
  const bBleacherGlow = new THREE.Mesh(new THREE.BoxGeometry(12.1, 0.08, 0.14), bCurbMat);
  bBleacherGlow.position.set(0, 1.52, basketCourt.halfD + 2.02);
  basketGroup.add(bBleacherBase, bBleacherTop, bBleacherGlow);
  [-3.8, 0, 3.8].forEach((sx, sIdx) => {
    const fan = createHubNpcMesh('SPECTATOR', false);
    fan.position.set(sx, 0.85, basketCourt.halfD + 1.55);
    fan.rotation.y = Math.PI;
    basketGroup.add(fan);
    animatedFloaters.push({ obj: fan, baseY: 0.85, speed: 3.4 + sIdx * 0.5, amp: 0.08 });
  });

  // Expanded Soccer Stadium Tiered Bleachers on South Flank with Cheering Crowd
  const sBleacherBase = new THREE.Mesh(new THREE.BoxGeometry(16.0, 0.9, 1.9), shopMetalMat);
  sBleacherBase.position.set(0, 0.45, soccerCourt.halfD + 1.65);
  const sBleacherTop = new THREE.Mesh(new THREE.BoxGeometry(16.0, 1.65, 1.2), shopMetalMat);
  sBleacherTop.position.set(0, 0.82, soccerCourt.halfD + 2.75);
  const sBleacherGlow = new THREE.Mesh(new THREE.BoxGeometry(16.1, 0.08, 0.14), curbMat);
  sBleacherGlow.position.set(0, 1.66, soccerCourt.halfD + 2.15);
  soccerGroup.add(sBleacherBase, sBleacherTop, sBleacherGlow);
  [-5.2, -1.8, 1.8, 5.2].forEach((sx, sIdx) => {
    const fan = createHubNpcMesh('SPECTATOR', false);
    fan.position.set(sx, 0.9, soccerCourt.halfD + 1.65);
    fan.rotation.y = Math.PI;
    soccerGroup.add(fan);
    animatedFloaters.push({ obj: fan, baseY: 0.9, speed: 3.8 + sIdx * 0.45, amp: 0.09 });
  });

  const basketSign = createStorefrontSignMesh(
    'CANCHA BÁSQUET 3D',
    'TIROS LIBRES Y TRIPLES SIN DEFENSA',
    '#fb923c',
    '#240f05',
    maxAnisotropy,
    6.2,
    1.25
  );
  disposableTextures.push(basketSign.tex);
  basketSign.mesh.position.set(0, 4.95, -basketCourt.halfD - 0.8);
  basketGroup.add(basketSign.mesh);

  root.add(basketGroup);
  registerClickable(basketGroup, 'BASKET_COURT');

  const basketBallBuilt = createBasketballMesh();
  disposableTextures.push(basketBallBuilt.tex);
  const basketball = basketBallBuilt.group;
  basketball.position.set(basketCourt.cx, 0.34, basketCourt.cz);
  root.add(basketball);

  // =========================================================================
  // LORE MONUMENT: GLITCH FRACTURE OBELISK (PRISIÓN DIGITAL APEX-40)
  // =========================================================================
  const loreObelisk = new THREE.Group();
  loreObelisk.position.set(14.0, 0, 5.5);
  const lorePlinth = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.7, 0.55, 6), shopMetalMat);
  lorePlinth.position.y = 0.275;
  const loreCrystal = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.85, 0),
    new THREE.MeshStandardMaterial({ color: 0xf43f5e, emissive: 0xe11d48, emissiveIntensity: 1.35, roughness: 0.12 })
  );
  loreCrystal.position.y = 2.05;
  const loreRing = new THREE.Mesh(
    new THREE.TorusGeometry(1.25, 0.05, 8, 24),
    new THREE.MeshBasicMaterial({ color: 0x00f0ff })
  );
  loreRing.position.y = 2.05;
  loreObelisk.add(lorePlinth, loreCrystal, loreRing, createContactShadow(1.9, 0.45));
  root.add(loreObelisk);
  animatedSpinners.push(loreCrystal, loreRing);
  animatedFloaters.push({ obj: loreCrystal, baseY: 2.05, speed: 2.6, amp: 0.18 });
  colliders.push({ x: 14.0, z: 5.5, radius: 1.65 });

  // =========================================================================
  // CREATIVE PLAZA UPGRADES: JUMP PADS, ORBITAL SKY HALO, DROPSHIP SHUTTLES & FOUNTAIN CONDUITS
  // =========================================================================
  // 14 Interactive Antigravity Jump Pads around the Expanded Mega-Plaza
  const hubJumpPads: Array<{ x: number; z: number; boostY: number; ring: THREE.Object3D }> = [];
  [
    { x: -9.8, z: 5.2, col: 0x00f0ff },
    { x: 9.8, z: 5.2, col: 0xf472b6 },
    { x: -10.5, z: -9.5, col: 0xfacc15 },
    { x: 10.5, z: -9.5, col: 0x34d399 },
    { x: -34.0, z: 12.0, col: 0xfacc15 },
    { x: -34.0, z: -12.0, col: 0x38bdf8 },
    { x: 30.0, z: 14.0, col: 0xf97316 },
    { x: 25.0, z: -26.0, col: 0xf59e0b },
    { x: 0, z: 36.0, col: 0x00f0ff },
    { x: 0, z: -42.0, col: 0xe11d48 },
    { x: -78.0, z: -52.0, col: 0x00f0ff },
    { x: 78.0, z: -52.0, col: 0x10b981 },
    { x: -78.0, z: 52.0, col: 0xd946ef },
    { x: 94.0, z: 4.0, col: 0xfacc15 },
  ].forEach((jp, idx) => {
    const padGroup = new THREE.Group();
    padGroup.position.set(jp.x, 0, jp.z);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.35, 0.2, 16), shopMetalMat);
    base.position.y = 0.1;
    const padGlow = new THREE.Mesh(
      new THREE.CylinderGeometry(0.88, 0.88, 0.08, 16),
      new THREE.MeshBasicMaterial({ color: jp.col })
    );
    padGlow.position.y = 0.22;
    const floatRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.95, 0.055, 8, 24),
      new THREE.MeshBasicMaterial({ color: jp.col })
    );
    floatRing.rotation.x = Math.PI / 2;
    floatRing.position.y = 0.55;
    const coreDiamond = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.28, 0),
      new THREE.MeshBasicMaterial({ color: 0xffffff })
    );
    coreDiamond.position.y = 0.95;
    padGroup.add(base, padGlow, floatRing, coreDiamond, createContactShadow(1.3, 0.4));
    root.add(padGroup);
    animatedSpinners.push(coreDiamond);
    animatedFloaters.push({ obj: coreDiamond, baseY: 0.95, speed: 2.8 + idx * 0.2, amp: 0.18 });
    hubJumpPads.push({ x: jp.x, z: jp.z, boostY: 20.5, ring: floatRing });
  });

  // Glowing Floor Energy Conduits radiating from Central Fountain to Major Landmarks
  const conduitTargets: Array<[number, number, number]> = [
    [0, -25.5, 0x00f0ff],
    [-16.5, -21.5, 0xf43f5e],
    [16.5, -21.0, 0x10b981],
    [-18.0, -2.0, 0xf472b6],
    [18.0, -2.0, 0xd946ef],
    [0, 17.5, 0xf97316],
  ];
  conduitTargets.forEach(([tx, tz, col]) => {
    const dx = tx;
    const dz = tz + 2.0;
    const len = Math.hypot(dx, dz);
    const pipe = new THREE.Mesh(
      new THREE.BoxGeometry(0.16, 0.035, Math.max(1, len - 3.6)),
      new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.65 })
    );
    pipe.position.set(dx * 0.5, 0.042, -2.0 + dz * 0.5);
    pipe.rotation.y = Math.atan2(dx, dz);
    root.add(pipe);
  });

  // Giant Elevated Holographic Orbital Sky Ring Canopy above Expanded Mega-Plaza
  const orbitalSkyRing = new THREE.Group();
  orbitalSkyRing.position.set(0, 18.5, -4.0);
  const skyHaloMain = new THREE.Mesh(
    new THREE.TorusGeometry(76.0, 0.34, 8, 72),
    new THREE.MeshBasicMaterial({ color: 0x00f0ff, transparent: true, opacity: 0.34 })
  );
  skyHaloMain.rotation.x = Math.PI / 2;
  const skyHaloGold = new THREE.Mesh(
    new THREE.TorusGeometry(73.5, 0.16, 8, 72),
    new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.45 })
  );
  skyHaloGold.rotation.x = Math.PI / 2;
  orbitalSkyRing.add(skyHaloMain, skyHaloGold);
  for (let b = 0; b < 8; b++) {
    const ang = (b / 8) * Math.PI * 2;
    const node = new THREE.Mesh(
      new THREE.OctahedronGeometry(1.1, 0),
      new THREE.MeshBasicMaterial({ color: b % 2 === 0 ? 0x00f0ff : 0xfacc15 })
    );
    node.position.set(Math.cos(ang) * 76.0, 0, Math.sin(ang) * 76.0);
    orbitalSkyRing.add(node);
  }
  root.add(orbitalSkyRing);

  // Elevated Orbital Monorail Sky-Track & Moving Sky-Tram (r = 96.0m, y = 16.5m)
  const monoRail = new THREE.Mesh(
    new THREE.TorusGeometry(96.0, 0.28, 8, 88),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.44 })
  );
  monoRail.rotation.x = Math.PI / 2;
  monoRail.position.y = 16.2;
  root.add(monoRail);
  const monorailTrain = new THREE.Group();
  for (let mc = -1; mc <= 1; mc++) {
    const car = new THREE.Mesh(
      new THREE.BoxGeometry(1.5, 1.15, 3.8),
      new THREE.MeshStandardMaterial({ color: mc === 0 ? 0x0ea5e9 : 0x1e293b, roughness: 0.25, metalness: 0.85 })
    );
    car.position.z = mc * 4.1;
    const strip = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.2, 3.4), new THREE.MeshBasicMaterial({ color: 0x00f0ff }));
    strip.position.z = mc * 4.1;
    monorailTrain.add(car, strip);
  }
  monorailTrain.position.set(96.0, 16.5, 0);
  root.add(monorailTrain);

  // 5 Sleek Cyber Dropships / Orbital Shuttles patrolling overhead
  const shuttles: Array<{ obj: THREE.Group; radiusX: number; radiusZ: number; height: number; speed: number; phase: number }> = [];
  [
    { body: 0x0ea5e9, glow: 0x00f0ff, rx: 58, rz: 46, h: 14.5, spd: 0.28, phase: 0 },
    { body: 0xe11d48, glow: 0xfacc15, rx: 48, rz: 56, h: 16.8, spd: -0.24, phase: 1.5 },
    { body: 0x10b981, glow: 0x34d399, rx: 68, rz: 42, h: 19.5, spd: 0.21, phase: 3.1 },
    { body: 0xa855f7, glow: 0xd946ef, rx: 78, rz: 66, h: 22.0, spd: -0.18, phase: 4.5 },
    { body: 0xf59e0b, glow: 0xfef08a, rx: 62, rz: 74, h: 15.6, spd: 0.22, phase: 5.5 },
  ].forEach((cfg) => {
    const ship = new THREE.Group();
    const hull = new THREE.Mesh(
      new THREE.BoxGeometry(1.1, 0.46, 2.9),
      new THREE.MeshStandardMaterial({ color: cfg.body, roughness: 0.28, metalness: 0.85 })
    );
    const nose = new THREE.Mesh(
      new THREE.ConeGeometry(0.58, 1.35, 6),
      new THREE.MeshStandardMaterial({ color: cfg.body, roughness: 0.25, metalness: 0.85 })
    );
    nose.rotation.x = Math.PI / 2;
    nose.position.z = 2.1;
    const wing = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.1, 1.15), shopMetalMat);
    wing.position.z = -0.2;
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.28, 0.95), new THREE.MeshBasicMaterial({ color: cfg.glow }));
    canopy.position.set(0, 0.32, 0.65);
    [-1.7, 1.7].forEach((wx) => {
      const thruster = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.26, 0.75, 8), new THREE.MeshBasicMaterial({ color: cfg.glow }));
      thruster.rotation.x = Math.PI / 2;
      thruster.position.set(wx, 0, -0.85);
      ship.add(thruster);
    });
    ship.add(hull, nose, wing, canopy);
    root.add(ship);
    shuttles.push({ obj: ship, radiusX: cfg.rx, radiusZ: cfg.rz, height: cfg.h, speed: cfg.spd, phase: cfg.phase });
  });

  // =========================================================================
  // MEGA-PLAZA EXPANSION DISTRICTS: RC SPEEDWAY, OBSERVATORY, PARKOUR TOWER,
  // NEXO CAFE, WISHING FOUNTAIN, DANCEFLOOR, ZEN POND, MEMORIAL, CORGI PET & TELEPORTERS
  // =========================================================================
  // A. Wishing Fountain Glow Ring on South Edge of Central Fountain (0, 2.2)
  const wishingGlow = new THREE.Mesh(
    new THREE.RingGeometry(0.85, 1.15, 24),
    new THREE.MeshBasicMaterial({ color: 0xfacc15, side: THREE.DoubleSide })
  );
  wishingGlow.rotation.x = -Math.PI / 2;
  wishingGlow.position.set(0, 0.04, 2.2);
  root.add(wishingGlow);
  registerClickable(wishingGlow, 'WISHING_FOUNTAIN');

  // B. FULL-LOBBY SKY-GROUND-SKY MEGA GRAND PRIX 3D RC CIRCUIT (400-segment Catmull-Rom Spline)
  const rcCx = 0;
  const rcCz = 0;
  const rcHalfW = 3.95;
  const rcWaypoints = [
    new THREE.Vector3(37.5, 0.0, -3.5),   // Start/Finish Straight beside RC Booth (Ground)
    new THREE.Vector3(38.0, 2.2, -23.0),  // North Climb Ramp past Nexo Café
    new THREE.Vector3(45.0, 9.0, -45.0),  // North-East Sky Ascent
    new THREE.Vector3(23.0, 14.8, -57.0), // Skyway Overpass #1 East above North Portal
    new THREE.Vector3(-9.0, 17.5, -60.0), // High Sky Apex above Lobby North
    new THREE.Vector3(-39.0, 14.8, -54.0),// Skyway West sweeping above Zen Koi Pond
    new THREE.Vector3(-60.0, 8.6, -40.0), // West Sky Descent behind Observatory
    new THREE.Vector3(-67.0, 1.8, -16.0), // Landing Touchdown West Outer Curve
    new THREE.Vector3(-57.0, 0.0, 3.0),   // Ground West Chicane
    new THREE.Vector3(-69.0, 0.0, 23.0),  // Ground West Outer Bend behind Parkour
    new THREE.Vector3(-53.0, 0.0, 48.0),  // Ground South-West Sweeper
    new THREE.Vector3(-24.0, 0.0, 59.0),  // Ground South Straight behind Soccer Stadium
    new THREE.Vector3(2.0, 0.0, 64.0),    // Ground South Apex behind Titan Memorial
    new THREE.Vector3(32.0, 0.0, 56.0),   // Ground South-East Bend behind Basketball Court
    new THREE.Vector3(59.0, 5.2, 44.0),   // 2nd Climb Ramp East Sky Bridge
    new THREE.Vector3(82.0, 12.2, 25.0),  // Far East Skyway High Curve
    new THREE.Vector3(84.0, 14.5, -7.0),  // Far East Skyway Straightaway
    new THREE.Vector3(65.0, 9.2, -24.0),  // East Double Hairpin Sky Descent
    new THREE.Vector3(55.0, 2.8, -5.0),   // East Infield Touchdown Ramp
    new THREE.Vector3(64.0, 0.0, 15.0),   // Ground East Infield S-Chicane
    new THREE.Vector3(49.0, 0.0, 29.0),   // Final Ground Hairpin Turn
    new THREE.Vector3(38.5, 0.0, 16.0),   // Final Ground Straight Lead-In to Finish Line
  ];
  const rcCurve = new THREE.CatmullRomCurve3(rcWaypoints, true, 'catmullrom', 0.48);
  const trackSegs = 400;
  const spacedPts = rcCurve.getSpacedPoints(trackSegs);
  const rcTotalLen = rcCurve.getLength();
  const avgSegLen = rcTotalLen / trackSegs;

  const rcSamples: Array<{ x: number; y: number; z: number; tx: number; ty: number; tz: number; nx: number; nz: number; s: number }> = [];
  for (let i = 0; i < trackSegs; i++) {
    const p0 = spacedPts[i];
    const p1 = spacedPts[(i + 1) % trackSegs];
    const dx = p1.x - p0.x;
    const dy = p1.y - p0.y;
    const dz = p1.z - p0.z;
    const len3 = Math.hypot(dx, dy, dz) || 1;
    const tx = dx / len3;
    const ty = dy / len3;
    const tz = dz / len3;
    const hLen = Math.hypot(dx, dz) || 1;
    const nx = -dz / hLen;
    const nz = dx / hLen;
    rcSamples.push({ x: p0.x, y: p0.y, z: p0.z, tx, ty, tz, nx, nz, s: i / trackSegs });
  }

  const rcGroup = new THREE.Group();
  const tarmacMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.72, metalness: 0.35 });
  const skyUnderMat = new THREE.MeshBasicMaterial({ color: 0x0284c7, transparent: true, opacity: 0.42 });
  const railGlassMat = new THREE.MeshBasicMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.36 });
  const curbCyanMat = new THREE.MeshBasicMaterial({ color: 0x00f0ff });
  const curbRedMat = new THREE.MeshBasicMaterial({ color: 0xf43f5e });
  const curbAmberMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
  const dashMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });

  for (let i = 0; i < trackSegs; i++) {
    const cur = rcSamples[i];
    const nxt = rcSamples[(i + 1) % trackSegs];
    const mx = (cur.x + nxt.x) * 0.5;
    const my = (cur.y + nxt.y) * 0.5;
    const mz = (cur.z + nxt.z) * 0.5;
    const segLen = Math.hypot(nxt.x - cur.x, nxt.y - cur.y, nxt.z - cur.z) + 0.36;
    const angY = Math.atan2(cur.tx, cur.tz);
    const slopePitch = -Math.asin(THREE.MathUtils.clamp(cur.ty, -0.95, 0.95));
    const isElevated = my > 0.65;

    const segPivot = new THREE.Group();
    segPivot.position.set(mx, my + 0.04, mz);
    segPivot.rotation.order = 'YXZ';
    segPivot.rotation.y = angY;
    segPivot.rotation.x = slopePitch;

    const road = new THREE.Mesh(new THREE.BoxGeometry(rcHalfW * 2, isElevated ? 0.16 : 0.07, segLen), tarmacMat);
    segPivot.add(road);

    const inCurb = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, isElevated ? 0.22 : 0.14, segLen),
      i % 2 === 0 ? curbCyanMat : curbAmberMat
    );
    inCurb.position.set(-(rcHalfW - 0.04), 0.03, 0);

    const outCurb = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, isElevated ? 0.22 : 0.14, segLen),
      i % 2 === 0 ? curbRedMat : dashMat
    );
    outCurb.position.set(rcHalfW - 0.04, 0.03, 0);
    segPivot.add(inCurb, outCurb);

    if (isElevated) {
      const underStrip = new THREE.Mesh(new THREE.BoxGeometry(rcHalfW * 1.5, 0.06, segLen), skyUnderMat);
      underStrip.position.y = -0.10;
      const railL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.42, segLen), railGlassMat);
      railL.position.set(-rcHalfW + 0.05, 0.28, 0);
      const railR = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.42, segLen), railGlassMat);
      railR.position.set(rcHalfW - 0.05, 0.28, 0);
      segPivot.add(underStrip, railL, railR);

      if (i % 10 === 0 && my > 1.2) {
        [-rcHalfW + 0.45, rcHalfW - 0.45].forEach((px) => {
          const pylon = new THREE.Mesh(
            new THREE.CylinderGeometry(0.16, 0.24, my, 8),
            shopMetalMat
          );
          pylon.position.set(mx + cur.nx * px, my * 0.5, mz + cur.nz * px);
          const ring = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.04, 6, 12), curbCyanMat);
          ring.rotation.x = Math.PI / 2;
          ring.position.set(mx + cur.nx * px, my - 0.35, mz + cur.nz * px);
          rcGroup.add(pylon, ring);
        });
      }
    }

    if (i % 2 === 0) {
      const dash = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.08, segLen * 0.54), dashMat);
      dash.position.y = 0.025;
      segPivot.add(dash);
    }

    rcGroup.add(segPivot);
  }

  // Helper to sample exact 3D position & frame at normalized spline s in [0..1)
  const sampleRcAt = (sNorm: number) => {
    const wrapped = ((sNorm % 1) + 1) % 1;
    const idx = Math.floor(wrapped * trackSegs) % trackSegs;
    return rcSamples[idx];
  };

  // Start/Finish Checkered Arch Gantry at s = 0
  const startSample = rcSamples[0];
  const startGantry = new THREE.Group();
  startGantry.position.set(startSample.x, startSample.y, startSample.z);
  startGantry.rotation.y = Math.atan2(startSample.tx, startSample.tz);
  [-rcHalfW - 0.28, rcHalfW + 0.28].forEach((gx) => {
    const p = new THREE.Mesh(new THREE.BoxGeometry(0.36, 3.8, 0.36), shopMetalMat);
    p.position.set(gx, 1.9, 0);
    startGantry.add(p);
  });
  const gantryBanner = createStorefrontSignMesh(
    'META · CIRCUITO AÉREO DEL LOBBY',
    'CIELO Y TIERRA 360° · CURVAS & OBSTÁCULOS',
    '#facc15',
    '#111827',
    maxAnisotropy,
    7.6,
    1.1
  );
  disposableTextures.push(gantryBanner.tex);
  gantryBanner.mesh.position.set(0, 3.65, 0);
  startGantry.add(gantryBanner.mesh);
  for (let c = -6; c <= 6; c++) {
    const tile = new THREE.Mesh(
      new THREE.BoxGeometry(0.58, 0.085, 0.58),
      new THREE.MeshBasicMaterial({ color: c % 2 === 0 ? 0xf8fafc : 0x0f172a })
    );
    tile.position.set(c * 0.58, 0.045, 0);
    startGantry.add(tile);
  }
  rcGroup.add(startGantry);

  // 6 Elevated Neon Tunnel Arches distributed along Skyways & Ground Sectors
  [0.14, 0.25, 0.42, 0.58, 0.74, 0.88].forEach((archS, idx) => {
    const sp = sampleRcAt(archS);
    const arch = new THREE.Group();
    arch.position.set(sp.x, sp.y, sp.z);
    arch.rotation.order = 'YXZ';
    arch.rotation.y = Math.atan2(sp.tx, sp.tz);
    arch.rotation.x = -Math.asin(THREE.MathUtils.clamp(sp.ty, -0.95, 0.95));
    const col = idx % 3 === 0 ? 0x00f0ff : idx % 3 === 1 ? 0xd946ef : 0xf43f5e;
    const hoop = new THREE.Mesh(
      new THREE.TorusGeometry(rcHalfW + 0.38, 0.16, 8, 24, Math.PI),
      new THREE.MeshBasicMaterial({ color: col })
    );
    hoop.position.y = 0.22;
    arch.add(hoop);
    rcGroup.add(arch);
  });

  // 10 Glowing Green Boost Strips around both Ground & Sky segments
  const rcBoostStrips = [0.08, 0.17, 0.27, 0.37, 0.47, 0.57, 0.67, 0.77, 0.87, 0.94].map((s) => {
    const sp = sampleRcAt(s);
    const pad = new THREE.Mesh(
      new THREE.BoxGeometry(3.2, 0.095, 2.2),
      new THREE.MeshBasicMaterial({ color: 0x10b981 })
    );
    pad.position.set(sp.x, sp.y + 0.07, sp.z);
    pad.rotation.order = 'YXZ';
    pad.rotation.y = Math.atan2(sp.tx, sp.tz);
    pad.rotation.x = -Math.asin(THREE.MathUtils.clamp(sp.ty, -0.95, 0.95));
    rcGroup.add(pad);
    return { s, x: sp.x, y: sp.y, z: sp.z };
  });

  // 26 Physical 3D Track Obstacles positioned accurately in 3D on Ground & Sky sections
  const coneMat = new THREE.MeshStandardMaterial({ color: 0xf97316, emissive: 0xea580c, emissiveIntensity: 0.45, roughness: 0.45 });
  const coneStripeMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });
  const barrierMat = new THREE.MeshStandardMaterial({ color: 0xe11d48, emissive: 0xbe123c, emissiveIntensity: 0.4, roughness: 0.4 });
  const drumMat = new THREE.MeshStandardMaterial({ color: 0xeab308, emissive: 0xca8a04, emissiveIntensity: 0.35, roughness: 0.5 });

  const obstacleSpecs: Array<{ s: number; lat: number; kind: 'CONE' | 'BARRIER' | 'DRUM' }> = [
    { s: 0.05, lat: 1.85, kind: 'CONE' },
    { s: 0.10, lat: -1.75, kind: 'BARRIER' },
    { s: 0.14, lat: 1.6, kind: 'DRUM' },
    { s: 0.19, lat: -1.7, kind: 'CONE' },
    { s: 0.23, lat: 1.75, kind: 'BARRIER' },
    { s: 0.28, lat: -1.45, kind: 'DRUM' },
    { s: 0.32, lat: 1.8, kind: 'CONE' },
    { s: 0.36, lat: -1.65, kind: 'BARRIER' },
    { s: 0.40, lat: 1.6, kind: 'DRUM' },
    { s: 0.44, lat: -1.75, kind: 'CONE' },
    { s: 0.48, lat: 1.55, kind: 'BARRIER' },
    { s: 0.53, lat: -1.55, kind: 'DRUM' },
    { s: 0.58, lat: 1.75, kind: 'CONE' },
    { s: 0.62, lat: -1.65, kind: 'BARRIER' },
    { s: 0.66, lat: 1.5, kind: 'DRUM' },
    { s: 0.71, lat: -1.65, kind: 'CONE' },
    { s: 0.75, lat: 1.7, kind: 'BARRIER' },
    { s: 0.79, lat: -1.5, kind: 'DRUM' },
    { s: 0.83, lat: 1.7, kind: 'CONE' },
    { s: 0.86, lat: -1.6, kind: 'BARRIER' },
    { s: 0.89, lat: 1.55, kind: 'DRUM' },
    { s: 0.91, lat: -1.5, kind: 'CONE' },
    { s: 0.93, lat: 1.7, kind: 'BARRIER' },
    { s: 0.95, lat: -1.55, kind: 'CONE' },
    { s: 0.965, lat: 1.55, kind: 'DRUM' },
    { s: 0.98, lat: -1.6, kind: 'CONE' },
  ];

  const rcObstacles = obstacleSpecs.map((spec) => {
    const sp = sampleRcAt(spec.s);
    const ox = sp.x + sp.nx * spec.lat;
    const oy = sp.y + 0.06;
    const oz = sp.z + sp.nz * spec.lat;
    const obsMesh = new THREE.Group();
    obsMesh.position.set(ox, oy, oz);
    obsMesh.rotation.order = 'YXZ';
    obsMesh.rotation.y = Math.atan2(sp.tx, sp.tz);
    obsMesh.rotation.x = -Math.asin(THREE.MathUtils.clamp(sp.ty, -0.95, 0.95));

    let radius = 0.45;
    if (spec.kind === 'CONE') {
      const base = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.08, 0.58), shopMetalMat);
      base.position.y = 0.04;
      const cone = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.25, 0.68, 10), coneMat);
      cone.position.y = 0.4;
      const stripe = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 0.14, 10), coneStripeMat);
      stripe.position.y = 0.44;
      obsMesh.add(base, cone, stripe);
      radius = 0.44;
    } else if (spec.kind === 'BARRIER') {
      const board = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.48, 0.32), barrierMat);
      board.position.y = 0.34;
      const trim = new THREE.Mesh(new THREE.BoxGeometry(1.58, 0.12, 0.34), curbAmberMat);
      trim.position.y = 0.42;
      [-0.58, 0.58].forEach((lx) => {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.22, 0.42), shopMetalMat);
        leg.position.set(lx, 0.11, 0);
        obsMesh.add(leg);
      });
      obsMesh.add(board, trim);
      radius = 0.72;
    } else {
      const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.74, 12), drumMat);
      drum.position.y = 0.37;
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.365, 0.365, 0.16, 12), shopMetalMat);
      band.position.y = 0.38;
      obsMesh.add(drum, band);
      radius = 0.5;
    }

    rcGroup.add(obsMesh);
    return { x: ox, y: oy, z: oz, radius, kind: spec.kind, mesh: obsMesh };
  });

  // RC Control Booth Station (31.0, -3.5) cleanly beside Start/Finish straight
  const rcBooth = new THREE.Group();
  rcBooth.position.set(31.0, 0, -3.5);
  const rcDeck = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.35, 4.2), shopMetalMat);
  rcDeck.position.y = 0.175;
  const rcConsole = new THREE.Mesh(new THREE.BoxGeometry(1.0, 1.0, 2.2), shopMetalMat);
  rcConsole.position.set(0.35, 0.85, 0);
  const rcScreen = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.65, 1.8), new THREE.MeshBasicMaterial({ color: 0x00f0ff }));
  rcScreen.position.set(-0.18, 1.45, 0);
  const rcSign = createStorefrontSignMesh(
    'TALLER & PISTA RC 3D',
    'MEJORA TU CARRO · PUENTES AÉREOS Y CURVAS',
    '#00f0ff',
    '#061426',
    maxAnisotropy,
    5.0,
    1.05
  );
  disposableTextures.push(rcSign.tex);
  rcSign.mesh.position.set(0, 3.3, 0);
  rcSign.mesh.rotation.y = -Math.PI / 2;
  const rcTrophyCar = createRcCarMesh(0x00f0ff, 0xfacc15, 0xfacc15, rcUpgrades);
  rcTrophyCar.position.set(0.35, 1.4, 0);
  rcTrophyCar.scale.setScalar(0.65);
  animatedSpinners.push(rcTrophyCar);
  rcBooth.add(rcDeck, rcConsole, rcScreen, rcSign.mesh, rcTrophyCar, createContactShadow(2.4, 0.45));
  rcGroup.add(rcBooth);
  root.add(rcGroup);
  registerClickable(rcBooth, 'RC_TRACK');

  // Spawn 4 Drivable / AI RC Cars on the Multi-Elevation Grid
  const playerStartSample = sampleRcAt(0.99);
  const playerRcCar = createRcCarMesh(0x00f0ff, 0xfacc15, 0xfacc15, rcUpgrades);
  playerRcCar.position.set(
    playerStartSample.x - playerStartSample.nx * 1.45,
    playerStartSample.y + 0.07,
    playerStartSample.z - playerStartSample.nz * 1.45
  );
  playerRcCar.rotation.order = 'YXZ';
  playerRcCar.rotation.y = Math.atan2(playerStartSample.tx, playerStartSample.tz);
  root.add(playerRcCar);
  registerClickable(playerRcCar, 'RC_TRACK');

  const botSpecs = [
    { name: 'Nitro-Bot Rojo', color: 0xf43f5e, glow: 0xfef08a, hex: '#f43f5e', baseSpeed: 0.044, laneOffset: -1.35 },
    { name: 'Turbo-Bot Rosa', color: 0xd946ef, glow: 0x00f0ff, hex: '#e879f9', baseSpeed: 0.041, laneOffset: 0.2 },
    { name: 'Vortex-Bot Verde', color: 0x10b981, glow: 0x34d399, hex: '#34d399', baseSpeed: 0.038, laneOffset: 1.45 },
  ];
  const botCars = botSpecs.map((b, idx) => {
    const mesh = createRcCarMesh(b.color, b.glow, b.color);
    const sp = sampleRcAt(1 - 0.01 * (idx + 1));
    mesh.position.set(sp.x + sp.nx * b.laneOffset, sp.y + 0.07, sp.z + sp.nz * b.laneOffset);
    mesh.rotation.order = 'YXZ';
    mesh.rotation.y = Math.atan2(sp.tx, sp.tz);
    root.add(mesh);
    return {
      mesh,
      name: b.name,
      colorHex: b.hex,
      baseSpeed: b.baseSpeed,
      laneOffset: b.laneOffset,
    };
  });

  const rcTrack = {
    cx: rcCx,
    cz: rcCz,
    halfWidth: rcHalfW,
    avgSegLen,
    samples: rcSamples,
    obstacles: rcObstacles,
    playerCar: playerRcCar,
    botCars,
    boostStrips: rcBoostStrips,
    boothExitPos: { x: 29.2, z: -3.5 },
    boothAnchor: rcBooth,
  };

  // C. Story Observatory / Códice Histórico (-42, -20)
  const obsGroup = new THREE.Group();
  obsGroup.position.set(-42, 0, -20);
  const obsPad = new THREE.Mesh(new THREE.CylinderGeometry(4.1, 4.5, 0.36, 8), shopMetalMat);
  obsPad.position.y = 0.18;
  const obsRing = new THREE.Mesh(new THREE.TorusGeometry(4.0, 0.08, 8, 24), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
  obsRing.rotation.x = Math.PI / 2;
  obsRing.position.y = 0.38;
  const obsDome = new THREE.Mesh(
    new THREE.SphereGeometry(2.6, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.5),
    new THREE.MeshStandardMaterial({ color: 0x0ea5e9, transparent: true, opacity: 0.32, roughness: 0.15 })
  );
  obsDome.position.y = 3.2;
  const obsGlobe = new THREE.Mesh(
    new THREE.IcosahedronGeometry(0.95, 1),
    new THREE.MeshBasicMaterial({ color: 0xfacc15, wireframe: true })
  );
  obsGlobe.position.y = 2.15;
  const obsSign = createStorefrontSignMesh(
    'CÓDICE DE LA HISTORIA',
    'ARCHIVOS · PERSONAJES · CAPÍTULOS',
    '#38bdf8',
    '#051024',
    maxAnisotropy,
    5.4,
    1.1
  );
  disposableTextures.push(obsSign.tex);
  obsSign.mesh.position.set(0, 5.2, 2.2);
  obsGroup.add(obsPad, obsRing, obsDome, obsGlobe, obsSign.mesh, createContactShadow(4.2, 0.45));
  animatedSpinners.push(obsGlobe);
  animatedFloaters.push({ obj: obsGlobe, baseY: 2.15, speed: 1.8, amp: 0.16 });
  root.add(obsGroup);
  registerClickable(obsGroup, 'STORY_ARCHIVE');

  // D. Neon Parkour Skywalk Tower & Golden Summit Chest (-44, 15)
  const hubWalkables: Array<{ x: number; y: number; z: number; w: number; h: number; d: number }> = [];
  const parkourBaseX = -44;
  const parkourBaseZ = 15;
  const parkourSteps = [
    { x: parkourBaseX + 4.4, y: 1.0, z: parkourBaseZ + 2.2, w: 3.0, h: 0.4, d: 3.0, col: 0x00f0ff },
    { x: parkourBaseX + 2.6, y: 2.0, z: parkourBaseZ + 4.4, w: 2.8, h: 0.4, d: 2.8, col: 0x38bdf8 },
    { x: parkourBaseX - 1.2, y: 3.0, z: parkourBaseZ + 4.6, w: 2.8, h: 0.4, d: 2.8, col: 0xa855f7 },
    { x: parkourBaseX - 4.2, y: 4.0, z: parkourBaseZ + 2.0, w: 2.8, h: 0.4, d: 2.8, col: 0xd946ef },
    { x: parkourBaseX - 3.6, y: 5.0, z: parkourBaseZ - 2.0, w: 3.0, h: 0.4, d: 3.0, col: 0x10b981 },
    { x: parkourBaseX, y: 6.0, z: parkourBaseZ, w: 4.6, h: 0.45, d: 4.6, col: 0xfacc15 },
  ];
  parkourSteps.forEach((st) => {
    const plat = new THREE.Mesh(
      new THREE.BoxGeometry(st.w, st.h, st.d),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.35, metalness: 0.8 })
    );
    plat.position.set(st.x, st.y - st.h / 2, st.z);
    const rim = new THREE.Mesh(
      new THREE.BoxGeometry(st.w + 0.08, 0.1, st.d + 0.08),
      new THREE.MeshBasicMaterial({ color: st.col })
    );
    rim.position.set(st.x, st.y - 0.04, st.z);
    root.add(plat, rim);
    hubWalkables.push({ x: st.x, y: st.y, z: st.z, w: st.w, h: st.h, d: st.d });
  });
  const parkourChestMesh = new THREE.Group();
  parkourChestMesh.position.set(parkourBaseX, 6.0, parkourBaseZ);
  const chestBox = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.85, 0.9), shopGoldMat);
  chestBox.position.y = 0.425;
  const chestLid = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.28, 0.96), shopMetalMat);
  chestLid.position.y = 0.92;
  const chestGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), new THREE.MeshBasicMaterial({ color: 0x00f0ff }));
  chestGem.position.y = 1.65;
  parkourChestMesh.add(chestBox, chestLid, chestGem);
  animatedSpinners.push(chestGem);
  animatedFloaters.push({ obj: chestGem, baseY: 1.65, speed: 2.5, amp: 0.16 });
  root.add(parkourChestMesh);
  registerClickable(parkourChestMesh, 'PARKOUR_CHEST');

  // E. Nexo Café Pavilion (28, -33)
  const cafeGroup = new THREE.Group();
  cafeGroup.position.set(28, 0, -33);
  const cafePad = new THREE.Mesh(new THREE.CylinderGeometry(3.8, 4.1, 0.3, 12), shopMetalMat);
  cafePad.position.y = 0.15;
  const cafeCounter = new THREE.Mesh(new THREE.BoxGeometry(3.6, 1.05, 0.95), shopMetalMat);
  cafeCounter.position.set(0, 0.82, 0.85);
  const espressoMachine = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.72, 0.55), shopGoldMat);
  espressoMachine.position.set(0.9, 1.7, 0.85);
  const cafeRoof = new THREE.Mesh(
    new THREE.ConeGeometry(4.2, 1.2, 8),
    new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.4, metalness: 0.4 })
  );
  cafeRoof.position.y = 4.3;
  const cafeSign = createStorefrontSignMesh(
    'NEXO CAFÉ',
    'ESPRESSO TURBO +22% VELOCIDAD',
    '#fbbf24',
    '#211205',
    maxAnisotropy,
    4.6,
    0.95
  );
  disposableTextures.push(cafeSign.tex);
  cafeSign.mesh.position.set(0, 3.45, 2.3);
  const baristaNpc = createHubNpcMesh('BARISTA');
  baristaNpc.position.set(-0.5, 0.3, -0.2);
  cafeGroup.add(cafePad, cafeCounter, espressoMachine, cafeRoof, cafeSign.mesh, baristaNpc, createContactShadow(4.0, 0.45));
  root.add(cafeGroup);
  registerClickable(cafeGroup, 'NEXUS_CAFE');

  // F. 4x4 Interactive Cyber-Dancefloor beside DJ Nova (20.5, 4.5)
  const danceTiles: Array<{ x: number; z: number; halfSize: number; mesh: THREE.Mesh; lit: boolean; baseColor: number }> = [];
  const danceColors = [0x00f0ff, 0xd946ef, 0x38bdf8, 0xf43f5e];
  for (let gx = 0; gx < 4; gx++) {
    for (let gz = 0; gz < 4; gz++) {
      const tx = 18.6 + gx * 1.25;
      const tz = 3.2 + gz * 1.25;
      const baseColor = danceColors[(gx + gz) % danceColors.length];
      const tileMesh = new THREE.Mesh(
        new THREE.BoxGeometry(1.12, 0.06, 1.12),
        new THREE.MeshBasicMaterial({ color: baseColor, transparent: true, opacity: 0.35 })
      );
      tileMesh.position.set(tx, 0.05, tz);
      root.add(tileMesh);
      danceTiles.push({ x: tx, z: tz, halfSize: 0.56, mesh: tileMesh, lit: false, baseColor });
    }
  }

  // G. Zen Cyber-Koi Garden & Pond (-37, -36)
  const zenGroup = new THREE.Group();
  zenGroup.position.set(-37, 0, -36);
  const zenRim = new THREE.Mesh(new THREE.CylinderGeometry(5.6, 6.0, 0.32, 24), shopMetalMat);
  zenRim.position.y = 0.16;
  const zenWater = new THREE.Mesh(
    new THREE.CylinderGeometry(5.1, 5.1, 0.14, 24),
    new THREE.MeshStandardMaterial({ color: 0x0ea5e9, emissive: 0x0284c7, emissiveIntensity: 0.65, roughness: 0.1 })
  );
  zenWater.position.y = 0.28;
  zenGroup.add(zenRim, zenWater);
  const zenFish: Array<{ mesh: THREE.Group; phase: number; radiusX: number; radiusZ: number }> = [];
  for (let kf = 0; kf < 4; kf++) {
    const koi = new THREE.Group();
    const fBody = new THREE.Mesh(
      new THREE.ConeGeometry(0.18, 0.7, 6),
      new THREE.MeshBasicMaterial({ color: kf % 2 === 0 ? 0xf97316 : 0xfacc15 })
    );
    fBody.rotation.x = Math.PI / 2;
    koi.add(fBody);
    koi.position.y = 0.38;
    zenGroup.add(koi);
    zenFish.push({ mesh: koi, phase: kf * 1.57, radiusX: 2.2 + (kf % 2) * 1.2, radiusZ: 1.9 + (kf % 2) * 1.1 });
  }
  root.add(zenGroup);
  colliders.push({ x: -37, z: -36, radius: 5.5 });

  // H. Vanguard Titan Memorial Statue (0, 44)
  const memGroup = new THREE.Group();
  memGroup.position.set(0, 0, 44);
  memGroup.rotation.y = Math.PI;
  const memBase = new THREE.Mesh(new THREE.CylinderGeometry(2.8, 3.3, 0.9, 8), shopMetalMat);
  memBase.position.y = 0.45;
  const memBody = new THREE.Mesh(new THREE.BoxGeometry(1.6, 3.2, 1.0), shopGoldMat);
  memBody.position.y = 2.5;
  const memHead = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.9, 0.85), shopGoldMat);
  memHead.position.y = 4.6;
  const memHalo = new THREE.Mesh(new THREE.TorusGeometry(2.2, 0.08, 8, 32), new THREE.MeshBasicMaterial({ color: 0x00f0ff }));
  memHalo.position.y = 3.4;
  animatedSpinners.push(memHalo);
  memGroup.add(memBase, memBody, memHead, memHalo, createContactShadow(3.0, 0.48));
  root.add(memGroup);
  colliders.push({ x: 0, z: 44, radius: 2.8 });

  // I. 4 Bidirectional Plaza Quick Teleporters
  const hubTeleporters: Array<{ id: string; x: number; z: number; targetX: number; targetZ: number; ring: THREE.Object3D }> = [];
  [
    { id: 'HUB_TP_1', x: -8.0, z: -10.0, tx: -36.0, tz: -16.0, col: 0x38bdf8 },
    { id: 'HUB_TP_2', x: -36.0, z: -16.0, tx: -8.0, tz: -10.0, col: 0x38bdf8 },
    { id: 'HUB_TP_3', x: 8.0, z: 10.0, tx: 29.2, tz: -3.5, col: 0xfacc15 },
    { id: 'HUB_TP_4', x: 29.2, z: -3.5, tx: 8.0, tz: 10.0, col: 0xfacc15 },
  ].forEach((tp) => {
    const tpMesh = createArenaTeleporterMesh(tp.col);
    tpMesh.position.set(tp.x, 0, tp.z);
    root.add(tpMesh);
    hubTeleporters.push({ id: tp.id, x: tp.x, z: tp.z, targetX: tp.tx, targetZ: tp.tz, ring: tpMesh.userData.ring });
  });

  // J. Patrolling Cyber-Corgi Robot Pet around Fountain
  const petDog = new THREE.Group();
  const dogBody = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.34, 0.72), shopGoldMat);
  dogBody.position.y = 0.32;
  const dogHead = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.32, 0.36), shopGoldMat);
  dogHead.position.set(0, 0.5, 0.42);
  const dogVisor = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.1, 0.06), new THREE.MeshBasicMaterial({ color: 0x00f0ff }));
  dogVisor.position.set(0, 0.54, 0.6);
  petDog.add(dogBody, dogHead, dogVisor, createContactShadow(0.45, 0.35));
  petDog.position.set(8.2, 0, -2.0);
  root.add(petDog);

  // K. Reflex Training Pillar (-7.5, 34)
  const reflexGroup = new THREE.Group();
  reflexGroup.position.set(-7.5, 0, 34);
  const refCol = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.55, 2.8, 8), shopMetalMat);
  refCol.position.y = 1.4;
  const refOrb = new THREE.Mesh(new THREE.OctahedronGeometry(0.45, 0), new THREE.MeshBasicMaterial({ color: 0xf97316 }));
  refOrb.position.y = 3.2;
  animatedSpinners.push(refOrb);
  reflexGroup.add(refCol, refOrb, createContactShadow(0.8, 0.4));
  root.add(reflexGroup);
  colliders.push({ x: -7.5, z: 34, radius: 0.75 });

  // =========================================================================
  // PLAZA DECORATIONS: TREES, BENCHES, CYBER STREETLAMPS, SKY BILLBOARDS & DRONES
  // =========================================================================
  const treeCoords: Array<[number, number, number]> = [
    [-7.8, 3.8, 0x10b981],
    [7.8, 3.8, 0x10b981],
    [-29.5, 2.5, 0x06b6d4],
    [29.5, 2.5, 0xd946ef],
    [-8.5, -26.5, 0xf43f5e],
    [8.5, -26.5, 0x10b981],
    [-29.0, -10.0, 0xf59e0b],
    [29.0, -10.0, 0x06b6d4],
    [-38.5, 22.0, 0x10b981],
    [29.5, 34.5, 0xf97316],
    [-26.5, -22.5, 0xfacc15],
    [26.5, -22.5, 0x00f0ff],
    [-5.5, 32.0, 0x10b981],
    [5.5, 32.0, 0xf97316],
    [-12.5, 8.0, 0x06b6d4],
    [12.5, 8.0, 0xec4899],
    [-86.0, -40.0, 0x00f0ff],
    [88.0, -52.0, 0x10b981],
    [-88.0, 38.0, 0xd946ef],
    [88.0, 48.0, 0xfacc15],
    [0, -88.0, 0x38bdf8],
    [0, 88.0, 0xf97316],
  ];
  treeCoords.forEach(([tx, tz, col]) => {
    const tree = createCyberTreeMesh(col);
    tree.position.set(tx, 0, tz);
    root.add(tree);
    colliders.push({ x: tx, z: tz, radius: 0.85 });
  });

  // Cyber-Neon Streetlamps along Main Avenues & Outer Promenade
  const lampCoords: Array<[number, number, number]> = [
    [-3.2, -9.0, 0x00f0ff],
    [3.2, -9.0, 0x00f0ff],
    [-3.2, 6.2, 0x10b981],
    [3.2, 6.2, 0x10b981],
    [-11.2, -4.4, 0xec4899],
    [11.2, -4.4, 0xa855f7],
    [-11.2, -16.8, 0xf59e0b],
    [11.2, -16.8, 0x38bdf8],
    [-82.0, 0, 0x00f0ff],
    [98.0, 0, 0xfacc15],
    [0, -82.0, 0x38bdf8],
    [0, 82.0, 0x10b981],
  ];
  lampCoords.forEach(([lx, lz, col]) => {
    const lamp = new THREE.Group();
    lamp.position.set(lx, 0, lz);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.14, 4.4, 8), shopMetalMat);
    pole.position.y = 2.2;
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.12, 0.14), shopMetalMat);
    arm.position.set(lx > 0 ? -0.32 : 0.32, 4.35, 0);
    const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.12, 0.24), new THREE.MeshBasicMaterial({ color: col }));
    bulb.position.set(lx > 0 ? -0.45 : 0.45, 4.24, 0);
    lamp.add(pole, arm, bulb, createContactShadow(0.55, 0.35));
    root.add(lamp);
    colliders.push({ x: lx, z: lz, radius: 0.35 });
  });

  // Elevated Floating Holographic Plaza Billboards (3)
  const skyBoards: Array<{ title: string; sub: string; accent: string; bg: string; x: number; y: number; z: number; ry: number }> = [
    {
      title: 'MEGA PLAZA ORBITAL APEX',
      sub: '40 SECTORES · CIRCUITO RC TOTAL · CÓDICE · PARKOUR · CASINO',
      accent: '#00f0ff',
      bg: '#041221',
      x: 0,
      y: 9.8,
      z: -36.5,
      ry: 0,
    },
    {
      title: 'COPA PENALES & BÁSQUET',
      sub: 'GANA HASTA +75 🪙 SUPERANDO AL ARQUERO ÉLITE',
      accent: '#34d399',
      bg: '#041e15',
      x: 0,
      y: 7.8,
      z: 33.5,
      ry: Math.PI,
    },
    {
      title: 'GRAND PRIX RC · TODO EL LOBBY',
      sub: 'CARRERA 3 VUELTAS VS BOTS · +120 🪙 AL 1° LUGAR',
      accent: '#facc15',
      bg: '#1c1404',
      x: 56.0,
      y: 9.8,
      z: -3.5,
      ry: -Math.PI / 2,
    },
  ];
  skyBoards.forEach((sb, idx) => {
    const sign = createStorefrontSignMesh(sb.title, sb.sub, sb.accent, sb.bg, maxAnisotropy, 9.8, 1.95);
    disposableTextures.push(sign.tex);
    sign.mesh.position.set(sb.x, sb.y, sb.z);
    sign.mesh.rotation.y = sb.ry;
    root.add(sign.mesh);
    animatedFloaters.push({ obj: sign.mesh, baseY: sb.y, speed: 1.5 + idx * 0.3, amp: 0.2 });
  });

  [
    { x: -5.4, z: -2.0, ry: Math.PI / 2, c: 0x00f0ff },
    { x: 5.4, z: -2.0, ry: -Math.PI / 2, c: 0x00f0ff },
    { x: -4.8, z: 3.4, ry: Math.PI * 0.75, c: 0xf59e0b },
    { x: 4.8, z: 3.4, ry: -Math.PI * 0.75, c: 0xd946ef },
    { x: -12.0, z: -20.0, ry: Math.PI * 0.25, c: 0xf43f5e },
    { x: 12.0, z: -20.0, ry: -Math.PI * 0.25, c: 0x10b981 },
    { x: -5.2, z: 12.0, ry: 0, c: 0x10b981 },
    { x: 5.2, z: 12.0, ry: 0, c: 0xf97316 },
  ].forEach((b) => {
    const bench = createCyberBenchMesh(b.c);
    bench.position.set(b.x, 0, b.z);
    bench.rotation.y = b.ry;
    root.add(bench);
  });

  for (let d = 0; d < 8; d++) {
    const drone = createCyberDroneMesh();
    drone.scale.setScalar(0.88);
    root.add(drone);
    orbitDrones.push({
      obj: drone,
      radius: 13.0 + d * 4.4,
      height: 7.4 + (d % 3) * 1.8,
      speed: (d % 2 === 0 ? 1 : -1) * (0.28 + d * 0.07),
      phase: (d / 8) * Math.PI * 2,
    });
  }

  // =========================================================================
  // LOGROS CYBER FLOATING HOLOGRAM GALLERY RING (around Central Plaza Fountain)
  // =========================================================================
  const unlockedSet = new Set<CyberAchievementId>(unlockedAchievements);
  const holoAnglesDeg = [145, 158, 171, 184, 197, 210, 223, 236, 48, 35, 22, 9, -4, -17, -30, -43];
  const holoRadius = 8.8;
  const holoCenterZ = -2.0;
  const achievementHolos: HubAchievementHologramSlot[] = [];

  CYBER_ACHIEVEMENTS.forEach((def, idx) => {
    const angleRad = ((holoAnglesDeg[idx] ?? idx * 24) * Math.PI) / 180;
    const hx = Math.cos(angleRad) * holoRadius;
    const hz = holoCenterZ + Math.sin(angleRad) * holoRadius;
    const rotY = Math.atan2(-hx, holoCenterZ - hz);

    const mount = new THREE.Group();
    mount.position.set(hx, 0, hz);
    mount.rotation.y = rotY;
    root.add(mount);

    const isUnlocked = unlockedSet.has(def.id);
    const built = createAchievementHologramVisual(def, isUnlocked, maxAnisotropy);
    mount.add(built.visual);
    if (built.tex) {
      disposableTextures.push(built.tex);
    }

    registerClickable(mount, 'ACHIEVEMENTS_HALL');
    colliders.push({ x: hx, z: hz, radius: 0.78 });

    achievementHolos.push({
      id: def.id,
      def,
      x: hx,
      z: hz,
      rotY,
      unlocked: isUnlocked,
      mount,
      spinners: built.spinners,
      floaters: built.floaters,
      tex: built.tex,
    });
  });

  // Dedicated Plaza Sanctuary Hologram Terminal (East-South Plaza Entrance)
  const hallTerminal = new THREE.Group();
  hallTerminal.position.set(4.6, 0, 5.2);
  hallTerminal.rotation.y = -0.6;
  const hallBase = new THREE.Mesh(
    new THREE.CylinderGeometry(0.85, 1.05, 0.35, 8),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.3, metalness: 0.85 })
  );
  hallBase.position.y = 0.175;
  const hallPillar = new THREE.Mesh(
    new THREE.BoxGeometry(0.48, 1.35, 0.36),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.35, metalness: 0.8 })
  );
  hallPillar.position.y = 0.9;
  const hallScreen = new THREE.Mesh(
    new THREE.BoxGeometry(1.15, 0.72, 0.1),
    new THREE.MeshStandardMaterial({
      color: 0x00f0ff,
      emissive: 0x0284c7,
      emissiveIntensity: 0.85,
    })
  );
  hallScreen.position.set(0, 1.62, 0.08);
  hallScreen.rotation.x = -0.25;
  const hallSign = createStorefrontSignMesh(
    'LOGROS CYBER 3D',
    `${unlockedSet.size}/${CYBER_ACHIEVEMENTS.length} HOLOGRAMAS ACTIVOS`,
    '#38bdf8',
    '#050b18',
    maxAnisotropy,
    2.6,
    0.72
  );
  disposableTextures.push(hallSign.tex);
  hallSign.mesh.position.set(0, 2.48, 0);
  hallTerminal.add(hallBase, hallPillar, hallScreen, hallSign.mesh, createContactShadow(1.1, 0.42));
  animatedFloaters.push({ obj: hallSign.mesh, baseY: 2.48, speed: 1.9, amp: 0.08 });
  root.add(hallTerminal);
  registerClickable(hallTerminal, 'ACHIEVEMENTS_HALL');

  const isBossNext = nextSector % 10 === 0;
  const isMiniBossNext = !isBossNext && nextSector % 5 === 0;
  const padded = nextSector < 10 ? `0${nextSector}` : `${nextSector}`;

  const stations: HubStationMeta[] = [
    {
      id: 'ACHIEVEMENTS_HALL',
      title: `GALERÍA DE LOGROS CYBER (${unlockedSet.size}/${CYBER_ACHIEVEMENTS.length})`,
      actionLabel: 'VER LOGROS CYBER',
      subtitle: 'Hologramas Flotantes 3D de Jefes, Puntaje y Hazañas Orbitales',
      x: 4.6,
      z: 5.2,
      interactRadius: 3.4,
      collisionRadius: 1.05,
    },
    {
      id: 'RC_TRACK',
      title: 'PISTA DE CARRERAS RC GRAND PRIX',
      actionLabel: 'CORRER CARRERA RC VS BOTS',
      subtitle: 'Circuito con Curvas, Chicanes y Obstáculos · 3 Vueltas vs Bots IA · +120 🪙',
      x: 31.0,
      z: -3.5,
      interactRadius: 4.8,
      collisionRadius: 1.7,
    },
    {
      id: 'STORY_ARCHIVE',
      title: 'CÓDICE DE LA HISTORIA // OBSERVATORIO',
      actionLabel: 'ABRIR CÓDICE DE HISTORIA',
      subtitle: 'Expedientes de Personajes, Audio-Logs y Capítulos APEX-40',
      x: -42.0,
      z: -20.0,
      interactRadius: 4.8,
      collisionRadius: 3.1,
    },
    {
      id: 'NEXUS_CAFE',
      title: 'NEXO CAFÉ // BARRA ESPACIAL',
      actionLabel: 'TOMAR ESPRESSO TURBO',
      subtitle: 'Barista Kai · +22% Velocidad en la Plaza por 45s y +15 Escudo',
      x: 28.0,
      z: -33.0,
      interactRadius: 4.6,
      collisionRadius: 2.5,
      npcGroup: baristaNpc,
    },
    {
      id: 'WISHING_FOUNTAIN',
      title: 'FUENTE DE LOS DESEOS CYBER',
      actionLabel: 'LANZAR MONEDA (10 🪙)',
      subtitle: 'Pide un Deseo: Bendición aleatoria de Salud, Escudo, Apex o +30 🪙',
      x: 0,
      z: 2.2,
      interactRadius: 4.4,
      collisionRadius: 0,
    },
    {
      id: 'PARKOUR_CHEST',
      title: 'COFRE DORADO · CIMA PARKOUR SKYWALK',
      actionLabel: 'ABRIR COFRE DORADO (+60 🪙)',
      subtitle: 'Premio para escaladores de la Torre Neón Skywalk',
      x: parkourBaseX,
      z: parkourBaseZ,
      interactRadius: 3.8,
      collisionRadius: 0,
    },
    {
      id: 'SHOP_KIOSK',
      title: 'ARMERÍA APEX // ARSENAL & TRAJES',
      actionLabel: 'ABRIR ARMERÍA',
      subtitle: 'Armero Kael · Trajes, Armas, Bombas y Escudos',
      x: -18.5,
      z: -13.5,
      interactRadius: 4.6,
      collisionRadius: 2.7,
      npcGroup: armorerNpc,
    },
    {
      id: 'SHOE_SHOP',
      title: 'ZAPATERÍA CYBER-STRIDE',
      actionLabel: 'ABRIR TIENDA DE ZAPATOS',
      subtitle: 'Vendedor Ziko · Tenis de Velocidad, Salto y Potencia Deportiva',
      x: -20.5,
      z: -2.0,
      interactRadius: 4.8,
      collisionRadius: 2.9,
      npcGroup: shoemakerNpc,
    },
    {
      id: 'CASINO',
      title: 'CASINO CYBER-ROYALE',
      actionLabel: 'ENTRAR AL CASINO',
      subtitle: 'Crupier Lux · Regletas de Multiplicador x5, Armas, Zapatos y Trajes Exclusivos',
      x: -16.5,
      z: -25.0,
      interactRadius: 5.2,
      collisionRadius: 3.1,
      npcGroup: dealerNpc,
    },
    {
      id: 'UPGRADE_LAB',
      title: 'BIO-FORJA APEX // MEJORAS DE HÉROE',
      actionLabel: 'MEJORAR PERSONAJE',
      subtitle: 'Bio-Ingeniero Kiro · Mejora Vitalidad, Escudo, Daño, Cadencia, Agilidad e Imán',
      x: 16.5,
      z: -24.5,
      interactRadius: 5.2,
      collisionRadius: 2.8,
      npcGroup: bioNpc,
    },
    {
      id: 'NPC_COMMANDER',
      title: 'COMANDANTE VANCE',
      actionLabel: 'HABLAR CON EL COMANDANTE',
      subtitle: 'Inteligencia Táctica & +25 Escudo Gratis',
      x: -8.0,
      z: -18.0,
      interactRadius: 4.0,
      collisionRadius: 1.9,
      npcGroup: commanderNpc,
    },
    {
      id: 'NPC_MEDIC',
      title: 'DRA. ELENA (MED-BAY)',
      actionLabel: 'HABLAR CON DRA. ELENA',
      subtitle: 'Diagnóstico Biomédico & +35 HP Nanogel',
      x: 8.0,
      z: -18.0,
      interactRadius: 4.2,
      collisionRadius: 2.3,
      npcGroup: medicNpc,
    },
    {
      id: 'NPC_MECHANIC',
      title: 'INGENIERO MEKA-R9 (HANGAR)',
      actionLabel: 'HABLAR CON MEKA-R9',
      subtitle: 'Taller de Hoverbikes & +1 Bomba Cuántica Gratis',
      x: 19.0,
      z: -13.5,
      interactRadius: 4.4,
      collisionRadius: 2.5,
      npcGroup: mechanicNpc,
    },
    {
      id: 'HOVERBIKE_DOCK',
      title: 'HOVERBIKE APEX TURBO',
      actionLabel: 'MONTAR HOVERBIKE',
      subtitle: 'Conduce por toda la Plaza Orbital · [Shift] Turbo · [Espacio] Derrape',
      x: 13.8,
      z: -9.2,
      interactRadius: 3.6,
      collisionRadius: 0,
    },
    {
      id: 'NPC_DJ',
      title: 'DJ NOVA (CYBER-LOUNGE)',
      actionLabel: 'HABLAR CON DJ NOVA',
      subtitle: 'Música del Santuario & +15 Nano-Créditos VIP',
      x: 20.5,
      z: -2.0,
      interactRadius: 4.4,
      collisionRadius: 2.6,
      npcGroup: djNpc,
    },
    {
      id: 'NPC_COACH',
      title: 'ENTRENADOR BOLT (CANCHAS)',
      actionLabel: 'HABLAR CON ENTRENADOR BOLT',
      subtitle: 'Reglas de Penales & Básquet, Reiniciar Balones & Buff',
      x: 0,
      z: 20.5,
      interactRadius: 4.2,
      collisionRadius: 1.9,
      npcGroup: coachNpc,
    },
    {
      id: 'SOCCER_COURT',
      title: 'ESTADIO FÚTBOL PRO // PENALES VS ARQUERO ÉLITE',
      actionLabel: 'JUGAR PENALES VS ARQUERO',
      subtitle: 'Entrenamiento o Torneo 5 Penales con Apuestas (x2.2 / x3.5)',
      x: soccerCourt.cx,
      z: soccerCourt.cz,
      interactRadius: 11.5,
      collisionRadius: 0,
    },
    {
      id: 'BASKET_COURT',
      title: 'CANCHA DE BÁSQUET // TIROS SIN DEFENSA',
      actionLabel: 'JUGAR TIROS LIBRES Y TRIPLES',
      subtitle: 'Tiro Libre o Contrarreloj 45s de Triples con Apuesta',
      x: basketCourt.cx,
      z: basketCourt.cz,
      interactRadius: 9.2,
      collisionRadius: 0,
    },
    {
      id: 'MISSION_PORTAL',
      title: `PORTAL DE MISIÓN // SECTOR ${padded}`,
      actionLabel: `ABRIR PORTAL CUÁNTICO`,
      subtitle: isBossNext
        ? '⚠ ALERTA: JEFE DE ACTO · Modos: Sector / Boss Rush / Oleadas'
        : isMiniBossNext
        ? '⚠ ALERTA: MINI-JEFE · Modos: Sector / Boss Rush / Oleadas'
        : 'Elige Sector Principal, Boss Rush (8 Jefes) u Oleadas Infinitas',
      x: 0,
      z: -29.0,
      interactRadius: 4.8,
      collisionRadius: 2.8,
    },
  ];

  // =========================================================================
  // 10 AIRBORNE NITRO STUNT RINGS & EAST SHOOTING GALLERY IN MEGA PLAZA
  // =========================================================================
  const stuntRingSpecs = [
    { x: 11.5, y: 2.35, z: -15.5, ry: 0.4 },
    { x: 22.0, y: 2.45, z: -8.5, ry: Math.PI / 2 },
    { x: 18.5, y: 2.45, z: 4.5, ry: -0.35 },
    { x: -18.5, y: 2.45, z: 5.5, ry: 0.35 },
    { x: -22.5, y: 2.45, z: -8.0, ry: Math.PI / 2 },
    { x: -11.5, y: 2.35, z: -16.5, ry: -0.4 },
    { x: 0, y: 2.6, z: -98.0, ry: 0 },
    { x: 98.0, y: 2.6, z: 22.0, ry: 0.4 },
    { x: 0, y: 2.6, z: 98.0, ry: 0 },
    { x: -98.0, y: 2.6, z: -4.0, ry: Math.PI / 2 },
  ];
  const stuntRings = stuntRingSpecs.map((spec, idx) => {
    const group = createPlazaStuntRingMesh(idx);
    group.position.set(spec.x, spec.y, spec.z);
    group.rotation.y = spec.ry;
    root.add(group);
    return {
      id: idx,
      x: spec.x,
      y: spec.y,
      z: spec.z,
      ry: spec.ry,
      group,
      cleared: false,
    };
  });

  // East Plaza Shooting Gallery (4 oscillating target drones + counter sign)
  const gallerySign = createStorefrontSignMesh(
    'GALERÍA DE TIRO 3D',
    'DISPARA [X] A LOS BLANCOS (+10 🪙)',
    '#f59e0b',
    '#0b1120',
    maxAnisotropy,
    3.6,
    0.82
  );
  disposableTextures.push(gallerySign.tex);
  gallerySign.mesh.position.set(25.2, 3.85, 10.5);
  gallerySign.mesh.rotation.y = -Math.PI / 2;
  root.add(gallerySign.mesh);

  const shootingTargets = [0, 1, 2, 3].map((idx) => {
    const baseZ = 6.2 + idx * 2.8;
    const baseY = 1.9 + (idx % 2) * 0.65;
    const group = createPlazaTargetDroneMesh();
    group.position.set(25.5, baseY, baseZ);
    group.rotation.y = -Math.PI / 2;
    root.add(group);
    return {
      id: idx,
      baseX: 25.5,
      baseY,
      baseZ,
      phase: idx * 1.4,
      cooldown: 0,
      group,
    };
  });

  return {
    root,
    stations,
    colliders,
    clickables,
    animatedSpinners,
    animatedFloaters,
    orbitDrones,
    achievementHolos,
    soccerBall,
    basketball,
    goalkeeperMesh,
    goalTargetRing,
    drivableHoverbike,
    casinoBulbs,
    portalVortex,
    entryBeam,
    orbitalSkyRing,
    shuttles,
    djSpotlights,
    djEqBars,
    hubJumpPads,
    stuntRings,
    shootingTargets,
    soccerCourt,
    basketCourt,
    rcTrack,
    hubWalkables,
    hubTeleporters,
    danceTiles,
    petDog,
    monorailTrain,
    parkourChestMesh,
    zenFish,
    wishingGlow,
    disposables: { textures: disposableTextures },
  };
}

export interface TitleLobbyBuildResult {
  root: THREE.Group;
  pedestalX: number;
  pedestalY: number;
  pedestalZ: number;
  rotators: Array<{ obj: THREE.Object3D; axis: 'x' | 'y' | 'z'; speed: number }>;
  orbitDrones: Array<{ obj: THREE.Object3D; radius: number; height: number; speed: number; phase: number }>;
  disposables: { textures: THREE.Texture[] };
}

/**
 * High-Detail 3D Orbital Hangar Showcase Stage for the Start Lobby (TITLE state)
 */
export function buildTitleLobbyScene(maxAnisotropy = 4): TitleLobbyBuildResult {
  const root = new THREE.Group();
  root.name = 'title-lobby-stage';

  const rotators: Array<{ obj: THREE.Object3D; axis: 'x' | 'y' | 'z'; speed: number }> = [];
  const orbitDrones: Array<{ obj: THREE.Object3D; radius: number; height: number; speed: number; phase: number }> = [];
  const disposableTextures: THREE.Texture[] = [];
  const floorTex = createCyberPlazaFloorTexture(maxAnisotropy);
  disposableTextures.push(floorTex);

  // Extended Hangar Deck Floor
  const floor = new THREE.Mesh(
    new THREE.CircleGeometry(78, 56),
    new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.6, metalness: 0.48 })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  root.add(floor);

  const px = 2.8;
  const pz = 0.0;
  const py = 0.56;

  const metalMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.35, metalness: 0.85 });
  const trimCyan = new THREE.MeshStandardMaterial({
    color: 0x00f0ff,
    emissive: 0x00f0ff,
    emissiveIntensity: 1.25,
    roughness: 0.15,
  });
  const trimAmber = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    emissive: 0xd97706,
    emissiveIntensity: 0.95,
    roughness: 0.2,
  });
  const trimPink = new THREE.MeshStandardMaterial({
    color: 0xec4899,
    emissive: 0xdb2777,
    emissiveIntensity: 0.95,
    roughness: 0.2,
  });

  // Concentric Hangar Floor Rings & Radial Energy Conduits
  [5.4, 8.6, 13.5].forEach((r, idx) => {
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(r, r + 0.14, 48),
      new THREE.MeshBasicMaterial({ color: idx === 1 ? 0xf59e0b : 0x00f0ff, transparent: true, opacity: 0.4 })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(px, 0.025, pz);
    root.add(ring);
  });
  for (let c = 0; c < 6; c++) {
    const a = (c / 6) * Math.PI * 2;
    const conduit = new THREE.Mesh(
      new THREE.PlaneGeometry(0.24, 9.5),
      new THREE.MeshBasicMaterial({ color: c % 2 === 0 ? 0x00f0ff : 0xf59e0b, transparent: true, opacity: 0.32 })
    );
    conduit.rotation.x = -Math.PI / 2;
    conduit.rotation.z = -a;
    conduit.position.set(px + Math.sin(a) * 6.5, 0.026, pz + Math.cos(a) * 6.5);
    root.add(conduit);
  }

  // Elevated Hexagonal Rotating Showroom Turntable
  const outerPlinth = new THREE.Mesh(new THREE.CylinderGeometry(3.6, 4.15, 0.3, 8), metalMat);
  outerPlinth.position.set(px, 0.15, pz);
  const innerPlinth = new THREE.Mesh(new THREE.CylinderGeometry(2.7, 2.95, 0.26, 8), metalMat);
  innerPlinth.position.set(px, 0.43, pz);
  innerPlinth.receiveShadow = true;
  root.add(outerPlinth, innerPlinth);

  const ringBase = new THREE.Mesh(new THREE.TorusGeometry(3.25, 0.06, 8, 32), trimCyan);
  ringBase.rotation.x = Math.PI / 2;
  ringBase.position.set(px, 0.32, pz);
  const ringTop = new THREE.Mesh(new THREE.TorusGeometry(2.58, 0.05, 8, 32), trimAmber);
  ringTop.rotation.x = Math.PI / 2;
  ringTop.position.set(px, 0.58, pz);
  root.add(ringBase, ringTop);

  // Twin Orbiting Holographic Turntable Gyro Rings
  const holoGyro = new THREE.Mesh(
    new THREE.TorusGeometry(3.05, 0.035, 6, 36),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.58 })
  );
  holoGyro.position.set(px, 2.05, pz);
  holoGyro.rotation.x = Math.PI / 2 - 0.18;
  const holoGyro2 = new THREE.Mesh(
    new THREE.TorusGeometry(3.35, 0.025, 6, 36),
    new THREE.MeshBasicMaterial({ color: 0xfbbf24, transparent: true, opacity: 0.38 })
  );
  holoGyro2.position.set(px, 2.35, pz);
  holoGyro2.rotation.x = Math.PI / 2 + 0.22;
  root.add(holoGyro, holoGyro2);
  rotators.push({ obj: holoGyro, axis: 'z', speed: 0.9 }, { obj: holoGyro2, axis: 'z', speed: -0.65 });

  // Volumetric Spotlight Cone over Turntable
  const spotBeam = new THREE.Mesh(
    new THREE.CylinderGeometry(0.65, 2.8, 7.6, 20, 1, true),
    new THREE.MeshBasicMaterial({ color: 0x00f0ff, transparent: true, opacity: 0.06, side: THREE.DoubleSide, depthWrite: false })
  );
  spotBeam.position.set(px, 4.3, pz);
  root.add(spotBeam);

  // Monumental Backlight Hangar Arch & Overhead Truss + Status Marquee
  [-4.4, 4.4].forEach((offset, idx) => {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.58, 7.6, 0.7), metalMat);
    pillar.position.set(px + offset, 3.8, -5.0);
    const strip = new THREE.Mesh(new THREE.BoxGeometry(0.16, 6.8, 0.14), idx === 0 ? trimCyan : trimAmber);
    strip.position.set(px + offset * 0.93, 3.8, -4.6);
    root.add(pillar, strip);
  });

  const archBeam = new THREE.Mesh(new THREE.BoxGeometry(9.8, 0.48, 0.72), metalMat);
  archBeam.position.set(px, 7.45, -5.0);
  const archGlow = new THREE.Mesh(new THREE.BoxGeometry(8.4, 0.12, 0.14), trimCyan);
  archGlow.position.set(px, 7.15, -4.6);
  const hangarBanner = createStorefrontSignMesh(
    'HANGAR ORBITAL APEX',
    'PROTOCOLO DE COMBATE 3D · PLAZA CENTRAL',
    '#00f0ff',
    '#061224',
    maxAnisotropy,
    7.6,
    1.15
  );
  disposableTextures.push(hangarBanner.tex);
  hangarBanner.mesh.position.set(px, 6.25, -4.75);
  root.add(archBeam, archGlow, hangarBanner.mesh);

  // Twin Angled Flanking Hangar Display Bays (Holographic Armory & Sneaker Showcase)
  [-6.8, 6.8].forEach((sideX, idx) => {
    const rack = new THREE.Group();
    rack.position.set(px + sideX, 0, -2.6);
    rack.rotation.y = sideX < 0 ? 0.45 : -0.45;
    const base = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.3, 0.55, 8), metalMat);
    base.position.y = 0.275;
    const baseGlow = new THREE.Mesh(new THREE.TorusGeometry(1.12, 0.04, 6, 20), idx === 0 ? trimPink : trimAmber);
    baseGlow.rotation.x = Math.PI / 2;
    baseGlow.position.y = 0.56;
    const colL = new THREE.Mesh(new THREE.BoxGeometry(0.22, 3.4, 0.22), metalMat);
    colL.position.set(-1.1, 1.7, -0.35);
    const colR = new THREE.Mesh(new THREE.BoxGeometry(0.22, 3.4, 0.22), metalMat);
    colR.position.set(1.1, 1.7, -0.35);
    const topCap = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.22, 0.5), metalMat);
    topCap.position.set(0, 3.45, -0.35);

    const displayProp = idx === 0
      ? createShoeDisplaySculpture(0xec4899, 0x00f0ff, 1.45)
      : new THREE.Mesh(new THREE.OctahedronGeometry(0.62, 0), trimAmber);
    displayProp.position.set(0, 1.75, 0);
    rack.add(base, baseGlow, colL, colR, topCap, displayProp);
    root.add(rack);
    rotators.push({ obj: displayProp, axis: 'y', speed: idx === 0 ? 1.5 : -1.5 });
  });

  // Floating Cyber Data Crystals flanking the main arch
  [-2.2, 7.8].forEach((fx, idx) => {
    const crystal = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.45, 0),
      idx === 0 ? trimAmber : trimCyan
    );
    crystal.position.set(fx, 2.5, -3.3);
    root.add(crystal);
    rotators.push({ obj: crystal, axis: 'y', speed: 1.4 + idx * 0.4 });
  });

  // Monumental Backlight Hangar Portal Ring behind Turntable
  const backPortalRing = new THREE.Mesh(
    new THREE.TorusGeometry(4.0, 0.1, 10, 40),
    trimCyan
  );
  backPortalRing.position.set(px, 3.3, -4.15);
  const backPortalInner = new THREE.Mesh(
    new THREE.TorusGeometry(3.35, 0.055, 8, 36),
    trimAmber
  );
  backPortalInner.position.set(px, 3.3, -4.15);
  root.add(backPortalRing, backPortalInner);
  rotators.push({ obj: backPortalInner, axis: 'z', speed: 0.45 });

  // Circling Hangar Security Mini-Drones
  for (let d = 0; d < 3; d++) {
    const drone = createCyberDroneMesh();
    drone.scale.setScalar(0.68);
    root.add(drone);
    orbitDrones.push({
      obj: drone,
      radius: 7.0 + d * 2.0,
      height: 5.0 + d * 0.85,
      speed: d % 2 === 0 ? 0.52 : -0.44,
      phase: (d / 3) * Math.PI * 2,
    });
  }

  return {
    root,
    pedestalX: px,
    pedestalY: py,
    pedestalZ: pz,
    rotators,
    orbitDrones,
    disposables: { textures: disposableTextures },
  };
}



