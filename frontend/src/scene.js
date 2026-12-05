// DISHAA landing scene: a procedural 3D plane and 3D clouds, strictly black, white and grey.
// Built with three.js. No outside assets: every shape here is made from code.
import {
  WebGLRenderer, Scene, PerspectiveCamera, Fog, Group, Mesh, Shape, ExtrudeGeometry, LatheGeometry,
  CapsuleGeometry, ConeGeometry, MeshStandardMaterial, MeshBasicMaterial, HemisphereLight, DirectionalLight,
  Vector2, Vector3, Matrix4, Quaternion, CurvePath, CubicBezierCurve3, CatmullRomCurve3, CanvasTexture,
  SpriteMaterial, Sprite, Points, BufferGeometry, BufferAttribute, ShaderMaterial, Color, PlaneGeometry,
  SRGBColorSpace, MathUtils, Box3, Euler, MeshPhysicalMaterial, PMREMGenerator, ACESFilmicToneMapping,
} from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

const stage = document.getElementById("stage");
const canvas = document.getElementById("scene");
const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const FLIGHT_SECONDS = 7.4;
const REST = new Vector3(0, -0.15, 0);
// The whole page is the sky now. Lift the flight so the plane rests in the upper third, above the heading.
const Y_OFF = 1.45;
let pathSx = 1;

function rng(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------- renderer, camera, light ----------
const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "low-power" });
renderer.outputColorSpace = SRGBColorSpace;
renderer.setClearColor(0xffffff, 0);
renderer.toneMapping = ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
const scene = new Scene();
scene.fog = new Fog(0xe6f2fc, 13, 46);
const pmrem = new PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.7;
const FOV = 32;
const camera = new PerspectiveCamera(FOV, 3, 0.1, 100);
camera.position.set(0, 0, 10);

scene.add(new HemisphereLight(0xffffff, 0x4f78b0, 0.85));
const key = new DirectionalLight(0xfff6e6, 1.7);
key.position.set(-4, 7, 6);
scene.add(key);
const rim = new DirectionalLight(0xbfdcff, 1.0);
rim.position.set(5, 2, -6);
scene.add(rim);

// ---------- plane ----------
function slab(points, depth, bevel) {
  const s = new Shape();
  s.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i++) s.lineTo(points[i][0], points[i][1]);
  s.closePath();
  const g = new ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 2 });
  g.translate(0, 0, -depth / 2);
  return g;
}

function buildPlane() {
  const plane = new Group();
  const body = new MeshStandardMaterial({ color: 0xf2f4f7, roughness: 0.32, metalness: 0.15 });
  const trim = new MeshStandardMaterial({ color: 0x275ca6, roughness: 0.45, metalness: 0.15 });

  // Fuselage: a smooth body of revolution, nose along +x.
  const profile = [
    [0.0, -1.36], [0.05, -1.3], [0.12, -1.1], [0.185, -0.75], [0.215, -0.3], [0.22, 0.4],
    [0.2, 0.85], [0.15, 1.12], [0.08, 1.28], [0.0, 1.34],
  ].map(([r, y]) => new Vector2(r, y));
  const fus = new LatheGeometry(profile, 40);
  fus.rotateZ(-Math.PI / 2);
  plane.add(new Mesh(fus, body));

  // Cockpit glass: a pale strip on the nose.
  const glass = new Mesh(new CapsuleGeometry(0.075, 0.2, 4, 10), new MeshStandardMaterial({ color: 0x233747, roughness: 0.15, metalness: 0.1 }));
  glass.rotation.z = Math.PI / 2;
  glass.position.set(0.95, 0.13, 0);
  glass.scale.set(1, 0.8, 1.25);
  plane.add(glass);

  // Row of cabin windows, one each side.
  const wnd = new MeshStandardMaterial({ color: 0x233747, roughness: 0.2 });
  for (let i = 0; i < 9; i++) {
    for (const side of [-1, 1]) {
      const w = new Mesh(new CapsuleGeometry(0.018, 0.03, 2, 6), wnd);
      w.position.set(0.55 - i * 0.14, 0.06, side * 0.208);
      w.scale.set(1, 1, 0.5);
      plane.add(w);
    }
  }

  // Wings: swept slabs lying in the x/z plane. Shape is drawn in (x, y) then turned flat.
  const wingShape = [[0.45, 0.16], [-0.1, 1.55], [-0.5, 1.55], [-0.62, 1.35], [-0.5, 0.16]];
  const wingGeo = slab(wingShape, 0.05, 0.012);
  wingGeo.rotateX(-Math.PI / 2); // shape y becomes world z
  for (const side of [1, -1]) {
    const w = new Mesh(wingGeo, body);
    w.position.set(-0.05, -0.04, 0);
    w.scale.z = side;
    plane.add(w);
    // Winglet tip
    const tip = new Mesh(slab([[-0.5, 0], [-0.62, 0.18], [-0.74, 0.18], [-0.66, 0]], 0.03, 0.008), trim);
    tip.position.set(-0.05, -0.04, side * 1.55);
    tip.rotation.x = 0;
    plane.add(tip);
    // Engine under the wing
    const eng = new Mesh(new CapsuleGeometry(0.1, 0.42, 6, 14), trim);
    eng.rotation.z = Math.PI / 2;
    eng.position.set(0.08, -0.2, side * 0.62);
    plane.add(eng);
  }

  // Tail: horizontal stabilisers and one upright fin.
  const stabGeo = slab([[-0.95, 0.12], [-1.2, 0.62], [-1.4, 0.62], [-1.38, 0.12]], 0.035, 0.008);
  stabGeo.rotateX(-Math.PI / 2);
  for (const side of [1, -1]) {
    const s = new Mesh(stabGeo, body);
    s.position.set(0, 0.02, 0);
    s.scale.z = side;
    plane.add(s);
  }
  const finGeo = slab([[-0.78, 0.15], [-1.22, 0.78], [-1.42, 0.78], [-1.36, 0.15]], 0.04, 0.01);
  plane.add(new Mesh(finGeo, body));

  // Exhaust flame at the tail, hidden after landing.
  const flame = new Group();
  const outer = new Mesh(new ConeGeometry(0.075, 0.55, 14), new MeshBasicMaterial({ color: 0xffd7a0, transparent: true, opacity: 0.8 }));
  const inner = new Mesh(new ConeGeometry(0.04, 0.34, 12), new MeshBasicMaterial({ color: 0xffffff }));
  for (const c of [outer, inner]) {
    c.rotation.z = Math.PI / 2; // apex points toward -x
    c.position.x = -0.28;
    flame.add(c);
  }
  flame.position.x = -1.36;
  plane.add(flame);
  plane.userData.flame = flame;
  return plane;
}

const plane = buildPlane();
plane.scale.setScalar(0.85);
scene.add(plane);

// A real 3D model (glTF), recoloured to black, white and grey. If it fails to load, the procedural plane above stays.
// The model's nose points to -z and its wings span x; we turn it so the nose is +x and wings span z, then size it
// to the same 2.8 units long as the procedural plane so the flame and wingtip emitters line up.
const MODEL_LENGTH = 2.1;
const MODEL_K = MODEL_LENGTH / 3.1; // everything sized relative to the first 3.1-unit version
function monochrome(hex) {
  const c = new Color(hex);
  const l = 0.299 * c.r + 0.587 * c.g + 0.114 * c.b;
  return l;
}
function recolour(root) {
  // Realistic airliner paint: white fuselage and wings, deep Airbus-blue tail and belly band, metallic engines, dark glossy glass.
  root.traverse((o) => {
    if (!o.isMesh) return;
    const list = Array.isArray(o.material) ? o.material : [o.material];
    const out = list.map((m) => {
      const c = m.color || { r: 0.5, g: 0.5, b: 0.5 };
      const l = monochrome(c);
      if (l > 0.7) return new MeshPhysicalMaterial({ color: 0xf3f5f8, roughness: 0.26, metalness: 0.05, clearcoat: 1, clearcoatRoughness: 0.08, envMapIntensity: 1.1 }); // paint
      if (l > 0.12 && c.g > c.r * 1.8) return new MeshPhysicalMaterial({ color: 0x0b3f94, roughness: 0.3, metalness: 0.05, clearcoat: 1, clearcoatRoughness: 0.1 }); // livery blue
      if (c.b > c.r * 1.4) return new MeshPhysicalMaterial({ color: 0x0b1620, roughness: 0.04, metalness: 0.6, clearcoat: 1, clearcoatRoughness: 0.02, envMapIntensity: 1.6 }); // glass
      if (l > 0.12) return new MeshStandardMaterial({ color: 0x9aa3ad, roughness: 0.28, metalness: 0.85 }); // engines, bare metal
      return new MeshStandardMaterial({ color: 0x1b1d20, roughness: 0.6, metalness: 0.3 }); // tyres, dark parts
    });
    o.material = Array.isArray(o.material) ? out : out[0];
  });
}
function adoptModel(gltf) {
  const model = gltf.scene;
  recolour(model);
  model.rotation.y = -Math.PI / 2;
  const holder = new Group();
  holder.add(model);
  holder.updateMatrixWorld(true);
  const box = new Box3().setFromObject(holder);
  const size = box.getSize(new Vector3());
  const k = MODEL_LENGTH / size.x;
  const ctr = box.getCenter(new Vector3());
  model.scale.setScalar(k);
  model.position.set(-ctr.x * k, -ctr.y * k, -ctr.z * k);
  holder.updateMatrixWorld(true);
  const b2 = new Box3().setFromObject(holder);
  const span = b2.getSize(new Vector3()).z;
  // hide the procedural parts, keep the flame
  const flame = plane.userData.flame;
  for (const child of [...plane.children]) if (child !== flame) plane.remove(child);
  plane.add(holder);
  flame.position.x = b2.min.x - 0.02;
  flame.position.y = 0.0;
  plane.userData.flame = flame;
  // winglet-free airliner: emit from the wing tips
  emitters[0].local.set(b2.min.x + 0.55 * MODEL_K, 0.0, span / 2);
  emitters[1].local.set(b2.min.x + 0.55 * MODEL_K, 0.0, -span / 2);
  plane.userData.flameK = MODEL_K;
}
const gltfLoader = new GLTFLoader();
function onModel(gltf) { try { adoptModel(gltf); } catch (e) { /* keep procedural plane */ } }
if (window.DISHAA_PLANE_B64) {
  const bin = atob(window.DISHAA_PLANE_B64);
  const ab = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) ab[i] = bin.charCodeAt(i);
  gltfLoader.parse(ab.buffer, "", onModel, function () {});
} else {
  gltfLoader.load("assets/models/plane.glb", onModel, undefined, function () {});
}

// Soft ground shadow, to give the plane height.
function radialTexture(stops, size) {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const g = c.getContext("2d");
  const grad = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  stops.forEach(([o, a]) => grad.addColorStop(o, "rgba(255,255,255," + a + ")"));
  g.fillStyle = grad;
  g.fillRect(0, 0, size, size);
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  return t;
}
const shadow = new Mesh(
  new PlaneGeometry(1, 1),
  new MeshBasicMaterial({ map: radialTexture([[0, 1], [0.5, 0.45], [1, 0]], 128), color: 0x000000, transparent: true, opacity: 0, depthWrite: false, fog: false })
);
shadow.rotation.x = -Math.PI / 2;
// (no ground in an open sky, so the shadow is not added)

// ---------- flight path ----------
// From the top right, a long clean glide to the left, one wide level turn, then a straight run back to rest.
// The turn is flat (the plane banks, it does not loop), and it swings toward the camera so the path curls like the sketch.
function buildPath() {
  const path = new CurvePath();
  const V = (x, y, z) => new Vector3(x, y, z);
  const turnIn = V(-3.9, 0.9, -0.8);
  const turnOut = V(-3.9, 0.3, 1.7);
  path.add(new CubicBezierCurve3(V(21, 5.8, -15), V(13, 5.0, -10), V(4, 2.2, -2.2), turnIn));
  path.add(new CubicBezierCurve3(turnIn, V(-6.1, 0.9, -0.8), V(-6.1, 0.3, 1.7), turnOut));
  path.add(new CubicBezierCurve3(turnOut, V(-2.2, 0.3, 1.7), V(-1.9, REST.y, 0.1), REST));
  return path;
}
const flight = buildPath();

function pointAt(u, out) {
  flight.getPointAt(MathUtils.clamp(u, 0, 1), out);
  out.x *= pathSx;
  out.y += Y_OFF;
  return out;
}
// Unhurried entry, then a long, gentle slowing so the plane settles into place instead of stopping.
function ease(t) {
  const sm = t * t * (3 - 2 * t);
  const out = 1 - Math.pow(1 - t, 3);
  return t * 0.22 + sm * 0.13 + out * 0.65;
}
function smooth01(x) { x = MathUtils.clamp(x, 0, 1); return x * x * (3 - 2 * x); }

const tmpA = new Vector3(), tmpB = new Vector3(), tangent = new Vector3(), tangent2 = new Vector3();
const curv = new Vector3(), upv = new Vector3(), rightv = new Vector3(), basis = new Matrix4(), targetQ = new Quaternion();

// Orientation: always level. The nose follows the path's heading (yaw) and, gently, its climb or descent (pitch,
// capped at about 8 degrees). The wings never roll, so there is no banking.
const eul = new Euler(0, 0, 0, "YZX");
function orient(u, q) {
  const h = 0.004;
  pointAt(u - h, tmpA); pointAt(u + h, tmpB);
  tangent.subVectors(tmpB, tmpA).normalize();
  const yaw = Math.atan2(-tangent.z, tangent.x);
  const pitch = MathUtils.clamp(Math.asin(MathUtils.clamp(tangent.y, -1, 1)), -0.14, 0.14);
  eul.set(0, yaw, pitch, "YZX");
  q.setFromEuler(eul);
}

// ---------- wingtip air streaks ----------
// Thin lines of disturbed air peel off each wingtip and stream back past the plane, like wingtip vortices.
const TRAIL_MAX = 2600;
const trailPos = new Float32Array(TRAIL_MAX * 3);
const trailBirth = new Float32Array(TRAIL_MAX).fill(-100);
const trailGeo = new BufferGeometry();
trailGeo.setAttribute("position", new BufferAttribute(trailPos, 3));
trailGeo.setAttribute("aBirth", new BufferAttribute(trailBirth, 1));
const trailMat = new ShaderMaterial({
  transparent: true,
  depthWrite: false,
  uniforms: { uTime: { value: 0 }, uK: { value: 600 }, uSpan: { value: 1.35 }, uDrift: { value: 2.4 } },
  vertexShader: [
    "attribute float aBirth; uniform float uTime; uniform float uK; uniform float uSpan; uniform float uDrift;",
    "varying float vA;",
    "void main(){",
    "  float age = (uTime - aBirth) / uSpan;",
    "  vA = (aBirth < 0.0 || age > 1.0 || age < 0.0) ? 0.0 : pow(1.0 - age, 1.6) * 0.55;",
    "  vec3 p = position; p.x -= uDrift * (uTime - aBirth);",
    "  vec4 mv = modelViewMatrix * vec4(p, 1.0);",
    "  float size = 0.04 + 0.03 * clamp(age, 0.0, 1.0);",
    "  gl_PointSize = max(size * uK / max(-mv.z, 0.1), 1.5);",
    "  gl_Position = projectionMatrix * mv;",
    "}",
  ].join("\n"),
  fragmentShader: [
    "varying float vA;",
    "void main(){",
    "  float d = length(gl_PointCoord - vec2(0.5));",
    "  float a = vA * smoothstep(0.5, 0.15, d);",
    "  if (a < 0.003) discard;",
    "  gl_FragColor = vec4(vec3(1.0), a);",
    "}",
  ].join("\n"),
});
const trail = new Points(trailGeo, trailMat);
trail.frustumCulled = false;
scene.add(trail);
let trailHead = 0;
const emitters = [
  { local: new Vector3(-0.62, 0.15, 1.58), last: new Vector3(), have: false },
  { local: new Vector3(-0.62, 0.15, -1.58), last: new Vector3(), have: false },
];
const tipWorld = new Vector3();

function emit(now, dt, em) {
  tipWorld.copy(em.local);
  plane.localToWorld(tipWorld);
  // Enough points that the line stays unbroken whether the plane moved far or sat still, at any frame rate.
  const byDist = tipWorld.distanceTo(em.last) / 0.03;
  const byTime = (dt * trailMat.uniforms.uDrift.value) / 0.03;
  const n = em.have ? Math.min(60, Math.max(1, Math.ceil(Math.max(byDist, byTime)))) : 0;
  for (let i = 1; i <= n; i++) {
    const f = i / n;
    const k = trailHead++ % TRAIL_MAX;
    trailPos[k * 3] = em.last.x + (tipWorld.x - em.last.x) * f;
    trailPos[k * 3 + 1] = em.last.y + (tipWorld.y - em.last.y) * f;
    trailPos[k * 3 + 2] = em.last.z + (tipWorld.z - em.last.z) * f;
    trailBirth[k] = now - (1 - f) * dt;
  }
  if (n) {
    trailGeo.attributes.position.needsUpdate = true;
    trailGeo.attributes.aBirth.needsUpdate = true;
  }
  em.last.copy(tipWorld);
  em.have = true;
}

// ---------- clouds ----------
const puffTex = radialTexture([[0, 1], [0.5, 0.82], [0.78, 0.28], [1, 0]], 128);
const clouds = [];
function makeCloud(seed, x, y, z, scale, tone, alpha) {
  const r = rng(seed);
  const g = new Group();
  const n = 7 + Math.floor(r() * 4);
  for (let i = 0; i < n; i++) {
    const px = (r() - 0.5) * 3.4 * scale;
    const py = (r() - 0.5) * 1.0 * scale + Math.max(0, 1 - Math.abs(px) / (1.7 * scale)) * 0.35 * scale;
    const pz = (r() - 0.5) * 1.6 * scale;
    const s = (1.0 + r() * 1.3) * scale;
    // Shaded underside first, then a lighter top puff slightly up and to the left, so each puff reads as a volume.
    const base = new Sprite(new SpriteMaterial({ map: puffTex, color: new Color(tone), transparent: true, opacity: alpha, depthWrite: false }));
    base.position.set(px, py, pz);
    base.scale.set(s, s * 0.85, 1);
    g.add(base);
    const hi = new Sprite(new SpriteMaterial({ map: puffTex, color: new Color(0xffffff), transparent: true, opacity: alpha * 0.9, depthWrite: false }));
    hi.position.set(px - 0.12 * s, py + 0.16 * s, pz + 0.05);
    hi.scale.set(s * 0.62, s * 0.5, 1);
    g.add(hi);
  }
  g.position.set(x, y, z);
  g.userData = { speed: 0.03 + ((z + 26) / 29) * 0.11 };
  scene.add(g);
  clouds.push(g);
}
// Fill the whole sky: several depth layers, placed across the visible area at each depth.
function populateClouds() {
  const aspect = Math.max(0.5, stage.clientWidth / Math.max(1, stage.clientHeight));
  const r = rng(2026);
  const layers = [
    { z: -26, n: 8, scale: 4.2, tone: 0xe4eef9, alpha: 0.14 },
    { z: -19, n: 8, scale: 3.4, tone: 0xdbe7f5, alpha: 0.15 },
    { z: -13, n: 8, scale: 2.7, tone: 0xd0dff0, alpha: 0.16 },
    { z: -8, n: 6, scale: 2.1, tone: 0xc6d8ec, alpha: 0.16 },
    { z: -4, n: 4, scale: 1.6, tone: 0xbcd0e7, alpha: 0.14 },
    { z: 3, n: 3, scale: 1.5, tone: 0xffffff, alpha: 0.015 },
  ];
  let seed = 100;
  for (const L of layers) {
    const halfH = (10 - L.z) * Math.tan(MathUtils.degToRad(FOV / 2));
    const halfW = halfH * aspect;
    for (let i = 0; i < L.n; i++) {
      const col = (i + r() * 0.8) / L.n;
      const x = (col * 2 - 1) * halfW * 1.15;
      const y = (r() * 2 - 1) * halfH * 0.95;
      makeCloud(seed++, x, y, L.z, L.scale * (0.8 + r() * 0.5), L.tone, L.alpha);
    }
  }
}
populateClouds();

// ---------- sizing, pointer ----------
let width = 1, height = 1;
function resize() {
  const r = stage.getBoundingClientRect();
  width = Math.max(1, Math.round(r.width));
  height = Math.max(1, Math.round(r.height));
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  renderer.setPixelRatio(dpr);
  renderer.setSize(width, height, false);
  camera.aspect = width / height;
  // Narrow screens: back the camera off so the loop still fits.
  camera.position.z = 10 * MathUtils.clamp(1.7 / camera.aspect, 1, 2.2);
  const halfW = (camera.position.z) * Math.tan(MathUtils.degToRad(FOV / 2)) * camera.aspect;
  pathSx = MathUtils.clamp(halfW / 6.8, 0.4, 1);
  camera.updateProjectionMatrix();
  trailMat.uniforms.uK.value = (height * dpr) / (2 * Math.tan(MathUtils.degToRad(FOV / 2)));
}
window.addEventListener("resize", resize);
resize();

const pointer = new Vector2(0, 0);
const smooth = new Vector2(0, 0);
window.addEventListener("pointermove", (e) => {
  pointer.set((e.clientX / window.innerWidth) * 2 - 1, (e.clientY / window.innerHeight) * 2 - 1);
});
window.addEventListener("deviceorientation", (e) => {
  if (e.gamma == null || e.beta == null) return;
  pointer.set(MathUtils.clamp(e.gamma / 30, -1, 1), MathUtils.clamp((e.beta - 45) / 30, -1, 1));
});

// ---------- frame ----------
const quat = new Quaternion();
const look = new Vector3(0, 0, 0);
let started = null;
let lastNow = 0;
let landed = false;
let landedAt = 0;
// Chat mode: the big plane leaves (the small thinking plane takes over) and the clouds stay.
let chatTarget = 0, chatMix = 0;
window.DISHAA_SCENE = { setChat(on) { chatTarget = on ? 1 : 0; if (reduced) { chatMix = chatTarget; frame(0, true); } } };

function frame(nowMs, still) {
  const now = nowMs / 1000;
  if (started === null) started = now;
  const dt = Math.min(0.05, now - lastNow || 0.016);
  lastNow = now;
  const t = still ? FLIGHT_SECONDS + 5 : now - started;
  const p = MathUtils.clamp(t / FLIGHT_SECONDS, 0, 1);
  const u = ease(p);

  smooth.lerp(pointer, 1 - Math.pow(0.001, dt));
  camera.position.x = smooth.x * 0.7;
  camera.position.y = 2.0 - smooth.y * 0.35;
  camera.lookAt(look);

  chatMix += (chatTarget - chatMix) * (1 - Math.pow(0.02, dt));
  if (Math.abs(chatTarget - chatMix) < 0.004) chatMix = chatTarget;
  const away = chatMix > 0.995;
  plane.visible = !away; trail.visible = !away; shadow.visible = !away;

  // plane
  pointAt(u, plane.position);
  orient(u, targetQ);
  if (p === 0 || still) quat.copy(targetQ); else quat.slerp(targetQ, 1 - Math.pow(0.0005, dt));
  plane.quaternion.copy(quat);
  plane.scale.setScalar(Math.max(0.0001, 1 - chatMix));
  if (p >= 1 && !landed) { landed = true; landedAt = t; }
  // Resting view: level, turned a little toward the camera so the wings show. Fades in during the approach.
  const pose = still ? 1 : smooth01((p - 0.7) / 0.3);
  plane.rotateY(-0.6 * pose + smooth.x * -0.1 * pose);
  // A bumpy ride: small, slow vertical bumps from a few overlapping waves, and a very slight nose wobble.
  // No rolling or banking at any point.
  const bumpAmp = still ? 0 : 0.35 + 0.65 * smooth01(p * 2);
  const bump = Math.sin(t * 1.7) * 0.05 + Math.sin(t * 3.1 + 1.3) * 0.035 + Math.sin(t * 5.3 + 0.4) * 0.018 + Math.sin(t * 0.8 + 2.0) * 0.04;
  plane.position.y += bump * bumpAmp;
  plane.rotateZ((Math.sin(t * 1.1 + 0.7) * 0.012 + Math.sin(t * 2.9) * 0.006) * bumpAmp);
  // Every 5 seconds a gentle lurch: the plane rolls a little to show its body, then eases back to level.
  const cyc = t / 5;
  const ph = cyc - Math.floor(cyc);
  const pulse = Math.pow(Math.sin(Math.PI * ph), 2);
  const strength = 0.8 + 0.4 * Math.abs(Math.sin(Math.floor(cyc) * 12.9898));
  plane.rotateX(0.2 * strength * pulse * bumpAmp);
  plane.position.y += Math.sin(Math.PI * ph) * 0.045 * bumpAmp;

  // flame and trail: burning while in flight, out once landed
  const flame = plane.userData.flame;
  const burn = landed ? 0.35 + 0.65 * Math.max(0, 1 - (t - landedAt) / 0.8) : 1;
  const fk = plane.userData.flameK || 1;
  flame.scale.set(burn * (0.85 + Math.random() * 0.35) * fk, burn * fk, burn * fk);
  trailMat.uniforms.uTime.value = now;
  if (!still && !away) {
    plane.updateMatrixWorld(true);
    for (const em of emitters) emit(now, dt, em);
  }

  // shadow under the plane
  const alt = Math.max(0.2, plane.position.y + 2.4);
  shadow.position.set(plane.position.x, -2.4, plane.position.z);
  shadow.scale.set(3.2 / (1 + alt * 0.12), 1.0 / (1 + alt * 0.1), 1);
  shadow.material.opacity = MathUtils.clamp(p * 1.4 - 0.4, 0, 1) * 0.16 / (1 + alt * 0.08);

  // clouds stream past to the left, faster once the plane is cruising in place
  if (!still) {
    const cruise = landed ? 1 + 5 * MathUtils.clamp((t - landedAt) / 1.5, 0, 1) : 1;
    for (const c of clouds) {
      c.position.x -= c.userData.speed * cruise * dt;
      const bound = 12 + (camera.position.z - c.position.z) * 0.65;
      if (c.position.x < -bound) c.position.x = bound;
    }
  }
  renderer.render(scene, camera);
}

function show() {
  stage.classList.add("ready");
}

if (reduced) {
  frame(0, true);
  show();
} else {
  let raf = 0;
  const loop = (ms) => { frame(ms, false); raf = requestAnimationFrame(loop); };
  raf = requestAnimationFrame((ms) => { started = null; loop(ms); show(); });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) cancelAnimationFrame(raf);
    else raf = requestAnimationFrame(loop);
  });
}
