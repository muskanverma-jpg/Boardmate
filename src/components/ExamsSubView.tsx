import React, { useState } from 'react';
import {
  Bell,
  BellOff,
  CalendarPlus,
  Clock,
  Edit3,
  GraduationCap,
  Plus,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { Exam } from '../types/boardmate';
import { CBSE_PRESETS, CbsePresetBundle, formatLocalDate, uid } from '../data/cbsePresets';
import {
  formatReadableDate,
  formatTime12h,
  getCountdown,
  getExamDateTime,
} from '../utils/planner';
import { EmptyState } from './EmptyState';
import { ModalSheet } from './ModalSheet';

interface ExamsSubViewProps {
  exams: Exam[];
  now: Date;
  onSaveExam: (exam: Exam) => void;
  onDeleteExam: (exam: Exam) => void;
  onApplyPreset: (preset: CbsePresetBundle, mode: 'replace' | 'merge') => void;
  externalOpenAdd: boolean;
  onConsumeExternalOpenAdd: () => void;
  externalOpenPreset: boolean;
  onConsumeExternalOpenPreset: () => void;
}

export function ExamsSubView({
  exams,
  now,
  onSaveExam,
  onDeleteExam,
  onApplyPreset,
  externalOpenAdd,
  onConsumeExternalOpenAdd,
  externalOpenPreset,
  onConsumeExternalOpenPreset,
}: ExamsSubViewProps) {
  const [filter, setFilter] = useState<'all' | 'upcoming' | 'past'>('all');
  const [search, setSearch] = useState('');
  const [editingExam, setEditingExam] = useState<Exam | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [presetModalOpen, setPresetModalOpen] = useState(false);
  const [presetMode, setPresetMode] = useState<'replace' | 'merge'>('replace');

  // Form states
  const [subject, setSubject] = useState('');
  const [code, setCode] = useState('');
  const [date, setDate] = useState(formatLocalDate(now));
  const [time, setTime] = useState('10:30');
  const [durationMinutes, setDurationMinutes] = useState('180');
  const [venue, setVenue] = useState('');
  const [notes, setNotes] = useState('');
  const [reminderEnabled, setReminderEnabled] = useState(true);
  const [formError, setFormError] = useState('');

  React.useEffect(() => {
    if (externalOpenAdd) {
      openAddModal();
      onConsumeExternalOpenAdd();
    }
  }, [externalOpenAdd]);

  React.useEffect(() => {
    if (externalOpenPreset) {
      setPresetModalOpen(true);
      onConsumeExternalOpenPreset();
    }
  }, [externalOpenPreset]);

  function openAddModal() {
    setEditingExam(null);
    setSubject('');
    setCode('');
    setDate(formatLocalDate(now));
    setTime('10:30');
    setDurationMinutes('180');
    setVenue('Board Examination Centre');
    setNotes('');
    setReminderEnabled(true);
    setFormError('');
    setModalOpen(true);
  }

  function openEditModal(exam: Exam) {
    setEditingExam(exam);
    setSubject(exam.subject);
    setCode(exam.code || '');
    setDate(exam.date);
    setTime(exam.time);
    setDurationMinutes(String(exam.durationMinutes || 180));
    setVenue(exam.venue || '');
    setNotes(exam.notes || '');
    setReminderEnabled(exam.reminderEnabled);
    setFormError('');
    setModalOpen(true);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmedSubject = subject.trim();
    if (!trimmedSubject) {
      setFormError('Please enter the exam subject name.');
      return;
    }
    if (!date) {
      setFormError('Please select the exam date.');
      return;
    }
    if (!time) {
      setFormError('Please select the exam start time.');
      return;
    }
    const mins = Number(durationMinutes);
    if (!Number.isFinite(mins) || mins < 15 || mins > 480) {
      setFormError('Duration must be between 15 and 480 minutes.');
      return;
    }

    onSaveExam({
      id: editingExam ? editingExam.id : uid('exam'),
      subject: trimmedSubject,
      code: code.trim() || undefined,
      date,
      time,
      durationMinutes: mins,
      venue: venue.trim() || undefined,
      notes: notes.trim() || undefined,
      reminderEnabled,
    });
    setModalOpen(false);
  }

  const sortedExams = [...exams]
    .sort((a, b) => getExamDateTime(a).getTime() - getExamDateTime(b).getTime())
    .filter((exam) => {
      const isPast = getExamDateTime(exam).getTime() <= now.getTime();
      if (filter === 'upcoming' && isPast) return false;
      if (filter === 'past' && !isPast) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          exam.subject.toLowerCase().includes(q) ||
          (exam.code && exam.code.toLowerCase().includes(q)) ||
          (exam.notes && exam.notes.toLowerCase().includes(q))
        );
      }
      return true;
    });

  return (
    <div className="space-y-4">
      {/* Action Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl">
            {(
              [
                { id: 'all', label: `All (${exams.length})` },
                { id: 'upcoming', label: 'Upcoming' },
                { id: 'past', label: 'Completed' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`min-h-[36px] px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
                  filter === tab.id
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 sm:w-52">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search exams..."
              aria-label="Search exams"
              className="w-full min-h-[44px] pl-9 pr-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-2 focus:outline-blue-600"
            />
          </div>
          <button
            type="button"
            onClick={() => setPresetModalOpen(true)}
            className="min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 text-sm font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
          >
            <GraduationCap className="w-4 h-4 text-blue-700 dark:text-blue-400" />
            CBSE Presets
          </button>
          <button
            type="button"
            onClick={openAddModal}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-sm font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            Add Exam
          </button>
        </div>
      </div>

      {/* Exam List */}
      {sortedExams.length === 0 ? (
        <EmptyState
          icon={<CalendarPlus className="w-6 h-6" />}
          title={exams.length === 0 ? 'No exams added yet' : 'No matching exams'}
          description={
            exams.length === 0
              ? 'Add your Class 10 or Class 12 exam schedule manually, or load an official CBSE preset timetable in one click.'
              : 'Try clearing your search text or switching the exam filter tab.'
          }
          actionLabel={exams.length === 0 ? 'Add First Exam' : 'Clear Search'}
          onAction={
            exams.length === 0
              ? openAddModal
              : () => {
                  setSearch('');
                  setFilter('all');
                }
          }
          secondaryLabel={exams.length === 0 ? 'Load CBSE Preset' : undefined}
          onSecondaryAction={exams.length === 0 ? () => setPresetModalOpen(true) : undefined}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {sortedExams.map((exam) => {
            const cd = getCountdown(getExamDateTime(exam), now);
            return (
              <article
                key={exam.id}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {formatReadableDate(exam.date)} · {formatTime12h(exam.time)}
                        {exam.code ? ` · Code ${exam.code}` : ''}
                      </p>
                      <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100 mt-0.5 truncate">
                        {exam.subject}
                      </h3>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => openEditModal(exam)}
                        aria-label={`Edit ${exam.subject}`}
                        className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-500 hover:text-blue-700 dark:hover:text-blue-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteExam(exam)}
                        aria-label={`Delete ${exam.subject}`}
                        className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-500 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {(exam.venue || exam.notes) && (
                    <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                      {exam.venue ? exam.venue : ''}
                      {exam.venue && exam.notes ? ' · ' : ''}
                      {exam.notes || ''}
                    </p>
                  )}
                </div>

                {/* Live Countdown Strip */}
                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
                  {cd.isPast ? (
                    <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                      Completed
                    </span>
                  ) : (
                    <div className="flex items-center gap-3">
                      <Clock className="w-4 h-4 text-blue-700 dark:text-blue-400 shrink-0" />
                      <div className="flex items-baseline gap-2 font-mono-nums">
                        <span className="text-base font-bold text-slate-900 dark:text-slate-100">
                          {cd.days}d
                        </span>
                        <span className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                          {String(cd.hours).padStart(2, '0')}h
                        </span>
                        <span className="text-sm font-semibold text-slate-600 dark:text-slate-400">
                          {String(cd.minutes).padStart(2, '0')}m
                        </span>
                        <span className="text-xs text-slate-400">remaining</span>
                      </div>
                    </div>
                  )}

                  <span
                    className="inline-flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400"
                    title={exam.reminderEnabled ? 'Reminder active' : 'Reminder muted'}
                  >
                    {exam.reminderEnabled ? (
                      <Bell className="w-3.5 h-3.5 text-blue-700 dark:text-blue-400" />
                    ) : (
                      <BellOff className="w-3.5 h-3.5" />
                    )}
                    <span className="tabular-nums">{exam.durationMinutes}m</span>
                  </span>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Add/Edit Exam Modal */}
      <ModalSheet
        open={modalOpen}
        title={editingExam ? 'Edit Exam' : 'Add Board Exam'}
        subtitle="Set exam subject, date, start time, and reminder preferences"
        onClose={() => setModalOpen(false)}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {formError && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300">
              {formError}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Subject Name *
              </label>
              <input
                type="text"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="e.g., Physics"
                className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Subject Code
              </label>
              <input
                type="text"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="e.g., 042"
                className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-slate-100"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Exam Date *
              </label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Start Time *
              </label>
              <input
                type="time"
                value={time}
                onChange={(e) => setTime(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Duration (mins)
              </label>
              <input
                type="number"
                min={15}
                max={480}
                value={durationMinutes}
                onChange={(e) => setDurationMinutes(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-slate-100"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Exam Centre / Venue
            </label>
            <input
              type="text"
              value={venue}
              onChange={(e) => setVenue(e.target.value)}
              placeholder="School / Board Exam Centre"
              className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-slate-100"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Notes / Reporting Instructions
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Reporting time 9:45 AM, bring admit card & transparent pouch"
              className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-slate-100"
            />
          </div>

          <label className="flex items-center gap-3 min-h-[44px] cursor-pointer">
            <input
              type="checkbox"
              checked={reminderEnabled}
              onChange={(e) => setReminderEnabled(e.target.checked)}
              className="w-4 h-4 rounded accent-blue-700"
            />
            <span className="text-sm text-slate-700 dark:text-slate-300">
              Enable exam reminders for this paper
            </span>
          </label>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-medium text-slate-700 dark:text-slate-200"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="min-h-[44px] px-5 py-2 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-sm font-medium"
            >
              {editingExam ? 'Save Changes' : 'Add Exam'}
            </button>
          </div>
        </form>
      </ModalSheet>

      {/* CBSE Presets Modal */}
      <ModalSheet
        open={presetModalOpen}
        title="CBSE Class 10 & 12 Presets"
        subtitle="Load subject timetables, NCERT syllabus chapters, and milestone dates"
        onClose={() => setPresetModalOpen(false)}
        maxWidthClass="max-w-2xl"
      >
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700">
            <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
              Import mode
            </span>
            <div className="inline-flex items-center gap-1 p-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg">
              <button
                type="button"
                onClick={() => setPresetMode('replace')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                  presetMode === 'replace'
                    ? 'bg-blue-700 text-white'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                Replace schedule
              </button>
              <button
                type="button"
                onClick={() => setPresetMode('merge')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                  presetMode === 'merge'
                    ? 'bg-blue-700 text-white'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                Add missing items
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {CBSE_PRESETS.map((preset) => (
              <div
                key={preset.id}
                className="border border-slate-200 dark:border-slate-700 rounded-2xl p-4 flex flex-col justify-between gap-4 bg-white dark:bg-slate-900"
              >
                <div>
                  <p className="text-xs font-medium text-blue-700 dark:text-blue-400">
                    Class {preset.grade} · {preset.subjects.length} Subjects
                  </p>
                  <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100 mt-1">
                    {preset.label}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 leading-relaxed">
                    {preset.description}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onApplyPreset(preset, presetMode);
                    setPresetModalOpen(false);
                  }}
                  className="w-full min-h-[44px] px-4 py-2 rounded-xl bg-slate-900 dark:bg-blue-700 hover:bg-slate-800 dark:hover:bg-blue-800 text-white text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors"
                >
                  <Sparkles className="w-4 h-4" />
                  Apply {preset.label}
                </button>
              </div>
            ))}
          </div>
        </div>
      </ModalSheet>
    </div>
  );
}
