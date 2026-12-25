"""Prepis sa vremenima reci za klip bez .dpxproj (Whisper, CUDA ako postoji).
python lib/whisper_reci.py <video|zvuk> <izlaz.json> [--model turbo|large-v3] [--od S] [--do S] [--jezik sr]
Vremena su u sekundama ulaza. Prepis UVEK proveriti: izmislja recenice u tisini („Hvala sto pratite kanal“)
i gresi u recima (npr. „Shodno tome“ -> „Svojom tome“). Nejasno mesto pusti ponovo sa large-v3 i uskim --od/--do."""
import argparse, json, subprocess, warnings
import numpy as np

a = argparse.ArgumentParser()
a.add_argument("ulaz"); a.add_argument("izlaz")
a.add_argument("--model", default="turbo"); a.add_argument("--jezik", default="sr")
a.add_argument("--od", type=float, default=0); a.add_argument("--do", dest="kraj", type=float)
o = a.parse_args()
warnings.filterwarnings("ignore")
import torch, whisper

cmd = ["ffmpeg", "-v", "error", "-ss", str(o.od), *(["-t", str(o.kraj - o.od)] if o.kraj else []), "-i", o.ulaz,
       "-vn", "-ac", "1", "-ar", "16000", "-f", "f32le", "pipe:1"]
x = np.frombuffer(subprocess.run(cmd, check=True, capture_output=True).stdout, np.float32).copy()
m = whisper.load_model(o.model, device="cuda" if torch.cuda.is_available() else "cpu")
r = m.transcribe(x, language=o.jezik, word_timestamps=True, condition_on_previous_text=False, verbose=None)
seg = [{"od": round(s["start"] + o.od, 2), "do": round(s["end"] + o.od, 2), "tekst": s["text"].strip(),
        "reci": [[round(float(w["start"]) + o.od, 3), w["word"].strip()] for w in s["words"]]} for s in r["segments"]]
json.dump(seg, open(o.izlaz, "w", encoding="utf8"), ensure_ascii=False, indent=1)
for s in seg:
    print(f'{s["od"]:.2f}-{s["do"]:.2f}  {s["tekst"]}')
