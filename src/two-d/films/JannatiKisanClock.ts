// PLACEHOLDER until voice.yml has run (then scripts/voice-clock.py jannati-kisan JannatiKisan overwrites it).
export const R = {
 "s1-chahat": [0, 330],
 "s2-kheti": [330, 940],
 "s3-dehaati": [940, 1370],
 "s4-sawal": [1370, 1540],
} as const;
export const L: Record<string, number> = {
 "s1-chahat#0": 9, "s1-chahat#1": 140, "s1-chahat#2": 230,
 "s2-kheti#0": 339, "s2-kheti#1": 490, "s2-kheti#2": 600, "s2-kheti#3": 700,
 "s3-dehaati#0": 949, "s3-dehaati#1": 1090, "s3-dehaati#2": 1230,
 "s4-sawal#0": 1379,
};
export const TOTAL = 1540;
