import { ExternalLink, Pencil, Trash2, Eye } from 'lucide-react';
import {
  STAGES,
  formatSalaryRange,
  formatShortDate,
  getFollowUpStatus,
} from '../constants/pipeline.js';

export function ApplicationTable({ applications, onSelect, onEdit, onDelete, onMoveStage }) {
  return (
    <div className="table-card">
      <div className="table-scroll">
        <table className="data-table">
          <thead>
            <tr>
              <th>Company & Role</th>
              <th>Stage</th>
              <th>Priority</th>
              <th>Compensation</th>
              <th>Work Mode</th>
              <th>Applied</th>
              <th>Follow-Up</th>
              <th style={{ textAlign: 'right' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {applications.map((app) => {
              const followUp = getFollowUpStatus(app.followUpDate, app.status);
              const priorityTone =
                app.priority === 'high' ? 'rose' : app.priority === 'medium' ? 'amber' : 'slate';

              return (
                <tr key={app.id}>
                  <td>
                    <div
                      className="table-company"
                      style={{ cursor: 'pointer' }}
                      onClick={() => onSelect(app)}
                    >
                      {app.company}
                    </div>
                    <div className="table-role">{app.role}</div>
                  </td>
                  <td>
                    <select
                      aria-label={`Stage for ${app.company}`}
                      className="select"
                      style={{ height: 32, padding: '2px 8px', minWidth: 118 }}
                      value={app.status}
                      onChange={(e) => onMoveStage(app.id, e.target.value)}
                    >
                      {STAGES.map((s) => (
                        <option key={s.key} value={s.key}>
                          {s.label}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td>
                    <span className={`badge tone-${priorityTone}`}>{app.priority}</span>
                  </td>
                  <td>{formatSalaryRange(app.salaryMin, app.salaryMax, app.currency)}</td>
                  <td style={{ textTransform: 'capitalize' }}>
                    {app.workMode}
                    {app.location ? (
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                        {app.location}
                      </div>
                    ) : null}
                  </td>
                  <td>{formatShortDate(app.appliedAt)}</td>
                  <td>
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
                        {followUp.label}
                      </span>
                    ) : (
                      <span style={{ color: 'var(--text-muted)' }}>—</span>
                    )}
                  </td>
                  <td>
                    <div className="table-actions">
                      <button
                        type="button"
                        className="btn btn-ghost btn-icon"
                        title="Open details"
                        onClick={() => onSelect(app)}
                      >
                        <Eye size={15} />
                      </button>
                      {app.jobUrl && (
                        <a
                          href={app.jobUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="btn btn-ghost btn-icon"
                          title="Open job posting"
                        >
                          <ExternalLink size={15} />
                        </a>
                      )}
                      <button
                        type="button"
                        className="btn btn-ghost btn-icon"
                        title="Edit application"
                        onClick={() => onEdit(app)}
                      >
                        <Pencil size={15} />
                      </button>
                      <button
                        type="button"
                        className="btn btn-ghost btn-icon"
                        title="Delete application"
                        onClick={() => onDelete(app)}
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
