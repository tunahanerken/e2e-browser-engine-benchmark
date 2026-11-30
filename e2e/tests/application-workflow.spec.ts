import { test, expect } from './engine-fixture';
import {
  CORPORATE_API_URL,
  CORPORATE_REVIEWERS,
  PUBLIC_API_URL,
  PUBLIC_UI_URL,
  fillPublicApplicationForm,
  loginCorporatePortal
} from './workflow-helpers';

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
    await loginCorporatePortal(page, CORPORATE_REVIEWERS.reviewer);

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

    await loginCorporatePortal(page, CORPORATE_REVIEWERS.reviewer);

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
