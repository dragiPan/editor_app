# MEMORY · Routine King Video Editor

Dnevnik projekta: stanje, odluke, izmene. Pravila vođenja su u `CLAUDE.md` (dno). Najnovije uvek gore.

## Trenutno stanje

- **Faza:** alat `rkv.mjs` radi od početka do kraja (testirano 06. 11. 2026). Čeka se prvi pravi klip („Atomic Habits“).
- **Komande:** `new`, `captions`, `analyze`, `img`, `plan`, `preview [--only N]`, `render`, `check`, `fx`, `try`, `asset` (book, image, sfx, get, icon, url, list), `sfx-gen`.
- **Presetovi:**
  - slojevi: `title`, `label`, `keyword`, `number`, `list`, `card` (sa `crop`), `beforeafter` (split, slide), `spotlight`, `figure` (lik iz highlighta, 9 scena), `kinetic`, `habitgrid`;
  - tranzicije: `crossfade`, `push`, `slide`, `zoom`, `whip`, `dip`, `crown-wipe`;
  - vreme: `freeze`, `endcard`;
  - osnova: `punch` (uvodni udar zumom, hook);
  - zvuk: `sfx` (generatori i `beep`, `chomp`; `mute: true` utiša govor ispod).
  - TOP lista: `handcut` (isečena šaka, SAM), `foodcard` (`fadeIn`), `juice` (pomorandže u čašu, pa još M−1 čaša pored nje), `crowncensor`, `kcalalarm` (komični alarm: vatra, trake upozorenja, tabela nutritivnih vrednosti, zabrinut smajli); `figure` scena `fight` (lik se nervira i bije predmet koji lebdi); osnova: `shake`, `broll` (video preko celog kadra, titlovi ostaju preko maske razlike sa čistim izvozom).
  - generisani zvuci: i `punch` (mek crtani udarac), `alarm` (komični „ui-uu“).
  - `remove` u `edit.json`: izbacivanje dela klipa (oba izvora u keš, titlovi pomereni).
  - Nije napravljeno: `blur`, podeljen ekran.
- **Brzina** (test 20 s, 11 efekata): plan oko 1 s, nacrt od nule oko 9 s (iz keša oko 7 s), konačni render oko 45 do 60 s. Analiza: oko 3 s na 10 s klipa.
- **Kvalitet** (test): SSIM neprekrivenih delova 0,9997; navy u izlazu #121F3A (odstupanje 2); trajanje i format isti kao ulaz.
- **Alati:** ffmpeg 8.1.2 full, Node 22.17, npm: `@resvg/resvg-js`, `opentype.js`, `onnxruntime-node@1.20.1`. Model: `models/ultraface-rfb-320.onnx`. Python 3.13: torch (CUDA), `transformers` (SAM `facebook/sam-vit-large`, keš u HF), `opencv-python-headless`, Pillow (za `lib/cutout.py`).
- **Klip „TOP 5 NAVODNO ZDRAVIH HRANA“** (`EDITOR APP/TOP 5 NAVODNO ZDRAVIH HRANA/`): v2 (bez muzike, Wellness tuča, komični alarm 1000 kcal, 4 b-rolla sa titlovima, kartica #5 prekriva zalutali frejm, 4 čaše soka), izbačena greška 2:03,1–2:04,1; čeka pregled.
- **Klip „MY OFFER“** (`EDITOR APP/MY OFFER/`): v8 (glatke animacije: zamućenje u pokretu po podfrejmovima), čeka pregled. Prethodni `edit.json`: `izlaz/edit-v2.json`, `izlaz/edit-v3.json`.
- **Klip „MY STORY“** (`EDITOR APP/MY STORY/`, u korenu): oba izvoza (95,2 s, poklapaju se frejm po frejm, SSIM 0,998), `.dpxproj` kompletan (129 kartica, 329 reci, 0 do 95,1 s), 8 slika skenirano. **Prva verzija renderovana** (`izlaz/MY STORY.mp4`, 19 efekata, provera prosla). Ceka se vlasnikov pregled i odgovori na pitanja.
- **Assets:** `assets/knjige/atomic-habits.jpg` (1400×2157, Google Books, englesko izdanje), `assets/zvuk/whoosh-test.mp3` (CC0, Freesound).

## Sledeći koraci

0. „TOP 5 NAVODNO ZDRAVIH HRANA“ v2 čeka pregled vlasnika.
0. „MY OFFER“ v8 čeka pregled vlasnika.
1. „MY STORY“ v3 čeka pregled vlasnika (endcard i srpski omot knjige su otvorena pitanja).
2. Prvi pravi klip: vlasnik šalje izvoz iz DPX Captions + `.dpxproj` („Atomic Habits“).
3. Po potrebi: `blur`, podeljen ekran.
4. Ubrzati konačni render kad ima mnogo slojeva (npr. spajanje slojeva koji se ne preklapaju u jedan tok, ili overlay samo u vremenskom prozoru).
5. Glasnoća: izvozi su oko −25 LUFS; predložiti vlasniku normalizaciju na oko −14 LUFS za Instagram.
6. Ako Google Books ne nađe omot: dodati drugi izvor (npr. Wikipedia infobox).

## Odluke vlasnika

| Datum | Odluka |
|---|---|
| 02. 12. 2026. | TOP 5 v2: bez pozadinske muzike (klip je već ima). Na „Wellness keks neprijatelj broj 1“: pakovanje koje lebdi i lik sa krunom koji se nervira i bije ga, tihi udarci. „Celo pakovanje hiljadu kalorija“: komično, vatrena pozadina, alarm, levo „1000 kcal“, desno nutritivne vrednosti (kcal na 100 g), fusnota sa 210 g, zabrinut smajli. „Ovsene, protein, voće, šta voliš“: b-rollovi jedan za drugim, titlovi ostaju (dozvola za skidanje). Zalutali frejm posle „više zasiti“ prekriti karticom #5. Sok: ne restartovati, zadržati desnu čašu i dodati 3, bez natpisa „16 pomorandži“, duže stanje sa 4 čaše. Svi zvuci tiši od glasa. |
| 02. 12. 2026. | Cenzura psovki: pristup iz TOP 5 (navy kruna preko usta + bip, govor utišan) važi za sve klipove ubuduće. |
| 02. 12. 2026. | TOP 5: izbaciti grešku pred brojem 5 (praznina u titlovima). Uvod: obris šake na „pet“, klip prelazi u statičnu brend pozadinu, šaka ide ulevo, desno „TOP 5 NAVODNO ZDRAVIH HRANA“ reč po reč i „(koje ti zapravo odmažu da smršaš)“; u uvodu i na brojevima čist snimak. Broj namirnice: puna fotografija namirnice + jednostavan upečatljiv tekst. |
| 02. 12. 2026. | Font za udarne natpise: **Inter Black** sa crnim obrubom (izuzetak od brenda samo za takve natpise). |
| 02. 12. 2026. | TOP 5 dodaci: brojač 1000 kcal, 16 pomorandži; „om om om“ = zvuk jedenja kao u igricama + blago drmanje ekrana, tiše od glasa; na psovku mala navy kruna preko usta + klasičan bip. Sve van UI-a TikTok/IG. |
| 20. 11. 2026. | Animacije moraju biti glatke („više frejmova“): uvedeno zamućenje u pokretu po podfrejmovima za svu grafiku. |
| 20. 11. 2026. | Bez dodatnog hook teksta na početku: uz upečene titlove zatrpava ekran i gledalac ne zna gde da čita. Hook = pokret (zum) + zvuk. |
| 20. 11. 2026. | MY OFFER: ostalo je odobreno („sve top“); dodati hook u prve 1–2 s (intro whoosh, dinamičan ulaz), izbor izvora (titlovi/čist) za prvi kadar prepušten agentu. |
| 19. 11. 2026. | MY OFFER v5: jedan zvuk po kinetičkom tekstu (na početku), ne ponavljati; saradnja = fist bump; „Plan se prilagođava TEBI“ sa akcentom na TEBI; grafikon napretka raste sporo i završava se tačno na „napreduješ“ (kruna); CTA nestaje pre „ajde već da krenemo“. |
| 19. 11. 2026. | MY OFFER v4: scene centrirane u panelu; kruna kao ukras na „Moj pristup“; bez zvuka na motivaciji, „Ostaje samo rutina“, „Ti samo prati“ i CTA; pranje zuba = bela šipka + mehurići, završava pre „nadam se“; tegovi realno (šipka ne menja dužinu); propuštene nedelje crveno precrtane umesto krune (+ tih „pogrešno“ zvuk); muzika: ni tmurna (ZHRØ) ni iritantna (Sunny Radiance). Okret 180° i nedelja „od ponedeljka“ su dobri, ne menjati. |
| 19. 11. 2026. | MY OFFER: animacije na višem, profesionalnijem nivou (boje ostaju); bez jeftinih tranzicija između rezova; koristiti čovečuljke (lik iz highlighta) kao animacije; manje ponavljanja iz MY STORY; vedrija muzika (ne tmurna); profesionalniji zvuci kroz ceo klip; završni CTA („Napiši Rutina u DM“) ostaje kakav je. |
| 19. 11. 2026. | LinkedIn u klipu: zamutiti firmu i šta tačno radi (opisi, naslov profila), lokacije; edukacija ostaje vidljiva; nepotrebne skills i ikonice utopiti u pozadinu. Agent sme da menja kopije vlasnikovih slika. |
| 06. 11. 2026. | Bez tranzicije posle „zašto ovo ne bih mogao da primenim u svom treningu“: običan rez. Animacija „Mali koraci“ u ritmu, malo brža, a kruna istaknuta na vrhu na poslednjoj stepenici. Muzika „Horizon“ odobrena. |
| 06. 11. 2026. | Muzika: jednostavnija i za nijansu tiša. Bez podnaslova kad nisu potrebni. Grafikoni treba da budu intuitivni, bez brojeva koje publika ne razume. Gornju 1/4 iznad glave koristiti za grafiku (60 %, grafikon, trofej), a uzastopni elementi na istom mestu treba da se smenjuju. CTA: oznaka iznad glave, glavni tekst ispod lica, providna pozadina. |
| 06. 11. 2026. | Prazna mesta popuniti animacijama u kontekstu govora (grafikoni, merači, ikonice). Pozadinska muzika bez autorskih prava: da. Ne ponavljati iste slike (pre/posle samo na početku). Slika iz teretane ne odgovara priči „6 puta nedeljno“ i izbačena je. Oznaka iznad naslova mora biti jasno odvojena od krune. |
| 06. 11. 2026. | **Bez ukrasnih crtica** u dizajnu i tekstu (zlatne linije, ·, —): izgleda kao AI šablon. Animacije dinamičnije i profesionalnije. Zvučne efekte agent bira sam. Slike treba da prate priču i gestove (npr. na početku MY STORY vlasnik pokazuje obema rukama iznad glave: levo Pre, desno Posle). |
| 06. 11. 2026. | Vlasnik daje dva izvoza: sa titlovima (DPX) i cist DaVinci. Za animacije preko celog 9:16 koristi se cist snimak (titlovi ne idu preko); za efekte samo preko glave ostaje izvoz sa titlovima. Uvek se snima 9:16. |
| 06. 11. 2026. | Slike za klip vlasnik kači u `<klip>/assets/`; naziv fajla opisuje šta je na slici. Treba brza alatka koja sažeto opisuje sliku (format, sadržaj, centriranost). Pravi se i „MY STORY“ tip klipa za fitnes kanal. |
| 06. 11. 2026. | Zvučni efekti: da, kad vlasnik opiše za deo klipa. Agent sme sam da ih skida iz besplatnih biblioteka ili da ih generiše. |
| 06. 11. 2026. | Agent sam skida materijale iz besplatnih biblioteka (npr. omot knjige o kojoj se priča). |
| 06. 11. 2026. | Kadar: talking head u sredini do struka (donje 3/4), gornja 1/4 za materijale; zavesa bordo-siva sa žutim svetlom iza; LED spreda. Treba brza detekcija lica i pokreta. |
| 06. 11. 2026. | DPX Captions je zasebna aplikacija. Ovde stiže samo njen gotov izvoz sa titlovima + `.dpxproj` (samo za čitanje). Ova aplikacija ne pravi titlove. |
| 06. 11. 2026. | `.dpxproj` je glavni izvor reči i vremena, SRT je rezerva. |
| 06. 11. 2026. | Bez watermarka na klipovima. |
| 06. 11. 2026. | DaVinci izvoz je uvek 9 : 16, 1080 × 1920, 30 fps. |
| 06. 11. 2026. | Specifikacija je kontekst, ne strogi ugovor: čvrsti su brend (boje, fontovi, kruna) i kvalitet; ostalo agent radi u hodu. |

## Otvoreno (pitati vlasnika)

- Da li kruna sme da „padne“ na slovo naslova animacijom (privremeno: pojavljuje se već nagnuta).
- Da li svaki klip dobija `endcard` i sa kojom porukom (privremeno: samo kad vlasnik traži; poruka „Tvoj put, tvoj tempo.“).

## Poznata sitna odstupanja i napomene

- `brand/tokens.json`: `_source` kaže v1.6 (glavni fajl je v1.9; boje su iste); `icon.pxPerUnit` 17,5, a glavni fajl kaže 20.
- `lib/brand.mjs`: `CROWN_RULES.objectRot` [0, 10], a glavni fajl kaže 0° iznad predmeta; `setCrown` čita `brand/crowns-candidates/`, koja ne postoji (u videu se ne koristi).
- Google Books API bez ključa ima zajedničku dnevnu kvotu (429). Zato se omoti uzimaju preko ISBN-a iz Open Library, direktno sa `books.google.com/books/content?vid=ISBN…`, a to radi bez ključa.
- Windows skenira svaki nov fajl (~40 ms): zato je svaka PNG sekvenca jedan `.pngs` fajl (`image2pipe`).
- opentype `toPathData()` ume da vrati NaN (nestaju slova); koristi se sopstveni zapis putanje u `lib/motion.mjs`.

## Klipovi

| Datum | Klip | Efekti | Napomena |
|---|---|---|---|
| 02. 12. 2026. | TOP 5 NAVODNO ZDRAVIH HRANA (v2) | kao v1 bez muzike i bez brojača; + figure `fight` (Wellness pakovanje) + punch×4, `kcalalarm` + alarm, broll×4 (ovsene, protein, voće, dodaci; titlovi ostaju), foodcard #5 `fadeIn: 0`, juice 4 čaše do 2:20,6 | SSIM 0,9912, provera prošla, zalutali frejm proveren (prekriven); čeka pregled; u opis i: pakovanje Wellness, Open Food Facts (CC BY-SA 3.0); b-roll Pexels (bez navođenja) |
| 02. 12. 2026. | TOP 5 NAVODNO ZDRAVIH HRANA (v1) | remove (greška 2:03,1–2:04,1), punch, handcut (šaka SAM), foodcard×5, number 1000 kcal, shake + chomp×5, crowncensor + beep (mute), juice 16 pomorandži, muzika keepin the pace (CC0) + zvuci | render 1524 s, SSIM 0,9912, provera prošla; čeka pregled; u opis: autori fotografija (Микола Василечко CC BY-SA 4.0, Yael Weiler Israel CC BY-SA 3.0, Denise Krebs CC BY 2.0, JIP CC BY-SA 4.0) |
| 20. 11. 2026. | MY OFFER (v8) | kao v7 + zamućenje u pokretu po podfrejmovima (6 × 180°) za svu grafiku | provera prošla; čeka pregled |
| 20. 11. 2026. | MY OFFER (v7) | kao v6, bez hook teksta (uvodni zum + whoosh + udarac) | provera prošla; čeka pregled |
| 20. 11. 2026. | MY OFFER (v6) | kao v5 + hook: punch (uvodni zum), „Zašto ne istraješ?“ od prvog frejma, whoosh + udarac | provera prošla; čeka pregled |
| 19. 11. 2026. | MY OFFER (v5) | kao v4 + fist bump, TEBI, sinhron grafikon, bez duplih zvukova, raniji kraj CTA | provera prošla; čeka pregled; muzika CC0 (ništa u opis) |
| 19. 11. 2026. | MY OFFER (v4) | figure×9 (overload, spin, feelings, brush, stairs, walk, lift, coach, phone), kinetic×12, habitgrid×2 (nedelja, 4 meseca sa crvenim precrtavanjem), LinkedIn card×2, CTA title; bez tranzicija; CC0 zvuci; muzika keepin the pace (CC0) | provera prošla (SSIM 0,9933); čeka pregled; u opis: ništa za muziku (CC0) |
| 19. 11. 2026. | MY OFFER (v2) | kao v1, ikonica „Diplomirani informatičar“ zamenjena sa 2 cenzurisane LinkedIn kartice (cutaway) | render 519 s, SSIM 0,9932, provera prošla; čeka pregled; u opis: ZHRØ (CC BY 4.0) |
| 19. 11. 2026. | MY OFFER (v1) | 31 vizuelni (iconrow×3, keyword×7, title×3, icon×7, list×2, number×3, meter, steps, chart×2) + crown-wipe, slide, dip + 46 zvukova; muzika ZHRØ | render 417 s, SSIM 0,9932, provera prošla; čeka pregled i LinkedIn snimak; u opis: ZHRØ (CC BY 4.0) |
| 06. 11. 2026. | MY STORY (v4) | kao v3 + iconrow, chart (compare), odvojena CTA oznaka; muzika Horizon | čeka pregled; u opis: Horizon, Andrewkn (CC BY 4.0) |
| 06. 11. 2026. | MY STORY (v3) | 63 stavke: muzika, image×2, stack, card×2, photo, title×4, keyword×4, list×2, meter, icon×4, chart, number, steps, crown-wipe + zvuci | ceka pregled; u opis: autor muzike (CC BY) |
| 06. 11. 2026. | MY STORY (v2) | 19 vizuelnih + 24 zvuka: image×2, stack, card×3, photo, title×4, keyword×4, number, list, beforeafter (slide), crown-wipe | ceka pregled vlasnika; endcard i srpski omot knjige su pitanja |
| 06. 11. 2026. | MY STORY (v1) | 19: title×4, keyword×4, card×6, number, crown-wipe, list, beforeafter, photo | ceka pregled vlasnika; bez zvuka i endcard-a (pitanje) |

## Dnevnik

### 05. 12. 2026.

- **Projekat na GitHub-u** (`github.com/dragiPan/editor_app`, grana `main`), da može da se prenese na drugi računar. `.gitignore` izbacuje videe, `izlaz/`, keš, `node_modules`, `assets/broll/`, generisane zvukove, slike i `.dpxproj` klipova; `README.md` ima instalaciju (Node, ffmpeg, `npm install`, Python za `cutout.py`).

### 02. 12. 2026.

- **Ispravka: slojevi su kasnili jedan frejm** (i u ranijim renderima, posle uvodnog zuma/drmanja). Posle `concat` osnova je imala vremensku bazu u µs, a `setpts=N/30/TB` odseca decimale, pa je frejm bio „ranije“ od prvog frejma sloja i overlay ga je preskakao. Sada `settb=1/30,setpts=N` posle svakog `concat` i početak slojeva kao tačan razlomak `sf/30/TB` (`lib/graph.mjs`). Zbog toga se kod TOP 5 video zalutali frejm pre kartice #5.
- **TOP 5 v2: novi presetovi i scena.** `presets/kcalalarm.mjs` (komični alarm preko celog kadra; boje vatre i trake upozorenja kao izuzetak od palete, kao narandžasta u `juice`); `presets/broll.mjs` + `lib/graph.mjs` 1e (video preko kadra; titlovi se vraćaju iz izvoza sa titlovima, maska = razlika sa čistim izvozom u zoni titlova, zatvaranje + omekšavanje) + `lib/timeline.mjs` (izvor, trajanje, zona); `figure` scena `fight` (pakovanje iz `src`/`crop`, ljute obrve, para, crveni znak besa, udarci sa zvezdom i mrvicama); `foodcard.fadeIn`; `juice` bez faze „ukupno“ (čaša ostaje, još M−1 pored nje); `sfxgen` `punch` i `alarm`. resvg pada (panic) na `scale(0)` i na grupi potpuno van kadra sa `clipPath`: takve delove ne crtati.
- **`remove` (izbacivanje dela klipa).** Vlasnikova greška u snimku se vidi kao praznina u titlovima (`baseline` u `.dpxproj` čuva izgovorene reči). Oba izvora se jednom seku u keš (`.kes/rez-*.mov`, x264 crf 10, PCM, 12 ms utišavanja), titlovi se pomeraju (`applyRemove`). Fajlovi: `lib/project.mjs`, `lib/captions.mjs`, `rkv.mjs` (`p.loadCaptions()`). Sečenje 2 × 1,2 GB traje ~9 min, samo prvi put.
- **Isečena šaka + `handcut`.** `lib/cutout.py`: SAM vit-large (CUDA) sa okvirom/tačkama; maske se mogu spojiti (šaka + palac preko lica), čišćenje rese pozadine po boji (Lab), obris kao SVG putanja. Preset `handcut`: zamrznut kadar, zlatni obris se iscrta, navy scena se otvori iz šake, šaka ulevo, reči desno.
- **Novi presetovi i zvukovi:** `foodcard`, `juice`, `crowncensor` (prati lice iz analize; `ctx.start/end` u timeline-u), `shake` (osnova, `lib/graph.mjs` 1d), `sfx gen beep|chomp`, `sfx mute: true`. Inter Black u `assets/fonts/` (`kind: 'heavy'`, `stroke` u `textEl`). Popravka: `cropFor` je zaokruživao isečak van slike. Spec v1.13.
- **Klip TOP 5 v1.** Fotografije namirnica sa Wikimedia Commons (`assets/slike/`, izvori u `izvori.json`); muzika keepin the pace (CC0).

### 20. 11. 2026.

- **Zamućenje u pokretu po podfrejmovima (svi klipovi).** Vlasnik: animacije i dalje „laguju“. Na 30 fps je svaki frejm grafike oštar trenutak, pa brzi pokreti preskaču 20–40 px. Sada je svaki izlazni frejm prosek 6 podfrejmova unutar zatvarača od 180° (nacrt: 3). Prosek je u premultipliciranim pikselima, PNG kodira radnik (zlib). Frejmovi bez pokreta se renderuju jednom. Fajlovi: `lib/layers.mjs` (`MB`, `renderSequence`), `lib/render-worker.mjs`. FPS izlaza ostaje 30 (čvrsto pravilo).
- **MY OFFER v7.** Izbačen hook tekst „Zašto ne istraješ?“ (vlasnik: zatrpava ekran, gledalac ne zna gde da čita). Ostaju `punch`, whoosh i udarac.
- **MY OFFER v6: hook u prvoj sekundi.** Nov preset `punch` (kind `punch`, `lib/graph.mjs` korak 1c): kadar krene uvećan 1,18× i za 0,45 s slegne (zoompan na 2× rezoluciji radi glatkoće, zamućenje koje opada umesto `tmix` eha), ispod čist snimak pa se titlovi vrate kad kadar legne (`lib/timeline.mjs`, `fi = 0` za početak klipa). `kinetic instant: true`: tekst vidljiv od frejma 0 i „udari“ 1,12 → 1. Klip: „Zašto ne *istraješ*?“ iznad glave 0–2,6 s, whoosh + mek udarac, muzika ulazi za 0,3 s. Osnova: pregled saveta za hook (prvi kadar sa 3–8 reči jer se reelsi puštaju bez zvuka, nagli pokret kao prekid obrasca). Prethodni `edit.json`: `izlaz/edit-v5.json`.

### 19. 11. 2026.

- **MY OFFER v5.** Izbačeni dupli zvuci (Problem je pristup, Sve ili ništa, Realno ovo mogu: samo prvi). Saradnja: pozdrav pesnicama (IK, pesnice, mek udarac). `kinetic`: dodatni beat posle redova = kad iskaču *istaknute* reči („Plan se prilagođava TEBI“, TEBI na izgovorenu reč). Telefon: tačke ravnomerno od prvog unosa do krune (poslednja sleće na „napreduješ“), tihi klik na svaku. CTA se završava pre „i ajde već da krenemo“ (134,0 s). Prethodni `edit.json`: `izlaz/edit-v4.json`.
- **MY OFFER v4.** Po vlasnikovom pregledu v3:
  - centrirane scene „Već si imao“, „Motivacija“ i pranje zuba (`SCENES.w/center/titleDx` u `presets/figure.mjs`);
  - „Moj pristup“ dobio krunu (`kinetic crown: 'hang'`, oslonjena na gornji levi ugao, pada nalevo);
  - pranje zuba: bela ravna četkica preko usta + pena (`bubbles`), scena se završava pre „nadam se“;
  - tegovi: inverzna kinematika (`armIK` u `lib/figure.mjs`), šipka stalne dužine;
  - kalendar: umesto krune crveno precrtavanje praznih nedelja (`habitgrid strikeRow`, #D9534F, izuzetak od palete na zahtev vlasnika) + tihi „Access Denied“ (suntemple, CC0);
  - izbačeni zvuci: „problem kod motivacije“, „Ostaje samo rutina“, „Ti samo prati“, CTA (riser, riser-hit, shine);
  - muzika „Lofi – keepin the pace“ (noel.wav, CC0) na −21 dB; „Sunny Radiance“ je bila iritantna. Prethodni `edit.json` je u `izlaz/edit-v3.json`.
- **MY OFFER v3 (spec v1.10).** Vlasnik: sve na viši nivo, dinamičnije; druga muzika (ZHRØ previše tmurna); bez tranzicija na rezovima; čovečuljci iz highlighta; animacije „laguju“; manje ponavljanja iz MY STORY; bolji zvuci; CTA na kraju ostaje.
  - **Seckanje:** uzrok je bio `easeOutExpo` (≈40 % puta u 1. frejmu, pa puzanje) i zamrznut kadar u tranzicijama. Sada `easeOutSmooth` (quart, ≥0,55 s) + zamućenje u pravcu kretanja po brzini (`fxIn`, `wordsReveal`); svi presetovi prešli sa expo. Fajlovi: `lib/motion.mjs`, `presets/{icon,iconrow,stack,steps,title}.mjs`.
  - **Lik:** `lib/figure.mjs` (zglobni rig izmeren sa `assets/brend/highlight-02-klijenti.png`, poze, hod, rekviziti) + preset `figure` (9 scena). Novi presetovi `kinetic` i `habitgrid`. `beats` (niz sidara) radi za svaki preset (`lib/timeline.mjs`).
  - Zip sa Drive-a raspakovan u `assets/brend/` (highlighti, krune, logo, WA pozadine; stari DP Fitness logo se ne koristi), zip obrisan.
  - Muzika „Sunny Radiance“ (ViraMiller, CC BY 4.0, 2:18, svetla) na −22 dB. 17 CC0 zvukova sa Freesound-a u `assets/zvuk/sfx-*.mp3`, jačina po izmerenom vrhu.
  - resvg pada (panic) na grupama sa providnošću 0 daleko van kadra i na `scale(0)`: takvi elementi se ne crtaju.
- **MY OFFER v2.** LinkedIn snimci premešteni u `MY OFFER/assets/`; napravljene kopije `linkedin-hero-cenzurisano.png` i `linkedin-iskustvo-cenzurisano.png` (zamućeni firme, opisi, lokacije, naslov profila; logoi sivi; skills, olovke, dugmad i „Present“ uklonjeni). Edukacija ostaje. Dve kartice kao cutaway na 1:51,4 i 1:54,1 umesto ikonice. Skripta: `MY OFFER/izlaz/cenzura-linkedin.py` (Pillow).
- **MY OFFER v1.** Nov klip u korenu (`MY OFFER/`, 2:14,8, oba izvoza + `.dpxproj`, 431 reč). 31 vizuelni efekat + 46 zvukova, 3 tranzicije na prelazima celina (crown-wipe 45,1 s, slide 87,0 s, dip 124,1 s). Muzika „chill background music #4“ (ZHRØ, Freesound, CC BY 4.0) na −15 dB; BY-NC kandidati odbačeni jer klip prodaje uslugu.
- **`chart` režim `progress`:** jedna linija napretka sa tačkama-unosima, bez brojeva (za „crno na belo kako napreduješ“). Fajl: `presets/chart.mjs`.

### 06. 11. 2026.

- **MY STORY v5.**
  - Izbačen crown-wipe na 61,5 s (i njegov whoosh).
  - `steps`: novi parametri `interval`, `first` i `grow` (ravnomeran ritam); poslednja stepenica postaje zlatna kad kruna sleti; kruna veća, sa blagim pulsom 1 → 1,14 → 1.
  - Stepenice počinju na 79,0 s, ritam 0,55 s, kruna na oko 82,4 s; klikovi i ding prate ritam.

- **MY STORY v4 (spec v1.8).**
  - Muzika „Horizon“ (Andrewkn, Freesound, CC BY 4.0) na −11 dB, oko −33 LUFS ispod govora.
  - Zdrave navike su postale `iconrow` (trening, ishrana, san, rutina; 4 → 0).
  - Bicikl i „Jedna metoda“ su bez podnaslova.
  - Grafikon `chart` (compare) iznad glave.
  - 60 % i trofej iznad glave; trofej menja 60 % na „2012“.
  - CTA: `labelY` 420 i tekst na y 1270.
  - `number` dobio `shrink`.

- **MY STORY v3 (spec v1.7).**
  - Novi presetovi `chart`, `meter`, `icon`, `steps` i `music` (sidechain duck); `list` sa praznim kružićima (`icon: empty`); oznaka naslova odmaknuta od krune.
  - Izbačeni: slika iz teretane, drugo pre/posle, ključne reči „1% bolji“ i „Tour de France“ (zamenjeni grafikonom i ikonicom sa trofejem).
  - Dodato: Zdrave navike (prazni kružići), Energija 100 → 6 %, Drugačiji pristup, bicikl, Jedna metoda, grafikon 1% (37,8×), Rezultat?, trofej Tour de France, Sledeći korak, stepenice „Mali koraci“ sa krunom na vrhu.
  - Muzika: „Beautiful Motivate Ambient“ (Soundrider/Dope, Jamendo, CC BY 3.0) na −23 dB sa utišavanjem pod govorom.
  - **Bag:** keš slojeva nije pratio izmene koda presetova, pa su se stari frejmovi ponovo koristili (zato je „Tvoj prvi korak“ i dalje bio ispod krune). Sada je verzija keša heš koda (`lib/layers.mjs`).
  - Render je trajao 507 s (63 efekta, ~25 slojeva), što je sporo i treba optimizovati. SSIM 0,9927. Glasnoća −24,6 LUFS (izvor −24,8).

- **MY STORY v2 (spec v1.6).**
  - Pokret: `fxIn`, `wrapIn` i `wordsReveal` u `lib/motion.mjs` (blur → oštro, slaganje, reči jedna po jedna, traka se otvara od centra). Primenjeno na title, keyword, card, number, list i beforeafter.
  - Izbačena zlatna linija iz keyword-a i razdelnici iz natpisa.
  - Novi presetovi `image` (slika na tačnom mestu, nagib, oznaka) i `stack` (fotografije padaju jedna preko druge).
  - Klip: Pre i Posle iznad ruku (0,6 do 2,85 s, prema gestu); naslov na „rutina“; montaža pio, palačinka, zapušten kao stack; pre/posle na kraju kao otkrivanje (slide).
  - 24 zvučna efekta: okidač, papir, whoosh (CC0, Freesound), pop, klik, riser, ding, impact, shimmer (generisani).
  - Render 92 s, SSIM 0,9925.

- **Dva izvora + MY STORY v1 (spec v1.5).**
  - `clean` u projektu (sam nalazi par `*_captioned` / bez titlova); meki prelaz na cist snimak za efekte preko celog kadra ili zone titlova.
  - Nov preset `photo` (fotografija preko celog ekrana, blag zum); `list` dobila 2 kolone i smanjivanje; `keyword` auto (iznad titlova, a ako dodiruje lice: iznad glave); pregled u 3 kolone za vise od 8 efekata.
  - Popravka: sken jedne slike je brisao kes ostalih.
  - MY STORY: 19 efekata (naslovi sa krunom, kljucne reci, 6 slika kao cutaway, omot knjige, brojac 60 %, crown-wipe na 61,5 s, lista „Merim sve“, pre/posle, puna slika „Tako je nastao Routine King“, CTA preko celog ekrana na cistom snimku). Render 86 s, SSIM 0,9925.

- **Analiza slika i pre/posle (spec v1.4).**
  - `img <klip>`: format, EXIF rotacija, ostrina i svetlo, boje, lica (UltraFace na celoj slici i na gornjem delu za cele figure), glavni deo i pomeraj od centra, MobileNetV2 (okvirno), isecanje 4:5, 1:1 i 9:16 sa glavom u kadru, `_slike.png`.
  - Popravka: lazno lice na stomaku („Before.jpg“) je izbacivalo glavu iz isecanja; glavno lice se sada bira po verovatnoci, obliku (h/w) i polozaju.
  - `card`: `crop` i priprema slike (uspravna, umanjena na prikaz); kartica je siroka koliko i natpis.
  - Nov preset `beforeafter` (split, slide).
  - Upozorenje kad je element jako smanjen zbog lica.
  - Klip se nalazi i van `projekti/` (fascikla u korenu).

- **Alat napravljen (spec v1.3).** `rkv.mjs` + `lib/*` + `presets/*`.
  - Čitanje `.dpxproj`: reči sa vremenom, zona titlova iz `style.TextPosition`.
  - Fazi pogađanje citata: bez dijakritika, srpski brojevi u cifre.
  - Rezovi iz EDL-a ili `scdet`; tranzicije ne menjaju trajanje (zamrznut kadar na rezu).
  - Slojevi kao PNG sekvence preko jednog ffmpeg grafa; grafika se pretvara po BT.709.
  - Lint: zona titlova, lice, sigurna zona, zlatna ≤ 10%, tekst.
  - `_pregled.png` sa vodilicama; `check` (SSIM sa maskom efekata, navy piksel, trajanje).
  - Testirano na sintetičkom klipu sa pravim vremenima reči iz „NAPOR“ `.dpxproj` i na 12 s isečku iz „my story raw.mp4“ (lice nađeno u 100% uzoraka).
- **Analiza kadra.** UltraFace (ONNX) za lice; pokret preko razlike kadrova uz oduzimanje promene svetla na zavesi; `pos: "auto"` (iznad glave, pa ispod lica, pa iznad titlova) + `shrink` u presetima; `allowFace` za namerni cutaway.
- **Assets i zvuk.**
  - `asset book`: Open Library + Google Books po ISBN-u (veliki omoti).
  - `asset image` i `asset sfx`: Openverse, samo slobodne licence.
  - `asset icon`, `asset url`; sve se upisuje u `assets/izvori.json`.
  - `sfx-gen`: 8 generisanih zvukova; `align: "peak"` meri vrh zvuka.
- **Brzina.** Prvi nacrt je trajao 185 s, sada oko 9 s:
  - tekst kao putanje (resvg ne učitava fontove po frejmu);
  - render samo regiona, paralelno na više jezgara;
  - jedan fajl po sekvenci;
  - nacrt ceo u 540p.
- **Struktura projekta.** Materijali iz Drive zip-a premešteni u koren; oba dizajn fajla u `docs/`; `projekti/_sablon`; napravljeni `CLAUDE.md` i ovaj fajl.
- **Specifikacija v1.2.** Izbačen „Put B“ (aplikacija sama upeče titlove), jer je DPX Captions zasebna aplikacija; jedini ulaz je njen izvoz.
- **Specifikacija v1.1.** Posle pregleda v1.0: `.dpxproj` kao izvor; 30 fps fiksno; bez watermarka; tranzicije ne menjaju trajanje; `endcard` dodaje vreme, `freeze` ne; BT.709; web mere × 2,9; `spotlight`; SSIM sa maskom.
