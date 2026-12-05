// Text of the contact page, kept DOM-free so a unit test can pin what the published page promises.
// No response deadline, no payment step and no amount: none of them is confirmed by the centre.

/** The first conversation is free: shown verbatim, as the owner wrote it. */
export const FREE_FIRST_LEAD = 'Prvi informativni video razgovor je bez naknade.';
export const FREE_FIRST_REST = 'Kada dogovorimo termin, poslaćemo vam Google Meet link na e-mail.';

/** How a visitor reaches the centre directly: there is no request form on the published site. */
export const STEPS = [
  'Pozovite nas, pošaljite Viber poruku ili e-mail, bez detalja o zdravlju.',
  'Zajedno dogovaramo termin i vrstu razgovora koja vam odgovara.',
  'Za video razgovor, na vašu e-mail adresu stiže Google Meet link za dogovoreni termin.',
];

// The meeting link is sent for one agreed appointment: the site never carries a standing video link.
export const VIDEO_STEPS = [
  'Termin se prvo dogovara telefonom, Viberom ili e-mailom.',
  'Nakon dogovora, na vašu e-mail adresu stiže poziv za zakazani termin sa Google Meet linkom.',
  'U zakazano vreme dovoljno je da kliknete na link i priključite se razgovoru.',
];

/** Said once, apart from the steps: whether later conversations are charged is agreed, never priced on the site. */
export const FURTHER_CONVERSATIONS = 'Naredni razgovori, ako se naplaćuju, plaćaju se nakon dogovora.';
