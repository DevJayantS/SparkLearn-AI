import { useEffect, useId, useRef, useState } from 'react';

export default function ApiKeyDialog({ open, onClose, apiKey, onSaveApiKey, hasServerKey }) {
  const dialogRef = useRef(null);
  const inputId = useId();
  const hintId = useId();
  const [draft, setDraft] = useState(apiKey);
  const [revealed, setRevealed] = useState(false);

  useEffect(() => {
    setDraft(apiKey);
  }, [apiKey, open]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  function handleSubmit(e) {
    e.preventDefault();
    onSaveApiKey(draft.trim());
    onClose();
  }

  function handleClear() {
    setDraft('');
    onSaveApiKey('');
    onClose();
  }

  return (
    <dialog
      ref={dialogRef}
      className="app-dialog"
      aria-labelledby="api-dialog-title"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
    >
      <h2 id="api-dialog-title" style={{ marginTop: 0 }}>
        Gemini API Settings
      </h2>
      <p className="field-hint" style={{ marginTop: 0 }}>
        {hasServerKey
          ? 'A server GEMINI_API_KEY is configured. You can optionally override it for this browser session.'
          : 'No server GEMINI_API_KEY was detected. Add one in server/.env or paste a session key below.'}
      </p>

      <form onSubmit={handleSubmit}>
        <div className="form-field">
          <label htmlFor={inputId}>Gemini API Key</label>
          <span id={hintId} className="field-hint">
            Stored only in browser sessionStorage and sent to your local Node.js backend via header.
          </span>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <input
              id={inputId}
              name="geminiApiKey"
              type={revealed ? 'text' : 'password'}
              className="text-input"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="AIza..."
              autoComplete="off"
              spellCheck={false}
              aria-describedby={hintId}
            />
            <button
              type="button"
              className="btn"
              aria-pressed={revealed}
              onClick={() => setRevealed((prev) => !prev)}
            >
              {revealed ? 'Hide' : 'Show'}
            </button>
          </div>
        </div>

        <div className="dialog-actions">
          {apiKey && (
            <button type="button" className="btn" onClick={handleClear}>
              Clear Key
            </button>
          )}
          <button type="button" className="btn" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary">
            Save Key
          </button>
        </div>
      </form>
    </dialog>
  );
}
