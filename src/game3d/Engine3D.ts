import * as THREE from 'three';
import { audioManager } from '../audio/AudioManager';
import { gameStorage } from '../storage/gameStorage';
import { GameHUDStats, GameScreen } from '../types/game';
import { RunnerCallbacks, RunnerEngine } from '../types/engine';
import { CHARACTERS, CharacterDef, DEFAULT_PREFS, GamePrefs, LEVELS, LevelDef } from './data';

/**
 * 3D runner engine (Three.js). The player stays at z = 0 and the world scrolls toward +Z.
 * Two cameras: 'behind' = 3 lanes (Subway-style), 'side' = classic single-lane side view.
 */
const LANE_W = 2.3;
const GRAVITY = 32;
const JUMP_V = 12.2;
const SLIDE_T = 0.7;
const SPAWN_Z = -85;
const DESPAWN_Z = 10;
const DECOR_N = 26;
const DECOR_RANGE = 130;
const STRIPE_N = 30;
const STRIPE_GAP = 5;
const PATH_W = LANE_W * 3 + 1;
const SIDE_HALF_W = 10;     // side camera: visible width = 20 units
const SIDE_GROUND = 0.3;    // ground sits 30% up from the bottom of the screen
const SIDE_SPEED_MUL = 0.8; // more reaction time in the narrow side view

type ObsKind = 'crate' | 'low' | 'bar' | 'wall';
interface Obs { kind: ObsKind; mesh: THREE.Object3D; x: number; z: number; hw: number; hd: number; yMin: number; yMax: number }
interface CoinObj { mesh: THREE.Mesh; x: number; y: number; z: number }
interface Mover { obj: THREE.Object3D }
interface Rig { root: THREE.Group; legs: THREE.Object3D[]; arms: THREE.Object3D[]; tail: THREE.Object3D }

const rand = (a: number, b: number): number => a + Math.random() * (b - a);

export class Engine3D implements RunnerEngine {
  private canvas: HTMLCanvasElement | null = null;
  private renderer: THREE.WebGLRenderer | null = null;
  private scene = new THREE.Scene();
  private persp = new THREE.PerspectiveCamera(62, 9 / 16, 0.1, 160);
  private ortho = new THREE.OrthographicCamera(-5, 15, 10, -10, 0.1, 120);
  private cam: THREE.Camera = this.persp;
  private lookAtV = new THREE.Vector3(0, 1.3, -9);
  private raf: number | null = null;
  private last = 0;
  private cb: RunnerCallbacks;
  private onFatal: (e: unknown) => void;

  private mats = new Map<number, THREE.MeshLambertMaterial>();
  private prefs: GamePrefs;
  private level: LevelDef = LEVELS[0];
  private char: CharacterDef = CHARACTERS[0];
  private rig: Rig | null = null;
  private shadow: THREE.Mesh | null = null;
  private laneLines: THREE.Mesh[] = [];
  private sun: THREE.Mesh | null = null;
  private decor: Mover[] = [];
  private stripes: Mover[] = [];
  private obstacles: Obs[] = [];
  private coins: CoinObj[] = [];
  private coinGeo: THREE.BufferGeometry | null = null;
  private coinMat: THREE.MeshLambertMaterial | null = null;

  private screen: GameScreen = 'MENU';
  private attached = false;
  private dirty = true;
  private time = 0;
  private phase = 0;
  // run state
  private speed = 13;
  private dist = 0;
  private spawnGap = 26;
  private lane = 1;
  private px = 0;
  private y = 0;
  private vy = 0;
  private grounded = true;
  private slideT = 0;
  private slideQueued = false;
  private jumpBuf = 0;
  private coinsRun = 0;
  private coinBonus = 0;
  private dying = false;
  private dyingT = 0;
  private ended = false;
  private shakeT = 0;
  private best = 0;
  private totalCoins = 0;
  private isNewBest = false;
  private lastHUD = 0;

  constructor(callbacks: RunnerCallbacks, onFatal: (e: unknown) => void) {
    this.cb = callbacks;
    this.onFatal = onFatal;
    const saved = gameStorage.load();
    this.best = saved.bestScore;
    this.totalCoins = saved.totalCoins;
    this.prefs = {
      characterId: saved.characterId ?? DEFAULT_PREFS.characterId,
      levelId: saved.levelId ?? DEFAULT_PREFS.levelId,
      cameraMode: saved.cameraMode ?? DEFAULT_PREFS.cameraMode,
    };
  }

  // ---------------------------------------------------------------- lifecycle
  public attachCanvas(canvas: HTMLCanvasElement): void {
    try {
      this.canvas = canvas;
      this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
      this.buildWorld();
      this.attached = true;
      this.resizeCanvas();
      this.last = performance.now();
      this.raf = requestAnimationFrame(this.loop);
    } catch (e) {
      this.onFatal(e);
    }
  }

  public detachCanvas(): void {
    this.stopLoop();
    this.attached = false;
    this.clearWorld();
    this.renderer?.dispose();
    this.renderer = null;
    this.canvas = null;
  }

  public resizeCanvas(): void {
    if (!this.renderer || !this.canvas) return;
    const w = Math.max(1, this.canvas.clientWidth);
    const h = Math.max(1, this.canvas.clientHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(w, h, false);
    const aspect = w / h;
    this.persp.aspect = aspect;
    this.persp.updateProjectionMatrix();
    // Side view: orthographic, player at 25% from the left, ground at 30% from the bottom.
    const visH = (SIDE_HALF_W * 2) / aspect;
    this.ortho.left = -SIDE_HALF_W * 0.5;
    this.ortho.right = SIDE_HALF_W * 1.5;
    this.ortho.top = (1 - SIDE_GROUND) * visH;
    this.ortho.bottom = -SIDE_GROUND * visH;
    this.ortho.updateProjectionMatrix();
  }

  private stopLoop(): void {
    if (this.raf !== null) cancelAnimationFrame(this.raf);
    this.raf = null;
  }

  private loop = (now: number): void => {
    this.raf = requestAnimationFrame(this.loop);
    try {
      const dt = Math.min(0.05, (now - this.last) / 1000);
      this.last = now;
      this.update(dt);
      this.renderer?.render(this.scene, this.cam);
    } catch (e) {
      this.stopLoop();
      this.onFatal(e);
    }
  };

  // ---------------------------------------------------------------- public API
  public setPrefs(p: GamePrefs): void {
    this.prefs = { ...p };
    this.dirty = true;
    if (this.attached && this.screen !== 'PLAYING') this.buildWorld();
  }

  public setScreen(next: GameScreen): void {
    this.screen = next;
    if (next === 'MENU') {
      if (this.dirty) this.buildWorld();
      this.resetRun();
      audioManager.stopMusic();
    } else if (next === 'PAUSED') {
      audioManager.stopMusic();
    } else if (next === 'PLAYING') {
      this.last = performance.now();
      audioManager.startMusic();
    }
    this.pushHUD(true);
  }

  public startNewRun(): void {
    if (this.dirty) this.buildWorld();
    this.resetRun();
    const saved = gameStorage.load();
    this.best = saved.bestScore;
    this.totalCoins = saved.totalCoins;
    this.screen = 'PLAYING';
    this.last = performance.now();
    audioManager.unlock();
    audioManager.startMusic();
    this.pushHUD(true);
  }

  public handleJumpInput(): void {
    if (this.screen !== 'PLAYING' || this.dying) return;
    this.jumpBuf = 0.12;
  }

  public handleSlideInput(): void {
    if (this.screen !== 'PLAYING' || this.dying) return;
    if (this.grounded) {
      this.slideT = SLIDE_T;
      audioManager.playSlide();
    } else {
      this.vy = Math.min(this.vy, -20); // fast fall, slide on landing
      this.slideQueued = true;
    }
  }

  public handleMoveInput(dir: -1 | 1): void {
    if (this.screen !== 'PLAYING' || this.dying || this.prefs.cameraMode !== 'behind') return;
    this.lane = Math.max(0, Math.min(2, this.lane + dir));
  }

  public getStats(): GameHUDStats {
    const score = this.score();
    return {
      score,
      bestScore: Math.max(this.best, score),
      coinsThisRun: this.coinsRun,
      totalCoins: this.totalCoins + (this.ended ? 0 : this.coinsRun),
      speedMultiplier: Number((this.speed / this.level.baseSpeed).toFixed(1)),
      isNewBest: this.isNewBest,
    };
  }

  private score(): number {
    return Math.floor(this.dist * 1.2 + this.coinBonus);
  }

  private pushHUD(force = false): void {
    const now = performance.now();
    if (!force && now - this.lastHUD < 70) return;
    this.lastHUD = now;
    this.cb.onHUDUpdate(this.getStats());
  }

  // ---------------------------------------------------------------- world building
  private mat(color: number): THREE.MeshLambertMaterial {
    let m = this.mats.get(color);
    if (!m) { m = new THREE.MeshLambertMaterial({ color }); this.mats.set(color, m); }
    return m;
  }

  private clearWorld(): void {
    this.scene.traverse((o) => { const g = (o as THREE.Mesh).geometry; if (g) g.dispose(); });
    this.scene.clear();
    this.mats.forEach((m) => m.dispose());
    this.mats.clear();
    this.coinMat?.dispose();
    this.coinGeo?.dispose();
    this.coinMat = null;
    this.coinGeo = null;
    this.decor = []; this.stripes = []; this.obstacles = []; this.coins = []; this.laneLines = [];
    this.rig = null; this.shadow = null; this.sun = null;
  }

  private buildWorld(): void {
    this.clearWorld();
    this.dirty = false;
    const lv = (this.level = LEVELS.find((l) => l.id === this.prefs.levelId) ?? LEVELS[0]);
    this.char = CHARACTERS.find((c) => c.id === this.prefs.characterId) ?? CHARACTERS[0];
    const behind = this.prefs.cameraMode === 'behind';
    const sc = this.scene;

    sc.background = new THREE.Color(lv.sky);
    sc.fog = new THREE.Fog(lv.fog, 30, 105);
    sc.add(new THREE.HemisphereLight(0xffffff, lv.ground, lv.id === 'night' ? 0.55 : 1.0));
    const dl = new THREE.DirectionalLight(0xffffff, lv.id === 'night' ? 0.4 : 0.85);
    dl.position.set(6, 12, 8);
    sc.add(dl);

    const floor = new THREE.Mesh(new THREE.PlaneGeometry(220, 280), this.mat(lv.ground));
    floor.rotation.x = -Math.PI / 2; floor.position.set(0, -0.02, -90);
    sc.add(floor);
    const path = new THREE.Mesh(new THREE.BoxGeometry(PATH_W, 14, 280), this.mat(lv.path));
    path.position.set(0, -7, -90);
    sc.add(path);

    for (let i = 0; i < STRIPE_N; i++) {
      const s = new THREE.Mesh(new THREE.BoxGeometry(PATH_W + 0.06, 14.02, 0.3), this.mat(lv.stripe));
      s.position.set(0, -6.99, 10 - i * STRIPE_GAP);
      sc.add(s);
      this.stripes.push({ obj: s });
    }
    for (const x of [-LANE_W / 2, LANE_W / 2]) {
      const l = new THREE.Mesh(
        new THREE.BoxGeometry(0.08, 0.03, 280),
        new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.3 })
      );
      l.position.set(x, 0.02, -90);
      l.visible = behind;
      sc.add(l);
      this.laneLines.push(l);
    }

    this.sun = new THREE.Mesh(new THREE.CircleGeometry(lv.id === 'night' ? 4 : 5, 24), new THREE.MeshBasicMaterial({ color: lv.id === 'night' ? 0xe8eeff : 0xfff3b0, fog: false }));
    this.sun.position.set(behind ? 14 : -46, behind ? 26 : 14, behind ? -120 : -4);
    this.sun.rotation.y = behind ? 0 : Math.PI / 2; // face the side camera
    sc.add(this.sun);

    for (let i = 0; i < DECOR_N; i++) {
      const g = this.makeDecor();
      this.placeDecor(g, -(i / DECOR_N) * DECOR_RANGE + 8);
      sc.add(g);
      this.decor.push({ obj: g });
    }

    this.rig = this.makeCharacter(this.char);
    sc.add(this.rig.root);
    this.shadow = new THREE.Mesh(new THREE.CircleGeometry(0.6, 16), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.35 }));
    this.shadow.rotation.x = -Math.PI / 2;
    sc.add(this.shadow);

    this.cam = behind ? this.persp : this.ortho;
    this.persp.position.set(0, 3.9, 6.8);
    this.lookAtV.set(0, 1.3, -9);
    if (!behind) { this.ortho.position.set(20, 0, 0); this.ortho.lookAt(0, 0, 0); }
    this.resetRun();
  }

  private placeDecor(g: THREE.Object3D, z: number): void {
    const behind = this.prefs.cameraMode === 'behind';
    const side = behind ? (Math.random() < 0.5 ? -1 : 1) : -1; // keep the side camera's view clear
    g.position.set(side * (PATH_W / 2 + 1.2 + Math.random() * 9), 0, z);
    g.scale.setScalar(0.8 + Math.random() * 0.9);
  }

  private makeDecor(): THREE.Group {
    const lv = this.level;
    const g = new THREE.Group();
    const part = (geo: THREE.BufferGeometry, color: number, x: number, y: number, z = 0): THREE.Mesh => {
      const m = new THREE.Mesh(geo, this.mat(color)); m.position.set(x, y, z); g.add(m); return m;
    };
    if (lv.decor === 'cactus') {
      part(new THREE.CylinderGeometry(0.3, 0.36, 2.6, 8), lv.decorA, 0, 1.3);
      part(new THREE.BoxGeometry(0.25, 0.9, 0.25), lv.decorA, 0.6, 1.6);
      part(new THREE.BoxGeometry(0.55, 0.25, 0.25), lv.decorA, 0.35, 1.15);
    } else {
      part(new THREE.CylinderGeometry(0.22, 0.32, 1.6, 7), lv.decorB, 0, 0.8);
      part(new THREE.ConeGeometry(1.2, 2.2, 7), lv.decorA, 0, 2.4);
      part(new THREE.ConeGeometry(0.9, 1.8, 7), lv.decorA, 0, 3.6);
      if (lv.decor === 'snowpine') part(new THREE.ConeGeometry(0.5, 0.9, 7), 0xffffff, 0, 4.5);
      if (lv.decor === 'night' && Math.random() < 0.5) {
        const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffe9a0 }));
        lamp.position.set(1.0, 1.4, 0); g.add(lamp);
      }
    }
    return g;
  }

  private makeCharacter(c: CharacterDef): Rig {
    const root = new THREE.Group();
    const add = (parent: THREE.Object3D, geo: THREE.BufferGeometry, color: number, x = 0, y = 0, z = 0): THREE.Mesh => {
      const m = new THREE.Mesh(geo, this.mat(color)); m.position.set(x, y, z); parent.add(m); return m;
    };
    add(root, new THREE.CapsuleGeometry(0.34, 0.5, 4, 10), c.body, 0, 0.98, 0);
    const belly = add(root, new THREE.SphereGeometry(0.26, 10, 8), c.belly, 0, 0.98, -0.2);
    belly.scale.set(1, 1.35, 0.55);

    const head = new THREE.Group();
    head.position.set(0, 1.68, 0);
    root.add(head);
    add(head, new THREE.SphereGeometry(0.4, 14, 12), c.body);
    const snout = add(head, new THREE.ConeGeometry(0.16, 0.42, 10), c.belly, 0, -0.08, -0.42);
    snout.rotation.x = -Math.PI / 2;
    add(head, new THREE.SphereGeometry(0.06, 8, 6), 0x1a1210, 0, -0.04, -0.63);
    for (const s of [-1, 1]) {
      add(head, new THREE.SphereGeometry(0.06, 8, 6), 0x1a1210, s * 0.15, 0.06, -0.34);
      const ear = add(head, new THREE.ConeGeometry(0.15, c.earLen, 4), c.body, s * 0.24, 0.5, 0.02);
      ear.rotation.z = -s * 0.15;
      const inner = add(head, new THREE.ConeGeometry(0.08, c.earLen * 0.6, 4), c.dark, s * 0.24, 0.47, -0.05);
      inner.rotation.z = -s * 0.15;
    }
    if (c.mask) add(head, new THREE.BoxGeometry(0.66, 0.15, 0.12), c.dark, 0, 0.06, -0.3);

    // Tail points back (+Z) and up
    const tail = new THREE.Group();
    tail.position.set(0, 0.8, 0.3);
    root.add(tail);
    const len = c.tailLen + 0.3;
    const dy = Math.cos(1.1), dz = Math.sin(1.1);
    const tb = add(tail, new THREE.CapsuleGeometry(0.15, c.tailLen, 4, 8), c.body, 0, dy * len * 0.5, dz * len * 0.5);
    tb.rotation.x = 1.1;
    add(tail, new THREE.SphereGeometry(0.17, 8, 6), c.tip, 0, dy * len, dz * len);

    const legs: THREE.Object3D[] = [];
    const arms: THREE.Object3D[] = [];
    for (const s of [-1, 1]) {
      const leg = new THREE.Group();
      leg.position.set(s * 0.14, 0.55, 0);
      root.add(leg);
      add(leg, new THREE.BoxGeometry(0.2, 0.55, 0.24), c.dark, 0, -0.27, 0);
      legs.push(leg);
      const arm = new THREE.Group();
      arm.position.set(s * 0.42, 1.28, 0);
      root.add(arm);
      add(arm, new THREE.BoxGeometry(0.14, 0.5, 0.16), c.body, 0, -0.22, 0);
      arms.push(arm);
    }
    root.scale.setScalar(c.scale);
    return { root, legs, arms, tail };
  }

  private makeObstacle(kind: ObsKind): Omit<Obs, 'x' | 'z' | 'kind'> {
    const lv = this.level;
    const g = new THREE.Group();
    const box = (w: number, h: number, d: number, col: number, x: number, y: number): void => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), this.mat(col));
      m.position.set(x, y, 0); g.add(m);
    };
    if (kind === 'crate') {
      box(1.5, 1.3, 1.4, lv.obsA, 0, 0.65); box(1.56, 0.16, 1.46, lv.obsB, 0, 0.65);
      return { mesh: g, hw: 0.75, hd: 0.7, yMin: 0, yMax: 1.3 };
    }
    if (kind === 'low') {
      box(2.0, 0.6, 0.6, lv.obsA, 0, 0.3); box(0.2, 0.8, 0.3, lv.obsB, -0.8, 0.4); box(0.2, 0.8, 0.3, lv.obsB, 0.8, 0.4);
      return { mesh: g, hw: 1.0, hd: 0.3, yMin: 0, yMax: 0.8 };
    }
    if (kind === 'bar') { // overhead gate: slide under it
      box(0.25, 3.4, 0.4, lv.obsB, -1.0, 1.7); box(0.25, 3.4, 0.4, lv.obsB, 1.0, 1.7); box(2.25, 2.25, 0.45, lv.obsA, 0, 2.275);
      return { mesh: g, hw: 1.1, hd: 0.25, yMin: 1.15, yMax: 3.4 };
    }
    box(1.8, 3.2, 0.8, lv.obsA, 0, 1.6); box(1.86, 0.2, 0.86, lv.obsB, 0, 2.6); // wall: change lane
    return { mesh: g, hw: 0.9, hd: 0.4, yMin: 0, yMax: 3.2 };
  }

  // ---------------------------------------------------------------- run logic
  private resetRun(): void {
    for (const o of this.obstacles) this.disposeObj(o.mesh);
    for (const c of this.coins) this.scene.remove(c.mesh);
    this.obstacles = []; this.coins = [];
    this.speed = this.level.baseSpeed;
    this.dist = 0; this.spawnGap = 26;
    this.lane = 1; this.px = 0; this.y = 0; this.vy = 0; this.grounded = true;
    this.slideT = 0; this.slideQueued = false; this.jumpBuf = 0;
    this.coinsRun = 0; this.coinBonus = 0;
    this.dying = false; this.dyingT = 0; this.ended = false; this.shakeT = 0; this.isNewBest = false;
  }

  private disposeObj(o: THREE.Object3D): void {
    this.scene.remove(o);
    o.traverse((c) => { const g = (c as THREE.Mesh).geometry; if (g) g.dispose(); });
  }

  private update(dt: number): void {
    this.time += dt;
    const side = this.prefs.cameraMode === 'side';
    const playing = this.screen === 'PLAYING';
    let sp = 0;
    if (this.screen === 'MENU') sp = this.level.baseSpeed * 0.5;
    else if (playing) {
      if (!this.dying) { this.speed = Math.min(this.level.maxSpeed, this.speed + this.level.accel * dt); sp = this.speed; }
      else sp = this.speed * Math.max(0, 1 - this.dyingT * 2.2);
    }
    sp *= side ? SIDE_SPEED_MUL : 1;
    const move = sp * dt;
    this.scrollWorld(move, dt);

    if (playing && !this.dying) {
      this.stepPlayer(dt);
      this.dist += move;
      this.spawnGap -= move;
      if (this.spawnGap <= 0) this.spawn();
      this.collide();
      this.pushHUD();
    } else if (this.dying) {
      this.dyingT += dt;
      if (this.dyingT > 0.9 && !this.ended) this.finish();
    }
    this.animatePlayer(dt, sp);
    this.updateCamera(dt);
  }

  private scrollWorld(move: number, dt: number): void {
    for (const d of this.decor) {
      d.obj.position.z += move;
      if (d.obj.position.z > DESPAWN_Z) this.placeDecor(d.obj, d.obj.position.z - DECOR_RANGE);
    }
    for (const s of this.stripes) {
      s.obj.position.z += move;
      if (s.obj.position.z > DESPAWN_Z) s.obj.position.z -= STRIPE_N * STRIPE_GAP;
    }
    for (let i = this.obstacles.length - 1; i >= 0; i--) {
      const o = this.obstacles[i];
      o.z += move; o.mesh.position.z = o.z;
      if (o.z > DESPAWN_Z) { this.disposeObj(o.mesh); this.obstacles.splice(i, 1); }
    }
    for (let i = this.coins.length - 1; i >= 0; i--) {
      const c = this.coins[i];
      c.z += move; c.mesh.position.z = c.z; c.mesh.rotation.y += dt * 4;
      if (c.z > DESPAWN_Z) { this.scene.remove(c.mesh); this.coins.splice(i, 1); }
    }
  }

  private stepPlayer(dt: number): void {
    const target = (this.lane - 1) * LANE_W;
    this.px += (target - this.px) * (1 - Math.exp(-14 * dt));

    if (this.jumpBuf > 0) {
      this.jumpBuf -= dt;
      if (this.grounded) {
        this.vy = JUMP_V * this.char.jump;
        this.grounded = false; this.slideT = 0; this.jumpBuf = 0;
        audioManager.playJump();
      }
    }
    if (!this.grounded) {
      this.vy -= GRAVITY * dt;
      this.y += this.vy * dt;
      if (this.y <= 0) {
        this.y = 0; this.vy = 0; this.grounded = true;
        if (this.slideQueued) { this.slideQueued = false; this.slideT = SLIDE_T; audioManager.playSlide(); }
      }
    }
    if (this.slideT > 0) this.slideT -= dt;
  }

  private spawn(): void {
    const lv = this.level;
    const behind = this.prefs.cameraMode === 'behind';
    const r = Math.random() * (3 + 3 + 2 + (behind ? lv.wallWeight : 0));
    const kind: ObsKind = r < 3 ? 'crate' : r < 6 ? 'low' : r < 8 ? 'bar' : 'wall';

    let lanes = [1];
    if (behind) {
      const count = kind === 'wall' ? (Math.random() < 0.4 ? 2 : 1) : Math.random() < 0.2 ? 3 : Math.random() < 0.5 ? 2 : 1;
      lanes = [0, 1, 2].sort(() => Math.random() - 0.5).slice(0, count);
    }
    for (const l of lanes) {
      const def = this.makeObstacle(kind);
      const x = (l - 1) * LANE_W;
      def.mesh.position.set(x, 0, SPAWN_Z);
      this.scene.add(def.mesh);
      this.obstacles.push({ ...def, kind, x, z: SPAWN_Z });
    }
    // Coin line: free lane if there is one, otherwise over/under the obstacle
    const free = [0, 1, 2].filter((l) => behind && !lanes.includes(l));
    const coinLane = free.length ? free[Math.floor(Math.random() * free.length)] : lanes[0];
    const blocked = !free.length;
    for (let i = 0; i < 5; i++) {
      const arc = blocked ? (kind === 'bar' ? 0.9 : 1.1 + Math.sin((i / 4) * Math.PI) * 1.4) : 1.0;
      this.addCoin((coinLane - 1) * LANE_W, arc, SPAWN_Z - 3.2 + i * 1.6);
    }
    this.spawnGap = Math.max(rand(lv.gapMin, lv.gapMax), this.speed * 0.95 + 7);
  }

  private addCoin(x: number, y: number, z: number): void {
    if (!this.coinGeo || !this.coinMat) {
      this.coinGeo = new THREE.CylinderGeometry(0.38, 0.38, 0.1, 16);
      this.coinGeo.rotateX(Math.PI / 2);
      this.coinMat = new THREE.MeshLambertMaterial({ color: 0xffd23c, emissive: 0x6a4a00 });
    }
    const m = new THREE.Mesh(this.coinGeo, this.coinMat);
    m.position.set(x, y, z);
    this.scene.add(m);
    this.coins.push({ mesh: m, x, y, z });
  }

  private collide(): void {
    const ph = this.slideT > 0 ? 0.8 : 1.7;
    for (const o of this.obstacles) {
      if (Math.abs(o.z) < o.hd + 0.3 && Math.abs(o.x - this.px) < o.hw + 0.3 &&
          this.y < o.yMax - 0.05 && this.y + ph > o.yMin + 0.05) {
        this.die();
        return;
      }
    }
    for (let i = this.coins.length - 1; i >= 0; i--) {
      const c = this.coins[i];
      if (Math.abs(c.z) < 0.8 && Math.abs(c.x - this.px) < 0.9 && Math.abs(c.y - (this.y + 0.9)) < 1.0) {
        this.scene.remove(c.mesh); this.coins.splice(i, 1);
        this.coinsRun++; this.coinBonus += 15;
        audioManager.playCoin();
      }
    }
  }

  private die(): void {
    this.dying = true; this.dyingT = 0; this.shakeT = 0.5;
    audioManager.playHit();
    audioManager.stopMusic();
    if (navigator.vibrate) navigator.vibrate(120);
    this.pushHUD(true);
  }

  private finish(): void {
    this.ended = true;
    const res = gameStorage.updateBestScore(this.score());
    this.best = res.bestScore;
    this.isNewBest = res.isNewBest;
    this.totalCoins = gameStorage.addCoins(this.coinsRun);
    const stats = this.getStats();
    this.cb.onHUDUpdate(stats);
    this.cb.onGameOver(stats);
  }

  // ---------------------------------------------------------------- visuals
  private animatePlayer(dt: number, sp: number): void {
    const r = this.rig;
    if (!r) return;
    this.phase += dt * sp * 0.55;
    const sliding = this.slideT > 0 && !this.dying;
    const air = !this.grounded;
    const swing = air || sliding ? 0 : Math.sin(this.phase) * 0.9;
    r.legs[0].rotation.x = air ? -0.7 : swing;
    r.legs[1].rotation.x = air ? 0.4 : -swing;
    r.arms[0].rotation.x = air ? -2.2 : -swing * 0.8;
    r.arms[1].rotation.x = air ? -2.2 : swing * 0.8;
    r.tail.rotation.y = Math.sin(this.time * 6) * 0.35;
    const bob = air || sliding ? 0 : Math.abs(Math.sin(this.phase)) * 0.08;
    if (this.dying) r.root.rotation.x = Math.min(1.2, this.dyingT * 4);
    else r.root.rotation.x = sliding ? -1.25 : 0;
    r.root.position.set(this.px, this.y + bob + (sliding ? 0.3 : 0), 0);
    if (this.shadow) {
      this.shadow.position.set(this.px, 0.03, 0);
      this.shadow.scale.setScalar(1 / (1 + this.y * 0.35));
    }
  }

  private updateCamera(dt: number): void {
    const k = 1 - Math.exp(-8 * dt);
    this.shakeT = Math.max(0, this.shakeT - dt);
    const sh = this.shakeT > 0 ? this.shakeT * 0.6 : 0;
    const jx = (Math.random() - 0.5) * sh;
    const jy = (Math.random() - 0.5) * sh;
    if (this.prefs.cameraMode === 'behind') {
      const p = this.persp;
      p.position.x += (this.px * 0.5 - p.position.x) * k;
      p.position.y += (3.9 + this.y * 0.2 - p.position.y) * k;
      p.position.z = 6.8;
      this.lookAtV.x += (this.px * 0.8 - this.lookAtV.x) * k;
      p.lookAt(this.lookAtV);
      p.position.x += jx; p.position.y += jy;
      const fov = 62 + Math.min(10, (this.speed / this.level.baseSpeed - 1) * 8);
      if (Math.abs(p.fov - fov) > 0.1) { p.fov = fov; p.updateProjectionMatrix(); }
    } else {
      this.ortho.position.set(20, jy * 2, jx * 2);
      this.ortho.lookAt(0, jy * 2, jx * 2);
    }
  }
}
