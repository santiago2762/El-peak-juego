/**
 * El Camino del Ingeniero - 3D Cyber Edition Game Engine
 * Three.js 60fps simulation, PBR lighting, realistic ballistic weapons,
 * ejected brass shell casings, tiered magnetic currency with combo multipliers, and 15 suits.
 */

import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { soundManager } from '../audio/soundManager';
import { INITIAL_SHOES, INITIAL_SUITS, SECTOR_LEVELS, WEAPONS } from './constants';
import { loadControlBindings, saveControlBindings } from './controls';
import {
  buildHubMapScene,
  buildTitleLobbyScene,
  CharacterRig,
  createBombMesh,
  createBossMesh,
  createCoinMesh,
  createCoverBlockMesh,
  createCyberDroneMesh,
  createCyberSkyline,
  createCyberSkullMesh,
  createExplosiveBarrelMesh,
  createHealthPackMesh,
  createJumpPadMesh,
  createLaserGateMesh,
  createPlatformMesh,
  createPlayerMesh,
  createProjectileMesh,
  createShellCasingMesh,
  createShieldPackMesh,
  createTerminalMesh,
  HubMapBuildResult,
  TitleLobbyBuildResult,
} from './meshFactory';
import {
  BombEntity,
  CoinEntity,
  ControlAction,
  ControlBindings,
  CoverBlockData,
  EnemyData,
  ExplosiveBarrelData,
  GameState,
  HealthPackEntity,
  HubInteractableId,
  HubNearbyTarget,
  HubSportsState,
  JumpPadData,
  LaserGateData,
  LevelConfig,
  PlatformData,
  PlayerStats,
  Projectile,
  ShellCasing,
  ShieldPackEntity,
  ShoeInfo,
  SuitInfo,
  WeaponInfo,
  WeaponType,
} from './types';

const _hubRayMouse = new THREE.Vector2();
const _hubRaycaster = new THREE.Raycaster();
const _tempVec3One = new THREE.Vector3(1, 1, 1);

export interface GameEngineCallbacks {
  onStatsUpdate: (
    stats: PlayerStats,
    bossData?: { hp: number; maxHp: number; name: string },
    sector?: number,
    pendingSector?: number
  ) => void;
  onStateChange: (state: GameState, pendingSector?: number) => void;
  onMessage: (msg: string, type?: 'info' | 'warn' | 'success') => void;
  onHubTargetChange?: (target: HubNearbyTarget | null) => void;
  onHubInteract?: (id: HubInteractableId) => void;
  onHubSportsUpdate?: (sports: HubSportsState) => void;
  onOpenShopTab?: (tab: 'SUITS' | 'WEAPONS' | 'SHOES') => void;
}

export class GameEngine {
  private container: HTMLElement;
  private callbacks: GameEngineCallbacks;

  // Three.js Core
  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  private renderer!: THREE.WebGLRenderer;
  private isSoftwareGl: boolean = false;
  private clock: THREE.Clock = new THREE.Clock();
  private frameId: number = 0;
  private isRunning: boolean = false;

  // Lighting
  private keyLight!: THREE.DirectionalLight;
  private rimLight!: THREE.DirectionalLight;
  private hemiLight!: THREE.HemisphereLight;

  // Game State
  public state: GameState = 'TITLE';
  private preShopState: GameState = 'PLAYING';
  public currentSector: number = 1;
  public suits: SuitInfo[] = JSON.parse(JSON.stringify(INITIAL_SUITS));
  public activeSuit: SuitInfo = this.suits[0];
  public shoes: ShoeInfo[] = JSON.parse(JSON.stringify(INITIAL_SHOES));
  public activeShoe: ShoeInfo = this.shoes[0];
  public weapons: Record<WeaponType, WeaponInfo> = JSON.parse(JSON.stringify(WEAPONS));

  // Player Entity
  public playerMesh!: THREE.Group;
  public player: PlayerStats = {
    playerName: 'Ing. Apex',
    x: -14,
    y: 0.2,
    z: 0,
    vx: 0,
    vy: 0,
    vz: 0,
    speed: 7.4,
    jumpPower: 11.8,
    grounded: false,
    isCrouching: false,
    canDoubleJump: true,
    jumpsRemaining: 2,
    maxJumps: 2,
    hp: 100,
    maxHp: 100,
    shield: 50,
    maxShield: 50,
    facing: 1,
    facingX: 1,
    facingZ: 0,
    bombsCount: 3,
    maxBombs: 3,
    coins: 0,
    score: 0,
    coinCombo: 1,
    comboTimer: 0,
    currentSuitId: 'civil',
    currentShoeId: 'standard_boots',
    currentWeapon: 'BLASTER',
    unlockedWeapons: ['PISTOL', 'BLASTER'],
    invincibleTimer: 0,
    shootCooldown: 0,
  };

  // Level Entities
  private currentLevelConfig!: LevelConfig;
  private platforms: Array<{ mesh: THREE.Group; data: PlatformData }> = [];
  private laserGates: Array<{ mesh: THREE.Group; data: LaserGateData }> = [];
  private coverBlocks: CoverBlockData[] = [];
  private coverMeshes: THREE.Group[] = [];
  private barrels: ExplosiveBarrelData[] = [];
  private jumpPads: JumpPadData[] = [];
  private enemies: EnemyData[] = [];
  private coins: CoinEntity[] = [];
  private healthPacks: HealthPackEntity[] = [];
  private shieldPacks: ShieldPackEntity[] = [];
  private projectiles: Projectile[] = [];
  private shellCasings: ShellCasing[] = [];
  private bombs: BombEntity[] = [];
  private terminalMesh: THREE.Group | null = null;
  private skylineMesh: THREE.Group | null = null;
  private lastSafeX: number = -14;
  private lastSafeY: number = 0.2;
  private lastSafeZ: number = 0;
  private jumpPadCooldown: number = 0;

  // 3D Base / Hub Map State & Playable Sports Courts
  private hubData: HubMapBuildResult | null = null;
  public pendingSector: number = 1;
  private lastNearbyId: HubInteractableId | null = null;
  private hubCommanderBuffUsed: boolean = false;
  private hubMedicHealUsed: boolean = false;
  private hubMechanicBuffUsed: boolean = false;
  private hubDjBuffUsed: boolean = false;
  private hubCoachBuffUsed: boolean = false;
  private isHubDialogOpen: boolean = false;

  private soccerBallState = { x: -17, y: 0.38, z: 14.5, vx: 0, vy: 0, vz: 0, resetTimer: 0 };
  private basketBallState = { x: 17, y: 0.34, z: 14.5, vx: 0, vy: 0, vz: 0, resetTimer: 0, prevY: 0.34, scoredCooldown: 0 };
  private soccerGoals: number = 0;
  private basketPoints: number = 0;
  private lastNearbyBall: 'SOCCER' | 'BASKET' | null = null;

  // 3D Title Lobby Hangar Showcase State
  private titleLobbyData: TitleLobbyBuildResult | null = null;
  private titleShowcaseKey: string = 'HERO';
  private titleShowcaseMesh: THREE.Group | null = null;

  // Visual FX, Hitstop & Character Procedural Animation State
  private particles: Array<{ mesh: THREE.Mesh; vx: number; vy: number; vz: number; life: number; maxLife: number }> = [];
  private cameraShake: number = 0;
  private hitstopTimer: number = 0;
  private playerScaleTarget = new THREE.Vector3(1, 1, 1);
  private heroWalkPhase: number = 0;
  private heroWalkBlend: number = 0;
  private heroCrouchBlend: number = 0;
  private heroInteractTimer: number = 0;
  private heroRecoilTimer: number = 0;

  // Input Handling & Customizable Controls
  private controlBindings: ControlBindings = loadControlBindings();
  private keys: Record<string, boolean> = {};
  private justPressedKeys: Record<string, boolean> = {};
  private virtualActions: Partial<Record<ControlAction, boolean>> = {};
  private justPressedVirtualActions: Partial<Record<ControlAction, boolean>> = {};
  private isControlsModalOpen: boolean = false;

  constructor(container: HTMLElement, callbacks: GameEngineCallbacks) {
    this.container = container;
    this.callbacks = callbacks;

    this.initWebGL();
    this.initInputListeners();
    this.applySuit(this.activeSuit.id, false);
    this.enterTitleLobby();
    if (!this.isSoftwareGl) {
      try {
        this.renderer.compile(this.scene, this.camera);
      } catch {
        // safe fallback
      }
    }
    this.startLoop();
  }

  private initWebGL() {
    this.isSoftwareGl = (() => {
      const gl = document.createElement('canvas').getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x050914);
    this.scene.fog = new THREE.FogExp2(0x050914, 0.022);

    const initW = Math.max(1, this.container.clientWidth);
    const initH = Math.max(1, this.container.clientHeight);
    this.camera = new THREE.PerspectiveCamera(52, initW / initH, 0.1, 1000);
    this.camera.position.set(0, 4, 18);

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.setSize(initW, initH);
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    this.container.appendChild(this.renderer.domElement);

    // Procedural Studio Environment Reflection
    try {
      const pmremGenerator = new THREE.PMREMGenerator(this.renderer);
      this.scene.environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
      pmremGenerator.dispose();
    } catch {
      // safe fallback
    }

    // 3-Point Cyber Studio Lighting Rig
    this.keyLight = new THREE.DirectionalLight(0x00f0ff, 1.2);
    this.keyLight.position.set(12, 18, 12);
    this.keyLight.castShadow = !this.isSoftwareGl;
    this.keyLight.shadow.mapSize.width = 1024;
    this.keyLight.shadow.mapSize.height = 1024;
    this.keyLight.shadow.bias = -0.0005;
    this.scene.add(this.keyLight);

    this.rimLight = new THREE.DirectionalLight(0xff007f, 0.85);
    this.rimLight.position.set(-15, 12, -8);
    this.scene.add(this.rimLight);

    this.hemiLight = new THREE.HemisphereLight(0x0a192f, 0x030712, 0.65);
    this.scene.add(this.hemiLight);

    // Distant Cyber City Skyline
    this.skylineMesh = createCyberSkyline();
    this.scene.add(this.skylineMesh);

    window.addEventListener('resize', this.onWindowResize);
    this.renderer.domElement.addEventListener('pointerdown', this.onCanvasPointerDown);
  }

  private onCanvasPointerDown = (e: PointerEvent) => {
    if (this.state !== 'HUB_MAP' || this.isHubDialogOpen || !this.hubData) return;
    const rect = this.renderer.domElement.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    _hubRayMouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    _hubRayMouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    _hubRaycaster.setFromCamera(_hubRayMouse, this.camera);

    const hits = _hubRaycaster.intersectObjects(this.hubData.clickables, true);
    if (hits.length > 0) {
      let obj: THREE.Object3D | null = hits[0].object;
      while (obj && !obj.userData.interactId) {
        obj = obj.parent;
      }
      const interactId = obj?.userData?.interactId as HubInteractableId | undefined;
      if (interactId) {
        soundManager.playClick();
        this.triggerHubInteract(interactId);
      }
    }
  };

  private onWindowResize = () => {
    if (!this.container || !this.renderer) return;
    const width = Math.max(1, this.container.clientWidth);
    const height = Math.max(1, this.container.clientHeight);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  };

  private isCodeBoundAnywhere(code: string): boolean {
    return (Object.values(this.controlBindings) as string[]).includes(code);
  }

  private matchesControl(code: string, action: ControlAction): boolean {
    if (this.controlBindings[action] === code) return true;
    // Allow natural secondary Arrow movement aliases if the user did not bind that arrow key elsewhere
    if (!this.isCodeBoundAnywhere(code)) {
      if (action === 'moveLeft' && code === 'ArrowLeft') return true;
      if (action === 'moveRight' && code === 'ArrowRight') return true;
      if (action === 'moveForward' && code === 'ArrowUp') return true;
      if (action === 'moveBackward' && code === 'ArrowDown') return true;
    }
    return false;
  }

  private isActionDown(action: ControlAction): boolean {
    if (this.virtualActions[action]) return true;
    const bound = this.controlBindings[action];
    if (this.keys[bound]) return true;
    // Secondary arrow aliases when unbound
    if (action === 'moveLeft' && !this.isCodeBoundAnywhere('ArrowLeft') && this.keys['ArrowLeft']) return true;
    if (action === 'moveRight' && !this.isCodeBoundAnywhere('ArrowRight') && this.keys['ArrowRight']) return true;
    if (action === 'moveForward' && !this.isCodeBoundAnywhere('ArrowUp') && this.keys['ArrowUp']) return true;
    if (action === 'moveBackward' && !this.isCodeBoundAnywhere('ArrowDown') && this.keys['ArrowDown']) return true;
    if (action === 'shoot' && !this.isCodeBoundAnywhere('KeyJ') && this.keys['KeyJ']) return true;
    return false;
  }

  private isActionJustPressed(action: ControlAction): boolean {
    if (this.justPressedVirtualActions[action]) return true;
    const bound = this.controlBindings[action];
    if (this.justPressedKeys[bound]) return true;
    return false;
  }

  private onKeyDown = (e: KeyboardEvent) => {
    const activeTag = (document.activeElement as HTMLElement | null)?.tagName;
    if (activeTag === 'INPUT' || activeTag === 'TEXTAREA' || this.isControlsModalOpen) {
      return;
    }

    if (this.state === 'TITLE') {
      return;
    }

    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
      e.preventDefault();
    }

    if (!this.keys[e.code]) {
      this.justPressedKeys[e.code] = true;
    }
    this.keys[e.code] = true;

    if (this.matchesControl(e.code, 'bomb') && this.state === 'PLAYING') {
      this.launchBomb();
    }
    if (this.matchesControl(e.code, 'cycleWeapon') && this.state === 'PLAYING') {
      this.cycleWeapon();
    }
    if (e.code === 'Escape') {
      if (this.state === 'PLAYING') this.setState('PAUSED');
      else if (this.state === 'PAUSED') this.setState('PLAYING');
      else if (this.state === 'SHOP') {
        this.setState(this.preShopState === 'SHOP' ? 'PLAYING' : this.preShopState);
      }
    }
    if (this.matchesControl(e.code, 'interact')) {
      if (this.state === 'HUB_MAP') {
        if (!this.isHubDialogOpen) {
          if (this.lastNearbyId) {
            this.triggerHubInteract(this.lastNearbyId);
          } else {
            this.triggerHeroInteractAnim();
            this.callbacks.onOpenShopTab?.('SUITS');
            this.setState('SHOP');
          }
        }
      } else if (this.state === 'PLAYING' || this.state === 'PAUSED') {
        this.callbacks.onOpenShopTab?.('SUITS');
        this.setState('SHOP');
      } else if (this.state === 'SHOP') {
        this.setState(this.preShopState === 'SHOP' ? 'PLAYING' : this.preShopState);
      }
    }
    if (e.code === 'Enter' && this.state === 'HUB_MAP' && !this.isHubDialogOpen && this.lastNearbyId) {
      this.triggerHubInteract(this.lastNearbyId);
    }
  };

  private onKeyUp = (e: KeyboardEvent) => {
    this.keys[e.code] = false;
  };

  private onWindowBlur = () => {
    this.keys = {};
    this.justPressedKeys = {};
    this.virtualActions = {};
    this.justPressedVirtualActions = {};
  };

  private initInputListeners() {
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onWindowBlur);
  }

  // --- Controls & External Input API ---
  public getControlBindings(): ControlBindings {
    return { ...this.controlBindings };
  }

  public setControlBindings(bindings: ControlBindings) {
    this.controlBindings = { ...bindings };
    saveControlBindings(this.controlBindings);
    this.keys = {};
    this.justPressedKeys = {};
    this.virtualActions = {};
    this.justPressedVirtualActions = {};
  }

  public setControlsModalOpen(open: boolean) {
    this.isControlsModalOpen = open;
    if (open) {
      this.keys = {};
      this.justPressedKeys = {};
      this.virtualActions = {};
      this.justPressedVirtualActions = {};
    }
  }

  public setVirtualAction(action: ControlAction, pressed: boolean) {
    if (pressed && !this.virtualActions[action]) {
      this.justPressedVirtualActions[action] = true;
    }
    this.virtualActions[action] = pressed;

    if (pressed && action === 'bomb' && this.state === 'PLAYING') {
      this.launchBomb();
    }
    if (pressed && action === 'cycleWeapon' && this.state === 'PLAYING') {
      this.cycleWeapon();
    }
    if (pressed && action === 'interact' && this.state === 'HUB_MAP' && !this.isHubDialogOpen) {
      this.triggerHubInteract(this.lastNearbyId || 'SHOP_KIOSK');
    }
  }

  public setVirtualKey(code: string, pressed: boolean) {
    if (pressed && !this.keys[code]) {
      this.justPressedKeys[code] = true;
    }
    this.keys[code] = pressed;
    if (pressed && this.matchesControl(code, 'bomb') && this.state === 'PLAYING') {
      this.launchBomb();
    }
    if (pressed && this.matchesControl(code, 'cycleWeapon') && this.state === 'PLAYING') {
      this.cycleWeapon();
    }
    if (pressed && this.matchesControl(code, 'interact') && this.state === 'HUB_MAP' && !this.isHubDialogOpen) {
      this.triggerHubInteract(this.lastNearbyId || 'SHOP_KIOSK');
    }
  }

  public setState(newState: GameState) {
    if (newState === 'SHOP' && this.state !== 'SHOP') {
      this.preShopState = this.state;
    }
    this.state = newState;
    this.callbacks.onStateChange(newState, this.pendingSector);

    if (newState === 'PLAYING') {
      soundManager.startAmbientBGM();
    }
  }

  public setPlayerName(name: string) {
    const clean = name.trim().slice(0, 22);
    this.player.playerName = clean || 'Ing. Apex';
    this.emitStatsSnapshot();
  }

  private emitStatsSnapshot() {
    const boss = this.enemies.find((e) => (e.type === 'BOSS' || e.type === 'MINIBOSS') && !e.isDead);
    this.callbacks.onStatsUpdate(
      { ...this.player },
      boss ? { hp: boss.hp, maxHp: boss.maxHp, name: boss.name || 'JEFE CYBER' } : undefined,
      this.currentSector,
      this.pendingSector
    );
  }

  public startGame() {
    this.player.score = 0;
    this.player.coins = 0;
    this.player.coinCombo = 1;
    this.player.comboTimer = 0;
    this.currentSector = 1;
    this.pendingSector = 1;
    this.applySuit(this.activeSuit.id, true);
    this.enterHubMap(1);
    soundManager.startAmbientBGM();
  }

  public restartGame() {
    this.applySuit(this.activeSuit.id, true);
    this.loadLevel(this.currentSector);
    this.setState('PLAYING');
  }

  public restartFromSector1() {
    this.currentSector = 1;
    this.pendingSector = 1;
    this.player.score = 0;
    this.player.coinCombo = 1;
    this.applySuit(this.activeSuit.id, true);
    this.enterHubMap(1);
  }

  public setHubDialogOpen(open: boolean) {
    this.isHubDialogOpen = open;
    if (open) {
      this.keys = {};
      this.justPressedKeys = {};
    }
  }

  private clearLevelEntities() {
    this.platforms.forEach((p) => this.scene.remove(p.mesh));
    this.laserGates.forEach((g) => this.scene.remove(g.mesh));
    this.coverMeshes.forEach((m) => this.scene.remove(m));
    this.barrels.forEach((b) => {
      if (b.mesh) this.scene.remove(b.mesh);
    });
    this.jumpPads.forEach((jp) => {
      if (jp.mesh) this.scene.remove(jp.mesh);
    });
    this.enemies.forEach((e) => this.scene.remove(e.meshGroup));
    this.coins.forEach((c) => this.scene.remove(c.mesh));
    this.healthPacks.forEach((h) => this.scene.remove(h.mesh));
    this.shieldPacks.forEach((sp) => this.scene.remove(sp.mesh));
    this.projectiles.forEach((p) => this.scene.remove(p.mesh));
    this.shellCasings.forEach((sc) => this.scene.remove(sc.mesh));
    this.bombs.forEach((b) => this.scene.remove(b.mesh));
    this.particles.forEach((pt) => this.scene.remove(pt.mesh));
    if (this.terminalMesh) {
      this.scene.remove(this.terminalMesh);
      this.terminalMesh = null;
    }

    this.platforms = [];
    this.laserGates = [];
    this.coverBlocks = [];
    this.coverMeshes = [];
    this.barrels = [];
    this.jumpPads = [];
    this.enemies = [];
    this.coins = [];
    this.healthPacks = [];
    this.shieldPacks = [];
    this.projectiles = [];
    this.shellCasings = [];
    this.bombs = [];
    this.particles = [];
  }

  private clearHubScene() {
    if (this.hubData) {
      this.scene.remove(this.hubData.root);
      this.hubData.disposables.textures.forEach((tex) => tex.dispose());
      this.hubData = null;
    }
    this.lastNearbyId = null;
    this.callbacks.onHubTargetChange?.(null);
  }

  private clearTitleLobbyScene() {
    if (this.titleShowcaseMesh) {
      this.scene.remove(this.titleShowcaseMesh);
      this.titleShowcaseMesh = null;
    }
    if (this.titleLobbyData) {
      this.scene.remove(this.titleLobbyData.root);
      this.titleLobbyData.disposables.textures.forEach((tex) => tex.dispose());
      this.titleLobbyData = null;
    }
  }

  public enterTitleLobby() {
    this.clearLevelEntities();
    this.clearHubScene();
    this.clearTitleLobbyScene();

    if (this.skylineMesh) {
      this.skylineMesh.visible = true;
    }

    this.scene.background = new THREE.Color(0x040916);
    this.scene.fog = new THREE.FogExp2(0x040916, 0.017);
    this.keyLight.color.setHex(0x00f0ff);

    this.titleLobbyData = buildTitleLobbyScene(this.renderer.capabilities.getMaxAnisotropy());
    this.scene.add(this.titleLobbyData.root);

    this.setTitleShowcase(this.titleShowcaseKey || 'HERO');
    this.camera.position.set(0.2, 3.0, 9.6);
    this.camera.lookAt(1.6, 2.0, 0);
  }

  public setTitleShowcase(key: string) {
    this.titleShowcaseKey = key;
    if (this.titleShowcaseMesh) {
      this.scene.remove(this.titleShowcaseMesh);
      this.titleShowcaseMesh = null;
    }
    if (!this.titleLobbyData) return;

    const { pedestalX, pedestalY, pedestalZ } = this.titleLobbyData;

    if (key === 'HERO') {
      if (this.playerMesh) {
        this.playerMesh.visible = true;
        this.playerMesh.position.set(pedestalX, pedestalY, pedestalZ);
        this.playerMesh.rotation.y = -0.35;
      }
      return;
    }

    if (this.playerMesh) {
      this.playerMesh.visible = false;
    }

    let preview: THREE.Group;
    if (key === 'SKULL') {
      preview = createCyberSkullMesh();
      preview.scale.setScalar(1.35);
      preview.position.set(pedestalX, pedestalY + 0.15, pedestalZ);
    } else if (key === 'DRONE') {
      preview = createCyberDroneMesh();
      preview.scale.setScalar(1.35);
      preview.position.set(pedestalX, pedestalY + 0.55, pedestalZ);
    } else {
      preview = createBossMesh(key, 0.66);
      preview.position.set(pedestalX, pedestalY, pedestalZ);
    }
    preview.rotation.y = -0.45;
    this.scene.add(preview);
    this.titleShowcaseMesh = preview;
  }

  public enterHubMap(targetSector: number) {
    this.pendingSector = Math.max(1, Math.min(40, targetSector));
    this.clearLevelEntities();
    this.clearHubScene();
    this.clearTitleLobbyScene();

    if (this.skylineMesh) {
      this.skylineMesh.visible = false;
    }

    const nextCfg = SECTOR_LEVELS.find((l) => l.sector === this.pendingSector) || SECTOR_LEVELS[0];

    // Serene 3D Orbital Plaza Atmosphere
    this.scene.background = new THREE.Color(0x04131c);
    this.scene.fog = new THREE.FogExp2(0x04131c, 0.0105);
    this.keyLight.color.setHex(0x38bdf8);

    this.hubData = buildHubMapScene(
      this.pendingSector,
      nextCfg.themeColor,
      this.renderer.capabilities.getMaxAnisotropy()
    );
    this.scene.add(this.hubData.root);

    this.hubCommanderBuffUsed = false;
    this.hubMedicHealUsed = false;
    this.hubMechanicBuffUsed = false;
    this.hubDjBuffUsed = false;
    this.hubCoachBuffUsed = false;
    this.isHubDialogOpen = false;
    this.lastNearbyBall = null;

    this.resetHubBalls(false);
    this.callbacks.onHubSportsUpdate?.({
      soccerGoals: this.soccerGoals,
      basketPoints: this.basketPoints,
      nearbyBall: null,
    });

    if (this.pendingSector > 1) {
      this.player.shield = Math.min(this.player.maxShield, this.player.shield + 15);
    }

    this.player.x = 0;
    this.player.y = 0.03;
    this.player.z = 5.5;
    this.player.vx = 0;
    this.player.vy = 0;
    this.player.vz = 0;
    this.player.facingX = 0;
    this.player.facingZ = -1;
    this.player.grounded = true;
    this.player.invincibleTimer = 0;

    if (this.playerMesh) {
      this.playerMesh.visible = true;
      this.playerMesh.position.set(0, 0.03, 5.5);
      this.playerMesh.rotation.y = Math.PI;
    }

    soundManager.playSafeZoneChime();
    this.emitStatsSnapshot();
    this.setState('HUB_MAP');

    if (this.pendingSector === 1) {
      this.callbacks.onMessage('Plaza Orbital 3D: Visita las Tiendas, habla con NPCs o juega Fútbol y Básquet', 'info');
    } else {
      this.callbacks.onMessage(`Plaza Orbital: Sector ${this.pendingSector - 1} completado (+15 Escudo)`, 'success');
    }
  }

  public launchMissionFromHub() {
    this.clearHubScene();
    if (this.skylineMesh) {
      this.skylineMesh.visible = true;
    }
    this.loadLevel(this.pendingSector);
    this.setState('PLAYING');
    soundManager.startAmbientBGM();
  }

  public triggerHeroInteractAnim() {
    this.heroInteractTimer = 0.72;
  }

  public triggerNpcInteractAnim(id: HubInteractableId) {
    if (!this.hubData) return;
    const station = this.hubData.stations.find((st) => st.id === id);
    if (station?.npcGroup) {
      station.npcGroup.userData.interactAnimTimer = 1.05;
    }
  }

  public triggerHubInteract(id: HubInteractableId) {
    this.triggerHeroInteractAnim();
    this.triggerNpcInteractAnim(id);
    if (id === 'SHOP_KIOSK') {
      this.callbacks.onOpenShopTab?.('SUITS');
      this.setState('SHOP');
    } else if (id === 'SHOE_SHOP') {
      this.callbacks.onOpenShopTab?.('SHOES');
      this.setState('SHOP');
    } else if (id === 'MISSION_PORTAL') {
      this.launchMissionFromHub();
    } else {
      this.callbacks.onHubInteract?.(id);
    }
  }

  public canClaimNpcBuff(npcId: HubInteractableId): boolean {
    switch (npcId) {
      case 'NPC_COMMANDER':
        return !this.hubCommanderBuffUsed;
      case 'NPC_MEDIC':
        return !this.hubMedicHealUsed;
      case 'NPC_MECHANIC':
        return !this.hubMechanicBuffUsed;
      case 'NPC_DJ':
        return !this.hubDjBuffUsed;
      case 'NPC_COACH':
        return !this.hubCoachBuffUsed;
      default:
        return false;
    }
  }

  public canClaimCommanderShield(): boolean {
    return !this.hubCommanderBuffUsed;
  }

  public claimCommanderShield(): boolean {
    if (this.hubCommanderBuffUsed) return false;
    this.hubCommanderBuffUsed = true;
    this.player.shield = Math.min(this.player.maxShield, this.player.shield + 25);
    this.triggerHeroInteractAnim();
    this.triggerNpcInteractAnim('NPC_COMMANDER');
    soundManager.playShieldRecharge();
    this.emitStatsSnapshot();
    this.callbacks.onMessage('+25 Escudo Táctico otorgado por Comandante Vance', 'success');
    return true;
  }

  public canClaimMedicHeal(): boolean {
    return !this.hubMedicHealUsed;
  }

  public claimMedicHeal(): boolean {
    if (this.hubMedicHealUsed) return false;
    this.hubMedicHealUsed = true;
    this.player.hp = Math.min(this.player.maxHp, this.player.hp + 35);
    this.triggerHeroInteractAnim();
    this.triggerNpcInteractAnim('NPC_MEDIC');
    soundManager.playEquip();
    this.emitStatsSnapshot();
    this.callbacks.onMessage('+35 HP Nanogel aplicado por Dra. Elena', 'success');
    return true;
  }

  public claimMechanicBomb(): boolean {
    if (this.hubMechanicBuffUsed) return false;
    this.hubMechanicBuffUsed = true;
    this.triggerHeroInteractAnim();
    this.triggerNpcInteractAnim('NPC_MECHANIC');
    if (this.player.bombsCount < this.player.maxBombs) {
      this.player.bombsCount++;
      soundManager.playEquip();
      this.callbacks.onMessage('+1 Bomba Cuántica obsequiada por Meka-R9', 'success');
    } else {
      this.player.coins += 25;
      soundManager.playCoin(2);
      this.callbacks.onMessage('+25 Nano-Créditos de chatarra entregados por Meka-R9', 'success');
    }
    this.emitStatsSnapshot();
    return true;
  }

  public claimDjTip(): boolean {
    if (this.hubDjBuffUsed) return false;
    this.hubDjBuffUsed = true;
    this.player.coins += 15;
    this.player.score += 120;
    this.triggerHeroInteractAnim();
    this.triggerNpcInteractAnim('NPC_DJ');
    soundManager.playCoin(3);
    this.emitStatsSnapshot();
    this.callbacks.onMessage('+15 Nano-Créditos VIP cortesía de DJ Nova', 'success');
    return true;
  }

  public claimCoachBoost(): boolean {
    if (this.hubCoachBuffUsed) return false;
    this.hubCoachBuffUsed = true;
    this.player.shield = Math.min(this.player.maxShield, this.player.shield + 20);
    this.player.hp = Math.min(this.player.maxHp, this.player.hp + 15);
    this.triggerHeroInteractAnim();
    this.triggerNpcInteractAnim('NPC_COACH');
    soundManager.playShieldRecharge();
    this.emitStatsSnapshot();
    this.callbacks.onMessage('+20 Escudo y +15 HP Atlético de Entrenador Bolt', 'success');
    return true;
  }

  public resetHubBalls(notify = true) {
    if (!this.hubData) return;
    const sc = this.hubData.soccerCourt;
    const bc = this.hubData.basketCourt;

    this.soccerBallState = {
      x: sc.cx,
      y: 0.38,
      z: sc.cz,
      vx: 0,
      vy: 0,
      vz: 0,
      resetTimer: 0,
    };
    this.hubData.soccerBall.position.set(sc.cx, 0.38, sc.cz);

    this.basketBallState = {
      x: bc.cx,
      y: 0.34,
      z: bc.cz,
      vx: 0,
      vy: 0,
      vz: 0,
      resetTimer: 0,
      prevY: 0.34,
      scoredCooldown: 0,
    };
    this.hubData.basketball.position.set(bc.cx, 0.34, bc.cz);

    if (notify) {
      soundManager.playClick();
      this.callbacks.onMessage('Balones de Fútbol y Básquet reiniciados al centro', 'info');
    }
  }

  // --- Suit & Shoe Customization & Upgrades ---
  private rebuildPlayerMesh() {
    const prevRotY = this.playerMesh ? this.playerMesh.rotation.y : 0;
    if (this.playerMesh) {
      this.scene.remove(this.playerMesh);
    }
    this.playerMesh = createPlayerMesh(this.activeSuit, this.activeShoe);
    if (this.titleLobbyData) {
      this.playerMesh.position.set(
        this.titleLobbyData.pedestalX,
        this.titleLobbyData.pedestalY,
        this.titleLobbyData.pedestalZ
      );
      this.playerMesh.rotation.y = prevRotY;
      this.playerMesh.visible = this.titleShowcaseKey === 'HERO';
    } else {
      this.playerMesh.position.set(this.player.x, this.player.y, this.player.z);
      this.playerMesh.rotation.y = prevRotY;
    }
    this.scene.add(this.playerMesh);
  }

  public applySuit(suitId: string, resetHp = false) {
    const found = this.suits.find((s) => s.id === suitId);
    if (!found) return;
    this.activeSuit = found;
    this.player.currentSuitId = suitId;

    const baseHp = 100 + found.bonusHp;
    this.player.maxHp = baseHp;
    if (resetHp || this.player.hp > baseHp) {
      this.player.hp = baseHp;
    }
    this.player.maxBombs = 3 + found.extraBombs;
    if (resetHp) {
      this.player.bombsCount = this.player.maxBombs;
      this.player.shield = this.player.maxShield;
    }
    this.player.speed = 7.2 * (found.speedMultiplier + this.activeShoe.speedBonus);
    this.player.jumpPower = 11.8 * (found.jumpMultiplier + this.activeShoe.jumpBonus);
    const baseJumps = found.canQuadJump ? 4 : found.canTripleJump ? 3 : 2;
    this.player.maxJumps = baseJumps + (this.activeShoe.extraJump ? 1 : 0);
    this.player.jumpsRemaining = this.player.maxJumps;

    this.rebuildPlayerMesh();

    soundManager.playEquip();
    this.callbacks.onMessage(`Traje equipado: ${found.name}`, 'info');
    this.emitStatsSnapshot();
  }

  public unlockSuit(suitId: string): boolean {
    const suit = this.suits.find((s) => s.id === suitId);
    if (!suit || suit.unlocked) return false;

    if (this.player.coins >= suit.cost) {
      this.player.coins -= suit.cost;
      suit.unlocked = true;
      this.applySuit(suitId, false);
      this.callbacks.onMessage(`¡Desbloqueado traje ${suit.name}!`, 'success');
      return true;
    } else {
      this.callbacks.onMessage(`Créditos insuficientes (${this.player.coins}/${suit.cost})`, 'warn');
      return false;
    }
  }

  public applyShoe(shoeId: string) {
    const found = this.shoes.find((sh) => sh.id === shoeId);
    if (!found) return;
    this.activeShoe = found;
    this.player.currentShoeId = shoeId;

    this.player.speed = 7.2 * (this.activeSuit.speedMultiplier + found.speedBonus);
    this.player.jumpPower = 11.8 * (this.activeSuit.jumpMultiplier + found.jumpBonus);
    const baseJumps = this.activeSuit.canQuadJump ? 4 : this.activeSuit.canTripleJump ? 3 : 2;
    this.player.maxJumps = baseJumps + (found.extraJump ? 1 : 0);
    this.player.jumpsRemaining = this.player.maxJumps;

    this.rebuildPlayerMesh();
    soundManager.playEquip();
    this.callbacks.onMessage(`Calzado equipado: ${found.name}`, 'info');
    this.emitStatsSnapshot();
  }

  public unlockShoe(shoeId: string): boolean {
    const shoe = this.shoes.find((sh) => sh.id === shoeId);
    if (!shoe || shoe.unlocked) return false;

    if (this.player.coins >= shoe.cost) {
      this.player.coins -= shoe.cost;
      shoe.unlocked = true;
      this.applyShoe(shoeId);
      this.callbacks.onMessage(`¡Calzado adquirido: ${shoe.name}!`, 'success');
      return true;
    } else {
      this.callbacks.onMessage(`Créditos insuficientes (${this.player.coins}/${shoe.cost})`, 'warn');
      return false;
    }
  }

  public purchaseBomb(): boolean {
    if (this.player.bombsCount >= this.player.maxBombs) {
      this.callbacks.onMessage('Capacidad de bombas al máximo', 'warn');
      return false;
    }
    if (this.player.coins >= 40) {
      this.player.coins -= 40;
      this.player.bombsCount++;
      soundManager.playEquip();
      this.callbacks.onMessage('+1 Bomba Cuántica adquirida', 'success');
      this.emitStatsSnapshot();
      return true;
    }
    this.callbacks.onMessage('Necesitas 40 Nano-Créditos', 'warn');
    return false;
  }

  public purchaseNanoRepair(): boolean {
    if (this.player.hp >= this.player.maxHp) {
      this.callbacks.onMessage('Integridad de armadura al 100%', 'warn');
      return false;
    }
    if (this.player.coins >= 50) {
      this.player.coins -= 50;
      this.player.hp = Math.min(this.player.maxHp, this.player.hp + 50);
      soundManager.playEquip();
      this.callbacks.onMessage('+50 HP Nanoreparación completada', 'success');
      this.emitStatsSnapshot();
      return true;
    }
    this.callbacks.onMessage('Necesitas 50 Nano-Créditos', 'warn');
    return false;
  }

  public purchaseShieldRecharge(): boolean {
    if (this.player.shield >= this.player.maxShield) {
      this.callbacks.onMessage('Escudo de energía al 100%', 'warn');
      return false;
    }
    const cost = 35;
    if (this.player.coins >= cost) {
      this.player.coins -= cost;
      this.player.shield = Math.min(this.player.maxShield, this.player.shield + 50);
      soundManager.playShieldRecharge();
      this.callbacks.onMessage('+50 Escudo de Energía Restaurado', 'success');
      this.emitStatsSnapshot();
      return true;
    }
    this.callbacks.onMessage(`Necesitas ${cost} Nano-Créditos para recargar escudo`, 'warn');
    return false;
  }

  public purchaseShieldOvercharge(): boolean {
    const cost = 70;
    if (this.player.coins >= cost) {
      this.player.coins -= cost;
      this.player.maxShield = Math.max(this.player.maxShield + 25, 75);
      this.player.shield = this.player.maxShield;
      soundManager.playShieldRecharge();
      this.callbacks.onMessage(`¡Sobrecarga de Escudo! Capacidad: ${this.player.maxShield}`, 'success');
      this.emitStatsSnapshot();
      return true;
    }
    this.callbacks.onMessage(`Necesitas ${cost} Nano-Créditos para sobrecarga`, 'warn');
    return false;
  }

  public unlockWeapon(weaponId: WeaponType): boolean {
    const w = this.weapons[weaponId];
    if (!w) return false;
    if (w.unlocked || this.player.unlockedWeapons.includes(weaponId)) {
      this.setWeapon(weaponId);
      return true;
    }
    if (this.player.coins >= w.cost) {
      this.player.coins -= w.cost;
      w.unlocked = true;
      if (!this.player.unlockedWeapons.includes(weaponId)) {
        this.player.unlockedWeapons.push(weaponId);
      }
      this.setWeapon(weaponId);
      soundManager.playEquip();
      this.callbacks.onMessage(`¡Arma ${w.name} desbloqueada y equipada!`, 'success');
      this.emitStatsSnapshot();
      return true;
    }
    this.callbacks.onMessage(`Créditos insuficientes para ${w.name} (${this.player.coins}/${w.cost})`, 'warn');
    return false;
  }

  public cycleWeapon() {
    const unlocked = this.player.unlockedWeapons.length > 0
      ? this.player.unlockedWeapons
      : (['PISTOL', 'BLASTER'] as WeaponType[]);
    const idx = unlocked.indexOf(this.player.currentWeapon);
    const nextIdx = (idx + 1) % unlocked.length;
    this.player.currentWeapon = unlocked[nextIdx];
    soundManager.playClick();
    const w = this.weapons[this.player.currentWeapon] || WEAPONS[this.player.currentWeapon];
    this.callbacks.onMessage(`Arma: ${w.name}`, 'info');
    this.emitStatsSnapshot();
  }

  public setWeapon(type: WeaponType) {
    if (!this.player.unlockedWeapons.includes(type)) {
      this.callbacks.onMessage('Arma bloqueada. Desbloquéala en la Armería.', 'warn');
      return;
    }
    this.player.currentWeapon = type;
    soundManager.playClick();
    const w = this.weapons[type] || WEAPONS[type];
    this.callbacks.onMessage(`Arma equipada: ${w.name}`, 'info');
    this.emitStatsSnapshot();
  }

  // --- Level Loading (Full 3D Tactical Arenas & Corridors) ---
  public loadLevel(sectorNum: number) {
    this.currentSector = sectorNum;
    const lvl = SECTOR_LEVELS.find((l) => l.sector === sectorNum) || SECTOR_LEVELS[0];
    this.currentLevelConfig = lvl;

    // Clear previous entities, title showcase, and any 3D Hub map
    this.clearLevelEntities();
    this.clearHubScene();
    this.clearTitleLobbyScene();
    if (this.skylineMesh) {
      this.skylineMesh.visible = true;
    }

    // Set atmosphere colors
    this.scene.background = new THREE.Color(lvl.skyColor);
    this.scene.fog = new THREE.FogExp2(lvl.skyColor, lvl.fogDensity);
    this.keyLight.color.setHex(lvl.themeColor);

    // Build 3D Platforms
    lvl.platforms.forEach((pd) => {
      const mesh = createPlatformMesh(pd, lvl.themeColor);
      this.scene.add(mesh);
      this.platforms.push({ mesh, data: { ...pd } });
    });

    // Build Overhead Laser Gates (Crouch obstacles)
    if (lvl.laserGates) {
      lvl.laserGates.forEach((gate) => {
        const gData = { ...gate };
        const mesh = createLaserGateMesh(gData, lvl.themeColor);
        this.scene.add(mesh);
        this.laserGates.push({ mesh, data: gData });
      });
    }

    // Build 3D Cover Barricades
    if (lvl.coverBlocks) {
      lvl.coverBlocks.forEach((cb) => {
        const cData = { ...cb };
        const mesh = createCoverBlockMesh(cData, lvl.themeColor);
        this.scene.add(mesh);
        this.coverBlocks.push(cData);
        this.coverMeshes.push(mesh);
      });
    }

    // Build Explosive Plasma Barrels
    if (lvl.barrels) {
      lvl.barrels.forEach((b, idx) => {
        const mesh = createExplosiveBarrelMesh();
        mesh.position.set(b.x, b.y, b.z);
        this.scene.add(mesh);
        this.barrels.push({
          id: b.id ?? idx + 1,
          x: b.x,
          y: b.y,
          z: b.z,
          exploded: false,
          mesh,
        });
      });
    }

    // Build Anti-Gravity Jump Pads
    if (lvl.jumpPads) {
      lvl.jumpPads.forEach((jp) => {
        const mesh = createJumpPadMesh(lvl.themeColor);
        mesh.position.set(jp.x, jp.y, jp.z);
        this.scene.add(mesh);
        this.jumpPads.push({
          ...jp,
          mesh,
        });
      });
    }

    // Build Terminal Exit Beacon in 3D
    const termZ = lvl.terminalZ || 0;
    this.terminalMesh = createTerminalMesh(lvl.themeColor);
    this.terminalMesh.position.set(lvl.terminalX, lvl.terminalY, termZ);
    this.scene.add(this.terminalMesh);

    // Build Tiered Coins in 3D
    lvl.coins.forEach((c, idx) => {
      const coinType = c.type || 'BIT';
      const cz = c.z || 0;
      const mesh = createCoinMesh(coinType);
      mesh.position.set(c.x, c.y, cz);
      this.scene.add(mesh);
      this.coins.push({
        id: idx,
        type: coinType,
        x: c.x,
        y: c.y,
        z: cz,
        vx: 0,
        vy: 0,
        value: c.value || (coinType === 'CORE' ? 80 : coinType === 'GEAR' ? 25 : 10),
        mesh,
        collected: false,
      });
    });

    // Build Health Packs in 3D
    if (lvl.healthPacks) {
      lvl.healthPacks.forEach((h, idx) => {
        const hz = h.z || 0;
        const mesh = createHealthPackMesh();
        mesh.position.set(h.x, h.y, hz);
        this.scene.add(mesh);
        this.healthPacks.push({
          id: idx,
          x: h.x,
          y: h.y,
          z: hz,
          healAmount: h.healAmount || 40,
          mesh,
          collected: false,
        });
      });
    }

    // Build Shield Battery Packs in 3D
    const shieldSpawns =
      lvl.shieldPacks && lvl.shieldPacks.length > 0
        ? lvl.shieldPacks
        : [
            { x: Math.round((lvl.terminalX + (lvl.platforms[0]?.x || -10)) * 0.45), y: 2.5, z: 0, shieldAmount: 45 },
          ];

    shieldSpawns.forEach((sp, idx) => {
      const sz = sp.z || 0;
      const mesh = createShieldPackMesh();
      mesh.position.set(sp.x, sp.y, sz);
      this.scene.add(mesh);
      this.shieldPacks.push({
        id: idx,
        x: sp.x,
        y: sp.y,
        z: sz,
        shieldAmount: sp.shieldAmount || 45,
        mesh,
        collected: false,
      });
    });

    // Build 3D Patrolling Enemies
    let enemyId = 0;
    lvl.enemies.forEach((ed) => {
      let group: THREE.Group;
      let hp = 70 + lvl.sector * 25 + (ed.hpBonus || 0);
      let damage = 16 + lvl.sector * 2.2;
      let points = 100;
      let name = ed.name || '';
      const bossKey = ed.bossKey || 'BOSS_DEFAULT';

      if (ed.type === 'SKULL') {
        group = createCyberSkullMesh();
        damage = 14 + lvl.sector * 2.0;
        points = 120 + lvl.sector * 15;
        name = name || `Centinela Skull Nvl.${lvl.sector}`;
      } else if (ed.type === 'DRONE') {
        group = createCyberDroneMesh();
        hp = 55 + lvl.sector * 22 + (ed.hpBonus || 0) * 0.7;
        damage = 13 + lvl.sector * 2.2;
        points = 150 + lvl.sector * 18;
        name = name || `Drone Centinela Nvl.${lvl.sector}`;
      } else if (ed.type === 'MINIBOSS') {
        const mbScale = 0.88 + lvl.sector * 0.008;
        group = createBossMesh(bossKey, mbScale);
        hp = 800 + lvl.sector * 65 + (ed.hpBonus || 0);
        damage = 22 + lvl.sector * 1.1;
        points = 2500 + lvl.sector * 120;
        name = name || `MINI-JEFE SECTOR ${lvl.sector}`;
      } else {
        const bScale = 1.0 + lvl.sector * 0.01;
        group = createBossMesh(bossKey, bScale);
        hp = 1200 + lvl.sector * 90 + (ed.hpBonus || 0);
        damage = 28 + lvl.sector * 1.25;
        points = 5000 + lvl.sector * 250;
        name = name || `JEFE SECTOR ${lvl.sector}`;
      }

      const ez = ed.z || 0;
      group.position.set(ed.x, ed.y, ez);
      this.scene.add(group);

      const speedX = ((ed.type === 'BOSS' || ed.type === 'MINIBOSS') ? 2.8 : 3.4) + lvl.sector * 0.05;
      const speedZ = ((ed.type === 'BOSS' || ed.type === 'MINIBOSS') ? 2.2 : 1.9) + lvl.sector * 0.035;

      this.enemies.push({
        id: ++enemyId,
        type: ed.type,
        bossKey: ed.bossKey,
        name,
        x: ed.x,
        y: ed.y,
        z: ez,
        hp,
        maxHp: hp,
        vx: (enemyId % 2 === 0 ? 1 : -1) * speedX,
        vy: 0,
        vz: (enemyId % 3 === 0 ? 1 : -1) * speedZ,
        patrolMinX: ed.patrolMinX,
        patrolMaxX: ed.patrolMaxX,
        patrolMinZ: ed.patrolMinZ ?? ez - 2.6,
        patrolMaxZ: ed.patrolMaxZ ?? ez + 2.6,
        shootCooldown: Math.random() * 1.5 + 0.9,
        meshGroup: group,
        damage,
        points,
      });
    });

    // Reset Player position for the 3D sector
    const startPlat = lvl.platforms[0];
    const startY = startPlat ? startPlat.y + startPlat.h / 2 + 0.8 : 2.0;
    this.player.x = -14;
    this.player.y = startY;
    this.player.z = 0;
    this.player.vx = 0;
    this.player.vy = 0;
    this.player.vz = 0;
    this.player.isCrouching = false;
    this.player.facing = 1;
    this.player.facingX = 1;
    this.player.facingZ = 0;
    this.player.grounded = false;
    this.player.jumpsRemaining = this.player.maxJumps;
    this.player.invincibleTimer = 0.5;
    this.lastSafeX = -14;
    this.lastSafeY = startY;
    this.lastSafeZ = 0;
    this.jumpPadCooldown = 0;

    if (this.playerMesh) {
      this.playerMesh.visible = true;
      this.playerMesh.position.set(this.player.x, this.player.y, this.player.z);
      this.playerMesh.rotation.y = Math.PI / 2;
    }

    this.camera.position.set(this.player.x + 1.5, Math.max(5.5, this.player.y + 6.4), 13.8);
    this.camera.lookAt(this.player.x + 1.8, Math.max(0.5, this.player.y + 1.0), -1.2);

    this.callbacks.onMessage(`Cargado ${lvl.title} · Agáchate para cruzar láseres`, 'info');
  }

  private getAimVector3D(spawnX: number, spawnY: number, spawnZ: number): { dx: number; dy: number; dz: number } {
    const fx = this.player.facingX;
    const fz = this.player.facingZ;
    const fLen = Math.hypot(fx, fz) || 1;
    const nfx = fx / fLen;
    const nfz = fz / fLen;

    let bestDist = 24;
    let bestVec: { dx: number; dy: number; dz: number } | null = null;

    // Soft 3D Aim-Assist towards enemies inside forward ~47° cone
    for (const enemy of this.enemies) {
      if (enemy.isDead) continue;
      const dx = enemy.x - spawnX;
      const dy = (enemy.y + (enemy.type === 'BOSS' ? 2.2 : enemy.type === 'MINIBOSS' ? 1.6 : 0.9)) - spawnY;
      const dz = enemy.z - spawnZ;
      const horiz = Math.hypot(dx, dz);
      const dist3d = Math.hypot(dx, dy, dz);
      if (horiz < 0.01 || dist3d > bestDist || Math.abs(dy) > 6.5) continue;

      const dot = (dx / horiz) * nfx + (dz / horiz) * nfz;
      if (dot >= 0.66) {
        bestDist = dist3d;
        const len3 = dist3d || 1;
        bestVec = { dx: dx / len3, dy: dy / len3, dz: dz / len3 };
      }
    }

    // Also assist aiming at unexploded plasma barrels if directly in front cone
    if (!bestVec) {
      for (const barrel of this.barrels) {
        if (barrel.exploded) continue;
        const dx = barrel.x - spawnX;
        const dy = barrel.y + 0.65 - spawnY;
        const dz = barrel.z - spawnZ;
        const horiz = Math.hypot(dx, dz);
        const dist3d = Math.hypot(dx, dy, dz);
        if (horiz < 0.01 || dist3d > 18 || Math.abs(dy) > 3.5) continue;
        const dot = (dx / horiz) * nfx + (dz / horiz) * nfz;
        if (dot >= 0.78) {
          bestVec = { dx: dx / dist3d, dy: dy / dist3d, dz: dz / dist3d };
          break;
        }
      }
    }

    return bestVec || { dx: nfx, dy: 0, dz: nfz };
  }

  private rotateHorizDir(dx: number, dz: number, angleRad: number): { x: number; z: number } {
    const c = Math.cos(angleRad);
    const s = Math.sin(angleRad);
    return {
      x: dx * c - dz * s,
      z: dx * s + dz * c,
    };
  }

  // --- Realistic 3D Shooting & Brass Casings ---
  private fireWeapon() {
    if (this.player.shootCooldown > 0) return;
    const w = WEAPONS[this.player.currentWeapon];
    this.player.shootCooldown = w.fireRateCooldown;
    this.heroRecoilTimer = 0.14;

    const damage = w.damage * this.activeSuit.damageMultiplier;
    soundManager.playLaser(this.player.currentWeapon);

    const muzzleOffset = 0.9;
    const muzzleX = this.player.x + this.player.facingX * muzzleOffset;
    const muzzleY = this.player.y + (this.player.isCrouching ? 0.78 : 1.32);
    const muzzleZ = this.player.z + this.player.facingZ * muzzleOffset;

    const aim = this.getAimVector3D(muzzleX, muzzleY, muzzleZ);

    // Muzzle flash particle spray
    this.spawnSparks(muzzleX, muzzleY, muzzleZ, 6, w.color);

    // Eject Realistic Brass Shell Casing
    if (w.hasShellCasings) {
      const casingMesh = createShellCasingMesh(this.player.currentWeapon);
      const rightSideX = -this.player.facingZ;
      const rightSideZ = this.player.facingX;
      casingMesh.position.set(muzzleX, muzzleY + 0.08, muzzleZ);
      this.scene.add(casingMesh);

      this.shellCasings.push({
        x: muzzleX,
        y: muzzleY + 0.08,
        z: muzzleZ,
        vx: -this.player.facingX * (Math.random() * 2 + 1.5) + rightSideX * 2.2,
        vy: Math.random() * 3.2 + 4.2,
        vz: -this.player.facingZ * (Math.random() * 2 + 1.5) + rightSideZ * 2.2,
        rotX: Math.random() * Math.PI,
        rotY: Math.random() * Math.PI,
        rotZ: Math.random() * Math.PI,
        vRotX: (Math.random() - 0.5) * 20,
        vRotY: (Math.random() - 0.5) * 20,
        life: 2.2,
        mesh: casingMesh,
      });
    }

    const weaponType = this.player.currentWeapon;
    const isExplosive = !!this.activeSuit.explosiveBullets || !!w.isExplosive;

    const spawnBullet = (
      vx: number,
      vy: number,
      vz: number,
      opts: {
        life: number;
        dmg: number;
        gravity?: number;
        penetrating?: boolean;
        explosive?: boolean;
        forwardOffset?: number;
      }
    ) => {
      const mesh = createProjectileMesh(weaponType, 1);
      const fwd = opts.forwardOffset || 0;
      const sx = muzzleX + aim.dx * fwd;
      const sy = muzzleY + aim.dy * fwd;
      const sz = muzzleZ + aim.dz * fwd;
      mesh.position.set(sx, sy, sz);
      mesh.rotation.y = Math.atan2(-vz, vx);
      this.scene.add(mesh);

      this.projectiles.push({
        x: sx,
        y: sy,
        z: sz,
        vx,
        vy,
        vz,
        damage: opts.dmg,
        isEnemy: false,
        weaponType,
        life: opts.life,
        maxLife: opts.life,
        penetrating: opts.penetrating,
        gravity: opts.gravity,
        isExplosive: opts.explosive,
        mesh,
      });
    };

    if (weaponType === 'PISTOL' || weaponType === 'SMG' || weaponType === 'BLASTER') {
      const jitterY = weaponType === 'SMG' ? (Math.random() - 0.5) * 1.4 : 0;
      spawnBullet(aim.dx * w.bulletSpeed, aim.dy * w.bulletSpeed + jitterY, aim.dz * w.bulletSpeed, {
        life: 1.4,
        dmg: damage,
        explosive: isExplosive,
      });
    } else if (weaponType === 'SPREAD') {
      [-0.16, 0, 0.16].forEach((angle) => {
        const dirRot = this.rotateHorizDir(aim.dx, aim.dz, angle);
        spawnBullet(dirRot.x * w.bulletSpeed, aim.dy * w.bulletSpeed + angle * 2.5, dirRot.z * w.bulletSpeed, {
          life: 1.0,
          dmg: damage,
          gravity: w.gravityEffect,
          explosive: isExplosive,
        });
      });
    } else if (weaponType === 'RAIL' || weaponType === 'GAMMA_RAY') {
      spawnBullet(aim.dx * w.bulletSpeed, aim.dy * w.bulletSpeed, aim.dz * w.bulletSpeed, {
        life: 0.78,
        dmg: damage,
        penetrating: true,
        explosive: isExplosive,
        forwardOffset: 0.9,
      });
    } else if (weaponType === 'ROCKET') {
      spawnBullet(aim.dx * w.bulletSpeed, aim.dy * w.bulletSpeed, aim.dz * w.bulletSpeed, {
        life: 2.0,
        dmg: damage,
        gravity: w.gravityEffect,
        explosive: true,
        forwardOffset: 0.25,
      });
    } else if (weaponType === 'TESLA_BEAM') {
      spawnBullet(
        aim.dx * w.bulletSpeed,
        aim.dy * w.bulletSpeed + (Math.random() - 0.5) * 2.2,
        aim.dz * w.bulletSpeed,
        {
          life: 0.55,
          dmg: damage,
          explosive: isExplosive,
          forwardOffset: 0.3,
        }
      );
    } else if (weaponType === 'PLASMA_CANNON') {
      spawnBullet(aim.dx * w.bulletSpeed, aim.dy * w.bulletSpeed, aim.dz * w.bulletSpeed, {
        life: 1.5,
        dmg: damage * 2,
        explosive: true,
        forwardOffset: 0.3,
      });
    } else if (weaponType === 'QUANTUM_DEVASTATOR') {
      [-0.14, 0, 0.14].forEach((angle) => {
        const dirRot = this.rotateHorizDir(aim.dx, aim.dz, angle);
        spawnBullet(dirRot.x * w.bulletSpeed, aim.dy * w.bulletSpeed, dirRot.z * w.bulletSpeed, {
          life: 1.8,
          dmg: damage,
          penetrating: true,
          explosive: true,
          forwardOffset: 0.5,
        });
      });
    } else {
      // ANTIMATTER: Massive Singularity Core
      spawnBullet(aim.dx * w.bulletSpeed, aim.dy * w.bulletSpeed, aim.dz * w.bulletSpeed, {
        life: 2.2,
        dmg: damage,
        penetrating: true,
        explosive: true,
        forwardOffset: 0.5,
      });
    }
  }

  public launchBomb() {
    if (this.state !== 'PLAYING') return;
    if (this.player.bombsCount <= 0) {
      this.callbacks.onMessage('¡Sin bombas cuánticas!', 'warn');
      return;
    }
    this.player.bombsCount--;
    soundManager.playClick();

    const mesh = createBombMesh();
    const sx = this.player.x + this.player.facingX * 0.7;
    const sy = this.player.y + (this.player.isCrouching ? 0.85 : 1.25);
    const sz = this.player.z + this.player.facingZ * 0.7;
    mesh.position.set(sx, sy, sz);
    this.scene.add(mesh);

    this.bombs.push({
      x: sx,
      y: sy,
      z: sz,
      vx: this.player.facingX * 11.5,
      vy: 8.5,
      vz: this.player.facingZ * 11.5,
      timer: 1.35,
      mesh,
    });
  }

  private detonateBarrel(barrel: ExplosiveBarrelData) {
    if (barrel.exploded) return;
    barrel.exploded = true;
    if (barrel.mesh) {
      this.scene.remove(barrel.mesh);
    }

    soundManager.playBombExplosion();
    this.cameraShake = 0.45;
    this.spawnSparks(barrel.x, barrel.y + 0.6, barrel.z, 28, 0xf97316);
    this.spawnSparks(barrel.x, barrel.y + 0.6, barrel.z, 16, 0xfacc15);

    const blastRadius = 6.2;
    const barrelDamage = 190 + this.currentSector * 12;

    this.enemies.forEach((enemy) => {
      if (enemy.isDead) return;
      const dist = Math.hypot(enemy.x - barrel.x, enemy.y - barrel.y, enemy.z - barrel.z);
      if (dist < blastRadius) {
        enemy.hp -= barrelDamage;
        this.spawnSparks(enemy.x, enemy.y + 0.9, enemy.z, 12, 0xff3300);
        if (enemy.hp <= 0 && !enemy.isDead) {
          this.destroyEnemy(enemy);
        }
      }
    });

    this.callbacks.onMessage('¡Barril de Plasma detonado!', 'info');
  }

  private explodeBomb(bomb: BombEntity) {
    soundManager.playBombExplosion();
    this.cameraShake = 0.55;
    this.hitstopTimer = 0.06;

    this.spawnSparks(bomb.x, bomb.y, bomb.z, 36, 0xff3300);
    this.spawnSparks(bomb.x, bomb.y, bomb.z, 20, 0x00f0ff);

    // Shockwave ring
    const ringGeo = new THREE.RingGeometry(0.2, 0.6, 24);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x00ffff,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.9,
    });
    const ringMesh = new THREE.Mesh(ringGeo, ringMat);
    ringMesh.rotation.x = -Math.PI / 2;
    ringMesh.position.set(bomb.x, bomb.y + 0.15, bomb.z);
    this.scene.add(ringMesh);

    let ringLife = 0.35;
    const expandRing = () => {
      if (!this.isRunning) {
        this.scene.remove(ringMesh);
        ringGeo.dispose();
        ringMat.dispose();
        return;
      }
      ringLife -= 0.03;
      ringMesh.scale.addScalar(0.45);
      ringMat.opacity = Math.max(0, ringLife * 2.5);
      if (ringLife > 0) {
        requestAnimationFrame(expandRing);
      } else {
        this.scene.remove(ringMesh);
        ringGeo.dispose();
        ringMat.dispose();
      }
    };
    expandRing();

    const blastRadius = 8.5;
    const bombDamage = 280 * this.activeSuit.damageMultiplier;

    this.enemies.forEach((enemy) => {
      if (enemy.isDead) return;
      const dist = Math.hypot(enemy.x - bomb.x, enemy.y - bomb.y, enemy.z - bomb.z);
      if (dist < blastRadius) {
        enemy.hp -= bombDamage;
        this.spawnSparks(enemy.x, enemy.y + 0.8, enemy.z, 12, 0xff0055);
        if (enemy.hp <= 0 && !enemy.isDead) {
          this.destroyEnemy(enemy);
        }
      }
    });

    this.barrels.forEach((barrel) => {
      if (!barrel.exploded && Math.hypot(barrel.x - bomb.x, barrel.y - bomb.y, barrel.z - bomb.z) < blastRadius) {
        this.detonateBarrel(barrel);
      }
    });

    this.scene.remove(bomb.mesh);
  }

  private destroyEnemy(enemy: EnemyData) {
    enemy.isDead = true;
    soundManager.playEnemyDestroyed();
    this.player.score += enemy.points;

    // Drop Nano-Créditos with suit multiplier
    const bonusSuit = this.activeSuit.coinBonusMultiplier || 1.0;
    let baseDrop = Math.floor(Math.random() * 15 + 15 + this.currentSector * 1.5);
    if (enemy.type === 'BOSS') {
      baseDrop = 250 + this.currentSector * 22;
    } else if (enemy.type === 'MINIBOSS') {
      baseDrop = 160 + this.currentSector * 14;
    }
    const earned = Math.round(baseDrop * bonusSuit);
    this.player.coins += earned;

    this.spawnSparks(enemy.x, enemy.y + 0.8, enemy.z, enemy.type === 'BOSS' ? 32 : enemy.type === 'MINIBOSS' ? 26 : 18, 0x00f0ff);
    this.scene.remove(enemy.meshGroup);

    // 28% chance for defeated enemy to drop an Energy Shield Cell at enemy 3D spot
    if (Math.random() < 0.28) {
      const dropMesh = createShieldPackMesh();
      dropMesh.position.set(enemy.x, enemy.y + 0.55, enemy.z);
      this.scene.add(dropMesh);
      this.shieldPacks.push({
        id: Date.now() + Math.random(),
        x: enemy.x,
        y: enemy.y + 0.55,
        z: enemy.z,
        shieldAmount: 25,
        mesh: dropMesh,
        collected: false,
      });
    }

    if (enemy.type === 'BOSS') {
      if (this.currentSector === 40) {
        this.callbacks.onMessage('¡CRONOS TITAN PM ABSOLUTO DESTRUIDO! ¡40 SECTORES CONQUISTADOS!', 'success');
        soundManager.playVictory();
        this.setState('VICTORY');
      } else {
        this.callbacks.onMessage(`¡${enemy.name || 'Jefe'} Eliminado! Avanza a la Terminal de Escape.`, 'success');
        soundManager.playVictory();
      }
    } else if (enemy.type === 'MINIBOSS') {
      this.callbacks.onMessage(`¡${enemy.name || 'Mini-Jefe'} Neutralizado! Terminal de escape desbloqueada.`, 'success');
      soundManager.playVictory();
    }
  }

  private spawnSparks(x: number, y: number, z: number, count = 10, color = 0x00f0ff) {
    const geo = new THREE.SphereGeometry(0.08, 4, 4);
    const mat = new THREE.MeshBasicMaterial({ color });

    for (let i = 0; i < count; i++) {
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(x, y, z);
      this.scene.add(mesh);

      const angle = Math.random() * Math.PI * 2;
      const speed = Math.random() * 8 + 3;
      this.particles.push({
        mesh,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed + 2,
        vz: (Math.random() - 0.5) * 4,
        life: 0.45,
        maxLife: 0.45,
      });
    }
  }

  // --- Procedural Character Rig Animation (Walk / Idle / Crouch / Jump / Recoil / Interact) ---
  private animateCharacterRig(
    rig: CharacterRig | undefined,
    opts: {
      speedRatio: number;
      grounded: boolean;
      isCrouching?: boolean;
      crouchBlend?: number;
      walkPhase: number;
      walkBlend: number;
      time: number;
      interactT: number;
      interactMax: number;
      recoilT: number;
      isHero: boolean;
      role?: string;
    },
    dt: number
  ) {
    if (!rig) return;

    const wb = opts.walkBlend;
    const ph = opts.walkPhase;
    const cb = opts.crouchBlend ?? (opts.isCrouching ? 1 : 0);
    const idleBreath = Math.sin(opts.time * 2.5);
    const interP = opts.interactT > 0 ? Math.sin((opts.interactT / opts.interactMax) * Math.PI) : 0;
    const recoilP = opts.recoilT > 0 ? opts.recoilT / 0.14 : 0;

    // 1. Legs & Knees (Standing walk, Airborne, or Crouched / Crouch-walk)
    if (!opts.grounded) {
      const airL = -0.34 - cb * 0.36;
      const airLKnee = 0.58 + cb * 0.65;
      const airR = 0.22 - cb * 0.45;
      const airRKnee = 0.44 + cb * 0.68;
      rig.leftLeg.rotation.x = THREE.MathUtils.damp(rig.leftLeg.rotation.x, airL, 12, dt);
      rig.leftLowerLeg.rotation.x = THREE.MathUtils.damp(rig.leftLowerLeg.rotation.x, airLKnee, 12, dt);
      rig.rightLeg.rotation.x = THREE.MathUtils.damp(rig.rightLeg.rotation.x, airR, 12, dt);
      rig.rightLowerLeg.rotation.x = THREE.MathUtils.damp(rig.rightLowerLeg.rotation.x, airRKnee, 12, dt);
    } else {
      const walkSwing = 0.72 * (1 - cb * 0.38);
      const lSwing = Math.sin(ph) * walkSwing * wb - cb * 0.84;
      const rSwing = Math.sin(ph + Math.PI) * walkSwing * wb - cb * 0.68;
      const lKnee = Math.max(0, -Math.cos(ph) * 0.92 + 0.1) * wb * (1 - cb * 0.45) + cb * 1.44;
      const rKnee = Math.max(0, -Math.cos(ph + Math.PI) * 0.92 + 0.1) * wb * (1 - cb * 0.45) + cb * 1.28;

      rig.leftLeg.rotation.x = THREE.MathUtils.damp(rig.leftLeg.rotation.x, lSwing, 16, dt);
      rig.rightLeg.rotation.x = THREE.MathUtils.damp(rig.rightLeg.rotation.x, rSwing, 16, dt);
      rig.leftLowerLeg.rotation.x = THREE.MathUtils.damp(rig.leftLowerLeg.rotation.x, lKnee, 16, dt);
      rig.rightLowerLeg.rotation.x = THREE.MathUtils.damp(rig.rightLowerLeg.rotation.x, rKnee, 16, dt);
    }

    // 2. Hips & Torso (Double-frequency stride bob + Crouch drop + counter-twist + sprint lean)
    const strideBob = opts.grounded ? Math.abs(Math.sin(ph)) * 0.055 * wb * (1 - cb * 0.4) : 0;
    const baseHipsY = THREE.MathUtils.lerp(0.96, 0.56, cb);
    const targetHipsY = baseHipsY + strideBob + idleBreath * 0.014 * (1 - wb);
    rig.hips.position.y = THREE.MathUtils.damp(rig.hips.position.y, targetHipsY, 16, dt);
    rig.hips.rotation.z = THREE.MathUtils.damp(rig.hips.rotation.z, Math.sin(ph) * 0.045 * wb, 14, dt);

    const targetTorsoLean = 0.13 * wb + 0.24 * cb + 0.12 * interP + idleBreath * 0.015;
    const targetTorsoTwist = -Math.sin(ph) * 0.11 * wb;
    rig.torso.rotation.x = THREE.MathUtils.damp(rig.torso.rotation.x, targetTorsoLean, 12, dt);
    rig.torso.rotation.y = THREE.MathUtils.damp(rig.torso.rotation.y, targetTorsoTwist, 12, dt);

    // 3. Head (Stabilization + level gaze when crouched + friendly interaction nod)
    const interactNod = interP > 0 ? Math.sin((1 - opts.interactT / opts.interactMax) * Math.PI * 2) * 0.16 : 0;
    const headPitch = -0.05 * wb - 0.21 * cb + interactNod + idleBreath * 0.025;
    const headYaw = !opts.isHero ? Math.sin(opts.time * 0.9) * 0.12 * (1 - interP) : 0;
    rig.head.rotation.x = THREE.MathUtils.damp(rig.head.rotation.x, headPitch, 10, dt);
    rig.head.rotation.y = THREE.MathUtils.damp(rig.head.rotation.y, headYaw, 8, dt);

    // 4. Arms & Forearms
    if (opts.isHero) {
      const airOffset = opts.grounded ? 0 : -0.35;
      const walkArmL = -0.15 + Math.sin(ph + Math.PI) * 0.58 * wb + airOffset - cb * 0.16;
      const walkForeL = -0.45 - Math.max(0, Math.sin(ph + Math.PI)) * 0.38 * wb - cb * 0.22;
      const interactArmL = -1.28;
      const interactArmLZ = -0.22;
      const interactForeL = -0.82;

      rig.leftArm.rotation.x = THREE.MathUtils.damp(
        rig.leftArm.rotation.x,
        THREE.MathUtils.lerp(walkArmL, interactArmL, interP),
        14,
        dt
      );
      rig.leftArm.rotation.z = THREE.MathUtils.damp(
        rig.leftArm.rotation.z,
        THREE.MathUtils.lerp(0, interactArmLZ, interP),
        14,
        dt
      );
      rig.leftForearm.rotation.x = THREE.MathUtils.damp(
        rig.leftForearm.rotation.x,
        THREE.MathUtils.lerp(walkForeL, interactForeL, interP),
        14,
        dt
      );

      // Right arm: holds rifle with walking cadence + compact crouch brace + recoil kickback
      const walkArmR = -0.35 + Math.sin(ph) * 0.2 * wb - recoilP * 0.28 + airOffset * 0.4 + cb * 0.14;
      const walkForeR = -0.95 + recoilP * 0.22 - cb * 0.12;
      rig.rightArm.rotation.x = THREE.MathUtils.damp(rig.rightArm.rotation.x, walkArmR, 20, dt);
      rig.rightForearm.rotation.x = THREE.MathUtils.damp(rig.rightForearm.rotation.x, walkForeR, 20, dt);

      if (rig.gunGroup) {
        rig.gunGroup.position.z = THREE.MathUtils.damp(rig.gunGroup.position.z, 0.08 - recoilP * 0.085, 22, dt);
      }
    } else {
      // Hub NPCs: role-specific idle breathing & expressive interaction gesture
      const role = opts.role || 'ARMORER';
      if (role === 'COMMANDER') {
        const targetRArm = THREE.MathUtils.lerp(0.08 + idleBreath * 0.03, -1.62, interP);
        const targetRFore = THREE.MathUtils.lerp(-0.25, -1.18, interP);
        const targetLArm = THREE.MathUtils.lerp(-0.35, -0.58, interP);
        const targetLFore = THREE.MathUtils.lerp(-0.75, -0.95, interP);

        rig.rightArm.rotation.x = THREE.MathUtils.damp(rig.rightArm.rotation.x, targetRArm, 11, dt);
        rig.rightForearm.rotation.x = THREE.MathUtils.damp(rig.rightForearm.rotation.x, targetRFore, 11, dt);
        rig.leftArm.rotation.x = THREE.MathUtils.damp(rig.leftArm.rotation.x, targetLArm, 11, dt);
        rig.leftForearm.rotation.x = THREE.MathUtils.damp(rig.leftForearm.rotation.x, targetLFore, 11, dt);
      } else if (role === 'ARMORER') {
        const wave = Math.sin(opts.time * 12) * 0.24 * interP;
        rig.rightArm.rotation.x = THREE.MathUtils.damp(
          rig.rightArm.rotation.x,
          THREE.MathUtils.lerp(-0.22 + idleBreath * 0.04, -1.25 + wave, interP),
          11,
          dt
        );
        rig.rightForearm.rotation.x = THREE.MathUtils.damp(
          rig.rightForearm.rotation.x,
          THREE.MathUtils.lerp(-0.65, -0.85, interP),
          11,
          dt
        );
        rig.leftArm.rotation.x = THREE.MathUtils.damp(
          rig.leftArm.rotation.x,
          THREE.MathUtils.lerp(-0.1, -0.65, interP),
          11,
          dt
        );
      } else {
        const sweep = Math.sin(opts.time * 7) * 0.28 * interP;
        rig.rightArm.rotation.x = THREE.MathUtils.damp(
          rig.rightArm.rotation.x,
          THREE.MathUtils.lerp(-0.28 + idleBreath * 0.03, -1.12, interP),
          11,
          dt
        );
        rig.rightArm.rotation.y = THREE.MathUtils.damp(rig.rightArm.rotation.y, sweep, 12, dt);
        rig.rightForearm.rotation.x = THREE.MathUtils.damp(
          rig.rightForearm.rotation.x,
          THREE.MathUtils.lerp(-0.6, -0.45, interP),
          11,
          dt
        );
        rig.leftArm.rotation.x = THREE.MathUtils.damp(
          rig.leftArm.rotation.x,
          THREE.MathUtils.lerp(-0.12, -0.7, interP),
          11,
          dt
        );
      }

      if (rig.beacon) {
        rig.beacon.rotation.y += dt * (2.2 + interP * 5.0);
        rig.beacon.position.y = 2.85 + Math.sin(opts.time * 3.0) * 0.09 + interP * 0.14;
      }
    }
  }

  // --- Main Simulation Update ---
  private update(dt: number) {
    const t = this.clock.getElapsedTime();
    if (this.heroInteractTimer > 0) {
      this.heroInteractTimer = Math.max(0, this.heroInteractTimer - dt);
    }
    if (this.heroRecoilTimer > 0) {
      this.heroRecoilTimer = Math.max(0, this.heroRecoilTimer - dt);
    }
    if (this.jumpPadCooldown > 0) {
      this.jumpPadCooldown = Math.max(0, this.jumpPadCooldown - dt);
    }

    if (this.state === 'HUB_MAP') {
      let moveX = 0;
      let moveZ = 0;
      this.player.isCrouching = !this.isHubDialogOpen && !this.isControlsModalOpen && this.isActionDown('crouch');

      if (!this.isHubDialogOpen && !this.isControlsModalOpen) {
        if (this.isActionDown('moveLeft')) moveX -= 1;
        if (this.isActionDown('moveRight')) moveX += 1;
        if (this.isActionDown('moveForward')) moveZ -= 1;
        if (this.isActionDown('moveBackward')) moveZ += 1;

        const hubSpeed = Math.max(8.0, this.player.speed * 1.12) * (this.player.isCrouching ? 0.58 : 1.0);
        if (moveX !== 0 || moveZ !== 0) {
          const len = Math.hypot(moveX, moveZ);
          const nx = moveX / len;
          const nz = moveZ / len;
          this.player.vx = nx * hubSpeed;
          this.player.vz = nz * hubSpeed;
          this.player.x += nx * hubSpeed * dt;
          this.player.z += nz * hubSpeed * dt;
          this.player.facingX = nx;
          this.player.facingZ = nz;

          if (this.playerMesh) {
            const targetRotY = Math.atan2(nx, nz);
            let diff = targetRotY - this.playerMesh.rotation.y;
            while (diff > Math.PI) diff -= Math.PI * 2;
            while (diff < -Math.PI) diff += Math.PI * 2;
            this.playerMesh.rotation.y += diff * Math.min(1, dt * 12);
          }
        } else {
          this.player.vx = 0;
          this.player.vz = 0;
        }

        if (this.isActionJustPressed('jump') && this.player.grounded) {
          this.player.vy = Math.max(9.6, this.player.jumpPower * 0.85);
          this.player.grounded = false;
          soundManager.playJump(false);
          this.playerScaleTarget.set(0.86, 1.2, 0.86);
        }

        this.player.vy -= 26.0 * dt;
        this.player.y += this.player.vy * dt;
        if (this.player.y <= 0.03) {
          this.player.y = 0.03;
          this.player.vy = 0;
          this.player.grounded = true;
        }

        const distFromCenter = Math.hypot(this.player.x, this.player.z);
        if (distFromCenter > 33.2) {
          const clampScale = 33.2 / distFromCenter;
          this.player.x *= clampScale;
          this.player.z *= clampScale;
        }
      }

      let closestTarget: HubNearbyTarget | null = null;
      let closestDist = Infinity;

      if (this.hubData) {
        // Collisions against decorative plaza obstacles (fountain, trees, hoop poles)
        for (const col of this.hubData.colliders) {
          const dx = this.player.x - col.x;
          const dz = this.player.z - col.z;
          const d = Math.hypot(dx, dz);
          if (d < col.radius + 0.42 && d > 0.001) {
            const push = (col.radius + 0.42) / d;
            this.player.x = col.x + dx * push;
            this.player.z = col.z + dz * push;
          }
        }

        for (const st of this.hubData.stations) {
          const dx = this.player.x - st.x;
          const dz = this.player.z - st.z;
          const d = Math.hypot(dx, dz);

          if (d < st.collisionRadius && d > 0.001) {
            const push = st.collisionRadius / d;
            this.player.x = st.x + dx * push;
            this.player.z = st.z + dz * push;
          }

          if (st.npcGroup) {
            if (d < 8.5) {
              const npcWorldX = st.x + st.npcGroup.position.x;
              const npcWorldZ = st.z + st.npcGroup.position.z;
              const lookAngle = Math.atan2(this.player.x - npcWorldX, this.player.z - npcWorldZ);
              let diff = lookAngle - st.npcGroup.rotation.y;
              while (diff > Math.PI) diff -= Math.PI * 2;
              while (diff < -Math.PI) diff += Math.PI * 2;
              st.npcGroup.rotation.y += diff * Math.min(1, dt * 6);
            }

            if ((st.npcGroup.userData.interactAnimTimer || 0) > 0) {
              st.npcGroup.userData.interactAnimTimer = Math.max(0, st.npcGroup.userData.interactAnimTimer - dt);
            }
            this.animateCharacterRig(
              st.npcGroup.userData.rig as CharacterRig | undefined,
              {
                speedRatio: 0,
                grounded: true,
                isCrouching: false,
                crouchBlend: 0,
                walkPhase: 0,
                walkBlend: 0,
                time: t + st.x * 0.2,
                interactT: st.npcGroup.userData.interactAnimTimer || 0,
                interactMax: 1.05,
                recoilT: 0,
                isHero: false,
                role: st.npcGroup.userData.npcRole,
              },
              dt
            );
          }

          if (d <= st.interactRadius && d < closestDist) {
            closestDist = d;
            closestTarget = {
              id: st.id,
              title: st.title,
              actionLabel: st.actionLabel,
              subtitle: st.subtitle,
            };
          }
        }

        // Orbiting courier drones & plaza props
        for (const sp of this.hubData.animatedSpinners) {
          sp.rotation.y += dt * 1.4;
          sp.rotation.z += dt * 0.65;
        }
        for (const fl of this.hubData.animatedFloaters) {
          fl.obj.position.y = fl.baseY + Math.sin(t * fl.speed) * fl.amp;
        }
        for (const od of this.hubData.orbitDrones) {
          const ang = t * od.speed + od.phase;
          od.obj.position.set(
            Math.cos(ang) * od.radius,
            od.height + Math.sin(t * 2.1 + od.phase) * 0.45,
            Math.sin(ang) * od.radius
          );
          od.obj.rotation.y = -ang;
          this.animateEnemySubParts(od.obj as THREE.Group, t, dt, od.phase);
        }

        // -----------------------------------------------------------------
        // PLAYABLE 3D SOCCER & BASKETBALL COURTS SIMULATION
        // -----------------------------------------------------------------
        const sc = this.hubData.soccerCourt;
        const bc = this.hubData.basketCourt;
        const sb = this.soccerBallState;
        const bb = this.basketBallState;

        const shootPressed = !this.isHubDialogOpen && !this.isControlsModalOpen && this.isActionJustPressed('shoot');
        const rotY = this.playerMesh ? this.playerMesh.rotation.y : 0;
        const aimX = Math.sin(rotY);
        const aimZ = Math.cos(rotY);

        const distSoccer = Math.hypot(this.player.x - sb.x, this.player.z - sb.z);
        const distBasket = Math.hypot(this.player.x - bb.x, this.player.z - bb.z);
        const nearbyBall: 'SOCCER' | 'BASKET' | null =
          distSoccer < 2.25 && distSoccer <= distBasket
            ? 'SOCCER'
            : distBasket < 2.25
            ? 'BASKET'
            : null;

        // --- Soccer Dribble & Power Kick ---
        if (distSoccer < 1.12 && sb.y < 1.25 && distSoccer > 0.001) {
          const pushDx = (sb.x - this.player.x) / distSoccer;
          const pushDz = (sb.z - this.player.z) / distSoccer;
          const pSpeed = Math.hypot(this.player.vx, this.player.vz);
          sb.x = this.player.x + pushDx * 1.14;
          sb.z = this.player.z + pushDz * 1.14;
          sb.vx = pushDx * Math.max(4.5, pSpeed * 1.28);
          sb.vz = pushDz * Math.max(4.5, pSpeed * 1.28);
          sb.vy = Math.max(sb.vy, 1.35);
        }
        if (nearbyBall === 'SOCCER' && shootPressed) {
          const kickPower = 15.8 * this.activeShoe.kickMultiplier;
          sb.vx = aimX * kickPower;
          sb.vz = aimZ * kickPower;
          sb.vy = 4.6 + Math.min(2.2, this.activeShoe.kickMultiplier * 1.1);
          this.triggerHeroInteractAnim();
          soundManager.playJump(false);
          this.spawnSparks(sb.x, sb.y, sb.z, 8, 0x10b981);
        }

        sb.vy -= 22.0 * dt;
        sb.x += sb.vx * dt;
        sb.y += sb.vy * dt;
        sb.z += sb.vz * dt;
        if (sb.y <= 0.38) {
          sb.y = 0.38;
          if (sb.vy < -1.8) {
            sb.vy = -sb.vy * 0.56;
          } else {
            sb.vy = 0;
          }
          const drag = Math.pow(0.28, dt);
          sb.vx *= drag;
          sb.vz *= drag;
        } else {
          sb.vx *= Math.pow(0.84, dt);
          sb.vz *= Math.pow(0.84, dt);
        }

        // Soccer Pitch Sidewalls & Goal Detection
        const sRelX = sb.x - sc.cx;
        const sRelZ = sb.z - sc.cz;
        if (sRelZ > sc.halfD - 0.38) {
          sb.z = sc.cz + sc.halfD - 0.38;
          sb.vz = -Math.abs(sb.vz) * 0.72;
        } else if (sRelZ < -sc.halfD + 0.38) {
          sb.z = sc.cz - sc.halfD + 0.38;
          sb.vz = Math.abs(sb.vz) * 0.72;
        }

        const inGoalMouthZ = Math.abs(sRelZ) < sc.goalHalfW - 0.2 && sb.y < sc.goalHeight;
        if (Math.abs(sRelX) > sc.halfW - 0.38) {
          if (inGoalMouthZ) {
            if (sb.resetTimer <= 0) {
              this.soccerGoals += 1;
              this.player.coins += 10;
              this.player.score += 150;
              sb.resetTimer = 1.45;
              soundManager.playVictory();
              this.spawnSparks(sb.x, sb.y + 0.35, sb.z, 20, 0x34d399);
              this.callbacks.onMessage(`¡GOLAZO! +10 Nano-Créditos (Total Goles: ${this.soccerGoals})`, 'success');
              this.emitStatsSnapshot();
            }
            // Keep inside net pocket
            if (Math.abs(sRelX) > sc.halfW + 1.05) {
              sb.x = sc.cx + Math.sign(sRelX) * (sc.halfW + 1.05);
              sb.vx *= -0.3;
            }
          } else {
            sb.x = sc.cx + Math.sign(sRelX) * (sc.halfW - 0.38);
            sb.vx = -sb.vx * 0.72;
          }
        }

        if (sb.resetTimer > 0) {
          sb.resetTimer -= dt;
          if (sb.resetTimer <= 0) {
            sb.x = sc.cx;
            sb.y = 0.38;
            sb.z = sc.cz;
            sb.vx = 0;
            sb.vy = 0;
            sb.vz = 0;
            this.spawnSparks(sb.x, 0.5, sb.z, 10, 0x00f0ff);
          }
        }

        this.hubData.soccerBall.position.set(sb.x, sb.y, sb.z);
        const sSphere = this.hubData.soccerBall.userData.sphere as THREE.Object3D | undefined;
        if (sSphere) {
          sSphere.rotation.z -= (sb.vx * dt) / 0.38;
          sSphere.rotation.x += (sb.vz * dt) / 0.38;
        }

        // --- Basketball Dribble & Parabolic Jump-Shot ---
        if (bb.scoredCooldown > 0) bb.scoredCooldown = Math.max(0, bb.scoredCooldown - dt);
        bb.prevY = bb.y;

        if (distBasket < 1.05 && bb.y < 1.35 && distBasket > 0.001) {
          const pushDx = (bb.x - this.player.x) / distBasket;
          const pushDz = (bb.z - this.player.z) / distBasket;
          const pSpeed = Math.hypot(this.player.vx, this.player.vz);
          bb.x = this.player.x + pushDx * 1.08;
          bb.z = this.player.z + pushDz * 1.08;
          bb.vx = pushDx * Math.max(3.6, pSpeed * 1.15);
          bb.vz = pushDz * Math.max(3.6, pSpeed * 1.15);
          if (bb.y <= 0.42 && pSpeed > 0.5) {
            bb.vy = 5.4;
          }
        }

        if (nearbyBall === 'BASKET' && shootPressed) {
          const targetHoopX = aimX >= 0 ? bc.hoopEastX : bc.hoopWestX;
          const dxH = targetHoopX - bb.x;
          const dzH = bc.hoopZ - bb.z;
          const horizDist = Math.hypot(dxH, dzH);
          const g = 21.0;
          const flightT = THREE.MathUtils.clamp(0.54 + horizDist * 0.048, 0.52, 1.02);
          const dyH = bc.hoopY + 0.22 - bb.y;
          const aimBlend = Math.min(0.28, 0.16 / this.activeShoe.kickMultiplier);
          bb.vx = dxH / flightT + aimX * aimBlend;
          bb.vz = dzH / flightT + aimZ * aimBlend;
          bb.vy = (dyH + 0.5 * g * flightT * flightT) / flightT;
          this.triggerHeroInteractAnim();
          soundManager.playJump(true);
          this.spawnSparks(bb.x, bb.y + 0.2, bb.z, 8, 0xf97316);
        }

        bb.vy -= 21.0 * dt;
        bb.x += bb.vx * dt;
        bb.y += bb.vy * dt;
        bb.z += bb.vz * dt;

        if (bb.y <= 0.34) {
          bb.y = 0.34;
          if (bb.vy < -1.6) {
            bb.vy = -bb.vy * 0.72;
          } else {
            bb.vy = 0;
          }
          const bDrag = Math.pow(0.32, dt);
          bb.vx *= bDrag;
          bb.vz *= bDrag;
        }

        // Backboards, Rims & Swish Detection
        [bc.hoopWestX, bc.hoopEastX].forEach((hx, idx) => {
          const side = idx === 0 ? -1 : 1;
          const boardX = bc.cx + side * 7.12;
          if (Math.abs(bb.x - boardX) < 0.38 && bb.y > 2.9 && bb.y < 4.2 && Math.abs(bb.z - bc.hoopZ) < 0.95) {
            bb.x = boardX - side * 0.4;
            bb.vx = -bb.vx * 0.65;
          }

          const rimDist = Math.hypot(bb.x - hx, bb.z - bc.hoopZ);
          if (Math.abs(bb.y - bc.hoopY) < 0.28 && rimDist > bc.rimRadius - 0.14 && rimDist < bc.rimRadius + 0.24) {
            const nxR = (bb.x - hx) / (rimDist || 1);
            const nzR = (bb.z - bc.hoopZ) / (rimDist || 1);
            bb.vx = -bb.vx * 0.5 + nxR * 2.4;
            bb.vz = -bb.vz * 0.5 + nzR * 2.4;
            bb.vy = Math.abs(bb.vy) * 0.45;
          }

          if (bb.scoredCooldown <= 0 && bb.prevY >= bc.hoopY && bb.y < bc.hoopY && bb.vy < 0 && rimDist < bc.rimRadius + 0.08) {
            const shotDist = Math.hypot(this.player.x - hx, this.player.z - bc.hoopZ);
            const pts = shotDist > 5.4 ? 3 : 2;
            const reward = pts === 3 ? 15 : 10;
            this.basketPoints += pts;
            this.player.coins += reward;
            this.player.score += pts * 60;
            bb.scoredCooldown = 1.2;
            soundManager.playCoin(4);
            this.spawnSparks(hx, bc.hoopY, bc.hoopZ, 22, 0xfbbf24);
            this.callbacks.onMessage(`¡CANASTA +${pts} PTS! +${reward} Nano-Créditos (Total: ${this.basketPoints})`, 'success');
            this.emitStatsSnapshot();
          }
        });

        // Basketball Court Perimeter Containment
        const bRelX = bb.x - bc.cx;
        const bRelZ = bb.z - bc.cz;
        if (Math.abs(bRelX) > bc.halfW - 0.34) {
          bb.x = bc.cx + Math.sign(bRelX) * (bc.halfW - 0.34);
          bb.vx = -bb.vx * 0.68;
        }
        if (Math.abs(bRelZ) > bc.halfD - 0.34) {
          bb.z = bc.cz + Math.sign(bRelZ) * (bc.halfD - 0.34);
          bb.vz = -bb.vz * 0.68;
        }

        this.hubData.basketball.position.set(bb.x, bb.y, bb.z);
        const bSphere = this.hubData.basketball.userData.sphere as THREE.Object3D | undefined;
        if (bSphere) {
          bSphere.rotation.z -= (bb.vx * dt) / 0.34;
          bSphere.rotation.x += (bb.vz * dt) / 0.34;
        }

        if (nearbyBall !== this.lastNearbyBall || shootPressed) {
          this.lastNearbyBall = nearbyBall;
          this.callbacks.onHubSportsUpdate?.({
            soccerGoals: this.soccerGoals,
            basketPoints: this.basketPoints,
            nearbyBall,
          });
        }

        // Update particles spawned in Hub (ball kicks, goals, swishes!)
        for (let i = this.particles.length - 1; i >= 0; i--) {
          const pt = this.particles[i];
          pt.life -= dt;
          pt.mesh.position.x += pt.vx * dt;
          pt.mesh.position.y += pt.vy * dt;
          pt.mesh.position.z += pt.vz * dt;
          const scPt = Math.max(0.01, (pt.life / pt.maxLife) * 0.12);
          pt.mesh.scale.set(scPt, scPt, scPt);
          if (pt.life <= 0) {
            this.scene.remove(pt.mesh);
            this.particles.splice(i, 1);
          }
        }
      }

      const nextId = closestTarget?.id || null;
      if (nextId !== this.lastNearbyId) {
        this.lastNearbyId = nextId;
        this.callbacks.onHubTargetChange?.(closestTarget);
      }

      this.heroCrouchBlend = THREE.MathUtils.damp(this.heroCrouchBlend, this.player.isCrouching ? 1 : 0, 14, dt);

      if (this.playerMesh) {
        const isMoving = Math.abs(moveX) + Math.abs(moveZ) > 0;
        const speedMag = isMoving ? Math.max(8.0, this.player.speed * 1.12) : 0;
        this.heroWalkBlend = THREE.MathUtils.damp(this.heroWalkBlend, isMoving && this.player.grounded ? 1 : 0, 12, dt);
        if (isMoving && this.player.grounded) {
          this.heroWalkPhase += dt * (6.2 + speedMag * (this.player.isCrouching ? 0.55 : 0.85));
        }

        this.playerMesh.visible = true;
        this.playerMesh.position.set(this.player.x, this.player.y, this.player.z);
        this.playerScaleTarget.lerp(_tempVec3One, dt * 8);
        this.playerMesh.scale.copy(this.playerScaleTarget);

        this.animateCharacterRig(
          this.playerMesh.userData.rig as CharacterRig | undefined,
          {
            speedRatio: isMoving ? 1 : 0,
            grounded: this.player.grounded,
            isCrouching: this.player.isCrouching,
            crouchBlend: this.heroCrouchBlend,
            walkPhase: this.heroWalkPhase,
            walkBlend: this.heroWalkBlend,
            time: t,
            interactT: this.heroInteractTimer,
            interactMax: 0.72,
            recoilT: this.heroRecoilTimer,
            isHero: true,
          },
          dt
        );
      }

      const camTargetX = this.player.x * 0.84;
      const camTargetY = 9.2;
      const camTargetZ = this.player.z + 13.8;
      this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, camTargetX, 4.5, dt);
      this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, camTargetY, 4.5, dt);
      this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, camTargetZ, 4.5, dt);
      this.camera.lookAt(this.player.x * 0.92, 1.35, this.player.z - 2.4);

      this.justPressedKeys = {};
      this.justPressedVirtualActions = {};
      return;
    }

    if (this.state !== 'PLAYING') {
      if (this.state === 'TITLE' || (this.state === 'SHOP' && this.preShopState === 'TITLE')) {
        if (this.titleLobbyData) {
          for (const rot of this.titleLobbyData.rotators) {
            rot.obj.rotation[rot.axis] += rot.speed * dt;
          }
        }
        const px = this.titleLobbyData?.pedestalX ?? 2.8;
        const py = this.titleLobbyData?.pedestalY ?? 0.56;
        const pz = this.titleLobbyData?.pedestalZ ?? 0;

        if (this.titleShowcaseKey === 'HERO' && this.playerMesh) {
          this.playerMesh.visible = true;
          this.playerMesh.position.set(px, py, pz);
          this.playerMesh.rotation.y = -0.35 + Math.sin(t * 0.55) * 0.42;
        } else if (this.titleShowcaseMesh) {
          this.titleShowcaseMesh.rotation.y += dt * 0.68;
          this.animateEnemySubParts(this.titleShowcaseMesh, t, dt, 1);
        }

        const camGoalX = 0.35 + Math.sin(t * 0.25) * 0.45;
        const camGoalY = this.titleShowcaseKey.startsWith('BOSS') || this.titleShowcaseKey.startsWith('MINIBOSS') ? 3.4 : 2.65;
        const camGoalZ = this.titleShowcaseKey.startsWith('BOSS') || this.titleShowcaseKey.startsWith('MINIBOSS') ? 10.6 : 9.2;
        this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, camGoalX, 4.0, dt);
        this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, camGoalY, 4.0, dt);
        this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, camGoalZ, 4.0, dt);
        this.camera.lookAt(1.35, py + 1.45, pz);
      }
      if (this.skylineMesh) {
        this.skylineMesh.position.x = Math.sin(t * 0.2) * 1.5;
      }
      if (this.playerMesh && this.playerMesh.visible) {
        this.heroWalkBlend = THREE.MathUtils.damp(this.heroWalkBlend, 0, 8, dt);
        this.heroCrouchBlend = THREE.MathUtils.damp(this.heroCrouchBlend, 0, 10, dt);
        this.animateCharacterRig(
          this.playerMesh.userData.rig as CharacterRig | undefined,
          {
            speedRatio: 0,
            grounded: true,
            isCrouching: false,
            crouchBlend: this.heroCrouchBlend,
            walkPhase: this.heroWalkPhase,
            walkBlend: this.heroWalkBlend,
            time: t,
            interactT: this.heroInteractTimer,
            interactMax: 0.72,
            recoilT: 0,
            isHero: true,
          },
          dt
        );
      }
      return;
    }

    if (this.hitstopTimer > 0) {
      this.hitstopTimer -= dt;
      return;
    }

    // 0. Update Coin Combo Timer & Passive Suit Perks
    if (this.player.comboTimer > 0) {
      this.player.comboTimer -= dt;
      if (this.player.comboTimer <= 0) {
        this.player.coinCombo = 1;
      }
    }

    if (this.activeSuit.hpRegenRate && this.player.hp < this.player.maxHp) {
      this.player.hp = Math.min(this.player.maxHp, this.player.hp + this.activeSuit.hpRegenRate * dt);
    }

    if (
      ['software', 'ciberseguridad', 'ia', 'fusion_orbital', 'pm', 'singularidad_apex'].includes(this.activeSuit.id) &&
      this.player.shield < this.player.maxShield
    ) {
      this.player.shield = Math.min(this.player.maxShield, this.player.shield + 6.5 * dt);
    }

    // 1. Moving 3D Platforms (X, Y, Z) & Player Carry
    this.platforms.forEach((p) => {
      if (p.data.isMoving) {
        let deltaX = 0;
        let deltaY = 0;
        let deltaZ = 0;

        if (p.data.moveRangeX && p.data.baseX !== undefined) {
          const newX = p.data.baseX + Math.sin(t * (p.data.moveSpeed || 1)) * p.data.moveRangeX;
          deltaX = newX - p.mesh.position.x;
          p.mesh.position.x = newX;
          p.data.x = newX;
        }
        if (p.data.moveRangeY && p.data.baseY !== undefined) {
          const newY = p.data.baseY + Math.sin(t * (p.data.moveSpeed || 1)) * p.data.moveRangeY;
          deltaY = newY - p.mesh.position.y;
          p.mesh.position.y = newY;
          p.data.y = newY;
        }
        if (p.data.moveRangeZ && p.data.baseZ !== undefined) {
          const newZ = p.data.baseZ + Math.sin(t * (p.data.moveSpeed || 1)) * p.data.moveRangeZ;
          deltaZ = newZ - p.mesh.position.z;
          p.mesh.position.z = newZ;
          p.data.z = newZ;
        }

        if (
          this.player.grounded &&
          Math.abs(this.player.y - (p.data.y + p.data.h / 2)) < 0.38 &&
          this.player.x >= p.data.x - p.data.w / 2 - 0.35 &&
          this.player.x <= p.data.x + p.data.w / 2 + 0.35 &&
          this.player.z >= p.data.z - p.data.d / 2 - 0.35 &&
          this.player.z <= p.data.z + p.data.d / 2 + 0.35
        ) {
          this.player.x += deltaX;
          this.player.y += deltaY;
          this.player.z += deltaZ;
        }
      }
    });

    // 2. Player 3D Movement, Crouching & Multi-Jump Physics
    let moveX = 0;
    let moveZ = 0;
    if (!this.isControlsModalOpen) {
      if (this.isActionDown('moveLeft')) moveX -= 1;
      if (this.isActionDown('moveRight')) moveX += 1;
      if (this.isActionDown('moveForward')) moveZ -= 1;
      if (this.isActionDown('moveBackward')) moveZ += 1;
    }

    const crouchWanted = !this.isControlsModalOpen && this.isActionDown('crouch');
    this.player.isCrouching = crouchWanted;
    const speedFactor = this.player.isCrouching ? 0.58 : 1.0;

    if (moveX !== 0 || moveZ !== 0) {
      const len = Math.hypot(moveX, moveZ);
      const nx = moveX / len;
      const nz = moveZ / len;
      this.player.vx = nx * this.player.speed * speedFactor;
      this.player.vz = nz * this.player.speed * speedFactor;
      this.player.facingX = nx;
      this.player.facingZ = nz;
      if (Math.abs(nx) > 0.15) {
        this.player.facing = nx > 0 ? 1 : -1;
      }
    } else {
      this.player.vx *= 0.72;
      this.player.vz *= 0.72;
    }

    // Jump / Double / Triple / Quad Jump
    const jumpPressed = !this.isControlsModalOpen && this.isActionJustPressed('jump');
    if (jumpPressed) {
      if (this.player.grounded) {
        this.player.vy = this.player.jumpPower;
        this.player.grounded = false;
        this.player.jumpsRemaining = this.player.maxJumps - 1;
        soundManager.playJump(false);
        this.playerScaleTarget.set(0.85, 1.25, 0.85);
      } else if (this.player.jumpsRemaining > 0) {
        const isBonusJump = this.player.maxJumps >= 3 && this.player.jumpsRemaining <= this.player.maxJumps - 2;
        this.player.vy = this.player.jumpPower * (isBonusJump ? 0.96 : 0.88);
        this.player.jumpsRemaining--;
        soundManager.playJump(true);
        this.spawnSparks(this.player.x, this.player.y + 0.2, this.player.z, isBonusJump ? 16 : 8, isBonusJump ? 0xfbbf24 : 0x00f0ff);
        this.playerScaleTarget.set(0.9, 1.2, 0.9);
      }
    }

    // Continuous 3D Shoot
    if (!this.isControlsModalOpen && this.isActionDown('shoot')) {
      this.fireWeapon();
    }
    if (this.player.shootCooldown > 0) {
      this.player.shootCooldown -= dt;
    }

    // Apply Gravity & 3D Integration
    this.player.vy -= 26.0 * dt;
    this.player.x += this.player.vx * dt;
    this.player.y += this.player.vy * dt;
    this.player.z += this.player.vz * dt;

    // 3D Platform Collisions (X, Y, Z AABB)
    const halfFoot = 0.38;
    let onGround = false;

    for (const p of this.platforms) {
      const top = p.data.y + p.data.h / 2;
      const left = p.data.x - p.data.w / 2;
      const right = p.data.x + p.data.w / 2;
      const front = p.data.z + p.data.d / 2;
      const back = p.data.z - p.data.d / 2;

      if (
        this.player.x + halfFoot > left &&
        this.player.x - halfFoot < right &&
        this.player.z + halfFoot > back &&
        this.player.z - halfFoot < front
      ) {
        if (this.player.vy <= 0 && this.player.y >= top - 0.42 && this.player.y <= top + 0.65) {
          this.player.y = top;
          this.player.vy = 0;
          onGround = true;
          this.player.jumpsRemaining = this.player.maxJumps;
          if (!p.data.isMoving) {
            this.lastSafeX = this.player.x;
            this.lastSafeY = top + 0.15;
            this.lastSafeZ = this.player.z;
          }
        }
      }
    }

    // 3D Tactical Cover Barricade Collisions (Walkable Roof + Solid Sides)
    const playerHeight = this.player.isCrouching ? 1.12 : 2.15;
    for (const cb of this.coverBlocks) {
      const cLeft = cb.x - cb.w / 2;
      const cRight = cb.x + cb.w / 2;
      const cBack = cb.z - cb.d / 2;
      const cFront = cb.z + cb.d / 2;
      const cTop = cb.y + cb.h;

      const overX = this.player.x + halfFoot > cLeft && this.player.x - halfFoot < cRight;
      const overZ = this.player.z + halfFoot > cBack && this.player.z - halfFoot < cFront;

      if (overX && overZ) {
        if (this.player.vy <= 0 && this.player.y >= cTop - 0.35 && this.player.y <= cTop + 0.5) {
          this.player.y = cTop;
          this.player.vy = 0;
          onGround = true;
          this.player.jumpsRemaining = this.player.maxJumps;
        } else if (this.player.y < cTop - 0.25 && this.player.y + playerHeight > cb.y) {
          const penLeft = this.player.x + halfFoot - cLeft;
          const penRight = cRight - (this.player.x - halfFoot);
          const penBack = this.player.z + halfFoot - cBack;
          const penFront = cFront - (this.player.z - halfFoot);
          const minPen = Math.min(penLeft, penRight, penBack, penFront);
          if (minPen === penLeft) this.player.x = cLeft - halfFoot;
          else if (minPen === penRight) this.player.x = cRight + halfFoot;
          else if (minPen === penBack) this.player.z = cBack - halfFoot;
          else this.player.z = cFront + halfFoot;
        }
      }
    }

    // Explosive Barrel Push-Out
    for (const barrel of this.barrels) {
      if (barrel.exploded) continue;
      if (this.player.y < barrel.y + 1.15 && this.player.y + playerHeight > barrel.y) {
        const dx = this.player.x - barrel.x;
        const dz = this.player.z - barrel.z;
        const d = Math.hypot(dx, dz);
        if (d < 0.78 && d > 0.001) {
          const push = 0.78 / d;
          this.player.x = barrel.x + dx * push;
          this.player.z = barrel.z + dz * push;
        }
      }
    }

    this.player.grounded = onGround;

    // Anti-Gravity Jump Pads
    for (const jp of this.jumpPads) {
      if (jp.mesh?.userData?.chevron) {
        jp.mesh.userData.chevron.rotation.y += dt * 3.5;
        jp.mesh.userData.chevron.position.y = 0.68 + Math.sin(t * 4.5) * 0.14;
      }
      if (this.jumpPadCooldown <= 0) {
        const distXZ = Math.hypot(this.player.x - jp.x, this.player.z - jp.z);
        if (distXZ < 1.1 && Math.abs(this.player.y - jp.y) < 0.85) {
          this.player.vy = jp.boostY || 15.5;
          this.player.grounded = false;
          this.player.jumpsRemaining = Math.max(1, this.player.maxJumps - 1);
          this.jumpPadCooldown = 0.35;
          soundManager.playJump(true);
          this.spawnSparks(jp.x, jp.y + 0.4, jp.z, 14, 0x00f0ff);
          this.playerScaleTarget.set(0.82, 1.3, 0.82);
        }
      }
    }

    // Overhead Security Laser Gates (CROUCH CHECK!)
    const updatedHeight = this.player.isCrouching ? 1.12 : 2.15;
    const playerBottom = this.player.y;
    const playerTop = this.player.y + updatedHeight;

    for (const gateObj of this.laserGates) {
      const g = gateObj.data;
      const beams = gateObj.mesh.userData.beams as THREE.Mesh[] | undefined;
      if (beams) {
        const pulse = 0.85 + Math.sin(t * 8 + (g.pulsePhase || 0)) * 0.15;
        beams.forEach((b) => b.scale.set(pulse, 1, pulse));
      }

      const isZ = g.orientation === 'Z';
      const halfX = isZ ? g.w / 2 : 0.42;
      const halfZ = isZ ? 0.42 : g.d / 2;

      if (
        Math.abs(this.player.x - g.x) < halfX + 0.25 &&
        Math.abs(this.player.z - g.z) < halfZ + 0.25
      ) {
        const beamBottom = g.y + g.clearanceY;
        const beamTop = g.y + g.clearanceY + 0.95;
        if (playerTop > beamBottom && playerBottom < beamTop) {
          const wasInvincible = this.player.invincibleTimer > 0;
          this.takeDamage(18 + this.currentSector * 0.5, 'Barrera Láser — ¡Agáchate para cruzar!');
          if (!wasInvincible) {
            this.spawnSparks(this.player.x, g.y + g.clearanceY + 0.2, this.player.z, 12, 0xff0055);
          }
          if (isZ) {
            const pushZ = this.player.z >= g.z ? 1 : -1;
            this.player.z = g.z + pushZ * (halfZ + 0.42);
          } else {
            const pushX = this.player.x >= g.x ? 1 : -1;
            this.player.x = g.x + pushX * (halfX + 0.42);
          }
        }
      }
    }

    // Fall into abyss -> Respawn safely near last stable platform
    if (this.player.y < -12) {
      this.takeDamage(35, 'Caída al abismo cibernético');
      this.player.x = this.lastSafeX;
      this.player.y = this.lastSafeY + 1.0;
      this.player.z = this.lastSafeZ;
      this.player.vx = 0;
      this.player.vy = 0;
      this.player.vz = 0;
    }

    // Invincibility flicker
    if (this.player.invincibleTimer > 0) {
      this.player.invincibleTimer -= dt;
      if (this.playerMesh) {
        this.playerMesh.visible = Math.floor(t * 18) % 2 === 0;
      }
    } else if (this.playerMesh) {
      this.playerMesh.visible = true;
    }

    this.heroCrouchBlend = THREE.MathUtils.damp(this.heroCrouchBlend, this.player.isCrouching ? 1 : 0, 14, dt);

    // Update Player Mesh transform & articulated 3D walking/crouch/recoil/interact animation
    if (this.playerMesh) {
      this.playerMesh.position.set(this.player.x, this.player.y, this.player.z);
      const targetRotY = Math.atan2(this.player.facingX, this.player.facingZ);
      let rotDiff = targetRotY - this.playerMesh.rotation.y;
      while (rotDiff > Math.PI) rotDiff -= Math.PI * 2;
      while (rotDiff < -Math.PI) rotDiff += Math.PI * 2;
      this.playerMesh.rotation.y += rotDiff * Math.min(1, dt * 14);

      const speedAbs = Math.hypot(this.player.vx, this.player.vz);
      const isWalking = this.player.grounded && speedAbs > 0.45;
      this.heroWalkBlend = THREE.MathUtils.damp(this.heroWalkBlend, isWalking ? 1 : 0, 12, dt);
      if (isWalking) {
        this.heroWalkPhase += dt * (6.0 + speedAbs * (this.player.isCrouching ? 0.55 : 0.9));
      }

      this.playerScaleTarget.lerp(_tempVec3One, dt * 8);
      this.playerMesh.scale.copy(this.playerScaleTarget);

      this.animateCharacterRig(
        this.playerMesh.userData.rig as CharacterRig | undefined,
        {
          speedRatio: Math.min(1, speedAbs / Math.max(1, this.player.speed)),
          grounded: this.player.grounded,
          isCrouching: this.player.isCrouching,
          crouchBlend: this.heroCrouchBlend,
          walkPhase: this.heroWalkPhase,
          walkBlend: this.heroWalkBlend,
          time: t,
          interactT: this.heroInteractTimer,
          interactMax: 0.72,
          recoilT: this.heroRecoilTimer,
          isHero: true,
        },
        dt
      );
    }

    // 3. Realistic 3D Projectiles Update (Ballistics, Cover Blocking, Barrels, Enemies)
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];

      if (p.gravity) {
        p.vy -= p.gravity * dt;
      }

      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      p.life -= dt;
      p.mesh.position.set(p.x, p.y, p.z);

      let removeProjectile = p.life <= 0;

      // Check Cover Block Interception (blocks enemy bullets & low crouched bullets)
      if (!removeProjectile && !p.penetrating) {
        for (const cb of this.coverBlocks) {
          if (
            p.x > cb.x - cb.w / 2 &&
            p.x < cb.x + cb.w / 2 &&
            p.z > cb.z - cb.d / 2 &&
            p.z < cb.z + cb.d / 2 &&
            p.y >= cb.y &&
            p.y <= cb.y + cb.h
          ) {
            this.spawnSparks(p.x, p.y, p.z, 5, p.isEnemy ? 0xff0055 : 0x38bdf8);
            removeProjectile = true;
            break;
          }
        }
      }

      if (!removeProjectile && !p.isEnemy) {
        // Check Explosive Barrel Hits
        for (const barrel of this.barrels) {
          if (barrel.exploded) continue;
          const bDist = Math.hypot(barrel.x - p.x, barrel.y + 0.6 - p.y, barrel.z - p.z);
          if (bDist < 0.95) {
            this.detonateBarrel(barrel);
            if (!p.penetrating) {
              removeProjectile = true;
            }
            break;
          }
        }

        // Check 3D Enemy Hits
        if (!removeProjectile) {
          for (const enemy of this.enemies) {
            if (enemy.isDead) continue;
            const hitRadius = enemy.type === 'BOSS' ? 2.6 : enemy.type === 'MINIBOSS' ? 2.0 : 1.25;
            const hitCenterY = enemy.y + (enemy.type === 'BOSS' ? 2.0 : enemy.type === 'MINIBOSS' ? 1.5 : 0.85);
            const dist = Math.hypot(enemy.x - p.x, hitCenterY - p.y, enemy.z - p.z);
            if (dist < hitRadius) {
              enemy.hp -= p.damage;
              soundManager.playEnemyHit();
              this.spawnSparks(p.x, p.y, p.z, 8, 0xffaa00);

              if (p.isExplosive) {
                this.spawnSparks(p.x, p.y, p.z, 16, 0xca8a04);
                this.cameraShake = 0.15;
                this.enemies.forEach((other) => {
                  if (!other.isDead && other !== enemy && Math.hypot(other.x - p.x, other.y - p.y, other.z - p.z) < 3.4) {
                    other.hp -= 45;
                    if (other.hp <= 0) {
                      this.destroyEnemy(other);
                    }
                  }
                });
              }

              if (enemy.hp <= 0 && !enemy.isDead) {
                this.destroyEnemy(enemy);
              }
              if (!p.penetrating) {
                removeProjectile = true;
                break;
              }
            }
          }
        }
      } else if (!removeProjectile && p.isEnemy) {
        // 3D Enemy Projectile vs Player Standing/Crouched Cylinder Hitbox
        const horizDist = Math.hypot(this.player.x - p.x, this.player.z - p.z);
        const pTop = this.player.y + (this.player.isCrouching ? 1.12 : 2.15);
        if (horizDist < 0.72 && p.y >= this.player.y - 0.1 && p.y <= pTop) {
          this.takeDamage(p.damage, 'Proyectil enemigo');
          removeProjectile = true;
        }
      }

      if (removeProjectile) {
        this.scene.remove(p.mesh);
        this.projectiles.splice(i, 1);
      }
    }

    // 4. Ejected Brass Shell Casings Update (3D Physics & Bounce Sound)
    for (let i = this.shellCasings.length - 1; i >= 0; i--) {
      const sc = this.shellCasings[i];
      sc.vy -= 24 * dt;
      sc.x += sc.vx * dt;
      sc.y += sc.vy * dt;
      sc.z += sc.vz * dt;
      sc.rotX += sc.vRotX * dt;
      sc.rotY += sc.vRotY * dt;
      sc.life -= dt;

      for (const p of this.platforms) {
        const top = p.data.y + p.data.h / 2;
        if (
          sc.x > p.data.x - p.data.w / 2 &&
          sc.x < p.data.x + p.data.w / 2 &&
          sc.z > p.data.z - p.data.d / 2 &&
          sc.z < p.data.z + p.data.d / 2
        ) {
          if (sc.y <= top + 0.1 && sc.y >= top - 0.3 && sc.vy < 0) {
            sc.y = top + 0.1;
            sc.vy = -sc.vy * 0.42;
            sc.vx *= 0.7;
            sc.vz *= 0.7;
            if (Math.abs(sc.vy) > 1.2) {
              soundManager.playCasingClink();
            }
          }
        }
      }

      sc.mesh.position.set(sc.x, sc.y, sc.z);
      sc.mesh.rotation.set(sc.rotX, sc.rotY, sc.rotZ);

      if (sc.life <= 0) {
        this.scene.remove(sc.mesh);
        this.shellCasings.splice(i, 1);
      }
    }

    // 5. 3D Bombs Update
    for (let i = this.bombs.length - 1; i >= 0; i--) {
      const b = this.bombs[i];
      b.vy -= 22 * dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.z += b.vz * dt;
      b.mesh.rotation.x += dt * 6;
      b.mesh.rotation.y += dt * 8;
      b.timer -= dt;

      for (const p of this.platforms) {
        const top = p.data.y + p.data.h / 2;
        if (
          b.x > p.data.x - p.data.w / 2 &&
          b.x < p.data.x + p.data.w / 2 &&
          b.z > p.data.z - p.data.d / 2 &&
          b.z < p.data.z + p.data.d / 2
        ) {
          if (b.y < top + 0.25 && b.y > top - 0.4) {
            b.y = top + 0.25;
            b.vy = -b.vy * 0.55;
            b.vx *= 0.8;
            b.vz *= 0.8;
          }
        }
      }

      b.mesh.position.set(b.x, b.y, b.z);

      if (b.timer <= 0) {
        this.explodeBomb(b);
        this.bombs.splice(i, 1);
      }
    }

    // 6. 3D Enemies Update & Tactical AI
    this.enemies.forEach((enemy) => {
      if (enemy.isDead) return;

      // 3D X + Z Patrol
      enemy.x += enemy.vx * dt;
      if (enemy.x > enemy.patrolMaxX) {
        enemy.x = enemy.patrolMaxX;
        enemy.vx = -Math.abs(enemy.vx);
      } else if (enemy.x < enemy.patrolMinX) {
        enemy.x = enemy.patrolMinX;
        enemy.vx = Math.abs(enemy.vx);
      }

      enemy.z += enemy.vz * dt;
      if (enemy.z > enemy.patrolMaxZ) {
        enemy.z = enemy.patrolMaxZ;
        enemy.vz = -Math.abs(enemy.vz);
      } else if (enemy.z < enemy.patrolMinZ) {
        enemy.z = enemy.patrolMinZ;
        enemy.vz = Math.abs(enemy.vz);
      }

      const renderY = enemy.type === 'DRONE' ? enemy.y + Math.sin(t * 3.5 + enemy.id) * 0.55 : enemy.y;
      enemy.meshGroup.position.set(enemy.x, renderY, enemy.z);

      // Animate multi-part enemy & boss sub-assemblies (rotors, drills, rings, jaws, stingers)
      this.animateEnemySubParts(enemy.meshGroup, t, dt, enemy.id);

      // Face player smoothly in 3D
      const dxToPlayer = this.player.x - enemy.x;
      const dzToPlayer = this.player.z - enemy.z;
      const dist3D = Math.hypot(dxToPlayer, this.player.y - renderY, dzToPlayer);
      enemy.meshGroup.rotation.y = Math.atan2(dxToPlayer, dzToPlayer);

      enemy.shootCooldown -= dt;

      if (enemy.type === 'SKULL') {
        if (dist3D < 17 && enemy.shootCooldown <= 0) {
          enemy.shootCooldown = Math.random() * 1.4 + 1.65;
          // Fires at standing chest/head height (1.52) so crouching lets skilled players duck under!
          this.spawnEnemyLaser3D(enemy.x, renderY + 1.0, enemy.z, this.player.x, this.player.y + 1.52, this.player.z, Math.round(enemy.damage * 0.85), 13.5);
        }
      } else if (enemy.type === 'DRONE') {
        if (dist3D < 15 && enemy.shootCooldown <= 0) {
          enemy.shootCooldown = 2.05;
          this.spawnEnemyLaser3D(enemy.x, renderY + 0.65, enemy.z, this.player.x, this.player.y + 1.45, this.player.z, Math.round(enemy.damage * 0.82), 14.2);
        }
      } else if (enemy.type === 'MINIBOSS') {
        if (enemy.shootCooldown <= 0) {
          enemy.shootCooldown = Math.max(0.85, 1.45 - this.currentSector * 0.015);
          // Dual-height 3D burst: high shot (duckable) + center-mass shot (cover/strafe!)
          this.spawnEnemyLaser3D(enemy.x, renderY + 2.2, enemy.z, this.player.x, this.player.y + 1.56, this.player.z, Math.round(enemy.damage * 0.8), 15);
          if (enemy.bossKey === 'MINIBOSS_TESLA' || enemy.bossKey === 'MINIBOSS_NANOBEAST') {
            this.spawnEnemyLaser3D(enemy.x, renderY + 1.4, enemy.z, this.player.x, this.player.y + 0.82, this.player.z, Math.round(enemy.damage * 0.65), 14.5);
          }
        }
      } else {
        // MAJOR BOSS (Sectors 10, 20, 30, 40)
        if (enemy.shootCooldown <= 0) {
          enemy.shootCooldown = Math.max(0.88, 1.52 - this.currentSector * 0.014);
          this.spawnEnemyLaser3D(enemy.x, renderY + 2.8, enemy.z, this.player.x, this.player.y + 1.58, this.player.z, Math.round(enemy.damage * 0.8), 15.5);
          this.spawnEnemyLaser3D(enemy.x, renderY + 1.6, enemy.z, this.player.x, this.player.y + 0.85, this.player.z, Math.round(enemy.damage * 0.7), 14.5);
          if (enemy.bossKey === 'BOSS_HYPERION' || enemy.bossKey === 'BOSS_CRONOS_ABSOLUTE') {
            this.spawnEnemyLaser3D(enemy.x, renderY + 3.6, enemy.z, this.player.x + this.player.vx * 0.35, this.player.y + 1.45, this.player.z + this.player.vz * 0.35, Math.round(enemy.damage * 0.75), 16.5);
          }
        }
      }

      if (dist3D < (enemy.type === 'BOSS' ? 2.6 : enemy.type === 'MINIBOSS' ? 2.0 : 1.35)) {
        this.takeDamage(enemy.damage * dt * 1.5, 'Contacto con centinela');
      }
    });

    // 7. Tiered Magnetic Coins in 3D with Innovation Combo System
    const magnetRadius = (this.activeSuit.magnetRadius || 2.8) + 0.6;

    this.coins.forEach((c) => {
      if (!c.collected) {
        c.mesh.rotation.z += dt * (c.type === 'CORE' ? 2.0 : 3.5);
        if (c.type === 'CORE') {
          c.mesh.rotation.y += dt * 2.5;
        }

        const dx = this.player.x - c.x;
        const dy = this.player.y + 1.0 - c.y;
        const dz = this.player.z - c.z;
        const dist = Math.hypot(dx, dy, dz);

        if (dist < magnetRadius && dist > 0.001) {
          const pullSpeed = 16 * (1 - dist / magnetRadius) + 7.5;
          c.x += (dx / dist) * pullSpeed * dt;
          c.y += (dy / dist) * pullSpeed * dt;
          c.z += (dz / dist) * pullSpeed * dt;
          c.mesh.position.set(c.x, c.y, c.z);
          c.isMagnetized = true;
        }

        if (dist < 1.45) {
          c.collected = true;
          this.player.coinCombo = Math.min(10, this.player.coinCombo + 1);
          this.player.comboTimer = 2.8;

          const comboMult = 1 + (this.player.coinCombo - 1) * 0.25;
          const bonusSuit = this.activeSuit.coinBonusMultiplier || 1.0;
          const totalEarned = Math.round(c.value * comboMult * bonusSuit);

          this.player.coins += totalEarned;
          this.player.score += totalEarned * 12;

          soundManager.playCoin(this.player.coinCombo);
          this.spawnSparks(c.x, c.y, c.z, c.type === 'CORE' ? 18 : 10, c.type === 'CORE' ? 0xff007f : 0xffd700);
          this.scene.remove(c.mesh);

          if (this.player.coinCombo >= 3) {
            this.callbacks.onMessage(`¡Combo Innovación x${this.player.coinCombo}! (+${totalEarned} 🪙)`, 'success');
          }
        }
      }
    });

    // Health Packs (3D)
    this.healthPacks.forEach((h) => {
      if (!h.collected) {
        h.mesh.rotation.y += dt * 2.0;
        const dist = Math.hypot(this.player.x - h.x, this.player.y + 0.9 - h.y, this.player.z - h.z);
        if (dist < 1.45) {
          h.collected = true;
          this.player.hp = Math.min(this.player.maxHp, this.player.hp + h.healAmount);
          soundManager.playEquip();
          this.spawnSparks(h.x, h.y, h.z, 12, 0x10b981);
          this.callbacks.onMessage(`+${h.healAmount} HP Recuperado`, 'success');
          this.scene.remove(h.mesh);
        }
      }
    });

    // Shield Battery Packs (3D)
    this.shieldPacks.forEach((sp) => {
      if (!sp.collected) {
        sp.mesh.rotation.y += dt * 2.2;
        if (sp.mesh.children[2]) {
          sp.mesh.children[2].rotation.z += dt * 3.5;
        }
        const dist = Math.hypot(this.player.x - sp.x, this.player.y + 0.9 - sp.y, this.player.z - sp.z);
        if (dist < 1.45) {
          sp.collected = true;
          this.player.shield = Math.min(this.player.maxShield, this.player.shield + sp.shieldAmount);
          soundManager.playShieldRecharge();
          this.spawnSparks(sp.x, sp.y, sp.z, 14, 0x00f0ff);
          this.callbacks.onMessage(`+${sp.shieldAmount} Escudo Restaurado`, 'success');
          this.scene.remove(sp.mesh);
        }
      }
    });

    // Objective / 3D Terminal Exit
    if (this.terminalMesh) {
      const termZ = this.currentLevelConfig.terminalZ || 0;
      const termDist = Math.hypot(
        this.player.x - this.currentLevelConfig.terminalX,
        this.player.y - this.currentLevelConfig.terminalY,
        this.player.z - termZ
      );
      if (termDist < 2.25) {
        const activeBoss = this.enemies.find((e) => (e.type === 'BOSS' || e.type === 'MINIBOSS') && !e.isDead);
        if (activeBoss) {
          this.callbacks.onMessage(`¡Derrota a ${activeBoss.name || 'al Jefe'} para activar la Terminal de Salida!`, 'warn');
        } else if (this.currentSector < 40) {
          this.triggerHeroInteractAnim();
          this.enterHubMap(this.currentSector + 1);
        } else {
          this.triggerHeroInteractAnim();
          this.callbacks.onMessage('¡MISIÓN FINAL COMPLETADA! ¡FELICIDADES INGENIERO SUPREMO!', 'success');
          soundManager.playVictory();
          this.setState('VICTORY');
        }
      }
    }

    // Particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.life -= dt;
      pt.mesh.position.x += pt.vx * dt;
      pt.mesh.position.y += pt.vy * dt;
      pt.mesh.position.z += pt.vz * dt;
      const scale = Math.max(0.01, (pt.life / pt.maxLife) * 0.12);
      pt.mesh.scale.set(scale, scale, scale);

      if (pt.life <= 0) {
        this.scene.remove(pt.mesh);
        this.particles.splice(i, 1);
      }
    }

    // 3D Third-Person Tactical Chase Camera
    const targetCamX = this.player.x + this.player.facingX * 1.4;
    const targetCamY = Math.max(4.4, this.player.y + 6.4);
    const targetCamZ = this.player.z + 13.8;
    this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, targetCamX, 4.8, dt);
    this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, targetCamY, 4.8, dt);
    this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, targetCamZ, 4.8, dt);

    if (this.cameraShake > 0) {
      this.camera.position.x += (Math.random() - 0.5) * this.cameraShake * 1.4;
      this.camera.position.y += (Math.random() - 0.5) * this.cameraShake * 1.4;
      this.cameraShake *= 0.88;
      if (this.cameraShake < 0.01) this.cameraShake = 0;
    }

    this.camera.lookAt(this.player.x + this.player.facingX * 1.6, Math.max(0.4, this.player.y + 1.0), this.player.z - 1.2);

    this.justPressedKeys = {};
    this.justPressedVirtualActions = {};

    const boss = this.enemies.find((e) => (e.type === 'BOSS' || e.type === 'MINIBOSS') && !e.isDead);
    this.callbacks.onStatsUpdate(
      { ...this.player },
      boss ? { hp: boss.hp, maxHp: boss.maxHp, name: boss.name || (boss.type === 'MINIBOSS' ? 'APEX GUARDIÁN TESLA' : 'JEFE CYBER') } : undefined,
      this.currentSector,
      this.pendingSector
    );
  }

  private spawnEnemyLaser3D(
    sx: number,
    sy: number,
    sz: number,
    tx: number,
    ty: number,
    tz: number,
    damage = 16,
    speed = 14
  ) {
    const geo = new THREE.SphereGeometry(0.22, 8, 8);
    const mat = new THREE.MeshBasicMaterial({ color: 0xff0055 });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(sx, sy, sz);
    this.scene.add(mesh);

    const dx = tx - sx;
    const dy = ty - sy;
    const dz = tz - sz;
    const len = Math.hypot(dx, dy, dz) || 1;

    this.projectiles.push({
      x: sx,
      y: sy,
      z: sz,
      vx: (dx / len) * speed,
      vy: (dy / len) * speed,
      vz: (dz / len) * speed,
      damage,
      isEnemy: true,
      life: 2.4,
      maxLife: 2.4,
      mesh,
    });
  }

  private takeDamage(amount: number, reason = 'Impacto recibido') {
    if (this.player.invincibleTimer > 0) return;

    soundManager.playPlayerHurt();
    this.cameraShake = 0.35;
    this.player.invincibleTimer = 0.85;

    if (this.player.shield > 0) {
      if (this.player.shield >= amount) {
        this.player.shield -= amount;
        return;
      } else {
        const remaining = amount - this.player.shield;
        this.player.shield = 0;
        this.player.hp -= remaining;
      }
    } else {
      this.player.hp -= amount;
    }

    if (this.player.hp <= 0) {
      this.player.hp = 0;
      this.setState('GAMEOVER');
      this.callbacks.onMessage(`Derrotado por: ${reason}`, 'warn');
    }
  }

  // --- Animation Loop ---
  private startLoop() {
    this.isRunning = true;
    this.clock.start();

    const tick = () => {
      if (!this.isRunning) return;
      const rawDt = this.clock.getDelta();
      const dt = Math.min(rawDt, 0.05);

      this.update(dt);
      this.renderer.render(this.scene, this.camera);

      if (this.isSoftwareGl) {
        const gl = this.renderer.getContext() as WebGL2RenderingContext;
        if (gl && typeof gl.fenceSync === 'function') {
          const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
          gl.flush();
          const poll = () => {
            if (!this.isRunning) {
              if (sync) gl.deleteSync(sync);
              return;
            }
            const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
            if (state === gl.UNSIGNALED) {
              this.frameId = window.setTimeout(poll, 5);
            } else {
              if (sync) gl.deleteSync(sync);
              this.frameId = window.setTimeout(tick, 30);
            }
          };
          this.frameId = window.setTimeout(poll, 5);
        } else {
          this.frameId = window.setTimeout(tick, 33);
        }
      } else {
        this.frameId = requestAnimationFrame(tick);
      }
    };

    tick();
  }

  private animateEnemySubParts(group: THREE.Group, t: number, dt: number, seed = 0) {
    const jaw = group.userData.jaw as THREE.Object3D | undefined;
    if (jaw) {
      jaw.rotation.x = Math.abs(Math.sin(t * 4.5 + seed)) * 0.28;
    }
    const rotors = group.userData.rotors as THREE.Object3D[] | undefined;
    if (rotors) {
      rotors.forEach((rotor, idx) => {
        rotor.rotation.y += dt * (idx % 2 === 0 ? 18 : -18);
      });
    }
    const spinParts = group.userData.spinParts as Array<{ obj: THREE.Object3D; axis: 'x' | 'y' | 'z'; speed: number }> | undefined;
    if (spinParts) {
      spinParts.forEach((sp) => {
        sp.obj.rotation[sp.axis] += sp.speed * dt;
      });
    }
    const floatParts = group.userData.floatParts as
      | Array<{ obj: THREE.Object3D; baseY: number; amp: number; speed: number; phase: number }>
      | undefined;
    if (floatParts) {
      floatParts.forEach((fp) => {
        fp.obj.position.y = fp.baseY + Math.sin(t * fp.speed + fp.phase) * fp.amp;
      });
    }
  }

  public dispose() {
    this.isRunning = false;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    window.removeEventListener('resize', this.onWindowResize);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onWindowBlur);
    this.renderer.domElement.removeEventListener('pointerdown', this.onCanvasPointerDown);
    this.clearHubScene();
    this.clearTitleLobbyScene();

    soundManager.stopAmbientBGM();
    this.scene.clear();
    this.renderer.dispose();
  }
}
