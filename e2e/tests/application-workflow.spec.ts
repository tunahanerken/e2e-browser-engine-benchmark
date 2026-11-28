import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { test, expect } from './engine-fixture';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const SAMPLE_FILE = path.resolve(__dirname, '../fixtures/sample-document.txt');

const PUBLIC_UI_URL = process.env.PUBLIC_UI_URL || 'http://public-ui';
const CORPORATE_UI_URL = process.env.CORPORATE_UI_URL || 'http://corporate-ui';
const PUBLIC_API_URL = process.env.PUBLIC_API_URL || 'http://public-api:8080';
const CORPORATE_API_URL = process.env.CORPORATE_API_URL || 'http://corporate-api:8080';

async function fillPublicApplicationForm(
  page: import('@playwright/test').Page,
  opts: {
    fullName: string;
    email: string;
    phoneDigits: string;
    projectTitle: string;
    category: string;
    city: string;
    sectorQuery: string;
    sectorOption: string;
    tags: string[];
    startDay: string;
    endDay: string;
    budget: string;
    ratingIndex: number;
    supportType: string;
    urgent: boolean;
    summary: string;
    uploadFile: boolean;
  }
): Promise<string> {
  await page.goto(PUBLIC_UI_URL, { waitUntil: 'networkidle' });
  await expect(page.getByRole('heading', { name: /Proje & Hibe Başvuru Portalı/i })).toBeVisible();

  // Wait for catalog API options to hydrate
  await expect(page.getByTestId('input-fullName')).toBeVisible();

  // 1. InputText + Email + InputMask
  await page.getByTestId('input-fullName').fill(opts.fullName);
  await page.getByTestId('input-email').fill(opts.email);

  const phoneInput = page.locator('#phone');
  await phoneInput.click();
  await phoneInput.pressSequentially(opts.phoneDigits, { delay: 15 });

  // 2. Project Title + Filterable Select (Category) + Select (City)
  await page.getByTestId('input-projectTitle').fill(opts.projectTitle);

  await page.getByTestId('select-category').click();
  const catFilter = page.locator('.p-select-filter');
  if (await catFilter.isVisible()) {
    await catFilter.fill(opts.category.slice(0, 6));
  }
  await page.getByRole('option', { name: opts.category, exact: true }).click();

  await page.getByTestId('select-city').click();
  await page.getByRole('option', { name: opts.city, exact: true }).click();

  // 3. AutoComplete (Sector)
  const sectorInput = page.locator('#sector');
  await sectorInput.click();
  await sectorInput.fill(opts.sectorQuery);
  await page.getByRole('option', { name: opts.sectorOption }).first().click();

  // 4. MultiSelect (Technologies)
  await page.getByTestId('multiselect-tags').click();
  for (const tag of opts.tags) {
    await page.getByRole('option', { name: tag, exact: true }).click();
  }
  await page.keyboard.press('Escape');

  // 5. DateTimePicker (Planned Start Date + Time)
  const startPickerTrigger = page.getByTestId('datepicker-start').locator('button').first();
  await startPickerTrigger.click();
  // Adjust time FIRST while popup is open and stable, then pick the day
  const hourInc = page.locator('.p-datepicker-hour-picker button').first();
  await expect(hourInc).toBeVisible();
  await hourInc.click();
  const startDayCell = page
    .locator('.p-datepicker-calendar td:not(.p-datepicker-other-month)')
    .getByText(opts.startDay, { exact: true })
    .first();
  await startDayCell.click();
  await page.keyboard.press('Escape');

  // 6. DatePicker (Target End Date)
  const endPickerTrigger = page.getByTestId('datepicker-end').locator('button').first();
  await endPickerTrigger.click();
  const endDayCell = page
    .locator('.p-datepicker-calendar td:not(.p-datepicker-other-month)')
    .getByText(opts.endDay, { exact: true })
    .first();
  await endDayCell.click();

  // 7. InputNumber (Requested Budget)
  const budgetInput = page.locator('#requestedBudget');
  await budgetInput.click();
  await budgetInput.press('ControlOrMeta+a');
  await budgetInput.fill(opts.budget);
  await budgetInput.press('Tab');

  // 8. Slider (Priority Level: move right twice via keyboard)
  const sliderHandle = page.getByTestId('slider-priority').locator('[role="slider"], .p-slider-handle').first();
  await sliderHandle.click();
  await sliderHandle.press('ArrowRight');
  await sliderHandle.press('ArrowRight');
  await expect(page.getByTestId('priority-value')).toHaveText('80');

  // 9. Rating (1-5 stars)
  await page.getByTestId('rating-readiness').locator('.p-rating-option').nth(opts.ratingIndex).click();
  await expect(page.getByTestId('rating-value')).toHaveText(String(opts.ratingIndex + 1));

  // 10. ToggleSwitch (IsUrgent)
  if (opts.urgent) {
    await page.getByTestId('toggle-urgent').click();
  }

  // 11. RadioButton (Support Type)
  await page.locator(`label[for="support-${opts.supportType}"]`).click();

  // 12. Textarea (Summary)
  await page.getByTestId('textarea-summary').fill(opts.summary);

  // 13. FileUpload (uploads to .NET 10 PublicApi /api/applications/upload)
  if (opts.uploadFile) {
    const fileInput = page.getByTestId('fileupload-attachment').locator('input[type="file"]');
    await fileInput.setInputFiles(SAMPLE_FILE);
    await expect(page.getByTestId('uploaded-file-info')).toContainText('sample-document.txt');
  }

  // 14. Checkbox (KVKK terms)
  await page.locator('label[for="acceptedTerms"]').click();

  // 15. Submit form
  await page.getByTestId('submit-application-btn').locator('button').click();
  await expect(page.getByTestId('submission-success-card')).toBeVisible();
  await expect(page.getByTestId('created-status-tag')).toContainText('İncelemede');

  const trackingCode = (await page.getByTestId('created-tracking-code').innerText()).trim();
  expect(trackingCode).toMatch(/^APP-2026-[A-Z0-9]{6}$/);
  return trackingCode;
}

async function loginCorporatePortal(page: import('@playwright/test').Page): Promise<void> {
  await page.goto(CORPORATE_UI_URL, { waitUntil: 'networkidle' });
  await expect(page.getByTestId('corp-login-card')).toBeVisible();

  await page.getByTestId('login-email').fill('reviewer@corp.local');
  await page.locator('#corpPassword').fill('CorpPass123!');
  await page.getByTestId('login-submit').locator('button').click();

  await expect(page.getByTestId('reviewer-name')).toContainText('Selin Arslan');
  await expect(page.getByTestId('reviews-table')).toBeVisible();
}

test.describe('Public -> Corporate .NET 10 + OpenNG E2E Suite', () => {
  test('1. API Health & Auth Contracts (.NET 10 PublicApi + CorporateApi)', async ({ request }) => {
    const pubHealth = await request.get(`${PUBLIC_API_URL}/api/health`);
    expect(pubHealth.status()).toBe(200);
    const pubJson = await pubHealth.json();
    expect(pubJson.service).toBe('PublicApi');
    expect(pubJson.runtime).toContain('10.');

    const corpHealth = await request.get(`${CORPORATE_API_URL}/api/health`);
    expect(corpHealth.status()).toBe(200);
    const corpJson = await corpHealth.json();
    expect(corpJson.service).toBe('CorporateApi');

    // Corporate reviews endpoint must reject unauthenticated requests
    const unauth = await request.get(`${CORPORATE_API_URL}/api/reviews`);
    expect(unauth.status()).toBe(401);

    // Corporate login succeeds and unlocks reviews list
    const loginRes = await request.post(`${CORPORATE_API_URL}/api/auth/login`, {
      data: { email: 'reviewer@corp.local', password: 'CorpPass123!' }
    });
    expect(loginRes.status()).toBe(200);
    const { token } = await loginRes.json();
    expect(token).toBeTruthy();

    const reviewsRes = await request.get(`${CORPORATE_API_URL}/api/reviews`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    expect(reviewsRes.status()).toBe(200);
    const reviews = await reviewsRes.json();
    expect(Array.isArray(reviews)).toBe(true);
    expect(reviews.length).toBeGreaterThanOrEqual(2);
  });

  test('2. Public UI Validation & Accessibility Feedback (OpenNG)', async ({ page, engineName }) => {
    await page.goto(PUBLIC_UI_URL, { waitUntil: 'networkidle' });
    await expect(page.getByTestId('input-fullName')).toBeVisible();

    // Capture runtime browser userAgent as test annotation
    const userAgent = await page.evaluate(() => navigator.userAgent);
    test.info().annotations.push({ type: 'userAgent', description: userAgent });
    test.info().annotations.push({ type: 'engine', description: engineName });

    // Submit empty form without disabling button -> validation summary must appear
    await page.getByTestId('submit-application-btn').locator('button').click();
    await expect(page.getByTestId('validation-summary')).toBeVisible();
    await expect(page.getByTestId('input-fullName')).toHaveAttribute('aria-invalid', 'true');
    await expect(page.getByTestId('input-email')).toHaveAttribute('aria-invalid', 'true');
  });

  test('3. Full OpenNG Form + Upload -> Corporate Approve -> Public Status Verified', async ({
    page,
    engineName
  }) => {
    const trackingCode = await fillPublicApplicationForm(page, {
      fullName: `Tunahan Test (${engineName})`,
      email: 'tunahan.approve@example.com',
      phoneDigits: '5329876543',
      projectTitle: `Otonom Kalite Motoru [${engineName}]`,
      category: 'Teknoloji Ar-Ge',
      city: 'İstanbul',
      sectorQuery: 'Yazılım',
      sectorOption: 'Yazılım & Yapay Zeka',
      tags: ['.NET 10', 'Angular', 'Docker'],
      startDay: '18',
      endDay: '25',
      budget: '480000',
      ratingIndex: 4, // 5/5 stars
      supportType: 'Ortak Yatırım',
      urgent: true,
      summary: 'Çoklu tarayıcı motoru ile uçtan uca doğrulama yapan yüksek performanslı kurumsal test platformu.',
      uploadFile: true
    });

    // Switch to Corporate UI and approve the submitted application
    await loginCorporatePortal(page);

    await page.getByTestId('filter-search').fill(trackingCode);
    await page.getByTestId('btn-apply-filters').locator('button').click();

    const row = page.getByTestId(`row-${trackingCode}`);
    await expect(row).toBeVisible();
    await expect(page.getByTestId(`status-${trackingCode}`)).toContainText('Beklemede');

    await page.getByTestId(`review-btn-${trackingCode}`).locator('button').click();
    await expect(page.getByTestId('dialog-tracking-code')).toHaveText(trackingCode);

    // Choose approval reason via OpenNG Select inside modal
    await page.getByTestId('decision-reason').click();
    await page.getByRole('option', { name: /Yüksek İnovasyon Potansiyeli/i }).click();

    // Update approved budget
    const approvedBudgetInput = page.locator('#decisionBudget');
    await approvedBudgetInput.click();
    await approvedBudgetInput.press('ControlOrMeta+a');
    await approvedBudgetInput.fill('450000');
    await approvedBudgetInput.press('Tab');

    // Enter corporate approval note & approve
    const approvalNote = `Kurumsal komite tarafından ${engineName} koşusunda onaylandı.`;
    await page.getByTestId('decision-note').fill(approvalNote);
    await page.getByTestId('btn-approve').locator('button').click();

    // Dialog closes & row updates to Onaylandı
    await expect(page.getByTestId('dialog-tracking-code')).toBeHidden();
    await expect(page.getByTestId(`status-${trackingCode}`)).toContainText('Onaylandı');

    // Return to Public UI and verify status lookup reflects Corporate approval
    await page.goto(PUBLIC_UI_URL, { waitUntil: 'networkidle' });
    await page.getByTestId('tab-status').click();
    await page.getByTestId('input-lookup-code').fill(trackingCode);
    await page.getByTestId('btn-lookup-submit').locator('button').click();

    await expect(page.getByTestId('lookup-result-card')).toBeVisible();
    await expect(page.getByTestId('lookup-status-tag')).toContainText('Onaylandı');
    await expect(page.getByTestId('lookup-reviewer-note')).toContainText(approvalNote);
  });

  test('4. Public Application -> Corporate Reject -> Public Status Verified', async ({
    page,
    engineName
  }) => {
    const trackingCode = await fillPublicApplicationForm(page, {
      fullName: `Deniz Red (${engineName})`,
      email: 'deniz.reject@example.com',
      phoneDigits: '5051112233',
      projectTitle: `Yüksek Maliyetli Pilot [${engineName}]`,
      category: 'Dijital Altyapı',
      city: 'Ankara',
      sectorQuery: 'Finans',
      sectorOption: 'Finansal Teknolojiler',
      tags: ['PostgreSQL', 'Rust'],
      startDay: '20',
      endDay: '28',
      budget: '950000',
      ratingIndex: 2, // 3/5 stars
      supportType: 'Hibe',
      urgent: false,
      summary: 'Yüksek bütçeli deneysel altyapı dönüşüm projesi; kurumsal red senaryosu testi.',
      uploadFile: false
    });

    await loginCorporatePortal(page);

    await page.getByTestId('filter-search').fill(trackingCode);
    await page.getByTestId('btn-apply-filters').locator('button').click();

    await expect(page.getByTestId(`row-${trackingCode}`)).toBeVisible();
    await page.getByTestId(`review-btn-${trackingCode}`).locator('button').click();
    await expect(page.getByTestId('dialog-tracking-code')).toHaveText(trackingCode);

    // Choose rejection reason via OpenNG Select
    await page.getByTestId('decision-reason').click();
    await page.getByRole('option', { name: /Bütçe Limiti Aşıldı/i }).click();

    const rejectionNote = `Bütçe tavanı aşıldığı için ${engineName} koşusunda reddedildi.`;
    await page.getByTestId('decision-note').fill(rejectionNote);
    await page.getByTestId('btn-reject').locator('button').click();

    await expect(page.getByTestId('dialog-tracking-code')).toBeHidden();
    await expect(page.getByTestId(`status-${trackingCode}`)).toContainText('Reddedildi');

    // Verify rejected status on Public UI
    await page.goto(PUBLIC_UI_URL, { waitUntil: 'networkidle' });
    await page.getByTestId('tab-status').click();
    await page.getByTestId('input-lookup-code').fill(trackingCode);
    await page.getByTestId('btn-lookup-submit').locator('button').click();

    await expect(page.getByTestId('lookup-result-card')).toBeVisible();
    await expect(page.getByTestId('lookup-status-tag')).toContainText('Reddedildi');
    await expect(page.getByTestId('lookup-reviewer-note')).toContainText(rejectionNote);
    await expect(page.getByTestId('lookup-reviewer-note')).toContainText('BUDGET_EXCEEDED');
  });
});
