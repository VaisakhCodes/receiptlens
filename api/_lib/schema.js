function requiredObject(properties) {
  return { type: 'OBJECT', properties, required: Object.keys(properties) };
}

export const BILL_RESPONSE_SCHEMA = requiredObject({
  shop: { type: 'STRING', description: 'Merchant name, or empty if unreadable.' },
  date: { type: 'STRING', description: 'YYYY-MM-DD, or empty if missing or unreadable.' },
  currency: { type: 'STRING', description: 'ISO currency code. Use INR for ₹, Rs or Indian bills without a symbol.' },
  total: { type: 'NUMBER', description: 'Printed grand total after taxes and discounts, or 0 if unreadable.' },
  tax_or_discount_note: {
    type: 'STRING',
    description: 'Printed taxes, service charges, discounts or rounding adjustments, or an empty string.',
  },
  items: {
    type: 'ARRAY',
    items: requiredObject({
      name: { type: 'STRING' },
      qty: { type: 'NUMBER' },
      unit_price: { type: 'NUMBER' },
      line_total: { type: 'NUMBER' },
    }),
  },
  unreadable: { type: 'BOOLEAN', description: 'True for blurry, dark, cut-off or non-receipt images.' },
  unreadable_reason: { type: 'STRING', description: 'Brief reason if unreadable, otherwise empty.' },
});

// Gemini's schema guides generation. Enforce exact keys and types again at the boundary.
function validate(value, schema, path) {
  switch (schema.type) {
    case 'OBJECT':
      if (value && typeof value === 'object' && !Array.isArray(value)
          && Object.keys(value).length === schema.required.length
          && schema.required.every((key) => Object.hasOwn(value, key))) {
        return Object.fromEntries(schema.required.map((key) => [
          key, validate(value[key], schema.properties[key], path + '.' + key),
        ]));
      }
      break;
    case 'ARRAY':
      if (Array.isArray(value)) {
        return value.map((item, i) => validate(item, schema.items, path + '[' + i + ']'));
      }
      break;
    case 'STRING':
      if (typeof value === 'string') return value.trim();
      break;
    case 'NUMBER':
      if (Number.isFinite(value)) return value;
      break;
    case 'BOOLEAN':
      if (typeof value === 'boolean') return value;
      break;
  }
  throw new TypeError('Invalid bill field: ' + path);
}

function normalizeDate(value) {
  const parts = value.match(/^(\d{4}|\d{1,2})([-/.])(\d{1,2})\2(\d{4}|\d{1,2})$/);
  if (!parts) return '';

  const [, first, , month, last] = parts;
  const [year, day] = first.length === 4 ? [first, last] : [last, first];
  if (year.length !== 4 || year === '0000' || day.length > 2) return '';

  const iso = [year, month.padStart(2, '0'), day.padStart(2, '0')].join('-');
  const date = new Date(iso + 'T00:00:00Z');
  return Number.isFinite(date.getTime()) && date.toISOString().startsWith(iso) ? iso : '';
}

function checkedPaise(value) {
  if (!Number.isSafeInteger(value)) throw new RangeError('Invalid monetary amount');
  return value;
}

function toPaise(amount) {
  return checkedPaise(Math.round(amount * 100));
}

// Only reconcile explicit additive amounts. Percentages and inclusive taxes need review.
function adjustmentPaise(note) {
  let sum = 0;
  for (const part of note.split(';')) {
    const match = part.trim().match(/^(cgst|sgst|igst|gst|tax|vat|service charge|discount|round off)\s*:?\s*([+-]?)\s*(?:₹|Rs\.?|INR)?\s*(\d+(?:\.\d{1,2})?)$/i);
    if (!match) return null;

    const [, label, sign, amount] = match;
    const discount = label.toLowerCase() === 'discount';
    if (discount && sign === '+') return null;
    const negative = discount || sign === '-';
    sum = checkedPaise(sum + (negative ? -1 : 1) * toPaise(Number(amount)));
  }
  return sum;
}

export function validateAndAuditBill(rawData) {
  const extraction = validate(rawData, BILL_RESPONSE_SCHEMA, 'bill');
  extraction.date = normalizeDate(extraction.date);
  extraction.currency = extraction.currency.toUpperCase();
  if (!/^[A-Z]{3}$/.test(extraction.currency)) throw new TypeError('Invalid currency');
  if (extraction.unreadable !== Boolean(extraction.unreadable_reason)) {
    throw new TypeError('Invalid unreadable_reason');
  }

  const total = toPaise(extraction.total);
  let itemsTotal = 0;
  for (const item of extraction.items) {
    const unitPrice = toPaise(item.unit_price);
    const lineTotal = item.line_total === 0
      ? checkedPaise(Math.round(item.qty * unitPrice))
      : toPaise(item.line_total);
    itemsTotal = checkedPaise(itemsTotal + lineTotal);
  }

  const difference = checkedPaise(total - itemsTotal);
  const note = extraction.tax_or_discount_note;
  const adjustment = adjustmentPaise(note);
  const withinTolerance = Math.abs(difference) <= 100;
  const reconciled = adjustment !== null && Math.abs(difference - adjustment) <= 100;
  const mathMatch = extraction.items.length > 0 && (withinTolerance || reconciled);

  const reasons = [];
  if (extraction.unreadable) reasons.push('unreadable: ' + extraction.unreadable_reason);
  if (!extraction.shop) reasons.push('shop: merchant name is missing.');
  if (!extraction.date) reasons.push('date: missing or invalid calendar date.');
  if (total <= 0) reasons.push('total: printed grand total must be positive.');
  if (!extraction.items.length) {
    reasons.push('items: no readable line items.');
  } else if (!mathMatch) {
    const detail = note ? ' Check tax_or_discount_note: ' + note : '';
    reasons.push('total: printed total minus items is ' + (difference / 100).toFixed(2)
      + ' ' + extraction.currency + '.' + detail);
  }

  return {
    extraction,
    audit: {
      calculated_items_total: itemsTotal / 100,
      math_match: mathMatch,
      discrepancy_amount: difference / 100,
      needs_review: reasons.length > 0,
      review_reasons: reasons,
    },
  };
}
