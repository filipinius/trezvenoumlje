# Trezvenoumlje: javni sajt

Statički sajt centra Trezvenoumlje (Astro). Sadrži usluge, programe, priče, članke, knjige, tim, medije, najčešća pitanja i kontakt formu. Sajt radi i bez JavaScript-a, ne šalje zahteve ka trećim stranama pri učitavanju, a video se učitava tek posle klika.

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

## Dev pregled i produkcija

Ponašanje određuju tri vrednosti okruženja: `SITE_ENV`, `SITE_URL` i `BASE_PATH`.

| | Dev pregled (GitHub Pages) | Produkcija (domen) |
|---|---|---|
| `SITE_ENV` | `preview` | `production` |
| `SITE_URL` | `https://<nalog>.github.io` | `https://<domen>` |
| `BASE_PATH` | `/trezvenoumlje/` | `/` |
| Indeksiranje | `noindex` na svim stranicama, `robots.txt` zabranjuje sve | dozvoljeno |
| Nacrti | vidljivi, označeni | sakriveni |
| Nepopunjeni podaci u zagradama | vidljivi, označeni | obaraju build |
| Traka „Dev pregled“ | prikazana | nema je |

Push na `main` pokreće GitHub Actions: provere, testove u pregledaču, build i objavu na GitHub Pages. Testovi u pregledaču rade nad lokalnim buildom pod `/trezvenoumlje/`; ako se repozitorijum ikada preimenuje, treba uskladiti `BASE` u `playwright.config.ts`.

## Prelazak na domen

Build za produkciju pokreće se ovako:

```bash
SITE_ENV=production SITE_URL=https://<domen> BASE_PATH=/ npm run build
```

Produkcijski build namerno pada dok god je bilo koja vrednost u zagradama (na primer `[TELEFON]`) nepopunjena ili je neka pravna stranica još nacrt. Greška izlistuje sve takve slučajeve, pa se popune redom i build se ponovi.

## Pravila

- **Cene se ne upisuju u repozitorijum dok ih vlasnik ne odobri.**
- **Folder `design-source/` se nikada ne komituje.**
