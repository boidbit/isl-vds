// Al-Fil sets (haathi-jo-ruk-gaya, 2026-12-08), all code-made and seeded (never Math.random):
//  - Atmosphere: sky dome + sun + fog from a light preset (noon, sunset, night, dawn, birds, gold); `dark` = the sky
//    filling with birds from the sea side (west, -x).
//  - Makkah valley: black volcanic hills (harrat) round a pale valley floor that runs from the army plain (z ~ 150..400)
//    to Makkah (the Kaaba at the origin), Abu Qubays hill east of the town (the families watch from it).
//  - San'a: tall tower houses (stone base, mud storeys, white gypsum bands, coloured round windows), Abraha's gold hall
//    (outside + inside: marble columns, gold mosaic apse, hanging lamps, throne).
//  - War camp: Abraha's red-gold pavilion (inside + out), white cone tents.
//  - Elephant3D (Mahmood, every view, walks / freezes a foot in the air / kneels front then back, ears, trunk, bells),
//    Flock3D (thousands of small birds turning as a flock), Bird3D (hero bird with 3 pebbles), Pebbles3D (falling
//    streaks + dust puffs), Army3D (far instanced soldiers: march, stop, panic), Chaff3D (the field after: straw, spears,
//    helmets), Campfires3D, Dust3D (motes), Shafts3D (light beams).
import React, { useMemo } from "react";
import * as THREE from "three";
import { canvasTex, hash2, type V3 } from "./World3D";

const ss = (a: number, b: number, x: number) => {
  const k = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return k * k * (3 - 2 * k);
};
const H = (i: number, k = 0) => hash2(i * 1.37 + k * 7.13, k * 3.31 + i * 0.71);
const C = (c: string) => new THREE.Color(c);

// ------------------------------------------------------------------ light presets
export type Light = { top: string; mid: string; low: string; sun: V3; sunCol: string; sunI: number; amb: string; ambI: number; fog: string; near: number; far: number; stars: number };
export const LIGHTS = {
  noon: { top: "#2a68cc", mid: "#8cbcec", low: "#f2e0c2", sun: [-0.3, 0.85, 0.42], sunCol: "#fff3de", sunI: 3.0, amb: "#d2dae8", ambI: 0.95, fog: "#e6d8c0", near: 80, far: 1000, stars: 0 },
  sunset: { top: "#34366e", mid: "#d8684a", low: "#ffb26e", sun: [-0.85, 0.1, 0.5], sunCol: "#ff9c5a", sunI: 2.5, amb: "#8c6c7c", ambI: 0.75, fog: "#d48c6c", near: 60, far: 800, stars: 0 },
  night: { top: "#060a1c", mid: "#121a38", low: "#28284a", sun: [0.3, 0.6, -0.5], sunCol: "#9fb2ff", sunI: 0.55, amb: "#3c4674", ambI: 0.5, fog: "#121830", near: 50, far: 650, stars: 1 },
  dawn: { top: "#283a78", mid: "#7c92c8", low: "#f2c2a0", sun: [0.85, 0.14, -0.3], sunCol: "#ffcf9e", sunI: 1.9, amb: "#9ca6c8", ambI: 0.8, fog: "#bab8cc", near: 60, far: 800, stars: 0.12 },
  birds: { top: "#141418", mid: "#3a3634", low: "#8c7c66", sun: [0.6, 0.5, -0.4], sunCol: "#ffe0b2", sunI: 1.4, amb: "#6c6662", ambI: 0.62, fog: "#5c544a", near: 40, far: 460, stars: 0 },
  gold: { top: "#3a5aa2", mid: "#e8a868", low: "#ffd8a0", sun: [-0.7, 0.2, 0.62], sunCol: "#ffc47c", sunI: 2.7, amb: "#caa892", ambI: 0.85, fog: "#e6be96", near: 70, far: 900, stars: 0 },
  hall: { top: "#3a2a1c", mid: "#6a4a2c", low: "#8a6a44", sun: [-0.4, 0.8, 0.3], sunCol: "#ffe2b0", sunI: 1.6, amb: "#a88a6a", ambI: 0.9, fog: "#4a3626", near: 30, far: 140, stars: 0 },
} satisfies Record<string, Light>;
export type LightName = keyof typeof LIGHTS;
const lerpC = (a: string, b: string, k: number) => "#" + C(a).lerp(C(b), k).getHexString();
export const mixLight = (a: Light, b: Light, k: number): Light => ({
  top: lerpC(a.top, b.top, k),
  mid: lerpC(a.mid, b.mid, k),
  low: lerpC(a.low, b.low, k),
  sun: [a.sun[0] + (b.sun[0] - a.sun[0]) * k, a.sun[1] + (b.sun[1] - a.sun[1]) * k, a.sun[2] + (b.sun[2] - a.sun[2]) * k],
  sunCol: lerpC(a.sunCol, b.sunCol, k),
  sunI: a.sunI + (b.sunI - a.sunI) * k,
  amb: lerpC(a.amb, b.amb, k),
  ambI: a.ambI + (b.ambI - a.ambI) * k,
  fog: lerpC(a.fog, b.fog, k),
  near: a.near + (b.near - a.near) * k,
  far: a.far + (b.far - a.far) * k,
  stars: a.stars + (b.stars - a.stars) * k,
});

const SKY_FS = `uniform vec3 top; uniform vec3 mid; uniform vec3 low; uniform vec3 sun; uniform vec3 sunCol; uniform float dark; uniform float stars; varying vec3 vDir;
float h21(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
void main(){
  vec3 d = normalize(vDir); float h = clamp(d.y,0.0,1.0);
  vec3 c = mix(low, mid, smoothstep(0.0,0.2,h)); c = mix(c, top, smoothstep(0.2,0.75,h));
  float s = max(dot(d, normalize(sun)),0.0);
  c += sunCol*(pow(s,28.0)*0.45 + pow(s,900.0)*2.2);
  vec2 g = floor(vec2(atan(d.z,d.x)*320.0, d.y*320.0));
  c += vec3(step(0.9965, h21(g)) * smoothstep(0.04,0.3,h) * stars * (0.6 + 0.4*h21(g+3.1)));
  float w = smoothstep(0.35, -0.9, d.x);
  float n = h21(floor(vec2(atan(d.z,d.x)*1400.0, d.y*1400.0)));
  float band = dark * mix(0.12 + w*0.88, 1.0, smoothstep(0.55,1.0,dark)) * smoothstep(-0.05, 0.12, d.y + 0.06);
  c = mix(c, vec3(0.05,0.045,0.04) + n*0.07, clamp(band*(0.86 + 0.14*n),0.0,0.95));
  gl_FragColor = vec4(c,1.0);
}`;

/** Sky, sun (with shadows near `at`), ambient, hemisphere and fog from one light. */
export const Atmosphere: React.FC<{ L: Light; dark?: number; at?: V3; shadow?: number }> = ({ L, dark = 0, at = [0, 0, 0], shadow = 60 }) => {
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        fog: false,
        uniforms: { top: { value: C("#000") }, mid: { value: C("#000") }, low: { value: C("#000") }, sun: { value: new THREE.Vector3() }, sunCol: { value: C("#fff") }, dark: { value: 0 }, stars: { value: 0 } },
        vertexShader: "varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
        fragmentShader: SKY_FS,
      }),
    [],
  );
  const light = useMemo(() => {
    const l = new THREE.DirectionalLight();
    l.castShadow = true;
    l.shadow.mapSize.set(2048, 2048);
    l.shadow.bias = -0.0004;
    return l;
  }, []);
  const sun = new THREE.Vector3(...L.sun).normalize();
  mat.uniforms.top.value.set(L.top);
  mat.uniforms.mid.value.set(L.mid);
  mat.uniforms.low.value.set(L.low);
  mat.uniforms.sun.value.copy(sun);
  mat.uniforms.sunCol.value.set(L.sunCol);
  mat.uniforms.dark.value = dark;
  mat.uniforms.stars.value = L.stars;
  const cam = light.shadow.camera;
  cam.left = cam.bottom = -shadow;
  cam.right = cam.top = shadow;
  cam.near = 1;
  cam.far = 600;
  cam.updateProjectionMatrix();
  light.position.set(at[0] + sun.x * 200, at[1] + sun.y * 200, at[2] + sun.z * 200);
  light.target.position.set(...at);
  light.target.updateMatrixWorld();
  light.color.set(L.sunCol);
  light.intensity = L.sunI * (1 - dark * 0.55);
  return (
    <>
      <fog attach="fog" args={[L.fog, L.near, L.far]} />
      <ambientLight color={L.amb} intensity={L.ambI} />
      <hemisphereLight args={[L.mid, "#4a3c30", 0.35]} />
      <primitive object={light} />
      <primitive object={light.target} />
      <mesh material={mat} renderOrder={-1} position={at}>
        <sphereGeometry args={[1300, 48, 24]} />
      </mesh>
    </>
  );
};

// ------------------------------------------------------------------ Makkah valley
export const KAABA: V3 = [0, 0, 0];
/** Families on Abu Qubays look down on the town from here (east of the Kaaba). */
export const ABU_QUBAYS: V3 = [88, 0, -14];
export const valleyH = (x: number, z: number) => {
  const n = Math.sin(x * 0.031 + 1.7) * Math.cos(z * 0.027) * 0.5 + Math.sin((x - z) * 0.053) * 0.3 + Math.sin(x * 0.13 + z * 0.11) * 0.12;
  const side = ss(52, 160, Math.abs(x) + n * 34);
  const back = ss(-80, -230, z + n * 30);
  const hills = Math.max(side, back);
  const aq = Math.max(0, 1 - Math.hypot(x - 104, z + 18) / 62);
  const floor = Math.sin(x * 0.07) * Math.cos(z * 0.05) * 0.5 + Math.sin(x * 1.3 + z * 0.9) * 0.04;
  return floor * (1 - hills) + hills * (60 + 55 * (n + 0.5)) + aq * aq * 34 + Math.sin(x * 0.9 + z * 1.7) * 0.6 * hills;
};
const grainTex = () =>
  canvasTex(
    256,
    256,
    (c) => {
      c.fillStyle = "#bdbdbd";
      c.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 5200; i++) {
        const v = 150 + Math.floor(H(i, 1) * 105);
        c.fillStyle = `rgb(${v},${v},${v})`;
        c.fillRect(H(i, 2) * 256, H(i, 3) * 256, 1 + H(i, 4) * 2.5, 1 + H(i, 5) * 2.5);
      }
    },
    [140, 140],
  );

/** `smooth` drops the sand grain map (the toon look: clean painted ground at close range). */
export const MakkahValley: React.FC<{ smooth?: boolean }> = ({ smooth = false }) => {
  const { geo, map } = useMemo(() => {
    const g = new THREE.PlaneGeometry(1700, 1700, 340, 340);
    g.rotateX(-Math.PI / 2);
    g.translate(0, 0, 150);
    const pos = g.attributes.position as THREE.BufferAttribute;
    const col: number[] = [];
    const sand = C("#d0b48c"), sand2 = C("#bea078"), basalt = C("#3a3230"), basalt2 = C("#55463c"), ochre = C("#8c6a44");
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), z = pos.getZ(i);
      const h = valleyH(x, z);
      pos.setY(i, h);
      const k = ss(2, 14, h);
      const fl = sand.clone().lerp(sand2, hash2(x * 0.05, z * 0.05) * 0.8);
      const rock = basalt.clone().lerp(basalt2, hash2(x * 0.11, z * 0.13)).lerp(ochre, ss(0.72, 0.95, Math.sin(h * 0.21 + x * 0.02) * 0.5 + 0.5) * 0.55);
      const c = fl.lerp(rock, k);
      col.push(c.r, c.g, c.b);
    }
    g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
    g.computeVertexNormals();
    return { geo: g, map: grainTex() };
  }, []);
  return (
    <>
      <mesh geometry={geo} receiveShadow>
        <meshStandardMaterial vertexColors map={smooth ? null : map} roughness={1} metalness={0} />
      </mesh>
      <ValleyRocks />
    </>
  );
};

/** Height of the rendered valley mesh (5-unit grid, bilinear), so props sit on the drawn ground, not on the finer noise. */
export const groundH = (x: number, z: number) => {
  const x0 = Math.floor(x / 5) * 5, z0 = Math.floor(z / 5) * 5, u = (x - x0) / 5, v = (z - z0) / 5;
  const a = valleyH(x0, z0), b = valleyH(x0 + 5, z0), c = valleyH(x0, z0 + 5), d = valleyH(x0 + 5, z0 + 5);
  return (a * (1 - u) + b * u) * (1 - v) + (c * (1 - u) + d * u) * v;
};
const ValleyRocks: React.FC = () => {
  const mesh = useMemo(() => {
    const n = 900;
    const m = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ roughness: 0.95, flatShading: true }), n);
    const o = new THREE.Object3D();
    let k = 0;
    for (let i = 0; i < 4000 && k < n; i++) {
      const x = (H(i, 11) - 0.5) * 520, z = -200 + H(i, 12) * 620;
      const h = groundH(x, z);
      const edge = Math.abs(x) > 40 || z < -60;
      if (!edge || Math.hypot(x, z) < 80) continue;
      const s = 0.4 + H(i, 13) * (h > 10 ? 4.5 : 1.4);
      o.position.set(x, h - s * 0.25, z);
      o.rotation.set(H(i, 14) * 3, H(i, 15) * 3, H(i, 16) * 3);
      o.scale.set(s * (0.8 + H(i, 17) * 0.6), s * (0.5 + H(i, 18) * 0.5), s);
      o.updateMatrix();
      m.setMatrixAt(k, o.matrix);
      m.setColorAt(k, C("#3c3430").lerp(C("#6a5644"), H(i, 19)));
      k++;
    }
    m.count = k;
    m.castShadow = m.receiveShadow = true;
    return m;
  }, []);
  return <primitive object={mesh} />;
};

const kiswaTex = () =>
  canvasTex(512, 512, (c) => {
    c.fillStyle = "#121012";
    c.fillRect(0, 0, 512, 512);
    c.strokeStyle = "rgba(255,255,255,0.05)";
    for (let i = -512; i < 1024; i += 22) {
      c.beginPath();
      c.moveTo(i, 0);
      c.lineTo(i + 512, 512);
      c.moveTo(i + 512, 0);
      c.lineTo(i, 512);
      c.stroke();
    }
    // the woven band, a geometric gold pattern (no lettering)
    const y = 150;
    c.fillStyle = "#2a2014";
    c.fillRect(0, y, 512, 46);
    c.strokeStyle = "#c8a04c";
    c.lineWidth = 3;
    c.strokeRect(-4, y + 4, 520, 38);
    for (let x = 0; x < 512; x += 32) {
      c.beginPath();
      c.moveTo(x, y + 23);
      c.lineTo(x + 16, y + 9);
      c.lineTo(x + 32, y + 23);
      c.lineTo(x + 16, y + 37);
      c.closePath();
      c.stroke();
    }
  });

/** The Kaaba (black kiswa, a geometric gold band, gold door with its ring), on a pale stone base. Faces +z. */
export const Kaaba3D: React.FC<{ x?: number; z?: number; rot?: number }> = ({ x = 0, z = 0, rot = 0 }) => {
  const map = useMemo(kiswaTex, []);
  return (
    <group position={[x, 0, z]} rotation={[0, rot, 0]}>
      <mesh position={[0, 0.3, 0]} receiveShadow>
        <boxGeometry args={[12.6, 0.6, 13.6]} />
        <meshStandardMaterial color="#d8cbb4" roughness={0.8} />
      </mesh>
      <mesh position={[0, 6.8, 0]} castShadow receiveShadow>
        <boxGeometry args={[11, 13, 12]} />
        <meshStandardMaterial map={map} roughness={0.85} />
      </mesh>
      <mesh position={[0, 13.35, 0]}>
        <boxGeometry args={[11.2, 0.3, 12.2]} />
        <meshStandardMaterial color="#1a1614" roughness={0.9} />
      </mesh>
      <mesh position={[2.2, 4.0, 6.03]}>
        <boxGeometry args={[1.9, 3.3, 0.1]} />
        <meshStandardMaterial color="#d8aa48" metalness={0.35} roughness={0.35} />
      </mesh>
      <mesh position={[2.2, 3.9, 6.12]}>
        <torusGeometry args={[0.2, 0.035, 8, 24]} />
        <meshStandardMaterial color="#e2bc5c" metalness={0.85} roughness={0.25} />
      </mesh>
      <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <circleGeometry args={[22, 48]} />
        <meshStandardMaterial color="#e2d2b2" roughness={0.95} />
      </mesh>
    </group>
  );
};
/** World point of the door ring (for the hand macro). */
export const KAABA_RING: V3 = [2.2, 3.9, 6.15];

const wallTex = (base: string, line: string) =>
  canvasTex(128, 128, (c) => {
    c.fillStyle = base;
    c.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 900; i++) {
      c.fillStyle = `rgba(0,0,0,${H(i, 31) * 0.08})`;
      c.fillRect(H(i, 32) * 128, H(i, 33) * 128, 3, 2);
    }
    c.fillStyle = line;
    c.fillRect(0, 0, 128, 7);
    c.fillStyle = "rgba(20,14,10,0.85)";
    c.fillRect(30, 52, 14, 24);
    c.fillRect(84, 52, 14, 24);
    c.fillRect(56, 96, 18, 32);
  });

/** Flat-roofed stone and mud houses of Makkah round the open court (instanced). */
export const MakkahTown: React.FC = () => {
  const mesh = useMemo(() => {
    const n = 230;
    const m = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), new THREE.MeshStandardMaterial({ map: wallTex("#e2d2b4", "#9a8466"), roughness: 0.95 }), n);
    const o = new THREE.Object3D();
    let k = 0;
    for (let i = 0; i < 2000 && k < n; i++) {
      const a = H(i, 41) * Math.PI * 2, r = 25 + H(i, 42) * 58;
      const x = Math.cos(a) * r, z = Math.sin(a) * r * 0.9;
      if (Math.abs(x) > 50 && z > -30) continue;
      if (z > 30 && Math.abs(x) < 9) continue; // the road into town from the valley
      const y = valleyH(x, z);
      if (y > 9) continue;
      const w = 4 + H(i, 43) * 4.5, d = 4 + H(i, 44) * 4.5, h = 3 + H(i, 45) * 4.5;
      o.position.set(x, y - 0.3, z);
      o.rotation.set(0, Math.round(H(i, 46) * 3) * 0.1 - 0.1 + Math.atan2(x, z), 0);
      o.scale.set(w, h, d);
      o.updateMatrix();
      m.setMatrixAt(k, o.matrix);
      m.setColorAt(k, C("#f0e6d0").lerp(C("#c4a27a"), H(i, 47)));
      k++;
    }
    m.count = k;
    m.castShadow = m.receiveShadow = true;
    return m;
  }, []);
  return <primitive object={mesh} />;
};

// ------------------------------------------------------------------ San'a
const towerTex = (storeys: number) =>
  canvasTex(256, 256 * storeys, (c) => {
    const W = 256, Ht = 256 * storeys;
    c.fillStyle = "#8a6446";
    c.fillRect(0, 0, W, Ht);
    c.fillStyle = "#5a4a40";
    c.fillRect(0, Ht - 256, W, 256); // dark stone ground storey
    for (let i = 0; i < 1600 * storeys; i++) {
      c.fillStyle = `rgba(0,0,0,${H(i, 51) * 0.07})`;
      c.fillRect(H(i, 52) * W, H(i, 53) * Ht, 4, 2);
    }
    for (let s = 0; s < storeys; s++) {
      const y0 = s * 256;
      c.fillStyle = "#f4efe4"; // gypsum band
      c.fillRect(0, y0 + 236, W, 12);
      for (let x = 0; x < 256; x += 12) c.fillRect(x, y0 + 228, 6, 8);
      if (s === storeys - 1) continue;
      for (const wx of [40, 150]) {
        c.fillStyle = "#f4efe4";
        c.fillRect(wx - 6, y0 + 60, 72, 130);
        c.fillStyle = "#1e1612";
        c.fillRect(wx, y0 + 110, 60, 76);
        // the qamariya: a round coloured window above
        const cx = wx + 30, cy = y0 + 92;
        c.beginPath();
        c.arc(cx, cy, 26, Math.PI, 0);
        c.fillStyle = "#f4efe4";
        c.fill();
        const cols = ["#d84a3a", "#e8b838", "#3a8ad0", "#5ab04a"];
        for (let q = 0; q < 4; q++) {
          c.beginPath();
          c.moveTo(cx, cy);
          c.arc(cx, cy, 20, Math.PI + (q * Math.PI) / 4, Math.PI + ((q + 1) * Math.PI) / 4);
          c.fillStyle = cols[q];
          c.fill();
        }
      }
    }
  });

/** Tall tower houses of San'a (3 height classes, instanced). `night` 0..1 lights the windows. */
export const SanaaTowers: React.FC<{ night?: number }> = ({ night = 0 }) => {
  const grain = useMemo(grainTex, []);
  const sets = useMemo(
    () =>
      [4, 5, 6].map((st, ci) => {
        const tex = towerTex(st);
        const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.92, emissive: C("#ffb060"), emissiveMap: tex, emissiveIntensity: 0 });
        const n = 34;
        const m = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), mat, n);
        const o = new THREE.Object3D();
        let k = 0;
        for (let i = 0; i < 400 && k < n; i++) {
          const x = (H(i + ci * 97, 61) - 0.5) * 260, z = -40 - H(i + ci * 97, 62) * 220;
          if (Math.abs(x) < 34 && z > -110) continue; // the square in front of the gold hall
          const w = 8 + H(i, 63) * 3;
          o.position.set(x, 0, z);
          o.rotation.set(0, (H(i, 64) - 0.5) * 0.3, 0);
          o.scale.set(w, st * 4.8, w * (0.85 + H(i, 65) * 0.3));
          o.updateMatrix();
          m.setMatrixAt(k++, o.matrix);
        }
        m.count = k;
        m.castShadow = m.receiveShadow = true;
        return { m, mat };
      }),
    [],
  );
  for (const s of sets) s.mat.emissiveIntensity = night * 0.55;
  return (
    <>
      {sets.map((s, i) => (
        <primitive key={i} object={s.m} />
      ))}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -100]} receiveShadow>
        <planeGeometry args={[900, 900]} />
        <meshStandardMaterial color="#c8ac88" map={grain} roughness={1} />
      </mesh>
    </>
  );
};

/** Abraha's gold hall in San'a from outside: white marble block, a great gold dome and four small ones. */
export const GoldHall: React.FC<{ z?: number }> = ({ z = -90 }) => {
  const arches = useMemo(
    () =>
      canvasTex(
        256,
        256,
        (c) => {
          c.fillStyle = "#efe8dc";
          c.fillRect(0, 0, 256, 256);
          c.fillStyle = "#3a2c20";
          c.beginPath();
          c.moveTo(70, 256);
          c.lineTo(70, 120);
          c.arc(128, 120, 58, Math.PI, 0);
          c.lineTo(186, 256);
          c.fill();
          c.strokeStyle = "#c8a04c";
          c.lineWidth = 8;
          c.stroke();
        },
        [6, 1],
      ),
    [],
  );
  const gold = <meshStandardMaterial color="#d6a640" metalness={0.35} roughness={0.35} />;
  return (
    <group position={[0, 0, z]}>
      <mesh position={[0, 9, 0]} castShadow receiveShadow>
        <boxGeometry args={[34, 18, 50]} />
        <meshStandardMaterial map={arches} roughness={0.7} />
      </mesh>
      <mesh position={[0, 18, 0]} castShadow>
        <sphereGeometry args={[13, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2]} />
        {gold}
      </mesh>
      {[-1, 1].flatMap((sx) =>
        [-1, 1].map((sz) => (
          <mesh key={`${sx}${sz}`} position={[sx * 14, 18, sz * 22]} castShadow>
            <sphereGeometry args={[3.6, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
            {gold}
          </mesh>
        )),
      )}
      <mesh position={[0, 31.5, 0]}>
        <cylinderGeometry args={[0.25, 0.4, 3, 8]} />
        {gold}
      </mesh>
    </group>
  );
};

const mosaicTex = () =>
  canvasTex(
    512,
    512,
    (c) => {
      for (let y = 0; y < 512; y += 8)
        for (let x = 0; x < 512; x += 8) {
          const r = Math.hypot(x - 256, y - 256);
          const k = H(x * 0.37 + y, 71);
          c.fillStyle = Math.sin(r * 0.06) > 0.55 ? (k > 0.5 ? "#2a5aa8" : "#1e4a8e") : k > 0.85 ? "#f2d27a" : k > 0.3 ? "#c8962e" : "#b07a22";
          c.fillRect(x, y, 7, 7);
        }
    },
    [3, 2],
  );
const marbleTex = () =>
  canvasTex(
    256,
    256,
    (c) => {
      for (let y = 0; y < 2; y++)
        for (let x = 0; x < 2; x++) {
          c.fillStyle = (x + y) % 2 ? "#e8e2d6" : "#7a3a2c";
          c.fillRect(x * 128, y * 128, 128, 128);
        }
      c.strokeStyle = "rgba(255,255,255,0.15)";
      for (let i = 0; i < 30; i++) {
        c.beginPath();
        c.moveTo(H(i, 72) * 256, 0);
        c.bezierCurveTo(H(i, 73) * 256, 90, H(i, 74) * 256, 160, H(i, 75) * 256, 256);
        c.stroke();
      }
    },
    [12, 18],
  );

/** Inside the gold hall: marble floor, two rows of columns, gold mosaic walls and apse, hanging lamps, the throne. Throne at (0, 1.2, -24). */
export const HallInside: React.FC<{ t: number }> = ({ t }) => {
  const { mos, mar } = useMemo(() => ({ mos: mosaicTex(), mar: marbleTex() }), []);
  const gold = <meshStandardMaterial color="#e2b24c" metalness={0.35} roughness={0.35} />;
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[40, 64]} />
        <meshStandardMaterial map={mar} roughness={0.35} metalness={0.05} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, -4]} receiveShadow>
        <planeGeometry args={[4, 44]} />
        <meshStandardMaterial color="#8a1e1a" roughness={0.9} />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * 20, 9, 0]} rotation={[0, (-s * Math.PI) / 2, 0]} receiveShadow>
          <planeGeometry args={[64, 18]} />
          <meshStandardMaterial map={mos} roughness={0.4} metalness={0.4} side={THREE.DoubleSide} />
        </mesh>
      ))}
      <mesh position={[0, 9, -32]} receiveShadow>
        <cylinderGeometry args={[10, 10, 18, 32, 1, true, Math.PI / 2, Math.PI]} />
        <meshStandardMaterial map={mos} roughness={0.4} metalness={0.45} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, 18, -6]}>
        <sphereGeometry args={[16, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial map={mos} roughness={0.45} metalness={0.4} side={THREE.BackSide} />
      </mesh>
      {[-1, 1].flatMap((s) =>
        [0, 1, 2, 3, 4, 5].map((i) => (
          <group key={`${s}${i}`} position={[s * 9, 0, 22 - i * 9]}>
            <mesh position={[0, 7, 0]} castShadow receiveShadow>
              <cylinderGeometry args={[0.8, 0.9, 14, 20]} />
              <meshStandardMaterial color="#efe9de" roughness={0.4} />
            </mesh>
            <mesh position={[0, 14.2, 0]}>
              <cylinderGeometry args={[1.25, 0.85, 0.8, 20]} />
              {gold}
            </mesh>
            <mesh position={[0, 0.3, 0]}>
              <cylinderGeometry args={[1.1, 1.2, 0.6, 20]} />
              {gold}
            </mesh>
          </group>
        )),
      )}
      {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
        const x = (i % 2 ? 4.5 : -4.5), z = 18 - Math.floor(i / 2) * 11, sw = Math.sin(t * 0.8 + i) * 0.04;
        return (
          <group key={i} position={[x, 16, z]} rotation={[sw, 0, sw * 0.6]}>
            <mesh position={[0, -3, 0]}>
              <cylinderGeometry args={[0.02, 0.02, 6, 4]} />
              <meshStandardMaterial color="#4a3a20" />
            </mesh>
            <mesh position={[0, -6.2, 0]}>
              <sphereGeometry args={[0.45, 16, 12]} />
              <meshStandardMaterial color="#ffd890" emissive="#ffb050" emissiveIntensity={2.2 + Math.sin(t * 9 + i * 2) * 0.25} />
            </mesh>
          </group>
        );
      })}
      <group position={[0, 0, -24]}>
        <mesh position={[0, 0.6, 0]} receiveShadow castShadow>
          <boxGeometry args={[9, 1.2, 6]} />
          <meshStandardMaterial color="#e8e2d6" roughness={0.4} />
        </mesh>
        <mesh position={[0, 0.3, 3.4]} receiveShadow>
          <boxGeometry args={[6, 0.6, 1]} />
          <meshStandardMaterial color="#e8e2d6" roughness={0.4} />
        </mesh>
        <Throne3D y={1.2} />
      </group>
    </group>
  );
};

/** A gold throne with a red cushion and a tall back (seat height 0.55 above y). Faces +z. */
export const Throne3D: React.FC<{ x?: number; y?: number; z?: number; rot?: number }> = ({ x = 0, y = 0, z = 0, rot = 0 }) => (
  <group position={[x, y, z]} rotation={[0, rot, 0]}>
    <mesh position={[0, 0.28, 0]} castShadow>
      <boxGeometry args={[1.5, 0.56, 1.1]} />
      <meshStandardMaterial color="#e2b04a" metalness={0.35} roughness={0.35} />
    </mesh>
    <mesh position={[0, 0.62, 0.05]}>
      <boxGeometry args={[1.3, 0.14, 0.95]} />
      <meshStandardMaterial color="#9a1e1e" roughness={0.8} />
    </mesh>
    <mesh position={[0, 1.5, -0.5]} castShadow>
      <boxGeometry args={[1.5, 1.9, 0.14]} />
      <meshStandardMaterial color="#e2b04a" metalness={0.35} roughness={0.35} />
    </mesh>
    <mesh position={[0, 2.5, -0.5]}>
      <sphereGeometry args={[0.32, 16, 12]} />
      <meshStandardMaterial color="#e8c060" metalness={0.85} roughness={0.25} />
    </mesh>
    {[-1, 1].map((s) => (
      <mesh key={s} position={[s * 0.75, 0.85, 0]}>
        <boxGeometry args={[0.14, 0.5, 1.0]} />
        <meshStandardMaterial color="#e2b04a" metalness={0.35} roughness={0.35} />
      </mesh>
    ))}
  </group>
);

// ------------------------------------------------------------------ war camp
const stripeTex = () =>
  canvasTex(
    256,
    64,
    (c) => {
      for (let i = 0; i < 8; i++) {
        c.fillStyle = i % 2 ? "#b8261e" : "#e4b04a";
        c.fillRect(i * 32, 0, 32, 64);
      }
      c.fillStyle = "#3a1410";
      c.fillRect(0, 56, 256, 8);
    },
    [10, 1],
  );
const rugTex = () =>
  canvasTex(256, 256, (c) => {
    c.fillStyle = "#7a1c18";
    c.fillRect(0, 0, 256, 256);
    c.strokeStyle = "#e0b050";
    c.lineWidth = 10;
    c.strokeRect(14, 14, 228, 228);
    c.strokeStyle = "#1e2a5a";
    c.lineWidth = 6;
    c.strokeRect(34, 34, 188, 188);
    c.fillStyle = "#e0b050";
    for (let i = 0; i < 4; i++) {
      c.beginPath();
      c.arc(128, 128, 70 - i * 16, 0, Math.PI * 2);
      c.fillStyle = i % 2 ? "#e0b050" : "#1e2a5a";
      c.fill();
    }
  });

/** Abraha's red-gold pavilion (r 10 m, door gap facing +z), with rugs, two braziers and his throne at (0, 0, -6.5). */
export const WarTent: React.FC<{ x?: number; z?: number; t: number; inside?: boolean }> = ({ x = 0, z = 0, t, inside = false }) => {
  const { st, rug } = useMemo(() => ({ st: stripeTex(), rug: rugTex() }), []);
  const flap = Math.sin(t * 1.3) * 0.03;
  return (
    <group position={[x, 0, z]}>
      <mesh position={[0, 2.6, 0]} rotation={[0, Math.PI / 2 + 0.45, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[10, 10.2, 5.2, 48, 1, true, 0, Math.PI * 2 - 0.9]} />
        <meshStandardMaterial map={st} roughness={0.9} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, 7.7 + flap, 0]} castShadow receiveShadow>
        <coneGeometry args={[10.8, 5, 48, 1, true]} />
        <meshStandardMaterial color="#a8221c" roughness={0.9} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, 5.3, 0]}>
        <torusGeometry args={[10.6, 0.12, 6, 64]} />
        <meshStandardMaterial color="#e4b04a" metalness={0.5} roughness={0.4} />
      </mesh>
      <mesh position={[0, 5.2, 0]} castShadow>
        <cylinderGeometry args={[0.18, 0.22, 10.4, 10]} />
        <meshStandardMaterial color="#6a4a2a" roughness={0.8} />
      </mesh>
      <mesh position={[0, 10.6, 0]} rotation={[0, t * 0.4, 0]}>
        <planeGeometry args={[1.8, 0.7]} />
        <meshStandardMaterial color="#e4b04a" side={THREE.DoubleSide} />
      </mesh>
      {inside && (
        <>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, -2]} receiveShadow>
            <planeGeometry args={[12, 12]} />
            <meshStandardMaterial map={rug} roughness={0.95} />
          </mesh>
          <Throne3D z={-6.5} />
          {[-1, 1].map((s) => (
            <group key={s} position={[s * 4.2, 0, -4.5]}>
              <mesh position={[0, 0.45, 0]}>
                <cylinderGeometry args={[0.45, 0.25, 0.9, 12]} />
                <meshStandardMaterial color="#8a6a3a" metalness={0.6} roughness={0.4} />
              </mesh>
              <mesh position={[0, 1.05, 0]} scale={[1, 1.2 + Math.sin(t * 11 + s) * 0.15, 1]}>
                <coneGeometry args={[0.32, 0.8, 10]} />
                <meshStandardMaterial color="#ffb040" emissive="#ff7a20" emissiveIntensity={2.5} transparent opacity={0.9} />
              </mesh>
              <pointLight position={[0, 1.4, 0]} color="#ff9a4a" intensity={14 + Math.sin(t * 13 + s * 2) * 3} distance={14} />
            </group>
          ))}
        </>
      )}
    </group>
  );
};

/** White cone tents of the army camp (instanced) around a centre. */
export const ConeTents: React.FC<{ c: V3; n?: number; r?: number }> = ({ c, n = 60, r = 60 }) => {
  const mesh = useMemo(() => {
    const m = new THREE.InstancedMesh(new THREE.ConeGeometry(2.4, 3.2, 10).translate(0, 1.6, 0), new THREE.MeshStandardMaterial({ roughness: 0.95 }), n);
    const o = new THREE.Object3D();
    for (let i = 0; i < n; i++) {
      const a = H(i, 81) * Math.PI * 2, rr = 16 + H(i, 82) * r;
      o.position.set(c[0] + Math.cos(a) * rr, 0, c[2] + Math.sin(a) * rr * 0.7);
      o.scale.setScalar(0.8 + H(i, 83) * 0.5);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
      m.setColorAt(i, C("#efe6d4").lerp(C("#c8b08a"), H(i, 84)));
    }
    m.castShadow = m.receiveShadow = true;
    return m;
  }, [c, n, r]);
  return <primitive object={mesh} />;
};

// ------------------------------------------------------------------ the elephant
const skinTex = () =>
  canvasTex(
    256,
    256,
    (c) => {
      c.fillStyle = "#8c8680";
      c.fillRect(0, 0, 256, 256);
      c.strokeStyle = "rgba(40,34,30,0.35)";
      for (let i = 0; i < 140; i++) {
        const y = H(i, 91) * 256, x = H(i, 92) * 256;
        c.lineWidth = 0.8 + H(i, 93) * 1.4;
        c.beginPath();
        c.moveTo(x - 30, y);
        c.quadraticCurveTo(x, y + (H(i, 94) - 0.5) * 10, x + 30, y + (H(i, 95) - 0.5) * 6);
        c.stroke();
      }
      c.fillStyle = "rgba(210,190,160,0.12)";
      for (let i = 0; i < 400; i++) c.fillRect(H(i, 96) * 256, H(i, 97) * 256, 2, 2);
    },
    [3, 3],
  );

export type ElephantPose = {
  /** Stride phase in radians (the film drives it: hold it still to freeze a foot in the air). */
  walk?: number;
  /** Stride size 0 (standing) .. 1. */
  stride?: number;
  /** 0 standing .. 0.5 front knees on the ground .. 1 fully down (back legs folded too). */
  kneel?: number;
  /** Head turn (radians, + = his left) and nod (+ = down). */
  look?: number;
  nod?: number;
  /** Eye closed 0..1 (blink). */
  blink?: number;
};
const LEG_U = 1.0, LEG_L = 1.0;
/** Mahmood, the war elephant: ~3.6 m at the shoulder at s = 1, faces -z. Bronze head plate, red saddle cloth with a gold
 * border, a chain of bells, ears that flap, a swinging trunk. Every view comes from the 3D camera. */
export const Elephant3D: React.FC<{ x: number; z: number; y?: number; rot?: number; s?: number; t: number; pose?: ElephantPose; armour?: boolean }> = ({
  x,
  z,
  y = 0,
  rot = 0,
  s = 1,
  t,
  pose = {},
  armour = true,
}) => {
  const map = useMemo(skinTex, []);
  const skin = useMemo(() => new THREE.MeshStandardMaterial({ color: "#e6ded6", map, roughness: 0.9 }), [map]);
  const bronze = useMemo(() => new THREE.MeshStandardMaterial({ color: "#b8884a", metalness: 0.35, roughness: 0.4 }), []);
  const gold = useMemo(() => new THREE.MeshStandardMaterial({ color: "#e8b850", metalness: 0.35, roughness: 0.35 }), []);
  const red = useMemo(() => new THREE.MeshStandardMaterial({ color: "#a01e1a", roughness: 0.85, side: THREE.DoubleSide }), []);
  const { walk = 0, stride = 0, kneel = 0, look = 0, nod = 0, blink = 0 } = pose;
  const kf = ss(0, 0.5, kneel), kr = ss(0.5, 1, kneel);
  // legs: [side, front?, phase] (lateral gait LH, LF, RH, RF)
  const legs: [number, boolean, number][] = [
    [-1, false, 0],
    [-1, true, Math.PI / 2],
    [1, false, Math.PI],
    [1, true, (3 * Math.PI) / 2],
  ];
  const legAngles = (front: boolean, ph: number) => {
    const sw = Math.sin(walk + ph) * 0.34 * stride;
    const lift = Math.max(0, Math.sin(walk + ph + 0.7)) * 0.55 * stride;
    if (front) return { u: sw * (1 - kf) + 0.25 * kf, l: -lift * (1 - kf) - 1.87 * kf };
    return { u: sw * (1 - kr) + 0.95 * kr, l: lift * 0.6 * (1 - kr) - 2.4 * kr };
  };
  const height = (u: number, l: number) => LEG_U * Math.cos(u) + LEG_L * Math.max(0, Math.cos(u + l));
  const fa = legAngles(true, Math.PI / 2), ra = legAngles(false, 0);
  const dropF = LEG_U + LEG_L - height(fa.u, fa.l) * (1 - kf) - height(0.25, -1.87) * kf;
  const dropR = LEG_U + LEG_L - height(ra.u, ra.l) * (1 - kr) - height(0.95, -2.4) * kr;
  const bob = Math.abs(Math.sin(walk * 2)) * 0.05 * stride;
  const breathe = Math.sin(t * 1.4) * 0.012;
  const bodyY = LEG_U + LEG_L + 0.95 - (dropF + dropR) / 2 + bob;
  const pitch = -Math.atan2(dropF - dropR, 2.5);
  const ear = 0.3 + Math.sin(t * 2.3) * 0.2 + Math.sin(t * 5.1) * 0.05;
  const trunkSeg = 9;
  const trunk = (i: number): React.ReactNode => {
    if (i >= trunkSeg) return null;
    const r0 = 0.38 - i * 0.027;
    const bend = (i === 0 ? 0.35 : 0.08) + Math.sin(t * 1.5 - i * 0.55) * 0.07 * (i / trunkSeg + 0.3) + (i > 6 ? 0.12 : 0) - kf * 0.03;
    return (
      <group position={[0, i === 0 ? 0 : -0.3, 0]} rotation={[bend, Math.sin(t * 0.9 - i * 0.4) * 0.04, 0]}>
        <mesh position={[0, -0.15, 0]} material={skin} castShadow>
          <cylinderGeometry args={[r0, r0 - 0.027, 0.33, 12]} />
        </mesh>
        {trunk(i + 1)}
      </group>
    );
  };
  return (
    <group position={[x, y, z]} rotation={[0, rot, 0]} scale={s}>
      <group position={[0, bodyY, 0]} rotation={[pitch, 0, 0]}>
        {/* body */}
        <mesh material={skin} scale={[1.25 + breathe, 1.18 + breathe, 2.05]} castShadow receiveShadow>
          <sphereGeometry args={[1, 40, 28]} />
        </mesh>
        <mesh material={skin} position={[0, 0.28, -0.95]} scale={[1.18 + breathe, 1.12, 1.15]} castShadow>
          <sphereGeometry args={[1, 32, 24]} />
        </mesh>
        <mesh material={skin} position={[0, 0.12, 1.05]} scale={[1.16 + breathe, 1.08, 1.05]} castShadow>
          <sphereGeometry args={[1, 32, 24]} />
        </mesh>
        {/* legs */}
        {legs.map(([sd, front, ph], i) => {
          const a = legAngles(front, ph);
          return (
            <group key={i} position={[sd * 0.7, -0.55, front ? -1.15 : 1.2]} rotation={[a.u, 0, 0]}>
              <mesh position={[0, -LEG_U / 2 + 0.3, 0]} material={skin} castShadow>
                <cylinderGeometry args={[0.56, 0.42, LEG_U + 0.7, 16]} />
              </mesh>
              <group position={[0, -LEG_U, 0]} rotation={[a.l, 0, 0]}>
                <mesh position={[0, -LEG_L / 2, 0]} material={skin} castShadow>
                  <cylinderGeometry args={[0.42, 0.47, LEG_L, 16]} />
                </mesh>
                <mesh position={[0, -LEG_L + 0.04, 0]} castShadow>
                  <cylinderGeometry args={[0.49, 0.5, 0.1, 16]} />
                  <meshStandardMaterial color="#6e6862" roughness={1} />
                </mesh>
                {[-0.22, 0, 0.22].map((nx) => (
                  <mesh key={nx} position={[nx, -LEG_L + 0.07, -0.42]} scale={[1, 0.6, 0.5]}>
                    <sphereGeometry args={[0.075, 8, 6]} />
                    <meshStandardMaterial color="#d8ccb4" roughness={0.6} />
                  </mesh>
                ))}
              </group>
            </group>
          );
        })}
        {/* tail */}
        <group position={[0, 0.3, 2.0]} rotation={[0.35, 0, Math.sin(t * 1.9) * 0.25]}>
          <mesh position={[0, -0.6, 0]} material={skin}>
            <cylinderGeometry args={[0.05, 0.03, 1.2, 6]} />
          </mesh>
        </group>
        {/* head */}
        <group position={[0, 0.55, -2.3]} rotation={[0.12 + nod - kf * 0.12, look, 0]}>
          <mesh material={skin} scale={[0.95, 1.1, 1.0]} castShadow>
            <sphereGeometry args={[1, 32, 24]} />
          </mesh>
          <mesh material={skin} position={[0, 0.45, -0.2]} scale={[0.7, 0.55, 0.6]}>
            <sphereGeometry args={[1, 24, 16]} />
          </mesh>
          {[-1, 1].map((sd) => (
            <group key={sd} position={[sd * 0.8, 0.2, 0.05]} rotation={[0, sd * (ear - 0.15), 0]}>
              <mesh material={skin} position={[sd * 0.02, -0.15, 0.78]} rotation={[0, Math.PI / 2, 0]} scale={[1.05, 1.35, 1]} castShadow>
                <circleGeometry args={[0.8, 28]} />
              </mesh>
            </group>
          ))}
          {/* eyes with lids */}
          {[-1, 1].map((sd) => (
            <group key={sd} position={[sd * 0.6, 0.08, -0.78]}>
              {/* on the head's surface (it was buried inside the sphere): darker socket, glossy eye, catch-light, lid */}
              <mesh position={[sd * -0.02, 0, 0.02]} scale={[1, 0.8, 1]}>
                <sphereGeometry args={[0.15, 14, 10]} />
                <meshStandardMaterial color="#5e5049" roughness={1} />
              </mesh>
              <mesh>
                <sphereGeometry args={[0.11, 16, 12]} />
                <meshStandardMaterial color="#24160c" roughness={0.15} />
              </mesh>
              <mesh position={[sd * 0.05, 0.045, -0.06]}>
                <sphereGeometry args={[0.028, 8, 8]} />
                <meshBasicMaterial color="#fff6e0" />
              </mesh>
              <mesh material={skin} position={[0, 0.04 - blink * 0.04, 0]} scale={[1.2, 0.4 + blink * 0.9, 1.2]}>
                <sphereGeometry args={[0.12, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2]} />
              </mesh>
            </group>
          ))}
          {/* tusks */}
          {[-1, 1].map((sd) => (
            <mesh key={sd} position={[sd * 0.32, -0.55, -0.62]} rotation={[-1.1, 0, sd * 0.12]}>
              <coneGeometry args={[0.09, 0.95, 10]} />
              <meshStandardMaterial color="#efe4c8" roughness={0.4} />
            </mesh>
          ))}
          {/* trunk */}
          <group position={[0, -0.4, -0.78]}>{trunk(0)}</group>
          {armour && (
            <>
              <mesh material={bronze} position={[0, 0.35, -0.7]} rotation={[0.35, 0, 0]} castShadow>
                <boxGeometry args={[0.95, 0.85, 0.08]} />
              </mesh>
              <mesh material={gold} position={[0, 0.82, -0.62]}>
                <coneGeometry args={[0.1, 0.36, 8]} />
              </mesh>
              {[0, 1, 2, 3, 4].map((i) => {
                const a = -0.9 + i * 0.45;
                const sw = Math.sin(t * 2.6 + i * 0.9) * 0.18 + Math.sin(walk * 2) * 0.2 * stride;
                return (
                  <group key={i} position={[Math.sin(a) * 0.9, -0.55, Math.cos(a) * 0.5 + 0.35]} rotation={[sw, 0, sw * 0.5]}>
                    <mesh position={[0, -0.12, 0]}>
                      <cylinderGeometry args={[0.01, 0.01, 0.24, 4]} />
                      <meshStandardMaterial color="#5a4a30" />
                    </mesh>
                    <mesh material={gold} position={[0, -0.28, 0]}>
                      <sphereGeometry args={[0.08, 12, 10]} />
                    </mesh>
                  </group>
                );
              })}
            </>
          )}
        </group>
        {armour && (
          <>
            <mesh material={red} position={[0, 0.06, 0.1]} scale={[1.3, 1.24, 1.55]}>
              <sphereGeometry args={[1, 36, 16, 0, Math.PI * 2, 0, 1.05]} />
            </mesh>
            <mesh material={gold} position={[0, 0.06, 0.1]} scale={[1.31, 1.25, 1.56]}>
              <sphereGeometry args={[1, 36, 4, 0, Math.PI * 2, 1.0, 0.07]} />
            </mesh>
            {[-1, 1].map((sd) => (
              <mesh key={sd} material={bronze} position={[sd * 1.22, -0.05, 0.1]} rotation={[0, 0, sd * 0.25]} castShadow>
                <boxGeometry args={[0.06, 0.8, 1.6]} />
              </mesh>
            ))}
          </>
        )}
      </group>
    </group>
  );
};

// ------------------------------------------------------------------ birds and stones
const birdGeo = () => {
  const g = new THREE.BufferGeometry();
  // body + forked tail + two wings in one triangle list (wings hinge at the body line)
  const v = [
    0, 0, -0.14, 0.04, 0, 0.06, -0.04, 0, 0.06, // body
    0.03, 0, 0.06, 0.06, 0, 0.18, 0, 0, 0.08, -0.03, 0, 0.06, -0.06, 0, 0.18, 0, 0, 0.08, // tail
  ];
  g.setAttribute("position", new THREE.Float32BufferAttribute(v, 3));
  g.computeVertexNormals();
  return g;
};
const wingGeo = (side: number) => {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute([0, 0, -0.05, side * 0.26, 0, 0.02, 0, 0, 0.06], 3));
  g.computeVertexNormals();
  return g;
};

/** Thousands of small dark birds turning as one flock round `c`. `arrive` 0..1 brings them in from the sea (-x) side;
 * `dive` 0..1 lowers the flock over the army. Seeded orbits, no per-frame state. */
export const Flock3D: React.FC<{ c: V3; t: number; n?: number; spread?: number; arrive?: number; dive?: number; scale?: number }> = ({ c, t, n = 2500, spread = 60, arrive = 1, dive = 0, scale = 1.6 }) => {
  const meshes = useMemo(() => {
    const mat = new THREE.MeshStandardMaterial({ color: "#1c201e", roughness: 0.7, side: THREE.DoubleSide });
    return [birdGeo(), wingGeo(1), wingGeo(-1)].map((g) => {
      const m = new THREE.InstancedMesh(g, mat, n);
      m.frustumCulled = false;
      return m;
    });
  }, [n]);
  const o = useMemo(() => new THREE.Object3D(), []);
  const w = useMemo(() => new THREE.Object3D(), []);
  for (let i = 0; i < n; i++) {
    const r = spread * (0.25 + 0.75 * Math.sqrt(H(i, 101)));
    const sp = (0.25 + 0.35 * H(i, 102)) * (H(i, 103) > 0.5 ? 1 : -1);
    const th = H(i, 104) * Math.PI * 2 + (t * sp * 12) / Math.max(10, r);
    const yy = (H(i, 105) - 0.5) * spread * 0.32 + Math.sin(t * 0.8 + i) * 1.6 - dive * spread * 0.35 * (0.5 + H(i, 106));
    const ox = Math.cos(th) * r, oz = Math.sin(th) * r * 0.7;
    const k = ss(H(i, 107) * 0.45, H(i, 107) * 0.45 + 0.55, arrive);
    const fx = c[0] - 380 - H(i, 108) * 160, fy = c[1] + 30 + H(i, 109) * 40, fz = c[2] + (H(i, 110) - 0.5) * 260;
    const px = fx + (c[0] + ox - fx) * k, py = fy + (c[1] + yy - fy) * k, pz = fz + (c[2] + oz - fz) * k;
    // heading: tangent of the orbit, blended with the way in
    const hx = -Math.sin(th) * sp * (1 - 0.6 * (1 - k)) + (1 - k) * 1, hz = Math.cos(th) * sp * 0.7 * k;
    o.position.set(px, py, pz);
    o.rotation.set(0, Math.atan2(-hx, -hz), Math.sin(th * 2) * 0.3);
    o.scale.setScalar(scale * (0.8 + H(i, 111) * 0.5) * (k > 0.001 || arrive > 0 ? 1 : 0));
    o.updateMatrix();
    meshes[0].setMatrixAt(i, o.matrix);
    const flap = Math.sin(t * 19 + i * 1.7) * 0.85;
    for (const [mi, sd] of [
      [1, 1],
      [2, -1],
    ] as const) {
      w.position.set(0, 0, 0);
      w.rotation.set(0, 0, sd * flap);
      w.updateMatrix();
      const mm = o.matrix.clone().multiply(w.matrix);
      meshes[mi].setMatrixAt(i, mm);
    }
  }
  for (const m of meshes) m.instanceMatrix.needsUpdate = true;
  return (
    <>
      {meshes.map((m, i) => (
        <primitive key={i} object={m} />
      ))}
    </>
  );
};

/** One hero bird (for macros): dark green-black back, pale belly, forked tail, a pebble in the beak and one in each claw. */
export const Bird3D: React.FC<{ p: V3; t: number; rot?: number; s?: number; pebbles?: boolean }> = ({ p, t, rot = 0, s = 1, pebbles = true }) => {
  const flap = Math.sin(t * 16) * 0.9;
  const dark = <meshStandardMaterial color="#3a4c42" roughness={0.45} metalness={0} />;
  const peb = <meshStandardMaterial color="#9a4a32" roughness={0.8} />;
  return (
    <group position={p} rotation={[0, rot, 0]} scale={s}>
      <mesh scale={[0.6, 0.55, 1.4]} castShadow>
        <sphereGeometry args={[0.1, 16, 12]} />
        {dark}
      </mesh>
      <mesh position={[0, -0.03, -0.02]} scale={[0.5, 0.4, 1.1]}>
        <sphereGeometry args={[0.1, 16, 12]} />
        <meshStandardMaterial color="#d8cbb0" roughness={0.8} />
      </mesh>
      <mesh position={[0, 0.02, -0.15]}>
        <sphereGeometry args={[0.055, 12, 10]} />
        {dark}
      </mesh>
      <mesh position={[0, 0.01, -0.22]} rotation={[-Math.PI / 2, 0, 0]}>
        <coneGeometry args={[0.015, 0.05, 6]} />
        <meshStandardMaterial color="#2a2018" />
      </mesh>
      {[-1, 1].map((sd) => (
        <group key={sd} position={[sd * 0.04, 0.02, -0.02]} rotation={[0, 0, sd * flap]}>
          <mesh position={[sd * 0.17, 0, 0.03]} rotation={[0, sd * 0.35, 0]} scale={[1, 0.08, 0.35]}>
            <sphereGeometry args={[0.18, 12, 8]} />
            {dark}
          </mesh>
        </group>
      ))}
      {[-1, 1].map((sd) => (
        <mesh key={sd} position={[sd * 0.025, 0, 0.2]} rotation={[0.1, sd * 0.25, 0]} scale={[0.25, 0.05, 1]}>
          <sphereGeometry args={[0.1, 8, 6]} />
          {dark}
        </mesh>
      ))}
      {pebbles && (
        <>
          <mesh position={[0, -0.005, -0.255]}>
            <sphereGeometry args={[0.016, 8, 6]} />
            {peb}
          </mesh>
          {[-1, 1].map((sd) => (
            <group key={sd} position={[sd * 0.03, -0.07, 0.02]}>
              <mesh position={[0, 0.02, 0]}>
                <cylinderGeometry args={[0.004, 0.004, 0.04, 4]} />
                <meshStandardMaterial color="#3a2a1a" />
              </mesh>
              <mesh position={[0, -0.01, 0]} scale={[1, 0.8, 1.1]}>
                <sphereGeometry args={[0.02, 8, 6]} />
                {peb}
              </mesh>
            </group>
          ))}
        </>
      )}
    </group>
  );
};

/** Pebbles falling as dark streaks onto an area, each ending in a dust puff. `k` 0..1 = how far the rain has gone. */
export const Pebbles3D: React.FC<{ c: V3; t0: number; t: number; dur: number; n?: number; spread?: number }> = ({ c, t0, t, dur, n = 500, spread = 50 }) => {
  const { streak, puff } = useMemo(() => {
    const st = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.03, 0.05, 1.4, 4), new THREE.MeshBasicMaterial({ color: "#2a1c14", transparent: true, opacity: 0.85 }), n);
    const pf = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 8), new THREE.MeshStandardMaterial({ color: "#d6c09a", transparent: true, opacity: 0.38, depthWrite: false, roughness: 1 }), n);
    st.frustumCulled = pf.frustumCulled = false;
    return { streak: st, puff: pf };
  }, [n]);
  const o = useMemo(() => new THREE.Object3D(), []);
  for (let i = 0; i < n; i++) {
    const at = t0 + H(i, 121) * dur;
    const x = c[0] + (H(i, 122) - 0.5) * spread * 2, z = c[2] + (H(i, 123) - 0.5) * spread * 1.4;
    const fall = (t - at) / 1.1;
    o.rotation.set(0.25, 0, 0.1);
    if (fall > 0 && fall < 1) {
      o.position.set(x + (1 - fall) * 3, c[1] + (1 - fall) * 45, z - (1 - fall) * 8);
      o.scale.setScalar(1);
    } else o.scale.setScalar(0);
    o.updateMatrix();
    streak.setMatrixAt(i, o.matrix);
    const pk = (t - at - 1.1) / 0.9;
    o.rotation.set(0, 0, 0);
    o.position.set(x, c[1] + 0.3, z);
    o.scale.set(pk > 0 && pk < 1 ? 0.3 + pk * 1.4 : 0, pk > 0 && pk < 1 ? (0.3 + pk * 1.4) * 0.6 : 0, pk > 0 && pk < 1 ? 0.3 + pk * 1.4 : 0);
    o.updateMatrix();
    puff.setMatrixAt(i, o.matrix);
  }
  streak.instanceMatrix.needsUpdate = puff.instanceMatrix.needsUpdate = true;
  return (
    <>
      <primitive object={streak} />
      <primitive object={puff} />
    </>
  );
};

// ------------------------------------------------------------------ the far army (instanced)
const soldierGeos = (toon = false) => {
  const body = new THREE.CylinderGeometry(0.2, 0.3, 1.25, 8).translate(0, 0.62, 0);
  // toon: the big round head of the GolSir puppets (ToonKankarTest), so far 3D ranks match the near 2D ones
  const head = new THREE.SphereGeometry(toon ? 0.27 : 0.13, 10, 8).translate(0, toon ? 1.55 : 1.42, 0);
  const helm = new THREE.SphereGeometry(toon ? 0.29 : 0.15, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2).translate(0, toon ? 1.6 : 1.46, 0);
  const spear = new THREE.CylinderGeometry(0.02, 0.02, 2.7, 4).translate(0.3, 1.35, 0);
  const tip = new THREE.ConeGeometry(0.05, 0.25, 4).translate(0.3, 2.8, 0);
  const shield = new THREE.CylinderGeometry(0.34, 0.34, 0.05, 12).rotateZ(Math.PI / 2).translate(-0.3, 0.95, 0);
  return { body, head, helm, spear, tip, shield };
};

/** A block of far soldiers (rows x cols) walking in `face` direction. `march` = metres walked (the film stops it),
 * `panic` 0..1 scatters them back, running. Near soldiers are 2D puppets; these fill the valley behind. */
export const Army3D: React.FC<{ c: V3; face?: number; rows?: number; cols?: number; gap?: number; march: number; panic?: number; t: number; cam?: V3; near?: number; toon?: boolean }> = ({
  c,
  toon = false,
  cam,
  near = 12,
  face = 0,
  rows = 14,
  cols = 26,
  gap = 1.6,
  march,
  panic = 0,
  t,
}) => {
  const n = rows * cols;
  const parts = useMemo(() => {
    const g = soldierGeos(toon);
    const mk = (geo: THREE.BufferGeometry, mat: THREE.Material) => {
      const m = new THREE.InstancedMesh(geo, mat, n);
      m.castShadow = true;
      m.frustumCulled = false;
      return m;
    };
    const body = mk(g.body, new THREE.MeshStandardMaterial({ roughness: 0.9 }));
    for (let i = 0; i < n; i++) body.setColorAt(i, C(["#efe6d4", "#d8c8a8", "#b8442e", "#e8d8b8", "#8a5a3a"][Math.floor(H(i, 131) * 5)]));
    const shield = mk(g.shield, new THREE.MeshStandardMaterial({ roughness: 0.7 }));
    for (let i = 0; i < n; i++) shield.setColorAt(i, C(["#7a3a1e", "#a8783a", "#3a2a1a"][Math.floor(H(i, 132) * 3)]));
    return [
      body,
      (() => {
        const head = mk(g.head, new THREE.MeshStandardMaterial({ color: toon ? "#ffffff" : "#5a3a26", roughness: 0.8 }));
        if (toon) for (let i = 0; i < n; i++) head.setColorAt(i, C(["#f1e2cc", "#d8b088", "#a8744c", "#7c5034"][Math.floor(H(i, 140) * 4)]));
        return head;
      })(),
      mk(g.helm, new THREE.MeshStandardMaterial({ color: "#a8783a", metalness: 0.7, roughness: 0.35 })),
      mk(g.spear, new THREE.MeshStandardMaterial({ color: "#6a4a2a", roughness: 0.8 })),
      mk(g.tip, new THREE.MeshStandardMaterial({ color: "#c8c8c8", metalness: 0.8, roughness: 0.3 })),
      shield,
    ];
  }, [n, toon]);
  const o = useMemo(() => new THREE.Object3D(), []);
  const fx = Math.sin(face), fz = Math.cos(face);
  for (let i = 0; i < n; i++) {
    const r = Math.floor(i / cols), cI = i % cols;
    const lx = (cI - cols / 2) * gap + (H(i, 133) - 0.5) * 0.5, lz = r * gap + (H(i, 134) - 0.5) * 0.5;
    // local lx across, lz behind; face 0 = walking towards -z (Makkah)
    let x = c[0] + fz * lx + fx * lz - fx * march, z = c[2] - fx * lx + fz * lz - fz * march;
    let yaw = face;
    if (panic > 0) {
      const a = face + (H(i, 135) - 0.5) * 2.4;
      const d = panic * (10 + H(i, 136) * 40) * ss(H(i, 137) * 0.4, H(i, 137) * 0.4 + 0.3, panic);
      x += Math.sin(a) * d;
      z += Math.cos(a) * d;
      yaw = a;
    }
    const step = march > 0 || panic > 0 ? Math.abs(Math.sin(t * (panic > 0 ? 9 : 5) + H(i, 138) * 6)) * 0.07 : 0;
    o.position.set(x, c[1] + step, z);
    o.rotation.set(panic > 0 ? 0.25 : 0, yaw, 0);
    // the near ranks are drawn as 2D puppets: hide 3D stand-ins close to the camera
    const hide = cam && Math.hypot(x - cam[0], z - cam[2]) < near;
    o.scale.setScalar(hide ? 1e-4 : 0.95 + H(i, 139) * 0.12);
    o.updateMatrix();
    for (const p of parts) p.setMatrixAt(i, o.matrix);
  }
  for (const p of parts) p.instanceMatrix.needsUpdate = true;
  return (
    <>
      {parts.map((p, i) => (
        <primitive key={i} object={p} />
      ))}
    </>
  );
};

// ------------------------------------------------------------------ after the stones: straw, spears, helmets
export const Chaff3D: React.FC<{ c: V3; t: number; spread?: number; wind?: number }> = ({ c, t, spread = 40, wind = 1 }) => {
  const parts = useMemo(() => {
    const straw = new THREE.InstancedMesh(new THREE.BoxGeometry(0.03, 0.01, 0.35), new THREE.MeshStandardMaterial({ color: "#d8b866", roughness: 1 }), 2600);
    const spear = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.025, 0.025, 2.6, 5).rotateZ(Math.PI / 2), new THREE.MeshStandardMaterial({ color: "#6a4a2a", roughness: 0.8 }), 70);
    const helm = new THREE.InstancedMesh(new THREE.SphereGeometry(0.16, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: "#a8783a", metalness: 0.7, roughness: 0.35 }), 60);
    const shield = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.34, 0.34, 0.05, 12), new THREE.MeshStandardMaterial({ color: "#7a3a1e", roughness: 0.7 }), 40);
    const o = new THREE.Object3D();
    const place = (m: THREE.InstancedMesh, seed: number, tilt: number) => {
      for (let i = 0; i < m.count; i++) {
        o.position.set(c[0] + (H(i, seed) - 0.5) * spread * 2, c[1] + 0.03, c[2] + (H(i, seed + 1) - 0.5) * spread * 1.6);
        o.rotation.set((H(i, seed + 2) - 0.5) * tilt, H(i, seed + 3) * 6.3, (H(i, seed + 4) - 0.5) * tilt);
        o.updateMatrix();
        m.setMatrixAt(i, o.matrix);
      }
      m.castShadow = m.receiveShadow = true;
    };
    place(straw, 141, 0.4);
    place(spear, 147, 0.1);
    place(helm, 153, 1.2);
    place(shield, 159, 0.4);
    straw.frustumCulled = false;
    return { straw, spear, helm, shield };
  }, [c, spread]);
  // a share of the straw drifts in the wind
  const o = useMemo(() => new THREE.Object3D(), []);
  for (let i = 0; i < 500; i++) {
    const ph = (t * (0.6 + H(i, 165)) * wind + H(i, 166) * 20) % 20;
    o.position.set(c[0] + (H(i, 141) - 0.5) * spread * 2 + ph * 2.2, c[1] + 0.05 + Math.abs(Math.sin(ph * 2.2)) * 0.6 * wind, c[2] + (H(i, 142) - 0.5) * spread * 1.6 + Math.sin(ph) * 1.5);
    o.rotation.set(ph * 3, ph * 2, ph);
    o.updateMatrix();
    parts.straw.setMatrixAt(i, o.matrix);
  }
  parts.straw.instanceMatrix.needsUpdate = true;
  return (
    <>
      <primitive object={parts.straw} />
      <primitive object={parts.spear} />
      <primitive object={parts.helm} />
      <primitive object={parts.shield} />
    </>
  );
};

/** Campfires of the army at night: glowing cores (bloom) that flicker, spread over an area. */
export const Campfires3D: React.FC<{ c: V3; t: number; n?: number; spread?: number }> = ({ c, t, n = 300, spread = 120 }) => {
  const mesh = useMemo(() => {
    const m = new THREE.InstancedMesh(new THREE.SphereGeometry(0.5, 8, 6), new THREE.MeshStandardMaterial({ color: "#ffb050", emissive: "#ff8a30", emissiveIntensity: 4 }), n);
    m.frustumCulled = false;
    return m;
  }, [n]);
  const o = useMemo(() => new THREE.Object3D(), []);
  for (let i = 0; i < n; i++) {
    const x = c[0] + (H(i, 171) - 0.5) * spread * 2, z = c[2] + (H(i, 172) - 0.5) * spread * 2.2;
    o.position.set(x, valleyH(x, z) + 0.4, z);
    o.scale.set(1, 1 + Math.sin(t * 9 + i * 1.3) * 0.25 + Math.sin(t * 23 + i) * 0.1, 1);
    o.updateMatrix();
    mesh.setMatrixAt(i, o.matrix);
  }
  mesh.instanceMatrix.needsUpdate = true;
  return <primitive object={mesh} />;
};

/** Dust motes drifting in the light round a point (warm specks, size by distance). */
export const Dust3D: React.FC<{ c: V3; t: number; r?: number; n?: number; color?: string; size?: number }> = ({ c, t, r = 14, n = 260, color = "#f2d6a0", size = 0.035 }) => {
  const pts = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3));
    const p = new THREE.Points(g, new THREE.PointsMaterial({ color, size, transparent: true, opacity: 0.28, depthWrite: false, sizeAttenuation: true }));
    p.frustumCulled = false;
    return p;
  }, [n, color, size]);
  const pos = pts.geometry.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < n; i++) {
    const ph = t * (0.05 + H(i, 181) * 0.12);
    pos.setXYZ(
      i,
      c[0] + (((H(i, 182) + ph) % 1) - 0.5) * r * 2,
      c[1] + H(i, 183) * r * 0.5 + Math.sin(t * 0.7 + i) * 0.2,
      c[2] + (H(i, 184) - 0.5) * r * 2 + Math.cos(t * 0.5 + i) * 0.3,
    );
  }
  pos.needsUpdate = true;
  return <primitive object={pts} />;
};

/** Soft light beams (additive cones) from `from` towards `to`. */
export const Shafts3D: React.FC<{ beams: { from: V3; to: V3; r: number }[]; color?: string; opacity?: number }> = ({ beams, color = "#ffe2a8", opacity = 0.07 }) => (
  <>
    {beams.map((b, i) => {
      const a = new THREE.Vector3(...b.from), d = new THREE.Vector3(...b.to).sub(a);
      const len = d.length();
      const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, -1, 0), d.clone().normalize());
      const mid = a.clone().add(d.multiplyScalar(0.5));
      return (
        <mesh key={i} position={mid.toArray()} quaternion={q.toArray() as [number, number, number, number]}>
          <cylinderGeometry args={[b.r * 0.35, b.r, len, 24, 1, true]} />
          <meshBasicMaterial color={color} transparent opacity={opacity} blending={THREE.AdditiveBlending} depthWrite={false} side={THREE.DoubleSide} fog={false} />
        </mesh>
      );
    })}
  </>
);

/** Rolling dust behind a marching army: soft sand spheres that grow and fade. */
export const DustTrail: React.FC<{ c: V3; t: number; w?: number; n?: number; amount?: number }> = ({ c, t, w = 40, n = 26, amount = 1 }) => (
  <>
    {Array.from({ length: n }, (_, i) => {
      const ph = (t * 0.15 + H(i, 191)) % 1;
      const s = (3 + ph * 9) * (0.7 + H(i, 192) * 0.6);
      return (
        <mesh key={i} position={[c[0] + (H(i, 193) - 0.5) * w * 2, c[1] + s * 0.4, c[2] + ph * 26 + H(i, 194) * 10]}>
          <sphereGeometry args={[s, 12, 10]} />
          <meshStandardMaterial color="#d8c4a0" transparent opacity={(1 - ph) * 0.13 * amount} depthWrite={false} roughness={1} />
        </mesh>
      );
    })}
  </>
);
