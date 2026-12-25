# MEMORY · Routine King Video Editor

Dnevnik projekta: stanje, odluke, izmene. Pravila vođenja su u `CLAUDE.md` (dno). Najnovije uvek gore.

## Trenutno stanje

- **Faza:** alat `rkv.mjs` radi od početka do kraja (testirano 06. 11. 2026). Čeka se prvi pravi klip („Atomic Habits“).
- **Komande:** `new`, `captions`, `analyze`, `img`, `plan`, `preview [--only N]`, `render`, `export`, `check`, `fx`, `try`, `asset` (book, image, sfx, get, icon, url, list), `sfx-gen`.
- **Presetovi:**
  - slojevi: `title`, `label`, `keyword`, `number`, `list`, `card` (sa `crop`), `beforeafter` (split, slide), `spotlight`, `figure` (lik iz highlighta, 9 scena), `kinetic`, `habitgrid`;
  - tranzicije: `crossfade`, `push`, `slide`, `zoom`, `whip`, `dip`, `crown-wipe`;
  - vreme: `freeze`, `endcard`;
  - osnova: `punch` (uvodni udar zumom, hook);
  - **muzika: `bgmusic`** = standardna pozadinska muzika (`assets/zvuk/pozadina.mp3`, Sutekimeppou već utišana na −32,7 LUFS), bez podešavanja jačine; po klipu se bira samo `at` (prva reč posle uvoda). `music` ostaje za druge pesme.
  - zvuk: `sfx` (generatori i `beep`, `chomp`; `mute: true` utiša govor ispod).
  - TOP lista: `handcut` (isečena šaka, SAM), `foodcard` (`fadeIn`), `juice` (pomorandže u čašu, pa još M−1 čaša pored nje), `crowncensor`, `kcalalarm` (komični alarm: vatra, trake upozorenja, tabela nutritivnih vrednosti, zabrinut smajli); `figure` scena `fight` (lik se nervira i bije predmet koji lebdi); osnova: `shake`, `broll` (video preko celog kadra, titlovi ostaju preko maske razlike sa čistim izvozom).
  - generisani zvuci: i `punch` (mek crtani udarac), `alarm` (komični „ui-uu“).
  - `remove` u `edit.json`: izbacivanje dela klipa (oba izvora u keš, titlovi pomereni).
  - `quiet` u `edit.json`: utišavanje pauza govora (mljackanje, klikovi usta) sa mekim prelazom; opciono zvuk prostorije (`tone`). Zvuk u kešu, ulaz netaknut.
  - `growth`: grafikon rasta bez brojeva (stubovi izrastu, zlatna cik-cak strelica šikne naviše).
  - parodija / brzi uvod (motion dizajn u ritmu muzike, `bpm` + `beat0`): `badge` (zlatni disk: brojač sa prstenom, traka iza diska, slot promena 1 → ×3, čestice, whip izlaz), `flash` (blesak na udarcima, zlatni light leak), `flycard` (slika uleti sa tragom, gnječenje pri sletanju, sjaj preko slike, čestice; opciono krug + strelica; kopije u lepezi), `slam` (udarni natpis Inter Black, rec po rec), `glint` (odsjaj na prstu), `speedlines` (linije brzine, zaobilaze lice i titlove), `swipetag` (CTA: zlatna traka prebriše i otkrije reč; `sub` = drugi red na navy traci, npr. „u DM ili u komentar“).
  - rang lista: `ranklist` (naslov gore u 1 ili 2 reda, prazna mesta N..1 izlaze redom, stavka se upiše slovo po slovo na svoj citat; `hide` skloni listu dok je govornik nagnut preko nje; Inter Black, crni obrub, zlatni brojevi).
  - sirov snimak sa telefona (rotacija, HEVC, 1920×1080 položeno, promenljiv fps): `lib/project.mjs` ga sam svede na 1080×1920 / 30 fps u keš (ulaz netaknut).
  - `speed` u `edit.json`: ceo snimak ubrzan pre `remove` (granice `remove` ostaju u izvornim sekundama); video sa interpolacijom pokreta (`lib/speedup.mjs`: minterpolate mci, paralelno po delovima, ~15–25 min jednom, u keš), zvuk atempo (ista visina glasa). Vremena efekata su u konačnom klipu.
  - `image` sa `plain: true`: samo slika, bez okvira i animacije (domaći stil).
  - `zoomin` (zum na lice koji ostaje uvećan, npr. završna rečenica; `ramp: 0` = odmah krupni kadar); `broll` sa `box: [x, y, w, h]` = mini klip u krem okviru; `remove` sme do kraja klipa (skraćivanje kraja).
  - mem format: `memecard` (statična: slika pri dnu, ravna, bez okvira + natpis iznad, Inter Black; `flash` = prati DaVinci flash tranziciju snimka po izmerenoj tabeli; `fadeOut`).
  - Nije napravljeno: `blur`, podeljen ekran.
- **Brzina** (test 20 s, 11 efekata): plan oko 1 s, nacrt od nule oko 9 s (iz keša oko 7 s), konačni render oko 45 do 60 s. Analiza: oko 3 s na 10 s klipa.
- **Kvalitet** (test): SSIM neprekrivenih delova 0,9997; navy u izlazu #121F3A (odstupanje 2); trajanje i format isti kao ulaz.
- **Alati:** ffmpeg 8.1.2 full, Node 22.17, npm: `@resvg/resvg-js`, `opentype.js`, `onnxruntime-node@1.20.1`. Model: `models/ultraface-rfb-320.onnx`. Python 3.13: torch (CUDA), `transformers` (SAM `facebook/sam-vit-large`, keš u HF), `opencv-python-headless`, Pillow (za `lib/cutout.py`).
- **Klip „TRENING ZA PSIHU“** (`EDITOR APP/TRENING ZA PSIHU/`, domaći skeč): v2 renderovana (natpis „POV: Treniraš zbog „mentalnog zdravlja““ u jednom redu, centriran ispod brade, 0–11,0 s; od 11,0 s zum 1,6× koji prati ruku sa viljuškom od tegle do džezve, povratak do 13,6 s; glas −14 LUFS, udarci viljuške ostaju), čeka pregled. Jedan izvoz, bez titlova i `.dpxproj`.
- **Klip „POGRESNA PITANJA“** (`EDITOR APP/POGRESNA PITANJA/`, domaći edit): v4 renderovana (natpis na uvodu „Zbog ovoga ne možeš ostvariti fitnes ciljeve!“ koji 3 puta trepne, glas doteran na −14 LUFS, muzika `bgmusic` od 4,7 s sa fade in, 8 većih statičnih slika iznad glave, CTA „RUTINA“ + „u DM ili u komentar“ 85,5–88,9 s), čeka pregled vlasnika.
- **Klip „BMI JE DOBAR“** (`EDITOR APP/BMI JE DOBAR/`, domaći edit): v3 renderovana (doteran glas, 5 zvukova van govora uklonjeno, 7 statičnih slika iznad glave, napomena sa zvezdicom 68,4–72,7 s, mala bela u jednom redu), čeka pregled vlasnika.
- **`audio` u `edit.json`** (`lib/voice.mjs` + `lib/knocks.py`): udarci van govora uklonjeni (Demucs iz torchaudio, CUDA), glas: EQ (−3 dB oko 500 Hz, +3,5 dB oko 3 kHz, +3 dB iznad 7,5 kHz), de-esser, kompresija, glasnoća −14 LUFS u dva prolaza. Zvuk u kešu, ulaz netaknut.
- **Klip „TOP 5 UPALA“** (`EDITOR APP/TOP 5 UPALA/`, domaći edit): v3 renderovana (fotografije mišića sa Pexels-a i mini klipovi pingvina i Čaplina, bez okvira i animacija; lista se ne sklanja; izbačen deo posle trbušnjaka, odmah „Rekao sam svoje“ u krupnom kadru bez prelaza; ceo klip 1,1× sa očuvanom visinom glasa; 1:51,8), čeka pregled. Sirov snimak sa telefona, bez titlova i `.dpxproj`; vremena iz Whisper large-v3-turbo (CUDA, `izlaz/_whisper.json`).
- **Klip „UMRECES“** (`EDITOR APP/UMRECES/`, mem „Ajde, nećeš da umreš“): v2 renderovana (statične kartice, sinhron flash, bez zvukova i cenzure), čeka pregled. Prethodni `edit.json`: `izlaz/edit-v1.json`. Samo jedan izvoz, bez titlova i bez `.dpxproj`; vreme iz Whisper-a (large-v3, CUDA) i rezova.
- **Klip „TRBUSNJACI PARODIJA“** (`EDITOR APP/TRBUSNJACI PARODIJA/`): v4 renderovana (na „utrostru-“ grafikon rasta umesto kopija slike; početak drugog klipa sa originalnim zvukom kašike; ostale pauze utišane), čeka pregled. Prethodni `edit.json`: `izlaz/edit-v1.json`, `izlaz/edit-v3.json`. Prethodni `edit.json`: `izlaz/edit-v1.json`.
- **Klip „TOP 5 NAVODNO ZDRAVIH HRANA“** (`EDITOR APP/TOP 5 NAVODNO ZDRAVIH HRANA/`): v2 (bez muzike, Wellness tuča, komični alarm 1000 kcal, 4 b-rolla sa titlovima, kartica #5 prekriva zalutali frejm, 4 čaše soka), izbačena greška 2:03,1–2:04,1; čeka pregled.
- **Klip „MY OFFER“** (`EDITOR APP/MY OFFER/`): v8 (glatke animacije: zamućenje u pokretu po podfrejmovima), čeka pregled. Prethodni `edit.json`: `izlaz/edit-v2.json`, `izlaz/edit-v3.json`.
- **Klip „MY STORY“** (`EDITOR APP/MY STORY/`, u korenu): oba izvoza (95,2 s, poklapaju se frejm po frejm, SSIM 0,998), `.dpxproj` kompletan (129 kartica, 329 reci, 0 do 95,1 s), 8 slika skenirano. **Prva verzija renderovana** (`izlaz/MY STORY.mp4`, 19 efekata, provera prosla). Ceka se vlasnikov pregled i odgovori na pitanja.
- **Assets:** `assets/knjige/atomic-habits.jpg` (1400×2157, Google Books, englesko izdanje), `assets/zvuk/whoosh-test.mp3` (CC0, Freesound).

## Sledeći koraci

0. „DEBLJI SI NEGO ŠTO MISLIŠ“ v3 odobren, verzije za Instagram i TikTok na Drive-u.
0. „NIJE TVOJ POSAO“ v4 odobren, verzije za Instagram i TikTok napravljene (nesigurne reči u titlu: „frkiljisanje“ 8,6 s, „poboljšaj“ 45,7 s).
0. „KAKO SE ZAGREVATI“: v6 čeka pregled (originalni glas, titlovi bez zvezdice, sa strane krupno „***25kg“).
0. „TRENING ZA PSIHU“ v2 čeka pregled vlasnika.
0. „POGRESNA PITANJA“ v4 (natpis na uvodu sa treptanjem) čeka pregled vlasnika.
0. „BMI JE DOBAR“ v3 čeka pregled vlasnika (zvuk, slike, zvezdica).
0. „TOP 5 UPALA“ v4 (bez seckanja) čeka pregled vlasnika (sve slike i klipovi su Pexels ili javno vlasništvo, atribucija nije obavezna).
0. „UMRECES“ v2 čeka pregled vlasnika.
0. „TRBUSNJACI PARODIJA“ v4 čeka pregled vlasnika (muzika: gym phonk „Harry Spotter“, CC BY 3.0; obrađen selfi).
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
| 25. 12. 2026. | Radna fascikla klipa se briše posle objave (prostor). Podešavanja se zato čuvaju van nje, u `arhiva/<klip>.json`, i na GitHub-u. |
| 25. 12. 2026. | DEBLJI SI NEGO ŠTO MISLIŠ v3 odobren („odlični“); verzije za Instagram i TikTok na Drive. Pristupi se dokumentuju i idu na GitHub, da rad na drugom računaru bude isti. |
| 25. 12. 2026. | DEBLJI SI NEGO ŠTO MISLIŠ v3: samo u uvodu vlasnik malo desnije od klipa (lice slobodnije), ostali kadrovi isti; pozadinski šum uvek regulisati, i u pauzama na samom kraju. |
| 25. 12. 2026. | **Tagline je uvek „Rekao sam svoje.“** (nikad „sve“ u titlu), za sve klipove. Na njemu trenutan jači zum na lice. |
| 25. 12. 2026. | DEBLJI SI NEGO ŠTO MISLIŠ v2: prvi klip malo veći; rez na „65 kg“ pre nego što podigne obrvu; klip nestaje čim klikne space; bez šuštanja pre govora; bez reza između „manje da jedeš“ i „Rekao sam svoje“ i malo duži kraj. |
| 25. 12. 2026. | DEBLJI SI NEGO ŠTO MISLIŠ: vlasnik je namerno desno u kadru i gleda laptop; klip reakcije (onaj od 2,2 MB) dole levo, skoro uz ivicu, preko laptopa, iznad natpis „odgledaj klip do kraja“. Kad se reakcija završi, klip nestaje i kadar se zumom pomera na vlasnika. Drugi klip kao dodatni primer, sa napomenom sa zvezdicom (još jedan primer, ima ih mali milion). Titlovi sa zlatnom rečju. Agent sam bira ispravan pokušaj iz sirovog snimka (poslednji). |
| 24. 12. 2026. | NIJE TVOJ POSAO v4 „odlično“. Za objavu: posebne verzije za Instagram i TikTok u najboljem kvalitetu, na Drive u `CONTENT/<klip>/` (disk G:). |
| 24. 12. 2026. | NIJE TVOJ POSAO v4: emoji podebljan kao natpis (crni obrub), muzika od 2. sekunde, klip ubrzan na oko 0:59 sa istom visinom glasa. |
| 24. 12. 2026. | NIJE TVOJ POSAO v3: muzika za nijansu tiša, uvela ruža odmah pored natpisa, završni zum trenutan (bez animacije). |
| 24. 12. 2026. | Titlovi: boja izgovorene reči svetlija od brend zlatne, radi jasnog kontrasta (`subs` `hlColor`, podrazumevano #FFD84D). |
| 24. 12. 2026. | NIJE TVOJ POSAO: iseći praznine i ponavljanja; titlovi kao pre (`subs`), a izgovorena reč zlatna; `bgmusic`; CTA iznad glave; natpis „Previše si opterećen“ na početku; blagi zum na „Rekao sam svoje“; glas doteran. |
| 23. 12. 2026. | KAKO SE ZAGREVATI v6: zvezdica nikad u titlu; ispravka je zaseban, primetan tekst sa strane, malo veći („***25kg“). |
| 23. 12. 2026. | KAKO SE ZAGREVATI v5: bez AI glasa, umeci se previše čuju; greška u izgovoru se rešava zvezdicom u tekstu, „motorne jedinice“ ostaje. |
| 23. 12. 2026. | KAKO SE ZAGREVATI v3 → v4: „više motornih jedinica“ (AI) zvuči dobro, „25 kg“ slabije; muzika u pozadini ne sme da se prekida na umecima. |
| 23. 12. 2026. | KAKO SE ZAGREVATI v3: ispraviti izgovoreno „15 kg“ u „25 kg“ (toliko je stvarno stavio) i probati „više motornih jedinica“ klonom njegovog glasa; lokalno. |
| 23. 12. 2026. | KAKO SE ZAGREVATI v2: vlasnik izričito traži male, čitljive titlove napravljene ovde (video mu deluje prazno). Izuzetak od pravila da ova aplikacija ne pravi titlove. |
| 23. 12. 2026. | KAKO SE ZAGREVATI: glas doteran iz zasebnog WAV izvoza; na početku natpis na srpskom koji trepne (priprema za prvu radnu seriju + bonus savet). Muzika iz teretane je već u snimku (−25 dB u DaVinciju, isključena na ubrzanim delovima), i u videu i u WAV-u; zato bez `bgmusic`. |
| 18. 12. 2026. | TRENING ZA PSIHU v2: natpis u jednom redu na sredini, nestaje tačno kad počne zum; zum prati ruku (motion tracking) od trenutka kad je viljuška u tegli (11,0 s) do džezve, par sekundi. |
| 18. 12. 2026. | TRENING ZA PSIHU (domaći skeč): bez titlova, bez muzike, bez asseta i animacija; samo doteran glas, mali ali primetan natpis „POV: Treniraš zbog „mentalnog zdravlja““ do reza na drugu perspektivu (glava je namerno pri vrhu kadra) i zum na ruku dok sipa kafu viljuškom, pa nazad. |
| 17. 12. 2026. | POGRESNA PITANJA: natpis na uvodu da trepne na početku (privlači pažnju). |
| 17. 12. 2026. | POGRESNA PITANJA: na uvodu natpis gore, za nijansu veći od titlova, da gledalac odmah zna o čemu je klip („Zbog ovoga ne možeš ostvariti fitnes ciljeve!“). Izuzetak od pravila „bez hook teksta“ (20. 11.); da li važi za sve klipove nije rečeno. |
| 17. 12. 2026. | **Pozadinska muzika u svakom klipu**, osim kad vlasnik izričito kaže da je ne želi: standardna (`bgmusic`, Sutekimeppou, već utišana kao −25 dB u DaVinciju), ulazi sa fade in posle uvoda (hook od 2 do 5 s). |
| 17. 12. 2026. | **CTA „RUTINA“ uvek pod navodnicima** (`„RUTINA“`) i sa dodatkom gde se piše (npr. „u DM ili u komentar“, kako vlasnik kaže u snimku); mora biti tačno horizontalno centriran. Važi za sve buduće klipove. |
| 17. 12. 2026. | Domaći edit: slike mogu biti veće i smeju malo preko lica (vrh glave, čelo); slike tražiti na engleskom. POGRESNA PITANJA v1 → v2: haljina „više seksi“ (uska crvena), bez slika za odricanje, cilj i pet treninga nedeljno. |
| 17. 12. 2026. | POGRESNA PITANJA: domaći edit; pozadinska muzika „Sutekimeppou“ (vlasnikov fajl) posle uvoda, fade in, spuštena kao −25 dB u DaVinciju; glas doterati za floating head; proste slike uz ono o čemu govori; CTA „RUTINA“ na kraju kad ga spomene. |
| 15. 12. 2026. | **Stil teksta sa zvezdicom (ispravka) za sve buduće klipove:** mali (oko 34 px), sav beo sa tankim crnim obrubom (bez zlatnog), jedan red iznad glave, tekst kako je napisan (naglasak velikim slovima), bez pozadine i animacije, traje dok se izgovara ta misao. Podrazumevano u presetu `note`. |
| 15. 12. 2026. | **Otvorena pitanja se rešavaju sa vlasnikom PRE rendera** (ne renderovati pa pitati), da render ne ide uzalud. |
| 15. 12. 2026. | BMI JE DOBAR, zvezdica: „nemaš ti toliko mišićne mase koliko imaš“ (01:08) znači „koliko MISLIŠ da imaš“. |
| 15. 12. 2026. | BMI JE DOBAR: domaći edit bez animacija i grafika; doterati glas za mreže, ukloniti udarce po laptopu samo ako ne kvari glas; povremene slike uz teme (npr. BMI kalkulator) koje ne zaklanjaju lice; snimak „bratića“ gore desno (48,4–64,3 s) ostaje slobodan; tekst sa zvezdicom (šta je zapravo mislio) na mestu koje vlasnik odredi. |
| 14. 12. 2026. | TOP 5 UPALA v3: bez belih/krem okvira oko slika i klipova; klasične fotografije mišića umesto anatomije; bez fade in/out (domaći stil); lista se ne sklanja ni kad demonstrira; izbaciti deo posle trbušnjaka (da upale ne treba juriti), odmah „Rekao sam svoje“ sa krupnim kadrom lica bez prelaza; ceo snimak malo ubrzati uz očuvanu visinu glasa (izabrano 1,1×). |
| 14. 12. 2026. | TOP 5 UPALA v1 „odlično“. v2: primer slike za svaki mišić; mini klipovi (gif) pingvina i Čarlija Čaplina kako hodaju; na „Rekao sam svoje“ zum na lice; klip se završava čim završi tu rečenicu. |
| 14. 12. 2026. | TOP 5 UPALA: domaći, prost edit bez zvučnih efekata. Na „Svi mi mrzimo upale“ samo snimak; kad se pomeri udesno, naslov „Top 5 najgorih upala“ gore i ispod lista 5, 4, 3, 2, 1 (brojevi izlaze jedan za drugim); kad spomene upalu, upiše se na svoje mesto; sve nestaje na „Rekao sam svoje“. Transkript preko Whisper turbo na CUDA. |
| 08. 12. 2026. | UMRECES v1 → v2: manji tekst; bez animacija na slikama i tekstu; slika veća, ravna, bez okvira; bez zvučnih efekata; na poslednjem rezu kartica mora da prati DaVinci flash tranziciju snimka (isto vreme i isti izgled). Cenzura u ovom klipu nije potrebna. |
| 08. 12. 2026. | UMRECES (mem, uglavnom urađen u DaVinciju): za svaki rez slika pri dnu + natpis iznad: Brza hrana, Alkohol, Cigare (tri „Ajde, nećeš da umreš“), Merenje hrane, Teretana, Veštački zaslađivači (zero sok). Zaslađivači: natpis i slika uskoče i sklone se pre slike starca iz DaVincija (~15–16 s), pa se vrate i utihnu u drugom delu reza. |
| 07. 12. 2026. | TRBUSNJACI PARODIJA: „utrostručiti“ znači trostruko bolji/brži rezultati, pa animacija rezultata, ne tri iste slike. Početak drugog klipa (kašika, jelo) ostaje sa originalnim zvukom da se jasno vidi i čuje da jede; ostale pauze utišane. |
| 07. 12. 2026. | TRBUSNJACI PARODIJA v2 odobrena („odlično“); jedino ukloniti mljackanje između govora u drugom klipu (jede namerno, radi „relatable“ radnje). |
| 07. 12. 2026. | TRBUSNJACI PARODIJA v1 → v2: ne zaokruživati trbušnjake; pozadinska muzika vezana za temu (izabran gym phonk, fitnes mem žanr); više dinamike, da izgleda kao da je radio profesionalni animator. |
| 07. 12. 2026. | TRBUSNJACI PARODIJA: prvi klip (do „utrostru-“) parodija clickbait uvoda: što dinamičnije, intenzivna muzika, slika sa trbušnjacima uleti zdesna i lebdi, bez zumova (kadar je namešten u DaVinciju). Na rezu se sve naglo prekida; drugi klip bez obrade osim CTA: mini zlatni swipe s leva na desno sa „RUTINA“ pod navodnicima iznad glave (sme preko gornjeg dela glave), u sigurnoj zoni IG i TikTok, nestaje pre „rekao sam svoje“. Selfi sme da se obradi (ekspozicija, senke, filteri) da bude upečatljiviji. |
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
| 25. 12. 2026. | DEBLJI SI NEGO ŠTO MISLIŠ (v3) | uvod `zoomin` 1,09× uz levu ivicu (lice oko 50 px desnije), sledeći zum `from` 1,09; `quiet` i oko taglinea, `audio.denoise` 12, `bgmusic` `fadeOut` 0,8 | čeka pregled; prethodni: `izlaz/edit-v2.json` |
| 25. 12. 2026. | DEBLJI SI NEGO ŠTO MISLIŠ (v2) | reakcija 0,4 s ranije (zvuk laptopa u snimku kasni za slikom), okvir 572×1050 sa `zoom` 1,1, kraj reakcije na space (13,9 s), `quiet` do prve reči, `bgmusic` od 13,9 s, `zoomin` 2,1× na taglineu; 0:34,7 | čeka pregled; prethodni: `izlaz/edit-v1.json` |
| 25. 12. 2026. | DEBLJI SI NEGO ŠTO MISLIŠ (v1) | izvor 9:38 → 0:35 (`poslednji-pokusaj.mov` = 512–563 s sirovog snimka); `broll` sa `box` ×2, `sfx` zvuk reakcije (−4 dB, govor utišan ispod), `note` ×2, `zoomin` 1,75× sa `track`, `bgmusic` od 16,0 s, `subs` sa `hl` | reakcija usklađena sa zvukom laptopa u snimku (start 513,5 s); čeka pregled |
| 24. 12. 2026. | NIJE TVOJ POSAO (v4) | kao v3, `speed` 1,1 (58,9 s), `bgmusic` od 2,0 s, `emoji-uvela-ruza-obrub.png` | 0 dupliranih frejmova; čeka pregled |
| 24. 12. 2026. | NIJE TVOJ POSAO (v3) | kao v2, `bgmusic` `vol: -3`, `note` sa `emoji` (nov parametar, Noto Emoji), `zoomin` `ramp: 0` | čeka pregled |
| 24. 12. 2026. | NIJE TVOJ POSAO (v2) | kao v1, izgovorena reč #FFD84D umesto #DEAE45 | čeka pregled |
| 24. 12. 2026. | NIJE TVOJ POSAO (v1) | sirov snimak 2:22 → 1:04,9 (`remove` ×22); `note` 0–5,4 s (`blink: 3`), `bgmusic` od 5,4 s, `subs` sa `hl` (42 reda, y 1472), `swipetag` 58,6–63,9 s, `zoomin` 1,25× od 64,0 s; `audio` bez `knocks` | provera ✓, −14,1 LUFS; izbačeno i 83–97 s izvornika (ponavlja 61–70 s) |
| 23. 12. 2026. | KAKO SE ZAGREVATI (v6) | kao v5, `note` „***25kg“ 78 px desno iznad tega (x 766, y 486), 31,7–34,9 s | `izlaz/edit-v5.json` = prethodna |
| 23. 12. 2026. | KAKO SE ZAGREVATI (v5) | kao v2 + `note` „*zapravo 25 kg“ 31,7–34,9 s ispod titla (44 px, y 1474) | provera ✓, bez AI glasa |
| 23. 12. 2026. | KAKO SE ZAGREVATI (v4) | kao v3 AI, `glas-ispravka/glas-ai-2.wav` | v3 je prekidala muziku na umecima: umetak uvek mora da ima muziku/prostor iz istog kadra ispod |
| 23. 12. 2026. | KAKO SE ZAGREVATI (v3) | kao v2, `audio.src` iz `glas-ispravka/` (ispravljen glas), dva titla izmenjena | provera ✓; `izlaz/edit-v3-svoj.json`, `izlaz/edit-v3-ai.json` |
| 23. 12. 2026. | KAKO SE ZAGREVATI (v2) | kao v1 + `subs` (44 reda, 44 px, y 1420); tekst iz Whisper-a ručno ispravljen | `izlaz/edit-v1.json` = prethodna verzija |
| 23. 12. 2026. | KAKO SE ZAGREVATI (v1) | `note` 0–4,6 s (58 px, `upper`, 3 reda, `blink: 3`); `audio` sa `src` (WAV), `bed: 8`, bez `knocks` | provera ✓, SSIM 0,9924 |
| 18. 12. 2026. | TRENING ZA PSIHU (v2) | `note` 0–11,0 s (36 px, jedan red, centriran, y 720, `allowFace`: lint hvata lažno lice na 2,0 s); `zoomin` 1,6× sa `track` (10 tačaka 11,0–13,1 s), `ramp` 0,35, `rampOut` 0,5, do 13,6 s | provera ✓, SSIM 0,9920 |
| 18. 12. 2026. | TRENING ZA PSIHU (v1) | `note` 0–15,9 s (32 px, 2 reda, x 215, y 330, levo od glave, `allowFace` jer lint gleda raspon lica kroz 16 s); `zoomin` 1,8× ka ruci (cx 0,52, cy 0,92) 12,3–15,3 s, `ramp` 0,45, `rampOut` 0,5; `audio` bez `knocks` | provera ✓, SSIM 0,9922; tekst levo izlazi malo iz sigurne zone (x 37) |
| 17. 12. 2026. | POGRESNA PITANJA (v4) | kao v3, natpis na uvodu trepne 3 puta (`blink: 3`, 0,3 s vidljiv / 0,15 s sakriven), pa stoji do 4,7 s | provera ✓, SSIM 0,9935 |
| 17. 12. 2026. | POGRESNA PITANJA (v3) | kao v2 + `note` 0–4,7 s „Zbog ovoga ne možeš ostvariti fitnes ciljeve!“ (58 px, `upper`, 2 reda, y 420, iznad glave); muzika preko `bgmusic` | provera ✓, SSIM 0,9935 |
| 17. 12. 2026. | POGRESNA PITANJA (v2) | kao v1, bez 3 slike (tanjir, cilj, planer); slike veće (w 320–520, `allowFace`, malo preko vrha glave); haljina Pexels 1144836 (uska crvena midi); swipetag `„RUTINA“` + `sub` „u DM ili u komentar“, centriran | render 105 s, SSIM 0,9935, provera ✓ |
| 17. 12. 2026. | POGRESNA PITANJA (v1) | `audio` (glas, bez udaraca, −14 LUFS); music −21,6 dB bez duck-a od „DOLAZE“ 4,7 s (fade in 1,5 s); image `plain`×11 iznad glave (Pexels: vatromet, Božić, trbušnjaci, haljina, odelo, prazan tanjir, cilj, obroci, čučanj, stariji sa tegovima, nedeljni planer); swipetag „RUTINA“ 85,5–88,9 s | render 219 s, SSIM 0,9935, provera ✓; izlaz −14,7 LUFS |
| 15. 12. 2026. | BMI JE DOBAR (v1) | `audio` (knocks auto, glas, −14 LUFS); image `plain`×7 iznad glave (kategorije, tanjir, čaša, mišići, stomak, ogledalo, kalkulator 21,5), ništa 48,4–64,3 s | provera ✓, SSIM 0,994; slike Pexels + 2 sopstvene kartice |
| 15. 12. 2026. | BMI JE DOBAR (v2) | + `note` 68,4–72,7 s: „*Nemaš toliko mišićne mase koliko MISLIŠ da imaš“ (MISLIŠ zlatno), iznad glave | provera ✓, SSIM 0,994 |
| 15. 12. 2026. | BMI JE DOBAR (v3) | `note` mala (33 px), bela, jedan red, tekst kako je napisan (`upper: false`, `oneLine`) | provera ✓, SSIM 0,994 |
| 14. 12. 2026. | TOP 5 UPALA (v4) | isto kao v3, ali bez seckanja: nov izvor (ulazni `-r 30`, 0 duplih frejmova), ubrzanje sa interpolacijom pokreta; slike i mini klipovi suženi na 290 px (nova analiza lica) | SSIM 0,9903, provera prošla; 3353 frejma, 0 duplih; 1:51,8; čeka pregled |
| 14. 12. 2026. | TOP 5 UPALA (v3) | speed 1,1; remove 23,52–33,82, 132,30–146,20, 147,15–kraj; ranklist do 110,9 s (bez hide); image `plain`×5 (Pexels 8874441, 13965339, 27894872, 19722966, 27875415); broll box bez ruba i fade-a; zoomin 1,4 `ramp: 0` od frejma 3327 | SSIM 0,9903, provera prošla; 1:51,8; čeka pregled |
| 14. 12. 2026. | TOP 5 UPALA (v2) | v1 + image×5 (anatomija, 316 px, levo ispod liste, 4 s od pomena), broll box pingvin 35,3–37,2 i Čaplin 37,2–41,6 (316×420), zoomin 1,4 135,9 s do kraja; `remove` 147,15 s do kraja | render 227 s, SSIM 0,9905, provera prošla; trajanje 2:16,9; čeka pregled |
| 14. 12. 2026. | TOP 5 UPALA (v1) | ranklist 2,8–135,9 s (Ramena 7,2, Listovi 25,35, Leđa 48,05, Kvadriceps 72,1, Trbušnjaci 94,9; lista sklonjena 111,9–115,1 dok se naginje ulevo); `remove` 23,52–33,82 s | render 432 s, SSIM 0,9904, provera prošla; čeka pregled |
| 08. 12. 2026. | UMRECES (v2) | memecard×7 statične (820×500, natpis 84 px); zaslađivači 14,0–15,83 s i 16,3–26,3 s sa izmerenim flashom, kraj `fadeOut` 0,4 s; bez zvukova i cenzure | render 326 s, SSIM 0,9936, provera prošla; čeka pregled; u opis isto kao v1 |
| 08. 12. 2026. | UMRECES (v1) | memecard×7 (brza hrana, alkohol, cigare, merenje hrane, teretana, zaslađivači 14,0–14,85 s `pop` izlaz i 17,2–26,3 s `fade`), pop×7, crowncensor + bip na psovku 19,8–20,6 s | render 148 s, SSIM 0,9936, provera prošla; čeka pregled; u opis: mosespreciado (CC BY 2.0), m_shipp22 (CC BY 2.0), Dvortygirl (CC BY-SA 2.0), JeepersMedia (CC BY 2.0) |
| 07. 12. 2026. | TRBUSNJACI PARODIJA (v4) | kao v3, bez kopija slike; `growth` (3 stuba + strelica naviše) levo od slike na 6,43–7,233 s + whoosh naviše; `quiet` bez 7,23–10,74 s (kašika ostaje) | provera prošla; čeka pregled |
| 07. 12. 2026. | TRBUSNJACI PARODIJA (v3) | kao v2 + `quiet`: 17 pauza u drugom klipu utišano (7,23–10,74 s žvakanje pre govora i pauze između rečenica), prelaz 30 ms | govor nepromenjen (±0,1 dB), pauze sa −43…−66 na ispod −110 dB; provera prošla; čeka pregled |
| 07. 12. 2026. | TRBUSNJACI PARODIJA (v2) | 0–7,233 s u ritmu muzike (121 BPM, drop na 0,02 s): flash×4 (2 bleska, 2 light leak), speedlines×4 (puls u ritmu), badge „0→60 DANA“ (prsten, čestice, whip ulevo), flycard (ulet sa tragom, gnječenje, sjaj na „trbušnjake“, bez kruga; 3 kopije na „utrostru-“), badge „1 TRIK“ → slot „×3“, glint, 22 zvuka; muzika Harry Spotter tvrdo sečena; swipetag „RUTINA“ ostaje | render 108 s, SSIM 0,9899, provera prošla; čeka pregled; u opis: muzika „Harry Spotter“, Alexi Action (CC BY 3.0) |
| 07. 12. 2026. | TRBUSNJACI PARODIJA (v1) | 0–7,233 s: muzika Dubstep drop (CC0) tvrdo sečena na rezu, speedlines×3, slam „60 DANA“, „1 TRIK“, „×3“, flycard (obrađen selfi, zraci, krug + strelica na trbušnjacima, 3 kopije na „utrostru-“), glint na prstu, 14 zvukova; 49,3–52,4 s swipetag „RUTINA“ + tih swipe | render 265 s, SSIM 0,9899, provera prošla; čeka pregled; u opis: ništa (sve CC0) |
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

### 25. 12. 2026.

- **`arhiva/`**: `render` i `export` sami čuvaju `edit.json` kao `arhiva/<klip>.json`; `edit.json` iz radnih fascikli više nije u repou. Vraćeno 5 starijih klipova (4 iz git istorije, NIJE TVOJ POSAO iz korpe). Fajlovi: `rkv.mjs`, `.gitignore`.
- **`docs/Pristupi.md`**: pristupi po situacijama i šta drugom računaru treba, a nije u repou. Nove skripte `lib/whisper_reci.py` (prepis sa vremenima reči) i `lib/usaglasi.py` (početak klipa sa laptopa po zvuku). Repo je javan, zato pozadinska pesma nije u njemu.
- **`audio.denoise`** (afftdn pre EQ-a, sa ispravkom kašnjenja od 25 ms), **`zoomin` `from`** (nastavak na prethodni zum bez skoka) i `track` koji van tačaka miruje kao konstanta. Pauze koje ostaju u klipu (npr. oko taglinea) idu u `quiet`, jer kompresija u njima diže šum. Fajlovi: `lib/voice.mjs`, `lib/graph.mjs`, `presets/zoomin.mjs`.
- **`broll`: `zoom`** (uvećanje sadržaja unutar okvira, isečak po `focus`). Za mini klip koji treba da bude krupniji bez šireg okvira. Fajlovi: `lib/graph.mjs`, `presets/broll.mjs`.
- **`zoomin` `track` sa nepomičnom tačkom** se piše kao konstanta: dug zbir po frejmovima je obarao zoompan na zumu dužem od oko 7 s. Tako se govornik van sredine kadra dovodi ka sredini (`track: [[t, 0.714, 0.5]]`). Fajl: `lib/graph.mjs`.
- **Dug sirov snimak sa telefona:** prosek je 30,012 fps, pa svođenje celog snimka (ulazni `-r 30`) posle 9 min pomera sliku oko 0,2 s u odnosu na zvuk. Zato se prvo iseče potreban deo (`-ss`, `setpts=N/30/TB`, `-fps_mode passthrough`) i on je `input`.

### 24. 12. 2026.

- **Nova komanda `export <klip>`**: master skoro bez gubitka (`.kes/master.mov`), pa iz njega Instagram (H.264 do 20 Mbps, nikad preko 25; AAC 128k) i TikTok (H.264 do 35 Mbps; AAC 320k); bez edit lista, closed GOP, faststart. Fajlovi: `lib/export.mjs`, `lib/graph.mjs` (mode `master`), `rkv.mjs`.
- **Brže ubrzavanje**: `lib/speedup.mjs` ne interpolira delove koje `remove` izbacuje (samo ih prepiše); keš zato zavisi i od `remove`, stari keš i dalje važi. Fajlovi: `lib/speedup.mjs`, `lib/project.mjs`.
- **`note` sa `emoji`** (PNG iza poslednje reči) i `subs` `hlColor`. Fajlovi: `presets/note.mjs`, `presets/subs.mjs`.
- **`subs` sa `hl: true`**: izgovorena reč je zlatna; red dobija 4. član sa počecima reči. Za klip „NIJE TVOJ POSAO“, na zahtev vlasnika. Fajl: `presets/subs.mjs`.

### 23. 12. 2026.

- **Nov preset `subs`**: mali titlovi u jednom redu za klip bez DPX Captions izvoza, samo na zahtev vlasnika. Smena reda ide na ceo frejm (zamućenje u pokretu je mešalo dva reda). Fajl: `presets/subs.mjs`.
- **`audio.src`** (zaseban izvoz zvuka umesto zvuka iz videa; ne ide uz `quiet`, `remove`, `speed`) i ručni prelom reda `\n` u `note`, za klip „KAKO SE ZAGREVATI“. `audio.bed`: blag gate pre kompresije, da tiha muzika iz snimka ne poraste u pauzama. Fajlovi: `lib/project.mjs`, `lib/voice.mjs`, `presets/note.mjs`.

### 18. 12. 2026.

- **`zoomin`: `track`** (praćenje tačke): `[[t, cx, cy], ...]` u sekundama klipa, centar isečka ide glatko kroz tačke (Catmull-Rom, uzorak na 2 frejma, zbir linearnih delova u izrazu za zoompan), ograničen na kadar. Za zum koji prati ruku. Fajlovi: `lib/graph.mjs` (`trackPath`), `presets/zoomin.mjs`.
- **`note`: `x`** (centar bloka po širini, podrazumevano 540) i **`zoomin`: `rampOut`** (glatko vraćanje na ceo kadar na kraju efekta, smoothstep). Za TRENING ZA PSIHU: natpis levo pored glave, zum na ruku pa nazad. Fajlovi: `presets/note.mjs`, `presets/zoomin.mjs`, `lib/graph.mjs`.

### 17. 12. 2026.

- **`note`: treptanje** (`presets/note.mjs`, `blink`, `blinkOn`, `blinkOff`): natpis vidljiv od prvog frejma, trepne N puta, pa stoji. Na traženje vlasnika, da natpis na uvodu privuče pažnju.
- **Nov preset `bgmusic`** (`presets/music.mjs` sada izvozi `music` i `bgmusic`) + `assets/zvuk/pozadina.mp3` (Sutekimeppou −21,6 dB, 320 kbps). Zašto: vlasnik ne želi da se jačina podešava u svakom klipu. POGRESNA PITANJA prebačen na `bgmusic`, zvuk identičan (−14,74 LUFS, pauza −32,9 dB).
- **`swipetag`: centriranje i drugi red** (`presets/swipetag.mjs`). Traka sa skosom je bila 17 px desno od sredine (skos nije bio uračunat); sada je cela traka centrirana na 540. Novo `sub` (+ `subSize`, podrazumevano 44): manja navy traka ispod, isto brisanje sa kašnjenjem 0,12 s.
- **POGRESNA PITANJA v1** (`edit.json`, slike `assets/slike/pitanja-*`, muzika `assets/zvuk/muzika-sutekimeppou.mp3`, izvori u `assets/izvori.json`). Muzika −21,6 dB umesto −25: glas se ovde podiže za ~3,5 dB (−17,5 → −14 LUFS), pa je odnos glas/muzika isti kao −25 dB u DaVinciju. Kadar je vrlo krupan: slike u krupnim kadrovima (27, 43, 53 s) idu `allowFace` malo preko vrha kose, ne preko lica.

### 15. 12. 2026.

- **Nov preset `note`** (`presets/note.mjs`): napomena sa zvezdicom, samo tekst (Inter Black beli, crni obrub, `hl` reči zlatno), bez pozadine i animacije. Prvi put u BMI JE DOBAR v2. Dodato `oneLine` i `upper`; vlasnikov stil (malo, belo, jedan red) je sada podrazumevan.
- **`audio` u `edit.json`: doterivanje glasa i uklanjanje udaraca.** Novi `lib/voice.mjs` (EQ, de-esser, kompresija, loudnorm u dva prolaza) i `lib/knocks.py` (torchaudio HDemucs odvoji glas, oduzima se ne-glas deo samo kad je glas tih). Udarci preko govora se NE diraju: Demucs i T, P, B stavlja u „bubnjeve“, pa bi govor otupeo. Povezano u `lib/project.mjs` posle `quiet`; spisak u `izlaz/_udarci.json`.
- **BMI JE DOBAR v1**: `edit.json`, slike `assets/slike/bmi-*` (izvori u `assets/izvori.json`).

### 14. 12. 2026.

- **Seckanje (vlasnik: „laguje za nijansu“).** Glavni uzrok: svođenje telefonskog HEVC snimka sa rotacijom izlaznim `-r 30 -fps_mode cfr` (i sa `setpts=N/30`) duplira ~40 % frejmova i izbacuje prave (v1–v3: 108 duplih od 280 frejmova; sirov snimak 0). Rešenje: ulazni `-r 30 -i` u `conformedSource` (0 duplih). Drugi uzrok: `speed` 1,1 sa `fps=30` izbacivao svaki 11. frejm; sada `lib/speedup.mjs` (interpolacija pokreta) i pre `remove`. Stapanje frejmova (`framerate`) odbačeno: dvostruka slika pri brzom pokretu ruke. Duplikate meriti izvlačenjem frejmova u PNG (`tblend` + `signalstats` daje lažne rezultate).

- **`speed`, `image plain`, trenutni zum.** `lib/project.mjs` (`spedSource`): ubrzanje celog klipa (setpts + atempo) posle `remove`. `presets/image.mjs`: `plain`. `lib/graph.mjs`: `zoomin` sa `ramp: 0` je uvećan od prvog frejma. Anatomske slike mišića obrisane (zamenjene Pexels fotografijama, `assets/izvori.json`).

- **`zoomin`, mini b-roll, kraj klipa.** `presets/zoomin.mjs` (kind `punch`, `dir: in`; `lib/graph.mjs` uveća ka tački cx/cy i drži, radi i do samog kraja klipa). `broll` + `box`: klip u okviru sa krem rubom, lint lica i titlova u `lib/timeline.mjs`. `lib/project.mjs`: `remove` do kraja izvora ne pravi prazan poslednji deo.

- **Preset `ranklist` + sirov telefonski ulaz (klip TOP 5 UPALA).** `presets/ranklist.mjs`: rang lista sa upisivanjem stavki na citat i `hide` prozorima; `lib/timeline.mjs` rešava `items[].at` i za `ranklist`. `lib/project.mjs` (`conformedSource`): snimak sa rotacijom ili van 1080×1920 / 30 fps se jednom svodi u keš (x264 crf 10), pre `remove`.

### 08. 12. 2026.

- **`memecard` prepisan (UMRECES v2).** Statična kartica bez okvira; parametar `flash`: tabela po frejmu [frejm, udeo kartice, udeo drugog kadra, belina]. DaVinci flash nije čist dip u belo nego pretapanje + dodata belina, pa je tabela izmerena regresijom Y ravni (snimak = a·kadar pre + c·kadar posle + b); kartica dobija providnost a/(a+c) i boju (a+c)·RGB + b (feColorMatrix u sRGB), što daje isti izgled kao snimak ispod.
- **Preset `memecard` + klip UMRECES.** `presets/memecard.mjs`: slika pri dnu (y 1425, 640×410, isečak po `focus`) i natpis iznad (Inter Black, crni obrub; dva reda kad bi jedan bio sitan), pop ulaz sa belim bleskom, izlaz `cut`/`pop`/`fade`. Klip nema titlove ni `.dpxproj`, pa su vremena iz Whisper-a (vreme reči kasni ~0,3 s, granice psovke iz jačine zvuka) i `scdet` rezova; slika starca iz DaVincija: pretapanje 14,93–17,27 s. Lint lica za dve duže kartice je preoštar (unija okvira sa vratom), pa `allowFace` posle provere na pregledu.

### 07. 12. 2026.

- **Preset `growth`** (`presets/growth.mjs`): grafikon rasta za „trostruko bolje/brže“; okvir za proveru lica = vrhovi tačaka strelice − 34 px (glava strelice).
- **`quiet` (čišćenje pauza govora).** `lib/quiet.mjs`: delovi zvuka iz `edit.json` `quiet.ranges` se meko (jednaka snaga, 30 ms) pretope u tišinu ili u zvuk prostorije iz `quiet.tone`; WAV u `.kes/`, `lib/project.mjs` (`p.audioFile`) i `lib/graph.mjs` ga koriste umesto zvuka ulaza. Granice: zvučni govor (autokorelacija 70–400 Hz) + rezerva za bezvučne suglasnike, provereno na spektrogramu. Zvuk prostorije iz pauza ovog klipa je imao slabe klikove koji se u petlji čuju, pa je ovde tišina (šum pauza je ~−70 dB).
- **TRBUSNJACI PARODIJA v2 (motion dizajn).** Nov `lib/fxkit.mjs` (puls u ritmu `beatPulse`/`gridOf`, rafal čestica `burst`, sjaj `shine`); novi preseti `badge` i `flash`; `flycard`: `inDur`, trag, gnječenje, naglasak + sjaj na beats[0] (krug samo ako je zadat), čestice, zraci pulsiraju u ritmu; `speedlines`: `bpm`/`beat0`. Muzika: gym phonk „Harry Spotter“ (Wikimedia Commons, CC BY 3.0) od drop-a (`start` 15,54 s), −24 dB jer je numera −4 LUFS. Openverse pretraga zvukova ima ograničenje 8 s, pa je muzika tražena direktno preko API-ja.
- **Klip TRBUSNJACI PARODIJA + 5 novih preseta.** `presets/flycard.mjs`, `slam.mjs`, `glint.mjs`, `speedlines.mjs` (linije su `dim` + `clean: false`, pa titlovi ostaju), `swipetag.mjs`. Selfi obrađen skriptom `TRBUSNJACI PARODIJA/izlaz/obrada-selfija.py` (maska tela SAM, jasnoća srednjih oblika, senke, toplije, tamnija zamućena pozadina, blag zlatni sjaj, vinjeta); original ostaje netaknut. Muzika i zvuci posle reza: `until`/`trim` tačno na 7,233 s.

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
