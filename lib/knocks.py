# Uklanjanje udaraca (kucanje po laptopu, stolu) koje je pokupio mikrofon, bez diranja glasa.
# Hybrid Demucs (torchaudio, HDEMUCS_HIGH_MUSDB_PLUS, CUDA ako postoji) odvoji glas od svega ostalog.
# Udarac = trenutak (10 ms) kad ne-glas deo glasniji od -32 dB i bar 8 dB jaci od glasa, a glas tih (ispod -39,5 dB).
# Samo tu se oduzme ne-glas deo (meki prelazi); ostatak zvuka ostaje original, uzorak po uzorak.
# Namerno se NE dira preko govora: Demucs i eksplozivne suglasnike (T, P, B) stavlja u „bubnjeve“, pa bi
# oduzimanje tamo otupilo govor (provereno na „BMI JE DOBAR“, 15. 12. 2026).
#
# python lib/knocks.py ulaz.f32 izlaz.f32 izvestaj.json [rucni.json]
#   ulaz/izlaz: sirov f32le, stereo, 48 kHz. rucni.json (opciono): [[od, do], ...] umesto automatske detekcije.
import sys, json
import numpy as np
import torch, torchaudio
from torchaudio.pipelines import HDEMUCS_HIGH_MUSDB_PLUS as B

SR = 48000
src, dst, rep = sys.argv[1], sys.argv[2], sys.argv[3]
manual = json.load(open(sys.argv[4], encoding='utf8')) if len(sys.argv) > 4 else None

x = np.fromfile(src, dtype=np.float32).reshape(-1, 2).T.copy()          # (2, n)
n = x.shape[1]
dev = 'cuda' if torch.cuda.is_available() else 'cpu'
model = B.get_model().to(dev).eval()
msr = B.sample_rate
wav = torchaudio.functional.resample(torch.from_numpy(x), SR, msr)
ref = wav.mean(0); mu, sd = ref.mean(), ref.std()
z = ((wav - mu) / sd)[None].to(dev)

# separacija u delovima od 10 s sa 1 s preklapanja (linearno pretapanje)
seg, ov, L = msr * 10, msr, z.shape[-1]
out = torch.zeros(1, len(model.sources), 2, L, device=dev)
wsum = torch.zeros(L, device=dev)
ramp = torch.linspace(0, 1, ov, device=dev)
st = 0
with torch.no_grad():
    while True:
        e = min(st + seg, L)
        ch = z[..., st:e]
        if ch.shape[-1] < seg: ch = torch.nn.functional.pad(ch, (0, seg - ch.shape[-1]))
        y = model(ch)[..., :e - st]
        f = torch.ones(e - st, device=dev)
        if st > 0: f[:ov] = ramp[:min(ov, e - st)]
        if e < L: f[-ov:] = ramp.flip(0)
        out[..., st:e] += y * f; wsum[st:e] += f
        if e == L: break
        st += seg - ov
out = (out / wsum.clamp_min(1e-6)) * sd + mu
src_i = {s: i for i, s in enumerate(model.sources)}
def back(t): return torchaudio.functional.resample(t.cpu(), msr, SR).numpy()[:, :n]
drums = sum(back(out[0, src_i[k]]) for k in ('drums', 'bass', 'other'))   # sve sto nije glas
vocals = back(out[0, src_i['vocals']])
if drums.shape[1] < n:
    pad = n - drums.shape[1]
    drums = np.pad(drums, ((0, 0), (0, pad))); vocals = np.pad(vocals, ((0, 0), (0, pad)))

# detekcija udaraca na prozorima od 10 ms
h = SR // 100
m = n // h
def env(a):
    a = a.mean(0)[:m * h].reshape(m, h)
    return 10 * np.log10((a ** 2).mean(1) + 1e-10)
D, V = env(drums), env(vocals)
events = []
if manual is None:
    on = (D > -32) & (D > V + 8) & (V < -39.5)
    i = 0
    while i < m:
        if on[i]:
            j = i
            while j < m and on[j]: j += 1
            events.append([i / 100, j / 100, float(D[i:j].max()), float(V[i:j].max())])
            i = j
        else: i += 1
    merged = []
    for ev in events:
        if merged and ev[0] - merged[-1][1] < 0.06:
            merged[-1] = [merged[-1][0], ev[1], max(merged[-1][2], ev[2]), max(merged[-1][3], ev[3])]
        else: merged.append(ev)
    events = merged
else:
    for a, b in manual:
        i0, i1 = int(a * 100), max(int(a * 100) + 1, int(b * 100))
        events.append([float(a), float(b), float(D[i0:i1].max()), float(V[i0:i1].max())])

# maska: 20 ms pre, 60 ms posle (rep udarca), prelazi 10 ms
mask = np.zeros(n, np.float32)
R = SR // 100
for a, b, *_ in events:
    i0, i1 = max(0, int((a - 0.02) * SR)), min(n, int((b + 0.06) * SR))
    mask[i0:i1] = 1
k = np.hanning(2 * R + 1).astype(np.float32); k /= k.sum()
mask = np.convolve(mask, k, mode='same').clip(0, 1)
y = x - drums * mask
y.T.astype(np.float32).tofile(dst)
json.dump({'events': [{'from': round(a, 3), 'to': round(b, 3), 'noise_db': round(d, 1), 'voice_db': round(v, 1)} for a, b, d, v in events],
           'device': dev}, open(rep, 'w', encoding='utf8'), indent=1)
print(f'udaraca: {len(events)} ({dev})')
