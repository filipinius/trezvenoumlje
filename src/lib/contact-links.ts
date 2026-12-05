// tel:/mailto:/viber: targets from the settings; null while a value still holds a [PLACEHOLDER] (or, for Viber, is not set).
export function contactLinks(settings: { telefon: string; email: string; viber?: string }): { tel: string | null; mailto: string | null; viber: string | null } {
  const telefon = settings.telefon.trim();
  const email = settings.email.trim();
  const viber = settings.viber?.trim();
  return {
    tel: telefon.includes('[') ? null : `tel:${international(telefon)}`,
    mailto: email.includes('[') ? null : `mailto:${email}`,
    // Viber wants the international number with its + percent-encoded.
    viber: !viber || viber.includes('[') ? null : `viber://chat?number=%2B${viber.replace(/\D/g, '')}`,
  };
}

// Digits only, in international form: a Serbian number written with its trunk 0 (064 …) dials as +381 64 …,
// so the link works from abroad as well; a number already written with + or 00 keeps its own country code.
function international(telefon: string): string {
  const digits = telefon.replace(/\D/g, '');
  if (telefon.startsWith('+')) return `+${digits}`;
  if (digits.startsWith('00')) return `+${digits.slice(2)}`;
  if (digits.startsWith('0')) return `+381${digits.slice(1)}`;
  return digits;
}
