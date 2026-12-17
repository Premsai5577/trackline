import { useState } from 'react';
import {
  Calendar,
  ExternalLink,
  Pencil,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import {
  INTERVIEW_FORMATS,
  INTERVIEW_OUTCOMES,
  STAGES,
  formatSalaryRange,
  formatShortDate,
  getFollowUpStatus,
} from '../constants/pipeline.js';

const EMPTY_ROUND = {
  title: '',
  scheduledAt: '',
  interviewer: '',
  format: 'video',
  outcome: 'scheduled',
  notes: '',
};

export function ApplicationDrawer({
  application,
  onClose,
  onEdit,
  onDelete,
  onMoveStage,
  onAddInterview,
  onUpdateInterview,
  onDeleteInterview,
}) {
  const [showRoundForm, setShowRoundForm] = useState(false);
  const [roundForm, setRoundForm] = useState(EMPTY_ROUND);
  const [savingRound, setSavingRound] = useState(false);
  const [roundError, setRoundError] = useState('');

  if (!application) return null;

  const followUp = getFollowUpStatus(application.followUpDate, application.status);

  async function handleAddRound(e) {
    e.preventDefault();
    if (!roundForm.title.trim()) {
      setRoundError('Round title is required.');
      return;
    }
    try {
      setSavingRound(true);
      setRoundError('');
      await onAddInterview(application.id, {
        ...roundForm,
        title: roundForm.title.trim(),
        interviewer: roundForm.interviewer.trim(),
        notes: roundForm.notes.trim(),
        scheduledAt: roundForm.scheduledAt || null,
      });
      setRoundForm(EMPTY_ROUND);
      setShowRoundForm(false);
    } catch (err) {
      setRoundError(err.message || 'Could not add interview round.');
    } finally {
      setSavingRound(false);
    }
  }

  return (
    <div className="drawer-backdrop" onClick={onClose}>
      <aside className="drawer" onClick={(e) => e.stopPropagation()} aria-label="Application details">
        <div className="modal-header">
          <div>
            <h2 style={{ margin: 0 }}>{application.company}</h2>
            <div style={{ fontSize: '0.86rem', color: 'var(--text-secondary)', marginTop: 2 }}>
              {application.role}
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => onEdit(application)}
            >
              <Pencil size={14} /> Edit
            </button>
            <button
              type="button"
              className="btn btn-danger btn-sm"
              onClick={() => onDelete(application)}
            >
              <Trash2 size={14} />
            </button>
            <button
              type="button"
              className="btn btn-ghost btn-icon"
              onClick={onClose}
              aria-label="Close drawer"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        <div className="drawer-body">
          {/* Quick Stage & External Link */}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <label htmlFor="drawer-stage" style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
                Pipeline Stage:
              </label>
              <select
                id="drawer-stage"
                className="select"
                style={{ width: 'auto', height: 34, padding: '2px 10px' }}
                value={application.status}
                onChange={(e) => onMoveStage(application.id, e.target.value)}
              >
                {STAGES.map((s) => (
                  <option key={s.key} value={s.key}>
                    {s.label}
                  </option>
                ))}
              </select>
            </div>
            {application.jobUrl && (
              <a
                href={application.jobUrl}
                target="_blank"
                rel="noreferrer"
                className="btn btn-secondary btn-sm"
              >
                Job Posting <ExternalLink size={13} />
              </a>
            )}
          </div>

          {/* Metadata Summary */}
          <div className="detail-grid">
            <div>
              <div className="detail-item-label">Compensation</div>
              <div className="detail-item-value">
                {formatSalaryRange(application.salaryMin, application.salaryMax, application.currency)}
              </div>
            </div>
            <div>
              <div className="detail-item-label">Work Mode & Location</div>
              <div className="detail-item-value" style={{ textTransform: 'capitalize' }}>
                {application.workMode}
                {application.location ? ` · ${application.location}` : ''}
              </div>
            </div>
            <div>
              <div className="detail-item-label">Applied On</div>
              <div className="detail-item-value">{formatShortDate(application.appliedAt)}</div>
            </div>
            <div>
              <div className="detail-item-label">Follow-Up</div>
              <div className="detail-item-value">
                {followUp ? (
                  <span
                    className={`badge ${
                      followUp.type === 'overdue'
                        ? 'tone-rose'
                        : followUp.type === 'today'
                          ? 'tone-amber'
                          : 'tone-blue'
                    }`}
                  >
                    {followUp.label} ({formatShortDate(application.followUpDate)})
                  </span>
                ) : (
                  'None set'
                )}
              </div>
            </div>
            <div>
              <div className="detail-item-label">Contact</div>
              <div className="detail-item-value">
                {application.contactName || '—'}
                {application.contactEmail ? ` (${application.contactEmail})` : ''}
              </div>
            </div>
            <div>
              <div className="detail-item-label">Source & Priority</div>
              <div className="detail-item-value" style={{ textTransform: 'capitalize' }}>
                {application.source || 'Direct'} · {application.priority} priority
              </div>
            </div>
          </div>

          {application.tags?.length > 0 && (
            <div>
              <div className="detail-item-label" style={{ marginBottom: 6 }}>
                Tags
              </div>
              <div className="tag-list">
                {application.tags.map((tag) => (
                  <span key={tag} className="tag-chip">
                    {tag}
                  </span>
                ))}
              </div>
            </div>
          )}

          {application.notes && (
            <div>
              <div className="detail-item-label" style={{ marginBottom: 6 }}>
                Notes
              </div>
              <p
                style={{
                  margin: 0,
                  fontSize: '0.875rem',
                  color: 'var(--text-secondary)',
                  background: 'var(--bg)',
                  border: '1px solid var(--border)',
                  borderRadius: 10,
                  padding: '10px 12px',
                  whiteSpace: 'pre-wrap',
                }}
              >
                {application.notes}
              </p>
            </div>
          )}

          {/* Interview Rounds Section */}
          <div>
            <div className="panel-header" style={{ marginBottom: 10 }}>
              <div>
                <h3 className="panel-title">Interview Rounds ({application.interviews?.length || 0})</h3>
                <p className="panel-sub">Track schedules, interviewers, and round outcomes</p>
              </div>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => setShowRoundForm((prev) => !prev)}
              >
                <Plus size={14} /> Add Round
              </button>
            </div>

            {showRoundForm && (
              <form
                onSubmit={handleAddRound}
                className="round-card"
                style={{ background: 'var(--bg)', marginBottom: 12 }}
              >
                {roundError && <div className="form-error">{roundError}</div>}
                <div className="form-grid-2">
                  <div className="field">
                    <label htmlFor="round-title">Round Title *</label>
                    <input
                      id="round-title"
                      className="input"
                      placeholder="e.g. Technical Coding"
                      value={roundForm.title}
                      onChange={(e) => setRoundForm((p) => ({ ...p, title: e.target.value }))}
                      required
                    />
                  </div>
                  <div className="field">
                    <label htmlFor="round-date">Scheduled Date</label>
                    <input
                      id="round-date"
                      type="date"
                      className="input"
                      value={roundForm.scheduledAt}
                      onChange={(e) => setRoundForm((p) => ({ ...p, scheduledAt: e.target.value }))}
                    />
                  </div>
                </div>

                <div className="form-grid-3">
                  <div className="field">
                    <label htmlFor="round-interviewer">Interviewer</label>
                    <input
                      id="round-interviewer"
                      className="input"
                      placeholder="Name / Panel"
                      value={roundForm.interviewer}
                      onChange={(e) => setRoundForm((p) => ({ ...p, interviewer: e.target.value }))}
                    />
                  </div>
                  <div className="field">
                    <label htmlFor="round-format">Format</label>
                    <select
                      id="round-format"
                      className="select"
                      value={roundForm.format}
                      onChange={(e) => setRoundForm((p) => ({ ...p, format: e.target.value }))}
                    >
                      {INTERVIEW_FORMATS.map((f) => (
                        <option key={f.key} value={f.key}>
                          {f.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="field">
                    <label htmlFor="round-outcome">Outcome</label>
                    <select
                      id="round-outcome"
                      className="select"
                      value={roundForm.outcome}
                      onChange={(e) => setRoundForm((p) => ({ ...p, outcome: e.target.value }))}
                    >
                      {INTERVIEW_OUTCOMES.map((o) => (
                        <option key={o.key} value={o.key}>
                          {o.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="field">
                  <label htmlFor="round-notes">Prep / Feedback Notes</label>
                  <textarea
                    id="round-notes"
                    className="textarea"
                    style={{ minHeight: 62 }}
                    placeholder="Topics covered or key feedback..."
                    value={roundForm.notes}
                    onChange={(e) => setRoundForm((p) => ({ ...p, notes: e.target.value }))}
                  />
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => setShowRoundForm(false)}
                  >
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-primary btn-sm" disabled={savingRound}>
                    {savingRound ? 'Adding...' : 'Save Round'}
                  </button>
                </div>
              </form>
            )}

            {application.interviews?.length ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
                {application.interviews.map((round) => (
                  <div key={round.id} className="round-card">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                      <div>
                        <div style={{ fontWeight: 600, fontSize: '0.88rem' }}>{round.title}</div>
                        <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', display: 'flex', gap: 10, marginTop: 2 }}>
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                            <Calendar size={12} /> {formatShortDate(round.scheduledAt)}
                          </span>
                          <span style={{ textTransform: 'capitalize' }}>{round.format}</span>
                          {round.interviewer && <span>· {round.interviewer}</span>}
                        </div>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <select
                          aria-label={`Outcome for ${round.title}`}
                          className="card-stage-select"
                          value={round.outcome}
                          onChange={(e) =>
                            onUpdateInterview(application.id, round.id, {
                              outcome: e.target.value,
                            })
                          }
                        >
                          {INTERVIEW_OUTCOMES.map((o) => (
                            <option key={o.key} value={o.key}>
                              {o.label}
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          className="btn btn-ghost btn-icon"
                          style={{ width: 28, height: 28 }}
                          title="Remove interview round"
                          onClick={() => onDeleteInterview(application.id, round.id)}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                    {round.notes && (
                      <div style={{ fontSize: '0.81rem', color: 'var(--text-secondary)' }}>
                        {round.notes}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <div className="kanban-empty">No interview rounds logged yet.</div>
            )}
          </div>

          {/* Activity History */}
          <div>
            <h3 className="panel-title" style={{ marginBottom: 12 }}>
              Activity History
            </h3>
            <div className="timeline">
              {(application.activityLog || []).map((entry, idx) => (
                <div key={`${entry.createdAt}-${idx}`} className="timeline-item">
                  <div style={{ fontWeight: 600 }}>{entry.action}</div>
                  <div style={{ color: 'var(--text-secondary)' }}>{entry.detail}</div>
                  <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                    {formatShortDate(entry.createdAt)}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </aside>
    </div>
  );
}
