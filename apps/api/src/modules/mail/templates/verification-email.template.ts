import type { SupportedLocale } from '@pms/shared';

export interface VerificationEmailTemplateInput {
  fullName: string;
  verificationUrl: string;
  locale: SupportedLocale;
  expiresInHours: number;
}

export interface RenderedEmailContent {
  subject: string;
  html: string;
  text: string;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function buildVerificationEmail(
  input: VerificationEmailTemplateInput,
): RenderedEmailContent {
  const isArabic = input.locale === 'ar';
  const safeName = escapeHtml(input.fullName.trim() || (isArabic ? 'عميلنا العزيز' : 'there'));
  const safeUrl = escapeHtml(input.verificationUrl);
  const hours = Math.max(1, Math.round(input.expiresInHours));

  if (isArabic) {
    const subject = 'تأكيد بريدك الإلكتروني — منصة إيرادي';
    const html = `<!DOCTYPE html>
<html lang="ar" dir="rtl">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${subject}</title>
  </head>
  <body style="margin:0;padding:0;background-color:#f4f7f6;font-family:'Segoe UI',Tahoma,Arial,sans-serif;color:#0f172a;direction:rtl;text-align:right;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="padding:32px 16px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;background-color:#ffffff;border-radius:16px;overflow:hidden;border:1px solid #e2e8f0;">
            <tr>
              <td style="background:linear-gradient(135deg,#064e3b,#059669);padding:24px 28px;color:#ffffff;">
                <p style="margin:0;font-size:20px;font-weight:700;">إيرادي</p>
                <p style="margin:4px 0 0;font-size:13px;color:#d1fae5;">الإدارة المالية الاحترافية للأملاك الإيجارية</p>
              </td>
            </tr>
            <tr>
              <td style="padding:28px;">
                <h1 style="margin:0 0 12px;font-size:20px;font-weight:700;color:#0f172a;">مرحباً ${safeName}،</h1>
                <p style="margin:0 0 16px;font-size:15px;line-height:1.7;color:#334155;">
                  شكراً لتسجيلك في منصة إيرادي. لتفعيل حسابك وبدء الفترة التجريبية المجانية للباقة الاحترافية (14 يوماً)، يرجى تأكيد بريدك الإلكتروني عبر الزر التالي:
                </p>
                <table role="presentation" cellspacing="0" cellpadding="0" style="margin:24px 0;">
                  <tr>
                    <td style="border-radius:10px;background-color:#059669;">
                      <a href="${safeUrl}" target="_blank" rel="noopener noreferrer" style="display:inline-block;padding:13px 26px;font-size:15px;font-weight:600;color:#ffffff;text-decoration:none;">
                        تأكيد البريد الإلكتروني
                      </a>
                    </td>
                  </tr>
                </table>
                <p style="margin:0 0 12px;font-size:13px;line-height:1.6;color:#475569;">
                  صلاحية هذا الرابط ${hours} ساعة، ويُستخدم لمرة واحدة فقط. إذا لم ينجح الزر، يمكنك نسخ الرابط التالي ولصقه في المتصفح:
                </p>
                <p dir="ltr" style="margin:0 0 20px;padding:10px 12px;background-color:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;font-size:12px;word-break:break-all;color:#0f172a;text-align:left;">
                  ${safeUrl}
                </p>
                <p style="margin:0;font-size:12px;line-height:1.6;color:#64748b;">
                  إذا لم تقم بإنشاء هذا الحساب، يمكنك تجاهل هذه الرسالة بأمان.
                </p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;

    const text = [
      `مرحباً ${input.fullName.trim() || 'عميلنا العزيز'}،`,
      '',
      'شكراً لتسجيلك في منصة إيرادي. لتفعيل حسابك، يرجى تأكيد بريدك الإلكتروني عبر الرابط التالي:',
      input.verificationUrl,
      '',
      `صلاحية الرابط: ${hours} ساعة (للاستخدام مرة واحدة فقط).`,
      'إذا لم تقم بإنشاء هذا الحساب، يمكنك تجاهل هذه الرسالة.',
    ].join('\n');

    return { subject, html, text };
  }

  const subject = 'Verify your email address — Eirady';
  const html = `<!DOCTYPE html>
<html lang="en" dir="ltr">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${subject}</title>
  </head>
  <body style="margin:0;padding:0;background-color:#f4f7f6;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;color:#0f172a;direction:ltr;text-align:left;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="padding:32px 16px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;background-color:#ffffff;border-radius:16px;overflow:hidden;border:1px solid #e2e8f0;">
            <tr>
              <td style="background:linear-gradient(135deg,#064e3b,#059669);padding:24px 28px;color:#ffffff;">
                <p style="margin:0;font-size:20px;font-weight:700;">Eirady</p>
                <p style="margin:4px 0 0;font-size:13px;color:#d1fae5;">Financial-First Rental Property Management</p>
              </td>
            </tr>
            <tr>
              <td style="padding:28px;">
                <h1 style="margin:0 0 12px;font-size:20px;font-weight:700;color:#0f172a;">Hello ${safeName},</h1>
                <p style="margin:0 0 16px;font-size:15px;line-height:1.65;color:#334155;">
                  Thanks for creating an Eirady account. Please verify your email address below to activate your account and begin your 14-day Pro free trial:
                </p>
                <table role="presentation" cellspacing="0" cellpadding="0" style="margin:24px 0;">
                  <tr>
                    <td style="border-radius:10px;background-color:#059669;">
                      <a href="${safeUrl}" target="_blank" rel="noopener noreferrer" style="display:inline-block;padding:13px 26px;font-size:15px;font-weight:600;color:#ffffff;text-decoration:none;">
                        Verify Email Address
                      </a>
                    </td>
                  </tr>
                </table>
                <p style="margin:0 0 12px;font-size:13px;line-height:1.6;color:#475569;">
                  This single-use link expires in ${hours} hours. If the button does not work, copy and paste this link into your browser:
                </p>
                <p style="margin:0 0 20px;padding:10px 12px;background-color:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;font-size:12px;word-break:break-all;color:#0f172a;">
                  ${safeUrl}
                </p>
                <p style="margin:0;font-size:12px;line-height:1.6;color:#64748b;">
                  If you did not create this account, you can safely ignore this message.
                </p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;

  const text = [
    `Hello ${input.fullName.trim() || 'there'},`,
    '',
    'Thanks for creating an Eirady account. Verify your email address using the link below:',
    input.verificationUrl,
    '',
    `This single-use link expires in ${hours} hours.`,
    'If you did not create this account, you can safely ignore this email.',
  ].join('\n');

  return { subject, html, text };
}
