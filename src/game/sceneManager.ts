import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { HorrorAudioEngine } from './audio';
import {
  buildBearTrapMesh,
  buildInteriorDoorMesh,
  buildManorFurniture,
  type MissionPropRigs,
} from './furnitureModels';
import {
  BASEMENT_Y,
  CEILING_TOP_Y,
  FLOOR_HEIGHT,
  QUICK_PING_META,
  STATIC_COLLIDERS,
  TURBO_STUN_SECONDS,
} from './houseLayout';
import {
  buildFrontExitDoorGroup,
  buildGrannyModel,
  buildItemModel,
  buildOnlinePeerModel,
  setGrannyHijab as applyGrannyHijabMesh,
  type FrontDoorRig,
  type GrannyRig,
  type OnlinePeerRig,
} from './models';
import {
  DAY5_CUTSCENE_DURATION,
  JUMPSCARE_DURATION,
  closeLoreReading,
  createSimulation,
  getHudSnapshot,
  rescueLocalPlayerFromCage,
  skipDay5Cutscene,
  stepSimulation,
  type SimInput,
} from './simulation';
import { createManorTextures } from './textures';
import type {
  CarEscapeProgress,
  Difficulty,
  EscapeRouteId,
  GameModeId,
  GameState,
  HudSnapshot,
  PlayerPerks,
  PlayerSkinId,
  QuickPingId,
  SimulationState,
} from './types';

const BEST_TIME_STORAGE_KEY = 'granny_manor_best_time_v1';

// Pre-allocated scratch math helpers (Zero GC in loop)
const _dummyMatrix = new THREE.Matrix4();
const _dummyPos = new THREE.Vector3();
const _dummyQuat = new THREE.Quaternion();
const _dummyScale = new THREE.Vector3();

interface ParticleSlot {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  size: number;
}

const PARTICLE_POOL_SIZE = 72;

export type OnlineRole = 'solo' | 'host' | 'client';

export interface OnlinePeerPose {
  uid: string;
  displayName: string;
  x: number;
  y: number;
  z: number;
  yaw: number;
  isCrouching: boolean;
  isHidden: boolean;
  flashlightOn: boolean;
  skinId?: PlayerSkinId;
  isCaged?: boolean;
  isDowned?: boolean;
}

export interface OnlineWorldAction {
  type:
    | 'door'
    | 'unlock'
    | 'mission'
    | 'easter_bell'
    | 'pickup'
    | 'stun'
    | 'escape'
    | 'car_step'
    | 'rescue'
    | 'ping';
  targetId: string;
  x?: number;
  y?: number;
  z?: number;
  route?: EscapeRouteId;
}

export interface OnlineHostRoomSnapshot {
  day: number;
  gameMode?: GameModeId;
  outcome: 'none' | 'escaped' | 'caught_final';
  escapeRouteUsed: 'none' | EscapeRouteId;
  granny: {
    x: number;
    y: number;
    z: number;
    yaw: number;
    state: SimulationState['granny']['state'];
    walkPhase: number;
    stunTimer: number;
  };
  locks: SimulationState['locks'];
  car: CarEscapeProgress;
  missions: Omit<SimulationState['missions'], 'grannyStunCount'>;
  openDoorIds: string[];
  pickedItemIds: string[];
  revealedItemIds: string[];
}

function computeAdaptiveFov(aspect: number): number {
  if (aspect < 0.65) return 84;   // Tall portrait phone (e.g. 9:19.5)
  if (aspect < 1.0) return 78;    // Portrait tablet / square-tall
  if (aspect > 2.0) return 68;    // Ultrawide desktop (21:9+)
  return 72;                      // Standard desktop & landscape mobile
}

export class HorrorSceneManager {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private isSoftwareGl: boolean;
  private frameId = 0;
  private disposed = false;

  private sim: SimulationState;
  private audio = new HorrorAudioEngine();
  private onHudUpdate: (hud: HudSnapshot) => void;
  private lastHudPush = 0;
  private bestTimeSeconds: number | null = null;

  // Input State (Continuous held vs Edge-triggered justPressed)
  private keysHeld = new Set<string>();
  private justPressed = new Set<string>();
  private virtualForward = 0;
  private virtualRight = 0;
  private pendingYaw = 0;
  private pendingPitch = 0;
  private activeLookPointerId: number | null = null;
  private lastPointerX = 0;
  private lastPointerY = 0;

  // Scene Rig References
  private grannyRig: GrannyRig;
  private frontDoorRig: FrontDoorRig;
  private doorPivots = new Map<string, THREE.Group>();
  private itemMeshes = new Map<string, THREE.Group>();
  private trapMeshes = new Map<string, THREE.Group>();
  private onlineRole: OnlineRole = 'solo';
  private localPerks: PlayerPerks = { speedBoost: false, extraSlot: false, starterVase: false };
  private onWorldActionCb: ((act: OnlineWorldAction) => void) | null = null;
  private peerRigs = new Map<
    string,
    {
      rig: OnlinePeerRig;
      targetX: number;
      targetY: number;
      targetZ: number;
      targetYaw: number;
      isCrouching: boolean;
      isHidden: boolean;
      flashlightOn: boolean;
      isCaged: boolean;
      skinId: PlayerSkinId;
      displayName: string;
    }
  >();
  private pingBeacons: Array<{ group: THREE.Group; timer: number }> = [];
  private flashlight: THREE.SpotLight;
  private flashlightTarget = new THREE.Object3D();
  private hemiLight: THREE.HemisphereLight;
  private moonKeyLight: THREE.DirectionalLight;
  private hallLantern: THREE.PointLight;
  private basementLantern: THREE.PointLight;
  private upstairsLantern: THREE.PointLight;
  private garageLantern: THREE.PointLight;
  private fireIntensityScale = 1.0;
  private flashlightMaxIntensity = 4.8;
  private bellSwingTimer = 0;
  private fireLight: THREE.PointLight;
  private emberMesh: THREE.Mesh;
  private missionRigs: MissionPropRigs;

  // Pooled Particle Ring Buffer
  private particleMesh: THREE.InstancedMesh;
  private particles: ParticleSlot[] = [];
  private particleCursor = 0;

  private startTimeMs = performance.now();
  private lastTickMs = performance.now();
  private textures: ReturnType<typeof createManorTextures>;

  // Bound Event Handlers for clean removal
  private handleResizeBound: () => void;
  private handleKeyDownBound: (e: KeyboardEvent) => void;
  private handleKeyUpBound: (e: KeyboardEvent) => void;
  private handleBlurBound: () => void;
  private handlePointerMoveBound: (e: PointerEvent) => void;
  private handlePointerDownBound: (e: PointerEvent) => void;
  private handlePointerUpBound: (e: PointerEvent) => void;

  constructor(
    container: HTMLElement,
    onHudUpdate: (hud: HudSnapshot) => void,
    autostart: boolean,
  ) {
    this.container = container;
    this.onHudUpdate = onHudUpdate;

    // Load best time
    try {
      const saved = localStorage.getItem(BEST_TIME_STORAGE_KEY);
      if (saved) {
        const parsed = Number(saved);
        if (Number.isFinite(parsed) && parsed > 0) this.bestTimeSeconds = parsed;
      }
    } catch {
      // ignore storage errors
    }

    // 1. Software WebGL Detection (renderer string probe)
    this.isSoftwareGl = (() => {
      const probeCanvas = document.createElement('canvas');
      const gl = probeCanvas.getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    // 2. Renderer Configuration
    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2),
    );
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.setSize(
      container.clientWidth || window.innerWidth,
      container.clientHeight || window.innerHeight,
    );
    this.renderer.domElement.style.touchAction = 'none';
    container.appendChild(this.renderer.domElement);

    // 3. Scene, Fog & Adaptive Camera
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x090b10);
    this.scene.fog = new THREE.FogExp2(0x090b10, 0.062);

    const aspect =
      (container.clientWidth || window.innerWidth) /
      Math.max(1, container.clientHeight || window.innerHeight);
    this.camera = new THREE.PerspectiveCamera(
      computeAdaptiveFov(aspect),
      aspect,
      0.1,
      58,
    );
    this.camera.rotation.order = 'YXZ';
    this.scene.add(this.camera);

    // 4. Studio Environment Map (RoomEnvironment + PMREMGenerator)
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    // 5. Warm / Cool Lighting Rig (4 PointLights + SpotLight + Directional + Hemisphere)
    this.hemiLight = new THREE.HemisphereLight(0x3a4d6e, 0x1e1610, 0.88);
    this.scene.add(this.hemiLight);

    this.moonKeyLight = new THREE.DirectionalLight(0x9fb8df, 0.72);
    this.moonKeyLight.position.set(8, 18, 10);
    if (!this.isSoftwareGl) {
      this.moonKeyLight.castShadow = true;
      this.moonKeyLight.shadow.mapSize.set(1024, 1024);
      this.moonKeyLight.shadow.camera.left = -14;
      this.moonKeyLight.shadow.camera.right = 14;
      this.moonKeyLight.shadow.camera.top = 14;
      this.moonKeyLight.shadow.camera.bottom = -14;
      this.moonKeyLight.shadow.bias = -0.0005;
      this.moonKeyLight.shadow.normalBias = 0.02;
    }
    this.scene.add(this.moonKeyLight);

    this.hallLantern = new THREE.PointLight(0xffb56b, 1.8, 13, 1.7);
    this.hallLantern.position.set(0, 3.05, 0);
    this.scene.add(this.hallLantern);

    this.basementLantern = new THREE.PointLight(0x9ab0c9, 1.65, 16, 1.6);
    this.basementLantern.position.set(0, BASEMENT_Y + 3.0, 0);
    this.scene.add(this.basementLantern);

    this.upstairsLantern = new THREE.PointLight(0xffb56b, 1.85, 14, 1.7);
    this.upstairsLantern.position.set(0, FLOOR_HEIGHT + 3.0, -2.5);
    this.scene.add(this.upstairsLantern);

    this.garageLantern = new THREE.PointLight(0xd9e4f5, 1.55, 14, 1.6);
    this.garageLantern.position.set(16.0, 3.05, 4.5);
    this.scene.add(this.garageLantern);

    // Player Camera-mounted Flashlight
    this.flashlight = new THREE.SpotLight(
      0xfff1d6,
      4.8,
      20,
      Math.PI / 5.0,
      0.55,
      1.3,
    );
    this.flashlight.position.set(0, 0, 0);
    this.flashlightTarget.position.set(0, -0.05, -5);
    this.camera.add(this.flashlight);
    this.camera.add(this.flashlightTarget);
    this.flashlight.target = this.flashlightTarget;

    // 6. Procedural Manor Textures & Architecture
    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.textures = createManorTextures(maxAniso);
    this.buildArchitecture();

    // 7. Furniture, 2nd Floor Slab, Staircase, Doors, Traps, Granny & Items
    const furn = buildManorFurniture(this.scene, this.textures);
    this.fireLight = furn.fireLight;
    this.emberMesh = furn.emberMesh;
    this.missionRigs = furn.missionRigs;

    this.sim = createSimulation('normal', autostart ? 'playing' : 'title');
    if (autostart) {
      document.body.dataset.state = 'playing';
    } else {
      document.body.dataset.state = 'title';
    }

    this.grannyRig = buildGrannyModel(this.textures.contactShadowMap);
    this.scene.add(this.grannyRig.root);

    this.frontDoorRig = buildFrontExitDoorGroup();
    this.scene.add(this.frontDoorRig.root);

    for (const d of this.sim.doors) {
      if (!d.isFrontExit) {
        this.doorPivots.set(d.id, buildInteriorDoorMesh(this.scene, d));
      }
    }

    this.rebuildWorldDynamicProps();
    this.applyAtmosphere(this.sim.difficulty, this.sim.gameMode);

    // 8. Pooled InstancedMesh Particle Ring Buffer
    const pGeo = new THREE.BoxGeometry(0.08, 0.08, 0.08);
    const pMat = new THREE.MeshStandardMaterial({
      color: 0xffc670,
      emissive: 0xff7722,
      emissiveIntensity: 0.7,
      roughness: 0.5,
    });
    this.particleMesh = new THREE.InstancedMesh(pGeo, pMat, PARTICLE_POOL_SIZE);
    this.particleMesh.frustumCulled = false;
    for (let i = 0; i < PARTICLE_POOL_SIZE; i++) {
      this.particles.push({
        active: false,
        x: 0,
        y: -10,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        life: 0,
        maxLife: 1,
        size: 1,
      });
      _dummyMatrix.makeScale(0, 0, 0);
      this.particleMesh.setMatrixAt(i, _dummyMatrix);
    }
    this.scene.add(this.particleMesh);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    // 9. Listeners
    this.handleResizeBound = this.onResize.bind(this);
    this.handleKeyDownBound = this.onKeyDown.bind(this);
    this.handleKeyUpBound = this.onKeyUp.bind(this);
    this.handleBlurBound = this.onWindowBlur.bind(this);
    this.handlePointerMoveBound = this.onPointerMove.bind(this);
    this.handlePointerDownBound = this.onPointerDown.bind(this);
    this.handlePointerUpBound = this.onPointerUp.bind(this);

    window.addEventListener('resize', this.handleResizeBound);
    window.addEventListener('keydown', this.handleKeyDownBound);
    window.addEventListener('keyup', this.handleKeyUpBound);
    window.addEventListener('blur', this.handleBlurBound);
    this.renderer.domElement.addEventListener('pointerdown', this.handlePointerDownBound);
    window.addEventListener('pointermove', this.handlePointerMoveBound);
    window.addEventListener('pointerup', this.handlePointerUpBound);
    window.addEventListener('pointercancel', this.handlePointerUpBound);

    this.pushHud(true);
    this.tick();
  }

  private buildArchitecture(): void {
    // Floor 0 Hallway Carpet Runner (Ground slab + Basement floor are built in furnitureModels.ts with stairwell cutouts)
    const carpetMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: this.textures.carpetMap,
      roughness: 0.92,
      metalness: 0.02,
    });
    const carpet = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 15.0), carpetMat);
    carpet.rotation.x = -Math.PI / 2;
    carpet.position.set(0, 0.02, 3.6);
    carpet.receiveShadow = true;
    this.scene.add(carpet);

    // Top Roof Ceiling (above Floor 1 at CEILING_TOP_Y)
    const ceilMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: this.textures.ceilingMap,
      roughness: 0.95,
      metalness: 0.02,
    });
    const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(24.4, 24.4), ceilMat);
    ceiling.rotation.x = Math.PI / 2;
    ceiling.position.y = CEILING_TOP_Y;
    this.scene.add(ceiling);

    // Walls from STATIC_COLLIDERS (Basement damp stone + Floor 0/1 Victorian wallpaper)
    const wallMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: this.textures.wallpaperMap,
      bumpMap: this.textures.wallpaperBump,
      bumpScale: 0.025,
      roughness: 0.86,
      metalness: 0.03,
    });
    const cellarWallMat = new THREE.MeshStandardMaterial({
      color: 0x3b3d40,
      bumpMap: this.textures.wallpaperBump,
      bumpScale: 0.04,
      roughness: 0.94,
      metalness: 0.06,
    });

    for (const c of STATIC_COLLIDERS) {
      if (c.materialType !== 'wall') continue;
      const sx = c.maxX - c.minX;
      const sy = c.maxY - c.minY;
      const sz = c.maxZ - c.minZ;
      const cx = (c.minX + c.maxX) * 0.5;
      const cy = (c.minY + c.maxY) * 0.5;
      const cz = (c.minZ + c.maxZ) * 0.5;
      const isBasementOnly = c.maxY <= 0;
      const wallMesh = new THREE.Mesh(
        new THREE.BoxGeometry(sx, sy, sz),
        isBasementOnly ? cellarWallMat : wallMat,
      );
      wallMesh.position.set(cx, cy, cz);
      wallMesh.castShadow = true;
      wallMesh.receiveShadow = true;
      this.scene.add(wallMesh);
    }

    // Moonlit outdoor yard beyond the Front Exit Door
    const yardMat = new THREE.MeshStandardMaterial({
      color: 0x151e18,
      roughness: 0.96,
      metalness: 0.02,
    });
    const yard = new THREE.Mesh(new THREE.PlaneGeometry(60, 30), yardMat);
    yard.rotation.x = -Math.PI / 2;
    yard.position.set(0, -0.04, 26);
    this.scene.add(yard);
  }

  private rebuildWorldDynamicProps(): void {
    for (const m of this.itemMeshes.values()) {
      this.scene.remove(m);
    }
    this.itemMeshes.clear();

    for (const item of this.sim.items) {
      const m = buildItemModel(item.itemId);
      m.position.set(item.x, item.y, item.z);
      m.visible = !item.pickedUp && item.revealed;
      this.scene.add(m);
      this.itemMeshes.set(item.uid, m);
    }

    for (const t of this.trapMeshes.values()) {
      this.scene.remove(t);
    }
    this.trapMeshes.clear();

    for (const tr of this.sim.traps) {
      const m = buildBearTrapMesh();
      m.position.set(tr.x, tr.y, tr.z);
      this.scene.add(m);
      this.trapMeshes.set(tr.id, m);
    }
  }

  private applyAtmosphere(
    diff: Difficulty,
    gameMode: GameModeId = this.sim?.gameMode ?? 'classic',
  ): void {
    if (gameMode === 'blackout') {
      this.scene.background = new THREE.Color(0x020305);
      this.scene.fog = new THREE.FogExp2(0x020305, 0.145);
      this.hemiLight.intensity = 0.08;
      this.moonKeyLight.intensity = 0.05;
      this.hallLantern.intensity = 0.16;
      this.basementLantern.intensity = 0.12;
      this.upstairsLantern.intensity = 0.16;
      this.garageLantern.intensity = 0.14;
      this.fireIntensityScale = 0.35;
      this.flashlightMaxIntensity = 5.8;
      return;
    }

    this.flashlightMaxIntensity = 4.8;
    if (diff === 'nightmare') {
      this.scene.background = new THREE.Color(0x0c0406);
      this.scene.fog = new THREE.FogExp2(0x0c0406, 0.078);
      this.hemiLight.intensity = 0.72;
      this.moonKeyLight.intensity = 0.58;
      this.hallLantern.intensity = 1.45;
      this.basementLantern.intensity = 1.35;
      this.upstairsLantern.intensity = 1.5;
      this.garageLantern.intensity = 1.25;
      this.fireIntensityScale = 0.9;
    } else if (diff === 'peaceful') {
      this.scene.background = new THREE.Color(0x101822);
      this.scene.fog = new THREE.FogExp2(0x101822, 0.044);
      this.hemiLight.intensity = 1.05;
      this.moonKeyLight.intensity = 0.85;
      this.hallLantern.intensity = 2.05;
      this.basementLantern.intensity = 1.95;
      this.upstairsLantern.intensity = 2.05;
      this.garageLantern.intensity = 1.8;
      this.fireIntensityScale = 1.15;
    } else {
      this.scene.background = new THREE.Color(0x090b10);
      this.scene.fog = new THREE.FogExp2(0x090b10, 0.062);
      this.hemiLight.intensity = 0.88;
      this.moonKeyLight.intensity = 0.72;
      this.hallLantern.intensity = 1.8;
      this.basementLantern.intensity = 1.65;
      this.upstairsLantern.intensity = 1.85;
      this.garageLantern.intensity = 1.55;
      this.fireIntensityScale = 1.0;
    }
  }

  public setGrannyHijab(equipped: boolean): void {
    applyGrannyHijabMesh(this.grannyRig, equipped);
  }

  public setWorldActionListener(cb: ((act: OnlineWorldAction) => void) | null): void {
    this.onWorldActionCb = cb;
  }

  public setLocalPerks(perks: PlayerPerks): void {
    this.localPerks = { ...perks };
    this.sim.activePerks = { ...perks };
    this.pushHud(true);
  }

  public setPreferredRoute(route: EscapeRouteId): void {
    this.sim.preferredRoute = route;
    this.pushHud(true);
  }

  public togglePreferredRoute(): EscapeRouteId {
    this.sim.preferredRoute = this.sim.preferredRoute === 'door' ? 'car' : 'door';
    this.pushHud(true);
    return this.sim.preferredRoute;
  }

  private spawnPingBeacon(x: number, y: number, z: number, colorHex: string, label: string): void {
    const group = new THREE.Group();
    group.position.set(x, y, z);

    const beam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.12, 0.28, 3.8, 12, 1, true),
      new THREE.MeshBasicMaterial({
        color: colorHex,
        transparent: true,
        opacity: 0.42,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    beam.position.y = 1.9;
    group.add(beam);

    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 64;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = 'rgba(12, 10, 9, 0.86)';
    ctx.fillRect(6, 6, 244, 52);
    ctx.strokeStyle = colorHex;
    ctx.lineWidth = 4;
    ctx.strokeRect(6, 6, 244, 52);
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 26px Cairo, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, 128, 32);

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    const sprite = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false }),
    );
    sprite.position.set(0, 2.35, 0);
    sprite.scale.set(1.5, 0.38, 1);
    group.add(sprite);

    this.scene.add(group);
    this.pingBeacons.push({ group, timer: 6.5 });
  }

  public triggerQuickPing(pingId: QuickPingId): void {
    this.audio.unlock();
    const meta = QUICK_PING_META[pingId];
    this.audio.playPingCue(meta.urgent);
    this.spawnPingBeacon(
      this.sim.player.x,
      this.sim.player.feetY,
      this.sim.player.z,
      meta.colorHex,
      meta.shortAr,
    );
    if (this.onWorldActionCb) {
      this.onWorldActionCb({
        type: 'ping',
        targetId: pingId,
        x: Number(this.sim.player.x.toFixed(2)),
        y: Number(this.sim.player.feetY.toFixed(2)),
        z: Number(this.sim.player.z.toFixed(2)),
      });
    }
  }

  public startNewGame(
    difficulty?: Difficulty,
    role: OnlineRole = 'solo',
    perks?: PlayerPerks,
    gameMode?: GameModeId,
  ): void {
    this.audio.unlock();
    this.onlineRole = role;
    if (perks) {
      this.localPerks = { ...perks };
    }
    const diff = difficulty || this.sim.difficulty;
    const mode = gameMode || this.sim.gameMode || 'classic';
    this.applyAtmosphere(diff, mode);
    this.bellSwingTimer = 0;
    this.sim = createSimulation(diff, 'playing', {
      onlineMode: role !== 'solo',
      perks: this.localPerks,
      preferredRoute: this.sim.preferredRoute,
      gameMode: mode,
    });
    this.rebuildWorldDynamicProps();
    this.clearOnlinePeers();
    for (const b of this.pingBeacons) {
      this.scene.remove(b.group);
    }
    this.pingBeacons = [];
    this.keysHeld.clear();
    this.justPressed.clear();
    document.body.dataset.state = 'playing';
    this.pushHud(true);
  }

  public clearOnlinePeers(): void {
    for (const entry of this.peerRigs.values()) {
      this.scene.remove(entry.rig.root);
    }
    this.peerRigs.clear();
    this.sim.anyTeammateCaged = false;
  }

  public syncOnlinePeers(peers: OnlinePeerPose[]): void {
    const activeIds = new Set(peers.map((p) => p.uid));
    for (const [uid, entry] of this.peerRigs.entries()) {
      if (!activeIds.has(uid)) {
        this.scene.remove(entry.rig.root);
        this.peerRigs.delete(uid);
      }
    }
    let anyCaged = false;
    for (const peer of peers) {
      const desiredSkin: PlayerSkinId = peer.skinId || 'classic';
      const peerCaged = Boolean(peer.isCaged);
      if (peerCaged) anyCaged = true;

      let existing = this.peerRigs.get(peer.uid);
      if (existing && existing.skinId !== desiredSkin) {
        this.scene.remove(existing.rig.root);
        this.peerRigs.delete(peer.uid);
        existing = undefined;
      }

      if (!existing) {
        const rig = buildOnlinePeerModel(
          peer.displayName,
          this.textures.contactShadowMap,
          desiredSkin,
        );
        rig.root.position.set(peer.x, peer.y, peer.z);
        rig.root.rotation.y = peer.yaw;
        rig.cageIndicator.visible = peerCaged;
        this.scene.add(rig.root);
        existing = {
          rig,
          targetX: peer.x,
          targetY: peer.y,
          targetZ: peer.z,
          targetYaw: peer.yaw,
          isCrouching: peer.isCrouching,
          isHidden: peer.isHidden,
          flashlightOn: peer.flashlightOn,
          isCaged: peerCaged,
          skinId: desiredSkin,
          displayName: peer.displayName,
        };
        this.peerRigs.set(peer.uid, existing);
      } else {
        existing.targetX = peer.x;
        existing.targetY = peer.y;
        existing.targetZ = peer.z;
        existing.targetYaw = peer.yaw;
        existing.isCrouching = peer.isCrouching;
        existing.isHidden = peer.isHidden;
        existing.flashlightOn = peer.flashlightOn;
        existing.isCaged = peerCaged;
        existing.rig.cageIndicator.visible = peerCaged;
      }
    }
    this.sim.anyTeammateCaged = anyCaged;
  }

  public getLocalPeerPose(): Omit<OnlinePeerPose, 'uid' | 'displayName'> {
    const p = this.sim.player;
    return {
      x: Number(p.x.toFixed(2)),
      y: Number(p.feetY.toFixed(2)),
      z: Number(p.z.toFixed(2)),
      yaw: Number(p.yaw.toFixed(3)),
      isCrouching: p.isCrouching,
      isHidden: p.isHidden,
      flashlightOn: p.flashlightOn,
      isCaged: p.isCaged,
      isDowned: p.isDowned,
    };
  }

  public getHostRoomSnapshot(): OnlineHostRoomSnapshot {
    const g = this.sim.granny;
    return {
      day: this.sim.day,
      gameMode: this.sim.gameMode,
      outcome: this.sim.outcome,
      escapeRouteUsed: this.sim.escapeRouteUsed,
      granny: {
        x: Number(g.x.toFixed(2)),
        y: Number(g.y.toFixed(2)),
        z: Number(g.z.toFixed(2)),
        yaw: Number(g.yaw.toFixed(3)),
        state: g.state,
        walkPhase: Number(g.walkPhase.toFixed(2)),
        stunTimer: Number(g.stunTimer.toFixed(1)),
      },
      locks: { ...this.sim.locks },
      car: { ...this.sim.car },
      missions: {
        fuseInstalled: this.sim.missions.fuseInstalled,
        safeOpened: this.sim.missions.safeOpened,
        crateOpened: this.sim.missions.crateOpened,
        clockFixed: this.sim.missions.clockFixed,
        boilerFixed: this.sim.missions.boilerFixed,
        chestMelted: this.sim.missions.chestMelted,
        loreFound: this.sim.missions.loreFound,
        easterPortrait: this.sim.missions.easterPortrait,
        easterBellCount: this.sim.missions.easterBellCount,
        easterCompleted: this.sim.missions.easterCompleted,
      },
      openDoorIds: this.sim.doors.filter((d) => d.isOpen).map((d) => d.id),
      pickedItemIds: this.sim.items.filter((it) => it.pickedUp).map((it) => it.uid),
      revealedItemIds: this.sim.items.filter((it) => it.revealed).map((it) => it.uid),
    };
  }

  public applyHostRoomSnapshot(snap: OnlineHostRoomSnapshot): void {
    if (this.onlineRole !== 'client') return;
    this.sim.day = snap.day;
    if (snap.gameMode && snap.gameMode !== this.sim.gameMode) {
      this.sim.gameMode = snap.gameMode;
      this.sim.maxDays = snap.gameMode === 'one_day' ? 1 : 5;
      this.applyAtmosphere(this.sim.difficulty, snap.gameMode);
    }
    this.sim.granny.x = snap.granny.x;
    this.sim.granny.y = snap.granny.y;
    this.sim.granny.z = snap.granny.z;
    this.sim.granny.yaw = snap.granny.yaw;
    this.sim.granny.state = snap.granny.state;
    this.sim.granny.walkPhase = snap.granny.walkPhase;
    this.sim.granny.stunTimer = snap.granny.stunTimer;

    this.sim.locks = { ...snap.locks };
    this.sim.car = { ...snap.car };
    this.sim.missions = {
      ...this.sim.missions,
      ...snap.missions,
    };

    const openSet = new Set(snap.openDoorIds);
    for (const d of this.sim.doors) {
      d.isOpen = openSet.has(d.id);
    }

    const pickedSet = new Set(snap.pickedItemIds);
    const revealedSet = new Set(snap.revealedItemIds);
    for (const it of this.sim.items) {
      if (
        this.sim.player.heldItem !== it.itemId &&
        this.sim.player.secondaryItem !== it.itemId
      ) {
        it.pickedUp = pickedSet.has(it.uid);
      }
      it.revealed = revealedSet.has(it.uid);
    }

    if (snap.outcome !== 'none' && this.sim.gameState !== 'gameover') {
      this.sim.outcome = snap.outcome;
      this.sim.escapeRouteUsed = snap.escapeRouteUsed ?? 'door';
      this.sim.gameState = 'gameover';
      document.exitPointerLock?.();
      document.body.dataset.state = 'gameover';
      this.pushHud(true);
    }
  }

  public applyRemoteRoomEvent(ev: OnlineWorldAction, senderName?: string): void {
    if (ev.type === 'door') {
      const door = this.sim.doors.find((d) => d.id === ev.targetId);
      if (door) {
        door.isOpen = !door.isOpen;
        this.audio.handleEvent({ type: 'door', x: door.x, y: door.y, z: door.z });
      }
    } else if (ev.type === 'unlock') {
      const lid = ev.targetId as keyof SimulationState['locks'];
      if (lid in this.sim.locks) {
        this.sim.locks[lid] = false;
        this.audio.handleEvent({ type: 'unlock' });
      }
    } else if (ev.type === 'car_step') {
      if (ev.targetId === 'battery') this.sim.car.batteryInstalled = true;
      else if (ev.targetId === 'fuel') this.sim.car.fueled = true;
      else if (ev.targetId === 'key') this.sim.car.keyInserted = true;
      else if (ev.targetId === 'garage_door') this.sim.car.garageDoorOpen = true;
      this.audio.handleEvent({
        type: 'car_step',
        carStepId: ev.targetId as 'battery' | 'fuel' | 'key' | 'garage_door',
      });
    } else if (ev.type === 'rescue') {
      const wasLocalCaged = rescueLocalPlayerFromCage(this.sim, senderName);
      this.sim.anyTeammateCaged = false;
      this.audio.handleEvent({ type: 'rescue' });
      if (wasLocalCaged) {
        this.pushHud(true);
      }
    } else if (ev.type === 'ping') {
      const pid = ev.targetId as QuickPingId;
      const meta = QUICK_PING_META[pid];
      if (meta) {
        this.audio.playPingCue(meta.urgent);
        if (ev.x !== undefined && ev.z !== undefined) {
          this.spawnPingBeacon(ev.x, ev.y ?? 0, ev.z, meta.colorHex, meta.shortAr);
        }
      }
    } else if (ev.type === 'pickup') {
      const it = this.sim.items.find((i) => i.uid === ev.targetId || i.itemId === ev.targetId);
      if (it) it.pickedUp = true;
    } else if (ev.type === 'easter_bell') {
      this.sim.missions.easterBellCount = Math.min(3, this.sim.missions.easterBellCount + 1);
      if (this.sim.missions.easterBellCount >= 3) {
        const idol = this.sim.items.find((i) => i.uid === 'item_cursed_idol');
        if (idol) idol.revealed = true;
      }
      this.bellSwingTimer = 2.4;
      this.audio.handleEvent({ type: 'easter_bell' });
    } else if (ev.type === 'mission') {
      if (ev.targetId === 'boiler_unit') {
        this.sim.missions.boilerFixed = true;
        const acid = this.sim.items.find((i) => i.uid === 'item_chemical_acid');
        if (acid) acid.revealed = true;
      } else if (ev.targetId === 'rusted_chest') {
        this.sim.missions.chestMelted = true;
        const cog = this.sim.items.find((i) => i.uid === 'item_clock_cog');
        if (cog) cog.revealed = true;
      } else if (ev.targetId === 'breaker_box') {
        this.sim.missions.fuseInstalled = true;
        this.sim.missions.safeOpened = true;
        const mk = this.sim.items.find((i) => i.uid === 'item_master_key');
        if (mk) mk.revealed = true;
      } else if (ev.targetId === 'nailed_crate') {
        this.sim.missions.crateOpened = true;
        const wc = this.sim.items.find((i) => i.uid === 'item_wire_cutters');
        if (wc) wc.revealed = true;
      } else if (ev.targetId === 'grandfather_clock') {
        this.sim.missions.clockFixed = true;
        const pk = this.sim.items.find((i) => i.uid === 'item_padlock_key');
        if (pk) pk.revealed = true;
      } else if (ev.targetId === 'lore_note') {
        this.sim.missions.loreFound = true;
      } else if (ev.targetId === 'easter_portrait') {
        this.sim.missions.easterPortrait = true;
      } else if (ev.targetId === 'easter_altar') {
        this.sim.missions.easterCompleted = true;
        if (this.sim.difficulty !== 'peaceful') {
          this.sim.granny.state = 'stunned';
          this.sim.granny.stunTimer = 60.0;
        }
      }
      this.audio.handleEvent({ type: 'mission_step' });
    } else if (ev.type === 'stun') {
      this.sim.granny.state = 'stunned';
      this.sim.granny.stunTimer =
        this.sim.gameMode === 'turbo' ? TURBO_STUN_SECONDS : 22.0;
      this.audio.handleEvent({ type: 'granny_stun' });
    } else if (ev.type === 'escape') {
      this.sim.outcome = 'escaped';
      this.sim.escapeRouteUsed =
        ev.route ?? (ev.targetId === 'escape_car' ? 'car' : 'door');
      this.sim.gameState = 'gameover';
      document.exitPointerLock?.();
      document.body.dataset.state = 'gameover';
      this.pushHud(true);
    }
  }

  public setDifficulty(difficulty: Difficulty): void {
    this.sim.difficulty = difficulty;
    this.applyAtmosphere(difficulty, this.sim.gameMode);
    this.pushHud(true);
  }

  public setGameMode(gameMode: GameModeId): void {
    this.sim.gameMode = gameMode;
    this.sim.maxDays = gameMode === 'one_day' ? 1 : 5;
    this.applyAtmosphere(this.sim.difficulty, gameMode);
    this.pushHud(true);
  }

  public setGameState(next: GameState): void {
    if (next === 'paused' || next === 'title' || next === 'gameover') {
      document.exitPointerLock?.();
      this.keysHeld.clear();
      this.justPressed.clear();
    }
    this.sim.gameState = next;
    document.body.dataset.state = next;
    this.pushHud(true);
  }

  public closeLoreReading(): void {
    closeLoreReading(this.sim);
    this.pushHud(true);
  }

  public skipDay5Cutscene(): void {
    skipDay5Cutscene(this.sim);
    if (this.sim.gameState === 'gameover') {
      document.exitPointerLock?.();
      document.body.dataset.state = 'gameover';
    }
    this.pushHud(true);
  }

  public togglePause(): void {
    if (this.sim.gameState === 'playing') {
      this.setGameState('paused');
    } else if (this.sim.gameState === 'paused') {
      this.setGameState('playing');
    }
  }

  public toggleMute(): boolean {
    this.audio.unlock();
    return this.audio.toggleMute();
  }

  public isMuted(): boolean {
    return this.audio.isMuted();
  }

  public triggerActionFromTouch(code: string): void {
    this.audio.unlock();
    this.justPressed.add(code);
  }

  public setVirtualMove(forward: number, right: number): void {
    this.virtualForward = Math.max(-1, Math.min(1, forward));
    this.virtualRight = Math.max(-1, Math.min(1, right));
  }

  private spawnParticles(x: number, y: number, z: number, count: number, speed = 2.4): void {
    for (let i = 0; i < count; i++) {
      const slot = this.particles[this.particleCursor];
      this.particleCursor = (this.particleCursor + 1) % PARTICLE_POOL_SIZE;
      slot.active = true;
      slot.x = x;
      slot.y = y;
      slot.z = z;
      const ang = Math.random() * Math.PI * 2;
      const spd = (0.4 + Math.random() * 0.8) * speed;
      slot.vx = Math.cos(ang) * spd;
      slot.vy = 1.0 + Math.random() * 2.2;
      slot.vz = Math.sin(ang) * spd;
      slot.life = 0;
      slot.maxLife = 0.35 + Math.random() * 0.3;
      slot.size = 0.6 + Math.random() * 0.7;
    }
  }

  private onResize(): void {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    const aspect = w / Math.max(1, h);
    this.camera.aspect = aspect;
    this.camera.fov = computeAdaptiveFov(aspect);
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  }

  private onKeyDown(e: KeyboardEvent): void {
    this.audio.unlock();
    if (!this.keysHeld.has(e.code)) {
      this.justPressed.add(e.code);
    }
    this.keysHeld.add(e.code);

    if (this.sim.gameState === 'playing' && (e.code === 'Escape' || e.code === 'KeyP')) {
      e.preventDefault();
      this.setGameState('paused');
    } else if (this.sim.gameState === 'paused' && (e.code === 'Escape' || e.code === 'KeyP')) {
      e.preventDefault();
      this.setGameState('playing');
    } else if (this.sim.gameState === 'playing' && e.code === 'KeyR' && this.onlineRole === 'solo') {
      this.startNewGame(this.sim.difficulty, 'solo', this.localPerks, this.sim.gameMode);
    }
  }

  private onKeyUp(e: KeyboardEvent): void {
    this.keysHeld.delete(e.code);
  }

  private onWindowBlur(): void {
    this.keysHeld.clear();
    this.justPressed.clear();
    this.virtualForward = 0;
    this.virtualRight = 0;
    this.activeLookPointerId = null;
  }

  private onPointerDown(e: PointerEvent): void {
    this.audio.unlock();
    if (
      this.sim.gameState !== 'playing' ||
      this.sim.readingLore ||
      this.sim.jumpscareTimer > 0 ||
      this.sim.day5CutsceneTimer > 0
    ) {
      return;
    }
    if (this.activeLookPointerId === null) {
      this.activeLookPointerId = e.pointerId;
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;
    }
    // Request pointer lock only for mouse input (never on touch)
    if (e.pointerType === 'mouse') {
      try {
        if (document.pointerLockElement !== this.renderer.domElement) {
          this.renderer.domElement.requestPointerLock?.();
        }
      } catch {
        // fallback drag look already active
      }
    }
  }

  private onPointerMove(e: PointerEvent): void {
    if (
      this.sim.gameState !== 'playing' ||
      this.sim.readingLore ||
      this.sim.jumpscareTimer > 0 ||
      this.sim.day5CutsceneTimer > 0
    ) {
      return;
    }
    const sensitivity = 0.0024;
    if (document.pointerLockElement === this.renderer.domElement) {
      this.pendingYaw -= e.movementX * sensitivity;
      this.pendingPitch -= e.movementY * sensitivity;
    } else if (this.activeLookPointerId === e.pointerId) {
      const dx = e.clientX - this.lastPointerX;
      const dy = e.clientY - this.lastPointerY;
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;
      const mult = e.pointerType === 'touch' ? 1.8 : 1.4;
      this.pendingYaw -= dx * sensitivity * mult;
      this.pendingPitch -= dy * sensitivity * mult;
    }
  }

  private onPointerUp(e: PointerEvent): void {
    if (this.activeLookPointerId === e.pointerId) {
      this.activeLookPointerId = null;
    }
  }

  private readInput(dt: number): SimInput {
    const keyFwd =
      (this.keysHeld.has('KeyW') || this.keysHeld.has('ArrowUp') ? 1 : 0) -
      (this.keysHeld.has('KeyS') || this.keysHeld.has('ArrowDown') ? 1 : 0);
    const keyRight =
      (this.keysHeld.has('KeyD') ? 1 : 0) -
      (this.keysHeld.has('KeyA') ? 1 : 0);

    const fwd = Math.max(-1, Math.min(1, keyFwd + this.virtualForward));
    const right = Math.max(-1, Math.min(1, keyRight + this.virtualRight));

    // ArrowLeft / ArrowRight also turn smoothly for keyboard-only playability!
    const keyTurn =
      (this.keysHeld.has('ArrowLeft') ? 1 : 0) -
      (this.keysHeld.has('ArrowRight') ? 1 : 0);

    const yawDelta = this.pendingYaw + keyTurn * 2.0 * dt;
    const pitchDelta = this.pendingPitch;
    this.pendingYaw = 0;
    this.pendingPitch = 0;

    const interactPressed = this.justPressed.has('KeyE');
    const toggleCrouchPressed =
      this.justPressed.has('KeyC') || this.justPressed.has('ShiftLeft');
    const dropPressed = this.justPressed.has('KeyG');
    const swapPressed = this.justPressed.has('KeyQ');
    const toggleFlashlightPressed = this.justPressed.has('KeyF');

    this.justPressed.clear();

    return {
      moveForward: fwd,
      moveRight: right,
      yawDelta,
      pitchDelta,
      toggleCrouchPressed,
      interactPressed,
      dropPressed,
      swapPressed,
      toggleFlashlightPressed,
    };
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private tick = (): void => {
    if (this.disposed) return;

    const nowMs = performance.now();
    const rawDt = Math.max(0.001, (nowMs - this.lastTickMs) / 1000);
    this.lastTickMs = nowMs;
    const dt = Math.min(rawDt, 0.25);
    const elapsed = (nowMs - this.startTimeMs) / 1000;

    // Flickering fireplace glow
    this.fireLight.intensity =
      (2.3 + Math.sin(elapsed * 9.5) * 0.35 + Math.sin(elapsed * 21.0) * 0.15) *
      this.fireIntensityScale;
    this.emberMesh.scale.y = 0.42 + Math.sin(elapsed * 12) * 0.06;

    if (this.sim.gameState === 'title') {
      this.grannyRig.root.visible = true;
      // Live World Camera Tour showing Main Hallway & Grand Staircase
      const t = elapsed * 0.24;
      this.camera.position.set(
        Math.sin(t) * 1.5,
        2.1 + Math.sin(t * 2) * 0.15,
        3.5 + Math.cos(t * 0.7) * 4.5,
      );
      this.camera.lookAt(0, 1.85, -7.2);
      this.flashlight.intensity = 0;

      // Granny patrols slowly in title background
      this.grannyRig.root.position.set(
        Math.sin(elapsed * 0.55) * 1.6,
        0,
        -1.5 + Math.cos(elapsed * 0.4) * 1.8,
      );
      this.grannyRig.root.rotation.x = 0;
      this.grannyRig.root.rotation.y = elapsed * 0.55 + Math.PI;
      this.grannyRig.leftArmPivot.rotation.x = Math.sin(elapsed * 3) * 0.25;
      this.grannyRig.rightArmPivot.rotation.x = -Math.sin(elapsed * 3) * 0.25;
    } else {
      if (this.sim.gameState === 'playing') {
        const input = this.readInput(dt);
        // Sub-step physics in <= 0.04s chunks so collisions never tunnel even under CPU rendering
        const steps = Math.max(1, Math.ceil(dt / 0.04));
        const subDt = dt / steps;
        for (let s = 0; s < steps; s++) {
          const stepInput: SimInput =
            s === 0
              ? input
              : {
                  ...input,
                  yawDelta: 0,
                  pitchDelta: 0,
                  toggleCrouchPressed: false,
                  interactPressed: false,
                  dropPressed: false,
                  swapPressed: false,
                  toggleFlashlightPressed: false,
                };
          const events = stepSimulation(
            this.sim,
            stepInput,
            subDt,
            this.onlineRole === 'client',
          );

          for (const ev of events) {
            this.audio.handleEvent(ev);
            if (ev.type === 'unlock' && ev.x !== undefined && ev.z !== undefined) {
              this.spawnParticles(ev.x, (ev.y ?? 0) + 1.4, ev.z - 0.3, 18, 3.2);
              if (this.onWorldActionCb && ev.lockId) {
                this.onWorldActionCb({ type: 'unlock', targetId: ev.lockId, x: ev.x, y: ev.y, z: ev.z });
              }
            } else if (ev.type === 'door' && ev.x !== undefined && ev.z !== undefined) {
              if (this.onWorldActionCb) {
                const nearestDoor = this.sim.doors.find(
                  (d) => Math.hypot(d.x - ev.x!, d.z - ev.z!) < 0.25 && Math.abs(d.y - (ev.y ?? 0)) < 1,
                );
                if (nearestDoor) {
                  this.onWorldActionCb({ type: 'door', targetId: nearestDoor.id, x: ev.x, y: ev.y, z: ev.z });
                }
              }
            } else if (ev.type === 'pickup' && ev.itemId) {
              if (this.onWorldActionCb) {
                this.onWorldActionCb({ type: 'pickup', targetId: ev.itemId });
              }
            } else if (ev.type === 'drop' && ev.x !== undefined && ev.z !== undefined) {
              this.spawnParticles(ev.x, (ev.y ?? 0) + 0.25, ev.z, 8, 1.8);
            } else if (ev.type === 'trap_snap' && ev.x !== undefined && ev.z !== undefined) {
              this.spawnParticles(ev.x, (ev.y ?? 0) + 0.15, ev.z, 12, 2.2);
            } else if (ev.type === 'granny_stun' && ev.x !== undefined && ev.z !== undefined) {
              this.spawnParticles(ev.x, ev.y ?? 1.0, ev.z, 22, 3.0);
              if (this.onWorldActionCb) {
                this.onWorldActionCb({ type: 'stun', targetId: 'granny', x: ev.x, y: ev.y, z: ev.z });
              }
            } else if (ev.type === 'easter_bell') {
              this.bellSwingTimer = 2.4;
              if (ev.x !== undefined && ev.z !== undefined) {
                this.spawnParticles(ev.x, (ev.y ?? 4.5) + 0.2, ev.z, 14, 2.2);
              }
              if (this.onWorldActionCb) {
                this.onWorldActionCb({
                  type: 'easter_bell',
                  targetId: 'easter_bell',
                  x: ev.x,
                  y: ev.y,
                  z: ev.z,
                });
              }
            } else if (ev.type === 'mission_step' && ev.x !== undefined && ev.z !== undefined) {
              this.spawnParticles(ev.x, (ev.y ?? 0) + 0.8, ev.z, 20, 3.0);
              if (this.onWorldActionCb && ev.missionId) {
                this.onWorldActionCb({ type: 'mission', targetId: ev.missionId, x: ev.x, y: ev.y, z: ev.z });
              }
            } else if (ev.type === 'car_step' && ev.carStepId) {
              this.spawnParticles(ev.x ?? 16.2, (ev.y ?? 0) + 1.0, ev.z ?? 5.4, 18, 2.8);
              if (this.onWorldActionCb) {
                this.onWorldActionCb({ type: 'car_step', targetId: ev.carStepId, x: ev.x, y: ev.y, z: ev.z });
              }
            } else if (ev.type === 'rescue') {
              this.spawnParticles(ev.x ?? -9.85, (ev.y ?? BASEMENT_Y) + 1.2, ev.z ?? 5.5, 22, 3.2);
              if (this.onWorldActionCb) {
                this.onWorldActionCb({ type: 'rescue', targetId: 'prison_cage', x: ev.x, y: ev.y, z: ev.z });
              }
            } else if (ev.type === 'trap_place' && ev.x !== undefined && ev.z !== undefined) {
              this.spawnParticles(ev.x, (ev.y ?? 0) + 0.2, ev.z, 10, 2.0);
            } else if (ev.type === 'escape' && this.onWorldActionCb) {
              this.onWorldActionCb({
                type: 'escape',
                targetId: ev.route === 'car' ? 'escape_car' : 'front_exit',
                route: ev.route,
              });
            }
          }
        }

        // Release pointer lock cleanly when reading lore or in Day 5 cutscene / gameover
        if (this.sim.readingLore || this.sim.day5CutsceneTimer > 0) {
          document.exitPointerLock?.();
        }

        // Check if escaped or caught on final day -> save best time (skip peaceful mode)
        const postStepState = this.sim.gameState as GameState;
        if (postStepState === 'gameover') {
          document.exitPointerLock?.();
          document.body.dataset.state = 'gameover';
          if (this.sim.outcome === 'escaped' && this.sim.difficulty !== 'peaceful') {
            if (
              this.bestTimeSeconds === null ||
              this.sim.elapsedSeconds < this.bestTimeSeconds
            ) {
              this.bestTimeSeconds = Math.round(this.sim.elapsedSeconds);
              try {
                localStorage.setItem(
                  BEST_TIME_STORAGE_KEY,
                  String(this.bestTimeSeconds),
                );
              } catch {
                // ignore
              }
            }
          }
          this.pushHud(true);
        }

        const grannyDist = Math.hypot(
          this.sim.player.x - this.sim.granny.x,
          (this.sim.player.feetY - this.sim.granny.y) * 1.4,
          this.sim.player.z - this.sim.granny.z,
        );
        this.audio.updateProximityHeartbeat(
          grannyDist,
          elapsed,
          this.sim.difficulty !== 'peaceful' &&
            this.sim.dayTransitionTimer <= 0 &&
            this.sim.jumpscareTimer <= 0 &&
            this.sim.day5CutsceneTimer <= 0 &&
            !this.sim.readingLore &&
            this.sim.granny.state !== 'stunned',
        );
      }

      const p = this.sim.player;
      const g = this.sim.granny;

      // Sync Camera & Granny Pose (Jumpscare Override vs Day 5 Execution vs Gameplay)
      if (this.sim.jumpscareTimer > 0) {
        const jProg = 1 - this.sim.jumpscareTimer / JUMPSCARE_DURATION;
        const faceX = -Math.sin(g.yaw);
        const faceZ = -Math.cos(g.yaw);
        const lungeDist = Math.max(0.56, 0.85 - jProg * 0.28);
        const jShakeX = (Math.random() - 0.5) * 0.09;
        const jShakeY = (Math.random() - 0.5) * 0.09;
        this.camera.position.set(
          g.x + faceX * lungeDist + jShakeX,
          g.y + 1.66 + jShakeY,
          g.z + faceZ * lungeDist,
        );
        this.camera.lookAt(g.x, g.y + 1.66, g.z);
        this.flashlight.intensity = 7.5;

        this.grannyRig.root.position.set(g.x, g.y, g.z);
        this.grannyRig.root.rotation.x = 0;
        this.grannyRig.root.rotation.y = g.yaw + Math.PI;
        (this.grannyRig.leftEye.material as THREE.MeshStandardMaterial).emissiveIntensity = 0.95;
        this.grannyRig.headPivot.rotation.x = Math.sin(elapsed * 32) * 0.14;
        this.grannyRig.headPivot.rotation.z = Math.cos(elapsed * 26) * 0.18;
        this.grannyRig.leftArmPivot.rotation.x = -1.35 + Math.sin(elapsed * 22) * 0.25;
        this.grannyRig.rightArmPivot.rotation.x = -1.9 + Math.sin(jProg * Math.PI * 2.5) * 1.4;
      } else if (this.sim.day5CutsceneTimer > 0) {
        const cProg = 1 - this.sim.day5CutsceneTimer / DAY5_CUTSCENE_DURATION;
        const cShake = cProg > 0.72 ? 0.1 : 0.018;
        this.camera.position.set(
          p.x + (Math.random() - 0.5) * cShake,
          p.y + (Math.random() - 0.5) * cShake,
          p.z,
        );
        this.camera.lookAt(g.x, g.y + 1.55, g.z);
        this.flashlight.intensity = 5.4;

        this.grannyRig.root.position.set(g.x, g.y, g.z);
        this.grannyRig.root.rotation.x = 0;
        this.grannyRig.root.rotation.y = g.yaw + Math.PI;
        (this.grannyRig.leftEye.material as THREE.MeshStandardMaterial).emissiveIntensity = 0.65;
        this.grannyRig.headPivot.rotation.x = 0.18;
        this.grannyRig.headPivot.rotation.z = Math.sin(elapsed * 3) * 0.08;
        this.grannyRig.leftArmPivot.rotation.x = -0.35;
        if (cProg < 0.78) {
          // Slowly raises nailed bat high over player
          this.grannyRig.rightArmPivot.rotation.x = -0.3 - (cProg / 0.78) * 2.1;
        } else {
          // Violent strike downward at climax!
          const strikeT = (cProg - 0.78) / 0.22;
          this.grannyRig.rightArmPivot.rotation.x = -2.4 + strikeT * 3.1;
        }
      } else {
        // Normal First-Person Camera with Bob & Trauma Shake
        const bobY = p.isHidden ? 0 : Math.sin(p.bobPhase * 2) * 0.045;
        const shake = this.sim.trauma * this.sim.trauma;
        const shakeX = (Math.random() - 0.5) * shake * 0.16;
        const shakeY = (Math.random() - 0.5) * shake * 0.16;

        this.camera.position.set(p.x + shakeX, p.y + bobY + shakeY, p.z);
        this.camera.rotation.y = p.yaw + (Math.random() - 0.5) * shake * 0.08;
        this.camera.rotation.x = p.pitch + (Math.random() - 0.5) * shake * 0.08;
        this.flashlight.intensity = p.flashlightOn ? this.flashlightMaxIntensity : 0;

        // Sync Granny Visual Rig (hidden in Peaceful mode)
        this.grannyRig.root.visible = this.sim.difficulty !== 'peaceful';
        this.grannyRig.root.rotation.y = g.yaw + Math.PI;
        this.grannyRig.headPivot.rotation.z = 0;
        if (g.state === 'stunned') {
          this.grannyRig.root.position.set(g.x, g.y + 0.28, g.z);
          this.grannyRig.root.rotation.x = Math.PI * 0.48;
          this.grannyRig.leftArmPivot.rotation.x = -0.3;
          this.grannyRig.rightArmPivot.rotation.x = 0.25;
          this.grannyRig.torsoPivot.rotation.z = 0;
          (this.grannyRig.leftEye.material as THREE.MeshStandardMaterial).emissiveIntensity = 0.05;
        } else {
          this.grannyRig.root.position.set(g.x, g.y, g.z);
          this.grannyRig.root.rotation.x = 0;
          (this.grannyRig.leftEye.material as THREE.MeshStandardMaterial).emissiveIntensity = 0.28;
          const swing = Math.sin(g.walkPhase) * 0.38;
          this.grannyRig.leftArmPivot.rotation.x = swing;
          if (g.state === 'attack_windup') {
            this.grannyRig.rightArmPivot.rotation.x = -1.65;
            this.grannyRig.headPivot.rotation.x = -0.25;
          } else {
            this.grannyRig.rightArmPivot.rotation.x = -swing * 0.7 - 0.25;
            this.grannyRig.headPivot.rotation.x = Math.sin(elapsed * 2.2) * 0.08;
          }
          this.grannyRig.torsoPivot.rotation.z = Math.sin(g.walkPhase * 0.5) * 0.05;
        }
      }

      // Sync Doors & Front Exit Locks
      for (const d of this.sim.doors) {
        if (d.isFrontExit) {
          this.frontDoorRig.plankLock.visible = this.sim.locks.plank;
          this.frontDoorRig.wireLock.visible = this.sim.locks.wire;
          this.frontDoorRig.padlockLock.visible = this.sim.locks.padlock;
          this.frontDoorRig.masterLock.visible = this.sim.locks.master;
          this.frontDoorRig.leftLeaf.rotation.y = -d.openProgress * 1.4;
          this.frontDoorRig.rightLeaf.rotation.y = d.openProgress * 1.4;
        } else {
          const pivot = this.doorPivots.get(d.id);
          if (pivot) {
            pivot.rotation.y = d.openProgress * (Math.PI * 0.48) * d.hingeSign;
          }
        }
      }

      // Sync Mission Prop Animations (Floor 0, Floor 1 & Basement)
      const mLerp = Math.min(1, dt * 6);
      if (this.sim.missions.fuseInstalled) {
        this.missionRigs.breakerLedMat.color.setHex(0x22c55e);
        this.missionRigs.breakerLedMat.emissive.setHex(0x16a34a);
        this.missionRigs.breakerLeverPivot.rotation.z += (-0.55 - this.missionRigs.breakerLeverPivot.rotation.z) * mLerp;
      } else {
        this.missionRigs.breakerLedMat.color.setHex(0xff2e2e);
        this.missionRigs.breakerLedMat.emissive.setHex(0xff2222);
        this.missionRigs.breakerLeverPivot.rotation.z = 0.65;
      }
      const targetSafeRot = this.sim.missions.safeOpened ? -1.75 : 0;
      this.missionRigs.safeDoorPivot.rotation.y += (targetSafeRot - this.missionRigs.safeDoorPivot.rotation.y) * mLerp;

      const targetCrateRot = this.sim.missions.crateOpened ? -1.45 : 0;
      this.missionRigs.crateLidPivot.rotation.z += (targetCrateRot - this.missionRigs.crateLidPivot.rotation.z) * mLerp;

      this.missionRigs.clockPendulumPivot.rotation.z = this.sim.missions.clockFixed
        ? Math.sin(elapsed * 3.5) * 0.22
        : 0.12;
      const targetDrawerX = this.sim.missions.clockFixed ? 0.56 : 0.2;
      this.missionRigs.clockDrawerGroup.position.x += (targetDrawerX - this.missionRigs.clockDrawerGroup.position.x) * mLerp;

      this.missionRigs.boilerValveRig.visible = this.sim.missions.boilerFixed;
      if (this.sim.missions.boilerFixed) {
        this.missionRigs.boilerValveRig.rotation.x += dt * 3.2;
      }
      this.missionRigs.boilerSteamMesh.visible = !this.sim.missions.boilerFixed;
      if (!this.sim.missions.boilerFixed) {
        const sPulse = 0.9 + Math.sin(elapsed * 14) * 0.15;
        this.missionRigs.boilerSteamMesh.scale.set(sPulse, 1 + Math.cos(elapsed * 11) * 0.12, sPulse);
      }
      const targetChestRot = this.sim.missions.chestMelted ? -1.35 : 0;
      this.missionRigs.chestLidPivot.rotation.z += (targetChestRot - this.missionRigs.chestLidPivot.rotation.z) * mLerp;

      // Garage Rolling Shutter, Vintage Car Hood/Headlights, and Basement Prison Cage Gate
      const targetShutterY = this.sim.car.garageDoorOpen ? 2.75 : 0;
      this.missionRigs.garageShutterGroup.position.y +=
        (targetShutterY - this.missionRigs.garageShutterGroup.position.y) * mLerp;
      if (this.sim.car.garageDoorOpen) {
        this.missionRigs.garageSwitchLedMat.color.setHex(0x22c55e);
        this.missionRigs.garageSwitchLedMat.emissive.setHex(0x16a34a);
      } else {
        this.missionRigs.garageSwitchLedMat.color.setHex(0xff2e2e);
        this.missionRigs.garageSwitchLedMat.emissive.setHex(0xff2222);
      }

      const targetHoodX = this.sim.car.batteryInstalled ? 0 : -0.38;
      this.missionRigs.carHoodPivot.rotation.x +=
        (targetHoodX - this.missionRigs.carHoodPivot.rotation.x) * mLerp;
      this.missionRigs.carHeadlightMat.emissiveIntensity =
        this.sim.car.batteryInstalled && this.sim.car.keyInserted ? 1.55 : 0.05;

      const someoneCaged = this.sim.player.isCaged || this.sim.anyTeammateCaged;
      const targetCageY = someoneCaged ? 0 : -Math.PI * 0.48;
      this.missionRigs.cageDoorPivot.rotation.y +=
        (targetCageY - this.missionRigs.cageDoorPivot.rotation.y) * mLerp;
      this.missionRigs.cagePadlockMat.emissiveIntensity = someoneCaged
        ? 0.4 + Math.abs(Math.sin(elapsed * 5)) * 0.9
        : 0.1;

      // Sync Hard Secret Easter Egg Rigs (Portrait, Attic Bell, Basement Ritual Altar)
      const targetPortraitRot = this.sim.missions.easterPortrait ? 0.16 : 0;
      this.missionRigs.easterPortraitPivot.rotation.z +=
        (targetPortraitRot - this.missionRigs.easterPortraitPivot.rotation.z) * mLerp;
      this.missionRigs.easterPortraitEyeMat.emissiveIntensity =
        this.sim.missions.easterPortrait
          ? 1.45
          : 0.12 + Math.max(0, Math.sin(elapsed * 1.8)) * 0.12;

      if (this.bellSwingTimer > 0) {
        this.bellSwingTimer = Math.max(0, this.bellSwingTimer - dt);
        this.missionRigs.easterBellPivot.rotation.z =
          Math.sin(elapsed * 18) * 0.42 * (this.bellSwingTimer / 2.4);
      } else {
        this.missionRigs.easterBellPivot.rotation.z *= Math.max(0, 1 - dt * 5);
      }

      this.missionRigs.easterAltarIdolGroup.visible = this.sim.missions.easterCompleted;
      this.missionRigs.easterAltarGlowMat.emissiveIntensity = this.sim.missions.easterCompleted
        ? 1.55 + Math.sin(elapsed * 4) * 0.35
        : 0.25;

      // Update 3D Quick-Ping Beacons
      for (let i = this.pingBeacons.length - 1; i >= 0; i--) {
        const b = this.pingBeacons[i];
        b.timer -= dt;
        b.group.rotation.y += dt * 1.4;
        if (b.timer <= 0) {
          this.scene.remove(b.group);
          this.pingBeacons.splice(i, 1);
        }
      }

      // Sync World Items
      for (const it of this.sim.items) {
        const m = this.itemMeshes.get(it.uid);
        if (m) {
          m.visible = !it.pickedUp && it.revealed;
          m.position.set(it.x, it.y + Math.sin(elapsed * 2.2) * 0.015, it.z);
          m.rotation.y = elapsed * 0.7;
        }
      }

      // Sync Dynamic Bear Traps (create newly placed traps + remove recycled ones)
      const activeTrapIds = new Set(this.sim.traps.map((t) => t.id));
      for (const [id, mesh] of this.trapMeshes.entries()) {
        if (!activeTrapIds.has(id)) {
          this.scene.remove(mesh);
          this.trapMeshes.delete(id);
        }
      }
      for (const tr of this.sim.traps) {
        let m = this.trapMeshes.get(tr.id);
        if (!m) {
          m = buildBearTrapMesh();
          m.position.set(tr.x, tr.y, tr.z);
          this.scene.add(m);
          this.trapMeshes.set(tr.id, m);
        }
        m.scale.setScalar(tr.triggered ? 0.85 : 1.0);
      }

      // Smoothly interpolate Online Co-op Companions inside the mansion
      for (const entry of this.peerRigs.values()) {
        entry.rig.root.visible = !entry.isHidden;
        const pLerp = Math.min(1, dt * 10);
        entry.rig.root.position.x += (entry.targetX - entry.rig.root.position.x) * pLerp;
        entry.rig.root.position.y += (entry.targetY - entry.rig.root.position.y) * pLerp;
        entry.rig.root.position.z += (entry.targetZ - entry.rig.root.position.z) * pLerp;
        entry.rig.root.rotation.y = entry.targetYaw;
        entry.rig.root.scale.y = entry.isCrouching ? 0.72 : 1.0;
        entry.rig.flashlightCone.visible = entry.flashlightOn && !entry.isCaged;
        if (entry.isCaged) {
          entry.rig.cageIndicator.rotation.y += dt * 2.4;
        }
      }

      this.pushHud(false);
    }

    // Update Pooled Particles (Zero GC)
    let particlesDirty = false;
    for (let i = 0; i < PARTICLE_POOL_SIZE; i++) {
      const slot = this.particles[i];
      if (!slot.active) continue;
      particlesDirty = true;
      slot.life += dt;
      if (slot.life >= slot.maxLife) {
        slot.active = false;
        _dummyMatrix.makeScale(0, 0, 0);
        this.particleMesh.setMatrixAt(i, _dummyMatrix);
      } else {
        slot.vy -= 7.5 * dt;
        slot.x += slot.vx * dt;
        slot.y = Math.max(0.03, slot.y + slot.vy * dt);
        slot.z += slot.vz * dt;
        const s = slot.size * (1 - slot.life / slot.maxLife);
        _dummyPos.set(slot.x, slot.y, slot.z);
        _dummyQuat.setFromAxisAngle(
          _dummyPos.set(0, 1, 0),
          slot.life * 6,
        );
        _dummyPos.set(slot.x, slot.y, slot.z);
        _dummyScale.set(s, s, s);
        _dummyMatrix.compose(_dummyPos, _dummyQuat, _dummyScale);
        this.particleMesh.setMatrixAt(i, _dummyMatrix);
      }
    }
    if (particlesDirty) {
      this.particleMesh.instanceMatrix.needsUpdate = true;
    }

    this.renderer.render(this.scene, this.camera);

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  private pushHud(force: boolean): void {
    const now = performance.now();
    if (!force && now - this.lastHudPush < 100) return;
    this.lastHudPush = now;
    this.onHudUpdate(getHudSnapshot(this.sim, this.bestTimeSeconds));
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    window.removeEventListener('resize', this.handleResizeBound);
    window.removeEventListener('keydown', this.handleKeyDownBound);
    window.removeEventListener('keyup', this.handleKeyUpBound);
    window.removeEventListener('blur', this.handleBlurBound);
    this.renderer.domElement.removeEventListener('pointerdown', this.handlePointerDownBound);
    window.removeEventListener('pointermove', this.handlePointerMoveBound);
    window.removeEventListener('pointerup', this.handlePointerUpBound);
    window.removeEventListener('pointercancel', this.handlePointerUpBound);
    this.textures.dispose();
    this.audio.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
