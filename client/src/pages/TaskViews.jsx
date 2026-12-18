import { Link, useOutletContext } from 'react-router-dom';
import { Search, SlidersHorizontal, ListFilter, RotateCcw } from 'lucide-react';
import { isBefore } from 'date-fns';
import TaskList from '../components/TaskList';

function filterByStatus(tasks, status) {
  const now = new Date();
  if (status === 'pending') return tasks.filter((t) => !t.completed);
  if (status === 'completed') return tasks.filter((t) => t.completed);
  if (status === 'overdue') return tasks.filter((t) => !t.completed && t.dueAt && isBefore(new Date(t.dueAt), now));
  if (status === 'upcoming') return tasks.filter((t) => !t.completed && t.dueAt && !isBefore(new Date(t.dueAt), now));
  return tasks;
}

export function Overview() {
  const c = useOutletContext();
  const visibleTasks = filterByStatus(c.tasks, c.statusFilter);
  const hasFilters = c.query.trim() || c.priorityFilter !== 'All' || c.statusFilter !== 'all' || c.sortBy !== 'due';

  const statusTabs = [
    ['all', 'All'],
    ['pending', 'Pending'],
    ['completed', 'Completed'],
    ['overdue', 'Overdue'],
    ['upcoming', 'Upcoming']
  ];

  return (
    <>
      <div className="stats-grid">
        <button
          type="button"
          className={`stat-card stat-btn ${c.statusFilter === 'all' ? 'stat-active' : ''}`}
          onClick={() => c.setStatusFilter('all')}
        >
          <div className="stat-icon blue">✳</div>
          <div className="stat-label">Total tasks</div>
          <div className="stat-value">{c.allTasks.length}</div>
          <div className="stat-note">Across your workspace</div>
        </button>
        <Link to="/app/pending" className="stat-card stat-link">
          <div className="stat-icon amber">◷</div>
          <div className="stat-label">In progress</div>
          <div className="stat-value">{c.pending.length}</div>
          <div className="stat-note">Things to focus on</div>
        </Link>
        <Link to="/app/completed" className="stat-card stat-link">
          <div className="stat-icon green">✓</div>
          <div className="stat-label">Completed</div>
          <div className="stat-value">{c.completed.length}</div>
          <div className="stat-note">Look at you go</div>
        </Link>
        <Link to="/app/overdue" className="stat-card stat-link">
          <div className="stat-icon rose">!</div>
          <div className="stat-label">Overdue</div>
          <div className="stat-value">{c.overdue.length}</div>
          <div className="stat-note">Needs your attention</div>
        </Link>
      </div>

      <div className="overview-grid">
        <section className="panel task-panel">
          <div className="panel-heading">
            <div>
              <span className="eyebrow">YOUR WORKLOAD</span>
              <h2>All tasks <span className="count-bubble">{visibleTasks.length}</span></h2>
            </div>
            <SearchBox value={c.query} onChange={c.setQuery} />
          </div>

          <div className="toolbar-row">
            <div className="status-pills" role="group" aria-label="Filter by status">
              {statusTabs.map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  className={`status-pill ${c.statusFilter === key ? 'active' : ''}`}
                  onClick={() => c.setStatusFilter(key)}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="filter-controls">
              <label className="compact-select">
                <SlidersHorizontal size={13} />
                <select
                  aria-label="Filter by priority"
                  value={c.priorityFilter}
                  onChange={(e) => c.setPriorityFilter(e.target.value)}
                >
                  <option value="All">All priorities</option>
                  <option value="High">High priority</option>
                  <option value="Medium">Medium priority</option>
                  <option value="Low">Low priority</option>
                </select>
              </label>

              <label className="compact-select">
                <ListFilter size={13} />
                <select
                  aria-label="Sort tasks"
                  value={c.sortBy}
                  onChange={(e) => c.setSortBy(e.target.value)}
                >
                  <option value="due">Sort: Due date</option>
                  <option value="priority">Sort: Priority</option>
                  <option value="newest">Sort: Newest</option>
                </select>
              </label>

              {hasFilters && (
                <button type="button" className="reset-filter-btn" onClick={c.clearFilters}>
                  <RotateCcw size={12} /> Reset
                </button>
              )}
            </div>
          </div>

          <TaskList
            tasks={visibleTasks}
            loading={c.loading}
            toggle={c.toggle}
            remove={c.remove}
            edit={c.edit}
            empty={hasFilters ? 'No tasks match your current search or filters.' : 'Add a task to start organising your day.'}
          />
        </section>

        <aside className="panel focus-panel">
          <span className="eyebrow">A QUICK LOOK</span>
          <h2>Coming up</h2>
          <p className="muted small">Your next few things to tackle.</p>
          {c.upcoming.slice(0, 4).length ? (
            c.upcoming.slice(0, 4).map((t) => (
              <div className="upcoming-item" key={t._id}>
                <span className="upcoming-dot" />
                <div>
                  <b>{t.title}</b>
                  <small>
                    {new Date(t.dueAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })} · {t.priority}
                  </small>
                </div>
              </div>
            ))
          ) : (
            <div className="mini-empty">No upcoming deadlines in the next 7 days. Enjoy the breathing room.</div>
          )}
          <div className="focus-note">
            <span>✦</span>
            <p>Progress is progress, no matter how small.</p>
          </div>
        </aside>
      </div>
    </>
  );
}

export function TaskPage({ kind }) {
  const c = useOutletContext();
  const tasks = filterByStatus(c.tasks, kind);
  const hasFilters = c.query.trim() || c.priorityFilter !== 'All' || c.sortBy !== 'due';

  const descriptions = {
    pending: 'Tasks you still have in progress.',
    completed: 'Finished tasks you can review or reopen anytime.',
    overdue: 'Pending tasks whose due date has already passed.',
    upcoming: 'Scheduled pending tasks with an upcoming deadline.'
  };

  return (
    <section className="panel task-panel full-panel">
      <div className="panel-heading">
        <div>
          <span className="eyebrow">TASK MANAGEMENT</span>
          <h2>
            {kind[0].toUpperCase() + kind.slice(1)} tasks <span className="count-bubble">{tasks.length}</span>
          </h2>
          <p className="muted small view-sub">{descriptions[kind]}</p>
        </div>
        <SearchBox value={c.query} onChange={c.setQuery} />
      </div>

      <div className="toolbar-row">
        <span className="toolbar-count">
          <ListFilter size={14} /> Showing {tasks.length} {tasks.length === 1 ? 'task' : 'tasks'}
        </span>
        <div className="filter-controls">
          <label className="compact-select">
            <SlidersHorizontal size={13} />
            <select
              aria-label="Filter by priority"
              value={c.priorityFilter}
              onChange={(e) => c.setPriorityFilter(e.target.value)}
            >
              <option value="All">All priorities</option>
              <option value="High">High priority</option>
              <option value="Medium">Medium priority</option>
              <option value="Low">Low priority</option>
            </select>
          </label>

          <label className="compact-select">
            <ListFilter size={13} />
            <select
              aria-label="Sort tasks"
              value={c.sortBy}
              onChange={(e) => c.setSortBy(e.target.value)}
            >
              <option value="due">Sort: Due date</option>
              <option value="priority">Sort: Priority</option>
              <option value="newest">Sort: Newest</option>
            </select>
          </label>

          {hasFilters && (
            <button type="button" className="reset-filter-btn" onClick={c.clearFilters}>
              <RotateCcw size={12} /> Reset
            </button>
          )}
        </div>
      </div>

      <TaskList
        tasks={tasks}
        loading={c.loading}
        toggle={c.toggle}
        remove={c.remove}
        edit={c.edit}
        empty={hasFilters ? `No ${kind} tasks match your filters.` : `No ${kind} tasks found.`}
      />
    </section>
  );
}

function SearchBox({ value, onChange }) {
  return (
    <div className="search-box">
      <Search size={16} />
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Search title or description..."
        aria-label="Search tasks"
      />
    </div>
  );
}
