import { test, expect } from '@playwright/test';

test.describe('HaulFlow App', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    // Wait for the app to load
    await page.waitForLoadState('networkidle');
  });

  test('loads dashboard successfully', async ({ page }) => {
    // Check that the dashboard is visible
    await expect(page.locator('h1:has-text("Dashboard")')).toBeVisible();

    // Check that stats cards are visible
    await expect(page.getByText('Active Loads')).toBeVisible();
    await expect(page.getByText('Available Trucks')).toBeVisible();
    await expect(page.getByText('Outstanding')).toBeVisible();
    await expect(page.getByText('Expiry Alerts')).toBeVisible();
  });

  test('navigates to fleet page', async ({ page }) => {
    // Fleet group is expanded by default
    await page.getByRole('link', { name: 'Trucks' }).first().click();
    await page.waitForURL('/fleet');
    // Fleet page shows "Fleet - Trucks" or "Fleet - Trailers" depending on active tab
    await expect(page.locator('h1:has-text("Fleet")')).toBeVisible();

    // Check tabs - these are rendered as buttons with role="tab"
    // The tabs contain an icon + "Trucks" text + badge count, so use partial match
    await expect(page.locator('[role="tab"]:has-text("Trucks")').first()).toBeVisible();
    await expect(page.locator('[role="tab"]:has-text("Trailers")').first()).toBeVisible();
  });

  test('navigates to dispatch page', async ({ page }) => {
    // Operations group may be collapsed - expand it first
    const operationsButton = page.getByRole('button', { name: 'Operations' });
    if (await operationsButton.getAttribute('aria-expanded') === 'false') {
      await operationsButton.click();
    }
    await page.getByRole('link', { name: 'Dispatch' }).click();
    await page.waitForURL('/dispatch');
    await expect(page.locator('h1:has-text("Dispatch")')).toBeVisible();

    // Check Kanban columns - use h3 elements with status names
    await expect(page.locator('h3:has-text("Assigned")')).toBeVisible();
    await expect(page.locator('h3:has-text("In Progress")')).toBeVisible();
    await expect(page.locator('h3:has-text("Completed")')).toBeVisible();
  });

  test('navigates to drivers page', async ({ page }) => {
    // Operations group may be collapsed - expand it first
    const operationsButton = page.getByRole('button', { name: 'Operations' });
    if (await operationsButton.getAttribute('aria-expanded') === 'false') {
      await operationsButton.click();
    }
    await page.getByRole('link', { name: 'Drivers' }).click();
    await page.waitForURL('/drivers');
    await expect(page.locator('h1:has-text("Drivers")')).toBeVisible();
  });

  test('navigates to clients page', async ({ page }) => {
    // Business group may be collapsed - expand it first
    const businessButton = page.getByRole('button', { name: 'Business' });
    if (await businessButton.getAttribute('aria-expanded') === 'false') {
      await businessButton.click();
    }
    await page.getByRole('link', { name: 'Clients' }).click();
    await page.waitForURL('/clients');
    await expect(page.locator('h1:has-text("Clients")')).toBeVisible();
  });

  test('navigates to vendors page', async ({ page }) => {
    // Business group may be collapsed - expand it first
    const businessButton = page.getByRole('button', { name: 'Business' });
    if (await businessButton.getAttribute('aria-expanded') === 'false') {
      await businessButton.click();
    }
    await page.getByRole('link', { name: 'Vendors' }).click();
    await page.waitForURL('/vendors');
    await expect(page.locator('h1:has-text("Vendors")')).toBeVisible();
  });

  test('navigates to invoices page', async ({ page }) => {
    // Finance group is expanded by default
    await page.getByRole('link', { name: 'Invoices' }).click();
    await page.waitForURL('/invoices');
    // Wait for fade-in animation to complete (0.2s + buffer for React render)
    await page.waitForTimeout(500);
    await expect(page.locator('h1:has-text("Invoices")')).toBeVisible();
  });

  test('navigates to payroll page', async ({ page }) => {
    // Finance group is expanded by default
    // There are two "Payroll" links - one in sidebar and one in dashboard quick actions
    // Target the sidebar link specifically (in the navigation)
    await page.locator('nav[aria-label="Navigation"]').getByRole('link', { name: 'Payroll' }).click();
    await page.waitForURL('/payroll');
    // Wait for fade-in animation to complete (0.2s + buffer for React render)
    await page.waitForTimeout(500);
    await expect(page.locator('h1:has-text("Payroll")')).toBeVisible();
  });

  test('navigates to settings page', async ({ page }) => {
    await page.getByRole('link', { name: 'Settings' }).click();
    await page.waitForURL('/settings');
    // Wait for fade-in animation to complete (0.2s + buffer for React render)
    await page.waitForTimeout(500);
    await expect(page.locator('h1:has-text("Settings")')).toBeVisible();
  });
});

test.describe('Dashboard Features', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
  });

  test('displays upcoming loads', async ({ page }) => {
    await expect(page.getByText('Upcoming Loads')).toBeVisible();
  });

  test('displays fleet status', async ({ page }) => {
    await expect(page.getByText('Fleet Status')).toBeVisible();
    // These are in the progress bar labels within the Fleet Status card
    await expect(page.locator('#main-content').getByText('Trucks', { exact: true })).toBeVisible();
    await expect(page.locator('#main-content').getByText('Trailers', { exact: true })).toBeVisible();
    await expect(page.locator('#main-content').getByText('Drivers', { exact: true })).toBeVisible();
  });

  test('quick actions navigate correctly', async ({ page }) => {
    // Test Create Load button - navigates to /dispatch/new
    await page.getByRole('link', { name: 'Create Load' }).first().click();
    await page.waitForURL('/dispatch/new');
    // Should redirect to dispatch page with new load modal

    // Go back to dashboard
    await page.goto('/');
    await page.waitForLoadState('networkidle');

    // Test Add Truck button - navigates to /fleet/new
    await page.getByRole('link', { name: 'Add Truck' }).first().click();
    await page.waitForURL('/fleet/new');
    // Should redirect to fleet page with new truck modal
  });
});