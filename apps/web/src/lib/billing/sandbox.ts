export const PAYMOB_SANDBOX_TEST_CARD = {
  number: '5123456789012346',
  formattedNumber: '5123 4567 8901 2346',
  holder: 'Test Account',
  expiryMonth: '01',
  expiryYear: '39',
  cvv: '123',
} as const;

export interface PilotSupportLink {
  href: string;
  kind: 'whatsapp' | 'email';
}

export function getPilotSupportLink(): PilotSupportLink | null {
  const rawWhatsapp = process.env.NEXT_PUBLIC_SUPPORT_WHATSAPP?.trim();
  if (rawWhatsapp) {
    const href = /^https?:\/\//i.test(rawWhatsapp)
      ? rawWhatsapp
      : `https://wa.me/${rawWhatsapp.replace(/[^\d]/g, '')}`;
    return { href, kind: 'whatsapp' };
  }

  const rawEmail = process.env.NEXT_PUBLIC_SUPPORT_EMAIL?.trim();
  if (rawEmail) {
    const href = rawEmail.startsWith('mailto:')
      ? rawEmail
      : `mailto:${rawEmail}`;
    return { href, kind: 'email' };
  }

  return null;
}
