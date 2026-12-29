import type { SupportedLocale } from '@eirady/shared';

const DEFAULT_BRAND_ORIGIN = 'https://eirady.eg';
const PUBLIC_FALLBACK_LOGO_ORIGIN = 'https://eirady.vercel.app';
const EMAIL_LOGO_PATH = '/brand/eirady-icon-192.png';

function isLoopbackOrigin(origin: string): boolean {
  try {
    const { hostname } = new URL(origin);
    return (
      hostname === 'localhost' ||
      hostname === '127.0.0.1' ||
      hostname === '[::1]' ||
      hostname === '::1'
    );
  } catch {
    return false;
  }
}

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function resolveBrandOrigin(ctaUrl: string): string {
  const configured = process.env.APP_PUBLIC_URL?.trim();
  if (configured && /^https?:\/\//i.test(configured)) {
    return configured.replace(/\/+$/, '');
  }

  try {
    const parsed = new URL(ctaUrl);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.origin;
    }
  } catch {
    // Fall back to canonical production origin when ctaUrl is relative or invalid.
  }

  return DEFAULT_BRAND_ORIGIN;
}

export interface BrandedEmailShellInput {
  locale: SupportedLocale;
  subject: string;
  greeting: string;
  paragraphsHtml: string[];
  ctaLabel: string;
  ctaUrl: string;
  extraAfterCtaHtml?: string;
  footerNote: string;
  logoUrl?: string;
}

export function renderBrandedEmailShell(input: BrandedEmailShellInput): string {
  const isArabic = input.locale === 'ar';
  const dir = isArabic ? 'rtl' : 'ltr';
  const align = isArabic ? 'right' : 'left';
  const fontFamily = isArabic
    ? "'Segoe UI',Tahoma,Arial,sans-serif"
    : "-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif";
  const brandTitle = isArabic ? 'إيرادي' : 'Eirady';
  const brandTagline = isArabic
    ? 'الإدارة المالية الاحترافية للأملاك الإيجارية'
    : 'Financial-First Rental Property Management';
  const trustLine = isArabic
    ? 'رسالة رسمية من منصة إيرادي — حماية مالية دقيقة لأملاكك الإيجارية.'
    : 'Official transactional message from Eirady — financial-first property management.';
  const logoPaddingSide = isArabic ? 'padding-left:14px;' : 'padding-right:14px;';

  const brandOrigin = resolveBrandOrigin(input.ctaUrl);
  const logoOrigin = isLoopbackOrigin(brandOrigin)
    ? PUBLIC_FALLBACK_LOGO_ORIGIN
    : brandOrigin;
  const resolvedLogoUrl = input.logoUrl ?? `${logoOrigin}${EMAIL_LOGO_PATH}`;

  const safeSubject = escapeHtml(input.subject);
  const safeGreeting = escapeHtml(input.greeting);
  const safeCtaLabel = escapeHtml(input.ctaLabel);
  const safeCtaUrl = escapeHtml(input.ctaUrl);
  const safeFooter = escapeHtml(input.footerNote);
  const safeLogoUrl = escapeHtml(resolvedLogoUrl);
  const safeBrandOrigin = escapeHtml(brandOrigin);
  const displayDomain = escapeHtml(brandOrigin.replace(/^https?:\/\//i, ''));

  const bodyParagraphs = input.paragraphsHtml
    .map(
      (paragraph) =>
        `<p style="margin:0 0 16px;font-size:15px;line-height:1.75;color:#334155;">${paragraph}</p>`,
    )
    .join('\n                ');

  return `<!DOCTYPE html>
<html lang="${input.locale}" dir="${dir}">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta name="color-scheme" content="light" />
    <meta name="supported-color-schemes" content="light" />
    <title>${safeSubject}</title>
  </head>
  <body style="margin:0;padding:0;background-color:#eef3f1;font-family:${fontFamily};color:#0f172a;direction:${dir};text-align:${align};-webkit-font-smoothing:antialiased;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#eef3f1;padding:36px 16px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:580px;background-color:#ffffff;border-radius:16px;overflow:hidden;border:1px solid #d9e4e0;box-shadow:0 8px 28px -8px rgba(15,45,39,0.12);">
            <!-- Top emerald precision accent bar -->
            <tr>
              <td style="height:4px;line-height:4px;font-size:4px;background:linear-gradient(90deg,#059669,#10b981,#34d399);background-color:#10b981;">&nbsp;</td>
            </tr>
            <!-- Branded Deep Nile Spruce Header with Eirady Logo -->
            <tr>
              <td style="background-color:#0f2d27;background:linear-gradient(135deg,#154238 0%,#0f2d27 55%,#091e1a 100%);padding:24px 28px;">
                <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%">
                  <tr>
                    <td width="46" valign="middle" style="width:46px;${logoPaddingSide}">
                      <a href="${safeBrandOrigin}" target="_blank" rel="noopener noreferrer" style="display:block;text-decoration:none;">
                        <img
                          src="${safeLogoUrl}"
                          width="44"
                          height="44"
                          alt="${brandTitle}"
                          style="display:block;width:44px;height:44px;border-radius:11px;border:1px solid rgba(110,231,183,0.32);background-color:#0f2d27;"
                        />
                      </a>
                    </td>
                    <td valign="middle" style="text-align:${align};">
                      <p style="margin:0;font-size:20px;line-height:1.25;font-weight:700;letter-spacing:-0.01em;color:#ffffff;">${brandTitle}</p>
                      <p style="margin:3px 0 0;font-size:12.5px;line-height:1.4;color:#a7f3d0;">${brandTagline}</p>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>
            <!-- Email Body -->
            <tr>
              <td style="padding:32px 28px 28px;">
                <h1 style="margin:0 0 14px;font-size:21px;line-height:1.35;font-weight:700;color:#0f172a;">${safeGreeting}</h1>
                ${bodyParagraphs}
                <table role="presentation" cellspacing="0" cellpadding="0" border="0" style="margin:26px 0 24px;">
                  <tr>
                    <td style="border-radius:10px;background-color:#059669;box-shadow:0 4px 12px -2px rgba(5,150,105,0.35);">
                      <a href="${safeCtaUrl}" target="_blank" rel="noopener noreferrer" style="display:inline-block;padding:13px 28px;font-size:15px;font-weight:600;color:#ffffff;text-decoration:none;border-radius:10px;">
                        ${safeCtaLabel}
                      </a>
                    </td>
                  </tr>
                </table>
                ${input.extraAfterCtaHtml ?? ''}
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin-top:24px;border-top:1px solid #e2e8f0;padding-top:18px;">
                  <tr>
                    <td>
                      <p style="margin:0;font-size:12.5px;line-height:1.65;color:#64748b;">
                        ${safeFooter}
                      </p>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>
            <!-- Trusted Brand Footer -->
            <tr>
              <td style="background-color:#f8faf9;border-top:1px solid #e6eeeb;padding:16px 28px;">
                <p style="margin:0;font-size:11.5px;line-height:1.6;color:#64748b;">
                  <strong style="color:#0f2d27;">${brandTitle}</strong> &middot;
                  <a href="${safeBrandOrigin}" target="_blank" rel="noopener noreferrer" style="color:#059669;text-decoration:none;">${displayDomain}</a>
                </p>
                <p style="margin:4px 0 0;font-size:11px;line-height:1.5;color:#94a3b8;">
                  ${trustLine}
                </p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}
