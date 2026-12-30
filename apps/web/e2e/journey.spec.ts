import { expect, test } from '@playwright/test';
const uniqueEmail = () => `e2e-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@test.local`;

test('register → account → goal → deposit → allocate → dashboard', async ({ page }) => {
  await page.goto('/register');
  await page.getByLabel('Email').fill(uniqueEmail());
  await page.getByLabel('Password').fill('Passw0rd!123');
  await page.getByRole('button', { name: /create account/i }).click();
  await page.waitForURL('**/dashboard', { timeout: 15_000 });

  await page.goto('/accounts/new');
  await page.getByLabel('Account name').fill('Test Bank');
  await page.getByLabel('Currency').selectOption('USD');
  await page.getByLabel('Type').selectOption('bank');
  await page.getByLabel('Opening balance').fill('500');
  await page.getByRole('button', { name: /create account/i }).click();
  await page.waitForURL('**/accounts/**');
  await expect(page.getByText('$500.00').first()).toBeVisible();

  await page.goto('/goals/new');
  await page.getByLabel('Goal name').fill('Emergency Fund');
  await page.getByLabel('Target amount').fill('1000');
  await page.getByRole('button', { name: /create goal/i }).click();
  await page.waitForURL('**/goals/**');

  await page.goto('/transactions/new?type=deposit');
  await page.getByLabel('Into account').selectOption({ label: /Test Bank/ });
  await page.getByPlaceholder('0.00').fill('250');
  await page.getByLabel(/Allocate to goal/i).selectOption({ label: /Emergency Fund/ });
  await page.getByRole('button', { name: /record deposit/i }).click();
  await page.waitForURL('**/transactions');

  await page.goto('/dashboard');
  await expect(page.getByText('$750.00').first()).toBeVisible();
  await expect(page.getByText('Emergency Fund').first()).toBeVisible();
  await page.goto('/goals');
  await page.getByText('Emergency Fund').first().click();
  await expect(page.getByText('25% complete')).toBeVisible();
});
