// Toon look kit (owner test, 2026-12-08, from a 3D-explainer Short): golden morning light, big painted cartoon clouds
// (sprites, always facing the camera), a hero bird whose claw pebble can be let go, and a falling hero pebble with a
// streak. Used by ToonKankarTest; pairs with the 2D GolSir puppets.
import React, { useMemo } from "react";
import * as THREE from "three";
import { Bird3D, type Light } from "./Feel3D";
import { canvasTex, hash2, type V3 } from "./World3D";

export const TOON_MORNING: Light = {
  top: "#2f62c4",
  mid: "#94bdf0",
  low: "#ffd6a2",
  sun: [0.35, 0.85, 0.4],
  sunCol: "#ffe0b0",
  sunI: 2.9,
  amb: "#cbbcd8",
  ambI: 1.0,
  fog: "#ecd2ae",
  near: 120,
  far: 1100,
  stars: 0,
};
/** The bird storm, still readable (the toon look never goes murky). */
export const TOON_STORM: Light = {
  top: "#2a2840",
  mid: "#7a6c7c",
  low: "#d8a87c",
  sun: [0.35, 0.85, 0.4],
  sunCol: "#ffdcb0",
  sunI: 2.5,
  amb: "#b8a8aa",
  ambI: 1.0,
  fog: "#a48c7c",
  near: 90,
  far: 900,
  stars: 0,
};

const H = (i: number, k: number) => hash2(i * 1.37 + k * 7.13, k * 3.31 + i * 0.71);

/** One painted cloud: lavender belly, cream lit top, a few brush streaks. */
const cloudTex = (seed: number) =>
  canvasTex(512, 256, (c) => {
    const blobs = Array.from({ length: 13 }, (_, i) => {
      const u = i / 12;
      const x = 70 + u * 372 + (H(i, seed) - 0.5) * 40;
      const r = 34 + 62 * Math.sin(Math.PI * u) * (0.6 + 0.4 * H(i, seed + 1));
      return { x, y: 196 - r * 0.55, r };
    });
    c.fillStyle = "#b4a2c8";
    for (const b of blobs) {
      c.beginPath();
      c.arc(b.x, b.y, b.r, 0, Math.PI * 2);
      c.fill();
    }
    c.fillStyle = "#e6d2dc";
    for (const b of blobs) {
      c.beginPath();
      c.arc(b.x - b.r * 0.06, b.y - b.r * 0.18, b.r * 0.86, 0, Math.PI * 2);
      c.fill();
    }
    c.fillStyle = "#fff6e6";
    for (const b of blobs) {
      c.beginPath();
      c.arc(b.x - b.r * 0.14, b.y - b.r * 0.34, b.r * 0.66, 0, Math.PI * 2);
      c.fill();
    }
    c.strokeStyle = "rgba(255,255,255,0.55)";
    c.lineCap = "round";
    for (let i = 0; i < 9; i++) {
      c.lineWidth = 3 + H(i, seed + 4) * 5;
      const x = 90 + H(i, seed + 5) * 330, y = 70 + H(i, seed + 6) * 90;
      c.beginPath();
      c.moveTo(x, y);
      c.quadraticCurveTo(x + 30, y - 10, x + 60 + H(i, seed + 7) * 40, y - 4);
      c.stroke();
    }
    // flat soft bottom
    c.globalCompositeOperation = "destination-out";
    const g = c.createLinearGradient(0, 196, 0, 230);
    g.addColorStop(0, "rgba(0,0,0,0)");
    g.addColorStop(1, "rgba(0,0,0,1)");
    c.fillStyle = g;
    c.fillRect(0, 196, 512, 60);
  });

/** Big cartoon clouds on a ring around `c`; `tint` darkens them (the bird storm), `west` 0..1 swallows the western ones. */
export const ToonClouds: React.FC<{ c: V3; n?: number; tint?: number; west?: number }> = ({ c, n = 16, tint = 0, west = 0 }) => {
  const sprites = useMemo(
    () =>
      Array.from({ length: n }, (_, i) => {
        const mat = new THREE.SpriteMaterial({ map: cloudTex(i % 6), transparent: true, depthWrite: false, fog: false });
        const s = new THREE.Sprite(mat);
        const a = (i / n) * Math.PI * 2 + H(i, 9) * 0.3;
        const d = 380 + H(i, 10) * 320;
        const w = 150 + H(i, 11) * 170;
        s.position.set(c[0] + Math.cos(a) * d, c[1] + 190 + H(i, 12) * 200, c[2] + Math.sin(a) * d);
        s.scale.set(w, w * 0.5, 1);
        return { s, mat, west: Math.cos(a) < -0.2 };
      }),
    [n, c[0], c[1], c[2]],
  );
  const lit = new THREE.Color("#ffffff"), dark = new THREE.Color("#4a4440");
  for (const { mat, west: w } of sprites) {
    const k = Math.min(1, tint + (w ? west * 0.9 : 0));
    mat.color.copy(lit).lerp(dark, k);
    mat.opacity = w ? 1 - west * 0.6 : 1;
  }
  return (
    <>
      {sprites.map(({ s }, i) => (
        <primitive key={i} object={s} />
      ))}
    </>
  );
};

/** Local bird point -> world, for a bird at `p` with yaw `rot` and scale `s`. */
export const birdToWorld = (p: V3, rot: number, s: number, l: V3): V3 => [
  p[0] + (l[0] * Math.cos(rot) + l[2] * Math.sin(rot)) * s,
  p[1] + l[1] * s,
  p[2] + (-l[0] * Math.sin(rot) + l[2] * Math.cos(rot)) * s,
];
export const BEAK_PEBBLE: V3 = [0, -0.005, -0.255];
export const CLAW_PEBBLE = (sd: number): V3 => [sd * 0.03, -0.08, 0.02];

/** Hero bird with its three pebbles; `released` hides the claw pebble on local side `side` (+1 / -1) and opens that foot. */
export const HeroBird: React.FC<{ p: V3; t: number; rot: number; s: number; released?: boolean; side?: number }> = ({ p, t, rot, s, released = false, side = 1 }) => {
  const peb = <meshStandardMaterial color="#8c5636" roughness={0.75} />;
  const leg = <meshStandardMaterial color="#3a2a1a" />;
  return (
    <group position={p} rotation={[0, rot, 0]} scale={s}>
      <Bird3D p={[0, 0, 0]} t={t} s={1} pebbles={false} />
      <mesh position={BEAK_PEBBLE}>
        <sphereGeometry args={[0.017, 10, 8]} />
        {peb}
      </mesh>
      {[-1, 1].map((sd) => (
        <group key={sd} position={[sd * 0.03, -0.07, 0.02]}>
          <mesh position={[0, 0.02, 0]} rotation={[sd === side && released ? 0.5 : 0, 0, 0]}>
            <cylinderGeometry args={[0.004, 0.004, 0.04, 4]} />
            {leg}
          </mesh>
          {!(sd === side && released) && (
            <mesh position={[0, -0.01, 0]} scale={[1, 0.8, 1.1]}>
              <sphereGeometry args={[0.021, 10, 8]} />
              {peb}
            </mesh>
          )}
        </group>
      ))}
    </group>
  );
};

/** The falling hero pebble with a soft streak behind it along `vel`. */
export const HeroPebble: React.FC<{ p: V3; vel: V3; r: number; streak?: number }> = ({ p, vel, r, streak = 1 }) => {
  const v = new THREE.Vector3(...vel);
  const sp = v.length();
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.clone().normalize());
  const len = Math.min(2.5, sp * 0.06) * streak;
  return (
    <group position={p}>
      <mesh scale={[1, 0.85, 1.1]}>
        <sphereGeometry args={[r, 14, 10]} />
        <meshStandardMaterial color="#8c5636" roughness={0.7} emissive="#2a1206" />
      </mesh>
      {len > 0.02 && (
        <mesh quaternion={q} position={v.clone().normalize().multiplyScalar(-len / 2).toArray()}>
          <cylinderGeometry args={[r * 0.9, r * 0.1, len, 8, 1, true]} />
          <meshBasicMaterial color="#fff1d8" transparent opacity={0.35} depthWrite={false} side={THREE.DoubleSide} />
        </mesh>
      )}
    </group>
  );
};
