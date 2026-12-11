import { test, expect } from '@playwright/test';

test('debug dispatch page 2', async ({ page }) => {
  await page.goto('/');
  await page.waitForLoadState('networkidle');
  
  // Check page body
  const body = await page.locator('body').innerHTML();
  console.log('Body length:', body.length);
  console.log('Body contains root:', body.includes('root'));
  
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
  
  // Debug: print page title and h1 elements
  const title = await page.title();
  console.log('Page title:', title);
  
  const h1Elements = await page.locator('h1').allTextContents();
  console.log('All h1 elements:', h1Elements);
  
  // Check for main element
  const mainElements = await page.locator('main').allTextContents();
  console.log('All main elements:', mainElements);
  
  // Check for any content
  const body2 = await page.locator('body').innerHTML();
  console.log('Body after nav length:', body2.length);
});
