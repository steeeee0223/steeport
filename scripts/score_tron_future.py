"""Night flight. Twenty-two bars at 80 bpm."""
from array import array
from math import exp, sin, tau, tanh
import sys
import wave

rate = 44100
frames = 66 * rate
mix = [array('f', [0]) * frames for _ in range(2)]


def voice(start, note, length, gain, pan, attack=.01, decay=2):
    offset = round(start * rate)
    hz = 440 * 2 ** ((note - 69) / 12)
    for i in range(min(frames - offset, round(length * rate))):
        t = i / rate
        env = gain * min(1, t / attack, (length - t) * 4) * exp(-t / decay)
        phase = tau * hz * t
        sample = env * (sin(phase) + .24 * sin(phase * 2.004))
        mix[0][offset + i] += sample * (1 - pan)
        mix[1][offset + i] += sample * (1 + pan)


for bar, (bass, chord) in enumerate([
    (22, (53, 57, 60, 62)), (24, (55, 60, 62, 64)),
    (26, (50, 57, 64, 65)), (29, (53, 60, 65, 69)),
    (22, (53, 57, 60, 62)), (26, (50, 57, 62, 64)),
    (22, (53, 57, 62, 65)), (24, (55, 60, 62, 64)),
    (31, (50, 58, 62, 69)), (29, (53, 57, 60, 64)),
    (24, (52, 55, 62, 67)), (26, (53, 57, 60, 64)),
    (22, (53, 58, 62, 65)), (24, (52, 55, 62, 67)),
    (26, (50, 57, 64, 69)), (29, (53, 57, 60, 67)),
    (31, (55, 58, 62, 69)), (22, (53, 57, 62, 65)),
    (24, (55, 60, 62, 64)), (26, (53, 57, 64, 69)),
    (22, (53, 57, 60, 65)), (26, (50, 57, 62, 64)),
]):
    start = bar * 3
    if bar < 6:
        bar += 2  # Preserve the opening pulse.
    voice(start, bass, 3.6, .18, 0, .14, 3)
    for j, note in enumerate(chord):
        voice(start + j * .09, note, 4, .06, j * .36 - .54, .68, 4)
    for j in range(8):
        if 0 < bar < 7 or 11 <= bar < 19:
            voice(start + j * .375, bass + 12, .35, .105 if j % 2 == 0 else .05, 0, .018, .115)
        if j in (0, 3, 6) and bar not in (7, 8, 9, 20, 21):
            voice(start + j * .375, chord[(bar + j) % 4] + 12, 2, .052, .37 * (-1)**j, .012, .48)

# A quieter answering phrase follows the transition to the drawing board.
for j, note in enumerate([69, 74, 77, 76, 72, 67, 64, 69, 72, 74, 81, 79]):
    voice(24 + 1.5 * j, note, 2.9, .074, .22 * (-1)**j, .14, .92)
for j, note in enumerate([74, 69, 65, 64, 62]):
    voice(57 + 1.5 * j, note, 3, .08, .2, .09, 1.2)

for j, note in enumerate([74, 76, 81]):
    voice(12 + .55 * j, note, 2, .065, .25, .016, .38)

out = array('h')
for i in range(frames):
    fade = min(1, (frames - i) / rate / 1.6)
    for ch in range(2):
        if i >= 24806:
            mix[ch][i] += .24 * mix[1 - ch][i - 24806]
        out.append(round(30000 * fade * tanh(mix[ch][i] * 1.7)))

with wave.open(sys.argv[1], 'wb') as stream:
    stream.setparams((2, 2, rate, frames, 'NONE', ''))
    stream.writeframes(out.tobytes())
