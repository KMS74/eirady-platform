import { expect, test } from '@playwright/test';

const API_BASE_URL =
  process.env.E2E_API_URL ?? 'http://localhost:4000/api/v1';
const DEMO_EMAIL =
  process.env.E2E_USER_EMAIL ?? 'omar.elmasry@eirady.eg';
const DEMO_PASSWORD = process.env.E2E_USER_PASSWORD ?? 'Password#2026';

test.describe('Phase 1 Browser E2E — Practical WhatsApp Receipts & Zero-Login Public Receipt Links', () => {
  test('records payment -> post-payment 1-click WhatsApp share -> zero-login /receipt/[token] AR/EN toggle -> payments shared badge -> reverse safeguard -> revoke link', async ({
    page,
    browser,
  }) => {
    const uniqueTag = Date.now().toString(36).toUpperCase();
    const tenantPhone = '01099887766';
    const tenantName = `مستأجر إيصال ${uniqueTag}`;
    const propertyName = `عمارة إيصال ${uniqueTag}`;
    const unitNumber = `RCP-${uniqueTag}`;

    // 1. Login via real /login UI
    await page.goto('/login', { waitUntil: 'networkidle' });
    await page.locator('#email').fill(DEMO_EMAIL);
    await page.locator('#password').fill(DEMO_PASSWORD);
    await Promise.all([
      page.waitForResponse(
        (res) =>
          res.url().includes('/auth/login') && res.request().method() === 'POST',
      ),
      page.locator('button[type="submit"]').click(),
    ]);
    await expect(page).toHaveURL(/\/dashboard/, { timeout: 25_000 });

    // 2. Seed isolated Property -> Unit -> Tenant -> Active 2-month Lease (10,000 EGP/mo)
    const propRes = await page.request.post(`${API_BASE_URL}/properties`, {
      data: {
        name: propertyName,
        propertyType: 'RESIDENTIAL_BUILDING',
        address: '25 شارع جامعة الدول العربية',
        city: 'الجيزة',
      },
    });
    expect(propRes.status()).toBe(201);
    const property = (await propRes.json()) as { id: string };

    const unitRes = await page.request.post(`${API_BASE_URL}/units`, {
      data: {
        propertyId: property.id,
        unitNumber,
        unitType: 'APARTMENT',
      },
    });
    expect(unitRes.status()).toBe(201);
    const unit = (await unitRes.json()) as { id: string };

    const tenantRes = await page.request.post(`${API_BASE_URL}/tenants`, {
      data: {
        fullName: tenantName,
        phone: tenantPhone,
      },
    });
    expect(tenantRes.status()).toBe(201);
    const tenant = (await tenantRes.json()) as { id: string };

    const leaseRes = await page.request.post(`${API_BASE_URL}/leases`, {
      data: {
        propertyId: property.id,
        unitId: unit.id,
        tenantId: tenant.id,
        startDate: '2026-11-01',
        endDate: '2026-12-31',
        monthlyRent: 10000,
        dueDay: 1,
        securityDeposit: 20000,
        status: 'ACTIVE',
      },
    });
    expect(leaseRes.status()).toBe(201);
    const lease = (await leaseRes.json()) as { id: string };

    // 3. Open /payments, record 23,000 EGP (covers Nov + Dec = 20,000 EGP + 3,000 EGP advance balance)
    await page.goto('/payments', { waitUntil: 'networkidle' });
    await page
      .getByRole('button', { name: /تسجيل دفعة إيجار|Record Payment/ })
      .first()
      .click();

    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();

    // Select our newly seeded lease in the dialog's lease Select
    const leaseTrigger = dialog.locator('[data-slot="select-trigger"]').first();
    await leaseTrigger.click();
    await page
      .getByRole('option', { name: new RegExp(tenantName) })
      .first()
      .click();

    await dialog.locator('#pay-amount').fill('23000');

    const [createRes, shareRes] = await Promise.all([
      page.waitForResponse(
        (res) =>
          res.url().endsWith('/api/v1/payments') &&
          res.request().method() === 'POST',
      ),
      page.waitForResponse(
        (res) =>
          res.url().includes('/receipt-share') &&
          res.request().method() === 'POST',
      ),
      dialog
        .getByRole('button', { name: /حفظ وتسجيل الدفعة|Save Payment/ })
        .click(),
    ]);

    expect(createRes.status()).toBe(201);
    expect(shareRes.status()).toBe(200);
    const createdPayment = (await shareRes.json()) as {
      id: string;
      receiptShareToken: string;
      receiptSharedAt: string;
    };
    expect(createdPayment.receiptShareToken).toBeTruthy();

    // 4. Verify post-payment confirmation view inside RecordPaymentDialog
    await expect(
      dialog.getByText(/تم تسجيل الدفعة بنجاح|Payment Recorded/),
    ).toBeVisible();
    const postSaveWhatsAppLink = dialog.getByRole('link', {
      name: /إرسال الإيصال على واتساب|Send Receipt on WhatsApp/,
    });
    await expect(postSaveWhatsAppLink).toBeVisible();

    const postSaveHref = await postSaveWhatsAppLink.getAttribute('href');
    expect(postSaveHref).toBeTruthy();
    expect(postSaveHref).toContain('https://wa.me/201099887766?text=');
    const decodedMessage = decodeURIComponent(postSaveHref!.split('?text=')[1]!);
    expect(decodedMessage).toContain(`/receipt/${createdPayment.receiptShareToken}`);
    expect(decodedMessage).toContain(tenantName);
    expect(decodedMessage).toContain('3,000.00');

    // Click "View / Print Receipt" CTA inside confirmation view
    await dialog
      .getByRole('button', { name: /عرض \/ طباعة الإيصال|View \/ Print Receipt/ })
      .click();
    await expect(page).toHaveURL(
      new RegExp(`/payments/${createdPayment.id}/receipt$`),
      { timeout: 15_000 },
    );

    // 5. Verify Receipt Page toolbar shows shared pill & ShareReceiptDialog displays the active link
    await expect(page.getByText(/تم الإرسال:|Shared /)).toBeVisible();
    await page
      .getByRole('button', { name: /إرسال على واتساب|Send via WhatsApp/ })
      .click();

    const shareDialog = page.getByRole('dialog');
    await expect(shareDialog).toBeVisible();
    const linkInput = shareDialog.getByTestId('receipt-share-link-input');
    await expect(linkInput).toBeVisible();
    const publicShareUrl = await linkInput.inputValue();
    expect(publicShareUrl).toContain(
      `/receipt/${createdPayment.receiptShareToken}`,
    );
    await shareDialog.press('Escape');

    // 6. Open zero-login /receipt/[token] in a brand-new unauthenticated browser context
    const tenantContext = await browser.newContext();
    const tenantPage = await tenantContext.newPage();
    await tenantPage.goto(publicShareUrl, { waitUntil: 'networkidle' });

    await expect(tenantPage.getByText(tenantName)).toBeVisible({
      timeout: 15_000,
    });
    await expect(tenantPage.getByText(propertyName)).toBeVisible();
    await expect(tenantPage.getByText(unitNumber)).toBeVisible();
    await expect(tenantPage.getByText(/23,000\.00/)).toBeVisible();
    await expect(tenantPage.getByText(/تم التسجيل|Confirmed/)).toBeVisible();
    // Privacy check: tenant phone must NOT appear on public receipt
    await expect(tenantPage.getByText(tenantPhone)).toHaveCount(0);

    // Test bilingual toggle on public receipt page (AR <-> EN + dir flip)
    const rootWrapper = tenantPage.locator('div[dir]').first();
    const initialDir = await rootWrapper.getAttribute('dir');
    await tenantPage
      .getByRole('button', { name: /^English$|^العربية$/ })
      .click();
    const toggledDir = await rootWrapper.getAttribute('dir');
    expect(toggledDir).not.toBe(initialDir);

    // 7. Verify "Receipt sent" delivery badge on /payments table, then reverse payment
    await page.goto('/payments', { waitUntil: 'networkidle' });
    const paymentRow = page.locator('tr', { hasText: tenantName }).first();
    await expect(paymentRow).toBeVisible();
    await expect(
      paymentRow.getByText(/تم إرسال الإيصال|Receipt sent/),
    ).toBeVisible();

    const reverseRes = await page.request.post(
      `${API_BASE_URL}/payments/${createdPayment.id}/reverse`,
      {
        data: { reason: 'إلغاء اختبار E2E للتأكد من حماية الإيصال' },
      },
    );
    expect(reverseRes.status()).toBe(200);

    // 8. Reload landlord receipt page -> WhatsApp send hidden, Revoke button visible
    await page.goto(`/payments/${createdPayment.id}/receipt`, {
      waitUntil: 'networkidle',
    });
    await expect(
      page.getByRole('button', { name: /إرسال على واتساب|Send via WhatsApp/ }),
    ).toHaveCount(0);
    const revokeTrigger = page.getByRole('button', {
      name: /إلغاء رابط الإيصال|Revoke Receipt Link/,
    });
    await expect(revokeTrigger).toBeVisible();

    // 9. Reload unauthenticated /receipt/[token] -> clear REVERSED / CANCELED watermark & reason
    await tenantPage.reload({ waitUntil: 'networkidle' });
    await expect(
      tenantPage.getByText('إلغاء اختبار E2E للتأكد من حماية الإيصال'),
    ).toBeVisible({ timeout: 15_000 });
    await expect(
      tenantPage.getByText(/تم إلغاء هذه الدفعة|This payment was canceled/),
    ).toBeVisible();

    // 10. Revoke link from landlord UI -> public page shows invalid/revoked state
    await revokeTrigger.click();
    const revokeDialog = page.getByRole('dialog');
    await Promise.all([
      page.waitForResponse(
        (res) =>
          res.url().includes('/receipt-share') &&
          res.request().method() === 'DELETE',
      ),
      revokeDialog
        .getByRole('button', { name: /إلغاء الرابط|Revoke Link/ })
        .click(),
    ]);

    await tenantPage.reload({ waitUntil: 'networkidle' });
    await expect(
      tenantPage.getByText(
        /رابط الإيصال غير صالح أو تم إلغاؤه|Receipt Link Invalid or Revoked/,
      ),
    ).toBeVisible({ timeout: 15_000 });

    await tenantContext.close();

    // Clean up seeded lease check (keep isolated test data clearly tagged)
    expect(lease.id).toBeTruthy();
  });
});
