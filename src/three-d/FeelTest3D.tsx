// Look test for the Al-Fil kit (haathi-jo-ruk-gaya): 4 shots, 30 frames each, 1920x1080.
import React from "react";
import { useCurrentFrame } from "remotion";
import { CameraRig, PostFX, World3D, type Shot } from "./library/World3D";
import { Army3D, Atmosphere, Elephant3D, Flock3D, GoldHall, Kaaba3D, LIGHTS, MakkahTown, MakkahValley, SanaaTowers, WarTent, ConeTents, Dust3D, Bird3D } from "./library/Feel3D";

export const FEEL_TEST_FRAMES = 120;
export const FeelTest3D: React.FC = () => {
  const f = useCurrentFrame();
  const t = f / 30;
  const k = Math.floor(f / 30);
  const shots: Shot[] = [
    { pos: [9, 2.2, 150], at: [0, 2.4, 146], fov: 40 },
    { pos: [-7, 1.6, 139], at: [0, 2.2, 146], fov: 40 },
    { pos: [0, 4, 190], at: [-30, 28, 120], fov: 50 },
    { pos: [0, 6, 40], at: [0, 14, -90], fov: 46 },
  ];
  const L = [LIGHTS.noon, LIGHTS.dawn, LIGHTS.birds, LIGHTS.sunset][k];
  return (
    <World3D w={1920} h={1080}>
      <Atmosphere L={L} dark={k === 2 ? 0.7 : 0} at={k === 3 ? [0, 0, -60] : [0, 0, 145]} />
      <CameraRig shot={shots[k]} />
      {k < 3 ? (
        <>
          <MakkahValley />
          <Kaaba3D />
          <MakkahTown />
          <Elephant3D x={0} z={146} t={t} pose={k === 0 ? { walk: t * 3, stride: 1 } : { kneel: (f % 30) / 29 }} />
          <Army3D c={[0, 0, 158]} rows={10} cols={20} march={k === 0 ? t * 2 : 0} panic={k === 2 ? 0.6 : 0} t={t} />
          {k === 2 && <Flock3D c={[-20, 30, 130]} t={t} spread={50} />}
          {k === 0 && <WarTent x={-25} z={175} t={t} />}
          {k === 0 && <ConeTents c={[-10, 0, 200]} />}
          {k === 1 && <Bird3D p={[0.4, 1.3, 139.6]} t={t} rot={2.4} s={1.6} />}
          <Dust3D c={[0, 1, 146]} t={t} />
        </>
      ) : (
        <>
          <SanaaTowers night={0.3} />
          <GoldHall />
        </>
      )}
      <PostFX focus={k === 1 ? [0.4, 1.3, 139.6] : [0, 2, 146]} range={k === 1 ? 2 : 60} bloom={0.5} saturation={0.2} contrast={0.12} />
    </World3D>
  );
};
