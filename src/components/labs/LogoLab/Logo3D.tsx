"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { Canvas, useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import {
  mergeGeometries,
  toCreasedNormals,
} from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshSurfaceSampler } from "three/examples/jsm/math/MeshSurfaceSampler.js";
import type { LogoMaterialId } from "@/components/labs/LogoLab/logoMaterials";
import { getTheme, subscribeTheme } from "@/components/layout/Menu/theme";

/**
 * LB logo with swappable surfaces: chrome, snow, green grass, glittery pink gloss gel and gold foil balloon.
 *
 * Chrome, snow (with icicles) and grass use the extruded shape built here. Balloon and gloss use inflated
 * models made in Blender (public/models/lb-soft.glb and public/models/lb-gloss.glb), each loaded the first time
 * its surface is picked; until it has loaded the extruded shape is shown with the same material.
 * It auto-rotates; hovering eases the spin to a stop. Switching surface keeps the rotation
 * going and gives the logo a small "pop".
 */

const SIZE = 280;
const DEPTH = 64; // thick and squishy — ~16 % of the diameter
const RING_OUTER = 136;
const RING_INNER = 120;
const SPIN_SPEED = 0.6; // rad/s
// Drag to turn. Mouse: grab right away. Touch: press and hold first, so a swipe over the
// logo still scrolls the page; once held, the page stops scrolling and the finger turns it.
const HOLD_MS = 350; // press this long before a touch grabs the logo
const HOLD_SLOP = 10; // px the finger may wander during the press
const DRAG_SENSITIVITY = 0.008; // rad per screen px
const MAX_TILT = THREE.MathUtils.degToRad(25); // forward/back tilt while dragging
const RESUME_DELAY = 2; // s after letting go before the auto spin starts again

/** grab / grabbing cursor on the canvas the pointer event came from */
function setCursor(e: ThreeEvent<PointerEvent>, cursor: string) {
  const el = e.nativeEvent.target;
  if (el instanceof HTMLElement) el.style.cursor = cursor;
}

// Grass
const GRASS_BLADES = 100000;
const GRASS_LENGTH = 12; // in logo units (the logo is 280 wide) — medium-long
const GRASS_WIDTH = 2.2; // blade width at the root, in logo units
const GRASS_SEGMENTS = 6; // bends per blade (more = smoother curve)

// Gloss: glittery pink nail-polish gel
const GLOSS_COLOR = "#f4a6ba"; // light pink, same as the Blender material
const GLOSS_DEPTH = "#e0708f"; // deeper pink that light picks up travelling through the gel
const GLOSS_GLOW = "#ffd9e4"; // pale pink glow at the edges, where light shines through the thin gel
const GLOSS_GLOW_STRENGTH = 0.35;
const GLOSS_GLITTER_COLOR = "#fff3f7"; // near-white flakes with a hint of pink
const GLOSS_GLITTER_STRENGTH = 2.5;
const GLOSS_GLITTER_SCALE = 0.9; // flake cells per logo unit (the model is ~292 units wide)
const GLOSS_GLITTER_DENSITY = 0.35; // share of cells that hold a flake

// Shadow
const LIGHT_POSITION: [number, number, number] = [3, 8, 5]; // high and in front: the shadow falls under and a little behind
// Light theme: warm, to sit on the beige page instead of a grey smudge.
// Dark theme: neutral dark grey — the warm tone reads brown on the near-black page.
const SHADOW = {
  light: { color: "#3a2e1f", opacity: 0.22 },
  dark: { color: "#000000", opacity: 0.55 },
} as const;

// Icicles (snow)
const ICICLE_COUNT = 70;
const ICICLE_SPACING = 9; // minimum distance between two icicles, in logo units
const ICICLE_MIN_LENGTH = 6;
const ICICLE_MAX_LENGTH = 38;
// Icicles made in Blender (optional). Modelled around blender/lb-hard-reference.obj, which is the logo at 1/100 scale.
const ICICLES_URL = "/models/icicles.glb";
const ICICLES_MODEL_SCALE = 100;

// Soft models (balloon + gloss)
const SOFT_MODEL_URL = "/models/lb-soft.glb";
const GLOSS_MODEL_URL = "/models/lb-gloss.glb"; // gel logo with an inflated ring, made in Blender (blender/Lb_gloss.glb)
const SOFT_MODEL_SIZE = 292; // width the models are scaled to, in logo units (a bit wider than the 272 ring — they're inflated)

// SVG-style coordinates (y down, origin top-left) → centred, y up
const p = (x: number, y: number) =>
  new THREE.Vector2(x - SIZE / 2, SIZE / 2 - y);

function ringShape() {
  const shape = new THREE.Shape();
  shape.absarc(0, 0, RING_OUTER, 0, Math.PI * 2, false);
  const hole = new THREE.Path();
  hole.absarc(0, 0, RING_INNER, 0, Math.PI * 2, true);
  shape.holes.push(hole);
  return shape;
}

function lShape() {
  return new THREE.Shape([
    p(81, 63),
    p(106, 63),
    p(106, 148),
    p(143, 148),
    p(143, 171),
    p(81, 171),
  ]);
}

/** One bowl of the B: straight left/top/bottom edges, half-circle on the right, with a matching hole. */
function bowlShape(
  top: number,
  bottom: number,
  straightTo: number,
  holeTop: number,
  holeBottom: number,
  holeTo: number,
) {
  const r = (bottom - top) / 2;
  const c = p(straightTo, top + r);
  const shape = new THREE.Shape();
  shape.moveTo(p(132, top).x, p(132, top).y);
  shape.lineTo(p(straightTo, top).x, p(straightTo, top).y);
  shape.absarc(c.x, c.y, r, Math.PI / 2, -Math.PI / 2, true);
  shape.lineTo(p(132, bottom).x, p(132, bottom).y);
  shape.closePath();

  const hr = (holeBottom - holeTop) / 2;
  const hc = p(holeTo, holeTop + hr);
  const hole = new THREE.Path();
  hole.moveTo(p(154, holeTop).x, p(154, holeTop).y);
  hole.lineTo(p(holeTo, holeTop).x, p(holeTo, holeTop).y);
  hole.absarc(hc.x, hc.y, hr, Math.PI / 2, -Math.PI / 2, true);
  hole.lineTo(p(154, holeBottom).x, p(154, holeBottom).y);
  hole.closePath();
  shape.holes.push(hole);
  return shape;
}

/** All parts extruded with big rounded bevels (bevelOffset keeps the outline the same size) and merged into one geometry. */
function buildLogoGeometry() {
  const parts: [THREE.Shape, number][] = [
    [ringShape(), 0],
    [lShape(), 0],
    // tiny z offsets so overlapping front faces of L/B don't z-fight
    [bowlShape(137, 176, 170, 151, 162, 162), 0.05],
    [bowlShape(171, 221, 174, 185, 207, 172), 0.1],
  ];
  const geometries = parts.map(([shape, z]) => {
    const g = new THREE.ExtrudeGeometry(shape, {
      depth: DEPTH,
      bevelEnabled: true,
      bevelThickness: 7,
      bevelSize: 5,
      bevelOffset: -5,
      bevelSegments: 10,
      curveSegments: 72,
    });
    g.translate(0, 0, -DEPTH / 2 + z);
    // Smooth shading: ExtrudeGeometry gives every triangle its own flat normal, which shows up
    // as stripes in shiny materials. Creased normals are averaged across gentle curves (ring
    // sides, bevels) but kept sharp where the angle is over 30°.
    const smooth = toCreasedNormals(g, Math.PI / 6);
    if (smooth !== g) g.dispose();
    return smooth;
  });
  const merged = mergeGeometries(geometries, false);
  geometries.forEach((g) => g.dispose());
  return merged;
}

/** Merges every mesh in the glTF into one geometry (position + normal only), centred and scaled to logo units. */
/** Every mesh in a glTF scene merged into one geometry (position + normal only), or null if there are none. */
function mergeSceneMeshes(scene: THREE.Object3D) {
  scene.updateMatrixWorld(true);
  const parts: THREE.BufferGeometry[] = [];
  scene.traverse((object) => {
    if (!(object instanceof THREE.Mesh)) return;
    const part = (object.geometry as THREE.BufferGeometry).clone();
    part.applyMatrix4(object.matrixWorld);
    for (const name of Object.keys(part.attributes)) {
      if (name !== "position" && name !== "normal") part.deleteAttribute(name);
    }
    if (!part.getAttribute("normal")) part.computeVertexNormals();
    parts.push(part);
  });
  if (parts.length === 0) return null;
  if (parts.length === 1) return parts[0];
  // mergeGeometries needs all parts indexed or all non-indexed
  const flat = parts.map((part) => (part.index ? part.toNonIndexed() : part));
  const merged = mergeGeometries(flat, false);
  parts.forEach((part) => part.dispose());
  flat.forEach((part) => part.dispose());
  return merged;
}

function normaliseSoftModel(scene: THREE.Object3D, url: string) {
  const merged = mergeSceneMeshes(scene);
  if (!merged) throw new Error(`${url} contains no mergeable meshes`);

  merged.computeBoundingBox();
  const box = merged.boundingBox;
  if (!box) throw new Error(`${url} is empty`);
  const centre = box.getCenter(new THREE.Vector3());
  const size = box.getSize(new THREE.Vector3());
  const scale = SOFT_MODEL_SIZE / Math.max(size.x, size.y);
  merged.translate(-centre.x, -centre.y, -centre.z);
  merged.scale(scale, scale, scale);
  merged.computeBoundingSphere();
  return merged;
}

// Each model is loaded once (never disposed: it lives as long as the page)
const softModelPromises = new Map<string, Promise<THREE.BufferGeometry>>();
function loadSoftModel(url: string) {
  let promise = softModelPromises.get(url);
  if (!promise) {
    promise = new GLTFLoader()
      .loadAsync(url)
      .then((gltf) => normaliseSoftModel(gltf.scene, url));
    softModelPromises.set(url, promise);
  }
  return promise;
}

/** The soft model at `url` once it has loaded (null until then, if loading failed, or when `url` is null). */
function useSoftModel(url: string | null) {
  const [loaded, setLoaded] = useState<{
    url: string;
    geometry: THREE.BufferGeometry;
  } | null>(null);
  const geometry = url && loaded?.url === url ? loaded.geometry : null;

  useEffect(() => {
    if (!url || geometry) return;
    let cancelled = false;
    loadSoftModel(url).then(
      (model) => {
        if (!cancelled) setLoaded({ url, geometry: model });
      },
      (error: unknown) => {
        softModelPromises.delete(url); // allow a retry next time this surface is picked
        console.warn(
          `Could not load ${url}, using the extruded logo instead`,
          error,
        );
      },
    );
    return () => {
      cancelled = true;
    };
  }, [url, geometry]);
  return geometry;
}

function Environment() {
  const gl = useThree((state) => state.gl);
  // Procedural studio lighting for reflections — no HDR file to download
  const env = useMemo(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const texture = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();
    return texture;
  }, [gl]);
  useEffect(() => () => env.dispose(), [env]);
  return <primitive object={env} attach="environment" />;
}

/**
 * Studio of long softboxes, used as reflections for the gloss gel only. RoomEnvironment's boxy
 * lamps give small blocky highlights; long strips give the stretched white highlights that
 * make a glossy gel read as wet. Panel colours above 1 stay bright in the HDR render target.
 */
function buildSoftboxEnvironment(gl: THREE.WebGLRenderer) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#5a5052"); // dim warm room, so the gel never reflects black
  const panel = new THREE.PlaneGeometry(1, 1);
  const panels: {
    position: [number, number, number];
    size: [number, number];
    intensity: number;
  }[] = [
    { position: [0, 6, 1], size: [10, 2.2], intensity: 4 }, // long strip overhead: highlights along the tops
    { position: [-6, 1.5, 2], size: [1.6, 7], intensity: 2.5 }, // tall strips on the sides
    { position: [6, 1.5, 2], size: [1.6, 7], intensity: 2.5 },
    { position: [0, 1, 7], size: [6, 3], intensity: 1.6 }, // soft fill from the front
    { position: [0, -5, 3], size: [8, 1.5], intensity: 0.6 }, // faint bounce from below
  ];
  const panelMaterials = panels.map(({ position, size, intensity }) => {
    const material = new THREE.MeshBasicMaterial({
      color: new THREE.Color(1, 1, 1).multiplyScalar(intensity),
      side: THREE.DoubleSide,
    });
    const mesh = new THREE.Mesh(panel, material);
    mesh.position.set(...position);
    mesh.scale.set(size[0], size[1], 1);
    mesh.lookAt(0, 0, 0);
    scene.add(mesh);
    return material;
  });

  const pmrem = new THREE.PMREMGenerator(gl);
  const texture = pmrem.fromScene(scene, 0.02).texture;
  pmrem.dispose();
  panel.dispose();
  panelMaterials.forEach((material) => material.dispose());
  return texture;
}

// Gel shader additions: a pale glow at grazing angles (stands in for light scattering inside the
// gel, which MeshPhysicalMaterial can't do) and glitter flakes that catch the light as the logo spins.
const gelVertexHead = /* glsl */ `
#include <common>
varying vec3 vGlitterPos;
`;
const gelVertexBody = /* glsl */ `
#include <begin_vertex>
vGlitterPos = transformed;
`;
const gelFragmentHead = /* glsl */ `
#include <common>
varying vec3 vGlitterPos;
uniform vec3 uGlowColor;
uniform float uGlowStrength;
uniform vec3 uGlitterColor;
uniform float uGlitterStrength;
uniform float uGlitterScale;
uniform float uGlitterDensity;

vec3 gelHash3(vec3 p) {
  p = vec3(
    dot(p, vec3(127.1, 311.7, 74.7)),
    dot(p, vec3(269.5, 183.3, 246.1)),
    dot(p, vec3(113.5, 271.9, 124.6))
  );
  return fract(sin(p) * 43758.5453123);
}
`;
const gelFragmentBody = /* glsl */ `
{
  vec3 toCamera = normalize(vViewPosition);

  // Edge glow: strongest where the surface turns away from the camera and the gel is thinnest
  float rim = pow(1.0 - saturate(dot(normal, toCamera)), 2.5);
  outgoingLight += uGlowColor * rim * uGlowStrength;

  // Glitter: one round flake in some cells of a 3D grid fixed to the model, each tilted at random,
  // so different flakes flash as the logo turns. The light comes from above and in front (view space).
  vec3 p = vGlitterPos * uGlitterScale;
  vec3 cell = floor(p);
  vec3 rnd = gelHash3(cell);
  float isFlake = step(1.0 - uGlitterDensity, rnd.x);
  float flakeShape = 1.0 - smoothstep(0.18, 0.32, length(fract(p) - 0.5));
  vec3 tilt = gelHash3(cell + 17.0) * 2.0 - 1.0;
  vec3 flakeNormal = normalize(normal + tilt * 0.7);
  vec3 halfDir = normalize(normalize(vec3(0.35, 0.75, 0.55)) + toCamera);
  float glint = pow(saturate(dot(flakeNormal, halfDir)), 400.0);
  outgoingLight += uGlitterColor * glint * isFlake * flakeShape * uGlitterStrength;
}
#include <opaque_fragment>
`;

/**
 * Glossy pink gel: a light pink body under a mirror-smooth clearcoat, partly see-through
 * (transmission, tinted deeper pink by attenuation), with an edge glow and glitter added in the shader.
 */
function createGelMaterial(envMap: THREE.Texture) {
  const material = new THREE.MeshPhysicalMaterial({
    color: GLOSS_COLOR,
    roughness: 0.1, // smooth under the coat too, so it reads wet rather than plastic
    metalness: 0,
    transmission: 0.4,
    thickness: 40, // logo units — the model is scaled with the rest of the logo
    attenuationColor: new THREE.Color(GLOSS_DEPTH),
    // world units: the logo group is scaled ~0.012, so 40 logo units of gel ≈ 0.5 — light
    // crossing the thick parts turns noticeably deeper pink, thin edges stay light
    attenuationDistance: 0.6,
    ior: 1.45,
    clearcoat: 1,
    clearcoatRoughness: 0.03,
    envMap, // its own softbox studio rather than the shared room environment
    envMapIntensity: 1.3,
  });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uGlowColor = { value: new THREE.Color(GLOSS_GLOW) };
    shader.uniforms.uGlowStrength = { value: GLOSS_GLOW_STRENGTH };
    shader.uniforms.uGlitterColor = { value: new THREE.Color(GLOSS_GLITTER_COLOR) };
    shader.uniforms.uGlitterStrength = { value: GLOSS_GLITTER_STRENGTH };
    shader.uniforms.uGlitterScale = { value: GLOSS_GLITTER_SCALE };
    shader.uniforms.uGlitterDensity = { value: GLOSS_GLITTER_DENSITY };
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", gelVertexHead)
      .replace("#include <begin_vertex>", gelVertexBody);
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", gelFragmentHead)
      .replace("#include <opaque_fragment>", gelFragmentBody);
  };
  material.customProgramCacheKey = () => "gloss-gel";
  return material;
}

// Small seeded random generator, so the grass looks the same every time
function seededRandom(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * One flat, tapering blade (a strip of GRASS_SEGMENTS quads, x = -0.5…0.5, y = 0…1),
 * instanced GRASS_BLADES times at random points on the logo's surface. Each instance gets
 * its root, the surface normal there and four random numbers (turn, height, bend, wind phase).
 */
function buildGrass(surface: THREE.BufferGeometry) {
  const blade = new THREE.InstancedBufferGeometry();
  const positions: number[] = [];
  const indices: number[] = [];
  for (let i = 0; i <= GRASS_SEGMENTS; i++) {
    const t = i / GRASS_SEGMENTS;
    positions.push(-0.5, t, 0, 0.5, t, 0);
    if (i < GRASS_SEGMENTS) {
      const a = i * 2;
      indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  }
  blade.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(positions, 3),
  );
  blade.setIndex(indices);

  const random = seededRandom(7);
  const sampleMaterial = new THREE.MeshBasicMaterial();
  // setRandomGenerator exists in three but is missing from @types/three
  const sampler = new MeshSurfaceSampler(
    new THREE.Mesh(surface, sampleMaterial),
  ) as MeshSurfaceSampler & {
    setRandomGenerator: (randomFunction: () => number) => MeshSurfaceSampler;
  };
  sampler.setRandomGenerator(random).build();
  sampleMaterial.dispose();

  const roots = new Float32Array(GRASS_BLADES * 3);
  const normals = new Float32Array(GRASS_BLADES * 3);
  const randoms = new Float32Array(GRASS_BLADES * 4);
  const point = new THREE.Vector3();
  const normal = new THREE.Vector3();
  for (let i = 0; i < GRASS_BLADES; i++) {
    sampler.sample(point, normal);
    point.toArray(roots, i * 3);
    normal.toArray(normals, i * 3);
    randoms.set(
      [random() * Math.PI * 2, random(), random(), random() * Math.PI * 2],
      i * 4,
    );
  }
  blade.setAttribute("aRoot", new THREE.InstancedBufferAttribute(roots, 3));
  blade.setAttribute("aNormal", new THREE.InstancedBufferAttribute(normals, 3));
  blade.setAttribute("aRand", new THREE.InstancedBufferAttribute(randoms, 4));
  blade.instanceCount = GRASS_BLADES;
  return blade;
}

const grassVertex = /* glsl */ `
  attribute vec3 aRoot;
  attribute vec3 aNormal;
  attribute vec4 aRand;
  uniform float uTime;
  uniform float uLength;
  uniform float uWidth;
  varying float vT;
  varying float vShade;
  varying vec3 vNormalW;

  void main() {
    // A frame on the surface: n points out, side/lean lie in the surface
    vec3 n = normalize(aNormal);
    vec3 helper = abs(n.y) < 0.95 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0);
    vec3 t1 = normalize(cross(helper, n));
    vec3 t2 = cross(n, t1);
    float turn = aRand.x;
    vec3 side = cos(turn) * t1 + sin(turn) * t2;
    vec3 lean = -sin(turn) * t1 + cos(turn) * t2;

    float t = position.y;
    float height = uLength * (0.6 + 0.6 * aRand.y);
    float width = uWidth * (0.7 + 0.6 * aRand.z) * (1.0 - 0.9 * t); // tapers to a point
    // every blade arcs over a bit, and sways in a slow breeze
    float bend = 0.15 + 0.35 * aRand.z + 0.12 * sin(uTime * 1.6 + aRand.w + dot(aRoot, vec3(0.04)));
    vec3 p = aRoot + n * height * t + lean * bend * height * t * t + side * position.x * width;

    vT = t;
    vShade = aRand.y;
    vNormalW = normalize(mat3(modelMatrix) * cross(side, n + lean * bend * 2.0 * t));
    gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(p, 1.0);
  }
`;

const grassFragment = /* glsl */ `
  uniform vec3 uRoot;
  uniform vec3 uTip;
  uniform vec3 uLightDir;
  varying float vT;
  varying float vShade;
  varying vec3 vNormalW;

  void main() {
    // blades are thin, so light through the back counts too
    float diffuse = 0.5 + 0.5 * abs(dot(normalize(vNormalW), normalize(uLightDir)));
    vec3 color = mix(uRoot, uTip, vT) * (0.8 + 0.4 * vShade); // dark base, light tips, varied blades
    color *= mix(0.45, 1.0, vT) * diffuse; // the base sits in the shade of the other blades
    gl_FragColor = vec4(color, 1.0);
    #include <colorspace_fragment>
  }
`;

function Grass({ surface }: { surface: THREE.BufferGeometry }) {
  const geometry = useMemo(() => buildGrass(surface), [surface]);
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: grassVertex,
        fragmentShader: grassFragment,
        side: THREE.DoubleSide,
        uniforms: {
          uTime: { value: 0 },
          uLength: { value: GRASS_LENGTH },
          uWidth: { value: GRASS_WIDTH },
          uRoot: { value: new THREE.Color("#1f4a14") },
          uTip: { value: new THREE.Color("#9fd84e") },
          uLightDir: { value: new THREE.Vector3(0.4, 0.8, 1) },
        },
      }),
    [],
  );
  useEffect(
    () => () => {
      geometry.dispose();
      material.dispose();
    },
    [geometry, material],
  );
  const mesh =
    useRef<THREE.Mesh<THREE.InstancedBufferGeometry, THREE.ShaderMaterial>>(
      null,
    );
  useFrame(({ clock }) => {
    if (mesh.current)
      mesh.current.material.uniforms.uTime.value = clock.elapsedTime;
  });
  return (
    <mesh
      ref={mesh}
      geometry={geometry}
      material={material}
      frustumCulled={false}
    />
  );
}

// Module-level so the render loop can advance the twinkle (uTime) without touching React state
const snowUniforms = {
  uLightDir: { value: new THREE.Vector3(0.4, 0.8, 1) },
  uTime: { value: 0 },
};

const snowVertex = /* glsl */ `
  varying vec3 vPos;
  varying vec3 vNormalObj;
  varying vec3 vWorld;

  void main() {
    vPos = position;
    vNormalObj = normal;
    vec4 world = modelMatrix * vec4(position, 1.0);
    vWorld = world.xyz;
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`;

const snowFragment = /* glsl */ `
  // three only declares modelMatrix in the vertex shader; declaring it here shares the same value
  uniform mat4 modelMatrix;
  uniform vec3 uLightDir;
  uniform float uTime;
  varying vec3 vPos;
  varying vec3 vNormalObj;
  varying vec3 vWorld;

  float hash13(vec3 p) {
    p = fract(p * 0.1031);
    p += dot(p, p.zyx + 31.32);
    return fract((p.x + p.y) * p.z);
  }
  vec3 hash33(vec3 p) {
    p = fract(p * vec3(0.1031, 0.1030, 0.0973));
    p += dot(p, p.yxz + 33.33);
    return fract((p.xxy + p.yxx) * p.zyx);
  }
  float noise(vec3 p) {
    vec3 i = floor(p);
    vec3 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(mix(hash13(i), hash13(i + vec3(1.0, 0.0, 0.0)), f.x),
          mix(hash13(i + vec3(0.0, 1.0, 0.0)), hash13(i + vec3(1.0, 1.0, 0.0)), f.x), f.y),
      mix(mix(hash13(i + vec3(0.0, 0.0, 1.0)), hash13(i + vec3(1.0, 0.0, 1.0)), f.x),
          mix(hash13(i + vec3(0.0, 1.0, 1.0)), hash13(i + vec3(1.0, 1.0, 1.0)), f.x), f.y),
      f.z);
  }
  float fbm(vec3 p) { return 0.6 * noise(p) + 0.3 * noise(p * 2.1) + 0.1 * noise(p * 4.3); }

  void main() {
    // Soft, powdery surface: bend the normal along the slope of a fine noise field
    vec3 n = normalize(vNormalObj);
    vec3 q = vPos * 0.15;
    float e = 0.3;
    float h0 = fbm(q);
    vec3 grad = vec3(fbm(q + vec3(e, 0.0, 0.0)) - h0, fbm(q + vec3(0.0, e, 0.0)) - h0, fbm(q + vec3(0.0, 0.0, e)) - h0) / e;
    vec3 bumped = normalize(n - 0.4 * (grad - n * dot(grad, n)));

    mat3 toWorld = mat3(modelMatrix);
    vec3 N = normalize(toWorld * bumped);
    vec3 L = normalize(uLightDir);
    vec3 V = normalize(cameraPosition - vWorld);
    vec3 H = normalize(L + V);

    // Fresh snow is bright white; light scatters inside it, so shadows are soft and faintly blue
    float wrap = clamp((dot(N, L) + 0.6) / 1.6, 0.0, 1.0);
    vec3 color = mix(vec3(0.74, 0.83, 0.97), vec3(1.0), wrap);
    color *= 0.95 + 0.05 * h0;

    // Glitter: ice crystals at two sizes, each a tiny facet facing a random way. A crystal flashes
    // when its facet mirrors the light at the viewer (changes as the logo turns) and twinkles in time.
    vec3 sparkle = vec3(0.0);
    for (int layer = 0; layer < 2; layer++) {
      float scale = layer == 0 ? 1.6 : 0.75;
      float size = layer == 0 ? 0.16 : 0.2;
      vec3 p = vPos * scale + float(layer) * 41.0;
      vec3 cell = floor(p);
      float pick = hash13(cell + 5.0);
      if (pick < 0.45) continue; // about half the cells hold a crystal
      vec3 facet = normalize(toWorld * (hash33(cell) - 0.5));
      float mirror = pow(max(dot(facet, H), 0.0), 24.0);
      float dot2 = 1.0 - smoothstep(size * 0.4, size, length(fract(p) - 0.5));
      float twinkle = 0.55 + 0.45 * sin(uTime * (4.0 + 9.0 * pick) + pick * 10.0);
      // mostly white, some icy blue, a few with a faint rainbow tint
      vec3 tint = mix(vec3(1.0), 0.75 + 0.25 * cos(6.2832 * (pick * 3.0 + vec3(0.0, 0.33, 0.67))), step(0.85, pick));
      sparkle += tint * mirror * dot2 * twinkle * (layer == 0 ? 5.0 : 10.0);
    }
    color += sparkle;

    // bright, soft edge where the surface turns away
    color += vec3(0.8, 0.9, 1.0) * pow(1.0 - max(dot(N, V), 0.0), 3.0) * 0.3;

    gl_FragColor = vec4(color, 1.0);
    #include <colorspace_fragment>
  }
`;

// Ice: frosty and milky white where an icicle grows out of the snow, clear towards the tip.
// aT runs from 0 at the base to 1 at the tip. Procedural icicles (instanced) also get rings,
// uneven thickness and a curled tip in the vertex shader; a Blender model brings its own shape.
const iceVertex = /* glsl */ `
  attribute float aT;
  varying float vT;
  varying vec3 vNormalW;
  varying vec3 vWorld;

  float hash11(float n) { return fract(sin(n * 12.9898) * 43758.5453); }

  void main() {
    vec3 p = position;
    vec3 n = normal;
    vT = aT;
    #ifdef USE_INSTANCING
      float id = float(gl_InstanceID);
      float t = aT;
      // rings of refrozen drips, and a thickness that swells and narrows along the length
      float freq = 16.0 + 10.0 * hash11(id);
      float rings = 0.12 * (1.0 - 0.6 * t);
      float ring = 1.0 + rings * sin(t * freq + id * 7.1);
      float swell = 1.0 + 0.3 * hash11(id + 2.0) * sin(t * 3.3 + id);
      p.xz *= ring * swell;
      // tilt the normal with the rings so they catch the light
      n.y += rings * freq * cos(t * freq + id * 7.1) * 0.08;
      // the tip curls a little to one side
      float a = hash11(id + 5.0) * 6.2832;
      p.xz += vec2(cos(a), sin(a)) * t * t * 0.5 * hash11(id + 9.0);
      vec4 local = instanceMatrix * vec4(p, 1.0);
      // normals under the instance's non-uniform scale (inverse transpose of rotation x scale)
      vec3 s = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));
      n = mat3(instanceMatrix) * (n / (s * s));
    #else
      vec4 local = vec4(p, 1.0);
    #endif
    vec4 world = modelMatrix * local;
    vWorld = world.xyz;
    vNormalW = normalize(mat3(modelMatrix) * n);
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`;

const iceFragment = /* glsl */ `
  uniform vec3 uLightDir;
  varying float vT;
  varying vec3 vNormalW;
  varying vec3 vWorld;

  void main() {
    vec3 N = normalize(vNormalW);
    vec3 L = normalize(uLightDir);
    vec3 V = normalize(cameraPosition - vWorld);
    if (dot(N, V) < 0.0) N = -N;
    vec3 H = normalize(L + V);
    float nv = max(dot(N, V), 0.0);
    float fresnel = pow(1.0 - nv, 3.0);

    // frost: opaque, milky white at the base, fading out over the upper part
    float frost = 1.0 - smoothstep(0.3, 0.9, vT);
    float diffuse = 0.6 + 0.4 * max(dot(N, L), 0.0);
    vec3 frostColor = vec3(0.96, 0.98, 1.0) * diffuse;

    // clear ice: mostly see-through with a cold blue tint, brighter at the edges where it reflects
    vec3 clearColor = vec3(0.84, 0.92, 1.0) * 0.8 + vec3(0.95, 0.98, 1.0) * fresnel * 0.6;
    float clearAlpha = 0.6 + 0.35 * fresnel;

    vec3 color = mix(clearColor, frostColor, frost);
    float alpha = mix(clearAlpha, 0.96, frost);

    // a sharp wet highlight and a softer sheen; the tip catches a little extra light
    float spec = pow(max(dot(N, H), 0.0), 160.0) * 1.6 + pow(max(dot(N, H), 0.0), 24.0) * 0.18;
    color += vec3(1.0) * spec * (1.0 - frost * 0.6);
    alpha = clamp(alpha + spec, 0.0, 1.0);
    color += vec3(0.85, 0.95, 1.0) * smoothstep(0.85, 1.0, vT) * 0.25;

    gl_FragColor = vec4(color, alpha);
    #include <colorspace_fragment>
  }
`;

function createIceMaterial() {
  return new THREE.ShaderMaterial({
    vertexShader: iceVertex,
    fragmentShader: iceFragment,
    uniforms: { uLightDir: { value: new THREE.Vector3(0.4, 0.8, 1) } },
    transparent: true,
  });
}

/**
 * Procedural icicles (used until public/models/icicles.glb exists), hanging from every part of
 * the surface that faces down. The logo spins around its vertical axis, so "down" in the model
 * stays down on screen. They hang in groups: longer where a "drip zone" is, shorter elsewhere.
 */
function buildIcicles(surface: THREE.BufferGeometry) {
  // One icicle: a lathed profile from a round base (y = 0) to a sharp tip (y = -1)
  const profile = [
    [1, 0.02],
    [0.95, -0.08],
    [0.78, -0.3],
    [0.52, -0.58],
    [0.3, -0.8],
    [0.1, -0.95],
    [0, -1],
  ].map(([x, y]) => new THREE.Vector2(x, y));
  // Resample the profile at 28 heights, so the ripples added in the shader have vertices to move
  const radiusAt = (y: number) => {
    for (let k = 0; k < profile.length - 1; k++) {
      const upper = profile[k];
      const lower = profile[k + 1];
      if (y <= upper.y && y >= lower.y) {
        return (
          upper.x + ((lower.x - upper.x) * (upper.y - y)) / (upper.y - lower.y)
        );
      }
    }
    return 1;
  };
  const detailed = new THREE.LatheGeometry(
    Array.from({ length: 28 }, (_, i) => {
      const y = -i / 27;
      return new THREE.Vector2(radiusAt(y), y);
    }),
    12,
  );
  const positions = detailed.getAttribute("position");
  const t = new Float32Array(positions.count);
  for (let i = 0; i < positions.count; i++) {
    t[i] = Math.min(1, Math.max(0, -positions.getY(i)));
  }
  detailed.setAttribute("aT", new THREE.BufferAttribute(t, 1));

  const random = seededRandom(11);
  const sampleMaterial = new THREE.MeshBasicMaterial();
  // setRandomGenerator exists in three but is missing from @types/three
  const sampler = new MeshSurfaceSampler(
    new THREE.Mesh(surface, sampleMaterial),
  ) as MeshSurfaceSampler & {
    setRandomGenerator: (randomFunction: () => number) => MeshSurfaceSampler;
  };
  sampler.setRandomGenerator(random).build();
  sampleMaterial.dispose();

  // Random points on down-facing surfaces, kept a little apart from each other
  const roots: THREE.Vector3[] = [];
  const point = new THREE.Vector3();
  const normal = new THREE.Vector3();
  for (let tries = 0; tries < 40000 && roots.length < ICICLE_COUNT; tries++) {
    sampler.sample(point, normal);
    if (normal.y > -0.7) continue;
    if (roots.some((root) => root.distanceTo(point) < ICICLE_SPACING)) continue;
    roots.push(point.clone());
  }

  const mesh = new THREE.InstancedMesh(
    detailed,
    createIceMaterial(),
    roots.length,
  );
  const matrix = new THREE.Matrix4();
  const rotation = new THREE.Quaternion();
  const tilt = new THREE.Euler();
  const size = new THREE.Vector3();
  roots.forEach((root, i) => {
    // drip zones: bands along the surface where meltwater runs, giving groups of long icicles
    const zone = Math.pow(
      0.5 + 0.5 * Math.sin(root.x * 0.045 + root.z * 0.03 + 1.3),
      2,
    );
    const length =
      ICICLE_MIN_LENGTH +
      (ICICLE_MAX_LENGTH - ICICLE_MIN_LENGTH) * zone * (0.45 + 0.55 * random());
    const radius = 1.8 + length * 0.13;
    tilt.set(
      (random() - 0.5) * 0.16,
      random() * Math.PI * 2,
      (random() - 0.5) * 0.16,
    );
    rotation.setFromEuler(tilt);
    size.set(radius, length, radius);
    // start slightly inside the surface, so the base is buried in the snow
    root.y += 1.5;
    mesh.setMatrixAt(i, matrix.compose(root, rotation, size));
  });
  mesh.instanceMatrix.needsUpdate = true;
  mesh.frustumCulled = false;
  mesh.castShadow = true;
  return mesh;
}

function ProceduralIcicles({ surface }: { surface: THREE.BufferGeometry }) {
  const mesh = useMemo(() => buildIcicles(surface), [surface]);
  useEffect(
    () => () => {
      mesh.geometry.dispose();
      (mesh.material as THREE.Material).dispose();
      mesh.dispose();
    },
    [mesh],
  );
  return <primitive object={mesh} />;
}

/**
 * Adds aT (0 at the top of each icicle, 1 at its tip) to a model with many separate icicles:
 * finds each connected piece and measures the vertex heights within it.
 */
function addIcicleLength(geometry: THREE.BufferGeometry) {
  const positions = geometry.getAttribute("position");
  const count = positions.count;
  const parent = new Int32Array(count);
  for (let i = 0; i < count; i++) parent[i] = i;
  const find = (i: number): number => {
    while (parent[i] !== i) {
      parent[i] = parent[parent[i]];
      i = parent[i];
    }
    return i;
  };
  const union = (a: number, b: number) => {
    const ra = find(a);
    const rb = find(b);
    if (ra !== rb) parent[ra] = rb;
  };
  // vertices at the same spot belong together (split normals/UV seams)
  const byPosition = new Map<string, number>();
  for (let i = 0; i < count; i++) {
    const key = `${Math.round(positions.getX(i) * 100)},${Math.round(positions.getY(i) * 100)},${Math.round(positions.getZ(i) * 100)}`;
    const first = byPosition.get(key);
    if (first === undefined) byPosition.set(key, i);
    else union(i, first);
  }
  // corners of a triangle belong together
  const index = geometry.getIndex();
  const corners = index ? index.count : count;
  for (let i = 0; i < corners; i += 3) {
    const a = index ? index.getX(i) : i;
    union(a, index ? index.getX(i + 1) : i + 1);
    union(a, index ? index.getX(i + 2) : i + 2);
  }
  const top = new Map<number, number>();
  const bottom = new Map<number, number>();
  for (let i = 0; i < count; i++) {
    const root = find(i);
    const y = positions.getY(i);
    top.set(root, Math.max(top.get(root) ?? -Infinity, y));
    bottom.set(root, Math.min(bottom.get(root) ?? Infinity, y));
  }
  const t = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    const root = find(i);
    const high = top.get(root) ?? 0;
    const low = bottom.get(root) ?? 0;
    t[i] = high - low > 0 ? (high - positions.getY(i)) / (high - low) : 0;
  }
  geometry.setAttribute("aT", new THREE.BufferAttribute(t, 1));
}

// Icicles made in Blender, in the same coordinates as blender/lb-hard-reference.obj
let iciclesPromise: Promise<THREE.BufferGeometry | null> | null = null;
function loadIciclesModel() {
  iciclesPromise ??= new GLTFLoader().loadAsync(ICICLES_URL).then(
    (gltf) => {
      const geometry = mergeSceneMeshes(gltf.scene);
      if (!geometry) return null;
      geometry.scale(
        ICICLES_MODEL_SCALE,
        ICICLES_MODEL_SCALE,
        ICICLES_MODEL_SCALE,
      );
      addIcicleLength(geometry);
      geometry.computeBoundingSphere();
      return geometry;
    },
    () => null, // no model yet: use the procedural icicles
  );
  return iciclesPromise;
}

function Icicles({ surface }: { surface: THREE.BufferGeometry }) {
  // undefined while checking for the Blender model, null if there is none
  const [model, setModel] = useState<THREE.BufferGeometry | null | undefined>(
    undefined,
  );
  const material = useMemo(() => createIceMaterial(), []);
  useEffect(() => () => material.dispose(), [material]);
  useEffect(() => {
    let cancelled = false;
    loadIciclesModel().then((loaded) => {
      if (!cancelled) setModel(loaded);
    });
    return () => {
      cancelled = true;
    };
  }, []);
  if (model === undefined) return null;
  if (model === null) return <ProceduralIcicles surface={surface} />;
  return <mesh geometry={model} material={material} castShadow />;
}

function Logo({
  surface,
  autoRotate,
}: {
  surface: LogoMaterialId;
  autoRotate: boolean;
}) {
  const spin = useRef<THREE.Group>(null);
  const pop = useRef<THREE.Group>(null);
  const speed = useRef(autoRotate ? SPIN_SPEED : 0);
  const popTime = useRef(1);
  const tilt = useRef<THREE.Group>(null);
  const [hovered, setHovered] = useState(false);
  const shadow = SHADOW[useSyncExternalStore(subscribeTheme, getTheme, () => "light" as const)];
  const viewport = useThree((state) => state.viewport);

  // Drag state lives in refs: it changes every pointer move and is read in useFrame
  const [canDrag] = useState(
    () => window.matchMedia("(hover: hover) and (pointer: fine)").matches,
  );
  const drag = useRef({
    active: false,
    lastX: 0,
    lastY: 0,
    lastTime: 0,
    velocity: 0, // rad/s around Y at the moment of release, carried on as inertia
    releasedAt: -Infinity, // clock time of the last release
    sinceHover: false, // dragged since the pointer came over the logo: hover no longer holds the spin
    pending: false, // touch: pressed, waiting for HOLD_MS before grabbing
    holdTimer: 0,
    startX: 0,
    startY: 0,
  });

  const startDrag = (x: number, y: number) => {
    Object.assign(drag.current, {
      active: true,
      lastX: x,
      lastY: y,
      lastTime: performance.now(),
      velocity: 0,
      sinceHover: true,
    });
    speed.current = 0;
  };

  const cancelHold = () => {
    const d = drag.current;
    window.clearTimeout(d.holdTimer);
    d.pending = false;
  };

  const onPointerDown = (e: ThreeEvent<PointerEvent>) => {
    if (e.pointerType === "mouse") {
      if (!canDrag || e.button !== 0) return;
      e.stopPropagation();
      (e.target as Element).setPointerCapture(e.pointerId);
      startDrag(e.clientX, e.clientY);
      setCursor(e, "grabbing");
      return;
    }
    // Touch / pen: grab only after a press. Until then the page scrolls as usual (the browser
    // cancels the pointer when a scroll starts, which also cancels the press).
    e.stopPropagation();
    (e.target as Element).setPointerCapture(e.pointerId);
    cancelHold();
    const d = drag.current;
    Object.assign(d, {
      pending: true,
      startX: e.clientX,
      startY: e.clientY,
      lastX: e.clientX,
      lastY: e.clientY,
    });
    d.holdTimer = window.setTimeout(() => {
      if (!d.pending) return;
      d.pending = false;
      startDrag(d.lastX, d.lastY);
      popTime.current = 0; // a small squish says "got it"
      if ("vibrate" in navigator) navigator.vibrate(10);
    }, HOLD_MS);
  };

  const onPointerMove = (e: ThreeEvent<PointerEvent>) => {
    const d = drag.current;
    if (d.pending) {
      Object.assign(d, { lastX: e.clientX, lastY: e.clientY });
      if (Math.hypot(e.clientX - d.startX, e.clientY - d.startY) > HOLD_SLOP) cancelHold();
      return;
    }
    if (!d.active || !spin.current || !tilt.current) return;
    const now = performance.now();
    const dx = e.clientX - d.lastX;
    const dy = e.clientY - d.lastY;
    const dt = Math.max(1, now - d.lastTime) / 1000;
    spin.current.rotation.y += dx * DRAG_SENSITIVITY;
    tilt.current.rotation.x = THREE.MathUtils.clamp(
      tilt.current.rotation.x + dy * DRAG_SENSITIVITY,
      -MAX_TILT,
      MAX_TILT,
    );
    // Smoothed, so one jittery last event doesn't decide the throw
    d.velocity = d.velocity * 0.6 + ((dx * DRAG_SENSITIVITY) / dt) * 0.4;
    Object.assign(d, { lastX: e.clientX, lastY: e.clientY, lastTime: now });
  };

  const endDrag = (e: ThreeEvent<PointerEvent>) => {
    const d = drag.current;
    if (d.pending) {
      cancelHold();
      (e.target as Element).releasePointerCapture(e.pointerId);
      return;
    }
    if (!d.active) return;
    (e.target as Element).releasePointerCapture(e.pointerId);
    d.active = false;
    d.releasedAt = -1; // set from the render clock on the next frame
    // A pause before letting go means no throw
    if (performance.now() - d.lastTime > 80) d.velocity = 0;
    speed.current = d.velocity;
    if (e.pointerType === "mouse") setCursor(e, "grab");
  };

  // While a touch holds the logo the page must not scroll (and a long press must not open the
  // context menu). touchmove needs a non-passive listener for preventDefault to count.
  const canvasEl = useThree((state) => state.gl.domElement);
  useEffect(() => {
    const d = drag.current;
    const blockScroll = (ev: TouchEvent) => {
      if (d.active) ev.preventDefault();
    };
    const blockMenu = (ev: Event) => {
      if (d.active || d.pending) ev.preventDefault();
    };
    canvasEl.addEventListener("touchmove", blockScroll, { passive: false });
    canvasEl.addEventListener("contextmenu", blockMenu);
    return () => {
      window.clearTimeout(d.holdTimer);
      canvasEl.removeEventListener("touchmove", blockScroll);
      canvasEl.removeEventListener("contextmenu", blockMenu);
    };
  }, [canvasEl]);

  const geometry = useMemo(() => buildLogoGeometry(), []);
  const soft = useSoftModel(
    surface === "gloss"
      ? GLOSS_MODEL_URL
      : surface === "balloon"
        ? SOFT_MODEL_URL
        : null,
  );
  useEffect(() => () => geometry.dispose(), [geometry]);

  const materials = useMemo(
    () => ({
      chrome: new THREE.MeshStandardMaterial({
        color: "#f2f2f2",
        metalness: 1,
        roughness: 0.04,
        envMapIntensity: 1.4,
      }),
      // Gold foil balloon: fully metallic, so all its colour comes from reflections; a little
      // roughness softens them like crinkled foil, and the clearcoat adds the plastic shine on top
      balloon: new THREE.MeshPhysicalMaterial({
        color: "#f2c14e",
        metalness: 1,
        roughness: 0.22,
        clearcoat: 1,
        clearcoatRoughness: 0.06,
        envMapIntensity: 1.4,
      }),
      snow: new THREE.ShaderMaterial({
        vertexShader: snowVertex,
        fragmentShader: snowFragment,
        uniforms: snowUniforms,
      }),
      // darkbrownground under the grass, so no gaps show through between the blades
      soil: new THREE.MeshStandardMaterial({ color: "#1b0d02", roughness: 1 }),
    }),
    [],
  );
  useEffect(
    () => () => Object.values(materials).forEach((m) => m.dispose()),
    [materials],
  );

  // The gloss gel reflects its own softbox studio instead of the shared room environment
  const gl = useThree((state) => state.gl);
  const glossEnvironment = useMemo(() => buildSoftboxEnvironment(gl), [gl]);
  const glossMaterial = useMemo(
    () => createGelMaterial(glossEnvironment),
    [glossEnvironment],
  );
  useEffect(() => () => glossEnvironment.dispose(), [glossEnvironment]);
  useEffect(() => () => glossMaterial.dispose(), [glossMaterial]);

  // Fit the logo to ~52 % of the shorter side
  const scale = (Math.min(viewport.width, viewport.height) * 0.52) / SIZE;

  // Restart the pop whenever the surface changes
  useEffect(() => {
    popTime.current = 0;
  }, [surface]);

  useFrame(({ clock }, delta) => {
    if (surface === "snow") snowUniforms.uTime.value = clock.elapsedTime;
    if (spin.current) {
      const d = drag.current;
      if (d.releasedAt === -1) d.releasedAt = clock.elapsedTime;
      if (!d.active) {
        // Hover holds the spin, unless the logo was dragged: then it resumes a moment after release
        const held = hovered && !d.sinceHover;
        const resting = clock.elapsedTime - d.releasedAt < RESUME_DELAY;
        const target = autoRotate && !held && !resting ? SPIN_SPEED : 0;
        // ease in/out of the stop — after a drag this is also the throw's inertia slowing down
        speed.current += (target - speed.current) * Math.min(1, delta * 3);
        spin.current.rotation.y += speed.current * delta;
        // The tilt settles back once the logo spins on its own again
        if (tilt.current && !resting && !held) {
          tilt.current.rotation.x *= 1 - Math.min(1, delta * 2);
        }
      }
    }
    if (pop.current && popTime.current < 1) {
      popTime.current = Math.min(1, popTime.current + delta / 0.45);
      const s = 1 - 0.12 * Math.sin(Math.PI * popTime.current); // squish and bounce back
      pop.current.scale.setScalar(s);
    }
  });

  // The floor the shadow falls on sits just below the logo (in world units, outside its rotation)
  const floorY = -(SOFT_MODEL_SIZE / 2) * scale - 0.3;

  return (
    <>
      <group scale={scale} rotation={[0.12, 0.5, 0]}>
        {/* Invisible sphere as hover target: its outline stays a circle whatever the rotation */}
        <mesh
          onPointerOver={(e) => {
            setHovered(true);
            if (canDrag) setCursor(e, "grab");
          }}
          onPointerOut={(e) => {
            setHovered(false);
            drag.current.sinceHover = false;
            if (!drag.current.active) setCursor(e, "");
          }}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
        >
          <sphereGeometry args={[SOFT_MODEL_SIZE / 2, 32, 16]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} />
        </mesh>
        <group ref={pop}>
          <group ref={tilt}>
          <group ref={spin}>
            {surface === "grass" && (
              <>
                <mesh
                  geometry={geometry}
                  material={materials.soil}
                  castShadow
                />
                <Grass surface={geometry} />
              </>
            )}
            {surface === "gloss" && (
              <mesh
                geometry={soft ?? geometry}
                material={glossMaterial}
                castShadow
              />
            )}
            {surface === "balloon" && (
              <mesh
                geometry={soft ?? geometry}
                material={materials.balloon}
                castShadow
              />
            )}
            {surface === "snow" && (
              <>
                <mesh
                  geometry={geometry}
                  material={materials.snow}
                  castShadow
                />
                <Icicles surface={geometry} />
              </>
            )}
            {surface === "chrome" && (
              <mesh
                geometry={geometry}
                material={materials.chrome}
                castShadow
              />
            )}
          </group>
          </group>
        </group>
      </group>
      {/* Invisible floor that only shows the shadow; it follows the light and the spinning logo */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, floorY, 0]}
        receiveShadow
      >
        <planeGeometry args={[40, 40]} />
        <shadowMaterial color={shadow.color} opacity={shadow.opacity} />
      </mesh>
    </>
  );
}

export default function Logo3D({
  active,
  surface,
}: {
  active: boolean;
  surface: LogoMaterialId;
}) {
  // Client-only component (loaded with ssr: false), so window is available here
  const [reduceMotion] = useState(
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );

  return (
    <Canvas
      // Render loop only runs while the lab is on screen
      frameloop={active ? "always" : "never"}
      dpr={[1, 1.5]}
      // Measure the layout size, not the on-screen one: when the menu scales the site down
      // (a CSS transform), getBoundingClientRect is shrunk and the canvas would shrink twice
      resize={{ offsetSize: true }}
      // slightly from above, so the floor (and the shadow on it) is visible under the logo
      camera={{ position: [0, 2.6, 10], fov: 35 }}
      gl={{ antialias: true, alpha: true }}
      shadows="soft"
      // A long press on the logo grabs it: no text selection or iOS callout
      style={{ userSelect: "none", WebkitUserSelect: "none", WebkitTouchCallout: "none" }}
    >
      <Environment />
      <directionalLight
        position={LIGHT_POSITION}
        intensity={1.2}
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-4}
        shadow-camera-right={4}
        shadow-camera-top={4}
        shadow-camera-bottom={-4}
        shadow-camera-near={1}
        shadow-camera-far={30}
        shadow-bias={-0.0005}
        shadow-normalBias={0.02}
      />
      <Logo surface={surface} autoRotate={!reduceMotion} />
    </Canvas>
  );
}
