import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bell,
  BookOpenCheck,
  CalendarDays,
  GraduationCap,
  LayoutDashboard,
  ListChecks,
  Timer,
  User,
} from 'lucide-react';
import {
  BoardMateState,
  Chapter,
  Exam,
  ExamSubTab,
  ImportantDate,
  MainTab,
  NotificationSettings,
  ProfileSubTab,
  RevisionNote,
  StudentProfile,
  StudySessionLog,
  StudySubTab,
  StudyTask,
  Subject,
} from './types/boardmate';
import {
  buildPresetData,
  CbsePresetBundle,
  createEmptyState,
  createStarterState,
  formatLocalDate,
  uid,
} from './data/cbsePresets';
import {
  generateDailyStudyTasks,
  generateSmartAlerts,
} from './utils/planner';
import { loadBoardMateState, saveBoardMateState } from './utils/storage';
import {
  computeDueReminders,
  playChimeSound,
  sendBrowserNotification,
} from './utils/reminders';
import { DashboardView } from './components/DashboardView';
import { ExamsHub } from './components/ExamsHub';
import { StudyHub } from './components/StudyHub';
import { CalendarView } from './components/CalendarView';
import { ProfileHub } from './components/ProfileHub';
import { ConfirmDialog } from './components/ConfirmDialog';
import {
  PomodoroPhase,
  PomodoroRuntimeState,
} from './components/PomodoroSubView';

interface PendingConfirmation {
  title: string;
  message: string;
  confirmLabel: string;
  onConfirm: () => void;
}

export default function App() {
  const [state, setState] = useState<BoardMateState>(() => loadBoardMateState());
  const [now, setNow] = useState<Date>(() => new Date());

  const [activeTab, setActiveTab] = useState<MainTab>('dashboard');
  const [examSubTab, setExamSubTab] = useState<ExamSubTab>('exams');
  const [studySubTab, setStudySubTab] = useState<StudySubTab>('plan');
  const [profileSubTab, setProfileSubTab] = useState<ProfileSubTab>('overview');

  const [externalOpenAddExam, setExternalOpenAddExam] = useState(false);
  const [externalOpenPreset, setExternalOpenPreset] = useState(false);

  const [toast, setToast] = useState<string>('');
  const [confirmState, setConfirmState] = useState<PendingConfirmation | null>(null);

  // Persistent Pomodoro runtime across tab switches
  const [pomodoroRuntime, setPomodoroRuntime] = useState<PomodoroRuntimeState>(() => ({
    phase: 'focus',
    secondsLeft: state.pomodoro.focusMinutes * 60,
    running: false,
    completedFocusCount: 0,
    selectedSubject: state.subjects[0]?.name || 'General',
  }));

  const toastTimerRef = useRef<number | null>(null);
  function showToast(message: string) {
    setToast(message);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(''), 3200);
  }

  // Persist every state update to localStorage
  useEffect(() => {
    const ok = saveBoardMateState(state);
    if (!ok) {
      showToast('Storage quota reached; unable to save latest change.');
    }
  }, [state]);

  // Apply light/dark theme class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (state.profile.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [state.profile.theme]);

  // 1-second real-time clock for live exam countdowns
  useEffect(() => {
    const interval = window.setInterval(() => {
      setNow(new Date());
    }, 1000);
    return () => window.clearInterval(interval);
  }, []);

  // Pomodoro background tick
  useEffect(() => {
    if (!pomodoroRuntime.running) return;
    const interval = window.setInterval(() => {
      setPomodoroRuntime((prev) => {
        if (!prev.running) return prev;
        if (prev.secondsLeft > 1) {
          return { ...prev, secondsLeft: prev.secondsLeft - 1 };
        }

        // Phase completed!
        if (state.pomodoro.soundEnabled) {
          playChimeSound();
        }

        if (prev.phase === 'focus') {
          const nextCount = prev.completedFocusCount + 1;
          const loggedMinutes = state.pomodoro.focusMinutes;
          const todayStr = formatLocalDate(new Date());

          setState((curr) => ({
            ...curr,
            studyLogs: [
              ...curr.studyLogs,
              {
                id: uid('log'),
                date: todayStr,
                subjectName: prev.selectedSubject,
                minutes: loggedMinutes,
                type: 'pomodoro',
                timestamp: new Date().toISOString(),
              },
            ],
          }));

          const isLong = nextCount % state.pomodoro.sessionsBeforeLongBreak === 0;
          const nextPhase: PomodoroPhase = isLong ? 'longBreak' : 'shortBreak';
          const nextSecs =
            (isLong ? state.pomodoro.longBreakMinutes : state.pomodoro.shortBreakMinutes) * 60;

          sendBrowserNotification(
            'Focus Session Complete',
            `Logged ${loggedMinutes} min for ${prev.selectedSubject}. Time for a break!`
          );
          showToast(`Focus complete! Logged ${loggedMinutes}m to ${prev.selectedSubject}.`);

          return {
            ...prev,
            phase: nextPhase,
            secondsLeft: nextSecs,
            running: false,
            completedFocusCount: nextCount,
          };
        } else {
          sendBrowserNotification('Break Complete', 'Ready for your next focus session?');
          showToast('Break finished! Ready for next focus block.');
          return {
            ...prev,
            phase: 'focus',
            secondsLeft: state.pomodoro.focusMinutes * 60,
            running: false,
          };
        }
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [
    pomodoroRuntime.running,
    state.pomodoro.focusMinutes,
    state.pomodoro.shortBreakMinutes,
    state.pomodoro.longBreakMinutes,
    state.pomodoro.sessionsBeforeLongBreak,
    state.pomodoro.soundEnabled,
  ]);

  const smartAlerts = useMemo(() => generateSmartAlerts(state, now), [state, now]);
  const dueReminders = useMemo(() => computeDueReminders(state, now), [state, now]);

  function handleNavigate(tab: MainTab, subTab?: ExamSubTab | StudySubTab) {
    setActiveTab(tab);
    if (tab === 'exams' && subTab) {
      setExamSubTab(subTab as ExamSubTab);
    }
    if (tab === 'study' && subTab) {
      setStudySubTab(subTab as StudySubTab);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  // Exam CRUD
  function handleSaveExam(exam: Exam) {
    setState((prev) => {
      const exists = prev.exams.some((e) => e.id === exam.id);
      return {
        ...prev,
        exams: exists
          ? prev.exams.map((e) => (e.id === exam.id ? exam : e))
          : [...prev.exams, exam],
      };
    });
    showToast(`Saved ${exam.subject} exam.`);
  }

  function handleDeleteExam(exam: Exam) {
    setConfirmState({
      title: 'Delete Exam',
      message: `Remove "${exam.subject}" (${exam.date}) from your exam timetable?`,
      confirmLabel: 'Delete Exam',
      onConfirm: () => {
        setState((prev) => ({
          ...prev,
          exams: prev.exams.filter((e) => e.id !== exam.id),
        }));
        showToast(`Deleted ${exam.subject}.`);
      },
    });
  }

  function handleApplyPreset(preset: CbsePresetBundle, mode: 'replace' | 'merge') {
    const built = buildPresetData(preset, now);
    setState((prev) => {
      let nextExams: Exam[];
      let nextSubjects: Subject[];
      let nextDates: ImportantDate[];

      if (mode === 'replace') {
        nextExams = built.exams;
        nextSubjects = built.subjects;
        nextDates = built.importantDates;
      } else {
        const existingExamNames = new Set(prev.exams.map((e) => e.subject.toLowerCase()));
        const existingSubjectNames = new Set(prev.subjects.map((s) => s.name.toLowerCase()));
        const existingDateTitles = new Set(prev.importantDates.map((d) => d.title.toLowerCase()));

        nextExams = [
          ...prev.exams,
          ...built.exams.filter((e) => !existingExamNames.has(e.subject.toLowerCase())),
        ];
        nextSubjects = [
          ...prev.subjects,
          ...built.subjects.filter((s) => !existingSubjectNames.has(s.name.toLowerCase())),
        ];
        nextDates = [
          ...prev.importantDates,
          ...built.importantDates.filter((d) => !existingDateTitles.has(d.title.toLowerCase())),
        ];
      }

      const nextState: BoardMateState = {
        ...prev,
        profile: {
          ...prev.profile,
          grade: preset.grade,
          board: 'CBSE',
          stream: preset.stream,
        },
        exams: nextExams,
        subjects: nextSubjects,
        importantDates: nextDates,
      };

      const todayStr = formatLocalDate(now);
      const existingCustom = prev.studyTasks.filter(
        (t) => t.date !== todayStr || t.source === 'custom'
      );
      const regenerated = generateDailyStudyTasks(nextState, todayStr);
      nextState.studyTasks = [...existingCustom, ...regenerated];

      return nextState;
    });
    showToast(`Applied ${preset.label}.`);
  }

  // Important Dates CRUD
  function handleSaveDate(item: ImportantDate) {
    setState((prev) => {
      const exists = prev.importantDates.some((d) => d.id === item.id);
      return {
        ...prev,
        importantDates: exists
          ? prev.importantDates.map((d) => (d.id === item.id ? item : d))
          : [...prev.importantDates, item],
      };
    });
    showToast(`Saved "${item.title}".`);
  }

  function handleToggleDate(id: string) {
    setState((prev) => ({
      ...prev,
      importantDates: prev.importantDates.map((d) =>
        d.id === id ? { ...d, completed: !d.completed } : d
      ),
    }));
  }

  function handleDeleteDate(item: ImportantDate) {
    setConfirmState({
      title: 'Delete Important Date',
      message: `Remove "${item.title}" from your important dates?`,
      confirmLabel: 'Delete Date',
      onConfirm: () => {
        setState((prev) => ({
          ...prev,
          importantDates: prev.importantDates.filter((d) => d.id !== item.id),
        }));
        showToast('Important date deleted.');
      },
    });
  }

  // Subjects & Chapters CRUD
  function handleSaveSubject(subject: Subject) {
    setState((prev) => {
      const exists = prev.subjects.some((s) => s.id === subject.id);
      return {
        ...prev,
        subjects: exists
          ? prev.subjects.map((s) => (s.id === subject.id ? subject : s))
          : [...prev.subjects, subject],
      };
    });
    showToast(`Saved subject ${subject.name}.`);
  }

  function handleDeleteSubject(subject: Subject) {
    setConfirmState({
      title: 'Delete Subject',
      message: `Delete "${subject.name}" and all ${subject.chapters.length} of its chapters?`,
      confirmLabel: 'Delete Subject',
      onConfirm: () => {
        setState((prev) => ({
          ...prev,
          subjects: prev.subjects.filter((s) => s.id !== subject.id),
        }));
        showToast(`Deleted ${subject.name}.`);
      },
    });
  }

  function handleSaveChapter(subjectId: string, chapter: Chapter) {
    setState((prev) => ({
      ...prev,
      subjects: prev.subjects.map((sub) => {
        if (sub.id !== subjectId) return sub;
        const exists = sub.chapters.some((c) => c.id === chapter.id);
        return {
          ...sub,
          chapters: exists
            ? sub.chapters.map((c) => (c.id === chapter.id ? chapter : c))
            : [...sub.chapters, chapter],
        };
      }),
    }));
    showToast(`Saved chapter "${chapter.title}".`);
  }

  function handleToggleChapter(subjectId: string, chapterId: string) {
    const todayStr = formatLocalDate(now);
    setState((prev) => ({
      ...prev,
      subjects: prev.subjects.map((sub) => {
        if (sub.id !== subjectId) return sub;
        return {
          ...sub,
          chapters: sub.chapters.map((ch) =>
            ch.id === chapterId
              ? {
                  ...ch,
                  completed: !ch.completed,
                  completedAt: !ch.completed ? todayStr : undefined,
                }
              : ch
          ),
        };
      }),
    }));
  }

  function handleDeleteChapter(subjectId: string, chapter: Chapter) {
    setConfirmState({
      title: 'Delete Chapter',
      message: `Remove "${chapter.title}" from syllabus tracking?`,
      confirmLabel: 'Delete Chapter',
      onConfirm: () => {
        setState((prev) => ({
          ...prev,
          subjects: prev.subjects.map((sub) =>
            sub.id === subjectId
              ? { ...sub, chapters: sub.chapters.filter((c) => c.id !== chapter.id) }
              : sub
          ),
        }));
        showToast('Chapter deleted.');
      },
    });
  }

  // Notes CRUD
  function handleSaveNote(note: RevisionNote) {
    setState((prev) => {
      const exists = prev.notes.some((n) => n.id === note.id);
      return {
        ...prev,
        notes: exists
          ? prev.notes.map((n) => (n.id === note.id ? note : n))
          : [note, ...prev.notes],
      };
    });
    showToast('Revision note saved.');
  }

  function handleToggleImportantNote(id: string) {
    setState((prev) => ({
      ...prev,
      notes: prev.notes.map((n) =>
        n.id === id ? { ...n, isImportantTopic: !n.isImportantTopic } : n
      ),
    }));
  }

  function handleDeleteNote(note: RevisionNote) {
    setConfirmState({
      title: 'Delete Revision Note',
      message: `Delete "${note.title}"?`,
      confirmLabel: 'Delete Note',
      onConfirm: () => {
        setState((prev) => ({
          ...prev,
          notes: prev.notes.filter((n) => n.id !== note.id),
        }));
        showToast('Note deleted.');
      },
    });
  }

  // Study Plan CRUD
  function handleRegeneratePlan(dateStr: string) {
    setState((prev) => {
      const preserved = prev.studyTasks.filter(
        (t) => t.date !== dateStr || t.source === 'custom'
      );
      const fresh = generateDailyStudyTasks(prev, dateStr);
      return {
        ...prev,
        studyTasks: [...preserved, ...fresh],
      };
    });
    showToast('Daily study plan updated from your exams & pending chapters.');
  }

  function handleSaveTask(task: StudyTask) {
    setState((prev) => {
      const exists = prev.studyTasks.some((t) => t.id === task.id);
      return {
        ...prev,
        studyTasks: exists
          ? prev.studyTasks.map((t) => (t.id === task.id ? task : t))
          : [...prev.studyTasks, task],
      };
    });
    showToast('Study task saved.');
  }

  function handleToggleTask(taskId: string) {
    const todayStr = formatLocalDate(now);
    setState((prev) => {
      const target = prev.studyTasks.find((t) => t.id === taskId);
      if (!target) return prev;
      const markingDone = !target.completed;

      const updatedTasks = prev.studyTasks.map((t) =>
        t.id === taskId
          ? {
              ...t,
              completed: markingDone,
              completedAt: markingDone ? todayStr : undefined,
            }
          : t
      );

      // Log study minutes when marking a task complete
      const nextLogs = markingDone
        ? [
            ...prev.studyLogs,
            {
              id: uid('log_task'),
              date: target.date,
              subjectName: target.subjectName,
              minutes: target.durationMinutes,
              type: 'task' as const,
              timestamp: new Date().toISOString(),
            },
          ]
        : prev.studyLogs;

      return {
        ...prev,
        studyTasks: updatedTasks,
        studyLogs: nextLogs,
      };
    });
  }

  function handleDeleteTask(task: StudyTask) {
    setConfirmState({
      title: 'Delete Study Task',
      message: `Remove "${task.title}" from your study plan?`,
      confirmLabel: 'Delete Task',
      onConfirm: () => {
        setState((prev) => ({
          ...prev,
          studyTasks: prev.studyTasks.filter((t) => t.id !== task.id),
        }));
        showToast('Task deleted.');
      },
    });
  }

  // Pomodoro handlers
  function handlePomodoroToggleRun() {
    setPomodoroRuntime((prev) => ({ ...prev, running: !prev.running }));
  }

  function handlePomodoroReset() {
    setPomodoroRuntime((prev) => {
      const secs =
        prev.phase === 'focus'
          ? state.pomodoro.focusMinutes * 60
          : prev.phase === 'shortBreak'
          ? state.pomodoro.shortBreakMinutes * 60
          : state.pomodoro.longBreakMinutes * 60;
      return { ...prev, running: false, secondsLeft: secs };
    });
  }

  function handlePomodoroSwitchPhase(phase: PomodoroPhase) {
    const secs =
      phase === 'focus'
        ? state.pomodoro.focusMinutes * 60
        : phase === 'shortBreak'
        ? state.pomodoro.shortBreakMinutes * 60
        : state.pomodoro.longBreakMinutes * 60;
    setPomodoroRuntime((prev) => ({
      ...prev,
      phase,
      secondsLeft: secs,
      running: false,
    }));
  }

  function handlePomodoroSkipPhase() {
    setPomodoroRuntime((prev) => {
      const nextPhase: PomodoroPhase =
        prev.phase === 'focus'
          ? (prev.completedFocusCount + 1) % state.pomodoro.sessionsBeforeLongBreak === 0
            ? 'longBreak'
            : 'shortBreak'
          : 'focus';
      const nextSecs =
        nextPhase === 'focus'
          ? state.pomodoro.focusMinutes * 60
          : nextPhase === 'shortBreak'
          ? state.pomodoro.shortBreakMinutes * 60
          : state.pomodoro.longBreakMinutes * 60;
      return {
        ...prev,
        phase: nextPhase,
        secondsLeft: nextSecs,
        running: false,
      };
    });
  }

  function handlePomodoroUpdateSettings(next: BoardMateState['pomodoro']) {
    setState((prev) => ({ ...prev, pomodoro: next }));
    setPomodoroRuntime((prev) => {
      if (prev.running) return prev;
      const secs =
        prev.phase === 'focus'
          ? next.focusMinutes * 60
          : prev.phase === 'shortBreak'
          ? next.shortBreakMinutes * 60
          : next.longBreakMinutes * 60;
      return { ...prev, secondsLeft: secs };
    });
  }

  // Backup / Reset handlers
  function handleImportState(jsonString: string) {
    try {
      const parsed = JSON.parse(jsonString) as Partial<BoardMateState>;
      if (!parsed || typeof parsed !== 'object' || !parsed.profile) {
        showToast('Invalid backup file format.');
        return;
      }
      const empty = createEmptyState();
      setState({
        version: 1,
        profile: { ...empty.profile, ...parsed.profile },
        exams: Array.isArray(parsed.exams) ? parsed.exams : [],
        importantDates: Array.isArray(parsed.importantDates) ? parsed.importantDates : [],
        subjects: Array.isArray(parsed.subjects) ? parsed.subjects : [],
        studyTasks: Array.isArray(parsed.studyTasks) ? parsed.studyTasks : [],
        notes: Array.isArray(parsed.notes) ? parsed.notes : [],
        studyLogs: Array.isArray(parsed.studyLogs) ? parsed.studyLogs : [],
        pomodoro: { ...empty.pomodoro, ...(parsed.pomodoro || {}) },
        notifications: { ...empty.notifications, ...(parsed.notifications || {}) },
      });
      showToast('Backup restored successfully.');
    } catch {
      showToast('Could not parse backup JSON file.');
    }
  }

  function handleResetSampleData() {
    setConfirmState({
      title: 'Restore Sample CBSE Data',
      message: 'This will replace your current schedule and subjects with the sample CBSE Class 12 planner.',
      confirmLabel: 'Restore Sample',
      onConfirm: () => {
        const fresh = createStarterState(new Date());
        fresh.studyTasks = generateDailyStudyTasks(fresh, formatLocalDate(new Date()));
        setState(fresh);
        showToast('Sample CBSE data restored.');
      },
    });
  }

  function handleClearAllData() {
    setConfirmState({
      title: 'Clear All Data',
      message: 'This permanently deletes all exams, dates, chapters, notes, and study logs from this device.',
      confirmLabel: 'Clear Everything',
      onConfirm: () => {
        setState((prev) => createEmptyState(prev.profile));
        showToast('All planner data cleared.');
      },
    });
  }

  const navItems: Array<{
    id: MainTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'exams', label: 'Exams', icon: BookOpenCheck },
    { id: 'study', label: 'Study Plan', icon: ListChecks },
    { id: 'calendar', label: 'Calendar', icon: CalendarDays },
    { id: 'profile', label: 'Profile', icon: User },
  ];

  const pomodoroMins = String(Math.floor(pomodoroRuntime.secondsLeft / 60)).padStart(2, '0');
  const pomodoroSecs = String(pomodoroRuntime.secondsLeft % 60).padStart(2, '0');

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex">
      {/* Desktop Sidebar Navigation */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 lg:left-0 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 z-30">
        <div className="px-6 py-5 border-b border-slate-100 dark:border-slate-800 flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-blue-700 text-white flex items-center justify-center shrink-0">
            <GraduationCap className="w-5 h-5" />
          </div>
          <span className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap">
            BoardMate
          </span>
        </div>

        <nav className="flex-1 p-4 space-y-1.5" aria-label="Main navigation">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavigate(item.id)}
                className={`w-full min-h-[44px] px-3.5 py-2.5 rounded-xl text-sm font-medium flex items-center gap-3 transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-400 font-semibold'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                <Icon className="w-5 h-5 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Live Pomodoro / Reminders Footer Strip in Sidebar */}
        <div className="p-4 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
          {pomodoroRuntime.running && (
            <button
              type="button"
              onClick={() => handleNavigate('study', 'pomodoro')}
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-blue-700 text-white text-xs font-medium flex items-center justify-between"
            >
              <span className="inline-flex items-center gap-1.5">
                <Timer className="w-4 h-4" />
                Focus Timer
              </span>
              <span className="font-mono-nums font-bold">
                {pomodoroMins}:{pomodoroSecs}
              </span>
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              setActiveTab('profile');
              setProfileSubTab('notifications');
            }}
            className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center justify-between"
          >
            <span className="inline-flex items-center gap-2">
              <Bell className="w-4 h-4 text-blue-700 dark:text-blue-400" />
              Reminders
            </span>
            <span className="font-mono-nums font-semibold">{dueReminders.length}</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        {/* Mobile Scrollable Top Brand Row (non-sticky so fixed bottom nav stays well under 15% cap) */}
        <header className="lg:hidden flex items-center justify-between gap-4 px-4 py-3 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <div className="flex items-center gap-2 shrink-0">
            <div className="w-8 h-8 rounded-lg bg-blue-700 text-white flex items-center justify-center">
              <GraduationCap className="w-4 h-4" />
            </div>
            <span className="font-display text-base font-bold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap">
              BoardMate
            </span>
          </div>

          <div className="flex items-center gap-2">
            {pomodoroRuntime.running && (
              <button
                type="button"
                onClick={() => handleNavigate('study', 'pomodoro')}
                className="min-h-[36px] px-2.5 py-1 rounded-lg bg-blue-700 text-white text-xs font-mono-nums font-semibold inline-flex items-center gap-1"
              >
                <Timer className="w-3.5 h-3.5" />
                {pomodoroMins}:{pomodoroSecs}
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setActiveTab('profile');
                setProfileSubTab('notifications');
              }}
              aria-label="View reminders"
              className="min-h-[40px] px-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5"
            >
              <Bell className="w-4 h-4 text-blue-700 dark:text-blue-400" />
              <span className="font-mono-nums">{dueReminders.length}</span>
            </button>
          </div>
        </header>

        <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 pb-24 lg:pb-10">
          {activeTab === 'dashboard' && (
            <DashboardView
              state={state}
              now={now}
              alerts={smartAlerts}
              onDismissAlert={(id) =>
                setState((prev) => ({
                  ...prev,
                  notifications: {
                    ...prev.notifications,
                    dismissedAlertIds: [...prev.notifications.dismissedAlertIds, id],
                  },
                }))
              }
              onNavigate={handleNavigate}
              onToggleTask={handleToggleTask}
              onOpenExamModal={() => {
                setActiveTab('exams');
                setExamSubTab('exams');
                setExternalOpenAddExam(true);
              }}
              onOpenPresetModal={() => {
                setActiveTab('exams');
                setExamSubTab('exams');
                setExternalOpenPreset(true);
              }}
            />
          )}

          {activeTab === 'exams' && (
            <ExamsHub
              state={state}
              now={now}
              activeSubTab={examSubTab}
              onSubTabChange={setExamSubTab}
              onSaveExam={handleSaveExam}
              onDeleteExam={handleDeleteExam}
              onApplyPreset={handleApplyPreset}
              onSaveDate={handleSaveDate}
              onToggleDate={handleToggleDate}
              onDeleteDate={handleDeleteDate}
              onSaveSubject={handleSaveSubject}
              onDeleteSubject={handleDeleteSubject}
              onSaveChapter={handleSaveChapter}
              onToggleChapter={handleToggleChapter}
              onDeleteChapter={handleDeleteChapter}
              onSaveNote={handleSaveNote}
              onToggleImportantNote={handleToggleImportantNote}
              onDeleteNote={handleDeleteNote}
              externalOpenAddExam={externalOpenAddExam}
              onConsumeExternalOpenAddExam={() => setExternalOpenAddExam(false)}
              externalOpenPreset={externalOpenPreset}
              onConsumeExternalOpenPreset={() => setExternalOpenPreset(false)}
            />
          )}

          {activeTab === 'study' && (
            <StudyHub
              state={state}
              now={now}
              activeSubTab={studySubTab}
              onSubTabChange={setStudySubTab}
              onRegeneratePlan={handleRegeneratePlan}
              onSaveTask={handleSaveTask}
              onToggleTask={handleToggleTask}
              onDeleteTask={handleDeleteTask}
              pomodoroRuntime={pomodoroRuntime}
              onPomodoroToggleRun={handlePomodoroToggleRun}
              onPomodoroReset={handlePomodoroReset}
              onPomodoroSkipPhase={handlePomodoroSkipPhase}
              onPomodoroSwitchPhase={handlePomodoroSwitchPhase}
              onPomodoroChangeSubject={(subjectName) =>
                setPomodoroRuntime((prev) => ({ ...prev, selectedSubject: subjectName }))
              }
              onPomodoroUpdateSettings={handlePomodoroUpdateSettings}
              onAddManualLog={(log: StudySessionLog) => {
                setState((prev) => ({
                  ...prev,
                  studyLogs: [...prev.studyLogs, log],
                }));
                showToast(`Logged ${log.minutes} min to ${log.subjectName}.`);
              }}
            />
          )}

          {activeTab === 'calendar' && (
            <CalendarView state={state} now={now} onExportToast={showToast} />
          )}

          {activeTab === 'profile' && (
            <ProfileHub
              state={state}
              now={now}
              activeSubTab={profileSubTab}
              dueReminders={dueReminders}
              onSubTabChange={setProfileSubTab}
              onUpdateProfile={(profile: StudentProfile) =>
                setState((prev) => ({ ...prev, profile }))
              }
              onUpdateNotifications={(notifications: NotificationSettings) =>
                setState((prev) => ({ ...prev, notifications }))
              }
              onImportState={handleImportState}
              onResetSampleData={handleResetSampleData}
              onClearAllData={handleClearAllData}
              onToast={showToast}
            />
          )}
        </main>
      </div>

      {/* Mobile Bottom Navigation Bar (5 destinations: Dashboard, Exams, Study Plan, Calendar, Profile) */}
      <nav
        aria-label="Bottom navigation"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 pb-safe"
      >
        <div className="grid grid-cols-5 items-center h-15">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavigate(item.id)}
                className={`min-h-[48px] flex flex-col items-center justify-center gap-0.5 px-1 transition-colors ${
                  active
                    ? 'text-blue-700 dark:text-blue-400'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="text-[10px] font-semibold tracking-tight whitespace-nowrap">
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Non-intrusive Toast Notification */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 lg:bottom-6 right-4 left-4 sm:left-auto sm:max-w-sm z-50 bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-xs font-medium px-4 py-3 rounded-xl shadow-lg"
        >
          {toast}
        </div>
      )}

      {/* Confirmation Modal for Delete / Destructive Actions */}
      <ConfirmDialog
        open={Boolean(confirmState)}
        title={confirmState?.title || ''}
        message={confirmState?.message || ''}
        confirmLabel={confirmState?.confirmLabel || 'Confirm'}
        onConfirm={() => confirmState?.onConfirm()}
        onCancel={() => setConfirmState(null)}
      />
    </div>
  );
}
