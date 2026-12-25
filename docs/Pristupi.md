# Pristupi po situacijama

Kako se rešavaju situacije koje se ponavljaju, da rad na drugom računaru bude isti. Istorija odluka je u `MEMORY.md`, parametri u `node rkv.mjs fx <ime>`.

## 1. Stalna pravila vlasnika

| Situacija | Pristup |
|---|---|
| Kraj klipa | Tagline je uvek **„Rekao sam svoje.“** (nikad „sve“, i kad prepis tako kaže). Bez reza ispred, trenutan jači zum na lice (`zoomin`, `ramp: 0`), malo vremena posle. |
| Titlovi pravljeni ovde | Samo na traženje vlasnika: `subs` sa `hl: true` (izgovorena reč žuta), y 1472. Inače stižu upečeni iz DPX Captions. |
| Ispravka izgovorenog | `note` sa zvezdicom: mala, bela, jedan red, iznad glave, bez dodatnih parametara. Nikad u titlu. Bez AI glasa. |
| Natpis na uvodu | `note`, 58 px, velika slova, y 400, `blink: 3`. Samo kad ga vlasnik traži. |
| CTA | `swipetag` sa `„RUTINA“` pod navodnicima i `sub` „u DM ili u komentar“, tačno centrirano. |
| Muzika | `bgmusic` u svaki klip, od kraja uvoda, osim kad vlasnik kaže ne ili je muzika već u snimku. |
| Psovka | `crowncensor` + `sfx` `beep` sa `mute: true`. |
| Rezovi iz DaVincija | Bez tranzicija. Svaki klip treba da izgleda drugačije od prethodnog. |
| Slike u domaćem editu | Veće, smeju malo preko čela, bez okvira i animacije; samo uz konkretne predmete i scene. |
| Dizajn | Bez ukrasnih crtica i razdelnika. |
| Otvorena pitanja | Rešavaju se pre rendera; `preview` je dozvoljen. |

## 2. Sirov snimak sa više pokušaja

1. Prepis celog snimka: `python lib/whisper_reci.py <video> <klip>/izlaz/_whisper.json`. Dobar pokušaj je najčešće poslednji; potvrdi ga prepisom i kadrovima. Nejasna mesta ponovi sa `--model large-v3 --od S --do S`.
2. **Dug snimak se ne svodi ceo.** Prosečan fps telefona nije tačno 30, pa slika posle nekoliko minuta beži od zvuka (oko 0,2 s posle 9 min). Iseci deo i stavi ga kao `input`:

   ```
   ffmpeg -ss <od> -t <trajanje> -i <snimak> -vf "setpts=N/30/TB,scale=1080:1920:flags=lanczos,setsar=1" -fps_mode passthrough -c:v libx264 -preset fast -crf 9 -pix_fmt yuv420p -g 30 -colorspace bt709 -color_primaries bt709 -color_trc bt709 -color_range tv -c:a pcm_s24le -ar 48000 poslednji-pokusaj.mov
   ```

   Pre toga proveri da su razmaci frejmova u tom delu ravnomerni (`ffprobe -show_entries packet=pts_time`).
3. Pauze i ponovljeni počeci rečenice idu u `remove` (`silencedetect=n=-48dB:d=0.18`; oko 0,1 s vazduha sa obe strane). Od ponovljenih početaka ostaje poslednji, tečan.
4. Posle rezova ponovo prepiši spojen zvuk: hvata odsečene reči i daje vremena za `subs`.

## 3. Reakcija na klip (vlasnik gleda laptop)

Primer: `arhiva/DEBLJI SI NEGO STO MISLIS I IMAS MANJE MISICA NEGO STO MISLIS.json`.

- **Klip:** `broll` sa `box`, bez okvira, dole levo skoro uz ivicu, preko laptopa. `zoom` ga čini krupnijim kad okvir ne može šire. Ne sme preko lica ni kad se vlasnik nagne: proveri celu deonicu, ne jedan kadar.
- **Ivice:** Instagram i TikTok na visokim telefonima mogu da iseku bočne ivice, a opis pokriva dno. Bitan sadržaj klipa (čovek, tekst) drži dalje od ivica.
- **Vreme:** `python lib/usaglasi.py <snimak> <klip> <od> <do>` daje početak po zvuku. Zvuk laptopa ume da kasni za slikom, zato proveri i reakciju: obrva ide oko 0,25 s **posle** reza na koji reaguje.
- **Zvuk:** original klipa kroz `sfx` (−4 dB, `trim`), a snimak sobe ispod utišan (`quiet`).
- **Kraj reakcije:** klip nestaje tačno kad vlasnik klikne space, i kadar odmah ide na njega.
- **Vlasnik van sredine:** `zoomin` 1,75× sa `track: [[t, 0.714, 0.5]]` ga dovodi ka sredini.
- **Malo pomeranje u uvodu:** zum 1,09× uz suprotnu ivicu (obično pomeranje bi ostavilo praznu traku). Sledeći zum tada dobija `from: 1.09` i `track` koji kreće iz istog položaja, da nema skoka.
- **Dodatni primer:** kadar se vrati (`rampOut`), pa tek onda uđe drugi klip. `ss` podesi tako da preokret u klipu padne na ključnu reč.
- **Muzika i tuđi snimci:** upozori vlasnika da mreže mogu da utišaju zaštićenu pesmu i da autora treba označiti u opisu.

## 4. Pozadinski šum

- Šum se najviše čuje u pauzama koje **ostaju** u klipu (oko taglinea, posle uvoda), jer ga kompresija diže zajedno sa glasom. Te pauze idu u `quiet` (vremena su u konačnom klipu); ispod ostaje muzika.
- `audio.denoise: 12` blago skida stalan šum ispod govora, bez pomeranja glasa.
- `bgmusic` `fadeOut: 0.8` kad je kraj kratak, da muzika ne nestane pre poslednje reči.

## 5. Objava

`node rkv.mjs export <klip>` posle odobrenja, pa obe verzije na Drive: `CONTENT/<klip>/`.

**Posle objave vlasnik briše radnu fasciklu klipa** (snimci zauzimaju prostor). Zato `render` i `export` sami upisuju podešavanja u `arhiva/<klip>.json`, a taj fajl ide na GitHub odmah posle odobrenja. Radna fascikla nije u repou. Povratak na stari klip: napravi fasciklu, vrati snimke sa Drive-a i kopiraj `arhiva/<klip>.json` u nju kao `edit.json`.

## 6. Šta drugom računaru treba, a nije u repou

- **Pozadinska muzika** (repo je javan, a pesma je autorsko delo): kopiraj `assets/zvuk/pozadina.mp3`, ili ga napravi iz originala:
  `ffmpeg -i "<Sutekimeppou>.mp3" -af volume=-21.6dB -b:a 320k assets/zvuk/pozadina.mp3`
- **Snimci klipova:** sa Drive-a (`CONTENT/<klip>/`) u fasciklu klipa, pod imenima iz `edit.json`. Za klip iz tačke 3: fajl od 2,2 MB je `reakcija-1.mp4`, od 1,7 MB `reakcija-2.mp4`, a `poslednji-pokusaj.mov` se pravi komandom iz tačke 2 sa `-ss 512 -t 51` iz `video_20261222_130509.mp4`.
- **Skinute slike i b-roll:** izvori su u `assets/izvori.json`.
- **Python:** `pip install openai-whisper torch torchaudio numpy` (CUDA verzija `torch` za grafičku).
