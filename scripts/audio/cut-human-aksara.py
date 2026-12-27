"""Replaces ca, ja, nga, ga (and gha), ra and nya in public/audio/aksara with a Balinese speaker.

The synthetic voice from make-aksara-audio.py says these wrongly or unclearly (ja
came out as "ya", ga as "ka", ra as "ba"). Run this after it:

  python cut-human-aksara.py <folder with the .wav files> public/audio/aksara

Source: Lingua Libre recordings by Carma Citrawati on Wikimedia Commons, CC BY-SA 4.0,
File:LL-Q33070 (ban)-Carma citrawati-<word>.wav
(Rasé.wav saved as Rase.wav). Changes: first syllable cut out,
slowed, levelled.
"""
import subprocess
import sys

import numpy as np

RATE = 22050
# clip: word, start and end of its first syllable in seconds, tempo
CUTS = {
    'ca': ('Capung', .235, .41, .8), 'ja': ('jaga', .205, .49, .8),
    'nga': ('ngaba', .225, .505, .65), 'ga': ('gatra', .215, .42, .65), 'gha': ('gatra', .215, .42, .65),
    'ra': ('Rase', .065, .325, .8), 'nya': ('nyag', .155, .47, .8),
}


def ffmpeg(*args, data=None):
    return subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', *args], input=data, capture_output=True, check=True).stdout


for name, (word, start, end, tempo) in CUTS.items():
    raw = ffmpeg('-ss', str(start), '-t', str(end - start), '-i', f'{sys.argv[1]}/{word}.wav',
                 '-af', f'highpass=f=70,atempo={tempo}', '-ar', str(RATE), '-ac', '1', '-f', 'f32le', '-')
    audio = np.frombuffer(raw, np.float32).copy()
    fade = RATE // 16
    audio[:RATE // 200] *= np.linspace(0, 1, RATE // 200)
    audio[-fade:] *= np.linspace(1, 0, fade)
    # As loud as the synthetic clips, which peak at 0.8.
    audio = np.clip(audio * min(.95 / abs(audio).max(), .19 / np.sqrt((audio ** 2).mean())), -1, 1)
    audio = np.concatenate([np.zeros(RATE // 25), audio, np.zeros(RATE // 12)])
    ffmpeg('-f', 'f32le', '-ar', str(RATE), '-ac', '1', '-i', '-', '-b:a', '64k', f'{sys.argv[2]}/{name}.mp3',
           data=audio.astype('<f4').tobytes())
