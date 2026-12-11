/**
 * Validation utilities
 */

// Core validators that can be used as standalone or curried
// Each validator function has signature (value, ...config)
// We detect if value is passed by checking if first arg is a "config-like" value
function makeValidator(fn, configArgCount) {
  return (...args) => {
    // If we have only config args (no value), return curried function
    // configArgCount is the number of config args (excluding value)
    // Use < so that when we have exactly configArgCount args, we treat first as value
    if (args.length < configArgCount) {
      return (value) => fn(value, ...args);
    }
    // Value is first arg, config args follow
    return fn(...args);
  };
}

export const validateRequired = makeValidator((value, fieldName = 'Field') => {
  if (value === null || value === undefined || String(value).trim() === '') {
    return `${fieldName} is required`;
  }
  return null;
}, 1); // 1 config arg: fieldName

export const validateMin = makeValidator((value, min, fieldName = 'Field') => {
  // For strings, check length; for numbers, check value
  const num = typeof value === 'string' ? value.length : Number(value);
  if (isNaN(num) || num < min) {
    return `${fieldName} must be at least ${min}`;
  }
  return null;
}, 2); // 2 config args: min, fieldName

export const validateMax = makeValidator((value, max, fieldName = 'Field') => {
  const num = Number(value);
  if (isNaN(num) || num > max) {
    return `${fieldName} must be at most ${max}`;
  }
  return null;
}, 2); // 2 config args: max, fieldName

export const validatePositiveNumber = makeValidator((value, fieldName = 'Field') => {
  const num = Number(value);
  if (isNaN(num) || num <= 0) {
    return `${fieldName} must be a positive number`;
  }
  return null;
}, 1); // 1 config arg: fieldName

export const validateInteger = makeValidator((value, fieldName = 'Field') => {
  if (!Number.isInteger(Number(value))) {
    return `${fieldName} must be a whole number`;
  }
  return null;
}, 1); // 1 config arg: fieldName

export const validateEmail = makeValidator((email) => {
  if (!email) return null; // Optional field
  const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!re.test(email)) {
    return 'Invalid email address';
  }
  return null;
}, 0); // 0 config args

export const validatePhone = makeValidator((phone) => {
  if (!phone) return null; // Optional field
  const cleaned = String(phone).replace(/\D/g, '');
  if (cleaned.length < 10) {
    return 'Phone number must be at least 10 digits';
  }
  return null;
});

export const validateDate = makeValidator((dateString, fieldName = 'Date') => {
  if (!dateString) return `${fieldName} is required`;
  const date = new Date(dateString);
  if (isNaN(date.getTime())) {
    return 'Invalid Date';
  }
  return null;
});

export const validateFutureDate = makeValidator((dateString, fieldName = 'Date') => {
  const dateError = validateDate(dateString, fieldName);
  if (dateError) return dateError;
  const date = new Date(dateString);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  if (date < today) {
    return `${fieldName} cannot be in the past`;
  }
  return null;
});

export const validatePastDate = makeValidator((dateString, fieldName = 'Date') => {
  const dateError = validateDate(dateString, fieldName);
  if (dateError) return dateError;
  const date = new Date(dateString);
  const today = new Date();
  today.setHours(23, 59, 59, 999);
  if (date > today) {
    return `${fieldName} cannot be in the future`;
  }
  return null;
});

export const validateUnique = makeValidator((value, existingValues, fieldName = 'Field', currentId = null) => {
  const exists = existingValues.some(v => v !== currentId && String(v).toLowerCase() === String(value).toLowerCase());
  if (exists) {
    return `${fieldName} already exists`;
  }
  return null;
});

export const validatePlate = makeValidator((plate, existingPlates, currentId = null) => {
  if (!plate) return 'Plate is required';
  const cleaned = String(plate).toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (cleaned.length < 2 || cleaned.length > 8) {
    return 'Plate must be 2-8 alphanumeric characters';
  }
  const exists = existingPlates.some(p => p !== currentId && p.toUpperCase() === cleaned);
  if (exists) {
    return 'Plate already exists';
  }
  return null;
});

export const validateUnitNo = makeValidator((unitNo, existingUnits, currentId = null) => {
  if (!unitNo) return 'Unit number is required';
  const exists = existingUnits.some(u => u !== currentId && u.toLowerCase() === unitNo.toLowerCase());
  if (exists) {
    return 'Unit number already exists';
  }
  return null;
});

export const validateVIN = makeValidator((vin) => {
  if (!vin) return null; // Optional
  const cleaned = String(vin).toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (cleaned.length !== 17) {
    return 'VIN must be 17 characters';
  }
  if (!/^[A-HJ-NPR-Z0-9]{17}$/.test(cleaned)) {
    return 'Invalid VIN format';
  }
  return null;
});

export const validateLicenseClass = makeValidator((licenseClass) => {
  const validClasses = ['G', 'G1', 'G2', 'D', 'DZ', 'A', 'AZ', 'B', 'C', 'E', 'F'];
  if (!licenseClass) return 'License class is required';
  if (!validClasses.includes(licenseClass)) {
    return 'Invalid license class';
  }
  return null;
});

export const validateExpiryDate = makeValidator((dateString, fieldName = 'Expiry date') => {
  const dateError = validateDate(dateString, fieldName);
  if (dateError) return dateError;
  const date = new Date(dateString);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  if (date < today) {
    return `${fieldName} has expired`;
  }
  return null;
});

// Compose multiple validators
export function validateAll(...validators) {
  return (value) => {
    for (const validator of validators) {
      // validators are now functions that can be called directly with value
      // if called with config args, they return a function that takes value
      const error = validator(value);
      if (error) return error;
    }
    return null;
  };
}

// Form validation helper - expects validators to be functions that take (value, fieldName)
export function validateForm(formData, rules) {
  const errors = {};
  let isValid = true;

  for (const [field, validators] of Object.entries(rules)) {
    const value = formData[field];
    for (const validator of validators) {
      const error = validator(value, field);
      if (error) {
        errors[field] = error;
        isValid = false;
        break;
      }
    }
  }

  return { isValid, errors };
}

// Entity validators
export function validateTruck(truck, existingTrucks = [], currentId = null) {
  const errors = {};

  const unitNoError = validateUnitNo(truck.unitNo, existingTrucks.map(t => t.unitNo), currentId);
  if (unitNoError) errors.unitNo = unitNoError;

  // Clean existing plates for comparison
  const existingCleanPlates = existingTrucks.map(t => String(t.plate).toUpperCase().replace(/[^A-Z0-9]/g, ''));
  const plateError = validatePlate(truck.plate, existingCleanPlates, currentId);
  if (plateError) errors.plate = plateError;

  const vinError = validateVIN(truck.vin);
  if (vinError) errors.vin = vinError;

  const capacityError = validatePositiveNumber(truck.capacityTons, 'Capacity');
  if (capacityError) errors.capacityTons = capacityError;

  return Object.keys(errors).length > 0 ? errors : null;
}

export function validateTrailer(trailer, existingTrailers = [], currentId = null) {
  const errors = {};

  const unitNoError = validateUnitNo(trailer.unitNo, existingTrailers.map(t => t.unitNo), currentId);
  if (unitNoError) errors.unitNo = unitNoError;

  const plateError = validatePlate(trailer.plate, existingTrailers.map(t => t.plate), currentId);
  if (plateError) errors.plate = plateError;

  const capacityError = validatePositiveNumber(trailer.capacityTons, 'Capacity');
  if (capacityError) errors.capacityTons = capacityError;

  return Object.keys(errors).length > 0 ? errors : null;
}

export function validateClient(client, existingClients = [], currentId = null) {
  const errors = {};

  const nameError = validateRequired(client.name, 'Name');
  if (nameError) errors.name = nameError;

  const emailError = validateEmail(client.email);
  if (emailError) errors.email = emailError;

  const uniqueError = validateUnique(client.name, existingClients.map(c => c.name), 'Name', currentId);
  if (uniqueError) errors.name = uniqueError;

  return Object.keys(errors).length > 0 ? errors : null;
}

export function validateDriver(driver, existingDrivers = [], currentId = null) {
  const errors = {};

  const nameError = validateRequired(driver.name, 'Name');
  if (nameError) errors.name = nameError;

  const licenseError = validateLicenseClass(driver.licenseClass);
  if (licenseError) errors.licenseClass = licenseError;

  const licenseExpiryError = validateExpiryDate(driver.licenseExpiry, 'License expiry');
  if (licenseExpiryError) errors.licenseExpiry = licenseExpiryError;

  const medicalExpiryError = validateExpiryDate(driver.medicalExpiry, 'Medical expiry');
  if (medicalExpiryError) errors.medicalExpiry = medicalExpiryError;

  return Object.keys(errors).length > 0 ? errors : null;
}

export function validateVendor(vendor, existingVendors = [], currentId = null) {
  const errors = {};

  const nameError = validateRequired(vendor.name, 'Name');
  if (nameError) errors.name = nameError;

  const uniqueError = validateUnique(vendor.name, existingVendors.map(v => v.name), 'Name', currentId);
  if (uniqueError) errors.name = uniqueError;

  return Object.keys(errors).length > 0 ? errors : null;
}

export function validateLoad(load, existingLoads = [], currentId = null) {
  const errors = {};

  const clientError = validateRequired(load.clientId, 'Client');
  if (clientError) errors.clientId = clientError;

  const truckError = validateRequired(load.truckId, 'Truck');
  if (truckError) errors.truckId = truckError;

  const driverError = validateRequired(load.driverId, 'Driver');
  if (driverError) errors.driverId = driverError;

  const dateError = validateDate(load.pickupDateTime, 'Pickup date');
  if (dateError) errors.pickupDateTime = dateError;

  const rateError = validatePositiveNumber(load.rate, 'Rate');
  if (rateError) errors.rate = rateError;

  return Object.keys(errors).length > 0 ? errors : null;
}

export function validatePurchase(purchase, existingPurchases = [], currentId = null) {
  const errors = {};

  const vendorError = validateRequired(purchase.vendorId, 'Vendor');
  if (vendorError) errors.vendorId = vendorError;

  const dateError = validateDate(purchase.date, 'Date');
  if (dateError) errors.date = dateError;

  const amountError = validatePositiveNumber(purchase.amount, 'Amount');
  if (amountError) errors.amount = amountError;

  const categoryError = validateRequired(purchase.category, 'Category');
  if (categoryError) errors.category = categoryError;

  return Object.keys(errors).length > 0 ? errors : null;
}

export function validateInvoice(invoice, existingInvoices = [], currentId = null) {
  const errors = {};

  const clientError = validateRequired(invoice.clientId, 'Client');
  if (clientError) errors.clientId = clientError;

  const dateError = validateDate(invoice.date, 'Date');
  if (dateError) errors.date = dateError;

  const dueDateError = validateDate(invoice.dueDate, 'Due date');
  if (dueDateError) errors.dueDate = dueDateError;

  if (!invoice.items || invoice.items.length === 0) {
    errors.items = 'At least one item is required';
  }

  return Object.keys(errors).length > 0 ? errors : null;
}

export function validatePayrollRun(run, existingPayrollRuns = [], currentId = null) {
  const errors = {};

  const startError = validateDate(run.dateRange?.start, 'Start date');
  if (startError) errors.startDate = startError;

  const endError = validateDate(run.dateRange?.end, 'End date');
  if (endError) errors.endDate = endError;

  if (!run.lines || run.lines.length === 0) {
    errors.lines = 'At least one payroll line is required';
  }

  const statusError = validateRequired(run.status, 'Status');
  if (statusError) errors.status = statusError;

  return Object.keys(errors).length > 0 ? errors : null;
}

