# Owner's change list (2026-12-05) — implementation plan

Source: "Trezvenoumlje – izmene sajta za Filipa.docx" from the centre's owner (dr Dragan Vukadinović), and his founder photo
`naslovna222` (1242 × 1023 px). The photo is at
`/private/tmp/claude-501/-Users-filipvukadinovic-Desktop-trezvenoumlje/6f6f51ab-dff3-48a7-b2cd-ed611add2b0a/scratchpad/naslovna222.jpg` (JPEG; convert to `.webp`).

Goal: apply every agreed change, then make the site build in **production** mode (`SITE_ENV=production`) so the live
site at https://trezvenoumlje.com runs without the dev banner, with drafts hidden and no `[PLACEHOLDER]` visible.

Decisions already taken with the user:
- The live site moves to production mode (indexable, drafts hidden). Legal pages get published after their open fields are filled per Task 5.
- The contact form does not send anything yet (`src/lib/contact-transport.ts` is a stub). It is **not shown in production**; it stays in preview (with its "Dev pregled" note) so the existing e2e form tests keep running. The Kontakt page in production offers the direct channels (Pozovite, Viber, e-mail).

## Global Constraints

- Follow `CLAUDE.md` in the repo root. In particular: UI text Serbian Latin (no Cyrillic), code/comments/commits English;
  every internal link through `href()`; a field that may hold a `[PLACEHOLDER]` rendered with `<Text value=… />`;
  images are `.webp` under `src/assets/img/` resolved with `getImageAsset()`; `README.md` kept in sync when a schema changes.
- No prices anywhere (`prikazCene` stays `skriveno`, `cena` unset, no `\d+ RSD`). "bez naknade" (free of charge) is allowed; no amounts.
- IDs and slugs of FAQ entries, stories and questions are permanent — never rename, renumber or delete them. Change only text/status.
- Medical framing avoided; no medical schema.org types.
- Exact values (use verbatim):
  - Business seat line: `Poslovno sedište: Trstenička 14, Niš (Palilula), Srbija`
  - Business name: `Dragan Vukadinović PR Ostalo obrazovanje Edukativni centar Trezvenoumlje Niš (Palilula)`; PIB `116084326`; matični broj `68883415`
  - E-mail: `edukacijatrezvenoumlje@gmail.com` (replaces `trezvenoumljeprica@gmail.com` everywhere, text and `mailto:`)
  - Phone shown: `064 859 6212`; call link `tel:+381648596212`; Viber link `viber://chat?number=%2B381648596212`
  - Facebook URL: `https://www.facebook.com/profile.php?id=61596610113845`; label and accessible name: `Facebook: Edukacija Trezvenoumlje`
  - Founder photo alt: `Dr Dragan Vukadinović, osnivač centra Trezvenoumlje`
  - Free first conversation text: `Prvi informativni video razgovor je bez naknade. Kada dogovorimo termin, poslaćemo vam Google Meet link na e-mail.`
  - Emergency text: `Ako je nečiji život ili zdravlje u neposrednoj opasnosti, pozovite Hitnu pomoć na 194.`
  - Founder books wording: `autor stručnih knjiga i publikacija iz oblasti psihijatrije i bolesti zavisnosti` (replaces every "autor četiri knjige" / "autor je i četiri knjige" variant)
- `Braće Miljkovića 5` must not appear anywhere in `src/`.
- Each task: update the unit/e2e tests that pin changed content (`tests/unit/content-integrity.test.ts` pins values), run `npm run check`,
  `npm test`, and the e2e specs that cover the touched pages (`npx playwright test <spec>`; stop any stale preview server on port 4399 first).
  Commit with an English message.

## Task 1: Business data, e-mail, phone/Viber, Facebook

- Remove `Braće Miljkovića 5`. On Kontakt and in the footer show the seat line verbatim. Keep the business name, PIB and matični broj in the footer
  (`poslovniPodaci`) and make the legal pages (Politika privatnosti, Uslovi korišćenja, Politika kolačića, Priroda usluga) state the same
  business name, seat (Trstenička 14, Niš (Palilula)), PIB and MB wherever they identify the operator. Decide whether the `adresa` setting
  becomes the seat value or is replaced — keep the schema, README and JSON-LD (`localBusiness`) consistent with what you choose.
- Replace the e-mail everywhere (settings, legal pages, tests). Check header, Kontakt, footer, the three policy pages and Uslovi korišćenja.
- Phone/Viber: confirm every "Pozovite" link is `tel:+381648596212` and every "Pošaljite Viber poruku"/Viber link is
  `viber://chat?number=%2B381648596212` — header, home page, Kontakt, footer. Fix any that differ.
- Facebook: replace the URL and label. The `facebookUrl` schema regex currently only accepts `https://www.facebook.com/<name>/`;
  extend it to also accept `https://www.facebook.com/profile.php?id=<digits>` (with schema tests), update README.

## Task 2: Founder photo on the home page

- Home page section "Osnivač" (`src/pages/index.astro`, `founder-photo`, currently `osnivac.webp`, brown shirt): replace with the new photo,
  converted to `src/assets/img/naslovna222.webp` (keep 1242 × 1023, good quality). Alt text verbatim.
- Keep the framing of the supplied photo on all widths, including phones: no extra cropping of the face, monitor or shelves
  (no `object-fit: cover` crop to a different aspect ratio; let the image keep its 1242:1023 ratio). Verify desktop and mobile with Playwright screenshots.
- Do not change other pages' photos (`tim-osnivac.webp` etc.). Leave `osnivac.webp` in place only if something else still uses it; otherwise delete it.

## Task 3: Kontakt page and pricing answers

- Production: no form panel (see decisions above). Preview: form stays with its note. The production page must still look complete
  (direct channels Pozovite / Viber / e-mail prominent, layout not leaving an empty column). Remove the `isPreview` "forma ne šalje" note only from production (it is preview-only already; verify).
- Show clearly that the first informational video conversation is free, using the free first conversation text verbatim.
- Remove the payment steps from the video-conversation instructions (`VIDEO_STEPS`: "Nakon dogovora dobijate podatke za uplatu", "Kada se uplata potvrdi…").
  Add one separate sentence that further conversations, if charged, are paid after agreement — without amounts.
- The `STEPS` list mentions sending a request and `rokOdgovora` (`[BROJ] radnih dana`, unconfirmed): rewrite the steps for direct contact
  (call/Viber/e-mail → we agree on a time → Meet link by e-mail) without any response deadline, so no placeholder renders.
- `radnoVreme` is unconfirmed (`[RADNO VREME]`): do not render it anywhere in production (make the field optional and drop it from `sajt.json`, or equivalent; also JSON-LD).
- FAQ: update `koliko-kostaju-usluge` to say the first informational video conversation is free and that price information for further
  conversations comes when the appointment is agreed (no amounts), and `kako-izgleda-prvi-razgovor` to mention it is a free informational
  video conversation with a Google Meet link sent by e-mail. Set both to `objavljeno`.

## Task 4: Placeholder sweep outside the legal pages

- Emergency number: set `hitnaSluzba` so that every rendering produces the emergency text verbatim (or reads naturally with 194), and replace
  `[BROJ HITNE SLUŽBE]` in FAQ `sta-ako-je-hitno` (and set it `objavljeno`) and anywhere else outside `src/content/pravno/`.
- Programs (`trezvena-kuca`, `cist-izbor`, `put-stabilnosti`): the meeting count is unconfirmed. Remove the `[BROJ] susreta` row from public
  display (cards, program pages, service descriptions) — e.g. make `format` optional and omit it — until the owner confirms the numbers.
- `rokCuvanja`: FAQ `ko-vidi-moj-upit` and settings. Use: `Upite čuvamo onoliko koliko je potrebno da odgovorimo i dogovorimo saradnju, a zatim ih brišemo.` (or the matching phrase form), never a bracket.
- Articles: all six are `nacrt` with placeholder bodies — they must not show in production. Verify that home cards, service pages and any
  "related articles" blocks render nothing broken (no empty headings, no dead links) when none is visible.
- Corporate offer (`src/content/b2b/kompanije.json`): the card "Poverljivi individualni razgovori" must not appear publicly, and its internal
  legal-review note must not be in any rendered text. Verify in production.
- Founder biography wording: replace every "četiri knjige" variant (home, `o-nama.astro`, `dr-dragan-vukadinovic.astro`, `tim/osnivac.json`) with the books wording verbatim, rephrasing the sentence around it naturally. Do not change the title (no "Prim.") or the 2009 year — awaiting the owner's confirmation.

## Task 5: Legal pages — finish and publish

For `politika-privatnosti.md`, `kolacici.md`, `uslovi-koriscenja.md`, `priroda-usluga.md`:
- Remove the `[TEKST ČEKA PRAVNU PROVERU]` marker and set `status: "objavljeno"`.
- `[NAČIN PRIJEMA UPITA]`: there is no form; inquiries arrive by phone, Viber and e-mail. Remove the "prijem upita iz forme" line or rewrite it;
  any text describing the contact form must match that the site has no working form in production.
- `[OSNOV ZA PRENOS PODATAKA]`: `standardne ugovorne klauzule i druge mere zaštite koje ti pružaoci usluga primenjuju` (phrase it to fit the sentence; providers abroad are Cloudflare (hosting), Google, Viber).
- `[ROK ČUVANJA]`: same rule as Task 4 (kept as long as needed to answer and agree cooperation, then deleted).
- `[MESTO NADLEŽNOG SUDA]`: `stvarno nadležni sud u Nišu`.
- `[BROJ HITNE SLUŽBE]`: 194 (Hitna pomoć), consistent with the emergency text.
- Re-read each page for statements that contradict how the site works (form, cookies, hosting, analytics) and fix them.

## Task 6: Completed educations

- On the "Knjige i mediji" page (where media appearances are) add a short section "Realizovane edukacije" listing, text only, no photos:
  - panel „Nisi sam – Karavan oporavka", Niš, 18.11.2026.
  - predavanje „Moj život – moj izbor", Divljana, 26.11.2026.
- Content-driven if a fitting collection exists; otherwise a small, well-structured addition consistent with the page. One `<h1>` rule, headings in order.

## Task 7: Production gate and deployment docs

- Run `SITE_ENV=production SITE_URL=https://trezvenoumlje.com BASE_PATH=/ npm run build` and fix everything it reports (placeholders, drafts linked, dead links) without weakening the gate.
- In the production `dist/`, grep text for `Nacrt`, `[`-bracket placeholders, `Dev pregled`, `trezvenoumljeprica`, `Miljkovi`, `facebook.com/Trezvenoumlje` — none may remain.
- Update `CLAUDE.md` (and README if it covers deployment) to describe the Cloudflare deployment: `wrangler.jsonc`, production build command above, then `npx wrangler deploy`; note the GitHub Pages workflow still deploys the preview.
- Run `npm run verify` and report the result.
