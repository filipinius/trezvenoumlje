# Trezvenoumlje – javni sajt (projekat A): dizajn

Datum: 3. oktobar 2026.
Izvor dizajna: Design canvas „Trezvenoumlje – projektni dosije" (14 artborda, dosije v2.0).

## 1. Cilj

Javni prezentacioni sajt centra Trezvenoumlje, izgrađen prema dizajnu sa canvasa, objavljen kao
dev pregled na GitHub Pages da vlasnik prati izmene uživo, i spreman za selidbu na plaćeni domen
bez prepravke stranica.

Šta je vlasniku i timu najvažnije:

1. Sadržaj je jasan i koristan posetiocu koji dolazi uz strah, stid ili porodičnu krizu.
2. SEO je ugrađen u osnovu, tako da se marketing i oglašavanje kasnije rade lako.
3. Privatnost pre analitike, kako dosije nalaže.

Uspeh znači:

- Sve stranice iz odeljka 4 postoje, rade na telefonu i desktopu i odgovaraju dizajnu.
- Svaka stranica ima jedinstven naslov, opis, kanonsku adresu, sliku za deljenje i strukturirane
  podatke; build pada ako nešto od toga nedostaje.
- Push na `main` objavljuje novu verziju pregleda bez ručnih koraka.
- Prelazak na domen je promena tri vrednosti u konfiguraciji (okruženje, adresa sajta, osnovna putanja).

## 2. Van obima

- Portal sa nalozima (Admin / Doktor / Korisnik), odgovorima na priče, anamnezama i sesijama.
  To je **projekat B**: zaseban repo, zaseban poddomen, zasebna baza (Supabase, EU), sopstveni
  spec. Sajt A ne sadrži prijavu, bazu ni bilo kakav put do tih podataka.
- Admin panel (CMS) za urednike. Sadržaj je u fajlovima u repou; šeme su napravljene tako da se
  CMS kasnije doda bez izmene stranica.
- Pravo slanje kontakt forme (zahteva server; dolazi sa hostingom).
- Onlajn zakazivanje, newsletter, plaćanje, kursevi, engleska verzija (faza 2 iz dosijea).
- Analitika i oglasni pikseli. Predviđeno je mesto za njih (odeljak 7), ali su isključeni.

Jedina veza ka projektu B: svaka priča i svako pitanje nedeljnog osvrta imaju stabilan ID i slug
koji se posle objave ne menjaju, da portal može da veže odgovore za njih.

## 3. Tehnologija

- **Astro**, statički izlaz, TypeScript u strogom režimu, Node 22, npm.
- **Kolekcije sadržaja** sa šemama (Markdown za duže tekstove, JSON/YAML za podatke).
- **Stil:** obične CSS datoteke i CSS promenljive iz brend sistema. Bez Tailwind-a i bez
  UI biblioteka.
- **Interaktivnost:** mali moduli u čistom TypeScript-u, bez React-a i sličnih okvira.
  Stranica radi i bez JavaScript-a; skripta je samo unapređuje.
- **Fontovi:** Montserrat, Lato i Lora služe se sa samog sajta (podskup `latin-ext`, da pokrije
  č, ć, š, ž, đ). Nema zahteva ka Google Fonts.
- **Slike:** Astro obrada slika (AVIF/WebP, više širina, zadate dimenzije, lenjo učitavanje).
- **Objava:** GitHub Actions gradi sajt i objavljuje ga na GitHub Pages.

Zašto Astro: daje čist HTML po stranici (osnova za SEO i brzinu), šalje JavaScript samo tamo gde
treba, radi na svakom statičkom hostingu i ima ugrađene kolekcije sa proverom šeme.

## 4. Stranice i adrese

Sve adrese su latinicom bez dijakritika, malim slovima, sa kosom crtom na kraju.

| Adresa | Sadržaj | Izvor dizajna |
|---|---|---|
| `/` | Početna | Home, HomeMobile |
| `/o-nama/` | Misija, vizija u fazama, vrednosti, granice rada, tim | Founder (gornji deo, tim) |
| `/dr-dragan-vukadinovic/` | Biografija, profesionalni put, knjige, medijski nastupi | Founder (deo o osnivaču) |
| `/usluge/` | 7 usluga, česta pitanja | Services |
| `/usluge/porodice/`, `/usluge/mladi/`, `/usluge/posle-rehabilitacije/` | Odredišna stranica po ciljnoj grupi | izvedeno |
| `/programi/` | Lista 6 programa | Services (deo o programima) |
| `/programi/[slug]/` | Stranica programa (6) | izvedeno |
| `/organizacije/` | Pregled za organizacije | Organizations |
| `/organizacije/kompanije/`, `/organizacije/advokati/`, `/organizacije/skole-i-nvo/` | Odredišna stranica po segmentu | Organizations (sekcije) |
| `/resursi/` | Trezvene misli: članci, vodiči, medijski nastupi | Resources |
| `/resursi/tema/[kategorija]/` | Članci jedne kategorije (7) | Resources (filter) |
| `/resursi/[slug]/` | Članak | izvedeno |
| `/knjige/` | Knjige i publikacije | Resources (deo o knjigama) |
| `/knjige/[slug]/` | Stranica knjige, samo za objavljene | izvedeno |
| `/pricamo-pricu/` | Knjiga i program | Book |
| `/pricamo-pricu/price/` | Biblioteka 50 priča | Stories |
| `/pricamo-pricu/[slug]/` | Priča (50) | Stories (čitač), StoryMobile |
| `/cesta-pitanja/` | Sva česta pitanja, grupisana po temama | izvedeno |
| `/kontakt/` | Zahtev za razgovor | Contact |
| `/politika-privatnosti/`, `/kolacici/`, `/uslovi-koriscenja/`, `/priroda-usluga/` | Pravni tekstovi (nacrti) | izvedeno |
| `/404` | Stranica nije pronađena | izvedeno |

Odluke koje razrešavaju neslaganja u dosijeu:

- **Osnivač ima zasebnu stranicu** (kao u mapi sajta), jer se lekar pretražuje po imenu.
  `/o-nama/` sadrži kratak blok o osnivaču sa linkom ka njoj; link „Cela biografija" iz overlaya
  tima vodi tamo.
- **Programa je šest**, kao na stranici Usluge. Početna i dalje ističe tri.
- **Ciljne grupe i segmenti organizacija su zasebne stranice.** Ne pišemo novi tekst za njih:
  sklapaju se od postojećeg sadržaja (uvod sa kartice, odgovarajuće usluge, program, članci te
  teme, česta pitanja, poziv na razgovor). Stranice `/usluge/` i `/organizacije/` ostaju pregled
  sa linkovima ka njima.
- **Kategorije članaka su pod `/resursi/tema/`**, da se slug kategorije i slug članka ne mogu
  sudariti (`tema` je rezervisan slug za članke). Čipovi filtera su obični linkovi ka tim stranicama; uz JavaScript filtriraju na mestu.
- **Česta pitanja imaju jedan izvor i više prikaza.** Sva pitanja su u kolekciji `pitanja`,
  svako sa kategorijom (opšte, porodica, mladi, posle rehabilitacije, programi, organizacije,
  pravni sektor, privatnost i poverljivost, Pričamo priču). Stranica `/cesta-pitanja/` prikazuje
  sva, grupisana po kategoriji, sa sidrom za svako pitanje. Stranice usluga, ciljnih grupa,
  programa i segmenata organizacija prikazuju blok sa pitanjima svoje kategorije i linkom ka
  celoj listi. Link „Česta pitanja" stoji u podnožju.
- **Podnožje je isto na svim stranicama**, sa pravnim linkovima i napomenom o hitnoj službi.
- **„Izvedeno"** znači da stranica nema svoj artbord: gradi se od postojećih komponenti i pravila
  brend sistema, bez novih vizuelnih elemenata. Isto važi za mobilni prikaz stranica koje imaju
  samo desktop artbord.

Glavni meni (7 stavki, kao u dizajnu): O nama, Usluge, Programi, Za organizacije, Pričamo priču,
Trezvene misli, Knjige. Logo vodi na Početnu, „Zakažite razgovor" je dugme ka `/kontakt/`.

## 5. Sadržajni model

Kolekcije i ključna polja. Svaki entitet ima `status` (`nacrt` | `pregled` | `objavljeno`) i
opciono `seo` (naslov, opis, slika, `noindex`).

| Kolekcija | Polja |
|---|---|
| `usluge` | naziv, slug, meta (trajanje, za koga), opis, ciljne grupe, prikaz cene, cena, pravna napomena |
| `programi` | naziv, slug, publika, opis, format, broj susreta, prikaz cene, cena, u izradi, česta pitanja |
| `ciljne-grupe` | naziv, slug, uvod, povezane usluge, programi i kategorije članaka |
| `b2b` | segment, slug, uvod, moduli (lista), „šta usluga nije", pravna napomena |
| `clanci` | naslov, slug, autor, kategorija, sažetak, telo, datum, datum revizije, recenzent, slika |
| `knjige` | naslov, slug, godina, izdavač, ISBN, korica, opis, nabavka |
| `tim` | ime, zvanje, uloga, kratak i duži opis, zadaci, fotografija, zdravstvena/nezdravstvena uloga, napomena |
| `mediji` | naslov, medij, datum, YouTube ID ili link, opis |
| `pitanja` | pitanje, odgovor, kategorija, redosled, stabilan ID (za sidro) |
| `nedelje` | broj (1–10), tema, uvod, osvrt (naslov, napomena, 5 pitanja sa stabilnim ID) |
| `price` | broj (1–50), nedelja, dan, naslov, slug, podnaslov-pitanje, izvor, slika, tekst, pitanja (sa stabilnim ID), poruka za dan, mali zadatak, citat |
| `pravno` | naslov, slug, telo, datum izmene, oznaka nacrta |
| `podesavanja` | kontakt podaci, broj hitne službe, poslovni podaci, mreže |

Pravila:

- U produkcijskom buildu objavljuje se samo `objavljeno`. U dev pregledu se prikazuju i `nacrt`
  i `pregled`, sa vidljivom oznakom.
- **Cene:** polje `prikazCene` ima vrednosti `tacna` | `od` | `na-upit` | `skriveno`, podrazumevano
  `skriveno`. Iznosi iz dizajna se **ne unose u repo** dok ih vlasnik ne odobri; javni repo bi ih
  otkrio i kada su na sajtu skriveni.
- **Nepopunjeni podaci:** vrednosti u uglastim zagradama (npr. `[TELEFON]`, `[BROJ HITNE SLUŽBE]`)
  prikazuju se u dev pregledu vidljivo označene. Produkcijski build pada ako ijedna ostane.
- Sadržaj je isključivo latinicom; provera pri buildu odbija ćirilične znakove u sadržaju.
- **Česta pitanja:** dizajn sadrži četiri pitanja. Ostala se pišu kao `nacrt`, isključivo na
  osnovu tvrdnji koje već postoje na canvasu (granice rada, poverljivost, maloletnici, šta ne
  slati, razlika između usluga i lečenja, B2B format). Ne sadrže medicinske savete. Objavljuju se
  tek kada ih osnivač odobri, kako tok Nacrt → Pregled → Objavljeno nalaže.
- Slug se izvodi pravilom č→c, ć→c, š→s, ž→z, đ→dj i mora biti jedinstven u svojoj kolekciji.
- Priče se uvoze iz JSON-a sa canvasa (50 priča, 10 nedelja); slike i ilustracije iz aseta canvasa.
  Slike sa canvasa su male rezolucije i služe kao privremene dok ne stignu prave.

## 6. Komponente i ponašanje

Zajedničke: zaglavlje sa menijem, mobilni meni (panel ispod zaglavlja), podnožje, mrvice,
dugmad (primarno, sekundarno, tekstualni link), kartica, polja forme sa stanjima, napomena
„Nije hitna služba", oznaka statusa, overlay.

Ponašanje prati tabelu „Stranica ili overlay" sa canvasa:

- **Overlay** (član tima, „Kako do knjige", sažetak Dela III, „Moj osvrt", video): izgrađen na
  elementu `<dialog>`. Fokus ostaje unutra, Esc i klik na pozadinu zatvaraju, fokus se vraća na
  dugme koje ga je otvorilo, stranica ispod se ne pomera, animacije do 200 ms i isključene uz
  „smanji pokrete". Na telefonu zauzima ceo ekran.
- **Priče:** svaka priča je prava stranica. U biblioteci klik na karticu otvara priču u overlayu
  i menja adresu u `/pricamo-pricu/[slug]/`; „prethodna/sledeća" ostaju u overlayu, „nazad" u
  pregledaču ga zatvara. Ista adresa otvorena direktno prikazuje stranicu priče. Bez JavaScript-a
  kartica je običan link.
- **Moj osvrt:** samo za čitanje. Ništa se ne upisuje i ne čuva.
- **Filteri** (teme članaka, nedelje priča): linkovi koji uz JavaScript filtriraju na mestu.
- **Česta pitanja:** element `<details>`, otvaranje na mestu.
- **Video:** prikazuje se sličica; YouTube plejer (`youtube-nocookie.com`) učitava se tek na klik.
- **Kontakt forma:** polja i provere kao u dizajnu (ime ili inicijali, telefon ili e-mail,
  tip upita, poruka, saglasnost), poruke o grešci uz ikonu i tekst, ekran potvrde na istom mestu,
  skriveno polje protiv spama. Tip upita se ne prenosi kroz adresu. **U dev pregledu se ništa ne
  šalje**; uz formu stoji oznaka da je to pregled. Slanje je iza jedne funkcije, pa se pravi
  servis kasnije priključuje bez izmene forme.
- **Kolačići:** panel za saglasnost se ne prikazuje dok ne postoje neobavezni kolačići.

Pristupačnost: prava dugmad i linkovi, vidljiv fokus, ciljevi dodira najmanje 44 px, kontrast
teksta WCAG AA (boje iz brend sistema su već izmerene), `lang="sr-Latn"` na svim stranicama.

## 7. SEO i marketing

Jedna komponenta za zaglavlje dokumenta daje svakoj stranici:

- jedinstven `<title>` i opis (iz polja `seo`, inače izvedeno iz naslova i sažetka),
- kanonsku adresu,
- OpenGraph i Twitter oznake sa slikom za deljenje (sopstvena slika entiteta, inače podrazumevana
  slika brenda); svaka priča ima svoje,
- `noindex` kada je uključen na entitetu.

Strukturirani podaci (JSON-LD):

| Stranica | Tip |
|---|---|
| sve | `Organization`, `BreadcrumbList` |
| `/dr-dragan-vukadinovic/` | `Person` |
| članak | `Article` (autor, recenzent, datumi objave i revizije) |
| `/cesta-pitanja/` i svaka stranica sa blokom pitanja | `FAQPage` (samo pitanja prikazana na toj stranici) |
| `/kontakt/`, kada stignu adresa i radno vreme | `LocalBusiness` (adresa, telefon, radno vreme) |
| knjiga, Pričamo priču | `Book` |
| medijski nastup | `VideoObject` |

Centar se ne označava kao zdravstvena ustanova (`MedicalOrganization` i srodni tipovi se ne
koriste), u skladu sa dosijeom.

Ostalo:

- `sitemap.xml` i `robots.txt` se generišu; RSS za članke.
- Jedan `<h1>` po stranici i pravilan redosled naslova.
- Interni linkovi između ciljnih grupa, usluga, programa i članaka iste teme.
- Slike sa opisnim `alt` tekstom, zadatim dimenzijama i modernim formatima.
- Cilj za brzinu: Lighthouse 95+ za performanse, pristupačnost i SEO na mobilnom.
- Adrese su stabilne i spremne za kasniji `/en/` prefiks.
- Odredišne stranice po ciljnoj grupi i segmentu služe i kao odredišta za oglase.

Napomena o čestim pitanjima: Google od 2023. prikazuje proširene FAQ rezultate uglavnom za
državne i zdravstvene institucije, pa oznaka `FAQPage` sama ne garantuje poseban prikaz u
pretrazi. Vrednost je u samom sadržaju: stranica odgovara na pitanja koja ljudi zaista kucaju,
hvata duže upite i daje jasan izvor asistentima za pretragu.

Stručni autoritet (važno za teme zdravlja i porodice, gde pretraživači traže dokaz stručnosti):
svaki članak prikazuje autora sa linkom ka njegovoj stranici, stručnog recenzenta, datum objave
i datum poslednje revizije; stranica osnivača navodi zvanja, profesionalni put i publikacije.

Posle prelaska na domen (nije deo dev pregleda, ali sajt je za to spreman):

- verifikacija u Google Search Console i Bing Webmaster Tools, prijava `sitemap.xml`;
- Google Business Profile za lokalnu pretragu, sa istim nazivom, adresom i telefonom kao na sajtu;
- trajna preusmeravanja (301) ako se ikad promeni adresa neke stranice.

Provere pri buildu: nedostajući ili dupli naslov, opis van 50–160 znakova, nedostajući `alt`,
pokidan interni link, dupli slug. Svaka od njih obara build.

Analitika i oglašavanje: u startu isključeni, kako dosije nalaže. Predviđeno je jedno mesto u
konfiguraciji za alat koji ne koristi kolačiće. Oglasni pikseli (Meta, Google) dolaze samo uz
saglasnost i nikada na osetljivim stranicama (usluge, ciljne grupe, kontakt, priče); to je odluka
iz dosijea, ne tehničko ograničenje.

## 8. Okruženja i objava

Tri vrednosti u okruženju određuju ponašanje:

| | Dev pregled (GitHub Pages) | Produkcija (domen) |
|---|---|---|
| `SITE_ENV` | `preview` | `production` |
| `SITE_URL` | `https://<nalog>.github.io` | `https://<domen>` |
| `BASE_PATH` | `/trezvenoumlje/` | `/` |
| Indeksiranje | `noindex` na svim stranicama, `robots.txt` zabranjuje sve | dozvoljeno |
| Nacrti | vidljivi, označeni | sakriveni |
| Nepopunjeni podaci | vidljivi, označeni | obaraju build |
| Traka „Dev pregled" | prikazana | nema je |

Svi interni linkovi i aseti idu kroz jednu pomoćnu funkciju koja dodaje `BASE_PATH`, da sajt radi
i u podfolderu i u korenu domena.

Tok: push na `main` → GitHub Actions pokreće provere i build → objava na Pages.

Repo je javan. U njega ne ulaze: interni dosije i revizija sa canvasa, cene pre odobrenja,
pristupni podaci.

## 9. Testiranje

- **Jedinični testovi** (Vitest): pravilo za slug, provera ćirilice, izvođenje SEO polja,
  pomoćna funkcija za adrese, filtriranje po statusu, provera forme.
- **Provere sadržaja pri buildu:** šeme kolekcija i SEO provere iz odeljka 7.
- **Testovi u pregledaču** (Playwright), na desktop i mobilnoj širini:
  - overlay priče: otvaranje, promena adrese, prethodna/sledeća, „nazad", direktna adresa;
  - filter tema i nedelja;
  - kontakt forma: greške, uspešna potvrda, novi upit;
  - mobilni meni; overlay tima; video na klik (pre klika nema zahteva ka YouTube-u);
  - automatska provera pristupačnosti (axe) na svakom tipu stranice;
  - nijedna stranica ne šalje zahtev ka trećoj strani pri učitavanju.
- **CI:** sve gore navedeno mora da prođe pre objave.

## 10. Otvorena pitanja za vlasnika

Ne blokiraju dev pregled; blokiraju produkciju.

1. Broj hitne službe i ustanova za napomenu „Nije hitna služba".
2. Adresa, telefon, e-mail, radno vreme, poslovni podaci, domen i hosting.
3. Cene i način njihovog prikaza.
4. Naslovi, izdavači i ISBN za četiri knjige; podaci o medijskim nastupima.
5. Podaci o psihologu i digitalnom partneru za stranicu tima.
6. Prava za objavu punog teksta priča koje su obrade tuđih dela.
7. Pravna provera biografskih formulacija koje koriste reči „lečenje", „pacijenti" i „terapeut",
   s obzirom na pravilo dosijea o tim rečima u marketingu.
8. Tekstovi pravnih stranica i rok čuvanja upita.
9. Prave fotografije i ilustracije u punoj rezoluciji; logo u SVG formatu.
