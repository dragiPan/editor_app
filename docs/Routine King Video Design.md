# Routine King Video Design.md · video editor za reels

Verzija 1.14 · 2. decembar 2026 (v1.14: `broll` (video preko kadra, titlovi ostaju), `kcalalarm` (komični alarm sa tabelom nutritivnih vrednosti), `figure` scena `fight`, `juice` bez faze „ukupno“, `foodcard.fadeIn`, zvukovi `punch` i `alarm`; v1.13: izbacivanje dela klipa (`remove`, vlasnikova greška u snimku); Inter Black za velike natpise sa crnim obrubom; presetovi `handcut` (isečena šaka, SAM), `foodcard`, `juice`, `crowncensor`, `shake`; zvukovi `beep` i `chomp`; v1.12: zamućenje u pokretu po podfrejmovima: svaki frejm grafike = prosek 6 trenutaka u zatvaraču od 180°; v1.11: v1.11: hook u prvoj sekundi: `punch` (uvodni udar zumom sa čistim snimkom) + `kinetic instant` (tekst na prvom frejmu); v1.10: v1.10: lik „Klijenti“ iz highlighta kao animirani lik (`figure`), `kinetic`, `habitgrid`, mekši pokret bez trzaja (ease-out quart + zamućenje u pravcu kretanja), bez jeftinih tranzicija na rezovima, profesionalni zvuci (CC0, Freesound); v1.8: `iconrow`, grafikon „Sve odjednom“ naspram „1% svaki put“ bez brojeva, odvojena oznaka naslova `labelY`, tiša i jednostavnija muzika; v1.7: animirana grafika: `chart`, `meter`, `icon`, `steps`; pozadinska muzika `music` sa utišavanjem pod govorom; keš prati kod; v1.6: dinamičniji pokret; presetovi `image` i `stack`; bez ukrasnih crtica; zvuk po izboru agenta; v1.5: dva izvora: izvoz sa titlovima + čist DaVinci izvoz; preset `photo`; lista u 2 kolone; v1.4: analiza slika `img`, preset `beforeafter`, `crop` u kartici; v1.3: alat `rkv.mjs` napravljen; kadar talking head i `pos: "auto"` oko lica; assets iz besplatnih biblioteka; zvučni efekti; ranije: ulaz je samo izvoz iz DPX Captions)

Kontekst za LLM agenta koji radi **doradu već isečenih klipova** (reels, 1080 × 1920): napredne efekte i tranzicije koje vlasnik ne stiže ili ne može da uradi u DaVinci-ju. Opisuje: tok rada, brend u videu, biblioteku efekata, čitanje titlova kao mape klipa, čuvanje kvaliteta i rad koji štedi tokene.

> **Pravila za LLM**
> 1. Brend (boje, fontovi, kruna) dolazi iz `Routine King Design.md` (glavni fajl, v1.9). Ovaj fajl ga samo primenjuje na video. Ako se razlikuju, važi glavni fajl.
> 2. **Ovo je kontekst, ne ugovor.** Čvrsta su samo pravila označena sa **[čvrsto]**: brend (boje, fontovi, kanonska kruna, latinica), kvalitet (jedan izvoz, bez promene rezolucije), sinhronizacija zvuka i da ništa ne prekriva titlove i lice. Sve ostalo (veličine, trajanja, rasporedi, novi efekti) agent slobodno tumači u duhu brenda i prilagođava klipu.
> 3. Stavke **OTVORENO** ne odlučuješ sam: pitaj vlasnika ili primeni navedeno privremeno pravilo i napomeni to.
> 4. Vlasnik piše na srpskom (latinica, ekavica); odgovaraj tako. Sav tekst u videu: latinica, nikad ćirilica **[čvrsto]**.

---

## 1. Tok rada

```
Snimak ──► DaVinci Resolve ──► klip.mov ──► DPX Captions ──► klip-titlovi.mp4 + klip.dpxproj ──► OVA APLIKACIJA ──► objava.mp4 ──► Instagram
           rezovi, zum in/out,               titlovi (Whisper,      (titlovi UPEČENI u sliku)          ozbiljniji efekti,
           panovi, sitne izmene              ručno ispravljeni)                                         tranzicije, naslovi, kruna
                                                                             └── uputstva.md (vlasnik, slobodnim tekstom)
```

- **DaVinci radi:** rezove, zum in/out, panove, sitne izmene. Izvoz uvek **1080 × 1920, 30 fps** (9 : 16).
- **DPX Captions** je vlasnikova **zasebna aplikacija** i nije deo ovog projekta. Vlasnik u nju ubaci DaVinci izvoz i dobije klip sa upečenim titlovima. Taj klip je **jedini ulaz** ove aplikacije. Projekat `.dpxproj` (ispravljene reči sa vremenom svake reči i položaj titla) stiže uz klip samo kao **mapa za čitanje**. Ova aplikacija nikad ne pravi, ne menja ni ne upeče titlove.
- **Aplikacija radi:** ono što vlasnik ne može posle izvoza: napredne tranzicije, animirane naslove, oznake, brojeve, isticanje ključnih reči, liste, kartice, krunu, završnu karticu. Ne ponavlja rezove ni zum iz DaVinci-ja.
- **Vlasnik daje:** klip, `.dpxproj` i uputstva tipa „kad kažem *tvoj put, tvoj tempo* ubaci naslov i krunu“, „između dela o ishrani i treningu tranzicija“.
- **Claude radi:** pretvara uputstva u mali JSON (`edit.json`), pokreće komandu, gleda jednu sliku pregleda. Ne piše ffmpeg komande ni SVG ručno za svaki klip.

**Dva izvora (od v1.5):** vlasnik daje i izvoz **sa** titlovima (DPX Captions, `*_captioned.mov`, glavni ulaz) i **čist** DaVinci izvoz (isti klip bez titlova, polje `clean` u `edit.json`). Vremenski se poklapaju frejm po frejm (proverava se). Efekat koji pokriva ceo kadar ili zonu titlova (`photo`, `title` sa `bg: full`, `spotlight`, ili `clean: true`) za svoje trajanje dobija čist snimak ispod sebe. Titlovi se istope dok efekat ulazi i vrate dok izlazi (do kraja klipa ostaju skriveni). Efekti samo preko glave ili tela ostaju na izvozu sa titlovima.

Posledica: titlovi su već u slici, pa su efekti **iznad** njih. Zato je zona titlova zabranjena za grafiku (3.1), a tranzicije pomeraju ili pretapaju i titlove kao deo slike.

### 1.1 Struktura fascikli

Celu mapu (šta se gde nalazi i ko šta sme da menja) drži `CLAUDE.md` u korenu projekta. Ukratko:

```
EDITOR APP/
  CLAUDE.md           ulazna tačka za agenta: mapa fascikli i pravila rada
  MEMORY.md           dnevnik: odluke, izmene, šta je napravljeno
  docs/               oba dizajn fajla (ovaj i glavni)
  brand/  logo/       fontovi, kanonska kruna, tokeni, logo (ne menjaju se)
  lib/                brand.mjs, render.mjs (jezgro grafike)
  presets/            biblioteka efekata, jedan fajl po presetu (raste u hodu)
  assets/             skinuti materijali (knjige/, slike/, zvuk/, ikonice/) + izvori.json (licence)
  models/             mali modeli (UltraFace za lice)
  rkv.mjs             CLI (sekcija 6.2)
  projekti/
    _sablon/          prazan šablon klipa
    <ime-klipa>/      jedan klip (ispod)
```

Fascikla jednog klipa:

```
projekti/<ime-klipa>/
  ulaz.mp4            izvoz iz DPX Captions, sa titlovima (nikad se ne menja ni ne briše)
  titlovi.dpxproj     projekat iz DPX Captions (glavni izvor reči i vremena)
  titlovi.srt         rezerva, ako nema .dpxproj
  rezovi.edl          opciono: EDL iz DaVinci-ja (tačna lista rezova)
  uputstva.md         šta vlasnik želi, slobodnim tekstom
  edit.json           Claude pravi iz uputstava (jedini fajl u klipu koji Claude menja)
  izlaz/              sve što aplikacija napravi; može da se obriše i napravi ponovo
    <ime-klipa>.mp4   gotovo za objavu
    _pregled.png      JEDNA slika: kadrovi svakog efekta + vremenska linija
    _nacrt.mp4        brzi nacrt u 540p za vlasnika (nije za objavu)
    _prepis.txt       sažeti prepis (2.3)
    izvestaj.txt      plan efekata, pouzdanost sidara, provera kvaliteta
    .kes/             keš renderovanih grafika
```

- Fajlovi se biraju po imenu ili po polju u `edit.json` (`"input"`, `"captions"`), nikad po datumu: preuzimanje sa Drive-a i raspakivanje menjaju datume.
- Kod biblioteke (`presets/`, `lib/`) je poseban posao: Claude ga menja kad dodaje nov efekat (6.1) i to upisuje u `MEMORY.md`.

---

## 2. Titlovi kao mapa klipa

### 2.1 Izvor: `.dpxproj` (glavni)

JSON iz DPX Captions. Za aplikaciju su bitna ova polja:

| Polje | Sadržaj |
|---|---|
| `cards[]` | titlovi kako su upečeni: `start`, `end` (s) i `lines[][]` reči |
| reč | `{ "text", "start", "end", "probability" }`, vreme **svake reči**, posle ručnih ispravki |
| `style.TextPosition` | `[x, y, 0]`: centar titla; x = udeo širine, **y = udeo visine od dna** (centar u px: `(1 − y) · 1920`) |
| `style.TextSize` | visina slova kao udeo visine kadra |
| `formatting` | broj redova i znakova po redu (za visinu zone) |
| `baseline` | reči pre ispravki (ne koristi se za sidra) |

Ostala polja (`video_path`, `learned`, `playhead`) se ignorišu. Vremena u `.dpxproj` važe i za izvoz iz DPX Captions, jer DPX ne menja trajanje klipa (ulaz je već 9 : 16, pa nema ni dopune ivica). `plan` ipak proverava da se trajanje ulaza i kraj poslednjeg titla slažu.

Pošto su reči u `.dpxproj` iste kao upečeni titlovi i imaju svoja vremena, sidra su tačna bez procene unutar reda. **Zona titlova** se računa iz `TextPosition`, `TextSize` i broja redova (plus razmak oko 0,5 visine slova), a ne pretpostavlja se.

### 2.2 Rezerva: SRT

Ako nema `.dpxproj`, koristi se SRT (Whisper). Vreme reči se tada procenjuje srazmerno broju slova u redu (± 0,3 s), a efekti koji moraju „pasti na reč“ mogu da traže najbližu pauzu u zvuku (`silencedetect`, ± 0,3 s). Ovo ne radi pouzdano kad ispod govora ima muzike. Zona titlova je tada privremeno y 1180 do 1500.

### 2.3 Sažeti prepis (za Claude, štedi tokene)

`captions <ime>` pretvara izvor u kratak indeksiran tekst:

```
[01] 00:00.0-00:02.4 Većina ljudi odustane posle dve nedelje.
[02] 00:02.4-00:05.1 Ne zato što su lenji, nego zato što nemaju rutinu.
[03] 00:05.1-00:07.9 Tvoj put, tvoj tempo.
zona titlova: y 1290-1470
```

Claude čita samo ovo (nikad sirov `.dpxproj`/SRT, nikad video).

### 2.4 Sidra: efekat se vezuje za reči, ne za sekunde

```json
{ "at": { "quote": "tvoj put tvoj tempo", "edge": "start", "offset": -0.1 } }
```

| Polje | Značenje |
|---|---|
| `quote` | reči iz govora (kako ih vlasnik navede; ne mora doslovno) |
| `edge` | `start` / `end` / `middle` citata (podrazumevano `start`) |
| `offset` | pomeraj u sekundama (podrazumevano 0) |
| `n` | koja pojava, ako se fraza ponavlja (podrazumevano 1) |
| `cue` | rezerva: broj reda iz sažetog prepisa (`"cue": 3`) |
| `t` | rezerva: tačno vreme (`"t": 5.1`) kad vlasnik kaže sekundu |
| `until` | kraj efekta, isto kao `at` (ili `dur` u sekundama) |

### 2.5 Pogađanje citata

1. **Normalizacija:** mala slova, bez interpunkcije i dijakritika (č→c, đ→dj), jedan razmak. Brojevi: osnovno pretvaranje srpskih brojeva u cifre (0 do 9.999, rodovi jedan/jedna, dva/dve, „zarez“). Za sve složenije vlasnik ili Claude piše broj ciframa ili koristi `cue`.
2. **Fazi poređenje po rečima** (klizni prozor preko celog prepisa; citat može da pređe granicu dva titla).
3. **Pouzdanost:** ≥ 0,85 primeni tiho; 0,65 do 0,85 primeni i upiši upozorenje; < 0,65 ne primenjuj, nego ispiši 3 najbliža kandidata sa brojem reda.
4. **Više pogodaka iste jačine:** ne pogađaj; traži `n` ili `cue`.
5. **Granice:** efekat ne počinje pre 0 i ne završava posle kraja; tranzicija ne seče usred reči ako postoji pauza u blizini.

### 2.6 Izveštaj plana

`plan <ime>` ispisuje tabelu bez renderovanja (pokreće se pre svakog rendera):

```
#  efekat        od      do      citat                    pogodak   pouzd.
1  title         00:05.0 00:07.9 "tvoj put tvoj tempo"     [03]      0,97
2  trans:crown   00:14.6 00:15.1 "a sada trening"          [07-08]   0,78 ⚠  rez: EDL 00:14.83
3  number        00:21.2 00:24.0 "84,6 kg"                 —         0,52 ✗ kandidati: [11] [12] [15]
```

---

## 3. Brend u videu

### 3.1 Format i zone

| | Vrednost |
|---|---|
| Platno | 1080 × 1920 px, 9 : 16, **30 fps** (ulaz uvek takav; inače `plan` javlja grešku) |
| Zona naslova (prikaz na mreži profila) | centralnih 1080 × 1440 (y 240 do 1680) |
| Sigurna zona za tekst | x 72 do 948, y 220 do 1500 (gore IG zaglavlje, dole opis i dugmad, desno ikonice srca/komentara) |
| Zona titlova | iz `.dpxproj` (2.1). U nju se ne stavlja ništa **[čvrsto]**. |

Lint upozorava ako bilo koji element efekta zalazi u zonu titlova ili izlazi iz sigurne zone. Sigurna zona nije simetrična (desno su IG ikonice), pa centrirani elementi idu najviše 816 px širine (x 132 do 948).

### 3.1a Kadar vlasnika

- **Talking head:** vlasnik stoji u sredini, vidi se do struka, zauzima donje 3/4 kadra. **Gornja 1/4 je slobodna za materijale** (zbog IG zaglavlja u praksi y oko 220 do vrha glave).
- **Pozadina:** statična zavesa, bordo-siva, iza nje žuto svetlo. Spreda LED svetlo na vlasnika.
- Posledice za dizajn: zlatna i gold-light uvek na navy sloju (žuto svetlo iza zavese im krade kontrast); `spotlight` i navy trake rade dobro preko bordo-sive; nema korekcije boja slike.
- **`analyze`** (UltraFace, mali ONNX model, CPU, oko 3 s za 10 s klipa) nalazi lice kroz klip. Pokret se meri razlikom kadrova, uz oduzimanje promene svetla na zavesi. Rezultat koriste `pos: "auto"` i lint (**ništa ne prekriva lice [čvrsto]**, osim uz `allowFace: true` za namerni „cutaway“).
- `pos: "auto"` redom pokušava: iznad glave, ispod lica (grudi), iznad titlova. Ako ne staje, element se smanjuje (`shrink` u presetu). Bez analize se pretpostavlja lice oko x 390 do 690, y 500 do 880.

### 3.2 Mere: web → video

Mere iz glavnog fajla (radius, linije, razmaci) su u web pikselima telefona (oko 375 px širine). Platno od 1080 px je oko **2,9 ×** šire, pa se za video množe sa oko 2,9 i zaokružuju:

| Mera iz glavnog fajla | U videu |
|---|---|
| radius 12 px (kartice, fotografije) | 32 px |
| radius 8 px (pilulice, dugmad) | 24 px |
| zlatna linija 2 × 28 px | 6 × 80 px |
| razmaci `--rk-space-4..7` (16 do 48) | 48 do 140 px |

Tanke obojene linije ispod 4 px se razmazuju zbog kompresije boje (4:2:0); drži ih na najmanje 4 px.

### 3.3 Boje **[čvrsto]**

Samo paleta iz glavnog fajla (4.1). Za video najčešće:

| Token | Hex | U videu |
|---|---|---|
| `navy` | `#13213B` | podloga za tekst preko slike (neprozirnost 70%, tj. `opacity 0.7`), kartice, „dip“ tranzicija, završna kartica |
| `navy-light` | `#24396A` | sekundarne kartice na navy |
| `gold` | `#DEAE45` | kruna, isticanje reči, tanke linije; **najviše 10% kadra** |
| `gold-light` | `#E4CF9F` | podnaslov/oznaka na navy |
| `cream` | `#F6F1E7` | naslov na navy, svetle kartice |
| `white` | `#FFFFFF` | kartica za snimak ekrana |

- **Tekst nikad direktno na slici**: uvek na navy sloju neprozirnosti 70% (traka, kartica ili pun kadar bez titlova).
- Zlatna nikad kao tekst na krem/beloj. Zlatna nikad velika površina („zlatni blic“ preko ekrana je zabranjen).
- Bez gradijenata, senki, sjaja, neona, light leaks, zrna, tekstura.
- Boje slike iz DaVinci-ja se ne diraju (nema LUT-a, filtera, korekcije).
- **Konverzija:** grafika (RGB) se u video pretvara po **BT.709, tv range**, isto kao što je označen izlaz (ffmpeg inače koristi BT.601 i boje brenda se pomere). `check` meri navy piksel iz izlaza: mora biti ≈ `#13213B` (± 3 po kanalu).

### 3.4 Tipografija u videu **[čvrsto: fontovi i težine]**

Fontovi: `brand/fonts/PlayfairDisplay-ExtraBold.ttf` (800), `Inter-Regular.ttf` (400), `Inter-Medium.ttf` (500). Samo te težine, učitavaju se iz fajla.

Izuzetak (vlasnik, 2. 12. 2026): **Inter Black (900)** iz `assets/fonts/Inter-Black.ttf` (OFL) samo za velike udarne natpise sa debelim crnim obrubom (npr. „#2 URME“ preko fotografije), kad tekst mora da se pročita u delu sekunde. U kodu: `kind: 'heavy'`, obrub `stroke` u `textEl`.

| Uloga | Font | Veličina na 1080 × 1920 (polazna, slobodno) |
|---|---|---|
| Naslov | Playfair Display 800 | 88 do 120 px, do 6 reči, do 2 reda (smanjuje se do 88 px pa se lomi) |
| Istaknut broj | Playfair Display 800 | 120 do 180 px |
| Oznaka iznad naslova | Inter 500, VELIKA SLOVA, razmak 0,08em | 34 do 40 px, do 3 reči |
| Tekst na kartici, stavke liste | Inter 500 | 44 do 56 px |
| Minimum bilo kog teksta | | Playfair 64 px, Inter 34 px |

- Naslovi u rečeničnom obliku, ne SVA VELIKA SLOVA.
- Srpski navodnici „ovako“, decimalni zarez i tačka za hiljade (84,6 kg; 5.200 koraka), razmak pre jedinice.
- Emoji se ne renderuju u videu.
- Lint: ćirilica, naslov > 6 reči, SVA VELIKA SLOVA, oznaka > 3 reči, tekst van sigurne zone ili u zoni titlova, udeo zlatne > 10% (broji piksele slojeva).

### 3.5 Kruna u videu

- **Samo kanonska kruna** (glavni fajl 2.1, `brand/routine-king-kruna.svg`), puna, iz fajla preko `lib/brand.mjs` **[čvrsto]**. Nikad kontura, precrtana ni razvučena. `setCrown` (kandidati iz Studija) se u videu ne koristi.
- Animacija sme da menja samo: providnost, položaj, **ravnomerno** skaliranje. Ne sme: deformacija, savijanje, treperenje, rotacija u krug, 3D okretanje, sjaj.
- Krajnji položaj po pravilima 2.6 glavnog fajla:
  - na naslovu: leži na gornjem levom uglu prvog slova i pada nalevo (`crownResting`, `side: 'left'`);
  - iznad predmeta/teksta: uspravna, centrirana, sa razmakom.
- Da li kruna sme da „padne“ na slovo animacijom: **OTVORENO**. Privremeno: pojavljuje se već nagnuta (fade + pomeraj naniže 6 do 10 px).
- Minimalna širina krune u videu: 48 px.
- Boje: zlatna na navy, navy na krem, krem ili zlatna na slici samo na tamnom mirnom delu ili na navy sloju.

### 3.6 Karakter pokreta

Osećaj: **mirno, sređeno, sigurno**. Luksuz discipline, ne „agresivni fitnes“. Vrednosti su polazne, pri 30 fps:

| | Vrednost |
|---|---|
| Ulaz elementa | 300 do 450 ms (9 do 14 fr), ease-out (cubic-bezier 0.22, 1, 0.36, 1) |
| Izlaz elementa | 200 do 300 ms (6 do 9 fr), ease-in, kraći od ulaza |
| Pomeraj pri ulazu | 16 do 40 px, bez odskakanja i preletanja |
| Najkraće trajanje teksta na ekranu | 1,2 s + 0,3 s po reči |
| Tranzicija | 270 do 530 ms (8 do 16 fr), osim običnog reza |
| Elementi u isto vreme | najviše 2 animirana elementa po kadru |

**Pokret od v1.6 (dinamičnije, profesionalno):**
- reči naslova i ključnih reči ulaze jedna po jedna, odozdo iz maske linije;
- traka naslova se otvara od centra;
- slike i kartice ulaze iz blagog zamućenja (blur → oštro) i slegnu se (skala 1,06 → 1), sa blagim nagibom;
- izlaz je kratak, uz blago zamućenje i rast;
- ease-out „expo“ (brz start, mekano slaganje), bez odskakanja.

**Bez ukrasnih crtica [čvrsto]:** nema zlatnih linija, crtica ni razdelnika (·, —, |) u dizajnu i tekstu na ekranu. Vlasniku izgleda kao šablonski AI dizajn. Umesto razdelnika: zarez, dva reda ili dva elementa.

Zabranjeno: drmanje kamere (shake), glitch, RGB razdvajanje, bljeskovi, eksplozije, stroboskop, zum „udarac“ na svaku reč. Zvučni efekti: **agent ih bira sam** (od v1.6), ukusno i tiho ispod govora (oko −11 do −22 dB):
- okidač fotoaparata ili papir za fotografije;
- whoosh za ulaze i tranzicije;
- pop ili klik za stavke;
- shimmer ili ding za otkrivanja.

Ako vlasnik opiše zvuk za neki deo, važi njegov opis.

**Pozadinska muzika** (`music`): samo sa licencom koja dozvoljava komercijalnu upotrebu (CC0 ili CC BY, nikad NC/ND). Treba da bude jednostavna (mirna podloga, klavir, ambijent) i za nijansu tiša od govora, oko −33 LUFS ispod govora. Pušta se u petlji do kraja, i sama se spusti dok vlasnik priča (sidechain na govor). Fade in je 1,5 s, a fade out 2,5 s. Za CC BY autor ide u opis objave (podaci u `assets/izvori.json`).

**Prazna mesta:** kad za neki deo nema fotografije, ide animirana grafika u kontekstu onoga što se govori (`chart`, `meter`, `icon`, `steps`, `list`), da klip ostane dinamičan. Ne ponavljaju se iste slike u istom klipu (npr. pre/posle samo jednom).

---

## 4. Biblioteka efekata (presetovi)

Svaki efekat je preset sa imenom i malo parametara. Izgled je u kodu i poštuje sekciju 3; `edit.json` nosi samo šta, gde i tekst. Biblioteka raste u hodu: kad klip traži nešto čega nema, Claude dodaje nov preset u kod (ne jednokratnu komandu za jedan klip).

### 4.1 Grafički slojevi (preko slike)

| Preset | Šta je | Parametri |
|---|---|---|
| `title` | naslov Playfair na navy traci/kartici, kruna na prvom slovu | `text`, `label?`, `pos: top/center`, `crown: hang/straight/false`, `bg: band/card/full` (`full` samo gde nema titlova) |
| `label` | mala oznaka (Inter 500 velikim slovima) u gold-light na navy pilulici | `text`, `pos` |
| `keyword` | ističe reč ili frazu: krem Playfair na navy kartici (iznad titlova, ili iznad glave kad dodiruje lice), reči ulaze jedna po jedna; bez linija | `text`, `pos` |
| `number` | broj koji odbrojava do vrednosti, Playfair, decimalni zarez; cifre u slotovima iste širine (ne „drhti“) | `to`, `from?` (podrazumevano oko 80% od `to`), `unit`, `decimals`, `label?` |
| `list` | stavke koje se pojavljuju jedna po jedna, na reč iz govora | `items: [{text, at}]` |
| `card` | snimak ekrana/fotografija/omot u kartici (krem okvir, radius 32), slika se sama ispravlja i smanjuje | `src`, `crop` ("4:5" iz skena ili [x,y,w,h]), `caption`, `pos`, `allowFace` |
| `image` | fotografija na tačnom mestu (x, y, w), krem okvir kao odštampana slika, nagib, oznaka (npr. PRE/POSLE). Za slike uz gest (vlasnik pokazuje rukom) | `src`, `x`, `y`, `w`, `tilt`, `label`, `from`, `delay`, `crop` |
| `stack` | niz fotografija koje padaju jedna preko druge, svaka na svoj citat, ranije ostaju ispod; za montažu iz prošlosti | `items: [{src, at, label?}]`, `x`, `y`, `w` |
| `photo` | fotografija preko celog 9:16 (cutaway), blag zum; ispod čist snimak | `src`, `zoom`, `dim` |
| `chart` | grafikon bez brojeva, kompaktan, staje iznad glave: „Sve odjednom“ (skok pa pad) naspram „1% svaki put“ (miran rast do vrha); `mode: growth` je kriva sa brojem | `mode`, `title`, `aLabel`, `bLabel` |
| `iconrow` | red ikonica sa oznakama i brojem; ikonice se pojave pa izblede dok broj pada (npr. Zdrave navike 4 → 0) | `title`, `items: [{icon, label}]`, `fade` |
| `meter` | traka koja se puni ili prazni (npr. Energija 100 → 6 %), koraci na reči iz govora | `label`, `from`, `steps: [{at, value}]`, `icon` |
| `icon` | zlatna linijska ikonica (Lucide) + naslov i podnaslov na navy kartici; za pojmove bez fotografije | `icon`, `text`, `sub`, `crown` |
| `steps` | stepenice (krem blokovi) rastu jedna po jedna na reči, kruna sleti uspravno na vrh | `items: [{text, at}]`, `title`, `crownAt` |
| `figure` | animirana scena sa likom „Klijenti“ (zlatni piktogram iz IG highlighta, kruna nakrivo udesno 16°) na navy panelu koji se otvara od centra; scene: overload, spin, feelings, brush, stairs, walk, lift, coach, phone, fight (lik se nervira i bije predmet koji lebdi, `src` slika predmeta); trenuci prate govor preko `beats` | `scene`, `beats: [sidra]`, `title`, `items` |
| `kinetic` | kinetički tekst: reči iskaču jedna po jedna, navy pilula se otvara od centra, `*reč*` zlatna, redovi sa `|` na svoje `beats`; opciono uspravna kruna iznad | `text`, `beats`, `crown` |
| `habitgrid` | kalendar navika bez zbunjujućih brojeva: kockice = nedelje, tačkice = treninzi; redovi se pune na `beats`, kruna na pobedničkom redu; `mode: week` = nedelja od ponedeljka | `rows`, `crownRow`, `mode`, `beats` |
| `punch` | uvodni udar (hook): kadar krene uvećan i zamućen, za ~0,45 s slegne na normalan; ispod čist snimak, titlovi se vrate kad kadar legne. Uz njega whoosh i mek udarac. Bez dodatnog hook teksta: uz upečene titlove zatrpava ekran (vlasnik, 20. 11.) | `zoom`, `dur`, `cy` |
| `handcut` | isečen predmet iz kadra (npr. šaka koja pokazuje 5): kadar stane, zlatni obris se iscrta, pozadina se iz predmeta otvori u navy scenu, predmet ide ulevo, desno reči jedna po jedna + tekst u zagradi. Izrez: `python lib/cutout.py sam|merge` (Segment Anything) | `src`, `words`, `sub`, `beats`, `to` |
| `foodcard` | stavka TOP liste: fotografija preko celog ekrana (udar zumom), veliki zlatni `#N` i beli naziv, Inter Black sa crnim obrubom; broj i naziv udaraju na svoje reči; `fadeIn: 0` prekriva kadar od prvog frejma (npr. zalutali frejm na rezu) | `src`, `num`, `name`, `beats`, `focus`/`crop`, `fadeIn` |
| `juice` | računica u slikama u navy panelu između brade i titlova: N pomorandži uleti u čašu, pa pored te čaše iskoči još M−1 punih i ostaju do kraja | `n`, `m`, `beats` |
| `kcalalarm` | komični alarm preko celog ekrana: vatra, trake upozorenja, rotaciono svetlo; levo veliki broj (npr. „~1000 KCAL“), desno tabela nutritivnih vrednosti sa zaokruženim redom, zabrinut smajli, fusnota sa računicom. Boje vatre i traka su izuzetak od palete (strip) | `big`, `unit`, `rows`, `note`, `note2`, `beats` |
| `broll` | video preko celog kadra (ispuni 9:16 po `focus`); titlovi ostaju: pikseli titlova se vrate iz izvoza sa titlovima preko maske razlike sa čistim izvozom. Za nabrajanje: više b-rollova jedan za drugim, svaki na svoju reč | `src`, `ss`, `focus`, `fadeIn`, `fadeOut`, `keepCaptions` |
| `crowncensor` | navy kruna na krem krugu preko usta (prati lice iz analize) dok traje psovka; uz `sfx gen beep` sa `mute: true` | `dur` |
| `shake` | drmanje osnovnog kadra na `beats` (zalogaji, udarci), trzaj zamre za ~0,25 s | `beats`, `amp` |
| `beforeafter` | dve fotografije u panelima 4:5 sa glavom u kadru i oznakama PRE/POSLE; `split` jedna pored druge (posle ulazi kasnije) ili `slide` (otkrivanje zlatnom linijom) | `before`, `after`, `mode`, `labels`, `afterAt`, `crop`, `allowFace` |
| `spotlight` | zatamni kadar navy slojem (neprozirnost 70%) osim pravougaonika/kruga oko onoga što se pokazuje | `box` ili `circle`, `label?` |
| `endcard` | navy kadar: kruna iznad teksta „Routine King“, ispod kratka poruka. **Dodaje vreme** na kraj klipa, zvuk se dopunjuje tišinom (ili muzika ide do kraja ako je tako izvezena). | `dur`, `text?` (podrazumevano „Tvoj put, tvoj tempo.“) |
| `freeze` | zamrzava sliku dok zvuk ide dalje, a preko nje `title`/`keyword`/`spotlight`. Ne menja trajanje. Postavljati u pauzu govora, jer se zamrzava i upečeni titl. | `dur`, `then` |

Ideje za kasnije (dodaju se kad zatrebaju): podeljen ekran (dva kadra iz istog klipa), traka napretka/kalendar nedelja, strelica ili okvir koji pokazuje predmet, animirana čekirana lista uz ikonice iz `brand/icons/`.

### 4.2 Tranzicije

Od v1.10: **na DaVinci rezovima (jump cut, zum) ne stavljati tranzicije** (vlasnik: izgledaju jeftino, a zamrznut kadar na rezu secka). Tranzicije samo kad vlasnik traži.

Podrazumevano je **običan rez** (DaVinci ga je već napravio). Tranzicija se dodaje gde vlasnik traži ili gde se menja tema.

**Mesto reza** (redom):
1. `rezovi.edl` iz DaVinci-ja (File › Export › Timeline › EDL), ako postoji: tačno vreme;
2. inače `scdet` u prozoru ± 0,5 s od sidra. Rez iste osobe na istoj pozadini daje slab skor, pa se prag spušta za taj prozor;
3. ako rez nije nađen: `plan` javlja grešku i nudi najbliže kandidate. Ne pravi se tranzicija usred kadra.

**Trajanje se ne menja [čvrsto].** Klip je već isečen, pa posle reza nema kadra A, a pre reza nema kadra B. Tranzicija je centrirana na rez: u prvoj polovini A ide normalno, a B je zamrznut na svom prvom kadru; u drugoj polovini A je zamrznut na poslednjem kadru, a B ide normalno. Zvuk se ne dira i ostaje sinhron. (Običan `xfade` skraćuje video i ne koristi se direktno.)

| Preset | Opis | Trajanje (30 fps) |
|---|---|---|
| `crossfade` | meko pretapanje | 8 do 12 fr |
| `dip` | kratko u navy pa nazad | 12 do 16 fr |
| `push` | novi kadar gura stari (levo/desno/gore) | 10 do 14 fr |
| `slide` | novi kadar klizi preko starog | 10 do 14 fr |
| `zoom` | mekano uvećanje u stari kadar i izlaz iz novog, sa malim zamućenjem kretanja | 10 do 14 fr |
| `crown-wipe` | **potpis brenda**: kanonska kruna kao maska (bez konture i sjaja) ravnomerno raste i otkriva novi kadar | 14 do 20 fr |
| `whip` | brzi pan sa zamućenjem; štedljivo, najviše 1 po klipu | 6 do 10 fr |
| `blur` | zamućenje stari → novi (**još nije napravljen**) | 10 do 14 fr |

`crown-wipe`: da bi otkrila ceo kadar, kruna naraste na oko 3.500 px, pa prorez između tela i trake prelazi ekran kao vodoravna traka starog kadra (oko 300 px). Agent bira tačku rasta i sme da završi poslednja 3 do 4 frejma pretapanjem. Cilj je da izgleda čisto.

Zabranjeno: zvezdice, srca, kocke, okretanje strane, glitch, svetlosni prelazi, šareni oblici.

### 4.3 Kretanje slike

DaVinci radi zum i pan. Ako aplikacija ipak dodaje zum (npr. `punch` na jednu reč): **najviše 1,12 ×**, jer je izvor 1080 × 1920 i svako uvećanje gubi oštrinu. Za veći zum vlasnik radi u DaVinci-ju. Usporavanje i ubrzavanje se ne radi (kvari zvuk).

### 4.4a Assets i zvuk (agent skida sam)

Sve ide u `assets/` (zajedničko za sve klipove). Svaki skinut fajl se sa izvorom i licencom upisuje u `assets/izvori.json`.

| Treba | Komanda | Izvor |
|---|---|---|
| omot knjige | `asset book "Atomic Habits" --author "James Clear"` | Open Library (pretraga, ISBN) + Google Books (veliki omoti ~1400 px); razna izdanja i prevodi |
| slika/fotografija | `asset image "<upit>"` | Openverse (Wikimedia Commons, Flickr CC…), samo licence za komercijalnu upotrebu |
| zvučni efekat | `asset sfx "<upit na engleskom>"` | Openverse audio (Freesound i dr.), CC0/CC BY |
| generisan zvuk | `sfx-gen [ime] [opts]` | lokalni generator: whoosh, riser, pop, click, tick, ding, impact, shimmer (bez licence) |
| ikonica | `asset icon lucide:<ime>` / `tabler:<ime>` | Lucide (ISC), Tabler (MIT) |
| bilo šta sa linka | `asset url <url> [ime]` | licencu proveriti ručno |

**Slike koje vlasnik kači** idu u `assets/` u fascikli klipa (npr. `MY STORY/assets/`). **Naziv fajla govori šta je na slici** (npr. `u_toku_putanje_ekstrem_zgoljav_74kg.jpg`). `node rkv.mjs img <klip>` za svaku sliku ispisuje 5 redova:
- naziv kao opis;
- format: rezolucija, odnos stranica, MP, EXIF rotacija sa telefona (ispravlja se sama);
- oštrina i svetlo;
- dominantne boje;
- lica: glavno lice bira po verovatnoći, obliku i položaju, a kvadratni pogoci kao stomak ili šake označavaju se kao „možda lažni“; osoba: krupno, do pojasa ili cela;
- glavni deo i koliko je pomeren od centra;
- šta model vidi (MobileNetV2, okvirno; kad nije siguran piše to, i tada važi naziv);
- predlog isecanja 4:5, 1:1 i 9:16 sa glavom u kadru;
- da li je slika dovoljno velika za karticu.

Uz to pravi jednu sliku pregleda `izlaz/_slike.png` (crveno lice, žuto glavni deo, plavo isecanje). Rezultat se kešira, pa se ponovo skeniraju samo nove i izmenjene slike. `card` i `beforeafter` koriste `crop: "4:5"` iz tog skena. Lične fotografije se ne menjaju i osoba se ne iseca, samo se kadrira sa glavom u kadru (glavni fajl 9.3).

Pretraga slika i omota pravi **jednu sliku kandidata** (`assets/_kandidati.png`). Claude je pogleda i bira sa `asset get <broj> [ime]`. Za zvuk je spisak tekstualni (naslov, trajanje, licenca, tagovi). `get` meri trajanje i gde je zvuk najglasniji. U `edit.json` zvuk ide kao `{ "fx": "sfx", "src" | "gen", "at", "vol", "align": "peak" }`: sa `align: "peak"` najglasniji deo pada tačno na reč ili rez.

Omot knjige se prikazuje kao knjiga o kojoj se govori (kartica, bez izmene omota). CC BY zvukovi traže navođenje autora: podaci su u `izvori.json`, a autor se navodi u opisu objave.

### 4.4 Primer `edit.json`

```json
{
  "clip": "rutina-jutro",
  "input": "ulaz.mp4",
  "captions": "titlovi.dpxproj",
  "effects": [
    { "fx": "title", "text": "Tvoj put, tvoj tempo", "crown": "hang",
      "at": { "quote": "tvoj put tvoj tempo" }, "until": { "quote": "tvoj put tvoj tempo", "edge": "end", "offset": 0.6 } },
    { "fx": "number", "to": 84.6, "decimals": 1, "unit": "kg", "label": "Posle 12 nedelja",
      "at": { "quote": "84,6" }, "dur": 2.5 },
    { "fx": "transition", "type": "crown-wipe", "at": { "quote": "a sada trening" } },
    { "fx": "keyword", "text": "rutina", "at": { "quote": "nemaju rutinu", "edge": "end" }, "dur": 1.5 },
    { "fx": "endcard", "dur": 2.0 }
  ]
}
```

---

## 5. Kvalitet: što manje kompresija

Svaki izvoz u H.264 gubi deo kvaliteta, a Instagram posle još jednom kompresuje. Cilj: **slika koja nije prekrivena efektom izlazi praktično ista kao ulaz**.

### 5.0a Izbacivanje dela klipa (`remove`)

Kad vlasnik pogreši u snimku (u titlovima se vidi kao praznina, a `baseline` u `.dpxproj` ima izgovorene reči), `edit.json` dobija `"remove": [{ "from": s, "to": s }]` u vremenu izvornog klipa. Oba izvora se jednom seku u keš (`izlaz/.kes/rez-*.mov`: x264 crf 10, PCM zvuk, 12 ms utišavanja na rezu), titlovi se pomeraju, a sve ostalo (analiza, plan, render, provera) radi na isečenom snimku. Trajanje izlaza je kraće za izbačeni deo; ulaz se ne menja. Posle `remove` ponovo pokrenuti `analyze`.

### 5.1 Šta vlasnik izvozi

- **DaVinci:** 1080 × 1920, 30 fps. Najbolje međuformat `.mov` **DNxHR HQ** (ili ProRes 422 HQ), zvuk PCM. Ako mora manje: H.264/H.265, 35 do 50 Mbit/s, nikad „web“ preset.
- **DPX Captions** izvozi H.264 sa protokom jednakim izvoru i kopira zvuk. Što je DaVinci izvoz kvalitetniji, to je bolji i ulaz ovde. Ovo je deo vlasnikovog toka; aplikacija ga samo prima.

### 5.2 Šta aplikacija radi

1. **Sve u jednom grafu, jedan izvoz [čvrsto]:** svi efekti i tranzicije idu u jedan ffmpeg filtergraf. Nikad lančani izvozi.
2. **Rezolucija i fps se ne menjaju [čvrsto].** Grafika se renderuje u tačnoj veličini 1080 × 1920. Ulaz koji nije 1080 × 1920 i 30 fps se odbija. Ulaz od 10 bita (npr. DNxHR HQX) se svodi na 8 bita uz dithering.
3. **Izlaz za objavu** (polazno, podesivo): `libx264 -preset slow -crf 16 -profile:v high -pix_fmt yuv420p -tune film`, ključni kadar na 2 s, `-movflags +faststart`, `bt709` / tv range. Oznake ulaza se proveravaju i prenose; ako ih nema, pretpostavlja se `bt709`/tv i upisuje upozorenje.
4. **Konverzija grafike po BT.709** (3.3).
5. **Zvuk:** ulaz iz DPX Captions je MP4 sa AAC, pa se zvuk kopira. Ako je zvuk u formatu koji MP4 ne prima (npr. PCM), ide AAC 320 kbit/s, 48 kHz. Kod `endcard` zvuk se samo dopunjuje na kraju.
6. **Nacrt ≠ objava:** `_nacrt.mp4` (540p) služi samo za pregled; nikad nije ulaz za dalji rad.
7. **Kasnije (opciono):** „pametni render“ (segmenti bez efekata se kopiraju bez ponovne kompresije), samo za H.264 ulaz sa istim parametrima.

### 5.3 Provera kvaliteta (automatski posle rendera)

`check <ime>` upisuje u `izvestaj.txt`:
- rezolucija, fps, oznake boje isti kao ulaz; trajanje = ulaz + `endcard` (inače greška);
- **SSIM** ulaz ↔ izlaz samo na pikselima koje nijedan sloj ne prekriva (maska slojeva): cilj ≥ 0,985; opciono VMAF ≥ 95;
- boja navy piksela iz izlaza (3.3);
- protok izlaza i veličina fajla.

---

## 6. Rad koji štedi tokene

Isti princip kao Routine King Studio: **Claude menja samo JSON i pokreće komandu.**

### 6.1 Pravila

- Claude ne gleda video ni gomilu kadrova, nego **jednu sliku** `_pregled.png`: za svaki efekat 1 do 3 ključna kadra (sličice 270 × 480) u mreži, sa vremenom i imenom efekta, plus traka vremenske linije. Najveća širina slike oko 2.000 px. Na njoj se proverava i da ništa ne prekriva lice (nema automatske detekcije lica).
- Claude ne čita sirov `.dpxproj`/SRT ni ffmpeg izlaz, nego sažeti prepis (2.3) i kratak izveštaj.
- `plan` (bez rendera) se pokreće pre `render`; render tek kad su sva sidra rešena.
- Pregled jednog efekta: `preview <ime> --only 3` renderuje samo taj deo (± 1 s).
- Nov efekat ili tranzicija se dodaje kao preset u biblioteku (kod + red u tabeli 4.1/4.2).
- Keš: grafike se keširaju po hešu parametara; izmena jednog efekta ne renderuje ostale.

### 6.2 Komande (predlog)

| Komanda | Šta radi |
|---|---|
| `node rkv.mjs new <ime> <ulaz> [titlovi.dpxproj]` | pravi fasciklu klipa iz `projekti/_sablon` (1.1) |
| `node rkv.mjs captions <ime>` | `.dpxproj`/SRT → sažeti prepis i zona titlova (2.3) |
| `node rkv.mjs plan <ime>` | rešava sidra i rezove, ispisuje tabelu (2.6) i lint, bez rendera |
| `node rkv.mjs preview <ime> [--only N]` | `_pregled.png` + `_nacrt.mp4` |
| `node rkv.mjs render <ime>` | jedan izvoz za objavu (5.2) + `check` |
| `node rkv.mjs check <ime>` | provera kvaliteta (5.3) |
| `node rkv.mjs fx [ime]` | lista presetova / parametri jednog preseta |
| `node rkv.mjs analyze <ime>` | lice i pokret u kadru (3.1a) → `izlaz/_analiza.json` |
| `node rkv.mjs img <ime> [fajl]` | analiza slika iz `assets/` klipa (4.4a) → kratak tekst + `izlaz/_slike.png` |
| `node rkv.mjs asset ...` | skidanje omota, slika, zvukova, ikonica (4.4a) |
| `node rkv.mjs sfx-gen [ime] [opts]` | generisani zvučni efekti |
| `node rkv.mjs try <fajl.json>` | brza proba efekta na test kadru od 6 s (rez na 3 s) (JSON iz fajla, ne iz komandne linije, zbog navodnika u PowerShell-u) |

### 6.3 Tehnika (predlog; agent može drugačije uz obrazloženje)

- **Node.js CLI** + **ffmpeg 8.1** (full build na računaru vlasnika: ima `xfade`, `scdet`, `silencedetect`, `ssim`, `libvmaf`, `alphamerge`, `zscale`).
- Grafika: SVG šabloni → PNG (providni) preko `@resvg/resvg-js` + `opentype.js` za merenje teksta (`lib/render.mjs`), kruna iz `lib/brand.mjs`.
- Animacija: jednostavan ulaz/izlaz (fade, pomeraj) = jedan PNG + ffmpeg izrazi za providnost i položaj. PNG sekvence samo gde se oblik menja (brojač, `list`, maska za `crown-wipe`).
- Tranzicije: `xfade` varijante (`fade`, `slideleft`, `coverleft`, `zoomin`, `hblur`…) nad dva toka koji se pripreme po pravilu 4.2 (zamrznut kadar), `dip` preko navy boje, `crown-wipe` preko maske (`alphamerge`).
- Bez teških okvira (Remotion, After Effects) dok ffmpeg + PNG pokrivaju potrebe.

**Kako je napravljeno (v1.3):**
- Tekst se crta kao putanje (krive slova iz brend fontova, opentype.js; sopstveni zapis putanje jer `toPathData` ume da vrati NaN). Resvg tada ne učitava fontove po frejmu, što je oko 20 puta brže.
- Renderuje se samo region elementa, paralelno (worker_threads, do 12 jezgara), a isti frejmovi se crtaju jednom.
- Svaka sekvenca je **jedan fajl** (PNG frejmovi jedan za drugim, ffmpeg `image2pipe`), jer Windows skenira svaki nov fajl (oko 40 ms po fajlu).
- Nacrt se ceo obrađuje u 540 × 960. Test (20 s klipa, 11 efekata): nacrt od nule oko 9 s, konačni render oko 45 s.
- Detekcija lica: UltraFace RFB-320 (`models/ultraface-rfb-320.onnx`, MIT, 1,2 MB) preko `onnxruntime-node`.

---

## 7. Kontrolna lista pre objave

1. Izlaz je 1080 × 1920, 30 fps; trajanje = ulaz (+ endcard); zvuk sinhron; `check` prošao.
2. Samo jedan izvoz za objavu, iz ulaza (ne iz nacrta, ne iz ranijeg izlaza).
3. Sva sidra imaju pouzdanost ≥ 0,85 ili ih je vlasnik/Claude potvrdio; tranzicije su na pravom rezu.
4. Ništa ne prekriva titlove ni lice; tekst u sigurnoj zoni.
5. Kruna je kanonska i puna; zlatna ≤ 10% kadra; boje brenda tačne u izlazu.
6. Tekst samo na navy sloju; Playfair 800 za naslove, Inter za ostalo; latinica, ekavica, „navodnici“, decimalni zarez.
7. Pokreti mirni (3.6); najviše jedan `whip`; nema zabranjenih efekata.

### OTVORENO (za vlasnika)

- Da li kruna sme da „padne“ na slovo naslova animacijom (3.5).
- Da li se na kraj svakog klipa stavlja `endcard` i sa kojom porukom.

### Zatvoreno u v1.1

- Zona titlova: računa se iz `.dpxproj` (2.1).
- Vremena po rečima: iz `.dpxproj` (DPX Captions, Whisper sa vremenima reči).
- Watermark: ne koristi se.
- Zvučni efekti: da, kad ih vlasnik opiše za deo klipa (v1.3).
- Format: uvek 1080 × 1920, 30 fps.
