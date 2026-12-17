import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import {
  PRIORITIES,
  STAGES,
  WORK_MODES,
  toDateInputValue,
} from '../constants/pipeline.js';

const INITIAL_FORM = {
  company: '',
  role: '',
  status: 'applied',
  priority: 'medium',
  workMode: 'remote',
  location: '',
  salaryMin: '',
  salaryMax: '',
  currency: 'USD',
  jobUrl: '',
  source: 'LinkedIn',
  contactName: '',
  contactEmail: '',
  appliedAt: toDateInputValue(new Date()),
  followUpDate: '',
  tagsInput: '',
  notes: '',
};

export function ApplicationModal({ open, initialData, onClose, onSubmit }) {
  const [form, setForm] = useState(INITIAL_FORM);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    if (initialData) {
      setForm({
        company: initialData.company || '',
        role: initialData.role || '',
        status: initialData.status || 'applied',
        priority: initialData.priority || 'medium',
        workMode: initialData.workMode || 'remote',
        location: initialData.location || '',
        salaryMin: initialData.salaryMin ?? '',
        salaryMax: initialData.salaryMax ?? '',
        currency: initialData.currency || 'USD',
        jobUrl: initialData.jobUrl || '',
        source: initialData.source || 'LinkedIn',
        contactName: initialData.contactName || '',
        contactEmail: initialData.contactEmail || '',
        appliedAt: toDateInputValue(initialData.appliedAt),
        followUpDate: toDateInputValue(initialData.followUpDate),
        tagsInput: (initialData.tags || []).join(', '),
        notes: initialData.notes || '',
      });
    } else {
      setForm({
        ...INITIAL_FORM,
        appliedAt: toDateInputValue(new Date()),
      });
    }
  }, [open, initialData]);

  if (!open) return null;

  function updateField(name, value) {
    setForm((prev) => ({ ...prev, [name]: value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    if (!form.company.trim() || !form.role.trim()) {
      setError('Company name and job role are required.');
      return;
    }

    const minSal = form.salaryMin === '' ? null : Number(form.salaryMin);
    const maxSal = form.salaryMax === '' ? null : Number(form.salaryMax);
    if (minSal !== null && maxSal !== null && maxSal < minSal) {
      setError('Maximum salary must be greater than or equal to minimum salary.');
      return;
    }

    if (form.jobUrl.trim() && !/^https?:\/\/.+/i.test(form.jobUrl.trim())) {
      setError('Job URL must start with http:// or https://');
      return;
    }

    const tags = form.tagsInput
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean)
      .slice(0, 8);

    const payload = {
      company: form.company.trim(),
      role: form.role.trim(),
      status: form.status,
      priority: form.priority,
      workMode: form.workMode,
      location: form.location.trim(),
      salaryMin: minSal,
      salaryMax: maxSal,
      currency: form.currency.trim().toUpperCase() || 'USD',
      jobUrl: form.jobUrl.trim(),
      source: form.source.trim(),
      contactName: form.contactName.trim(),
      contactEmail: form.contactEmail.trim(),
      appliedAt: form.appliedAt || null,
      followUpDate: form.followUpDate || null,
      tags,
      notes: form.notes.trim(),
    };

    try {
      setSubmitting(true);
      await onSubmit(payload);
      onClose();
    } catch (err) {
      setError(err.message || 'Could not save application.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
        <div className="modal-header">
          <h2>{initialData ? 'Edit Application' : 'New Job Application'}</h2>
          <button type="button" className="btn btn-ghost btn-icon" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
          <div className="modal-body">
            {error && <div className="form-error">{error}</div>}

            <div className="form-grid-2">
              <div className="field">
                <label htmlFor="app-company">Company *</label>
                <input
                  id="app-company"
                  className="input"
                  placeholder="e.g. Stripe, Linear"
                  value={form.company}
                  onChange={(e) => updateField('company', e.target.value)}
                  required
                />
              </div>
              <div className="field">
                <label htmlFor="app-role">Role Title *</label>
                <input
                  id="app-role"
                  className="input"
                  placeholder="e.g. Full-Stack Engineer"
                  value={form.role}
                  onChange={(e) => updateField('role', e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="form-grid-3">
              <div className="field">
                <label htmlFor="app-status">Stage</label>
                <select
                  id="app-status"
                  className="select"
                  value={form.status}
                  onChange={(e) => updateField('status', e.target.value)}
                >
                  {STAGES.map((s) => (
                    <option key={s.key} value={s.key}>
                      {s.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label htmlFor="app-priority">Priority</label>
                <select
                  id="app-priority"
                  className="select"
                  value={form.priority}
                  onChange={(e) => updateField('priority', e.target.value)}
                >
                  {PRIORITIES.map((p) => (
                    <option key={p.key} value={p.key}>
                      {p.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label htmlFor="app-workMode">Work Mode</label>
                <select
                  id="app-workMode"
                  className="select"
                  value={form.workMode}
                  onChange={(e) => updateField('workMode', e.target.value)}
                >
                  {WORK_MODES.map((w) => (
                    <option key={w.key} value={w.key}>
                      {w.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="form-grid-2">
              <div className="field">
                <label htmlFor="app-location">Location</label>
                <input
                  id="app-location"
                  className="input"
                  placeholder="e.g. Remote, Bengaluru, San Francisco"
                  value={form.location}
                  onChange={(e) => updateField('location', e.target.value)}
                />
              </div>
              <div className="field">
                <label htmlFor="app-source">Source</label>
                <input
                  id="app-source"
                  className="input"
                  placeholder="LinkedIn, Referral, Company Site"
                  value={form.source}
                  onChange={(e) => updateField('source', e.target.value)}
                />
              </div>
            </div>

            <div className="form-grid-3">
              <div className="field">
                <label htmlFor="app-salMin">Salary Min</label>
                <input
                  id="app-salMin"
                  type="number"
                  min="0"
                  className="input"
                  placeholder="120000"
                  value={form.salaryMin}
                  onChange={(e) => updateField('salaryMin', e.target.value)}
                />
              </div>
              <div className="field">
                <label htmlFor="app-salMax">Salary Max</label>
                <input
                  id="app-salMax"
                  type="number"
                  min="0"
                  className="input"
                  placeholder="150000"
                  value={form.salaryMax}
                  onChange={(e) => updateField('salaryMax', e.target.value)}
                />
              </div>
              <div className="field">
                <label htmlFor="app-currency">Currency</label>
                <input
                  id="app-currency"
                  className="input"
                  maxLength={6}
                  placeholder="USD"
                  value={form.currency}
                  onChange={(e) => updateField('currency', e.target.value)}
                />
              </div>
            </div>

            <div className="form-grid-2">
              <div className="field">
                <label htmlFor="app-appliedAt">Applied Date</label>
                <input
                  id="app-appliedAt"
                  type="date"
                  className="input"
                  value={form.appliedAt}
                  onChange={(e) => updateField('appliedAt', e.target.value)}
                />
              </div>
              <div className="field">
                <label htmlFor="app-followUp">Follow-Up Reminder</label>
                <input
                  id="app-followUp"
                  type="date"
                  className="input"
                  value={form.followUpDate}
                  onChange={(e) => updateField('followUpDate', e.target.value)}
                />
              </div>
            </div>

            <div className="form-grid-2">
              <div className="field">
                <label htmlFor="app-contactName">Recruiter / Contact Name</label>
                <input
                  id="app-contactName"
                  className="input"
                  placeholder="e.g. Maya Lin"
                  value={form.contactName}
                  onChange={(e) => updateField('contactName', e.target.value)}
                />
              </div>
              <div className="field">
                <label htmlFor="app-contactEmail">Contact Email</label>
                <input
                  id="app-contactEmail"
                  type="email"
                  className="input"
                  placeholder="maya@company.com"
                  value={form.contactEmail}
                  onChange={(e) => updateField('contactEmail', e.target.value)}
                />
              </div>
            </div>

            <div className="form-grid-2">
              <div className="field">
                <label htmlFor="app-jobUrl">Job Posting URL</label>
                <input
                  id="app-jobUrl"
                  type="url"
                  className="input"
                  placeholder="https://company.com/careers/role"
                  value={form.jobUrl}
                  onChange={(e) => updateField('jobUrl', e.target.value)}
                />
              </div>
              <div className="field">
                <label htmlFor="app-tags">Skills / Tags (comma-separated)</label>
                <input
                  id="app-tags"
                  className="input"
                  placeholder="React, Node.js, MongoDB"
                  value={form.tagsInput}
                  onChange={(e) => updateField('tagsInput', e.target.value)}
                />
              </div>
            </div>

            <div className="field">
              <label htmlFor="app-notes">Preparation & Role Notes</label>
              <textarea
                id="app-notes"
                className="textarea"
                placeholder="Key requirements, referral notes, resume version used, or questions for the team..."
                value={form.notes}
                onChange={(e) => updateField('notes', e.target.value)}
              />
            </div>
          </div>

          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Saving...' : initialData ? 'Save Changes' : 'Create Application'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
