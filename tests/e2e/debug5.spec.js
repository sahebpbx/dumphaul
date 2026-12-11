import { test } from '@playwright/test';

test('debug console errors detail', async ({ page }) => {
  const errors = [];
  page.on('console', msg => {
    if (msg.type() === 'error') {
      errors.push({ type: 'console', text: msg.text(), location: msg.location() });
    }
  });
  page.on('pageerror', error => {
    errors.push({ type: 'pageerror', message: error.message, stack: error.stack });
  });
  
  await page.goto('/');
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(2000);
  
  console.log('Console errors:', JSON.stringify(errors, null, 2));
  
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
  await page.waitForTimeout(3000);
  
  console.log('Console errors after nav:', JSON.stringify(errors, null, 2));
  
  const body = await page.locator('body').innerHTML();
  console.log('Body after nav length:', body.length);
});
