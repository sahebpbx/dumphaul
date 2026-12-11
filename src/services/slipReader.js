/**
 * Mock slip reader service
 *
 * This is a MOCK implementation designed to be swapped for a real OCR/AI service in Phase 2.
 * The fields must remain fully editable by the user after mock extraction.
 *
 * In production, replace this with a call to an OCR service (Google Vision, AWS Textract, Azure Form Recognizer, etc.)
 * or a specialized document AI service.
 */

import { createPlaceholderSlip } from '../lib/image.js';

// Simulated extracted data templates for different slip types
const SLIP_TEMPLATES = [
  {
    pickupDateTime: new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString(), // 2 hours from now
    pickupAddress: '123 Quarry Rd, Pit #3, Toronto, ON',
    dropAddress: '456 Construction Site, Mississauga, ON',
    material: 'Granular A',
    weightTons: 22.5,
  },
  {
    pickupDateTime: new Date(Date.now() + 4 * 60 * 60 * 1000).toISOString(),
    pickupAddress: '789 Aggregate Yard, Brampton, ON',
    dropAddress: '321 Highway Project, Oakville, ON',
    material: '3/4" Clear Stone',
    weightTons: 24.8,
  },
  {
    pickupDateTime: new Date(Date.now() + 1 * 60 * 60 * 1000).toISOString(),
    pickupAddress: '555 Sand Pit, Vaughan, ON',
    dropAddress: '777 Subdivision Development, Markham, ON',
    material: 'Concrete Sand',
    weightTons: 20.3,
  },
  {
    pickupDateTime: new Date(Date.now() + 3 * 60 * 60 * 1000).toISOString(),
    pickupAddress: '111 Asphalt Plant, Hamilton, ON',
    dropAddress: '222 Road Resurfacing, Burlington, ON',
    material: 'HL3 Asphalt',
    weightTons: 23.1,
  },
  {
    pickupDateTime: new Date(Date.now() + 5 * 60 * 60 * 1000).toISOString(),
    pickupAddress: '999 Demolition Site, Toronto, ON',
    dropAddress: '888 Fill Site, Caledon, ON',
    material: 'Clean Fill',
    weightTons: 18.7,
  },
];

/**
 * Mock function to simulate reading a slip/image
 * @param {string} imageDataUrl - The uploaded image as data URL
 * @returns {Promise<Object>} Extracted fields
 */
export async function mockReadSlip(imageDataUrl) {
  // Simulate processing delay (1.5 seconds as specified)
  await new Promise(resolve => setTimeout(resolve, 1500));

  // In a real implementation, this would:
  // 1. Send image to OCR service
  // 2. Parse structured data from OCR results
  // 3. Return extracted fields with confidence scores

  // For demo: pick a random template
  const template = SLIP_TEMPLATES[Math.floor(Math.random() * SLIP_TEMPLATES.length)];

  // Add some variation to make it feel real
  const variation = () => (Math.random() - 0.5) * 0.1;

  return {
    pickupDateTime: template.pickupDateTime,
    pickupAddress: template.pickupAddress,
    dropAddress: template.dropAddress,
    material: template.material,
    weightTons: Math.round((template.weightTons * (1 + variation())) * 100) / 100,
    confidence: 0.85 + Math.random() * 0.1, // 85-95% confidence
    rawText: `MOCK OCR OUTPUT\nTicket: TKT-${Math.random().toString(36).slice(2, 8).toUpperCase()}\nDate: ${new Date().toLocaleDateString()}\nMaterial: ${template.material}\nWeight: ${template.weightTons} tonnes\nSite: ${template.pickupAddress}`,
  };
}

/**
 * Generate a placeholder slip image for demo/testing
 * @param {Object} data - Optional data to customize the slip
 * @returns {string} Data URL of the placeholder slip
 */
export function generatePlaceholderSlip(data = {}) {
  return createPlaceholderSlip(data);
}

/**
 * Validate that the mock reader returns the expected shape
 */
export function validateExtractedFields(fields) {
  const required = ['pickupDateTime', 'pickupAddress', 'dropAddress', 'material', 'weightTons'];
  const missing = required.filter(f => !fields[f]);

  if (missing.length > 0) {
    throw new Error(`Mock reader missing required fields: ${missing.join(', ')}`);
  }

  return true;
}

/**
 * PHASE 2 INTEGRATION NOTES:
 *
 * To replace with real OCR:
 * 1. Create a new service file (e.g., slipReader.real.js)
 * 2. Implement the same interface: mockReadSlip(imageDataUrl) -> Promise<ExtractedFields>
 * 3. Use a real OCR provider:
 *    - Google Cloud Vision API
 *    - AWS Textract
 *    - Azure Form Recognizer
 *    - Mindee
 *    - Custom trained model
 * 4. Add confidence scoring and validation
 * 5. Handle different slip formats (scale tickets, delivery slips, handwritten)
 * 6. Add retry logic and error handling
 * 7. Update the UI to show confidence scores and allow manual override
 *
 * The current mock returns fields that match the Load form exactly.
 * Real implementation should return the same field names for seamless swap.
 */