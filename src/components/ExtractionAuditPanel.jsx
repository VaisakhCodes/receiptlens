import { useState } from 'react';
import { validateAndAuditBill } from '../../api/_lib/schema.js';
import { displayDate, money } from './ExpenseLedger.jsx';
import Icon from './Icon.jsx';

const itemColumns = [
  ['name', 'Item'], ['qty', 'Qty'], ['unit_price', 'Unit price'], ['line_total', 'Line total'],
];

function auditDraft(draft) {
  const invalidCurrency = !/^[A-Z]{3}$/.test(draft.currency);
  try {
    const result = validateAndAuditBill({
      ...draft,
      currency: invalidCurrency ? 'XXX' : draft.currency,
      total: Number(draft.total),
      unreadable_reason: draft.unreadable ? draft.unreadable_reason || 'Check the receipt manually' : '',
      items: draft.items.map(item => ({
        name: item.name, qty: Number(item.qty), unit_price: Number(item.unit_price),
        line_total: Number(item.line_total),
      })),
    });
    if (invalidCurrency) {
      result.audit.needs_review = true;
      result.audit.review_reasons.push('currency: enter a three-letter currency code.');
    }
    return result;
  } catch {
    return null;
  }
}

function Audit({ audit, currency, total }) {
  if (!audit) return <p className="error" role="alert">Check the size of the numeric amounts.</p>;
  const review = audit.needs_review;
  return (
    <section className={'audit ' + (review ? 'review' : 'match')} aria-live="polite">
      <div className="audit-title">
        <h3>Cashier math audit</h3>
        <span className="badge"><Icon name={review ? 'warning' : 'verified'} size={16} />
          {review ? 'Needs review' : 'Verified'}
        </span>
      </div>
      <div className="comparison">
        <span>Items <b>{money(audit.calculated_items_total, currency)}</b></span>
        <span>Printed <b>{money(total, currency)}</b></span>
        <span>{audit.math_match && Math.abs(audit.discrepancy_amount) > 1 ? 'Adjustments' : 'Difference'} <b>{money(audit.discrepancy_amount, currency)}</b></span>
      </div>
      {review && <ul>{audit.review_reasons.map(reason => <li key={reason}>{reason}</li>)}</ul>}
    </section>
  );
}

function ItemTable({ items, currency, editing, onChange, invalid }) {
  function edit(index, field, value) {
    const item = { ...items[index], [field]: value };
    if (field === 'qty' || field === 'unit_price') {
      item.line_total = Math.round(Number(item.qty) * Math.round(Number(item.unit_price) * 100)) / 100;
    }
    onChange(items.map((old, i) => i === index ? item : old));
  }

  return (
    <div className={'line-items' + (invalid ? ' invalid' : '')}>
      <table>
        <thead>
          <tr>
            {itemColumns.map(([field, label]) => <th key={field}>{label}</th>)}
            {editing && <th aria-label="Remove" />}
          </tr>
        </thead>
        <tbody>
          {items.map((item, i) => (
            <tr key={i}>
              {itemColumns.map(([field, label]) => {
                const numeric = field !== 'name';
                const amount = field === 'unit_price' || field === 'line_total';
                return (
                  <td key={field} data-label={label}>
                    {editing ? (
                      <input aria-label={label + ' ' + (i + 1)} type={numeric ? 'number' : 'text'}
                        value={item[field]} step={amount ? '0.01' : 'any'} placeholder={numeric ? '0' : 'Item name'}
                        onChange={event => edit(i, field, event.target.value)} />
                    ) : amount ? money(item[field], currency) : item[field]}
                  </td>
                );
              })}
              {editing && <td>
                <button type="button" className="icon-button delete" aria-label={'Remove item ' + (i + 1)}
                  onClick={() => onChange(items.filter((_, index) => index !== i))}>
                  <Icon name="trash" size={16} />
                </button>
              </td>}
            </tr>
          ))}
        </tbody>
      </table>
      {editing && <button type="button" className="quiet add" onClick={() =>
        onChange([...items, { name: '', qty: 1, unit_price: '', line_total: '' }])}>
        <Icon name="plus" size={16} />Add item
      </button>}
    </div>
  );
}

export default function ExtractionAuditPanel({ bill, onSave, onDiscard }) {
  const [editing, setEditing] = useState(bill.audit.needs_review);
  const [draft, setDraft] = useState(bill.extraction);
  const result = editing ? auditDraft(draft) : bill;
  const { extraction, audit } = result ?? {};
  const currency = extraction?.currency || 'XXX';
  const invalidCurrency = !/^[A-Z]{3}$/.test(draft.currency);
  const canSave = extraction && !extraction.unreadable && extraction.shop && extraction.date
    && Math.round(extraction.total * 100) > 0 && !invalidCurrency;

  function change(field, value) {
    setDraft({ ...draft, [field]: value });
  }

  function save(event) {
    event.preventDefault();
    if (!canSave) return;
    if (audit.needs_review && !window.confirm('The items still do not reconcile. Save this manually reviewed total as FIXED?')) return;
    const fixed = bill.audit.needs_review || JSON.stringify(extraction) !== JSON.stringify(bill.extraction);
    onSave({ id: bill.id || crypto.randomUUID(), extraction, fixed });
  }

  return (
    <form className={'extraction' + (editing ? ' editing' : '')} onSubmit={save}>
      <div className="panel-heading">
        <div className="bill-heading">
          <div className="eyebrow">{editing ? 'Edit bill' : 'Extracted bill'}
            {bill.modelUsed && <span className="source">{bill.modelUsed}</span>}
          </div>
          <h2>{editing ? (bill.extraction.unreadable ? 'Manual entry' : 'Review fields') : draft.shop}</h2>
        </div>
        {!editing && <button type="button" className="secondary" onClick={() => setEditing(true)}>
          <Icon name="edit" size={16} />Edit fields
        </button>}
      </div>
      {editing ? (
        <div className="details">
          <label>Shop
            <input value={draft.shop} required aria-invalid={!draft.shop.trim()} onChange={e => change('shop', e.target.value)} />
          </label>
          <label>Date
            <input type="date" value={draft.date} required aria-invalid={!extraction?.date} onChange={e => change('date', e.target.value)} />
          </label>
          <label>Currency
            <input value={draft.currency} maxLength={3} aria-invalid={invalidCurrency}
              onChange={e => change('currency', e.target.value.toUpperCase())} />
          </label>
        </div>
      ) : (
        <div className="bill-meta">
          <time dateTime={draft.date}><Icon name="calendar" size={16} />{displayDate(draft.date)}</time>
          <span>{draft.currency}</span>
        </div>
      )}

      {editing && bill.extraction.unreadable && (
        <label className="unreadable">
          <input type="checkbox" checked={draft.unreadable} onChange={e => change('unreadable', e.target.checked)} />
          Unreadable · Uncheck after entering the bill manually
        </label>
      )}
      <ItemTable items={draft.items} currency={currency} editing={editing} invalid={!audit?.math_match}
        onChange={items => change('items', items)} />
      {(editing || draft.tax_or_discount_note) && (
        <label className="adjustment">Taxes &amp; discounts
          {editing ? <input value={draft.tax_or_discount_note} placeholder="e.g. GST +5.00; Discount -2.00"
            onChange={e => change('tax_or_discount_note', e.target.value)} /> : <span>{draft.tax_or_discount_note}</span>}
        </label>
      )}
      <label className="total">Printed total
        {editing ? <input type="number" required min="0.01" step="0.01" value={draft.total}
          aria-invalid={!audit?.math_match || Number(draft.total) <= 0} onChange={e => change('total', e.target.value)} />
          : <strong>{money(draft.total, currency)}</strong>}
      </label>
      <Audit audit={audit} total={extraction?.total} currency={currency} />
      <div className="actions">
        <button type="button" className="quiet" onClick={onDiscard}><Icon name="close" size={16} />Discard</button>
        <button className="primary" disabled={!canSave}>Confirm &amp; save to ledger<Icon name="arrow" size={18} /></button>
      </div>
    </form>
  );
}
