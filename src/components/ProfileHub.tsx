import React, { useRef, useState } from 'react';
import {
  Bell,
  Download,
  Flame,
  GraduationCap,
  Moon,
  RotateCcw,
  Sun,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  BoardMateState,
  NotificationSettings,
  ProfileSubTab,
  StudentProfile,
} from '../types/boardmate';
import {
  calculateReadinessScore,
  calculateStudyStreak,
  getOverallProgress,
  getSubjectProgress,
} from '../utils/planner';
import {
  ActiveReminder,
  getBrowserPermissionStatus,
  requestBrowserNotificationPermission,
  sendBrowserNotification,
} from '../utils/reminders';
import { getSubjectColorClasses } from '../utils/storage';

interface ProfileHubProps {
  state: BoardMateState;
  now: Date;
  activeSubTab: ProfileSubTab;
  dueReminders: ActiveReminder[];
  onSubTabChange: (tab: ProfileSubTab) => void;
  onUpdateProfile: (profile: StudentProfile) => void;
  onUpdateNotifications: (settings: NotificationSettings) => void;
  onImportState: (jsonString: string) => void;
  onResetSampleData: () => void;
  onClearAllData: () => void;
  onToast: (msg: string) => void;
}

export function ProfileHub({
  state,
  now,
  activeSubTab,
  dueReminders,
  onSubTabChange,
  onUpdateProfile,
  onUpdateNotifications,
  onImportState,
  onResetSampleData,
  onClearAllData,
  onToast,
}: ProfileHubProps) {
  const [name, setName] = useState(state.profile.name);
  const [grade, setGrade] = useState(state.profile.grade);
  const [board, setBoard] = useState(state.profile.board);
  const [stream, setStream] = useState(state.profile.stream);
  const [targetPercentage, setTargetPercentage] = useState(
    String(state.profile.targetPercentage)
  );
  const [dailyHours, setDailyHours] = useState(String(state.profile.dailyStudyHoursGoal));
  const [profileError, setProfileError] = useState('');

  const [permissionStatus, setPermissionStatus] = useState(getBrowserPermissionStatus());
  const fileInputRef = useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    setName(state.profile.name);
    setGrade(state.profile.grade);
    setBoard(state.profile.board);
    setStream(state.profile.stream);
    setTargetPercentage(String(state.profile.targetPercentage));
    setDailyHours(String(state.profile.dailyStudyHoursGoal));
  }, [state.profile]);

  const readiness = calculateReadinessScore(state, now);
  const streak = calculateStudyStreak(state, now);
  const overall = getOverallProgress(state.subjects);
  const completedTasksCount = state.studyTasks.filter((t) => t.completed).length;

  function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) {
      setProfileError('Please enter your name.');
      return;
    }
    const pct = Number(targetPercentage);
    if (!Number.isFinite(pct) || pct < 33 || pct > 100) {
      setProfileError('Target percentage must be between 33 and 100.');
      return;
    }
    const hrs = Number(dailyHours);
    if (!Number.isFinite(hrs) || hrs < 0.5 || hrs > 16) {
      setProfileError('Daily study goal must be between 0.5 and 16 hours.');
      return;
    }

    setProfileError('');
    onUpdateProfile({
      ...state.profile,
      name: name.trim(),
      grade,
      board,
      stream,
      targetPercentage: pct,
      dailyStudyHoursGoal: hrs,
    });
    onToast('Student profile saved.');
  }

  async function handleEnableNotifications() {
    const result = await requestBrowserNotificationPermission();
    setPermissionStatus(result);
    if (result === 'granted') {
      onUpdateNotifications({
        ...state.notifications,
        browserNotificationsEnabled: true,
      });
      sendBrowserNotification(
        'BoardMate Reminders Active',
        'You will now receive exam and daily study reminders.'
      );
      onToast('Browser notifications enabled.');
    } else if (result === 'denied') {
      onToast('Browser notifications blocked by browser settings. In-app reminders remain active.');
    } else {
      onToast('Browser notifications are unavailable in this context; in-app reminders are active.');
    }
  }

  function handleTestNotification() {
    const sent = sendBrowserNotification(
      'BoardMate Study Reminder',
      `Stay on track for ${state.profile.targetPercentage}% in Class ${state.profile.grade}!`
    );
    if (sent) {
      onToast('Test browser notification sent.');
    } else {
      onToast('In-app reminder check: Notifications are working inside BoardMate.');
    }
  }

  function handleDownloadBackup() {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `boardmate-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    onToast('Backup JSON downloaded.');
  }

  function handleFileImport(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onImportState(reader.result);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  }

  const tabs: Array<{ id: ProfileSubTab; label: string }> = [
    { id: 'overview', label: 'Profile & Progress' },
    { id: 'notifications', label: 'Notifications' },
    { id: 'data', label: 'Backup & Data' },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Profile &amp; Settings
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Track readiness, customize study goals, manage notifications, and back up data.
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

      {activeSubTab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Student Profile Form */}
          <section className="lg:col-span-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Student Profile
              </h2>
              <button
                type="button"
                onClick={() =>
                  onUpdateProfile({
                    ...state.profile,
                    theme: state.profile.theme === 'dark' ? 'light' : 'dark',
                  })
                }
                aria-label="Toggle color theme"
                className="min-h-[40px] px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5"
              >
                {state.profile.theme === 'dark' ? (
                  <>
                    <Sun className="w-4 h-4 text-amber-400" />
                    Light Mode
                  </>
                ) : (
                  <>
                    <Moon className="w-4 h-4 text-slate-600" />
                    Dark Mode
                  </>
                )}
              </button>
            </div>

            <form onSubmit={handleSaveProfile} className="space-y-4">
              {profileError && (
                <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300">
                  {profileError}
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Full Name *
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-slate-100"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Class
                  </label>
                  <select
                    value={grade}
                    onChange={(e) => setGrade(e.target.value as StudentProfile['grade'])}
                    className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-slate-100"
                  >
                    <option value="10">Class 10</option>
                    <option value="11">Class 11</option>
                    <option value="12">Class 12</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Education Board
                  </label>
                  <select
                    value={board}
                    onChange={(e) => setBoard(e.target.value as StudentProfile['board'])}
                    className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-slate-100"
                  >
                    <option value="CBSE">CBSE</option>
                    <option value="ICSE">ICSE</option>
                    <option value="ISC">ISC</option>
                    <option value="State Board">State Board</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Stream
                </label>
                <select
                  value={stream}
                  onChange={(e) => setStream(e.target.value as StudentProfile['stream'])}
                  className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-slate-100"
                >
                  <option value="General (Class 10)">General (Class 10)</option>
                  <option value="Science (PCM)">Science (PCM)</option>
                  <option value="Science (PCB)">Science (PCB)</option>
                  <option value="Commerce">Commerce</option>
                  <option value="Humanities">Humanities</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Target Score (%)
                  </label>
                  <input
                    type="number"
                    min={33}
                    max={100}
                    value={targetPercentage}
                    onChange={(e) => setTargetPercentage(e.target.value)}
                    className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm font-mono-nums text-slate-900 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Daily Study Goal (hrs)
                  </label>
                  <input
                    type="number"
                    step={0.5}
                    min={0.5}
                    max={16}
                    value={dailyHours}
                    onChange={(e) => setDailyHours(e.target.value)}
                    className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm font-mono-nums text-slate-900 dark:text-slate-100"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full min-h-[44px] px-5 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-sm font-medium transition-colors"
              >
                Save Profile Settings
              </button>
            </form>
          </section>

          {/* Progress & Readiness Dashboard */}
          <section className="lg:col-span-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <div>
                <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                  Progress &amp; Readiness Dashboard
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Calculated from syllabus completion, streak, and deadlines
                </p>
              </div>
              <GraduationCap className="w-5 h-5 text-blue-700 dark:text-blue-400" />
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/70">
                <p className="text-xs text-slate-500 dark:text-slate-400">Readiness</p>
                <p className="text-2xl font-bold font-mono-nums text-slate-900 dark:text-slate-100 mt-1">
                  {readiness.score}%
                </p>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/70">
                <p className="text-xs text-slate-500 dark:text-slate-400">Study Streak</p>
                <p className="text-2xl font-bold font-mono-nums text-slate-900 dark:text-slate-100 mt-1 inline-flex items-center gap-1">
                  <Flame className="w-5 h-5 text-amber-600" />
                  {streak}d
                </p>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/70">
                <p className="text-xs text-slate-500 dark:text-slate-400">Tasks Done</p>
                <p className="text-2xl font-bold font-mono-nums text-slate-900 dark:text-slate-100 mt-1">
                  {completedTasksCount}
                </p>
              </div>
            </div>

            {/* Factor Breakdown */}
            <div className="space-y-3 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-slate-600 dark:text-slate-400">
                  Syllabus Completion ({overall.completedChapters}/{overall.totalChapters} chapters)
                </span>
                <span className="font-mono-nums font-semibold text-slate-900 dark:text-slate-100">
                  {readiness.syllabusFactor}%
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-600 dark:text-slate-400">
                  Daily Study Consistency
                </span>
                <span className="font-mono-nums font-semibold text-slate-900 dark:text-slate-100">
                  {readiness.consistencyFactor}%
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-600 dark:text-slate-400">
                  Deadline Discipline
                </span>
                <span className="font-mono-nums font-semibold text-slate-900 dark:text-slate-100">
                  {readiness.deadlineFactor}%
                </span>
              </div>
            </div>

            {/* Subject Breakdown */}
            <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-3">
              <h3 className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Subject-wise Syllabus Progress
              </h3>
              {state.subjects.length === 0 ? (
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  No subjects tracked yet.
                </p>
              ) : (
                state.subjects.map((sub) => {
                  const prog = getSubjectProgress(sub);
                  const cls = getSubjectColorClasses(sub.color);
                  return (
                    <div key={sub.id} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-slate-800 dark:text-slate-200">
                          {sub.name}
                        </span>
                        <span className="font-mono-nums text-slate-500 dark:text-slate-400">
                          {prog.completed}/{prog.total} · {prog.percent}%
                        </span>
                      </div>
                      <div className="h-1.5 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                        <div
                          className={`h-full ${cls.bar} rounded-full`}
                          style={{ width: `${prog.percent}%` }}
                        />
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </section>
        </div>
      )}

      {activeSubTab === 'notifications' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <section className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100 dark:border-slate-800">
              <div>
                <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                  Notification Preferences
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Browser permission:{' '}
                  <span className="font-medium capitalize text-slate-700 dark:text-slate-200">
                    {permissionStatus}
                  </span>
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleEnableNotifications}
                  className="min-h-[40px] px-3.5 py-2 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold whitespace-nowrap"
                >
                  {permissionStatus === 'granted' ? 'Permission Granted' : 'Enable Browser Alerts'}
                </button>
                <button
                  type="button"
                  onClick={handleTestNotification}
                  className="min-h-[40px] px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 whitespace-nowrap"
                >
                  Test Alert
                </button>
              </div>
            </div>

            <div className="space-y-4">
              {/* Exam Reminders */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 py-2 border-b border-slate-100 dark:border-slate-800">
                <div>
                  <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                    Board Exam Reminders
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Alert before upcoming board exams
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <select
                    value={state.notifications.examLeadDays}
                    onChange={(e) =>
                      onUpdateNotifications({
                        ...state.notifications,
                        examLeadDays: Number(e.target.value),
                      })
                    }
                    className="min-h-[40px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-800 dark:text-slate-100"
                  >
                    <option value={1}>1 day before</option>
                    <option value={3}>3 days before</option>
                    <option value={7}>7 days before</option>
                  </select>
                  <input
                    type="checkbox"
                    checked={state.notifications.examReminders}
                    onChange={(e) =>
                      onUpdateNotifications({
                        ...state.notifications,
                        examReminders: e.target.checked,
                      })
                    }
                    aria-label="Toggle exam reminders"
                    className="w-5 h-5 accent-blue-700"
                  />
                </div>
              </div>

              {/* Important Dates Reminders */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 py-2 border-b border-slate-100 dark:border-slate-800">
                <div>
                  <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                    Important Dates &amp; Practicals
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Remind for pre-boards, practicals, and admit cards
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <select
                    value={state.notifications.importantDateLeadDays}
                    onChange={(e) =>
                      onUpdateNotifications({
                        ...state.notifications,
                        importantDateLeadDays: Number(e.target.value),
                      })
                    }
                    className="min-h-[40px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-800 dark:text-slate-100"
                  >
                    <option value={1}>1 day before</option>
                    <option value={3}>3 days before</option>
                    <option value={7}>7 days before</option>
                  </select>
                  <input
                    type="checkbox"
                    checked={state.notifications.importantDateReminders}
                    onChange={(e) =>
                      onUpdateNotifications({
                        ...state.notifications,
                        importantDateReminders: e.target.checked,
                      })
                    }
                    aria-label="Toggle important date reminders"
                    className="w-5 h-5 accent-blue-700"
                  />
                </div>
              </div>

              {/* Daily Study Session Reminder */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 py-2">
                <div>
                  <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                    Daily Study Session Reminder
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Daily check-in when today&apos;s study tasks are pending
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <input
                    type="time"
                    value={state.notifications.dailyStudyReminderTime}
                    onChange={(e) =>
                      onUpdateNotifications({
                        ...state.notifications,
                        dailyStudyReminderTime: e.target.value,
                      })
                    }
                    className="min-h-[40px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-800 dark:text-slate-100"
                  />
                  <input
                    type="checkbox"
                    checked={state.notifications.dailyStudyReminder}
                    onChange={(e) =>
                      onUpdateNotifications({
                        ...state.notifications,
                        dailyStudyReminder: e.target.checked,
                      })
                    }
                    aria-label="Toggle daily study reminder"
                    className="w-5 h-5 accent-blue-700"
                  />
                </div>
              </div>
            </div>
          </section>

          {/* Active Reminder Queue */}
          <section className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Active Reminders ({dueReminders.length})
              </h2>
              <Bell className="w-4 h-4 text-blue-700 dark:text-blue-400" />
            </div>

            {dueReminders.length === 0 ? (
              <p className="py-6 text-sm text-slate-500 dark:text-slate-400 text-center">
                No reminders due within your configured lead window.
              </p>
            ) : (
              <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                {dueReminders.map((rem) => (
                  <li key={rem.id} className="py-3 first:pt-1 last:pb-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-blue-700 dark:text-blue-400">
                        {rem.dueLabel}
                      </span>
                      <span className="text-xs text-slate-400 capitalize">{rem.category}</span>
                    </div>
                    <p className="text-sm font-medium text-slate-900 dark:text-slate-100 mt-0.5">
                      {rem.title}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      {rem.message}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      )}

      {activeSubTab === 'data' && (
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-5 max-w-2xl">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Backup, Restore &amp; Reset
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              All exams, syllabus chapters, notes, and study logs are stored permanently on your device.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={handleDownloadBackup}
              className="min-h-[48px] px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-medium text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 inline-flex items-center justify-center gap-2"
            >
              <Download className="w-4 h-4 text-blue-700 dark:text-blue-400" />
              Export Backup (.json)
            </button>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="min-h-[48px] px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-medium text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 inline-flex items-center justify-center gap-2"
            >
              <Upload className="w-4 h-4 text-blue-700 dark:text-blue-400" />
              Import Backup (.json)
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              onChange={handleFileImport}
              className="hidden"
            />
          </div>

          <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row gap-3">
            <button
              type="button"
              onClick={onResetSampleData}
              className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 inline-flex items-center justify-center gap-2"
            >
              <RotateCcw className="w-4 h-4" />
              Restore Sample CBSE Data
            </button>
            <button
              type="button"
              onClick={onClearAllData}
              className="min-h-[44px] px-4 py-2 rounded-xl border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/30 text-sm font-medium text-rose-700 dark:text-rose-300 hover:bg-rose-100 dark:hover:bg-rose-950/60 inline-flex items-center justify-center gap-2"
            >
              <Trash2 className="w-4 h-4" />
              Clear All Data
            </button>
          </div>
        </section>
      )}
    </div>
  );
}
