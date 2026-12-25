"""Gde u snimku pocinje klip koji je vlasnik pustio na laptopu (reakcija): poredjenje spektra zvuka.
python lib/usaglasi.py <snimak> <klip> <od> <do>     od/do = deo snimka (s) u kome se klip cuje
Ispis: trenutak u snimku kad je klip na 0 s i pouzdanost (pogodak je oko 0,5 i vise; pogresan klip oko 0,1).
Zvuk laptopa ume da kasni za slikom (0,4 s, 25. 12. 2026): krajnju meru daje reakcija lica (oko 0,25 s posle reza)."""
import subprocess, sys
import numpy as np

SR, HOP, N = 16000, 80, 1024
snimak, klip, od, do = sys.argv[1], sys.argv[2], float(sys.argv[3]), float(sys.argv[4])

def zvuk(f, *seek):
    r = subprocess.run(["ffmpeg", "-v", "error", *seek, "-i", f, "-vn", "-ac", "1", "-ar", str(SR), "-f", "f32le", "pipe:1"], check=True, capture_output=True)
    return np.frombuffer(r.stdout, np.float32)

def spektar(x):
    i = np.arange(N) + HOP * np.arange((len(x) - N) // HOP)[:, None]
    return np.log(np.abs(np.fft.rfft(x[i] * np.hanning(N), axis=1))[:, 10:300] + 1e-4)

s = spektar(zvuk(snimak, "-ss", str(od), "-t", str(do - od)))
k = spektar(zvuk(klip))
if len(s) >= len(k):
    sys.exit("deo snimka mora biti kraci od klipa; suzi od/do")
s = s - s.mean(0)
ocene = []
for p in range(len(k) - len(s)):
    d = k[p:p + len(s)]; d = d - d.mean(0)
    ocene.append((d * s).sum() / np.sqrt((d * d).sum() * (s * s).sum()))
p = int(np.argmax(ocene))
print(f"klip je na 0 s u {od - p * HOP / SR:.3f} s snimka · pouzdanost {ocene[p]:.2f}")
