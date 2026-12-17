import { useCallback, useEffect, useState } from 'react';
import {
  Award,
  BarChart3,
  Briefcase,
  CalendarClock,
  Download,
  KanbanSquare,
  Layers,
  LogOut,
  Plus,
  Search,
  Table2,
  TrendingUp,
} from 'lucide-react';
import { applicationsApi } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { PRIORITIES, STAGES, WORK_MODES } from '../constants/pipeline.js';
import { StatCard } from '../components/StatCard.jsx';
import { KanbanBoard } from '../components/KanbanBoard.jsx';
import { ApplicationTable } from '../components/ApplicationTable.jsx';
import { AnalyticsView } from '../components/AnalyticsView.jsx';
import { ApplicationModal } from '../components/ApplicationModal.jsx';
import { ApplicationDrawer } from '../components/ApplicationDrawer.jsx';
import { ToastList } from '../components/Toast.jsx';

export function DashboardPage() {
  const { user, logout, updateProfile } = useAuth();

  const [view, setView] = useState('board');
  const [applications, setApplications] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [filters, setFilters] = useState({
    search: '',
    status: 'all',
    priority: 'all',
    workMode: 'all',
    followUp: 'all',
    sort: 'updatedAt',
    order: 'desc',
  });

  const [modalOpen, setModalOpen] = useState(false);
  const [editingApp, setEditingApp] = useState(null);
  const [selectedApp, setSelectedApp] = useState(null);
  const [toasts, setToasts] = useState([]);

  const pushToast = useCallback((message, type = 'success') => {
    const id = `${Date.now()}-${Math.random()}`;
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3200);
  }, []);

  const fetchWorkspace = useCallback(
    async ({ silent = false } = {}) => {
      try {
        if (!silent) setLoading(true);
        setError('');
        const [listData, analyticsData] = await Promise.all([
          applicationsApi.list({ ...filters, limit: 100 }),
          applicationsApi.analytics(),
        ]);
        setApplications(listData.items || []);
        setAnalytics(analyticsData);
        setSelectedApp((prev) => {
          if (!prev) return null;
          return (listData.items || []).find((a) => a.id === prev.id) || prev;
        });
      } catch (err) {
        setError(err.message || 'Failed to load workspace data.');
      } finally {
        setLoading(false);
      }
    },
    [filters]
  );

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchWorkspace();
    }, 150);
    return () => clearTimeout(timer);
  }, [fetchWorkspace]);

  async function handleSaveApplication(payload) {
    if (editingApp) {
      const { application } = await applicationsApi.update(editingApp.id, payload);
      setSelectedApp((prev) => (prev?.id === application.id ? application : prev));
      pushToast(`Updated ${application.company}`);
    } else {
      const { application } = await applicationsApi.create(payload);
      pushToast(`Added ${application.company} to pipeline`);
    }
    setEditingApp(null);
    await fetchWorkspace({ silent: true });
  }

  async function handleMoveStage(id, nextStatus) {
    // Optimistic UI update
    const previous = applications;
    setApplications((prev) =>
      prev.map((app) => (app.id === id ? { ...app, status: nextStatus } : app))
    );
    try {
      const { application } = await applicationsApi.updateStatus(id, nextStatus);
      setSelectedApp((prev) => (prev?.id === id ? application : prev));
      pushToast(`Moved ${application.company} to ${nextStatus}`);
      await fetchWorkspace({ silent: true });
    } catch (err) {
      setApplications(previous);
      pushToast(err.message || 'Could not update stage.', 'error');
    }
  }

  async function handleDelete(app) {
    const confirmed = window.confirm(
      `Delete your application for ${app.role} at ${app.company}? This cannot be undone.`
    );
    if (!confirmed) return;
    try {
      await applicationsApi.remove(app.id);
      if (selectedApp?.id === app.id) setSelectedApp(null);
      pushToast(`Deleted ${app.company}`);
      await fetchWorkspace({ silent: true });
    } catch (err) {
      pushToast(err.message || 'Failed to delete application.', 'error');
    }
  }

  async function handleAddInterview(appId, body) {
    const { application } = await applicationsApi.addInterview(appId, body);
    setSelectedApp(application);
    pushToast('Interview round added');
    await fetchWorkspace({ silent: true });
  }

  async function handleUpdateInterview(appId, roundId, body) {
    try {
      const { application } = await applicationsApi.updateInterview(appId, roundId, body);
      setSelectedApp(application);
      pushToast('Interview outcome updated');
      await fetchWorkspace({ silent: true });
    } catch (err) {
      pushToast(err.message || 'Could not update interview round.', 'error');
    }
  }

  async function handleDeleteInterview(appId, roundId) {
    try {
      const { application } = await applicationsApi.deleteInterview(appId, roundId);
      setSelectedApp(application);
      pushToast('Interview round removed');
      await fetchWorkspace({ silent: true });
    } catch (err) {
      pushToast(err.message || 'Could not remove interview round.', 'error');
    }
  }

  async function handleOpenById(id) {
    const found = applications.find((a) => a.id === id);
    if (found) {
      setSelectedApp(found);
      return;
    }
    try {
      const { application } = await applicationsApi.getById(id);
      setSelectedApp(application);
    } catch (err) {
      pushToast(err.message || 'Could not open application.', 'error');
    }
  }

  async function handleExportCsv() {
    try {
      const blob = await applicationsApi.exportCsv(filters);
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'trackline-applications.csv';
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      pushToast('Exported applications CSV');
    } catch (err) {
      pushToast(err.message || 'CSV export failed.', 'error');
    }
  }

  const summary = analytics?.summary;
  const initials = (user?.name || 'U')
    .split(' ')
    .map((p) => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="topbar-inner">
          <div className="topbar-left">
            <div className="brand-mark">
              <span className="brand-icon">
                <Layers size={18} />
              </span>
              <span>Trackline</span>
            </div>
            <span className="topbar-subtitle">
              {user?.targetRole || 'Job Application Pipeline'}
            </span>
          </div>

          <div className="topbar-right">
            <button type="button" className="btn btn-secondary btn-sm" onClick={handleExportCsv}>
              <Download size={15} /> Export CSV
            </button>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => {
                setEditingApp(null);
                setModalOpen(true);
              }}
            >
              <Plus size={15} /> Add Application
            </button>

            <div className="user-pill" title={user?.email}>
              <span className="user-avatar">{initials}</span>
              <span>{user?.name}</span>
            </div>

            <button
              type="button"
              className="btn btn-ghost btn-icon"
              onClick={logout}
              title="Sign out"
              aria-label="Sign out"
            >
              <LogOut size={16} />
            </button>
          </div>
        </div>
      </header>

      <main className="main-container">
        {/* KPI Overview */}
        <section className="kpi-grid" aria-label="Pipeline metrics">
          <StatCard
            label="Active Pipeline"
            value={summary ? summary.active : '—'}
            sub={summary ? `${summary.total} total tracked roles` : 'Loading...'}
            icon={Briefcase}
            tone="blue"
          />
          <StatCard
            label="Response Rate"
            value={summary ? `${summary.responseRate}%` : '—'}
            sub={summary ? `${summary.interviews} active interviews` : 'Loading...'}
            icon={TrendingUp}
            tone="violet"
          />
          <StatCard
            label="Offers Received"
            value={summary ? summary.offers : '—'}
            sub={summary ? `${summary.offerRate}% offer conversion` : 'Loading...'}
            icon={Award}
            tone="emerald"
          />
          <StatCard
            label="Follow-Ups Due"
            value={
              summary
                ? summary.overdueFollowUpsCount + summary.upcomingFollowUpsCount
                : '—'
            }
            sub={
              summary
                ? `${summary.overdueFollowUpsCount} overdue · ${summary.upcomingFollowUpsCount} this week`
                : 'Loading...'
            }
            icon={CalendarClock}
            tone={summary?.overdueFollowUpsCount > 0 ? 'rose' : 'amber'}
          />
        </section>

        {/* View Switcher & Filters */}
        <section className="workspace-toolbar" aria-label="Workspace controls">
          <div className="view-switcher" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={view === 'board'}
              className={`view-tab ${view === 'board' ? 'active' : ''}`}
              onClick={() => setView('board')}
            >
              <KanbanSquare size={15} /> Pipeline Board
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={view === 'table'}
              className={`view-tab ${view === 'table' ? 'active' : ''}`}
              onClick={() => setView('table')}
            >
              <Table2 size={15} /> Table
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={view === 'analytics'}
              className={`view-tab ${view === 'analytics' ? 'active' : ''}`}
              onClick={() => setView('analytics')}
            >
              <BarChart3 size={15} /> Analytics
            </button>
          </div>

          {view !== 'analytics' && (
            <div className="filter-controls">
              <div className="search-box">
                <Search size={15} />
                <input
                  className="input"
                  placeholder="Search company, role, location, tag..."
                  value={filters.search}
                  onChange={(e) => setFilters((p) => ({ ...p, search: e.target.value }))}
                />
              </div>

              <select
                aria-label="Filter by stage"
                className="select filter-select"
                value={filters.status}
                onChange={(e) => setFilters((p) => ({ ...p, status: e.target.value }))}
              >
                <option value="all">All Stages</option>
                {STAGES.map((s) => (
                  <option key={s.key} value={s.key}>
                    {s.label}
                  </option>
                ))}
              </select>

              <select
                aria-label="Filter by priority"
                className="select filter-select"
                value={filters.priority}
                onChange={(e) => setFilters((p) => ({ ...p, priority: e.target.value }))}
              >
                <option value="all">All Priorities</option>
                {PRIORITIES.map((p) => (
                  <option key={p.key} value={p.key}>
                    {p.label}
                  </option>
                ))}
              </select>

              <select
                aria-label="Filter by work mode"
                className="select filter-select"
                value={filters.workMode}
                onChange={(e) => setFilters((p) => ({ ...p, workMode: e.target.value }))}
              >
                <option value="all">All Work Modes</option>
                {WORK_MODES.map((w) => (
                  <option key={w.key} value={w.key}>
                    {w.label}
                  </option>
                ))}
              </select>

              <select
                aria-label="Filter by follow-up"
                className="select filter-select"
                value={filters.followUp}
                onChange={(e) => setFilters((p) => ({ ...p, followUp: e.target.value }))}
              >
                <option value="all">Any Follow-Up</option>
                <option value="overdue">Overdue Only</option>
                <option value="upcoming">Upcoming (7d)</option>
              </select>
            </div>
          )}
        </section>

        {error && <div className="form-error">{error}</div>}

        {/* Active View */}
        {loading ? (
          <div className="empty-state">
            <div className="spinner" />
            <p>Loading your pipeline...</p>
          </div>
        ) : view === 'analytics' ? (
          <AnalyticsView
            analytics={analytics}
            onOpenApplication={handleOpenById}
            onUpdateGoal={async (weeklyGoal) => {
              try {
                await updateProfile({ weeklyGoal });
                pushToast(`Weekly goal updated to ${weeklyGoal}`);
                await fetchWorkspace({ silent: true });
              } catch (err) {
                pushToast(err.message || 'Could not update weekly goal.', 'error');
              }
            }}
          />
        ) : applications.length === 0 ? (
          <div className="empty-state">
            <h3>No matching applications</h3>
            <p>
              Try clearing your filters or add a new opportunity to start tracking your pipeline.
            </p>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => {
                setEditingApp(null);
                setModalOpen(true);
              }}
            >
              <Plus size={15} /> Add First Application
            </button>
          </div>
        ) : view === 'board' ? (
          <KanbanBoard
            applications={applications}
            onSelect={(app) => setSelectedApp(app)}
            onMoveStage={handleMoveStage}
          />
        ) : (
          <ApplicationTable
            applications={applications}
            onSelect={(app) => setSelectedApp(app)}
            onEdit={(app) => {
              setEditingApp(app);
              setModalOpen(true);
            }}
            onDelete={handleDelete}
            onMoveStage={handleMoveStage}
          />
        )}
      </main>

      <ApplicationModal
        open={modalOpen}
        initialData={editingApp}
        onClose={() => {
          setModalOpen(false);
          setEditingApp(null);
        }}
        onSubmit={handleSaveApplication}
      />

      <ApplicationDrawer
        application={selectedApp}
        onClose={() => setSelectedApp(null)}
        onEdit={(app) => {
          setEditingApp(app);
          setModalOpen(true);
        }}
        onDelete={handleDelete}
        onMoveStage={handleMoveStage}
        onAddInterview={handleAddInterview}
        onUpdateInterview={handleUpdateInterview}
        onDeleteInterview={handleDeleteInterview}
      />

      <ToastList toasts={toasts} />
    </div>
  );
}
