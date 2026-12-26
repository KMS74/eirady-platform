import { expect, test } from '@playwright/test';

const API_BASE_URL =
  process.env.E2E_API_URL ?? 'http://localhost:4000/api/v1';
const DEMO_EMAIL =
  process.env.E2E_USER_EMAIL ?? 'ahmed.mansour@eirady.eg';
const DEMO_PASSWORD = process.env.E2E_USER_PASSWORD ?? 'Password#2026';

// Valid minimal 1x1 PNG buffer for real browser upload & S3 attachment verification
const VALID_PNG_BUFFER = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
  'base64',
);

test.describe('Phase 2 Browser E2E — Move-in / Move-out Unit Inspections', () => {
  test('completes full handover workflow: move-in -> presets -> reopen & addendum -> public tenant sign-off -> move-out -> compare -> linked deposit deduction + mobile viewport check', async ({
    page,
    browser,
  }) => {
    const uniqueTag = Date.now().toString(36).toUpperCase();

    // 1. Login via real /login UI (wait for hydration on cold Next dev boot)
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

    // 2. Seed an isolated temporary Property -> Unit -> Tenant -> Active Lease (with collected deposit)
    //    using the authenticated browser session cookies so the test is 100% repeatable.
    const propRes = await page.request.post(`${API_BASE_URL}/properties`, {
      data: {
        name: `عمارة اختبار التوثيق ${uniqueTag}`,
        propertyType: 'RESIDENTIAL_BUILDING',
        address: '10 شارع الهرم',
        city: 'الجيزة',
      },
    });
    expect(propRes.status()).toBe(201);
    const property = (await propRes.json()) as { id: string };

    const unitRes = await page.request.post(`${API_BASE_URL}/units`, {
      data: {
        propertyId: property.id,
        unitNumber: `E2E-${uniqueTag}`,
        unitType: 'APARTMENT',
      },
    });
    expect(unitRes.status()).toBe(201);
    const unit = (await unitRes.json()) as { id: string };

    const tenantRes = await page.request.post(`${API_BASE_URL}/tenants`, {
      data: {
        fullName: `مستأجر اختبار ${uniqueTag}`,
        phone: '01012349876',
      },
    });
    expect(tenantRes.status()).toBe(201);
    const tenant = (await tenantRes.json()) as { id: string };

    const leaseRes = await page.request.post(`${API_BASE_URL}/leases`, {
      data: {
        propertyId: property.id,
        unitId: unit.id,
        tenantId: tenant.id,
        startDate: '2026-01-01',
        endDate: '2026-12-31',
        monthlyRent: 7500,
        dueDay: 1,
        securityDeposit: 15000,
        status: 'ACTIVE',
      },
    });
    expect(leaseRes.status()).toBe(201);
    const lease = (await leaseRes.json()) as { id: string };

    const depositRes = await page.request.post(
      `${API_BASE_URL}/leases/${lease.id}/deposits`,
      {
        data: {
          type: 'COLLECTION',
          amount: 15000,
          transactionDate: '2026-01-01',
          paymentMethod: 'INSTAPAY',
          reason: 'تحصيل تأمين اختبار E2E',
        },
      },
    );
    expect(depositRes.status()).toBe(201);

    // 3. Open lease detail -> switch to "الاستلام والتسليم" tab
    await page.goto(`/leases/${lease.id}`);
    await page.getByRole('tab', { name: /الاستلام والتسليم|Handover/ }).click();

    // 4. Start Move-In Inspection
    await page
      .getByRole('button', { name: /ابدأ محضر الاستلام|Start Move-In/ })
      .click();
    await expect(page).toHaveURL(
      new RegExp(`/leases/${lease.id}/inspections/[0-9a-f-]+$`),
    );

    // Verify seeded checklist items rendered (supports both Arabic and English accounts)
    await expect(
      page.getByText(/الدهانات والحوائط|Walls & Paint/),
    ).toBeVisible();
    await expect(page.getByText(/المطبخ|Kitchen/)).toBeVisible();
    await expect(
      page.getByText(/المفاتيح والأقفال|Keys & Locks/),
    ).toBeVisible();

    // Fill utility meters, keys count, and general notes
    await page.locator('#meter-electricity').fill('1000');
    await page.locator('#meter-water').fill('200');
    await page.locator('#meter-gas').fill('50');
    await page.locator('#keys-count').fill('3');

    // Expand optional Prepaid Utility Cards and log Electricity Card balance + handed over
    await page
      .getByRole('button', { name: /كروت العدادات مسبقة الدفع|Prepaid Utility Cards/ })
      .click();
    await page.locator('#prepaid-electricity').fill('150');

    await page
      .locator('#general-notes')
      .fill('تم تسليم الشقة بحالة ممتازة ومفاتيح كاملة');

    // Add a furnished quick-add preset chip (Water Heater / سخان مياه)
    await page
      .getByRole('button', { name: /سخان مياه|Water Heater/ })
      .click();
    await expect(
      page.getByRole('radiogroup', { name: /سخان مياه|Water Heater/ }),
    ).toBeVisible();

    // Add a custom appliance item
    const customLabel = 'ثلاجة شارب 18 قدم';
    await page
      .getByPlaceholder(/أضف بند مخصص|Add custom item/)
      .fill(customLabel);
    await page
      .getByRole('button', { name: /إضافة بند|Add Item/ })
      .click();
    await expect(page.getByText(customLabel)).toBeVisible();

    // Upload a real PNG photo via the first file input (general photos)
    const generalPhotoInput = page.locator('input[type="file"]').first();
    await generalPhotoInput.setInputFiles({
      name: 'meter-before.png',
      mimeType: 'image/png',
      buffer: VALID_PNG_BUFFER,
    });
    await expect(page.locator('img[alt="meter-before.png"]')).toBeVisible();

    // Save draft changes
    await page
      .getByRole('button', { name: /^حفظ$|^Save$/ })
      .first()
      .click();
    await expect(
      page.getByText(/تم حفظ بيانات المحضر|Inspection saved/),
    ).toBeVisible();

    // Finalize Move-In via confirmation dialog
    await page
      .getByRole('button', { name: /اعتماد وتثبيت المحضر|Finalize & Lock/ })
      .click();
    const confirmDialog = page.getByRole('dialog');
    await expect(confirmDialog).toBeVisible();
    await confirmDialog
      .getByRole('button', { name: /اعتماد وتثبيت المحضر|Finalize & Lock/ })
      .click();

    // Verify immutable finalized lock banner appears and finalize button disappears
    await expect(
      page.getByText(/محضر معتمد ومقفول|Finalized & locked/),
    ).toBeVisible();
    await expect(
      page.getByRole('button', { name: /اعتماد وتثبيت المحضر|Finalize & Lock/ }),
    ).toHaveCount(0);

    // 4b. Test Audit-Safe Reopen -> Revision #2 Stamp -> Re-finalize -> Post-Finalization Addendum
    await page
      .getByRole('button', { name: /إعادة فتح للتعديل|Reopen for Correction/ })
      .click();
    const reopenDialog = page.getByRole('dialog');
    await expect(reopenDialog).toBeVisible();
    await reopenDialog
      .locator('#reopen-reason')
      .fill('Verified exact gas reading');
    await reopenDialog
      .getByRole('button', { name: /إعادة فتح وتعديل|Reopen & Edit/ })
      .click();
    await expect(reopenDialog).toBeHidden();
    await expect(
      page.getByText(/نسخة معدّلة #2|Amended Revision #2/),
    ).toBeVisible();

    // Re-finalize Move-In after audit reopen
    await page
      .getByRole('button', { name: /اعتماد وتثبيت المحضر|Finalize & Lock/ })
      .click();
    const reFinalizeDialog = page.getByRole('dialog');
    await expect(reFinalizeDialog).toBeVisible();
    await reFinalizeDialog
      .getByRole('button', { name: /اعتماد وتثبيت المحضر|Finalize & Lock/ })
      .click();
    await expect(
      page.getByText(/محضر معتمد ومقفول|Finalized & locked/),
    ).toBeVisible();

    // Append an immutable Post-Finalization Addendum
    await page
      .getByRole('button', { name: /إضافة ملحق|Add Addendum/ })
      .click();
    const addendumDialog = page.getByRole('dialog');
    await expect(addendumDialog).toBeVisible();
    await addendumDialog
      .locator('#addendum-note')
      .fill('Tenant confirmed spare mailbox key handed over next day.');
    await addendumDialog
      .getByRole('button', { name: /حفظ الملحق|Append Addendum/ })
      .click();
    await expect(addendumDialog).toBeHidden();
    await expect(
      page.getByText(
        'Tenant confirmed spare mailbox key handed over next day.',
      ),
    ).toBeVisible();

    // 4c. Milestone 2D: Generate public share link -> open in UNAUTHENTICATED incognito context -> draw signature -> verify Tenant Signed banner on landlord page
    await page
      .getByRole('button', {
        name: /مشاركة وتوقيع المستأجر|Share & Tenant Sign-Off/,
      })
      .click();
    const shareDialog = page.getByRole('dialog');
    await expect(shareDialog).toBeVisible();
    await shareDialog
      .getByRole('button', {
        name: /إنشاء رابط مشاركة|Generate Share Link/,
      })
      .click();
    const shareInput = shareDialog.getByTestId('share-link-input');
    await expect(shareInput).toBeVisible();
    const publicHandoverUrl = await shareInput.inputValue();
    expect(publicHandoverUrl).toContain('/handover/');

    // Open public handover URL in a fresh unauthenticated browser context (simulating tenant's phone!)
    const tenantContext = await browser.newContext({
      viewport: { width: 390, height: 844 },
    });
    const tenantPage = await tenantContext.newPage();
    try {
      await tenantPage.goto(publicHandoverUrl, { waitUntil: 'networkidle' });
      await expect(tenantPage.getByText(customLabel)).toBeVisible();
      await tenantPage
        .locator('#tenant-signoff-comment')
        .fill('Reviewed photos and accepted unit.');

      const canvas = tenantPage.getByTestId('signature-canvas');
      await expect(canvas).toBeVisible();
      const box = await canvas.boundingBox();
      expect(box).not.toBeNull();
      if (box) {
        await tenantPage.mouse.move(box.x + 30, box.y + 50);
        await tenantPage.mouse.down();
        await tenantPage.mouse.move(box.x + 140, box.y + 80, { steps: 6 });
        await tenantPage.mouse.move(box.x + 210, box.y + 55, { steps: 6 });
        await tenantPage.mouse.up();
      }

      await tenantPage
        .getByRole('button', {
          name: /أقرّ بمراجعة المحضر|Confirm Review & Submit Signature/,
        })
        .click();
      await expect(
        tenantPage.getByText(/تم التوقيع والإقرار|Signed & acknowledged/),
      ).toBeVisible();
    } finally {
      await tenantContext.close();
    }

    // Back in landlord's browser: reload Move-In page and verify Tenant Signed banner + Reopen button now disabled!
    await page.reload({ waitUntil: 'networkidle' });
    await expect(
      page.getByText(/موقّع ومعتمد إلكترونياً من المستأجر|Digitally signed & acknowledged by tenant/),
    ).toBeVisible();
    await expect(
      page.getByRole('button', { name: /إعادة فتح للتعديل|Reopen for Correction/ }),
    ).toBeDisabled();

    // 5. Return to lease inspections tab and start Move-Out
    await page.goto(`/leases/${lease.id}?tab=inspections`);
    await expect(page.getByText(/معتمد ومثبّت|Finalized/)).toBeVisible();
    await page
      .getByRole('button', { name: /ابدأ محضر التسليم|Start Move-Out/ })
      .click();
    await expect(page).toHaveURL(
      new RegExp(`/leases/${lease.id}/inspections/[0-9a-f-]+$`),
    );

    // Verify custom Move-In item was automatically cloned to Move-Out!
    await expect(page.getByText(customLabel)).toBeVisible();

    // Fill Move-Out meters and keys
    await page.locator('#meter-electricity').fill('1450.5');
    await page.locator('#meter-water').fill('245');
    await page.locator('#meter-gas').fill('80');
    await page.locator('#keys-count').fill('2');

    // Mark "الدهانات والحوائط" / "Walls & Paint" as DAMAGED (1500 EGP) and custom fridge as MISSING (1000 EGP)
    await page
      .getByRole('radiogroup', { name: /الدهانات والحوائط|Walls & Paint/ })
      .getByRole('radio', { name: /تالف|Damaged/ })
      .click();
    await page
      .getByLabel(/(الدهانات والحوائط|Walls & Paint) (تكلفة الإصلاح|Est\. repair cost)/)
      .fill('1500');

    await page
      .getByRole('radiogroup', { name: customLabel })
      .getByRole('radio', { name: /مفقود|Missing/ })
      .click();
    await page
      .getByLabel(
        new RegExp(`${customLabel} (تكلفة الإصلاح|Est\\. repair cost)`),
      )
      .fill('1000');

    // Upload an after photo on Move-Out
    await page
      .locator('input[type="file"]')
      .first()
      .setInputFiles({
        name: 'walls-after.png',
        mimeType: 'image/png',
        buffer: VALID_PNG_BUFFER,
      });
    await expect(page.locator('img[alt="walls-after.png"]')).toBeVisible();

    // Finalize Move-Out (auto-saves dirty changes before locking!)
    await page
      .getByRole('button', { name: /اعتماد وتثبيت المحضر|Finalize & Lock/ })
      .click();
    const moveOutConfirm = page.getByRole('dialog');
    await expect(moveOutConfirm).toBeVisible();
    await moveOutConfirm
      .getByRole('button', { name: /اعتماد وتثبيت المحضر|Finalize & Lock/ })
      .click();
    await expect(
      page.getByText(/محضر معتمد ومقفول|Finalized & locked/),
    ).toBeVisible();

    // 6. Open Side-by-Side Comparison from Lease Inspections Tab
    await page.goto(`/leases/${lease.id}?tab=inspections`);
    await expect(page.getByText(/2 بنود تضررت|2 worsened/)).toBeVisible();
    await page
      .getByRole('link', { name: /مقارنة قبل وبعد|Compare Before/ })
      .click();
    await expect(page).toHaveURL(
      new RegExp(`/leases/${lease.id}/inspections/compare$`),
    );

    // Verify meter deltas, worsened badges, and print button
    await expect(page.getByText('450.50 kWh')).toBeVisible();
    await expect(page.getByText('45.00 m³')).toBeVisible();
    await expect(page.getByText('30.00 m³')).toBeVisible();
    await expect(
      page.getByText(/تضررت حالته|Worsened/).first(),
    ).toBeVisible();
    await expect(
      page.getByRole('button', { name: /طباعة \/ حفظ PDF|Print \/ Save PDF/ }),
    ).toBeVisible();

    // 7. Record linked security deposit deduction directly from Comparison
    await page
      .getByRole('button', {
        name: /تسجيل خصم من التأمين|Record Deposit Deduction/,
      })
      .click();

    const depositDialog = page.getByRole('dialog');
    await expect(depositDialog).toBeVisible();
    await expect(
      depositDialog.getByText(/سيتم ربط هذا الخصم رسمياً|officially linked/),
    ).toBeVisible();

    // Verify BOTH amount (2500) AND itemized reason were auto-pre-filled!
    await expect(depositDialog.locator('#dep-amount')).toHaveValue('2500');
    const reasonField = depositDialog.locator('textarea');
    await expect(reasonField).toHaveValue(new RegExp(customLabel));

    await depositDialog.locator('button[type="submit"]').click();
    await expect(depositDialog).toBeHidden();

    // 8. Verify Deposit Ledger shows the deduction with clickable evidence link
    await page.goto(`/leases/${lease.id}?tab=deposits`);
    await expect(
      page.getByRole('link', {
        name: /مرتبط بمحضر التسليم|Linked to move-out inspection/,
      }),
    ).toBeVisible();

    // 9. Mobile 375px viewport check on Comparison page (no horizontal overflow)
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto(`/leases/${lease.id}/inspections/compare`);
    await expect(page.getByText('450.50 kWh')).toBeVisible();
    const overflowPx = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    expect(overflowPx).toBeLessThanOrEqual(2);
  });
});
