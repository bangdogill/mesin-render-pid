// "The Ferryman Who Counted Coins Twice" — original Small Kindness 2D short.
// Scene built from scratch for this story (wooden ferry boat, two docks, coins,
// crowd payoff). Only the character-drawing library (toon.ts) is reused as a tool;
// no template story/theme/timeline is used. No postprocessing passes, so there is
// no InkPass dispose hazard. Deterministic from frame number.
import React, { useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { Pen, bodyFront, townsfolk, Outfit, Expr } from "./toon";

export const FERRY_FRAMES = 1781; // 59,37 s @30fps = VO CosyVoice terukur 58,46 + delay 0,3 + ekor 0,6
const FPS = 30;
const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
type V3 = [number, number, number];
const lerp3 = (a: V3, b: V3, u: number): V3 => [lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u)];

// 12 shots, contiguous. [start, end) — rangka 1650 frame diskala proporsional ke
// 1781 frame mengikuti VO terukur (visual tidak diperlambat di rakitan).
const SHOTS: [number, number][] = [
  [0, 162], [162, 291], [291, 421], [421, 550], [550, 680], [680, 842],
  [842, 1004], [1004, 1117], [1117, 1231], [1231, 1360], [1360, 1554], [1554, 1781],
];
const shotAt = (f: number) => {
  for (let i = 0; i < SHOTS.length; i++) if (f >= SHOTS[i][0] && f < SHOTS[i][1]) return { id: i + 1, u: (f - SHOTS[i][0]) / (SHOTS[i][1] - SHOTS[i][0]) };
  return { id: 12, u: 1 };
};

// ---------- cast (consistent outfits) ----------
const FERRYMAN: Outfit = { jacket: "#7d5a38", pants: "#3b3f52", boots: "#2e2018", hat: "cap", cap: "#a8434f", moustache: "#d8d8d8", build: "stout", skin: "#f5c9a0" };
const MOTHER: Outfit = { jacket: "#8a7a68", pants: "#4a4038", boots: "#3a2e24", hat: "bonnet", dress: "#9a8a76", skin: "#ecd0b6" };
const CHILD: Outfit = { jacket: "#c96a3a", pants: "#3b5b9a", boots: "#f4f1ea", hat: "cap", cap: "#e2453c", build: "kid", skin: "#ffe2c2" };
const GROWN: Outfit = { jacket: "#c96a3a", pants: "#3b5b9a", boots: "#4a3426", hat: "cap", cap: "#e2453c", skin: "#ffe2c2" };
const RICH: Outfit = { jacket: "#2c2c3a", pants: "#1e1e28", boots: "#14141c", hat: "tophat", moustache: "#2a201a", build: "stout", skin: "#ffe2c2" };

// ---------- actor sprites (toon drawings, cached) ----------
const texCache = new Map<string, THREE.CanvasTexture>();
function actorTex(o: Outfit, expr: Expr, mode: "stand" | "stroll" | "sit", phaseBucket: number, wave: boolean, seed: number) {
  const key = JSON.stringify([o, expr, mode, phaseBucket, wave, seed]);
  let t = texCache.get(key);
  if (!t) {
    const cv = document.createElement("canvas"); cv.width = 600; cv.height = 1000;
    const g = cv.getContext("2d")!;
    bodyFront(new Pen(g), o, { expr, mode, phase: phaseBucket / 8, wave: wave ? 1 : undefined, seed, lift: 46 });
    t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    texCache.set(key, t);
  }
  return t;
}
const Actor: React.FC<{ o: Outfit; expr?: Expr; mode?: "stand" | "stroll" | "sit"; pos: V3; s?: number; phase?: number; wave?: boolean; seed?: number; rotY?: number }> =
  ({ o, expr = "neutral", mode = "stand", pos, s = 1, phase = 0, wave = false, seed = 3, rotY = 0 }) => {
    const bucket = mode === "stroll" ? Math.floor(((phase % 1) + 1) % 1 * 8) : 0;
    const tex = actorTex(o, expr, mode, bucket, wave, seed);
    return (
      <mesh position={[pos[0], pos[1] + 1.03 * s, pos[2]]} rotation={[0, rotY, 0]} castShadow>
        <planeGeometry args={[1.55 * s, 2.16 * s]} />
        <meshLambertMaterial map={tex} alphaTest={0.45} side={THREE.DoubleSide} transparent={false} />
      </mesh>
    );
  };

// ---------- materials / helpers ----------
const M = (c: string, e = 0) => <meshLambertMaterial color={c} emissive={c} emissiveIntensity={e} />;
const Box: React.FC<{ p: V3; s: V3; c: string; r?: V3; e?: number }> = ({ p, s, c, r = [0, 0, 0], e = 0 }) => (
  <mesh position={p} rotation={r} castShadow receiveShadow><boxGeometry args={s} />{M(c, e)}</mesh>
);
const Cyl: React.FC<{ p: V3; rt: number; rb: number; h: number; c: string; r?: V3; seg?: number; e?: number }> =
  ({ p, rt, rb, h, c, r = [0, 0, 0], seg = 12, e = 0 }) => (
    <mesh position={p} rotation={r} castShadow receiveShadow><cylinderGeometry args={[rt, rb, h, seg]} />{M(c, e)}</mesh>
  );
const Sph: React.FC<{ p: V3; r: number; c: string; s?: V3; e?: number }> = ({ p, r, c, s = [1, 1, 1], e = 0 }) => (
  <mesh position={p} scale={s} castShadow><sphereGeometry args={[r, 14, 10]} />{M(c, e)}</mesh>
);

// deterministic pseudo-random
const rnd = (i: number) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

const House: React.FC<{ x: number; z: number; i: number; dawn: number }> = ({ x, z, i, dawn }) => {
  const w = 2.2 + rnd(i) * 1.2, h = 2.4 + rnd(i + 9) * 1.6;
  const wall = ["#e8d8b8", "#d9b48f", "#c9d4c5", "#e3c2b0", "#b8c8d8"][i % 5];
  const roof = ["#8c4a3a", "#6b4a2f", "#7a3b4a", "#4a5a6b"][i % 4];
  return (
    <group position={[x, 0, z]}>
      <Box p={[0, h / 2, 0]} s={[w, h, 2]} c={wall} />
      <mesh position={[0, h + 0.55, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
        <coneGeometry args={[w * 0.78, 1.1, 4]} />{M(roof)}
      </mesh>
      <Box p={[-w / 4, h * 0.55, 1.02]} s={[0.42, 0.55, 0.05]} c="#ffd98a" e={0.25 + dawn * 0.5} />
      <Box p={[w / 4, h * 0.55, 1.02]} s={[0.42, 0.55, 0.05]} c="#ffd98a" e={0.25 + dawn * 0.5} />
      <Box p={[0, 0.55, 1.02]} s={[0.55, 1.1, 0.06]} c="#5a3b2a" />
    </group>
  );
};

const signTex = (() => {
  let t: THREE.CanvasTexture | null = null;
  return () => {
    if (!t) {
      const cv = document.createElement("canvas"); cv.width = 512; cv.height = 256;
      const g = cv.getContext("2d")!;
      g.fillStyle = "#7a5a3a"; g.fillRect(0, 0, 512, 256);
      g.strokeStyle = "#4a3420"; g.lineWidth = 14; g.strokeRect(10, 10, 492, 236);
      g.fillStyle = "#fff3d8"; g.font = "bold 74px Georgia, serif"; g.textAlign = "center";
      g.fillText("LAST DAY", 256, 112);
      g.font = "bold 44px Georgia, serif"; g.fillText("thank you", 256, 188);
      t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
    }
    return t;
  };
})();

// camera per shot [posA, posB, lookA, lookB]
const CAM: [V3, V3, V3, V3][] = [
  [[-5.2, 2.2, 7.8], [-6.0, 1.95, 6.4], [-7.9, 1.35, 0], [-8.0, 1.3, 0]],          // 1 hook coins close (boat left dock)
  [[-2.5, 2.6, 10.5], [-3.4, 2.4, 9.2], [-7, 1.4, 0], [-7.2, 1.4, 0]],           // 2 boarding complain
  [[-3.2, 2.3, 8.6], [-4.2, 2.1, 7.4], [-7, 1.5, 0], [-7.2, 1.5, 0]],            // 3 greedy accusation
  [[0, 3.4, 13.5], [1.5, 3.0, 12], [0, 1.2, 0], [1, 1.2, 0]],                    // 4 rowing across wide
  [[5.0, 2.0, 6.8], [5.7, 1.85, 5.6], [7.55, 1.3, 0.3], [7.65, 1.25, 0.3]],             // 5 mother trembling (right dock)
  [[3.4, 2.4, 9.0], [4.4, 2.1, 7.6], [6.8, 1.2, 0], [7.0, 1.15, 0]],             // 6 slip pocket
  [[0, 3.8, 14.5], [0, 3.2, 12.5], [0, 1.1, 0], [0, 1.1, 0]],                    // 7 seasons montage
  [[-3.0, 2.5, 9.5], [-4.0, 2.3, 8.2], [-7, 1.4, 0], [-7.2, 1.4, 0]],            // 8 grown kid boards
  [[-3.6, 2.2, 8.8], [-4.6, 2.0, 7.2], [-7.4, 1.2, 0], [-7.6, 1.15, 0]],         // 9 last day sign
  [[-2.2, 3.2, 13], [-3.0, 2.9, 11.5], [-7.4, 1.3, 0], [-7.6, 1.3, 0]],          // 10 dock full fog
  [[-2.8, 2.7, 10.5], [-3.8, 2.4, 9], [-7, 1.25, 0], [-7.2, 1.2, 0]],            // 11 pay count twice
  [[-1.8, 3.0, 13.5], [-2.4, 2.7, 12], [-7.2, 1.4, 0], [-7.4, 1.45, 0]],             // 12 payoff sunrise
];
const SKY = ["#f2c99a", "#bcd8ee", "#bcd8ee", "#a8cdea", "#f0d0a8", "#f6d9ae", "#9fb6c9", "#bcd8ee", "#e8c9a0", "#d8cfc0", "#f2d3a0", "#ffd9a0"];
const SUNI = [0.75, 1.05, 1.05, 1.15, 0.9, 0.95, 0.8, 1.05, 0.85, 0.7, 0.9, 1.1];

const Scene: React.FC = () => {
  const f = useCurrentFrame();
  const t = f / FPS;
  const { id, u } = shotAt(f);
  const cam = CAM[id - 1];
  const camPos = lerp3(cam[0], cam[1], smooth(u));
  const camLook = lerp3(cam[2], cam[3], smooth(u));
  const { camera } = useThree();
  camera.position.set(...camPos);
  (camera as THREE.PerspectiveCamera).fov = 42;
  camera.lookAt(...camLook);
  (camera as THREE.PerspectiveCamera).updateProjectionMatrix();
  const dawn = id === 1 || id === 5 || id === 6 || id === 9 || id === 10 || id === 11 || id === 12 ? 1 : 0.35;

  // boat x per shot
  let boatX = -7.3, rowing = 0;
  if (id === 4) { boatX = lerp(-7.3, 7.3, smooth(u)); rowing = 1; }
  else if (id === 5 || id === 6) boatX = 7.3;
  else if (id === 7) { const ph = (u * 3) % 1, dir = Math.floor(u * 3) % 2 === 0; boatX = lerp(dir ? -7.3 : 7.3, dir ? 7.3 : -7.3, smooth(ph)); rowing = 1; }
  else if (id === 8) boatX = -7.3;
  const bob = Math.sin(t * 1.7) * 0.05;
  const boatY = 0.32 + bob;
  const oarA = rowing ? Math.sin(t * 2.6) * 0.55 : 0.25 + Math.sin(t * 1.7) * 0.05;
  const ferryExpr: Expr = id === 12 ? "relief_open" : id === 3 ? "smile" : id === 9 ? "smile_closed" : "smile";
  const counting = id === 1 || id === 6 || id === 11;
  const coinHop = (i: number) => {
    const ph = ((t * 1.4 + i * 0.5) % 1);
    return { x: lerp(-0.45, 0.45, ph) + (i % 2) * 0.12, y: Math.sin(ph * Math.PI) * 0.34, ph };
  };
  const pileCount = id < 11 ? 0 : id === 11 ? Math.floor(u * 70) : 70;
  const crowdN = id >= 10 ? 18 : id >= 2 ? 6 : 3;
  const tremble = id === 5 ? Math.sin(f * 2.3) * 0.022 : 0;
  const slipU = id === 6 ? smooth(clamp01((u - 0.35) / 0.45)) : 0;
  const season = id === 7 ? Math.floor(u * 3) : -1;

  const houses = useMemo(() => {
    const arr: { x: number; z: number; i: number }[] = [];
    for (let i = 0; i < 7; i++) arr.push({ x: -16 + i * 2.6 + rnd(i) * 0.8, z: -7.5 - rnd(i + 3) * 2.5, i });
    for (let i = 0; i < 7; i++) arr.push({ x: 10.8 + i * 2.6 + rnd(i + 20) * 0.8, z: -7.5 - rnd(i + 23) * 2.5, i: i + 7 });
    return arr;
  }, []);
  const pileCoins = useMemo(() => Array.from({ length: 70 }, (_, i) => ({
    x: -1.15 + rnd(i + 100) * 2.3, z: -0.55 + rnd(i + 200) * 1.1,
    y: 0.62 + Math.max(0, 0.5 - Math.abs(rnd(i + 100) - 0.5)) * rnd(i + 300) * 0.55,
    r: rnd(i + 400) * 0.9,
  })), []);

  return (
    <>
      <color attach="background" args={[season === 0 ? "#8fa5b5" : season === 2 ? "#e8c9a0" : SKY[id - 1]]} />
      <fog attach="fog" args={[season === 0 ? "#8fa5b5" : SKY[id - 1], id === 10 ? 9 : 20, id === 10 ? 26 : 46]} />
      <hemisphereLight args={["#fff2dd", "#5a7a8a", 0.95]} />
      <directionalLight position={[-8, 12, 7]} intensity={SUNI[id - 1]} castShadow
        shadow-mapSize-width={1024} shadow-mapSize-height={1024}
        shadow-camera-left={-16} shadow-camera-right={16} shadow-camera-top={14} shadow-camera-bottom={-6} />
      {/* sun disc + clouds */}
      <Sph p={[id === 12 ? lerp(-9, -6.5, u) : -10, id === 12 ? lerp(3.2, 5.2, u) : 6.4, -16]} r={1.15} c="#ffdf9a" e={0.85} />
      {[0, 1, 2, 3].map((i) => (
        <Sph key={i} p={[-13 + i * 8 + ((t * 0.14 + i * 3) % 4), 7.6 + (i % 2) * 1.1, -15]} r={1.5} c="#ffffff" s={[1.9, 0.55, 0.7]} e={0.12} />
      ))}
      {/* river */}
      <mesh position={[0, 0, 2]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[46, 30]} />{M(season === 0 ? "#4a6a7a" : "#4f87a0")}
      </mesh>
      {Array.from({ length: 26 }, (_, i) => {
        const x = -15 + ((rnd(i + 50) * 30 + t * (0.55 + rnd(i) * 0.5)) % 30);
        return <Box key={i} p={[x, 0.03, -3.4 + rnd(i + 60) * 7.5]} s={[0.9 + rnd(i + 70) * 1.3, 0.03, 0.09]} c="#bfe0ea" e={0.18} />;
      })}
      {/* banks + town */}
      <Box p={[-14.5, 0.45, -3]} s={[11, 0.9, 15]} c="#7a9a5a" />
      <Box p={[14.5, 0.45, -3]} s={[11, 0.9, 15]} c="#7a9a5a" />
      <Box p={[-9.6, 0.5, 0]} s={[1.6, 1.0, 7]} c="#9a8a72" />
      <Box p={[9.6, 0.5, 0]} s={[1.6, 1.0, 7]} c="#9a8a72" />
      {houses.map((h) => <House key={h.i} x={h.x} z={h.z} i={h.i} dawn={dawn} />)}
      {[-11.5, -10.2, 10.4, 12, -15, 15.5].map((x, i) => (
        <group key={i} position={[x, 0.9, -4.6 - (i % 3)]}>
          <Cyl p={[0, 0.7, 0]} rt={0.13} rb={0.17} h={1.4} c="#5a3b2a" />
          <Sph p={[0, 1.95, 0]} r={0.95} c={season === 2 ? "#c97a3a" : "#5d8a4a"} s={[1, 1.12, 1]} />
        </group>
      ))}
      {/* docks both banks */}
      {[-1, 1].map((side) => (
        <group key={side}>
          <Box p={[side * 8.55, 0.78, 0]} s={[2.3, 0.16, 3.4]} c="#8a6a48" />
          {[-1.45, 0, 1.45].map((z) => <Cyl key={z} p={[side * 7.6, 0.35, z]} rt={0.11} rb={0.11} h={0.9} c="#5f4630" />)}
          {[-1.45, 1.45].map((z) => <Cyl key={z} p={[side * 9.45, 0.35, z]} rt={0.11} rb={0.11} h={0.9} c="#5f4630" />)}
          <Cyl p={[side * 9.3, 1.75, -1.55]} rt={0.05} rb={0.05} h={1.9} c="#3a2e24" />
          <Sph p={[side * 9.3, 2.78, -1.55]} r={0.17} c="#ffd98a" e={dawn * 0.8} />
        </group>
      ))}
      {/* LAST DAY sign (shot 9+) */}
      {id >= 9 && (
        <group position={[-8.95, 0.86, 2.75]} rotation={[0, 0.5, 0]}>
          <Cyl p={[0, 0.55, 0]} rt={0.06} rb={0.06} h={1.1} c="#5f4630" />
          <mesh position={[0, 1.35, 0]} castShadow>
            <boxGeometry args={[1.5, 0.75, 0.07]} />
            <meshLambertMaterial map={signTex()} />
          </mesh>
        </group>
      )}
      {/* ===== boat ===== */}
      <group position={[boatX, boatY, 0]} rotation={[Math.sin(t * 1.7) * 0.018, 0, Math.sin(t * 1.3) * 0.022]}>
        <Box p={[0, 0.28, 0]} s={[3.1, 0.5, 1.35]} c="#7a5232" />
        <mesh position={[1.82, 0.34, 0]} rotation={[0, 0, -Math.PI / 2]} castShadow>
          <coneGeometry args={[0.68, 0.85, 4]} />{M("#7a5232")}
        </mesh>
        <mesh position={[-1.82, 0.34, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
          <coneGeometry args={[0.68, 0.85, 4]} />{M("#6f4a2c")}
        </mesh>
        <Box p={[0, 0.56, 0.68]} s={[3.3, 0.13, 0.14]} c="#96683e" />
        <Box p={[0, 0.56, -0.68]} s={[3.3, 0.13, 0.14]} c="#96683e" />
        <Box p={[-0.55, 0.5, 0]} s={[0.34, 0.1, 1.2]} c="#a87848" />
        <Box p={[0.65, 0.5, 0]} s={[0.34, 0.1, 1.2]} c="#a87848" />
        {/* crack on hull */}
        <Box p={[0.9, 0.3, 0.69]} s={[0.55, 0.045, 0.02]} c="#33241a" r={[0, 0, 0.5]} />
        <Box p={[1.12, 0.2, 0.69]} s={[0.4, 0.04, 0.02]} c="#33241a" r={[0, 0, -0.7]} />
        {/* oar */}
        <group position={[-1.25, 0.95, 0.55]} rotation={[oarA, 0, 0.5]}>
          <Cyl p={[0, -0.75, 0.35]} rt={0.045} rb={0.045} h={2.1} c="#8a6a48" r={[0.42, 0, 0]} />
          <Box p={[0, -1.62, 0.78]} s={[0.16, 0.62, 0.05]} c="#a87848" r={[0.42, 0, 0]} />
        </group>
        {/* lantern at bow */}
        <Cyl p={[1.55, 0.95, 0]} rt={0.04} rb={0.04} h={0.85} c="#3a2e24" />
        <Sph p={[1.55, 1.48, 0]} r={0.15} c="#ffd98a" e={dawn * 0.85} />
        {/* coin pile payoff */}
        {pileCoins.slice(0, pileCount).map((c, i) => (
          <Cyl key={i} p={[c.x, c.y, c.z]} rt={0.13} rb={0.13} h={0.045} c="#f2c94c" e={0.32} r={[c.r * 0.35, 0, c.r * 0.3]} seg={14} />
        ))}
        {/* ferryman hero, standing stern, always moving (breath/row sway) */}
        <Actor o={FERRYMAN} expr={ferryExpr} pos={[-1.05, 0.52 + Math.sin(t * (rowing ? 2.6 : 1.8)) * 0.035, 0]}
          seed={5} rotY={id === 4 || id === 7 ? 0.5 : 0.12} />
        {id === 12 && <Sph p={[-0.82, 2.28 - (u % 0.5) * 0.5, 0.42]} r={0.045} c="#7ec8e8" s={[0.8, 1.5, 0.8]} e={0.3} />}
        {/* passengers in boat */}
        {(id === 2 || id === 3 || id === 4 || id === 7) && <>
          <Actor o={RICH} expr={id === 3 ? "stern" : "nervous"} pos={[0.65, 0.52, -0.28]} seed={8} />
          <Actor o={townsfolk(1)} expr={id === 3 ? "nervous" : "neutral"} pos={[0.7, 0.52, 0.34]} seed={11} />
          <Actor o={townsfolk(4)} expr="neutral" pos={[-0.05, 0.52, 0.3]} seed={14} />
        </>}
        {id === 8 && <Actor o={GROWN} expr="grin" pos={[0.55, 0.52, 0.1]} seed={17} />}
        {/* counting coins hop between two piles on the bench */}
        {counting && <>
          <Cyl p={[-0.45, 0.6, 0.42]} rt={0.16} rb={0.16} h={0.1} c="#e8b93e" e={0.3} seg={14} />
          <Cyl p={[0.45, 0.6, 0.42]} rt={0.16} rb={0.16} h={0.1} c="#e8b93e" e={0.3} seg={14} />
          {[0, 1].map((i) => { const h = coinHop(i); return (
            <Cyl key={i} p={[h.x, 0.68 + h.y, 0.42]} rt={0.13} rb={0.13} h={0.04} c="#ffd95e" e={0.45}
              r={[h.ph * Math.PI * 2, 0, 0]} seg={14} />); })}
        </>}
      </group>
      {/* mother + child on right dock (shots 5-6) */}
      {(id === 5 || id === 6) && <>
        <Actor o={MOTHER} expr={id === 6 && u > 0.8 ? "relief" : "nervous"} pos={[8.35 + tremble, 0.86, 0.55]} seed={21} rotY={-0.25} />
        <Actor o={CHILD} expr="neutral" pos={[9.5, 0.86, 2.0]} s={0.62} seed={23} rotY={-0.2} />
        {/* her last coins, trembling in front of her */}
        {[0, 1, 2].map((i) => (
          <Cyl key={i} p={[7.55 + i * 0.17 + tremble * 1.6, 1.5 + Math.sin(f * 2.3 + i) * 0.015, 1.3]}
            rt={0.09} rb={0.09} h={0.035} c="#f2c94c" e={0.35} r={[Math.PI / 2.4, 0, 0]} seg={12} />
        ))}
      </>}
      {/* slip coin into her pocket (shot 6): hand + coin travel ferryman -> pocket */}
      {id === 6 && slipU > 0 && slipU < 1 && (
        <group position={lerp3([boatX - 0.55, 1.95, 0.55], [8.18, 1.55, 0.95], slipU)}>
          <Sph p={[0, 0, 0]} r={0.11} c="#f5c9a0" s={[1, 0.8, 1]} />
          <Cyl p={[0.05, -0.09, 0.06]} rt={0.1} rb={0.1} h={0.035} c="#ffd95e" e={0.55} r={[Math.PI / 2.3, 0, 0]} seg={12} />
        </group>
      )}
      {id === 6 && u > 0.82 && <Sph p={[8.18, 1.58, 1.0]} r={0.09} c="#ffe98a" e={0.9} s={[1, 1, 0.4]} />}
      {/* dock queue / crowd */}
      {Array.from({ length: crowdN }, (_, i) => {
        const onLeft = id !== 5 && id !== 6;
        const col = i % 6, row = Math.floor(i / 6);
        const x = (onLeft ? -1 : 1) * (9.15 + row * 0.85) + Math.sin(t * 1.4 + i * 1.7) * 0.03;
        const z = -1.55 + col * 0.62;
        if ((id === 5 || id === 6) && i > 2) return null;
        const paying = id === 11 && i === Math.floor(u * 6);
        return (
          <group key={i}>
            <Actor o={i === 0 && id >= 10 ? GROWN : townsfolk(i)} seed={30 + i}
              expr={id === 12 ? "grin" : id === 3 ? "stern" : id === 2 ? "nervous" : "smile"}
              mode={id === 11 && i < 6 ? "stroll" : "stand"} phase={t * 0.9 + i * 0.37}
              wave={id === 12} pos={[x, 0.86 + Math.abs(Math.sin(t * 2 + i)) * 0.02, z]} rotY={onLeft ? 0.3 : -0.3} />
            {(paying || id === 10) && <Cyl p={[x + (onLeft ? 0.42 : -0.42), 1.78, z + 0.3]} rt={0.1} rb={0.1} h={0.035}
              c="#ffd95e" e={0.5} r={[Math.PI / 2.3, 0, 0]} seg={12} />}
          </group>
        );
      })}
      {/* seasons particles */}
      {season === 0 && Array.from({ length: 55 }, (_, i) => (
        <Box key={i} p={[-13 + rnd(i + 500) * 26, 6.5 - ((t * 5.5 + rnd(i + 510) * 7) % 7), -2 + rnd(i + 520) * 6]}
          s={[0.025, 0.42, 0.025]} c="#cfe4f2" r={[0, 0, 0.18]} e={0.25} />
      ))}
      {season === 2 && Array.from({ length: 40 }, (_, i) => (
        <Box key={i} p={[-13 + ((rnd(i + 600) * 26 + t * 0.8) % 26), 5.5 - ((t * 0.9 + rnd(i + 610) * 6) % 6), -2 + rnd(i + 620) * 6]}
          s={[0.16, 0.03, 0.11]} c={i % 2 ? "#d98a3a" : "#b5653f"} r={[t + i, i, t * 0.7]} />
      ))}
      {season === 1 && <Sph p={[9, 7.4, -14]} r={1.3} c="#fff0b0" e={0.95} />}
    </>
  );
};


export const FerrymanShort: React.FC = () => {
  const f = useCurrentFrame();
  const { id } = shotAt(f);
  const [a, b] = SHOTS[id - 1];
  const fade = Math.max(clamp01(1 - (f - a) / 5), id < 12 ? clamp01(1 - (b - 1 - f) / 5) : 0) * 0.55;
  return (
    <AbsoluteFill style={{ background: SKY[id - 1] }}>
      <ThreeCanvas width={1080} height={1920} shadows gl={{ antialias: true, powerPreference: "high-performance" }}
        camera={{ fov: 42, near: 0.2, far: 90, position: CAM[0][0] }}>
        <Scene />
      </ThreeCanvas>
      {fade > 0.01 && <AbsoluteFill style={{ background: "#1a140f", opacity: fade }} />}
    </AbsoluteFill>
  );
};
