# Trezvenoumlje: javni sajt

Statički sajt centra Trezvenoumlje (Astro). Sadrži usluge, programe, priče, članke, knjige, tim, medije, najčešća pitanja i kontakt (telefon, Viber, e-mail; forma za upit postoji samo u dev pregledu dok ne dobije server). Sajt radi i bez JavaScript-a, ne šalje zahteve ka trećim stranama pri učitavanju, a video se učitava tek posle klika.

## Pokretanje

Potreban je Node 22.19 ili noviji (vidi `.nvmrc`).

```bash
npm install
npm run dev       # lokalni razvoj
npm run verify    # provere tipova, jedinični testovi i testovi u pregledaču
```

`npm run verify` traje nekoliko minuta jer pokreće i testove u pregledaču (Playwright, desktop i mobilna širina). Pre prvog pokretanja potrebno je jednom: `npx playwright install chromium`.

## Gde je sadržaj

Sav sadržaj je u `src/content/<kolekcija>/`:

- `usluge/` usluge centra
- `programi/` programi
- `ciljneGrupe/` stranice po ciljnim grupama
- `b2b/` ponuda za organizacije
- `clanci/` članci (blog)
- `knjige/` knjige
- `tim/` članovi tima
- `mediji/` medijska pojavljivanja
- `edukacije/` realizovane edukacije (paneli, predavanja)
- `pitanja/` najčešća pitanja
- `nedelje/` sadržaj po nedeljama
- `price/` priče („Pričamo priču“)
- `pravno/` pravne stranice
- `podesavanja/` opšti podaci o sajtu (kontakt, adresa, društvene mreže)

Svaki unos ima polje `status`:

| Status | Dev pregled | Produkcija |
|---|---|---|
| `nacrt` | vidljiv, označen | sakriven |
| `pregled` | vidljiv, označen | sakriven |
| `objavljeno` | vidljiv | vidljiv i može u indeks |

## Dodavanje i izmena sadržaja

Jedan unos je jedan fajl u `src/content/<kolekcija>/`: `.json`, a za `clanci` i `pravno` `.md` (polja su na vrhu fajla između dve linije `---`, tekst ispod njih). Novi unos se najlakše pravi kopiranjem postojećeg fajla iz iste kolekcije.

### Opšta pravila

- Svaki unos mora da ima `status`: `nacrt`, `pregled` ili `objavljeno` (izuzetak je `podesavanja`).
- `slug` je deo adrese: mala slova latinice bez dijakritika, cifre i crtice (`kako-porodica-prepoznaje-problem`). Mora biti jedinstven u svojoj kolekciji. Rezervisane reči: u `clanci` `tema` i `rss.xml`; u `pravno` nazivi glavnih stranica (`kontakt`, `usluge`, `programi`, `organizacije`, `resursi`, `knjige`, `o-nama`, `pricamo-pricu`, `cesta-pitanja`, `dr-dragan-vukadinovic`, `404`).
- Sav tekst je na latinici; ćirilica obara build.
- Slike su `.webp` fajlovi u `src/assets/img/`, a u unosu se navodi samo ime fajla (`clanak-porodica.webp`). Uz sliku članka obavezan je `slikaAlt`, kratak opis slike za čitače ekrana.
- Vrednost u uglastim zagradama, na primer `[TELEFON]`, znači „još nije popunjeno“. U dev pregledu je označena, a produkcijski build pada dok ijedna takva vrednost postoji na vidljivoj stranici.
- `id` pitanja (`pitanja`) i `id` priča i njihovih pitanja (`price`, `nedelje`) su trajni: ne menjaju se, ne prenumerišu i ne koriste ponovo za drugi sadržaj.

Polja zajednička kolekcijama iz tabela ispod (osim `pitanja` i `podesavanja`):

| Polje | Obavezno | Značenje | Primer |
|---|---|---|---|
| `status` | da | faza objave | `nacrt` |
| `seo` | ne | izuzeci za pretraživače: `naslov`, `opis`, `slika`, `noindex` | `{ "noindex": true }` |
| `pravnaNapomena` | ne | pravna napomena uz tekst unosa | `[Pravna napomena]` |

### `clanci` (članci, `.md`)

| Polje | Obavezno | Značenje | Primer |
|---|---|---|---|
| `naslov` | da | naslov članka | `Kako porodica prepoznaje problem` |
| `slug` | da | adresa: `/resursi/<slug>/` | `kako-porodica-prepoznaje-problem` |
| `autor` | da | potpis autora | `[Autor]` |
| `recenzent` | ne | ko je uradio stručni pregled | `[Recenzent]` |
| `kategorija` | da | jedna od: `zavisnosti`, `porodica`, `mladi`, `oporavak`, `radno-mesto`, `pravni-sektor`, `zdravi-stilovi-zivota` | `porodica` |
| `sazetak` | da | uvod ispod naslova, tekst kartice i opis za pretraživače | `Razgovor koji otvara vrata, umesto predavanja koje ih zatvara.` |
| `datum` | ne | datum objave | `2026-10-03` |
| `datumRevizije` | ne | datum poslednje revizije | `2026-11-15` |
| `slika` | ne | ime fajla slike | `clanak-porodica.webp` |
| `slikaAlt` | uz sliku da | opis slike | `razgovor u porodici` |

### `pitanja` (najčešća pitanja)

| Polje | Obavezno | Značenje | Primer |
|---|---|---|---|
| `status` | da | faza objave | `objavljeno` |
| `id` | da | trajna oznaka i sidro na stranici `/cesta-pitanja/#<id>` | `sta-ako-je-hitno` |
| `pitanje` | da | tekst pitanja | `Šta ako je situacija hitna?` |
| `odgovor` | da | tekst odgovora | `Centar nije hitna služba.` |
| `kategorija` | da | jedna od: `opste`, `porodica`, `mladi`, `posle-rehabilitacije`, `programi`, `organizacije`, `pravni-sektor`, `privatnost`, `pricamo-pricu` | `opste` |
| `redosled` | da | redni broj unutar kategorije | `3` |

### `usluge`

| Polje | Obavezno | Značenje | Primer |
|---|---|---|---|
| `naziv` | da | naziv usluge | `Preventivni rad sa mladima` |
| `slug` | da | oznaka usluge | `mladi` |
| `meta` | da | kratak red ispod naziva (trajanje, uslovi) | `45 min · uz saglasnost roditelja` |
| `opis` | da | opis usluge | `Rizici, donošenje odluka, vršnjački pritisak i zdrave alternative.` |
| `ciljneGrupe` | ne | slugovi iz `ciljneGrupe` na čijim se stranicama usluga prikazuje | `["mladi"]` |
| `prikazCene`, `cena` | ne | način prikaza cene (`tacna`, `od`, `na-upit`, `skriveno`) i njen tekst; bez odobrenja vlasnika ostaje `skriveno`, a `cena` se ne upisuje | `skriveno` |
| `redosled` | ne | redni broj u listi | `5` |

### `programi`

| Polje | Obavezno | Značenje | Primer |
|---|---|---|---|
| `naziv` | da | naziv programa | `Adiktologija u pravu` |
| `slug` | da | adresa: `/programi/<slug>/` | `adiktologija-u-pravu` |
| `publika` | da | kome je program namenjen | `Advokati` |
| `opis` | da | opis programa | `Razumevanje zavisnosti u pravnom kontekstu kroz edukaciju i stručni konsalting.` |
| `format` | ne | oblik rada, red „Format“ na kartici i stranici programa; izostavljeno, red se ne prikazuje (npr. dok broj susreta nije potvrđen) | `Konsultacije i obuke` |
| `ciljneGrupe` | ne | slugovi iz `ciljneGrupe` | `["porodice"]` |
| `prikazCene`, `cena` | ne | isto kao kod usluga | `skriveno` |
| `uIzradi` | ne | `true` dok program nije spreman (stranica se tada ne indeksira) | `false` |
| `kategorijaPitanja` | ne | kategorija pitanja prikazanih na stranici programa (podrazumevano `programi`) | `pravni-sektor` |
| `redosled` | ne | redni broj u listi | `5` |

### `knjige`

| Polje | Obavezno | Značenje | Primer |
|---|---|---|---|
| `naslov` | da | naslov knjige | `Pričamo priču` |
| `slug` | da | adresa: `/knjige/<slug>/` | `pricamo-pricu` |
| `autor` | da | autor | `[Autor]` |
| `godina`, `izdavac`, `isbn` | ne | bibliografski podaci; `isbn` se ne prikazuje na stranicama (ostaje u podacima za pretraživače) | `2026.` |
| `korica` | ne | ime fajla slike korice | `korica-knjige.webp` |
| `opis` | ne | kratak opis u jednoj rečenici (najbolje 50 do 160 znakova): prikazuje se ispod naslova i služi kao opis za pretraživače | `Pedeset priča u deset tema.` |
| `oKnjizi` | ne | odeljak „O knjizi“ na stranici knjige: lista pasusa (o čemu je knjiga, kome je namenjena) | `["Prvi pasus.", "Drugi pasus."]` |
| `nabavka` | ne | gde se knjiga nabavlja | `[Knjižara, izdavač ili upit centru]` |
| `nabavkaLink` | ne | adresa stranice na kojoj se knjiga naručuje (počinje sa `http://` ili `https://`); prikazuje se kao dugme „Naručite kod izdavača“ | `https://www.talijaizdavastvo.rs/korpa/` |
| `oznaka` | ne | kratka oznaka na kartici | `Novo · 2026.` |
| `spoljnaStranica` | ne | adresa sopstvene stranice knjige na sajtu, umesto `/knjige/<slug>/` | `/pricamo-pricu/` |
| `izdanje`, `format`, `cenaNapomena` | ne | redovi „Izdanje“, „Format“ i „Cena“ u prozoru „Kako do knjige“; `cenaNapomena` je napomena, ne iznos | `Verzija 1.2, 2026.` |
| `redosled` | ne | redni broj u listi | `1` |

### `tim`

| Polje | Obavezno | Značenje | Primer |
|---|---|---|---|
| `ime` | da | ime i prezime | `[IME I PREZIME]` |
| `slug` | da | oznaka člana | `psiholog` |
| `uloga` | da | uloga u centru | `Master psiholog, stručni saradnik` |
| `kratko` | da | jedna rečenica na kartici | `Radionice za mlade i roditelje, psihoedukacija, razvoj materijala.` |
| `bio` | da | biografija u prozoru člana | `[Kratka biografija]` |
| `zadaci` | da | lista zadataka u centru | `["Radionice za mlade i roditelje"]` |
| `napomena` | ne | napomena ispod biografije | `Prikazuje se tek kada se potvrdi pravni osnov angažmana.` |
| `fotografija` | da | ime fajla fotografije | `tim-psiholog.webp` |
| `oblik` | ne | `krug` (podrazumevano) ili `kvadrat` | `krug` |
| `zdravstvenaUloga` | ne | `true` ako je uloga zdravstvena (podrazumevano `false`) | `false` |
| `stranica` | ne | adresa stranice sa celom biografijom | `/dr-dragan-vukadinovic/` |
| `redosled` | ne | redni broj u listi | `2` |

### `mediji`

| Polje | Obavezno | Značenje | Primer |
|---|---|---|---|
| `naslov` | da | naslov emisije ili objave | `Kako se boriti protiv bolesti zavisnosti` |
| `slug` | da | oznaka unosa (isto kao ime fajla) | `kako-se-boriti-protiv-bolesti-zavisnosti` |
| `medij` | da | naziv medija, po želji i emisije | `TV Zona Plus · Iz jutra u dan` |
| `datum` | ne | datum ili godina, kao tekst; izostavlja se dok datum nije potvrđen | `23. 8. 2024.` |
| `youtubeId` | ne | oznaka YouTube videa od 11 znakova (ne cela adresa) | `AbCdEfGhIjK` |
| `pocetak` | ne | sekunda od koje video počinje (ceo broj, 0 ili više), kada je nastup deo dužeg snimka | `2141` |
| `slicica` | ne | kadar za karticu: `.webp` fajl sačuvan u `src/assets/img/` (ne adresa sa YouTube-a); bez njega kartica dobija opštu sliku | `mediji/kako-se-boriti-protiv-bolesti-zavisnosti.webp` |
| `link` | ne | adresa objave, počinje sa `http://` ili `https://` | `https://example.rs/emisija` |
| `opis` | ne | kratak opis, prikazan na kartici i u prozoru sa videom | `Studijski razgovor na temu…` |
| `redosled` | ne | redni broj u listi (podrazumevano `0`); isti brojevi se ređaju po naslovu | `2` |

### `edukacije` (realizovane edukacije)

Prikazuju se samo tekstom, bez fotografija, u odeljku „Realizovane edukacije“ na stranici Knjige i mediji, od najnovije ka starijoj. Novi događaj je novi `.json` fajl u `src/content/edukacije/`.

| Polje | Obavezno | Značenje | Primer |
|---|---|---|---|
| `naziv` | da | naziv događaja, bez navodnika (sajt ih dodaje) | `Nisi sam – Karavan oporavka` |
| `slug` | da | oznaka unosa (isto kao ime fajla) | `nisi-sam-karavan-oporavka` |
| `vrsta` | da | `panel` ili `predavanje` | `panel` |
| `mesto` | da | mesto održavanja | `Niš` |
| `datum` | da | dan održavanja, u obliku `GGGG-MM-DD`; na sajtu se ispisuje kao „18. novembar 2026.“ | `2026-11-18` |
| `status` | da | `nacrt`, `pregled` ili `objavljeno` | `objavljeno` |

### `pravno` (pravne stranice, `.md`)

| Polje | Obavezno | Značenje | Primer |
|---|---|---|---|
| `naslov` | da | naslov stranice | `Politika privatnosti` |
| `slug` | da | adresa: `/<slug>/` | `politika-privatnosti` |
| `datumIzmene` | ne | datum poslednje izmene | `2026-10-03` |

### `podesavanja` (jedan fajl, `sajt.json`; sva polja su obavezna osim `viber`, `facebookUrl` i `radnoVreme`, nema `status`)

| Polje | Značenje | Primer |
|---|---|---|
| `naziv`, `podnaslov`, `slogan` | ime centra, opis ispod imena i slogan na početnoj | `Trezvenoumlje` |
| `email`, `telefon` | kontakt podaci; veza „Pozovite“ bira broj u međunarodnom obliku (`064 …` postaje `+38164…`) | `[TELEFON]` |
| `radnoVreme` | nije obavezno: radno vreme, unosi se tek kada je potvrđeno. Kada postoji, prikazuje se na stranici Kontakt ispod sedišta i ulazi u strukturirane podatke (`openingHours`); dok ga nema, ne prikazuje se nigde | `ponedeljak–petak, 9–17 h` |
| `adresa` | poslovno sedište u obliku „ulica i broj, mesto (opština), Srbija“; na stranici Kontakt i u podnožju prikazuje se kao „Poslovno sedište: …“, a u strukturiranim podacima stranice Kontakt kao poštanska adresa | `Trstenička 14, Niš (Palilula), Srbija` |
| `viber` | nije obavezno: broj na koji je prijavljen Viber, u međunarodnom obliku (`+` i 8 do 15 cifara, bez razmaka). Kada postoji, na početnoj i na stranici Kontakt prikazuje se dugme „Pošaljite Viber poruku“, a u podnožju i meniju (na ekranima užim od 900 px) veza „Viber“ | `+381111234567` |
| `hitnaSluzba` | kome se javiti u hitnom slučaju, u obliku koji ide posle reči „pozovite“: napomena glasi „Ako je nečiji život ili zdravlje u neposrednoj opasnosti, pozovite …“ | `Hitnu pomoć na 194` |
| `poslovniPodaci` | poslovno ime, matični broj i PIB u podnožju (sedište je u polju `adresa`) | `[PUNI POSLOVNI PODACI POSLE REGISTRACIJE]` |
| `rokCuvanja` | cela rečenica o tome koliko se upiti čuvaju (prikazuje se samo uz formu, koja postoji samo u dev pregledu) | `Upite čuvamo onoliko koliko je potrebno da odgovorimo i dogovorimo saradnju, a zatim ih brišemo.` |
| `facebook` | tekst o Facebook stranici u podnožju; kada postoji `facebookUrl`, čita se samo čitačima ekrana kao naziv ikonice | `Facebook: Edukacija Trezvenoumlje` |
| `facebookUrl` | nije obavezno: adresa Facebook stranice centra, `https://www.facebook.com/<naziv>/` ili `https://www.facebook.com/profile.php?id=<broj>`. Kada postoji, u podnožju je umesto teksta Facebook ikonica sa vezom | `https://www.facebook.com/profile.php?id=61596610113845` |

### Objavljivanje

1. U unosu promenite `status` u `objavljeno`.
2. Pokrenite `npm run verify`. Ako sve prođe, izmena može na `main`.

### Dva upozorenja

- Greška u `ciljneGrupe`: build pada kada usluga ili program navede slug koji ne postoji u kolekciji `ciljneGrupe`. Slug koji postoji, ali je pogrešan, build ne može da prepozna: unos se tada tiho ne pojavi na stranici ciljne grupe kojoj je bio namenjen. Posle izmene proverite tu stranicu.
- `robots.txt` u podfolderu GitHub Pages (`/trezvenoumlje/robots.txt`) pretraživači ne čitaju. Dev pregled van pretrage drži `noindex` oznaka na svakoj stranici.

## Dev pregled i produkcija

Ponašanje određuju tri vrednosti okruženja: `SITE_ENV`, `SITE_URL` i `BASE_PATH`.

| | Dev pregled (GitHub Pages) | Produkcija (domen) |
|---|---|---|
| `SITE_ENV` | `preview` | `production` |
| `SITE_URL` | `https://<nalog>.github.io` | `https://trezvenoumlje.com` |
| `BASE_PATH` | `/trezvenoumlje/` | `/` |
| Indeksiranje | `noindex` na svim stranicama, `robots.txt` zabranjuje sve | dozvoljeno |
| Nacrti | vidljivi, označeni | sakriveni |
| Nepopunjeni podaci u zagradama | vidljivi, označeni | obaraju build |
| Traka „Dev pregled“ | prikazana | nema je |
| Forma na stranici Kontakt | prikazana (ne šalje podatke) | nema je; umesto nje direktan kontakt (poziv, Viber, e-mail) |

Push na `main` pokreće GitHub Actions: provere, testove u pregledaču, build i objavu na GitHub Pages. Testovi u pregledaču rade nad lokalnim buildom pod `/trezvenoumlje/`; ako se repozitorijum ikada preimenuje, treba uskladiti `BASE` u `playwright.config.ts`.

## Objava na domenu (Cloudflare)

Javni sajt na https://trezvenoumlje.com objavljuje se ručno na Cloudflare (Workers sa statičkim fajlovima). Podešavanje je u `wrangler.jsonc`: objavljuje se folder `dist/`, a domen i `www` poddomen su vezani za projekat. Objava ide u dva koraka:

```bash
SITE_ENV=production SITE_URL=https://trezvenoumlje.com BASE_PATH=/ npm run build
npx wrangler deploy
```

Pre objave pokrenite `npm run verify`. Pažnja: `verify` (i `npm run e2e`) ponovo pravi `dist/` u režimu dev pregleda, zato produkcijski build mora da bude poslednji korak pre `npx wrangler deploy`. GitHub Actions i dalje objavljuje samo dev pregled na GitHub Pages.

Produkcijski build namerno pada dok god je bilo koja vrednost u zagradama (na primer `[TELEFON]`) nepopunjena ili je neka pravna stranica još nacrt. Greška izlistuje sve takve slučajeve, pa se popune redom i build se ponovi.

## Pravila

- **Cene se ne upisuju u repozitorijum dok ih vlasnik ne odobri.**
- **Folder `design-source/` se nikada ne komituje.**
