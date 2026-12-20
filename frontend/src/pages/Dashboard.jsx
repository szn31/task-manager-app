import { useCallback, useEffect, useMemo, useState } from 'react';
import Navbar from '../components/Navbar.jsx';
import TaskCard from '../components/TaskCard.jsx';
import TaskForm from '../components/TaskForm.jsx';
import TaskSkeleton from '../components/TaskSkeleton.jsx';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import { tasksApi } from '../api/client.js';
import { useToast } from '../context/ToastContext.jsx';
import { isOverdue } from '../utils/dates.js';

const FILTERS = [['all', 'All'], ['pending', 'Pending'], ['completed', 'Completed']];

const sortTasks = (list) =>
  [...list].sort((a, b) => {
    if (a.isCompleted !== b.isCompleted) return a.isCompleted ? 1 : -1;
    const ad = a.dueDate ? Date.parse(a.dueDate) : Infinity;
    const bd = b.dueDate ? Date.parse(b.dueDate) : Infinity;
    if (ad !== bd) return ad - bd;
    return Date.parse(b.createdAt) - Date.parse(a.createdAt);
  });

export default function Dashboard() {
  const toast = useToast();
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [filter, setFilter] = useState('all');
  const [formTask, setFormTask] = useState(null);   // null = closed, {} = create, task = edit
  const [showForm, setShowForm] = useState(false);
  const [deleting, setDeleting] = useState(null);
  const [busyIds, setBusyIds] = useState(() => new Set());

  const setBusy = (id, on) => setBusyIds((s) => { const n = new Set(s); on ? n.add(id) : n.delete(id); return n; });

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const data = await tasksApi.list();
      setTasks(data.tasks);
    } catch (err) {
      if (err.status !== 401) setLoadError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const stats = useMemo(() => ({
    total: tasks.length,
    pending: tasks.filter((t) => !t.isCompleted).length,
    completed: tasks.filter((t) => t.isCompleted).length,
    overdue: tasks.filter((t) => !t.isCompleted && isOverdue(t.dueDate)).length,
  }), [tasks]);

  const visible = useMemo(() => sortTasks(tasks).filter((t) => filter === 'all' || (filter === 'completed' ? t.isCompleted : !t.isCompleted)), [tasks, filter]);

  const openCreate = () => { setFormTask(null); setShowForm(true); };
  const openEdit = (task) => { setFormTask(task); setShowForm(true); };
  const closeForm = () => setShowForm(false);

  // Create or update; state changes only after the server confirms.
  const saveTask = async (payload) => {
    if (formTask) {
      const data = await tasksApi.update(formTask._id, payload);
      setTasks((list) => list.map((t) => (t._id === data.task._id ? data.task : t)));
      toast.success('Task updated.');
    } else {
      const data = await tasksApi.create(payload);
      setTasks((list) => [data.task, ...list]);
      toast.success('Task added.');
    }
    closeForm();
  };

  const toggleTask = async (task) => {
    setBusy(task._id, true);
    try {
      const data = await tasksApi.setCompleted(task._id, !task.isCompleted);
      setTasks((list) => list.map((t) => (t._id === data.task._id ? data.task : t)));
      toast.success(data.task.isCompleted ? 'Task marked as completed.' : 'Task moved back to pending.');
    } catch (err) {
      if (err.status !== 401) toast.error(err.message);
    } finally {
      setBusy(task._id, false);
    }
  };

  // The task is removed from local state ONLY after the server confirms deletion.
  const deleteTask = async (task) => {
    try {
      await tasksApi.remove(task._id);
      setTasks((list) => list.filter((t) => t._id !== task._id));
      setDeleting(null);
      toast.success('Task deleted.');
      return true;
    } catch (err) {
      if (err.status === 404) {
        // Already gone on the server - sync the UI with reality.
        setTasks((list) => list.filter((t) => t._id !== task._id));
        setDeleting(null);
        toast.info('That task no longer exists.');
        return true;
      }
      if (err.status !== 401) toast.error(`Could not delete the task. ${err.message}`);
      return false;
    }
  };

  return (
    <>
      <Navbar />
      <main className="container">
        <div className="page-head">
          <div>
            <h1>My tasks</h1>
            <p className="subtitle">Stay on top of what matters.</p>
          </div>
          <button type="button" className="btn btn-primary" onClick={openCreate}>+ Add task</button>
        </div>

        <section className="stats" aria-label="Task summary">
          <div className="stat"><span className="stat-num">{stats.total}</span><span>Total</span></div>
          <div className="stat stat-pending"><span className="stat-num">{stats.pending}</span><span>Pending</span></div>
          <div className="stat stat-done"><span className="stat-num">{stats.completed}</span><span>Completed</span></div>
          <div className="stat stat-over"><span className="stat-num">{stats.overdue}</span><span>Overdue</span></div>
        </section>

        <div className="filters" role="group" aria-label="Filter tasks">
          {FILTERS.map(([key, label]) => (
            <button key={key} type="button" className={`chip ${filter === key ? 'active' : ''}`} aria-pressed={filter === key} onClick={() => setFilter(key)}>{label}</button>
          ))}
        </div>

        {loading ? (
          <TaskSkeleton />
        ) : loadError ? (
          <div className="state-box" role="alert">
            <h2>We couldn’t load your tasks</h2>
            <p>{loadError}</p>
            <button type="button" className="btn btn-primary" onClick={load}>Try again</button>
          </div>
        ) : visible.length === 0 ? (
          <div className="state-box">
            <h2>{tasks.length === 0 ? 'No tasks yet' : `No ${filter} tasks`}</h2>
            <p>{tasks.length === 0 ? 'Create your first task to get started.' : 'Try a different filter.'}</p>
            {tasks.length === 0 && <button type="button" className="btn btn-primary" onClick={openCreate}>+ Add task</button>}
          </div>
        ) : (
          <div className="task-grid">
            {visible.map((t) => (
              <TaskCard key={t._id} task={t} busy={busyIds.has(t._id)} onToggle={toggleTask} onEdit={openEdit} onDelete={setDeleting} />
            ))}
          </div>
        )}
      </main>

      {showForm && <TaskForm task={formTask} onSubmit={saveTask} onClose={closeForm} />}
      {deleting && <ConfirmDialog task={deleting} onConfirm={deleteTask} onClose={() => setDeleting(null)} />}
    </>
  );
}
