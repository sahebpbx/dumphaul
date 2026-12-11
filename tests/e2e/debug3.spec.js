import { test } from '@playwright/test';

test('debug dispatch page 3', async ({ page }) => {
  await page.goto('/');
  await page.waitForLoadState('networkidle');
  
  // Check initial page
  const initialBody = await page.locator('body').innerHTML();
  console.log('Initial body length:', initialBody.length);
  console.log('Initial body contains Dashboard:', initialBody.includes('Dashboard'));
  
  // Check sidebar state
  const operationsButton = page.getByRole('button', { name: 'Operations' });
  const ariaExpanded = await operationsButton.getAttribute('aria-expanded');
  console.log('Operations aria-expanded:', ariaExpanded);
  
  if (ariaExpanded === 'false') {
    await operationsButton.click();
  }
  
  // Find and click Dispatch link
  const dispatchLink = page.getByRole('link', { name: 'Dispatch' });
  await dispatchLink.click();
  
  await page.waitForURL('/dispatch');
  
  // Wait for network idle
  await page.waitForLoadState('networkidle');
  
  // Debug: print page body
  const body = await page.locator('body').innerHTML();
  console.log('Body after nav length:', body.length);
  console.log('Body after nav:', body.substring(0, 5000));
});
