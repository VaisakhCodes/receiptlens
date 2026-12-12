import { useEffect, useState } from 'react';

const statusLabels = {
  checking: 'Checking API',
  healthy: 'API operational',
  unavailable: 'API unavailable',
};

export default function App() {
  const [status, setStatus] = useState('checking');

  useEffect(() => {
    const controller = new AbortController();

    async function checkHealth() {
      try {
        const response = await fetch('/api/health', { signal: controller.signal });
        const health = response.ok ? await response.json() : null;
        const healthy = health?.ok === true && health.service === 'receiptlens';

        if (!controller.signal.aborted) {
          setStatus(healthy ? 'healthy' : 'unavailable');
        }
      } catch {
        if (!controller.signal.aborted) {
          setStatus('unavailable');
        }
      }
    }

    void checkHealth();
    return () => controller.abort();
  }, []);

  return (
    <main className="shell">
      <header>
        <h1>ReceiptLens</h1>
        <p>Structured Bill Extractor</p>
      </header>
      <p className="status" data-state={status} role="status">
        {statusLabels[status]}
      </p>
    </main>
  );
}
