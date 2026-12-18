import { useEffect, useState } from 'react';
import { X, CalendarDays } from 'lucide-react';
import { messageFromError } from '../services/api';

function toLocalInputValue(value) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}

export default function TaskModal({ task, onClose, onSave }) {
  const [form, setForm] = useState({ title: '', description: '', priority: 'Medium', dueAt: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setError('');
    if (task) {
      setForm({
        title: task.title || '',
        description: task.description || '',
        priority: task.priority || 'Medium',
        dueAt: toLocalInputValue(task.dueAt)
      });
    } else {
      setForm({ title: '', description: '', priority: 'Medium', dueAt: '' });
    }
  }, [task]);

  const change = (e) => setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    const trimmedTitle = form.title.trim();
    if (!trimmedTitle || trimmedTitle.length > 120) {
      setError('Task title is required and must be at most 120 characters.');
      return;
    }
    if (form.description.length > 2000) {
      setError('Description must be at most 2000 characters.');
      return;
    }
    if (form.dueAt && Number.isNaN(new Date(form.dueAt).getTime())) {
      setError('Please enter a valid due date and time.');
      return;
    }

    setError('');
    setBusy(true);
    try {
      await onSave({
        title: trimmedTitle,
        description: form.description.trim(),
        priority: form.priority,
        dueAt: form.dueAt ? new Date(form.dueAt).toISOString() : null
      });
      onClose();
    } catch (err) {
      setError(messageFromError(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <form className="modal" onSubmit={submit} noValidate>
        <div className="modal-head">
          <div>
            <span className="eyebrow">TASK DETAILS</span>
            <h2>{task ? 'Edit task' : 'Create a task'}</h2>
          </div>
          <button type="button" className="icon-btn" aria-label="Close modal" onClick={onClose}>
            <X size={19} />
          </button>
        </div>

        {error && <div className="alert modal-alert" role="alert">{error}</div>}

        <label>
          Task title
          <input
            autoFocus
            maxLength={120}
            name="title"
            placeholder="What needs to get done?"
            value={form.title}
            onChange={change}
          />
        </label>

        <label>
          Description <span className="muted">(optional)</span>
          <textarea
            maxLength={2000}
            rows={3}
            name="description"
            placeholder="Add a few details..."
            value={form.description}
            onChange={change}
          />
        </label>

        <div className="form-grid">
          <label>
            Priority
            <select name="priority" value={form.priority} onChange={change}>
              <option value="Low">Low</option>
              <option value="Medium">Medium</option>
              <option value="High">High</option>
            </select>
          </label>

          <label>
            <span className="label-row">
              <span>Due date & time</span>
              {form.dueAt && (
                <button
                  type="button"
                  className="text-link-btn"
                  onClick={() => setForm((prev) => ({ ...prev, dueAt: '' }))}
                >
                  Clear
                </button>
              )}
            </span>
            <div className="input-icon">
              <CalendarDays size={16} />
              <input type="datetime-local" name="dueAt" value={form.dueAt} onChange={change} />
            </div>
          </label>
        </div>

        <div className="modal-actions">
          <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
          <button disabled={busy} className="btn btn-primary">
            {busy ? 'Saving...' : task ? 'Save changes' : 'Create task'}
          </button>
        </div>
      </form>
    </div>
  );
}
