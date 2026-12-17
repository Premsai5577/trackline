import { useState } from 'react';
import { CalendarClock, MapPin, MessageSquare } from 'lucide-react';
import {
  BOARD_STAGES,
  STAGES,
  formatSalaryRange,
  getFollowUpStatus,
} from '../constants/pipeline.js';

export function KanbanBoard({ applications, onSelect, onMoveStage }) {
  const [draggedId, setDraggedId] = useState(null);
  const [dragOverStage, setDragOverStage] = useState(null);

  const grouped = Object.fromEntries(BOARD_STAGES.map((s) => [s.key, []]));
  for (const app of applications) {
    if (grouped[app.status]) {
      grouped[app.status].push(app);
    }
  }

  function handleDrop(stageKey) {
    setDragOverStage(null);
    if (!draggedId) return;
    const current = applications.find((a) => a.id === draggedId);
    setDraggedId(null);
    if (current && current.status !== stageKey) {
      onMoveStage(current.id, stageKey);
    }
  }

  return (
    <div className="kanban-board">
      {BOARD_STAGES.map((stage) => {
        const items = grouped[stage.key] || [];
        return (
          <div
            key={stage.key}
            className={`kanban-column ${dragOverStage === stage.key ? 'drag-over' : ''}`}
            onDragOver={(e) => {
              e.preventDefault();
              setDragOverStage(stage.key);
            }}
            onDragLeave={() => setDragOverStage(null)}
            onDrop={() => handleDrop(stage.key)}
          >
            <div className="kanban-column-header">
              <div className="kanban-column-title">
                <span className={`badge tone-${stage.tone}`}>{stage.label}</span>
              </div>
              <span className="kanban-count">{items.length}</span>
            </div>

            <div className="kanban-cards">
              {items.length === 0 ? (
                <div className="kanban-empty">Drop cards here</div>
              ) : (
                items.map((app) => {
                  const followUp = getFollowUpStatus(app.followUpDate, app.status);
                  const priorityTone =
                    app.priority === 'high'
                      ? 'rose'
                      : app.priority === 'medium'
                        ? 'amber'
                        : 'slate';

                  return (
                    <div
                      key={app.id}
                      className="app-card"
                      draggable
                      onDragStart={() => setDraggedId(app.id)}
                      onDragEnd={() => {
                        setDraggedId(null);
                        setDragOverStage(null);
                      }}
                      onClick={() => onSelect(app)}
                    >
                      <div className="app-card-top">
                        <div>
                          <div className="app-card-company">{app.company}</div>
                          <div className="app-card-role">{app.role}</div>
                        </div>
                        <span className={`badge tone-${priorityTone}`}>{app.priority}</span>
                      </div>

                      <div className="app-card-meta">
                        <span>
                          <MapPin size={12} />
                          {app.location || app.workMode}
                        </span>
                        {(app.salaryMin != null || app.salaryMax != null) && (
                          <span>{formatSalaryRange(app.salaryMin, app.salaryMax, app.currency)}</span>
                        )}
                      </div>

                      {(followUp || (app.interviews && app.interviews.length > 0)) && (
                        <div className="app-card-meta">
                          {followUp && (
                            <span
                              className={`badge ${
                                followUp.type === 'overdue'
                                  ? 'tone-rose'
                                  : followUp.type === 'today'
                                    ? 'tone-amber'
                                    : 'tone-blue'
                              }`}
                            >
                              <CalendarClock size={11} />
                              {followUp.label}
                            </span>
                          )}
                          {app.interviews?.length > 0 && (
                            <span className="badge tone-violet">
                              <MessageSquare size={11} />
                              {app.interviews.length}{' '}
                              {app.interviews.length === 1 ? 'round' : 'rounds'}
                            </span>
                          )}
                        </div>
                      )}

                      <div
                        className="app-card-footer"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                          {app.source || 'Direct'}
                        </span>
                        <select
                          aria-label={`Change stage for ${app.company}`}
                          className="card-stage-select"
                          value={app.status}
                          onChange={(e) => onMoveStage(app.id, e.target.value)}
                        >
                          {STAGES.map((s) => (
                            <option key={s.key} value={s.key}>
                              {s.label}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
