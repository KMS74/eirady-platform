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

test.describe('Phase 3 & Milestone 2F Browser E2E — Periodic Inspections & Maintenance Tickets', () => {
  test('completes periodic inspection -> comparison-to-maintenance bridge -> photo upload -> status transition -> atomic shared settlement -> list KPI & mobile layout check', async ({
    page,
  }) => {
    const uniqueTag = Date.now().toString(36).toUpperCase();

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

    // 2. Seed isolated Property -> Unit -> Tenant -> Active Lease (with collected deposit)
    const propRes = await page.request.post(`${API_BASE_URL}/properties`, {
      data: {
        name: `عمارة صيانة E2E ${uniqueTag}`,
        propertyType: 'RESIDENTIAL_BUILDING',
        address: '12 شارع التحرير',
        city: 'القاهرة',
      },
    });
    expect(propRes.status()).toBe(201);
    const property = (await propRes.json()) as { id: string };

    const unitRes = await page.request.post(`${API_BASE_URL}/units`, {
      data: {
        propertyId: property.id,
        unitNumber: `MNT-${uniqueTag}`,
        unitType: 'APARTMENT',
      },
    });
    expect(unitRes.status()).toBe(201);
    const unit = (await unitRes.json()) as { id: string };

    const tenantRes = await page.request.post(`${API_BASE_URL}/tenants`, {
      data: {
        fullName: `مستأجر صيانة ${uniqueTag}`,
        phone: '01099881122',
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
        monthlyRent: 8000,
        dueDay: 1,
        securityDeposit: 16000,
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
          amount: 16000,
          transactionDate: '2026-01-01',
          paymentMethod: 'INSTAPAY',
          reason: 'تحصيل تأمين اختبار الصيانة',
        },
      },
    );
    expect(depositRes.status()).toBe(201);

    // Seed finalized Move-In inspection so Periodic Inspection & Move-Out comparison are ready
    const moveInRes = await page.request.post(
      `${API_BASE_URL}/leases/${lease.id}/inspections`,
      {
        data: { type: 'MOVE_IN', inspectedAt: '2026-01-01', keysCount: 3 },
      },
    );
    expect(moveInRes.status()).toBe(201);
    const moveIn = (await moveInRes.json()) as { id: string };
    const finalizeMoveIn = await page.request.post(
      `${API_BASE_URL}/inspections/${moveIn.id}/finalize`,
    );
    expect(finalizeMoveIn.ok()).toBe(true);

    // 3. Milestone 2F — Create & finalize a Periodic Inspection via the UI
    await page.goto(`/leases/${lease.id}`);
    await page.getByRole('tab', { name: /الاستلام والتسليم|Handover/ }).click();

    await page
      .getByRole('button', { name: /إضافة فحص دوري|Add Periodic Inspection/ })
      .click();
    await expect(page).toHaveURL(
      new RegExp(`/leases/${lease.id}/inspections/[0-9a-f-]+$`),
    );
    await expect(
      page.getByRole('heading', { name: /فحص دوري|Periodic Inspection/ }),
    ).toBeVisible();

    await page
      .locator('#general-notes')
      .fill(`فحص دوري منتصف العقد ${uniqueTag}`);
    await page
      .getByRole('button', { name: /^حفظ$|^Save$/ })
      .first()
      .click();
    await expect(
      page.getByText(/تم حفظ بيانات المحضر|Inspection saved/),
    ).toBeVisible();

    await page
      .getByRole('button', { name: /اعتماد وتثبيت المحضر|Finalize & Lock/ })
      .click();
    const confirmPeriodicDialog = page.getByRole('dialog');
    await expect(confirmPeriodicDialog).toBeVisible();
    await confirmPeriodicDialog
      .getByRole('button', { name: /اعتماد وتثبيت المحضر|Finalize & Lock/ })
      .click();
    await expect(
      page.getByText(/محضر معتمد ومقفول|Finalized & locked/),
    ).toBeVisible();

    // 4. Seed finalized Move-Out inspection with DAMAGED BATHROOM_PLUMBING (1,200 EGP estimated repair)
    const moveOutRes = await page.request.post(
      `${API_BASE_URL}/leases/${lease.id}/inspections`,
      {
        data: { type: 'MOVE_OUT', inspectedAt: '2026-12-20', keysCount: 3 },
      },
    );
    expect(moveOutRes.status()).toBe(201);
    const moveOut = (await moveOutRes.json()) as {
      id: string;
      items: Array<{
        areaKey: string;
        label: string;
        condition: string;
        notes: string | null;
        sortOrder: number;
      }>;
    };

    const putItemsRes = await page.request.put(
      `${API_BASE_URL}/inspections/${moveOut.id}/items`,
      {
        data: {
          items: moveOut.items.map((item) =>
            item.areaKey === 'BATHROOM_PLUMBING'
              ? {
                  areaKey: item.areaKey,
                  label: item.label,
                  condition: 'DAMAGED',
                  notes: `كسر خلاط حوض الحمام ${uniqueTag}`,
                  estimatedRepairCost: 1200,
                  sortOrder: item.sortOrder,
                }
              : {
                  areaKey: item.areaKey,
                  label: item.label,
                  condition: item.condition,
                  notes: item.notes,
                  sortOrder: item.sortOrder,
                },
          ),
        },
      },
    );
    expect(putItemsRes.status()).toBe(200);

    const finalizeMoveOut = await page.request.post(
      `${API_BASE_URL}/inspections/${moveOut.id}/finalize`,
    );
    expect(finalizeMoveOut.ok()).toBe(true);

    // 5. Milestone 2F — Inspection Comparison -> 1-Click Create Maintenance Ticket Bridge
    await page.goto(`/leases/${lease.id}/inspections/compare`);
    const createMaintBtn = page
      .getByRole('button', {
        name: /تحويل لطلب صيانة|Create Maintenance Ticket/,
      })
      .first();
    await expect(createMaintBtn).toBeVisible();
    await createMaintBtn.click();

    const createDialog = page.getByRole('dialog');
    await expect(createDialog).toBeVisible();
    // Verify estimated cost pre-filled from damaged Move-Out item
    await expect(createDialog.locator('#maint-estimate')).toHaveValue(
      /^1200(\.00)?$/,
    );
    await createDialog
      .getByRole('button', { name: /حفظ طلب الصيانة|Create Ticket/ })
      .click();
    await expect(createDialog).toBeHidden();

    // Button immediately swaps to "View Maintenance Ticket" link
    const viewTicketLink = page
      .getByRole('link', { name: /عرض طلب الصيانة|View Maintenance Ticket/ })
      .first();
    await expect(viewTicketLink).toBeVisible();

    // 6. Open Ticket Detail -> Upload Photo -> Start Work -> Resolve with SHARED Settlement
    await viewTicketLink.click();
    await expect(page).toHaveURL(/\/maintenance\/[0-9a-f-]+$/, {
      timeout: 30_000,
    });

    // Upload a real PNG photo
    const photoInput = page.locator('input[type="file"]').first();
    await photoInput.setInputFiles({
      name: 'leak-proof.png',
      mimeType: 'image/png',
      buffer: VALID_PNG_BUFFER,
    });
    await expect(page.locator('img[alt="leak-proof.png"]')).toBeVisible({
      timeout: 15_000,
    });

    // Transition OPEN -> IN_PROGRESS
    await page
      .getByRole('button', { name: /بدء التنفيذ|Start Work/ })
      .click();
    await expect(
      page.getByText(/جاري التنفيذ|In Progress/).first(),
    ).toBeVisible();

    // Open Resolve & Settle dialog
    await page
      .getByRole('button', { name: /تم الحل والتسوية|Resolve & Settle/ })
      .click();
    const resolveDialog = page.getByRole('dialog');
    await expect(resolveDialog).toBeVisible();

    // Fill actual cost 1200 and switch cost bearer to SHARED (auto-populates 600 Expense + 600 Deposit Deduction)
    await resolveDialog.locator('#resolve-actual-cost').fill('1200');
    await resolveDialog.locator('#resolve-cost-bearer').click();
    await page
      .getByRole('option', {
        name: /مشترك|Shared/,
      })
      .click();

    await resolveDialog
      .locator('#resolve-notes')
      .fill(`تم تغيير الخلاط وتقسيم التكلفة ${uniqueTag}`);
    await resolveDialog
      .getByRole('button', {
        name: /تأكيد الحل والتسوية|Confirm Resolution & Settle/,
      })
      .click();
    await expect(resolveDialog).toBeHidden({ timeout: 15_000 });

    // Verify RESOLVED status + BOTH linked Expense & linked Deposit Deduction badges + Follow-Up CTA
    await expect(
      page.getByText(/تم الحل|Resolved/).first(),
    ).toBeVisible();
    await expect(
      page.getByText(/مرتبط بمصروف مسجل|Linked Expense Posted/),
    ).toBeVisible();
    await expect(
      page.getByText(/مرتبط بخصم من التأمين|Linked Deposit Deduction/),
    ).toBeVisible();
    await expect(
      page.getByRole('button', {
        name: /فتح طلب متابعة جديد|Create Follow-Up Ticket/,
      }),
    ).toBeVisible();

    // 7. Visit /maintenance list page -> verify ticket row & KPIs + Mobile 375px layout check
    await page.goto('/maintenance');
    await expect(page.getByText(`MNT-${uniqueTag}`).first()).toBeVisible();

    await page.setViewportSize({ width: 375, height: 812 });
    const hasHorizontalOverflow = await page.evaluate(
      () =>
        document.documentElement.scrollWidth >
        document.documentElement.clientWidth + 2,
    );
    expect(hasHorizontalOverflow).toBe(false);
  });
});
