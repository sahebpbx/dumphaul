# HaulFlow Research Brief

## How the Dump Truck Hauling Business Works

### Revenue Model
- **Loads are the revenue unit**: A truck + driver picks up material (soil, gravel, sand, asphalt, aggregate, demolition debris) at a pickup site and delivers it to a drop site for a client.
- **Every load has a ticket/slip**: Scale ticket or client load slip is the source of truth. Lost tickets = lost revenue.
- **Billing basis varies**: Per load, per ton, or per hour. Clients often have a contract with a default rate.

### The Core Problem: Data Re-entry
The same data is typically re-typed 5-6 times:
1. Dispatch board
2. Driver message (text/phone)
3. Physical ticket at scale
4. Invoice generation
5. Payroll calculation
6. QuickBooks/accounting entry

**Our key selling point**: Enter once, flows everywhere.

### Pain Points by Role

#### Dispatcher
- Who's available right now (truck + trailer + driver combo)
- Avoiding double-booking
- Seeing today's loads at a glance
- Managing last-minute changes

#### Owner/Admin
- Chasing missing tickets/slips
- Building invoices from scattered tickets
- Tracking which invoices are paid (often cheques!)
- Calculating driver pay (per hour or per mile)
- Tracking maintenance and compliance expiries (insurance, inspection, licenses)

#### Accountant
- Reconciling loads to invoices
- GST/HST compliance
- Cheque tracking and deposit recording
- Payroll accuracy

### Competitor Landscape
- **Dump Truck Dispatcher**: Dispatch boards, digital tickets
- **Toro TMS**: Auto-invoicing, driver settlements, maintenance tracking
- **DumpTek**: Subcontractor dispatch, QuickBooks export

We match the core features and win on **simplicity and beauty**.

---

## Personas

### 1. Dispatcher (Primary User - "Maria")
- **Age**: 35-50
- **Context**: Sitting at a desk with multiple monitors, phone ringing constantly
- **Goals**: Assign loads quickly, know who's free, avoid conflicts, move to next call
- **Pain**: "I have 12 trucks and 15 drivers - figuring out who's where takes 20 minutes every morning"
- **Wow moment**: Drag-and-drop Kanban board shows availability instantly

### 2. Owner/Admin ("James")
- **Age**: 45-60
- **Context**: Office + field, checks phone between site visits
- **Goals**: Revenue visibility, compliance alerts, cash flow (cheques), driver pay accuracy
- **Pain**: "I found 3 unpaid invoices from last month because tickets were lost"
- **Wow moment**: Dashboard shows outstanding receivables and expiring compliance at a glance

### 3. Accountant ("Sarah")
- **Age**: 30-45
- **Context**: Quiet office, end-of-month crunch
- **Goals**: Generate invoices fast, record cheque payments, run payroll without errors
- **Pain**: "Cross-referencing 60 loads to build 8 invoices takes a full day"
- **Wow moment**: One-click invoice generation with GST/HST, printable payroll statements

---

## Five "Wow Moments" for the Demo

1. **Slip → Load in 15 seconds**: Upload a slip, watch fields auto-fill (mock OCR), assign available truck/driver from filtered dropdowns, confirm.
2. **Dispatch Kanban**: Drag a load Assigned → WIP → Completed, see truck/driver availability update live on Dashboard.
3. **One-click invoicing**: Select client + date range, generate beautiful invoice with GST/HST, print/PDF.
4. **Record cheque payment**: Enter cheque number, attach cheque photo, status flips to Payment Received, receivables drop.
5. **Payroll in one screen**: Date range → every driver's pay calculated from completed loads (hours or miles), no double-pay.

---

## Prioritized Feature List (Must-Have for Demo)

| Priority | Feature | Why |
|----------|---------|-----|
| P0 | Dispatch board (List + Kanban) | Heart of daily operations |
| P0 | New Load wizard with slip upload | Core workflow, biggest time saver |
| P0 | Fleet management (trucks/trailers) | Foundation for dispatch |
| P0 | Dashboard with alerts | Owner's daily view |
| P0 | Invoicing + cheque payment | Cash flow visibility |
| P0 | Payroll (hour + mile) | Driver trust, compliance |
| P1 | Clients, Drivers, Vendors CRUD | Data foundation |
| P1 | Settings + role switcher | Demo polish |
| P1 | Dark mode, responsive | Professional feel |
| P2 | CSV exports, print styles | Accountant workflow |
| P2 | Roadmap card | Phase 2 vision |

---

## Assumptions Documented in `docs/ASSUMPTIONS.md`