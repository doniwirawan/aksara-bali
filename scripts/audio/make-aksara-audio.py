"""Makes public/audio/aksara/*.mp3, the letter sounds on /practice.

  pip install piper-tts ; ffmpeg on PATH
  python make-aksara-audio.py id_ID-news_tts-medium.onnx public/audio/aksara

Voice: Piper id_ID news_tts (rhasspy/piper-voices), CC BY-NC-SA 4.0.
Sounds are given as IPA so nothing depends on spelling rules.
"""
import subprocess
import sys

import numpy as np
from piper import PiperVoice, SynthesisConfig

A = {c: ipa + 'ˈa' for c, ipa in {
    'ha': 'h', 'na': 'n', 'ca': 'tʃ', 'ra': 'r', 'ka': 'k', 'da': 'd', 'ta': 't', 'sa': 's', 'wa': 'w', 'la': 'l',
    'ma': 'm', 'ga': 'ɡ', 'ba': 'b', 'nga': 'ŋ', 'pa': 'p', 'ja': 'dʒ', 'ya': 'j', 'nya': 'ɲ',
    # Modern Balinese reads the aspirated letters like the plain ones.
    'kha': 'k', 'gha': 'ɡ', 'tha': 't', 'dha': 'd', 'pha': 'p', 'bha': 'b',
}.items()}
SOUNDS = {
    **A, 'a': 'ˈa', 'i': 'ˈi', 'u': 'ˈu', 'e': 'ˈe', 'o': 'ˈo', 'ng': 'ˈaŋ', 'h': 'ˈah', 'adeg-adeg': 'ˈadəɡ ˈadəɡ',
    '0': 'nˈol', '1': 'sˈatu', '2': 'dˈua', '3': 'tˈiɡa', '4': 'əmpˈat', '5': 'lˈima', '6': 'ənˈam', '7': 'tˈudʒuh',
    '8': 'dəlˈapan', '9': 'səmbˈilan',
}

voice = PiperVoice.load(sys.argv[1])
rate = voice.config.sample_rate
config = SynthesisConfig(length_scale=1.3, noise_scale=0.3, noise_w_scale=0.3)
for name, ipa in SOUNDS.items():
    audio = np.asarray(voice.phoneme_ids_to_audio(voice.phonemes_to_ids([*ipa, '.']), config), dtype=np.float32).squeeze()
    loud = np.flatnonzero(abs(audio) > abs(audio).max() * 0.02)
    audio = audio[max(0, loud[0] - rate // 50):loud[-1] + rate // 12]
    audio = np.concatenate([audio / abs(audio).max() * 0.8, np.zeros(rate // 20, np.float32)])
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-f', 'f32le', '-ar', str(rate), '-ac', '1', '-i', '-',
                    '-b:a', '48k', f'{sys.argv[2]}/{name}.mp3'], input=audio.astype('<f4').tobytes(), check=True)
