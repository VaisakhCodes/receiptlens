import { SAMPLE_BILLS } from '../data/sampleBills.js';
import Icon from './Icon.jsx';

const tabNames = {
  coffee: 'Café Coffee Day',
  grocery: 'Supermarket',
  tea: 'Kairali Tea Stall',
  hardware: 'Hardware',
  slip: 'Fuel slip',
};

export default function SampleBillBar({ selectedId, onSelect }) {
  return (
    <nav className="samples" aria-label="Sample bills">
      <span className="eyebrow">Sample bills</span>
      {SAMPLE_BILLS.map(bill => (
        <button key={bill.id} type="button" aria-pressed={selectedId === bill.id}
          onClick={() => onSelect(bill)} title={bill.label + ' · ' + bill.description}
          aria-label={bill.label + ' ' + bill.badge}>
          <Icon name={bill.id} />
          {tabNames[bill.id]}
          {bill.audit.needs_review && <span className="review-dot" />}
        </button>
      ))}
    </nav>
  );
}
