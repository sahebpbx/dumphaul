import { test, expect } from '@playwright/test';

test('debug settings page', async ({ page }) => {
  await page.goto('/');
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(1000);

  // Check console for errors
  const errors = [];
  page.on('console', msg => {
    if (msg.type() === 'error') errors.push(msg.text());
  });
  page.on('pageerror', err => errors.push(err.message));

  // Debug: Get the React root element
  const debugInfo = await page.evaluate(() => {
    const body = document.body.innerHTML.length;
    const title = document.title;
    const scripts = document.querySelectorAll('script');

    // Check if there's any error
    const errorEl = document.querySelector('[data-react-error]');
    const frag = document.getElementById('root')?.innerHTML;

    return {
      bodyLength: body,
      title,
      scriptCount: scripts.length,
      errorEl: errorEl?.textContent,
      rootFrag: frag ? frag.length : 0,
      rootContent: frag ? frag.substring(0, 500) : null
    };
  });

  console.log('Debug info:', JSON.stringify(debugInfo, null, 2));
  console.log('Console errors:', errors);

  // Navigate to settings
  await page.getByRole('link', { name: 'Settings' }).click();
  await page.waitForURL('/settings');
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(1000);

  // Check again after navigation
  const debugInfo2 = await page.evaluate(() => {
    const body = document.body.innerHTML.length;
    const title = document.title;
    const fragments = [];
    const root = document.getElementById('root');
    if (root) {
      fragments.push(root.innerHTML.substring(0, 1000));
    }

    return {
      bodyLength: body,
      title,
      rootContent: root?.innerHTML.substring(0, 1000) || 'no root'
    };
  });

  console.log('After navigation Debug info:', JSON.stringify(debugInfo2, null, 2));
  console.log('Console errors:', errors);

  // Try to get screenshot
  await page.screenshot({ path: 'test-results/debug-settings.png', fullPage: true });

  // Report all errors
  if (errors.length > 0) {
    console.log('ERRORS FOUND:', errors);
  }
});