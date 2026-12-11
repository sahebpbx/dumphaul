import { test } from '@playwright/test';

test('debug console errors', async ({ page }) => {
  const errors = [];
  page.on('console', msg => {
    if (msg.type() === 'error') {
      errors.push(msg.text());
    }
  });
  page.on('pageerror', error => {
    errors.push(error.message);
  });
  
  await page.goto('/');
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(2000);
  
  console.log('Console errors:', errors);
  
  const operationsButton = page.getByRole('button', { name: 'Operations' });
  const ariaExpanded = await operationsButton.getAttribute('aria-expanded');
  console.log('Operations aria-expanded:', ariaExpanded);
  
  if (ariaExpanded === 'false') {
    await operationsButton.click();
  }
  
  const dispatchLink = page.getByRole('link', { name: 'Dispatch' });
  await dispatchLink.click();
  
  await page.waitForURL('/dispatch');
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(2000);
  
  console.log('Console errors after nav:', errors);
  
  const body = await page.locator('body').innerHTML();
  console.log('Body after nav length:', body.length);
  console.log('Body after nav:', body.substring(0, 5000));
});
