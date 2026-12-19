import type { SupportedLocale } from '@pms/shared';

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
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
  const safeSubject = escapeHtml(input.subject);
  const safeGreeting = escapeHtml(input.greeting);
  const safeCtaLabel = escapeHtml(input.ctaLabel);
  const safeCtaUrl = escapeHtml(input.ctaUrl);
  const safeFooter = escapeHtml(input.footerNote);

  const bodyParagraphs = input.paragraphsHtml
    .map(
      (paragraph) =>
        `<p style="margin:0 0 16px;font-size:15px;line-height:1.7;color:#334155;">${paragraph}</p>`,
    )
    .join('\n                ');

  return `<!DOCTYPE html>
<html lang="${input.locale}" dir="${dir}">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${safeSubject}</title>
  </head>
  <body style="margin:0;padding:0;background-color:#f4f7f6;font-family:${fontFamily};color:#0f172a;direction:${dir};text-align:${align};">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="padding:32px 16px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;background-color:#ffffff;border-radius:16px;overflow:hidden;border:1px solid #e2e8f0;">
            <tr>
              <td style="background:linear-gradient(135deg,#064e3b,#059669);padding:24px 28px;color:#ffffff;">
                <p style="margin:0;font-size:20px;font-weight:700;">${brandTitle}</p>
                <p style="margin:4px 0 0;font-size:13px;color:#d1fae5;">${brandTagline}</p>
              </td>
            </tr>
            <tr>
              <td style="padding:28px;">
                <h1 style="margin:0 0 12px;font-size:20px;font-weight:700;color:#0f172a;">${safeGreeting}</h1>
                ${bodyParagraphs}
                <table role="presentation" cellspacing="0" cellpadding="0" style="margin:24px 0;">
                  <tr>
                    <td style="border-radius:10px;background-color:#059669;">
                      <a href="${safeCtaUrl}" target="_blank" rel="noopener noreferrer" style="display:inline-block;padding:13px 26px;font-size:15px;font-weight:600;color:#ffffff;text-decoration:none;">
                        ${safeCtaLabel}
                      </a>
                    </td>
                  </tr>
                </table>
                ${input.extraAfterCtaHtml ?? ''}
                <p style="margin:0;font-size:12px;line-height:1.6;color:#64748b;">
                  ${safeFooter}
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
