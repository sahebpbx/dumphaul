import { test, expect } from '@playwright/test';

test('debug invoices page', async ({ page }) => {
  await page.goto('/');
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(1000);

  // Check console for errors
  const errors = [];
  page.on('console', msg => {
    if (msg.type() === 'error') errors.push(msg.text());
  });
  page.on('pageerror', err => errors.push(err.message));

  // Navigate to invoices
  await page.getByRole('link', { name: 'Invoices' }).click();
  await page.waitForURL('/invoices');
  await page.waitForLoadState('networkidle');

  console.log('Console errors:', errors);
  console.log('URL:', page.url());

  // Check if body contains expected content
  const body = await page.locator('body').innerHTML();
  console.log('Body length:', body.length);

  // Check for the h1
  const h1 = await page.locator('h1:has-text("Invoices")');
  console.log('H1 count:', await h1.count());

  // Try to find the element differently
  const h1s = await page.locator('h1').allTextContents();
  console.log('All H1s:', h1s);

  // Check body content for "Invoices"
  const hasInvoices = await page.locator('text=Invoices').count();
  console.log('Elements containing "Invoices":', hasInvoices);
});