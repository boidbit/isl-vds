// Per-frame camera + set state for blender/anim/ek-alhamdulillah-ki-maafi.py (toon set: 2D puppets at 1080p over
// Blender plates at 240p). The plates are rendered from EXACTLY the camera of EkAlhamdulillahKiMaafi.tsx, so the
// puppets (Puppets3D) land on the set without any re-layout.
//   npx tsx blender/anim/ek-alhamdulillah-ki-maafi.cams.ts <out.json>
// Run by blender-anim.yml (plan job) when this file exists; the JSON goes to every render machine.
import { writeFileSync } from "node:fs";
import { ekAlhamdulillahPlateState, PLATE_FRAMES, THUMB_AT, THUMB_PLATE_SHOT } from "../../src/two-d/films/EkAlhamdulillahKiMaafi";

const out = process.argv[2] ?? "cams.json";
const frames = Array.from({ length: PLATE_FRAMES }, (_, f) => ekAlhamdulillahPlateState(f));
const thumb = ekAlhamdulillahPlateState(THUMB_AT, THUMB_PLATE_SHOT);
writeFileSync(out, JSON.stringify({ frames, thumb }));
console.log(`cams: ${frames.length} frames -> ${out}`);
