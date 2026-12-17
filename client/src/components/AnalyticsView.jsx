import { useState } from 'react';
import { CalendarClock, Check, Pencil, Target, TrendingUp } from 'lucide-react';
import { STAGES, formatShortDate } from '../constants/pipeline.js';

export function AnalyticsView({ analytics, onOpenApplication, onUpdateGoal }) {
  const [editingGoal, setEditingGoal] = useState(false);
  const [goalDraft, setGoalDraft] = useState('');
  const [savingGoal, setSavingGoal] = useState(false);

  if (!analytics) {
    return (
      <div className="empty-state">
        <h3>Loading analytics...</h3>
      </div>
    );
  }

  const { summary, byStatus, byWorkMode, byPriority, weeklyTrend, followUpRadar } = analytics;
  const maxStageCount = Math.max(1, ...Object.values(byStatus || {}));
  const maxWeekly = Math.max(1, ...(weeklyTrend || []).map((w) => w.count));
  const goalPct = Math.min(
    100,
    Math.round(((summary.appliedThisWeek || 0) / Math.max(1, summary.weeklyGoal || 5)) * 100)
  );

  async function handleSaveGoal(e) {
    e.preventDefault();
    const parsed = Number(goalDraft);
    if (!Number.isInteger(parsed) || parsed < 1 || parsed > 50) return;
    try {
      setSavingGoal(true);
      await onUpdateGoal(parsed);
      setEditingGoal(false);
    } finally {
      setSavingGoal(false);
    }
  }

  return (
    <div className="analytics-grid">
      {/* Left column: Funnel + Stage Breakdown + Weekly Activity */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div className="panel">
          <div className="panel-header">
            <div>
              <h3 className="panel-title">Pipeline Conversion Funnel</h3>
              <p className="panel-sub">
                Calculated live via MongoDB aggregation across {summary.submitted} submitted roles
              </p>
            </div>
            <TrendingUp size={18} color="var(--primary)" />
          </div>

          <div className="bar-list">
            <div className="bar-row">
              <div className="bar-row-label">
                <span>Response Rate (Screening + Interview + Offer)</span>
                <strong>{summary.responseRate}%</strong>
              </div>
              <div className="bar-track">
                <div className="bar-fill" style={{ width: `${summary.responseRate}%` }} />
              </div>
            </div>

            <div className="bar-row">
              <div className="bar-row-label">
                <span>Interview Conversion Rate</span>
                <strong>{summary.interviewRate}%</strong>
              </div>
              <div className="bar-track">
                <div className="bar-fill violet" style={{ width: `${summary.interviewRate}%` }} />
              </div>
            </div>

            <div className="bar-row">
              <div className="bar-row-label">
                <span>Offer Conversion Rate</span>
                <strong>{summary.offerRate}%</strong>
              </div>
              <div className="bar-track">
                <div className="bar-fill emerald" style={{ width: `${summary.offerRate}%` }} />
              </div>
            </div>
          </div>
        </div>

        <div className="panel">
          <div className="panel-header">
            <div>
              <h3 className="panel-title">Applications by Stage</h3>
              <p className="panel-sub">Distribution across every pipeline step</p>
            </div>
          </div>

          <div className="bar-list">
            {STAGES.map((stage) => {
              const count = byStatus?.[stage.key] || 0;
              const pct = Math.round((count / maxStageCount) * 100);
              return (
                <div key={stage.key} className="bar-row">
                  <div className="bar-row-label">
                    <span>{stage.label}</span>
                    <strong>{count}</strong>
                  </div>
                  <div className="bar-track">
                    <div
                      className={`bar-fill ${stage.tone}`}
                      style={{ width: `${count > 0 ? Math.max(pct, 4) : 0}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="panel">
          <div className="panel-header">
            <div>
              <h3 className="panel-title">Recent Weekly Velocity</h3>
              <p className="panel-sub">Applications submitted per ISO week</p>
            </div>
          </div>

          {weeklyTrend?.length ? (
            <div className="weekly-chart">
              {weeklyTrend.map((item) => {
                const heightPct = Math.max(12, Math.round((item.count / maxWeekly) * 100));
                return (
                  <div key={item.label} className="weekly-col">
                    <span className="weekly-val">{item.count}</span>
                    <div className="weekly-bar" style={{ height: `${heightPct}%` }} />
                    <span className="weekly-lbl">{item.label}</span>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="kanban-empty">No recent weekly application activity yet.</div>
          )}
        </div>
      </div>

      {/* Right column: Weekly Goal + Follow-Up Radar + Work Mode/Priority */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div className="panel">
          <div className="panel-header">
            <div>
              <h3 className="panel-title">Weekly Application Goal</h3>
              <p className="panel-sub">
                {summary.appliedThisWeek} of {summary.weeklyGoal} applications submitted in the last 7 days
              </p>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              {!editingGoal && onUpdateGoal && (
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => {
                    setGoalDraft(String(summary.weeklyGoal || 5));
                    setEditingGoal(true);
                  }}
                >
                  <Pencil size={13} /> Edit
                </button>
              )}
              <Target size={18} color="#059669" />
            </div>
          </div>

          {editingGoal && (
            <form
              onSubmit={handleSaveGoal}
              style={{ display: 'flex', alignItems: 'center', gap: 8 }}
            >
              <input
                type="number"
                min={1}
                max={50}
                className="input"
                style={{ width: 90, height: 34 }}
                value={goalDraft}
                onChange={(e) => setGoalDraft(e.target.value)}
                aria-label="Weekly application goal"
                required
              />
              <button type="submit" className="btn btn-primary btn-sm" disabled={savingGoal}>
                <Check size={14} /> Save
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => setEditingGoal(false)}
              >
                Cancel
              </button>
            </form>
          )}

          <div className="bar-track" style={{ height: 12 }}>
            <div className="bar-fill emerald" style={{ width: `${goalPct}%` }} />
          </div>
          <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
            {goalPct >= 100
              ? 'Weekly target achieved! Great momentum.'
              : `${Math.max(0, summary.weeklyGoal - summary.appliedThisWeek)} more to hit your weekly target.`}
          </div>
        </div>

        <div className="panel">
          <div className="panel-header">
            <div>
              <h3 className="panel-title">Follow-Up Radar</h3>
              <p className="panel-sub">Overdue and upcoming reminders (next 7 days)</p>
            </div>
            <CalendarClock size={18} color="#be123c" />
          </div>

          {followUpRadar?.length ? (
            <div className="radar-list">
              {followUpRadar.map((item) => (
                <button
                  type="button"
                  key={item.id}
                  className="radar-item"
                  onClick={() => onOpenApplication(item.id)}
                >
                  <div>
                    <div style={{ fontWeight: 600, fontSize: '0.88rem' }}>{item.company}</div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                      {item.role}
                    </div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <span className={`badge ${item.isOverdue ? 'tone-rose' : 'tone-blue'}`}>
                      {item.isOverdue ? 'Overdue' : 'Upcoming'}
                    </span>
                    <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', marginTop: 3 }}>
                      {formatShortDate(item.followUpDate)}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          ) : (
            <div className="kanban-empty">All caught up — no urgent follow-ups in the next 7 days.</div>
          )}
        </div>

        <div className="panel">
          <h3 className="panel-title">Mix by Work Mode & Priority</h3>
          <div className="form-grid-2">
            <div>
              <div className="detail-item-label" style={{ marginBottom: 8 }}>
                Work Mode
              </div>
              <div className="bar-list">
                {Object.entries(byWorkMode || {}).map(([mode, count]) => (
                  <div key={mode} className="bar-row-label" style={{ textTransform: 'capitalize' }}>
                    <span>{mode}</span>
                    <strong>{count}</strong>
                  </div>
                ))}
              </div>
            </div>
            <div>
              <div className="detail-item-label" style={{ marginBottom: 8 }}>
                Priority
              </div>
              <div className="bar-list">
                {Object.entries(byPriority || {}).map(([priority, count]) => (
                  <div key={priority} className="bar-row-label" style={{ textTransform: 'capitalize' }}>
                    <span>{priority}</span>
                    <strong>{count}</strong>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
