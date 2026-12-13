import { useRef, useState } from 'react';
import Icon from './Icon.jsx';
import SampleBillBar from './SampleBillBar.jsx';

function size(bytes) {
  return bytes >= 1_000_000 ? (bytes / 1_000_000).toFixed(2) + ' MB' : Math.ceil(bytes / 1000) + ' KB';
}

export default function ReceiptUploader({ source, onFile, onSelect }) {
  const [dragging, setDragging] = useState(false);
  const picker = useRef(null);
  const preview = useRef(null);

  function drop(event) {
    event.preventDefault();
    setDragging(false);
    if (event.dataTransfer.files.length) onFile(event.dataTransfer.files[0]);
  }

  return (
    <div className="column">
      <section className="panel intake">
        <h2><Icon name="upload" size={20} />Upload receipt</h2>
        <input hidden type="file" ref={picker} accept="image/jpeg,image/png,image/webp"
          aria-label="Receipt image" onChange={event => {
            const file = event.target.files[0];
            event.target.value = '';
            if (file) onFile(file);
          }} />
        <button className={'dropzone' + (dragging ? ' dragging' : '')}
          onClick={() => picker.current.click()}
          onDragOver={event => { event.preventDefault(); setDragging(true); }}
          onDragLeave={() => setDragging(false)} onDrop={drop}>
          <Icon name="cloud" size={32} />
          <span>Drop a receipt here or <strong>browse</strong></span>
          <small>JPG, PNG or WebP</small>
        </button>
        <SampleBillBar selectedId={source?.id} onSelect={onSelect} />
      </section>

      {source?.previewUrl && (
        <section className="panel preview">
          <div className="panel-heading">
            <h2><Icon name="image" size={20} />Receipt preview</h2>
            <button className="icon-button" aria-label="Expand receipt" onClick={() => preview.current.showModal()}>
              <Icon name="expand" />
            </button>
          </div>
          {source.compressedSizeBytes && (
            <div className="sizes mono">Original {size(source.originalSizeBytes)} → JPEG {size(source.compressedSizeBytes)}</div>
          )}
          <button className="paper" onClick={() => preview.current.showModal()} aria-label="View full receipt">
            <img className={source.id ? 'sample-image' : ''} src={source.previewUrl} alt={source.label} />
          </button>
          <dialog ref={preview} className="zoom" aria-label="Receipt preview">
            <form method="dialog"><button className="icon-button" aria-label="Close preview"><Icon name="close" /></button></form>
            <img src={source.previewUrl} alt={source.label} />
          </dialog>
        </section>
      )}
    </div>
  );
}
