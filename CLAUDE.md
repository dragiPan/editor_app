# Routine King Video Editor · uputstvo za agenta

Ovde Claude radi **doradu reelsa** za Routine King (Dragi Pantović Fitness): ozbiljnije efekte, tranzicije, naslove, krunu, materijale (omoti knjiga, slike) i zvučne efekte. Ulaz je gotov klip sa titlovima. Vlasnik piše na srpskom (latinica, ekavica); odgovaraj tako.

**Na početku svake sesije pročitaj `MEMORY.md`** (trenutno stanje, odluke, šta je urađeno) i `docs/Pristupi.md` (kako se rešavaju situacije koje se ponavljaju). Posle svake izmene upiši je tamo (pravila na dnu).

## Tok rada vlasnika

```
DaVinci (rezovi, zum, sitne izmene) ──► DPX Captions (titlovi) ──► projekti/<klip>/ulaz.mp4 + titlovi.dpxproj ──► OVDE ──► izlaz/<klip>.mp4
```

- **DPX Captions je vlasnikova zasebna aplikacija** (`../dpx-captions/`). Nije deo ovog projekta: ne menjaj je, ne pozivaj je i ne pravi titlove. Odatle stiže samo gotov izvoz (titlovi su već u slici) i `.dpxproj`, koji se samo **čita** kao mapa reči i vremena.
- Format ulaza je uvek 1080 × 1920, 30 fps.
- Greška u snimku (praznina u titlovima) se izbacuje sa `"remove"` u `edit.json` (vidi specifikaciju 5.0a), nikad menjanjem ulaza. Zvuci usta u pauzama (mljackanje, klikovi) se utišavaju sa `"quiet"` (granice iz spektrograma, ne iz titlova: vremena reči u `.dpxproj` umeju da odstupaju).
- **Dva izvora:** `input` = izvoz sa titlovima (`*_captioned.mov`), `clean` = isti DaVinci izvoz bez titlova. Efekti preko celog kadra ili zone titlova automatski koriste `clean` ispod sebe (titlovi se istope); ostali ostaju na izvozu sa titlovima.
- **Kadar:** talking head, vlasnik u sredini do struka (donje 3/4), gornja 1/4 slobodna za materijale; pozadina statična bordo-siva zavesa sa žutim svetlom iza; LED spreda.

## Rad na jednom klipu (štedi tokene)

1. `node rkv.mjs new <klip> <video> <titlovi.dpxproj>` (ako fascikla još ne postoji) → ispisuje prepis.
2. `node rkv.mjs analyze <klip>` → gde je lice (za `pos: "auto"` i lint).
3. Pročitaj `uputstva.md` + `izlaz/_prepis.txt`. Slike koje je vlasnik okačio (`<klip>/assets/`, naziv fajla = šta je na slici): `node rkv.mjs img <klip>` (kratak opis svake; `izlaz/_slike.png` samo ako treba da se vidi). Ako treba još materijala: `asset book|image|sfx ...`, pogledaj `assets/_kandidati.png`, pa `asset get <broj> <ime>`.
4. Napiši `edit.json` (efekti vezani za citate; `node rkv.mjs fx <ime>` za parametre).
5. `node rkv.mjs plan <klip>` → reši sve ✗ (⚠ proceni).
6. `node rkv.mjs preview <klip>` → pogledaj **samo** `izlaz/_pregled.png`; ispravi `edit.json`; za jedan efekat `--only N`.
7. `node rkv.mjs render <klip>` → proveri da je „provera prosla ✓“ (`izlaz/izvestaj.txt`).
8. Upiši klip u `MEMORY.md`.

Novi efekat ili tranzicija ide kao preset u `presets/` (vidi postojeće), ne kao jednokratna ffmpeg komanda. Brza proba: `node rkv.mjs try <efekat.json>`.

## Mapa fascikli

| Putanja | Šta je | Ko menja |
|---|---|---|
| `CLAUDE.md` | ovaj fajl: mapa i pravila | Claude, kad se struktura promeni |
| `MEMORY.md` | dnevnik odluka i izmena | Claude, posle svake izmene |
| `docs/Routine King Video Design.md` | **specifikacija**: tok, kadar, efekti, assets, kvalitet, komande | Claude, uz dogovor sa vlasnikom (verzija + red u dnevniku) |
| `docs/Routine King Design.md` | **glavni brend fajl** v1.9 (boje, fontovi, kruna). Ima prednost nad svim | samo vlasnik |
| `docs/Pristupi.md` | pristupi po situacijama: stalna pravila vlasnika, sirov snimak sa više pokušaja, reakcija na klip, šum, objava, prelazak na drugi računar | Claude, kad vlasnik potvrdi nov pristup |
| `rkv.mjs` | CLI, sve komande | Claude |
| `arhiva/` | `<klip>.json` = podešavanja (`edit.json`) svakog klipa, trajno u repou; upisuju ih `render` i `export`. Vlasnik briše radnu fasciklu klipa posle objave, pa fascikle iz tabele ispod možda više ne postoje | alat |
| `presets/` | biblioteka efekata, jedan fajl po presetu (`index.mjs` ih učitava sam) | Claude |
| `lib/brand.mjs`, `lib/render.mjs` | tokeni, kanonska kruna, SVG → PNG, merenje teksta | Claude, pažljivo |
| `lib/motion.mjs` | pokret (ease, ulaz/izlaz, zamućenje u pokretu), tekst kao putanje, srpski brojevi | Claude |
| `lib/voice.mjs`, `lib/knocks.py` | `audio` u `edit.json`: glas za mreže (EQ, de-esser, kompresija, −14 LUFS) i udarci van govora (Demucs iz torchaudio, CUDA); zvuk u kešu | Claude |
| `lib/whisper_reci.py`, `lib/usaglasi.py` | prepis sa vremenima reči za klip bez `.dpxproj`; gde u snimku počinje klip pušten na laptopu | Claude |
| `lib/quiet.mjs` | `quiet` u `edit.json`: utišavanje pauza govora (mljackanje, klikovi), zvuk u kešu | Claude |
| `lib/fxkit.mjs` | motion dizajn: puls u ritmu muzike, rafal čestica, sjaj preko oblika | Claude |
| `lib/figure.mjs` | animirani lik iz highlighta „Klijenti“ (rig, poze, hod, rekviziti) | Claude |
| `lib/captions.mjs`, `lib/anchors.mjs` | `.dpxproj`/SRT → reči, redovi, zona titlova; pogađanje citata | Claude |
| `lib/analyze.mjs` | lice (UltraFace ONNX) i pokret | Claude |
| `lib/timeline.mjs` | plan: sidra, rezovi, auto raspored, lint | Claude |
| `lib/graph.mjs`, `lib/layers.mjs` | jedan ffmpeg graf; render slojeva (paralelno, jedan fajl po sekvenci) | Claude |
| `lib/export.mjs` | komanda `export`: verzije za Instagram i TikTok iz mastera (zvanična ograničenja u zaglavlju) | Claude |
| `lib/cuts.mjs` | rezovi iz EDL-a ili `scdet` | Claude |
| `lib/sheet.mjs`, `lib/check.mjs` | `_pregled.png`; provera kvaliteta | Claude |
| `lib/assets.mjs`, `lib/sfxgen.mjs` | skidanje asseta; generator zvukova | Claude |
| `lib/cutout.py` | isecanje predmeta iz kadra (Segment Anything, Python + CUDA): maske, spajanje, obris kao putanja (za `handcut`) | Claude |
| `lib/imgscan.mjs` | analiza slika (format, EXIF, lica, glavni deo, boje, isecanje); priprema slike za kadar | Claude |
| `assets/` | skinuti materijali + `izvori.json` (licence, izvori) | Claude preko `asset` |
| `assets/fonts/` | Inter Black (OFL) samo za udarne natpise sa crnim obrubom (odluka vlasnika 2. 12. 2026) | Claude |
| `assets/slike/` | skinute fotografije (namirnice, pakovanja...), izvori u `izvori.json` | Claude |
| `assets/broll/` | skinuti b-roll video snimci (Pexels...), izvori u `izvori.json` | Claude |
| `assets/brend/` | vlasnikovi brend materijali sa Drive-a: IG highlighti (lik „Klijenti“ = `highlight-02-klijenti.png`, izvor geometrije za `lib/figure.mjs`), krune, logo, WA pozadine | vlasnik |
| `brand/`, `logo/` | fontovi, kanonska kruna, tokeni, ikonice, logoi | ne menja se |
| `models/` | `ultraface-rfb-320.onnx` (lica), `mobilenetv2-12.onnx` + `imagenet-synset.txt` (sadržaj slike) | ne menja se |
| `projekti/_sablon/` | šablon klipa | Claude |
| `projekti/_test/`, `_try/`, `_face/` | test klipovi (sintetički; `_face` je 12 s isečak iz „my story raw“ za test lica) | može da se briše |
| `projekti/<klip>/` | jedan klip (ispod) | vidi ispod |
| `MY OFFER/` (u korenu) | klip „My offer“, isto kao MY STORY (originalni nazivi izvoza, `edit.json` pokazuje na njih) | vlasnik |
| `TOP 5 NAVODNO ZDRAVIH HRANA/` (u korenu) | klip „Top 5 navodno zdravih hrana“, isto kao MY OFFER; `edit.json` ima `remove` (izbačena greška) | vlasnik |
| `TRBUSNJACI PARODIJA/` (u korenu) | klip „Trbušnjaci parodija“, isto kao MY OFFER; selfi u korenu klipa, obrađena kopija u `izlaz/selfie/` | vlasnik |
| `TOP 5 UPALA/` (u korenu) | klip „Top 5 najgorih upala“: sirov snimak sa telefona (bez titlova i `.dpxproj`, alat ga sam svede na 1080×1920 / 30 fps u keš); prepis iz Whisper-a u `izlaz/_whisper.json` | vlasnik |
| `UMRECES/` (u korenu) | mem „Ajde, nećeš da umreš“: samo jedan izvoz (bez titlova i `.dpxproj`), `edit.json` pokazuje na njega; slike u `assets/slike/umreces-*` | vlasnik |
| `BMI JE DOBAR/` (u korenu) | klip „BMI je dobar“, isto kao MY OFFER (domaći edit: `audio` + statične slike); snimak „bratića“ gore desno 48,4–64,3 s (x 708–956, y 132–816) | vlasnik |
| `POGRESNA PITANJA/` (u korenu) | klip „Pogrešna pitanja“, isto kao MY OFFER (domaći edit: `audio`, muzika posle uvoda, statične slike, CTA `swipetag`) | vlasnik |
| `TRENING ZA PSIHU/` (u korenu) | domaći skeč „Trening za psihu“: jedan izvoz (bez titlova i `.dpxproj`), `edit.json` pokazuje na njega; rez na drugu perspektivu 15,9 s | vlasnik |
| `KAKO SE ZAGREVATI/` (u korenu) | klip „Kako se zagrevati“ (teretana, low row): `Timeline 1.mov` + zaseban WAV (`audio.src`), bez titlova i `.dpxproj` | vlasnik |
| `NIJE TVOJ POSAO/` (u korenu) | klip „Nije tvoj posao“: sirov snimak sa telefona (bez titlova i `.dpxproj`), `edit.json` ima `remove` i `subs` | vlasnik |
| `DEBLJI SI NEGO STO MISLIS I IMAS MANJE MISICA NEGO STO MISLIS/` (u korenu) | reakcija „Deblji si nego što misliš“: kopije sa Drive-a (`G:/My Drive/CONTENT/`): sirov snimak 9:38, `reakcija-1.mp4`, `reakcija-2.mp4`; `poslednji-pokusaj.mov` = isečen ispravan pokušaj (`input`) | vlasnik |
| `MY STORY/` (u korenu) | klip „My story“ koji je vlasnik napravio u korenu; alat ga nalazi i tu (`node rkv.mjs img "MY STORY"`). Može da se premesti u `projekti/` kad nije otvoren | vlasnik |

Fascikla jednog klipa:

| Fajl | Ko ga pravi | Napomena |
|---|---|---|
| `ulaz.mp4` | vlasnik (izvoz iz DPX Captions) | **nikad se ne menja ni ne briše** |
| `assets/` | vlasnik: slike za taj klip, naziv fajla opisuje sliku | samo čitanje (alat pravi umanjene kopije u `izlaz/.kes/img`) |
| `titlovi.dpxproj` | vlasnik (iz DPX Captions) | samo čitanje |
| `titlovi.srt` | vlasnik, opciono | rezerva ako nema `.dpxproj` |
| `rezovi.edl` | vlasnik, opciono (DaVinci › Export › Timeline › EDL) | tačna mesta rezova za tranzicije |
| `uputstva.md` | vlasnik | šta želi, slobodnim tekstom |
| `edit.json` | **Claude** | jedini fajl u klipu koji Claude menja |
| `izlaz/` | aplikacija | `_prepis.txt`, `_analiza.json`, `_pregled.png`, `_nacrt.mp4`, `<klip>.mp4`, `izvestaj.txt`, `.kes/` (sve može da se obriše i napravi ponovo) |

## Šta gde gledaš

| Treba ti | Gledaj | Ne gledaj |
|---|---|---|
| šta vlasnik želi | `uputstva.md` | |
| šta se govori i kad | `izlaz/_prepis.txt` (`captions`) | sirov `.dpxproj`, video |
| gde je lice / slobodan prostor | `analyze` (kratak tekst) | `_analiza.json` ceo |
| da li su sidra i raspored dobri | `plan` (tabela) | |
| kako izgleda | `izlaz/_pregled.png` (jedna slika; crveno = lice, narandžasto = titlovi) | kadrove jedan po jedan, video |
| koji materijal uzeti | `assets/_kandidati.png` | |
| šta je na vlasnikovim slikama | `img <klip>` (tekst) | svaku sliku posebno |
| da li je kvalitet dobar | poslednje linije `render` / `izlaz/izvestaj.txt` | ffmpeg log (`.kes/ffmpeg-*.log` samo kad pukne) |
| boje, fontovi, kruna | `docs/Routine King Design.md`, `brand/tokens.json` | ne izmišljaj |
| parametri efekta | `node rkv.mjs fx <ime>` | |

## Čvrsta pravila

- Brend iz `docs/Routine King Design.md`: samo paleta, Playfair Display 800 i Inter 400/500 iz `brand/fonts/`, samo kanonska kruna (preko `lib/brand.mjs`). Latinica, ekavica.
- Jedan izvoz za objavu, iz `ulaz.mp4`; rezolucija i fps se ne menjaju; trajanje i zvuk ostaju sinhroni.
- Ništa ne prekriva upečene titlove (zona iz `.dpxproj`) ni lice (osim namernog `allowFace: true`).
- Bez watermarka. **Bez ukrasnih crtica** (zlatne linije, ·, —) u dizajnu i tekstu na ekranu.
- Slike prate priču i gestove vlasnika: pre montaže pogledaj ključne kadrove gde nešto pokazuje (npr. ruke iznad glave), i postavi slike tamo (`image` sa x, y).
- Svaki skinut materijal ima izvor i licencu u `assets/izvori.json`; CC BY autori idu u opis objave.
- Stavke OTVORENO (u `MEMORY.md`) ne odlučuješ sam.
- Sve ostalo u specifikaciji je kontekst: slobodno prilagođavaj klipu, u duhu brenda.

## Pravila za `MEMORY.md`

- Posle svake izmene koda, specifikacije ili strukture: jedan unos u **Dnevnik** (najnovije gore): datum, šta, zašto, koji fajlovi.
- Svaka odluka vlasnika ide u **Odluke vlasnika**, sa datumom.
- Kad se nešto napravi ili promeni stanje (nov preset, nova komanda), osveži **Trenutno stanje**.
- Svaki završen klip: red u tabeli **Klipovi**.
- Kratko: jedna do tri rečenice po unosu. Detalji idu u kod ili specifikaciju, ne ovde.
