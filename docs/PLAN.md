# HaulFlow Implementation Plan

## Tech Stack (Fixed)

- **Build**: Vite 5 + React 18 (JavaScript with JSX)
- **Routing**: React Router v6
- **Styling**: Tailwind CSS v3 with custom design tokens
- **State**: Zustand with `persist` middleware (localStorage)
- **Icons**: lucide-react
- **Charts**: recharts
- **Dates**: date-fns
- **Drag & Drop**: @dnd-kit/core, @dnd-kit/sortable, @dnd-kit/utilities
- **Testing**: Vitest + React Testing Library (unit), Playwright (E2E)
- **Linting**: ESLint (zero errors required)

## Folder Structure

```
src/
  components/ui/        Button, Input, Select, Modal, Drawer, Badge, Card, Table, Tabs, Toast, EmptyState, Skeleton, ConfirmDialog, StatCard
  components/layout/    AppShell, Sidebar, Topbar, MobileNav
  features/
    dashboard/
    fleet/
    clients/
    drivers/
    vendors/
    dispatch/
    accounts/
    settings/
  services/             repositories + business logic (pure functions, unit tested)
  store/                zustand stores
  data/seed.js          realistic seed data generator (deterministic)
  lib/                  format.js (currency/date), id.js, image.js, validators.js
  styles/               index.css (tokens), print.css
tests/unit/  tests/e2e/
docs/        RESEARCH.md PLAN.md ASSUMPTIONS.md TEST_LOG.md DEMO_SCRIPT.md DEPLOY.md
scripts/verify.sh
```

## Data Model

All IDs are strings. Soft delete via `archived: true`.

### Truck
```js
{
  id, unitNo, plate, vin, make, model, year,
  type: 'Tri-axle' | 'Quad-axle' | 'Super Dump' | '10-wheeler',
  capacityTons, capacityYd3, tareWeight,
  status: 'Available' | 'On Job' | 'In Repair' | 'Out of Service',
  insuranceExpiry, inspectionExpiry, notes, photo, archived?
}
```

### Trailer
```js
{
  id, unitNo, plate,
  type: 'End Dump' | 'Side Dump' | 'Belly Dump' | 'Live Bottom',
  capacityTons, capacityYd3, axles,
  status: 'Available' | 'On Job' | 'In Repair' | 'Out of Service',
  inspectionExpiry, notes, archived?
}
```

### Client
```js
{
  id, businessName, corporationId, address, city, contactName, phone, email,
  contractNo, billingBasis: 'per load' | 'per ton' | 'per hour',
  defaultRate, paymentTermsDays, taxable: boolean, archived?
}
```

### Driver
```js
{
  id, name, age, address, phone, emergencyName, emergencyPhone,
  licenseClass, licenseExpiry,
  skills: ['Tri-axle', 'Super Dump', 'Trailer', 'Asphalt', 'Hazmat-aware'],
  payType: 'per hour' | 'per mile', payRate,
  status: 'Available' | 'On Load' | 'Off Duty', archived?
}
```

### Vendor
```js
{ id, name, category: 'Repair' | 'Oil change' | 'Tires' | 'Supplies' | 'Fuel', contact, phone, archived? }
```

### PurchaseItem
```js
{ id, vendorId, date, material, qty, unitCost, total, linkedTruckId?, archived? }
```

### Load (Dispatch Job)
```js
{
  id, loadNo, clientId,
  slip: { image, fileName, uploadedAt, extracted: { pickupDateTime, pickupAddress, dropAddress, material, weightTons } },
  pickupDateTime, pickupAddress, dropAddress, material, weightTons, hours?, miles?,
  truckId, trailerId?, driverId,
  rate, billingBasis, amount, taxable,
  status: 'Assigned' | 'WIP' | 'Completed',
  statusHistory: [{ status, by, at }],
  invoiceId?, payrollId?, archived?
}
```

### Invoice
```js
{
  id, invoiceNo, clientId, loadIds[], dateRange,
  subtotal, taxAmount, total, issueDate, dueDate,
  status: 'Invoiced' | 'Payment Received',
  payment: { chequeNo, chequeImage, receivedDate, amount }?
}
```

### PayrollRun
```js
{
  id, dateRange,
  lines: [{ driverId, loads: [], hours, miles, gross }],
  status: 'Draft' | 'Finalized'
}
```

### Settings
```js
{ companyName, logo?, currency: 'CAD', taxLabel: 'HST', taxRate: 0.13, loadNumberPrefix: 'HF-', demoMode: true }
```

## Business Logic (Pure Functions in `services/`)

### Money Math (`services/math.js`)
- `cents(amount)` - convert to integer cents
- `dollars(cents)` - format cents to dollars
- `calcLoadAmount({ billingBasis, rate, weightTons, hours })`
- `calcTax(amount, taxable, taxRate)`
- `round2(n)` - round to 2 decimals using integer math

### Availability (`services/availability.js`)
- `getAvailableTrucks(dateTime, excludeLoadId?)`
- `getAvailableDrivers(dateTime, excludeLoadId?)`
- `getAvailableTrailers(dateTime, excludeLoadId?)`
- `checkConflict(resourceId, resourceType, dateTime, excludeLoadId?)`

### Status Transitions (`services/status.js`)
- `canTransition(current, next)` - strict Assigned→WIP→Completed
- `advanceStatus(load, newStatus, user)` - returns updated load with history
- `revertStatus(load, user)` - admin only, with confirmation

### Invoicing (`services/invoicing.js`)
- `getInvoicableLoads(clientId, dateRange)` - Completed, not invoiced
- `generateInvoice(clientId, loadIds, settings)` - returns Invoice object
- `recordPayment(invoiceId, payment)` - requires chequeNo

### Payroll (`services/payroll.js`)
- `getPayableLoads(dateRange)` - Completed, not in finalized payroll
- `calcDriverPay(driver, loads)` - per hour or per mile
- `finalizePayroll(runId)` - prevents double-pay

### Expiry (`services/expiry.js`)
- `getExpiryStatus(expiryDate)` - 'valid' | 'expiring' | 'expired'
- `getAllExpiringItems()` - for dashboard alerts

### Slip Reader Mock (`services/slipReader.js`)
- `mockReadSlip(imageDataUrl)` - returns Promise with simulated extracted fields
- Clear comment: designed to be swapped for real OCR/AI in Phase 2

### Persistence (`services/persistence.js`)
- `saveState(key, data)` - try/catch, JSON.stringify
- `loadState(key, defaultValue)` - try/catch, JSON.parse, version migration
- `STATE_VERSION` - increment to force reset on schema changes

## Milestones (Commit After Each)

1. **Scaffold**: Vite, Tailwind, router, lint, vitest, playwright, folder structure, design tokens, AppShell
2. **Data Layer**: stores, seed data, business-logic services + unit tests
3. **UI Kit**: all reusable components
4. **Fleet, Clients, Drivers, Vendors**: CRUD pages
5. **Dispatch**: board, wizard, slip upload + mock read, detail drawer, status flow
6. **Dashboard**: cards, charts, alerts, date filter
7. **Accounts**: invoices, payments w/ cheque, payroll, CSV, print styles
8. **Settings**, role switcher, roadmap card, dark mode, polish, a11y, responsive
9. **E2E tests**, self-test loop, docs, demo script
10. **GitHub push + Vercel deploy**

## Verification Script (`scripts/verify.sh`)

```bash
#!/bin/bash
set -e
npm run lint
npm run test:unit
npm run build
npm run preview -- --port 4173 &
PREVIEW_PID=$!
sleep 5
npm run test:e2e
kill $PREVIEW_PID
```

## Self-Test Loop (3-5 Iterations)

Each iteration:
1. Run `scripts/verify.sh` from clean state
2. Manual visual review at 1440px and 390px via Playwright screenshots
3. Log to `docs/TEST_LOG.md`: iteration, pass/fail, bugs, fixes
4. Fix root causes (never weaken tests)
5. Exit early if iteration ≥3 AND verify passes AND 2 consecutive clean visual reviews

## Deployment

- **GitHub**: Private repo `haulflow-demo`
- **Vercel**: Framework preset Vite, build `npm run build`, output `dist`
- **vercel.json**: SPA rewrite rule
- **Smoke test**: Playwright against production URL