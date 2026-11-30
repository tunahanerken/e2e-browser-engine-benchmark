import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Page } from '@playwright/test';
import { expect } from './engine-fixture';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const SAMPLE_FILE = path.resolve(__dirname, '../fixtures/sample-document.txt');
export const PUBLIC_UI_URL = process.env.PUBLIC_UI_URL || 'http://public-ui';
export const CORPORATE_UI_URL = process.env.CORPORATE_UI_URL || 'http://corporate-ui';
export const PUBLIC_API_URL = process.env.PUBLIC_API_URL || 'http://public-api:8080';
export const CORPORATE_API_URL = process.env.CORPORATE_API_URL || 'http://corporate-api:8080';

export interface PublicApplicationInput {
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
  sliderStepsRight?: number;
}

export interface CorporateReviewerCredentials {
  email: string;
  password: string;
  expectedName: string;
}

export const CORPORATE_REVIEWERS = {
  reviewer: {
    email: 'reviewer@corp.local',
    password: 'CorpPass123!',
    expectedName: 'Selin Arslan'
  },
  admin: {
    email: 'admin@corp.local',
    password: 'AdminPass123!',
    expectedName: 'Kerem Yıldız'
  }
} as const satisfies Record<string, CorporateReviewerCredentials>;

export async function fillPublicApplicationForm(
  page: Page,
  opts: PublicApplicationInput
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

  // 8. Slider (Priority Level: default 70, step 5 -> +2 steps = 80)
  const stepsRight = opts.sliderStepsRight ?? 2;
  const sliderHandle = page
    .getByTestId('slider-priority')
    .locator('[role="slider"], .p-slider-handle')
    .first();
  await sliderHandle.click();
  for (let i = 0; i < stepsRight; i++) {
    await sliderHandle.press('ArrowRight');
  }
  const expectedPriority = String(Math.min(100, 70 + stepsRight * 5));
  await expect(page.getByTestId('priority-value')).toHaveText(expectedPriority);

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

export async function loginCorporatePortal(
  page: Page,
  credentials: CorporateReviewerCredentials = CORPORATE_REVIEWERS.reviewer
): Promise<void> {
  await page.goto(CORPORATE_UI_URL, { waitUntil: 'networkidle' });
  await expect(page.getByTestId('corp-login-card')).toBeVisible();

  await page.getByTestId('login-email').fill(credentials.email);
  await page.locator('#corpPassword').fill(credentials.password);
  await page.getByTestId('login-submit').locator('button').click();

  await expect(page.getByTestId('reviewer-name')).toContainText(credentials.expectedName);
  await expect(page.getByTestId('reviews-table')).toBeVisible();
}

export async function reviewAndVerifyLifecycle(
  page: Page,
  opts: {
    trackingCode: string;
    reviewer: CorporateReviewerCredentials;
    decision: 'approve' | 'reject';
    reasonPattern: RegExp;
    expectedReasonCode: string;
    approvedBudget?: string;
    note: string;
  }
): Promise<void> {
  await loginCorporatePortal(page, opts.reviewer);

  await page.getByTestId('filter-search').fill(opts.trackingCode);
  await page.getByTestId('btn-apply-filters').locator('button').click();

  const row = page.getByTestId(`row-${opts.trackingCode}`);
  await expect(row).toBeVisible();
  await expect(page.getByTestId(`status-${opts.trackingCode}`)).toContainText('Beklemede');

  await page.getByTestId(`review-btn-${opts.trackingCode}`).locator('button').click();
  await expect(page.getByTestId('dialog-tracking-code')).toHaveText(opts.trackingCode);

  // Choose decision reason via OpenNG Select inside modal
  await page.getByTestId('decision-reason').click();
  await page.getByRole('option', { name: opts.reasonPattern }).click();

  if (opts.decision === 'approve' && opts.approvedBudget) {
    const approvedBudgetInput = page.locator('#decisionBudget');
    await approvedBudgetInput.click();
    await approvedBudgetInput.press('ControlOrMeta+a');
    await approvedBudgetInput.fill(opts.approvedBudget);
    await approvedBudgetInput.press('Tab');
  }

  await page.getByTestId('decision-note').fill(opts.note);
  const actionBtnTestId = opts.decision === 'approve' ? 'btn-approve' : 'btn-reject';
  const expectedStatusText = opts.decision === 'approve' ? 'Onaylandı' : 'Reddedildi';

  await page.getByTestId(actionBtnTestId).locator('button').click();

  await expect(page.getByTestId('dialog-tracking-code')).toBeHidden();
  await expect(page.getByTestId(`status-${opts.trackingCode}`)).toContainText(expectedStatusText);

  // Return to Public UI and verify status lookup reflects Corporate decision
  await page.goto(PUBLIC_UI_URL, { waitUntil: 'networkidle' });
  await page.getByTestId('tab-status').click();
  await page.getByTestId('input-lookup-code').fill(opts.trackingCode);
  await page.getByTestId('btn-lookup-submit').locator('button').click();

  await expect(page.getByTestId('lookup-result-card')).toBeVisible();
  await expect(page.getByTestId('lookup-status-tag')).toContainText(expectedStatusText);
  await expect(page.getByTestId('lookup-reviewer-note')).toContainText(opts.note);
  await expect(page.getByTestId('lookup-reviewer-note')).toContainText(opts.expectedReasonCode);
}
