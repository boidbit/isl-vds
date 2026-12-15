// Hybrid 3D sets for raat-ko-suraj-kahan (Sahih al-Bukhari 3199 + Muslim 158), tasawwur (imagination).
//  - Steppe: a golden dry highland at the end of the day (a shepherd's hill): rolling ground that is flat round the
//    origin (feet at y = 0), tufts of dry grass in the wind, rocks, a lone flat-top acacia, a low dry-stone fold, a far
//    ridge in the west (-z) that the sun sets behind (the east is +z). Sky + sun light come from Feel3D's Atmosphere.
//  - SheepFar: a far flock of small cream sheep (instanced) that drifts and bobs.
//  - SunOrb: the sun as a bright disc with a soft halo (a 3D object, so a ridge hides it and the camera can follow it).
//  - Cosmos: the dark the sun travels through at night: a starry indigo dome, a mirror floor, a far horizon of gold
//    light (only light and dark, the Throne and Allah are NEVER shown), the sun's bow (its light spreads flat along the
//    floor), the ray of permission and drifting motes.
// Nothing depicts Allah, a Prophet, an angel or a Companion. All motion from `t` (seconds); random is seeded (hash2).

import React, { useMemo } from "react";
import * as THREE from "three";
import { canvasTex, hash2, type V3 } from "./World3D";

const ss = (a: number, b: number, x: number) => {
  const k = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return k * k * (3 - 2 * k);
};
const H = (i: number, k = 0) => hash2(i * 1.37 + k * 7.13, k * 3.31 + i * 0.71);
const C = (c: string) => new THREE.Color(c);
const hot = (c: string, k: number) => new THREE.Color(c).multiplyScalar(k);

// ------------------------------------------------------------------ the ground
const GRID = 2;
const SIZE = 560;
/** terrain height: flat (0) inside ~20 m of the origin, then rolling hills; the west ridge (z < -60) hides the setting sun */
export const stepH = (x: number, z: number) => {
  const near = ss(20, 70, Math.hypot(x * 0.8, z + 6));
  const roll = (Math.sin(x * 0.04 + z * 0.025) * 3 + Math.sin(z * 0.05 - x * 0.03 + 1.3) * 2.2 + Math.sin(x * 0.11 + z * 0.09) * 0.5) * near;
  const ridge = 11 * ss(-58, -125, z) * (1 - ss(-160, -250, z) * 0.85) * (0.8 + 0.2 * Math.sin(x * 0.035 + 1));
  const east = 7 * ss(70, 150, z) * (0.85 + 0.15 * Math.sin(x * 0.05));
  const sides = 5 * ss(70, 180, Math.abs(x)) * (0.8 + 0.2 * Math.sin(z * 0.04));
  return roll + ridge + east + sides;
};

export const Steppe: React.FC<{ t: number; wind?: number; tint?: number; lum?: number; cam?: V3 }> = ({ t, wind = 1, tint = 0, lum = 1, cam }) => {
  const geo = useMemo(() => {
    const n = SIZE / GRID;
    const g = new THREE.PlaneGeometry(SIZE, SIZE, n, n);
    g.rotateX(-Math.PI / 2);
    const pos = g.attributes.position as THREE.BufferAttribute;
    const col: number[] = [];
    const gold = C("#e0ba60"), straw = C("#f2da8e"), ochre = C("#bc9648"), olive = C("#8c8440"), dirt = C("#c8a670");
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), z = pos.getZ(i);
      const h = stepH(x, z);
      pos.setY(i, h);
      const c = gold.clone().lerp(straw, ss(0.4, 1, hash2(x * 0.05, z * 0.05)) * 0.7);
      c.lerp(ochre, ss(0.55, 1, hash2(x * 0.13 + 4, z * 0.13)) * 0.55);
      c.lerp(olive, ss(0.8, 1, hash2(x * 0.021 + 9, z * 0.021 + 2)) * 0.5);
      // a worn dirt track through the foreground (the flock's way to the fold)
      const trackX = 4 + Math.sin(z * 0.12) * 1.4;
      c.lerp(dirt, (1 - ss(0.6, 2.2, Math.abs(x - trackX))) * ss(-30, -4, z) * 0.7);
      col.push(c.r, c.g, c.b);
    }
    g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
    g.computeVertexNormals();
    return g;
  }, []);
  // dry grass tufts (thin cones) round the action, swaying in the wind
  const N = 4200;
  const tufts = useMemo(() => {
    const m = new THREE.InstancedMesh(new THREE.ConeGeometry(0.022, 0.4, 4, 1), new THREE.MeshLambertMaterial({ emissive: "#6a5220" }), N);
    m.frustumCulled = false;
    const c = new THREE.Color();
    for (let i = 0; i < N; i++) {
      c.set("#d8b858").lerp(C(H(i, 9) > 0.5 ? "#f4e09a" : "#b8984a"), H(i, 8) * 0.8);
      m.setColorAt(i, c);
    }
    return m;
  }, []);
  const o = useMemo(() => new THREE.Object3D(), []);
  for (let i = 0; i < N; i++) {
    const r = 0.8 + 14 * Math.sqrt(H(i, 1));
    const a = H(i, 2) * Math.PI * 2;
    const x = Math.cos(a) * r * 1.15, z = -6 + Math.sin(a) * r * 1.3;
    // tufts close to the camera would fill the frame with big spikes: shrink them out of its way
    const near = cam ? ss(1.2, 3.4, Math.hypot(x - cam[0], z - cam[2])) : 1;
    const sc = (0.6 + H(i, 3) * 0.75) * (0.15 + 0.85 * near);
    const sway = Math.sin(t * 1.6 * wind + x * 0.45 + z * 0.3) * 0.2 * wind;
    o.position.set(x, stepH(x, z) + 0.28 * sc, z);
    o.rotation.set(sway + (H(i, 4) - 0.5) * 0.3, H(i, 5) * 6, (H(i, 6) - 0.5) * 0.3 + sway * 0.6);
    o.scale.set(sc, sc, sc);
    o.updateMatrix();
    tufts.setMatrixAt(i, o.matrix);
  }
  tufts.instanceMatrix.needsUpdate = true;
  (tufts.material as THREE.MeshLambertMaterial).emissiveIntensity = 0.55 * lum;
  const rocks: [number, number, number, number][] = useMemo(
    () =>
      Array.from({ length: 22 }, (_, i) => {
        const a = H(i, 20) * Math.PI * 2;
        const r = 7 + H(i, 21) * 40;
        return [Math.cos(a) * r * 1.1, -6 + Math.sin(a) * r * 1.2, 0.2 + H(i, 22) * 0.45, H(i, 23) * 6] as [number, number, number, number];
      }),
    [],
  );
  return (
    <>
      <mesh geometry={geo} receiveShadow>
        <meshStandardMaterial vertexColors roughness={1} metalness={0} />
      </mesh>
      <primitive object={tufts} />
      {rocks.map(([x, z, s, ry], i) => (
        <mesh key={i} position={[x, stepH(x, z) + s * 0.3, z]} rotation={[0.2, ry, 0.1]} scale={[s * 1.3, s * 0.8, s]} castShadow receiveShadow>
          <dodecahedronGeometry args={[1, 0]} />
          <meshStandardMaterial color={i % 3 ? "#9a8266" : "#b09a76"} roughness={1} flatShading />
        </mesh>
      ))}
      <Acacia x={-8.5} z={-13} s={1.15} tint={tint} />
      <Acacia x={17} z={-30} s={0.8} tint={tint} />
      <Fold at={[9.5, 0, -11]} />
    </>
  );
};

/** a flat-topped acacia: slanted trunk, three layered canopies */
export const Acacia: React.FC<{ x: number; z: number; s?: number; tint?: number }> = ({ x, z, s = 1, tint = 0 }) => {
  const y0 = stepH(x, z);
  const leaf = tint ? "#4a5a34" : "#6a7a3a";
  return (
    <group position={[x, y0, z]} scale={s} rotation={[0, 0.6, 0]}>
      <mesh position={[0.1, 1.1, 0]} rotation={[0, 0, -0.12]} castShadow>
        <cylinderGeometry args={[0.13, 0.26, 2.3, 7]} />
        <meshStandardMaterial color="#4a3626" roughness={1} />
      </mesh>
      <mesh position={[0.7, 2.0, 0.1]} rotation={[0, 0, -0.9]} castShadow>
        <cylinderGeometry args={[0.07, 0.12, 1.3, 6]} />
        <meshStandardMaterial color="#4a3626" roughness={1} />
      </mesh>
      {[
        [0.3, 2.55, 0, 2.3, 0.45],
        [1.6, 2.35, 0.4, 1.5, 0.35],
        [-1.1, 2.3, -0.3, 1.4, 0.32],
      ].map(([px, py, pz, sx, sy], i) => (
        <mesh key={i} position={[px, py, pz]} scale={[sx, sy, sx * 0.85]} castShadow>
          <sphereGeometry args={[1, 14, 8]} />
          <meshStandardMaterial color={i ? "#5a6a32" : leaf} roughness={1} flatShading />
        </mesh>
      ))}
    </group>
  );
};

/** a low dry-stone sheepfold: an open ring of rounded stones (the gap faces the camera side, +z) */
export const Fold: React.FC<{ at: V3; r?: number }> = ({ at, r = 5.2 }) => {
  const stones = useMemo(
    () =>
      Array.from({ length: 46 }, (_, i) => {
        const a = (i / 46) * Math.PI * 2;
        const gap = Math.abs(Math.atan2(Math.sin(a - Math.PI / 2), Math.cos(a - Math.PI / 2))) < 0.42;
        return { a, gap, s: 0.32 + H(i, 31) * 0.28, y: H(i, 32) > 0.55 ? 1 : 0, j: H(i, 33) - 0.5 };
      }).filter((s) => !s.gap),
    [],
  );
  return (
    <group position={at}>
      {stones.map((s, i) => (
        <group key={i}>
          <mesh position={[Math.cos(s.a) * (r + s.j * 0.2), 0.2 + 0.05, Math.sin(s.a) * (r + s.j * 0.2)]} scale={[s.s * 1.5, s.s * 0.85, s.s]} rotation={[0, s.a, 0]} castShadow receiveShadow>
            <dodecahedronGeometry args={[1, 0]} />
            <meshStandardMaterial color={i % 2 ? "#a89678" : "#8e7c62"} roughness={1} flatShading />
          </mesh>
          {s.y ? (
            <mesh position={[Math.cos(s.a) * (r + s.j * 0.1), 0.58, Math.sin(s.a) * (r + s.j * 0.1)]} scale={[s.s * 1.2, s.s * 0.7, s.s * 0.9]} rotation={[0, s.a + 0.4, 0]} castShadow>
              <dodecahedronGeometry args={[1, 0]} />
              <meshStandardMaterial color="#9c8a6e" roughness={1} flatShading />
            </mesh>
          ) : null}
        </group>
      ))}
    </group>
  );
};

// ------------------------------------------------------------------ a far flock
/** Small cream sheep (instanced body + dark head) grazing and drifting round `c`; `walk` 0..1 moves them along +heading. */
export const SheepFar: React.FC<{ c: V3; t: number; n?: number; spread?: number; heading?: number; walk?: number; scale?: number; sx?: number }> = ({ c, t, n = 26, spread = 7, heading = 0, walk = 0, scale = 1, sx = 1.4 }) => {
  const [body, head, leg] = useMemo(() => {
    const mk = (g: THREE.BufferGeometry, col: string) => {
      const m = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ color: col, roughness: 1 }), n);
      m.frustumCulled = false;
      return m;
    };
    return [mk(new THREE.SphereGeometry(1, 10, 8), "#f0e8d2"), mk(new THREE.SphereGeometry(1, 8, 6), "#4a3a30"), mk(new THREE.CylinderGeometry(0.5, 0.4, 1, 5), "#3a2e26")];
  }, [n]);
  const o = useMemo(() => new THREE.Object3D(), []);
  for (let i = 0; i < n; i++) {
    const r = spread * Math.sqrt(H(i, 41));
    const a = H(i, 42) * Math.PI * 2;
    const hx = Math.sin(heading), hz = -Math.cos(heading);
    const bob = Math.abs(Math.sin(t * 5 * walk + i * 1.9)) * 0.05 * walk;
    const x = c[0] + Math.cos(a) * r * sx + hx * walk * 2.5 + Math.sin(t * 0.3 + i) * 0.15;
    const z = c[2] + Math.sin(a) * r + hz * walk * 2.5 + Math.cos(t * 0.27 + i * 1.3) * 0.12;
    const y = stepH(x, z);
    const ry = heading + (H(i, 43) - 0.5) * 1.4;
    const s = scale * (0.85 + H(i, 44) * 0.3);
    o.position.set(x, y + 0.42 * s + bob, z);
    o.rotation.set(0, ry, 0);
    o.scale.set(0.34 * s, 0.3 * s, 0.5 * s);
    o.updateMatrix();
    body.setMatrixAt(i, o.matrix);
    const graze = H(i, 45) > 0.5 && walk < 0.2 ? 0.14 * Math.max(0, Math.sin(t * 0.9 + i)) : 0;
    o.position.set(x + Math.sin(ry) * 0.5 * s, y + (0.55 - graze * 2.4) * s + bob, z + Math.cos(ry) * 0.5 * s);
    o.scale.set(0.12 * s, 0.13 * s, 0.17 * s);
    o.updateMatrix();
    head.setMatrixAt(i, o.matrix);
    o.position.set(x, y + 0.14 * s, z);
    o.scale.set(0.34 * s, 0.28 * s, 0.34 * s);
    o.updateMatrix();
    leg.setMatrixAt(i, o.matrix);
  }
  for (const m of [body, head, leg]) m.instanceMatrix.needsUpdate = true;
  return (
    <>
      <primitive object={body} />
      <primitive object={head} />
      <primitive object={leg} />
    </>
  );
};

// ------------------------------------------------------------------ the sun
const haloTex = () =>
  canvasTex(256, 256, (c) => {
    const g = c.createRadialGradient(128, 128, 0, 128, 128, 128);
    g.addColorStop(0, "rgba(255,248,225,1)");
    g.addColorStop(0.18, "rgba(255,232,170,0.7)");
    g.addColorStop(0.5, "rgba(255,190,110,0.2)");
    g.addColorStop(1, "rgba(255,170,90,0)");
    c.fillStyle = g;
    c.fillRect(0, 0, 256, 256);
  });

const discTex = () =>
  canvasTex(256, 256, (c) => {
    const g = c.createRadialGradient(128, 128, 0, 128, 128, 128);
    g.addColorStop(0, "rgba(255,254,244,1)");
    g.addColorStop(0.42, "rgba(255,240,196,1)");
    g.addColorStop(0.6, "rgba(255,212,128,1)");
    g.addColorStop(0.64, "rgba(255,196,104,0.9)");
    g.addColorStop(0.68, "rgba(255,190,100,0)");
    c.fillStyle = g;
    c.fillRect(0, 0, 256, 256);
  });

/** The sun: a luminous disc `r` metres wide at `p` (a camera-facing sprite, so ridges hide it) with a halo sprite. `squash` flattens it (the bow), `glow` scales the halo. */
export const SunOrb: React.FC<{ p: V3; r: number; col?: string; glow?: number; bright?: number; squash?: number; opacity?: number }> = ({ p, r, col = "#ffe9b0", glow = 1, bright = 1.8, squash = 1, opacity = 1 }) => {
  const halo = useMemo(() => haloTex(), []);
  const disc = useMemo(() => discTex(), []);
  return (
    <group position={p}>
      <sprite scale={[(r * 2) / 0.64, ((r * 2) / 0.64) * squash, 1]} renderOrder={1}>
        <spriteMaterial map={disc} color={hot(col, bright)} transparent opacity={opacity} depthWrite={false} fog={false} toneMapped={false} />
      </sprite>
      <sprite scale={[r * 9 * glow, r * 9 * glow * (0.55 + 0.45 * squash), 1]}>
        <spriteMaterial map={halo} blending={THREE.AdditiveBlending} transparent depthWrite={false} fog={false} opacity={0.8 * opacity} />
      </sprite>
    </group>
  );
};

// ------------------------------------------------------------------ the dark the sun travels through
const COSMOS_FS = `uniform vec3 low; uniform vec3 mid; uniform vec3 top; uniform vec3 far; uniform float farK; uniform float stars; uniform float time; varying vec3 vDir;
float h21(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
void main(){
  vec3 d = normalize(vDir); float h = d.y;
  vec3 c = mix(low, mid, smoothstep(0.0,0.25,h)); c = mix(c, top, smoothstep(0.2,0.9,h));
  c = mix(c, low*0.3, smoothstep(0.0,-0.2,h));
  // the far horizon light straight ahead (-z): a thin wide band hugging the horizon + a narrow taller glow (light only, never a figure)
  float az = atan(d.x, -d.z);
  float band = exp(-pow(az*2.2,2.0)) * exp(-pow(max(h,0.0)*18.0,2.0));
  float pillar = exp(-pow(az*13.0,2.0)) * exp(-pow(max(h,0.0)*3.4,2.0)) * smoothstep(-0.02,0.03,h);
  c += far * (band*0.75 + pillar*0.32) * farK;
  // a faint milky band across the sky
  float m = exp(-pow((d.x*0.55 + d.y*0.85 - 0.32)*3.6, 2.0));
  c += vec3(0.05,0.06,0.15) * m * smoothstep(0.04,0.4,h) * stars;
  // stars: tiny ones everywhere, a few bigger twinkling ones
  vec2 g = floor(vec2(atan(d.z,d.x)*380.0, h*380.0));
  float st = step(0.9958, h21(g)) * smoothstep(0.02,0.25,h) * (0.55 + 0.45*h21(g+3.1));
  vec2 cell = vec2(atan(d.z,d.x)*95.0, h*95.0); vec2 id = floor(cell); vec2 fc = fract(cell) - 0.5;
  float r = h21(id + 9.3);
  vec2 off = (vec2(h21(id+1.7), h21(id+4.2)) - 0.5) * 0.6;
  float big = step(0.972, r) * smoothstep(0.18, 0.0, length(fc - off)) * (0.55 + 0.45*sin(time*(1.2 + r*3.0) + r*50.0)) * smoothstep(0.03,0.3,h);
  c += vec3(1.0,0.96,0.88) * (st + big*0.9) * stars;
  gl_FragColor = vec4(c,1.0);
}`;

const FLOOR_FS = `uniform float farK; uniform float time; varying vec3 wp;
void main(){
  float dz = max(-wp.z, 0.0);
  vec3 c = vec3(0.010, 0.016, 0.058);
  float refl = exp(-pow(wp.x/(34.0 + dz*0.3), 2.0)) * smoothstep(90.0, 420.0, dz) * farK;
  c += vec3(1.0, 0.72, 0.38) * refl * 0.34;
  float haze = smoothstep(180.0, 900.0, dz);
  c = mix(c, vec3(0.055, 0.075, 0.2), haze * 0.55);
  float rip = 0.5 + 0.5*sin(wp.z*0.7 + sin(wp.x*0.21)*3.0 + time*0.8);
  c += vec3(0.02, 0.03, 0.075) * rip * (1.0 - haze) * 0.45;
  gl_FragColor = vec4(c, 1.0);
}`;

/** The night void: dome (stars, a gold horizon far ahead at -z, `farK` its strength), mirror floor, soft drifting motes. */
export const Cosmos: React.FC<{ t: number; farK?: number; stars?: number; motes?: boolean }> = ({ t, farK = 1, stars = 1, motes: showMotes = true }) => {
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        fog: false,
        uniforms: { low: { value: C("#141a4a") }, mid: { value: C("#070b28") }, top: { value: C("#02030d") }, far: { value: C("#ffc46c") }, farK: { value: 1 }, stars: { value: 1 }, time: { value: 0 } },
        vertexShader: "varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
        fragmentShader: COSMOS_FS,
      }),
    [],
  );
  const floorMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        depthWrite: true,
        fog: false,
        uniforms: { farK: { value: 1 }, time: { value: 0 } },
        vertexShader: "varying vec3 wp; void main(){ vec4 w = modelMatrix * vec4(position,1.0); wp = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }",
        fragmentShader: FLOOR_FS,
      }),
    [],
  );
  mat.uniforms.farK.value = farK;
  mat.uniforms.stars.value = stars;
  mat.uniforms.time.value = t;
  floorMat.uniforms.farK.value = farK;
  floorMat.uniforms.time.value = t;
  const motes = useMemo(() => {
    const n = 260;
    const p = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      p[i * 3] = (H(i, 51) - 0.5) * 300;
      p[i * 3 + 1] = 1 + H(i, 52) * 60;
      p[i * 3 + 2] = -H(i, 53) * 260 + 30;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(p, 3));
    return g;
  }, []);
  return (
    <>
      <ambientLight intensity={0.5} color="#6a78c8" />
      <mesh material={mat} renderOrder={-1}>
        <sphereGeometry args={[1300, 48, 24]} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -250]} material={floorMat}>
        <planeGeometry args={[2400, 1200]} />
      </mesh>
      {showMotes && <points geometry={motes} position={[Math.sin(t * 0.2) * 3, (t * 0.8) % 2, 0]}>
        <pointsMaterial color="#ffe0a0" size={0.35} sizeAttenuation transparent opacity={0.45} depthWrite={false} blending={THREE.AdditiveBlending} fog={false} />
      </points>}
    </>
  );
};

/** the sun's reflection on the mirror floor: a bright column lying from the sun's spot towards the camera */
export const FloorStreak: React.FC<{ x: number; z: number; len: number; w: number; op: number }> = ({ x, z, len, w, op }) => {
  const tex = useMemo(
    () =>
      canvasTex(64, 256, (c) => {
        const g = c.createLinearGradient(0, 0, 64, 0);
        g.addColorStop(0, "rgba(255,200,110,0)");
        g.addColorStop(0.5, "rgba(255,236,180,1)");
        g.addColorStop(1, "rgba(255,200,110,0)");
        c.fillStyle = g;
        c.fillRect(0, 0, 64, 256);
        const v = c.createLinearGradient(0, 0, 0, 256);
        v.addColorStop(0, "rgba(0,0,0,0)");
        v.addColorStop(0.7, "rgba(0,0,0,0.65)");
        v.addColorStop(1, "rgba(0,0,0,1)");
        c.globalCompositeOperation = "destination-out";
        c.fillStyle = v;
        c.fillRect(0, 0, 64, 256);
      }),
    [],
  );
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[x, 0.06, z + len / 2]} renderOrder={2}>
      <planeGeometry args={[w, len]} />
      <meshBasicMaterial map={tex} transparent opacity={op} blending={THREE.AdditiveBlending} depthWrite={false} fog={false} toneMapped={false} color={hot("#ffc878", 0.9)} />
    </mesh>
  );
};

/** the sun's light lying flat on the mirror floor under it (grows as it bows) + its reflection */
export const FloorGlow: React.FC<{ x: number; z: number; w: number; d?: number; op: number }> = ({ x, z, w, d = 6, op }) => {
  const tex = useMemo(
    () =>
      canvasTex(256, 128, (c) => {
        const g = c.createRadialGradient(128, 64, 0, 128, 64, 128);
        g.addColorStop(0, "rgba(255,246,214,1)");
        g.addColorStop(0.2, "rgba(255,214,140,0.65)");
        g.addColorStop(0.6, "rgba(255,170,90,0.16)");
        g.addColorStop(1, "rgba(255,150,70,0)");
        c.setTransform(1, 0, 0, 0.5, 0, 32);
        c.fillStyle = g;
        c.fillRect(0, 0, 256, 256);
      }),
    [],
  );
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[x, 0.08, z]} renderOrder={2}>
      <planeGeometry args={[w, d]} />
      <meshBasicMaterial map={tex} transparent opacity={op} blending={THREE.AdditiveBlending} depthWrite={false} fog={false} toneMapped={false} color={hot("#ffc878", 1.0)} />
    </mesh>
  );
};

/** a soft beam of gold light from `a` to `b` (crossed planes), `k` 0..1 = how far it has reached b, `op` brightness */
export const Beam: React.FC<{ a: V3; b: V3; k: number; w?: number; op?: number }> = ({ a, b, k, w = 5, op = 1 }) => {
  const tex = useMemo(
    () =>
      canvasTex(64, 256, (c) => {
        const g = c.createLinearGradient(0, 0, 64, 0);
        g.addColorStop(0, "rgba(255,200,110,0)");
        g.addColorStop(0.5, "rgba(255,236,180,1)");
        g.addColorStop(1, "rgba(255,200,110,0)");
        c.fillStyle = g;
        c.fillRect(0, 0, 64, 256);
        const v = c.createLinearGradient(0, 0, 0, 256);
        v.addColorStop(0, "rgba(0,0,0,0.9)");
        v.addColorStop(0.18, "rgba(0,0,0,0)");
        v.addColorStop(0.82, "rgba(0,0,0,0)");
        v.addColorStop(1, "rgba(0,0,0,0.9)");
        c.globalCompositeOperation = "destination-out";
        c.fillStyle = v;
        c.fillRect(0, 0, 64, 256);
      }),
    [],
  );
  const A = new THREE.Vector3(...a);
  const B = new THREE.Vector3(...b);
  const end = A.clone().lerp(B, Math.max(0.001, k));
  const dir = end.clone().sub(A);
  const len = dir.length();
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
  const mid = A.clone().lerp(end, 0.5);
  if (k <= 0.001 || op <= 0.001) return null;
  return (
    <group position={mid.toArray() as V3} quaternion={q}>
      {[0, Math.PI / 2].map((ry, i) => (
        <mesh key={i} rotation={[0, ry, 0]}>
          <planeGeometry args={[w, len]} />
          <meshBasicMaterial map={tex} transparent opacity={op} blending={THREE.AdditiveBlending} depthWrite={false} side={THREE.DoubleSide} fog={false} toneMapped={false} color={hot("#ffe6a8", 1.4)} />
        </mesh>
      ))}
    </group>
  );
};
