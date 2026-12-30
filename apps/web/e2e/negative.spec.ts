import { expect, test, type Page } from '@playwright/test';
async function registerAndLogin(page: Page) {
  await page.goto('/register');
  await page.getByLabel('Email').fill(`e2e-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@test.local`);
  await page.getByLabel('Password').fill('Passw0rd!123');
  await page.getByRole('button', { name: /create account/i }).click();
  await page.waitForURL('**/dashboard');
}

test('withdrawal rejects an overdraft', async ({ page }) => {
  await registerAndLogin(page);
  await page.goto('/accounts/new');
  await page.getByLabel('Account name').fill('Wallet');
  await page.getByLabel('Opening balance').fill('50');
  await page.getByRole('button', { name: /create account/i }).click();
  await page.waitForURL('**/accounts/**');
  await page.goto('/transactions/new?type=withdrawal');
  await page.getByLabel('From account').selectOption({ label: /Wallet/ });
  await page.getByPlaceholder('0.00').fill('999');
  await page.getByRole('button', { name: /record withdrawal/i }).click();
  await expect(page.getByText(/not enough balance/i)).toBeVisible();
});

test('transfer rejects cross-currency accounts', async ({ page }) => {
  await registerAndLogin(page);
  for (const [name, currency] of [['USD Wallet', 'USD'], ['EUR Wallet', 'EUR']]) {
    await page.goto('/accounts/new');
    await page.getByLabel('Account name').fill(name);
    await page.getByLabel('Currency').selectOption(currency);
    await page.getByRole('button', { name: /create account/i }).click();
    await page.waitForURL('**/accounts/**');
  }
  await page.goto('/transactions/new?type=transfer');
  await page.getByLabel('From').selectOption({ label: /USD Wallet/ });
  await page.getByLabel('To').selectOption({ label: /EUR Wallet/ });
  await expect(page.getByText(/currencies must match/i)).toBeVisible();
});

test('users cannot access another user’s account', async ({ browser }) => {
  const contextA = await browser.newContext();
  const pageA = await contextA.newPage();
  await registerAndLogin(pageA);
  await pageA.goto('/accounts/new');
  await pageA.getByLabel('Account name').fill('Private account');
  await pageA.getByRole('button', { name: /create account/i }).click();
  await pageA.waitForURL('**/accounts/**');
  const accountUrl = pageA.url();
  await contextA.close();

  const contextB = await browser.newContext();
  const pageB = await contextB.newPage();
  await registerAndLogin(pageB);
  await pageB.goto(accountUrl);
  await expect(pageB.getByText(/account not found/i)).toBeVisible({ timeout: 10_000 });
  await contextB.close();
});
