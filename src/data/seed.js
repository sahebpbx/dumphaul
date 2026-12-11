/**
 * Deterministic seed data generator
 * Uses a seeded pseudo-random generator for consistent data on every reset
 */

// Simple seeded random number generator (Mulberry32)
function createSeededRandom(seed = 12345) {
  let t = seed >>> 0;
  return function() {
    t += 0x6D2B79F5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

const rand = createSeededRandom(42); // Fixed seed for deterministic data

function pick(arr) {
  return arr[Math.floor(rand() * arr.length)];
}

function pickWeighted(arr, weights) {
  const total = weights.reduce((a, b) => a + b, 0);
  let r = rand() * total;
  for (let i = 0; i < arr.length; i++) {
    r -= weights[i];
    if (r <= 0) return arr[i];
  }
  return arr[arr.length - 1];
}

function range(n) {
  return Array.from({ length: n }, (_, i) => i);
}

function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// Truck types and makes
const TRUCK_TYPES = ['Tri-axle', 'Quad-axle', 'Super Dump', '10-wheeler'];
const TRUCK_MAKES = ['Kenworth', 'Peterbilt', 'Freightliner', 'Mack', 'Western Star', 'International'];
const TRUCK_MODELS = {
  'Kenworth': ['T880', 'T680', 'W900'],
  'Peterbilt': ['579', '389', '567'],
  'Freightliner': ['Cascadia', '114SD', '122SD'],
  'Mack': ['Anthem', 'Granite', 'Pinnacle'],
  'Western Star': ['49X', '5700XE', '4700'],
  'International': ['LT', 'HV', 'RH'],
};

const TRAILER_TYPES = ['End Dump', 'Side Dump', 'Belly Dump', 'Live Bottom'];

const MATERIALS = [
  'Granular A', 'Granular B', '3/4" Clear Stone', 'Concrete Sand', 'Asphalt Sand',
  'HL3 Asphalt', 'HL4 Asphalt', 'Clean Fill', 'Topsoil', 'Screened Topsoil',
  'Recycled Asphalt', 'Crushed Concrete', 'River Stone', 'Limestone Screenings',
];

const CLIENT_NAMES = [
  'Apex Construction', 'Bedrock Excavating', 'Cedar Valley Contracting', 'Dominion Earthworks',
  'Eagle Site Services', 'Frontier Grading', 'Granite Construction Co.', 'Horizon Landscaping',
  'Ironclad Infrastructure', 'Keystone Building Group', 'Lakeshore Development', 'Meridian Excavation',
];

const DRIVER_NAMES = [
  'James Anderson', 'Michael Chen', 'Robert Thompson', 'David Martinez', 'William Johnson',
  'Christopher Lee', 'Daniel White', 'Matthew Harris', 'Anthony Clark', 'Mark Lewis',
  'Steven Walker', 'Paul Hall', 'Andrew Allen', 'Joshua Young', 'Kevin King',
];

const VENDOR_NAMES = [
  { name: 'Toronto Truck & Trailer', category: 'Repair' },
  { name: 'Quick Lube Express', category: 'Oil change' },
  { name: 'Big Tire Company', category: 'Tires' },
  { name: 'Fleet Supply Co.', category: 'Supplies' },
  { name: 'PetroCanada Commercial', category: 'Fuel' },
  { name: 'Heavy Duty Parts Depot', category: 'Repair' },
];

const CITIES = ['Toronto', 'Mississauga', 'Brampton', 'Vaughan', 'Markham', 'Richmond Hill', 'Oakville', 'Burlington', 'Hamilton', 'Caledon'];

const STREETS = [
  'Main St', 'Queen St', 'King St', 'Yonge St', 'Dundas St', 'Bloor St', 'Eglinton Ave',
  'Lawrence Ave', 'Steeles Ave', 'Finch Ave', 'Sheppard Ave', 'Wilson Ave',
];

function randomAddress() {
  const num = Math.floor(rand() * 9999) + 1;
  const street = pick(STREETS);
  const city = pick(CITIES);
  return `${num} ${street}, ${city}, ON`;
}

function randomPhone() {
  const area = pick(['416', '647', '905', '289', '365']);
  const prefix = Math.floor(rand() * 900) + 100;
  const line = Math.floor(rand() * 9000) + 1000;
  return `${area}-${prefix}-${line}`;
}

function randomDate(daysFromNow = 0, rangeDays = 30) {
  const base = new Date();
  base.setDate(base.getDate() + daysFromNow);
  const offset = Math.floor(rand() * rangeDays * 2) - rangeDays;
  base.setDate(base.getDate() + offset);
  base.setHours(Math.floor(rand() * 12) + 6, Math.floor(rand() * 4) * 15, 0, 0);
  return base.toISOString();
}

function randomPastDate(maxDaysAgo = 30) {
  const base = new Date();
  base.setDate(base.getDate() - Math.floor(rand() * maxDaysAgo));
  base.setHours(Math.floor(rand() * 12) + 6, Math.floor(rand() * 4) * 15, 0, 0);
  return base.toISOString();
}

function randomFutureDate(maxDaysAhead = 30) {
  const base = new Date();
  base.setDate(base.getDate() + Math.floor(rand() * maxDaysAhead) + 1);
  base.setHours(Math.floor(rand() * 12) + 6, Math.floor(rand() * 4) * 15, 0, 0);
  return base.toISOString();
}

function randomExpiry(daysRange = 365) {
  const base = new Date();
  const offset = Math.floor(rand() * daysRange * 2) - daysRange; // -365 to +365
  base.setDate(base.getDate() + offset);
  return base.toISOString().split('T')[0];
}

// Generate deterministic IDs
let idCounter = 0;
function nextId(prefix = '') {
  return `${prefix}${(++idCounter).toString(36).toUpperCase().padStart(8, '0')}`;
}

// Generate seed data
export function generateSeedData() {
  const trucks = [];
  const trailers = [];
  const clients = [];
  const drivers = [];
  const vendors = [];
  const purchases = [];
  const loads = [];
  const invoices = [];
  const payrollRuns = [];

  // Reset counter for deterministic IDs
  idCounter = 0;

  // Generate trucks (10)
  const truckStatuses = ['Available', 'Available', 'Available', 'Available', 'Available', 'On Job', 'In Repair', 'Out of Service'];
  for (let i = 0; i < 10; i++) {
    const make = pick(TRUCK_MAKES);
    const model = pick(TRUCK_MODELS[make]);
    const type = pick(TRUCK_TYPES);
    const status = pickWeighted(truckStatuses, [5, 5, 5, 5, 5, 2, 1, 1]);
    const capacityTons = type === 'Super Dump' ? 25 + Math.floor(rand() * 5) :
                         type === 'Quad-axle' ? 22 + Math.floor(rand() * 4) :
                         type === 'Tri-axle' ? 18 + Math.floor(rand() * 4) : 15 + Math.floor(rand() * 3);

    trucks.push({
      id: nextId('TRK'),
      unitNo: `TRK-${String(i + 1).padStart(3, '0')}`,
      plate: `TR${String(1000 + i).slice(1)}${pick(['A','B','C','D','E','F'])}`,
      vin: `1${pick(['F','K','P','M','W','I'])}${Math.random().toString(36).slice(2, 15).toUpperCase()}`,
      make,
      model,
      year: 2018 + Math.floor(rand() * 7),
      type,
      capacityTons,
      capacityYd3: Math.round(capacityTons * 0.8),
      tareWeight: 15000 + Math.floor(rand() * 8000),
      status,
      insuranceExpiry: randomExpiry(365),
      inspectionExpiry: randomExpiry(365),
      notes: status === 'In Repair' ? 'Transmission rebuild in progress' : status === 'Out of Service' ? 'Pending safety cert' : '',
      archived: false,
    });
  }

  // Generate trailers (6)
  const trailerStatuses = ['Available', 'Available', 'Available', 'On Job', 'In Repair'];
  for (let i = 0; i < 6; i++) {
    const type = pick(TRAILER_TYPES);
    const status = pickWeighted(trailerStatuses, [4, 4, 4, 1, 1]);
    const capacityTons = type === 'End Dump' ? 30 + Math.floor(rand() * 5) :
                         type === 'Side Dump' ? 28 + Math.floor(rand() * 4) :
                         type === 'Live Bottom' ? 25 + Math.floor(rand() * 3) : 22 + Math.floor(rand() * 3);

    trailers.push({
      id: nextId('TRL'),
      unitNo: `TRL-${String(i + 1).padStart(3, '0')}`,
      plate: `TL${String(2000 + i).slice(1)}${pick(['X','Y','Z'])}`,
      type,
      capacityTons,
      capacityYd3: Math.round(capacityTons * 0.85),
      axles: type === 'Live Bottom' ? 3 : pick([2, 3]),
      status,
      inspectionExpiry: randomExpiry(365),
      notes: status === 'In Repair' ? 'Hydraulic cylinder replacement' : '',
      archived: false,
    });
  }

  // Generate clients (8)
  for (let i = 0; i < 8; i++) {
    const billingBasis = pickWeighted(['per load', 'per ton', 'per hour'], [4, 3, 1]);
    const defaultRate = billingBasis === 'per load' ? 350 + Math.floor(rand() * 150) * 100 :
                        billingBasis === 'per ton' ? 18 + Math.floor(rand() * 8) * 100 :
                        180 + Math.floor(rand() * 50) * 100;

    clients.push({
      id: nextId('CLI'),
      businessName: CLIENT_NAMES[i],
      corporationId: `${Math.floor(rand() * 900000000) + 100000000}`,
      address: randomAddress(),
      city: pick(CITIES),
      contactName: `${pick(['John', 'Jane', 'Bob', 'Alice', 'Mike', 'Sarah'])} ${pick(['Smith', 'Jones', 'Brown', 'Wilson', 'Taylor'])}`,
      phone: randomPhone(),
      email: `contact@${CLIENT_NAMES[i].toLowerCase().replace(/\s+/g, '')}.com`,
      contractNo: `CNT-${2024}${String(i + 1).padStart(3, '0')}`,
      billingBasis,
      defaultRate,
      paymentTermsDays: pick([15, 30, 45, 60]),
      taxable: rand() > 0.2,
      archived: false,
    });
  }

  // Generate drivers (10)
  const driverStatuses = ['Available', 'Available', 'Available', 'Available', 'Available', 'On Load', 'Off Duty'];
  const skillsList = ['Tri-axle', 'Quad-axle', 'Super Dump', 'Trailer', 'Asphalt', 'Hazmat-aware'];
  for (let i = 0; i < 10; i++) {
    const status = pickWeighted(driverStatuses, [5, 5, 5, 5, 5, 2, 1]);
    const payType = pick(['per hour', 'per mile']);
    const payRate = payType === 'per hour' ? 28 + Math.floor(rand() * 7) * 100 : 1.2 + Math.floor(rand() * 50) / 100;
    const numSkills = 1 + Math.floor(rand() * 3);
    const skills = shuffle(skillsList).slice(0, numSkills);

    drivers.push({
      id: nextId('DRV'),
      name: DRIVER_NAMES[i],
      age: 25 + Math.floor(rand() * 35),
      address: randomAddress(),
      phone: randomPhone(),
      emergencyName: `${pick(['Mary', 'Robert', 'Jennifer', 'David', 'Lisa'])} ${pick(['Smith', 'Johnson', 'Williams', 'Brown'])}`,
      emergencyPhone: randomPhone(),
      licenseClass: pick(['AZ', 'DZ', 'A', 'D']),
      licenseExpiry: randomExpiry(365),
      skills,
      payType,
      payRate,
      status,
      archived: false,
    });
  }

  // Generate vendors (6) and purchases
  for (let i = 0; i < 6; i++) {
    const vendor = VENDOR_NAMES[i];
    const vendorId = nextId('VEN');
    vendors.push({
      id: vendorId,
      name: vendor.name,
      category: vendor.category,
      contact: `${pick(['Mike', 'Steve', 'Dave', 'Tom', 'Chris'])} ${pick(['Wilson', 'Brown', 'Taylor', 'Anderson'])}`,
      phone: randomPhone(),
      archived: false,
    });

    // Generate 3-5 purchases per vendor
    const numPurchases = 3 + Math.floor(rand() * 3);
    for (let j = 0; j < numPurchases; j++) {
      const linkedTruck = rand() > 0.5 ? pick(trucks).id : null;
      const unitCost = vendor.category === 'Fuel' ? 1.5 + rand() * 0.5 :
                       vendor.category === 'Tires' ? 400 + rand() * 300 :
                       vendor.category === 'Oil change' ? 150 + rand() * 100 :
                       50 + rand() * 500;
      const qty = vendor.category === 'Fuel' ? Math.floor(100 + rand() * 300) : 1;

      purchases.push({
        id: nextId('PUR'),
        vendorId,
        date: randomPastDate(60),
        material: vendor.category === 'Fuel' ? 'Diesel' :
                  vendor.category === 'Tires' ? 'Drive tires (set of 4)' :
                  vendor.category === 'Oil change' ? 'Full service oil change' :
                  vendor.category === 'Supplies' ? pick(['Tarps', 'Chains', 'Binders', 'Safety equipment', 'Filters']) :
                  pick(['Brake repair', 'Engine diagnostics', 'Transmission service', 'Suspension work']),
        qty,
        unitCost: Math.round(unitCost * 100),
        total: Math.round(unitCost * qty * 100),
        linkedTruckId: linkedTruck,
        archived: false,
      });
    }
  }

  // Generate loads (60) - spread from 30 days ago to 7 days ahead
  const loadStatuses = ['Completed', 'Completed', 'Completed', 'Completed', 'WIP', 'Assigned', 'Assigned'];
  const availableTrucks = trucks.filter(t => !t.archived && t.status !== 'Out of Service');
  const availableTrailers = trailers.filter(t => !t.archived && t.status !== 'Out of Service');
  const availableDrivers = drivers.filter(d => !d.archived && d.status !== 'Off Duty');

  for (let i = 0; i < 60; i++) {
    const client = pick(clients);
    const truck = pick(availableTrucks);
    const trailer = rand() > 0.3 ? pick(availableTrailers) : null;
    const driver = pick(availableDrivers);

    // Determine date - older = completed, newer = assigned/wip
    let pickupDate;
    let status;
    if (i < 35) {
      // Past loads - mostly completed
      pickupDate = randomPastDate(30);
      status = pickWeighted(loadStatuses, [8, 8, 8, 8, 1, 1, 1]);
    } else if (i < 45) {
      // Recent/today
      pickupDate = randomDate(0, 2);
      status = pickWeighted(['Completed', 'WIP', 'Assigned'], [3, 2, 3]);
    } else {
      // Future
      pickupDate = randomFutureDate(7);
      status = 'Assigned';
    }

    const weightTons = Math.round((truck.capacityTons * (0.7 + rand() * 0.25)) * 100) / 100;
    const hours = status === 'Completed' ? Math.round((4 + rand() * 6) * 100) / 100 : undefined;
    const miles = status === 'Completed' ? Math.round((50 + rand() * 150) * 100) / 100 : undefined;

    const amount = client.billingBasis === 'per load' ? client.defaultRate :
                   client.billingBasis === 'per ton' ? Math.round(client.defaultRate * weightTons / 100) * 100 :
                   Math.round(client.defaultRate * (hours || 8) / 100) * 100;

    const load = {
      id: nextId('LOD'),
      loadNo: `HF-${String(i + 1).padStart(6, '0')}`,
      clientId: client.id,
      slip: {
        image: null, // Will be generated on demand
        fileName: `slip-${String(i + 1).padStart(6, '0')}.svg`,
        uploadedAt: pickupDate,
        extracted: {
          pickupDateTime: pickupDate,
          pickupAddress: randomAddress(),
          dropAddress: randomAddress(),
          material: pick(MATERIALS),
          weightTons,
        },
      },
      pickupDateTime: pickupDate,
      pickupAddress: randomAddress(),
      dropAddress: randomAddress(),
      material: pick(MATERIALS),
      weightTons,
      hours,
      miles,
      truckId: truck.id,
      trailerId: trailer?.id || null,
      driverId: driver.id,
      rate: client.defaultRate,
      billingBasis: client.billingBasis,
      amount,
      taxable: client.taxable,
      status,
      statusHistory: [
        { status: 'Assigned', by: 'Dispatcher', at: new Date(new Date(pickupDate).getTime() - 24 * 60 * 60 * 1000).toISOString() },
        ...(status !== 'Assigned' ? [{ status: 'WIP', by: 'Driver', at: new Date(new Date(pickupDate).getTime() - 2 * 60 * 60 * 1000).toISOString() }] : []),
        ...(status === 'Completed' ? [{ status: 'Completed', by: 'Driver', at: new Date(new Date(pickupDate).getTime() + (hours || 4) * 60 * 60 * 1000).toISOString() }] : []),
      ],
      invoiceId: null,
      payrollId: null,
      archived: false,
    };

    loads.push(load);
  }

  // Generate invoices (6+)
  const completedLoads = loads.filter(l => l.status === 'Completed' && !l.archived);
  const clientLoads = {};
  for (const load of completedLoads) {
    if (!clientLoads[load.clientId]) clientLoads[load.clientId] = [];
    clientLoads[load.clientId].push(load);
  }

  let invoiceNum = 1;
  for (const client of clients) {
    const cLoads = clientLoads[client.id] || [];
    if (cLoads.length === 0) continue;

    // Group into 1-2 invoices per client
    const numInvoices = cLoads.length > 10 ? 2 : 1;
    const loadsPerInvoice = Math.ceil(cLoads.length / numInvoices);

    for (let j = 0; j < numInvoices; j++) {
      const invoiceLoads = cLoads.slice(j * loadsPerInvoice, (j + 1) * loadsPerInvoice);
      if (invoiceLoads.length === 0) continue;

      const { subtotal, taxAmount, total } = invoiceLoads.reduce((acc, l) => {
        const tax = l.taxable ? Math.round(l.amount * 0.13) : 0;
        return {
          subtotal: acc.subtotal + l.amount,
          taxAmount: acc.taxAmount + tax,
          total: acc.total + l.amount + tax,
        };
      }, { subtotal: 0, taxAmount: 0, total: 0 });

      const issueDate = new Date(Math.max(...invoiceLoads.map(l => new Date(l.pickupDateTime).getTime())));
      issueDate.setDate(issueDate.getDate() + 1 + Math.floor(rand() * 3));
      const dueDate = new Date(issueDate);
      dueDate.setDate(dueDate.getDate() + client.paymentTermsDays);

      const isPaid = rand() > 0.4 && issueDate < new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
      const status = isPaid ? 'Payment Received' : 'Invoiced';

      const invoice = {
        id: nextId('INV'),
        invoiceNo: `INV-${String(invoiceNum++).padStart(5, '0')}`,
        clientId: client.id,
        clientName: client.businessName,
        loadIds: invoiceLoads.map(l => l.id),
        loads: invoiceLoads.map(l => ({
          id: l.id,
          loadNo: l.loadNo,
          pickupDateTime: l.pickupDateTime,
          material: l.material,
          weightTons: l.weightTons,
          amount: l.amount,
          taxable: l.taxable,
        })),
        dateRange: {
          start: invoiceLoads.reduce((min, l) => new Date(l.pickupDateTime) < min ? new Date(l.pickupDateTime) : min, new Date(invoiceLoads[0].pickupDateTime)).toISOString(),
          end: invoiceLoads.reduce((max, l) => new Date(l.pickupDateTime) > max ? new Date(l.pickupDateTime) : max, new Date(invoiceLoads[0].pickupDateTime)).toISOString(),
        },
        subtotal,
        taxAmount,
        total,
        issueDate: issueDate.toISOString(),
        dueDate: dueDate.toISOString(),
        status,
        payment: isPaid ? {
          chequeNo: `CHQ-${Math.random().toString(36).slice(2, 8).toUpperCase()}`,
          chequeImage: null,
          receivedDate: new Date(issueDate.getTime() + (5 + Math.floor(rand() * 15)) * 24 * 60 * 60 * 1000).toISOString(),
          amount: total,
        } : null,
        createdAt: issueDate.toISOString(),
        updatedAt: isPaid ? new Date().toISOString() : issueDate.toISOString(),
      };

      invoices.push(invoice);

      // Mark loads as invoiced
      for (const l of invoiceLoads) {
        l.invoiceId = invoice.id;
      }
    }
  }

  // Generate payroll runs (1 finalized)
  const finalizedDate = new Date();
  finalizedDate.setDate(finalizedDate.getDate() - 15);
  const periodStart = new Date(finalizedDate);
  periodStart.setDate(periodStart.getDate() - 14);

  const payableLoads = loads.filter(l =>
    l.status === 'Completed' &&
    new Date(l.pickupDateTime) >= periodStart &&
    new Date(l.pickupDateTime) <= finalizedDate &&
    !l.payrollId
  );

  const driverLoads = {};
  for (const load of payableLoads) {
    if (!driverLoads[load.driverId]) driverLoads[load.driverId] = [];
    driverLoads[load.driverId].push(load);
  }

  const lines = Object.entries(driverLoads).map(([driverId, dLoads]) => {
    const driver = drivers.find(d => d.id === driverId);
    if (!driver) return null;

    let hours = 0, miles = 0;
    for (const l of dLoads) {
      if (l.hours) hours += l.hours;
      if (l.miles) miles += l.miles;
    }

    const payRateCents = driver.payRate;
    const gross = driver.payType === 'per hour' ? Math.round(payRateCents * hours) : Math.round(payRateCents * miles);

    return {
      driverId,
      driverName: driver.name,
      payType: driver.payType,
      payRate: driver.payRate,
      loads: dLoads.map(l => l.id),
      loadCount: dLoads.length,
      hours: Math.round(hours * 100) / 100,
      miles: Math.round(miles * 100) / 100,
      gross,
    };
  }).filter(Boolean);

  if (lines.length > 0) {
    payrollRuns.push({
      id: nextId('PR'),
      dateRange: {
        start: periodStart.toISOString(),
        end: finalizedDate.toISOString(),
      },
      lines,
      status: 'Finalized',
      totalGross: lines.reduce((sum, l) => sum + l.gross, 0),
      driverCount: lines.length,
      createdAt: periodStart.toISOString(),
      updatedAt: finalizedDate.toISOString(),
      finalizedAt: finalizedDate.toISOString(),
    });

    // Mark loads as in payroll
    for (const line of lines) {
      for (const loadId of line.loads) {
        const load = loads.find(l => l.id === loadId);
        if (load) load.payrollId = payrollRuns[0].id;
      }
    }
  }

  // Add a draft payroll run for current period
  const currentPeriodStart = new Date();
  currentPeriodStart.setDate(currentPeriodStart.getDate() - 7);
  const currentPeriodEnd = new Date();

  const currentPayableLoads = loads.filter(l =>
    l.status === 'Completed' &&
    new Date(l.pickupDateTime) >= currentPeriodStart &&
    new Date(l.pickupDateTime) <= currentPeriodEnd &&
    !l.payrollId
  );

  if (currentPayableLoads.length > 0) {
    const currentDriverLoads = {};
    for (const load of currentPayableLoads) {
      if (!currentDriverLoads[load.driverId]) currentDriverLoads[load.driverId] = [];
      currentDriverLoads[load.driverId].push(load);
    }

    const currentLines = Object.entries(currentDriverLoads).map(([driverId, dLoads]) => {
      const driver = drivers.find(d => d.id === driverId);
      if (!driver) return null;

      let hours = 0, miles = 0;
      for (const l of dLoads) {
        if (l.hours) hours += l.hours;
        if (l.miles) miles += l.miles;
      }

      const payRateCents = driver.payRate;
      const gross = driver.payType === 'per hour' ? Math.round(payRateCents * hours) : Math.round(payRateCents * miles);

      return {
        driverId,
        driverName: driver.name,
        payType: driver.payType,
        payRate: driver.payRate,
        loads: dLoads.map(l => l.id),
        loadCount: dLoads.length,
        hours: Math.round(hours * 100) / 100,
        miles: Math.round(miles * 100) / 100,
        gross,
      };
    }).filter(Boolean);

    if (currentLines.length > 0) {
      payrollRuns.push({
        id: nextId('PR'),
        dateRange: {
          start: currentPeriodStart.toISOString(),
          end: currentPeriodEnd.toISOString(),
        },
        lines: currentLines,
        status: 'Draft',
        totalGross: currentLines.reduce((sum, l) => sum + l.gross, 0),
        driverCount: currentLines.length,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });
    }
  }

  return {
    trucks,
    trailers,
    clients,
    drivers,
    vendors,
    purchases,
    loads,
    invoices,
    payrollRuns,
  };
}

// Generate placeholder slip images on demand
import { createPlaceholderSlip } from '../lib/image.js';

export function generateSlipImage(load) {
  return createPlaceholderSlip({
    ticketNo: `TKT-${load.loadNo.slice(3)}`,
    date: new Date(load.pickupDateTime).toLocaleDateString('en-CA'),
    time: new Date(load.pickupDateTime).toLocaleTimeString('en-CA', { hour: '2-digit', minute: '2-digit' }),
    truckNo: load.truckId ? `TRK-${load.truckId.slice(-3)}` : 'TRK-001',
    material: load.material,
    gross: (load.weightTons * 1000 + 15000).toFixed(0),
    tare: '15000',
    net: (load.weightTons * 1000).toFixed(0),
  });
}

export const SEED_DATA = generateSeedData();