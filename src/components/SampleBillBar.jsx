import { SAMPLE_BILLS } from '../data/sampleBills.js';
import Icon from './Icon.jsx';

export default function SampleBillBar({ selectedId, onSelect }) {
  return (
    <section className="samples" aria-label="Sample bills">
      <h3 className="eyebrow">Try a sample bill</h3>
      {SAMPLE_BILLS.map(bill => (
        <button key={bill.id} type="button" aria-pressed={selectedId === bill.id}
          onClick={() => onSelect(bill)} title={bill.description}>
          <Icon name={bill.id} />
          <span>{bill.label}</span>
          <span aria-label={bill.badge} className={bill.audit.needs_review ? 'warning' : 'positive'}>
            <Icon name={bill.audit.needs_review ? 'warning' : 'verified'} size={16} />
          </span>
        </button>
      ))}
    </section>
  );
}
