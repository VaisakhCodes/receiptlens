import { useEffect, useRef, useState } from 'react';
import { compressReceiptImage } from './utils/imageCompress.js';
import { SAMPLE_BILLS } from './data/sampleBills.js';
import ReceiptUploader from './components/ReceiptUploader.jsx';
import ExtractionAuditPanel from './components/ExtractionAuditPanel.jsx';
import ExpenseLedger, { useLedger } from './components/ExpenseLedger.jsx';
import Icon from './components/Icon.jsx';

function Header() {
  const [status, setStatus] = useState('Checking API');
  const help = useRef(null);

  useEffect(() => {
    const controller = new AbortController();
    fetch('/api/health', { signal: controller.signal })
      .then(response => response.json())
      .then(data => setStatus(data.ok && data.service === 'receiptlens' ? 'API online' : 'API unavailable'))
      .catch(() => { if (!controller.signal.aborted) setStatus('API unavailable'); });
    return () => controller.abort();
  }, []);

  return (
    <header className="masthead" id="top">
      <a className="skip" href="#inspector">Skip to receipt inspector</a>
      <div className="container">
        <a className="wordmark" href="#top" aria-label="ReceiptLens">
          <span className="mark" aria-hidden="true" />ReceiptLens
        </a>
        <span role="status" title={status} className={'status' + (status === 'API online' ? ' online' : '')}>
          <span>{status}</span>
        </span>
        <button className="quiet help" aria-label="How it works" onClick={() => help.current.showModal()}>
          <Icon name="help" /><span>How it works</span>
        </button>
        <a className="ledger-link" href="#expenses" aria-label="Expense ledger">
          <Icon name="ledger" /><span><span>Expense </span>ledger</span><Icon name="down" size={15} />
        </a>
        <dialog ref={help} aria-labelledby="help-title">
          <div className="panel-heading">
            <h2 id="help-title">How it works</h2>
            <form method="dialog"><button className="icon-button" aria-label="Close"><Icon name="close" /></button></form>
          </div>
          <p>Pick a sample to try the demo offline, or upload a receipt. ReceiptLens compresses your image before sending it to Gemini for extraction.</p>
          <p>Compare the printed total with the items. The audit allows a difference of up to one currency unit after printed adjustments. Edit any incorrect fields before saving.</p>
          <p>Your ledger lives in this browser. It stores bill details without photos. Saving a sample updates its demo entry.</p>
        </dialog>
      </div>
    </header>
  );
}

export default function App() {
  const ledger = useLedger();
  const [source, setSource] = useState(SAMPLE_BILLS[0]);
  const [message, setMessage] = useState('');
  const [failure, setFailure] = useState('');
  const [version, setVersion] = useState(0);
  const request = useRef(null);
  const output = useRef(null);

  useEffect(() => () => request.current?.abort(), []);

  function select(bill, notice = '') {
    request.current?.abort();
    setVersion(value => value + 1);
    setSource(bill);
    setMessage(notice);
    setFailure('');
    if (bill && window.matchMedia('(max-width: 860px)').matches) {
      requestAnimationFrame(() => output.current?.scrollIntoView({ block: 'start' }));
    }
  }

  async function upload(file) {
    select({ label: file.name }, 'Compressing receipt…');
    const controller = new AbortController();
    request.current = controller;
    try {
      const image = await compressReceiptImage(file);
      if (controller.signal.aborted) return;
      setSource({ ...image, label: file.name });
      setMessage('Extracting bill and checking totals…');
      const response = await fetch('/api/extract', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageBase64: image.base64, mimeType: image.mimeType }),
        signal: controller.signal,
      });
      const data = await response.json();
      if (controller.signal.aborted) return;
      if (!response.ok || !data.ok) throw new Error(data.error || 'Extraction failed. Try another photo.');
      setSource({ ...image, label: file.name, ...data });
      setMessage('');
    } catch (error) {
      if (controller.signal.aborted) return;
      setFailure(error instanceof SyntaxError ? 'Unexpected server response. Please retry.' : error.message);
      setMessage('');
    }
  }

  return (
    <>
      <Header />
      <main>
        <section className="hero" id="inspector" data-enter="" aria-labelledby="inspector-title">
          <div className="container wrap">
            <ReceiptUploader source={source} onFile={upload} onSelect={select}>
              <div className="output" ref={output}>
                {source?.extraction ? (
                  <ExtractionAuditPanel key={version} bill={source} onDiscard={() => select(null)}
                    onSave={entry => { if (ledger.save(entry)) select(null, 'Bill saved to the expense ledger.'); }} />
                ) : (
                  <section className="placeholder">
                    <h2><Icon name="receipt" />Extracted bill</h2>
                    <p role="status" className={failure ? 'error' : source ? 'loading' : ''}>
                      {failure || message || 'Upload a receipt or choose a sample to see its details.'}
                    </p>
                    {source && <button className="secondary" onClick={() => select(null)}>{failure ? 'Dismiss' : 'Cancel'}</button>}
                  </section>
                )}
              </div>
            </ReceiptUploader>
          </div>
        </section>
        <ExpenseLedger ledger={ledger} />
      </main>
    </>
  );
}
