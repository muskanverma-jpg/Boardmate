import React, { useState } from 'react';
import { Calendar, CheckCircle2, Circle, Edit3, Plus, Trash2 } from 'lucide-react';
import { ImportantDate, ImportantDateCategory } from '../types/boardmate';
import { formatLocalDate, uid } from '../data/cbsePresets';
import { formatReadableDate, formatTime12h, getDaysDifference } from '../utils/planner';
import { EmptyState } from './EmptyState';
import { ModalSheet } from './ModalSheet';

interface DatesSubViewProps {
  dates: ImportantDate[];
  now: Date;
  onSaveDate: (item: ImportantDate) => void;
  onToggleDate: (id: string) => void;
  onDeleteDate: (item: ImportantDate) => void;
}

const CATEGORY_LABELS: Record<ImportantDateCategory, string> = {
  practical: 'Practical Exam',
  preboard: 'Pre-Board',
  admit_card: 'Admit Card',
  result: 'Result Date',
  other: 'Other Event',
};

export function DatesSubView({
  dates,
  now,
  onSaveDate,
  onToggleDate,
  onDeleteDate,
}: DatesSubViewProps) {
  const [categoryFilter, setCategoryFilter] = useState<'all' | ImportantDateCategory>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<ImportantDate | null>(null);

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<ImportantDateCategory>('practical');
  const [date, setDate] = useState(formatLocalDate(now));
  const [time, setTime] = useState('09:30');
  const [notes, setNotes] = useState('');
  const [reminderEnabled, setReminderEnabled] = useState(true);
  const [formError, setFormError] = useState('');

  function openAdd() {
    setEditingItem(null);
    setTitle('');
    setCategory('practical');
    setDate(formatLocalDate(now));
    setTime('09:30');
    setNotes('');
    setReminderEnabled(true);
    setFormError('');
    setModalOpen(true);
  }

  function openEdit(item: ImportantDate) {
    setEditingItem(item);
    setTitle(item.title);
    setCategory(item.category);
    setDate(item.date);
    setTime(item.time || '');
    setNotes(item.notes || '');
    setReminderEnabled(item.reminderEnabled);
    setFormError('');
    setModalOpen(true);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) {
      setFormError('Please enter a title for this date or milestone.');
      return;
    }
    if (!date) {
      setFormError('Please select a valid date.');
      return;
    }

    onSaveDate({
      id: editingItem ? editingItem.id : uid('date'),
      title: title.trim(),
      category,
      date,
      time: time || undefined,
      notes: notes.trim() || undefined,
      completed: editingItem ? editingItem.completed : false,
      reminderEnabled,
    });
    setModalOpen(false);
  }

  const filtered = [...dates]
    .filter((d) => (categoryFilter === 'all' ? true : d.category === categoryFilter))
    .sort((a, b) => a.date.localeCompare(b.date));

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl overflow-x-auto max-w-full">
          <button
            type="button"
            onClick={() => setCategoryFilter('all')}
            className={`min-h-[36px] px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
              categoryFilter === 'all'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            All ({dates.length})
          </button>
          {(Object.keys(CATEGORY_LABELS) as ImportantDateCategory[]).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`min-h-[36px] px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
                categoryFilter === cat
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              {CATEGORY_LABELS[cat]}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={openAdd}
          className="min-h-[44px] px-4 py-2 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-sm font-medium inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          Add Date
        </button>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<Calendar className="w-6 h-6" />}
          title="No important dates listed"
          description="Track your practical exams, pre-boards, admit card release, and result dates so nothing slips through."
          actionLabel="Add Important Date"
          onAction={openAdd}
        />
      ) : (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl divide-y divide-slate-100 dark:divide-slate-800">
          {filtered.map((item) => {
            const daysAway = getDaysDifference(item.date, now);
            return (
              <div
                key={item.id}
                className="p-4 sm:p-5 flex items-start justify-between gap-3"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <button
                    type="button"
                    onClick={() => onToggleDate(item.id)}
                    aria-label={item.completed ? 'Mark as pending' : 'Mark as completed'}
                    className="min-h-[44px] min-w-[36px] -ml-1 flex items-start justify-center pt-0.5 text-slate-400 hover:text-blue-700 dark:hover:text-blue-400 shrink-0"
                  >
                    {item.completed ? (
                      <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                    ) : (
                      <Circle className="w-5 h-5" />
                    )}
                  </button>

                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <span className="font-medium text-blue-700 dark:text-blue-400">
                        {CATEGORY_LABELS[item.category]}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{formatReadableDate(item.date)}</span>
                      {item.time && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>{formatTime12h(item.time)}</span>
                        </>
                      )}
                    </div>
                    <h3
                      className={`text-base font-semibold mt-0.5 ${
                        item.completed
                          ? 'line-through text-slate-400 dark:text-slate-500'
                          : 'text-slate-900 dark:text-slate-100'
                      }`}
                    >
                      {item.title}
                    </h3>
                    {item.notes && (
                      <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                        {item.notes}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <span
                    className={`hidden sm:inline text-xs font-mono-nums font-semibold ${
                      item.completed
                        ? 'text-emerald-700 dark:text-emerald-400'
                        : daysAway < 0
                        ? 'text-rose-600 dark:text-rose-400'
                        : daysAway <= 3
                        ? 'text-amber-700 dark:text-amber-400'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {item.completed
                      ? 'Done'
                      : daysAway < 0
                      ? `${Math.abs(daysAway)}d ago`
                      : daysAway === 0
                      ? 'Today'
                      : `${daysAway}d left`}
                  </span>
                  <button
                    type="button"
                    onClick={() => openEdit(item)}
                    aria-label={`Edit ${item.title}`}
                    className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-500 hover:text-blue-700 dark:hover:text-blue-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteDate(item)}
                    aria-label={`Delete ${item.title}`}
                    className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-500 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <ModalSheet
        open={modalOpen}
        title={editingItem ? 'Edit Important Date' : 'Add Important Date'}
        subtitle="Track practicals, pre-boards, admit cards, and result announcements"
        onClose={() => setModalOpen(false)}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {formError && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300">
              {formError}
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Event Title *
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Physics Practical Viva & File Submission"
              className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-slate-100"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as ImportantDateCategory)}
                className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-slate-100"
              >
                {(Object.keys(CATEGORY_LABELS) as ImportantDateCategory[]).map((cat) => (
                  <option key={cat} value={cat}>
                    {CATEGORY_LABELS[cat]}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Date *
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
                Time (optional)
              </label>
              <input
                type="time"
                value={time}
                onChange={(e) => setTime(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-slate-100"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Notes
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Carry signed practical record & project report"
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
              Remind me before this milestone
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
              {editingItem ? 'Save Changes' : 'Add Date'}
            </button>
          </div>
        </form>
      </ModalSheet>
    </div>
  );
}
