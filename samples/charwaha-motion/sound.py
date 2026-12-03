"""Synthesize the wind, footsteps, staff sweep and skyline accent at 48 kHz."""
import math
import random
import struct
import sys
import wave

rate = 48000
rng = random.Random(34)
air = 0.0
rush = 0.0
data = bytearray()
for n in range(round(9.6 * rate)):
    t = n / rate
    noise = rng.uniform(-1, 1)
    air += .025 * (noise - air)
    rush += .32 * (noise - rush)
    sample = air * (.24 + .1 * math.sin(t * 1.8))
    for hit in (.32, .84, 1.35):
        dt = t - hit
        if 0 <= dt < .22:
            sample += math.exp(-dt * 24) * (.24 * math.sin(dt * 350) + .21 * rush)
    sample += rush * .44 * math.exp(-((t - 4.70) / .19) ** 2)
    dt = t - 4.8
    if dt >= 0:
        for freq, amplitude in ((65.4, .19), (196.2, .07), (327, .035)):
            sample += amplitude * math.sin(dt * 2 * math.pi * freq) * math.exp(-dt * 1.65) * min(dt * 80, 1)
    fade = max(0, min(t * 8, (9.6 - t) * 2, 1))
    data.extend(struct.pack('<h', round(32767 * sample * fade)))
with wave.open(sys.argv[1], 'wb') as audio:
    audio.setparams((1, 2, rate, 0, 'NONE', 'not compressed'))
    audio.writeframes(data)
