import { useRef, useState } from 'react';
import Icon from './Icon.jsx';
import SampleBillBar from './SampleBillBar.jsx';

function size(bytes) {
  return bytes >= 1_000_000 ? (bytes / 1_000_000).toFixed(2) + ' MB' : Math.ceil(bytes / 1000) + ' KB';
}

export default function ReceiptUploader({ source, onFile, onSelect, children }) {
  const [dragging, setDragging] = useState(false);
  const picker = useRef(null);
  const preview = useRef(null);

  function drop(event) {
    event.preventDefault();
    setDragging(false);
    if (event.dataTransfer.files.length) onFile(event.dataTransfer.files[0]);
  }

  return (
    <div className="workspace" onDragOver={event => {
      event.preventDefault();
      setDragging(true);
    }} onDragLeave={event => {
      if (!event.currentTarget.contains(event.relatedTarget)) setDragging(false);
    }} onDrop={drop}>
      <div className="intake">
        <h1 id="inspector-title">Receipt <em>inspector</em></h1>
        <input hidden type="file" ref={picker} accept="image/jpeg,image/png,image/webp"
          aria-label="Receipt image" onChange={event => {
            const file = event.target.files[0];
            event.target.value = '';
            if (file) onFile(file);
          }} />
        <button className={'dropzone' + (dragging ? ' dragging' : '')} onClick={() => picker.current.click()}>
          <span className="drop-hint">Drop a photo here <small>JPG, PNG or WebP</small></span>
          <strong><Icon name="upload" size={19} />Upload receipt</strong>
        </button>
      </div>
      <SampleBillBar selectedId={source?.id} onSelect={onSelect} />
      <div className="desk app-frame">
        <section className="preview" aria-label="Receipt preview">
          {source?.previewUrl ? (
            <>
              <div className="tray-tools">
                <span>{source.id ? 'Sample receipt' : 'Original photo'}</span>
                {source.compressedSizeBytes && (
                  <span>{size(source.originalSizeBytes)} → {size(source.compressedSizeBytes)}</span>
                )}
                <button className="icon-button" aria-label="Expand receipt" onClick={() => preview.current.showModal()}>
                  <Icon name="expand" size={20} />
                </button>
              </div>
              <button className="paper" onClick={() => preview.current.showModal()} aria-label="View full receipt">
                <span className={source.id ? 'slip' : 'photo'}>
                  <img src={source.previewUrl} alt={source.label} />
                </span>
              </button>
              <dialog ref={preview} className="zoom" aria-label="Receipt preview">
                <form method="dialog"><button className="icon-button" aria-label="Close preview"><Icon name="close" /></button></form>
                <img src={source.previewUrl} alt={source.label} loading="lazy" />
              </dialog>
            </>
          ) : (
            <button className="blank-tray" onClick={() => picker.current.click()}>
              <Icon name="cloud" size={36} />Drop a receipt here or browse
            </button>
          )}
        </section>
        {children}
      </div>
    </div>
  );
}
