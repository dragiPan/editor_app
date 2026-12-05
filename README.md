# Routine King Video Editor

Dorada reelsa za Routine King (efekti, naslovi, kruna, materijali, zvuk). Uputstvo za rad: `CLAUDE.md`, stanje i odluke: `MEMORY.md`, specifikacija: `docs/`.

## Instalacija na novom računaru

1. **Node.js 22+** i **ffmpeg** (sa `ffprobe`) u PATH-u (npr. gyan.dev full build).
2. U ovoj fascikli: `npm install`
3. Samo za isecanje predmeta (`lib/cutout.py`, opciono): Python 3 + `pip install numpy pillow opencv-python torch transformers` (CUDA verzija `torch` za grafičku).
4. Provera: `node rkv.mjs` ispisuje pomoć.

## Šta nije u repou

- videi (`ulaz`, izvozi iz DaVincija, `izlaz/`) i keš: prave se ponovo ili se kopiraju ručno
- `assets/broll/` (skinuti snimci, izvori u `assets/izvori.json`; skinuti ponovo sa `node rkv.mjs asset ...`)
- slike i `.dpxproj` pojedinačnih klipova (lični materijal)
