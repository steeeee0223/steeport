from array import array
import math
import sys
import wave

from compose_cafe_music import RATE, bass, drums, key

bars = 21
beat = 60 / 96
frames = round(bars * 4 * beat * RATE)
track = array("f", [0]) * frames


def play(sound, when, level):
    start = round(when * beat * RATE)
    for i, sample in enumerate(memoryview(sound)[:frames - start]):
        track[start + i] += level * sample


kick, brush, tick, shaker = drums()
changes = [
    (38, (54, 57, 61, 64), (78, 76, 73, 69)),
    (30, (52, 57, 61, 66), (73, 69, 68, 66)),
    (40, (55, 59, 62, 66), (71, 74, 78, 81)),
    (33, (55, 59, 61, 66), (76, 73, 71, 69)),
]
for bar in range(bars):
    base = 4 * bar
    root, chord, melody = changes[bar % len(changes)]
    for i, note in enumerate(chord):
        play(key(note), base + i * .032, .083)
        if 1 < bar < 19:
            play(key(note, True), base + 2.65 + i * .02, .05)
    play(bass(root, 1.55), base, .16)
    if bar == bars - 1:
        play(key(74), base + .18, .13)
        break
    if bar not in (4, 7, 8, 12, 14, 16, 18):
        for when, note in zip((.58, 1.1, 1.64, 3.05), melody):
            play(key(note, True), base + when, .108)
            play(key(note, True), base + when + .73, .024)
    if bar in (0, 7, 19):
        continue
    play(kick, base, .19)
    play(bass(root + 12, .44), base + 2.58, .117)
    for when in (1.04, 3.03):
        play(brush, base + when, .122)
    for when in (.03, .63, 1.18, 1.65, 2.04, 2.62, 3.15, 3.61):
        play(shaker, base + when, .054 if when % 1 > .5 else .03)

paper_and_ui_hit_beats = (
    20, 21, 22, 23, 29, 32, 35, 38, 42, 44, 46, 48, 49, 50,
    56, 58, 60, 63, 66, 67, 67.5, 68, 72,
)
for hit in paper_and_ui_hit_beats:
    play(tick, hit, .14)
    play(brush, hit + .042, .062)
    play(key(81 if hit % 2 else 78, True)[:4600], hit, .034)

samples = array("h")
for i, value in enumerate(track):
    fade = min(1, (frames - i) / RATE)
    samples.append(round(math.tanh(value * 1.55) * 29000 * fade))
with wave.open(sys.argv[1], "wb") as out:
    out.setparams((1, 2, RATE, frames, "NONE", "not compressed"))
    out.writeframes(samples.tobytes())
