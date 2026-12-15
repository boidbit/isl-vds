#!/usr/bin/env python3
"""Small warm room impulse response for the "natural" voice treatment (scripts/voice.ts, voice.fx = natural).
   python3 scripts/make-room-ir.py public/sfx/room-ir-small.wav 0.32   (seed fixed: same file every time)"""
# a few early reflections + an exponentially decaying, darkening diffuse tail
import sys, numpy as np, wave
sr=24000; rt60=float(sys.argv[2]) if len(sys.argv)>2 else 0.32; n=int(sr*0.5)
rng=np.random.default_rng(7); t=np.arange(n)/sr
ir=np.zeros(n); ir[0]=1.0
for d,g in [(0.0071,0.42),(0.0113,0.33),(0.0167,0.27),(0.0231,0.2),(0.0297,0.16)]: ir[int(d*sr)]+=g*rng.choice([-1,1])
tail=rng.standard_normal(n)*np.exp(-6.91*t/rt60)*0.35; tail[:int(0.012*sr)]=0
# darken the tail over time (one-pole lowpass, cutoff falling)
y=np.zeros(n); a=0.0
for i in range(n):
    c=0.55+0.4*min(1,t[i]/rt60); a=c*a+(1-c)*tail[i]; y[i]=a
ir+=y*2.2; ir/=np.abs(ir).max()
w=wave.open(sys.argv[1],'wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr); w.writeframes((ir*32000).astype('<i2').tobytes()); w.close()
