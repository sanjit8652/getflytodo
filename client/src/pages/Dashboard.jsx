import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  CheckCircle2,
  LayoutDashboard,
  ListTodo,
  Clock3,
  CalendarDays,
  UserRound,
  LogOut,
  Plus,
  Menu,
  X,
  CircleHelp,
  ChevronDown,
  Trash2
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import api, { messageFromError } from '../services/api';
import TaskModal from '../components/TaskModal';
import { isAfter, isBefore, endOfDay, format } from 'date-fns';

const PRIORITY_RANK = { High: 0, Medium: 1, Low: 2 };

export function useTasks() {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const refresh = useCallback(async (params = {}) => {
    setLoading(true);
    try {
      const { data } = await api.get('/tasks', { params });
      setTasks(data.tasks);
      setError('');
    } catch (e) {
      setError(messageFromError(e));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return { tasks, setTasks, loading, error, refresh };
}

export default function Dashboard() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const { tasks, loading, error, refresh } = useTasks();

  const [modal, setModal] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [query, setQuery] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('all');
  const [sortBy, setSortBy] = useState('due');
  const [mobileNav, setMobileNav] = useState(false);
  const [toast, setToast] = useState('');
  const toastTimer = useRef(null);

  useEffect(() => () => clearTimeout(toastTimer.current), []);

  const now = new Date();
  const pending = tasks.filter((t) => !t.completed);
  const completed = tasks.filter((t) => t.completed);
  const overdue = pending.filter((t) => t.dueAt && isBefore(new Date(t.dueAt), now));
  const upcoming = pending.filter(
    (t) =>
      t.dueAt &&
      !isBefore(new Date(t.dueAt), now) &&
      isBefore(new Date(t.dueAt), endOfDay(new Date(now.getTime() + 7 * 86400000)))
  );

  const title = location.pathname.includes('profile')
    ? 'Your profile'
    : location.pathname.includes('overdue')
      ? 'Overdue tasks'
      : location.pathname.includes('upcoming')
        ? 'Upcoming tasks'
        : location.pathname.includes('completed')
          ? 'Completed tasks'
          : location.pathname.includes('pending')
            ? 'Pending tasks'
            : 'Your overview';

  const filtered = useMemo(() => {
    const search = query.trim().toLowerCase();
    const list = tasks.filter((t) => {
      if (priorityFilter !== 'All' && t.priority !== priorityFilter) return false;
      if (!search) return true;
      return `${t.title} ${t.description || ''}`.toLowerCase().includes(search);
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'priority') {
        const diff = (PRIORITY_RANK[a.priority] ?? 1) - (PRIORITY_RANK[b.priority] ?? 1);
        if (diff !== 0) return diff;
      }
      if (sortBy === 'newest') {
        return new Date(b.createdAt) - new Date(a.createdAt);
      }
      if (a.completed !== b.completed) return a.completed ? 1 : -1;
      if (a.dueAt && b.dueAt) return new Date(a.dueAt) - new Date(b.dueAt);
      if (a.dueAt && !b.dueAt) return -1;
      if (!a.dueAt && b.dueAt) return 1;
      return new Date(b.createdAt) - new Date(a.createdAt);
    });
  }, [tasks, query, priorityFilter, sortBy]);

  const showToast = (msg) => {
    setToast(msg);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(''), 2600);
  };

  const saveTask = async (data) => {
    try {
      if (modal?.task) await api.patch(`/tasks/${modal.task._id}`, data);
      else await api.post('/tasks', data);
      await refresh();
      showToast(modal?.task ? 'Task updated' : 'Task created');
    } catch (e) {
      showToast(messageFromError(e));
      throw e;
    }
  };

  const toggle = async (task) => {
    try {
      await api.patch(`/tasks/${task._id}/toggle`);
      await refresh();
      showToast(task.completed ? 'Task reopened' : 'Nice work — task completed');
    } catch (e) {
      showToast(messageFromError(e));
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/tasks/${deleteTarget._id}`);
      setDeleteTarget(null);
      await refresh();
      showToast('Task deleted');
    } catch (e) {
      showToast(messageFromError(e));
    } finally {
      setDeleting(false);
    }
  };

  const clearFilters = () => {
    setQuery('');
    setPriorityFilter('All');
    setStatusFilter('all');
    setSortBy('due');
  };

  const links = [
    ['Overview', '/app', LayoutDashboard, null],
    ['Pending', '/app/pending', ListTodo, pending.length],
    ['Completed', '/app/completed', CheckCircle2, null],
    ['Overdue', '/app/overdue', Clock3, overdue.length > 0 ? overdue.length : null],
    ['Upcoming', '/app/upcoming', CalendarDays, null],
    ['Profile', '/app/profile', UserRound, null]
  ];

  return (
    <div className="app-shell">
      <aside className={`sidebar ${mobileNav ? 'sidebar-open' : ''}`}>
        <div className="side-brand">
          <Link to="/app" className="brand">
            <span className="brand-mark"><CheckCircle2 size={21} /></span>
            daymark<span className="brand-dot">.</span>
          </Link>
          <button className="icon-btn mobile-close" aria-label="Close navigation" onClick={() => setMobileNav(false)}>
            <X size={18} />
          </button>
        </div>

        <div className="workspace-label">WORKSPACE</div>
        <nav className="side-nav">
          {links.map(([label, path, Icon, badge]) => (
            <NavLink
              key={path}
              to={path}
              end={path === '/app'}
              onClick={() => setMobileNav(false)}
              className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
            >
              <Icon size={18} />
              <span>{label}</span>
              {badge !== null && (
                <small className={label === 'Overdue' ? 'badge-overdue' : ''}>{badge}</small>
              )}
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="help-card">
            <div className="help-icon"><CircleHelp size={17} /></div>
            <strong>Make today count.</strong>
            <p>One small step at a time. You've got this.</p>
          </div>
          <button className="profile-mini" onClick={() => { navigate('/app/profile'); setMobileNav(false); }}>
            <span className="avatar">{user?.name?.charAt(0)?.toUpperCase() || 'U'}</span>
            <span className="profile-mini-text">
              <b>{user?.name}</b>
              <small>Personal workspace</small>
            </span>
            <ChevronDown size={15} />
          </button>
          <button className="nav-link logout-link" onClick={logout}>
            <LogOut size={17} /> Sign out
          </button>
        </div>
      </aside>

      {mobileNav && <div className="mobile-scrim" onClick={() => setMobileNav(false)} />}

      <main className="main-area">
        <header className="topbar">
          <div className="topbar-left">
            <button className="icon-btn menu-btn" aria-label="Open navigation" onClick={() => setMobileNav(true)}>
              <Menu size={20} />
            </button>
            <span className="breadcrumb">Workspace <span>/</span> {title}</span>
          </div>
          <div className="topbar-right">
            <span className="today-label">{format(now, 'EEEE, MMM d')}</span>
            <Link to="/app/profile" className="top-avatar" title="Your profile">
              {user?.name?.charAt(0)?.toUpperCase() || 'U'}
            </Link>
          </div>
        </header>

        <div className="page-content">
          <div className="page-heading">
            <div>
              <span className="eyebrow">{format(now, 'EEEE · MMMM d, yyyy').toUpperCase()}</span>
              <h1>{title}{title === 'Your overview' && <span className="heading-period">.</span>}</h1>
              <p>
                {title === 'Your overview'
                  ? `Let's make today a good one, ${user?.name?.split(' ')[0] || 'there'}.`
                  : 'Keep your plans clear and your momentum going.'}
              </p>
            </div>
            {!location.pathname.includes('profile') && (
              <button className="btn btn-primary" onClick={() => setModal({})}>
                <Plus size={17} /> New task
              </button>
            )}
          </div>

          {error && (
            <div className="alert">
              {error} <button onClick={() => refresh()}>Retry</button>
            </div>
          )}

          <Outlet
            context={{
              tasks: filtered,
              allTasks: tasks,
              loading,
              query,
              setQuery,
              priorityFilter,
              setPriorityFilter,
              statusFilter,
              setStatusFilter,
              sortBy,
              setSortBy,
              clearFilters,
              refresh,
              toggle,
              remove: (task) => setDeleteTarget(task),
              edit: (task) => setModal({ task }),
              showToast,
              pending,
              completed,
              overdue,
              upcoming
            }}
          />
        </div>

        <footer className="app-footer">Made for a more focused day <span>·</span> Daymark</footer>
      </main>

      {modal && <TaskModal task={modal.task} onClose={() => setModal(null)} onSave={saveTask} />}

      {deleteTarget && (
        <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && !deleting && setDeleteTarget(null)}>
          <div className="modal confirm-modal" role="dialog" aria-modal="true" aria-labelledby="delete-title">
            <div className="modal-head">
              <div>
                <span className="eyebrow">CONFIRM DELETE</span>
                <h2 id="delete-title">Delete this task?</h2>
              </div>
              <button type="button" className="icon-btn" aria-label="Close" disabled={deleting} onClick={() => setDeleteTarget(null)}>
                <X size={19} />
              </button>
            </div>
            <p className="confirm-copy">
              Are you sure you want to delete <strong>“{deleteTarget.title}”</strong>? This action cannot be undone.
            </p>
            <div className="modal-actions">
              <button type="button" className="btn btn-ghost" disabled={deleting} onClick={() => setDeleteTarget(null)}>
                Cancel
              </button>
              <button type="button" className="btn btn-danger" disabled={deleting} onClick={confirmDelete}>
                <Trash2 size={15} /> {deleting ? 'Deleting...' : 'Delete task'}
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}
