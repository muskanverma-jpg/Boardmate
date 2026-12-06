import React, { useState } from 'react';
import { BarChart3, Clock, Flame, Plus, Target } from 'lucide-react';
import { StudySessionLog, StudyTask, Subject } from '../types/boardmate';
import { addDays, formatLocalDate, uid } from '../data/cbsePresets';
import { ModalSheet } from './ModalSheet';

interface AnalyticsSubViewProps {
  studyLogs: StudySessionLog[];
  studyTasks: StudyTask[];
  subjects: Subject[];
  dailyGoalHours: number;
  streak: number;
  now: Date;
  onAddManualLog: (log: StudySessionLog) => void;
}

export function AnalyticsSubView({
  studyLogs,
  studyTasks,
  subjects,
  dailyGoalHours,
  streak,
  now,
  onAddManualLog,
}: AnalyticsSubViewProps) {
  const [logModalOpen, setLogModalOpen] = useState(false);
  const [logSubject, setLogSubject] = useState(subjects[0]?.name || 'General');
  const [logMinutes, setLogMinutes] = useState('45');
  const [logDate, setLogDate] = useState(formatLocalDate(now));
  const [logError, setLogError] = useState('');

  const todayStr = formatLocalDate(now);
  const goalMinutes = Math.round(dailyGoalHours * 60);

  // Build 7-day rolling window
  const last7Days = Array.from({ length: 7 }, (_, i) => {
    const dt = addDays(now, i - 6);
    const key = formatLocalDate(dt);
    const minutes = studyLogs
      .filter((l) => l.date === key)
      .reduce((sum, l) => sum + l.minutes, 0);
    return {
      key,
      label: dt.toLocaleDateString('en-IN', { weekday: 'short' }),
      dayNum: dt.getDate(),
      minutes,
    };
  });

  const todayMinutes = last7Days[last7Days.length - 1]?.minutes || 0;
  const weeklyMinutes = last7Days.reduce((s, d) => s + d.minutes, 0);
  const dailyAvgMinutes = Math.round(weeklyMinutes / 7);
  const maxDayMinutes = Math.max(goalMinutes, ...last7Days.map((d) => d.minutes), 60);

  const completedTasksTotal = studyTasks.filter((t) => t.completed).length;

  // Subject breakdown over all logged sessions
  const subjectTotals = new Map<string, number>();
  for (const log of studyLogs) {
    subjectTotals.set(log.subjectName, (subjectTotals.get(log.subjectName) || 0) + log.minutes);
  }
  const subjectList = Array.from(subjectTotals.entries()).sort((a, b) => b[1] - a[1]);
  const totalLoggedAllTime = subjectList.reduce((acc, [, m]) => acc + m, 0);

  const availableSubjects = Array.from(
    new Set([...subjects.map((s) => s.name), 'General'])
  );

  function handleSaveManualLog(e: React.FormEvent) {
    e.preventDefault();
    const mins = Number(logMinutes);
    if (!Number.isFinite(mins) || mins < 5 || mins > 600) {
      setLogError('Please enter study duration between 5 and 600 minutes.');
      return;
    }
    if (!logDate) {
      setLogError('Please pick a date.');
      return;
    }

    onAddManualLog({
      id: uid('log'),
      date: logDate,
      subjectName: logSubject,
      minutes: mins,
      type: 'manual',
      timestamp: new Date(`${logDate}T12:00:00`).toISOString(),
    });
    setLogModalOpen(false);
    setLogError('');
  }

  const todayPct = goalMinutes === 0 ? 0 : Math.min(100, Math.round((todayMinutes / goalMinutes) * 100));

  return (
    <div className="space-y-6">
      {/* Top KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Today&apos;s Study</span>
            <Clock className="w-4 h-4 text-blue-700 dark:text-blue-400" />
          </div>
          <p className="text-2xl font-bold font-mono-nums text-slate-900 dark:text-slate-100 mt-2">
            {(todayMinutes / 60).toFixed(1)}h
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
            {todayMinutes}m of {goalMinutes}m goal ({todayPct}%)
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Weekly Total</span>
            <BarChart3 className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
          </div>
          <p className="text-2xl font-bold font-mono-nums text-slate-900 dark:text-slate-100 mt-2">
            {(weeklyMinutes / 60).toFixed(1)}h
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
            Avg {dailyAvgMinutes} min / day
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Study Streak</span>
            <Flame className="w-4 h-4 text-amber-600 dark:text-amber-400" />
          </div>
          <p className="text-2xl font-bold font-mono-nums text-slate-900 dark:text-slate-100 mt-2">
            {streak} days
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Consecutive active days
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Tasks Completed</span>
            <Target className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
          </div>
          <p className="text-2xl font-bold font-mono-nums text-slate-900 dark:text-slate-100 mt-2">
            {completedTasksTotal}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Logged across planner
          </p>
        </div>
      </div>

      {/* Weekly Bar Chart + Subject Time Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100 dark:border-slate-800">
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Last 7 Days Study Activity
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                Daily goal target: {goalMinutes} minutes ({dailyGoalHours}h)
              </p>
            </div>
            <button
              type="button"
              onClick={() => setLogModalOpen(true)}
              className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              Log Study Time
            </button>
          </div>

          <div className="pt-6">
            <div className="grid grid-cols-7 gap-2 sm:gap-3 items-end h-52">
              {last7Days.map((day) => {
                const heightPct = Math.max(4, Math.round((day.minutes / maxDayMinutes) * 100));
                const hitGoal = day.minutes >= goalMinutes;
                const isToday = day.key === todayStr;
                return (
                  <div key={day.key} className="flex flex-col items-center h-full justify-end gap-2">
                    <span className="text-[11px] font-mono-nums text-slate-600 dark:text-slate-300">
                      {day.minutes > 0 ? `${day.minutes}m` : '0'}
                    </span>
                    <div className="w-full max-w-[38px] h-36 bg-slate-100 dark:bg-slate-800 rounded-xl flex items-end overflow-hidden p-1">
                      <div
                        className={`w-full rounded-lg transition-all duration-300 ${
                          hitGoal
                            ? 'bg-emerald-600 dark:bg-emerald-500'
                            : isToday
                            ? 'bg-blue-700 dark:bg-blue-500'
                            : 'bg-blue-500/80 dark:bg-blue-600/80'
                        }`}
                        style={{ height: `${heightPct}%` }}
                        title={`${day.label} ${day.dayNum}: ${day.minutes} min`}
                      />
                    </div>
                    <div className="text-center leading-tight">
                      <p
                        className={`text-xs font-medium ${
                          isToday
                            ? 'text-blue-700 dark:text-blue-400 font-semibold'
                            : 'text-slate-500 dark:text-slate-400'
                        }`}
                      >
                        {day.label}
                      </p>
                      <p className="text-[10px] font-mono-nums text-slate-400">{day.dayNum}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        <section className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5">
          <div className="pb-4 border-b border-slate-100 dark:border-slate-800">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Time by Subject
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
              Total logged: {(totalLoggedAllTime / 60).toFixed(1)} hours
            </p>
          </div>

          {subjectList.length === 0 ? (
            <p className="py-8 text-sm text-slate-500 dark:text-slate-400 text-center">
              Complete a Pomodoro session or study task to see subject time analytics.
            </p>
          ) : (
            <div className="space-y-4 pt-4">
              {subjectList.map(([name, mins]) => {
                const share =
                  totalLoggedAllTime === 0 ? 0 : Math.round((mins / totalLoggedAllTime) * 100);
                return (
                  <div key={name} className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2 text-sm">
                      <span className="font-medium text-slate-800 dark:text-slate-200 truncate">
                        {name}
                      </span>
                      <span className="text-xs font-mono-nums text-slate-600 dark:text-slate-400 shrink-0">
                        {(mins / 60).toFixed(1)}h ({share}%)
                      </span>
                    </div>
                    <div className="h-2 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-blue-700 dark:bg-blue-500 rounded-full"
                        style={{ width: `${share}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      <ModalSheet
        open={logModalOpen}
        title="Log Study Session"
        subtitle="Record offline textbook or sample paper practice time"
        onClose={() => setLogModalOpen(false)}
      >
        <form onSubmit={handleSaveManualLog} className="space-y-4">
          {logError && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300">
              {logError}
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Subject
            </label>
            <select
              value={logSubject}
              onChange={(e) => setLogSubject(e.target.value)}
              className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-slate-100"
            >
              {availableSubjects.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Duration (minutes) *
              </label>
              <input
                type="number"
                min={5}
                max={600}
                value={logMinutes}
                onChange={(e) => setLogMinutes(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Date *
              </label>
              <input
                type="date"
                value={logDate}
                onChange={(e) => setLogDate(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-slate-100"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setLogModalOpen(false)}
              className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-medium text-slate-700 dark:text-slate-200"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="min-h-[44px] px-5 py-2 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-sm font-medium"
            >
              Save Session
            </button>
          </div>
        </form>
      </ModalSheet>
    </div>
  );
}
