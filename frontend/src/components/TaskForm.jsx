import { useState } from 'react';
import Modal from './Modal.jsx';
import { toInputDate } from '../utils/dates.js';

const validate = ({ title, description, dueDate }) => {
  const errors = {};
  if (!title.trim()) errors.title = 'Title is required.';
  else if (title.trim().length > 100) errors.title = 'Title must be 100 characters or fewer.';
  if (description.length > 1000) errors.description = 'Description must be 1000 characters or fewer.';
  if (dueDate && Number.isNaN(Date.parse(dueDate))) errors.dueDate = 'Enter a valid date.';
  return errors;
};

// onSubmit must return a promise; it throws an ApiError (with .details) on failure.
export default function TaskForm({ task, onSubmit, onClose }) {
  const editing = Boolean(task);
  const [values, setValues] = useState({
    title: task?.title || '',
    description: task?.description || '',
    dueDate: toInputDate(task?.dueDate),
  });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const change = (e) => {
    setValues((v) => ({ ...v, [e.target.name]: e.target.value }));
    if (errors[e.target.name]) setErrors((er) => ({ ...er, [e.target.name]: undefined }));
  };

  const submit = async (e) => {
    e.preventDefault();
    setFormError('');
    const found = validate(values);
    setErrors(found);
    if (Object.keys(found).length) return;

    setSubmitting(true);
    try {
      await onSubmit({
        title: values.title.trim(),
        description: values.description.trim(),
        dueDate: values.dueDate || null,
      });
    } catch (err) {
      if (err.details) setErrors(err.details);
      setFormError(err.message);
      setSubmitting(false);
    }
  };

  return (
    <Modal title={editing ? 'Edit task' : 'Add a new task'} onClose={submitting ? () => {} : onClose}>
      <form onSubmit={submit} noValidate>
        {formError && <div className="form-error" role="alert">{formError}</div>}

        <div className="field">
          <label htmlFor="title">Title <span className="req" aria-hidden="true">*</span></label>
          <input id="title" name="title" type="text" value={values.title} onChange={change} maxLength={120} required
            aria-required="true" aria-invalid={Boolean(errors.title)} aria-describedby={errors.title ? 'title-err' : undefined} placeholder="e.g. Finish project report" />
          {errors.title && <p className="field-error" id="title-err">{errors.title}</p>}
        </div>

        <div className="field">
          <label htmlFor="description">Description</label>
          <textarea id="description" name="description" rows="4" value={values.description} onChange={change}
            aria-invalid={Boolean(errors.description)} aria-describedby="desc-count" placeholder="Add some details (optional)" />
          <p className="hint" id="desc-count">{values.description.length}/1000</p>
          {errors.description && <p className="field-error">{errors.description}</p>}
        </div>

        <div className="field">
          <label htmlFor="dueDate">Due date</label>
          <input id="dueDate" name="dueDate" type="date" value={values.dueDate} onChange={change} aria-invalid={Boolean(errors.dueDate)} />
          {errors.dueDate && <p className="field-error">{errors.dueDate}</p>}
        </div>

        <div className="modal-actions">
          <button type="button" className="btn" onClick={onClose} disabled={submitting}>Cancel</button>
          <button type="submit" className="btn btn-primary" disabled={submitting}>
            {submitting && <span className="spinner spinner-sm" aria-hidden="true" />}
            {submitting ? 'Saving…' : editing ? 'Save changes' : 'Add task'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
