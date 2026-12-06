import {
  AlertCircle,
  ArrowRight,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  Circle,
  Clock,
  Flame,
  GraduationCap,
  Play,
  Plus,
  X,
} from 'lucide-react';
import {
  BoardMateState,
  ExamSubTab,
  MainTab,
  SmartAlert,
  StudySubTab,
} from '../types/boardmate';
import { formatLocalDate } from '../data/cbsePresets';
import {
  calculateReadinessScore,
  calculateStudyStreak,
  formatReadableDate,
  formatShortDate,
  formatTime12h,
  getCountdown,
  getDaysDifference,
  getExamDateTime,
  getOverallProgress,
  getSubjectProgress,
} from '../utils/planner';
import { getSubjectColorClasses } from '../utils/storage';

interface DashboardViewProps {
  state: BoardMateState;
  now: Date;
  alerts: SmartAlert[];
  onDismissAlert: (id: string) => void;
  onNavigate: (tab: MainTab, subTab?: ExamSubTab | StudySubTab) => void;
  onToggleTask: (taskId: string) => void;
  onOpenExamModal: () => void;
  onOpenPresetModal: () => void;
}

export function DashboardView({
  state,
  now,
  alerts,
  onDismissAlert,
  onNavigate,
  onToggleTask,
  onOpenExamModal,
  onOpenPresetModal,
}: DashboardViewProps) {
  const upcomingExams = [...state.exams]
    .filter((e) => getExamDateTime(e).getTime() > now.getTime())
    .sort((a, b) => getExamDateTime(a).getTime() - getExamDateTime(b).getTime());

  const nextExam = upcomingExams[0];
  const nextCountdown = nextExam ? getCountdown(getExamDateTime(nextExam), now) : null;

  const overall = getOverallProgress(state.subjects);
  const readiness = calculateReadinessScore(state, now);
  const streak = calculateStudyStreak(state, now);

  const todayStr = formatLocalDate(now);
  const todayTasks = state.studyTasks.filter((t) => t.date === todayStr);
  const completedTodayTasks = todayTasks.filter((t) => t.completed).length;

  const todayMinutesLogged = state.studyLogs
    .filter((l) => l.date === todayStr)
    .reduce((acc, l) => acc + l.minutes, 0);
  const goalMinutes = Math.round(state.profile.dailyStudyHoursGoal * 60);

  const upcomingDates = [...state.importantDates]
    .filter((d) => !d.completed && getDaysDifference(d.date, now) >= 0)
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(0, 3);

  return (
    <div className="space-y-6">
      {/* Greeting & Quick Context */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            {state.profile.board} Class {state.profile.grade} · {state.profile.stream} · Target{' '}
            <span className="tabular-nums font-medium text-slate-700 dark:text-slate-300">
              {state.profile.targetPercentage}%
            </span>
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100 mt-1 text-balance">
            Welcome back, {state.profile.name}
          </h1>
        </div>
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('study', 'pomodoro')}
            className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 text-sm font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap"
          >
            <Play className="w-4 h-4 text-blue-700 dark:text-blue-400" />
            Focus Timer
          </button>
          <button
            type="button"
            onClick={onOpenExamModal}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-sm font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            Add Exam
          </button>
        </div>
      </div>

      {/* Dominant Focal Anchor: Next Exam Live Countdown */}
      {nextExam && nextCountdown ? (
        <section className="bg-slate-900 dark:bg-slate-900 border border-slate-800 text-white rounded-2xl p-5 sm:p-6">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="space-y-2 min-w-0">
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-300">
                <span className="font-medium text-blue-300">Next Board Exam</span>
                <span aria-hidden="true">·</span>
                <span>{formatReadableDate(nextExam.date)}</span>
                <span aria-hidden="true">·</span>
                <span>{formatTime12h(nextExam.time)}</span>
                {nextExam.code && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>Code {nextExam.code}</span>
                  </>
                )}
              </div>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-white truncate">
                {nextExam.subject}
              </h2>
              <p className="text-sm text-slate-300">
                {nextExam.venue || 'Examination Centre'} · {nextExam.durationMinutes} min paper
              </p>
            </div>

            {/* Live Tabular Countdown */}
            <div
              className="grid grid-cols-4 gap-2.5 sm:gap-3 shrink-0"
              aria-label="Time remaining until next exam"
            >
              {[
                { label: 'Days', value: nextCountdown.days },
                { label: 'Hours', value: nextCountdown.hours },
                { label: 'Mins', value: nextCountdown.minutes },
                { label: 'Secs', value: nextCountdown.seconds },
              ].map((unit) => (
                <div
                  key={unit.label}
                  className="bg-slate-800/90 border border-slate-700/80 rounded-xl px-3 py-2.5 sm:px-4 sm:py-3 text-center min-w-[64px] sm:min-w-[76px]"
                >
                  <div className="text-xl sm:text-2xl font-bold font-mono-nums text-white leading-none">
                    {String(unit.value).padStart(2, '0')}
                  </div>
                  <div className="text-[11px] text-slate-400 mt-1.5">{unit.label}</div>
                </div>
              ))}
            </div>
          </div>
        </section>
      ) : (
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
              No upcoming exams scheduled yet
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
              Add your board exam timetable manually or load a CBSE Class 10 / 12 preset to start live countdowns.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onOpenPresetModal}
              className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
            >
              Load CBSE Preset
            </button>
            <button
              type="button"
              onClick={onOpenExamModal}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-sm font-medium transition-colors whitespace-nowrap"
            >
              Add First Exam
            </button>
          </div>
        </section>
      )}

      {/* 4-Column Key Preparation Metrics */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Overall Progress</span>
            <BookOpen className="w-4 h-4 text-blue-700 dark:text-blue-400" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold font-mono-nums text-slate-900 dark:text-slate-100">
              {overall.percent}%
            </span>
            <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              {overall.completedChapters}/{overall.totalChapters} ch
            </span>
          </div>
          <div className="mt-3 h-1.5 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
            <div
              className="h-full bg-blue-700 dark:bg-blue-500 rounded-full transition-all duration-300"
              style={{ width: `${overall.percent}%` }}
            />
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Pending Chapters</span>
            <CalendarClock className="w-4 h-4 text-amber-600 dark:text-amber-400" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold font-mono-nums text-slate-900 dark:text-slate-100">
              {overall.pendingChapters}
            </span>
            <span className="text-xs text-slate-500 dark:text-slate-400">remaining</span>
          </div>
          <p className="mt-2.5 text-xs text-slate-600 dark:text-slate-400">
            {overall.overdueChapters > 0 ? (
              <span className="text-rose-600 dark:text-rose-400 font-medium tabular-nums">
                {overall.overdueChapters} overdue deadline{overall.overdueChapters === 1 ? '' : 's'}
              </span>
            ) : (
              <span className="text-emerald-700 dark:text-emerald-400 font-medium">
                All deadlines on track
              </span>
            )}
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Readiness Score</span>
            <GraduationCap className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold font-mono-nums text-slate-900 dark:text-slate-100">
              {readiness.score}%
            </span>
            <span className="text-xs text-slate-500 dark:text-slate-400">index</span>
          </div>
          <p className="mt-2.5 text-xs text-slate-600 dark:text-slate-400 inline-flex items-center gap-1">
            <Flame className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
            <span className="tabular-nums font-medium text-slate-800 dark:text-slate-200">
              {streak} day
            </span>{' '}
            study streak
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Today&apos;s Focus</span>
            <Clock className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold font-mono-nums text-slate-900 dark:text-slate-100">
              {todayMinutesLogged}m
            </span>
            <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              / {goalMinutes}m goal
            </span>
          </div>
          <p className="mt-2.5 text-xs text-slate-600 dark:text-slate-400 tabular-nums">
            {completedTodayTasks}/{todayTasks.length} daily tasks done
          </p>
        </div>
      </section>

      {/* Smart Alerts */}
      {alerts.length > 0 && (
        <section aria-label="Smart alerts" className="space-y-2.5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Smart Alerts ({alerts.length})
            </h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {alerts.slice(0, 4).map((alert) => {
              const isUrgent = alert.severity === 'urgent';
              const isWarning = alert.severity === 'warning';
              const toneClass = isUrgent
                ? 'bg-rose-50/70 dark:bg-rose-950/30 border-rose-200 dark:border-rose-900/70'
                : isWarning
                ? 'bg-amber-50/70 dark:bg-amber-950/30 border-amber-200 dark:border-amber-900/70'
                : 'bg-blue-50/70 dark:bg-blue-950/30 border-blue-200 dark:border-blue-900/70';
              const iconColor = isUrgent
                ? 'text-rose-600 dark:text-rose-400'
                : isWarning
                ? 'text-amber-600 dark:text-amber-400'
                : 'text-blue-700 dark:text-blue-400';

              return (
                <div
                  key={alert.id}
                  className={`border rounded-2xl p-4 flex items-start justify-between gap-3 ${toneClass}`}
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <AlertCircle className={`w-5 h-5 shrink-0 mt-0.5 ${iconColor}`} />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                        {alert.title}
                      </p>
                      <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">
                        {alert.description}
                      </p>
                      {alert.actionTab && (
                        <button
                          type="button"
                          onClick={() => onNavigate(alert.actionTab!, alert.actionSubTab)}
                          className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-blue-700 dark:text-blue-400 hover:underline min-h-[32px]"
                        >
                          Review now
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onDismissAlert(alert.id)}
                    aria-label="Dismiss alert"
                    className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-white/60 dark:hover:bg-slate-800/60 transition-colors shrink-0"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Main Two-Column Grid: Today's Study Tasks + Upcoming Schedule */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Today's Study Tasks */}
        <section className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5">
          <div className="flex items-center justify-between gap-3 pb-4 border-b border-slate-100 dark:border-slate-800">
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Today&apos;s Study Plan
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                {completedTodayTasks} of {todayTasks.length} tasks completed
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('study', 'plan')}
              className="min-h-[40px] px-3 py-1.5 rounded-xl text-xs font-semibold text-blue-700 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/40 inline-flex items-center gap-1 transition-colors whitespace-nowrap"
            >
              Manage Plan
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {todayTasks.length === 0 ? (
            <div className="py-8 text-center">
              <p className="text-sm text-slate-500 dark:text-slate-400">
                No study tasks scheduled for today yet.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('study', 'plan')}
                className="mt-3 min-h-[44px] px-4 py-2 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-sm font-medium transition-colors"
              >
                Generate Today&apos;s Plan
              </button>
            </div>
          ) : (
            <ul className="divide-y divide-slate-100 dark:divide-slate-800">
              {todayTasks.slice(0, 5).map((task) => (
                <li key={task.id} className="py-3 first:pt-4 last:pb-1">
                  <button
                    type="button"
                    onClick={() => onToggleTask(task.id)}
                    className="w-full text-left flex items-start gap-3 min-h-[44px] group"
                  >
                    <span className="mt-0.5 shrink-0 text-slate-400 group-hover:text-blue-700 dark:group-hover:text-blue-400 transition-colors">
                      {task.completed ? (
                        <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                      ) : (
                        <Circle className="w-5 h-5" />
                      )}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p
                        className={`text-sm font-medium ${
                          task.completed
                            ? 'line-through text-slate-400 dark:text-slate-500'
                            : 'text-slate-900 dark:text-slate-100'
                        }`}
                      >
                        {task.title}
                      </p>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        <span>{task.subjectName}</span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">{task.durationMinutes} min</span>
                        <span aria-hidden="true">·</span>
                        <span
                          className={
                            task.priority === 'high'
                              ? 'text-rose-600 dark:text-rose-400 font-medium'
                              : task.priority === 'medium'
                              ? 'text-amber-700 dark:text-amber-400'
                              : ''
                          }
                        >
                          {task.priority === 'high'
                            ? 'High priority'
                            : task.priority === 'medium'
                            ? 'Medium priority'
                            : 'Standard'}
                        </span>
                      </div>
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Right Column: Upcoming Exams + Important Dates */}
        <div className="lg:col-span-5 space-y-6">
          <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5">
            <div className="flex items-center justify-between gap-3 pb-4 border-b border-slate-100 dark:border-slate-800">
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Upcoming Exams
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('exams', 'exams')}
                className="min-h-[40px] px-3 py-1.5 rounded-xl text-xs font-semibold text-blue-700 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/40 inline-flex items-center gap-1 transition-colors whitespace-nowrap"
              >
                All Exams
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {upcomingExams.length === 0 ? (
              <p className="py-6 text-sm text-slate-500 dark:text-slate-400 text-center">
                No upcoming exams in your schedule.
              </p>
            ) : (
              <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                {upcomingExams.slice(0, 4).map((exam) => {
                  const cd = getCountdown(getExamDateTime(exam), now);
                  return (
                    <li
                      key={exam.id}
                      className="py-3.5 first:pt-4 last:pb-1 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                          {exam.subject}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                          {formatShortDate(exam.date)} · {formatTime12h(exam.time)}
                        </p>
                      </div>
                      <div className="text-right shrink-0">
                        <span className="text-sm font-bold font-mono-nums text-blue-700 dark:text-blue-400">
                          {cd.days}d {cd.hours}h {cd.minutes}m
                        </span>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5">
            <div className="flex items-center justify-between gap-3 pb-4 border-b border-slate-100 dark:border-slate-800">
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Important Dates
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('exams', 'dates')}
                className="min-h-[40px] px-3 py-1.5 rounded-xl text-xs font-semibold text-blue-700 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/40 inline-flex items-center gap-1 transition-colors whitespace-nowrap"
              >
                View Dates
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {upcomingDates.length === 0 ? (
              <p className="py-6 text-sm text-slate-500 dark:text-slate-400 text-center">
                No upcoming practicals, pre-boards, or milestones.
              </p>
            ) : (
              <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                {upcomingDates.map((item) => {
                  const daysAway = getDaysDifference(item.date, now);
                  return (
                    <li
                      key={item.id}
                      className="py-3.5 first:pt-4 last:pb-1 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                          {item.title}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 capitalize">
                          {item.category.replace('_', ' ')} · {formatShortDate(item.date)}
                        </p>
                      </div>
                      <span className="text-xs font-semibold font-mono-nums text-slate-700 dark:text-slate-300 shrink-0">
                        {daysAway === 0 ? 'Today' : `${daysAway}d left`}
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>
      </div>

      {/* Subject-wise Syllabus Readiness */}
      {state.subjects.length > 0 && (
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5">
          <div className="flex items-center justify-between gap-3 pb-4 border-b border-slate-100 dark:border-slate-800">
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Subject Preparation Progress
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Live chapter completion across your subjects
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('exams', 'syllabus')}
              className="min-h-[40px] px-3 py-1.5 rounded-xl text-xs font-semibold text-blue-700 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/40 inline-flex items-center gap-1 transition-colors whitespace-nowrap"
            >
              Track Chapters
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 pt-4">
            {state.subjects.map((subject) => {
              const prog = getSubjectProgress(subject);
              const colors = getSubjectColorClasses(subject.color);
              return (
                <div key={subject.id} className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-medium text-slate-800 dark:text-slate-200 truncate">
                      {subject.name}
                    </span>
                    <span className="text-xs font-mono-nums text-slate-600 dark:text-slate-400 shrink-0">
                      {prog.completed}/{prog.total} ({prog.percent}%)
                    </span>
                  </div>
                  <div className="h-2 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                    <div
                      className={`h-full ${colors.bar} rounded-full transition-all duration-300`}
                      style={{ width: `${prog.percent}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
