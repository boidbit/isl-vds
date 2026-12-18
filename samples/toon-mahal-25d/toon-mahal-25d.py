# 10 s empty toon mahal plate for the 2.5D sample (owner, 2026-12-18: "10 second ka mahal banao vohi wala aur 2.5 d
# character rakho"): the hall of samples/toon-mahal/toon-mahal.py with no 3D people, filmed with the camera of
# src/two-d/samples/ToonMahal25D.tsx (cams.json next to this file), rendered at 240 px wide by blender-sample.yml
# (name toon-mahal-25d, w 240). The 2D puppet is composed on top in Remotion (composition sample-toon-mahal-25d).
import os
import runpy
import sys

FRAMES = 300
HERE = os.path.dirname(os.path.abspath(__file__))
sys.argv += ["--len", str(FRAMES), "--people", "0", "--cams", os.path.join(HERE, "cams.json")]
if "--frames" not in sys.argv:
    sys.argv += ["--frames", "1-%d" % FRAMES]
runpy.run_path(os.path.join(HERE, "..", "toon-mahal", "toon-mahal.py"), run_name="__main__")
