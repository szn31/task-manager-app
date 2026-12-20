import { useState } from 'react';
import Modal from './Modal.jsx';

export default function ConfirmDialog({ task, onConfirm, onClose }) {
  const [busy, setBusy] = useState(false);
  const confirm = async () => {
    setBusy(true);
    const ok = await onConfirm(task);
    if (!ok) setBusy(false); // on success the parent unmounts this dialog
  };
  return (
    <Modal title="Delete task?" onClose={busy ? () => {} : onClose} labelledBy="confirm-title">
      <p>“{task.title}” will be permanently deleted. This cannot be undone.</p>
      <div className="modal-actions">
        <button type="button" className="btn" onClick={onClose} disabled={busy}>Cancel</button>
        <button type="button" className="btn btn-danger-solid" onClick={confirm} disabled={busy}>
          {busy && <span className="spinner spinner-sm" aria-hidden="true" />}{busy ? 'Deleting…' : 'Delete'}
        </button>
      </div>
    </Modal>
  );
}
