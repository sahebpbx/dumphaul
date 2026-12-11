import { test, expect } from '@playwright/test';

test('debug dispatch page', async ({ page }) => {
  // Enable console logging
  page.on('console', msg => console.log(`CONSOLE [${msg.type()}]:`, msg.text()));
  page.on('pageerror', err => console.log('PAGE ERROR:', err.message, err.stack));

  await page.goto('/');
  await page.waitForLoadState('networkidle');

  console.log('=== INITIAL PAGE ===');
  console.log('Body HTML length:', (await page.locator('body').innerHTML()).length);
  console.log('Root HTML:', await page.locator('#root').innerHTML());

  // Click dispatch
  await page.getByRole('link', { name: 'Dispatch' }).click();
  await page.waitForURL('/dispatch');
  await page.waitForLoadState('networkidle');

  console.log('=== AFTER NAVIGATION TO DISPATCH ===');
  console.log('URL:', page.url());
  console.log('Body HTML length:', (await page.locator('body').innerHTML()).length);
  console.log('Root HTML:', await page.locator('#root').innerHTML());
  console.log('Root outerHTML:', await page.locator('#root').evaluate(el => el.outerHTML));

  // Check for any h1
  const h1s = await page.locator('h1').all();
  console.log('H1 count:', h1s.length);
  for (const h1 of h1s) {
    console.log('H1:', await h1.textContent());
  }

  // Check for any content
  const allText = await page.locator('body').textContent();
  console.log('Body text length:', allText.length);
  console.log('Body text:', allText.substring(0, 500));
});