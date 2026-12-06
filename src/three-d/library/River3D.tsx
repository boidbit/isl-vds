// Hybrid 3D set: a wide river at dawn (the Tigris by Baghdad), built for nastik-jo-khud-haar-gaya and reusable for
// any river story. Near bank along z = BANK_Z (land at z > BANK_Z, water at z < BANK_Z), far bank with palms and a
// city silhouette, reeds, rocks, rippling water with sun glints.
// The "story" props of the film: MagicTree (a glowing ring cuts it, it falls, then splits into planks) and
// MagicBoat (its planks fly from the fallen trunk in golden arcs and snap into a hull, then it sails by itself).
// Everything is driven by numbers 0..1 from the film (cut, fall, split, build, sail) and `t` (seconds).

import React, { useMemo } from "react";
import * as THREE from "three";
import { canvasTex, hash2, type V3 } from "./World3D";

export const BANK_Z = -2; // water starts here (z < BANK_Z)
export const FAR_Z = -70;

const easeIO = (k: number) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
const cl = (k: number) => Math.max(0, Math.min(1, k));

// ------------------------------------------------------------------ land + water
const grassTex = () =>
  canvasTex(
    256,
    256,
    (c) => {
      c.fillStyle = "#8a9a4a";
      c.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 900; i++) {
        c.fillStyle = `hsl(${70 + hash2(i, 1) * 30}, ${35 + hash2(i, 2) * 20}%, ${30 + hash2(i, 3) * 22}%)`;
        c.fillRect(hash2(i, 4) * 256, hash2(i, 5) * 256, 2, 4 + hash2(i, 6) * 6);
      }
    },
    [30, 12],
  );

export const RiverBank: React.FC = () => {
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(240, 60, 160, 40);
    g.rotateX(-Math.PI / 2);
    const p = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i);
      const z = p.getZ(i) + 28; // plane spans z -2 .. 58
      const edge = z - BANK_Z;
      const y = edge < 2.5 ? -0.5 + (edge / 2.5) * 0.65 : 0.15 + Math.sin(x * 0.2) * 0.15 + Math.max(0, (z - 14) * 0.08) + Math.sin(x * 0.05 + z * 0.1) * 0.6 * cl((z - 10) / 20);
      p.setY(i, y);
      p.setZ(i, z);
    }
    g.computeVertexNormals();
    return g;
  }, []);
  const tex = useMemo(() => grassTex(), []);
  return (
    <mesh geometry={geo} receiveShadow>
      <meshStandardMaterial map={tex} roughness={1} />
    </mesh>
  );
};

/** Sand strip at the water line. */
const Shore: React.FC = () => (
  <mesh position={[0, 0.02, BANK_Z + 1.1]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
    <planeGeometry args={[240, 2.6]} />
    <meshStandardMaterial color="#d8b880" roughness={1} transparent opacity={0.9} />
  </mesh>
);

/** Rippling water plane with sun glints. `glow` adds a magical golden tint. */
export const RiverWater: React.FC<{ t: number; glow?: number }> = ({ t, glow = 0 }) => {
  const geo = useMemo(() => new THREE.PlaneGeometry(260, 80, 130, 50), []);
  const base = useMemo(() => Float32Array.from((geo.attributes.position as THREE.BufferAttribute).array), [geo]);
  const p = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const x = base[i * 3];
    const y = base[i * 3 + 1];
    p.setZ(i, Math.sin(x * 0.35 + t * 1.3) * 0.06 + Math.sin(y * 0.5 - t * 1.7 + x * 0.1) * 0.07 + Math.sin((x + y) * 1.1 + t * 2.4) * 0.025);
  }
  p.needsUpdate = true;
  geo.computeVertexNormals();
  const col = new THREE.Color("#2f7a8a").lerp(new THREE.Color("#c89a4a"), glow * 0.35);
  return (
    <group>
      <mesh geometry={geo} position={[0, -0.15, BANK_Z - 38]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <meshStandardMaterial color={col} roughness={0.12} metalness={0.35} emissive="#0a3040" emissiveIntensity={0.4} transparent opacity={0.94} />
      </mesh>
      {Array.from({ length: 60 }, (_, i) => {
        const x = (hash2(i, 1) - 0.5) * 50;
        const z = BANK_Z - 2 - hash2(i, 2) * 40;
        const tw = Math.max(0, Math.sin(t * (2 + hash2(i, 3) * 3) + i * 1.7));
        return (
          <mesh key={i} position={[x + Math.sin(t * 0.3 + i) * 0.4, -0.08, z]} rotation={[-Math.PI / 2, 0, 0]} scale={[0.5 + hash2(i, 4) * 0.8, 0.06, 1]}>
            <circleGeometry args={[1, 8]} />
            <meshBasicMaterial color={new THREE.Color("#fff0c0").multiplyScalar(1.5)} transparent opacity={0.55 * tw * tw} toneMapped={false} depthWrite={false} />
          </mesh>
        );
      })}
    </group>
  );
};

const Reeds: React.FC<{ t: number }> = ({ t }) => (
  <>
    {Array.from({ length: 70 }, (_, i) => {
      const x = (hash2(i, 7) - 0.5) * 40;
      const z = BANK_Z + 0.2 + hash2(i, 8) * 1.4;
      const h = 0.6 + hash2(i, 9) * 0.9;
      const sw = Math.sin(t * 1.6 + x * 0.6) * 0.12;
      if (Math.abs(x + 1) < 2.6) return null; // keep the launch spot clear
      return (
        <group key={i} position={[x, 0, z]} rotation={[sw, 0, sw * 0.6]}>
          <mesh position={[0, h / 2, 0]}>
            <cylinderGeometry args={[0.01, 0.02, h, 4]} />
            <meshStandardMaterial color={i % 3 ? "#6a8a3a" : "#8a9a4a"} />
          </mesh>
          {i % 4 === 0 && (
            <mesh position={[0, h + 0.08, 0]}>
              <capsuleGeometry args={[0.03, 0.14, 4, 6]} />
              <meshStandardMaterial color="#6a4a2a" />
            </mesh>
          )}
        </group>
      );
    })}
  </>
);

/** Far bank: a low line of land, palms and a city silhouette (domes, minarets) against the dawn. */
const FarBank: React.FC = () => (
  <group position={[0, 0, FAR_Z]}>
    <mesh position={[0, 0.4, 0]}>
      <boxGeometry args={[300, 1.4, 6]} />
      <meshStandardMaterial color="#6a7a4a" roughness={1} />
    </mesh>
    {Array.from({ length: 22 }, (_, i) => {
      const x = -70 + i * 6.5 + hash2(i, 3) * 3;
      const h = 4 + hash2(i, 4) * 6;
      return (
        <group key={i} position={[x, 1, -2 - hash2(i, 5) * 4]}>
          <mesh position={[0, h / 2, 0]}>
            <boxGeometry args={[3 + hash2(i, 6) * 3, h, 3]} />
            <meshStandardMaterial color="#b88a6a" roughness={1} />
          </mesh>
          {i % 3 === 0 && (
            <mesh position={[0, h + 1, 0]}>
              <sphereGeometry args={[1.6, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2]} />
              <meshStandardMaterial color="#5a8aa8" roughness={0.5} />
            </mesh>
          )}
          {i % 5 === 2 && (
            <mesh position={[1.5, h + 4, 0]}>
              <cylinderGeometry args={[0.35, 0.45, 8, 10]} />
              <meshStandardMaterial color="#d8b890" />
            </mesh>
          )}
        </group>
      );
    })}
  </group>
);

// ------------------------------------------------------------------ the magic tree
/**
 * A big riverside tree. cut 0..1: a glowing ring runs around the trunk at knee height (sparks); fall 0..1: the tree
 * tips over away from the river (rotation around its stump); split 0..1: the fallen trunk shrinks and fades (the
 * planks fly out of it, drawn by MagicBoat).
 */
export const MagicTree: React.FC<{ at: V3; t: number; cut: number; fall: number; split: number }> = ({ at, t, cut, fall, split }) => {
  const H = 4.2;
  const ang = easeIO(fall) * 1.45 + Math.sin(fall * Math.PI) * 0.04;
  const sway = (1 - fall) * Math.sin(t * 0.8) * 0.02;
  const vis = 1 - easeIO(split);
  const canopy = useMemo(
    () =>
      Array.from({ length: 11 }, (_, i) => ({
        p: [(hash2(i, 1) - 0.5) * 3.2, H + (hash2(i, 2) - 0.2) * 1.8, (hash2(i, 3) - 0.5) * 2.6] as V3,
        r: 0.9 + hash2(i, 4) * 0.8,
        c: i % 3 === 0 ? "#4a7a2a" : i % 3 === 1 ? "#5e9434" : "#3e6a26",
      })),
    [],
  );
  return (
    <group position={at}>
      {/* stump */}
      <mesh position={[0, 0.25, 0]} castShadow>
        <cylinderGeometry args={[0.42, 0.55, 0.5, 14]} />
        <meshStandardMaterial color="#6a4a2a" roughness={1} />
      </mesh>
      {fall > 0 && (
        <mesh position={[0, 0.505, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.42, 20]} />
          <meshStandardMaterial color="#e8c890" />
        </mesh>
      )}
      {[0, 1, 2, 3].map((i) => (
        <mesh key={i} position={[Math.cos(i * 1.6) * 0.5, 0.08, Math.sin(i * 1.6) * 0.5]} rotation={[0, i * 1.6, 0.9]}>
          <cylinderGeometry args={[0.06, 0.12, 0.7, 6]} />
          <meshStandardMaterial color="#5a3e22" />
        </mesh>
      ))}
      {/* the glowing cut ring */}
      {cut > 0 && fall < 0.3 && (
        <mesh position={[0, 0.5, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.46, 0.035, 8, 40, Math.PI * 2 * cl(cut)]} />
          <meshBasicMaterial color={new THREE.Color("#ffe08a").multiplyScalar(3)} toneMapped={false} transparent opacity={1 - fall * 3} />
        </mesh>
      )}
      {cut > 0 && cut < 1 && (
        <>
          {Array.from({ length: 12 }, (_, i) => {
            const a = Math.PI * 2 * cut;
            const life = (t * 3 + i / 12) % 1;
            return (
              <mesh key={i} position={[Math.cos(a) * 0.5 + Math.cos(i) * life * 0.6, 0.5 + life * 0.5 - life * life * 0.9, Math.sin(a) * 0.5 + Math.sin(i * 2) * life * 0.6]}>
                <sphereGeometry args={[0.025, 6, 4]} />
                <meshBasicMaterial color={new THREE.Color("#ffd060").multiplyScalar(2.5)} toneMapped={false} transparent opacity={1 - life} />
              </mesh>
            );
          })}
          <pointLight position={[0, 0.6, 0.5]} color="#ffc060" intensity={4} distance={4} decay={2} />
        </>
      )}
      {/* trunk + canopy: pivots at the cut, falls toward +x (along the bank) */}
      {vis > 0.01 && (
        <group position={[0, 0.5, 0]} rotation={[0, 0, -ang + sway]} scale={[1, 1, 1].map((v, i) => (i === 1 ? v : v * (0.4 + 0.6 * vis))) as V3}>
          <mesh position={[0, H / 2, 0]} castShadow>
            <cylinderGeometry args={[0.32, 0.42, H, 14]} />
            <meshStandardMaterial color="#7a5432" roughness={1} transparent opacity={vis} />
          </mesh>
          {[
            [0.8, H * 0.7, 0.6],
            [-0.9, H * 0.8, -0.4],
          ].map(([x, y, r], i) => (
            <mesh key={i} position={[x * 0.5, y, 0]} rotation={[0, 0, -x * r]}>
              <cylinderGeometry args={[0.1, 0.18, 1.8, 8]} />
              <meshStandardMaterial color="#6a4a2a" transparent opacity={vis} />
            </mesh>
          ))}
          {canopy.map((c, i) => (
            <mesh key={i} position={[c.p[0], c.p[1] - 0.5, c.p[2]]} castShadow>
              <icosahedronGeometry args={[c.r * (0.5 + 0.5 * vis), 1]} />
              <meshStandardMaterial color={c.c} roughness={0.9} flatShading transparent opacity={vis} />
            </mesh>
          ))}
        </group>
      )}
      {/* leaves bursting off when it hits the ground */}
      {fall > 0.85 &&
        Array.from({ length: 24 }, (_, i) => {
          const k = cl((fall - 0.85) / 0.15 + split * 2);
          const a = hash2(i, 11) * Math.PI * 2;
          const r = 1 + k * (2 + hash2(i, 12) * 2.5);
          return (
            <mesh key={i} position={[3 + Math.cos(a) * r, 0.3 + k * 1.6 - k * k * 1.7 + 0.2, Math.sin(a) * r]} rotation={[t * 3 + i, t * 2, 0]}>
              <planeGeometry args={[0.16, 0.1]} />
              <meshStandardMaterial color={i % 2 ? "#6aa040" : "#a8b840"} side={THREE.DoubleSide} transparent opacity={1 - k * 0.6} />
            </mesh>
          );
        })}
    </group>
  );
};

// ------------------------------------------------------------------ the magic boat
const L = 4.2; // hull length (along z of the boat)
/** One hull strake as a ribbon between rows j and j+1 of the hull, on one side (s = -1 | 1). */
const strakeGeo = (j: number, s: number) => {
  const N = 16;
  const row = (jj: number, u: number): [number, number, number] => {
    const beam = [0.18, 0.55, 0.78, 0.86][jj];
    const y = [0, 0.18, 0.4, 0.62][jj];
    return [s * beam * (1 - u * u * 0.9), y + 0.28 * u * u, (u * L) / 2];
  };
  const pos: number[] = [];
  const idx: number[] = [];
  for (let i = 0; i <= N; i++) {
    const u = -1 + (2 * i) / N;
    pos.push(...row(j, u), ...row(j + 1, u));
  }
  for (let i = 0; i < N; i++) {
    const a = i * 2;
    idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
};

type Piece = { geo: THREE.BufferGeometry; color: string; order: number };

/**
 * The boat that builds itself. Pieces start inside the fallen trunk at `from` (world) and fly in golden arcs, one
 * after another (build 0..1), spinning, into their place in the hull at `at`. sail 0..1 moves it along `path`
 * (world points). bob adds the float on water.
 */
export const MagicBoat: React.FC<{ at: V3; from: V3; t: number; build: number; path?: V3[]; sail?: number; yaw?: number; rider?: boolean }> = ({ at, from, t, build, path, sail = 0, yaw = 0 }) => {
  const pieces = useMemo<Piece[]>(() => {
    const out: Piece[] = [];
    // keel/bottom first, then strakes up both sides alternately
    for (let j = 0; j < 3; j++)
      for (const s of [-1, 1])
        out.push({ geo: strakeGeo(j, s), color: j % 2 ? "#7a5232" : "#6a4428", order: out.length });
    return out;
  }, []);
  const n = pieces.length + 2; // + seat + prow
  // boat position along the sail path
  let pos: V3 = at;
  let dir = yaw;
  if (path && path.length > 1 && sail > 0) {
    const k = easeIO(cl(sail)) * (path.length - 1);
    const i = Math.min(path.length - 2, Math.floor(k));
    const f = k - i;
    const a = path[i];
    const b = path[i + 1];
    pos = [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];
    dir = Math.atan2(b[0] - a[0], b[2] - a[2]);
  }
  const onWater = pos[2] < BANK_Z;
  const bob = onWater ? Math.sin(t * 1.8) * 0.04 : 0;
  const roll = onWater ? Math.sin(t * 1.3) * 0.04 : 0;
  const fly = (order: number) => {
    const a = order / n;
    return cl((build - a * 0.8) / 0.32);
  };
  const local = (k: number, order: number): { p: V3; r: V3 } => {
    // from the trunk (in boat-local coords) to (0,0,0) along an arc
    const fx = from[0] - at[0];
    const fz = from[2] - at[2];
    const e = easeIO(k);
    const up = Math.sin(Math.PI * k) * (2.2 + (order % 3) * 0.5);
    const spin = (1 - e) * (3 + order);
    return { p: [fx * (1 - e), (from[1] - at[1]) * (1 - e) + up, fz * (1 - e)], r: [spin * 0.7, spin, spin * 0.4] };
  };
  const sparks = build > 0 && build < 1;
  return (
    <group position={[pos[0], pos[1] + bob, pos[2]]} rotation={[0, dir, roll]}>
      {pieces.map((pc) => {
        const k = fly(pc.order);
        if (k <= 0) return null;
        const l = local(k, pc.order);
        return (
          <group key={pc.order} position={l.p} rotation={l.r}>
            <mesh geometry={pc.geo} castShadow>
              <meshStandardMaterial color={pc.color} side={THREE.DoubleSide} roughness={0.85} emissive="#ffb040" emissiveIntensity={k < 1 ? 0.6 * (1 - k) + 0.1 : 0} />
            </mesh>
            {k < 1 && (
              <mesh position={[0, 0.3, 0]}>
                <sphereGeometry args={[0.12, 8, 6]} />
                <meshBasicMaterial color={new THREE.Color("#ffd870").multiplyScalar(2.4)} toneMapped={false} transparent opacity={0.8 * (1 - k)} />
              </mesh>
            )}
          </group>
        );
      })}
      {/* bottom board, seat, prow posts */}
      {fly(0) > 0.6 && (
        <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={[1, cl((fly(0) - 0.6) / 0.4), 1]}>
          <planeGeometry args={[0.36, L * 0.98]} />
          <meshStandardMaterial color="#7a4e28" side={THREE.DoubleSide} />
        </mesh>
      )}
      {[pieces.length, pieces.length + 1].map((o, i) => {
        const k = fly(o);
        if (k <= 0) return null;
        const l = local(k, o);
        return (
          <group key={o} position={l.p} rotation={l.r}>
            {i === 0 ? (
              <mesh position={[0, 0.42, 0.2]} castShadow>
                <boxGeometry args={[1.4, 0.06, 0.3]} />
                <meshStandardMaterial color="#b88448" />
              </mesh>
            ) : (
              [-1, 1].map((s) => (
                <mesh key={s} position={[0, 0.72, (s * L) / 2]} rotation={[s * 0.3, 0, 0]} castShadow>
                  <cylinderGeometry args={[0.05, 0.07, 0.5, 6]} />
                  <meshStandardMaterial color="#6a4020" />
                </mesh>
              ))
            )}
          </group>
        );
      })}
      {/* golden trail between the trunk and the hull while it builds */}
      {sparks &&
        Array.from({ length: 30 }, (_, i) => {
          const life = (t * 0.9 + i / 30) % 1;
          const l = local(life, i);
          return (
            <mesh key={`sp${i}`} position={[l.p[0] + Math.sin(i * 3.1) * 0.3, l.p[1], l.p[2] + Math.cos(i * 2.3) * 0.3]}>
              <sphereGeometry args={[0.04, 6, 4]} />
              <meshBasicMaterial color={new THREE.Color("#ffe090").multiplyScalar(2.6)} toneMapped={false} transparent opacity={0.9 * Math.sin(Math.PI * life)} />
            </mesh>
          );
        })}
      {sparks && <pointLight position={[0, 1.2, 0]} color="#ffc060" intensity={5} distance={7} decay={1.8} />}
      {/* wake on the water */}
      {onWater &&
        sail > 0 &&
        sail < 1 &&
        [0, 1, 2, 3].map((i) => {
          const k = (t * 0.8 + i / 4) % 1;
          return (
            <mesh key={`wk${i}`} position={[0, 0.05 - bob, -L / 2 - k * 3]} rotation={[-Math.PI / 2, 0, 0]} scale={[0.6 + k * 2.2, 0.4 + k, 1]}>
              <ringGeometry args={[0.8, 0.95, 24, 1, Math.PI * 1.15, Math.PI * 0.7]} />
              <meshBasicMaterial color="#e8f6ff" transparent opacity={0.5 * (1 - k)} depthWrite={false} side={THREE.DoubleSide} />
            </mesh>
          );
        })}
    </group>
  );
};

/** Whole river world (no sky: the film puts NightSky with dawn ~0.9 and its own lights). */
export const RiverSet: React.FC<{ t: number; glow?: number }> = ({ t, glow = 0 }) => (
  <>
    <RiverBank />
    <Shore />
    <RiverWater t={t} glow={glow} />
    <Reeds t={t} />
    <FarBank />
    {Array.from({ length: 9 }, (_, i) => {
      const x = -26 + i * 6.5 + hash2(i, 21) * 2;
      if (Math.abs(x) < 5) return null; // keep the boat's launch spot clear
      return (
        <mesh key={i} position={[x, 0.2, BANK_Z + 0.8 + hash2(i, 22) * 1.2]} scale={[0.5 + hash2(i, 23) * 0.6, 0.3 + hash2(i, 24) * 0.4, 0.5]} castShadow>
          <dodecahedronGeometry args={[1, 0]} />
          <meshStandardMaterial color="#8a7a6a" roughness={1} flatShading />
        </mesh>
      );
    })}
  </>
);
