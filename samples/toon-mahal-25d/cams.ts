// Per-frame camera + actor spot for samples/toon-mahal-25d (the Blender plate is rendered from exactly the camera the
// 2.5D puppet is projected with in src/two-d/samples/ToonMahal25D.tsx).
//   npx tsx samples/toon-mahal-25d/cams.ts   -> samples/toon-mahal-25d/cams.json (committed)
import { writeFileSync } from "node:fs";
import { MAHAL25_FRAMES, mahalPlateState } from "../../src/two-d/samples/ToonMahal25D";

const frames = Array.from({ length: MAHAL25_FRAMES }, (_, f) => mahalPlateState(f));
writeFileSync(new URL("./cams.json", import.meta.url), JSON.stringify({ frames }));
console.log(`cams: ${frames.length} frames`);
