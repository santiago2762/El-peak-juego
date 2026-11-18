/**
 * Procedural 3D Mesh Generator for El Camino del Ingeniero
 * Strictly adheres to Three.js composite multi-part guidelines (3-12 parts per entity).
 * Zero external 404 dependencies. Realistic kinetic projectiles, shell casings, and tiered coins.
 */

import * as THREE from 'three';
import {
  CoinType,
  CoverBlockData,
  HubInteractableId,
  JumpPadData,
  LaserGateData,
  PlatformData,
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
  role: 'HERO' | 'ARMORER' | 'COMMANDER' | 'MEDIC' | 'SHOEMAKER' | 'COACH' | 'DJ' | 'MECHANIC' | 'SPECTATOR';
}

/**
 * Shared Anatomical & Armored Articulated Humanoid Builder (Feet grounded at y = 0)
 */
function buildArticulatedHumanoid(style: HumanoidStyle): { group: THREE.Group; rig: CharacterRig } {
  const group = new THREE.Group();

  // Varied PBR materials (distinct armor vs matte ballistic fabric vs skin vs optics)
  const armorMat = new THREE.MeshStandardMaterial({
    color: style.primaryColor,
    roughness: 0.34,
    metalness: 0.72,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: style.secondaryColor,
    roughness: 0.48,
    metalness: 0.55,
  });
  const fabricMat = new THREE.MeshStandardMaterial({
    color: style.undersuitColor,
    roughness: 0.86,
    metalness: 0.08,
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
    color: 0x090d16,
    roughness: 0.92,
    metalness: 0.05,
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
    roughness: 0.32,
    metalness: 0.65,
  });
  const shoeGlowMat = new THREE.MeshStandardMaterial({
    color: style.shoeSoleGlowColor ?? style.glowColor,
    emissive: style.shoeSoleGlowColor ?? style.glowColor,
    emissiveIntensity: 1.1,
    roughness: 0.15,
  });

  // --- HIPS & PELVIS (y = 0.96) ---
  const hips = new THREE.Group();
  hips.position.set(0, 0.96, 0);
  group.add(hips);

  const pelvisMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.21, 0.2, 12), fabricMat);
  pelvisMesh.scale.set(1.08, 1, 0.78);
  hips.add(pelvisMesh);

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

  // --- LEGS (Hip Pivot y = 0.96 -> Knee at -0.44 -> Foot Sole bottom at -0.96 => y = 0.00) ---
  const createLeg = (side: -1 | 1): { leg: THREE.Group; lowerLeg: THREE.Group } => {
    const leg = new THREE.Group();
    leg.position.set(side * 0.175, 0.96, 0);

    const hipJoint = new THREE.Mesh(new THREE.SphereGeometry(0.115, 10, 8), fabricMat);
    leg.add(hipJoint);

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

    // Lower Leg Sub-Group (Pivots at Knee y = -0.44)
    const lowerLeg = new THREE.Group();
    lowerLeg.position.set(0, -0.44, 0);
    leg.add(lowerLeg);

    const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.098, 0.08, 0.37, 12), fabricMat);
    shin.position.set(0, -0.19, 0);
    lowerLeg.add(shin);

    const greave = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.31, 0.11), armorMat);
    greave.position.set(0, -0.18, 0.065);
    lowerLeg.add(greave);

    const calfGuard = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.24, 0.09), trimMat);
    calfGuard.position.set(0, -0.16, -0.065);
    lowerLeg.add(calfGuard);

    // Ankle + Multi-part Sculpted Tactical Boot / Cyber Sneaker (sole bottom at y = -0.52)
    const ankle = new THREE.Mesh(new THREE.SphereGeometry(0.078, 8, 8), trimMat);
    ankle.position.set(0, -0.38, 0);
    lowerLeg.add(ankle);

    const bootUpper = new THREE.Mesh(new THREE.BoxGeometry(0.195, 0.13, 0.285), shoeUpperMat);
    bootUpper.position.set(0, -0.435, 0.045);
    lowerLeg.add(bootUpper);

    const toeCap = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.095, 0.125), shoeUpperMat);
    toeCap.position.set(0, -0.45, 0.2);
    lowerLeg.add(toeCap);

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

  // Nose bridge & ear-comm pods
  const nose = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.08, 0.055), skinMat);
  nose.position.set(0, 0.15, 0.195);
  head.add(nose);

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

  // --- ROLE-SPECIFIC HEADGEAR ---
  if (style.role === 'HERO') {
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
    arm.position.set(side * 0.37, 0.53, 0);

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

    // Forearm Sub-Group (Pivoted at Elbow y = -0.30)
    const forearm = new THREE.Group();
    forearm.position.set(0, -0.30, 0);
    arm.add(forearm);

    const bracer = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.068, 0.26, 10), armorMat);
    bracer.position.set(0, -0.14, 0);
    forearm.add(bracer);

    const wristCuff = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.06, 0.12), trimMat);
    wristCuff.position.set(0, -0.24, 0);
    forearm.add(wristCuff);

    const hand = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.11, 0.115), trimMat);
    hand.position.set(0, -0.31, 0.015);
    forearm.add(hand);

    torso.add(arm);
    return { arm, forearm };
  };

  const leftArmRig = createArm(-1);
  const rightArmRig = createArm(1);

  // --- HELD EQUIPMENT / ROLE TOOLS ---
  let gunGroup: THREE.Group | undefined;
  if (style.role === 'HERO') {
    gunGroup = new THREE.Group();
    gunGroup.name = 'player-gun';

    const receiver = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.16, 0.56), metalMat);
    receiver.position.set(0, 0, 0.14);
    gunGroup.add(receiver);

    const shroud = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.11, 0.36), trimMat);
    shroud.position.set(0, 0.02, 0.45);
    gunGroup.add(shroud);

    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.048, 0.32, 10), metalMat);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.02, 0.66);
    gunGroup.add(barrel);

    const muzzleTip = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.056, 0.09, 10), visorMat);
    muzzleTip.rotation.x = Math.PI / 2;
    muzzleTip.position.set(0, 0.02, 0.82);
    gunGroup.add(muzzleTip);

    const mag = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.18, 0.11), trimMat);
    mag.position.set(0, -0.14, 0.2);
    mag.rotation.x = 0.18;
    gunGroup.add(mag);

    const scope = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.075, 0.24), visorMat);
    scope.position.set(0, 0.12, 0.12);
    gunGroup.add(scope);

    // Mount rifle cleanly in right hand
    gunGroup.position.set(0.02, -0.30, 0.08);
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
  } else if (style.role === 'MEDIC') {
    // Cryo-Nanite Medical Scanner Wand
    const wandBody = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 0.34, 8), armorMat);
    wandBody.rotation.x = Math.PI / 2;
    wandBody.position.set(0, -0.31, 0.14);
    const wandTip = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 10), visorMat);
    wandTip.position.set(0, -0.31, 0.34);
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
export function createPlayerMesh(suit: SuitInfo, shoe?: ShoeInfo): THREE.Group {
  const { group, rig } = buildArticulatedHumanoid({
    primaryColor: suit.color,
    secondaryColor: suit.accentColor,
    undersuitColor: 0x0f172a,
    skinColor: 0xf4cfb4,
    glowColor: 0x00f0ff,
    helmetColor: suit.id === 'civil' ? 0xf59e0b : suit.color,
    metalColor: 0x334155,
    shoePrimaryColor: shoe?.primaryColor,
    shoeSoleGlowColor: shoe?.soleGlowColor,
    role: 'HERO',
  });
  group.name = 'player-engineer';

  // Default ready stance for rifle
  rig.rightArm.rotation.x = -0.35;
  rig.rightForearm.rotation.x = -0.95;
  rig.leftArm.rotation.x = -0.15;
  rig.leftForearm.rotation.x = -0.45;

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
export function createExplosiveBarrelMesh(): THREE.Group {
  const group = new THREE.Group();

  const drumMat = new THREE.MeshStandardMaterial({
    color: 0xb91c1c,
    roughness: 0.42,
    metalness: 0.65,
  });
  const rimMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.6,
    metalness: 0.85,
  });
  const hazardMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    emissive: 0xf97316,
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

export interface HubMapBuildResult {
  root: THREE.Group;
  stations: HubStationMeta[];
  colliders: HubColliderCircle[];
  clickables: THREE.Object3D[];
  animatedSpinners: THREE.Object3D[];
  animatedFloaters: Array<{ obj: THREE.Object3D; baseY: number; speed: number; amp: number }>;
  orbitDrones: Array<{ obj: THREE.Object3D; radius: number; height: number; speed: number; phase: number }>;
  soccerBall: THREE.Group;
  basketball: THREE.Group;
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
  | 'SPECTATOR';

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
  } else if (role === 'ARMORER' || role === 'MECHANIC' || role === 'SHOEMAKER') {
    rig.rightArm.rotation.x = -0.22;
    rig.rightForearm.rotation.x = -0.65;
    rig.leftArm.rotation.x = -0.1;
    rig.leftForearm.rotation.x = -0.3;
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

  bike.add(chassis, nose, seat, handle, createContactShadow(1.4, 0.45));
  return bike;
}

/**
 * Complete Playable 3D Hub Map (Expanded Mega Orbital Sanctuary Plaza with Shoe Shop,
 * Playable Soccer & Basketball Courts, 6 Interactive NPCs, and Rich Cyber Decorations)
 */
export function buildHubMapScene(nextSector: number, themeColor = 0x00f0ff, maxAnisotropy = 4): HubMapBuildResult {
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
    new THREE.CircleGeometry(145, 56),
    new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.72, metalness: 0.35 })
  );
  deck.rotation.x = -Math.PI / 2;
  deck.receiveShadow = true;
  root.add(deck);

  // Expanded Main Sanctuary Plaza (Radius 35.5m)
  const plazaMat = new THREE.MeshStandardMaterial({
    color: 0x0b192c,
    roughness: 0.45,
    metalness: 0.65,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const plaza = new THREE.Mesh(new THREE.CylinderGeometry(35.2, 36.2, 0.08, 12), plazaMat);
  plaza.position.y = -0.02;
  plaza.receiveShadow = true;
  root.add(plaza);

  const plazaRing = new THREE.Mesh(
    new THREE.RingGeometry(34.7, 35.15, 12),
    new THREE.MeshBasicMaterial({ color: 0x00f0ff })
  );
  plazaRing.rotation.x = -Math.PI / 2;
  plazaRing.position.y = 0.03;
  root.add(plazaRing);

  // Glowing Guide Avenues Connecting All Plaza Districts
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
  addPathStrip(0, -10.0, 2.8, 25); // North-South central promenade to Portal & Coach
  addPathStrip(0, -2.0, 34, 2.4);  // West-East avenue (Zapatería <-> Fountain <-> DJ Lounge)
  addPathStrip(0, 14.5, 18, 2.4, 0x10b981); // South Sports Avenue (Soccer <-> Coach <-> Basketball)
  addPathStrip(0, -14.5, 34, 2.2); // North Wing Avenue (Armería <-> Vance/Elena <-> Taller)

  // Perimeter Bollards & Energy Railings (Radius 34.4m)
  const bollardDarkMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4, metalness: 0.8 });
  const bollardGlowMat = new THREE.MeshStandardMaterial({
    color: 0x10b981,
    emissive: 0x10b981,
    emissiveIntensity: 1.0,
  });
  for (let i = 0; i < 24; i++) {
    const angle = (i / 24) * Math.PI * 2;
    const rx = Math.cos(angle) * 34.4;
    const rz = Math.sin(angle) * 34.4;
    const bollard = new THREE.Group();
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.38, 1.65, 8), bollardDarkMat);
    post.position.y = 0.825;
    const cap = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), bollardGlowMat);
    cap.position.y = 1.85;
    bollard.add(post, cap, createContactShadow(0.65, 0.4));
    bollard.position.set(rx, 0, rz);
    root.add(bollard);
  }

  // Distant Outer Horizon Monoliths
  const monolithMat = new THREE.MeshStandardMaterial({ color: 0x050b18, roughness: 0.8, metalness: 0.25 });
  for (let i = 0; i < 24; i++) {
    const angle = (i / 24) * Math.PI * 2;
    const dist = 54 + (i % 3) * 14;
    const h = 18 + (i % 4) * 7;
    const tower = new THREE.Mesh(new THREE.BoxGeometry(4.8, h, 4.8), monolithMat);
    tower.position.set(Math.cos(angle) * dist, h / 2 - 0.5, Math.sin(angle) * dist);
    root.add(tower);

    const lightCap = new THREE.Mesh(
      new THREE.BoxGeometry(4.9, 0.4, 4.9),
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
  // CENTRAL CYBER-REACTOR FOUNTAIN MONUMENT (x: 0, z: -2.0)
  // =========================================================================
  const fountainGroup = new THREE.Group();
  fountainGroup.position.set(0, 0, -2.0);
  const basinOuter = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.5, 0.52, 8), shopMetalMat);
  basinOuter.position.y = 0.26;
  const waterDisc = new THREE.Mesh(
    new THREE.CylinderGeometry(2.75, 2.75, 0.12, 8),
    new THREE.MeshStandardMaterial({
      color: 0x06b6d4,
      emissive: 0x00f0ff,
      emissiveIntensity: 0.85,
      roughness: 0.12,
      metalness: 0.4,
    })
  );
  waterDisc.position.y = 0.48;
  const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.72, 1.85, 8), shopMetalMat);
  spire.position.y = 1.25;
  const holoStatue = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.75, 0),
    new THREE.MeshStandardMaterial({ color: 0x00f0ff, emissive: 0x00f0ff, emissiveIntensity: 1.4, roughness: 0.1 })
  );
  holoStatue.position.y = 3.0;
  const fountainRing = new THREE.Mesh(
    new THREE.TorusGeometry(1.4, 0.05, 8, 28),
    new THREE.MeshBasicMaterial({ color: 0xfbbf24 })
  );
  fountainRing.position.y = 3.0;
  fountainGroup.add(basinOuter, waterDisc, spire, holoStatue, fountainRing, createContactShadow(3.7, 0.45));
  root.add(fountainGroup);
  animatedSpinners.push(holoStatue, fountainRing);
  animatedFloaters.push({ obj: holoStatue, baseY: 3.0, speed: 2.1, amp: 0.2 });
  colliders.push({ x: 0, z: -2.0, radius: 3.3 });

  // =========================================================================
  // STATION 1: ARMERÍA APEX (x: -15.5, z: -14.0)
  // =========================================================================
  const shopGroup = new THREE.Group();
  shopGroup.position.set(-15.5, 0, -14.0);
  const shopPad = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.32, 4.6), shopMetalMat);
  shopPad.position.y = 0.16;
  const counter = new THREE.Mesh(new THREE.BoxGeometry(4.2, 1.1, 1.1), shopMetalMat);
  counter.position.set(0, 0.85, 1.0);
  const counterTrim = new THREE.Mesh(new THREE.BoxGeometry(4.3, 0.12, 1.18), shopGoldMat);
  counterTrim.position.set(0, 1.42, 1.0);
  shopGroup.add(shopPad, counter, counterTrim);

  [-2.3, 2.3].forEach((px) => {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.45, 3.8, 0.55), shopMetalMat);
    pillar.position.set(px, 2.05, -1.5);
    shopGroup.add(pillar);
  });
  const roof = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.35, 3.8), shopMetalMat);
  roof.position.set(0, 4.05, -0.3);
  const neonSign = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.45, 0.25), shopGoldMat);
  neonSign.position.set(0, 4.35, 1.4);
  shopGroup.add(roof, neonSign);

  const displayOrb = new THREE.Group();
  displayOrb.position.set(2.1, 2.1, 1.0);
  displayOrb.add(
    new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), new THREE.MeshBasicMaterial({ color: 0xfbbf24, wireframe: true })),
    new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.04, 6, 20), new THREE.MeshBasicMaterial({ color: 0x00f0ff }))
  );
  shopGroup.add(displayOrb);
  animatedSpinners.push(displayOrb);
  animatedFloaters.push({ obj: displayOrb, baseY: 2.1, speed: 2.0, amp: 0.18 });

  const armorerNpc = createHubNpcMesh('ARMORER');
  armorerNpc.position.set(-0.3, 0.32, -0.45);
  shopGroup.add(armorerNpc, createContactShadow(3.4, 0.45));
  root.add(shopGroup);
  registerClickable(shopGroup, 'SHOP_KIOSK');

  // =========================================================================
  // STATION 2: ZAPATERÍA CYBER-STRIDE / TIENDA DE ZAPATOS (x: -17.5, z: -2.0)
  // =========================================================================
  const shoeShopGroup = new THREE.Group();
  shoeShopGroup.position.set(-17.5, 0, -2.0);
  shoeShopGroup.rotation.y = Math.PI / 2;

  const shoePinkMat = new THREE.MeshStandardMaterial({
    color: 0xec4899,
    emissive: 0xdb2777,
    emissiveIntensity: 0.9,
    roughness: 0.2,
  });
  const shoeCyanMat = new THREE.MeshStandardMaterial({
    color: 0x00f0ff,
    emissive: 0x00f0ff,
    emissiveIntensity: 0.9,
    roughness: 0.2,
  });

  const shoePad = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.32, 4.8), shopMetalMat);
  shoePad.position.y = 0.16;
  const shoeTrim = new THREE.Mesh(new THREE.BoxGeometry(6.55, 0.08, 4.95), shoePinkMat);
  shoeTrim.position.y = 0.33;
  shoeShopGroup.add(shoePad, shoeTrim);

  // Back Display Shelf Wall + 3 Glowing Cyber-Sneakers on Display
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(5.6, 3.4, 0.35), shopMetalMat);
  backWall.position.set(0, 1.9, -1.7);
  const shoeRoof = new THREE.Mesh(new THREE.BoxGeometry(6.0, 0.32, 3.8), shopMetalMat);
  shoeRoof.position.set(0, 3.9, -0.3);
  const shoeMarquee = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.5, 0.28), shoeCyanMat);
  shoeMarquee.position.set(0, 4.25, 1.45);
  shoeShopGroup.add(backWall, shoeRoof, shoeMarquee);

  // Giant Floating Sneaker Sign on Roof
  const giantShoeSign = createShoeDisplaySculpture(0xec4899, 0x00f0ff, 1.75);
  giantShoeSign.position.set(0, 4.85, 0.9);
  shoeShopGroup.add(giantShoeSign);
  animatedSpinners.push(giantShoeSign);
  animatedFloaters.push({ obj: giantShoeSign, baseY: 4.85, speed: 2.2, amp: 0.14 });

  // 3 Showcase Sneaker Pedestals
  [
    { x: -2.0, upper: 0x06b6d4, sole: 0x00f0ff },
    { x: 0.0, upper: 0xeab308, sole: 0xfef08a },
    { x: 2.0, upper: 0x10b981, sole: 0x34d399 },
  ].forEach((sc, idx) => {
    const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.48, 1.15, 10), shopMetalMat);
    ped.position.set(sc.x, 0.88, 1.4);
    const shoeModel = createShoeDisplaySculpture(sc.upper, sc.sole, 1.05);
    shoeModel.position.set(sc.x, 1.65, 1.4);
    shoeShopGroup.add(ped, shoeModel);
    animatedSpinners.push(shoeModel);
    animatedFloaters.push({ obj: shoeModel, baseY: 1.65, speed: 2.4 + idx * 0.2, amp: 0.08 });
  });

  const shoemakerNpc = createHubNpcMesh('SHOEMAKER');
  shoemakerNpc.position.set(0, 0.32, -0.35);
  shoeShopGroup.add(shoemakerNpc, createContactShadow(3.8, 0.45));
  root.add(shoeShopGroup);
  registerClickable(shoeShopGroup, 'SHOE_SHOP');

  // =========================================================================
  // STATION 3: COMANDANTE VANCE (x: -6.8, z: -16.5)
  // =========================================================================
  const cmdGroup = new THREE.Group();
  cmdGroup.position.set(-6.8, 0, -16.5);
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
  // STATION 4: DRA. ELENA MED-BAY (x: 7.8, z: -16.0)
  // =========================================================================
  const medGroup = new THREE.Group();
  medGroup.position.set(7.8, 0, -16.0);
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
  // STATION 5: TALLER MECÁNICO & HANGAR DE HOVERBIKES - MEKA-R9 (x: 17.5, z: -13.5)
  // =========================================================================
  const mechGroup = new THREE.Group();
  mechGroup.position.set(17.5, 0, -13.5);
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
  bike2.position.set(4.1, 0.0, -1.2);
  bike2.rotation.y = -0.65;
  root.add(bike2);
  bike2.position.set(21.6, 0, -14.7);

  const mechanicNpc = createHubNpcMesh('MECHANIC');
  mechanicNpc.position.set(-1.1, 0.28, 0.3);
  mechGroup.add(mechPad, gantry, bike1, mechanicNpc, createContactShadow(3.2, 0.45));
  root.add(mechGroup);
  registerClickable(mechGroup, 'NPC_MECHANIC');

  // =========================================================================
  // STATION 6: CABINA DJ NOVA & CYBER-LOUNGE (x: 17.5, z: -2.0)
  // =========================================================================
  const djGroup = new THREE.Group();
  djGroup.position.set(17.5, 0, -2.0);
  djGroup.rotation.y = -Math.PI / 2;

  const djNeonMat = new THREE.MeshStandardMaterial({ color: 0xd946ef, emissive: 0xa855f7, emissiveIntensity: 1.25 });
  const djStage = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.6, 0.34, 8), shopMetalMat);
  djStage.position.y = 0.17;
  const djDeck = new THREE.Mesh(new THREE.BoxGeometry(3.0, 1.05, 0.95), shopMetalMat);
  djDeck.position.set(0, 0.86, 0.75);
  const turntableGlow = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.1, 0.8), djNeonMat);
  turntableGlow.position.set(0, 1.42, 0.75);
  djGroup.add(djStage, djDeck, turntableGlow);

  // Twin Subwoofer Towers & Equalizer Pillars
  [-2.2, 2.2].forEach((sx, idx) => {
    const tower = new THREE.Mesh(new THREE.BoxGeometry(0.95, 2.8, 0.95), shopMetalMat);
    tower.position.set(sx, 1.7, -0.5);
    const woofer = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.06, 8, 18), djNeonMat);
    woofer.position.set(sx, 2.25, 0.02);
    const eqBar = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.2, 0.24), shoeCyanMat);
    eqBar.position.set(sx * 0.68, 2.2 + idx * 0.1, -1.1);
    djGroup.add(tower, woofer, eqBar);
    animatedFloaters.push({ obj: eqBar, baseY: 2.2, speed: 4.5 + idx, amp: 0.35 });
  });

  const djNpc = createHubNpcMesh('DJ');
  djNpc.position.set(0, 0.34, -0.15);
  djGroup.add(djNpc, createContactShadow(3.6, 0.45));
  root.add(djGroup);
  registerClickable(djGroup, 'NPC_DJ');

  // =========================================================================
  // STATION 7: ENTRENADOR BOLT (ÁRBITRO & COACH DEPORTIVO) (x: 0, z: 14.0)
  // =========================================================================
  const coachGroup = new THREE.Group();
  coachGroup.position.set(0, 0, 14.0);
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
  // STATION 8: QUANTUM MISSION PORTAL (x: 0, z: -22.5)
  // =========================================================================
  const portalGroup = new THREE.Group();
  portalGroup.position.set(0, 0, -22.5);
  const portalAccentMat = new THREE.MeshStandardMaterial({
    color: themeColor,
    emissive: themeColor,
    emissiveIntensity: 1.2,
    roughness: 0.15,
    metalness: 0.85,
  });
  const daisLower = new THREE.Mesh(new THREE.CylinderGeometry(4.6, 5.2, 0.35, 16), shopMetalMat);
  daisLower.position.y = 0.175;
  const daisUpper = new THREE.Mesh(new THREE.CylinderGeometry(3.6, 3.9, 0.25, 16), shopMetalMat);
  daisUpper.position.y = 0.47;
  portalGroup.add(daisLower, daisUpper);

  [-2.9, 2.9].forEach((px, idx) => {
    const pylon = new THREE.Mesh(new THREE.BoxGeometry(0.7, 5.2, 1.1), shopMetalMat);
    pylon.position.set(px, 2.9, 0);
    pylon.rotation.z = idx === 0 ? -0.15 : 0.15;
    portalGroup.add(pylon);
  });
  const outerRing = new THREE.Mesh(new THREE.TorusGeometry(2.85, 0.26, 12, 36), portalAccentMat);
  outerRing.position.set(0, 3.35, 0);
  const innerGyro = new THREE.Mesh(new THREE.TorusGeometry(2.35, 0.08, 8, 32), new THREE.MeshBasicMaterial({ color: 0xffffff }));
  innerGyro.position.set(0, 3.35, 0);
  const warpDisc = new THREE.Mesh(
    new THREE.CircleGeometry(2.3, 32),
    new THREE.MeshBasicMaterial({ color: themeColor, transparent: true, opacity: 0.34, side: THREE.DoubleSide, depthWrite: false })
  );
  warpDisc.position.set(0, 3.35, 0);
  portalGroup.add(outerRing, innerGyro, warpDisc);
  animatedSpinners.push(innerGyro);

  [-3.9, 3.9].forEach((bx, idx) => {
    const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.4, 0), portalAccentMat);
    crystal.position.set(bx, 1.85, 1.6);
    portalGroup.add(crystal);
    animatedFloaters.push({ obj: crystal, baseY: 1.85, speed: 2.4 + idx * 0.4, amp: 0.22 });
  });
  portalGroup.add(createContactShadow(4.6, 0.5));
  root.add(portalGroup);
  registerClickable(portalGroup, 'MISSION_PORTAL');

  // =========================================================================
  // PLAYABLE 3D SOCCER COURT (CANCHA DE FÚTBOL) - SW Plaza (cx: -17.0, cz: 14.5)
  // =========================================================================
  const soccerCourt = {
    cx: -17.0,
    cz: 14.5,
    halfW: 7.5,
    halfD: 5.2,
    goalHalfW: 1.7,
    goalHeight: 2.15,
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

  // Glowing Perimeter Curbs + Corner Flags + Stadium Floodlights
  const curbMat = new THREE.MeshStandardMaterial({ color: 0x10b981, emissive: 0x059669, emissiveIntensity: 0.7 });
  [
    { x: 0, z: -soccerCourt.halfD - 0.14, w: soccerCourt.halfW * 2 + 0.3, d: 0.24 },
    { x: 0, z: soccerCourt.halfD + 0.14, w: soccerCourt.halfW * 2 + 0.3, d: 0.24 },
  ].forEach((b) => {
    const curb = new THREE.Mesh(new THREE.BoxGeometry(b.w, 0.22, b.d), curbMat);
    curb.position.set(b.x, 0.11, b.z);
    soccerGroup.add(curb);
  });

  // Two 3D Soccer Goals (West -halfW & East +halfW)
  const postMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.25, metalness: 0.4 });
  const netMat = new THREE.MeshBasicMaterial({ color: 0xa7f3d0, transparent: true, opacity: 0.28, side: THREE.DoubleSide, wireframe: true });

  [-1, 1].forEach((side) => {
    const gx = side * soccerCourt.halfW;
    const goal = new THREE.Group();
    goal.position.set(gx, 0, 0);

    // Left & Right Posts + Crossbar
    [-soccerCourt.goalHalfW, soccerCourt.goalHalfW].forEach((gz) => {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, soccerCourt.goalHeight, 10), postMat);
      post.position.set(0, soccerCourt.goalHeight / 2, gz);
      const backBar = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.35, 8), postMat);
      backBar.rotation.z = Math.PI / 2;
      backBar.position.set(side * 0.65, soccerCourt.goalHeight, gz);
      const backPost = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, soccerCourt.goalHeight, 8), postMat);
      backPost.position.set(side * 1.3, soccerCourt.goalHeight / 2, gz);
      goal.add(post, backBar, backPost);
    });
    const crossbar = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, soccerCourt.goalHalfW * 2 + 0.14, 10), postMat);
    crossbar.rotation.x = Math.PI / 2;
    crossbar.position.set(0, soccerCourt.goalHeight, 0);

    const netBack = new THREE.Mesh(new THREE.PlaneGeometry(soccerCourt.goalHalfW * 2, soccerCourt.goalHeight), netMat);
    netBack.rotation.y = Math.PI / 2;
    netBack.position.set(side * 1.3, soccerCourt.goalHeight / 2, 0);

    const netTop = new THREE.Mesh(new THREE.PlaneGeometry(1.3, soccerCourt.goalHalfW * 2), netMat);
    netTop.rotation.x = Math.PI / 2;
    netTop.position.set(side * 0.65, soccerCourt.goalHeight, 0);

    goal.add(crossbar, netBack, netTop);
    soccerGroup.add(goal);

    // Endline curbs outside goal mouth
    [-3.45, 3.45].forEach((ez) => {
      const endCurb = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.22, 3.4), curbMat);
      endCurb.position.set(gx + side * 0.12, 0.11, ez);
      soccerGroup.add(endCurb);
    });
  });

  // 4 Corner Stadium Floodlights around Soccer Court
  [
    [-soccerCourt.halfW - 0.5, -soccerCourt.halfD - 0.5],
    [soccerCourt.halfW + 0.5, -soccerCourt.halfD - 0.5],
    [-soccerCourt.halfW - 0.5, soccerCourt.halfD + 0.5],
    [soccerCourt.halfW + 0.5, soccerCourt.halfD + 0.5],
  ].forEach(([fx, fz]) => {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 4.8, 8), shopMetalMat);
    pole.position.set(fx, 2.4, fz);
    const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.26, 0.28), new THREE.MeshBasicMaterial({ color: 0xe0f2fe }));
    lamp.position.set(fx, 4.85, fz);
    soccerGroup.add(pole, lamp);
  });

  root.add(soccerGroup);

  const soccerBallBuilt = createSoccerBallMesh();
  disposableTextures.push(soccerBallBuilt.tex);
  const soccerBall = soccerBallBuilt.group;
  soccerBall.position.set(soccerCourt.cx, 0.38, soccerCourt.cz);
  root.add(soccerBall);

  // =========================================================================
  // PLAYABLE 3D BASKETBALL COURT (CANCHA DE BÁSQUET) - SE Plaza (cx: 17.0, cz: 14.5)
  // =========================================================================
  const basketCourt = {
    cx: 17.0,
    cz: 14.5,
    halfW: 7.5,
    halfD: 5.2,
    hoopWestX: 10.3,
    hoopEastX: 23.7,
    hoopY: 3.15,
    hoopZ: 14.5,
    rimRadius: 0.42,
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

  // Neon Orange/Cyan Court Boundary Trim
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

  // Two 3D Basketball Hoops (West & East)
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
    const hoopX = side * 6.7; // world X: 10.3 & 23.7
    const boardX = side * 7.12;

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

  // Spectator Bleacher Bench + Cheering Bots along North edge of Basketball Court
  const spectBench = createCyberBenchMesh(0xf97316);
  spectBench.position.set(0, 0, -basketCourt.halfD - 1.1);
  basketGroup.add(spectBench);
  const spectator1 = createHubNpcMesh('SPECTATOR', false);
  spectator1.position.set(-0.55, 0.02, -basketCourt.halfD - 1.0);
  const spectator2 = createHubNpcMesh('SPECTATOR', false);
  spectator2.position.set(0.55, 0.02, -basketCourt.halfD - 1.0);
  basketGroup.add(spectator1, spectator2);

  root.add(basketGroup);

  const basketBallBuilt = createBasketballMesh();
  disposableTextures.push(basketBallBuilt.tex);
  const basketball = basketBallBuilt.group;
  basketball.position.set(basketCourt.cx, 0.34, basketCourt.cz);
  root.add(basketball);

  // =========================================================================
  // PLAZA DECORATIONS: CYBER TREES, LOUNGE BENCHES, CAFÉ TABLES & ORBIT DRONES
  // =========================================================================
  const treeCoords: Array<[number, number, number]> = [
    [-7.8, 3.8, 0x10b981],
    [7.8, 3.8, 0x10b981],
    [-25.5, 2.2, 0x06b6d4],
    [25.5, 2.2, 0xd946ef],
    [-10.5, -22.5, 0x10b981],
    [10.5, -22.5, 0x10b981],
    [-25.5, -9.0, 0xf59e0b],
    [25.5, -9.0, 0x06b6d4],
    [-27.5, 21.5, 0x10b981],
    [27.5, 21.5, 0xf97316],
  ];
  treeCoords.forEach(([tx, tz, col]) => {
    const tree = createCyberTreeMesh(col);
    tree.position.set(tx, 0, tz);
    root.add(tree);
    colliders.push({ x: tx, z: tz, radius: 0.85 });
  });

  // 4 Lounge Benches around Central Fountain
  [
    { x: -5.4, z: -2.0, ry: Math.PI / 2, c: 0x00f0ff },
    { x: 5.4, z: -2.0, ry: -Math.PI / 2, c: 0x00f0ff },
    { x: -4.8, z: 3.4, ry: Math.PI * 0.75, c: 0xf59e0b },
    { x: 4.8, z: 3.4, ry: -Math.PI * 0.75, c: 0xd946ef },
  ].forEach((b) => {
    const bench = createCyberBenchMesh(b.c);
    bench.position.set(b.x, 0, b.z);
    bench.rotation.y = b.ry;
    root.add(bench);
  });

  // 2 Overhead Hovering Courier Drones circling the Sky Plaza
  for (let d = 0; d < 2; d++) {
    const drone = createCyberDroneMesh();
    drone.scale.setScalar(0.85);
    root.add(drone);
    orbitDrones.push({
      obj: drone,
      radius: 14.5 + d * 8.0,
      height: 7.2 + d * 1.8,
      speed: 0.35 + d * 0.14,
      phase: d * Math.PI,
    });
  }

  const isBossNext = nextSector % 10 === 0;
  const isMiniBossNext = !isBossNext && nextSector % 5 === 0;
  const padded = nextSector < 10 ? `0${nextSector}` : `${nextSector}`;

  const stations: HubStationMeta[] = [
    {
      id: 'SHOP_KIOSK',
      title: 'ARMERÍA APEX // ARSENAL & TRAJES',
      actionLabel: 'ABRIR ARMERÍA',
      subtitle: 'Armero Kael · Trajes, Armas, Bombas y Escudos',
      x: -15.5,
      z: -14.0,
      interactRadius: 4.6,
      collisionRadius: 2.7,
      npcGroup: armorerNpc,
    },
    {
      id: 'SHOE_SHOP',
      title: 'ZAPATERÍA CYBER-STRIDE',
      actionLabel: 'ABRIR TIENDA DE ZAPATOS',
      subtitle: 'Vendedor Ziko · Tenis de Velocidad, Salto y Potencia Deportiva',
      x: -17.5,
      z: -2.0,
      interactRadius: 4.8,
      collisionRadius: 2.9,
      npcGroup: shoemakerNpc,
    },
    {
      id: 'NPC_COMMANDER',
      title: 'COMANDANTE VANCE',
      actionLabel: 'HABLAR CON EL COMANDANTE',
      subtitle: 'Inteligencia Táctica & +25 Escudo Gratis',
      x: -6.8,
      z: -16.5,
      interactRadius: 4.0,
      collisionRadius: 1.9,
      npcGroup: commanderNpc,
    },
    {
      id: 'NPC_MEDIC',
      title: 'DRA. ELENA (MED-BAY)',
      actionLabel: 'HABLAR CON DRA. ELENA',
      subtitle: 'Diagnóstico Biomédico & +35 HP Nanogel',
      x: 7.8,
      z: -16.0,
      interactRadius: 4.2,
      collisionRadius: 2.3,
      npcGroup: medicNpc,
    },
    {
      id: 'NPC_MECHANIC',
      title: 'INGENIERO MEKA-R9 (HANGAR)',
      actionLabel: 'HABLAR CON MEKA-R9',
      subtitle: 'Taller de Hoverbikes & +1 Bomba Cuántica Gratis',
      x: 17.5,
      z: -13.5,
      interactRadius: 4.4,
      collisionRadius: 2.5,
      npcGroup: mechanicNpc,
    },
    {
      id: 'NPC_DJ',
      title: 'DJ NOVA (CYBER-LOUNGE)',
      actionLabel: 'HABLAR CON DJ NOVA',
      subtitle: 'Música del Santuario & +15 Nano-Créditos VIP',
      x: 17.5,
      z: -2.0,
      interactRadius: 4.4,
      collisionRadius: 2.6,
      npcGroup: djNpc,
    },
    {
      id: 'NPC_COACH',
      title: 'ENTRENADOR BOLT (CANCHAS)',
      actionLabel: 'HABLAR CON ENTRENADOR BOLT',
      subtitle: 'Reglas de Fútbol & Básquet, Reiniciar Balones & Buff',
      x: 0,
      z: 14.0,
      interactRadius: 4.2,
      collisionRadius: 1.9,
      npcGroup: coachNpc,
    },
    {
      id: 'MISSION_PORTAL',
      title: `PORTAL DE MISIÓN // SECTOR ${padded}`,
      actionLabel: `INICIAR SECTOR ${padded}`,
      subtitle: isBossNext
        ? '⚠ ALERTA: JEFE DE ACTO DETECTADO'
        : isMiniBossNext
        ? '⚠ ALERTA: MINI-JEFE DETECTADO'
        : 'Teletransportador Cuántico Listo',
      x: 0,
      z: -22.5,
      interactRadius: 4.8,
      collisionRadius: 2.8,
    },
  ];

  return {
    root,
    stations,
    colliders,
    clickables,
    animatedSpinners,
    animatedFloaters,
    orbitDrones,
    soccerBall,
    basketball,
    soccerCourt,
    basketCourt,
    disposables: { textures: disposableTextures },
  };
}

export interface TitleLobbyBuildResult {
  root: THREE.Group;
  pedestalX: number;
  pedestalY: number;
  pedestalZ: number;
  rotators: Array<{ obj: THREE.Object3D; axis: 'x' | 'y' | 'z'; speed: number }>;
  disposables: { textures: THREE.Texture[] };
}

/**
 * High-Detail 3D Orbital Hangar Showcase Stage for the Start Lobby (TITLE state)
 */
export function buildTitleLobbyScene(maxAnisotropy = 4): TitleLobbyBuildResult {
  const root = new THREE.Group();
  root.name = 'title-lobby-stage';

  const rotators: Array<{ obj: THREE.Object3D; axis: 'x' | 'y' | 'z'; speed: number }> = [];
  const floorTex = createCyberPlazaFloorTexture(maxAnisotropy);

  // Extended Hangar Deck Floor
  const floor = new THREE.Mesh(
    new THREE.CircleGeometry(72, 48),
    new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.62, metalness: 0.45 })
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
    emissiveIntensity: 0.9,
    roughness: 0.2,
  });

  // Elevated Hexagonal Rotating Showroom Turntable
  const outerPlinth = new THREE.Mesh(new THREE.CylinderGeometry(3.5, 4.0, 0.3, 8), metalMat);
  outerPlinth.position.set(px, 0.15, pz);
  const innerPlinth = new THREE.Mesh(new THREE.CylinderGeometry(2.65, 2.9, 0.26, 8), metalMat);
  innerPlinth.position.set(px, 0.43, pz);
  innerPlinth.receiveShadow = true;
  root.add(outerPlinth, innerPlinth);

  const ringBase = new THREE.Mesh(new THREE.TorusGeometry(3.2, 0.055, 8, 32), trimCyan);
  ringBase.rotation.x = Math.PI / 2;
  ringBase.position.set(px, 0.32, pz);
  const ringTop = new THREE.Mesh(new THREE.TorusGeometry(2.55, 0.045, 8, 32), trimAmber);
  ringTop.rotation.x = Math.PI / 2;
  ringTop.position.set(px, 0.58, pz);
  root.add(ringBase, ringTop);

  // Orbiting Holographic Turntable Gyro Ring
  const holoGyro = new THREE.Mesh(
    new THREE.TorusGeometry(2.95, 0.03, 6, 36),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.55 })
  );
  holoGyro.position.set(px, 2.0, pz);
  holoGyro.rotation.x = Math.PI / 2 - 0.18;
  root.add(holoGyro);
  rotators.push({ obj: holoGyro, axis: 'z', speed: 0.9 });

  // Volumetric Backlight Hangar Arch Pillars behind Turntable
  [-3.8, 3.8].forEach((offset, idx) => {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.45, 7.2, 0.55), metalMat);
    pillar.position.set(px + offset, 3.6, -4.6);
    const strip = new THREE.Mesh(new THREE.BoxGeometry(0.12, 6.4, 0.12), idx === 0 ? trimCyan : trimAmber);
    strip.position.set(px + offset * 0.94, 3.6, -4.28);
    root.add(pillar, strip);
  });

  const archBeam = new THREE.Mesh(new THREE.BoxGeometry(8.6, 0.38, 0.55), metalMat);
  archBeam.position.set(px, 7.1, -4.6);
  const archGlow = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.1, 0.12), trimCyan);
  archGlow.position.set(px, 6.86, -4.28);
  root.add(archBeam, archGlow);

  // Floating Cyber Data Crystals flanking the stage
  [-1.6, 7.2].forEach((fx, idx) => {
    const crystal = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.42, 0),
      idx === 0 ? trimAmber : trimCyan
    );
    crystal.position.set(fx, 2.4, -3.2);
    root.add(crystal);
    rotators.push({ obj: crystal, axis: 'y', speed: 1.4 + idx * 0.4 });
  });

  return {
    root,
    pedestalX: px,
    pedestalY: py,
    pedestalZ: pz,
    rotators,
    disposables: { textures: [floorTex] },
  };
}



