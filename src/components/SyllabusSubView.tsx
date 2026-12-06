import React, { useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  Circle,
  Edit3,
  Plus,
  Trash2,
} from 'lucide-react';
import { Chapter, Subject, SubjectColorKey } from '../types/boardmate';
import { addDays, formatLocalDate, uid } from '../data/cbsePresets';
import {
  formatShortDate,
  getDaysDifference,
  getOverallProgress,
  getSubjectProgress,
} from '../utils/planner';
import { getSubjectColorClasses } from '../utils/storage';
import { EmptyState } from './EmptyState';
import { ModalSheet } from './ModalSheet';

interface SyllabusSubViewProps {
  subjects: Subject[];
  now: Date;
  onSaveSubject: (subject: Subject) => void;
  onDeleteSubject: (subject: Subject) => void;
  onSaveChapter: (subjectId: string, chapter: Chapter) => void;
  onToggleChapter: (subjectId: string, chapterId: string) => void;
  onDeleteChapter: (subjectId: string, chapter: Chapter) => void;
}

const COLOR_OPTIONS: Array<{ key: SubjectColorKey; label: string }> = [
  { key: 'blue', label: 'Cobalt' },
  { key: 'emerald', label: 'Emerald' },
  { key: 'amber', label: 'Amber' },
  { key: 'indigo', label: 'Indigo' },
  { key: 'teal', label: 'Teal' },
  { key: 'rose', label: 'Crimson' },
];

export function SyllabusSubView({
  subjects,
  now,
  onSaveSubject,
  onDeleteSubject,
  onSaveChapter,
  onToggleChapter,
  onDeleteChapter,
}: SyllabusSubViewProps) {
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'completed' | 'overdue'>('all');

  // Subject modal state
  const [subjectModalOpen, setSubjectModalOpen] = useState(false);
  const [editingSubject, setEditingSubject] = useState<Subject | null>(null);
  const [subName, setSubName] = useState('');
  const [subColor, setSubColor] = useState<SubjectColorKey>('blue');
  const [subError, setSubError] = useState('');

  // Chapter modal state
  const [chapterModalOpen, setChapterModalOpen] = useState(false);
  const [targetSubjectId, setTargetSubjectId] = useState<string>('');
  const [editingChapter, setEditingChapter] = useState<Chapter | null>(null);
  const [chapTitle, setChapTitle] = useState('');
  const [chapDate, setChapDate] = useState(formatLocalDate(addDays(now, 7)));
  const [chapPriority, setChapPriority] = useState<Chapter['priority']>('medium');
  const [chapError, setChapError] = useState('');

  const overall = getOverallProgress(subjects);

  function openAddSubject() {
    setEditingSubject(null);
    setSubName('');
    setSubColor('blue');
    setSubError('');
    setSubjectModalOpen(true);
  }

  function openEditSubject(sub: Subject) {
    setEditingSubject(sub);
    setSubName(sub.name);
    setSubColor(sub.color);
    setSubError('');
    setSubjectModalOpen(true);
  }

  function handleSaveSubject(e: React.FormEvent) {
    e.preventDefault();
    if (!subName.trim()) {
      setSubError('Please enter a subject name.');
      return;
    }
    onSaveSubject({
      id: editingSubject ? editingSubject.id : uid('sub'),
      name: subName.trim(),
      color: subColor,
      chapters: editingSubject ? editingSubject.chapters : [],
    });
    setSubjectModalOpen(false);
  }

  function openAddChapter(subjectId: string) {
    setTargetSubjectId(subjectId);
    setEditingChapter(null);
    setChapTitle('');
    setChapDate(formatLocalDate(addDays(now, 7)));
    setChapPriority('medium');
    setChapError('');
    setChapterModalOpen(true);
  }

  function openEditChapter(subjectId: string, chap: Chapter) {
    setTargetSubjectId(subjectId);
    setEditingChapter(chap);
    setChapTitle(chap.title);
    setChapDate(chap.targetDate);
    setChapPriority(chap.priority);
    setChapError('');
    setChapterModalOpen(true);
  }

  function handleSaveChapter(e: React.FormEvent) {
    e.preventDefault();
    if (!chapTitle.trim()) {
      setChapError('Please enter a chapter title.');
      return;
    }
    if (!chapDate) {
      setChapError('Please choose a target completion date.');
      return;
    }

    onSaveChapter(targetSubjectId, {
      id: editingChapter ? editingChapter.id : uid('chap'),
      title: chapTitle.trim(),
      targetDate: chapDate,
      priority: chapPriority,
      completed: editingChapter ? editingChapter.completed : false,
      completedAt: editingChapter?.completedAt,
    });
    setChapterModalOpen(false);
  }

  return (
    <div className="space-y-4">
      {/* Header Summary + Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl overflow-x-auto">
            {(
              [
                { id: 'all', label: 'All Chapters' },
                { id: 'pending', label: 'Pending' },
                { id: 'overdue', label: 'Overdue' },
                { id: 'completed', label: 'Completed' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id)}
                className={`min-h-[36px] px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
                  statusFilter === tab.id
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
          <span className="text-xs text-slate-500 dark:text-slate-400 font-mono-nums">
            Overall: {overall.completedChapters}/{overall.totalChapters} ({overall.percent}%)
          </span>
        </div>

        <button
          type="button"
          onClick={openAddSubject}
          className="min-h-[44px] px-4 py-2 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-sm font-medium inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          Add Subject
        </button>
      </div>

      {subjects.length === 0 ? (
        <EmptyState
          icon={<BookOpen className="w-6 h-6" />}
          title="No subjects added yet"
          description="Add your board exam subjects and break down each syllabus into target chapters to track your preparation."
          actionLabel="Add First Subject"
          onAction={openAddSubject}
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {subjects.map((subject) => {
            const prog = getSubjectProgress(subject);
            const colors = getSubjectColorClasses(subject.color);

            const visibleChapters = subject.chapters.filter((ch) => {
              const isOverdue = !ch.completed && ch.targetDate && getDaysDifference(ch.targetDate, now) < 0;
              if (statusFilter === 'pending') return !ch.completed;
              if (statusFilter === 'completed') return ch.completed;
              if (statusFilter === 'overdue') return isOverdue;
              return true;
            });

            return (
              <section
                key={subject.id}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className={`w-2.5 h-2.5 rounded-full ${colors.dot} shrink-0`} />
                        <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100 truncate">
                          {subject.name}
                        </h3>
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 font-mono-nums">
                        {prog.completed} of {prog.total} chapters completed · {prog.percent}%
                        {prog.overdue > 0 ? ` · ${prog.overdue} overdue` : ''}
                      </p>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => openAddChapter(subject.id)}
                        className="min-h-[38px] px-2.5 py-1.5 rounded-xl text-xs font-medium text-blue-700 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/40 inline-flex items-center gap-1 whitespace-nowrap"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        Chapter
                      </button>
                      <button
                        type="button"
                        onClick={() => openEditSubject(subject)}
                        aria-label={`Edit ${subject.name}`}
                        className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-xl text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteSubject(subject)}
                        aria-label={`Delete ${subject.name}`}
                        className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-xl text-slate-500 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Progress Bar */}
                  <div className="mt-3 h-2 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                    <div
                      className={`h-full ${colors.bar} rounded-full transition-all duration-300`}
                      style={{ width: `${prog.percent}%` }}
                    />
                  </div>

                  {/* Chapter List */}
                  {visibleChapters.length === 0 ? (
                    <div className="py-6 text-center">
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {subject.chapters.length === 0
                          ? 'No chapters added to this subject yet.'
                          : `No ${statusFilter} chapters in ${subject.name}.`}
                      </p>
                      {subject.chapters.length === 0 && (
                        <button
                          type="button"
                          onClick={() => openAddChapter(subject.id)}
                          className="mt-2 text-xs font-semibold text-blue-700 dark:text-blue-400 hover:underline"
                        >
                          + Add first chapter
                        </button>
                      )}
                    </div>
                  ) : (
                    <ul className="mt-4 divide-y divide-slate-100 dark:divide-slate-800">
                      {visibleChapters.map((chap) => {
                        const diff = chap.targetDate ? getDaysDifference(chap.targetDate, now) : 0;
                        const isOverdue = !chap.completed && diff < 0;
                        return (
                          <li
                            key={chap.id}
                            className="py-2.5 flex items-center justify-between gap-2"
                          >
                            <button
                              type="button"
                              onClick={() => onToggleChapter(subject.id, chap.id)}
                              className="flex items-start gap-2.5 text-left min-w-0 flex-1 min-h-[40px] py-1"
                            >
                              <span className="mt-0.5 shrink-0 text-slate-400">
                                {chap.completed ? (
                                  <CheckCircle2 className="w-4.5 h-4.5 text-emerald-600 dark:text-emerald-400" />
                                ) : (
                                  <Circle className="w-4.5 h-4.5" />
                                )}
                              </span>
                              <div className="min-w-0">
                                <p
                                  className={`text-sm font-medium ${
                                    chap.completed
                                      ? 'line-through text-slate-400 dark:text-slate-500'
                                      : 'text-slate-800 dark:text-slate-200'
                                  }`}
                                >
                                  {chap.title}
                                </p>
                                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                                  <span
                                    className={
                                      isOverdue
                                        ? 'text-rose-600 dark:text-rose-400 font-medium'
                                        : ''
                                    }
                                  >
                                    {isOverdue
                                      ? `Overdue (${formatShortDate(chap.targetDate)})`
                                      : `Target ${formatShortDate(chap.targetDate)}`}
                                  </span>
                                  <span aria-hidden="true"> · </span>
                                  <span className="capitalize">{chap.priority} priority</span>
                                </p>
                              </div>
                            </button>

                            <div className="flex items-center gap-0.5 shrink-0">
                              <button
                                type="button"
                                onClick={() => openEditChapter(subject.id, chap)}
                                aria-label={`Edit ${chap.title}`}
                                className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-slate-400 hover:text-blue-700 dark:hover:text-blue-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => onDeleteChapter(subject.id, chap)}
                                aria-label={`Delete ${chap.title}`}
                                className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
              </section>
            );
          })}
        </div>
      )}

      {/* Subject Modal */}
      <ModalSheet
        open={subjectModalOpen}
        title={editingSubject ? 'Edit Subject' : 'Add Subject'}
        onClose={() => setSubjectModalOpen(false)}
      >
        <form onSubmit={handleSaveSubject} className="space-y-4">
          {subError && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300">
              {subError}
            </div>
          )}
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Subject Name *
            </label>
            <input
              type="text"
              value={subName}
              onChange={(e) => setSubName(e.target.value)}
              placeholder="e.g., Accountancy"
              className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-slate-100"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-2">
              Progress Accent Color
            </label>
            <div className="grid grid-cols-3 gap-2">
              {COLOR_OPTIONS.map((c) => {
                const cls = getSubjectColorClasses(c.key);
                return (
                  <button
                    key={c.key}
                    type="button"
                    onClick={() => setSubColor(c.key)}
                    className={`min-h-[44px] px-3 rounded-xl border text-xs font-medium flex items-center gap-2 transition-colors ${
                      subColor === c.key
                        ? 'border-blue-700 bg-blue-50/70 dark:bg-blue-950/40 text-slate-900 dark:text-slate-100'
                        : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    <span className={`w-3 h-3 rounded-full ${cls.dot}`} />
                    {c.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setSubjectModalOpen(false)}
              className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-medium text-slate-700 dark:text-slate-200"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="min-h-[44px] px-5 py-2 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-sm font-medium"
            >
              {editingSubject ? 'Save Subject' : 'Add Subject'}
            </button>
          </div>
        </form>
      </ModalSheet>

      {/* Chapter Modal */}
      <ModalSheet
        open={chapterModalOpen}
        title={editingChapter ? 'Edit Chapter' : 'Add Chapter'}
        onClose={() => setChapterModalOpen(false)}
      >
        <form onSubmit={handleSaveChapter} className="space-y-4">
          {chapError && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300">
              {chapError}
            </div>
          )}
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Chapter / Unit Name *
            </label>
            <input
              type="text"
              value={chapTitle}
              onChange={(e) => setChapTitle(e.target.value)}
              placeholder="e.g., Ray Optics & Optical Instruments"
              className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-slate-100"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Target Completion Date *
              </label>
              <input
                type="date"
                value={chapDate}
                onChange={(e) => setChapDate(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Priority
              </label>
              <select
                value={chapPriority}
                onChange={(e) => setChapPriority(e.target.value as Chapter['priority'])}
                className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-slate-100"
              >
                <option value="high">High priority</option>
                <option value="medium">Medium priority</option>
                <option value="low">Low priority</option>
              </select>
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setChapterModalOpen(false)}
              className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-medium text-slate-700 dark:text-slate-200"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="min-h-[44px] px-5 py-2 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-sm font-medium"
            >
              {editingChapter ? 'Save Chapter' : 'Add Chapter'}
            </button>
          </div>
        </form>
      </ModalSheet>
    </div>
  );
}
