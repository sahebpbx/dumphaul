# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: app.spec.js >> HaulFlow App >> navigates to settings page
- Location: tests/e2e/app.spec.js:103:3

# Error details

```
Error: expect(locator).toBeVisible() failed

Locator: locator('h1:has-text("Settings")')
Expected: visible
Timeout: 5000ms
Error: element(s) not found

Call log:
  - Expect "toBeVisible" locator('h1:has-text("Settings")') with timeout 5000ms
  - waiting for locator('h1:has-text("Settings")')

```

# Test source

```ts
  8   |   });
  9   | 
  10  |   test('loads dashboard successfully', async ({ page }) => {
  11  |     // Check that the dashboard is visible
  12  |     await expect(page.locator('h1:has-text("Dashboard")')).toBeVisible();
  13  | 
  14  |     // Check that stats cards are visible
  15  |     await expect(page.getByText('Active Loads')).toBeVisible();
  16  |     await expect(page.getByText('Available Trucks')).toBeVisible();
  17  |     await expect(page.getByText('Outstanding')).toBeVisible();
  18  |     await expect(page.getByText('Expiry Alerts')).toBeVisible();
  19  |   });
  20  | 
  21  |   test('navigates to fleet page', async ({ page }) => {
  22  |     // Fleet group is expanded by default
  23  |     await page.getByRole('link', { name: 'Trucks' }).first().click();
  24  |     await page.waitForURL('/fleet');
  25  |     // Fleet page shows "Fleet - Trucks" or "Fleet - Trailers" depending on active tab
  26  |     await expect(page.locator('h1:has-text("Fleet")')).toBeVisible();
  27  | 
  28  |     // Check tabs - these are rendered as buttons with role="tab"
  29  |     // The tabs contain an icon + "Trucks" text + badge count, so use partial match
  30  |     await expect(page.locator('[role="tab"]:has-text("Trucks")').first()).toBeVisible();
  31  |     await expect(page.locator('[role="tab"]:has-text("Trailers")').first()).toBeVisible();
  32  |   });
  33  | 
  34  |   test('navigates to dispatch page', async ({ page }) => {
  35  |     // Operations group may be collapsed - expand it first
  36  |     const operationsButton = page.getByRole('button', { name: 'Operations' });
  37  |     if (await operationsButton.getAttribute('aria-expanded') === 'false') {
  38  |       await operationsButton.click();
  39  |     }
  40  |     await page.getByRole('link', { name: 'Dispatch' }).click();
  41  |     await page.waitForURL('/dispatch');
  42  |     await expect(page.locator('h1:has-text("Dispatch")')).toBeVisible();
  43  | 
  44  |     // Check Kanban columns - use h3 elements with status names
  45  |     await expect(page.locator('h3:has-text("Assigned")')).toBeVisible();
  46  |     await expect(page.locator('h3:has-text("In Progress")')).toBeVisible();
  47  |     await expect(page.locator('h3:has-text("Completed")')).toBeVisible();
  48  |   });
  49  | 
  50  |   test('navigates to drivers page', async ({ page }) => {
  51  |     // Operations group may be collapsed - expand it first
  52  |     const operationsButton = page.getByRole('button', { name: 'Operations' });
  53  |     if (await operationsButton.getAttribute('aria-expanded') === 'false') {
  54  |       await operationsButton.click();
  55  |     }
  56  |     await page.getByRole('link', { name: 'Drivers' }).click();
  57  |     await page.waitForURL('/drivers');
  58  |     await expect(page.locator('h1:has-text("Drivers")')).toBeVisible();
  59  |   });
  60  | 
  61  |   test('navigates to clients page', async ({ page }) => {
  62  |     // Business group may be collapsed - expand it first
  63  |     const businessButton = page.getByRole('button', { name: 'Business' });
  64  |     if (await businessButton.getAttribute('aria-expanded') === 'false') {
  65  |       await businessButton.click();
  66  |     }
  67  |     await page.getByRole('link', { name: 'Clients' }).click();
  68  |     await page.waitForURL('/clients');
  69  |     await expect(page.locator('h1:has-text("Clients")')).toBeVisible();
  70  |   });
  71  | 
  72  |   test('navigates to vendors page', async ({ page }) => {
  73  |     // Business group may be collapsed - expand it first
  74  |     const businessButton = page.getByRole('button', { name: 'Business' });
  75  |     if (await businessButton.getAttribute('aria-expanded') === 'false') {
  76  |       await businessButton.click();
  77  |     }
  78  |     await page.getByRole('link', { name: 'Vendors' }).click();
  79  |     await page.waitForURL('/vendors');
  80  |     await expect(page.locator('h1:has-text("Vendors")')).toBeVisible();
  81  |   });
  82  | 
  83  |   test('navigates to invoices page', async ({ page }) => {
  84  |     // Finance group is expanded by default
  85  |     await page.getByRole('link', { name: 'Invoices' }).click();
  86  |     await page.waitForURL('/invoices');
  87  |     // Wait for fade-in animation to complete (0.2s + buffer for React render)
  88  |     await page.waitForTimeout(500);
  89  |     await expect(page.locator('h1:has-text("Invoices")')).toBeVisible();
  90  |   });
  91  | 
  92  |   test('navigates to payroll page', async ({ page }) => {
  93  |     // Finance group is expanded by default
  94  |     // There are two "Payroll" links - one in sidebar and one in dashboard quick actions
  95  |     // Target the sidebar link specifically (in the navigation)
  96  |     await page.locator('nav[aria-label="Navigation"]').getByRole('link', { name: 'Payroll' }).click();
  97  |     await page.waitForURL('/payroll');
  98  |     // Wait for fade-in animation to complete (0.2s + buffer for React render)
  99  |     await page.waitForTimeout(500);
  100 |     await expect(page.locator('h1:has-text("Payroll")')).toBeVisible();
  101 |   });
  102 | 
  103 |   test('navigates to settings page', async ({ page }) => {
  104 |     await page.getByRole('link', { name: 'Settings' }).click();
  105 |     await page.waitForURL('/settings');
  106 |     // Wait for fade-in animation to complete (0.2s + buffer for React render)
  107 |     await page.waitForTimeout(500);
> 108 |     await expect(page.locator('h1:has-text("Settings")')).toBeVisible();
      |                                                           ^ Error: expect(locator).toBeVisible() failed
  109 |   });
  110 | });
  111 | 
  112 | test.describe('Dashboard Features', () => {
  113 |   test.beforeEach(async ({ page }) => {
  114 |     await page.goto('/');
  115 |     await page.waitForLoadState('networkidle');
  116 |   });
  117 | 
  118 |   test('displays upcoming loads', async ({ page }) => {
  119 |     await expect(page.getByText('Upcoming Loads')).toBeVisible();
  120 |   });
  121 | 
  122 |   test('displays fleet status', async ({ page }) => {
  123 |     await expect(page.getByText('Fleet Status')).toBeVisible();
  124 |     // These are in the progress bar labels within the Fleet Status card
  125 |     await expect(page.locator('#main-content').getByText('Trucks', { exact: true })).toBeVisible();
  126 |     await expect(page.locator('#main-content').getByText('Trailers', { exact: true })).toBeVisible();
  127 |     await expect(page.locator('#main-content').getByText('Drivers', { exact: true })).toBeVisible();
  128 |   });
  129 | 
  130 |   test('quick actions navigate correctly', async ({ page }) => {
  131 |     // Test Create Load button - navigates to /dispatch/new
  132 |     await page.getByRole('link', { name: 'Create Load' }).first().click();
  133 |     await page.waitForURL('/dispatch/new');
  134 |     // Should redirect to dispatch page with new load modal
  135 | 
  136 |     // Go back to dashboard
  137 |     await page.goto('/');
  138 |     await page.waitForLoadState('networkidle');
  139 | 
  140 |     // Test Add Truck button - navigates to /fleet/new
  141 |     await page.getByRole('link', { name: 'Add Truck' }).first().click();
  142 |     await page.waitForURL('/fleet/new');
  143 |     // Should redirect to fleet page with new truck modal
  144 |   });
  145 | });
```