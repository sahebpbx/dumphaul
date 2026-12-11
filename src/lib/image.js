/**
 * Image processing utilities
 * Downscales images to max 900px, JPEG 0.7 quality, stores as data URLs
 */

export const MAX_IMAGE_DIMENSION = 900;
export const IMAGE_QUALITY = 0.7;
export const MAX_DATA_URL_SIZE = 5 * 1024 * 1024; // 5MB safety limit

export function downscaleImage(file, maxDimension = MAX_IMAGE_DIMENSION, quality = IMAGE_QUALITY) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);

    img.onload = () => {
      URL.revokeObjectURL(url);

      let { width, height } = img;
      const maxDim = Math.max(width, height);

      if (maxDim <= maxDimension) {
        // No downscaling needed, just convert to JPEG
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0);
        const dataUrl = canvas.toDataURL('image/jpeg', quality);
        resolve(dataUrl);
        return;
      }

      // Calculate new dimensions
      const scale = maxDimension / maxDim;
      width = Math.round(width * scale);
      height = Math.round(height * scale);

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0, width, height);

      const dataUrl = canvas.toDataURL('image/jpeg', quality);

      if (dataUrl.length > MAX_DATA_URL_SIZE) {
        // Try lower quality
        const lowerQualityDataUrl = canvas.toDataURL('image/jpeg', 0.5);
        if (lowerQualityDataUrl.length > MAX_DATA_URL_SIZE) {
          reject(new Error('Image too large even after compression'));
          return;
        }
        resolve(lowerQualityDataUrl);
      } else {
        resolve(dataUrl);
      }
    };

    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Failed to load image'));
    };

    img.src = url;
  });
}

export function validateImageFile(file) {
  const validTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'application/pdf'];
  const maxSize = 10 * 1024 * 1024; // 10MB

  if (!validTypes.includes(file.type)) {
    return { valid: false, error: 'Invalid file type. Please upload JPEG, PNG, WebP, GIF, or PDF.' };
  }

  if (file.size > maxSize) {
    return { valid: false, error: 'File too large. Maximum size is 10MB.' };
  }

  return { valid: true };
}

export function createPlaceholderSlip(data = {}) {
  // Generate a realistic-looking scale ticket as SVG data URL
  const {
    ticketNo = `TKT-${Math.random().toString(36).slice(2, 8).toUpperCase()}`,
    date = new Date().toLocaleDateString('en-CA'),
    time = new Date().toLocaleTimeString('en-CA', { hour: '2-digit', minute: '2-digit' }),
    truckNo = `TRK-${Math.floor(Math.random() * 100).toString().padStart(3, '0')}`,
    material = 'Granular A',
    gross = (Math.random() * 40 + 20).toFixed(2),
    tare = (Math.random() * 15 + 10).toFixed(2),
    net = (parseFloat(gross) - parseFloat(tare)).toFixed(2),
    customer = 'Northline Hauling',
    site = 'Pit #3 - Main Quarry',
  } = data;

  const svg = `
    <svg width="800" height="1000" xmlns="http://www.w3.org/2000/svg">
      <rect width="800" height="1000" fill="white"/>
      <rect x="20" y="20" width="760" height="960" fill="none" stroke="#333" stroke-width="3"/>

      <!-- Header -->
      <rect x="30" y="30" width="740" height="80" fill="#f5f5f5" stroke="#ccc" stroke-width="1"/>
      <text x="410" y="70" font-family="Arial, sans-serif" font-size="24" font-weight="bold" text-anchor="middle" fill="#1a1a1a">SCALE TICKET</text>
      <text x="410" y="95" font-family="Arial, sans-serif" font-size="14" text-anchor="middle" fill="#555">OFFICIAL WEIGHT CERTIFICATE</text>

      <!-- Ticket Info -->
      <rect x="30" y="130" width="360" height="120" fill="none" stroke="#ccc" stroke-width="1"/>
      <text x="50" y="155" font-family="Arial" font-size="12" fill="#666">TICKET NO:</text>
      <text x="50" y="175" font-family="Arial" font-size="18" font-weight="bold" fill="#1a1a1a">${ticketNo}</text>
      <text x="50" y="200" font-family="Arial" font-size="12" fill="#666">DATE:</text>
      <text x="50" y="220" font-family="Arial" font-size="16" fill="#1a1a1a">${date}</text>
      <text x="250" y="200" font-family="Arial" font-size="12" fill="#666">TIME:</text>
      <text x="250" y="220" font-family="Arial" font-size="16" fill="#1a1a1a">${time}</text>

      <!-- Truck Info -->
      <rect x="410" y="130" width="360" height="120" fill="none" stroke="#ccc" stroke-width="1"/>
      <text x="430" y="155" font-family="Arial" font-size="12" fill="#666">TRUCK:</text>
      <text x="430" y="180" font-family="Arial" font-size="20" font-weight="bold" fill="#1a1a1a">${truckNo}</text>
      <text x="430" y="205" font-family="Arial" font-size="12" fill="#666">CUSTOMER:</text>
      <text x="430" y="225" font-family="Arial" font-size="14" fill="#1a1a1a">${customer}</text>

      <!-- Material -->
      <rect x="30" y="270" width="740" height="60" fill="#f9f9f9" stroke="#ccc" stroke-width="1"/>
      <text x="50" y="305" font-family="Arial" font-size="14" font-weight="bold" fill="#1a1a1a">MATERIAL: ${material}</text>
      <text x="450" y="305" font-family="Arial" font-size="14" fill="#666">SITE: ${site}</text>

      <!-- Weights -->
      <rect x="30" y="350" width="740" height="180" fill="none" stroke="#ccc" stroke-width="1"/>
      <text x="410" y="380" font-family="Arial" font-size="16" font-weight="bold" text-anchor="middle" fill="#1a1a1a">WEIGHTS (kg)</text>

      <line x1="30" y1="400" x2="770" y2="400" stroke="#ccc" stroke-width="1"/>
      <line x1="400" y1="360" x2="400" y2="520" stroke="#ccc" stroke-width="1"/>
      <line x1="600" y1="360" x2="600" y2="520" stroke="#ccc" stroke-width="1"/>

      <text x="215" y="390" font-family="Arial" font-size="14" font-weight="bold" text-anchor="middle" fill="#666">DESCRIPTION</text>
      <text x="500" y="390" font-family="Arial" font-size="14" font-weight="bold" text-anchor="middle" fill="#666">GROSS</text>
      <text x="685" y="390" font-family="Arial" font-size="14" font-weight="bold" text-anchor="middle" fill="#666">TARE / NET</text>

      <text x="80" y="435" font-family="Arial" font-size="14" fill="#1a1a1a">Scale Weight</text>
      <text x="500" y="435" font-family="Arial" font-size="18" font-weight="bold" text-anchor="middle" fill="#1a1a1a">${parseFloat(gross).toLocaleString()}</text>
      <text x="685" y="435" font-family="Arial" font-size="16" text-anchor="middle" fill="#1a1a1a">${parseFloat(tare).toLocaleString()} / ${parseFloat(net).toLocaleString()}</text>

      <line x1="30" y1="455" x2="770" y2="455" stroke="#ccc" stroke-width="1"/>

      <text x="80" y="490" font-family="Arial" font-size="14" fill="#666">Tare Weight</text>
      <text x="500" y="490" font-family="Arial" font-size="14" text-anchor="middle" fill="#666">—</text>
      <text x="685" y="490" font-family="Arial" font-size="14" text-anchor="middle" fill="#666">${parseFloat(tare).toLocaleString()}</text>

      <line x1="30" y1="510" x2="770" y2="510" stroke="#ccc" stroke-width="1"/>

      <text x="80" y="525" font-family="Arial" font-size="14" font-weight="bold" fill="#1a1a1a">NET WEIGHT</text>
      <text x="500" y="525" font-family="Arial" font-size="14" text-anchor="middle" fill="#666">—</text>
      <text x="685" y="525" font-family="Arial" font-size="20" font-weight="bold" text-anchor="middle" fill="#1a1a1a">${parseFloat(net).toLocaleString()}</text>

      <!-- Net Tons -->
      <rect x="30" y="550" width="740" height="80" fill="#fff8e1" stroke="#f59e0b" stroke-width="2"/>
      <text x="410" y="585" font-family="Arial" font-size="14" text-anchor="middle" fill="#92400e">NET WEIGHT (TONNES)</text>
      <text x="410" y="615" font-family="Arial" font-size="32" font-weight="bold" text-anchor="middle" fill="#1a1a1a">${(parseFloat(net) / 1000).toFixed(2)}</text>

      <!-- Footer -->
      <rect x="30" y="650" width="740" height="120" fill="none" stroke="#ccc" stroke-width="1"/>
      <text x="50" y="680" font-family="Arial" font-size="12" fill="#666">DRIVER SIGNATURE:</text>
      <line x1="50" y1="695" x2="350" y2="695" stroke="#999" stroke-width="1"/>
      <text x="50" y="720" font-family="Arial" font-size="10" fill="#999">X _________________________________</text>

      <text x="430" y="680" font-family="Arial" font-size="12" fill="#666">WEIGHMASTER:</text>
      <line x1="430" y1="695" x2="730" y2="695" stroke="#999" stroke-width="1"/>
      <text x="430" y="720" font-family="Arial" font-size="10" fill="#999">X _________________________________</text>

      <text x="410" y="760" font-family="Arial" font-size="10" text-anchor="middle" fill="#999">This ticket is the property of the scale owner and must be surrendered on request.</text>
      <text x="410" y="775" font-family="Arial" font-size="10" text-anchor="middle" fill="#999">Void if altered. Not valid without weighmaster signature.</text>
    </svg>
  `;

  return 'data:image/svg+xml;base64,' + btoa(svg);
}

export function createPlaceholderCheque(data = {}) {
  const {
    chequeNo = `CHQ-${Math.random().toString(36).slice(2, 8).toUpperCase()}`,
    date = new Date().toLocaleDateString('en-CA'),
    payee = 'Northline Hauling',
    amount = (Math.random() * 5000 + 500).toFixed(2),
  } = data;

  const svg = `
    <svg width="800" height="350" xmlns="http://www.w3.org/2000/svg">
      <rect width="800" height="350" fill="#fafafa" stroke="#ddd" stroke-width="2"/>
      <rect x="20" y="20" width="760" height="310" fill="white" stroke="#e0e0e0" stroke-width="1"/>

      <!-- Bank info -->
      <text x="40" y="55" font-family="Arial" font-size="14" font-weight="bold" fill="#1a1a1a">BANK OF CANADA</text>
      <text x="40" y="75" font-family="Arial" font-size="10" fill="#666">123 Main Street, Toronto, ON M5V 1A1</text>

      <!-- Cheque number -->
      <text x="680" y="55" font-family="Arial" font-size="14" font-weight="bold" fill="#1a1a1a" text-anchor="end">${chequeNo}</text>

      <!-- Date -->
      <text x="680" y="80" font-family="Arial" font-size="12" fill="#1a1a1a" text-anchor="end">DATE: ${date}</text>

      <!-- Payee -->
      <text x="40" y="130" font-family="Arial" font-size="12" fill="#666">PAY TO THE ORDER OF</text>
      <text x="40" y="160" font-family="Arial" font-size="20" font-weight="bold" fill="#1a1a1a">${payee}</text>

      <!-- Amount in numbers -->
      <text x="580" y="130" font-family="Arial" font-size="12" fill="#666" text-anchor="end">$</text>
      <text x="780" y="160" font-family="Arial" font-size="24" font-weight="bold" fill="#1a1a1a" text-anchor="end">${parseFloat(amount).toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}</text>

      <!-- Amount in words -->
      <text x="40" y="200" font-family="Arial" font-size="12" fill="#666">DOLLARS</text>
      <text x="40" y="225" font-family="Arial" font-size="16" fill="#1a1a1a">${amountToWords(amount)} DOLLARS</text>

      <!-- Memo -->
      <text x="40" y="270" font-family="Arial" font-size="12" fill="#666">MEMO</text>
      <line x1="120" y1="272" x2="400" y2="272" stroke="#999" stroke-width="1"/>
      <text x="125" y="288" font-family="Arial" font-size="12" fill="#1a1a1a">Invoice payment</text>

      <!-- Signature -->
      <text x="500" y="270" font-family="Arial" font-size="12" fill="#666">AUTHORIZED SIGNATURE</text>
      <line x1="500" y1="285" x2="760" y2="285" stroke="#999" stroke-width="1"/>

      <!-- MICR line -->
      <rect x="20" y="295" width="760" height="35" fill="#f0f0f0"/>
      <text x="400" y="318" font-family="Courier New, monospace" font-size="14" text-anchor="middle" fill="#1a1a1a">⑆ 12345-678⑇ 000123456789 0001${chequeNo.slice(-3)}</text>
    </svg>
  `;

  return 'data:image/svg+xml;base64,' + btoa(svg);
}

function amountToWords(amount) {
  const num = parseFloat(amount);
  const dollars = Math.floor(num);
  const cents = Math.round((num - dollars) * 100);

  const ones = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine'];
  const teens = ['Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
  const tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

  function convertHundreds(n) {
    let result = '';
    if (n >= 100) {
      result += ones[Math.floor(n / 100)] + ' Hundred ';
      n %= 100;
    }
    if (n >= 20) {
      result += tens[Math.floor(n / 10)] + ' ';
      n %= 10;
    } else if (n >= 10) {
      result += teens[n - 10] + ' ';
      n = 0;
    }
    if (n > 0) {
      result += ones[n] + ' ';
    }
    return result.trim();
  }

  let words = convertHundreds(dollars);
  if (cents > 0) {
    words += ' and ' + convertHundreds(cents) + ' Cents';
  }
  return words.toUpperCase();
}