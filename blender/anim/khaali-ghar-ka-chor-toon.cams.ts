// Per-frame camera + set state for blender/anim/khaali-ghar-ka-chor-toon.py (owner 2026-12-17: the old film's camera
// and people in a new toon set). The Blender plates are rendered from EXACTLY the three.js camera of KhaaliGharChor.tsx,
// so the old 2D puppets (Puppets3D) land on the new set without any re-layout.
//   npx tsx blender/anim/khaali-ghar-ka-chor-toon.cams.ts <out.json>
// Run by blender-anim.yml (plan job) when this file exists; the JSON goes to every render machine.
import { writeFileSync } from "node:fs";
import { khaaliGharPlateState, PLATE_FRAMES, THUMB_AT, THUMB_PLATE_SHOT } from "../../src/two-d/films/KhaaliGharChor";

const out = process.argv[2] ?? "cams.json";
const frames = Array.from({ length: PLATE_FRAMES }, (_, f) => khaaliGharPlateState(f));
const thumb = khaaliGharPlateState(THUMB_AT, THUMB_PLATE_SHOT);
writeFileSync(out, JSON.stringify({ frames, thumb }));
console.log(`cams: ${frames.length} frames -> ${out}`);
