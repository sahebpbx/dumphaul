# HaulFlow Assumptions

## Technical Assumptions

1. **Frontend-only demo**: No backend, no real auth. All data persisted in localStorage via Zustand persist middleware.
2. **Browser compatibility**: Modern browsers (Chrome, Firefox, Safari, Edge) - last 2 versions.
3. **No external API dependencies**: All services mocked, including slip OCR (simulated with 1.5s animation).
4. **Images stored as data URLs**: Downscaled to max 900px, JPEG quality 0.7, stored in localStorage. Quota errors handled gracefully.
5. **Single-user, multi-role UI**: Role switcher (Admin/Dispatcher/Accountant) is pure UI demo - no real permissions.
6. **Deterministic seed data**: Seeded pseudo-random generator ensures identical data on every reset.
7. **Currency**: Default CAD with 2 decimal places, stored as integer cents internally.
8. **Tax**: Default HST 13%, configurable in Settings.

## Business Logic Assumptions

1. **Load status flow**: Assigned → WIP → Completed (strict, with admin revert confirmation).
2. **Resource availability**: A truck/driver/trailer can only be assigned if `status === 'Available'` and not double-booked at the same pickup time window.
3. **Billing calculations**:
   - Per load: `amount = rate`
   - Per ton: `amount = rate × weightTons`
   - Per hour: `amount = rate × hours`
   - Tax: `taxable ? round2(amount × taxRate) : 0`
   - All money in integer cents to avoid float bugs.
4. **Invoicing**: Only Completed loads not already invoiced can be invoiced.
5. **Payments**: Invoice status Invoiced → Payment Received requires cheque number; cheque image optional.
6. **Payroll**: Only Completed loads in date range not already in a finalized payroll run.
7. **Soft delete**: Fleet, clients, drivers, vendors are archived (`archived: true`), not deleted. Historical references preserved.
8. **Expiry alerts**: ≤30 days = amber badge; past due = red badge.

## UX/Design Assumptions

1. **Design system**: Tailwind CSS v3 with custom design tokens (CSS variables).
2. **Color palette**: Deep slate/charcoal nav, off-white content, safety-amber accent (#F59E0B).
3. **Typography**: Inter font (Google Fonts with system fallback).
4. **Responsive breakpoints**: 1440px, 1024px, 768px, 390px.
5. **Dark mode**: Working toggle, persists in localStorage.
6. **Touch targets**: ≥44px for mobile.
7. **Accessibility**: AA contrast, semantic HTML, keyboard navigation, focus trapping in modals.

## Demo Constraints

1. **No real OCR**: Slip reading is a mock animation that fills predetermined fields.
2. **No real PDF generation**: "Download PDF" uses browser print dialog with print stylesheet.
3. **No email/SMS**: Notifications are in-app toasts only.
4. **No QuickBooks export**: CSV export only (Phase 2 feature).
5. **No GPS/map**: Roadmap card only.
6. **localStorage limits**: ~5MB - seed data and images must stay within quota.
6. **No user accounts**: Role switcher is demo-only UI.

## Development Assumptions

1. **Node.js**: ≥18 (pinned in package.json engines).
2. **Package manager**: npm.
3. **Git**: Commits follow Conventional Commits.
4. **Testing**: Vitest for unit, Playwright for E2E.
5. **Linting**: ESLint with zero errors required.
6. **Build**: Vite production build must pass with zero errors.
7. **Deployment**: Vercel with SPA rewrite rule.