import { validateAndAuditBill } from '../../api/_lib/schema.js';

function receiptPreview(bill, address, number) {
  const { shop, date, items, tax_or_discount_note, total, unreadable } = bill;
  const title = shop.replaceAll('&', '&amp;').split(' (')[0];
  const height = unreadable ? 315 : 390 + items.length * 34 + (tax_or_discount_note ? 34 : 0);
  const teeth = 'l5 5 5 -5'.repeat(40);
  const lines = items.map(({ name, qty, line_total }, i) => `
    <g transform="translate(0 ${221 + i * 34})">
      <text x="24">${name}</text>
      <text x="257" text-anchor="middle">${qty}</text>
      <text x="376" text-anchor="end">${line_total.toFixed(2)}</text>
    </g>`).join('');
  const bars = Array.from({ length: 67 }, (_, i) =>
    `<rect x="${68 + i * 4}" width="${1 + (i * i + number) % 3}" height="38"/>`
  ).join('');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="${height}" viewBox="0 0 400 ${height}">
    <path fill="#f5f1e7" d="M0 0${teeth}V${height}h-400Z"/>
    <filter id="blur"><feGaussianBlur stdDeviation="3"/></filter>
    <g fill="#282520" font-family="monospace" font-size="17" ${unreadable ? 'opacity=".42" filter="url(#blur)"' : ''}>
      <g text-anchor="middle">
        <text x="200" y="50" font-weight="bold" font-size="${title.length > 22 ? 21 : 28}" font-family="Arial,sans-serif">${title || 'FUEL SERVICE'}</text>
        <text x="200" y="78" font-size="15">${address}</text>
        <text x="200" y="111" font-weight="bold" letter-spacing="3">TAX INVOICE</text>
      </g>
      <text x="24" y="143">Bill #${number}</text>
      <text x="376" text-anchor="end" y="143">${date}</text>
      <path stroke="#38332c" stroke-dasharray="6 4" d="M24 156h352M24 193h352M24 ${height - 146}h352"/>
      <text x="24" y="181">ITEM</text><text x="242" y="181">QTY</text><text x="316" y="181">AMOUNT</text>
      ${unreadable ? '<text x="24" y="237">DIESEL .......... LTR</text>' : lines}
      ${tax_or_discount_note ? `<text x="24" y="${height - 163}">${tax_or_discount_note}</text>` : ''}
      <g transform="translate(0 ${unreadable ? 320 : height - 111})">
        <g font-size="24" font-weight="bold">
          <text x="24">TOTAL (INR)</text><text x="376" text-anchor="end">${total.toFixed(2)}</text>
        </g>
        <text x="200" y="33" text-anchor="middle">Thank you for visiting!</text>
        <g transform="translate(0 51)">${bars}</g>
      </g>
    </g>
  </svg>`;
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
}

function sample(id, label, description, address, number, daysAgo, total, rows, note = '') {
  const date = new Date();
  date.setDate(Math.max(1, date.getDate() - daysAgo));
  const unreadable = id === 'slip';
  const { extraction, audit } = validateAndAuditBill({
    shop: unreadable ? '' : label,
    date: unreadable ? '' : [date.getFullYear(), date.getMonth() + 1, date.getDate()]
      .map(value => String(value).padStart(2, '0')).join('-'),
    currency: 'INR',
    total,
    items: rows.map(([name, qty, unit_price]) => ({
      name, qty, unit_price, line_total: Math.round(qty * unit_price * 100) / 100,
    })),
    tax_or_discount_note: note,
    unreadable,
    unreadable_reason: unreadable ? 'Thermal ink faded and bottom total cut off' : '',
  });

  return {
    id, label, description, extraction, audit,
    badge: audit.needs_review ? 'NEEDS REVIEW' : 'VERIFIED',
    previewUrl: receiptPreview(extraction, address, number),
  };
}

export const SAMPLE_BILLS = [
  sample('coffee', 'Café Coffee Day', 'Printed café receipt', 'MG Road, Kochi', 4821, 0, 345, [
    ['Cappuccino', 1, 145],
    ['Chocolate Muffin', 1, 110],
    ['Espresso', 1, 90],
  ]),
  sample('grocery', 'Margin Free Supermarket, Kochi', 'Groceries with CGST and SGST', 'Kadavanthra, Kochi', 7043, 1, 1240.5, [
    ['Matta Rice 5 kg', 1, 385],
    ['Coconut Oil 1 L', 2, 245],
    ['Tea Powder 500 g', 1, 208],
    ['Wheat Flour 1 kg', 2, 55],
  ], 'CGST +23.75; SGST +23.75'),
  sample('tea', 'കൈരളി ചായക്കട (Kairali Tea Stall)', 'Bilingual snack bill', 'Kairali Tea Stall, Kochi', 1337, 2, 180, [
    ['ചായ / Tea', 4, 15],
    ['പഴംപൊരി / Fritter', 3, 20],
    ['ഉഴുന്നുവട / Vada', 3, 20],
  ]),
  sample('hardware', 'City Hardware & Electricals', 'Printed total exceeds items by ₹70', 'Palarivattom, Kochi', 5219, 3, 890, [
    ['LED Bulb 12W', 2, 180],
    ['Extension Board', 1, 380],
    ['Insulation Tape', 2, 40],
  ]),
  sample('slip', 'Blurry Bus / Fuel Slip', 'Faded receipt for manual entry', 'Kerala', 3428, 4, 0, []),
];
