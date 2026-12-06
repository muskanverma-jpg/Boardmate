import {
  BoardMateState,
  Chapter,
  Exam,
  ExamSubTab,
  ImportantDate,
  RevisionNote,
  Subject,
} from '../types/boardmate';
import { CbsePresetBundle } from '../data/cbsePresets';
import { ExamsSubView } from './ExamsSubView';
import { DatesSubView } from './DatesSubView';
import { SyllabusSubView } from './SyllabusSubView';
import { NotesSubView } from './NotesSubView';

interface ExamsHubProps {
  state: BoardMateState;
  now: Date;
  activeSubTab: ExamSubTab;
  onSubTabChange: (tab: ExamSubTab) => void;
  onSaveExam: (exam: Exam) => void;
  onDeleteExam: (exam: Exam) => void;
  onApplyPreset: (preset: CbsePresetBundle, mode: 'replace' | 'merge') => void;
  onSaveDate: (item: ImportantDate) => void;
  onToggleDate: (id: string) => void;
  onDeleteDate: (item: ImportantDate) => void;
  onSaveSubject: (subject: Subject) => void;
  onDeleteSubject: (subject: Subject) => void;
  onSaveChapter: (subjectId: string, chapter: Chapter) => void;
  onToggleChapter: (subjectId: string, chapterId: string) => void;
  onDeleteChapter: (subjectId: string, chapter: Chapter) => void;
  onSaveNote: (note: RevisionNote) => void;
  onToggleImportantNote: (id: string) => void;
  onDeleteNote: (note: RevisionNote) => void;
  externalOpenAddExam: boolean;
  onConsumeExternalOpenAddExam: () => void;
  externalOpenPreset: boolean;
  onConsumeExternalOpenPreset: () => void;
}

export function ExamsHub({
  state,
  now,
  activeSubTab,
  onSubTabChange,
  onSaveExam,
  onDeleteExam,
  onApplyPreset,
  onSaveDate,
  onToggleDate,
  onDeleteDate,
  onSaveSubject,
  onDeleteSubject,
  onSaveChapter,
  onToggleChapter,
  onDeleteChapter,
  onSaveNote,
  onToggleImportantNote,
  onDeleteNote,
  externalOpenAddExam,
  onConsumeExternalOpenAddExam,
  externalOpenPreset,
  onConsumeExternalOpenPreset,
}: ExamsHubProps) {
  const tabs: Array<{ id: ExamSubTab; label: string }> = [
    { id: 'exams', label: 'Board Exams' },
    { id: 'dates', label: 'Important Dates' },
    { id: 'syllabus', label: 'Subjects & Chapters' },
    { id: 'notes', label: 'Revision Notes' },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Exams &amp; Syllabus
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Manage board datesheets, milestones, NCERT chapters, and revision notes.
          </p>
        </div>

        <div className="inline-flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl overflow-x-auto max-w-full">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => onSubTabChange(t.id)}
              className={`min-h-[40px] px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                activeSubTab === t.id
                  ? 'bg-white dark:bg-slate-900 text-blue-700 dark:text-blue-400 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {activeSubTab === 'exams' && (
        <ExamsSubView
          exams={state.exams}
          now={now}
          onSaveExam={onSaveExam}
          onDeleteExam={onDeleteExam}
          onApplyPreset={onApplyPreset}
          externalOpenAdd={externalOpenAddExam}
          onConsumeExternalOpenAdd={onConsumeExternalOpenAddExam}
          externalOpenPreset={externalOpenPreset}
          onConsumeExternalOpenPreset={onConsumeExternalOpenPreset}
        />
      )}

      {activeSubTab === 'dates' && (
        <DatesSubView
          dates={state.importantDates}
          now={now}
          onSaveDate={onSaveDate}
          onToggleDate={onToggleDate}
          onDeleteDate={onDeleteDate}
        />
      )}

      {activeSubTab === 'syllabus' && (
        <SyllabusSubView
          subjects={state.subjects}
          now={now}
          onSaveSubject={onSaveSubject}
          onDeleteSubject={onDeleteSubject}
          onSaveChapter={onSaveChapter}
          onToggleChapter={onToggleChapter}
          onDeleteChapter={onDeleteChapter}
        />
      )}

      {activeSubTab === 'notes' && (
        <NotesSubView
          notes={state.notes}
          subjects={state.subjects}
          onSaveNote={onSaveNote}
          onToggleImportant={onToggleImportantNote}
          onDeleteNote={onDeleteNote}
        />
      )}
    </div>
  );
}
