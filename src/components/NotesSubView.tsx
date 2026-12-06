import React, { useState } from 'react';
import { Edit3, FileText, Plus, Search, Star, Trash2 } from 'lucide-react';
import { RevisionNote, Subject } from '../types/boardmate';
import { formatLocalDate, uid } from '../data/cbsePresets';
import { formatShortDate } from '../utils/planner';
import { EmptyState } from './EmptyState';
import { ModalSheet } from './ModalSheet';

interface NotesSubViewProps {
  notes: RevisionNote[];
  subjects: Subject[];
  onSaveNote: (note: RevisionNote) => void;
  onToggleImportant: (id: string) => void;
  onDeleteNote: (note: RevisionNote) => void;
}

export function NotesSubView({
  notes,
  subjects,
  onSaveNote,
  onToggleImportant,
  onDeleteNote,
}: NotesSubViewProps) {
  const [subjectFilter, setSubjectFilter] = useState<string>('all');
  const [onlyImportant, setOnlyImportant] = useState(false);
  const [search, setSearch] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingNote, setEditingNote] = useState<RevisionNote | null>(null);
  const [subjectName, setSubjectName] = useState(subjects[0]?.name || 'General');
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [isImportantTopic, setIsImportantTopic] = useState(false);
  const [formError, setFormError] = useState('');

  const availableSubjects = Array.from(
    new Set([
      ...subjects.map((s) => s.name),
      ...notes.map((n) => n.subjectName),
      'General',
    ])
  );

  function openAdd() {
    setEditingNote(null);
    setSubjectName(subjects[0]?.name || 'General');
    setTitle('');
    setContent('');
    setIsImportantTopic(false);
    setFormError('');
    setModalOpen(true);
  }

  function openEdit(note: RevisionNote) {
    setEditingNote(note);
    setSubjectName(note.subjectName);
    setTitle(note.title);
    setContent(note.content);
    setIsImportantTopic(note.isImportantTopic);
    setFormError('');
    setModalOpen(true);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) {
      setFormError('Please provide a note or revision topic title.');
      return;
    }
    if (!content.trim()) {
      setFormError('Please enter revision points or formula notes.');
      return;
    }

    onSaveNote({
      id: editingNote ? editingNote.id : uid('note'),
      subjectName: subjectName.trim() || 'General',
      title: title.trim(),
      content: content.trim(),
      isImportantTopic,
      updatedAt: formatLocalDate(new Date()),
    });
    setModalOpen(false);
  }

  const filtered = notes.filter((note) => {
    if (subjectFilter !== 'all' && note.subjectName !== subjectFilter) return false;
    if (onlyImportant && !note.isImportantTopic) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        note.title.toLowerCase().includes(q) ||
        note.content.toLowerCase().includes(q) ||
        note.subjectName.toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={subjectFilter}
            onChange={(e) => setSubjectFilter(e.target.value)}
            aria-label="Filter notes by subject"
            className="min-h-[44px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-800 dark:text-slate-100"
          >
            <option value="all">All Subjects ({notes.length})</option>
            {availableSubjects.map((sub) => (
              <option key={sub} value={sub}>
                {sub}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setOnlyImportant((v) => !v)}
            className={`min-h-[44px] px-3.5 py-2 rounded-xl border text-xs font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap ${
              onlyImportant
                ? 'border-amber-500 bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300'
                : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300'
            }`}
          >
            <Star className={`w-3.5 h-3.5 ${onlyImportant ? 'fill-amber-500 text-amber-500' : ''}`} />
            Key Topics Only
          </button>
        </div>

        <div className="flex items-center gap-2">
          <div className="relative flex-1 sm:w-52">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search notes..."
              aria-label="Search revision notes"
              className="w-full min-h-[44px] pl-9 pr-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-slate-100"
            />
          </div>
          <button
            type="button"
            onClick={openAdd}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-sm font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            Add Note
          </button>
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<FileText className="w-6 h-6" />}
          title={notes.length === 0 ? 'No revision notes yet' : 'No matching notes'}
          description="Save subject-wise formulas, derivations, definitions, and high-weightage revision topics for quick last-minute review."
          actionLabel={notes.length === 0 ? 'Create First Note' : 'Reset Filters'}
          onAction={
            notes.length === 0
              ? openAdd
              : () => {
                  setSubjectFilter('all');
                  setOnlyImportant(false);
                  setSearch('');
                }
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((note) => (
            <article
              key={note.id}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 flex flex-col justify-between gap-3"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      <span className="font-medium text-blue-700 dark:text-blue-400">
                        {note.subjectName}
                      </span>
                      <span aria-hidden="true"> · </span>
                      <span>Updated {formatShortDate(note.updatedAt)}</span>
                      {note.isImportantTopic && (
                        <>
                          <span aria-hidden="true"> · </span>
                          <span className="text-amber-700 dark:text-amber-400 font-medium">
                            Key Revision Topic
                          </span>
                        </>
                      )}
                    </p>
                    <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100 mt-1">
                      {note.title}
                    </h3>
                  </div>

                  <div className="flex items-center gap-0.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => onToggleImportant(note.id)}
                      aria-label={
                        note.isImportantTopic ? 'Remove key topic flag' : 'Mark as key topic'
                      }
                      className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-xl text-slate-400 hover:text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-950/30"
                    >
                      <Star
                        className={`w-4 h-4 ${
                          note.isImportantTopic ? 'fill-amber-500 text-amber-500' : ''
                        }`}
                      />
                    </button>
                    <button
                      type="button"
                      onClick={() => openEdit(note)}
                      aria-label={`Edit ${note.title}`}
                      className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-xl text-slate-400 hover:text-blue-700 dark:hover:text-blue-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteNote(note)}
                      aria-label={`Delete ${note.title}`}
                      className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-xl text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <p className="text-sm text-slate-600 dark:text-slate-300 mt-3 whitespace-pre-wrap leading-relaxed">
                  {note.content}
                </p>
              </div>
            </article>
          ))}
        </div>
      )}

      <ModalSheet
        open={modalOpen}
        title={editingNote ? 'Edit Revision Note' : 'New Revision Note'}
        subtitle="Organize formulas, key definitions, and high-yield exam topics by subject"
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
              Subject
            </label>
            <select
              value={subjectName}
              onChange={(e) => setSubjectName(e.target.value)}
              className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-slate-100"
            >
              {availableSubjects.map((sub) => (
                <option key={sub} value={sub}>
                  {sub}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Topic / Note Title *
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Wave Optics – Young's Double Slit Formulae"
              className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-slate-100"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Revision Summary / Key Points *
            </label>
            <textarea
              rows={5}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Write key formulas, common mistakes, or NCERT page references..."
              className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-slate-100"
            />
          </div>

          <label className="flex items-center gap-3 min-h-[44px] cursor-pointer">
            <input
              type="checkbox"
              checked={isImportantTopic}
              onChange={(e) => setIsImportantTopic(e.target.checked)}
              className="w-4 h-4 rounded accent-amber-600"
            />
            <span className="text-sm text-slate-700 dark:text-slate-300">
              Mark as high-priority revision topic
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
              {editingNote ? 'Save Note' : 'Save Topic'}
            </button>
          </div>
        </form>
      </ModalSheet>
    </div>
  );
}
