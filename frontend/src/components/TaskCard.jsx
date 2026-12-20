import { formatDueDate, isOverdue } from '../utils/dates.js';

export default function TaskCard({ task, busy, onToggle, onEdit, onDelete }) {
  const overdue = !task.isCompleted && isOverdue(task.dueDate);
  const status = task.isCompleted ? 'completed' : 'pending';
  return (
    <article className={`task-card ${status} ${busy ? 'is-busy' : ''}`} aria-busy={busy}>
      <div className="task-top">
        <label className="check">
          <input type="checkbox" checked={task.isCompleted} disabled={busy} onChange={() => onToggle(task)} aria-label={`Mark "${task.title}" as ${task.isCompleted ? 'pending' : 'completed'}`} />
          <span className="check-box" aria-hidden="true" />
        </label>
        <h3 className="task-title">{task.title}</h3>
        <span className={`badge badge-${status}`}>{task.isCompleted ? '✓ Completed' : 'Pending'}</span>
      </div>
      {task.description ? <p className="task-desc">{task.description}</p> : <p className="task-desc muted">No description</p>}
      <div className="task-meta">
        <span className={`due ${overdue ? 'overdue' : ''}`}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="3" stroke="currentColor" strokeWidth="2" /><path d="M3 10h18M8 3v4M16 3v4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
          {task.dueDate ? `Due ${formatDueDate(task.dueDate)}` : 'No due date'}
          {overdue && <strong> · Overdue</strong>}
        </span>
        <div className="task-actions">
          <button type="button" className="btn btn-small" disabled={busy} onClick={() => onEdit(task)} aria-label={`Edit "${task.title}"`}>Edit</button>
          <button type="button" className="btn btn-small btn-danger" disabled={busy} onClick={() => onDelete(task)} aria-label={`Delete "${task.title}"`}>Delete</button>
        </div>
      </div>
    </article>
  );
}
