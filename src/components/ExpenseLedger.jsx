import { Fragment, useEffect, useState } from 'react';
import { SAMPLE_BILLS } from '../data/sampleBills.js';
import { validateAndAuditBill } from '../../api/_lib/schema.js';
import Icon from './Icon.jsx';

const STORAGE_KEY = 'receiptlens.expenses.v1';
const seeds = SAMPLE_BILLS.filter(bill => !bill.audit.needs_review)
  .map(({ id, extraction }) => ({ id, extraction, fixed: false }));

export function money(value, currency) {
  return value.toLocaleString('en-IN', {
    style: 'currency', currency, minimumFractionDigits: 2, maximumFractionDigits: 2,
  });
}

export function displayDate(iso) {
  return new Date(iso + 'T00:00:00').toLocaleDateString('en-GB', {
    day: '2-digit', month: 'short', year: 'numeric',
  });
}

function readLedger() {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (raw === null) return seeds;
  return JSON.parse(raw).map(({ id, extraction, fixed }) => ({
    id, extraction: validateAndAuditBill(extraction).extraction, fixed,
  }));
}

export function useLedger() {
  const [entries, setEntries] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    function load() {
      try {
        const data = readLedger();
        setEntries(data);
        if (data === seeds) localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
        setError('');
      } catch {
        setError('Cannot load this browser’s ledger. Check local storage access.');
      }
    }
    load();
    window.addEventListener('storage', load);
    return () => window.removeEventListener('storage', load);
  }, []);

  function update(change) {
    try {
      const next = change(readLedger());
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      setEntries(next);
      setError('');
      return true;
    } catch {
      setError('Could not save changes. Check browser storage and try again.');
      return false;
    }
  }

  return {
    entries, error,
    save: entry => update(list => [entry, ...list.filter(bill => bill.id !== entry.id)]),
    remove: id => update(list => list.filter(bill => bill.id !== id)),
    reset: () => update(list => [
      ...list.filter(bill => !SAMPLE_BILLS.some(sample => sample.id === bill.id)), ...seeds,
    ]),
  };
}

function MonthlyTotal({ entries }) {
  const now = new Date();
  const month = now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0');
  const totals = new Map();
  for (const { extraction: bill } of entries) {
    if (bill.date.startsWith(month)) {
      const paise = (totals.get(bill.currency) || 0) + Math.round(bill.total * 100);
      totals.set(bill.currency, paise);
    }
  }
  if (!totals.size) return money(0, 'INR');
  return Array.from(totals, ([currency, total]) => <span key={currency}>{money(total / 100, currency)}</span>);
}

function Breakdown({ bill }) {
  const { audit } = validateAndAuditBill(bill);
  return (
    <div className="breakdown">
      {bill.items.map((item, index) => (
        <div key={index}>
          <span>{item.name}</span>
          <span>{item.qty} × {money(item.unit_price, bill.currency)}</span>
          <span>{money(item.line_total || Math.round(item.qty * Math.round(item.unit_price * 100)) / 100, bill.currency)}</span>
        </div>
      ))}
      {bill.tax_or_discount_note && <p>{bill.tax_or_discount_note}</p>}
      {audit.review_reasons.map(reason => <p key={reason} className="warning">{reason}</p>)}
    </div>
  );
}

export default function ExpenseLedger({ ledger }) {
  const { entries, error, remove, reset } = ledger;
  const [expanded, setExpanded] = useState(null);
  const fixed = entries.filter(entry => entry.fixed).length;

  return (
    <section className="ledger" id="expenses" aria-labelledby="ledger-title">
      <div className="container wrap">
        <div className="panel-heading">
          <h2 id="ledger-title">Expense <em>ledger</em></h2>
          <button className="quiet" onClick={() => {
            if (window.confirm('Restore the three verified samples and remove edits to demo bills? Uploaded bills will be kept.')) {
              if (reset()) setExpanded(null);
            }
          }}><Icon name="reset" size={15} />Reset demo data</button>
        </div>
        {error && <p className="error" role="alert">{error}</p>}
        <div className="statement">
          <dl className="metrics">
            <div><dt>Monthly total</dt><dd><MonthlyTotal entries={entries} /></dd></div>
            <div><dt>Total bills</dt><dd>{entries.length}</dd></div>
            <div><dt>Verified</dt><dd className="positive">{entries.length - fixed}</dd></div>
            <div><dt>Reviewed &amp; fixed</dt><dd className="accent">{fixed}</dd></div>
          </dl>
          <div className="table-wrap">
            <table>
              <thead>
                <tr><th>Date</th><th>Shop</th><th>Items</th><th>Status</th><th>Total</th><th aria-label="Actions" /></tr>
              </thead>
              <tbody>
                {entries.map(({ id, extraction: bill, fixed }) => (
                  <Fragment key={id}>
                    <tr className="expense-row">
                      <td>{displayDate(bill.date)}</td>
                      <td>
                        <button className="shop-toggle" aria-expanded={expanded === id}
                          onClick={() => setExpanded(expanded === id ? null : id)}>
                          <Icon name="down" size={14} />{bill.shop}
                        </button>
                      </td>
                      <td>{bill.items.length}</td>
                      <td><span className={'badge ' + (fixed ? 'warning' : 'positive')}>{fixed ? 'Fixed' : 'Verified'}</span></td>
                      <td className="mono">{money(bill.total, bill.currency)}</td>
                      <td>
                        <button className="icon-button delete" aria-label={'Delete ' + bill.shop} onClick={() => {
                          if (window.confirm('Delete this bill from ' + bill.shop + '?')) remove(id);
                        }}><Icon name="trash" size={16} /></button>
                      </td>
                    </tr>
                    {expanded === id && <tr><td colSpan="6"><Breakdown bill={bill} /></td></tr>}
                  </Fragment>
                ))}
              </tbody>
            </table>
            {!entries.length && <p className="empty">Save a receipt to start your ledger.</p>}
          </div>
        </div>
        <footer>
          <span>Expenses are stored in this browser.</span>
          <a href="#top">Back to inspector <Icon name="arrow" size={16} /></a>
        </footer>
      </div>
    </section>
  );
}
