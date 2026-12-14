// Hybrid 3D sets for main-bimaar-tha (2026-12-14), the channel's first film set in our own time:
// - FlatRoom: his small flat at night (peach walls, a barred window on the city, mustard sofa, walnut coffee table,
//   ceiling fan, floor lamp, key hook by the door, a shelf with the Nani's framed photo, a wall clock).
// - Phone3D: a phone lying on a table; its screen only glows (the call screen itself is drawn in 2D on top).
// - HospitalRoom: the Nani's room at night (two-tone mint walls, raised bed with rails, drip stand, heart monitor with
//   a running green trace, bedside cabinet, the empty visitor's chair, a door with a frosted pane, a window with blinds).
// - MistPlain: the Day (tasawwur): an endless pale-gold plain in drifting mist, nobody else, no light symbol.
// - DhabaFront: a roadside dhaba for AajStreet at night (tawa + gas flame, steaming pots, glass food case, bulbs).
// Driven by `t` (seconds) and plain numbers only.

import React, { useMemo } from "react";
import * as THREE from "three";
import { GardenSky } from "./Baagh3D";
import { canvasTex, hash2, type V3 } from "./World3D";

// ------------------------------------------------------------------ helpers
const Box: React.FC<{ p: V3; s: V3; c: string; r?: number; m?: number; e?: string; ei?: number; rot?: V3 }> = ({ p, s, c, r = 0.8, m = 0, e, ei = 0, rot }) => (
  <mesh position={p} rotation={rot}>
    <boxGeometry args={s} />
    <meshStandardMaterial color={c} roughness={r} metalness={m} emissive={e ?? "#000000"} emissiveIntensity={ei} />
  </mesh>
);
const Tube: React.FC<{ a: V3; b: V3; r: number; c: string; m?: number }> = ({ a, b, r, c, m = 0.6 }) => {
  const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  const len = d.length();
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize());
  const e = new THREE.Euler().setFromQuaternion(q);
  return (
    <mesh position={[(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2]} rotation={[e.x, e.y, e.z]}>
      <cylinderGeometry args={[r, r, len, 8]} />
      <meshStandardMaterial color={c} metalness={m} roughness={0.35} />
    </mesh>
  );
};
/** A wall in the XY plane (facing +z) from x=-w/2..w/2, y=0..h, with rectangular holes [x0, y0, x1, y1]. */
const holedWall = (w: number, h: number, holes: [number, number, number, number][]) => {
  const s = new THREE.Shape();
  s.moveTo(-w / 2, 0);
  s.lineTo(w / 2, 0);
  s.lineTo(w / 2, h);
  s.lineTo(-w / 2, h);
  s.closePath();
  for (const [x0, y0, x1, y1] of holes) {
    const p = new THREE.Path();
    p.moveTo(x0, y0);
    p.lineTo(x0, y1);
    p.lineTo(x1, y1);
    p.lineTo(x1, y0);
    p.closePath();
    s.holes.push(p);
  }
  return new THREE.ShapeGeometry(s);
};
const softDot = () =>
  canvasTex(128, 128, (c) => {
    const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, "rgba(255,255,255,1)");
    g.addColorStop(0.45, "rgba(255,255,255,0.55)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    c.fillStyle = g;
    c.fillRect(0, 0, 128, 128);
  });
/** Night city seen through a window: towers with lit windows under a deep blue sky. */
const cityTex = (seed: number) =>
  canvasTex(512, 256, (c) => {
    const g = c.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, "#0b1430");
    g.addColorStop(0.7, "#1c2a55");
    g.addColorStop(1, "#3a3a5a");
    c.fillStyle = g;
    c.fillRect(0, 0, 512, 256);
    for (let i = 0; i < 26; i++) {
      const x = hash2(i, seed) * 512;
      const w = 24 + hash2(i, seed + 1) * 46;
      const h = 60 + hash2(i, seed + 2) * 150;
      c.fillStyle = i % 3 ? "#121a30" : "#18223a";
      c.fillRect(x, 256 - h, w, h);
      for (let y = 256 - h + 8; y < 250; y += 12)
        for (let xx = x + 4; xx < x + w - 6; xx += 9)
          if (hash2(xx + seed, y) < 0.32) {
            c.fillStyle = hash2(y, xx) < 0.7 ? "#ffcf7a" : "#bfe0ff";
            c.fillRect(xx, y, 4, 5);
          }
    }
    c.fillStyle = "rgba(255,255,255,0.9)";
    for (let i = 0; i < 40; i++) c.fillRect(hash2(i, 9) * 512, hash2(i, 10) * 90, 1.5, 1.5);
  });

// ------------------------------------------------------------------ phone
export const PHONE_W = 0.072;
export const PHONE_L = 0.152;
/** A phone lying flat (screen up); `glow` 0..1 lights the screen (and the table around it) in `color`; `buzz` shakes it. */
/** The buzz shake of a ringing phone (the film's 2D screen UI follows the same numbers). */
export const phoneJitter = (t: number, buzz: number) => ({ dx: buzz * 0.0016 * Math.sin(t * 160), dyaw: buzz * 0.02 * Math.sin(t * 131) });
export const Phone3D: React.FC<{ at: V3; yaw?: number; glow?: number; color?: string; buzz?: number; t: number }> = ({ at, yaw = 0, glow = 0, color = "#6aa8ff", buzz = 0, t }) => {
  const { dx: jx, dyaw: jr } = phoneJitter(t, buzz);
  return (
    <group position={[at[0] + jx, at[1], at[2]]} rotation={[0, yaw + jr, 0]}>
      <mesh position={[0, 0.0045, 0]}>
        <boxGeometry args={[PHONE_W + 0.004, 0.009, PHONE_L + 0.004]} />
        <meshStandardMaterial color="#1a1c22" roughness={0.3} metalness={0.7} />
      </mesh>
      <mesh position={[0, 0.0092, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[PHONE_W - 0.004, PHONE_L - 0.006]} />
        <meshBasicMaterial color={new THREE.Color(glow > 0.02 ? color : "#05060a").multiplyScalar(0.25 + 1.1 * glow)} toneMapped={false} />
      </mesh>
      {glow > 0.02 && <pointLight position={[0, 0.12, 0]} intensity={0.55 * glow} distance={1.6} color={color} />}
    </group>
  );
};

// ------------------------------------------------------------------ his flat
export const FLAT = { w: 3.0, back: -3.0, front: 3.4, h: 2.85 };
export const DOOR_Z: [number, number] = [0.25, 1.2]; // the flat's door in the left wall (x = -FLAT.w)
export const KEY_HOOK: V3 = [-2.97, 1.42, 1.55];
export const TABLE_TOP = 0.44;
export const PHONE_AT: V3 = [0.36, TABLE_TOP, -1.32];
const floorTex = () =>
  canvasTex(
    512,
    512,
    (c) => {
      c.fillStyle = "#b9a184";
      c.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 2600; i++) {
        const v = hash2(i, 3);
        c.fillStyle = v < 0.4 ? "rgba(90,70,50,0.35)" : v < 0.8 ? "rgba(240,225,200,0.35)" : "rgba(150,60,40,0.3)";
        c.fillRect(hash2(i, 1) * 512, hash2(i, 2) * 512, 2 + v * 4, 2 + v * 3);
      }
      c.strokeStyle = "rgba(60,45,30,0.45)";
      c.lineWidth = 3;
      for (let k = 0; k <= 512; k += 128) {
        c.beginPath();
        c.moveTo(k, 0);
        c.lineTo(k, 512);
        c.moveTo(0, k);
        c.lineTo(512, k);
        c.stroke();
      }
    },
    [3, 3],
  );
const plasterTex = (base: string) =>
  canvasTex(
    256,
    256,
    (c) => {
      c.fillStyle = base;
      c.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 900; i++) {
        c.fillStyle = `rgba(${hash2(i, 5) < 0.5 ? "255,255,255" : "60,40,30"},${0.03 + hash2(i, 6) * 0.05})`;
        c.beginPath();
        c.arc(hash2(i, 7) * 256, hash2(i, 8) * 256, 2 + hash2(i, 9) * 9, 0, Math.PI * 2);
        c.fill();
      }
    },
    [1, 1],
  );
const rugTex = () =>
  canvasTex(256, 192, (c) => {
    c.fillStyle = "#7a1e24";
    c.fillRect(0, 0, 256, 192);
    c.strokeStyle = "#e0b060";
    c.lineWidth = 6;
    c.strokeRect(12, 12, 232, 168);
    c.strokeStyle = "#1e3a5a";
    c.lineWidth = 4;
    c.strokeRect(24, 24, 208, 144);
    for (let i = 0; i < 5; i++) {
      c.fillStyle = i % 2 ? "#e0b060" : "#2a5a7a";
      c.beginPath();
      c.moveTo(128, 50 + i * 4);
      c.lineTo(190 - i * 10, 96);
      c.lineTo(128, 142 - i * 4);
      c.lineTo(66 + i * 10, 96);
      c.closePath();
      c.fill();
    }
  });
/** The framed photo on the shelf: an old woman in a white dupatta, smiling (painted, small). */
const photoTex = () =>
  canvasTex(128, 160, (c) => {
    c.fillStyle = "#d8c8a8";
    c.fillRect(0, 0, 128, 160);
    c.fillStyle = "#f2efe8";
    c.beginPath();
    c.ellipse(64, 78, 40, 52, 0, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = "#c08a64";
    c.beginPath();
    c.ellipse(64, 80, 24, 30, 0, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = "#5a3a2a";
    c.lineWidth = 2;
    c.beginPath();
    c.arc(64, 88, 9, 0.2, Math.PI - 0.2);
    c.stroke();
    c.fillStyle = "#2a1a14";
    c.fillRect(53, 74, 5, 3);
    c.fillRect(70, 74, 5, 3);
    c.fillStyle = "#8fb8c8";
    c.fillRect(20, 130, 88, 30);
  });

export const FlatRoom: React.FC<{ t: number; lamp?: number; door?: number; keys?: number; fan?: number; city?: number }> = ({ t, lamp = 0, door = 0, keys = 1, fan = 1, city = 1 }) => {
  const floor = useMemo(floorTex, []);
  const wall = useMemo(() => plasterTex("#d9b49a"), []);
  const rug = useMemo(rugTex, []);
  const view = useMemo(() => cityTex(4), []);
  const photo = useMemo(photoTex, []);
  const backWall = useMemo(() => holedWall(2 * FLAT.w, FLAT.h, [[-0.2, 1.0, 1.6, 2.25]]), []);
  const leftWall = useMemo(() => {
    const mid = (FLAT.back + FLAT.front) / 2; // rotated +90 deg about y: local x = -(world z - mid)
    return holedWall(FLAT.front - FLAT.back, FLAT.h, [[-(DOOR_Z[1] - mid), 0, -(DOOR_Z[0] - mid), 2.1]]);
  }, []);
  const { w, back, front, h } = FLAT;
  const sway = Math.sin(t * 0.9) * 0.05;
  const fanA = t * 5.2 * fan;
  const lampCol = new THREE.Color("#ffd49a").multiplyScalar(0.2 + 2.2 * lamp);
  return (
    <group>
      {/* floor, rug, ceiling */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, (back + front) / 2]}>
        <planeGeometry args={[2 * w, front - back]} />
        <meshStandardMaterial map={floor} roughness={0.55} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0.4, 0.006, -1.35]}>
        <planeGeometry args={[2.3, 1.6]} />
        <meshStandardMaterial map={rug} roughness={1} />
      </mesh>
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, h, (back + front) / 2]}>
        <planeGeometry args={[2 * w, front - back]} />
        <meshStandardMaterial color="#e8dccb" roughness={1} />
      </mesh>
      {/* walls: back (window hole), left (door hole), right */}
      <mesh geometry={backWall} position={[0, 0, back]}>
        <meshStandardMaterial map={wall} roughness={0.95} />
      </mesh>
      <mesh geometry={leftWall} position={[-w, 0, (back + front) / 2]} rotation={[0, Math.PI / 2, 0]}>
        <meshStandardMaterial map={wall} roughness={0.95} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[w, h / 2, (back + front) / 2]} rotation={[0, -Math.PI / 2, 0]}>
        <planeGeometry args={[front - back, h]} />
        <meshStandardMaterial map={wall} roughness={0.95} />
      </mesh>
      {/* skirting */}
      <Box p={[0, 0.05, back + 0.01]} s={[2 * w, 0.1, 0.02]} c="#6a4a34" />
      <Box p={[w - 0.01, 0.05, (back + front) / 2]} s={[0.02, 0.1, front - back]} c="#6a4a34" />
      {/* the window: city view, frame, grill, sill, curtains */}
      <mesh position={[0.7, 1.62, back - 0.6]}>
        <planeGeometry args={[4.2, 2.2]} />
        <meshBasicMaterial map={view} color={new THREE.Color("#ffffff").multiplyScalar(0.55 + 0.45 * city)} toneMapped={false} />
      </mesh>
      {[
        [0.7, 2.27, 1.9, 0.06],
        [0.7, 0.98, 1.9, 0.06],
      ].map(([x, y, ww, hh], i) => (
        <Box key={`wf${i}`} p={[x, y, back + 0.02]} s={[ww, hh, 0.12]} c="#ece6d8" />
      ))}
      {[-0.23, 1.63].map((x, i) => (
        <Box key={`wv${i}`} p={[x, 1.62, back + 0.02]} s={[0.06, 1.32, 0.12]} c="#ece6d8" />
      ))}
      {Array.from({ length: 7 }, (_, i) => (
        <Tube key={`g${i}`} a={[-0.02 + i * 0.24, 1.0, back + 0.06]} b={[-0.02 + i * 0.24, 2.24, back + 0.06]} r={0.008} c="#2a2a30" />
      ))}
      {[1.35, 1.75].map((y, i) => (
        <Tube key={`gh${i}`} a={[-0.2, y, back + 0.06]} b={[1.6, y, back + 0.06]} r={0.008} c="#2a2a30" />
      ))}
      <Box p={[0.7, 0.95, back + 0.1]} s={[2.0, 0.04, 0.2]} c="#ece6d8" />
      {[
        [-0.5, -1],
        [1.9, 1],
      ].map(([x, s], i) => (
        <mesh key={`c${i}`} position={[x + s * sway * 0.6, 1.5, back + 0.14]} rotation={[0, s * 0.12 + sway * 0.4, s * sway * 0.15]}>
          <planeGeometry args={[0.62, 1.95, 6, 1]} />
          <meshStandardMaterial color="#2b5c63" roughness={1} side={THREE.DoubleSide} />
        </mesh>
      ))}
      <Tube a={[-0.9, 2.5, back + 0.12]} b={[2.3, 2.5, back + 0.12]} r={0.012} c="#8a6a4a" />
      {/* sofa under the window */}
      <group position={[0.4, 0, back + 0.48]}>
        <Box p={[0, 0.22, 0.08]} s={[2.2, 0.26, 0.78]} c="#b8862c" r={1} />
        <Box p={[0, 0.39, 0.12]} s={[2.0, 0.1, 0.7]} c="#c99634" r={1} />
        <Box p={[0, 0.66, -0.26]} s={[2.2, 0.56, 0.2]} c="#b07e28" r={1} />
        {[-1, 1].map((s) => (
          <Box key={s} p={[s * 1.06, 0.5, 0.08]} s={[0.16, 0.3, 0.78]} c="#a87424" r={1} />
        ))}
        <Box p={[-0.6, 0.6, -0.12]} s={[0.46, 0.4, 0.14]} c="#2b6c72" r={1} rot={[0.15, 0.1, 0.08]} />
        <Box p={[0.62, 0.6, -0.12]} s={[0.42, 0.38, 0.14]} c="#efe4cc" r={1} rot={[0.12, -0.15, -0.1]} />
        {[-1, 1].flatMap((s) => [-1, 1].map((q) => <Box key={`${s}${q}`} p={[s * 1.0, 0.05, 0.08 + q * 0.3]} s={[0.06, 0.1, 0.06]} c="#3a2618" />))}
      </group>
      {/* coffee table + things on it (the phone is placed by the film) */}
      <group position={[0.4, 0, -1.35]}>
        <Box p={[0, TABLE_TOP - 0.02, 0]} s={[1.05, 0.04, 0.58]} c="#5a3a24" r={0.45} />
        <Box p={[0, 0.12, 0]} s={[0.95, 0.02, 0.5]} c="#4a2e1c" r={0.6} />
        {[-1, 1].flatMap((s) => [-1, 1].map((q) => <Box key={`${s}${q}`} p={[s * 0.47, 0.21, q * 0.24]} s={[0.05, 0.42, 0.05]} c="#4a2e1c" />))}
        {/* cutting chai glass, biscuit packet, remote, newspaper */}
        <mesh position={[0.34, TABLE_TOP + 0.045, 0.08]}>
          <cylinderGeometry args={[0.03, 0.024, 0.09, 12]} />
          <meshStandardMaterial color="#c8e0e8" transparent opacity={0.5} roughness={0.05} />
        </mesh>
        <mesh position={[0.34, TABLE_TOP + 0.035, 0.08]}>
          <cylinderGeometry args={[0.027, 0.023, 0.062, 12]} />
          <meshStandardMaterial color="#b86a2a" roughness={0.3} />
        </mesh>
        <Box p={[-0.3, TABLE_TOP + 0.015, 0.1]} s={[0.16, 0.03, 0.09]} c="#d02a2a" rot={[0, 0.4, 0]} />
        <Box p={[-0.12, TABLE_TOP + 0.008, -0.14]} s={[0.05, 0.016, 0.17]} c="#202024" rot={[0, -0.3, 0]} />
        <Box p={[0.15, TABLE_TOP + 0.004, -0.15]} s={[0.3, 0.008, 0.22]} c="#e4e0d4" rot={[0, 0.2, 0]} />
      </group>
      {/* floor lamp (off until the end) */}
      <group position={[-1.75, 0, back + 0.55]}>
        <mesh position={[0, 0.02, 0]}>
          <cylinderGeometry args={[0.16, 0.18, 0.04, 20]} />
          <meshStandardMaterial color="#2a2a2e" metalness={0.6} roughness={0.4} />
        </mesh>
        <Tube a={[0, 0.02, 0]} b={[0, 1.45, 0]} r={0.012} c="#2a2a2e" />
        <mesh position={[0, 1.52, 0]}>
          <cylinderGeometry args={[0.15, 0.24, 0.3, 20, 1, true]} />
          <meshStandardMaterial color="#efe0c0" emissive="#ffcf8a" emissiveIntensity={0.05 + 1.4 * lamp} side={THREE.DoubleSide} roughness={1} />
        </mesh>
        <mesh position={[0, 1.46, 0]}>
          <sphereGeometry args={[0.05, 12, 8]} />
          <meshBasicMaterial color={lampCol} toneMapped={false} />
        </mesh>
        {lamp > 0.02 && <pointLight position={[0, 1.4, 0.15]} intensity={2.6 * lamp} distance={7} color="#ffc98a" />}
      </group>
      {/* ceiling fan */}
      <group position={[0.4, h, -1.1]}>
        <Tube a={[0, 0, 0]} b={[0, -0.34, 0]} r={0.015} c="#e8e2d6" m={0.2} />
        <mesh position={[0, -0.4, 0]}>
          <cylinderGeometry args={[0.11, 0.13, 0.12, 20]} />
          <meshStandardMaterial color="#ece6da" roughness={0.5} metalness={0.2} />
        </mesh>
        <group position={[0, -0.43, 0]} rotation={[0, fanA, 0]}>
          {[0, 1, 2].map((i) => (
            <mesh key={i} rotation={[0, (i * 2 * Math.PI) / 3, 0]} position={[Math.cos((i * 2 * Math.PI) / 3) * 0.42, 0, -Math.sin((i * 2 * Math.PI) / 3) * 0.42]}>
              <boxGeometry args={[0.66, 0.012, 0.11]} />
              <meshStandardMaterial color="#e4ddd0" roughness={0.6} />
            </mesh>
          ))}
        </group>
      </group>
      {/* right wall: shelf with books + the Nani's framed photo, wall clock, calendar */}
      <group position={[w - 0.14, 0, -0.9]}>
        <Box p={[0, 1.42, 0]} s={[0.26, 0.03, 1.6]} c="#6a4a34" />
        {Array.from({ length: 9 }, (_, i) => (
          <Box key={i} p={[0, 1.55 + hash2(i, 2) * 0.03, -0.7 + i * 0.075]} s={[0.2, 0.2 + hash2(i, 3) * 0.08, 0.06]} c={["#8a2a2a", "#2a4a7a", "#d0a040", "#3a6a4a", "#6a3a6a"][i % 5]} r={0.9} />
        ))}
        <group position={[-0.02, 1.58, 0.45]} rotation={[0, -Math.PI / 2, 0.0]}>
          <Box p={[0, 0, -0.01]} s={[0.2, 0.25, 0.02]} c="#8a5a24" r={0.4} m={0.3} />
          <mesh position={[0, 0, 0.002]}>
            <planeGeometry args={[0.16, 0.2]} />
            <meshStandardMaterial map={photo} roughness={0.6} />
          </mesh>
        </group>
      </group>
      <group position={[w - 0.02, 2.15, 0.55]} rotation={[0, -Math.PI / 2, 0]}>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.17, 0.17, 0.03, 24]} />
          <meshStandardMaterial color="#f4efe4" roughness={0.6} />
        </mesh>
        {[
          [-((Math.floor(t) % 60) / 60) * Math.PI * 2, 0.14, 0.006, "#c02020", 0.022],
          [-2.2, 0.09, 0.014, "#202020", 0.02],
          [0.9, 0.12, 0.012, "#202020", 0.021],
        ].map(([a, len, wd, col, z], i) => (
          <group key={i} position={[0, 0, z as number]} rotation={[0, 0, a as number]}>
            <mesh position={[0, (len as number) / 2, 0]}>
              <planeGeometry args={[wd as number, len as number]} />
              <meshBasicMaterial color={col as string} />
            </mesh>
          </group>
        ))}
      </group>
      <Box p={[w - 0.015, 1.1, 1.4]} s={[0.01, 0.42, 0.3]} c="#f0ece0" r={1} />
      <Box p={[w - 0.012, 1.22, 1.4]} s={[0.01, 0.12, 0.28]} c="#c03a2a" r={1} />
      {/* the door (left wall) with the warm stair light behind it, and the key hook */}
      <group position={[-w, 0, 0]}>
        <Box p={[0.02, 2.14, (DOOR_Z[0] + DOOR_Z[1]) / 2]} s={[0.12, 0.08, DOOR_Z[1] - DOOR_Z[0] + 0.16]} c="#5a3a24" />
        {DOOR_Z.map((z, i) => (
          <Box key={i} p={[0.02, 1.05, z + (i ? 0.04 : -0.04)]} s={[0.12, 2.1, 0.08]} c="#5a3a24" />
        ))}
        <group position={[0.03, 0, DOOR_Z[0]]} rotation={[0, door * 1.75, 0]}>
          <Box p={[0, 1.04, (DOOR_Z[1] - DOOR_Z[0]) / 2]} s={[0.05, 2.06, DOOR_Z[1] - DOOR_Z[0] - 0.02]} c="#7a5032" r={0.6} />
          {[0.55, 1.5].map((y, i) => (
            <Box key={i} p={[0.03, y, (DOOR_Z[1] - DOOR_Z[0]) / 2]} s={[0.01, 0.7, 0.62]} c="#6a4228" r={0.6} />
          ))}
          <Box p={[0.06, 1.0, DOOR_Z[1] - DOOR_Z[0] - 0.12]} s={[0.03, 0.03, 0.12]} c="#d0b060" m={0.8} r={0.3} />
        </group>
        <mesh position={[-0.7, 1.2, (DOOR_Z[0] + DOOR_Z[1]) / 2]} rotation={[0, Math.PI / 2, 0]}>
          <planeGeometry args={[2.2, 2.6]} />
          <meshBasicMaterial color={new THREE.Color("#ffcf8a").multiplyScalar(0.35 + 1.1 * door)} toneMapped={false} />
        </mesh>
        {door > 0.05 && <pointLight position={[0.5, 1.9, (DOOR_Z[0] + DOOR_Z[1]) / 2]} intensity={3.2 * door} distance={6} color="#ffc27a" />}
        <Box p={[0.03, KEY_HOOK[1], KEY_HOOK[2]]} s={[0.03, 0.1, 0.3]} c="#7a5032" />
        {keys > 0.5 && (
          <group position={[0.06, KEY_HOOK[1] - 0.08, KEY_HOOK[2] + 0.06]}>
            <mesh rotation={[0, Math.PI / 2, 0]}>
              <torusGeometry args={[0.022, 0.004, 6, 16]} />
              <meshStandardMaterial color="#d8d8dc" metalness={0.9} roughness={0.25} />
            </mesh>
            <Box p={[0, -0.045, 0.006]} s={[0.006, 0.06, 0.018]} c="#d0b060" m={0.9} r={0.3} rot={[0.2, 0, 0]} />
            <Box p={[0, -0.04, -0.012]} s={[0.006, 0.05, 0.015]} c="#c8c8cc" m={0.9} r={0.3} rot={[-0.3, 0, 0]} />
          </group>
        )}
      </group>
      {/* light: cool city glow through the window, a low blue fill */}
      <ambientLight intensity={0.16 + 0.1 * lamp} color="#5a6a9a" />
      <hemisphereLight args={["#4a5a8a", "#2a1a14", 0.25]} />
      <pointLight position={[0.7, 1.7, back - 0.4]} intensity={1.6 * city} distance={7} color="#7a9cff" />
    </group>
  );
};

// ------------------------------------------------------------------ hospital room
export const WARD = { w: 3.0, back: -3.4, front: 3.2, h: 2.75 };
export const BED = { x: 0.42, hip: -2.45, foot: -1.25, head: -3.3, top: 0.62, half: 0.46 };
export const CHAIR_AT: V3 = [-0.62, 0, -2.0]; // the empty visitor's chair, facing the bed (+x)
export const WARD_DOOR_Z: [number, number] = [-0.2, 0.9]; // the door in the right wall (x = WARD.w)
const wardWallTex = () =>
  canvasTex(
    64,
    512,
    (c) => {
      c.fillStyle = "#e6e8de";
      c.fillRect(0, 0, 64, 512);
      c.fillStyle = "#97bfae";
      c.fillRect(0, 300, 64, 212);
      c.fillStyle = "#7aa894";
      c.fillRect(0, 294, 64, 8);
      for (let i = 0; i < 160; i++) {
        c.fillStyle = `rgba(0,0,0,${0.02 + hash2(i, 4) * 0.03})`;
        c.fillRect(hash2(i, 1) * 64, hash2(i, 2) * 512, 3, 3);
      }
    },
    [1, 1],
  );
const vinylTex = () =>
  canvasTex(
    256,
    256,
    (c) => {
      c.fillStyle = "#c8cec4";
      c.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 1600; i++) {
        c.fillStyle = hash2(i, 1) < 0.5 ? "rgba(90,110,100,0.25)" : "rgba(255,255,255,0.3)";
        c.fillRect(hash2(i, 2) * 256, hash2(i, 3) * 256, 2, 2);
      }
    },
    [6, 6],
  );
const ecgTex = () =>
  canvasTex(512, 128, (c) => {
    c.fillStyle = "#04120c";
    c.fillRect(0, 0, 512, 128);
    c.strokeStyle = "rgba(60,140,100,0.25)";
    c.lineWidth = 1;
    for (let x = 0; x < 512; x += 32) {
      c.beginPath();
      c.moveTo(x, 0);
      c.lineTo(x, 128);
      c.stroke();
    }
    c.strokeStyle = "#5dff9a";
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(0, 70);
    for (let b = 0; b < 4; b++) {
      const x = b * 128;
      c.lineTo(x + 50, 70);
      c.lineTo(x + 56, 62);
      c.lineTo(x + 62, 70);
      c.lineTo(x + 70, 70);
      c.lineTo(x + 76, 18);
      c.lineTo(x + 83, 100);
      c.lineTo(x + 89, 70);
      c.lineTo(x + 104, 64);
      c.lineTo(x + 112, 70);
      c.lineTo(x + 128, 70);
    }
    c.stroke();
  });
/** Someone passing behind a frosted pane: a soft dark head and shoulders on a clear background. */
const passerTex = () => {
  const tex = canvasTex(128, 224, (c) => {
    c.filter = "blur(7px)";
    c.fillStyle = "rgba(34,40,52,0.95)";
    c.beginPath();
    c.arc(64, 64, 25, 0, Math.PI * 2);
    c.fill();
    c.beginPath();
    c.moveTo(16, 230);
    c.quadraticCurveTo(18, 104, 64, 98);
    c.quadraticCurveTo(110, 104, 112, 230);
    c.fill();
  });
  tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
};
const slide = (tex: THREE.Texture, x: number) => {
  tex.offset.x = x;
  return tex;
};

export const HospitalRoom: React.FC<{ t: number; chair?: boolean; passer?: number; reading?: number }> = ({ t, chair = true, passer = -1, reading = 1 }) => {
  const wall = useMemo(wardWallTex, []);
  const floor = useMemo(vinylTex, []);
  const ecg = useMemo(ecgTex, []);
  const pTex = useMemo(passerTex, []);
  const view = useMemo(() => cityTex(11), []);
  ecg.offset.x = (t * 0.55) % 1;
  const { w, back, front, h } = WARD;
  const leftWall = useMemo(() => holedWall(front - back, h, [[-(-0.6 - (back + front) / 2), 1.0, -(-2.2 - (back + front) / 2), 2.15]]), [back, front, h]);
  const rightWall = useMemo(() => holedWall(front - back, h, [[WARD_DOOR_Z[0] - (back + front) / 2, 0, WARD_DOOR_Z[1] - (back + front) / 2, 2.15]]), [back, front, h]);
  const mid = (back + front) / 2;
  // the raised head of the bed: from the hip line up to the head at 55 degrees
  const tilt = 0.95;
  const restLen = 0.95;
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, mid]}>
        <planeGeometry args={[2 * w, front - back]} />
        <meshStandardMaterial map={floor} roughness={0.35} metalness={0.05} />
      </mesh>
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, h, mid]}>
        <planeGeometry args={[2 * w, front - back]} />
        <meshStandardMaterial color="#e2e4dc" roughness={1} />
      </mesh>
      <mesh position={[0, h / 2, back]}>
        <planeGeometry args={[2 * w, h]} />
        <meshStandardMaterial map={wall} roughness={0.9} />
      </mesh>
      <mesh geometry={leftWall} position={[-w, 0, mid]} rotation={[0, Math.PI / 2, 0]}>
        <meshStandardMaterial map={wall} roughness={0.9} side={THREE.DoubleSide} />
      </mesh>
      <mesh geometry={rightWall} position={[w, 0, mid]} rotation={[0, -Math.PI / 2, 0]}>
        <meshStandardMaterial map={wall} roughness={0.9} side={THREE.DoubleSide} />
      </mesh>
      {/* bed-head panel: rail, oxygen outlets, reading light, call-bell cord */}
      <Box p={[BED.x, 1.45, back + 0.04]} s={[1.9, 0.22, 0.08]} c="#d8dcd4" r={0.5} />
      {[-0.6, -0.4, 0.5].map((dx, i) => (
        <mesh key={i} position={[BED.x + dx, 1.45, back + 0.09]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.035, 0.035, 0.03, 12]} />
          <meshStandardMaterial color={["#2a7a4a", "#2a4a9a", "#c8c8c8"][i]} roughness={0.4} />
        </mesh>
      ))}
      <group position={[BED.x - 0.1, 2.05, back + 0.12]}>
        <Box p={[0, 0, 0]} s={[0.6, 0.06, 0.16]} c="#e8e8e2" />
        <mesh position={[0, -0.035, 0.02]} rotation={[Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.52, 0.1]} />
          <meshBasicMaterial color={new THREE.Color("#ffe2b0").multiplyScalar(0.3 + 1.4 * reading)} toneMapped={false} />
        </mesh>
        {reading > 0.05 && <pointLight position={[0, -0.25, 0.5]} intensity={1.9 * reading} distance={4} color="#ffd9a6" />}
      </group>
      {/* the bed */}
      <group position={[BED.x, 0, 0]}>
        <Box p={[0, 0.34, (BED.head + BED.foot) / 2]} s={[0.92, 0.1, BED.foot - BED.head]} c="#b8bcc0" m={0.5} r={0.4} />
        {[-1, 1].flatMap((s) => [BED.head + 0.12, BED.foot - 0.12].map((z) => <Box key={`${s}${z}`} p={[s * 0.4, 0.17, z]} s={[0.05, 0.3, 0.05]} c="#8a8e92" m={0.6} r={0.4} />))}
        {[-1, 1].flatMap((s) => [BED.head + 0.12, BED.foot - 0.12].map((z) => (
          <mesh key={`w${s}${z}`} position={[s * 0.4, 0.05, z]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.05, 0.05, 0.04, 12]} />
            <meshStandardMaterial color="#2a2a2e" />
          </mesh>
        )))}
        {/* flat part of the mattress + the pale blue blanket */}
        <Box p={[0, 0.5, (BED.hip + BED.foot) / 2]} s={[0.88, 0.22, BED.foot - BED.hip]} c="#f2f2ee" r={1} />
        <Box p={[0, BED.top + 0.04, (BED.hip + BED.foot) / 2 + 0.04]} s={[0.94, 0.08, BED.foot - BED.hip + 0.06]} c="#a6c2de" r={1} />
        <Box p={[0, BED.top - 0.1, BED.foot + 0.02]} s={[0.94, 0.26, 0.04]} c="#a6c2de" r={1} />
        {/* raised back rest */}
        <group position={[0, 0.5, BED.hip]} rotation={[tilt, 0, 0]}>
          <Box p={[0, 0, -restLen / 2]} s={[0.88, 0.22, restLen]} c="#f2f2ee" r={1} />
          <Box p={[0, 0.17, -restLen + 0.24]} s={[0.6, 0.13, 0.34]} c="#ffffff" r={1} rot={[-0.15, 0, 0]} />
        </group>
        {/* head + foot boards, side rails */}
        <Box p={[0, 0.78, BED.head - 0.03]} s={[0.96, 0.8, 0.05]} c="#d4d8d4" r={0.5} />
        <Box p={[0, 0.62, BED.foot + 0.06]} s={[0.96, 0.5, 0.05]} c="#d4d8d4" r={0.5} />
        {[-1, 1].map((s) =>
          [0.72, 0.86].map((y) => <Tube key={`${s}${y}`} a={[s * 0.5, y, BED.hip - 0.55]} b={[s * 0.5, y, BED.hip + 0.6]} r={0.012} c="#c8ccd0" />),
        )}
        {[-1, 1].flatMap((s) => [BED.hip - 0.55, BED.hip + 0.6].map((z) => <Tube key={`p${s}${z}`} a={[s * 0.5, 0.55, z]} b={[s * 0.5, 0.88, z]} r={0.012} c="#c8ccd0" />))}
      </group>
      {/* drip stand with a saline bag and the tube down to the bed */}
      <group position={[BED.x + 0.78, 0, BED.hip - 0.25]}>
        {[0, 1, 2, 3, 4].map((i) => (
          <Tube key={i} a={[0, 0.06, 0]} b={[Math.cos(i * 1.256) * 0.26, 0.02, Math.sin(i * 1.256) * 0.26]} r={0.01} c="#a8acb0" />
        ))}
        <Tube a={[0, 0.04, 0]} b={[0, 1.95, 0]} r={0.012} c="#c8ccd0" />
        <Tube a={[-0.12, 1.92, 0]} b={[0.12, 1.92, 0]} r={0.008} c="#c8ccd0" />
        <mesh position={[0.08, 1.72 + Math.sin(t * 0.8) * 0.004, 0]}>
          <boxGeometry args={[0.12, 0.2, 0.04]} />
          <meshStandardMaterial color="#e8f4ff" transparent opacity={0.6} roughness={0.1} />
        </mesh>
        <Tube a={[0.08, 1.6, 0]} b={[-0.32, 0.95, 0.15]} r={0.004} c="#dfeef8" m={0} />
        <Tube a={[-0.32, 0.95, 0.15]} b={[-0.62, 0.82, 0.25]} r={0.004} c="#dfeef8" m={0} />
      </group>
      {/* heart monitor on a wall arm */}
      <group position={[BED.x + 0.95, 1.62, back + 0.25]} rotation={[0, -0.35, 0]}>
        <Box p={[0, 0, 0]} s={[0.42, 0.32, 0.1]} c="#2a2e34" r={0.4} m={0.3} />
        <mesh position={[0, 0.02, 0.052]}>
          <planeGeometry args={[0.36, 0.2]} />
          <meshBasicMaterial map={ecg} toneMapped={false} />
        </mesh>
        <mesh position={[0.12, -0.11, 0.052]}>
          <circleGeometry args={[0.012, 10]} />
          <meshBasicMaterial color={new THREE.Color("#ff4040").multiplyScalar(1 + (Math.sin(t * 7.4) > 0.6 ? 1.5 : 0))} toneMapped={false} />
        </mesh>
        <pointLight position={[0, 0, 0.3]} intensity={0.35} distance={1.6} color="#5dff9a" />
        <Box p={[0, -0.05, -0.2]} s={[0.04, 0.04, 0.32]} c="#8a8e92" m={0.6} />
      </group>
      {/* bedside cabinet with a steel glass, a medicine strip, a folded towel */}
      <group position={[BED.x - 0.85, 0, BED.head + 0.35]}>
        <Box p={[0, 0.38, 0]} s={[0.42, 0.76, 0.42]} c="#dcdcd4" r={0.6} />
        <Box p={[0, 0.55, 0.212]} s={[0.36, 0.02, 0.004]} c="#9a9e9a" />
        <mesh position={[0.08, 0.82, 0.05]}>
          <cylinderGeometry args={[0.035, 0.03, 0.11, 14]} />
          <meshStandardMaterial color="#d8dce0" metalness={0.9} roughness={0.2} />
        </mesh>
        <Box p={[-0.1, 0.768, 0.06]} s={[0.12, 0.006, 0.05]} c="#e0e4ea" m={0.6} r={0.3} rot={[0, 0.5, 0]} />
        <Box p={[-0.05, 0.79, -0.1]} s={[0.24, 0.05, 0.14]} c="#f4f0e4" r={1} />
      </group>
      {/* the empty visitor's chair, facing the bed */}
      {chair && (
        <group position={CHAIR_AT} rotation={[0, Math.PI / 2, 0]}>
          <Box p={[0, 0.45, 0]} s={[0.46, 0.04, 0.44]} c="#2a5aa0" r={0.5} />
          <Box p={[0, 0.78, -0.21]} s={[0.46, 0.36, 0.035]} c="#2a5aa0" r={0.5} rot={[-0.1, 0, 0]} />
          {[-1, 1].flatMap((s) => [-1, 1].map((q) => <Tube key={`${s}${q}`} a={[s * 0.2, 0, q * 0.19]} b={[s * 0.2, 0.44, q * 0.19]} r={0.012} c="#b8bcc0" />))}
          {[-1, 1].map((s) => (
            <Tube key={`b${s}`} a={[s * 0.2, 0.44, -0.19]} b={[s * 0.2, 0.96, -0.23]} r={0.012} c="#b8bcc0" />
          ))}
        </group>
      )}
      {/* window with blinds on the left wall, the city glow behind */}
      <mesh position={[-w - 0.5, 1.6, -1.4]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[3.2, 1.8]} />
        <meshBasicMaterial map={view} color="#9aa8d0" toneMapped={false} />
      </mesh>
      {Array.from({ length: 9 }, (_, i) => (
        <Box key={`bl${i}`} p={[-w + 0.06, 1.06 + i * 0.13, -1.4]} s={[0.02, 0.07, 1.6]} c="#e6e2d6" r={0.8} rot={[0, 0, 0.7]} />
      ))}
      {/* the door (right wall): frosted pane with the corridor light; someone's shadow passes and does not stop */}
      <group position={[w, 0, 0]}>
        <Box p={[-0.03, 1.07, (WARD_DOOR_Z[0] + WARD_DOOR_Z[1]) / 2]} s={[0.05, 2.12, WARD_DOOR_Z[1] - WARD_DOOR_Z[0]]} c="#c8b89a" r={0.6} />
        <mesh position={[-0.06, 1.45, (WARD_DOOR_Z[0] + WARD_DOOR_Z[1]) / 2]} rotation={[0, -Math.PI / 2, 0]}>
          <planeGeometry args={[0.36, 0.6]} />
          <meshBasicMaterial color="#e9f2ff" toneMapped={false} />
        </mesh>
        {passer >= 0 && passer <= 1 && (
          // a blurred head-and-shoulders shadow slides across the frosted pane (texture offset, so it stays inside it)
          <mesh position={[-0.064, 1.45, (WARD_DOOR_Z[0] + WARD_DOOR_Z[1]) / 2]} rotation={[0, -Math.PI / 2, 0]}>
            <planeGeometry args={[0.36, 0.6]} />
            <meshBasicMaterial map={slide(pTex, 0.85 - passer * 1.7)} transparent opacity={0.9} depthWrite={false} toneMapped={false} />
          </mesh>
        )}
        <Box p={[-0.07, 1.0, WARD_DOOR_Z[1] - 0.12]} s={[0.04, 0.03, 0.14]} c="#c8ccd0" m={0.8} r={0.3} />
        <pointLight position={[-0.6, 1.6, (WARD_DOOR_Z[0] + WARD_DOOR_Z[1]) / 2]} intensity={0.7} distance={3} color="#dfe8ff" />
      </group>
      <ambientLight intensity={0.2} color="#6a8a9a" />
      <hemisphereLight args={["#8aa0c0", "#2a3430", 0.3]} />
      <pointLight position={[-w + 0.3, 1.7, -1.4]} intensity={0.9} distance={5} color="#7a8cff" />
    </group>
  );
};

// ------------------------------------------------------------------ the Day: empty pale-gold mist
export const MIST_SKY = { top: "#c98a3e", mid: "#eec27e", low: "#fff0cc" };
const mistGroundTex = () =>
  canvasTex(
    512,
    512,
    (c) => {
      c.fillStyle = "#bf985e";
      c.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 700; i++) {
        const y = hash2(i, 1) * 512;
        const x = hash2(i, 2) * 512;
        c.strokeStyle = hash2(i, 3) < 0.5 ? "rgba(255,240,205,0.3)" : "rgba(130,95,52,0.24)";
        c.lineWidth = 1 + hash2(i, 4) * 2.5;
        c.beginPath();
        c.moveTo(x, y);
        c.quadraticCurveTo(x + 30, y - 6 + hash2(i, 5) * 12, x + 60 + hash2(i, 6) * 60, y);
        c.stroke();
      }
    },
    [40, 40],
  );
/** The plain of the Day: endless pale-gold mist; `crowd` 0..1 = far rows of anonymous people standing and waiting
 *  (all of mankind; plain silhouettes melting into the fog, no one singled out). */
export const MistPlain: React.FC<{ t: number; warm?: number; crowd?: number; sheets?: number }> = ({ t, warm = 0, crowd = 1, sheets = 1 }) => {
  const ground = useMemo(mistGroundTex, []);
  const dot = useMemo(softDot, []);
  const sky = {
    top: warm ? "#d09a50" : MIST_SKY.top,
    mid: MIST_SKY.mid,
    low: MIST_SKY.low,
  };
  return (
    <group>
      <GardenSky cols={sky} sun={[0, 0.2, -1]} sunPower={0} />
      <hemisphereLight args={["#fff0d0", "#8a6a40", 0.7]} />
      <ambientLight intensity={0.15} color="#ffe6bc" />
      <directionalLight position={[-20, 40, 30]} intensity={0.65} color="#ffd9a0" />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -100]}>
        <planeGeometry args={[800, 800]} />
        <meshStandardMaterial map={ground} roughness={1} />
      </mesh>
      {/* low mist sheets drifting across the plain */}
      {Array.from({ length: 34 }, (_, i) => {
        const r = 4 + hash2(i, 1) * 60;
        const a = hash2(i, 2) * Math.PI * 2;
        const x0 = Math.cos(a) * r;
        const z0 = Math.sin(a) * r - 6;
        const sp = 0.25 + hash2(i, 3) * 0.35;
        const x = ((x0 + t * sp + 70) % 140) - 70;
        const s = 6 + hash2(i, 4) * 14;
        return (
          <mesh key={i} position={[x, 0.15 + hash2(i, 5) * 1.6, z0]} rotation={[-Math.PI / 2, 0, hash2(i, 6) * 3]}>
            <planeGeometry args={[s * 1.8, s]} />
            <meshBasicMaterial map={dot} color="#fff3dc" transparent opacity={(0.2 + 0.16 * hash2(i, 7)) * sheets} depthWrite={false} />
          </mesh>
        );
      })}
      {/* far rows of people, standing and waiting */}
      {crowd > 0 &&
        Array.from({ length: 110 }, (_, i) => {
          const a = hash2(i, 21) * Math.PI * 2;
          const r = 14 + hash2(i, 22) * 30;
          const hgt = 1.15 + hash2(i, 23) * 0.6;
          const sway = Math.sin(t * 0.6 + i) * 0.015;
          return (
            <group key={`p${i}`} position={[Math.cos(a) * r, 0, Math.sin(a) * r - 6]} rotation={[0, 0, sway]}>
              <mesh position={[0, hgt * 0.42, 0]}>
                <cylinderGeometry args={[0.13 + hgt * 0.04, 0.22 + hgt * 0.04, hgt * 0.84, 8]} />
                <meshBasicMaterial color="#7d6a50" transparent opacity={crowd} />
              </mesh>
              <mesh position={[0, hgt * 0.84 + 0.11, 0]}>
                <sphereGeometry args={[0.12, 10, 8]} />
                <meshBasicMaterial color="#7d6a50" transparent opacity={crowd} />
              </mesh>
            </group>
          );
        })}
      {/* standing mist banks far away (the plain has no end) */}
      {Array.from({ length: 14 }, (_, i) => {
        const a = (i / 14) * Math.PI * 2 + hash2(i, 9) * 0.3;
        const r = 38 + hash2(i, 8) * 30;
        return (
          <mesh key={`b${i}`} position={[Math.cos(a) * r, 4 + hash2(i, 10) * 3, Math.sin(a) * r - 6]} rotation={[0, -a - Math.PI / 2, 0]}>
            <planeGeometry args={[40, 14]} />
            <meshBasicMaterial map={dot} color="#fbe6c0" transparent opacity={0.5} depthWrite={false} side={THREE.DoubleSide} />
          </mesh>
        );
      })}
    </group>
  );
};

// ------------------------------------------------------------------ roadside dhaba (for AajStreet at night)
export const DHABA_Z = -6.5;
export const DHABA_X = 6.3; // the counter's front edge faces the road (-x)
export const DhabaFront: React.FC<{ t: number }> = ({ t }) => {
  const dot = useMemo(softDot, []);
  const board = useMemo(
    () =>
      canvasTex(512, 128, (c) => {
        c.fillStyle = "#c0262a";
        c.fillRect(0, 0, 512, 128);
        c.strokeStyle = "#ffd060";
        c.lineWidth = 8;
        c.strokeRect(6, 6, 500, 116);
        c.fillStyle = "#fff4d0";
        c.font = "bold 66px 'DejaVu Sans', sans-serif";
        c.textAlign = "center";
        c.fillText("APNA DHABA", 256, 88);
      }),
    [],
  );
  const z = DHABA_Z;
  const x = DHABA_X;
  return (
    <group>
      {/* back wall of the stall, counter with steel top, awning, board */}
      <Box p={[x + 0.95, 1.4, z]} s={[0.1, 2.8, 3.4]} c="#8a6a4a" r={0.9} />
      <Box p={[x + 0.1, 0.62, z]} s={[0.5, 0.92, 3.0]} c="#6a4a30" r={0.8} />
      <Box p={[x + 0.1, 1.09, z]} s={[0.56, 0.03, 3.06]} c="#c8ccd0" m={0.8} r={0.25} />
      <mesh position={[x - 0.05, 2.55, z]} rotation={[0, 0, -0.22]}>
        <boxGeometry args={[2.3, 0.04, 3.6]} />
        <meshStandardMaterial color="#2a62b0" roughness={0.7} />
      </mesh>
      <mesh position={[x - 0.9, 2.42, z]} rotation={[0, -Math.PI / 2, 0]}>
        <planeGeometry args={[2.4, 0.6]} />
        <meshStandardMaterial map={board} emissiveMap={board} emissive="#ffffff" emissiveIntensity={0.55} roughness={0.6} />
      </mesh>
      {[-1.5, 1.5].map((dz) => (
        <Tube key={dz} a={[x - 0.85, 0.16, z + dz]} b={[x - 0.85, 2.32, z + dz]} r={0.03} c="#3a3a40" />
      ))}
      {/* tawa on a gas ring (blue flame), stacked rotis, steaming steel pots */}
      <mesh position={[x + 0.05, 1.16, z - 0.9]}>
        <cylinderGeometry args={[0.28, 0.24, 0.03, 24]} />
        <meshStandardMaterial color="#1a1a1c" roughness={0.6} metalness={0.4} />
      </mesh>
      <mesh position={[x + 0.05, 1.135, z - 0.9]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.16, 0.015, 6, 24]} />
        <meshBasicMaterial color={new THREE.Color("#5aa0ff").multiplyScalar(1.4 + 0.4 * Math.sin(t * 20))} toneMapped={false} />
      </mesh>
      <mesh position={[x + 0.05, 1.2, z - 0.4]}>
        <cylinderGeometry args={[0.13, 0.13, 0.08, 20]} />
        <meshStandardMaterial color="#e8c890" roughness={1} />
      </mesh>
      {[0.25, 0.75].map((dz, i) => (
        <group key={i} position={[x + 0.12, 1.1, z + dz]}>
          <mesh position={[0, 0.14, 0]}>
            <cylinderGeometry args={[0.17, 0.15, 0.28, 20]} />
            <meshStandardMaterial color="#d8dce0" metalness={0.9} roughness={0.25} />
          </mesh>
          <mesh position={[0, 0.29, 0]}>
            <cylinderGeometry args={[0.18, 0.18, 0.02, 20]} />
            <meshStandardMaterial color="#c8ccd0" metalness={0.9} roughness={0.25} />
          </mesh>
        </group>
      ))}
      {/* the glass food case (samosas, jalebi, pakore) with its own bulb: the window the boy looks into */}
      <group position={[x - 0.02, 1.11, z + 1.2]}>
        <mesh position={[0, 0.22, 0]}>
          <boxGeometry args={[0.5, 0.44, 0.6]} />
          <meshPhysicalMaterial color="#e8f4ff" transparent opacity={0.22} roughness={0.05} transmission={0.2} />
        </mesh>
        {Array.from({ length: 14 }, (_, i) => (
          <mesh key={i} position={[-0.15 + (i % 4) * 0.1, 0.05 + Math.floor(i / 8) * 0.18, -0.2 + (Math.floor(i / 4) % 2) * 0.16 + (i % 2) * 0.05]}>
            {i % 3 ? <coneGeometry args={[0.045, 0.06, 3]} /> : <torusGeometry args={[0.035, 0.014, 6, 12]} />}
            <meshStandardMaterial color={i % 3 ? "#d89a3a" : "#ff8a1a"} roughness={0.6} emissive="#ff9a3a" emissiveIntensity={0.15} />
          </mesh>
        ))}
        <pointLight position={[0, 0.35, 0]} intensity={0.9} distance={1.8} color="#ffd08a" />
      </group>
      {/* bulbs on a wire under the awning, swinging a little */}
      {[-1.1, 0, 1.1].map((dz, i) => {
        const sw = Math.sin(t * 1.3 + i) * 0.05;
        return (
          <group key={i} position={[x - 0.35, 2.38, z + dz]} rotation={[sw, 0, sw * 0.5]}>
            <Tube a={[0, 0, 0]} b={[0, -0.3, 0]} r={0.004} c="#111" />
            <mesh position={[0, -0.36, 0]}>
              <sphereGeometry args={[0.05, 12, 8]} />
              <meshBasicMaterial color={new THREE.Color("#ffe0a0").multiplyScalar(2.2)} toneMapped={false} />
            </mesh>
            <pointLight position={[0, -0.42, 0]} intensity={1.6} distance={4.5} color="#ffc070" />
          </group>
        );
      })}
      {/* steam from the pots and the tawa */}
      {Array.from({ length: 10 }, (_, i) => {
        const k = (t * 0.45 + i / 10) % 1;
        const dz = [0.25, 0.75, -0.9][i % 3];
        return (
          <mesh key={`s${i}`} position={[x + 0.1 + Math.sin(t + i) * 0.05, 1.45 + k * 0.9, z + dz + Math.sin(i * 2 + t) * 0.06]} rotation={[0, -Math.PI / 2, 0]}>
            <planeGeometry args={[0.3 + k * 0.5, 0.3 + k * 0.5]} />
            <meshBasicMaterial map={dot} color="#ffffff" transparent opacity={0.3 * Math.sin(Math.PI * k)} depthWrite={false} />
          </mesh>
        );
      })}
      {/* a blue water drum with a steel tap (dry), a crate, a bench */}
      <group position={[x - 0.2, 0.16, z + 2.4]}>
        <mesh position={[0, 0.45, 0]}>
          <cylinderGeometry args={[0.3, 0.3, 0.9, 20]} />
          <meshStandardMaterial color="#1e5ab4" roughness={0.6} />
        </mesh>
        <Box p={[-0.32, 0.18, 0]} s={[0.08, 0.04, 0.04]} c="#c8ccd0" m={0.9} r={0.3} />
      </group>
      <Box p={[x - 1.2, 0.38, z - 0.3]} s={[0.4, 0.06, 1.6]} c="#6a4a30" r={0.9} />
      {[-0.6, 0.6].map((dz) => (
        <Box key={dz} p={[x - 1.2, 0.26, z - 0.3 + dz]} s={[0.36, 0.2, 0.06]} c="#5a3a24" />
      ))}
    </group>
  );
};

/** A car driving along the road (z), headlights on: `z` is its centre, `dir` +1 drives toward +z. */
export const PassingCar: React.FC<{ x: number; z: number; dir?: 1 | -1; color?: string }> = ({ x, z, dir = 1, color = "#d8dce4" }) => (
  <group position={[x, 0, z]} rotation={[0, dir > 0 ? 0 : Math.PI, 0]}>
    <Box p={[0, 0.55, 0]} s={[1.7, 0.7, 4.1]} c={color} m={0.6} r={0.35} />
    <Box p={[0, 1.12, -0.2]} s={[1.5, 0.5, 2.2]} c="#1a2030" m={0.8} r={0.15} />
    {[-0.6, 0.6].map((dx) => (
      <mesh key={`h${dx}`} position={[dx, 0.62, 2.06]}>
        <sphereGeometry args={[0.1, 10, 8]} />
        <meshBasicMaterial color={new THREE.Color("#fff4d8").multiplyScalar(3)} toneMapped={false} />
      </mesh>
    ))}
    {[-0.65, 0.65].map((dx) => (
      <mesh key={`r${dx}`} position={[dx, 0.66, -2.06]}>
        <boxGeometry args={[0.24, 0.1, 0.02]} />
        <meshBasicMaterial color={new THREE.Color("#ff2a2a").multiplyScalar(2)} toneMapped={false} />
      </mesh>
    ))}
    <pointLight position={[0, 0.7, 3.2]} intensity={3} distance={9} color="#fff0d0" />
    {[-1, 1].flatMap((a) =>
      [-1.3, 1.3].map((b) => (
        <mesh key={`${a}${b}`} position={[a * 0.85, 0.32, b]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.32, 0.32, 0.2, 14]} />
          <meshStandardMaterial color="#111" roughness={0.8} />
        </mesh>
      )),
    )}
  </group>
);
